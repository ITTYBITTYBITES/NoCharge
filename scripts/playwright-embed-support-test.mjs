import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { boundedRoute } from './route-timeout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const toolRoutes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)]
  .map(([, url]) => new URL(url).pathname)
  .filter((route) => /^\/tools\/[^/]+\/$/u.test(route));
assert.ok(toolRoutes.length > 0, 'the built sitemap lists canonical tool pages');

const viewports = [
  { name: 'narrow-320', width: 320, height: 740 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'desktop-900', width: 900, height: 900 },
];
const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object', 'production preview starts');
const origin = `http://127.0.0.1:${address.port}`;
let browser;
let checked = 0;
try {
  browser = await chromium.launch({ headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
    const adNetworkRequests = [];
    const pageErrors = [];
    page.on('request', (request) => {
      if (/(?:bauval\.org|adsterra\.com|highperformanceformat\.com)/iu.test(request.url())) adNetworkRequests.push(request.url());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('**/*', boundedRoute(async (route) => {
      if (new URL(route.request().url()).origin !== origin) return route.abort();
      return route.continue();
    }));

    for (const canonicalPath of toolRoutes) {
      const slug = canonicalPath.split('/')[2];
      const embedPath = `${canonicalPath}embed/`;
      const response = await page.goto(`${origin}${embedPath}`, { waitUntil: 'domcontentloaded' });
      assert.equal(response?.status(), 200, `${embedPath} responds successfully at ${viewport.name}`);
      await page.locator('[data-tool-embed-view] .interactive-module').waitFor({ state: 'visible', timeout: 12_000 });
      await page.waitForFunction(() => !document.querySelector('.module-loading'), null, { timeout: 12_000 });

      const state = await page.evaluate(() => {
        const pageRoot = document.querySelector('[data-tool-embed-view]');
        const watermark = pageRoot?.querySelector('.tool-embed-watermark');
        const rect = watermark?.getBoundingClientRect();
        const module = pageRoot?.querySelector('.interactive-module');
        return {
          rootCount: document.querySelectorAll('[data-tool-embed-view]').length,
          moduleCount: pageRoot?.querySelectorAll('.interactive-module').length ?? 0,
          watermarkText: watermark?.textContent?.trim() ?? '',
          watermarkHref: watermark?.getAttribute('href') ?? '',
          target: watermark?.getAttribute('target') ?? '',
          rel: watermark?.getAttribute('rel') ?? '',
          watermarkBottomGap: rect ? innerHeight - rect.bottom : Infinity,
          watermarkRightGap: rect ? innerWidth - rect.right : Infinity,
          watermarkWidth: rect?.width ?? 0,
          watermarkHeight: rect?.height ?? 0,
          pageWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          chromeCount: document.querySelectorAll('.site-header, .site-footer, .consent-banner, .breadcrumbs, .detail-header, .tool-documentation, [data-tool-embed-instructions], [data-ad-slot]').length,
          iframeCount: document.querySelectorAll('iframe').length,
          moduleWidth: module?.getBoundingClientRect().width ?? 0,
        };
      });
      assert.equal(state.rootCount, 1, `${embedPath} renders one isolated embed root`);
      assert.equal(state.moduleCount, 1, `${embedPath} renders its interactive module`);
      assert.equal(state.watermarkText, 'Powered by NoCharge', `${embedPath} displays its attribution watermark`);
      assert.equal(state.watermarkHref, `https://nocharge.net/tools/${slug}/`, `${embedPath} links to its own canonical page`);
      assert.equal(state.target, '_blank', `${embedPath} opens canonical attribution in a new tab`);
      assert.equal(state.rel, 'noopener', `${embedPath} uses rel=noopener`);
      assert.ok(state.watermarkBottomGap >= 0 && state.watermarkBottomGap <= 12, `${embedPath} watermark is pinned near the bottom (${state.watermarkBottomGap}px)`);
      assert.ok(state.watermarkRightGap >= 0 && state.watermarkRightGap <= 12, `${embedPath} watermark is pinned near the right edge (${state.watermarkRightGap}px)`);
      assert.ok(state.watermarkWidth > 0 && state.watermarkHeight > 0, `${embedPath} watermark is visible`);
      assert.equal(state.chromeCount, 0, `${embedPath} has no chrome, consent UI, documentation, embed instructions, or ad slot`);
      assert.equal(state.iframeCount, 0, `${embedPath} creates no advertising or nested iframe`);
      assert.ok(state.moduleWidth > 0 && state.moduleWidth <= viewport.width, `${embedPath} module fills the available width without exceeding it`);
      assert.ok(state.pageWidth <= state.viewportWidth + 1, `${embedPath} has no horizontal overflow at ${viewport.width}px (${state.pageWidth}px document)`);
      checked += 1;
    }

    // Exercise each new utility in its embedded context at every supported width.
    const openTool = async (slug) => {
      await page.goto(`${origin}/tools/${slug}/embed/`, { waitUntil: 'domcontentloaded' });
      await page.locator('.new-tool').waitFor({ state: 'visible' });
    };
    await openTool('screen-calculator');
    await page.getByText(/91\.8 PPI/).waitFor();
    await page.getByLabel('Frame ratio').selectOption('9:16');
    await page.getByText('3413px high').waitFor();

    await openTool('dice-roller');
    await page.getByText(/58\.33%/).waitFor();
    await page.getByText(/Minimum:/).waitFor();
    assert.match(await page.getByText(/Minimum:/).innerText(), /2.*7\.0.*12/);
    await page.getByRole('button', { name: 'Roll dice' }).click();
    assert.equal(await page.locator('.new-tool ol li').count(), 1, 'a roll is added to history');
    await page.getByRole('button', { name: 'Clear history' }).click();
    await page.getByText('No rolls yet.').waitFor();

    await openTool('tournament-bracket');
    await page.getByRole('button', { name: 'Split into groups' }).click();
    assert.equal(await page.locator('.new-tool ul li').count(), 4, 'all players appear in groups');
    await page.getByRole('button', { name: 'Generate bracket' }).click();
    const firstRound = page.locator('.new-tool section').first();
    for (const match of await firstRound.locator('.bracket-match').all()) await match.locator('button').first().click();
    await page.locator('.new-tool section').nth(1).locator('button').first().click();
    await page.getByText(/Winner:/).waitFor();
    await firstRound.locator('.bracket-match').first().locator('button').last().click();
    assert.equal(await page.getByText(/Winner:/).count(), 0, 'changing a prior winner clears later selections');

    await openTool('visual-timer');
    await page.getByLabel('Duration per interval in minutes').fill('1');
    await page.getByLabel('Number of equal intervals').fill('3');
    await page.getByRole('button', { name: 'Reset to duration' }).click();
    await page.getByText('Interval 1 of 3').waitFor();
    await page.getByRole('button', { name: 'Start or resume' }).click();
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByText('Timer paused.').waitFor();

    await openTool('tap-metronome');
    await page.getByRole('button', { name: 'Tap tempo' }).click();
    await page.getByRole('button', { name: 'Start metronome' }).click();
    await page.getByRole('button', { name: 'Stop' }).click();

    assert.deepEqual(adNetworkRequests, [], `${viewport.name} makes no Adsterra request on any embedded tool route`);
    const normalPath = '/tools/word-counter/';
    const normalResponse = await page.goto(`${origin}${normalPath}`, { waitUntil: 'domcontentloaded' });
    assert.equal(normalResponse?.status(), 200, 'normal tool route is served');
    await page.locator('[data-tool-embed-instructions]').waitFor({ state: 'visible' });
    assert.match(await page.locator('[data-tool-embed-instructions]').innerText(), /Copy iframe code/u, 'normal page exposes the copy action');
    const instructions = page.locator('[data-tool-embed-instructions]');
    assert.match(await instructions.innerText(), /640px/u, 'normal page explains suggested iframe sizing');
    const snippet = await instructions.locator('code').innerText();
    assert.match(snippet, /<iframe src="https:\/\/nocharge\.net\/tools\/word-counter\/embed\/"/u, 'normal page renders the exact copyable embed snippet');
    assert.match(snippet, /width="100%" height="640"/u, 'embed snippet includes responsive width and suggested height');
    await instructions.getByRole('button', { name: 'Copy iframe code' }).click();
    await page.getByText('Embed snippet copied to clipboard.').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), snippet, 'copy action writes the exact iframe markup to the clipboard');
    assert.equal(await page.locator('[data-ad-slot="tools-detail-mid-documentation"]').count(), 1, 'normal page has the mid-documentation ad slot');
    assert.equal(await page.locator('[data-ad-slot="tools-detail-post-documentation"]').count(), 1, 'normal page retains the post-documentation ad slot');
    assert.deepEqual(pageErrors, [], `${viewport.name} has no browser-side errors`);
    await context.close();
  }
  console.log(`Embed browser checks passed: ${checked} embedded tool/viewport combinations (${toolRoutes.length} tools × 320px, 390px, 900px), plus normal-page copy instructions and ad slot.`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
