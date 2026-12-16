import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
const server = await preview({ preview: { host: '0.0.0.0', port: 4198, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const width of [320, 1440]) for (const mode of ['light', 'dark', 'auto']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
    await context.addInitScript(mode => {
      localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode);
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    }, mode);
    const page = await context.newPage();
    for (const path of ['/arcade/word-loom/', '/experiences/shattered-foil/', '/arcade/daily/', '/guides/game-night-kit/', '/printables/topics/arithmetic-practice/', '/printables/game-night-scorecard/']) {
      const response = await page.goto(`http://localhost:4198${path}${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
      assert.equal(response.status(), 200, path);
      await page.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') ?? '')); // Wait for React hydration before clicking the SSR button.
      const socialRequests = [];
      page.on('request', request => { if (/pinterest\.com|facebook\.com|twitter\.com|reddit\.com/.test(request.url())) socialRequests.push(request.url()); });
      const beforeScripts = await page.locator('script[src]').count();
      const share = page.locator('.share-control').first();
      await share.getByRole('button', { name: 'Share', exact: true }).click();
      assert.equal(await share.getByRole('button', { name: 'Share', exact: true }).getAttribute('aria-expanded'), 'true');
      for (const button of await share.locator('button, a').all()) {
        const box = await button.boundingBox(); const details = await button.evaluate(node => ({ html: node.outerHTML, height: getComputedStyle(node).height, minHeight: getComputedStyle(node).minHeight, display: getComputedStyle(node).display })); assert.ok(box && box.height >= 43.9, `${path}: touch target ${JSON.stringify({ box, details })}`);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, path);
      const href = await share.getByRole('link', { name: /Facebook/ }).getAttribute('href');
      assert.equal(new URL(href).searchParams.get('u'), `https://nocharge.net${path}`);
      assert.equal(await share.locator('script, iframe').count(), 0);
      assert.equal(await page.locator('script[src]').count(), beforeScripts);
      assert.deepEqual(socialRequests, []);
      if (path.startsWith('/printables/') || path.startsWith('/experiences/')) {
        const pin = new URL(await share.getByRole('link', { name: /Pinterest/ }).getAttribute('href'));
        assert.equal(pin.searchParams.get('media'), 'https://nocharge.net/og-nocharge.png');
        assert.equal(pin.searchParams.get('url'), `https://nocharge.net${path}`);
      }
      await share.getByRole('button', { name: 'Copy Link' }).click();
      await share.getByRole('button', { name: 'Copied', exact: true }).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `https://nocharge.net${path}`);
      await page.keyboard.press('Escape');
      assert.equal(await share.getByRole('button', { name: 'Share', exact: true }).getAttribute('aria-expanded'), 'false');
    }
    await context.close();
  }
  const context = await browser.newContext();
  await context.addInitScript(() => { navigator.share = async data => { window.__shared = data; }; });
  const page = await context.newPage(); await page.goto('http://localhost:4198/arcade/word-loom/');
  await page.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') ?? ''));
  await page.locator('.share-control').getByRole('button', { name: 'Share' }).click();
  assert.equal(await page.evaluate(() => window.__shared.url), 'https://nocharge.net/arcade/word-loom/');
  await context.close();
  console.log('PASS: share controls, copy, intents, native share and responsive themes');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
