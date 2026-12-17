import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
    const before = node.getBoundingClientRect().height;
    const frame = node.querySelector('iframe');
    const unit = node.getAttribute('data-ad-unit');
    frame?.remove(); node.removeAttribute('data-ad-unit');
    const empty = node.getBoundingClientRect().height;
    if (unit) node.setAttribute('data-ad-unit', unit);
    if (frame) node.append(frame);
    return {
      status: node.getAttribute('data-ad-status'),
      minHeight: parseFloat(style.minHeight),
      before,
      empty,
      restored: node.getBoundingClientRect().height,
      frameCount: node.querySelectorAll('iframe').length,
    };
  });
  assert.ok(state.minHeight > 0 && state.empty >= state.minHeight, `${theme.name}/${width} ${slotId} reserves its empty layout box: ${JSON.stringify(state)}`);
  assert.ok(Math.abs(state.before - state.empty) < 1 && Math.abs(state.restored - state.empty) < 1, `${theme.name}/${width} ${slotId} keeps the same height around a creative: ${JSON.stringify(state)}`);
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

  const categorySelect = page.locator('.catalog-directory .catalog-filters select').nth(0);
  await categorySelect.waitFor({ state: 'visible' });
  const category = await categorySelect.locator('option').nth(1).getAttribute('value');
  assert.ok(category, 'the tools directory has category filter options');
  await categorySelect.selectOption(category);
  await page.waitForFunction(expected => new URL(location.href).searchParams.get('category') === expected, category);
  const cards = page.locator('.catalog-directory .catalog-grid > .catalog-card[data-section="tools"]');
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
  await assertReservedAd(page, 'tools-hub-footer', theme, width);
}

try {
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });

  for (const theme of themes) for (const width of viewports) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: 'light', locale: 'en-US', timezoneId: 'UTC' });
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
