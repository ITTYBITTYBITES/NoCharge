import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { teacherPrintables } = await vite.ssrLoadModule('/src/content/teacher-printables.ts');
  const { PrintableClockModel } = await vite.ssrLoadModule('/src/components/PrintableClockModel.tsx');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  const revised = teacherPrintables.filter(e => e.sheetData.vocabulary);
  assert.equal(revised.length, 55);
  for (const entry of revised) {
    assert.match(entry.summary, /Suggested US grades/);
    assert.match(entry.summary, /Prerequisite:/);
    assert.equal(entry.seo.description, entry.summary);
    assert.ok(entry.sheetData.vocabulary.every(v => v.term.length > 2 && v.definition.length > 15));
    assert.ok(entry.sheetData.example || entry.sheetData.clockModel);
  }
  const clocks = revised.filter(e => e.sheetData.clockModel);
  assert.equal(clocks.length, 4);
  for (const entry of clocks) {
    const model = entry.sheetData.clockModel;
    assert.ok(Number.isInteger(model.hour) && model.hour >= 1 && model.hour <= 12);
    assert.ok(Number.isInteger(model.minute) && model.minute >= 0 && model.minute < 60);
    const html = renderToStaticMarkup(createElement(PrintableClockModel, model));
    assert.equal((html.match(/<text /g) || []).length, 12);
    assert.ok(html.includes(`rotate(${model.hour % 12 * 30 + model.minute / 2} 100 100)`), 'hour hand advances with minutes');
    assert.ok(html.includes(`rotate(${model.minute * 6} 100 100)`));
    assert.ok(html.includes(`${model.hour}:${String(model.minute).padStart(2, '0')}`));
    assert.ok(html.includes('role="img"'));
  }
  const { validateContentRegistry } = await vite.ssrLoadModule('/src/content/registry.ts');
  for (const patch of [{ vocabulary: [{ term: '', definition: 'invalid' }] }, { clockModel: { hour: 13, minute: 0, explanation: 'invalid hour' } }, { fractionModel: { numerator: 7, denominator: 3, explanation: 'invalid proper fraction' } }]) {
    const invalid = { ...revised[0], sheetData: { ...revised[0].sheetData, ...patch } };
    assert.ok(validateContentRegistry([invalid]).some(issue => issue.code === 'invalid-content'));
  }
  const fractions = revised.filter(e => e.sheetData.fractionModel);
  assert.ok(fractions.length >= 10);
  for (const entry of fractions) {
    const { numerator, denominator } = entry.sheetData.fractionModel;
    assert.ok(Number.isInteger(numerator) && numerator >= 0 && numerator <= denominator);
    assert.ok(Number.isInteger(denominator) && denominator >= 2 && denominator <= 12);
  }
  const passages = revised.filter(e => e.leafId === 'E07');
  assert.equal(passages.length, 20);
  assert.equal(new Set(passages.map(e => e.sheetData.example)).size, 20);
  assert.ok(passages.every(e => e.summary.includes('not a measured reading level')));
  console.log('Instructional printable checks passed: 55 descriptions/models/vocabularies, 20 distinct reading strategy models and four correctly projected analog/digital clocks.');
} finally { await vite.close(); }
