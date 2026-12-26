import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

// Shattered Foil folds its control strip into a corner menu in a short landscape
// immersive viewport; open that menu before using the strip's controls. A no-op
// wherever the trigger is not rendered (every other Experience, portrait, desktop).
async function openStageMenu(stage) {
  const trigger = stage.getByRole('button', { name: 'Menu', exact: true });
  if (await trigger.count() && await trigger.isVisible() && (await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
}
const server = await preview({ logLevel: 'error', preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
await mkdir('.nocharge-review/rotation', { recursive: true });
const errors = [];
async function waitForStageViewport(page, viewport) {
  await page.waitForFunction(({ width, height }) => {
    const stage = document.querySelector('.experience-stage');
    const bounds = stage?.getBoundingClientRect();
    return window.innerWidth === width
      && window.innerHeight === height
      && bounds != null
      && Math.abs(bounds.width - width) < 2
      && Math.abs(bounds.height - visualViewport.height) < 2;
  }, viewport);
}
try {
  for (const reducedMotion of ['reduce', 'no-preference']) for (const width of [320, 390]) {
    const portrait = { width, height: width === 320 ? 700 : 844 }, landscape = { width: portrait.height, height: width };
    const context = await browser.newContext({ viewport: portrait, hasTouch: true, reducedMotion });
    await stubAdsterraNetwork(context);
    await context.addInitScript(() => localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })));
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    for (const slug of ['barn-road-chronicles', 'shattered-foil']) {
      await page.setViewportSize(portrait); await page.goto(`${origin}/experiences/${slug}/`);
      const stage = page.locator(`[data-experience-stage="${slug}"]`);
      await stage.getByRole('button', { name: 'Play', exact: true }).click();
      await stage.locator('.brc-native-root #game-viewport, #btnHeroAction').first().waitFor();

      if (slug === 'barn-road-chronicles') {
        await stage.locator('#btn-name-default').click(); await stage.locator('#btn-step-out.ready').click();
        await stage.getByRole('button', { name: 'Inspect Mailbox', exact: true }).click();
        await stage.locator('#btn-collect').click(); await stage.locator('[data-item="magnifying-glass"]').click();
      }
      const item = stage.locator('.item-flip');
      const controls = stage.getByRole('group', { name: slug === 'barn-road-chronicles' ? '1958 Postcard flip controls' : 'Deck preview flip controls', exact: true });
      await controls.waitFor();
      const save = await page.evaluate(() => localStorage.getItem('brc_act1_state'));
      await item.evaluate(el => { window.__flipItem = el; });
      if (slug === 'barn-road-chronicles') {
        const photo = item.locator('#postcard-stage'); await photo.scrollIntoViewIfNeeded();
        const bounds = await photo.boundingBox();
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.down(); await page.mouse.up();
        await stage.locator('#mag-lens.active').waitFor();
        await page.setViewportSize(landscape);
        await page.waitForFunction(() => {
          const photo = document.querySelector('#postcard-stage'), lens = document.querySelector('#mag-lens');
          const x = (parseFloat(lens.style.left) + lens.offsetWidth / 2) / photo.clientWidth;
          const y = (parseFloat(lens.style.top) + lens.offsetHeight / 2) / photo.clientHeight;
          return lens.classList.contains('active') && Math.abs(x - .5) < .03 && Math.abs(y - .5) < .03;
        });
        await page.setViewportSize(portrait);
      }
      for (const [axis, name] of [['y', 'Flip left/right'], ['x', 'Flip up/down']]) {
        await controls.getByRole('button', { name, exact: true }).click();
        assert.equal(await item.getAttribute('data-flip-face'), 'back'); assert.equal(await item.getAttribute('data-flip-axis'), axis);
        await page.setViewportSize(landscape);
        await page.evaluate(() => { window.dispatchEvent(new Event('orientationchange')); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
        assert.equal(await item.getAttribute('data-flip-face'), 'back', 'rotation does not reset face');
        assert.ok(await item.evaluate(el => el === window.__flipItem), 'same mounted item');
        assert.equal(await item.locator('.item-flip__front').getAttribute('aria-hidden'), 'true');
        assert.equal(await item.locator('.item-flip__back').getAttribute('aria-hidden'), 'false');
        assert.equal(await item.locator('.item-flip__back').evaluate(el => getComputedStyle(el).backfaceVisibility), 'hidden');
        await item.scrollIntoViewIfNeeded();
        const geometry = await item.evaluate(el => {
          const rect = el.getBoundingClientRect(), host = el.closest('.experience-stage');
          const toolbar = host.querySelector('.experience-stage__toolbar').getBoundingClientRect();
          const overlap = [...host.querySelectorAll('.item-flip-controls button')].some(button => {
            const other = button.getBoundingClientRect();
            return rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top;
          });
          return { overlap, inViewport: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.top >= toolbar.bottom - 1 && rect.bottom <= innerHeight + 1 };
        });
        assert.deepEqual(await page.evaluate(visibleTextContrast), [], 'flipped face text contrast');
        assert.equal(geometry.overlap, false, 'item and flip buttons never overlap');
        // Non-native landscape deliberately retains the compact, scrollable
        // layout. The banner stays pinned; oversized inspection items scroll.
        if (!geometry.inViewport) {
          const done = controls.getByRole('button', { name: 'Flip left/right', exact: true });
          await done.scrollIntoViewIfNeeded();
          await done.click(); await done.click();
          await openStageMenu(stage);
          const exitBounds = await stage.getByRole('button', { name: 'Back', exact: true }).boundingBox();
          assert.ok(exitBounds.y >= 0 && exitBounds.y + exitBounds.height <= landscape.height, 'exit remains reachable above scrollable content');
        }
        await page.screenshot({ path: `.nocharge-review/rotation/${slug}-${width}-${axis}-${reducedMotion}-back.png` });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await controls.getByRole('button', { name, exact: true }).click();
        assert.equal(await item.getAttribute('data-flip-face'), 'front');
        await openStageMenu(stage);
        await stage.getByRole('button', { name: 'Back', exact: true }).scrollIntoViewIfNeeded();
        await page.screenshot({ path: `.nocharge-review/rotation/${slug}-${width}-${axis}-${reducedMotion}.png`, fullPage: false });
        await page.setViewportSize(portrait);
      }
      // Real touch swipes are restricted to a dedicated strip, never the lens,
      // solitaire drag surface, page scroll area or system edge gestures.
      const client = await context.newCDPSession(page);
      for (const axis of ['y', 'x']) {
        const strip = controls.locator('.item-flip-swipe'); await strip.scrollIntoViewIfNeeded(); const box = await strip.boundingBox();
        const x = box.x + box.width / 2, y = box.y + 6;
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (axis === 'y' ? 45 : 0), y: y + (axis === 'x' ? 34 : 0) }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        assert.equal(await item.getAttribute('data-flip-face'), axis === 'y' ? 'back' : 'front');
        assert.equal(await item.getAttribute('data-flip-axis'), axis);
      }
      await client.detach();
      if (slug === 'barn-road-chronicles') assert.equal(await page.evaluate(() => localStorage.getItem('brc_act1_state')), save, 'inspection and rotation never mutate save');
      if (slug === 'shattered-foil') {
        await stage.locator('#btnHeroAction').click();
        const ids = () => stage.locator('.game-card').evaluateAll(nodes => nodes.map(el => el.dataset.id).sort());
        const before = await ids(); assert.ok(before.length > 0);
        await page.setViewportSize(landscape); await waitForStageViewport(page, landscape);
        assert.deepEqual(await ids(), before, 'rotation preserves solitaire deal');
        await page.setViewportSize(portrait); await waitForStageViewport(page, portrait);
        assert.deepEqual(await ids(), before);
      }
      await openStageMenu(stage);
      const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
      if (await native.count()) {
        await native.click(); await page.waitForFunction(() => !!document.fullscreenElement);
        await openStageMenu(stage);
        await stage.getByRole('button', { name: 'Exit full screen', exact: true }).click();
        await page.waitForFunction(() => !document.fullscreenElement);
        assert.equal(await stage.getAttribute('data-immersive'), 'on');
        // Rejection leaves the fixed immersive overlay usable.
        await stage.evaluate(el => { el.requestFullscreen = () => Promise.reject(new Error('denied')); });
        await native.click(); assert.equal(await stage.getAttribute('data-immersive'), 'on');
      }
      await openStageMenu(stage);
      await stage.getByRole('button', { name: 'Back', exact: true }).click();
      assert.equal(await stage.getAttribute('data-immersive'), 'off');
      assert.equal(await page.locator('html').evaluate(el => el.style.overflow), '');
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS rotation/flip: both Experiences, 320/390 portrait↔landscape, two motion modes, two-axis buttons and real touch swipes, same item/deal/save, native entry/exit, rejected-native fallback, no page errors.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
