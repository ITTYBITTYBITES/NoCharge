import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
const puzzles = JSON.parse(await readFile('src/content/empty-category-printables.json', 'utf8'));
const server = await preview({ preview: { host: '0.0.0.0', port: 4195, strictPort: true } });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const errors = [];
const context = await browser.newContext();
await context.route('**/*', route => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort());
await context.addInitScript(() => { window.print = () => { window.__printed = true; }; });
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
await mkdir('.nocharge-review/empty-category-batch', { recursive: true });
let pdfCount = 0;
try {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const puzzle of puzzles) {
      await page.goto(`http://localhost:4195/printables/${puzzle.slug}/`);
      await page.locator('[data-printable-sheet]').waitFor();
      assert.ok(await page.locator('.printable-worksheet').isVisible());
      if(puzzle.answers)assert.ok(await page.locator('#printable-answer-key').isHidden());
      else assert.equal(await page.locator('#printable-answer-key').count(),0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: ${puzzle.slug} overflow`);
      const tablesFit = await page.locator('.paper-table, .paper-cell-grid').evaluateAll(tables => tables.every(table => table.scrollWidth <= table.clientWidth + 1));
      assert.ok(tablesFit, `${width}: matrix overflow`);
      if(puzzle.activity?.type==='bracket')assert.equal(await page.locator('.paper-bracket path').count(),2*puzzle.activity.players-2,'Every match feeds the next round, including the final');
      if (width !== 320) continue;
      await page.getByRole('button', { name: 'Print or save as PDF', exact: true }).click();
      assert.ok(await page.evaluate(() => window.__printed));
      for (const paper of ['letter', 'a4']) {
        await page.getByLabel('Paper size', { exact: true }).selectOption(paper);
        await page.emulateMedia({ media: 'print' });
        const sheetOnly = await page.pdf({ preferCSSPageSize: true });
        assert.equal([...sheetOnly.toString('latin1').matchAll(/\/Type\s*\/Page\b/gu)].length, 1, `${puzzle.slug}/${paper}: one puzzle page without answers`);
        await page.emulateMedia({ media: 'screen' });
        if(puzzle.answers){await page.getByRole('button', { name: 'Show answer key', exact: true }).click();
        assert.equal(await page.locator('#printable-answer-key li').count(), puzzle.answers.length);}
        await page.emulateMedia({ media: 'print' });
        assert.ok(await page.locator('.printable-page-tools').isHidden());
        const withAnswers = await page.pdf({ preferCSSPageSize: true });
        const pdfSource = withAnswers.toString('latin1');
        assert.equal([...pdfSource.matchAll(/\/Type\s*\/Page\b/gu)].length, puzzle.answers ? 2 : 1, `${puzzle.slug}/${paper}: worksheet and separate key when present`);
        for (const box of pdfSource.matchAll(/\/MediaBox\s*\[([^\]]+)\]/gu)) {
          const [, , w, h] = box[1].trim().split(/\s+/u).map(Number);
          assert.ok(Math.abs(w - (paper === 'letter' ? 612 : 595)) < 2);
          assert.ok(Math.abs(h - (paper === 'letter' ? 792 : 842)) < 2);
        }
        if (puzzle.activity) await writeFile(`.nocharge-review/empty-category-batch/${puzzle.slug}-${paper}.pdf`, withAnswers);
        pdfCount += 2;
        await page.emulateMedia({ media: 'screen' });
        if(puzzle.answers)await page.getByRole('button', { name: 'Hide answer key', exact: true }).click();
      }
    }
  }
  // SSR/no-JavaScript visitors can read the clues and use all matrices.
  const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  const staticPage = await noJS.newPage();
  // The first sheet that prints a cell grid (bridges and other SVG sheets are skipped; the kakuro seeds now live in the logic batch).
  const gridPuzzle = puzzles.find(p => Array.isArray(p.activity?.grid) && !['maze', 'fleet-grid', 'letter-bank', 'dots-and-boxes', 'tic-tac-toe'].includes(p.activity.type));
  assert.ok(gridPuzzle, 'the empty-category batch still has a cell-grid sheet for the no-JS check');
  await staticPage.goto(`http://localhost:4195/printables/${gridPuzzle.slug}/`);
  assert.equal(await staticPage.locator('.paper-cell-grid').count(), 1);
  assert.equal(await staticPage.locator('.printable-authored-prompts > li').count(), gridPuzzle.prompts.length);
  await noJS.close();
  assert.deepEqual(errors, []);
  console.log(`Empty-category browser: ${puzzles.length} sheets at 320/390/1440, ${pdfCount} Letter/A4 PDFs with exact page sizes/counts, answer toggle, print control, no-JS and no page errors passed.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
