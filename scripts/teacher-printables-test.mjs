import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { teacherPrintables } = await vite.ssrLoadModule('/src/content/teacher-printables.ts');
  const { getPublishedPrintableTopics, getPrintableTopicPath } = await vite.ssrLoadModule('/src/content/printableTopics.ts');
  const { validateContentRegistry } = await vite.ssrLoadModule('/src/content/registry.ts');
  const { pageRouteIdForPath } = await vite.ssrLoadModule('/src/App.tsx');
  const site = await vite.ssrLoadModule('/src/site.ts');
  assert.equal(teacherPrintables.length, 191);
  assert.equal(new Set(teacherPrintables.map(e => JSON.stringify(e.sheetData.prompts))).size, 191);
  assert.equal(new Set(teacherPrintables.map(e => e.title)).size, 191);
  const topics = getPublishedPrintableTopics().filter(topic => topic.teacherFocused);
  assert.equal(topics.length, 10);
  assert.ok(topics.reduce((sum, t) => sum + t.entries.length, 0) >= 200, 'teacher hubs hold at least their 200 planned sheets');
  for (const topic of topics) {
    assert.ok(topic.entries.length >= 20, `${topic.slug} holds at least its twenty planned sheets`);
    assert.equal(topic.teacherFocused, true);
    const path = getPrintableTopicPath(topic.slug);
    assert.equal(pageRouteIdForPath(path), 'printablesTopic');
    assert.equal(site.getPageSEO(path).robots, 'index,follow');
    const html = readFileSync(`dist${path}index.html`, 'utf8');
    assert.ok(html.includes(`data-printable-topic="${topic.slug}"`));
    for (const e of topic.entries) assert.ok(html.includes(`/printables/${e.slug}/`));
  }
  assert.equal(site.getPageSEO('/printables/topics/kakuro/').robots, 'index,follow');
  for (const entry of teacherPrintables) {
    assert.equal(entry.sheetData.prompts.length, 4);
    assert.equal(entry.sheetData.answers?.length ?? 0, entry.answerKeyAvailable ? 4 : 0);
    assert.ok(entry.sheetData.responseLines >= 2);
    const html = readFileSync(`dist/printables/${entry.slug}/index.html`, 'utf8');
    assert.ok(html.includes('printable-worksheet'));
    assert.ok(html.includes(`https://nocharge.net/printables/${entry.slug}/`));
    if (entry.leafId === 'E07') assert.ok(entry.sheetData.passage.length > (entry.slug.includes('poem') ? 100 : 180));
  }
  assert.equal(new Set(teacherPrintables.filter(e => e.leafId === 'E07').map(e => e.sheetData.passage)).size, 20);
  for (const check of JSON.parse(readFileSync('scripts/fixtures/printables/arithmetic-checks.json'))) {
    const computed = check.operation === '+' ? check.a + check.b : check.operation === '−' ? check.a - check.b : check.a * check.b;
    const entry = teacherPrintables.find(e => e.slug === check.slug);
    assert.equal(String(computed), entry.sheetData.answers[check.index]);
    assert.equal(computed, check.expected);
  }
  // Independent rational arithmetic for explicit fraction-expression questions.
  const parse = s => { const [n, d = '1'] = s.split('/'); return Number(n) / Number(d); };
  let fractionChecks = 0;
  for (const entry of teacherPrintables.filter(e => e.leafId === 'E03')) {
    entry.sheetData.prompts.forEach((prompt, i) => {
      const match = prompt.match(/^(\d+(?:\/\d+)?) ([+−×÷]) (\d+(?:\/\d+)?)$/u);
      if (!match) return;
      const a = parse(match[1]), b = parse(match[3]);
      const result = match[2] === '+' ? a + b : match[2] === '−' ? a - b : match[2] === '×' ? a * b : a / b;
      const answer = entry.sheetData.answers[i].match(/^\d+(?:\/\d+)?/u)[0];
      assert.ok(Math.abs(parse(answer) - result) < 1e-10, `${entry.slug}: ${prompt}`);
      fractionChecks++;
    });
  }
  assert.ok(fractionChecks >= 15);
  const invalid = { ...teacherPrintables[0], sheetData: undefined };
  assert.ok(validateContentRegistry([invalid]).some(issue => issue.code === 'invalid-content'));
  const invalidLines = { ...teacherPrintables[0], sheetData: { ...teacherPrintables[0].sheetData, responseLines: 99 } };
  assert.ok(validateContentRegistry([invalidLines]).some(issue => issue.code === 'invalid-content'));
  console.log(`Teacher batch passed: 191 distinct authored sheets, 200 activities in 10 hubs, 20 original passages, arithmetic and ${fractionChecks} fraction checks, SSR/SEO, and invalid-data gates.`);
} finally { await vite.close(); }
