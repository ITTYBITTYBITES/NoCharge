import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  for (const mode of ['light', 'dark', 'auto']) for (const viewport of [{ width: 320, height: 700 }, { width: 1440, height: 900 }, { width: 844, height: 390 }]) {
    const context = await browser.newContext({ viewport });
    await stubAdsterraNetwork(context);
    await context.addInitScript(mode => { localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode); localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })); }, mode);
    const page = await context.newPage();
    for (const route of ['/', '/arcade/', '/tools/', '/printables/', '/arcade/word-loom/', '/experiences/shattered-foil/']) {
      await page.goto(`${origin}${route}${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
      if (route.startsWith('/experiences/')) {
        const stage = page.locator('.experience-stage');
        await stage.getByRole('button', { name: 'Play', exact: true }).click();
        await stage.locator('.shattered-foil-root').waitFor();
      }
      const slots = page.locator('.ad-slot[data-ad-status="active"]');
      assert.ok(await slots.count(), route);
      for (const slot of await slots.all()) {
        await slot.waitFor({ state: 'attached' });
        const dimensions = await slot.evaluate(node => {
          const before = node.getBoundingClientRect();
          const frame = node.querySelector('iframe'); const unit = node.getAttribute('data-ad-unit');
          frame?.remove(); node.removeAttribute('data-ad-unit');
          const empty = node.getBoundingClientRect();
          if (unit) node.setAttribute('data-ad-unit', unit); if (frame) node.append(frame);
          const restored = node.getBoundingClientRect();
          const surface = node.closest('.experience-stage')?.querySelector('.experience-stage__surface')?.getBoundingClientRect();
          return { before: before.height, empty: empty.height, restored: restored.height, min: parseFloat(getComputedStyle(node).minHeight), gap: surface ? restored.top - surface.bottom : null };
        });
        assert.ok(dimensions.min > 0 && dimensions.empty > 0, `${route}: reserved ${JSON.stringify(dimensions)}`);
        assert.ok(Math.abs(dimensions.before - dimensions.empty) < 1 && Math.abs(dimensions.restored - dimensions.empty) < 1, `${route}: stable height ${JSON.stringify(dimensions)}`);
        if (dimensions.gap !== null) assert.ok(dimensions.gap >= -1, `${route}: banner stays outside play surface`);
      }
    }
    await context.close();
  }
  console.log('Ad reservations checked before/after creative presence across themes and viewports.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
