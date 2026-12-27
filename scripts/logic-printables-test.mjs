import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const data = JSON.parse(readFileSync('src/content/logic-grid-puzzles.json', 'utf8'));
const plan = JSON.parse(readFileSync('docs/printables/production-plan.json', 'utf8'));
const permutations = values => values.length ? values.flatMap((v, i) => permutations(values.filter((_, j) => j !== i)).map(rest => [v, ...rest])) : [[]];
// Independent exhaustive model: assignments are complete labeled triples, not index-position constraints.
function candidates(puzzle) {
  const [people, objects, places] = puzzle.groups;
  return permutations(objects).flatMap(items => permutations(places).map(locations => people.map((person, i) => [person, items[i], locations[i]])));
}
function accepts(rows, p, [g, i, h, j, paired]) {
  return rows.some(row => row[g] === p.groups[g][i] && row[h] === p.groups[h][j]) === paired;
}
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { logicPrintables } = await vite.ssrLoadModule('/src/content/logic-printables.ts');
  const { validateContentRegistry } = await vite.ssrLoadModule('/src/content/registry.ts');
  const { getAvailablePrintableTopics, getPublishedPrintableTopics } = await vite.ssrLoadModule('/src/content/printableTopics.ts');
  const site = await vite.ssrLoadModule('/src/site.ts');
  assert.equal(data.length, 20);
  assert.equal(logicPrintables.length, 20);
  assert.equal(new Set(data.map(p => p.slug)).size, 20);
  for (const p of data) {
    assert.equal(p.groups.length, 3);
    assert.equal(new Set(p.groups.flat()).size, p.groups.flat().length);
    const all = candidates(p);
    assert.equal(all.length, p.groups[0].length === 3 ? 36 : p.groups[0].length === 4 ? 576 : 14400);
    for (const [g, i, h, j, paired] of p.clues) {
      assert.ok(Number.isInteger(g) && g >= 0 && g < 3);
      assert.ok(Number.isInteger(h) && h > g && h < 3);
      assert.ok(Number.isInteger(i) && i >= 0 && i < p.groups[g].length);
      assert.ok(Number.isInteger(j) && j >= 0 && j < p.groups[h].length);
      assert.equal(typeof paired, 'boolean');
    }
    const solutions = all.filter(rows => p.clues.every(clue => accepts(rows, p, clue)));
    assert.equal(solutions.length, 1, `${p.slug}: exactly one complete assignment`);
    assert.deepEqual(p.solution, solutions[0], `${p.slug}: printed key matches independently solved result`);
    // Every clue is necessary, rather than padding the sheet with redundant exclusions.
    for (let i = 0; i < p.clues.length; i++) assert.ok(all.filter(rows => p.clues.every((clue, j) => j === i || accepts(rows, p, clue))).length > 1);
    const entry = logicPrintables.find(entry => entry.slug === p.slug);
    assert.equal(entry.leafId, 'P04');
    assert.deepEqual(entry.sheetData.logicGroups, p.groups.map((members, i) => ({ label: p.labels[i], members })));
    assert.deepEqual(entry.sheetData.prompts, p.clues.map(([g, i, h, j, paired]) => `“${p.groups[g][i]}” is ${paired ? '' : 'not '}paired with “${p.groups[h][j]}”.`));
    assert.deepEqual(entry.sheetData.answers, solutions[0].map(row => row.map((v, i) => `${p.labels[i]}: ${v}`).join(' · ')));
    assert.ok(plan.categories.find(c => c.id === 'P04').activities.some(a => a.slug === p.slug && a.status === 'implemented'));
    const path = `/printables/${p.slug}/`;
    const html = readFileSync(`dist${path}index.html`, 'utf8');
    assert.ok(html.includes(`https://nocharge.net${path}`));
    assert.equal((html.match(/class="printable-logic-matrix"/gu) || []).length, 3);
    assert.ok(html.includes('scope="row"') && html.includes('scope="col"'));
    assert.ok(html.includes('hidden="" class="printable-answer-key"'));
    assert.equal(site.getPageSEO(path).robots, 'index,follow');
  }
  assert.ok((getAvailablePrintableTopics().find(t => t.id === 'P04')?.entries.length ?? 0) >= (plan.categories.find(category => category.id === 'P04')?.targetActivities ?? 20), 'the logic hub meets its slot minimum');
  const publishedTopics = getPublishedPrintableTopics();
  assert.ok(publishedTopics.length > 0, 'the published topic directory is non-empty');
  assert.equal(publishedTopics.length, plan.categories.length, 'all populated planned topic hubs are routed');
  assert.equal(site.getPageSEO('/printables/topics/logic-grids/').robots, 'index,follow');
  for (const groups of [[], [{label: 'Only one', members:['A','B','C']}], data[0].groups.map(members => ({label:'Duplicate',members})), data[0].groups.map((members,i) => ({label:String(i), members:i ? members : ['A','A','B']}))]) {
    const bad = { ...logicPrintables[0], sheetData: { ...logicPrintables[0].sheetData, logicGroups: groups } };
    assert.ok(validateContentRegistry([bad]).some(issue => issue.message.includes('logic grids require')));
  }
  console.log('Logic printables: 20 unique-solution instances, all clues necessary, exact printed clues/keys, semantic matrices, SSR/SEO, partial-topic and malformed-data gates passed.');
} finally { await vite.close(); }
