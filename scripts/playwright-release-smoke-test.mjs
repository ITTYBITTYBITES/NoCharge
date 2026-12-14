import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

// Representative feedback only. Ready-for-review PRs still run the full matrix.
const routes = ['/', '/arcade/tic-tac-toe/', '/tools/word-counter/', '/guides/a-local-first-workflow-for-browser-tools/', '/experiences/shattered-foil/', '/experiences/yearglass-sanctuary/', '/experiences/barn-road-chronicles/'];
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
let checks = 0;
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  for (const theme of ['light', 'dark']) for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    await stubAdsterraNetwork(context); await stubGa4Network(context);
    await context.addInitScript(theme => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, theme);
    const page = await context.newPage();
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    for (const event of ['none', 'halloween']) for (const route of routes) {
      const response = await page.goto(`${origin}${route}?previewEvent=${event}`);
      assert.equal(response.status(), 200);
      await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, theme);
      await page.locator('main h1').first().waitFor();
      if (/^\/(?:arcade|tools|experiences)\//u.test(route)) await page.locator('.interactive-module').first().waitFor({ state: route.startsWith('/experiences/') ? 'attached' : 'visible' });
      if (event !== 'none') await page.waitForFunction(event => document.documentElement.dataset.event === event, event);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${route} ${width}: no overflow`);
      assert.deepEqual(await page.evaluate(visibleTextContrast), [], `${route} ${theme} ${width} ${event}: unchanged contrast threshold`);
      checks++;
    }
    assert.deepEqual(errors, []); await context.close();
  }
  console.log(`Development browser smoke passed: ${checks} representative route/theme/viewport visits. Not a full release certification.`);
} finally { if (browser) await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
