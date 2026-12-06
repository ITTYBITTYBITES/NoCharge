import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const toolRoutes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)]
  .map(([, url]) => new URL(url).pathname)
  .filter((route) => /^\/tools\/[^/]+\/$/u.test(route));
assert.equal(toolRoutes.length, 18, 'the built sitemap lists all eighteen canonical tool pages');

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
  browser = await chromium.launch({ headless: true });
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    const page = await context.newPage();
    const thirdPartyRequests = [];
    const pageErrors = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== origin) thirdPartyRequests.push(request.url());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('**/*', async (route) => {
      if (new URL(route.request().url()).origin !== origin) return route.abort();
      return route.continue();
    });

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
    assert.equal(await page.locator('[data-ad-slot="tools-detail-post-documentation"]').count(), 1, 'normal page retains the post-documentation ad slot');
    assert.ok(thirdPartyRequests.length === 0, `${viewport.name} makes no third-party request in the embed and normal-page checks: ${thirdPartyRequests.join(', ')}`);
    assert.deepEqual(pageErrors, [], `${viewport.name} has no browser-side errors`);
    await context.close();
  }
  console.log(`Embed browser checks passed: ${checked} embedded tool/viewport combinations (18 tools × 320px, 390px, 900px), plus normal-page copy instructions and ad slot.`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
