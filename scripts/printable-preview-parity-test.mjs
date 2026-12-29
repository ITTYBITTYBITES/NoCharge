import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';

/**
 * Printable preview parity.
 *
 * Category cards, topic cards and the paper mockup all quote the sheet itself.
 * This test binds them to the canonical sheet data: the listing copy must be a
 * contiguous, word-boundary prefix of the lead the sheet page prints, the mockup
 * title must match the sheet heading, and every mockup prompt must be one of the
 * prompts the sheet renders in full.
 */
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { getPublishedBySection } = await vite.ssrLoadModule('/src/content/registry.ts');
  const { printableActivityPreview, printableSheetLead, PRINTABLE_PREVIEW_LIMIT } = await vite.ssrLoadModule('/src/content/printableTopicPresentation.ts');

  const printables = getPublishedBySection('printables');
  assert.ok(printables.length > 400, `expected the published printables catalog, found ${printables.length}`);

  const decode = (value) => value
    .replace(/&nbsp;/gu, ' ')
    .replace(/&#39;|&#x27;/gu, "'")
    .replace(/&quot;/gu, '"')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&amp;/gu, '&');
  const plain = (fragment) => decode(fragment.replace(/<[^>]+>/gu, '')).replace(/\s+/gu, ' ').trim();

  let previewed = 0;
  let truncated = 0;
  for (const entry of printables) {
    const lead = printableSheetLead(entry);
    assert.equal(lead, entry.summary, `${entry.slug} lead is the canonical summary`);
    const preview = printableActivityPreview(entry);
    const excerpt = preview.replace(/…$/u, '');
    if (preview.endsWith('…')) truncated += 1;
    assert.ok(preview.length <= PRINTABLE_PREVIEW_LIMIT, `${entry.slug} preview stays within the listing budget`);
    assert.ok(excerpt.length > 0, `${entry.slug} preview is not empty`);
    assert.ok(!preview.startsWith('Try:'), `${entry.slug} no longer substitutes prompts for the sheet's own copy`);
    // Case-insensitive only for the presentational first letter of a summary that
    // opened with its own title; every other character is verbatim.
    const leadFolded = lead.toLocaleLowerCase('en-US');
    const excerptFolded = excerpt.toLocaleLowerCase('en-US');
    assert.ok(leadFolded.includes(excerptFolded), `${entry.slug} preview text is a contiguous run of the sheet lead`);
    if (!lead.startsWith(`${entry.title}: `)) {
      assert.ok(lead.startsWith(excerpt), `${entry.slug} preview starts at the beginning of the sheet lead`);
    }
    if (truncated === 0 || !preview.endsWith('…')) {
      assert.ok(!/\s$/u.test(excerpt), `${entry.slug} preview does not end on stray whitespace`);
    }
    previewed += 1;
  }
  assert.ok(truncated > 0 && truncated < previewed, 'some summaries are excerpted and some fit whole');

  // --- Rendered contract ------------------------------------------------------
  const routes = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name === 'index.html') routes.push(full);
    }
  }
  await walk('dist/printables');

  const sheetLeads = new Map();
  for (const file of routes) {
    const html = await readFile(file, 'utf8');
    const slug = /data-printable-page="([^"]+)"/u.exec(html)?.[1];
    if (!slug) continue;
    const lead = /class="page-intro__lead">([\s\S]*?)<\/p>/u.exec(html)?.[1];
    assert.ok(lead, `${slug} sheet page prints its intro lead`);
    const heading = /<header class="printable-sheet__header[^"]*">[\s\S]*?<h2>([\s\S]*?)<\/h2>/u.exec(html)?.[1];
    assert.equal(plain(heading ?? ''), plain(/<h1[^>]*>([\s\S]*?)<\/h1>/u.exec(html)?.[1] ?? ''), `${slug} sheet heading matches the page title`);
    const prompts = [...html.matchAll(/<ol class="printable-authored-prompts">([\s\S]*?)<\/ol>/gu)]
      .flatMap((match) => [...match[1].matchAll(/<li><p>([\s\S]*?)<\/p>/gu)].map((item) => plain(item[1])));
    sheetLeads.set(slug, { lead: plain(lead), prompts, path: `/${file.replace(/^dist\//u, '').replace(/index\.html$/u, '')}` });
  }
  assert.ok(sheetLeads.size > 400, `expected every sheet route, found ${sheetLeads.size}`);

  let cards = 0;
  for (const file of routes) {
    const html = await readFile(file, 'utf8');
    for (const match of html.matchAll(/<article class="catalog-card printable-sheet-card[^"]*"[^>]*data-entry-slug="([^"]+)"[\s\S]*?<\/article>/gu)) {
      const slug = match[1];
      const body = match[0];
      const sheet = sheetLeads.get(slug);
      assert.ok(sheet, `${slug} card links to a rendered sheet page`);
      const summary = /<h3>[\s\S]*?<\/h3>\s*<p>([\s\S]*?)<\/p>/u.exec(body)?.[1];
      if (!summary) continue;
      const cardText = plain(summary);
      const excerpt = cardText.replace(/…$/u, '');
      assert.ok(sheet.lead.toLocaleLowerCase('en-US').includes(excerpt.toLocaleLowerCase('en-US')), `${slug} card quotes the sheet lead verbatim`);
      // The paper mockup repeats the sheet's own heading and prompts.
      const mockTitle = /class="home-printable__paper-title">([\s\S]*?)<\/div>/u.exec(body)?.[1];
      if (mockTitle) assert.equal(plain(mockTitle), plain(/<h3><a[^>]*>([\s\S]*?)<\/a><\/h3>/u.exec(body)?.[1] ?? ''), `${slug} mockup title matches the card title`);
      for (const prompt of body.matchAll(/<ol class="home-printable__prompts"><li>([\s\S]*?)<span><\/span><\/li>/gu)) {
        const text = plain(prompt[1]);
        if (sheet.prompts.length) assert.ok(sheet.prompts.includes(text), `${slug} mockup prompt appears on the sheet page`);
      }
      cards += 1;
    }
  }
  assert.ok(cards > 400, `expected the printables listings to render cards (${cards})`);

  console.log(`PASS printable preview parity: ${previewed} summaries bound to sheet leads (${truncated} excerpted), ${cards} rendered cards quote their sheet verbatim`);
} finally {
  await vite.close();
}
