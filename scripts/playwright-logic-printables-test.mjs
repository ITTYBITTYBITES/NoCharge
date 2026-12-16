import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
const puzzles = JSON.parse(await readFile('src/content/logic-grid-puzzles.json', 'utf8'));
const server = await preview({ preview: { host: '0.0.0.0', port: 4193, strictPort: true } });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const errors = [];
const context = await browser.newContext();
await context.route('**/*', route => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort());
await context.addInitScript(() => { window.print = () => { window.__printed = true; }; });
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
await mkdir('.nocharge-review/logic-batch', { recursive: true });
let pdfCount = 0;
try {
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const puzzle of puzzles) {
      await page.goto(`http://localhost:4193/printables/${puzzle.slug}/`);
      await page.getByRole('button', { name: 'Show answer key', exact: true }).waitFor();
      assert.equal(await page.locator('.printable-logic-matrix').count(), 3);
      assert.equal(await page.locator('.printable-logic-matrix tbody td').count(), 3 * puzzle.groups[0].length ** 2);
      assert.ok(await page.locator('#printable-answer-key').isHidden());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: ${puzzle.slug} overflow`);
      const tablesFit = await page.locator('.printable-logic-matrix').evaluateAll(tables => tables.every(table => table.scrollWidth <= table.clientWidth + 1));
      assert.ok(tablesFit, `${width}: matrix overflow`);
      if (width !== 320) continue;
      await page.getByRole('button', { name: 'Print or save as PDF', exact: true }).click();
      assert.ok(await page.evaluate(() => window.__printed));
      for (const paper of ['letter', 'a4']) {
        await page.getByLabel('Paper size', { exact: true }).selectOption(paper);
        await page.emulateMedia({ media: 'print' });
        const sheetOnly = await page.pdf({ preferCSSPageSize: true });
        assert.equal([...sheetOnly.toString('latin1').matchAll(/\/Type\s*\/Page\b/gu)].length, 1, `${puzzle.slug}/${paper}: one puzzle page without answers`);
        await page.emulateMedia({ media: 'screen' });
        await page.getByRole('button', { name: 'Show answer key', exact: true }).click();
        assert.equal(await page.locator('#printable-answer-key li').count(), puzzle.groups[0].length);
        await page.emulateMedia({ media: 'print' });
        assert.ok(await page.locator('.printable-page-tools').isHidden());
        const withAnswers = await page.pdf({ preferCSSPageSize: true });
        const pdfSource = withAnswers.toString('latin1');
        assert.equal([...pdfSource.matchAll(/\/Type\s*\/Page\b/gu)].length, 2, `${puzzle.slug}/${paper}: puzzle and separate key`);
        for (const box of pdfSource.matchAll(/\/MediaBox\s*\[([^\]]+)\]/gu)) {
          const [, , w, h] = box[1].trim().split(/\s+/u).map(Number);
          assert.ok(Math.abs(w - (paper === 'letter' ? 612 : 595)) < 2);
          assert.ok(Math.abs(h - (paper === 'letter' ? 792 : 842)) < 2);
        }
        if (puzzle === puzzles[0] || puzzle === puzzles[7]) await writeFile(`.nocharge-review/logic-batch/${puzzle.slug}-${paper}.pdf`, withAnswers);
        pdfCount += 2;
        await page.emulateMedia({ media: 'screen' });
        await page.getByRole('button', { name: 'Hide answer key', exact: true }).click();
      }
    }
  }
  // SSR/no-JavaScript visitors can read the clues and use all matrices.
  const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  const staticPage = await noJS.newPage();
  await staticPage.goto(`http://localhost:4193/printables/${puzzles[0].slug}/`);
  assert.equal(await staticPage.locator('.printable-logic-matrix').count(), 3);
  assert.equal(await staticPage.locator('.printable-authored-prompts > li').count(), puzzles[0].clues.length);
  await noJS.close();
  assert.deepEqual(errors, []);
  console.log(`Logic browser: ${puzzles.length} puzzles at 320/768/1440, ${pdfCount} Letter/A4 PDFs with exact page sizes/counts, answer toggle, print control, no-JS and no page errors passed.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
