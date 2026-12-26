import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

// Shattered Foil folds its control strip into a corner menu in a short landscape
// immersive viewport; open that menu before using the strip's controls. A no-op
// wherever the trigger is not rendered (every other Experience, portrait, desktop).
async function openStageMenu(stage, { required = false } = {}) {
  const slug = await stage.getAttribute('data-experience-stage');
  await stage.page().waitForFunction(slug => {
    return document.querySelector(`[data-experience-stage="${slug}"]`)?.getAttribute('data-immersive') === 'on';
  }, slug);
  const corner = stage.locator('[data-immersive-chrome="corner-menu"]');
  if (required && await corner.count()) {
    await corner.waitFor({ state: 'attached' });
  }
  const trigger = stage.getByRole('button', { name: 'Menu', exact: true });
  if (await trigger.count() && await trigger.isVisible()) {
    await trigger.waitFor({ state: 'visible' });
    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
    await stage.page().waitForFunction(slug => {
      const host = document.querySelector(`[data-experience-stage="${slug}"]`);
      const menu = host?.querySelector('.experience-stage__menu-trigger');
      return host?.getAttribute('data-immersive-chrome') !== 'corner-menu'
        || menu?.getAttribute('aria-expanded') === 'true';
    }, slug);
  }
}
async function leaveStage(stage, { cornerMenu = false } = {}) {
  await openStageMenu(stage, { required: cornerMenu });
  const back = stage.getByRole('button', { name: 'Back', exact: true });
  await back.waitFor({ state: 'visible' });
  await back.click();
  const slug = await stage.getAttribute('data-experience-stage');
  await stage.page().waitForFunction(slug => {
    return document.querySelector(`[data-experience-stage="${slug}"]`)?.getAttribute('data-immersive') === 'off';
  }, slug);
}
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
    // Shattered Foil declares `fullscreenBanner: 'hidden'`: its rail is reserved
    // in the readable page and unmounted once the stage owns the viewport.
    const bannerHiddenInPlay = slug === 'shattered-foil';
    const frame = stage.locator('[data-ad-frame]');
    if (bannerHiddenInPlay) {
      assert.equal(await stage.locator('[data-ad-slot]').count(), 0, `${slug}: the hidden-banner policy drops the stage rail`);
      assert.equal(await frame.count(), 0, `${slug}: no creative is left mounted behind the hidden rail`);
      await stage.locator('.experience-stage__surface').evaluate(el => { window.__sessionSurface = el.firstElementChild; });
      for (const viewport of [{ width: 844, height: 320 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(() => {
          const stage = document.querySelector('.experience-stage');
          return Math.abs(stage.getBoundingClientRect().height - visualViewport.height) < 2;
        });
        const surfaceBox = await stage.locator('.experience-stage__surface').boundingBox();
        assert.ok(surfaceBox.height > viewport.height * 0.6, `${slug}: the surface takes the rail's height in ${viewport.width}x${viewport.height}`);
      }
    } else {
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
          assert.ok(await stage.locator('.experience-stage__surface').evaluate(el => el.clientWidth > 420), 'wide landscape board without native fullscreen');
        }
      }
    }
    await page.setViewportSize({ width: 844, height: 390 });
    if (slug === 'shattered-foil') {
      // Short landscape with browser chrome: the board must fit the surface
      // instead of clipping its own foundations rail and outer tableau column,
      // and the banner rail may only take a small share of the height.
      await page.waitForFunction(() => {
        const stage = document.querySelector('.experience-stage');
        return Math.abs(stage.getBoundingClientRect().height - visualViewport.height) < 2;
      });
      await stage.locator('#btnHeroAction').click();
      await stage.locator('.game-card').first().waitFor();
      const fit = await page.evaluate(() => {
        const surface = document.querySelector('.experience-stage__surface');
        const board = document.querySelector('.shattered-foil-root .board-area');
        const tableau = document.querySelector('.shattered-foil-root .tableau-grid-row');
        const top = document.querySelector('.shattered-foil-root .top-grid-row');
        const rail = document.querySelector('[data-experience-banner-strip]');
        const boardRect = board.getBoundingClientRect();
        const hudIcons = document.querySelector('.shattered-foil-root .hud-action-icons');
        const frame = document.querySelector('.shattered-foil-root .app-frame');
        const columns = [...document.querySelectorAll('.shattered-foil-root .tableau-col')];
        return {
          viewportHeight: innerHeight,
          viewportWidth: innerWidth,
          surfaceWidth: surface.clientWidth,
          surfaceOverflow: surface.scrollWidth - surface.clientWidth,
          boardOverflow: board.scrollWidth - board.clientWidth,
          tableauOverflow: tableau.scrollWidth - tableau.clientWidth,
          outerColumnOverflow: Math.round(Math.max(...columns.map(column => column.getBoundingClientRect().right)) - boardRect.right),
          topRowInsideBoard: top.getBoundingClientRect().bottom <= boardRect.bottom + 1,
          railHeight: rail ? Math.round(rail.getBoundingClientRect().height) : 0,
          hudIconsRight: Math.round(hudIcons.getBoundingClientRect().right),
          frameRight: Math.round(frame.getBoundingClientRect().right),
          boardHeight: Math.round(boardRect.height),
          cardWidth: Math.round(document.querySelector('.game-card').getBoundingClientRect().width),
          adUnit: [...document.querySelectorAll('[data-ad-slot]')].map(slot => slot.dataset.adUnit || null),
          // Edge-to-edge immersive geometry: the stage is the viewport, the
          // frame has no rounded card corners, and the rail never scrolls.
          stageEdgeToEdge: (() => {
            const s = document.querySelector('.experience-stage').getBoundingClientRect();
            return Math.abs(s.left) < 1 && Math.abs(s.top) < 1 && Math.abs(s.width - innerWidth) < 2 && Math.abs(s.height - innerHeight) < 2;
          })(),
          boardEdgeToEdge: boardRect.left <= 1 && boardRect.right >= innerWidth - 1,
          frameRadius: getComputedStyle(frame).borderTopLeftRadius,
          railOverflowX: top.scrollWidth - top.clientWidth,
          railKidsInside: (() => {
            const t = top.getBoundingClientRect();
            return [...top.children].filter(el => el.getClientRects().length).every(el => {
              const b = el.getBoundingClientRect();
              return b.left >= t.left - 1 && b.right <= t.right + 1 && b.right <= innerWidth && b.bottom <= innerHeight;
            });
          })(),
          badgeInsideRail: (() => {
            const b = document.querySelector('#stockCountBadge').getBoundingClientRect();
            return b.right <= top.getBoundingClientRect().right + 1 && b.right <= innerWidth;
          })(),
          actionsCollapsed: document.querySelector('.experience-stage__actions').getClientRects().length === 0,
          triggerClearOfHud: (() => {
            const trigger = document.querySelector('.experience-stage__menu-trigger');
            return !trigger || hudIcons.getBoundingClientRect().right <= trigger.getBoundingClientRect().left;
          })(),
          pageOverflowX: document.documentElement.scrollWidth - innerWidth,
        };
      });
      assert.ok(fit.surfaceOverflow <= 1, 'compact landscape surface never scrolls horizontally');
      assert.ok(fit.boardOverflow <= 1, 'compact landscape board never overflows its surface');
      assert.ok(fit.tableauOverflow <= 1, 'all seven compact landscape columns fit');
      assert.ok(fit.outerColumnOverflow <= 1, 'the outer tableau column is not clipped');
      assert.ok(fit.topRowInsideBoard, 'the foundations rail stays inside the board');
      assert.ok(fit.cardWidth >= 30, 'cards stay tappable in compact landscape');
      if (bannerHiddenInPlay) {
        assert.equal(fit.railHeight, 0, 'the hidden-banner policy leaves no rail in short landscape');
        assert.deepEqual(fit.adUnit, [], 'no creative is reserved while the rail is hidden');
      } else {
        assert.ok(fit.railHeight <= Math.round(fit.viewportHeight * 0.32), 'the banner rail keeps a minority of the height');
        assert.deepEqual(fit.adUnit, ['320x50'], 'the short landscape rail uses the phone creative');
      }
      assert.ok(fit.boardHeight >= Math.round(fit.viewportHeight * 0.35), 'the board keeps most of the playable height');
      assert.ok(fit.surfaceWidth > 420, 'the live board uses the full landscape width without native fullscreen');
      assert.ok(fit.surfaceWidth >= fit.viewportWidth - 48, 'the board fills the landscape viewport width');
      assert.ok(fit.hudIconsRight <= fit.frameRight + 1, 'the HUD icon strip stays inside the frame');
      // Edge-to-edge landscape immersive: no card border, radius or inset around
      // the board, and the rail fits without sideways scrolling or clipping.
      assert.ok(fit.stageEdgeToEdge, 'the stage owns the whole landscape viewport (100dvw x 100dvh)');
      assert.ok(fit.boardEdgeToEdge, 'the board runs edge to edge with no side margin');
      assert.equal(fit.frameRadius, '0px', 'no rounded card corners in landscape immersive');
      assert.ok(fit.railOverflowX <= 1, 'the foundations/waste/stock rail never scrolls sideways');
      assert.ok(fit.railKidsInside, 'all four foundations, the waste and the stock sit inside the viewport');
      assert.ok(fit.badgeInsideRail, 'the draw-pile count is not clipped on the right edge');
      assert.ok(fit.pageOverflowX <= 1, 'the immersive page has no horizontal overflow');
      // The stage control strip folds into one corner trigger: nothing sits above
      // the game, and the trigger never covers the HUD icons.
      assert.ok(fit.actionsCollapsed, 'the control strip is collapsed behind the corner trigger');
      assert.ok(fit.triggerClearOfHud, 'the corner trigger does not cover the HUD icons');
      await stage.getByRole('button', { name: 'Menu', exact: true }).click();
      const menuInside = await stage.locator('.experience-stage__actions').evaluate(el => [...el.querySelectorAll('button')].map(button => {
        const b = button.getBoundingClientRect();
        return b.width > 0 && b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
      }));
      assert.ok(menuInside.length >= 3 && menuInside.every(Boolean), 'every corner-menu action sits inside the landscape viewport');
      await stage.getByRole('button', { name: 'Menu', exact: true }).click();
    }
    await openStageMenu(stage);
    const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
    if (await native.count()) {
      await native.click();
      await page.waitForFunction(() => !!document.fullscreenElement);
      if (slug === 'shattered-foil') {
        // The compact-landscape check above already dealt; only start a deal
        // when the menu (and its hero button) is still the visible view.
        if (await stage.locator('#gameplayView').isVisible()) await stage.locator('#gameplayView').waitFor();
        else await stage.locator('#btnHeroAction').click();
        const card = stage.locator('.game-card').first();
        await card.waitFor();
        assert.ok((await card.boundingBox()).width >= 45, 'fullscreen landscape cards are enlarged');
        assert.ok(await stage.locator('.tableau-grid-row').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'all seven tableau columns fit');
        assert.ok(await stage.locator('.shattered-foil-root .board-area').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'native fullscreen board never overflows horizontally');
      }
      if (bannerHiddenInPlay) {
        assert.equal(await stage.locator('[data-ad-frame]').count(), 0, 'native fullscreen keeps the rail hidden');
        const nativeStage = await stage.boundingBox();
        assert.ok(nativeStage.height >= 385, 'the stage fills the fullscreen viewport without the rail');
      } else {
        const nativeBounds = await frame.boundingBox();
        assert.ok(nativeBounds.y >= 0 && nativeBounds.y + nativeBounds.height <= 391, 'banner visible in native fullscreen');
        assert.ok(await frame.evaluate(el => el === window.__rotationBanner), 'native fullscreen preserves banner iframe');
      }
      await openStageMenu(stage);
      await stage.getByRole('button', { name: 'Exit full screen', exact: true }).click();
    }
    await leaveStage(stage, { cornerMenu: slug === 'shattered-foil' });
    assert.equal(await surface.isVisible(), slug === 'shattered-foil', 'Back returns Shattered Foil to its inert menu preview');
    assert.equal(await surface.evaluate(el => el.inert), true, 'Back always hides play controls from input');
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.experience-stage')?.getAttribute('data-immersive') === 'on');
    assert.equal(await surface.isVisible(), true, 'Play reopens session');
    assert.ok(await stage.locator('.experience-stage__surface').evaluate(el => el.firstElementChild === window.__sessionSurface), 'Back and Play preserve mounted session');
    await leaveStage(stage, { cornerMenu: slug === 'shattered-foil' });
  }
  await context.close();
  console.log('PASS Experiences: 320x50 banner rotation for Yearglass and Barn Road, Shattered Foil\'s hidden rail through rotation and native fullscreen, compact non-fullscreen landscape, wide native fullscreen. Ad delivery stubbed; no live inventory claim.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
