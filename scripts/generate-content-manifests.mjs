/**
 * Generates the lightweight, committed content manifest consumed by the client:
 *
 * - `src/content/catalogManifest.json` — the ContentCardEntry projection of
 *   every published catalog entry (cards, search, facets, related rails).
 * - `src/content/homePrintablePreviews.json` — the full printable records for
 *   the three sheets the homepage renders, so `/` never pulls a catalog chunk.
 *
 * Both files are build-time artifacts: `--check` (used by test:content) fails
 * if the committed copies drift from the registry. The heavy bodies (sheet
 * data, documentation, game payloads, SEO copy) stay out of the manifest.
 */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const HOME_PREVIEW_SLUGS = [
  'count-and-compare-small-collections',
  'acorn-4x4-sudoku',
  'logic-grids-three-friends-and-three-snacks',
];

const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

const serialize = (value) => `${JSON.stringify(value, null, 2)}\n`;
const outputs = [];

try {
  // The registry assembles catalogs from the same modules the client loads;
  // warming first keeps every downstream module honest.
  const loaders = await vite.ssrLoadModule('/src/content/loaders.ts');
  await loaders.loadContentCatalogs();
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const published = registry.getPublishedEntries(registry.contentRegistry);

  const manifest = published.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    section: entry.section,
    kind: entry.kind,
    title: entry.title,
    summary: entry.summary,
    category: entry.category,
    tags: entry.tags,
    featured: entry.featured,
    publishedAt: entry.publishedAt,
    updatedAt: entry.updatedAt,
    assetIconId: entry.assetIconId ?? null,
    presentation: entry.kind === 'experience' ? (entry.presentation ?? null) : null,
    googlePlayUrl: entry.kind === 'experience' ? (entry.googlePlayUrl ?? null) : null,
  }));
  outputs.push(['src/content/catalogManifest.json', serialize(manifest)]);
  // Client shards: manifest.ts imports these two halves (manualChunks keeps
  // each in its own 'content-manifest-*' chunk) so the single manifest JSON
  // stays under the 500 kB chunk budget as the catalog grows. The combined
  // catalogManifest.json above remains the test/tooling artifact.
  const shardAt = Math.ceil(manifest.length / 2);
  outputs.push(['src/content/catalogManifest-a.json', serialize(manifest.slice(0, shardAt))]);
  outputs.push(['src/content/catalogManifest-b.json', serialize(manifest.slice(shardAt))]);

  const previews = HOME_PREVIEW_SLUGS.map((slug) => {
    const entry = published.find((candidate) => candidate.kind === 'printable' && candidate.slug === slug);
    assert.ok(entry, `home printable preview record exists: ${slug}`);
    assert.ok(entry.sheetData, `home printable preview record keeps its sheet data: ${slug}`);
    return entry;
  });
  outputs.push(['src/content/homePrintablePreviews.json', serialize(previews)]);
} finally {
  await vite.close();
}

let failed = false;
for (const [relative, content] of outputs) {
  const target = path.join(root, relative);
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => undefined);
    if (current !== content) {
      console.error(`${relative} is stale; run 'node scripts/generate-content-manifests.mjs'`);
      failed = true;
    }
    continue;
  }
  await writeFile(target, content, 'utf8');
  console.log(`generated ${relative} (${(Buffer.byteLength(content) / 1000).toFixed(1)} kB)`);
}
if (failed) process.exitCode = 1;
