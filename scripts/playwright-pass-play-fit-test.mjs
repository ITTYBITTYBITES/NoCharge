import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';

const games = {
  'last-token': { areas: ['.last-token-pile', '.last-token-actions'], move: async p => p.getByRole('button', { name: 'Take 1 token' }).click() },
  'tic-tac-toe': { areas: ['.tic-tac-toe-grid'], move: async p => p.locator('.tic-tac-toe-cell').first().click() },
  'four-in-a-row': { areas: ['.four-in-a-row-controls', '.four-in-a-row-board'], move: async p => p.locator('.four-in-a-row-cell').first().click() },
  mancala: { areas: ['.mancala-table'], move: async p => p.getByRole('button', { name: 'Player 1 pit 1, 4 stones' }).click() },
  checkers: { areas: ['.checkers-board', '.phase4c-coordinate-controls'], move: async p => { await p.getByRole('button', { name: 'Row 6, column 1, man red' }).click(); await p.getByRole('button', { name: 'Row 5, column 2, empty' }).click(); } },
  'dots-and-boxes': { areas: ['.phase4c-compact-boxes', '.phase4c-coordinate-controls'], move: async p => p.getByRole('button', { name: 'Draw horizontal edge row 1, column 1' }).click() },
  gomoku: { areas: ['.gomoku-board', '.phase4c-coordinate-controls'], move: async p => p.getByRole('button', { name: 'Row 8, column 8, empty' }).click() },
  'nine-mens-morris': { areas: ['.phase4c-morris-board', '.phase4c-coordinate-controls'], move: async p => p.getByRole('button', { name: /^Point 1, empty/u }).click() },
  'pass-the-picture': { areas: ['.phase4c-drawing-surface', '.phase4c-action-row', '.phase4c-piece-row'], move: async p => p.locator('.phase4c-drawing-surface').click({ position: { x: 80, y: 80 } }) },
  reversi: { areas: ['.reversi-board', '.phase4c-coordinate-controls', '.phase4c-check'], move: async p => p.locator('.phase4c-cell--reversi.is-legal').first().click() },
};
const dev = Boolean(process.env.AUDIT_DEV);
const server = dev
  ? await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }).then(async s => { await s.listen(); return s; })
  : await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
async function bounds(page, selectors) {
  return page.evaluate(selectors => {
    const rects = selectors.map(selector => {
      const node = document.querySelector(selector);
      if (!node) throw Error(`Missing ${selector}`);
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) throw Error(`Hidden ${selector}`);
      return rect;
    });
    const stage = document.querySelector('.arcade-game-stage');
    const strip = document.querySelector('.arcade-inline-banner-strip').getBoundingClientRect();
    return { top: Math.min(...rects.map(r => r.top)), bottom: Math.max(...rects.map(r => r.bottom)),
      stageTop: stage.getBoundingClientRect().top, stageBottom: stage.getBoundingClientRect().bottom,
      stripTop: strip.top, stripHeight: strip.height, stageScroll: stage.scrollTop, pageScroll: window.scrollY,
      overflow: document.documentElement.scrollWidth > innerWidth + 1 };
  }, selectors);
}
try {
  for (const width of [360, 375, 390, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    await stubAdsterraNetwork(context); await stubGa4Network(context);
    const page = await context.newPage();
    for (const [slug, { areas, move }] of Object.entries(games)) {
      for (const mode of ['normal', 'expanded']) {
        await page.goto(`${origin}/arcade/${slug}/`);
        await page.locator('.arcade-pass-and-play').waitFor();
        await page.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') || ''));
        const settings = page.getByRole('button', { name: 'Settings', exact: true });
        assert.equal(await settings.getAttribute('aria-expanded'), 'false', `${slug}: settings initially collapsed`);
        await settings.click(); await page.getByLabel('Pause between turns for handoff').uncheck(); await settings.click();
        const start = page.getByRole('button', { name: /^(Start round|Start match|Start game)$/ });
        if (await start.count()) await start.first().click();
        if (mode === 'expanded') {
          await page.locator('[data-game-fullscreen-toggle]').click();
          // Force the existing 124px reservation even where no ad unit was selected.
          await page.evaluate(() => { const slot = document.querySelector('.arcade-inline-banner-strip .ad-slot'); slot.dataset.adStatus = 'active'; slot.dataset.adUnit = '320x50'; document.querySelector('.arcade-game-stage').scrollTop = 0; });
        } else {
          await page.evaluate(selectors => { const top = Math.min(...selectors.map(s => document.querySelector(s).getBoundingClientRect().top)); window.scrollTo({ top: window.scrollY + top - 130, behavior: 'instant' }); }, areas);
        }
        const before = await bounds(page, areas);
        assert.ok(!before.overflow && before.top >= (mode === 'expanded' ? before.stageTop : 0) - 1, `${slug}/${width}/${mode}: top/overflow ${JSON.stringify(before)}`);
        assert.ok(before.bottom <= (mode === 'expanded' ? before.stageBottom : 800) + 1, `${slug}/${width}/${mode}: board and controls fit ${JSON.stringify(before)}`);
        if (mode === 'expanded') assert.ok(before.stripHeight >= 123 && before.stageBottom <= before.stripTop + 1, `${slug}/${width}: reserved ad geometry`);
        await move(page);
        const after = await bounds(page, areas);
        assert.ok(Math.abs(after.pageScroll - before.pageScroll) < 2 && Math.abs(after.stageScroll - before.stageScroll) < 2, `${slug}/${width}/${mode}: move does not scroll ${JSON.stringify({ before, after })}`);
        assert.ok(after.top >= (mode === 'expanded' ? after.stageTop : 0) - 1 && after.bottom <= (mode === 'expanded' ? after.stageBottom : 800) + 1, `${slug}/${width}/${mode}: controls still fit after turn ${JSON.stringify(after)}`);
        if (slug === 'dots-and-boxes') {
          await page.getByRole('button', { name: 'Draw horizontal edge row 2, column 1' }).click();
          await page.getByRole('button', { name: 'Draw vertical edge row 1, column 1' }).click();
          await page.getByRole('button', { name: 'Draw vertical edge row 1, column 2' }).click();
          assert.equal(await page.locator('.compact-box-owner.is-player-2').count(), 1, 'fourth edge claims a box for player two');
          assert.match(await page.locator('.module-live-status').innerText(), /Player 2.s Turn\. Draw again\./u, 'a claimed box grants the extra turn');
          const claimed = await bounds(page, areas);
          assert.ok(Math.abs(claimed.pageScroll - before.pageScroll) < 2 && Math.abs(claimed.stageScroll - before.stageScroll) < 2, 'claiming a box does not scroll');
        }
      }
      console.log(`PASS ${slug} ${width}px normal + expanded`);
    }
    await context.close();
  }
  console.log('Pass & Play fit: all 10 games, 360–412px, normal and expanded, with first turns and reserved-ad geometry.');
} finally {
  await browser.close();
  if (dev) await server.close(); else await new Promise(resolve => server.httpServer.close(resolve));
}
