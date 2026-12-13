import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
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
    await page.locator('.word-loom-form input').fill(answers[hash % answers.length]);
    await page.getByRole('button', { name: 'Submit guess', exact: true }).click();
    await page.getByText('Solved in 1 guess.', { exact: false }).waitFor();
    await page.waitForFunction(() => {const s=JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')??'null');return s && Object.values(s.actors).some(games=>Object.values(games).some(c=>c.sessions.length>0));});
    const saved = await page.evaluate(() => localStorage.getItem('nocharge-arcade-daily-v1'));
    assert.ok(JSON.parse(saved).completed.includes(`word-loom:${day}`));
    await page.goto(origin + '/arcade/daily/');
    await page.getByText('Completed on this device', { exact: true }).first().waitFor();
    await page.reload(); await page.getByText('Completed on this device', { exact: true }).first().waitFor();
    await page.goto(origin + '/arcade/nonogram/?daily=2026-12-09');
    await page.getByLabel('Choose Nonogram puzzle').waitFor();
    assert.notEqual(await page.getByLabel('Choose Nonogram puzzle').inputValue(), '');
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS daily hub, two widths, dated Word Loom solve, actual completion persistence/reload, Nonogram dated startup, no browser errors');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
