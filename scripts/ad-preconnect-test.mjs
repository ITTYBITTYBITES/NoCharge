import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

/**
 * Ad UX: connection hints (A2) and the reserved loading state (A1).
 *
 * The hint rule is "a route that really renders a slot may carry the hints; a
 * route that never renders one must not". Experience pages are the case that
 * matters: their slots mount after hydration, so nothing is emitted in the
 * prerendered head, and ad-free Experience routes must never gain a hint at
 * runtime either.
 */
async function collectHtml(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectHtml(full);
    return entry.name.endsWith('.html') ? [full] : [];
  }));
  return nested.flat();
}

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const {
    AD_PRECONNECT_ORIGIN,
    AD_DNS_PREFETCH_HOSTS,
    adPreconnectHeadTags,
    acquireAdPreconnect,
    resetAdPreconnect,
  } = await vite.ssrLoadModule('/src/lib/adPreconnect.ts');
  const { ADSTERRA_DELIVERY_HOST, ADSTERRA_CREATIVE_HOSTS } = await vite.ssrLoadModule('/src/integrations/advertising.ts');

  // --- Origin contract -------------------------------------------------------
  assert.equal(AD_PRECONNECT_ORIGIN, ADSTERRA_DELIVERY_HOST, 'the preconnected origin is the real delivery host');
  assert.match(AD_PRECONNECT_ORIGIN, /^https:\/\/[a-z0-9.-]+$/u, 'the preconnect origin is a bare https origin');
  for (const host of AD_DNS_PREFETCH_HOSTS) assert.ok(host.startsWith('//'), `${host} is a host-relative dns-prefetch`);
  for (const creative of ADSTERRA_CREATIVE_HOSTS) {
    const apex = creative.replace(/^https:\/\/\*\./u, '');
    assert.ok(AD_DNS_PREFETCH_HOSTS.includes(`//${apex}`), `${apex} is hinted as an apex dns-prefetch host`);
  }
  const tags = adPreconnectHeadTags();
  assert.equal((tags.match(/rel="preconnect"/gu) ?? []).length, 1, 'exactly one preconnect tag');
  assert.equal((tags.match(/rel="dns-prefetch"/gu) ?? []).length, AD_DNS_PREFETCH_HOSTS.length, 'one dns-prefetch per creative apex');

  // --- Runtime hints are refcounted and reversible ----------------------------
  const created = [];
  const fakeHead = {
    children: [],
    querySelector: () => fakeHead.children[0] ?? null,
    querySelectorAll: () => [...fakeHead.children],
    appendChild: (node) => { fakeHead.children.push(node); created.push(node); },
  };
  const fakeDoc = {
    head: fakeHead,
    createElement: () => {
      const node = { rel: '', href: '', attrs: {}, crossOrigin: undefined, setAttribute(name, value) { node.attrs[name] = value; }, remove() { const index = fakeHead.children.indexOf(node); if (index >= 0) fakeHead.children.splice(index, 1); } };
      return node;
    },
  };
  resetAdPreconnect();
  const releaseFirst = acquireAdPreconnect(fakeDoc);
  assert.equal(created.length, 1 + AD_DNS_PREFETCH_HOSTS.length, 'one preconnect plus the apex dns-prefetch tags');
  assert.equal(created[0].rel, 'preconnect', 'the delivery host is preconnected');
  assert.equal(created[0].href, AD_PRECONNECT_ORIGIN);
  assert.equal(created[0].crossOrigin, 'anonymous', 'the preconnect is CORS-anonymous for a script fetch');
  assert.ok(created.slice(1).every((node) => node.rel === 'dns-prefetch'), 'creative apexes are dns-prefetch only');
  const releaseSecond = acquireAdPreconnect(fakeDoc);
  assert.equal(created.length, 1 + AD_DNS_PREFETCH_HOSTS.length, 'a second slot reuses the same tags');
  releaseFirst();
  assert.equal(fakeHead.children.length, 1 + AD_DNS_PREFETCH_HOSTS.length, 'tags survive while a slot is still mounted');
  releaseSecond();
  assert.equal(fakeHead.children.length, 0, 'the last unmount removes every hint');
  releaseSecond();
  assert.equal(fakeHead.children.length, 0, 'a double release is a no-op');
  resetAdPreconnect();

  // --- Prerendered heads ------------------------------------------------------
  const files = await collectHtml('dist');
  assert.ok(files.length > 800, `the build still prerenders every route (${files.length})`);
  const withSlot = [];
  const withoutSlot = [];
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const route = `/${path.relative('dist', file).replace(/index\.html$/u, '')}`;
    const head = html.split('</head>')[0];
    const hints = (head.match(/rel="(?:preconnect|dns-prefetch)"/gu) ?? []).length;
    if (html.includes('data-ad-slot=')) {
      withSlot.push(route);
      assert.equal(hints, 1 + AD_DNS_PREFETCH_HOSTS.length, `${route} renders a slot and carries the hints`);
      assert.ok(head.includes(`rel="preconnect" href="${AD_PRECONNECT_ORIGIN}" crossorigin`), `${route} preconnects the delivery host`);
      for (const host of AD_DNS_PREFETCH_HOSTS) {
        assert.ok(head.includes(`rel="dns-prefetch" href="${host}"`), `${route} hints ${host}`);
      }
    } else {
      withoutSlot.push(route);
      assert.equal(hints, 0, `${route} renders no slot and must not hint an ad host`);
    }
  }
  assert.ok(withSlot.length > 100, `most static routes render a slot (${withSlot.length})`);

  // Experience routes are the explicit constraint: no slot in the prerender,
  // therefore no ad hint of any kind, on either the ad-bearing or ad-free ones.
  for (const slug of ['shattered-foil', 'yearglass-sanctuary', 'barn-road-chronicles', 'coosjoint', 'profivue', 'rideside', 'twosecondwitness']) {
    const html = await readFile(`dist/experiences/${slug}/index.html`, 'utf8');
    const head = html.split('</head>')[0];
    assert.ok(!html.includes('data-ad-slot='), `/experiences/${slug}/ mounts its slot after hydration`);
    assert.ok(!/rel="(?:preconnect|dns-prefetch)"/u.test(head), `/experiences/${slug}/ carries no ad hint in the head`);
    assert.ok(!head.includes('data-ad-preconnect'), `/experiences/${slug}/ carries no runtime hint marker`);
  }

  // --- Reserved loading state -------------------------------------------------
  const klondike = await readFile('dist/arcade/klondike/index.html', 'utf8');
  const slot = /<aside[^>]*data-ad-slot="arcade-gameplay-leaderboard"[\s\S]*?<\/aside>/u.exec(klondike)?.[0] ?? '';
  assert.ok(slot.includes('data-ad-loading="true"'), 'the server render marks the slot as awaiting its creative');
  assert.ok(slot.includes('class="ad-slot__placeholder"'), 'the reserved state paints a quiet block instead of an empty box');
  assert.ok(slot.includes('aria-hidden="true"'), 'the placeholder is hidden from assistive tech');
  assert.ok(!slot.includes('<iframe'), 'the prerendered slot still ships no ad frame');
  assert.ok(!/available for sale|sponsored/iu.test(slot), 'the placeholder makes no claim about the ad');
  assert.ok(slot.includes('--ad-slot-height-desktop'), 'the reserved height variables are unchanged');

  const styles = await readFile('src/styles.css', 'utf8');
  assert.ok(/\.ad-slot \{ position: relative; \}/u.test(styles), 'the slot is the positioning context for the overlay');
  const placeholder = /\.ad-slot__placeholder \{[\s\S]*?\}/u.exec(styles)?.[0] ?? '';
  assert.ok(placeholder.includes('position: absolute'), 'the placeholder cannot change the reserved height');
  assert.ok(placeholder.includes('pointer-events: none'), 'the placeholder never intercepts a tap');
  assert.ok(/@media \(prefers-reduced-motion: reduce\) \{\s*\.ad-slot__placeholder \{ animation: none/u.test(styles), 'the placeholder respects reduced motion');
  assert.ok(/\.ad-slot__label \{ position: relative; z-index: 1/u.test(styles), 'the label paints above the placeholder');

  const source = await readFile('src/components/AdSlot.tsx', 'utf8');
  assert.ok(source.includes('acquireAdPreconnect()'), 'slots warm the delivery host when they mount');
  assert.ok(source.includes("data-ad-loading={awaitingCreative ? 'true' : 'false'}"), 'the loading attribute clears when the creative mounts');
  assert.ok(source.includes('const awaitingCreative = isActive && !unit;'), 'only an active slot without a measured creative is pending');

  console.log(`PASS ad hints and reserved state (${withSlot.length} routes with a slot, ${withoutSlot.length} without)`);
} finally {
  await vite.close();
}
