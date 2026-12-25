import assert from 'node:assert/strict';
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
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const errors = []; let visits = 0;
try {
  for (const theme of ['light', 'dark']) for (const viewport of [{ width: 320, height: 700 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    const c = await browser.newContext({ viewport, hasTouch: viewport.width < 1000, deviceScaleFactor: 2 }); await stubAdsterraNetwork(c);
    await c.addInitScript(theme => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem('nocharge-theme', theme); localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, theme);
    const p = await c.newPage(); p.on('pageerror', error => errors.push(error.message));
    for (const slug of ['shattered-foil', 'yearglass-sanctuary', 'barn-road-chronicles']) {
      await p.goto(`${origin}/experiences/${slug}/`);
      const stage = p.locator(`[data-experience-stage="${slug}"]`);
      // Experience shells mount client-side, so wait for the gate before measuring it.
      const surface = stage.locator('.experience-stage__surface');
      await surface.waitFor({ state: 'attached' });
      if (slug === 'shattered-foil') await stage.locator('#mainMenuView').waitFor({ state: 'visible' });
      assert.equal(await surface.isVisible(), slug === 'shattered-foil', `${slug}: only Shattered Foil shows its inert menu preview`);
      assert.ok(await surface.evaluate(el => el.inert), `${slug}: surface stays inert before Play`);
      if (slug === 'yearglass-sanctuary') {
        const header = p.locator('.detail-header');
        assert.equal(await header.getByRole('link', { name: 'Play Here', exact: true }).count(), 1);
        assert.equal(await header.locator('.experience-platform-badge').count(), 0, 'no duplicate Play Here badge');
        const preview = stage.locator('[data-yearglass-preview]');
        assert.ok(await preview.isVisible(), 'Yearglass shows an illustrated preview before Play');
        assert.equal(await preview.locator('button, a').count(), 0, 'preview introduces no extra Play control');
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'preview fits viewport');
      }
      await stage.getByRole('button', { name: 'Play', exact: true }).click();
      if (slug === 'yearglass-sanctuary') assert.equal(await stage.locator('[data-yearglass-preview]').count(), 0, 'preview gives way to play');
      await stage.locator('.shattered-foil-root, .yearglass-host[data-yearglass-ready="true"], .brc-native-root #game-viewport').first().waitFor();
      if (slug === 'shattered-foil') await stage.locator('#btnHeroAction').click();
      if (slug === 'barn-road-chronicles') await stage.locator('#btn-name-default').click();
      if (slug === 'yearglass-sanctuary') await stage.getByRole('button', { name: 'Enter your sanctuary', exact: true }).click();
      // Shattered Foil declares the hidden banner policy, so its rail (the only
      // ad on that page) is unmounted as soon as the stage owns the viewport.
      const bannerHiddenInPlay = slug === 'shattered-foil';
      assert.equal(await p.locator('[data-ad-slot]').count(), bannerHiddenInPlay ? 0 : 1,
        bannerHiddenInPlay ? 'shattered-foil: the hidden-banner policy drops the stage rail' : 'one banner, never duplicated');
      const ad = stage.locator('[data-ad-slot="experience-detail-after-interaction"]');
      if (!bannerHiddenInPlay && viewport.width >= 390) await ad.locator('iframe').waitFor({ state: 'attached' });
      const initialUnit = bannerHiddenInPlay ? null : await ad.getAttribute('data-ad-unit');
      if (!bannerHiddenInPlay && await ad.locator('iframe').count()) await ad.locator('iframe').evaluate(node => { window.__originalExperienceAd = node; });
      const rootSelector = slug === 'shattered-foil' ? '.shattered-foil-root' : slug === 'yearglass-sanctuary' ? '.yearglass-host canvas' : '.brc-native-root';
      await stage.locator(rootSelector).first().evaluate(node => { window.__immersiveOriginal = node; });
      const cardIds = slug === 'shattered-foil' ? await stage.locator('.game-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')).sort()) : null;
      assert.equal(await stage.getAttribute('data-immersive'), 'on');
      assert.ok(await p.locator('.site-header').evaluate(node => Boolean(node.closest('[inert]'))), 'background navigation is inert');
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'entry preserves the mounted game/canvas');
      const bounds = await stage.boundingBox();
      assert.ok(bounds.width >= viewport.width - 2 && bounds.height >= viewport.height - 2, `${slug}: viewport filled`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${slug}: no horizontal page overflow`);
      await openStageMenu(stage);
      await stage.getByRole('button', { name: 'Back', exact: true }).focus();
      assert.equal(await stage.getByRole('button', { name: 'Back', exact: true }).evaluate(node => node === document.activeElement), true, 'Back is keyboard reachable');
      if (!bannerHiddenInPlay && viewport.width >= 390) await ad.locator('iframe').waitFor({state:'attached'});
      const adGeometry = bannerHiddenInPlay ? null : await ad.evaluate(node => {
        const rect = node.getBoundingClientRect();
        const surface = node.closest('.experience-stage').querySelector('.experience-stage__surface').getBoundingClientRect();
        const frame = node.querySelector('iframe');
        return { gap: rect.top - surface.bottom, width: frame?.width, height: frame?.height, unit: node.dataset.adUnit };
      });
      if (bannerHiddenInPlay) {
        assert.equal(await stage.locator('[data-experience-banner-strip]').count(), 0, `${slug}: the rail is unmounted, not merely hidden`);
        const surfaceBox = await stage.locator('.experience-stage__surface').boundingBox();
        assert.ok(surfaceBox && surfaceBox.height >= viewport.height * 0.6, `${slug}: the play surface takes the space the rail gave back`);
      } else {
        if (viewport.width >= 390) {
          // The 40px play buffer is the standard contract. In a short landscape
          // immersive viewport the gap is dropped entirely, so the only
          // requirement there is that the banner never overlaps the play
          // surface (see the landscape ad-strip rule in experienceStage.css).
          const shortLandscapeStage = viewport.width > viewport.height && viewport.height <= 620;
          assert.ok(adGeometry.gap >= (shortLandscapeStage ? 0 : 39), `${slug}: 40px buffer after play surface`);
          assert.ok(['728x90', '320x50'].includes(adGeometry.unit), 'existing Experience unit contract');
          assert.equal(`${adGeometry.width}x${adGeometry.height}`, adGeometry.unit, 'creative remains unscaled');
          if (initialUnit === adGeometry.unit) assert.ok(await ad.locator('iframe').evaluate(node => node === window.__originalExperienceAd), 'entry does not reload unchanged creative');
        } else assert.equal(await ad.locator('iframe').count(), 0, 'too narrow: no cropped creative');
      }
      await openStageMenu(stage);
      await stage.getByRole('button', { name: 'Help', exact: true }).click();
      await stage.getByRole('button', { name: 'Close help', exact: true }).waitFor();
      await p.keyboard.press('Escape');
      assert.equal(await stage.getAttribute('data-immersive'), 'on', 'first Escape closes help only');
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'help does not remount the game');
      const rotated = { width: viewport.height, height: viewport.width };
      await p.setViewportSize(rotated); await p.setViewportSize(viewport);
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'rotation preserves engine identity');
      if (cardIds) assert.deepEqual(await stage.locator('.game-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')).sort()), cardIds, 'rotation preserves the dealt cards');
      // Native fullscreen rejection must preserve a usable immersive session.
      await p.evaluate(() => { HTMLElement.prototype.requestFullscreen = () => Promise.reject(new Error('Unavailable in test')); });
      await openStageMenu(stage);
      const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
      if (await native.count()) { await native.click(); await stage.locator('.experience-stage__notice[role="status"]').waitFor(); assert.equal(await stage.getAttribute('data-immersive'), 'on'); }
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      assert.equal(await stage.getAttribute('data-immersive'), 'off');
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'exit preserves the engine');
      assert.ok(await p.locator('.site-header').evaluate(node => !node.closest('[inert]')), 'background is restored');
      await stage.getByRole('button', { name: 'Play', exact: true }).click();
      await p.evaluate(() => { history.pushState({}, '', '/'); dispatchEvent(new PopStateEvent('popstate')); });
      await p.waitForFunction(() => !document.querySelector('.experience-stage'));
      assert.equal(await p.locator('html').getAttribute('data-experience-immersive'), null, 'SPA navigation cleanup');
      assert.ok(await p.locator('.site-header').evaluate(node => !node.closest('[inert]')));
      visits++;
    }
    await c.close();
  }
  // Exercise every source solitaire layout while the same shell remains mounted.
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const c = await browser.newContext({ viewport }); await stubAdsterraNetwork(c);
    const p = await c.newPage();
    await p.goto(`${origin}/experiences/shattered-foil/`);
    const stage = p.locator('.experience-stage');
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    for (const action of ['19', '21', '23', '25', '27']) {
      await stage.locator('button[data-sf-click]').filter({ hasText: 'Game Modes & History' }).click();
      await stage.locator(`[data-sf-click="${action}"]`).click();
      const cards = await stage.locator('.game-card').count();
      assert.ok(cards > 0, `mode ${action} has dealt cards`);
      assert.ok(await stage.locator('.board-area').evaluate(node => node.clientWidth > 0 && node.clientHeight > 0), `mode ${action} has a usable board`);
      await p.setViewportSize({ width: viewport.height, height: viewport.width });
      await p.setViewportSize(viewport);
      assert.equal(await stage.locator('.game-card').count(), cards, `mode ${action} resize preserves deal`);
      await stage.getByText('‹ Menu', { exact: true }).click();
    }
    await c.close();
  }
  // Exercise actual native fullscreen where Chromium exposes support; the same
  // single banner must be a descendant of the fullscreen element, not a portal.
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await stubAdsterraNetwork(c);
    const p = await c.newPage();
    for (const slug of ['shattered-foil', 'yearglass-sanctuary', 'barn-road-chronicles']) {
      await p.goto(`${origin}/experiences/${slug}/`);
      const stage = p.locator('.experience-stage');
      await stage.getByRole('button', { name: 'Play', exact: true }).click();
      await openStageMenu(stage);
      const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
      if (await native.count()) {
        await native.click();
        await p.waitForFunction(() => document.fullscreenElement?.matches('.experience-stage'));
        if (slug === 'shattered-foil') {
          // The hidden-banner policy applies to the fullscreen stage too: no rail,
          // no creative, and the play surface still fills the fullscreen target.
          assert.equal(await stage.locator('[data-ad-slot]').count(), 0, 'hidden policy keeps the rail out of fullscreen');
          assert.equal(await stage.locator('[data-ad-frame]').count(), 0, 'no creative is left behind');
          assert.ok(await stage.locator('.experience-stage__surface').evaluate(node => node.getBoundingClientRect().height > innerHeight * 0.6), 'surface fills fullscreen');
        } else {
          assert.equal(await stage.locator('[data-ad-slot]').count(), 1);
          const frame = stage.locator('[data-ad-frame]'); await frame.waitFor({ state: 'attached' });
          assert.equal(await frame.evaluate(node => document.fullscreenElement.contains(node)), true, 'native fullscreen includes banner');
        }
        await openStageMenu(stage);
        await stage.getByRole('button', { name: 'Exit full screen', exact: true }).click();
        await p.waitForFunction(() => !document.fullscreenElement);
        assert.equal(await stage.getAttribute('data-immersive'), 'on', 'native exit retains immersive mode');
      }
      await openStageMenu(stage);
      await stage.getByRole('button', { name: 'Back', exact: true }).click();
      if (slug === 'yearglass-sanctuary') assert.ok(await stage.locator('[data-yearglass-preview]').isVisible(), 'preview returns on Back');
    }
    await c.close();
  }
  // Localized toolbars and controls fit a narrow phone without truncating labels.
  for (const locale of ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    const c = await browser.newContext({ viewport: { width: 320, height: 700 } }); await stubAdsterraNetwork(c);
    await c.addInitScript(locale => { if (window.top === window && /^https?:$/u.test(location.protocol)) { localStorage.setItem('nocharge-locale', locale); localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })); } }, locale);
    const p = await c.newPage(); await p.goto(`${origin}/experiences/yearglass-sanctuary/`);
    const stage = p.locator('.experience-stage'); await stage.locator('.yearglass-host[data-yearglass-ready="true"]').waitFor({ state: 'attached' });
    await stage.locator('.experience-stage__actions button').first().click();
    assert.equal(await stage.getAttribute('data-immersive'), 'on');
    assert.ok(await stage.evaluate(node => node.scrollWidth <= node.clientWidth + 1), `${locale}: toolbar fits`);
    assert.deepEqual(await p.evaluate(visibleTextContrast), [], `${locale}: unchanged contrast probe`);
    await stage.locator('.experience-stage__actions button').first().click(); await c.close();
  }

  // Regression: Shattered Foil shows its menu as a non-interactive preview,
  // never runs audio before Play/after Back, and stops when the tab is hidden.
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const c = await browser.newContext({ viewport }); await stubAdsterraNetwork(c);
    await c.addInitScript(() => {
      window.__contexts = [];
      const Native = window.AudioContext || window.webkitAudioContext;
      const Tracked = class extends Native {
        constructor(...args) { super(...args); window.__contexts.push(this); }
      };
      window.AudioContext = Tracked;
      window.webkitAudioContext = Tracked;
    });
    const p = await c.newPage();
    await p.goto(`${origin}/experiences/shattered-foil/`);
    const stage = p.locator('.experience-stage');
    const surface = stage.locator('.experience-stage__surface');
    await surface.waitFor({ state: 'attached' });
    await stage.locator('#mainMenuView').waitFor({ state: 'visible' });
    // Page.execute cannot toggle real tab visibility, so mirror both APIs.
    const setHidden = hidden => p.evaluate(value => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value ? 'hidden' : 'visible' });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    // Play switches the shared stage back on; click the in-game action until
    // the gated engine accepts it rather than racing the stage effect.
    const enterGameplay = () => p.waitForFunction(() => {
      if (!document.querySelector('#gameplayView')?.classList.contains('view-hidden')) return true;
      document.querySelector('#btnHeroAction')?.click();
      return false;
    }, null, { timeout: 15000 });
    assert.equal(await surface.isVisible(), true, 'Shattered Foil main menu is visible before Play');
    assert.equal(await stage.getAttribute('data-preview'), 'true');
    assert.equal(await surface.getAttribute('aria-hidden'), 'true');
    assert.equal(await surface.evaluate(el => el.inert), true, 'preview is inert');
    assert.equal(await stage.locator('#mainMenuView').isVisible(), true);
    assert.equal(await p.evaluate(() => window.__contexts.length), 0, 'preview creates no audio context');
    await stage.locator('#btnHeroAction').evaluate(el => el.click());
    assert.equal(await p.evaluate(() => window.__contexts.length), 0, 'programmatic preview activation is blocked');
    assert.equal(await stage.locator('.game-card').count(), 0, 'preview cannot deal cards before Play');
    assert.equal(await stage.getByRole('button', { name: 'Play', exact: true }).count(), 1);
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    await enterGameplay();
    await stage.locator('.game-card').first().waitFor();
    assert.equal(await stage.getAttribute('data-preview'), null);
    assert.equal(await surface.evaluate(el => el.inert), false);
    assert.equal(await p.evaluate(() => window.__contexts.length), 1, 'Play creates the audio context');
    await p.waitForFunction(() => window.__contexts[0]?.state === 'running');
    // Moving focus to another window suspends; returning resumes an active game.
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await p.waitForFunction(() => window.__contexts[0]?.state === 'suspended');
    await p.evaluate(() => { window.dispatchEvent(new Event('focus')); });
    await p.waitForFunction(() => window.__contexts[0]?.state === 'running');
    await openStageMenu(stage);
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await stage.getAttribute('data-immersive'), 'off');
    assert.equal(await surface.isVisible(), true, 'menu preview returns after Back');
    assert.equal(await stage.locator('#mainMenuView').isVisible(), true, 'Back returns to menu');
    assert.equal(await stage.locator('#gameplayView').isVisible(), false);
    assert.equal(await stage.getAttribute('data-preview'), 'true');
    assert.equal(await surface.evaluate(el => el.inert), true);
    await p.waitForFunction(() => window.__contexts[0]?.state === 'suspended');
    const cardsAfterBack = await stage.locator('.game-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')));
    await p.evaluate(() => { window.dispatchEvent(new CustomEvent('nocharge:experience-stage-active', { detail: { slug: 'shattered-foil', active: false } })); });
    assert.equal(await p.evaluate(() => window.__contexts[0].state), 'suspended', 'duplicate exit signal does not restart audio');
    await stage.getByRole('button', { name: 'Play', exact: true }).click();
    assert.equal(await stage.getAttribute('data-immersive'), 'on');
    assert.equal(await stage.locator('#mainMenuView').isVisible(), true, 'Play resumes the existing session menu');
    // The menu is silent by design; music returns with the resumed game.
    assert.equal(await p.evaluate(() => window.__contexts[0].state), 'suspended', 'Play alone does not restart menu music');
    await enterGameplay();
    await p.waitForFunction(() => window.__contexts[0].state === 'running');
    assert.deepEqual(await stage.locator('.game-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id'))), cardsAfterBack, 'Back → Play preserves the existing deal');
    await setHidden(true);
    await p.waitForFunction(() => window.__contexts[0]?.state === 'suspended');
    await setHidden(false);
    await p.waitForFunction(() => window.__contexts[0]?.state === 'running');
    // A second hidden window simulation must not resume music while stage inactive.
    await openStageMenu(stage);
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
    await p.waitForFunction(() => window.__contexts[0]?.state === 'suspended');
    await p.evaluate(() => { window.dispatchEvent(new Event('focus')); });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    assert.equal(await p.evaluate(() => window.__contexts[0].state), 'suspended', 'inactive tab/window does not restart sound');
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log(`Immersive Experience checks passed: ${visits} game/theme/viewport visits, eight localized toolbars, preserved engine/deal identity, resize, help, native/rejected fullscreen, single unscaled banner with play buffer, inert background and exit/route cleanup.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
