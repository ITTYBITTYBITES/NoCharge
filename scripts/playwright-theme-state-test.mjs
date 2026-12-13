import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await preview({
  configFile: path.join(root, 'vite.config.ts'), root, logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
  const context = await browser.newContext({ colorScheme: 'light', timezoneId: 'UTC' });
  await stubAdsterraNetwork(context);
  context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
  await page.clock.install({ time: new Date('2026-11-26T23:59:50Z') });
  await page.goto(origin, { waitUntil: 'networkidle' });
  const seasonal = page.getByLabel('Seasonal theme preference');
  const color = page.getByLabel('Color theme preference');
  await page.waitForFunction(() => document.querySelector('.seasonal-control')?.getAttribute('data-active') === 'true');
  assert.equal(await page.locator('html').getAttribute('data-event'), 'thanksgiving');
  assert.equal(await seasonal.inputValue(), 'auto');
  const activeAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--event-accent').trim());
  await page.clock.fastForward('00:00:15');
  await page.waitForFunction(() => document.documentElement.dataset.event === 'none' && document.querySelector('.seasonal-control')?.getAttribute('data-active') === 'false');
  const standardAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--event-accent').trim());
  assert.notEqual(activeAccent, standardAccent, 'ending the event changes the actual CSS palette');
  assert.equal(await seasonal.inputValue(), 'auto');
  assert.equal((await page.locator('.seasonal-control').getAttribute('title')).includes('Thanksgiving'), false);

  await page.clock.setFixedTime(new Date('2026-11-28T12:00:00Z'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('html').getAttribute('data-event'), 'none', 'the post-Thanksgiving bootstrap is neutral');
  await page.goto(`${origin}/?previewEvent=thanksgiving`, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('html').getAttribute('data-event'), 'thanksgiving', 'explicit QA preview still applies its palette');
  await seasonal.selectOption('standard');
  assert.equal(await page.locator('html').getAttribute('data-event'), 'none');
  assert.equal(new URL(page.url()).searchParams.has('previewEvent'), false);
  assert.equal(await seasonal.inputValue(), 'standard');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--event-accent').trim()), standardAccent);
  await seasonal.selectOption('auto');
  assert.equal(await page.locator('html').getAttribute('data-event'), 'none');

  await color.selectOption('dark');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  const darkPaper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
  await color.selectOption('light');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  const lightPaper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
  assert.notEqual(darkPaper, lightPaper, 'light and dark preferences change the actual CSS palette');
  await page.waitForFunction(() => localStorage.getItem('nocharge-theme') === 'light');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('[aria-label="Color theme preference"]')?.disabled);
  assert.equal(await color.inputValue(), 'light');
  assert.equal(await seasonal.inputValue(), 'auto');
  assert.equal(await page.locator('html').getAttribute('data-event'), 'none');
  await context.close();
  console.log('Theme state browser checks passed: local midnight, post-holiday bootstrap, preview exit, saved preferences, and real palette changes.');
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
}
