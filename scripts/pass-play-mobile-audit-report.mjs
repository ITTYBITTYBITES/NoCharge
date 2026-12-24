// Exploratory geometry report, not a passing gate. The forced ad attributes
// reserve the existing CSS strip but do not serve or verify a real creative.
import { chromium } from 'playwright';
import { preview, createServer } from 'vite';
import { writeFile } from 'node:fs/promises';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const boards = {
  'last-token': ['.last-token-pile', '.last-token-actions'],
  'tic-tac-toe': ['.tic-tac-toe-grid'],
  'four-in-a-row': ['.four-in-a-row-controls', '.four-in-a-row-board'],
  mancala: ['.mancala-table'],
  checkers: ['.checkers-board', '.phase4c-coordinate-controls'],
  'dots-and-boxes': ['.phase4c-compact-boxes', '.phase4c-coordinate-controls'],
  gomoku: ['.gomoku-board', '.phase4c-coordinate-controls'],
  'nine-mens-morris': ['.phase4c-morris-board', '.phase4c-coordinate-controls'],
  'pass-the-picture': ['.phase4c-drawing-surface', '.phase4c-action-row'],
  reversi: ['.reversi-board', '.phase4c-coordinate-controls'],
};
const server = process.env.AUDIT_DEV ? await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }).then(async server => { await server.listen(); return server; }) : await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const results = [];
try {
  for (const width of [360, 375, 390, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    await stubAdsterraNetwork(context);
    const page = await context.newPage();
    for (const [slug, selectors] of Object.entries(boards)) {
      await page.goto(`${origin}/arcade/${slug}/`);
      await page.locator('.arcade-pass-and-play').waitFor();
      await page.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') || ''));
      const toggle = page.getByRole('button', { name: 'Settings', exact: true });
      if (await toggle.getAttribute('aria-expanded') !== 'false') throw Error(`${slug}: settings not collapsed`);
      await toggle.click();
      if (await toggle.getAttribute('aria-expanded') !== 'true') throw Error(`${slug}: settings not opened`);
      await toggle.click();
      const start = page.getByRole('button', { name: /^(Start round|Start match|Start game)$/ });
      if (await start.count()) await start.first().click();
      const normal = await page.evaluate(selectors => {
        const rects = selectors.map(s => document.querySelector(s)).filter(Boolean).map(el => el.getBoundingClientRect());
        return {
          height: Math.round(Math.max(...rects.map(r => r.bottom)) - Math.min(...rects.map(r => r.top))),
          allFound: rects.length === selectors.length,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      }, selectors);
      await page.locator('[data-game-fullscreen-toggle]').click();
      await page.evaluate(() => {
        // A game may unmount the strip in fullscreen (fullscreenBanner:'hidden').
        const slot = document.querySelector('.arcade-inline-banner-strip .ad-slot');
        if (slot) { slot.dataset.adStatus = 'active'; slot.dataset.adUnit = '320x50'; }
        document.querySelector('.arcade-game-stage').scrollTop = 0;
      });
      const full = await page.evaluate(selectors => {
        const stage = document.querySelector('.arcade-game-stage').getBoundingClientRect();
        const stripNode = document.querySelector('.arcade-inline-banner-strip');
        const stripTop = stripNode ? stripNode.getBoundingClientRect().top : innerHeight;
        const rects = selectors.map(s => document.querySelector(s)).filter(Boolean).map(el => el.getBoundingClientRect());
        return {
          stageBottom: Math.round(stage.bottom), stripTop: Math.round(stripTop),
          top: Math.round(Math.min(...rects.map(r => r.top))), bottom: Math.round(Math.max(...rects.map(r => r.bottom))),
          allFound: rects.length === selectors.length,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      }, selectors);
      results.push({ width, slug, normal, full });
      console.log(`${width} ${slug}: normal content height=${normal.height}; expanded=${full.top}..${full.bottom}/${full.stageBottom}; ad=${full.stripTop}; found=${normal.allFound && full.allFound}`);
    }
    await context.close();
  }
  if (process.env.AUDIT_OUTPUT) await writeFile(process.env.AUDIT_OUTPUT, JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
