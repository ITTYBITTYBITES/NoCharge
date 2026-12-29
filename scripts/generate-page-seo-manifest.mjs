/**
 * Generates `src/seo/pageSeoManifest.json`: the exact title/description/robots
 * record `getPageSEO()` in `src/site.ts` resolves for every prerendered path
 * (plus the Phase-3 localized hub pages), so the client can look the record up
 * after a client-side navigation without importing the build-only `src/site.ts`
 * — which would otherwise pull every catalog into the browser.
 *
 * Structured data is deliberately not shipped: it is prerendered into the
 * static HTML for crawlers, and `usePageSEO` removes the stale JSON-LD script
 * when the resolved record has none.
 *
 *   node scripts/generate-page-seo-manifest.mjs          # write the manifest
 *   node scripts/generate-page-seo-manifest.mjs --check  # verify it is fresh
 */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'src/seo/pageSeoManifest.json');
const check = process.argv.includes('--check');

const PHASE3_LOCALES = ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'];
const PHASE3_PATHS = ['/', '/arcade/', '/tools/', '/about/', '/advertising/', '/privacy/', '/terms/'];
const SITE_URL = 'https://nocharge.net';

const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

try {
  const site = await vite.ssrLoadModule('/src/site.ts');
  const targets = new Set(site.prerenderPaths);
  for (const locale of PHASE3_LOCALES) {
    for (const basePath of PHASE3_PATHS) {
      targets.add(basePath === '/' ? `/${locale}/` : `/${locale}${basePath}`);
    }
  }
  const routes = [];
  const canonicalOverrides = {};
  for (const target of [...targets].sort()) {
    const seo = site.getPageSEO(target);
    if (seo.redirectTo) continue; // alias documents are prerender-only; the client router redirects
    // Optional 5th tuple element: per-page og:image, carried so client-side
    // navigation does not clobber the prerendered social card with the default.
    routes.push([target, seo.title, seo.description, seo.robots === 'index,follow' ? 'i' : 'n', ...(seo.ogImage ? [seo.ogImage] : [])]);
    const canonical = seo.canonical ?? `${SITE_URL}${target}`;
    if (canonical !== `${SITE_URL}${target}`) canonicalOverrides[target] = canonical;
  }
  const payload = {
    v: 1,
    robots: { i: 'index,follow', n: 'noindex,follow' },
    routes,
    canonical: canonicalOverrides,
  };
  const json = JSON.stringify(payload) + '\n';
  if (check) {
    const current = await readFile(output, 'utf8').catch(() => null);
    assert.equal(current, json, 'src/seo/pageSeoManifest.json is stale; run node scripts/generate-page-seo-manifest.mjs');
    console.log(`pageSeoManifest.json is up to date (${routes.length} routes).`);
  } else {
    await writeFile(output, json);
    console.log(`wrote ${path.relative(root, output)} (${routes.length} routes, ${(json.length / 1024).toFixed(1)} kB)`);
  }
} finally {
  await vite.close();
}
