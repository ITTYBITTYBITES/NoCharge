import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
function closure(roots) {
  const seen = new Set();
  const visit = key => {
    assert.ok(manifest[key], `manifest entry exists: ${key}`);
    if (seen.has(key)) return;
    seen.add(key);
    for (const dependency of manifest[key].imports ?? []) visit(dependency);
  };
  roots.forEach(visit);
  return [...seen];
}
const scripts = [...new Set(Object.values(manifest).map(chunk => chunk.file).filter(file => file.endsWith('.js')))];
for (const file of scripts) assert.ok((await stat(`dist/${file}`)).size <= 500_000, `${file}: keep the actual 500 kB budget (do not raise Vite's limit)`);
const bootstrap = closure(['index.html']);
const home = closure(['index.html', 'src/pages/HomePage.tsx']);
for (const key of home) {
  assert.ok(!/^src\/modules\/(arcade|tools)\//.test(key), `${key}: no playable engine in home startup`);
  assert.ok(!/\/(es|zh-Hans|ko|pt-BR|hi|ru|it)\.(chrome|tools)\.json$/.test(key), `${key}: unused interface dictionary stays lazy`);
}
// The Arcade progression toast is the only shell-level consumer of the
// progression bridge. It now loads through `lazy()`, so it must be reachable
// only by dynamic import and must stay out of every startup closure.
const toast = manifest['src/components/ArcadeProgressToast.tsx'];
assert.ok(toast, 'the arcade progression toast is its own chunk');
assert.ok(!home.includes('src/components/ArcadeProgressToast.tsx'), 'the toast stays out of home startup');
for (const [key, chunk] of Object.entries(manifest)) {
  assert.ok(!(chunk.imports ?? []).includes('src/components/ArcadeProgressToast.tsx'), `${key}: the toast is reached only through import()`);
}
assert.ok((await stat(`dist/${toast.file}`)).size <= 40_000, `${toast.file}: the lazily loaded toast stays small`);
for (const [route, heading] of [['/', 'Play'], ['/arcade/', 'Browse'], ['/arcade/last-token/', 'Last Token'], ['/tools/', 'Tools'], ['/es/arcade/', 'Browse'], ['/hi/about/', 'NoCharge']]) {
  const html = await readFile(`dist${route}index.html`, 'utf8');
  assert.ok(html.includes(heading), `${route}: full static content`);
  const head = html.split('</head>')[0];
  assert.equal([...head.matchAll(/<title>/g)].length, 1);
  assert.ok(head.includes('<meta name="description" content="'));
  assert.ok(head.includes(`<link rel="canonical" href="https://nocharge.net${route}"`));
  assert.ok(!html.includes('<!--app-html-->'));
}
const lastToken = await readFile('dist/arcade/last-token/index.html', 'utf8');
assert.ok(lastToken.includes('15, 21, or 27'));
assert.ok(lastToken.includes('final token loses'));
assert.ok(lastToken.includes('data-module-id="last-token"'));
// Track 4.1 — per-section catalog split. Hydrating a content route must load
// only that route's catalog chunk (warmed in parallel by the route loader in
// `src/App.tsx`), never the other sections' catalogs, and never the
// build-only registry or the prerender-only site module.
assert.ok(!manifest['src/content/registry.ts'], 'the global registry is build tooling only; it must not be a client chunk');
assert.ok(!manifest['src/site.ts'], 'the prerender SEO module must not ship to the client');
for (const section of ['arcade', 'experiences', 'tools', 'guides', 'printables']) {
  const key = `src/content/catalogs/${section}.ts`;
  assert.ok(manifest[key]?.isDynamicEntry, `${key} loads only through import()`);
}
const catalogKey = /(^|\/)(catalogs|catalog-|teacher-printables)/i;
const routeClosures = {
  'bootstrap': bootstrap,
  'home': home,
  '/setup/<slug>/': closure(['index.html', 'src/pages/SetupPage.tsx']),
  '/printables/<slug>/': closure(['index.html', 'src/pages/PrintablePageRoute.tsx']),
  '/arcade/<slug>/': closure(['index.html', 'src/pages/ContentPageRoute.tsx']),
  '/experiences/shattered-foil/': closure(['index.html', 'src/pages/ContentPageRoute.tsx']),
};
for (const [label, keys] of Object.entries(routeClosures)) {
  for (const key of keys) assert.ok(!catalogKey.test(key), `${label}: no catalog chunk in the static closure (${key})`);
}
// The static closure legitimately contains no catalogs; assert the runtime
// closure too, allowing exactly the route's own section(s).
const allowedRuntimeCatalogs = {
  '/setup/<slug>/': [],
  '/printables/<slug>/': [/catalogs\/printables/, /catalog-printables/, /catalog-prompt5/, /catalog-tabletop/, /catalog-words/, /catalog-teacher/, /holiday-sudoku/],
  '/arcade/<slug>/': [/catalogs\/arcade/, /catalog-arcade/],
  '/experiences/shattered-foil/': [/catalogs\/experiences/],
};
for (const [label, allowed] of Object.entries(allowedRuntimeCatalogs)) {
  const pageKey = label === '/setup/<slug>/' ? 'src/pages/SetupPage.tsx'
    : label === '/printables/<slug>/' ? 'src/pages/PrintablePageRoute.tsx'
    : 'src/pages/ContentPageRoute.tsx';
  const warm = label === '/arcade/<slug>/' ? 'src/content/catalogs/arcade.ts'
    : label === '/experiences/shattered-foil/' ? 'src/content/catalogs/experiences.ts'
    : label === '/printables/<slug>/' ? 'src/content/catalogs/printables.ts'
    : null;
  const keys = closure(warm ? ['index.html', pageKey, warm] : ['index.html', pageKey]);
  for (const key of keys) {
    if (!catalogKey.test(key)) continue;
    assert.ok(allowed.some(pattern => pattern.test(key)), `${label}: unrelated catalog chunk in the initial route closure (${key})`);
  }
}
for (const [label, keys] of [['bootstrap', bootstrap], ['home startup including route', home]]) {
  let bytes = 0, gzip = 0;
  for (const key of keys) {
    const data = await readFile(`dist/${manifest[key].file}`);
    bytes += data.length;
    gzip += gzipSync(data).length;
  }
  console.log(`${label}: ${(bytes / 1000).toFixed(2)} kB JS / ${(gzip / 1000).toFixed(2)} kB gzip across ${keys.length} files`);
}
console.log(`Bundle budget passed: ${scripts.length} JS chunks <= 500 kB; no engines, unused languages or arcade toast in startup; per-section catalog split intact; static text and SEO intact.`);
