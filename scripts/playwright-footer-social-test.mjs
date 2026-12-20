import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const FACEBOOK_URL = 'https://www.facebook.com/nochargenet/';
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
    { path: '/experiences/shattered-foil/', experience: true },
    { path: '/experiences/barn-road-chronicles/', experience: true },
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
    const socialNav = footer.locator('.site-footer__social');
    const facebook = footer.getByLabel('NoCharge on Facebook', { exact: true });
    if (route.path === '/') {
      assert.equal(await socialNav.count(), 1, 'homepage renders one NoCharge social navigation group');
      assert.equal(await facebook.count(), 1, 'homepage renders exactly one accessible NoCharge Facebook link');
      assert.equal(await facebook.getAttribute('href'), FACEBOOK_URL, 'homepage Facebook link uses the verified canonical URL');
      assert.equal(await facebook.getAttribute('target'), '_blank', 'Facebook opens in a new tab');
      assert.ok((await facebook.getAttribute('rel') || '').split(/\s+/u).includes('noopener'), 'new-tab link is protected with noopener');
      assert.equal(await facebook.locator('svg[aria-hidden="true"]').count(), 1, 'Facebook icon is decorative to assistive technology; the link has its own accessible name');
      const target = await facebook.boundingBox();
      assert.ok(target && target.width >= 44 && target.height >= 44, `Facebook tap target is at least 44×44px: ${JSON.stringify(target)}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1
        && document.body.scrollWidth <= innerWidth + 1), 'homepage has no horizontal overflow');
    } else {
      assert.equal(await socialNav.count(), 0, `${route.path} does not render the NoCharge social navigation`);
      assert.equal(await facebook.count(), 0, `${route.path} has no NoCharge Facebook link`);
    }
    if (route.path === '/experiences/coosjoint/') {
      assert.equal(await page.locator('[data-facebook-link="coosjoint"]').count(), 1,
        'Coo’s Joint retains its own Facebook destination without receiving a NoCharge footer link');
    }
  }

  await context.close();
  console.log('Footer social route checks passed: the homepage has one accessible 44px NoCharge Facebook link; /experiences and all descendants remain excluded; Coo’s Joint keeps its separate product link.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
