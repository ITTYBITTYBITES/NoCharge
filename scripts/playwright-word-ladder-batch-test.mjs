import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
const records = JSON.parse(await readFile('src/content/word-ladder-batch.json', 'utf8'));
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  const context = await browser.newContext();
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  const page = await context.newPage(); const errors = []; page.on('pageerror', error => errors.push(error.message));
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const record of records) {
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/printables/${record.slug}/`);
      await page.getByRole('button', { name: 'Show answer key' }).waitFor();
      assert.equal(await page.locator('.paper-table tbody tr').count(), record.chain.length);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), record.slug);
      if (width !== 320) continue;
      for (const paper of ['letter', 'a4']) {
        await page.getByLabel('Paper size', { exact: true }).selectOption(paper);
        await page.emulateMedia({ media: 'print' });
        const plain = await page.pdf({ preferCSSPageSize: true });
        assert.equal([...plain.toString('latin1').matchAll(/\/Type\s*\/Page\b/gu)].length, 1, record.slug);
        await page.emulateMedia({ media: 'screen' }); await page.getByRole('button', { name: 'Show answer key' }).click();
        await page.emulateMedia({ media: 'print' });
        const keyed = await page.pdf({ preferCSSPageSize: true });
        assert.equal([...keyed.toString('latin1').matchAll(/\/Type\s*\/Page\b/gu)].length, 2, record.slug);
        await page.emulateMedia({ media: 'screen' }); await page.getByRole('button', { name: 'Hide answer key' }).click();
      }
    }
  }
  assert.deepEqual(errors, []); await context.close();
  console.log('Word ladder browser and Letter/A4 PDF checks passed.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
