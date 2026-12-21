import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview, createServer } from 'vite';
const loader=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},logLevel:'error'});
let nonogram;try{nonogram=await loader.ssrLoadModule('/src/modules/arcade/nonogram-puzzles.ts');}finally{await loader.close();}
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const source = await readFile('src/modules/arcade/WordLoom.tsx', 'utf8');
const answers = [...source.split('const ANSWERS = [')[1].split('] as const')[0].matchAll(/'([A-Z]+)'/g)].map(match => match[1]);
const errors = [];
try {
  for (const width of [320, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await stubAdsterraNetwork(context); await stubGa4Network(context);
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/arcade/daily/');
    await page.getByRole('heading', { name: 'All daily challenges' }).waitFor();
    await page.locator('.daily-grid a[href*="?daily="]').first().waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const href = await page.locator('.daily-grid a[href*="word-loom"]').getAttribute('href');
    const day = new URL(href, origin).searchParams.get('daily');
    let hash = 2166136261; for (const letter of day) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
    await page.goto(origin + href);
    await page.getByRole('button', { name: 'Start round', exact: true }).click();
    const inProgress = page.getByRole('button', { name: 'Round in progress', exact: true });
    assert.ok(await inProgress.isDisabled(), 'Word Loom cannot restart and discard an active daily round');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'the active Word Loom board fits the mobile and desktop viewport');
    await page.locator('.word-loom-form input').fill(answers[hash % answers.length]);
    await page.getByRole('button', { name: 'Submit guess', exact: true }).click();
    await page.getByText('Solved in 1 guess.', { exact: false }).waitFor();
    assert.ok(await page.getByRole('button', { name: 'Replay daily puzzle', exact: true }).isEnabled(), 'a finished Word Loom round can be replayed');
    await page.waitForFunction(() => {const s=JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')??'null');return s && Object.values(s.actors).some(games=>Object.values(games).some(c=>c.sessions.length>0));});
    const saved = await page.evaluate(() => localStorage.getItem('nocharge-arcade-daily-v1'));
    assert.ok(JSON.parse(saved).completed.includes(`word-loom:${day}`));
    await page.goto(origin + '/arcade/daily/');
    await page.getByText('Completed on this device', { exact: true }).first().waitFor();
    await page.reload(); await page.getByText('Completed on this device', { exact: true }).first().waitFor();
    await page.goto(origin + '/arcade/nonogram/?daily=2026-12-09');
    await page.getByLabel('Choose Nonogram puzzle').waitFor();
    assert.notEqual(await page.getByLabel('Choose Nonogram puzzle').inputValue(), '');
    const puzzle=nonogram.dailyNonogram(new Date('2026-12-09T12:00:00Z'));
    await page.locator('.phase4c-game-controls .button--primary').click();
    for(const [index,cell] of [...puzzle.rows.join('')].entries()) if(cell==='1') await page.locator(`[data-nonogram-index="${index}"]`).click();
    await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')??'null');return s?.daily.includes('25:2026-12-09');});
    const progress=await page.evaluate(()=>JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')));
    assert.ok(progress.scopedBests['9:daily:default'].milliseconds>0);assert.ok(progress.tiers[9]>=1);assert.ok(progress.badges.includes(0));
    assert.ok(Object.entries(progress.bests).some(([id,b])=>id==='25'&&b.milliseconds>0) || Object.entries(progress.scopedBests).some(([id,b])=>id.startsWith('25:')&&b.milliseconds>0));
    assert.ok(JSON.parse(await page.evaluate(()=>localStorage.getItem('nocharge-arcade-daily-v1'))).completed.includes('nonogram:2026-12-09'));

    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS daily hub, two widths, dated Word Loom solve, actual completion persistence/reload, Nonogram dated startup, no browser errors');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
