import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';

/**
 * Breadcrumb audit.
 *
 * Unit half: the shared sanitizer must drop empty, whitespace-only, null and
 * repeated segments, collapse `//`, and keep exactly one `aria-current`.
 * Rendered half: every prerendered page is scanned for the defects the sanitizer
 * exists to prevent — blank crumbs, `//` targets, duplicated labels, double
 * separators and unnumbered or unnamed `BreadcrumbList` items.
 */
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const {
    sanitizeBreadcrumbTrail,
    breadcrumbListSchema,
    sanitizeBreadcrumbMarkup,
    breadcrumbMarkupIsClean,
    normalizeBreadcrumbHref,
    AUTHORED_SECTION_HREFS,
  } = await vite.ssrLoadModule('/src/lib/breadcrumbs.ts');

  // --- Sanitizer unit contract -------------------------------------------------
  /** Trail rendered as `label|href` so an absent href and an explicit one compare the same. */
  const trailOf = (value) => value.map((segment) => `${segment.label}|${segment.href ?? ''}`);
  assert.deepEqual(
    trailOf(sanitizeBreadcrumbTrail([{ label: '' }, { label: '   ' }, null, undefined, { label: 'Library', href: '/library/' }])),
    ['Home|/', 'Library|'],
    'empty, whitespace-only and missing segments never survive, and the last crumb drops its href',
  );
  assert.deepEqual(trailOf(sanitizeBreadcrumbTrail([])), ['Home|/'], 'a page with no extra crumbs still renders one Home position');
  assert.deepEqual(trailOf(sanitizeBreadcrumbTrail(null)), ['Home|/'], 'a null trail is treated as empty');
  assert.deepEqual(
    trailOf(sanitizeBreadcrumbTrail([{ label: 'Home', href: '/' }, { label: 'home', href: '/' }, { label: 'Library', href: '/library/' }])),
    ['Home|/', 'Library|'],
    'a supplied Home crumb is folded into the prepended one instead of repeated',
  );
  assert.deepEqual(
    trailOf(sanitizeBreadcrumbTrail([{ label: 'Printables', href: '/printables/' }, { label: 'Printables', href: '/printables/categories/logic/' }])),
    ['Home|/', 'Printables|'],
    'consecutive duplicates collapse case-insensitively',
  );
  assert.deepEqual(
    trailOf(sanitizeBreadcrumbTrail([{ label: 'Arcade', href: '/arcade/' }, { label: 'Solitaire', href: '' }, { label: 'Klondike', href: '   ' }])),
    ['Home|/', 'Arcade|/arcade/', 'Solitaire|', 'Klondike|'],
    'a crumb keeps its label when the target is unusable',
  );
  assert.equal(normalizeBreadcrumbHref('//library//shelf/'), '/library/shelf/', 'repeated slashes collapse');
  assert.equal(normalizeBreadcrumbHref('  /library/  '), '/library/', 'surrounding whitespace is trimmed');
  assert.equal(normalizeBreadcrumbHref('/'), '/', 'the root path is preserved');
  for (const rejected of ['', '   ', null, undefined, 'library/', 'https://nocharge.net/library/', 'javascript:void(0)']) {
    assert.equal(normalizeBreadcrumbHref(rejected), undefined, `${String(rejected)} is not a site path`);
  }
  const trail = sanitizeBreadcrumbTrail([{ label: 'Printables', href: '//printables//' }, { label: 'Logic', href: '/printables/categories/logic/' }, { label: 'Acorn' }]);
  assert.equal(trail.filter((item) => item.href === undefined).length, 1, 'exactly one crumb is the current page');
  assert.equal(trail.at(-1)?.href, undefined, 'the current page is the last crumb');

  const schema = breadcrumbListSchema(
    [{ label: 'Printables', href: '/printables/' }, { label: '', href: '/dropped/' }, { label: 'Acorn', href: '/printables/acorn/' }],
    { includeHome: false, canonical: 'https://nocharge.net/printables/acorn/', siteUrl: 'https://nocharge.net' },
  );
  assert.deepEqual(schema.itemListElement.map((item) => item.position), [1, 2], 'positions are renumbered after sanitizing');
  assert.deepEqual(schema.itemListElement.map((item) => item.name), ['Printables', 'Acorn'], 'dropped segments leave no unnamed position');
  assert.equal(schema.itemListElement[0].item, 'https://nocharge.net/printables/', 'intermediate items use their own absolute URL');
  assert.equal(schema.itemListElement[1].item, 'https://nocharge.net/printables/acorn/', 'the final item is the canonical URL');
  assert.equal(breadcrumbListSchema([], { canonical: 'https://nocharge.net/x/', siteUrl: 'https://nocharge.net', includeHome: false }), undefined, 'an empty trail emits no schema');
  const homeSchema = breadcrumbListSchema([{ label: 'Quiet Setup', href: '/setup/' }, { label: 'Keys', href: '/setup/keys/' }], {
    canonical: 'https://nocharge.net/setup/keys/', siteUrl: 'https://nocharge.net',
  });
  assert.deepEqual(homeSchema.itemListElement.map((item) => item.name), ['Home', 'Quiet Setup', 'Keys'], 'the Quiet Setup trail keeps Home');
  assert.equal(homeSchema.itemListElement[0].item, 'https://nocharge.net/', 'Home resolves to the site root');

  // --- Authored HTML half -----------------------------------------------------
  const dirty = '<p>lead</p><nav aria-label="Breadcrumb" class="breadcrumbs"><ol><li><a href="/">Home</a><span aria-hidden="true" class="breadcrumbs__separator">/</span></li><li>Quiet Setup<span aria-hidden="true" class="breadcrumbs__separator">/</span></li><li><span aria-hidden="true" class="breadcrumbs__separator">/</span></li><li><span aria-current="page">Keys</span></li><li><a href="//setup//keys//">Keys</a></li></ol></nav><p>tail</p>';
  const clean = sanitizeBreadcrumbMarkup(dirty, { sectionHrefs: AUTHORED_SECTION_HREFS });
  assert.ok(clean.startsWith('<p>lead</p>') && clean.endsWith('<p>tail</p>'), 'markup outside the crumb list is untouched');
  assert.ok(!clean.includes('breadcrumbs__separator'), 'the decorative slash spans that doubled the CSS separator are removed');
  assert.ok(!clean.includes('//'), 'no double slash survives');
  assert.equal((clean.match(/aria-current="page"/gu) ?? []).length, 1, 'exactly one crumb is the current page');
  assert.ok(clean.includes('<a href="/setup/">Quiet Setup</a>'), 'the section crumb is linked from the shared label map');
  assert.ok(clean.includes('<li><span aria-current="page">Keys</span></li>'), 'the last crumb is plain text with aria-current');
  assert.equal((clean.match(/>Keys</gu) ?? []).length, 1, 'the duplicated trailing crumb is dropped');
  assert.ok(breadcrumbMarkupIsClean(clean, { sectionHrefs: AUTHORED_SECTION_HREFS }), 'sanitizing twice changes nothing');
  assert.equal(sanitizeBreadcrumbMarkup('<p>no crumbs here</p>'), '<p>no crumbs here</p>', 'pages without a crumb list pass through');

  // --- Rendered contract ------------------------------------------------------
  const routes = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name === 'index.html') routes.push(full);
    }
  }
  await walk('dist');
  assert.ok(routes.length > 800, `expected the full prerendered site, found ${routes.length} routes`);

  const plain = (fragment) => fragment
    .replace(/<span[^>]*\bbreadcrumbs__separator\b[^>]*>[\s\S]*?<\/span>/gu, ' ')
    .replace(/<[^>]+>/gu, '')
    .replace(/&nbsp;/gu, ' ')
    .replace(/&amp;/gu, '&')
    .replace(/\s+/gu, ' ')
    .trim();
  const navPattern = /<nav\b[^>]*class="[^"]*\bbreadcrumbs\b[^"]*"[^>]*>([\s\S]*?)<\/nav>/gu;
  const itemPattern = /<li\b[^>]*>([\s\S]*?)<\/li>/gu;
  let pagesWithCrumbs = 0;
  let crumbCount = 0;
  let schemaCount = 0;
  for (const file of routes) {
    const html = await readFile(file, 'utf8');
    const route = `/${file.replace(/^dist\//u, '').replace(/index\.html$/u, '')}`;
    assert.ok(!html.includes('breadcrumbs__separator'), `${route} renders no decorative slash span (those doubled the CSS separator)`);
    for (const nav of html.matchAll(navPattern)) {
      pagesWithCrumbs += 1;
      const body = nav[1];
      const items = [...body.matchAll(itemPattern)].map((match) => match[1]);
      assert.ok(items.length >= 1, `${route} renders at least one crumb`);
      const labels = items.map(plain);
      for (const [index, label] of labels.entries()) {
        assert.ok(label.length > 0, `${route} crumb ${index + 1} is not blank`);
        if (index > 0) assert.notEqual(label.toLocaleLowerCase('en-US'), labels[index - 1].toLocaleLowerCase('en-US'), `${route} has no repeated consecutive crumb label`);
      }
      crumbCount += labels.length;
      const currents = (body.match(/aria-current="page"/gu) ?? []).length;
      if (labels.length === 1) {
        assert.equal(currents, 0, `${route} keeps a lone Home crumb as navigation rather than as the current page`);
      } else {
        assert.equal(currents, 1, `${route} marks exactly one crumb as the current page`);
        assert.ok(/aria-current="page"/u.test(items.at(-1)), `${route} marks the last crumb as the current page`);
        assert.ok(!/aria-current="page"/u.test(items.slice(0, -1).join('')), `${route} marks only a trailing current page`);
      }
      for (const href of body.matchAll(/href="([^"]*)"/gu)) {
        assert.ok(!href[1].startsWith('//'), `${route} renders no protocol-relative link`);
        assert.ok(href[1].trim().length > 0, `${route} renders no empty crumb link`);
      }
    }
    for (const script of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu)) {
      let data;
      try { data = JSON.parse(script[1]); } catch { continue; }
      const nodes = [data, ...(Array.isArray(data?.['@graph']) ? data['@graph'] : [])];
      for (const node of nodes) {
        if (node?.['@type'] !== 'BreadcrumbList') continue;
        schemaCount += 1;
        const items = node.itemListElement ?? [];
        assert.ok(items.length >= 2, `${route} BreadcrumbList has at least two items`);
        items.forEach((item, index) => {
          assert.equal(item.position, index + 1, `${route} BreadcrumbList positions run 1..n`);
          assert.ok(typeof item.name === 'string' && item.name.trim().length > 0, `${route} BreadcrumbList item ${index + 1} is named`);
          assert.match(item.item, /^https:\/\/nocharge\.net\//u, `${route} BreadcrumbList item ${index + 1} is an absolute site URL`);
          assert.ok(!item.item.includes('//', 8), `${route} BreadcrumbList item ${index + 1} has no doubled slash`);
          if (index > 0) assert.notEqual(item.name.toLocaleLowerCase('en-US'), items[index - 1].name.toLocaleLowerCase('en-US'), `${route} BreadcrumbList has no repeated name`);
        });
        assert.equal(items.at(-1).item, `https://nocharge.net${route}`, `${route} BreadcrumbList ends on the page's own canonical URL`);
      }
    }
  }
  assert.ok(pagesWithCrumbs > 800, `nearly every route renders a crumb trail (${pagesWithCrumbs})`);
  assert.ok(crumbCount > pagesWithCrumbs * 2, `trails carry real depth (${crumbCount} crumbs)`);
  assert.ok(schemaCount >= 200, `the two BreadcrumbList emitters still cover their routes (${schemaCount})`);

  console.log(`PASS breadcrumb audit: ${pagesWithCrumbs} trails, ${crumbCount} crumbs, ${schemaCount} BreadcrumbList nodes, 0 blank / doubled / repeated segments`);
} finally {
  await vite.close();
}
