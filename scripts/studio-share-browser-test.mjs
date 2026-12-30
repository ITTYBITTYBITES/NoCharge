// Browser check for the Color Studio share flow and the main-menu Studio entry.
// Two share paths are exercised: a stubbed native navigator.share that receives a PNG file, and the
// desktop fallback that shows Download PNG + Copy link. Runs on the production preview build.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLUG = 'stained-glass-sun';
const artPath = `/studio/color-studio/art/${SLUG}/`;

const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object', 'production preview listens on a TCP port');
const origin = `http://127.0.0.1:${address.port}`;

let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    headless: true,
  });

  const routeExternal = async (route) => {
    const url = route.request().url();
    if (!/^https?:/u.test(url) || new URL(url).origin === origin) return route.continue();
    return route.abort();
  };

  // 1) Desktop fallback: no navigator.share, so Share should show the link panel with Download PNG and Copy link.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await context.route('**/*', routeExternal);
    await context.addInitScript(() => {
      try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch { /* ignore */ }
      try { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); } catch { /* ignore */ }
    });
    const page = await context.newPage();
    const response = await page.goto(`${origin}${artPath}`, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200, `${artPath} responds successfully`);
    await page.getByRole('button', { name: 'Share image or link' }).click();
    await page.waitForSelector('#studio-share-url', { timeout: 15000 });
    assert.ok((await page.locator('#studio-share-url').inputValue()).includes('#c=') || (await page.locator('#studio-share-url').inputValue()).includes('#s=v1.'), 'share link carries a compact or read-only token');
    assert.ok(await page.getByRole('button', { name: 'Download PNG' }).isVisible(), 'desktop fallback offers Download PNG');
    assert.ok(await page.getByRole('button', { name: 'Copy link' }).isVisible(), 'desktop fallback offers Copy link');
    const note = (await page.locator('.studio-share-note').innerText()).replace(/\s+/gu, ' ');
    assert.ok(/base card, not your live canvas/u.test(note), 'share modal discloses that text previews show the base card');
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), `${SLUG}.png`, 'Download PNG saves the sheet PNG');
    await context.close();
  }

  // 2) Native share: stub navigator.share + canShare so the PNG file path is exercised end to end.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route('**/*', routeExternal);
    await context.addInitScript(() => {
      window.__shareCalls = [];
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (data) => Array.isArray(data?.files) && data.files.every((f) => f.type === 'image/png') });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data) => {
          window.__shareCalls.push({ text: data.text, url: data.url, files: (data.files || []).map((f) => ({ name: f.name, type: f.type, size: f.size })) });
        },
      });
    });
    const page = await context.newPage();
    await page.goto(`${origin}${artPath}`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Share image or link' }).click();
    await page.waitForFunction(() => window.__shareCalls.length === 1, null, { timeout: 15000 });
    const calls = await page.evaluate(() => window.__shareCalls);
    assert.equal(calls[0].files.length, 1, 'native share receives one file');
    assert.equal(calls[0].files[0].name, `${SLUG}.png`, 'shared file is the sheet PNG');
    assert.equal(calls[0].files[0].type, 'image/png', 'shared file is PNG');
    assert.ok(calls[0].files[0].size > 1000, 'shared PNG is non-empty');
    assert.ok(calls[0].url.includes(artPath) || calls[0].url.includes('/studio/color-studio/art/'), 'native share carries the link');
    assert.ok(/colored in NoCharge Color Studio/u.test(calls[0].text), 'native share carries the text');
    await context.close();
  }

  // 3) Experiences no longer lists Color Studio; the main menu reaches /studio/ instead.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.route('**/*', routeExternal);
    const page = await context.newPage();
    await page.goto(`${origin}/experiences/`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-experience-entry="color-studio"]').count(), 0, 'Experiences hub has no Color Studio entry');
    await page.locator('.primary-nav a[href="/studio/"]').click();
    await page.waitForURL('**/studio/', { timeout: 15000 });
    assert.ok(new URL(page.url()).pathname === '/studio/', 'main-menu Color Studio link reaches the Studio entry');
    await page.locator('a[href="/studio/color-studio/"]').first().click();
    await page.waitForURL('**/studio/color-studio/', { timeout: 15000 });
    assert.ok(new URL(page.url()).pathname === '/studio/color-studio/', 'Studio entry reaches the Color Studio hub');
    await context.close();
  }

  console.log('Studio share and main-menu entry browser checks passed (desktop fallback, native PNG share, /studio/ link).');
} finally {
  if (browser) await browser.close();
  await server.close();
}
