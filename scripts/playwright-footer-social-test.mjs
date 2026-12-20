import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
  await stubAdsterraNetwork(context);
  const page = await context.newPage();
  const routes = [
    { path: '/', experience: false },
    { path: '/experiences', experience: true },
    { path: '/experiences/', experience: true },
    { path: '/experiences/coosjoint/', experience: true },
    { path: '/experiences/coosjoint/theater/', experience: true },
    { path: '/privacy/coosjoint/', experience: true },
    { path: '/terms/coosjoint/', experience: true },
    { path: '/coos-joint-shop/', experience: true },
  ];

  for (const route of routes) {
    await page.goto(`${origin}${route.path}`);
    const footer = page.locator('.site-footer');
    await footer.waitFor({ state: 'visible' });
    assert.equal(await footer.getAttribute('data-experience-route'), route.experience ? 'true' : null,
      `${route.path} is classified for footer social exclusion`);
    assert.equal(await footer.locator('.site-footer__social').count(), 0,
      `${route.path} does not render a pending NoCharge social slot`);
    assert.equal(await footer.getByLabel('NoCharge on Facebook', { exact: true }).count(), 0,
      `${route.path} has no NoCharge Facebook link while its canonical URL is pending`);
    if (route.path === '/') {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1
        && document.body.scrollWidth <= innerWidth + 1), 'homepage has no horizontal overflow');
    }
    if (route.path === '/experiences/coosjoint/') {
      assert.equal(await page.locator('[data-facebook-link="coosjoint"]').count(), 1,
        'Coo’s Joint retains its own Facebook destination without receiving a NoCharge footer link');
    }
  }

  await context.close();
  console.log('Footer social route checks passed: pending NoCharge icon omitted; Experiences hub, Coo’s Joint, and its theater are marked excluded; Coo’s own Facebook link remains intact.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
