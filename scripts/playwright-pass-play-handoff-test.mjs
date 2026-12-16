import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';
const loader = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
let entries;
try { ({ getPublishedBySection: entries } = await loader.ssrLoadModule('/src/content/registry.ts')); entries = entries('arcade').map(e => ({ slug: e.slug, orientation: e.orientation ?? 'portrait' })); }
finally { await loader.close(); }
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const moves = {
  'last-token': async p => { await p.getByRole('button', {name:'Start round'}).click(); await p.getByRole('button', {name:'Take 1 token'}).click(); },
  'tic-tac-toe': async p => { await p.getByRole('button', {name:'Start match'}).click(); await p.locator('.tic-tac-toe-cell').first().click(); },
  'four-in-a-row': async p => { await p.getByRole('button', {name:'Start round'}).click(); await p.locator('.four-in-a-row-cell').first().click(); },
  'mancala': async p => { await p.locator('[data-controls-ready="true"]').waitFor(); await p.getByRole('button', {name:'Player 1 pit 1, 4 stones'}).click(); },
  'checkers': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.getByRole('button',{name:'Row 6, column 1, man red'}).click(); await p.getByRole('button',{name:'Row 5, column 2, empty'}).click(); },
  'dots-and-boxes': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.getByRole('button',{name:'Draw horizontal edge row 1, column 1'}).click(); },
  'gomoku': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.getByRole('button',{name:'Row 8, column 8, empty'}).click(); },
  'nine-mens-morris': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.getByRole('button',{name:/^Point 1, empty/u}).click(); },
  'pass-the-picture': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.locator('.phase4c-drawing-surface').click({ position: { x: 80, y: 80 } }); },
  'reversi': async p => { await p.getByRole('button',{name:'Start game'}).click(); await p.locator('.phase4c-cell--reversi.is-legal').first().click(); },
};
try {
  for (const mode of ['light', 'dark', 'auto']) for (const width of [320, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width === 320 ? 780 : 900 } }); await stubAdsterraNetwork(context);
    await context.addInitScript(mode => localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode), mode);
    const page = await context.newPage();
    for (const [slug, move] of Object.entries(moves)) {
      await page.goto(`${origin}/arcade/${slug}/${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
      const game = page.locator('.arcade-pass-and-play'); await game.waitFor();
      const setting = page.getByLabel('Pause between turns for handoff');
      assert.equal(await setting.isChecked(), true, slug);
      await page.getByLabel('Player 2 name (optional)').fill('Ada');
      if (slug === 'tic-tac-toe') await page.getByLabel('Cover the board during handoff').check();
      await move(page);
      const dialog = page.getByRole('dialog', { name: 'Pass to Ada' }); await dialog.waitFor();
      assert.equal(await page.locator('.pass-play-surface-wrap > div').first().evaluate(el => el.inert), true);
      assert.equal(await dialog.evaluate(el => el.classList.contains('pass-play-handoff--private')), slug === 'tic-tac-toe');
      assert.equal(await dialog.getByRole('button', {name: /Continue/u}).evaluate(el => el === document.activeElement), true);
      await page.keyboard.press('Tab'); assert.equal(await dialog.getByRole('button', {name: /Continue/u}).evaluate(el => el === document.activeElement), true);
      await page.keyboard.press('Shift+Tab'); assert.equal(await dialog.getByRole('button', {name: /Continue/u}).evaluate(el => el === document.activeElement), true);
      assert.deepEqual(await page.evaluate(visibleTextContrast), [], `${slug}/${width}/${mode}: visible text contrast`);
      await page.keyboard.press(slug === 'tic-tac-toe' ? 'Escape' : slug === 'four-in-a-row' ? 'Space' : 'Enter');
      await dialog.waitFor({ state: 'detached' });
      assert.equal(await page.locator('.pass-play-surface-wrap > div').first().evaluate(el => el.inert), false);
      assert.equal(await page.locator('.arcade-runtime-provider').getAttribute('data-h5-last-breakpoint'), 'none');
      assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('Ada')), false, 'session name not persisted');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${slug}: no page overflow`);
    }
    await page.goto(`${origin}/arcade/tic-tac-toe/`); await page.locator('.arcade-tic-tac-toe').waitFor();
    await page.getByLabel('Pause between turns for handoff').uncheck();
    await moves['tic-tac-toe'](page); await page.locator('.tic-tac-toe-cell').nth(1).click();
    assert.equal(await page.getByRole('dialog', {name:/^Pass to /u}).count(), 0, 'direct play bypasses dialog');
    await context.close();
  }
  // Audit all published games at portrait phone widths and rotate the same session to landscape.
  for (const width of [320, 375, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: true }); await stubAdsterraNetwork(context);
    const page = await context.newPage();
    for (const entry of entries) {
      await page.goto(`${origin}/arcade/${entry.slug}/`);
      const stage = page.locator('.arcade-game-stage'); await stage.waitFor();
      assert.equal(await stage.getAttribute('data-arcade-orientation'), entry.orientation);
      await stage.locator('[data-game-fullscreen-toggle]').click();
      const check = async () => {
        const geometry = await page.evaluate(() => { const stage=document.querySelector('.arcade-game-stage').getBoundingClientRect(); const strip=document.querySelector('.arcade-inline-banner-strip').getBoundingClientRect(); return {stage, strip, overflow:document.documentElement.scrollWidth > innerWidth + 1}; });
        assert.ok(!geometry.overflow && geometry.stage.height > 100, `${entry.slug}: usable stage`);
        if (geometry.strip.height) assert.ok(geometry.stage.bottom <= geometry.strip.top + 1, `${entry.slug}: ad does not overlap`);
      };
      await check(); await page.setViewportSize({ width: 850, height: width }); await check(); await page.setViewportSize({ width, height: 850 });
    }
    await context.close();
  }
  console.log(`Pass & Play: ten games, handoff/keyboard/privacy/direct mode and ${entries.length} orientation routes checked.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
