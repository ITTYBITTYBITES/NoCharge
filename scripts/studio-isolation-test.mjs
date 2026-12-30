/**
 * Studio isolation checks (docs/studio/architecture.md §5,
 * docs/studio/monetization-and-compliance.md §4).
 *
 *   node scripts/studio-isolation-test.mjs              # source + build-output checks (needs dist/)
 *   node scripts/studio-isolation-test.mjs --source-only # source checks only (fast loop)
 *
 * Source scope is `src/studio/**` plus the registration seams in
 * `src/App.tsx`, `src/entry-server.tsx`, `src/site.ts`, and `docs/studio/**`.
 * Build-output scope is Studio-attributable artifacts only: prerendered
 * Studio documents and the JS chunks whose manifest keys live under
 * `src/studio/`. Main-site chunks legitimately contain the approved
 * main-site ad code and are out of scope here.
 */
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceOnly = process.argv.includes('--source-only');
const studioDir = path.join(root, 'src/studio');
const distDir = path.join(root, 'dist');

async function collectFiles(directory, extensions) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(full, extensions);
    return extensions.some((ext) => entry.name.endsWith(ext)) ? [full] : [];
  }));
  return nested.flat();
}

const rel = (file) => path.relative(root, file);

// --- Banned third-party advertising surface (Studio must contain none) ---
const BANNED_AD_PATTERNS = [
  /adsterra/iu,
  /bauval\.org/iu,
  /highperformanceformat/iu,
  /atOptions/u,
  /adsbygoogle/iu,
  /googlesyndication/iu,
  /doubleclick/iu,
  /data-ad-slot/u,
  /AdSlot\b/u,
  /ArticleAdPortals/u,
  /adPreconnect/u,
  /integrations\/advertising/u,
  /VITE_H5_ADS_ENABLED/u,
  /h5GamesAds/iu,
  /\bh5\b[-\s]?(games?|ads?)/iu,
  /game[- ]ads/iu,
  /invoke\w*Popunder/iu,
  /socialBarInvokeBreak/iu,
];

const BANNED_IMPORT_PATTERNS = [
  /styles\.css/u,
  /editorial\.css/u,
  /design-system\/tokens\.css/u,
  /theme\/event-palettes\.css/u,
  /layouts\/SiteLayout/u,
  /components\/(SiteHeader|SiteFooter|ConsentBanner|AdSlot|ArticleAdPortals)/u,
  /content\/(registry|loaders|catalogCache)/u,
];

const studioFiles = await collectFiles(studioDir, ['.ts', '.tsx', '.css']);
assert.ok(studioFiles.length >= 8, `studio source tree is present (found ${studioFiles.length} files)`);
const studioSources = new Map();
for (const file of studioFiles) studioSources.set(file, await readFile(file, 'utf8'));

// Per-file source isolation: no banned ad surface, no global-CSS or
// main-layout/catalog imports, no third-party origins, no console calls.
for (const [file, source] of studioSources) {
  for (const pattern of BANNED_AD_PATTERNS) {
    assert.ok(!pattern.test(source), `${rel(file)} contains banned advertising surface (${pattern})`);
  }
  for (const pattern of BANNED_IMPORT_PATTERNS) {
    assert.ok(!pattern.test(source), `${rel(file)} imports a banned main-site module (${pattern})`);
  }
  assert.ok(!/https?:\/\//u.test(source), `${rel(file)} references an external origin`);
  assert.ok(!/console\.(log|warn|error|info|debug)/u.test(source), `${rel(file)} must not log to the console`);
  for (const match of source.matchAll(/from\s+['"]([^'"]+\.css)['"]/gu)) {
    assert.equal(match[1], './studio.css', `${rel(file)} may import only the scoped studio stylesheet (saw ${match[1]})`);
  }
  if (!file.endsWith(path.join('data', 'artworkManifest.ts'))) {
    assert.ok(!/\bfetch\(/u.test(source), `${rel(file)} must not fetch; only artworkManifest.ts loads per-artwork data`);
  }
}

// studio.css: --st-* tokens only, every selector scoped, no @import.
const studioCssFile = path.join(studioDir, 'studio.css');
const studioCss = studioSources.get(studioCssFile);
assert.ok(studioCss, 'src/studio/studio.css exists');
assert.ok(!/@import/u.test(studioCss), 'studio.css must not @import any stylesheet');
for (const match of studioCss.matchAll(/(?<![\w-])(--[a-zA-Z-]+)\s*:/gu)) {
  assert.ok(match[1].startsWith('--st-'), `studio.css defines non-Studio token ${match[1]}`);
}
for (const token of ['--st-paper: #f6f3ec', '--st-mat: #18181b', '--st-sheet: #ffffff']) {
  assert.ok(studioCss.toLowerCase().includes(token), `studio.css defines ${token} (Quiet Drafting Table)`);
}
const cssWithoutComments = studioCss.replace(/\/\*[\s\S]*?\*\//gu, '');
for (const match of cssWithoutComments.matchAll(/([^{}]+)\{/gu)) {
  const selectorGroup = match[1].trim();
  if (selectorGroup.startsWith('@')) continue;
  for (const selector of selectorGroup.split(',').map((part) => part.trim()).filter(Boolean)) {
    assert.ok(selector.startsWith('.studio-shell'), `studio.css selector is not scoped under .studio-shell: ${selector}`);
  }
}

// --st-* tokens are defined and consumed only inside src/studio/.
const allSrcFiles = await collectFiles(path.join(root, 'src'), ['.ts', '.tsx', '.css']);
for (const file of allSrcFiles) {
  if (file === studioCssFile) continue;
  const source = await readFile(file, 'utf8');
  assert.ok(!/(?<![\w-])--st-[\w-]+\s*:/u.test(source), `${rel(file)} defines a --st-* token outside studio.css`);
  if (!file.startsWith(studioDir)) {
    assert.ok(!source.includes('var(--st-'), `${rel(file)} consumes a Studio token outside src/studio/`);
  }
}

// Registration seams: routes, standalone layout branch, shell records.
const appSource = await readFile(path.join(root, 'src/App.tsx'), 'utf8');
for (const marker of [
  "studioHome: () => import('./studio/routes/StudioHome')",
  "studioHub: () => import('./studio/routes/ColorStudioHub')",
  "studioArtwork: () => import('./studio/routes/ArtworkWorkspace')",
  'path="/studio/color-studio/art/:slug/"',
  '<StudioLayout>{content}</StudioLayout>',
  'isStudioPathname',
]) {
  assert.ok(appSource.includes(marker), `src/App.tsx registers Studio seam: ${marker}`);
}
assert.ok(!appSource.includes("withCatalogWarm('studio"), 'Studio loaders must not warm main-site catalogs');

const entrySource = await readFile(path.join(root, 'src/entry-server.tsx'), 'utf8');
for (const routeId of ['studioHome', 'studioHub', 'studioArtwork']) {
  assert.ok(entrySource.includes(`case '${routeId}':`), `src/entry-server.tsx serves ${routeId}`);
}

const siteSource = await readFile(path.join(root, 'src/site.ts'), 'utf8');
for (const marker of ['studioPages', 'studioArtworkPages', 'STUDIO_HUB_INDEXABLE', "path: '/studio/'", "path: '/studio/color-studio/'"]) {
  assert.ok(siteSource.includes(marker), `src/site.ts registers Studio prerender seam: ${marker}`);
}
// The /studio/ entry route is the indexable canonical entry; the hub record
// stays gated on STUDIO_HUB_INDEXABLE (12 webReady sheets).
assert.ok(/pageSEO\('\/studio\/',[^)]*,\s*true\)/u.test(siteSource), 'src/site.ts marks the /studio/ entry route indexable');
assert.ok(siteSource.includes("pageSEO('/studio/color-studio/',"), 'src/site.ts keeps the Color Studio hub on its gated record');

// Continue strip: client-side probe only, hidden until a save exists.
const continueSource = studioSources.get(path.join(studioDir, 'ContinueStrip.tsx')) ?? '';
assert.ok(continueSource.includes('useState<StudioContinueTarget | null>(null)'), 'ContinueStrip starts hidden');
assert.ok(continueSource.includes('if (!target) return null;'), 'ContinueStrip renders nothing without a save');
const probeSource = studioSources.get(path.join(studioDir, 'storage', 'studioStorageProbe.ts')) ?? '';
assert.ok(probeSource.includes("'nocharge-studio'"), 'probe uses the contracted IndexedDB name');
assert.ok(probeSource.includes("'nc-studio:backup-pointer:v1'"), 'probe reads the contracted localStorage backup pointer');

// Hub threshold constant stays aligned with architecture.md §2.5.
const hubIndexSource = studioSources.get(path.join(studioDir, 'data', 'studioHubIndex.ts')) ?? '';
assert.ok(hubIndexSource.includes('STUDIO_HUB_MIN_INDEXABLE_SHEETS = 12'), 'hub indexable threshold is 12 webReady sheets');

// Workspace fixes (Part 1): reliable ⋯ menu, honest Save feedback,
// zero-seam Fill guard, canvas-only print, immersive mode, accurate copy.
const workspaceFixSource = studioSources.get(path.join(studioDir, 'routes', 'ArtworkWorkspace.tsx')) ?? '';
assert.ok(workspaceFixSource.includes('onClick={() => setOverflowOpen((open) => !open)}'), '⋯ button toggles the overflow menu');
assert.ok(workspaceFixSource.includes('aria-expanded={overflowOpen}'), '⋯ button announces its expanded state');
assert.ok(/\.studio-workbar\s*\{[^}]*overflow-x:\s*clip/u.test(studioCss), 'workbar clips horizontally without trapping the dropdown menu in a scroll box');
assert.ok(/\.studio-workbar__title\s*\{[^}]*min-width:\s*0/u.test(studioCss), 'workbar title may shrink instead of pushing ⋯ out of reach');
assert.ok(/\.studio-menu\s*\{[^}]*z-index:\s*30/u.test(studioCss), 'dropdown menu stacks above the zoom-transformed stage');
assert.ok(workspaceFixSource.includes("useState<'idle' | 'saving' | 'saved' | 'error'>"), 'Save button tracks saving/saved/error feedback state');
assert.ok(workspaceFixSource.includes("'Saving…'") && workspaceFixSource.includes("'Saved ✓'"), 'Save button shows Saving… then Saved ✓');
assert.ok(workspaceFixSource.includes("setSaveState(saved ? 'saved' : 'error')"), 'Save outcome drives the button feedback state');
assert.ok(/\.studio-workstatus\s*\{[^}]*white-space:\s*normal/u.test(studioCss), 'save feedback text wraps instead of ellipsis-clipping');
assert.ok(workspaceFixSource.includes('This sheet has no seams to fill — nothing changed.'), 'zero-seam Fill all seams reports a no-op status');
assert.ok(workspaceFixSource.includes('This sheet has no seams to clear — nothing changed.'), 'zero-seam Clear all seams reports a no-op status');
assert.ok(!workspaceFixSource.includes('{manifest.hasSeams ? ('), 'Fill/Clear all seams stays reachable on zero-seam sheets');
assert.ok(workspaceFixSource.includes('onClick={fillAllSeams}'), 'Fill all seams handler stays wired');
assert.ok(workspaceFixSource.includes('Print sheet…') && workspaceFixSource.includes('window.print()'), '⋯ menu offers Print sheet via window.print()');
assert.ok(workspaceFixSource.includes('handleDownloadPrintablePdf'), 'overflow menu keeps the Printable PDF export');
const printCss = studioCss.slice(studioCss.lastIndexOf('@media print'));
assert.ok(printCss.includes('.studio-workbar') && /display:\s*none/u.test(printCss), 'print stylesheet hides the workbar chrome');
assert.ok(printCss.includes('.studio-controls') && printCss.includes('.studio-stage'), 'print stylesheet shows only the stage canvas');
assert.ok(workspaceFixSource.includes('Full-screen coloring') && workspaceFixSource.includes('studio-workspace--immersive'), '⋯ menu toggles mobile immersive mode');
assert.ok(studioCss.includes('.studio-workspace--immersive .studio-controls'), 'immersive mode compacts the bottom dock');
const studioHomeSource = studioSources.get(path.join(studioDir, 'routes', 'StudioHome.tsx')) ?? '';
assert.ok(studioHomeSource.includes('saves stay on this device only'), '/studio/ states that saves stay on device');
assert.ok(!studioHomeSource.includes('same family of sheets'), '/studio/ does not claim Printables holds the coloring-sheet family');
assert.ok(studioHomeSource.includes('puzzles, games, and worksheets'), '/studio/ describes /printables/ as puzzles, games, and worksheets');

// Source link integrity: every absolute Studio-emitted target resolves to a
// registered route, a dynamic artwork/printable prefix, or a fragment.
const ALLOWED_LITERAL_TARGETS = new Set(['/', '/studio/', '/studio/color-studio/', '/printables/', '/about/']);
const ALLOWED_DYNAMIC_PREFIXES = ['/studio/color-studio/art/', '/printables/'];
function assertResolvableTarget(raw, where) {
  const target = raw.split(/[?#]/u)[0];
  if (raw.startsWith('#')) return;
  if (ALLOWED_LITERAL_TARGETS.has(target)) return;
  const prefix = target.split('${')[0];
  if (ALLOWED_DYNAMIC_PREFIXES.some((dynamic) => prefix.startsWith(dynamic))) return;
  assert.fail(`${where} links to unregistered target ${raw}`);
}
for (const [file, source] of studioSources) {
  if (file.endsWith('.css')) continue;
  for (const match of source.matchAll(/\b(?:href|to)="(#[^"]*|\/[^"]*)"/gu)) {
    assertResolvableTarget(match[1], rel(file));
  }
  for (const match of source.matchAll(/\b(?:href|to)=\{`(\/[^`]*)`\}/gu)) {
    assertResolvableTarget(match[1], rel(file));
  }
  assert.ok(!/\b(?:href|to)=\{studioArtworkPath\(/u.test(source) || file.endsWith('ColorStudioHub.tsx'), `${rel(file)} artwork links go through studioArtworkPath`);
}

// Locked contract defaults present in the living docs.
const contracts = await readFile(path.join(root, 'docs/studio/contracts.md'), 'utf8');
for (const marker of ['paletteOverrides', '0 = unfilled', '~500', '>800', '5 auto-managed records', '0..1 per Studio sheet in v1']) {
  assert.ok(contracts.includes(marker), `contracts.md locks default: ${marker}`);
}
const pipeline = await readFile(path.join(root, 'docs/studio/pipeline.md'), 'utf8');
for (const marker of ['1500px', '3×3', '5×5', '0.05%', 'Edge-bleeding']) {
  assert.ok(pipeline.includes(marker), `pipeline.md locks default: ${marker}`);
}
const drift = await readFile(path.join(root, 'docs/studio/drift-log.md'), 'utf8');
assert.ok((drift.match(/^\| 2026-/gmu) ?? []).length >= 3, 'drift-log records bootstrap + scaffold amendments');
assert.ok(drift.includes('contract defaults') && drift.includes('PR #1 scaffold (shell)'), 'drift-log names the scaffold batches');

// Polish-pass guards (2026-12-26): silent saves, no archive downloads,
// viewport-locked desk, Studio-scoped theme, Printable PDF naming.
for (const [file, source] of studioSources) {
  assert.ok(!/storage\.persist\(/u.test(source), `${rel(file)} must not request a storage-persistence upgrade`);
  assert.ok(!/\.zip\b/iu.test(source), `${rel(file)} must not reference archive downloads`);
}
assert.ok(studioCss.includes('100dvh'), 'studio.css locks the desk to the dynamic viewport height');
assert.ok(studioCss.includes('[data-st-theme="dark"]'), 'studio.css scopes dark tokens under the Studio shell attribute');
assert.ok(studioCss.includes('--st-surface:'), 'studio.css defines the UI surface token (sheet stays --st-sheet white)');
const themeSource = studioSources.get(path.join(studioDir, 'studioTheme.tsx')) ?? '';
assert.ok(themeSource.includes('nocharge.studio.theme'), 'Studio theme persists under its scoped localStorage key');
const layoutSource = studioSources.get(path.join(studioDir, 'StudioLayout.tsx')) ?? '';
assert.ok(layoutSource.includes('data-st-theme={theme}'), 'shell stamps the Studio-scoped theme attribute');
const workspaceSource = studioSources.get(path.join(studioDir, 'routes', 'ArtworkWorkspace.tsx')) ?? '';
assert.ok(workspaceSource.includes('Printable PDF'), 'blank export is labelled Printable PDF');
assert.ok(workspaceSource.includes('-printable.pdf'), 'printable export filename uses the -printable suffix');
assert.ok(!workspaceSource.includes('Blank outline PDF'), 'old blank-PDF label is gone');
assert.ok(!workspaceSource.includes('Colored PDF'), 'colored PDF export was dropped in favor of PNG');
assert.ok(workspaceSource.includes('ResizeObserver'), 'workspace auto-fits via ResizeObserver');
assert.ok(workspaceSource.includes('renderMediumSwitch()'), 'palette tray offers the Classic / Wax Crayon / Colored Pencil switcher');
assert.ok(workspaceSource.includes('writeStoredMediumId(next)'), 'medium choice persists locally');
assert.ok(workspaceSource.includes("trackStudioInteraction(manifest.slug, 'palette_switch'"), 'palette switches emit the consent-gated Studio event');
assert.ok(workspaceSource.includes("'first_fill'") && workspaceSource.includes("'print'") && workspaceSource.includes("'export'"), 'sheet interactions (first fill / print / export) emit Studio events');
assert.ok(workspaceSource.includes('studio-stage__texture'), 'medium finish renders on a stage texture layer');
assert.ok(/@media print[^]*studio-stage__texture[^}]*display:\s*none/u.test(studioCss), 'print hides the medium texture layer (clean paper output)');
const codecSource = studioSources.get(path.join(studioDir, 'engine', 'codec.ts')) ?? '';
assert.ok(codecSource.includes("'#c='"), 'compact share marker #c= exists alongside legacy #s=');

console.log(`Studio source isolation checks passed for ${studioFiles.length} files (CSS scope, ad boundary, registration seams, Continue probe, source links, locked docs).`);

if (sourceOnly) {
  console.log('Studio build-output checks SKIPPED (--source-only); full dist verification runs at the final PR checkpoint.');
} else {
  const studioHtmlFiles = [
    path.join(distDir, 'studio/index.html'),
    path.join(distDir, 'studio/color-studio/index.html'),
  ];
  // Indexing split: the /studio/ entry route is indexable and canonical;
  // the Color Studio hub stays noindex,follow until it passes 12 webReady sheets.
  const expectedStudioRobots = new Map([
    [path.join(distDir, 'studio/index.html'), 'index,follow'],
    [path.join(distDir, 'studio/color-studio/index.html'), 'noindex,follow'],
  ]);
  for (const file of studioHtmlFiles) {
    await access(file);
    const html = await readFile(file, 'utf8');
    assert.ok(html.includes('studio-shell'), `${rel(file)} renders the standalone Studio shell`);
    assert.ok(!html.includes('class="site-shell'), `${rel(file)} does not render the main site shell`);
    const expectedRobots = expectedStudioRobots.get(file);
    assert.ok(html.includes(`name="robots" content="${expectedRobots}"`), `${rel(file)} robots is ${expectedRobots}`);
    for (const pattern of BANNED_AD_PATTERNS) {
      assert.ok(!pattern.test(html), `${rel(file)} contains banned advertising surface (${pattern})`);
    }
  }

  const sitemap = await readFile(path.join(distDir, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('https://nocharge.net/studio/</loc>'), 'the indexable /studio/ entry route is in the sitemap');
  assert.ok(!sitemap.includes('https://nocharge.net/studio/color-studio/</loc>'), 'the noindex Color Studio hub stays out of the sitemap');

  const manifest = JSON.parse(await readFile(path.join(distDir, '.vite/manifest.json'), 'utf8'));
  const studioChunks = Object.entries(manifest).filter(([key, chunk]) => key.startsWith('src/studio/') || String(chunk.src ?? '').startsWith('src/studio/'));
  assert.ok(studioChunks.length > 0, 'build emits Studio-attributable chunks');
  for (const [key, chunk] of studioChunks) {
    const js = await readFile(path.join(distDir, chunk.file), 'utf8');
    for (const pattern of BANNED_AD_PATTERNS) {
      assert.ok(!pattern.test(js), `Studio chunk ${key} contains banned advertising surface (${pattern})`);
    }
  }

  // Prerendered Studio link integrity against the built route inventory.
  const builtRoutes = new Set(['/']);
  for (const file of await collectFiles(distDir, ['index.html'])) {
    const route = `/${path.relative(distDir, file).replace(/index\.html$/u, '')}`;
    builtRoutes.add(route.endsWith('/') ? route : `${route}/`);
  }
  for (const file of studioHtmlFiles) {
    const html = await readFile(file, 'utf8');
    for (const match of html.matchAll(/href="(\/[^"]*)"/gu)) {
      const target = match[1].split(/[?#]/u)[0];
      // Bundled assets and static public files (favicons etc.) are
      // files, not routes — verify they were built, don't route-match.
      if (target.startsWith('/assets/') || /\.[^/]+$/u.test(target)) {
        await access(path.join(distDir, target));
        continue;
      }
      // Studio artwork routes are dynamic-only below 12 webReady
      // sheets (architecture.md §2.5), so the hub legitimately links
      // routes with no prerendered document yet.
      const isDynamicStudioArtwork = /^\/studio\/color-studio\/art\/[^/]+\/$/u.test(target);
      assert.ok(
        builtRoutes.has(target) || isDynamicStudioArtwork,
        `${rel(file)} links to unbuilt route ${target}`,
      );
    }
  }
  console.log(`Studio build-output checks passed (${studioHtmlFiles.length} documents, ${studioChunks.length} chunks, sitemap exclusion, built-link integrity).`);
}
