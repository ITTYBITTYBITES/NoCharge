import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const theme of ['light', 'dark']) for (const width of [320, 390, 1440]) {
    const c = await browser.newContext({ viewport: { width, height: 900 } });
    await stubAdsterraNetwork(c); await stubGa4Network(c);
    await c.addInitScript(theme => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, theme);
    const p = await c.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(`${origin}/experiences/profivue/`);
    const resources = p.locator('section[aria-labelledby="profivue-resources-title"]');
    const links = resources.locator('a'); assert.equal(await links.count(), 3);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(await p.evaluate(visibleTextContrast), []);
    const destinations = await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
    for (const destination of destinations) {
      await p.goto(`${origin}${destination}`);
      await p.locator(new URL(p.url()).hash).waitFor();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.deepEqual(await p.evaluate(visibleTextContrast), []);
    }
    assert.deepEqual(errors, []); await c.close();
  }
  console.log('Website resource browser checks passed: 320/390/1440px, light/dark, ProfiVue resource links and guide anchors, unchanged contrast and overflow checks.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
