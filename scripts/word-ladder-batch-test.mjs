import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const records = JSON.parse(readFileSync('src/content/word-ladder-batch.json', 'utf8'));
const plan = JSON.parse(readFileSync('docs/printables/production-plan.json', 'utf8'));
const server = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { wordLadderBatch } = await server.ssrLoadModule('/src/content/word-ladder-batch.ts');
  assert.equal(records.length, 10); assert.equal(new Set(records.map(r => r.slug)).size, 10);
  for (const record of records) {
    assert.ok(record.chain.length >= 3 && record.chain.length <= 6);
    assert.equal(record.clues.length, record.chain.length);
    assert.equal(record.changedPositions.length, record.chain.length - 1);
    assert.ok(record.chain.every(w => /^[A-Z]+$/u.test(w) && w.length === record.chain[0].length));
    assert.equal(new Set(record.chain).size, record.chain.length);
    for (let i = 1; i < record.chain.length; i++) {
      const changes = [...record.chain[i]].flatMap((ch, j) => ch === record.chain[i - 1][j] ? [] : [j + 1]);
      assert.deepEqual(changes, [record.changedPositions[i - 1]], record.slug);
    }
    const vowel = ch => 'AEIOU'.includes(ch);
    const restricted = record.slotId === 'W03-04' || record.slotId === 'W03-05' ? record.changedPositions.map((_, i) => i) : ['W03-11', 'W03-12'].includes(record.slotId) ? [0] : [];
    for (const i of restricted) {
      const pos = record.changedPositions[i] - 1;
      const expectedVowel = ['W03-04', 'W03-11'].includes(record.slotId);
      assert.equal(vowel(record.chain[i][pos]), expectedVowel);
      assert.equal(vowel(record.chain[i + 1][pos]), expectedVowel);
    }
    const expectedSteps = { 'W03-03': 4, 'W03-07': 2, 'W03-08': 3, 'W03-09': 4, 'W03-10': 5 };
    if (expectedSteps[record.slotId]) assert.equal(record.chain.length - 1, expectedSteps[record.slotId]);
    const item = wordLadderBatch.find(entry => entry.slug === record.slug);
    assert.equal(item.leafId, 'W03'); assert.deepEqual(item.sheetData.prompts, record.clues);
    assert.deepEqual(item.sheetData.answers, [record.chain.join(' → '), `Changed positions (count from the left): ${record.changedPositions.join(', ')}`]);
    assert.equal(item.sheetData.activity.sections[0].rows, record.chain.length);
    assert.ok(plan.categories.find(c => c.id === 'W03').activities.some(a => a.slug === record.slug && a.status === 'implemented'));
    const html = readFileSync(`dist/printables/${record.slug}/index.html`, 'utf8');
    assert.ok(html.includes(`https://nocharge.net/printables/${record.slug}/`) && html.includes('printable-answer-key'));
  }
  console.log('Word ladders: ten chains, one-letter changes, positions, clues, keys and static routes verified.');
} finally { await server.close(); }
