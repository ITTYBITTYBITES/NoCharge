import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
const loader = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
let entries, topics;
try {
  entries = (await loader.ssrLoadModule('/src/content/teacher-printables.ts')).teacherPrintables;
  topics = (await loader.ssrLoadModule('/src/content/printableTopics.ts')).getPublishedPrintableTopics().filter(topic => topic.teacherFocused);
} finally { await loader.close(); }
const server = await preview({ preview: { host: '0.0.0.0', port: 4189, strictPort: true } });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 320, height: 800 } });
const errors = [];
await context.route('**/*', route => {
  const url = new URL(route.request().url());
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1' ? route.continue() : route.abort();
});
const page = await context.newPage();
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.print = () => { window.__printRequests = (window.__printRequests || 0) + 1; }; });
await mkdir('.nocharge-review/teacher-batch', { recursive: true });
let pdfCount = 0;
try {
  for (const topic of topics) {
    await page.goto(`http://localhost:4189/printables/topics/${topic.slug}/`);
    await page.getByRole('heading', { name: topic.name, exact: true }).waitFor();
    await page.getByRole('status').filter({ hasText: 'Showing 1–12 of 20 sheets' }).waitFor();
    assert.equal(await page.locator('.catalog-grid > *').count(), 12);
  }
  for (const [index, entry] of entries.entries()) {
    await page.goto(`http://localhost:4189/printables/${entry.slug}/`);
    await page.locator('[data-printable-sheet]').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${entry.slug}: narrow overflow`);
    assert.equal(await page.locator('.printable-authored-prompts > li').count(), 4);
    if (entry.answerKeyAvailable) {
      await page.getByRole('button', { name: 'Show answer key', exact: true }).click();
      assert.ok(await page.locator('#printable-answer-key').isVisible());
      assert.equal(await page.locator('#printable-answer-key li').count(), 4);
    } else assert.equal(await page.locator('#printable-answer-key').count(), 0);
    await page.getByRole('button', { name: 'Print or save as PDF', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__printRequests), 1);
    for (const size of ['letter', 'a4']) {
      await page.getByLabel('Paper size', { exact: true }).selectOption(size);
      assert.equal(await page.locator('[data-printable-sheet]').getAttribute('data-paper-size'), size);
      await page.emulateMedia({ media: 'print' });
      assert.ok(await page.locator('.printable-page-tools').isHidden());
      const pdf = await page.pdf({ preferCSSPageSize: true });
      assert.ok(pdf.length > 5000, `${entry.slug}: ${size} nonempty PDF`);
      const source = pdf.toString('latin1');
      const pages = [...source.matchAll(/\/Type\s*\/Page\b/gu)].length;
      assert.ok(pages >= 1 && pages <= 3, `${entry.slug}: sensible page count (${pages})`);
      const boxes = [...source.matchAll(/\/MediaBox\s*\[([^\]]+)\]/gu)];
      assert.ok(boxes.length > 0);
      for (const box of boxes) {
        const [, , width, height] = box[1].trim().split(/\s+/u).map(Number);
        assert.ok(Math.abs(width - (size === 'letter' ? 612 : 595)) < 2);
        assert.ok(Math.abs(height - (size === 'letter' ? 792 : 842)) < 2);
      }
      pdfCount++;
      if (index === 0 || entry.slug === 'the-missing-library-book-reading-questions' || entry.slug === 'learning-goal-exit-ticket') {
        await writeFile(`.nocharge-review/teacher-batch/${entry.slug}-${size}.pdf`, pdf);
      }
      await page.emulateMedia({ media: 'screen' });
    }
    if (index % 20 === 0) console.log(`Checked ${index + 1}/${entries.length}: ${entry.slug}`);
  }
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ['E01', 'E07', 'E10']) {
      const entry = entries.find(e => e.leafId === id);
      await page.goto(`http://localhost:4189/printables/${entry.slug}/`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
      await page.screenshot({ path: `.nocharge-review/teacher-batch/${id}-${width}.png`, fullPage: true });
    }
  }
  assert.deepEqual(errors, []);
  console.log(`Teacher browser checks passed: ${topics.length} hubs, ${entries.length} worksheets at 320px, ${pdfCount} Letter/A4 PDFs, tablet/desktop samples and no page errors.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
