import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const server = await preview({ logLevel: 'error', preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await stubAdsterraNetwork(context);
  const page = await context.newPage();
  for (const slug of ['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/experiences/${slug}/`);
    const stage = page.locator('.experience-stage');
    const surface = stage.locator('.experience-stage__surface');
    // Experience shells mount client-side, so wait for the gate before measuring it.
    await surface.waitFor({ state: 'attached' });
    if (slug === 'shattered-foil') await stage.locator('#mainMenuView').waitFor({ state: 'visible' });
    assert.equal(await surface.isVisible(), slug === 'shattered-foil', 'only Shattered Foil previews its menu before Play');
    assert.ok(await surface.evaluate(el => el.inert), 'unlaunched game cannot receive focus');
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    const frame = stage.locator('[data-ad-frame]');
    await frame.waitFor();
    assert.equal(await frame.getAttribute('data-ad-frame'), '320x50');
    await frame.evaluate(el => { window.__rotationBanner = el; });
    await stage.locator('.experience-stage__surface').evaluate(el => { window.__sessionSurface = el.firstElementChild; });
    for (const viewport of [{ width: 844, height: 320 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.waitForFunction(() => {
        const stage = document.querySelector('.experience-stage');
        return Math.abs(stage.getBoundingClientRect().height - visualViewport.height) < 2;
      });
      assert.ok(await frame.evaluate(el => el === window.__rotationBanner), 'same banner iframe after rotation');
      const bounds = await frame.boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height + 1, 'banner remains inside viewport');
      if (viewport.width > viewport.height) {
        assert.ok(await stage.locator('.experience-stage__surface').evaluate(el => el.clientWidth <= 420), 'compact fallback without native fullscreen');
      }
    }
    await page.setViewportSize({ width: 844, height: 390 });
    const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
    if (await native.count()) {
      await native.click();
      await page.waitForFunction(() => !!document.fullscreenElement);
      assert.ok(await stage.locator('.experience-stage__surface').evaluate(el => el.clientWidth > 420), 'wide layout only in native fullscreen');
      if (slug === 'shattered-foil') {
        await stage.locator('#btnHeroAction').click();
        const card = stage.locator('.game-card').first();
        await card.waitFor();
        assert.ok((await card.boundingBox()).width >= 56, 'fullscreen landscape cards are enlarged');
        assert.ok(await stage.locator('.tableau-grid-row').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'all seven tableau columns fit');
      }
      const nativeBounds = await frame.boundingBox();
      assert.ok(nativeBounds.y >= 0 && nativeBounds.y + nativeBounds.height <= 391, 'banner visible in native fullscreen');
      assert.ok(await frame.evaluate(el => el === window.__rotationBanner), 'native fullscreen preserves banner iframe');
      await stage.getByRole('button', { name: 'Exit full screen', exact: true }).click();
    }
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.experience-stage')?.getAttribute('data-immersive') === 'off');
    assert.equal(await surface.isVisible(), slug === 'shattered-foil', 'Back returns Shattered Foil to its inert menu preview');
    assert.equal(await surface.evaluate(el => el.inert), true, 'Back always hides play controls from input');
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.experience-stage')?.getAttribute('data-immersive') === 'on');
    assert.equal(await surface.isVisible(), true, 'Play reopens session');
    assert.ok(await stage.locator('.experience-stage__surface').evaluate(el => el.firstElementChild === window.__sessionSurface), 'Back and Play preserve mounted session');
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
  }
  await context.close();
  console.log('PASS all three Experiences: persistent 320x50 banner visible through rotation, compact non-fullscreen landscape, wide native fullscreen. Ad delivery stubbed; no live inventory claim.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
