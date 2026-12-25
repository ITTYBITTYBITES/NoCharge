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
const home = closure(['index.html', 'src/pages/HomePage.tsx', 'src/site.ts']);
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
for (const [label, keys] of [['bootstrap', bootstrap], ['home startup including route + SEO', home]]) {
  let bytes = 0, gzip = 0;
  for (const key of keys) {
    const data = await readFile(`dist/${manifest[key].file}`);
    bytes += data.length;
    gzip += gzipSync(data).length;
  }
  console.log(`${label}: ${(bytes / 1000).toFixed(2)} kB JS / ${(gzip / 1000).toFixed(2)} kB gzip across ${keys.length} files`);
}
console.log(`Bundle budget passed: ${scripts.length} JS chunks <= 500 kB; no engines, unused languages or arcade toast in startup; static text and SEO intact.`);
