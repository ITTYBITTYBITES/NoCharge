// Print-fit check for the A06, T03, T04 and W08 leaf sheets plus their four -01 seeds, and for the
// Prompt 4 P01 sudoku, P05 kakuro, P06 futoshiki and P07 binary sheets.
// Each sheet must render on the production preview, respond 200 with its heading, and print to
// exactly one US Letter page and one A4 page. One browser page is reused across sheets because
// one-page-per-sheet contexts crash the single-process Chromium used in CI sandboxes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const batch = JSON.parse(readFileSync(path.join(root, 'src/content/leaf-expansion-batch.json'), 'utf8'));
const logicBatch = JSON.parse(readFileSync(path.join(root, 'src/content/logic-leaf-batch.json'), 'utf8'));
const SEEDS = ['four-tone-landscape', 'fleet-grid-battleship', 'two-player-hangman', 'poetry-noticing-log'];
const allSheets = [
  ...batch.map((record) => ({ slug: record.slug, title: record.title })),
  ...logicBatch.map((record) => ({ slug: record.slug, title: record.title })),
  ...SEEDS.map((slug) => ({ slug, title: null })),
];
// PRINT_FIT_ONLY=<regex> limits the run to matching slugs for focused debugging; unset runs every sheet.
const onlyPattern = process.env.PRINT_FIT_ONLY ? new RegExp(process.env.PRINT_FIT_ONLY, 'u') : null;
const sheets = onlyPattern ? allSheets.filter((sheet) => onlyPattern.test(sheet.slug)) : allSheets;
assert.ok(sheets.length > 0, 'print-fit filter matches at least one sheet');

const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object', 'production preview listens on a TCP port');
const origin = `http://127.0.0.1:${address.port}`;

function pdfSummary(pdf) {
  const source = pdf.toString('latin1');
  const pageCount = [...source.matchAll(/\/Type\s*\/Page\b/gu)].length;
  const mediaBoxes = [...source.matchAll(/\/MediaBox\s*\[([^\]]+)\]/gu)].map(([, values]) =>
    values.trim().split(/\s+/u).map(Number));
  return { pageCount, mediaBoxes };
}

function assertPdfPaper(pdf, size, label) {
  const expected = size === 'letter' ? [612, 792] : [595, 842];
  assert.equal(pdf.mediaBoxes.length, pdf.pageCount, `${label} ${size} declares every page size`);
  for (const [left, bottom, right, top] of pdf.mediaBoxes) {
    assert.ok(Math.abs(left) < 1 && Math.abs(bottom) < 1 && Math.abs(right - expected[0]) < 1 && Math.abs(top - expected[1]) < 1,
      `${label} ${size} uses the page size (${left}, ${bottom}, ${right}, ${top})`);
  }
}

let browser;
const failures = [];
let checked = 0;
try {
  browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (!/^https?:/u.test(url) || new URL(url).origin === origin) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();

  for (const sheet of sheets) {
    const label = `/printables/${sheet.slug}/`;
    try {
      const response = await page.goto(`${origin}${label}`, { waitUntil: 'networkidle' });
      assert.equal(response?.status(), 200, `${label} responds successfully`);
      const heading = (await page.locator('.page-intro h1').innerText()).trim();
      if (sheet.title) assert.equal(heading, sheet.title, `${label} shows its authored title`);
      const paperSelect = page.getByRole('combobox', { name: 'Paper size' });
      for (const size of ['letter', 'a4']) {
        await paperSelect.selectOption(size);
        await page.emulateMedia({ media: 'print' });
        const pdf = pdfSummary(await page.pdf({ printBackground: true, preferCSSPageSize: true }));
        assert.equal(pdf.pageCount, 1, `${label} ${size} prints to exactly one page (got ${pdf.pageCount})`);
        assertPdfPaper(pdf, size, label);
        await page.emulateMedia({ media: 'screen' });
      }
      checked += 1;
    } catch (error) {
      failures.push(`${label}: ${error.message.split('\n')[0]}`);
      await page.emulateMedia({ media: 'screen' });
    }
  }
} finally {
  if (browser) await browser.close();
  await server.close();
}

if (failures.length) {
  console.error(`print-fit failures (${failures.length} of ${sheets.length}):\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`leaf print-fit test passed: ${checked} sheets print to one US Letter page and one A4 page`);
