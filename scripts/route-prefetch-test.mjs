import assert from 'node:assert/strict';
import { createServer } from 'vite';

/**
 * Intent-prefetch policy and the quiet pending state.
 *
 * The listeners themselves need a browser (CI covers them), but the decisions
 * that keep prefetching honest are pure: what counts as a navigable link, when
 * a connection is too constrained, and which routes stay off a slow link.
 */
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { shouldPrefetchPath, prefetchTarget, normalizePrefetchPath, readConnectionHint } = await vite.ssrLoadModule('/src/lib/routePrefetch.ts');
  const { mainContentHeight, recordMainContentHeight, resetMainContentHeight } = await vite.ssrLoadModule('/src/lib/routePendingHeight.ts');

  const fast = { saveData: false, effectiveType: '4g', online: true };
  const slow = { saveData: false, effectiveType: '3g', online: true };
  const offline = { saveData: false, effectiveType: '4g', online: false };
  const saving = { saveData: true, effectiveType: '4g', online: true };

  assert.equal(shouldPrefetchPath('/setup/60-keyboards-and-arrow-key-access/', fast), true, 'a light guide route prefetches on a fast link');
  assert.equal(shouldPrefetchPath('/printables/acorn-4x4-sudoku/', fast), true, 'a printable detail prefetches on a fast link');
  assert.equal(shouldPrefetchPath('/printables/acorn-4x4-sudoku/', slow), true, 'printables still prefetch on 3g (they are the cheap content routes)');
  assert.equal(shouldPrefetchPath('/arcade/klondike/', slow), false, 'arcade never prefetches on 3g');
  assert.equal(shouldPrefetchPath('/experiences/shattered-foil/', slow), false, 'experiences never prefetch on 3g');
  assert.equal(shouldPrefetchPath('/arcade/klondike/', fast), true, 'the same arcade route prefetches on 4g');
  assert.equal(shouldPrefetchPath('/experiences/shattered-foil/', fast), true, 'the same experience route prefetches on 4g');
  assert.equal(shouldPrefetchPath('/printables/', offline), false, 'an offline browser never prefetches');
  assert.equal(shouldPrefetchPath('/printables/', saving), false, 'saveData always wins');
  assert.equal(shouldPrefetchPath('/arcade/', { saveData: false, effectiveType: 'slow-2g', online: true }), false, 'slow-2g skips heavy routes');

  assert.equal(readConnectionHint({ onLine: true }).effectiveType, '4g', 'a browser without Network Information reports a fast link');
  assert.equal(readConnectionHint({ onLine: false }).online, false, 'offline is reported');
  assert.equal(readConnectionHint({ onLine: true, connection: { saveData: true, effectiveType: '2g' } }).saveData, true, 'saveData is reported');

  const anchor = (attrs) => ({ getAttribute: (name) => attrs[name] ?? null });
  const origin = 'https://nocharge.net';
  assert.equal(prefetchTarget(anchor({ href: '/printables/acorn-4x4-sudoku/' }), '/', { origin }), '/printables/acorn-4x4-sudoku', 'a site path becomes a prefetch target');
  assert.equal(prefetchTarget(anchor({ href: 'https://nocharge.net/setup/' }), '/', { origin }), '/setup', 'an absolute same-origin URL is accepted');
  assert.equal(prefetchTarget(anchor({ href: '/printables' }), '/', { origin }), '/printables', 'a path without the trailing slash normalizes');
  assert.equal(prefetchTarget(anchor({ href: '/printables/' }), '/printables/', { origin }), null, 'the current page is never prefetched');
  assert.equal(prefetchTarget(anchor({ href: '/printables/' }), '/printables/acorn-4x4-sudoku/', { origin }), null, 'an ancestor crumb of the current page is never prefetched');
  assert.equal(prefetchTarget(anchor({ href: '/printables/' }), '/setup/60-keyboards-and-arrow-key-access/', { origin }), '/printables', 'a different branch still prefetches');
  assert.equal(prefetchTarget(anchor({ href: '#main-content' }), '/', { origin }), null, 'a fragment link is not a route load');
  assert.equal(prefetchTarget(anchor({ href: '/ads.txt' }), '/', { origin }), '/ads.txt', 'static files are harmless to warm');
  assert.equal(prefetchTarget(anchor({ href: '' }), '/', { origin }), null, 'an empty href is ignored');
  assert.equal(prefetchTarget(anchor({ href: 'mailto:hello@nocharge.net' }), '/', { origin }), null, 'mailto is not prefetched');
  assert.equal(prefetchTarget(anchor({ href: 'https://example.com/printables/' }), '/', { origin }), null, 'a cross-origin link is never prefetched');
  assert.equal(prefetchTarget(anchor({ href: '/printables/', target: '_blank' }), '/', { origin }), null, 'a new-tab link is not prefetched');
  assert.equal(prefetchTarget(anchor({ href: '/printables/', download: '' }), '/', { origin }), null, 'a download link is not prefetched');
  assert.equal(prefetchTarget(anchor({ href: '/printables/', rel: 'external nofollow' }), '/', { origin }), null, 'an external/nofollow link is not prefetched');
  assert.equal(prefetchTarget(anchor({ href: 'javascript:void(0)' }), '/', { origin }), null, 'a javascript: href is not a route');
  assert.equal(normalizePrefetchPath('/printables/acorn/'), normalizePrefetchPath('/printables/acorn'), 'both slash styles compare equal');
  assert.equal(normalizePrefetchPath('/'), '/', 'the root path stays the root path');

  // The quiet pending state holds the previous page height and nothing else.
  resetMainContentHeight();
  assert.equal(mainContentHeight(), undefined, 'no height is held before the first commit');
  recordMainContentHeight(0);
  assert.equal(mainContentHeight(), undefined, 'a zero-height page holds nothing');
  recordMainContentHeight(Number.NaN);
  assert.equal(mainContentHeight(), undefined, 'a non-finite measurement is ignored');
  recordMainContentHeight(1840.4);
  assert.equal(mainContentHeight(), '1840.4px', 'the committed height is held for the pending state');

  const appSource = await import('node:fs/promises').then(({ readFile }) => readFile('src/App.tsx', 'utf8'));
  assert.ok(!appSource.includes('Loading page…</p>'), 'the route fallback no longer prints a sentence in place of the page');
  assert.ok(appSource.includes('className="route-pending"'), 'the fallback is the quiet pending block');
  assert.ok(appSource.includes('registerRoutePrefetch('), 'App registers its own loaders for the layout prefetcher');

  console.log('PASS route prefetch policy and quiet pending state');
} finally {
  await vite.close();
}
