import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    // Phase 1 i18n: the full-screen control is asserted by its English text.
    const context = await browser.newContext({ viewport, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    const page = await context.newPage();
    await page.goto(`${origin}/arcade/simon/`);
    const stage = page.locator('.arcade-game-stage');
    const strip = page.locator('.arcade-inline-banner-strip');
    const button = stage.locator('[data-game-fullscreen-toggle]');
    await page.locator('.arcade-inline-banner-strip .ad-slot[data-ad-unit]').waitFor();
    assert.equal(await stage.locator('.arcade-game-stage__chrome button').count(), 2, 'chrome holds the trophies chip and the full-screen toggle');
    assert.equal(await stage.locator('[data-arcade-trophies-chip]').count(), 1, 'the Trophies chip is present in the stage chrome');
    assert.equal(await button.textContent(), 'Full screen');
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    await stage.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);
    await button.click();
    await page.waitForFunction(() => document.documentElement.dataset.gameFullscreen === 'fallback');
    assert.equal(await button.textContent(), 'Exit full screen');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.fullscreenElement), null);
    const stageBox = await stage.boundingBox();
    const stripBox = await strip.boundingBox();
    assert.ok(stageBox && stripBox && stripBox.height > 0, 'stage and active banner are visible');
    assert.ok(Math.abs(stageBox.y) < 1 && Math.abs(stripBox.y + stripBox.height - viewport.height) < 1, 'stage and banner meet viewport edges');
    assert.ok(stageBox.y + stageBox.height <= stripBox.y + 1, 'play surface does not overlap banner');
    assert.ok(await strip.locator('iframe').isVisible(), 'ad frame visible in strip');
    const overlap = await page.evaluate(() => {
      const stage = document.querySelector('.arcade-game-stage');
      const strip = document.querySelector('.arcade-inline-banner-strip').getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      return [...stage.querySelectorAll('button, input, select, textarea, [role="button"]')].some((el) => {
        const r = el.getBoundingClientRect();
        // Only the portion visible within the scrollable stage can receive input.
        return r.width > 0 && r.height > 0 && Math.min(r.bottom, stageRect.bottom) > strip.top + 1 && r.top < strip.bottom;
      });
    });
    assert.equal(overlap, false, 'visible controls do not overlap strip');
    await button.click();
    assert.equal(await button.textContent(), 'Full screen');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.gameFullscreen), 'off');
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'visible');
    assert.ok(Math.abs(await page.evaluate(() => window.scrollY) - scrollY) <= 1, 'scroll position restored');
    assert.notEqual(await strip.evaluate(el => getComputedStyle(el).position), 'fixed');
    await button.click();
    await page.keyboard.press('Escape');
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    await button.click();
    await page.goto(`${origin}/experiences/`);
    assert.equal(await page.locator('[data-game-fullscreen-toggle]').count(), 0);
    assert.notEqual(await page.evaluate(() => document.documentElement.dataset.gameFullscreen), 'fallback');
    console.log(`Arcade fullscreen checks passed: ${viewport.width}x${viewport.height}`);
    await context.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
