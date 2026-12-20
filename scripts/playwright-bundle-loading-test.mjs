import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const arcadeUtilityRoutes = new Set(['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/']);
const arcadeCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net([^<]*)<\/loc>/gu)]
  .map((match) => match[1])
  .filter((route) => /^\/arcade\/[^/]+\/$/u.test(route) && !arcadeUtilityRoutes.has(route)).length;
assert.ok(arcadeCount > 0, 'the built sitemap includes published Arcade game routes');
const lastTokenFile = manifest['src/modules/arcade/LastToken.tsx'].file;
const server = await preview({ preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await stubAdsterraNetwork(context);
  await stubGa4Network(context);
  const page = await context.newPage();
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto(`${origin}/arcade/`, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('.catalog-directory [data-entry-slug]').count(), arcadeCount, 'the Arcade directory renders every published game');
  assert.ok(!requests.some(url => url.endsWith(lastTokenFile)), 'directory does not fetch a game engine');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route(`**/${lastTokenFile}`, async route => { await gate; await route.continue(); });
  await page.goto(`${origin}/arcade/last-token/`, { waitUntil: 'domcontentloaded' });
  await page.locator('.module-loading').waitFor();
  assert.ok((await page.locator('h1').innerText()).includes('Last Token'));
  const before = await page.locator('.arcade-inline-banner-strip').boundingBox();
  assert.ok((await page.locator('.interactive-viewport').first().boundingBox()).height >= 640);
  release();
  await page.locator('.arcade-last-token').waitFor();
  const after = await page.locator('.arcade-inline-banner-strip').boundingBox();
  assert.ok(Math.abs(before.y - after.y) < 1, 'delayed Last Token chunk does not move the banner below its reserved stage');
  await page.locator('.site-footer__language-select').selectOption('es');
  await page.waitForFunction(() => document.documentElement.dataset.locale === 'es');
  assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Inicio');
  await context.close();
  console.log('Bundle loading browser checks passed: mobile directory, engine isolation, delayed stage reservation, and on-demand language selection.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
