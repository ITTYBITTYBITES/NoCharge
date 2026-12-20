import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vite = await createServer({ configFile: path.join(root, 'vite.config.ts'), root, logLevel: 'error', server: { middlewareMode: true } });

try {
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const preview = await vite.ssrLoadModule('/src/components/ArcadeGamePreview.tsx');
  const { renderCatalogCard, renderPreview } = await vite.ssrLoadModule('/src/components/ArcadeGamePreview.test.tsx');

  const games = registry.getPublishedBySection('arcade');
  assert.ok(games.length > 0, 'the published Arcade catalog is non-empty');
  assert.equal(new Set(games.map((game) => game.slug)).size, games.length, 'published Arcade slugs are unique');

  const families = new Set();
  const seasonal = /(?:seasonal|halloween|christmas|snow|countdown)/iu;
  for (const game of games) {
    const motif = preview.arcadePreviewMotif(game.slug);
    assert.ok(motif, `${game.slug} has a preview motif`);
    families.add(motif);

    const html = renderCatalogCard(game);
    const previews = html.match(/class="arcade-card-preview"/gu) ?? [];
    assert.equal(previews.length, 1, `${game.slug} card renders exactly one preview`);
    assert.match(html, new RegExp(`data-preview-motif="${motif}"`, 'u'), `${game.slug} preview carries its motif`);
    assert.match(html, /class="arcade-card-preview"[^>]*aria-hidden="true"/u, `${game.slug} preview is aria-hidden`);
    assert.doesNotMatch(html, /<img\b|<image\b|url\(/iu, `${game.slug} card makes no image or url request`);
    assert.doesNotMatch(html.match(/<div class="arcade-card-preview"[\s\S]*?<\/div>/u)?.[0] ?? '', seasonal, `${game.slug} preview has no seasonal chrome`);
  }
  assert.ok(families.size >= 8, `published previews retain broad motif variety (saw ${families.size} families)`);

  assert.equal(renderPreview('no-such-game'), '', 'an unknown slug renders nothing');

  const printable = registry.getPublishedBySection('printables')[0];
  assert.ok(printable, 'a printable entry exists for the negative check');
  assert.doesNotMatch(renderCatalogCard(printable), /arcade-card-preview/u, 'non-arcade cards get no arcade preview');

  const css = readFileSync(path.join(root, 'src/styles.css'), 'utf8');
  const rule = css.match(/\.arcade-card-preview \{([^}]*)\}/u)?.[1] ?? '';
  assert.match(rule, /aspect-ratio:\s*16 \/ 9/u, 'preview box is fixed at 16:9');
  const previewCss = [...css.matchAll(/\.arcade-card-preview[^{]*\{([^}]*)\}/gu)].map((m) => m[1]).join('\n');
  assert.doesNotMatch(previewCss, /animation|transition/u, 'preview CSS has no motion');

  console.log(`Arcade preview tests passed (${games.length} games across ${families.size} motifs, decorative inline SVG, fixed 16:9 CSS box, no non-arcade previews).`);
} finally {
  await vite.close();
}
