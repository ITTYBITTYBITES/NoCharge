import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemap = await readFile(path.join(root, 'dist/sitemap.xml'), 'utf8');
const toolCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net\/tools\/[^/]+\/<\/loc>/gu)].length;
assert.ok(toolCount > 0, 'the built sitemap includes published tool routes');
const server = await preview({
  configFile: path.join(root, 'vite.config.ts'), root, logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const viewports = [320, 360, 375, 390, 412, 1440];
const themes = [
  { name: 'light', color: 'light', seasonal: 'standard', resolved: 'light', event: 'none' },
  { name: 'dark', color: 'dark', seasonal: 'standard', resolved: 'dark', event: 'none' },
  { name: 'seasonal-auto', color: 'light', seasonal: 'auto', resolved: 'light', event: 'halloween' },
];
const homeShowcaseHashes = {
  '[data-home-printables]': 'cb8e0475db3a1548262c057729401ead1ca94d8c6248d43330269e58751e1e58',
  '[data-home-tools]': 'd7e08f5c9cf9e85fd7156a02020bcebcc8268bfacbfc7713c58b8bac1728fc22',
};
let browser;
const pageErrors = [];
const nonGetRequests = [];

function themeQuery(theme) {
  return theme.seasonal === 'auto' ? '?previewEvent=halloween' : '';
}

async function assertThemeAndViewport(page, theme, width, route) {
  await page.waitForFunction(({ expectedTheme, expectedEvent, color, seasonal }) => {
    const colorSelect = document.querySelector('select[aria-label="Color theme preference"]');
    const seasonalSelect = document.querySelector('select[aria-label="Seasonal theme preference"]');
    return document.documentElement.dataset.theme === expectedTheme
      && document.documentElement.dataset.event === expectedEvent
      && colorSelect?.value === color && !colorSelect.disabled
      && seasonalSelect?.value === seasonal && !seasonalSelect.disabled;
  }, { expectedTheme: theme.resolved, expectedEvent: theme.event, color: theme.color, seasonal: theme.seasonal });
  assert.equal(await page.locator('select[aria-label="Color theme preference"]').inputValue(), theme.color, `${theme.name}/${width} color selector on ${route}`);
  assert.equal(await page.locator('select[aria-label="Seasonal theme preference"]').inputValue(), theme.seasonal, `${theme.name}/${width} seasonal selector on ${route}`);
  const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  assert.ok(Math.max(dimensions.document, dimensions.body) <= dimensions.viewport + 1, `${theme.name}/${width} ${route} has no horizontal overflow: ${JSON.stringify(dimensions)}`);
}

async function assertReservedAd(page, slotId, theme, width) {
  const slot = page.locator(`[data-ad-slot="${slotId}"]`);
  assert.equal(await slot.count(), 1, `${theme.name}/${width} retains one ${slotId} ad slot`);
  const state = await slot.evaluate(node => {
    const style = getComputedStyle(node);
    const following = node.nextElementSibling;
    const followingTop = () => following?.getBoundingClientRect().top ?? null;
    const before = node.getBoundingClientRect().height;
    const followingBefore = followingTop();
    const frame = node.querySelector('iframe');
    const unit = node.getAttribute('data-ad-unit');
    frame?.remove(); node.removeAttribute('data-ad-unit');
    const empty = node.getBoundingClientRect().height;
    const followingEmpty = followingTop();
    if (unit) node.setAttribute('data-ad-unit', unit);
    if (frame) node.append(frame);
    return {
      status: node.getAttribute('data-ad-status'),
      minHeight: parseFloat(style.minHeight),
      before,
      empty,
      restored: node.getBoundingClientRect().height,
      followingBefore,
      followingEmpty,
      followingRestored: followingTop(),
      frameCount: node.querySelectorAll('iframe').length,
    };
  });
  assert.ok(state.minHeight > 0 && state.empty >= state.minHeight, `${theme.name}/${width} ${slotId} reserves its empty layout box: ${JSON.stringify(state)}`);
  assert.ok(Math.abs(state.before - state.empty) < 1 && Math.abs(state.restored - state.empty) < 1, `${theme.name}/${width} ${slotId} keeps the same height around a creative: ${JSON.stringify(state)}`);
  if (state.followingBefore !== null) assert.ok(Math.abs(state.followingBefore - state.followingEmpty) < 1 && Math.abs(state.followingRestored - state.followingEmpty) < 1, `${theme.name}/${width} ${slotId} does not shift following content when a creative mounts: ${JSON.stringify(state)}`);
}

async function assertHomeShowcases(page, theme, width) {
  for (const [selector, expectedHash] of Object.entries(homeShowcaseHashes)) {
    const section = page.locator(selector);
    const html = await section.evaluate(node => node.outerHTML);
    const actualHash = createHash('sha256').update(html).digest('hex');
    assert.equal(actualHash, expectedHash, `${theme.name}/${width} homepage showcase markup remains byte-for-byte unchanged for ${selector}`);
  }
  const printables = page.locator('[data-home-printables]');
  assert.equal(await printables.locator('article').count(), 3);
  for (const card of await printables.locator('article').all()) {
    assert.match(await card.locator('.home-printable__meta').innerText(), /US Letter \/ A4/u);
    assert.equal(await card.locator('.home-printable__paper').count(), 1);
  }
  const tools = page.locator('[data-home-tools]');
  assert.equal(await tools.locator('article').count(), 4);
  for (const card of await tools.locator('article').all()) {
    assert.equal(await card.locator('.home-tool__preview').count(), 1);
    assert.equal(await card.locator('a a').count(), 0, 'home tool cards do not nest links');
  }
}

async function assertPrintableDirectory(page, theme, width, exerciseTagNavigation) {
  const featured = page.locator('.printables-featured .printable-sheet-card--preview');
  assert.equal(await featured.count(), 6, `${theme.name}/${width} shows six featured printable previews`);
  for (const card of await featured.all()) {
    assert.match(await card.locator('.printable-sheet-card__paper-meta').innerText(), /US Letter|A4/u);
    assert.equal(await card.locator('[data-sheet-preview="catalog"] .home-printable__paper').count(), 1);
  }

  const topAd = page.locator('[data-ad-slot="printables-hub-top"]');
  await assertReservedAd(page, 'printables-hub-top', theme, width);
  const adPosition = await topAd.evaluate(node => {
    const box = node.getBoundingClientRect();
    const intro = document.querySelector('.page-intro').getBoundingClientRect();
    const featuredBox = document.querySelector('.printables-featured').getBoundingClientRect();
    const filtersBox = document.querySelector('.paginated-printables .catalog-filters').getBoundingClientRect();
    return {
      top: box.top,
      bottom: box.bottom,
      height: box.height,
      minHeight: parseFloat(getComputedStyle(node).minHeight),
      introGap: box.top - intro.bottom,
      featuredGap: featuredBox.top - box.bottom,
      filtersTop: filtersBox.top,
      viewport: innerHeight,
    };
  });
  assert.ok(adPosition.introGap >= 16, `${theme.name}/${width} upper Printables ad is separated from the intro: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.top >= -1 && adPosition.bottom <= adPosition.viewport + 1,
    `${theme.name}/${width} upper Printables ad is within the first viewport: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.featuredGap >= 16, `${theme.name}/${width} upper Printables ad stays clear of featured clickable sheets: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.filtersTop >= adPosition.bottom + 16, `${theme.name}/${width} upper Printables ad stays clear of result filters: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.height >= adPosition.minHeight && adPosition.minHeight >= (width > 680 ? 136 : 96),
    `${theme.name}/${width} upper Printables ad keeps reserved responsive height: ${JSON.stringify(adPosition)}`);
  const order = await page.evaluate(() => {
    const follows = (first, next) => {
      const a = document.querySelector(first); const b = document.querySelector(next);
      return Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
    };
    return {
      introBeforeTopAd: follows('.page-intro', '[data-ad-slot="printables-hub-top"]'),
      topAdBeforeFeatured: follows('[data-ad-slot="printables-hub-top"]', '.printables-featured'),
      featuredBeforeResults: follows('.printables-featured', '.paginated-printables'),
      resultsBeforeFooter: follows('.paginated-printables', '[data-ad-slot="printables-hub-footer"]'),
    };
  });
  assert.deepEqual(order, { introBeforeTopAd: true, topAdBeforeFeatured: true, featuredBeforeResults: true, resultsBeforeFooter: true },
    `${theme.name}/${width} keeps the upper banner before browseable printables and the existing footer after results`);

  const categorySelect = page.locator('.paginated-printables .catalog-filters select').nth(0);
  await categorySelect.waitFor({ state: 'visible' });
  const category = await categorySelect.locator('option').nth(1).getAttribute('value');
  assert.ok(category, 'the printables directory has category filter options');
  await categorySelect.selectOption(category);
  await page.waitForFunction(expected => new URL(location.href).searchParams.get('category') === expected, category);
  const cards = page.locator('.paginated-printables .printable-sheet-card--preview');
  await cards.first().waitFor({ state: 'visible' });
  assert.ok(await cards.count() > 0 && await cards.count() <= 12, `${theme.name}/${width} shows a paged printable result set`);

  const card = cards.first();
  assert.match(await card.locator('.printable-sheet-card__paper-meta').innerText(), /US Letter \/ A4/u);
  assert.equal(await card.locator('[data-sheet-preview="catalog"] .home-printable__paper').count(), 1);
  assert.equal(await card.locator('[data-sheet-preview="catalog"] img').count(), 0, 'sheet previews stay image-free HTML/CSS');
  assert.ok(await card.locator('.catalog-card__tags a[href^="/printables/categories/"]').count() === 1, 'each preview card links to its sibling category');
  const tagLinks = page.locator('.paginated-printables .printable-sheet-card--preview .catalog-card__tags a[href*="tag="]');
  assert.ok(await tagLinks.count() > 0, 'printable sibling tag pills retain URL-backed tag destinations');
  const geometry = await card.evaluate(node => {
    const preview = node.querySelector('[data-sheet-preview="catalog"]');
    const body = node.querySelector('.printable-sheet-card__body');
    const previewBox = preview.getBoundingClientRect();
    const bodyBox = body.getBoundingClientRect();
    return {
      display: getComputedStyle(node).display,
      previewRight: previewBox.right,
      bodyLeft: bodyBox.left,
      previewHeight: previewBox.height,
      cardWidth: node.getBoundingClientRect().width,
    };
  });
  assert.equal(geometry.display, 'grid', `${theme.name}/${width} printable cards use the compact split layout`);
  assert.ok(geometry.bodyLeft >= geometry.previewRight - 1, `${theme.name}/${width} printable preview and text stay side by side: ${JSON.stringify(geometry)}`);
  assert.ok(geometry.previewHeight <= 180 && geometry.cardWidth <= width, `${theme.name}/${width} printable card remains compact: ${JSON.stringify(geometry)}`);

  if (exerciseTagNavigation) {
    const tagLink = tagLinks.first();
    const expected = new URL(await tagLink.getAttribute('href'), origin);
    assert.equal(expected.pathname, '/printables/');
    assert.ok(expected.searchParams.get('tag'));
    assert.equal(expected.hash, '#printables-filter-results');
    await tagLink.click();
    await page.waitForFunction(({ tag }) => new URL(location.href).searchParams.get('tag') === tag, { tag: expected.searchParams.get('tag') });
    assert.equal(new URL(page.url()).hash, '#printables-filter-results');
  }
  await assertReservedAd(page, 'printables-hub-footer', theme, width);
}

async function assertToolsDirectory(page, theme, width, exerciseTagNavigation) {
  const featured = page.locator('[data-tools-featured]');
  assert.equal(await featured.locator('.home-tool').count(), 2, `${theme.name}/${width} shows only the two curated featured previews`);
  for (const card of await featured.locator('.home-tool').all()) {
    assert.equal(await card.locator('.home-tool__preview').count(), 1);
    assert.equal(await card.locator('.home-tool__preview img').count(), 0, 'tool previews use HTML/CSS, not bitmap cards');
    assert.match(await card.locator('h3 a').getAttribute('href'), /^\/tools\//u);
  }

  const topAd = page.locator('[data-ad-slot="tools-hub-top"]');
  await assertReservedAd(page, 'tools-hub-top', theme, width);
  const adPosition = await topAd.evaluate(node => {
    const box = node.getBoundingClientRect();
    const intro = document.querySelector('.page-intro').getBoundingClientRect();
    const featuredBox = document.querySelector('[data-tools-featured]').getBoundingClientRect();
    const quickJumpsBox = document.querySelector('[data-tools-quick-jumps]').getBoundingClientRect();
    const filtersBox = document.querySelector('.catalog-directory .catalog-filters').getBoundingClientRect();
    return {
      top: box.top,
      bottom: box.bottom,
      height: box.height,
      minHeight: parseFloat(getComputedStyle(node).minHeight),
      introBottom: intro.bottom,
      introGap: box.top - intro.bottom,
      featuredTop: featuredBox.top,
      featuredGap: featuredBox.top - box.bottom,
      quickJumpsTop: quickJumpsBox.top,
      filtersTop: filtersBox.top,
      viewport: innerHeight,
    };
  });
  assert.ok(adPosition.introGap >= 16, `${theme.name}/${width} upper ad is clearly separated from intro copy: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.bottom <= adPosition.viewport + 1, `${theme.name}/${width} upper ad is visible within the initial viewport: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.featuredGap >= 16, `${theme.name}/${width} upper ad stays clear of featured clickable cards: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.quickJumpsTop >= adPosition.bottom + 16 && adPosition.filtersTop >= adPosition.bottom + 16,
    `${theme.name}/${width} upper ad stays clear of category navigation and filters: ${JSON.stringify(adPosition)}`);
  assert.ok(adPosition.height >= adPosition.minHeight && adPosition.minHeight >= (width > 680 ? 136 : 96), `${theme.name}/${width} upper ad keeps its reserved height: ${JSON.stringify(adPosition)}`);

  const order = await page.evaluate(() => {
    const follows = (first, next) => {
      const a = document.querySelector(first); const b = document.querySelector(next);
      return Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
    };
    return {
      introBeforeAd: follows('.page-intro', '[data-ad-slot="tools-hub-top"]'),
      adBeforeFeatured: follows('[data-ad-slot="tools-hub-top"]', '[data-tools-featured]'),
      featuredBeforeQuickJumps: follows('[data-tools-featured]', '[data-tools-quick-jumps]'),
      quickJumpsBeforeDirectory: follows('[data-tools-quick-jumps]', '.catalog-directory'),
      directoryBeforeEmbedGuide: follows('.catalog-directory', '[data-tool-embed-showcase]'),
      directoryBeforeFaq: follows('.catalog-directory', '[data-tool-hub-faq]'),
      embedGuideBeforeFaq: follows('[data-tool-embed-showcase]', '[data-tool-hub-faq]'),
    };
  });
  assert.deepEqual(order, {
    introBeforeAd: true, adBeforeFeatured: true, featuredBeforeQuickJumps: true,
    quickJumpsBeforeDirectory: true, directoryBeforeEmbedGuide: true,
    directoryBeforeFaq: true, embedGuideBeforeFaq: true,
  }, `${theme.name}/${width} puts the directory before long embed/FAQ copy`);

  const quickJumps = page.locator('[data-tools-quick-jumps] a');
  assert.ok(await quickJumps.count() >= 8, `${theme.name}/${width} keeps compact category quick-jumps`);
  assert.equal(await page.locator('.tool-category-group').count(), 0, `${theme.name}/${width} removes duplicated static category lists`);
  for (const link of await quickJumps.all()) {
    const target = new URL(await link.getAttribute('href'), origin);
    assert.equal(target.pathname, '/tools/');
    assert.ok(target.searchParams.get('category'), 'category quick-jumps keep the URL-backed category filter');
    assert.equal(target.hash, '#directory-title');
  }

  const audienceCards = page.locator('[data-tool-embed-showcase] .tool-use-grid > div');
  assert.equal(await audienceCards.count(), 3, `${theme.name}/${width} retains all three embed audiences`);
  for (const audience of await audienceCards.all()) {
    const style = await audience.evaluate(node => ({
      borderWidth: getComputedStyle(node).borderTopWidth,
      radius: getComputedStyle(node).borderRadius,
      background: getComputedStyle(node).backgroundColor,
      color: getComputedStyle(node).color,
      shadow: getComputedStyle(node).boxShadow,
      headingColor: getComputedStyle(node.querySelector('h3')).color,
      copyColor: getComputedStyle(node.querySelector('p')).color,
    }));
    assert.equal(style.borderWidth, '0px', 'embed audience cards use borderless styling');
    assert.equal(style.background, 'rgb(255, 255, 255)', 'embed audience cards are white in every theme');
    assert.equal(style.color, 'rgb(32, 37, 43)', 'white embed audience cards use dark readable text');
    assert.equal(style.headingColor, 'rgb(32, 37, 43)', 'white embed audience headings retain dark contrast');
    assert.equal(style.copyColor, 'rgb(32, 37, 43)', 'white embed audience copy retains dark contrast');
    assert.notEqual(style.shadow, 'none', 'embed audience cards keep the soft card elevation');
  }

  const cards = page.locator('.catalog-directory .catalog-grid > .catalog-card[data-section="tools"]');
    assert.equal(await cards.count(), toolCount, `${theme.name}/${width} shows every published tool card before filtering`);
  if (exerciseTagNavigation) {
    const firstJump = quickJumps.first();
    const expected = new URL(await firstJump.getAttribute('href'), origin);
    await firstJump.click();
    await page.waitForFunction(({ category }) => new URL(location.href).searchParams.get('category') === category
      && new URL(location.href).hash === '#directory-title', { category: expected.searchParams.get('category') });
    await page.waitForFunction(category => document.querySelector('.catalog-directory .catalog-filters select')?.value === category, expected.searchParams.get('category'));
    assert.equal(await page.locator('[data-tools-quick-jumps] a[aria-current="page"]').count(), 1, 'selected category is reflected in the compact quick-jumps');
  }
  const categorySelect = page.locator('.catalog-directory .catalog-filters select').nth(0);
  await categorySelect.waitFor({ state: 'visible' });
  const category = await categorySelect.locator('option').nth(1).getAttribute('value');
  assert.ok(category, 'the tools directory has category filter options');
  await categorySelect.selectOption(category);
  await page.waitForFunction(expected => new URL(location.href).searchParams.get('category') === expected, category);
  if (exerciseTagNavigation) {
    const sortSelect = page.locator('.catalog-directory .catalog-filters select').nth(2);
    await sortSelect.selectOption('title');
    await page.waitForFunction(() => new URL(location.href).searchParams.get('sort') === 'title');
    assert.equal(new URL(page.url()).hash, '#directory-title', 'changing sort preserves the directory anchor');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => new URL(location.href).searchParams.get('sort') === 'title'
      && document.querySelectorAll('.catalog-directory .catalog-filters select')[2]?.value === 'title');
  }
  await cards.first().waitFor({ state: 'visible' });
  assert.ok(await cards.count() > 0, `${theme.name}/${width} category filter returns tool cards`);
  const card = cards.first();
  assert.ok((await card.getAttribute('class')).includes('catalog-card--compact'), 'filtered tools retain compact cards');
  assert.ok(await card.locator('.catalog-card__tags a[href*="tag="]').count() > 0, 'tool sibling tag pills remain available');
  assert.equal(await card.evaluate(node => getComputedStyle(node).paddingTop), '17px', `${theme.name}/${width} directory cards use compact padding`);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(item => /(?:ContrastChecker|WordCounter|AmbientMixer)/u.test(item.name))), false, 'the directory does not load interactive tool engines just to draw previews');

  if (exerciseTagNavigation) {
    const tagLink = card.locator('.catalog-card__tags a[href*="tag="]').first();
    const expected = new URL(await tagLink.getAttribute('href'), origin);
    assert.equal(expected.pathname, '/tools/');
    assert.ok(expected.searchParams.get('tag'));
    assert.equal(expected.hash, '#directory-title');
    await tagLink.click();
    await page.waitForFunction(({ tag }) => new URL(location.href).searchParams.get('tag') === tag, { tag: expected.searchParams.get('tag') });
    assert.equal(new URL(page.url()).hash, '#directory-title');
  }
}

try {
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });

  for (const theme of themes) for (const width of viewports) {
    const context = await browser.newContext({ viewport: { width, height: width > 412 ? 900 : 700 }, colorScheme: 'light', locale: 'en-US', timezoneId: 'UTC' });
    context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    await stubAdsterraNetwork(context);
    await context.addInitScript(preference => {
      localStorage.setItem('nocharge-theme', preference.color);
      localStorage.setItem('nocharge-seasonal-mode', preference.seasonal);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, { color: theme.color, seasonal: theme.seasonal });
    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(`${theme.name}/${width}: ${error.message}`));
    page.on('request', request => { if (!['GET', 'HEAD'].includes(request.method())) nonGetRequests.push(`${request.method()} ${request.url()}`); });

    const query = themeQuery(theme);
    await page.goto(`${origin}/${query}`, { waitUntil: 'domcontentloaded' });
    await assertThemeAndViewport(page, theme, width, '/');
    await assertHomeShowcases(page, theme, width);

    await page.goto(`${origin}/printables/${query}`, { waitUntil: 'domcontentloaded' });
    await assertThemeAndViewport(page, theme, width, '/printables/');
    await assertPrintableDirectory(page, theme, width, theme.name === 'light' && width === 320);

    await page.goto(`${origin}/tools/${query}`, { waitUntil: 'domcontentloaded' });
    await assertThemeAndViewport(page, theme, width, '/tools/');
    await assertToolsDirectory(page, theme, width, theme.name === 'light' && width === 320);
    await context.close();
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', locale: 'en-US' });
  await stubAdsterraNetwork(context);
  const page = await context.newPage();
  await page.goto(`${origin}/tools/contrast-checker/`, { waitUntil: 'domcontentloaded' });
  const embedInstructions = page.locator('[data-tool-embed-instructions]');
  await embedInstructions.waitFor({ state: 'attached' });
  assert.match(await embedInstructions.locator('pre code').innerText(), /src="https:\/\/nocharge\.net\/tools\/contrast-checker\/embed\//u, 'tool embed snippet still targets its static embed route');
  await page.goto(`${origin}/tools/contrast-checker/embed/`, { waitUntil: 'domcontentloaded' });
  const embedView = page.locator('[data-tool-embed-view]');
  await embedView.waitFor({ state: 'attached' });
  assert.equal(await embedView.locator('.tool-embed-watermark').getAttribute('href'), 'https://nocharge.net/tools/contrast-checker/');
  await context.close();

  assert.deepEqual(pageErrors, [], 'no uncaught browser errors across the directory/theme matrix');
  assert.deepEqual(nonGetRequests, [], 'directory browsing remains static and does not submit account or form requests');
  console.log(`Directory previews passed: ${themes.length} themes × ${viewports.length} viewports (320–412px and 1440px), URL filters, sibling pills, homepage showcase hashes, reserved ad slots, and tool embed routes.`);
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
