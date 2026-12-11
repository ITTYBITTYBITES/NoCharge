import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';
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
      await stage.locator('.shattered-foil-root, .yearglass-host[data-yearglass-ready="true"], .brc-native-root #game-viewport').first().waitFor();
      if (slug === 'shattered-foil') await stage.locator('#btnHeroAction').click();
      if (slug === 'barn-road-chronicles') await stage.locator('#btn-name-default').click();
      if (slug === 'yearglass-sanctuary') await stage.getByRole('button', { name: 'Enter your sanctuary', exact: true }).click();
      const rootSelector = slug === 'shattered-foil' ? '.shattered-foil-root' : slug === 'yearglass-sanctuary' ? '.yearglass-host canvas' : '.brc-native-root';
      await stage.locator(rootSelector).first().evaluate(node => { window.__immersiveOriginal = node; });
      const cardIds = slug === 'shattered-foil' ? await stage.locator('.game-card').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')).sort()) : null;
      await stage.getByRole('button', { name: 'Enter Experience', exact: true }).click();
      assert.equal(await stage.getAttribute('data-immersive'), 'on');
      assert.ok(await p.locator('.site-header').evaluate(node => Boolean(node.closest('[inert]'))), 'background navigation is inert');
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'entry preserves the mounted game/canvas');
      const bounds = await stage.boundingBox();
      assert.ok(bounds.width >= viewport.width - 2 && bounds.height >= viewport.height - 2, `${slug}: viewport filled`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${slug}: no horizontal page overflow`);
      assert.equal(await stage.getByRole('button', { name: 'Exit Experience', exact: true }).evaluate(node => node === document.activeElement), true, 'entry focuses exit');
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
      const native = stage.getByRole('button', { name: 'Enter full screen', exact: true });
      if (await native.count()) { await native.click(); await stage.locator('[role="status"]').waitFor(); assert.equal(await stage.getAttribute('data-immersive'), 'on'); }
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      assert.equal(await stage.getAttribute('data-immersive'), 'off');
      assert.ok(await stage.locator(rootSelector).first().evaluate(node => window.__immersiveOriginal === node), 'exit preserves the engine');
      assert.ok(await p.locator('.site-header').evaluate(node => !node.closest('[inert]')), 'background is restored');
      await stage.getByRole('button', { name: 'Enter Experience', exact: true }).click();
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
    await stage.getByRole('button', { name: 'Enter Experience', exact: true }).click();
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
  // Localized toolbars and controls fit a narrow phone without truncating labels.
  for (const locale of ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    const c = await browser.newContext({ viewport: { width: 320, height: 700 } }); await stubAdsterraNetwork(c);
    await c.addInitScript(locale => { if (window.top === window && /^https?:$/u.test(location.protocol)) { localStorage.setItem('nocharge-locale', locale); localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })); } }, locale);
    const p = await c.newPage(); await p.goto(`${origin}/experiences/yearglass-sanctuary/`);
    const stage = p.locator('.experience-stage'); await stage.locator('.yearglass-host[data-yearglass-ready="true"]').waitFor();
    await stage.locator('.experience-stage__actions button').first().click();
    assert.equal(await stage.getAttribute('data-immersive'), 'on');
    assert.ok(await stage.evaluate(node => node.scrollWidth <= node.clientWidth + 1), `${locale}: toolbar fits`);
    assert.deepEqual(await p.evaluate(visibleTextContrast), [], `${locale}: unchanged contrast probe`);
    await stage.locator('.experience-stage__actions button').first().click(); await c.close();
  }
  assert.deepEqual(errors, []);
  console.log(`Immersive Experience checks passed: ${visits} game/theme/viewport visits, eight localized toolbars, preserved engine/deal identity, resize, help, rejected fullscreen, inert background and exit/route cleanup.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
