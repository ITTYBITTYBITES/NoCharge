import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
let checks = 0;
try {
  for (const theme of ['light', 'dark']) for (const width of [320, 390, 1440]) {
    const c = await browser.newContext({ viewport: { width, height: 900 } });
    await stubAdsterraNetwork(c); await stubGa4Network(c);
    let outbound = 0;
    await c.route('https://coosjoint.printful.me/**', route => { outbound++; return route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Test destination</h1>' }); });
    await c.addInitScript(theme => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, theme);
    const p = await c.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    for (const event of ['none', 'halloween', 'presidents-day', 'thanksgiving']) {
      await p.goto(`${origin}/experiences/coosjoint/?previewEvent=${event}`);
      const links = p.locator('[data-coos-merch-link]'); assert.equal(await links.count(), 2);
      assert.equal(await p.locator('a[href*="printful.me"]').count(), 0);
      const teaser = links.first().locator('img');
      await teaser.scrollIntoViewIfNeeded();
      await teaser.evaluate(node => node.decode());
      assert.ok(await teaser.evaluate(node => node.naturalWidth > 0), 'experience artwork loads');
      for (let i = 0; i < 2; i++) {
        assert.match(await links.nth(i).innerText(), /US shipping only/);
        await links.nth(i).click(); await p.waitForURL('**/coos-joint-shop/');
        const notice = p.locator('[data-coos-merch-notice]'); await notice.waitFor();
        assert.match(await notice.innerText(), /United States only/);
        const image = notice.locator('img');
        assert.equal(await image.count(), 1);
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(node => node.decode());
        assert.ok(await image.evaluate(node => node.naturalWidth > 0 && Math.abs(node.getBoundingClientRect().width / node.getBoundingClientRect().height - 16/9) < 0.02), 'art loads at its uncropped aspect ratio');
        assert.equal(await notice.locator('iframe, [data-ad-slot]').count(), 0);
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.deepEqual(await p.evaluate(visibleTextContrast), [], `${theme}/${width}: unchanged contrast probe`);
        await notice.locator('[data-coos-merch-back]').click(); await p.waitForURL('**/experiences/coosjoint/');
      }
      // Also visit the notice directly under the requested palette, as the
      // canonical entry link intentionally does not carry preview query params.
      await p.goto(`${origin}/coos-joint-shop/?previewEvent=${event}`);
      if (event !== 'none') await p.waitForFunction(expected => document.documentElement.dataset.event === expected, event);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${event}: direct notice has no overflow`);
      assert.deepEqual(await p.evaluate(visibleTextContrast), [], `${event}: notice contrast`);
      checks++;
    }
    assert.equal(outbound, 0, 'no Printful request before deliberate outbound click');
    await p.goto(`${origin}/coos-joint-shop/`);
    const popupPromise = p.waitForEvent('popup');
    await p.locator('[data-coos-merch-outbound]').click();
    const popup = await popupPromise; await popup.waitForLoadState();
    assert.equal(popup.url(), 'https://coosjoint.printful.me/');
    assert.equal(outbound, 1);
    assert.equal(await popup.evaluate(() => window.opener), null);
    assert.ok(p.url().endsWith('/coos-joint-shop/'));
    assert.deepEqual(errors, []);
    await c.close();
  }
  // SSR must fit before hydration or even with JavaScript disabled. This catches
  // image intrinsic-width flashes that route-specific lazy CSS cannot prevent.
  for (const width of [320, 390, 1440]) {
    const c = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 900 } });
    const p = await c.newPage();
    for (const route of ['/coos-joint-shop/', '/experiences/coosjoint/']) {
      await p.goto(`${origin}${route}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route}/${width}: prerendered artwork fits without hydration`);
      const image = p.locator('.coos-merch-art');
      assert.equal(await image.count(), 1);
      assert.ok(await image.evaluate(node => node.getBoundingClientRect().width <= innerWidth), 'global CSS constrains artwork before JavaScript');
    }
    await c.close();
  }
  console.log(`Coo's Joint merch browser checks passed: ${checks} theme/viewport/event combinations, both entry links, notice/back, no pre-click shop request, plain new-tab outbound, contrast, overflow and no-JavaScript layout.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
