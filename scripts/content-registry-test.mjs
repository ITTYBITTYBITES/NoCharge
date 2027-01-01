import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const NOCHARGE_FACEBOOK_URL = 'https://www.facebook.com/nochargenet/';
const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

const htmlEntities = (value) => value
  .replaceAll('&amp;', '&')
  .replaceAll('&quot;', '"')
  .replaceAll('&#39;', "'")
  .replaceAll('&#x27;', "'")
  .replaceAll('&lt;', '<')
  .replaceAll('&gt;', '>');

function htmlPathForRoute(route) {
  const parts = route.split('/').filter(Boolean);
  return parts.length ? path.join(dist, ...parts, 'index.html') : path.join(dist, 'index.html');
}

function matches(html, pattern) {
  return [...html.matchAll(pattern)];
}

function graphNodes(structuredData, type) {
  const nodes = Array.isArray(structuredData?.['@graph']) ? structuredData['@graph'] : [structuredData];
  return nodes.filter((node) => node && (node['@type'] === type || Array.isArray(node['@type']) && node['@type'].includes(type)));
}

try {
  await vite.ssrLoadModule('/src/content/registry.test.ts');
  const [site, registry, search, assetRegistry, app, setupContent, articlesContent, homeDiscovery] = await Promise.all([
    vite.ssrLoadModule('/src/site.ts'),
    vite.ssrLoadModule('/src/content/registry.ts'),
    vite.ssrLoadModule('/src/search/index.ts'),
    vite.ssrLoadModule('/src/assets/assetRegistry.ts'),
    vite.ssrLoadModule('/src/App.tsx'),
    vite.ssrLoadModule('/src/content/setupContent.ts'),
    vite.ssrLoadModule('/src/content/articleContent.ts'),
    vite.ssrLoadModule('/src/content/homeDiscovery.ts'),
  ]);

  const progressRegistry = await vite.ssrLoadModule('/src/lib/arcadeProgressRegistry.ts');
  const arcadeAliasTargets = progressRegistry.PROGRESS_GAME_ALIASES;
  const canonicalArcadeSlug = (slug) => arcadeAliasTargets[slug] ?? slug;
  const redirectPlan = JSON.parse(await readFile(path.join(root, 'scripts', 'fixtures', 'content-audit', 'redirect-plan.json'), 'utf8'));
  const pathParityManifest = JSON.parse(await readFile(path.join(root, 'scripts', 'fixtures', 'content-audit', 'v1-live-parity-manifest.json'), 'utf8'));
  assert.equal(redirectPlan.routeDecisions.length, 42, 'the legacy route ledger retains all 16 tools and 26 game guides');
  assert.equal(new Set(redirectPlan.routeDecisions.map((decision) => decision.legacyPath)).size, 42, 'the legacy ledger contains one unique decision per tool or guide route');
  const toolDecisions = redirectPlan.routeDecisions.filter((decision) => decision.contentType === 'tool');
  const guideDecisions = redirectPlan.routeDecisions.filter((decision) => decision.contentType === 'guide');
  assert.equal(toolDecisions.length, 16, 'all 16 legacy tools have explicit URL decisions');
  assert.equal(guideDecisions.length, 26, 'all 26 legacy game-guide URLs remain explicitly reviewed');
  for (const decision of toolDecisions) {
    assert.equal(decision.v2Status, 'published', `${decision.slug} has a published same-path V2 tool`);
    assert.equal(decision.action, 'retain-same-canonical-path', `${decision.slug} retains its canonical route`);
    assert.equal(decision.targetPath, decision.legacyPath, `${decision.slug} has no redirect hop`);
    assert.equal(decision.httpRedirect, null, `${decision.slug} has no HTTP redirect`);
    assert.equal(registry.getPublishedBySlug('tools', decision.slug)?.slug, decision.slug, `${decision.slug} resolves from the V2 tool registry`);
  }
  for (const decision of guideDecisions) {
    const canonicalSlug = canonicalArcadeSlug(decision.slug);
    assert.equal(decision.v2Status, 'published', `${decision.slug} has a published V2 Arcade replacement`);
    assert.equal(decision.action, 'permanent-redirect-to-canonical-arcade-route', `${decision.slug} maps directly from the old game guide to its canonical Arcade route`);
    assert.equal(decision.targetPath, `/arcade/${canonicalSlug}/`, `${decision.slug} targets its one-hop canonical Arcade route (PR 3 aliases point straight at the primary, never chain)`);
    assert.equal(decision.httpRedirect, 301, `${decision.slug} proposes one permanent redirect, not a chain`);
    assert.equal(registry.getPublishedBySlug('arcade', canonicalSlug)?.slug, canonicalSlug, `${decision.slug} resolves from the published Arcade registry via its canonical slug ${canonicalSlug}`);
  }
  const proposedRedirects = redirectPlan.permanentRedirects;
  assert.equal(proposedRedirects.length, 59, 'the proposal lists 26 original game-guide redirects plus 33 named Batch 3 path decisions');
  assert.equal(new Set(proposedRedirects.map(({ from }) => from)).size, 59, 'every proposed redirect has a unique exact source path');
  const gameRedirects = proposedRedirects.filter(({ from }) => from.startsWith('/games/'));
  const learnRedirects = proposedRedirects.filter(({ from }) => from.startsWith('/learn/'));
  const dailyRedirects = proposedRedirects.filter(({ from }) => from === '/daily/');
  assert.equal(gameRedirects.length, 26, 'all 26 legacy game detail paths have a specific same-slug Arcade redirect proposal');
  assert.equal(learnRedirects.length, 6, 'six Learn topic paths map to named, directly relevant current V2 articles');
  assert.equal(dailyRedirects.length, 1, 'the single live daily path maps directly to the current Word Loom daily game');
  for (const redirect of gameRedirects) {
    const slug = redirect.from.split('/').filter(Boolean).at(-1);
    const canonicalSlug = canonicalArcadeSlug(slug);
    assert.equal(redirect.to, `/arcade/${canonicalSlug}/`, `${redirect.from} maps directly to its canonical Arcade route`);
    assert.equal(registry.getPublishedBySlug('arcade', canonicalSlug)?.slug, canonicalSlug, `${redirect.from} has a published Arcade replacement`);
  }
  const expectedLearnRedirects = {
    '/learn/browser-games-without-accounts/': '/articles/free-browser-games-no-account/',
    '/learn/local-storage-scoring/': '/articles/where-high-scores-go/',
    '/learn/unblocked-vs-no-account/': '/articles/free-browser-games-no-account/',
    '/learn/untimed-play/': '/articles/untimed-puzzle-games-in-the-browser/',
    '/learn/what-is-pass-and-play/': '/articles/two-player-games-one-device/',
    '/learn/what-is-quiet-arcade/': '/articles/what-quiet-arcade-means-at-nocharge/',
  };
  for (const redirect of learnRedirects) assert.equal(redirect.to, expectedLearnRedirects[redirect.from], `${redirect.from} has an individually named topical target`);
  assert.equal(dailyRedirects[0].to, '/arcade/word-loom/', 'the current daily route points directly to the active Word Loom daily game');
  assert.ok(proposedRedirects.every((redirect) => redirect.status === 301 && redirect.decisionStatus === 'approved-not-applied' && !redirect.from.includes('*') && !redirect.from.includes('**')), 'all 59 exact-path 301 decisions are approved but remain inactive');
  assert.equal(redirectPlan.explicitRetirements.length, 19, 'the other 19 paths have explicit no-redirect retirement recommendations');
  assert.equal(new Set(redirectPlan.explicitRetirements.map(({ path: route }) => route)).size, 19, 'each proposed retirement is a unique exact path');
  assert.ok(redirectPlan.explicitRetirements.every((retirement) => retirement.disposition === 'explicit-retirement-no-redirect' && retirement.decisionStatus === 'approved-no-redirect' && retirement.httpOutcome === '410-if-supported-otherwise-normal-404'), 'all 19 retirements are individually approved, documented, and remain non-redirects');
  assert.equal(redirectPlan.summary.samePathPublishedReplacements, 16, 'redirect summary reflects all same-path tool replacements');
  assert.equal(redirectPlan.summary.canonicalArcadeRouteReplacements, 52, '52 game-guide/game paths target their published canonical Arcade routes');
  assert.equal(redirectPlan.summary.additionalLivePathRedirectsProposed, 33, 'the 52-path decision adds 33 exact redirect proposals');
  assert.equal(redirectPlan.summary.explicitRetirementsNoRedirect, 19, 'redirect summary separately counts 19 no-redirect retirements');
  assert.equal(redirectPlan.summary.livePathAccountingUnclassified, 0, 'all 52 previously missing paths now have an individual disposition');
  assert.equal(redirectPlan.summary.deferredNoRedirectRoutes, 0, 'no legacy game-guide route remains deferred after the full rebuild');
  assert.equal(redirectPlan.summary.permanentRedirectsProposed, 59, 'the plan counts all original and new redirect proposals');
  assert.equal(redirectPlan.planStatus, 'approved-plan-not-applied', 'approved route decisions remain inactive until a separate Cloudflare operation');
  assert.deepEqual(redirectPlan.approvalRecord.scope, { exactV2LivePaths: 285, exactPath301Proposals: 59, noRedirectRetirements: 19, totalLivePaths: 363, unclassified: 0 }, 'the approval record covers all 363 live paths');
  assert.equal(pathParityManifest.userApprovalRecord.routeDispositions.redirect301ProposalsApprovedNotApplied, 59, 'the parity manifest records approved inactive 301 decisions');
  assert.equal(pathParityManifest.userApprovalRecord.policies.shop.robots, 'noindex,follow', 'the hidden Shop approval retains noindex');
  assert.equal(pathParityManifest.userApprovalRecord.policies.privacy.robots, 'index,follow', 'the approved Privacy indexing decision is recorded');
  assert.equal(pathParityManifest.userApprovalRecord.policies.terms.robots, 'index,follow', 'the approved Terms indexing decision is recorded');
  assert.equal(pathParityManifest.accounting.livePathsTotal, 363, 'the parity manifest records the complete live path inventory');
  assert.equal(pathParityManifest.accounting.exactV2Routes, 285, 'the parity manifest retains the verified exact-route count');
  assert.equal(pathParityManifest.accounting.proposedRedirectMatches, 59, 'the parity manifest records 59 exact redirect sources');
  assert.equal(pathParityManifest.accounting.explicitRetirementsNoRedirect, 19, 'the parity manifest records the 19 path-specific retirements');
  assert.equal(pathParityManifest.accounting.livePathsTotal, 363, 'the manifest carries the complete unique live sitemap count');
  assert.equal(pathParityManifest.accounting.explicitRetirementsNoRedirect, 19, 'the manifest counts no-redirect retirements as a separate disposition');
  assert.equal(pathParityManifest.accounting.missingUnaccounted, 0, 'no live path remains unclassified');
  assert.deepEqual(pathParityManifest.crawlSummary.v2PathClassificationCounts, {
    'exact-v2-route': 285,
    'proposed-redirect': 59,
    'explicit-retirement-no-redirect': 19,
    'missing-unaccounted': 0,
  }, 'the crawl summary separates explicit retirements from unclassified gaps');
  assert.equal(pathParityManifest.pathDispositionPlan.redirects.length, 33, 'the parity manifest carries each of the 33 new explicit redirect decisions');
  assert.equal(pathParityManifest.pathDispositionPlan.retirements.length, 19, 'the parity manifest carries each proposed retirement separately');
  assert.deepEqual(
    [...pathParityManifest.pathDispositionPlan.retirements.map(({ path: route }) => route)].sort(),
    [...redirectPlan.explicitRetirements.map(({ path: route }) => route)].sort(),
    'the parity manifest and redirect plan agree on every no-redirect retirement path',
  );
  assert.equal(pathParityManifest.pathDispositionPlan.noCatchAll, true, 'the route disposition plan prohibits catch-all redirects');
  assert.match(pathParityManifest.pathDispositionPlan.activationStatus, /NOT ACTIVE/iu, 'the path-disposition plan explicitly records that no redirect rule is active');
  assert.equal(app.pageRouteIdForPath('/advertising/'), 'advertising', 'the public advertising path resolves to its dedicated route component');
  assert.equal(app.pageRouteIdForPath('/advertising'), 'advertising', 'the advertising route resolver normalizes a missing trailing slash');
  assert.ok(site.indexablePaths.includes('/advertising/'), 'the current V2 advertising disclosure remains in the canonical sitemap');
  assert.ok(site.indexablePaths.includes('/privacy/'), 'Privacy is approved for indexing and sitemap inclusion');
  assert.ok(site.indexablePaths.includes('/terms/'), 'Terms is approved for indexing and sitemap inclusion');
  assert.equal(redirectPlan.currentV2Snapshot.publishedDetailRoutes, registry.getPublishedEntries().length, 'redirect ledger is synchronized with the live V2 registry count');
  assert.equal(redirectPlan.currentV2Snapshot.prerenderedPages, site.prerenderPages.length, 'redirect ledger records the current complete prerender route count');
  assert.equal(redirectPlan.currentV2Snapshot.baseLocaleCanonicalSitemapUrls, site.indexablePaths.length, 'redirect ledger records the unlocalized canonical path inventory');
  assert.equal(registry.getPublishedEntries().length, redirectPlan.postPr134Baseline.publishedDetailRoutes + 1 + 36 + 12 + 4 + 18 + 2 + 38 + 2 + 38 + 76 + 2 + 60 + 2 + 54 + 2 + 89 + 2 + 55 + 2 + 69 + 2 + 143 + 142 - 3, 'the PR 3 Arcade consolidations remove three canonical detail routes (mini-sudoku, freecell, memory-match become one-hop aliases), and the Prompt 4 logic leaves (60 sheets) and two kit guides (2) are counted, and the Prompt 5 Bridges, Loop and Number Path leaves (54 sheets) and two kit guides (2) are counted last; the follow-up adds one guide, the 36 planner starter sheets, 12 dice/design sheets, the Game Level Design guides and sheets (4 guides, 18 printables), and the Nonogram and Word Search overhaul (2 kit guides, 38 net new printable sheets after the two inline records were replaced), and the Dots & Boxes and Tic-Tac-Toe overhaul (2 guides, 38 net new printable sheets), and the A06, T03, T04 and W08 leaf expansion (76 new printable sheets), and the Sketchbook Warm-Up and Fleet Night kit guides (2 guides), and the Prompt 5 Bridges, Loop and Number Path leaves (54 sheets and 2 kit guides), and the Prompt 6 Tabletop & Game Night T05-T10 completion (89 sheets and 2 kit guides), and the Prompt 7 Words & Language W03-W05-W09 completion (55 sheets and 2 kit guides), and the Prompt 8 Words & Language W02, W06, W07 and W10 completion (69 sheets and 2 kit guides), the Planning & Logs O02-O10 completion (143 sheets), and the Art & Design A01-A05, A07-A09 completion (142 sheets)');
  assert.equal(site.prerenderPages.length, redirectPlan.postPr134Baseline.prerenderedPages + 1 + 36 + 12 + 4 + 18 + 2 + 38 + 2 + 38 + 76 + 1 + 2 + site.studioPages.length + 62 + 54 + 2 + 89 + 2 + 55 + 2 + 69 + 2 + 143 + 142 - 3, 'the PR 3 Arcade consolidations remove three canonical prerendered detail pages (their alias documents are inventoried separately), and the prerender inventory grows by one page after PR #134, the 36 planner starter sheets, 12 dice/design sheets, the Game Level Design routes, the Nonogram and Word Search overhaul (2 guides, 38 net sheets), the Dots & Boxes and Tic-Tac-Toe overhaul (2 guides, 38 net sheets), the A06, T03, T04 and W08 leaf expansion (76 sheets), the Printable Kits subpage, the Studio shell pages, and the Prompt 6 Tabletop & Game Night T05-T10 completion (89 sheets and 2 kit guides), and the Prompt 7 Words & Language W03-W05-W09 completion (55 sheets and 2 kit guides), and the Prompt 8 Words & Language W02, W06, W07 and W10 completion (69 sheets and 2 kit guides), the Planning & Logs O02-O10 completion (143 sheets), and the Art & Design A01-A05, A07-A09 completion (142 sheets)');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsExactV2Route, 285, 'the current audit retains 285 exact live-path matches');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsProposedRedirect, 59, 'the current path ledger contains 59 proposed redirects');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsWithoutRouteOrProposedRedirect, 19, 'the only live paths lacking both a V2 route and redirect are the 19 explicit retirements');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsExplicitlyRetiredNoRedirect, 19, 'the current path ledger separately identifies 19 explicit no-redirect retirements');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsDispositioned, 52, 'all 52 previously unaccounted paths have explicit decisions');
  assert.equal(redirectPlan.currentV2Snapshot.livePathsUnresolved, 0, 'no live path is left undispositioned');
  assert.ok(setupContent.setupArticleCatalog.length > 0, 'the Quiet Setup library retains a published detail inventory');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupPages, setupContent.setupArticleCatalog.length, 'the route ledger matches the source Quiet Setup catalog');
  assert.equal(site.quietSetupPages.length, setupContent.setupArticleCatalog.length, 'every Quiet Setup source detail receives prerender and SEO records');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupFeedItems, setupContent.setupArticleCatalog.length, 'the route ledger matches the source Quiet Setup feed inventory');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupAmazonLinkInstances, 289, 'the route ledger records 284 historical and five new Amazon link instances');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupAmazonSearchUrls, 111, 'the route ledger records 109 historical and two new Amazon search URLs');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupAmazonLinkedPages, 200, 'the route ledger records 195 historical and five newly linked Setup articles');
  assert.equal(redirectPlan.currentV2Snapshot.quietSetupNonAmazonPages, 10, 'ten Setup articles remain without Amazon links');
  assert.ok(articlesContent.articleCatalogEntries.length > 0, 'the Articles library has a published detail inventory');
  assert.equal(redirectPlan.currentV2Snapshot.articleDetailPages, articlesContent.articleCatalogEntries.length, 'the route ledger matches the source Article catalog');
  assert.equal(site.articlePrerenderPages.length, articlesContent.articleCatalogEntries.length, 'every source Article detail receives prerender and SEO records');
  const articleHubCount = site.editorialHubPages.filter((page) => page.path === '/articles/').length;
  const quietSetupHubCount = site.editorialHubPages.filter((page) => page.path === '/setup/').length;
  assert.equal(redirectPlan.currentV2Snapshot.articleHubPages, articleHubCount, 'the route ledger matches the generated Articles hub inventory');
  assert.equal(site.editorialHubPages.length, articleHubCount + quietSetupHubCount, 'each Article and Quiet Setup hub receives a prerender record');
  assert.equal(app.pageRouteIdForPath('/articles/'), 'articlesHub', 'the Articles hub resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/articles/registry-facts/'), 'articleDetail', 'an Article detail path resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/setup/'), 'setupHub', 'the Quiet Setup hub resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/setup/60-keyboards-and-arrow-key-access/'), 'setupDetail', 'a migrated Quiet Setup path resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/printables/'), 'printablesHub', 'the Printables hub resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/printables/categories/puzzles-logic/'), 'printablesCategory', 'a printable category path resolves to its dedicated route');
  assert.equal(app.pageRouteIdForPath('/printables/moonlit-6x6-sudoku/'), 'printableDetail', 'a printable sheet path resolves to its dedicated route');
  assert.equal(site.printableCategoryPages.length, 6, 'each published printable category receives an indexable prerender record');
  assert.deepEqual(
    [...redirectPlan.currentV2Snapshot.publishedToolSlugs].sort(),
    registry.getPublishedBySection('tools').map((entry) => entry.slug).sort(),
    'redirect ledger lists every current published tool slug, including the two V2-only tools',
  );
  assert.deepEqual(
    [...redirectPlan.currentV2Snapshot.publishedArcadeSlugs].sort(),
    registry.getPublishedBySection('arcade').map((entry) => entry.slug).sort(),
    'redirect ledger records every currently published Arcade title',
  );
  assert.deepEqual(
    [...redirectPlan.currentV2Snapshot.publishedExperienceSlugs].sort(),
    registry.getPublishedBySection('experiences').map((entry) => entry.slug).sort(),
    'redirect ledger records each static app/release showcase and editorial overview',
  );
  assert.deepEqual(
    [...redirectPlan.currentV2Snapshot.publishedGuideSlugs].sort(),
    registry.getPublishedBySection('guides').map((entry) => entry.slug).sort(),
    'redirect ledger records every currently published Guide, including the printable support articles',
  );
  assert.deepEqual(
    [...redirectPlan.currentV2Snapshot.publishedPrintableSlugs].sort(),
    registry.getPublishedBySection('printables').map((entry) => entry.slug).sort(),
    'redirect ledger records every published printable sheet slug',
  );
  for (const section of registry.CONTENT_SECTIONS) {
    assert.equal(redirectPlan.currentV2Snapshot.publishedCounts[section.id], registry.getPublishedBySection(section.id).length, `redirect ledger has the current ${section.id} count`);
  }

  const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
  const sitemapPaths = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net([^<]*)<\/loc>/g)].map((match) => match[1]);
  assert.equal(redirectPlan.currentV2Snapshot.canonicalSitemapUrls, sitemapPaths.length, 'redirect ledger records all canonical sitemap URLs, including localized variants');
  const pathDispositionPages = pathParityManifest.pages.filter((page) => page.pathDisposition);
  const pathRedirectBySource = new Map(redirectPlan.permanentRedirects.map((redirect) => [redirect.from, redirect]));
  assert.equal(pathDispositionPages.length, 52, 'each formerly missing path has an individual disposition in the live-page manifest');
  assert.equal(new Set(pathDispositionPages.map((page) => page.path)).size, 52, 'the 52 individual dispositions use unique live source paths');
  assert.equal(pathParityManifest.pathDispositionPlan.redirects.length + pathParityManifest.pathDispositionPlan.retirements.length, 52, 'per-path redirects and retirements cover the complete 52-path gap');
  assert.deepEqual(
    [...pathParityManifest.accounting.redirectMatches.map(({ from }) => from)].sort(),
    [...redirectPlan.permanentRedirects.map(({ from }) => from)].sort(),
    'the manifest and redirect plan agree on every one of the 59 proposed sources',
  );
  for (const disposition of pathParityManifest.pathDispositionPlan.redirects) {
    const page = pathParityManifest.pages.find((candidate) => candidate.path === disposition.from);
    const planned = pathRedirectBySource.get(disposition.from);
    assert.ok(page && planned, `${disposition.from} appears in the live manifest and proposed redirect plan`);
    assert.equal(page.pathDisposition.type, 'proposed-redirect', `${disposition.from} is classified as a redirect proposal`);
    assert.equal(page.pathDisposition.targetPath, disposition.to, `${disposition.from} has a consistent one-hop target`);
    assert.equal(planned.to, disposition.to, `${disposition.from} target matches the redirect plan`);
    assert.equal(disposition.decisionStatus, 'approved-not-applied', `${disposition.from} is approved but not activated`);
    assert.ok(site.prerenderPaths.includes(disposition.to), `${disposition.from} target is a built V2 route`);
    assert.ok(site.indexablePaths.includes(disposition.to) && sitemapPaths.includes(disposition.to), `${disposition.from} target is canonical and indexable`);
    await access(htmlPathForRoute(disposition.to));
  }
  for (const retirement of pathParityManifest.pathDispositionPlan.retirements) {
    const page = pathParityManifest.pages.find((candidate) => candidate.path === retirement.path);
    assert.ok(page, `${retirement.path} remains in the full live inventory`);
    assert.equal(page.pathDisposition.type, 'explicit-retirement-no-redirect', `${retirement.path} is explicitly marked for retirement`);
    assert.equal(page.pathDisposition.targetPath, null, `${retirement.path} has no substitute redirect destination`);
    assert.equal(retirement.decisionStatus, 'approved-no-redirect', `${retirement.path} retirement is approved with no redirect`);
    assert.equal(retirement.httpOutcome, '410-if-supported-otherwise-normal-404', `${retirement.path} has a specific no-redirect outcome`);
    assert.ok(!site.prerenderPaths.includes(retirement.path), `${retirement.path} is not presented as a V2 route`);
    assert.ok(!pathRedirectBySource.has(retirement.path), `${retirement.path} is not captured by a redirect proposal`);
  }
  assert.equal(pathParityManifest.accounting.exactV2Routes + pathParityManifest.accounting.proposedRedirectMatches + pathParityManifest.accounting.explicitRetirementsNoRedirect, 363, 'exact routes, redirect proposals, and explicit retirements account for every live path');
  assert.equal(site.toolEmbedPages.length, registry.getPublishedBySection('tools').length, 'every published tool receives a separate noindex embed document');
  assert.equal(site.publishedContentPages.length, registry.getPublishedEntries().length, 'every published registry entry automatically creates a detail prerender/SEO route');
  assert.equal(new Set(registry.getPublishedEntries().map((entry) => entry.slug)).size, registry.getPublishedEntries().length, 'published registry slugs are unique');
  assert.equal(new Set(site.publishedContentPages.map((page) => page.path)).size, site.publishedContentPages.length, 'published detail routes are unique');
  assert.deepEqual(
    new Set(site.publishedContentPages.map((page) => page.path)),
    new Set(registry.getPublishedContentRoutePaths()),
    'detail prerender paths are derived from the published registry rather than a manual route list',
  );
  assert.ok(sitemapPaths.length > 0, 'the canonical sitemap retains published canonical routes');
  assert.equal(sitemapPaths.length, redirectPlan.postPr134Baseline.sitemapUrls + 1 + 36 + 12 + 4 + 18 + 2 + 38 + 2 + 38 + 76 + 1 + 2 + 62 + 54 + 2 + 89 + 2 + 55 + 2 + 69 + 2 + 143 + 1 + 142 - 3, 'the PR 3 Arcade consolidations remove three canonical sitemap URLs, and the guide, the 36 planner starter sheets, 12 dice/design sheets, the Game Level Design guides and sheets, and the Nonogram and Word Search overhaul (2 guides, 38 net sheets), and the Dots & Boxes and Tic-Tac-Toe overhaul (2 guides, 38 net sheets), the 76 leaf expansion sheets and the Printable Kits subpage, the Prompt 5 leaves (54 sheets and 2 kit guides), the Prompt 6 Tabletop & Game Night completion (89 sheets and 2 kit guides), the Prompt 7 Words & Language completion (55 sheets and 2 kit guides), the Prompt 8 Words & Language completion (69 sheets and 2 kit guides), the Planning & Logs O02-O10 completion (143 sheets), the Art & Design A01-A05, A07-A09 completion (142 sheets), and the indexable /studio/ entry route add canonical sitemap URLs after PR #134');
  assert.equal(new Set(sitemapPaths).size, sitemapPaths.length, 'the canonical sitemap has no duplicate routes');
  for (const route of ['/arcade/trophies/', '/arcade/sync/']) assert.ok(sitemapPaths.includes(route), `${route} is prerendered and indexed`);
  const localeIds = ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'];
  const localizedPaths = ['/', '/arcade/', '/tools/', '/about/', '/advertising/', '/privacy/', '/terms/'];
  const expectedLocalizedSitemapUrls = (localeIds.length - 1) * localizedPaths.length;
  assert.equal(sitemapPaths.length, site.indexablePaths.length + expectedLocalizedSitemapUrls, 'canonical sitemap URLs equal the base-locale paths plus every localized chrome route');
  for (const base of localizedPaths) {
    for (const locale of localeIds) {
      const route = locale === 'en' ? base : base === '/' ? `/${locale}/` : `/${locale}${base}`;
      const html = await readFile(htmlPathForRoute(route), 'utf8');
      assert.ok(html.includes(`<html lang="${locale}"`), `${route} has the correct document language`);
      assert.ok(html.includes(`rel="canonical" href="https://nocharge.net${route}"`), `${route} is self canonical`);
      if (locale === 'pt-BR') assert.ok(html.includes('Início'), `${route} prerenders Portuguese chrome`);
      if (locale === 'ru') assert.ok(html.includes('Главная'), `${route} prerenders Russian chrome`);
      if (locale === 'it') assert.ok(html.includes('Strumenti'), `${route} prerenders Italian chrome`);
      if (locale === 'hi') assert.ok(html.includes('होम'), `${route} prerenders Hindi chrome`);
      assert.ok(html.includes('<h1') && !html.includes('<!--app-html-->'), `${route} has crawlable page content`);
      const sitemapEntry = sitemap.split('<url>').find((entry) => entry.includes(`<loc>https://nocharge.net${route}</loc>`));
      assert.ok(sitemapEntry, `${route} is present in sitemap`);
      for (const alternate of [...localeIds, 'x-default']) {
        const target = alternate === 'en' || alternate === 'x-default' ? base : base === '/' ? `/${alternate}/` : `/${alternate}${base}`;
        assert.ok(sitemapEntry.includes(`hreflang="${alternate}" href="https://nocharge.net${target}"`), `${route} sitemap links to ${alternate}`);
        assert.ok(html.includes(`hreflang="${alternate}" href="https://nocharge.net${target}"`), `${route} links to ${alternate}`);
      }
    }
  }
  for (const locale of ['pt-BR', 'hi', 'ru', 'it']) {
    const llms = await readFile(path.join(dist, locale, 'llms.txt'), 'utf8');
    for (const base of localizedPaths) assert.ok(llms.includes(`https://nocharge.net/${locale}${base}`));
  }
  const phase3Localized = ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'].flatMap((loc) => ['/', '/arcade/', '/tools/', '/about/', '/advertising/', '/privacy/', '/terms/'].map((bp) => bp === '/' ? `/${loc}/` : `/${loc}${bp}`));
  assert.deepEqual(
    [...sitemapPaths].sort(),
    [...site.indexablePaths, ...phase3Localized].sort(),
    'the sitemap contains exactly the direct canonical paths plus Phase 3 localized paths',
  );
  for (const route of site.indexablePaths) {
    assert.ok(sitemapPaths.includes(route), `published/indexable route ${route} appears in sitemap.xml`);
  }

  const publishedPaths = new Set(site.prerenderPages.map((page) => page.path));
  const prerenderedHtml = new Map();
  const structuredDataByPath = new Map();
  for (const route of site.prerenderPages.map((page) => page.path)) {
    const html = await readFile(htmlPathForRoute(route), 'utf8');
    prerenderedHtml.set(route, html);
    for (const file of ['favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png']) {
      assert.ok(html.includes(`${file}?v=2`), `${route} uses the cache-busted V2 ${file}`);
    }
    if (route.startsWith('/experiences/')) {
      for (const [, rawHref, rawLabel] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/giu)) {
        const href = htmlEntities(rawHref);
        const label = htmlEntities(rawLabel.replace(/<[^>]*>/gu, '')).trim();
        const target = new URL(href, 'https://nocharge.net');
        assert.ok(!(target.origin === 'https://nocharge.net' && target.pathname.replace(/\/?$/u, '/') === route
          && /(?:visit.*official|official.*(?:site|website))/iu.test(label)), `${route} has no self-referential official-site CTA`);
      }
      assert.equal(matches(html, /<a\b[^>]*\bhref="https:\/\/(?:www\.)?amazon\.com\//giu).length, 0, `${route} has no Amazon affiliate anchors`);
      assert.ok(!html.includes('data-affiliate-disclosure=') && !html.includes('data-amazon-paid-link='), `${route} has no affiliate disclosure or paid-link marker`);
      assert.ok(!html.includes('tag=nochargenet-20'), `${route} has no Amazon Associate tag`);
    }
    const internalShopAnchors = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/giu)].map(([, href]) => href);
    assert.ok(internalShopAnchors.every((href) => !href.startsWith('/shop/')), `${route} has no active Shop anchor`);
    assert.ok(!html.includes('https://store.nocharge.net'), `${route} has no external store destination`);
    const jsonLdScripts = matches(html, /<script\s+id="structured-data"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/giu);
    assert.ok(jsonLdScripts.length <= 1, `at most one static JSON-LD script is emitted on ${route}`);
    if (jsonLdScripts.length === 1) {
      let structuredData;
      try {
        structuredData = JSON.parse(jsonLdScripts[0][1]);
      } catch (error) {
        assert.fail(`static JSON-LD is valid JSON on ${route}: ${String(error)}`);
      }
      assert.equal(structuredData['@context'], 'https://schema.org', `JSON-LD declares schema.org context on ${route}`);
      const schemaNodes = Array.isArray(structuredData['@graph']) ? structuredData['@graph'] : [structuredData];
      const nodeIds = schemaNodes.map((node) => node?.['@id']).filter(Boolean);
      assert.equal(new Set(nodeIds).size, nodeIds.length, `JSON-LD graph has no duplicate entity IDs on ${route}`);
      for (const node of schemaNodes) {
        if (Array.isArray(node?.['@type'])) {
          assert.equal(new Set(node['@type']).size, node['@type'].length, `JSON-LD node has no repeated @type values on ${route}`);
        }
      }
      structuredDataByPath.set(route, structuredData);
    }
  }

  for (const setupArticle of setupContent.setupArticleCatalog) {
    const structuredData = structuredDataByPath.get(setupArticle.path);
    const nodes = Array.isArray(structuredData?.['@graph']) ? structuredData['@graph'] : [];
    const webpageNodes = graphNodes(structuredData, 'WebPage');
    const articleNodes = graphNodes(structuredData, 'Article');
    const breadcrumbNodes = graphNodes(structuredData, 'BreadcrumbList');
    const canonical = `https://nocharge.net${setupArticle.path}`;
    assert.ok(structuredData, `Quiet Setup has prerendered JSON-LD: ${setupArticle.path}`);
    assert.equal(webpageNodes.length, 1, `Quiet Setup graph has one WebPage entity: ${setupArticle.path}`);
    assert.equal(articleNodes.length, 1, `Quiet Setup graph has one Article entity: ${setupArticle.path}`);
    assert.equal(breadcrumbNodes.length, 1, `Quiet Setup graph has one BreadcrumbList: ${setupArticle.path}`);
    const webpage = webpageNodes[0];
    const article = articleNodes[0];
    const breadcrumb = breadcrumbNodes[0];
    const localIds = nodes.map((node) => node['@id']).filter(Boolean);
    assert.equal(new Set(localIds).size, localIds.length, `Quiet Setup graph has no duplicate entity IDs: ${setupArticle.path}`);
    assert.equal(webpage.url, canonical, `Quiet Setup WebPage URL is canonical: ${setupArticle.path}`);
    assert.equal(article.url, canonical, `Quiet Setup Article URL is canonical: ${setupArticle.path}`);
    assert.equal(article.headline, setupArticle.title, `Quiet Setup Article headline matches the visible title: ${setupArticle.path}`);
    assert.equal(article.description, setupArticle.description, `Quiet Setup Article description matches its metadata: ${setupArticle.path}`);
    assert.equal(article.datePublished, setupArticle.publishedAt, `Quiet Setup Article publication date is present: ${setupArticle.path}`);
    assert.equal(article.dateModified, setupArticle.updatedAt, `Quiet Setup Article modification date is present: ${setupArticle.path}`);
    assert.equal(article.articleSection, setupArticle.topic, `Quiet Setup Article topic is present: ${setupArticle.path}`);
    assert.equal(article.image, `https://nocharge.net${setupArticle.image}`, `Quiet Setup Article image is the visible absolute artwork URL: ${setupArticle.path}`);
    assert.equal(article.author?.['@id'], 'https://nocharge.net/#organization', `Quiet Setup Article author resolves to the NoCharge entity: ${setupArticle.path}`);
    assert.equal(article.publisher?.['@id'], 'https://nocharge.net/#organization', `Quiet Setup Article publisher resolves to the NoCharge entity: ${setupArticle.path}`);
    assert.equal(article.mainEntityOfPage?.['@id'], webpage['@id'], `Quiet Setup Article points to its WebPage: ${setupArticle.path}`);
    assert.equal(webpage.mainEntity?.['@id'], article['@id'], `Quiet Setup WebPage points to its Article: ${setupArticle.path}`);
    assert.equal(webpage.breadcrumb?.['@id'], breadcrumb['@id'], `Quiet Setup WebPage references its breadcrumb: ${setupArticle.path}`);
    assert.equal(webpage.isPartOf?.['@id'], 'https://nocharge.net/#website', `Quiet Setup WebPage belongs to the canonical website entity: ${setupArticle.path}`);
    const crumbs = breadcrumb.itemListElement;
    assert.deepEqual(crumbs.map(({ position }) => position), [1, 2, 3], `Quiet Setup breadcrumb positions are consecutive: ${setupArticle.path}`);
    assert.deepEqual(crumbs.map(({ name }) => name), ['Home', 'Quiet Setup', setupArticle.title], `Quiet Setup breadcrumb names match the visible hierarchy: ${setupArticle.path}`);
    assert.deepEqual(crumbs.map(({ item }) => item), [
      'https://nocharge.net/',
      'https://nocharge.net/setup/',
      canonical,
    ], `Quiet Setup breadcrumb URLs form the canonical hierarchy: ${setupArticle.path}`);
    assert.ok(crumbs.every(({ item }) => /^https:\/\/nocharge\.net\//u.test(item)), `Quiet Setup breadcrumbs contain absolute first-party URLs: ${setupArticle.path}`);
  }

  const articlesHubHtml = prerenderedHtml.get('/articles/');
  const setupHubHtml = prerenderedHtml.get('/setup/');
  assert.ok(articlesHubHtml?.includes('class="articles-page"'), 'the Articles hub renders its imported library');
  assert.ok(setupHubHtml?.includes('class="setup-index"'), 'the Quiet Setup hub renders its imported topic and guide directory');
  assert.ok(setupHubHtml?.includes('class="setup-disclosure"') && setupHubHtml.includes('As an Amazon Associate I earn from qualifying purchases.'), 'the Quiet Setup hub discloses optional Amazon Associates links and the exact qualifying-purchases statement');
  assert.ok(setupHubHtml?.includes('href="/setup/feed.xml"'), 'the Quiet Setup hub links to its RSS feed');
  assert.equal(matches(setupHubHtml ?? '', /class="setup-card"/gu).length, setupContent.setupArticleCatalog.length, 'the Quiet Setup hub lists every source detail guide');
  const setupFeedGrid = setupHubHtml?.match(/<div class="feed-grid">([\s\S]*?)<\/div><\/section>/u)?.[1] ?? '';
  const hubCardSlugs = [...setupFeedGrid.matchAll(/<a href="\/setup\/([^/]+)\/"/gu)].map(([, slug]) => slug);
  const expectedHubCardSlugs = [...setupContent.setupArticleCatalog]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt, 'en') || left.path.localeCompare(right.path, 'en'))
    .map(({ slug }) => slug);
  assert.deepEqual(hubCardSlugs, expectedHubCardSlugs, 'Quiet Setup cards are ordered newest first with a stable canonical-route tie break');
  const latestSetupSlugs = setupContent.setupArticleCatalog.filter(({ updatedAt }) => updatedAt === '2026-12-19').map(({ slug }) => slug).sort();
  assert.deepEqual(expectedHubCardSlugs.slice(0, 5).sort(), latestSetupSlugs, 'the five revised articles surface first on the Quiet Setup hub');
  assert.ok(articlesHubHtml?.includes('href="/articles/registry-facts/"'), 'the Articles hub links to the Registry facts article');
  for (const article of articlesContent.articleCatalogEntries) {
    const html = prerenderedHtml.get(article.path);
    assert.ok(html?.includes(`data-article-page="${article.slug}"`), `Article detail is prerendered with its slug: ${article.path}`);
    assert.ok(site.indexablePaths.includes(article.path) && sitemapPaths.includes(article.path), `Article detail is canonical and indexable: ${article.path}`);
    const externalArticleHrefs = [...(html ?? '').matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/giu)].map(([, href]) => htmlEntities(href));
    const facebookFooterLinks = externalArticleHrefs.filter((href) => href === NOCHARGE_FACEBOOK_URL);
    assert.equal(facebookFooterLinks.length, 1, `Article detail renders only the approved NoCharge Facebook footer link: ${article.path}`);
    assert.deepEqual(externalArticleHrefs.filter((href) => href !== NOCHARGE_FACEBOOK_URL), [], `Article detail has no unapproved third-party outbound anchors: ${article.path}`);
  }
  const nonAmazonSetupHtml = prerenderedHtml.get('/setup/a-low-noise-desk-setup/');
  assert.ok(nonAmazonSetupHtml?.includes('class="setup-article"'), 'the representative non-Amazon Setup detail is rendered');
  assert.ok(!/<a\b[^>]*href="https:\/\/(?:www\.)?amazon\.com\//iu.test(nonAmazonSetupHtml ?? ''), 'the non-Amazon Setup detail contains no Amazon paid link');
  const feedXml = await readFile(path.join(dist, 'setup', 'feed.xml'), 'utf8');
  assert.equal(matches(feedXml, /<item>/gu).length, setupContent.setupArticleCatalog.length, 'the generated Quiet Setup RSS feed contains every source detail guide');
  assert.ok(feedXml.includes('<link>https://nocharge.net/setup/</link>') && feedXml.includes('https://nocharge.net/setup/feed.xml'), 'the RSS channel and self link use canonical URLs');

  const advertisingHtml = prerenderedHtml.get('/advertising/');
  const contactHtml = prerenderedHtml.get('/contact/');
  const privacyHtml = prerenderedHtml.get('/privacy/');
  const termsHtml = prerenderedHtml.get('/terms/');
  assert.ok(advertisingHtml, 'the current V2 advertising disclosure route is prerendered');
  assert.ok(advertisingHtml.includes('data-advertising-status=\"current-v2-adsterra-display\"'), 'the disclosure route identifies the current Adsterra display state');
  assert.ok(advertisingHtml.includes('NoCharge serves standard display banners through Adsterra'), 'the disclosure clearly states that V2 serves Adsterra display banners');
  assert.ok(advertisingHtml.includes('allow-top-navigation') && advertisingHtml.includes('sandboxed frame'), 'the disclosure explains the sandboxed ad frames and the denied top-level navigation');
  assert.ok(advertisingHtml.includes('AdSense and H5 Games Ads placements and adapters remain dormant'), 'AdSense and H5 placements are explicitly dormant');
  assert.ok(advertisingHtml.includes('Amazon Associates in Quiet Setup') && advertisingHtml.includes('nochargenet-20'), 'the disclosure identifies the approved Amazon Associates program and tag');
  assert.ok(advertisingHtml.includes('As an Amazon Associate I earn from qualifying purchases.'), 'the disclosure carries the exact qualifying-purchases statement');
  assert.ok(htmlEntities(advertisingHtml).includes('rel="sponsored noopener noreferrer"') && advertisingHtml.includes('(paid link)'), 'the disclosure documents the visible paid-link label and exact rel contract');
  assert.ok(!/href="https:\/\/(?:www\.)?amazon\./iu.test(advertisingHtml), 'the disclosure route describes but does not add an Amazon outbound link');
  assert.equal(site.getPageSEO('/advertising/').robots, 'index,follow', 'the current advertising disclosure remains indexable');
  assert.ok(site.getPageSEO('/advertising/').description.includes('Adsterra') && site.getPageSEO('/advertising/').description.includes('AdSense and H5 Games Ads remain dormant') && site.getPageSEO('/advertising/').description.includes('Amazon Associates links'),
    'advertising SEO metadata describes Adsterra, dormant AdSense/H5 networks, and the optional Quiet Setup links');
  assert.ok(sitemapPaths.includes('/advertising/'), 'the advertising disclosure is present in the generated sitemap');
  assert.ok(contactHtml && privacyHtml && termsHtml, 'Contact, Privacy, and Terms routes are prerendered');
  assert.ok(contactHtml.includes('href="mailto:hello@nocharge.net"') && contactHtml.includes('accessibility-barrier reports only'), 'Contact preserves the public accessibility reporting address for that limited purpose');
  assert.ok(contactHtml.includes('No general contact form or support inbox is live.') && contactHtml.includes('No response time is promised.'), 'Contact does not imply a general support channel or a response guarantee');
  assert.ok(!/does not provide a live contact form or email address/iu.test(contactHtml), 'Contact does not contradict the published Accessibility reporting address');
  assert.ok(privacyHtml.includes('hello@nocharge.net') && privacyHtml.includes('for accessibility-barrier reports only') && privacyHtml.includes('does not provide a general contact form, support inbox, or privacy-request channel'), 'Privacy limits the email address to accessibility-barrier reports and distinguishes it from general support and privacy requests');
  assert.ok(privacyHtml.includes('through your email provider'), 'Privacy explains that sending a report email happens outside in-page game and tool processing');
  assert.ok(privacyHtml.includes('Some Quiet Setup articles contain optional Amazon Associates links') && privacyHtml.includes('As an Amazon Associate I earn from qualifying purchases.'), 'Privacy discloses optional Quiet Setup links and the exact Associate statement');
  assert.ok(!/href="https:\/\/(?:www\.)?amazon\.com\//iu.test(privacyHtml), 'Privacy describes Amazon as a separate destination without adding an Amazon outbound link');
  assert.ok(!privacyHtml.includes('data-privacy-content-status='), 'Privacy has no obsolete review-required marker');
  assert.ok(privacyHtml.includes('nocharge-theme') && privacyHtml.includes('nocharge-seasonal-mode'), 'Privacy names both browser-local theme preference keys');
  assert.ok(privacyHtml.includes('nocharge-locale') && privacyHtml.includes('footer language selector'), 'Privacy discloses the interface-language key and its footer selector');
  assert.ok(privacyHtml.includes('Accept-Language') && privacyHtml.includes('stay in English for now'), 'Privacy documents the no-sniffing behavior and the Phase 1 English copy boundary');
  assert.ok(privacyHtml.includes('brc_act1_state') && privacyHtml.includes('brc_act1_mute'), 'Privacy names Barn Road Chronicles local save and audio keys');
  assert.ok(privacyHtml.includes('optional call sign') && privacyHtml.includes('does not send those values to a NoCharge game service'), 'Privacy describes local-only BRC game data');
  assert.ok(privacyHtml.includes('Twenty Forty-Eight stores its best score and highest tile'), 'Privacy discloses local game records');
  assert.ok(privacyHtml.includes('does not operate a server-side database for Arcade play or tool entries'), 'Privacy states the no-account/no-game-database boundary');
  assert.ok(privacyHtml.includes('G-GYQ8TEM6DS') && privacyHtml.includes('nocharge:consent') && privacyHtml.includes('180 days') && privacyHtml.includes('Analytics Settings'), 'Privacy discloses consent-gated GA4, region-aware defaults, 180-day decline expiration, and footer opt-out');
  assert.ok(privacyHtml.includes('Adsterra') && privacyHtml.includes('sandboxed frame') && privacyHtml.includes('allow-top-navigation'),
    'Privacy discloses the Adsterra banners, their sandbox, and the denied top-level navigation');
  assert.ok(privacyHtml.includes('cookies') && privacyHtml.includes('browser’s settings'), 'Privacy explains how visitors manage cookies and ad preferences in browser settings');
  assert.ok(privacyHtml.includes('AdSense and H5 Games Ads placements and adapters remain dormant'), 'Privacy keeps AdSense and H5 Games Ads disclosed as dormant');
  assert.ok(!privacyHtml.includes('/shop/') && !privacyHtml.includes('store.nocharge.net') && privacyHtml.includes('Google Play') && privacyHtml.includes('itch.io') && privacyHtml.includes('YouTube player is created only after you press its Play button'), 'Privacy describes click-only Experience destinations without store references');
  assert.ok(!/incomplete|scaffold|approved source text is still required|review-required/iu.test(privacyHtml), 'Privacy contains no obsolete placeholder or review wording');
  assert.equal(site.getPageSEO('/privacy/').robots, 'index,follow', 'Privacy is approved for indexing');
  assert.ok(site.getPageSEO('/privacy/').description.includes('local browser preferences'), 'Privacy SEO metadata describes current browser-storage behavior');
  assert.ok(sitemapPaths.includes('/privacy/'), 'Privacy is included in the sitemap');
  assert.ok(!termsHtml.includes('data-terms-content-status='), 'Terms has no obsolete review-required marker');
  assert.ok(termsHtml.includes('browser Arcade') && termsHtml.includes('client-side utilities') && termsHtml.includes('Quiet Setup'), 'Terms describes the browser Arcade, client-side utilities, and Quiet Setup');
  assert.ok(termsHtml.includes('Quiet Setup may include optional direct Amazon Associates links') && termsHtml.includes('As an Amazon Associate I earn from qualifying purchases.'), 'Terms discloses optional Amazon Associates links and the exact Associate statement');
  assert.ok(!termsHtml.includes('/shop/') && !termsHtml.includes('store.nocharge.net') && termsHtml.includes('Experience links'), 'Terms removes the hidden Shop handoff and describes Experience links');
  assert.ok(termsHtml.includes('locally hosted game') && termsHtml.includes('static Android release showcases') && termsHtml.includes('app-specific legal routes'), 'Terms distinguishes the local game, app showcases, and app-specific policies');
  assert.ok(!/unfinished|scaffold|placeholder|review-required/iu.test(termsHtml), 'Terms contains no obsolete placeholder or review wording');
  assert.equal(site.getPageSEO('/terms/').robots, 'index,follow', 'Terms is approved for indexing');
  assert.ok(site.getPageSEO('/terms/').description.includes('local HTML5 Experience'), 'Terms SEO metadata describes the current V2 scope');
  assert.ok(sitemapPaths.includes('/terms/'), 'Terms is included in the sitemap');
  assert.equal(app.pageRouteIdForPath('/contact/'), 'contact', 'the Contact route remains a distinct site page');
  assert.ok(site.getPageSEO('/contact/').description.includes('accessibility-barrier reports'), 'Contact SEO describes the limited reporting channel');
  assert.equal(app.pageRouteIdForPath('/privacy/'), 'privacy', 'the public site-wide Privacy path uses the public policy page');
  assert.equal(app.pageRouteIdForPath('/terms/'), 'terms', 'the public site-wide Terms path uses the public policy page');
  assert.equal(app.pageRouteIdForPath('/privacy/coosjoint/'), 'appLegal', 'the app-specific Google Play Privacy route remains separate');
  assert.equal(app.pageRouteIdForPath('/terms/coosjoint/'), 'appLegal', 'the app-specific Google Play Terms route remains separate');

  const parityManifest = JSON.parse(await readFile(path.join(root, 'scripts', 'fixtures', 'content-audit', 'v1-live-parity-manifest.json'), 'utf8'));
  const setupEvidencePages = parityManifest.pages.filter((page) => page.path.startsWith('/setup/') && page.hasAmazonLink);
  assert.equal(setupEvidencePages.length, 195, 'the audited historical scope has 195 Amazon-linked Quiet Setup articles');
  // The parity manifest is a frozen V1 crawl and preserves its original tag/rel.
  // Strip only the historical tag to compare destinations; current output below
  // is checked separately against the approved tag and exact rel contract.
  const expectedAmazonDestinations = new Set();
  const expectedAmazonLinkCounts = new Map();
  let expectedAmazonLinkCount = 0;
  for (const evidence of setupEvidencePages) {
    expectedAmazonLinkCounts.set(evidence.path, evidence.amazonLinks.length);
    for (const historicalLink of evidence.amazonLinks) {
      const destination = new URL(historicalLink.href);
      destination.searchParams.delete('tag');
      expectedAmazonDestinations.add(destination.toString());
      expectedAmazonLinkCount += 1;
    }
  }
  assert.equal(expectedAmazonLinkCount, 284, 'the audited historical scope contains exactly 284 Amazon link instances');
  assert.equal(expectedAmazonDestinations.size, 109, 'the audited historical scope contains exactly 109 distinct Amazon search destinations');

  const amazonAnchorsIn = (markup) => [...markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/giu)]
    .filter(([, attributes]) => /\bhref="https:\/\/(?:www\.)?amazon\.com\//iu.test(attributes));
  const linkedSetupPaths = new Set(setupEvidencePages.map((page) => page.path));
  const restoredAmazonDestinations = new Set();
  let restoredAmazonLinkCount = 0;
  for (const evidence of setupEvidencePages) {
    const slug = evidence.path.split('/').filter(Boolean).at(-1);
    const article = await setupContent.loadSetupArticle(slug);
    assert.ok(article, `source content is migrated for ${evidence.path}`);
    assert.equal(article.path, evidence.path, `migrated content retains the exact path ${evidence.path}`);
    const html = prerenderedHtml.get(evidence.path);
    assert.ok(html, `Quiet Setup route is prerendered: ${evidence.path}`);
    assert.ok(site.indexablePaths.includes(evidence.path) && sitemapPaths.includes(evidence.path), `Quiet Setup route is indexable and in the sitemap: ${evidence.path}`);
    const articleHtml = html.match(/<article\b[^>]*class="[^"]*\bsetup-article\b[^"]*"[^>]*>[\s\S]*?<\/article>/u)?.[0];
    assert.ok(articleHtml, `semantic Setup article is rendered as static HTML: ${evidence.path}`);
    const amazonAnchors = amazonAnchorsIn(articleHtml);
    const sourceAmazonAnchors = amazonAnchorsIn(article.articleHtml);
    assert.equal(amazonAnchors.length, evidence.amazonLinks.length, `rendered Amazon link count matches the historical audit for ${evidence.path}`);
    assert.equal(sourceAmazonAnchors.length, evidence.amazonLinks.length, `source Amazon link count matches the historical audit for ${evidence.path}`);
    assert.ok(articleHtml.includes('data-affiliate-disclosure="true"') && articleHtml.includes('data-disclosure-networks="amazon"'), `the article identifies its Amazon affiliate disclosure: ${evidence.path}`);
    assert.ok(articleHtml.includes('No purchase is required to use the advice.'), `the article keeps its baseline no-purchase FAQ copy: ${evidence.path}`);
    assert.ok(!articleHtml.includes('Amazon links are broad search starting points, not endorsements; prices and availability can change.'), `restoration leaves the baseline non-affiliate evidence copy intact: ${evidence.path}`);
    const disclosureStart = articleHtml.indexOf('data-affiliate-disclosure="true"');
    const disclosureEnd = articleHtml.indexOf('</aside>', disclosureStart);
    const firstPaidLinkAttribute = articleHtml.indexOf('data-amazon-paid-link=');
    const firstPaidLink = articleHtml.lastIndexOf('<a ', firstPaidLinkAttribute);
    assert.ok(disclosureStart >= 0 && disclosureEnd > disclosureStart && disclosureEnd < firstPaidLink, `the Amazon disclosure precedes the first paid link: ${evidence.path}`);
    const disclosure = articleHtml.slice(disclosureStart, disclosureEnd);
    assert.ok(disclosure.includes('This article contains Amazon affiliate links'), `the disclosure explains the qualifying-purchase commission: ${evidence.path}`);
    assert.ok(disclosure.includes('As an Amazon Associate I earn from qualifying purchases.'), `the disclosure includes the exact Associate statement: ${evidence.path}`);
    assert.equal((articleHtml.match(/As an Amazon Associate I earn from qualifying purchases\./gu) ?? []).length, 1, `the exact Associate statement appears once per linked article: ${evidence.path}`);
    assert.equal((articleHtml.match(/class="new-tab-cue"/gu) ?? []).length, amazonAnchors.length, `each paid link has a visible new-tab cue: ${evidence.path}`);
    assert.ok(!/\bdata-[a-z0-9-]*-merchants(?:=|\s|>)/iu.test(articleHtml), `Quiet Setup carries no retired merchant metadata on ${evidence.path}`);
    assert.ok(!/<(?:script|iframe)\b/iu.test(articleHtml), `the article has no embedded third-party runtime on ${evidence.path}`);
    assert.ok(!/<source\b/iu.test(articleHtml), `the article has no unmirrored responsive-image source on ${evidence.path}`);

    for (const [anchorIndex, [, attributes, innerHtml]] of amazonAnchors.entries()) {
      const href = attributes.match(/\bhref="([^"]+)"/iu)?.[1];
      const rel = attributes.match(/\brel="([^"]*)"/iu)?.[1];
      const target = attributes.match(/\btarget="([^"]*)"/iu)?.[1];
      assert.ok(href, `Amazon link ${anchorIndex + 1} has a direct href on ${evidence.path}`);
      const url = new URL(htmlEntities(href));
      assert.equal(url.protocol, 'https:', `Amazon link ${anchorIndex + 1} uses HTTPS on ${evidence.path}`);
      assert.ok(['amazon.com', 'www.amazon.com'].includes(url.hostname), `Amazon link ${anchorIndex + 1} goes directly to Amazon.com on ${evidence.path}`);
      assert.equal(url.pathname, '/s', `Amazon link ${anchorIndex + 1} remains a direct category-search link on ${evidence.path}`);
      assert.equal(url.searchParams.getAll('k').length, 1, `Amazon link ${anchorIndex + 1} has one search query on ${evidence.path}`);
      assert.deepEqual(url.searchParams.getAll('tag'), ['nochargenet-20'], `Amazon link ${anchorIndex + 1} uses only the approved Associate tag on ${evidence.path}`);
      assert.deepEqual([...url.searchParams.keys()].sort(), ['k', 'tag'], `Amazon link ${anchorIndex + 1} carries no extra tracking parameters on ${evidence.path}`);
      assert.equal(rel, 'sponsored noopener noreferrer', `Amazon link ${anchorIndex + 1} has exactly the required rel value on ${evidence.path}`);
      assert.equal(target, '_blank', `Amazon link ${anchorIndex + 1} opens in a new tab on ${evidence.path}`);
      assert.ok(/\bclass="paid-link"/u.test(attributes) && /\bdata-amazon-paid-link(?:="")?/u.test(attributes), `Amazon link ${anchorIndex + 1} is marked as a paid link on ${evidence.path}`);
      const visibleText = htmlEntities(innerHtml.replace(/<[^>]*>/gu, '')).replace(/\s+/gu, ' ').trim();
      assert.ok(visibleText.endsWith('(paid link)'), `Amazon link ${anchorIndex + 1} has a visible paid-link label on ${evidence.path}`);
      const normalizedDestination = new URL(url);
      normalizedDestination.searchParams.delete('tag');
      restoredAmazonDestinations.add(normalizedDestination.toString());
      restoredAmazonLinkCount += 1;
    }
  }
  assert.equal(restoredAmazonLinkCount, 284, 'all 284 historical Amazon links are restored');
  assert.equal(restoredAmazonDestinations.size, 109, 'restoration retains all 109 unique historical destinations');
  assert.deepEqual([...restoredAmazonDestinations].sort(), [...expectedAmazonDestinations].sort(), 'restoration preserves the exact historical destination set without changing placement');

  const approvedPlacements = [
    { slug: 'small-desk-for-two-players', topic: 'small desk for two players', query: 'small computer desk', text: 'Browse compact desks on Amazon (paid link)' },
    { slug: 'puzzle-book-for-kids-vs-adults-general-audience', topic: 'puzzle book formats', query: 'puzzle book variety', text: 'Browse variety puzzle books on Amazon (paid link)' },
    { slug: 'desk-material-and-surface-feel', topic: 'desk materials', query: 'desk surface material', text: 'Browse desks by surface material on Amazon (paid link)' },
    { slug: 'headphone-impedance-and-volume-for-quiet-play', topic: 'headphone impedance', query: 'headphones impedance', text: 'Browse headphone listings for impedance specs on Amazon (paid link)' },
    { slug: 'screen-brightness-and-ambient-light', topic: 'screen brightness and ambient light', query: 'desk lamp dimmable', text: 'Browse dimmable desk lamps on Amazon (paid link)' },
  ];
  const approvedPlacementByPath = new Map(approvedPlacements.map((placement) => [`/setup/${placement.slug}/`, placement]));
  const placementPlan = await readFile(path.join(root, 'docs', 'AMAZON_ASSOCIATES_PLACEMENT_PLAN.md'), 'utf8');
  assert.ok(placementPlan.includes('**Status:** Implemented in this branch; awaiting local checks, PR review, and CI.'), 'the placement report records the approved follow-up implementation');
  assert.equal((placementPlan.match(/^\| \[/gmu) ?? []).length, 5, 'the placement report contains exactly five approved placement rows');
  const newAmazonDestinations = new Set();
  let newAmazonLinkCount = 0;
  for (const placement of approvedPlacements) {
    const candidate = await setupContent.loadSetupArticle(placement.slug);
    const route = `/setup/${placement.slug}/`;
    const rendered = prerenderedHtml.get(route);
    assert.ok(candidate && rendered && placementPlan.includes(route) && placementPlan.toLowerCase().includes(placement.topic.toLowerCase()), `${placement.topic} is documented and prerendered`);
    const articleHtml = rendered.match(/<article\b[^>]*class="[^"]*\bsetup-article\b[^"]*"[^>]*>[\s\S]*?<\/article>/u)?.[0];
    assert.ok(articleHtml, `${placement.topic} renders its semantic article`);
    const sourceAnchors = amazonAnchorsIn(candidate.articleHtml);
    const renderedAnchors = amazonAnchorsIn(articleHtml);
    assert.equal(sourceAnchors.length, 1, `${placement.topic} has exactly one source Amazon link`);
    assert.equal(renderedAnchors.length, 1, `${placement.topic} has exactly one rendered Amazon link`);
    assert.ok(articleHtml.includes('data-has-affiliate-links="true"') && articleHtml.includes('data-has-paid-links="true"'), `${placement.topic} marks its paid-link status`);
    assert.ok(articleHtml.includes('data-affiliate-disclosure="true"') && articleHtml.includes('data-disclosure-networks="amazon"'), `${placement.topic} has a page-level Amazon disclosure`);
    assert.ok(articleHtml.includes('As an Amazon Associate I earn from qualifying purchases.'), `${placement.topic} includes the exact Associate statement`);
    assert.equal((articleHtml.match(/As an Amazon Associate I earn from qualifying purchases\./gu) ?? []).length, 1, `${placement.topic} has one Associate statement`);
    assert.ok(articleHtml.includes('By NoCharge'), `${placement.topic} has a visible NoCharge byline`);
    const disclosureStart = articleHtml.indexOf('data-affiliate-disclosure="true"');
    const disclosureEnd = articleHtml.indexOf('</aside>', disclosureStart);
    const firstPaidLink = articleHtml.indexOf('data-amazon-paid-link=');
    assert.ok(disclosureStart >= 0 && disclosureEnd > disclosureStart && disclosureEnd < firstPaidLink, `${placement.topic} disclosure precedes its paid link`);

    const [, attributes, innerHtml] = renderedAnchors[0];
    const href = attributes.match(/\bhref="([^"]+)"/iu)?.[1];
    const url = new URL(htmlEntities(href ?? ''));
    assert.equal(url.protocol, 'https:', `${placement.topic} Amazon link uses HTTPS`);
    assert.equal(url.hostname, 'www.amazon.com', `${placement.topic} links directly to Amazon.com`);
    assert.equal(url.pathname, '/s', `${placement.topic} uses a direct Amazon search endpoint`);
    assert.equal(url.searchParams.get('k'), placement.query, `${placement.topic} uses its approved category query`);
    assert.deepEqual([...url.searchParams.keys()].sort(), ['k', 'tag'], `${placement.topic} carries no extra tracking parameters`);
    assert.deepEqual(url.searchParams.getAll('tag'), ['nochargenet-20'], `${placement.topic} uses only the approved Associate tag`);
    assert.equal(attributes.match(/\brel="([^"]*)"/iu)?.[1], 'sponsored noopener noreferrer', `${placement.topic} has exactly the required rel value`);
    assert.equal(attributes.match(/\btarget="([^"]*)"/iu)?.[1], '_blank', `${placement.topic} opens the destination in a new tab`);
    assert.ok(/\bclass="paid-link"/u.test(attributes) && /\bdata-amazon-paid-link(?:="")?/u.test(attributes), `${placement.topic} is marked as a paid link`);
    assert.equal(htmlEntities(innerHtml.replace(/<[^>]*>/gu, '')).replace(/\s+/gu, ' ').trim(), placement.text, `${placement.topic} uses clear paid-link text`);
    assert.equal((articleHtml.match(/class="new-tab-cue"/gu) ?? []).length, 1, `${placement.topic} has a visible new-tab cue`);
    const normalized = new URL(url);
    normalized.searchParams.delete('tag');
    newAmazonDestinations.add(normalized.toString());
    newAmazonLinkCount += 1;

    const headings = [...articleHtml.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h[1-6]>/giu)];
    assert.equal(headings.filter(([, level]) => level === '1').length, 1, `${placement.topic} has one H1`);
    assert.equal(htmlEntities(headings[0]?.[2]?.replace(/<[^>]*>/gu, '') ?? '').trim(), candidate.title, `${placement.topic} H1 matches its article title`);
    assert.ok(headings.some(([, level]) => level === '2'), `${placement.topic} has scannable H2 sections`);
    for (let index = 1; index < headings.length; index += 1) {
      assert.ok(Number(headings[index][1]) <= Number(headings[index - 1][1]) + 1, `${placement.topic} heading hierarchy has no skipped level`);
    }
  }
  assert.equal(newAmazonLinkCount, 5, 'exactly five new affiliate link instances are added');
  assert.equal(newAmazonDestinations.size, 5, 'the five placements use five contextual search queries');
  assert.equal([...newAmazonDestinations].filter((destination) => !restoredAmazonDestinations.has(destination)).length, 2, 'only the desk-material and headphone searches add new destinations');
  const allAmazonDestinations = new Set([...restoredAmazonDestinations, ...newAmazonDestinations]);
  assert.equal(allAmazonDestinations.size, 111, 'the historical set plus additions has 111 unique search destinations');
  const unlinkedSetupEntries = setupContent.setupArticleCatalog.filter((entry) => !linkedSetupPaths.has(entry.path) && !approvedPlacementByPath.has(entry.path));
  assert.equal(unlinkedSetupEntries.length, 10, 'ten Setup articles remain unlinked');

  const currentAmazonDestinations = new Set();
  let currentAmazonLinkCount = 0;
  for (const setupEntry of setupContent.setupArticleCatalog) {
    const sourceArticle = await setupContent.loadSetupArticle(setupEntry.slug);
    const renderedArticle = prerenderedHtml.get(setupEntry.path);
    assert.ok(sourceArticle && renderedArticle, `Quiet Setup source and prerender exist for ${setupEntry.path}`);
    assert.ok(!/\bdata-[a-z0-9-]*-merchants(?:=|\s|>)/iu.test(JSON.stringify(sourceArticle)), `Quiet Setup source contains no retired merchant metadata: ${setupEntry.path}`);
    assert.ok(!/\bdata-[a-z0-9-]*-merchants(?:=|\s|>)/iu.test(renderedArticle), `Quiet Setup HTML contains no retired merchant metadata: ${setupEntry.path}`);
    const sourceAmazonAnchors = amazonAnchorsIn(sourceArticle.articleHtml);
    const renderedAmazonAnchors = amazonAnchorsIn(renderedArticle);
    const expectedLinkCount = expectedAmazonLinkCounts.get(setupEntry.path) ?? (approvedPlacementByPath.has(setupEntry.path) ? 1 : 0);
    assert.equal(sourceAmazonAnchors.length, expectedLinkCount, `Amazon link count matches the historical and approved placement audit: ${setupEntry.path}`);
    assert.equal(renderedAmazonAnchors.length, sourceAmazonAnchors.length, `rendered Amazon link count matches source content: ${setupEntry.path}`);
    assert.ok(sourceArticle.articleHtml.includes(`src="${setupEntry.image}"`), `the catalog Article image matches visible source artwork: ${setupEntry.path}`);
    assert.ok(renderedArticle.includes(`src="${setupEntry.image}"`), `the rendered Quiet Setup page displays its structured-data image: ${setupEntry.path}`);
    await access(path.join(root, 'public', setupEntry.image.slice(1)));
    const head = renderedArticle.match(/<head\b[^>]*>([\s\S]*?)<\/head>/iu)?.[1] ?? '';
    const pageSEO = site.getPageSEO(setupEntry.path);
    const titleTag = matches(head, /<title>([\s\S]*?)<\/title>/giu);
    const descriptionTag = matches(head, /<meta\s+name="description"\s+content="([^"]*)"\s*\/?\s*>/giu);
    const canonicalTag = matches(head, /<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?\s*>/giu);
    assert.equal(titleTag.length, 1, `Quiet Setup has one title: ${setupEntry.path}`);
    assert.equal(descriptionTag.length, 1, `Quiet Setup has one meta description: ${setupEntry.path}`);
    assert.equal(canonicalTag.length, 1, `Quiet Setup has one canonical URL: ${setupEntry.path}`);
    assert.equal(htmlEntities(titleTag[0][1]), pageSEO.title, `Quiet Setup title matches source metadata: ${setupEntry.path}`);
    assert.equal(htmlEntities(descriptionTag[0][1]), pageSEO.description, `Quiet Setup description matches source metadata: ${setupEntry.path}`);
    assert.equal(htmlEntities(canonicalTag[0][1]), `https://nocharge.net${setupEntry.path}`, `Quiet Setup canonical URL is direct and absolute: ${setupEntry.path}`);
    const hasAffiliateLinks = sourceAmazonAnchors.length > 0;
    assert.equal(sourceArticle.articleHtml.includes('data-has-affiliate-links="true"'), hasAffiliateLinks, `Quiet Setup affiliate flag matches authored links: ${setupEntry.path}`);
    assert.equal(sourceArticle.articleHtml.includes('data-has-paid-links="true"'), hasAffiliateLinks, `Quiet Setup paid-link flag matches authored links: ${setupEntry.path}`);
    for (const [, attributes] of renderedAmazonAnchors) {
      const href = attributes.match(/\bhref="([^"]+)"/iu)?.[1];
      const normalized = new URL(htmlEntities(href ?? ''), 'https://nocharge.net');
      normalized.searchParams.delete('tag');
      currentAmazonDestinations.add(normalized.toString());
      currentAmazonLinkCount += 1;
    }
    const externalSetupAnchors = [...renderedArticle.matchAll(/<a\b[^>]*\bhref="(https?:\/\/[^"]+)"/giu)];
    assert.ok(externalSetupAnchors.every(([, href]) => htmlEntities(href) === NOCHARGE_FACEBOOK_URL || /^https:\/\/(?:www\.)?amazon\.com\//iu.test(htmlEntities(href))), `Quiet Setup external links are approved Facebook or Amazon destinations after restoration: ${setupEntry.path}`);
  }

  assert.equal(currentAmazonLinkCount, 289, 'all historical and approved Setup content contains 289 Amazon links');
  assert.equal(currentAmazonDestinations.size, 111, 'all linked Setup content has 111 distinct direct search destinations');

  assert.ok(contactHtml && privacyHtml && termsHtml, 'the site-wide Contact, Privacy, and Terms pages remain prerendered');

  const advertisingFooterAnchor = new RegExp('<a[^>]*href="/advertising/"[^>]*>Advertising Disclosure</a>', 'u');
  const disclosureNavigation = site.footerNavigation.find(({ to }) => to === '/advertising/');
  // The footer label now renders through the chrome dictionary, but the English
  // source label and key parity stay pinned so a renamed key cannot silently
  // change the legal link the disclosure tests below rely on.
  assert.deepEqual(
    disclosureNavigation && { label: disclosureNavigation.label, to: disclosureNavigation.to, labelKey: disclosureNavigation.labelKey },
    { label: 'Advertising Disclosure', to: '/advertising/', labelKey: 'nav.advertising' },
    'footer navigation exposes a clean advertising-disclosure link',
  );
  assert.ok(advertisingFooterAnchor.test(advertisingHtml), 'server-rendered legal/footer navigation links to the advertising route');
  assert.ok(advertisingFooterAnchor.test(privacyHtml), 'privacy route retains the same legal/footer navigation link');
  assert.ok(advertisingFooterAnchor.test(termsHtml), 'terms route retains the same legal/footer navigation link');

  const uniqueTitles = new Set();
  const uniqueDescriptions = new Set();
  const uniqueCanonicals = new Set();
  for (const page of site.publishedContentPages) {
    const html = prerenderedHtml.get(page.path);
    assert.ok(html, `published detail HTML exists for ${page.path}`);
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/iu)?.[1] ?? '';
    assert.ok(head, `published detail has a document head: ${page.path}`);
    const pageTitles = matches(head, /<title>([\s\S]*?)<\/title>/giu);
    const pageDescriptions = matches(head, /<meta\s+name="description"\s+content="([^"]*)"\s*\/?\s*>/giu);
    const pageCanonicals = matches(head, /<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?\s*>/giu);
    assert.equal(pageTitles.length, 1, `published route has exactly one title: ${page.path}`);
    assert.equal(pageDescriptions.length, 1, `published route has exactly one description: ${page.path}`);
    assert.equal(pageCanonicals.length, 1, `published route has exactly one canonical: ${page.path}`);
    assert.equal(htmlEntities(pageTitles[0][1]), page.seo.title, `static detail title matches registry metadata for ${page.path}`);
    assert.equal(htmlEntities(pageDescriptions[0][1]), page.seo.description, `static description matches registry metadata for ${page.path}`);
    assert.equal(htmlEntities(pageCanonicals[0][1]), `https://nocharge.net${page.path}`, `canonical points directly to the trailing-slash route for ${page.path}`);
    assert.ok(page.path === '/' || page.path.endsWith('/'), `published route follows the trailing-slash convention: ${page.path}`);
    assert.ok(!uniqueTitles.has(page.seo.title), `published title is unique: ${page.path}`);
    assert.ok(!uniqueDescriptions.has(page.seo.description), `published description is unique: ${page.path}`);
    assert.ok(!uniqueCanonicals.has(page.seo.canonical), `published canonical is unique: ${page.path}`);
    uniqueTitles.add(page.seo.title);
    uniqueDescriptions.add(page.seo.description);
    uniqueCanonicals.add(page.seo.canonical);

    const robots = matches(html, /<meta\s+name="robots"\s+content="([^"]*)"\s*\/?\s*>/giu);
    // Exactly one indexing directive (the main tag); a second preview-only tag
    // (max-image-preview:large) may sit alongside it — crawlers combine both.
    const indexingRobots = robots.filter((match) => /\b(?:no)?index\b/u.test(match[1]));
    assert.equal(indexingRobots.length, 1, `published route has exactly one indexing robots directive: ${page.path}`);
    assert.equal(indexingRobots[0][1], 'index,follow', `published route is indexable: ${page.path}`);
    for (const extra of robots) {
      if (!/\b(?:no)?index\b/u.test(extra[1])) assert.equal(extra[1], 'max-image-preview:large', `extra robots directive only carries preview hints: ${page.path}`);
    }
    assert.ok(!/name="robots"[^>]*\bnoindex\b/iu.test(html), `published route has no noindex conflict: ${page.path}`);

    const [contentSection, contentSlug] = page.path.split('/').filter(Boolean);
    const entry = registry.getPublishedBySlug(contentSection, contentSlug);
    const structuredData = structuredDataByPath.get(page.path);
    assert.ok(entry && structuredData, `published detail has registry content and valid JSON-LD: ${page.path}`);
    if (entry.kind === 'tool') {
      const webpage = graphNodes(structuredData, 'WebPage')[0];
      const application = graphNodes(structuredData, 'WebApplication')[0];
      const faqPage = graphNodes(structuredData, 'FAQPage')[0];
      assert.ok(webpage && application && faqPage, `tool JSON-LD links a page, a web application, and its FAQ: ${page.path}`);
      assert.equal(webpage.description, entry.summary, `tool WebPage description matches the visible summary: ${page.path}`);
      assert.equal(application.name, entry.title, `tool application name matches the visible title: ${page.path}`);
      assert.equal(application.description, entry.summary, `tool application description matches visible copy: ${page.path}`);
      assert.equal(application.applicationCategory, entry.category, `tool category derives from the published registry: ${page.path}`);
      assert.equal(application.operatingSystem, 'Any (Web Browser)', `tool execution environment is explicit: ${page.path}`);
      assert.deepEqual(application.keywords, [...entry.tags], `tool keywords match the visible tag list: ${page.path}`);
      assert.equal(application.url, `https://nocharge.net${page.path}`, `tool application URL matches its canonical route: ${page.path}`);
      assert.deepEqual(
        faqPage.mainEntity.map((question) => [question.name, question.acceptedAnswer.text]),
        entry.faq.map((item) => [item.question, item.answer]),
        `tool FAQ structured data matches the visible registry answers: ${page.path}`,
      );
      assert.ok(!('aggregateRating' in application) && !('review' in application), `tool schema does not invent ratings or reviews: ${page.path}`);
      assert.deepEqual(application.offers, { '@type': 'Offer', price: '0', priceCurrency: 'USD' });
      assert.equal(application.isAccessibleForFree, true);
      assert.equal(application.embedUrl, `https://nocharge.net${page.path}embed/`);
      assert.ok(html.includes('<dl class="tool-documentation__faq">'), `tool questions and answers use a semantic definition list: ${page.path}`);
    } else if (entry.kind === 'guide') {
      const webpage = graphNodes(structuredData, 'WebPage')[0];
      const article = graphNodes(structuredData, 'Article')[0];
      assert.ok(webpage && article, `guide JSON-LD links a WebPage to an Article: ${page.path}`);
      assert.equal(article.headline, entry.title, `guide headline matches the visible title: ${page.path}`);
      assert.equal(article.description, entry.summary, `guide description matches the visible summary: ${page.path}`);
      assert.equal(article.datePublished, entry.publishedAt, `guide publication date matches visible metadata: ${page.path}`);
      assert.equal(article.dateModified, entry.updatedAt, `guide updated date matches visible metadata: ${page.path}`);
      assert.equal(article.articleSection, entry.category, `guide section label matches visible metadata: ${page.path}`);
      assert.deepEqual(article.keywords, [...entry.tags], `guide keywords match visible tags: ${page.path}`);
      assert.equal(article.author['@id'], 'https://nocharge.net/#organization', `guide author resolves to the NoCharge entity: ${page.path}`);
      assert.ok(html.includes('By NoCharge'), `guide authorship is visible on the page: ${page.path}`);
    } else if (entry.kind === 'arcade') {
      assert.equal(structuredData['@type'], 'VideoGame', `Arcade schema remains on its existing type: ${page.path}`);
    } else if (entry.kind === 'experience') {
      const webpage = graphNodes(structuredData, 'WebPage')[0];
      const faqPage = graphNodes(structuredData, 'FAQPage')[0];
      const androidApp = entry.presentation === 'editorial-mini-site' || entry.presentation === 'showcase' && Boolean(entry.googlePlayUrl);
      const applicationType = androidApp ? 'SoftwareApplication' : 'WebApplication';
      const application = graphNodes(structuredData, applicationType)[0];
      assert.ok(webpage && application && faqPage, `Experience JSON-LD links a WebPage, matching application entity, and FAQ: ${page.path}`);
      assert.equal(webpage.description, entry.summary, `Experience WebPage description matches visible summary: ${page.path}`);
      assert.equal(application.name, entry.title, `Experience application name matches visible title: ${page.path}`);
      assert.equal(application.description, entry.summary, `Experience application description matches visible summary: ${page.path}`);
      const expectedCategory = entry.category === 'Games & Interactive Releases'
        ? 'GameApplication'
        : entry.slug === 'profivue' ? 'FinanceApplication' : 'UtilitiesApplication';
      assert.equal(application.applicationCategory, expectedCategory, `Experience application category uses standard schema category: ${page.path}`);
      assert.deepEqual(application.alternateName, [...(entry.alternateNames ?? [])], `Experience alternateName matches search variants: ${page.path}`);
      assert.equal(application.datePublished, entry.publishedAt, `Experience application datePublished matches metadata: ${page.path}`);
      assert.equal(application.dateModified, entry.updatedAt, `Experience application dateModified matches metadata: ${page.path}`);
      assert.deepEqual(application.keywords, [...entry.tags], `Experience keywords match registry tags: ${page.path}`);
      assert.deepEqual(application.featureList, [...entry.documentation.keyFeatures], `Experience schema features match authored documentation: ${page.path}`);
      assert.deepEqual(
        faqPage.mainEntity.map((question) => [question.name, question.acceptedAnswer.text]),
        entry.documentation.faq.map((item) => [item.question, item.answer]),
        `Experience FAQ schema matches its authored answers: ${page.path}`,
      );
      assert.ok(!('offers' in application) && !('aggregateRating' in application), `Experience schema invents no price, rating, or store offer: ${page.path}`);
      if (entry.presentation === 'editorial-mini-site') {
        assert.equal(application.operatingSystem, 'Android', `product SoftwareApplication uses the publisher-described platform: ${page.path}`);
        assert.equal(application.url, `https://nocharge.net${page.path}`, `product SoftwareApplication points to its local app site: ${page.path}`);
        assert.equal(application.sameAs, undefined, `product application schema exposes no unverified site or third-party links: ${page.path}`);
        assert.equal(application.publisher.name, 'ITTYBITTYBITES', `product schema names the listing publisher without assigning NoCharge authorship: ${page.path}`);
        assert.ok(!('isAccessibleForFree' in application), `product pricing/accessibility is not inferred from the editorial page: ${page.path}`);
        for (const heading of ['Direct answer', 'Overview', 'Described features', 'Workflows and decisions', 'Use cases', 'A look at the product', 'Platform, availability, and what to verify', 'Frequently asked questions', 'Companion Guides &amp; Tools']) {
          assert.ok(html.includes(heading), `static product mini-site is prerendered in static HTML (${heading}): ${page.path}`);
        }
        assert.ok(html.includes('data-editorial-experience="true"'), `product detail uses a static editorial mini-site shell: ${page.path}`);
        assert.ok(!html.includes('interactive-viewport') && !html.includes('data-demo='), `static product route contains no demo shell or runtime: ${page.path}`);
        assert.ok(!html.includes('experience-detail-after-interaction'), `static product route contains no post-demo ad reservation: ${page.path}`);
        assert.ok(/<img\b[^>]*loading="lazy"[^>]*data-/u.test(html) || /<img\b[^>]*loading="lazy"/u.test(html), `static product artwork is emitted as lazy-loaded local images: ${page.path}`);
        const articleHtml = html.match(/<article\b[^>]*data-static-experience-route=[\s\S]*?<\/article>/u)?.[0] ?? '';
        assert.ok(articleHtml, `static product route has a semantic mini-site article: ${page.path}`);
        const hrefs = [...articleHtml.matchAll(/\bhref="([^"]+)"/gu)].map((match) => htmlEntities(match[1]));
        assert.ok(hrefs.every((href) => !href.includes('.nocharge.net')), `static page has no legacy subdomain link: ${page.path}`);
        assert.ok(hrefs.every((href) => href.startsWith('/') && !href.startsWith('/shop/') || href.startsWith('#')), `static page links only to internal NoCharge resources, never Shop or stores: ${page.path}`);
        assert.ok(!hrefs.some((href) => /play\.google|apps\.apple|\/shop\/|\bdownload\b/iu.test(href)), `static page has no store, download, or Shop destinations: ${page.path}`);
        const imageAssets = entry.documentation.artwork;
        assert.equal(imageAssets.length, page.path.includes('profivue') ? 3 : 2, `static product mini-site has its scoped local artwork count: ${page.path}`);
        for (const image of imageAssets) {
          assert.ok(html.includes(`data-asset-id="${image.manifestAssetId}"`) && html.includes(`data-runtime-asset-id="${image.runtimeManifestAssetId}"`), `${image.manifestAssetId} and its derivative ID appear in the rendered figure: ${page.path}`);
          assert.ok(image.src.startsWith('/assets/'), `${image.manifestAssetId} resolves to a Vite-local emitted asset URL`);
          assert.ok(html.includes(image.src), `${image.manifestAssetId} local optimized image URL is present in static HTML`);
        }
      } else if (entry.presentation === 'showcase') {
        const androidApp = Boolean(entry.googlePlayUrl);
        assert.equal(application.operatingSystem, androidApp ? 'Android' : 'Any (Web Browser)', `showcase schema reflects the verified app or browser-project platform: ${page.path}`);
        assert.equal(application.url, `https://nocharge.net${page.path}`, `showcase schema aligns url with canonical experience route: ${page.path}`);
        const expectedSameAs = [
          entry.googlePlayUrl,
          entry.itchIoUrl,
          entry.facebookUrl,
          ...(entry.youtubeTrailers ?? []).map((trailer) => `https://youtu.be/${trailer.videoId}`),
        ].filter(Boolean);
        assert.deepEqual(application.sameAs, expectedSameAs, `showcase schema contains only approved product, release, trailer, and social destinations: ${page.path}`);
        const videoGame = graphNodes(structuredData, 'VideoGame')[0];
        assert.ok(videoGame && videoGame['@id'] === application['@id'], `${entry.slug} VideoGame JSON-LD uses the same app entity`);
        assert.ok(htmlEntities(html).includes(`What is ${entry.title}?`), `showcase leads with a clear entity definition: ${page.path}`);
        if (entry.facebookUrl) {
          const facebookLink = html.match(/<a\b(?=[^>]*\bdata-facebook-link="coosjoint")[^>]*>[\s\S]*?<\/a>/u)?.[0];
          assert.ok(facebookLink, 'Coo’s Joint Facebook destination is a prerendered, labeled static anchor');
          assert.ok(facebookLink.includes(`href="${entry.facebookUrl}"`) && facebookLink.includes('target="_blank"')
            && facebookLink.includes('rel="noopener noreferrer"'), 'Coo’s Joint Facebook anchor has the exact URL and safe outbound-link attributes');
          assert.ok(htmlEntities(facebookLink).includes(entry.facebookUrl), 'the exact Facebook URL is also visible as crawlable anchor text');
          const requiredAlternateNames = ["Coo's Joint", "Coo's Joint: Coffee Idle", "Coo's Joint: Idle Coffee Syndicate", 'Cooze Joint', 'Coozejoint'];
          assert.ok(requiredAlternateNames.every((name) => application.alternateName.includes(name)), 'Coo’s Joint JSON-LD contains every requested alternateName');
          const spellingFaq = graphNodes(structuredData, 'FAQPage')[0]?.mainEntity.find((item) => item.name.includes('cooze joint') && item.name.includes('coozejoint'));
          assert.ok(spellingFaq && spellingFaq.acceptedAnswer.text.includes('cooze joint') && spellingFaq.acceptedAnswer.text.includes('coozejoint'), 'Coo’s Joint JSON-LD FAQ explains both spelling variants');
          assert.ok(htmlEntities(html).includes('cooze joint') && htmlEntities(html).includes('coozejoint'), 'the spelling FAQ is rendered in crawlable plain text');
        } else {
          assert.ok(!html.includes('data-facebook-link='), `no other showcase receives the Coo’s Joint Facebook link: ${page.path}`);
        }
        assert.equal(application.publisher.name, 'ITTYBITTYBITES', `showcase schema names the publisher rather than NoCharge as creator: ${page.path}`);
        assert.ok(!('isAccessibleForFree' in application), `showcase schema makes no unsupported free-access claim: ${page.path}`);
        assert.ok(html.includes('data-experience-showcase=') && html.includes('data-nocharge-demo="absent"'), `static showcase is clearly identified without a local demo: ${page.path}`);
        assert.ok(!html.includes('interactive-viewport') && !html.includes('data-demo=') && !html.includes('interactive-module')
          && !html.includes('detail-instructions') && !html.includes('data-ad-slot='), `static showcase has no local demo runtime or ad reservation: ${page.path}`);
        for (const heading of ['Overview', 'What the publisher describes', 'Platform &amp; Availability', 'FAQ']) {
          assert.ok(html.includes(heading), `static showcase documentation is prerendered (${heading}): ${page.path}`);
        }
        if (entry.appLegalSlug) {
          assert.ok(html.includes(`/privacy/${entry.appLegalSlug}/`) && html.includes(`/terms/${entry.appLegalSlug}/`), `app showcase links to its matching privacy and terms routes: ${page.path}`);
          assert.ok(html.includes('data-legal-status="source-provided"'), `app showcase exposes the published legal status: ${page.path}`);
        } else {
          assert.equal(entry.slug, 'barn-road-chronicles', `only BRC has no Android app policy route: ${page.path}`);
          assert.ok(!html.includes('/privacy/barn-road-chronicles/') && !html.includes('/terms/barn-road-chronicles/'), 'BRC does not create a Google Play legal route');
        }
        assert.ok(!/<iframe\b/iu.test(html), `static showcase does not prerender a remote video or game iframe: ${page.path}`);
        if (entry.youtubeTrailers?.length) {
          assert.ok(html.includes('data-trailer-click-only="true"'), `official trailer requires a click before its remote iframe is created: ${page.path}`);
          assert.ok(!/youtube(?:-nocookie)?\.com|ytimg\.com/iu.test(html), `static showcase makes no initial YouTube request: ${page.path}`);
          assert.equal(entry.youtubeTrailers.length, 1, `only one approved trailer appears on the product showcase: ${page.path}`);
        } else {
          assert.equal(entry.slug, 'barn-road-chronicles', `only BRC has no approved YouTube trailer: ${page.path}`);
        }
        const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map((match) => htmlEntities(match[1]));
        const externalHrefs = hrefs.filter((href) => href.startsWith('https://'));
        assert.deepEqual(externalHrefs, [entry.googlePlayUrl, entry.itchIoUrl, entry.facebookUrl].filter(Boolean), `static showcase renders only release and social destinations: ${page.path}`);
      } else if (['shattered-foil', 'yearglass-sanctuary'].includes(entry.slug)) {
        assert.equal(application.operatingSystem, 'Any (Web Browser)');
        assert.equal(application.publisher.name, 'ITTYBITTYBITES');
        assert.equal(application.sameAs, undefined, 'no fabricated project/store destinations');
        assert.ok(html.includes('data-experience-page="interactive-demo"') && html.includes('interactive-viewport'));
        assert.ok(!html.includes('data-arcade-runtime-contract=') && !html.includes('arcade-inline-banner-strip'));
        assert.ok(!html.includes('data-ad-slot=') && !html.includes('data-h5-candidate='));
        assert.ok(!/<iframe\b/iu.test(html), 'migrated Experience mounts natively');
        if (entry.slug === 'shattered-foil') assert.ok(graphNodes(structuredData, 'VideoGame').length);
      } else {
        assert.equal(entry.slug, 'barn-road-chronicles', `BRC is the published local interactive Experience: ${page.path}`);
        assert.equal(application.operatingSystem, 'Any (Web Browser)', `locally authored Experience schema describes browser delivery: ${page.path}`);
        assert.equal(application.url, `https://nocharge.net${page.path}`, `interactive Experience application URL matches its canonical route: ${page.path}`);
        assert.deepEqual(application.sameAs, [entry.itchIoUrl], `BRC schema retains only the verified optional itch.io listing: ${page.path}`);
        assert.equal(application.publisher.name, 'ITTYBITTYBITES', `BRC schema attributes the supplied game to its publisher: ${page.path}`);
        assert.ok(graphNodes(structuredData, 'VideoGame').some((game) => game['@id'] === application['@id']), `BRC also uses the VideoGame schema type: ${page.path}`);
        assert.equal(application.isAccessibleForFree, true, `local BRC is free to play: ${page.path}`);
        assert.ok(html.includes('data-experience-page="interactive-demo"') && html.includes('data-arcade-runtime-contract="nocharge-arcade-v1"'), `BRC has an interactive route wired to the existing safe game lifecycle: ${page.path}`);
        assert.ok(html.includes('data-h5-candidate="true"') && html.includes('data-h5-candidate-status="deferred"'), `BRC is marked as a deferred future candidate only: ${page.path}`);
        assert.ok(html.includes('interactive-viewport'), `local interactive Experience has a prerendered module shell: ${page.path}`);
        assert.ok(html.includes('data-itchio-link="barn-road-chronicles"')
          && html.includes(`href="${entry.itchIoUrl}"`), `BRC keeps its verified itch.io listing as an optional outbound link: ${page.path}`);
        assert.ok(html.includes('data-app-microsite-footer="barn-road-chronicles"')
          && html.includes('href="/privacy/"') && html.includes('href="/terms/"'), `BRC footer links to general NoCharge policies only: ${page.path}`);
        assert.ok(!html.includes('/privacy/barn-road-chronicles/') && !html.includes('/terms/barn-road-chronicles/'), `BRC does not create an Android legal route: ${page.path}`);
        assert.ok(!html.includes('data-ad-slot=') && !html.includes('data-h5-game-id=') && !html.includes('data-h5-ad-slot='), `BRC has no ad placement or H5 ad runtime: ${page.path}`);
        assert.ok(!/<iframe\b/iu.test(html), `BRC mounts natively with zero iframes: ${page.path}`);
        assert.ok(html.includes('How Act I Works') && !html.includes('data-youtube-trailer='), `BRC documents the actual Act I and has no remote trailer: ${page.path}`);
        const externalHrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map((match) => htmlEntities(match[1])).filter((href) => href.startsWith('https://'));
        assert.deepEqual(externalHrefs, [entry.itchIoUrl], `BRC renders only its verified creator-hosted destination: ${page.path}`);
      }
    }

    const mainContent = html.match(/<main id="main-content"[^>]*>([\s\S]*?)<\/main>/iu)?.[1] ?? '';
    const headings = matches(mainContent, /<h([1-6])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/giu).map((match) => Number(match[1]));
    assert.ok(headings.length > 0 && headings[0] === 1, `published route begins its main-content hierarchy with an h1: ${page.path}`);
    assert.equal(headings.filter((level) => level === 1).length, 1, `published route has exactly one h1: ${page.path}`);
    let previousLevel = 0;
    for (const level of headings) {
      assert.ok(level <= previousLevel + 1, `heading levels do not skip in ${page.path} (h${previousLevel} to h${level})`);
      previousLevel = level;
    }

    if (page.path.startsWith('/arcade/')) {
      for (const heading of ['How to Play', 'Controls', 'Rules &amp; Scoring', 'Tips', 'Related Guides &amp; Tools']) {
        assert.ok(html.includes(heading), `Arcade documentation is prerendered in static HTML (${heading}): ${page.path}`);
      }
      assert.ok(html.includes('data-arcade-runtime-contract="nocharge-arcade-v1"'), `Arcade viewport publishes its typed runtime contract: ${page.path}`);
      assert.ok(html.includes('data-h5-adapter-status="inactive"'), `Arcade H5 adapter remains dormant in static HTML: ${page.path}`);
    }
    if (page.path.startsWith('/tools/')) {
      const relatedHeading = page.path === '/tools/sudoku-helper/'
        ? 'Related Printables, Guides &amp; Tools'
        : 'Related Guides &amp; Tools';
      for (const heading of ['How It Works', 'Worked Example', 'Common Pitfalls / FAQ', relatedHeading]) {
        assert.ok(html.includes(heading), `tool documentation is visible in static HTML (${heading}): ${page.path}`);
      }
    }
    if (page.path.startsWith('/guides/')) {
      assert.ok(html.includes('guide-article-body'), `guide sections are rendered as static HTML: ${page.path}`);
      assert.ok(matches(html, /<section\b[^>]*id="[^"]+"/giu).length >= 4, `published guide has structured static sections: ${page.path}`);
    }
  }

  const appLegalSlugs = ['coosjoint', 'twosecondwitness', 'profivue', 'rideside'];
  for (const slug of appLegalSlugs) {
    for (const kind of ['privacy', 'terms']) {
      const route = `/${kind}/${slug}/`;
      const html = prerenderedHtml.get(route);
      assert.ok(html, `${slug} ${kind} source route is prerendered`);
      assert.ok(html.includes(`data-app-legal-route="${slug}"`) && html.includes(`data-app-legal-kind="${kind}"`), `${slug} ${kind} route is rendered by the app-specific legal page`);
      assert.ok(html.includes(`data-experience-theme="${slug}"`), `${slug} ${kind} route uses its matching per-app visual theme`);
      assert.ok(html.includes(`https://nocharge.net${route}`), `${slug} ${kind} route has a direct canonical URL`);
      assert.ok(html.includes('data-app-legal-status="source-provided"'), `${slug} ${kind} publishes a complete app policy`);
      assert.ok(html.includes('content="index,follow"'), `${slug} ${kind} is indexable for Google Play and search`);
      assert.equal(site.getPageSEO(route).robots, 'index,follow', `${slug} ${kind} SEO status matches the policy record`);
      const policyArticle = html.match(/<article\b[^>]*data-app-legal-route=[\s\S]*?<\/article>/u)?.[0] ?? '';
      assert.ok(!policyArticle.includes('data-app-legal-draft-warning') && !/\[[A-Za-z][^\]]*\]/u.test(policyArticle), `${slug} ${kind} contains no draft stub or unresolved bracket placeholders`);
      assert.ok(html.includes('data-app-legal-source-link=') && html.includes('supplied by the app publisher') && !html.includes('not independently verified'), `${slug} ${kind} page attributes its policy text without stale review-required wording`);
      assert.ok(sitemapPaths.includes(route), `${slug} ${kind} policy route is included in sitemap.xml`);
    }
  }
  assert.equal(site.prerenderPages.filter((page) => /^(?:\/privacy|\/terms)\/(?:coosjoint|twosecondwitness|profivue|rideside)\/$/u.test(page.path)).length, 8, 'only four app-specific policy pairs are prerendered');
  assert.ok(!site.prerenderPages.some((page) => /^(?:\/privacy|\/terms)\/barn-road-chronicles\/$/u.test(page.path)), 'BRC has no Play Store policy route');

  const homeStructuredData = structuredDataByPath.get('/');
  const organization = graphNodes(homeStructuredData, 'Organization')[0];
  const website = graphNodes(homeStructuredData, 'WebSite')[0];
  const homeHtml = prerenderedHtml.get('/');
  assert.ok(organization && website && homeHtml, 'homepage exposes explicit organization and website entities');
  assert.equal(organization.name, 'NoCharge', 'organization name matches the visible site brand');
  assert.equal(organization.url, 'https://nocharge.net/', 'organization identity resolves to the canonical homepage');
  assert.deepEqual(organization.sameAs, ['https://www.facebook.com/nochargenet/'], 'Organization sameAs contains the verified NoCharge Facebook Page');
  assert.deepEqual(website.sameAs, ['https://www.facebook.com/nochargenet/'], 'WebSite sameAs contains the verified NoCharge Facebook Page');
  assert.equal(website.publisher['@id'], organization['@id'], 'WebSite publisher is linked to the NoCharge organization entity');
  assert.ok(homeHtml.includes('Free browser games, local-first tools, practical guides, printables, and app showcases.'), 'homepage visibly explains the NoCharge entity and its scope');
  // The homepage display withdrew two Experience cards. Those records stay
  // published and reachable from the Experiences directory the homepage links,
  // and nothing else on `/` may link to their detail routes.
  const homeExperienceExclusions = new Set(homeDiscovery.HOME_EXPERIENCE_CARD_EXCLUSIONS);
  assert.ok(homeExperienceExclusions.size > 0, 'the homepage keeps an explicit withdrawn-card list');
  for (const exp of registry.getPublishedBySection('experiences')) {
    if (homeExperienceExclusions.has(exp.slug)) {
      assert.equal(exp.status, 'published', `${exp.slug} stays published while its card is withdrawn`);
      assert.ok(!homeHtml.includes(`href="/experiences/${exp.slug}/"`), `${exp.slug} card is not rendered on the homepage`);
      continue;
    }
    assert.ok(homeHtml.includes(`href="/experiences/${exp.slug}/"`), `homepage links directly to experience ${exp.slug}`);
  }
  assert.ok(homeHtml.includes('href="/experiences/"'), 'the homepage still links the Experiences directory that lists every published release');

  for (const sectionId of ['experiences', 'tools', 'guides', 'printables']) {
    const section = registry.CONTENT_SECTIONS.find((candidate) => candidate.id === sectionId);
    const directoryData = section && structuredDataByPath.get(section.path);
    const entries = registry.getPublishedBySection(sectionId);
    // Tools and printables publish a @graph; the directory node is the one whose @id ends in #directory.
    const collection = sectionId === 'tools'
      ? graphNodes(directoryData, 'CollectionPage')[0]
      : sectionId === 'printables'
        ? graphNodes(directoryData, 'CollectionPage').find((node) => String(node['@id']).endsWith('#directory'))
        : directoryData;
    const itemList = collection?.mainEntity;
    assert.ok(collection && itemList, `${sectionId} directory has registry-derived collection JSON-LD`);
    assert.equal(collection['@type'], 'CollectionPage', `${sectionId} directory retains CollectionPage semantics`);
    assert.equal(itemList['@type'], 'ItemList', `${sectionId} directory collection uses an ItemList`);
    assert.equal(itemList.numberOfItems, entries.length, `${sectionId} item count is derived from published registry entries`);
    assert.deepEqual(
      itemList.itemListElement.map((listItem) => listItem.item.url).sort(),
      entries.map((entry) => `https://nocharge.net${registry.getContentPath(entry)}`).sort(),
      `${sectionId} ItemList includes only published canonical detail URLs`,
    );
  }

  for (const section of registry.CONTENT_SECTIONS) {
    const html = prerenderedHtml.get(section.path);
    assert.ok(html, `section directory is prerendered: ${section.path}`);
    const visibleHtml = htmlEntities(html);
    // Printables intentionally shows three previews per collection; complete
    // crawlable inventories live on its collection/topic pages and sitemap.
    const expectedDirectoryEntries = section.id === 'printables'
      ? (await vite.ssrLoadModule('/src/content/printableDiscovery.ts')).getPrintableCategories().flatMap(category => category.entries.slice(0, 3))
      : registry.getPublishedBySection(section.id);
    for (const entry of expectedDirectoryEntries) {
      assert.ok(visibleHtml.includes(entry.title), `section directory ${section.path} includes published ${entry.title}`);
    }
  }

  const printableDiscovery = await vite.ssrLoadModule('/src/content/printableDiscovery.ts');
  const printableCategories = printableDiscovery.getPrintableCategories();
  const printableEntries = registry.getPublishedBySection('printables');
  assert.ok(printableEntries.length > 0, 'the published registry retains a printable inventory');
  assert.equal(new Set(printableEntries.map((entry) => entry.slug)).size, printableEntries.length, 'published printable slugs are unique');
  assert.equal(printableCategories.reduce((total, category) => total + category.entries.length, 0), printableEntries.length, 'printable categories account for every published sheet');
  for (const category of printableCategories) assert.ok(category.entries.length > 0, `${category.name} retains published sheets`);
  const printablesHubHtml = htmlEntities(prerenderedHtml.get('/printables/'));
  assert.equal(printableCategories.length, 6, 'six published category routes are derived from the printable registry');
  assert.ok(printablesHubHtml.includes('Choose, adjust, print.'), 'the printables hub explains the browser-only print workflow');
  assert.ok(printablesHubHtml.includes('US Letter or A4'), 'the printables hub visibly documents both paper sizes');
  assert.ok(printablesHubHtml.includes('data-ad-slot="printables-hub-footer"'), 'the printables hub has its approved footer placement');
  const printableKits = await vite.ssrLoadModule('/src/content/printableKits.ts');
  const printableGuideLinks = await vite.ssrLoadModule('/src/content/printableGuideLinks.ts');
  assert.deepEqual(printableKits.getPrintableKitIssues(), [], 'every printable kit sheet and companion guide resolves in the published registry');
  assert.equal(printablesHubHtml.includes('id="printable-kits"'), true, 'the printables hub renders its kit section');
  const liveKits = printableKits.getPrintableKits().filter((kit) => kit.sheets.length > 0);
  assert.ok(printablesHubHtml.includes('data-printable-kits-callout'), 'the printables hub renders the compact kits callout');
  assert.ok(printablesHubHtml.includes('href="/printables/kits/"'), 'the kits callout links to /printables/kits/');
  assert.ok(printablesHubHtml.replace(/<!-- -->/gu, '').includes(`Browse ${liveKits.length} printable ${liveKits.length === 1 ? 'kit' : 'kits'}`), 'the kits callout states the live kit count');
  assert.equal((printablesHubHtml.match(/data-printable-kit=/gu) ?? []).length, 0, 'the hub no longer embeds the full kit cards');
  const kitsPageHtml = prerenderedHtml.get('/printables/kits/');
  assert.ok(kitsPageHtml, 'the printable kits subpage is prerendered');
  assert.ok(kitsPageHtml.includes('data-printable-kits-page'), 'the kits subpage carries its page marker');
  assert.equal((kitsPageHtml.match(/data-printable-kit=/gu) ?? []).length, liveKits.length, 'the kits subpage renders every live kit card');
  assert.equal(printablesHubHtml.includes('catalog-grid'), false, 'the printables hub keeps its sheet grid off the server-rendered page');
  const hubGuides = printableGuideLinks.getPrintableRelatedGuides();
  assert.ok(hubGuides.length > 0 && hubGuides.every((guide) => guide.kind === 'guide'), 'printable guides are derived from published guides only');
  const hubGuideCount = Math.min(3, hubGuides.length);
  assert.ok(printablesHubHtml.replace(/<!-- -->/gu, '').includes(`Showing ${hubGuideCount} of ${hubGuides.length} printable guides.`), 'the printables hub states how many of its printable guides it shows');
  const hubStructured = structuredDataByPath.get('/printables/');
  const hubBreadcrumb = graphNodes(hubStructured, 'BreadcrumbList')[0];
  assert.ok(hubBreadcrumb, 'the printables hub has BreadcrumbList structured data');
  assert.equal(hubBreadcrumb.itemListElement.at(-1).name, 'Printables', 'the hub breadcrumb ends at Printables');
  assert.equal(hubBreadcrumb.itemListElement.at(-1).item, 'https://nocharge.net/printables/', 'the hub breadcrumb targets the canonical hub');
  const hubCollection = graphNodes(hubStructured, 'CollectionPage').find((node) => node['@id'] === 'https://nocharge.net/printables/#directory');
  assert.ok(hubCollection, 'the printables hub keeps its #directory CollectionPage');
  const printableTopicsModule = await vite.ssrLoadModule('/src/content/printableTopics.ts');
  assert.ok(hubCollection.description.includes(`${printableCategories.length} collections and ${printableTopicsModule.getPublishedPrintableTopics().length} topics`), 'the hub description uses the live collection and topic counts');
  const kitsStructured = structuredDataByPath.get('/printables/kits/');
  const kitsCollection = graphNodes(kitsStructured, 'CollectionPage').find((node) => node['@id'] === 'https://nocharge.net/printables/kits/#collection');
  assert.ok(kitsCollection, 'the kits subpage has its CollectionPage node');
  assert.equal(kitsCollection.isPartOf['@id'], 'https://nocharge.net/printables/#directory', 'the kits subpage belongs to the printables directory');
  const kitsList = graphNodes(kitsStructured, 'ItemList')[0];
  assert.ok(kitsList, 'the kits subpage has an ItemList of kits');
  assert.equal(kitsList.numberOfItems, liveKits.length, 'the kits ItemList counts every live kit');
  for (const kit of liveKits) {
    assert.ok(kitsList.itemListElement.some((entry) => entry.url === `https://nocharge.net/printables/kits/#kit-${kit.id}`), `${kit.title} kit appears in the kits ItemList`);
    assert.ok(kitsPageHtml.includes(`id="kit-${kit.id}"`), `${kit.title} kit anchor renders on the kits subpage`);
  }
  const kitsBreadcrumb = graphNodes(kitsStructured, 'BreadcrumbList')[0];
  assert.deepEqual(kitsBreadcrumb.itemListElement.map((entry) => entry.name), ['Home', 'Printables', 'Printable Kits'], 'the kits breadcrumb reads Home, Printables, Printable Kits');
  for (const category of printableCategories) {
    assert.ok(site.getPageSEO(category.path).description.includes(`in ${category.name}.`), `${category.name} description uses its display name`);
  }
  const generatedLlmsFull = await readFile(path.join(dist, 'llms-full.txt'), 'utf8');
  const sourceLlmsFull = await readFile(path.join(root, 'public', 'llms-full.txt'), 'utf8');
  const generatedLlms = await readFile(path.join(dist, 'llms.txt'), 'utf8');
  const publishedRegistry = registry.getPublishedEntries(registry.contentRegistry);
  const kindCount = (kind) => publishedRegistry.filter((entry) => entry.kind === kind).length;
  assert.equal(generatedLlmsFull.includes('{{REGISTRY_INVENTORY}}'), false, 'the generated llms-full.txt has no unexpanded inventory token');
  assert.equal(sourceLlmsFull.includes('528'), false, 'public llms-full.txt keeps no hand-typed registry totals');
  assert.ok(generatedLlmsFull.includes(`- **${publishedRegistry.length} published registry details:** ${kindCount('arcade')} Arcade games, ${kindCount('experience')} App Experiences, ${kindCount('tool')} Tools, ${kindCount('guide')} Guides, and ${kindCount('printable')} Printables.`), 'llms-full.txt registry totals match the published registry');
  assert.ok(generatedLlmsFull.includes(`The sitemap lists **${sitemapPaths.length} canonical URLs**`), 'llms-full.txt sitemap count matches the generated sitemap');
  assert.ok(generatedLlms.includes('## Printable kits\n'), 'llms.txt lists the printable kits section');
  assert.ok(generatedLlms.includes('## Color Studio\n') && generatedLlms.includes('https://nocharge.net/studio/'), 'llms.txt lists the indexable Color Studio hub');
  assert.ok(generatedLlmsFull.includes('Color Studio (https://nocharge.net/studio/)'), 'llms-full.txt lists the indexable Color Studio hub');
  assert.equal(generatedLlms.includes('/studio/color-studio/'), false, 'llms.txt keeps the noindex Color Studio app out of LLM discovery');
  assert.equal(generatedLlmsFull.includes('/studio/color-studio/'), false, 'llms-full.txt keeps the noindex Color Studio app out of LLM discovery');
  // ---- /studio/ social card --------------------------------------------
  // The indexable /studio/ entry route carries a dedicated Color Studio
  // Open Graph / Twitter card baked into the prerendered HTML (no client-side
  // hydration). The Color Studio hub keeps its noindex prerender record.
  const studioEntryHtml = prerenderedHtml.get('/studio/');
  assert.ok(studioEntryHtml, '/studio/ is prerendered');
  for (const [attribute, key, expected] of [
    ['property', 'og:type', 'website'],
    ['property', 'og:url', 'https://nocharge.net/studio/'],
    ['property', 'og:image', 'https://nocharge.net/og/color-studio.png'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', 'https://nocharge.net/og/color-studio.png'],
  ]) {
    const tag = matches(studioEntryHtml, new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="${expected.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&')}"\\s*/>`, 'gu'));
    assert.ok(tag.length === 1, `/studio/ prerendered head carries exactly one <meta ${attribute}="${key}" content="${expected}">`);
  }
  const studioSeo = site.getPageSEO('/studio/');
  for (const [attribute, key] of [['property', 'og:title'], ['property', 'og:description'], ['name', 'twitter:title'], ['name', 'twitter:description']]) {
    const expected = attribute === 'property' && key === 'og:title' ? studioSeo.title : attribute === 'property' ? studioSeo.description : (key === 'twitter:title' ? studioSeo.title : studioSeo.description);
    const tag = matches(studioEntryHtml, new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="${expected.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&')}"\\s*/>`, 'gu'));
    assert.ok(tag.length === 1, `/studio/ prerendered head carries the SEO ${key} for the card`);
  }
  const studioHubHtml = prerenderedHtml.get('/studio/color-studio/');
  assert.ok(studioHubHtml, '/studio/color-studio/ is prerendered');
  assert.ok(studioHubHtml.includes('name="robots" content="noindex,follow"'), '/studio/color-studio/ keeps its noindex prerender rule');
  assert.equal(studioHubHtml.includes('og:image" content="https://nocharge.net/og/color-studio.png'), false, '/studio/color-studio/ keeps the site-wide social card');
  for (const kit of printableKits.getPrintableKits()) assert.ok(generatedLlms.includes(`[${kit.title} kit]`), `llms.txt lists the ${kit.title} kit`);
  for (const category of printableCategories) {
    const categoryHtml = htmlEntities(prerenderedHtml.get(category.path));
    assert.ok(categoryHtml, `printable category is prerendered: ${category.path}`);
    assert.ok(printablesHubHtml.includes(`href="${category.path}"`), `printables hub links to ${category.name}`);
    assert.ok(site.indexablePaths.includes(category.path) && sitemapPaths.includes(category.path), `${category.path} is canonical and appears in the sitemap`);
    assert.ok(categoryHtml.includes(`data-printable-category="${category.slug}"`), `${category.name} category renders its published slug`);
    assert.equal(site.getPageSEO(category.path).robots, 'index,follow', `${category.path} is indexable`);
    const categoryStructuredData = graphNodes(structuredDataByPath.get(category.path), 'CollectionPage')[0];
    assert.ok(categoryStructuredData, `${category.path} has CollectionPage structured data`);
    assert.equal(categoryStructuredData.url, `https://nocharge.net${category.path}`, `${category.path} CollectionPage uses the canonical URL`);
    assert.equal(categoryStructuredData.mainEntity.numberOfItems, category.entries.length, `${category.path} ItemList count matches the category`);
    assert.deepEqual(
      categoryStructuredData.mainEntity.itemListElement.map(({ position, item }) => [position, item.url]),
      category.entries.map((entry, index) => [index + 1, `https://nocharge.net/printables/${entry.slug}/`]),
      `${category.path} ItemList follows the category's visible canonical ordering`,
    );
    for (const entry of category.entries) assert.ok(categoryHtml.includes(`href="/printables/${entry.slug}/"`), `${category.name} links to ${entry.slug}`);
    assert.equal([...categoryHtml.matchAll(/data-ad-slot="([^"]+)"/gu)].length, 1, `${category.path} has one responsive ad slot`);
    assert.ok(categoryHtml.includes('data-ad-slot="printables-category-footer"'), `${category.path} uses the approved category footer placement`);
  }
  for (const topicPage of site.printableTopicPages) {
    const data = structuredDataByPath.get(topicPage.path);
    const collection = graphNodes(data, 'CollectionPage')[0];
    assert.ok(collection, `${topicPage.path} has CollectionPage structured data`);
    assert.equal(collection.url, `https://nocharge.net${topicPage.path}`, `${topicPage.path} CollectionPage uses its canonical URL`);
    assert.equal(collection.mainEntity?.['@type'], 'ItemList', `${topicPage.path} lists its published printable sheets`);
    assert.ok(collection.mainEntity.numberOfItems > 0, `${topicPage.path} ItemList has published entries`);
    const items = collection.mainEntity.itemListElement;
    assert.equal(items.length, collection.mainEntity.numberOfItems, `${topicPage.path} ItemList length matches numberOfItems`);
    assert.deepEqual(items.map(({ position }) => position), items.map((_, index) => index + 1), `${topicPage.path} ItemList positions are consecutive`);
    assert.ok(items.every(({ url }) => /^https:\/\/nocharge\.net\/printables\//u.test(url)), `${topicPage.path} only lists canonical printable detail routes`);
    const breadcrumbItems = collection.breadcrumb?.itemListElement ?? [];
    assert.deepEqual(breadcrumbItems.map(({ position }) => position), [1, 2, 3], `${topicPage.path} topic breadcrumb positions are consecutive`);
    assert.equal(breadcrumbItems[2]?.item, `https://nocharge.net${topicPage.path}`, `${topicPage.path} breadcrumb ends at the canonical topic URL`);
  }
  for (const entry of printableEntries) {
    const route = `/printables/${entry.slug}/`;
    const printableHtml = htmlEntities(prerenderedHtml.get(route));
    assert.ok(printableHtml, `printable sheet is prerendered: ${route}`);
    assert.ok(printableHtml.includes(`data-printable-page="${entry.slug}"`), `${route} renders its local sheet component`);
    assert.ok(printableHtml.includes(`data-printable-sheet="${entry.slug}"`), `${route} has a clearly marked paper surface`);
    assert.ok(printableHtml.includes('data-paper-size="letter"'), `${route} starts with US Letter sizing`);
    assert.ok(printableHtml.includes('value="a4"'), `${route} offers A4 sizing`);
    assert.ok(printableHtml.includes('Print or save as PDF'), `${route} provides a client-side print action`);
    assert.ok(printableHtml.includes(entry.instructions), `${route} renders the full authored directions on the sheet`);
    assert.ok(printableHtml.includes('https://nocharge.net/printables/'), `${route} carries the subtle NoCharge attribution`);
    const slotIds = [...printableHtml.matchAll(/data-ad-slot="([^"]+)"/gu)].map(([, slotId]) => slotId);
    assert.deepEqual(slotIds, ['printables-detail-below-sheet', 'printables-detail-related-footer'], `${route} has exactly two approved responsive ad placements`);
    const controlsIndex = printableHtml.indexOf('class="printable-page-tools"');
    const sheetIndex = printableHtml.indexOf('data-printable-sheet=');
    const sheetFooterIndex = printableHtml.indexOf('class="printable-sheet__footer"');
    const sheetEndIndex = printableHtml.indexOf('</section>', sheetFooterIndex);
    const belowSheetAdIndex = printableHtml.indexOf('data-ad-slot="printables-detail-below-sheet"');
    const relatedIndex = printableHtml.indexOf('class="printable-page__after"');
    const relatedSectionIndex = printableHtml.indexOf('class="printable-page__related"');
    const relatedFooterAdIndex = printableHtml.indexOf('data-ad-slot="printables-detail-related-footer"');
    const backIndex = printableHtml.indexOf('class="printable-page__back"');
    assert.ok(controlsIndex < sheetIndex && sheetIndex < sheetFooterIndex && sheetFooterIndex < sheetEndIndex && sheetEndIndex < belowSheetAdIndex && belowSheetAdIndex < relatedIndex,
      `${route} first detail ad is below the complete sheet, away from print controls`);
    assert.ok(relatedIndex < relatedSectionIndex && relatedSectionIndex < relatedFooterAdIndex && relatedFooterAdIndex < backIndex,
      `${route} second detail ad follows the related-content section and precedes the back link`);
    assert.ok(site.indexablePaths.includes(route) && sitemapPaths.includes(route), `${route} is canonical and appears in the sitemap`);
    const printableData = structuredDataByPath.get(route);
    const webpageNodes = graphNodes(printableData, 'WebPage');
    const creativeWorkNodes = graphNodes(printableData, 'CreativeWork');
    assert.equal(webpageNodes.length, 1, `${route} has one WebPage entity`);
    assert.equal(creativeWorkNodes.length, 1, `${route} has one CreativeWork entity`);
    const webpage = webpageNodes[0];
    const creativeWork = creativeWorkNodes[0];
    const canonical = `https://nocharge.net${route}`;
    assert.equal(webpage.url, canonical, `${route} WebPage uses the canonical URL`);
    assert.equal(webpage.mainEntity?.['@id'], creativeWork['@id'], `${route} WebPage points to its CreativeWork entity`);
    assert.equal(creativeWork.mainEntityOfPage?.['@id'], webpage['@id'], `${route} CreativeWork points back to its WebPage`);
    assert.equal(creativeWork.name, entry.title, `${route} schema name matches the visible title`);
    assert.equal(creativeWork.description, entry.summary, `${route} schema description matches the published summary`);
    assert.equal(creativeWork.datePublished, entry.publishedAt, `${route} schema publication date matches metadata`);
    assert.equal(creativeWork.dateModified, entry.updatedAt, `${route} schema update date matches metadata`);
    assert.deepEqual(creativeWork.keywords, [...entry.tags], `${route} schema keywords match its registry tags`);
    assert.equal(creativeWork.creator?.['@id'], 'https://nocharge.net/#organization', `${route} schema creator resolves to the NoCharge organization`);
    assert.equal(creativeWork.isPartOf?.['@id'], 'https://nocharge.net/#website', `${route} schema belongs to the NoCharge website`);
    assert.equal(creativeWork.isAccessibleForFree, true, `${route} is marked as a free printable resource`);
    assert.equal(creativeWork.url, canonical, `${route} structured data uses its canonical URL`);
    if (entry.answerKeyAvailable) {
      assert.ok(printableHtml.includes('aria-controls="printable-answer-key"'), `${route} has an optional answer-key control`);
      assert.ok(/<section(?=[^>]*\bclass="printable-answer-key")(?=[^>]*\shidden(?:=""|\s|>))[^>]*>/u.test(printableHtml), `${route} keeps its answer key hidden until requested`);
    }
  }

  const christmasSudokuSlugs = ['snowflake-4x4-sudoku', 'gingerbread-4x4-sudoku', 'ornament-4x4-sudoku', 'candlelight-4x4-sudoku'];
  for (const slug of christmasSudokuSlugs) {
    const printableHtml = htmlEntities(prerenderedHtml.get(`/printables/${slug}/`));
    assert.ok(printableHtml.includes('href="/printables/mini-4x4-sudoku/"'), `${slug} links to the 4×4 Mini Sudoku printable`);
    assert.ok(printableHtml.includes('href="/tools/sudoku-helper/"'), `${slug} keeps its Sudoku Helper link`);
    assert.ok(printableHtml.includes('Related printables, games, tools, and guides.'), `${slug} labels its cross-printable recommendation clearly`);
  }
  const sudokuHelperHtml = htmlEntities(prerenderedHtml.get('/tools/sudoku-helper/'));
  for (const relatedPath of [
    '/tools/nonogram-clue-calculator/',
    '/tools/solitaire-comparator/',
    '/guides/a-local-first-workflow-for-browser-tools/',
    '/printables/mini-4x4-sudoku/',
    '/guides/mini-4x4-sudoku-with-kids-and-classrooms/',
  ]) {
    assert.ok(sudokuHelperHtml.includes(`href="${relatedPath}"`), `Sudoku Helper renders related link ${relatedPath}`);
  }

  const spaceWordSearch = htmlEntities(prerenderedHtml.get('/printables/space-word-search/')).replaceAll('<!-- -->', '');
  const wordGridMarkup = spaceWordSearch.match(/<table class="printable-grid printable-word-grid[^"]*"[^>]*>([\s\S]*?)<\/table>/u)?.[1];
  assert.ok(wordGridMarkup, 'Space Word Search prerenders its actual local letter grid');
  const wordGrid = [...wordGridMarkup.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gu)].map(([, rowMarkup]) =>
    [...rowMarkup.matchAll(/<td[^>]*>([A-Z])<\/td>/gu)].map(([, letter]) => letter),
  );
  assert.equal(wordGrid.length, 12, 'Space Word Search prints a 12 by 12 grid');
  assert.ok(wordGrid.every((row) => row.length === 12), 'Space Word Search has twelve letters in each row');
  // Answer-key coordinates are 1-based (row, column from the upper-left corner); each word must read exactly there.
  const vectorByDirection = { E: [0, 1], W: [0, -1], S: [1, 0], N: [-1, 0], SE: [1, 1], SW: [1, -1], NE: [-1, 1], NW: [-1, -1] };
  const textByDirection = {
    E: 'left to right', W: 'right to left', S: 'top to bottom', N: 'bottom to top',
    SE: 'diagonally down and to the right', SW: 'diagonally down and to the left',
    NE: 'diagonally up and to the right', NW: 'diagonally up and to the left',
  };
  const answerKey = spaceWordSearch.match(/<ul class="printable-answer-list">([\s\S]*?)<\/ul>/u)?.[1] ?? '';
  const answerItems = [...answerKey.matchAll(/<li><strong>([A-Z]+):<\/strong> row (\d+), column (\d+), ([^<]+?)\.<\/li>/gu)]
    .map(([, word, row, column, text]) => ({ word, row: Number(row), column: Number(column), text }));
  assert.equal(answerItems.length, 6, 'the answer key lists all six space words');
  for (const item of answerItems) {
    const direction = Object.keys(textByDirection).find((key) => textByDirection[key] === item.text);
    assert.ok(direction, `${item.word} answer-key direction is a known reading direction`);
    const [rowStep, columnStep] = vectorByDirection[direction];
    const read = Array.from({ length: item.word.length }, (_, index) =>
      wordGrid[item.row - 1 + rowStep * index]?.[item.column - 1 + columnStep * index] ?? '').join('');
    assert.equal(read, item.word, `${item.word} is present at its answer-key coordinates and direction`);
  }
  assert.ok(spaceWordSearch.includes('Words run in all eight directions'), 'Space Word Search states that words run in all eight directions');

  const printableStyles = await readFile(path.join(root, 'src/editorial.css'), 'utf8');
  const printRules = printableStyles.slice(printableStyles.indexOf('@media print {'));
  assert.ok(printableStyles.includes('@page printable-letter { size: Letter portrait;'), 'print CSS defines a portrait US Letter page');
  assert.ok(printableStyles.includes('@page printable-a4 { size: A4 portrait;'), 'print CSS defines a portrait A4 page');
  assert.ok(printRules.includes('.printable-page > :not(.printable-sheet)') && printRules.includes('[data-print-controls]'),
    'print CSS removes surrounding content and all page controls');
  assert.ok(printableStyles.includes('.printable-answer-key[hidden] { display: none !important; }'), 'a hidden answer key stays hidden in both screen and print styles');
  assert.ok(printRules.includes('.ad-slot, [data-ad-slot] { min-height: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; }'),
    'printable print CSS removes ad height, spacing, padding, and borders completely');
  assert.ok(printRules.includes('break-before: page; page-break-before: always;'), 'requested answer keys start on a separate printed page');

  const llmsTxt = await readFile(path.join(dist, 'llms.txt'), 'utf8');
  const llmsFullTxt = await readFile(path.join(dist, 'llms-full.txt'), 'utf8');
  for (const tool of registry.getPublishedBySection('tools')) {
    assert.ok(llmsTxt.includes(`https://nocharge.net/tools/${tool.slug}/`), `LLM directory contains ${tool.slug}`);
  }
  const discovery = await vite.ssrLoadModule('/src/content/toolDiscovery.ts');
  const toolsHubHtml = htmlEntities(prerenderedHtml.get('/tools/'));
  assert.ok(toolsHubHtml.includes('data-tools-quick-jumps="true"'), 'Tools hub prerenders its compact category navigation');
  for (const group of discovery.getToolGroups()) {
    const filterUrl = `/tools/?${new URLSearchParams({ category: group.category })}#directory-title`;
    assert.ok(toolsHubHtml.includes(`<a href="${filterUrl}">${group.category}</a>`), `category ${group.category} links to its URL-backed directory filter`);
    assert.ok(homeHtml.includes(filterUrl), `homepage links to the ${group.category} filter`);
    assert.ok(llmsTxt.includes('## Tools'), 'LLM directory has a Tools section');
    for (const tool of group.entries) assert.ok(toolsHubHtml.includes(`href="/tools/${tool.slug}/"`), `category links to ${tool.slug}`);
  }
  for (const category of printableCategories) {
    assert.ok(llmsFullTxt.includes(`https://nocharge.net${category.path}`), `full directory links to printable category ${category.name}`);
    assert.ok(llmsFullTxt.includes(`### [${category.name}]`), `full directory groups printable category ${category.name}`);
  }
  for (const entry of printableEntries) {
    const canonicalUrl = `https://nocharge.net/printables/${entry.slug}/`;
    assert.ok(llmsFullTxt.includes(canonicalUrl), `dist/llms-full.txt lists printable ${entry.slug}`);
  }
  const publishedGuides = registry.getPublishedBySection('guides').filter((entry) => entry.kind === 'guide');
  assert.ok(publishedGuides.length > 0, 'the published guide inventory is non-empty');
  // dist llms files are generated by scripts/prerender.mjs (the single source
  // of truth; there is no hand-maintained public/llms.txt). public/llms-full.txt
  // is only the extended-reference base template the generator expands.
  const publicLlmsFullTxt = await readFile(path.join(root, 'public/llms-full.txt'), 'utf8');
  for (const guide of publishedGuides) {
    const canonicalUrl = `https://nocharge.net/guides/${guide.slug}/`;
    assert.ok(llmsTxt.includes(canonicalUrl), `dist/llms.txt lists published guide ${guide.slug}`);
    assert.ok(llmsFullTxt.includes(canonicalUrl), `dist/llms-full.txt lists published guide ${guide.slug}`);
    assert.ok(publicLlmsFullTxt.includes(canonicalUrl), `public/llms-full.txt lists published guide ${guide.slug}`);
  }
  const winterGuideSlug = 'winter-holiday-printable-activities';
  const winterGuidePath = `/guides/${winterGuideSlug}/`;
  const winterGuide = registry.getPublishedBySlug('guides', winterGuideSlug);
  assert.ok(winterGuide?.kind === 'guide', 'the evergreen winter printable guide resolves from the published registry');
  if (winterGuide?.kind === 'guide') {
    const winterGuideProse = winterGuide.sections.flatMap((section) => [...section.paragraphs, ...(section.steps ?? [])]);
    const winterGuideWords = winterGuideProse.join(' ').trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(winterGuide.sections.length >= 7, 'the guide has enough sections for the late editorial ad placement');
    assert.ok(winterGuideWords >= 800, `the guide meets the 800-word prose minimum (found ${winterGuideWords})`);
    assert.doesNotMatch(winterGuideProse.join(' '), /(?:\bcountdown\b|\b\d+\s+days?\s+(?:until|left)\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}\b|\b20\d{2}\b)/iu, 'guide prose contains no countdown or date-pinned claims');
  }
  const winterGuideHtml = prerenderedHtml.get(winterGuidePath);
  assert.equal(matches(winterGuideHtml ?? '', /data-ad-slot="guides-detail-mid-editorial"/gu).length, 1, 'the rendered guide receives exactly one mid-editorial ad slot');
  assert.equal(matches(winterGuideHtml ?? '', /data-ad-slot="guides-detail-late-editorial"/gu).length, 1, 'the rendered guide receives exactly one late editorial ad slot');
  assert.equal(matches(winterGuideHtml ?? '', /data-ad-slot="guides-detail-footer"/gu).length, 1, 'the rendered guide receives exactly one footer ad slot');
  const winterCompanionPaths = [
    '/printables/holiday/',
    '/printables/snowflake-4x4-sudoku/',
    '/printables/gingerbread-4x4-sudoku/',
    '/printables/ornament-4x4-sudoku/',
    '/printables/candlelight-4x4-sudoku/',
    '/printables/mazes-sleigh-bell-route/',
    '/printables/mini-4x4-sudoku/',
    '/tools/sudoku-helper/',
  ];
  for (const route of winterCompanionPaths) {
    assert.ok(winterGuideHtml?.includes(`href="${route}"`), `the guide renders a link to ${route}`);
    assert.ok(prerenderedHtml.get(route)?.includes(`href="${winterGuidePath}"`), `${route} renders a reciprocal guide link`);
  }
  const coosJointFacebookUrl = 'https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/';
  assert.ok(llmsFullTxt.includes(coosJointFacebookUrl) && llmsFullTxt.includes('cooze joint') && llmsFullTxt.includes('coozejoint'), 'llms-full.txt mirrors the current Facebook URL and spelling variants');
  const toolFaq = graphNodes(structuredDataByPath.get('/tools/'), 'FAQPage')[0];
  assert.ok(toolFaq?.mainEntity.length, 'tools hub includes a FAQ');
  for (const item of toolFaq.mainEntity) assert.ok(htmlEntities(prerenderedHtml.get('/tools/')).includes(item.acceptedAnswer.text), 'FAQ answer is visible');
  for (const exp of registry.getPublishedBySection('experiences')) {
    const canonicalUrl = `https://nocharge.net/experiences/${exp.slug}/`;
    assert.ok(llmsTxt.includes(canonicalUrl), `dist/llms.txt lists canonical URL for ${exp.slug}`);
    assert.ok(llmsFullTxt.includes(canonicalUrl), `dist/llms-full.txt lists canonical URL for ${exp.slug}`);
  }

  const companionGuides = {
    'classroom-workshop-timeboxing': ['visual-timer', 'tournament-bracket'],
    'tabletop-dice-probability-explained': ['dice-roller', 'tournament-bracket'],
    'creator-aspect-ratio-ppi-tempo': ['screen-calculator', 'tap-metronome', 'singing-bowl-engine'],
  };
  for (const [guide, tools] of Object.entries(companionGuides)) {
    const guideHtml = prerenderedHtml.get(`/guides/${guide}/`);
    assert.ok(guideHtml?.includes('data-ad-slot="guides-detail-mid-editorial"'), `${guide} retains its editorial ad placement`);
    assert.ok(guideHtml?.includes('data-ad-slot="guides-detail-footer"'), `${guide} retains its footer ad placement`);
    assert.ok(graphNodes(structuredDataByPath.get(`/guides/${guide}/`), 'Article').length, `${guide} exposes Article schema`);
    for (const tool of tools) {
      assert.ok(guideHtml.includes(`href="/tools/${tool}/"`), `${guide} links to ${tool}`);
      assert.ok(prerenderedHtml.get(`/tools/${tool}/`)?.includes(`href="/guides/${guide}/"`), `${tool} links back to ${guide}`);
    }
  }
  assert.ok(prerenderedHtml.get('/guides/tabletop-dice-probability-explained/').includes('<table>'), 'dice guide contains a semantic reference table');

  const discoverHtml = prerenderedHtml.get('/discover/');
  const toolsHtml = prerenderedHtml.get('/tools/');
  assert.ok(prerenderedHtml.get('/guides/a-practical-guide-to-interface-contrast/')?.includes('Related Guides &amp; Tools'), 'existing guide navigation keeps its established accessible heading');
  // Newly migrated Experiences need crawlable, reciprocal task-focused support.
  for (const [experience, guide] of [
    ['barn-road-chronicles', 'barn-road-chronicles-controls-saves-and-first-session'],
    ['shattered-foil', 'shattered-foil-modes-controls-and-local-settings'],
    ['yearglass-sanctuary', 'yearglass-sanctuary-care-journal-and-browser-saves'],
  ]) {
    const guidePath = `/guides/${guide}/`;
    const experiencePath = `/experiences/${experience}/`;
    const guideHtml = prerenderedHtml.get(guidePath);
    assert.ok(guideHtml?.includes('Related Experiences, Guides &amp; Tools'), `${guide} labels its Experience companions accurately`);
    assert.ok(guideHtml?.includes(`href="${experiencePath}"`), `${guide} links to the actual Experience`);
    assert.ok(prerenderedHtml.get(experiencePath)?.includes(`href="${guidePath}"`), `${experience} links to its supporting guide`);
    assert.ok(graphNodes(structuredDataByPath.get(guidePath), 'Article').length, `${guide} exposes matching Article schema`);
    assert.ok(sitemapPaths.includes(guidePath), `${guide} is indexable and included in the sitemap`);
    for (const filename of ['llms.txt', 'llms-full.txt']) {
      const inventory = await readFile(path.join(dist, filename), 'utf8');
      assert.ok(inventory.includes(`https://nocharge.net${guidePath}`), `${filename} includes ${guide}`);
    }
  }
  const guidesHtml = prerenderedHtml.get('/guides/');
  assert.ok(discoverHtml && toolsHtml && guidesHtml, 'published directories are available for gating checks');
  const visibleDiscoverHtml = htmlEntities(discoverHtml);
  const visibleToolsHtml = htmlEntities(toolsHtml);
  const visibleGuidesHtml = htmlEntities(guidesHtml);
  for (const entry of registry.getPublishedEntries()) {
    assert.ok(visibleDiscoverHtml.includes(entry.title), `Discover includes the published entry ${entry.title}`);
  }
  for (const entry of registry.getPublishedBySection('tools')) {
    assert.ok(visibleToolsHtml.includes(entry.title), `Tools directory includes the published tool ${entry.title}`);
  }
  for (const entry of registry.getPublishedBySection('guides')) {
    assert.ok(visibleGuidesHtml.includes(entry.title), `Guides directory includes the published guide ${entry.title}`);
  }

  const publishedTools = registry.getPublishedBySection('tools');
  const iconTools = publishedTools.filter((entry) => typeof entry.assetIconId === 'string');
  assert.ok(iconTools.length > 0, 'published tools retain a mapped-icon inventory');
  assert.equal(iconTools.length, publishedTools.length, 'every published tool has an approved icon');
  for (const entry of iconTools) {
    const asset = assetRegistry.approvedAssetIcons[entry.assetIconId];
    const detailHtml = prerenderedHtml.get(`/tools/${entry.slug}/`);
    assert.ok(asset && detailHtml, `${entry.slug} has a resolved icon and prerendered detail page`);
    assert.ok(toolsHtml.includes(`class="adaptive-icon catalog-card__icon"`), `Tools cards expose the semantic icon slot`);
    assert.ok(toolsHtml.includes(`data-icon-id="${entry.assetIconId}"`), `${entry.slug} icon appears on the published Tools directory card`);
    assert.ok(toolsHtml.includes(`data-asset-id="${asset.manifestAssetId}"`), `${entry.slug} card icon traces to its manifest asset`);
    assert.ok(detailHtml.includes(`class="adaptive-icon detail-header__title-icon"`), `${entry.slug} detail heading exposes the semantic icon slot`);
    assert.ok(detailHtml.includes(`data-icon-id="${entry.assetIconId}"`), `${entry.slug} icon appears on its published detail route`);
    assert.ok(detailHtml.includes(`data-asset-id="${asset.manifestAssetId}"`), `${entry.slug} detail icon traces to its manifest asset`);
  }

  assert.ok(site.publishedContentPages.some((page) => page.path === '/arcade/simon/'), 'the approved Simon pilot receives a prerendered detail route');
  for (const slug of [
    'lights-out', 'last-token', 'hangman', 'tic-tac-toe', 'four-in-a-row', 'twenty-forty-eight', 'word-loom',
    'beacon-lattice', 'checkers', 'color-flip', 'dots-and-boxes', 'gomoku', 'klondike',
    'minesweeper', 'nine-mens-morris', 'nonogram', 'pass-the-picture', 'reversi', 'sudoku-9x9',
    'tile-garden', 'word-search', 'word-tile-rush',
  ]) {
    assert.ok(site.publishedContentPages.some((page) => page.path === `/arcade/${slug}/`), `${slug} receives a prerendered Arcade detail route`);
  }
  assert.ok(!sitemap.includes('test-draft-private-record'), 'test draft fixture never enters sitemap');
  assert.ok(!sitemap.includes('test-archived-private-record'), 'test archived fixture never enters sitemap');
  assert.ok(!sitemap.includes('test-short-tool-draft'), 'a short unpublished tool never enters sitemap');
  assert.ok(!site.publishedContentPages.some((page) => page.path.includes('test-draft') || page.path.includes('test-archived')), 'unpublished test fixtures never enter static route generation');
  assert.ok(!search.searchIndex.some((document) => document.id.startsWith('test-') || document.title.includes('Secret')), 'unpublished fixtures do not enter the public search index');

  const searchHtml = prerenderedHtml.get('/search/');
  assert.ok(searchHtml, 'search page is prerendered');
  assert.ok(searchHtml.includes('name="robots" content="noindex,follow"'), 'query search page remains noindex');
  assert.ok(!sitemapPaths.includes('/search/'), 'search is excluded from sitemap');
  const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('Allow: /'), 'robots allows crawling of public routes');
  assert.ok(robots.includes('Sitemap: https://nocharge.net/sitemap.xml'), 'robots points directly to the generated sitemap');
  assert.ok(!/draft|archived|private/iu.test(robots), 'robots does not advertise unpublished content paths');

  const routeHtml = new Map(prerenderedHtml);
  const brokenLinks = [];
  const missingFragments = [];
  const nonCanonicalLinks = [];
  for (const [sourceRoute, html] of routeHtml) {
    const anchors = matches(html, /<a\b[^>]*\bhref="([^"]*)"[^>]*>/giu);
    for (const anchor of anchors) {
      const href = htmlEntities(anchor[1]).trim();
      if (!href || /^(?:mailto:|tel:|sms:|javascript:|data:)/iu.test(href)) continue;
      let url;
      try {
        url = new URL(href, `https://nocharge.net${sourceRoute}`);
      } catch {
        brokenLinks.push(`${sourceRoute} -> invalid href ${href}`);
        continue;
      }
      if (url.origin !== 'https://nocharge.net') continue;
      const pathname = decodeURIComponent(url.pathname);
      if (pathname !== '/' && !/\.[a-z0-9]{1,8}$/iu.test(pathname) && !pathname.endsWith('/')) {
        nonCanonicalLinks.push(`${sourceRoute} -> ${pathname}`);
      }
      if (publishedPaths.has(pathname) || pathname.endsWith('/') && publishedPaths.has(`${pathname}`)) {
        if (url.hash) {
          const targetHtml = routeHtml.get(pathname);
          const fragmentId = decodeURIComponent(url.hash.slice(1));
          if (targetHtml) {
            const fragmentIds = new Set([...targetHtml.matchAll(/\sid="([^"]+)"/giu)].map((match) => match[1]));
            if (!fragmentIds.has(fragmentId)) missingFragments.push(`${sourceRoute} -> ${pathname}${url.hash}`);
          }
        }
        continue;
      }
      // Studio artwork routes are dynamic-only below the 12-sheet
      // indexable threshold (docs/studio/architecture.md §2.5): linked
      // from the hub but intentionally not prerendered until then. Once
      // prerendered (studioArtworkPages), they resolve normally above.
      if (
        /^\/studio\/color-studio\/art\/[^/]+\/$/u.test(pathname) &&
        !site.studioArtworkPages.some((page) => page.path === pathname)
      ) {
        continue;
      }
      if (pathname.endsWith('/')) {
        brokenLinks.push(`${sourceRoute} -> missing prerendered route ${pathname}`);
        continue;
      }
      const file = path.join(dist, ...pathname.split('/').filter(Boolean));
      try {
        await access(file);
      } catch {
        brokenLinks.push(`${sourceRoute} -> missing internal file ${pathname}`);
      }
    }
  }
  assert.deepEqual(brokenLinks, [], 'all internal links in prerendered pages resolve without 404s');
  assert.deepEqual(missingFragments, [], 'all internal fragment links resolve to an element id');
  assert.deepEqual(nonCanonicalLinks, [], 'internal links use one direct trailing-slash URL convention');

  for (const route of site.publishedContentPages.map((page) => page.path)) {
    assert.ok(route === '/' || route.endsWith('/'), `canonical route ends directly with a slash: ${route}`);
  }
  // ---- Published-record aliases -------------------------------------------
  // A shared, non-canonical address must never be a dead end on static hosting,
  // while staying out of the indexable inventory. The contract below is what the
  // bracket tool fix (and any future alias) has to satisfy.
  const aliasModule = await vite.ssrLoadModule('/src/content/aliases.ts');
  assert.ok(aliasModule.contentAliases.length > 0, 'at least one published-record alias is declared');
  assert.ok(
    site.contentAliasPages.every((page) => !site.prerenderPaths.includes(page.path)),
    'alias documents are excluded from the canonical prerender inventory',
  );
  assert.ok(
    site.contentAliasPages.every((page) => !site.indexablePaths.includes(page.path)),
    'alias documents are never indexable',
  );
  assert.ok(
    site.contentAliasPages.every((page) => !sitemapPaths.includes(page.path)),
    'alias documents are never advertised in the sitemap',
  );

  const canonicalPathSet = new Set(site.publishedContentPages.map((page) => page.path));
  const seenAliasPaths = new Set();
  for (const alias of aliasModule.contentAliases) {
    const target = aliasModule.canonicalDetailPath(alias);
    assert.ok(canonicalPathSet.has(target), `${alias.aliasPath} aliases a published canonical route (${target})`);
    assert.equal(
      aliasModule.getContentAlias(alias.aliasPath)?.aliasPath,
      alias.aliasPath,
      `${alias.aliasPath} resolves back to itself through the alias lookup`,
    );
    assert.equal(
      aliasModule.getContentAlias(alias.aliasPath.replace(/\/$/u, '')),
      aliasModule.getContentAlias(alias.aliasPath),
      `${alias.aliasPath} also resolves without the trailing slash`,
    );
    assert.ok(!canonicalPathSet.has(alias.aliasPath), `${alias.aliasPath} does not shadow a canonical route`);
    assert.ok(!seenAliasPaths.has(alias.aliasPath), `${alias.aliasPath} is declared once`);
    seenAliasPaths.add(alias.aliasPath);
    assert.ok(!target.includes(alias.aliasPath), `${alias.aliasPath} redirects in one hop, never to itself`);
    assert.equal(
      app.pageRouteIdForPath(alias.aliasPath),
      'contentAlias',
      `${alias.aliasPath} resolves to the alias route component`,
    );

    // The emitted document must be a real HTML file with a canonical pointer and
    // an inline redirect, so static hosts without an SPA fallback still serve it.
    const aliasHtmlPath = path.join(dist, ...alias.aliasPath.split('/').filter(Boolean), 'index.html');
    const aliasHtml = await readFile(aliasHtmlPath, 'utf8');
    assert.ok(
      aliasHtml.includes(`<link rel="canonical" href="${new URL(target, 'https://nocharge.net').toString()}"`),
      `${alias.aliasPath} document points rel=canonical at ${target}`,
    );
    assert.ok(aliasHtml.includes('<meta name="robots" content="noindex,follow"'), `${alias.aliasPath} document is noindex,follow`);
    assert.ok(aliasHtml.includes(`var t=${JSON.stringify(target)}`), `${alias.aliasPath} document inlines its redirect target`);
    assert.ok(
      aliasHtml.includes('window.location.replace(t+window.location.search+window.location.hash)'),
      `${alias.aliasPath} document preserves query and hash across the redirect`,
    );
    assert.ok(!/<aside\b[^>]*\bdata-ad-slot=/iu.test(aliasHtml), `${alias.aliasPath} document carries no ad slots`);
    const aliasHead = aliasHtml.slice(0, aliasHtml.indexOf('</head>'));
    assert.ok(
      aliasHead.indexOf('window.location.replace(') > 0 && aliasHead.indexOf('src="/src/main.tsx"') === -1,
      `${alias.aliasPath} redirects from the document head before the app bundle runs`,
    );
  }
  // The originally reported dead ends must stay resolved.
  for (const legacyPath of ['/tools/tournament-bracket-generator/', '/tools/team-tournament-bracket-generator/']) {
    const alias = aliasModule.getContentAlias(legacyPath);
    assert.ok(alias, `${legacyPath} is a registered alias`);
    assert.equal(aliasModule.canonicalDetailPath(alias), '/tools/tournament-bracket/', `${legacyPath} redirects to the bracket tool`);
    assert.equal(
      app.pageRouteIdForPath(legacyPath),
      'contentAlias',
      `${legacyPath} no longer falls through to the not-found route`,
    );
  }
  assert.ok(
    site.publishedContentPages.some((page) => page.path === '/tools/tournament-bracket/'),
    'the canonical bracket tool route remains published',
  );
  assert.ok(
    site.toolEmbedPages.some((page) => page.path === '/tools/tournament-bracket/embed/'),
    'the canonical bracket tool keeps its ad-free embed document',
  );
  // A no-slash visitor is normalized to the canonical trailing-slash URL by the
  // 404 document, so the base shell must stay free of alias-specific routing.
  const notFoundHtml = await readFile(path.join(dist, '404.html'), 'utf8');
  assert.ok(
    notFoundHtml.includes('window.location.replace(k+"/"+window.location.search+window.location.hash)'),
    'the 404 document canons the missing trailing slash instead of reporting a dead end',
  );
  assert.ok(
    notFoundHtml.includes('"/tools/tournament-bracket"'),
    'the no-slash canonicalizer knows the bracket tool route',
  );


  console.log(`Content registry/prerender checks passed (${site.publishedContentPages.length} published detail routes, ${sitemapPaths.length} canonical sitemap URLs, unique SEO, semantic HTML, published-only indexing, and zero internal 404s).`);
} finally {
  await vite.close();
}
