// Independent checks for Prompt 8 (Words & Language batch 2: W02 Crosswords,
// W06 Vocabulary Builders, W07 Creative Writing Prompts, W10 Reading
// Response Organizers). Crossword placements are recomputed from the stored
// grids alone: slots and numbering are derived from the black/white pattern,
// every clue answer is spelled out of the stored solution, and every white
// cell must be covered by at least one slot. The live registry must then
// agree: twenty live sheets per leaf and matching titles, activities and
// answer-key flags.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const batchFile = JSON.parse(readFileSync(new URL('../src/content/prompt8-words-language-batch.json', import.meta.url), 'utf8'));
const batch = batchFile.sheets;
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
assert.equal(batch.length, 69, 'Prompt 8 batch holds 69 sheets');

const planCategory = (leaf) => plan.categories.find(c => c.id === leaf);
const FIRST_NEW_SLOT = { W02: 3, W06: 3, W07: 3, W10: 6 };
const planSlots = (leaf) => planCategory(leaf).activities
  .filter(a => Number(a.id.split('-')[1]) >= FIRST_NEW_SLOT[leaf]);
for (const [leaf, count] of [['W02', 18], ['W06', 18], ['W07', 18], ['W10', 15]]) {
  const mine = batch.filter(r => r.leafId === leaf);
  assert.equal(mine.length, count, `${leaf}: batch count`);
  assert.deepEqual(mine.map(r => r.slug).sort(), planSlots(leaf).map(a => a.slug).sort(), `${leaf}: batch slugs match plan slots`);
  for (const record of mine) {
    const slot = planCategory(leaf).activities.find(a => a.id === record.slotId);
    assert.equal(slot.title, record.title, `${record.slotId} keeps its plan title`);
    assert.equal(slot.status, 'implemented', `${record.slotId} is marked implemented in the plan`);
  }
}

// ---------------- Authored-content floors ----------------
const seenSummaries = new Set();
for (const sheet of batch) {
  assert.ok(sheet.summary.length >= 60, `${sheet.slug} summary length`);
  assert.ok(!seenSummaries.has(sheet.summary), `${sheet.slug} summary is unique`);
  seenSummaries.add(sheet.summary);
  assert.ok(sheet.instructions.length >= 80, `${sheet.slug} instructions length`);
  assert.ok(sheet.prompts.length >= 2 && sheet.prompts.length <= 10, `${sheet.slug} prompt count`);
  assert.equal(new Set(sheet.prompts).size, sheet.prompts.length, `${sheet.slug} prompts are unique`);
  for (const prompt of sheet.prompts) {
    assert.ok(prompt.length >= 10 && prompt.length <= 320, `${sheet.slug} prompt length (${prompt.length}): ${prompt.slice(0, 40)}`);
    assert.ok(prompt.toLowerCase() !== sheet.title.toLowerCase(), `${sheet.slug} prompt is not a title echo`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(prompt), `${sheet.slug} has no filler prompt`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(sheet.instructions), `${sheet.slug} instructions have no filler`);
  }
}

// ---------------- Form activity shape (W07, W10) ----------------
function checkForm(sheet) {
  const a = sheet.activity;
  assert.ok(Array.isArray(a.sections) && a.sections.length >= 1 && a.sections.length <= 4, `${sheet.slug} form sections`);
  for (const section of a.sections) {
    assert.ok(section.heading?.length >= 4, `${sheet.slug} section heading`);
    assert.ok(section.columns.length >= 1 && section.columns.length <= 7, `${sheet.slug} columns`);
    assert.ok(section.rows >= 1 && section.rows <= 10, `${sheet.slug} rows`);
    if (section.labels) assert.equal(section.labels.length, section.rows, `${sheet.slug} labels match rows`);
  }
}

// ---------------- W02 crosswords: recompute slots, numbering, answers ----------------
function checkCrossword(sheet) {
  const a = sheet.activity;
  assert.equal(a.type, 'crossword', `${sheet.slug} is a crossword activity`);
  const grid = a.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  for (const line of grid) assert.equal(line.length, cols, `${sheet.slug} grid rows share one width`);
  const isWhite = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c] !== '#';

  // Derive slots and standard numbering purely from the pattern.
  const derived = [];
  const covered = new Set();
  let nextNumber = 1;
  const numberAt = new Map();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!isWhite(r, c)) continue;
      const startsAcross = !isWhite(r, c - 1) && isWhite(r, c + 1);
      const startsDown = !isWhite(r - 1, c) && isWhite(r + 1, c);
      if (!startsAcross && !startsDown) continue;
      const number = nextNumber;
      nextNumber += 1;
      numberAt.set(`${r},${c}`, number);
      for (const direction of ['Across', 'Down']) {
        if (direction === 'Across' && !startsAcross) continue;
        if (direction === 'Down' && !startsDown) continue;
        const cells = [];
        let rr = r;
        let cc = c;
        do {
          cells.push([rr, cc]);
          if (direction === 'Across') cc += 1; else rr += 1;
        } while (isWhite(rr, cc));
        derived.push({ number, direction, row: r, column: c, length: cells.length, cells });
        for (const [cr, cc2] of cells) covered.add(`${cr},${cc2}`);
      }
    }
  }
  assert.ok(derived.length >= 3, `${sheet.slug} crossword has at least three clued slots`);
  for (const slot of derived) {
    assert.ok(slot.number >= 1 && slot.number <= 30, `${sheet.slug} clue number ${slot.number} within 1..30`);
    assert.ok(slot.length >= 2, `${sheet.slug} slot at ${slot.row},${slot.column} has length >= 2`);
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (isWhite(r, c)) assert.ok(covered.has(`${r},${c}`), `${sheet.slug} white cell ${r},${c} is covered by a slot`);
    }
  }

  // Stored clues must match the derived slots exactly (number, direction, start).
  const clueKey = (x) => `${x.number}|${x.direction}|${x.row},${x.column}`;
  assert.equal(a.clues.length, derived.length, `${sheet.slug} clue count matches derived slots`);
  assert.deepEqual(a.clues.map(clueKey).sort(), derived.map(clueKey).sort(), `${sheet.slug} clues match derived numbering`);
  const derivedByKey = new Map(derived.map(s => [clueKey(s), s]));

  // Stored solution must spell every clue answer and agree with the pattern.
  const solution = sheet.verification.solution;
  assert.equal(sheet.verification.kind, 'crossword', `${sheet.slug} verification kind`);
  assert.equal(solution.length, rows, `${sheet.slug} solution row count`);
  for (let r = 0; r < rows; r += 1) {
    assert.equal(solution[r].length, cols, `${sheet.slug} solution width at row ${r}`);
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === '#') assert.equal(solution[r][c], '#', `${sheet.slug} black cell ${r},${c} stays black`);
      else assert.match(solution[r][c], /^[A-Z]$/, `${sheet.slug} white cell ${r},${c} holds a letter`);
    }
  }
  for (const clue of a.clues) {
    const slot = derivedByKey.get(clueKey(clue));
    assert.equal(clue.answer.length, slot.length, `${sheet.slug} ${clue.number} ${clue.direction} answer length`);
    const spelled = slot.cells.map(([r, c]) => solution[r][c]).join('');
    assert.equal(spelled, clue.answer, `${sheet.slug} ${clue.number} ${clue.direction} solution spells ${clue.answer}`);
    assert.ok(clue.text.length >= 8, `${sheet.slug} clue text is substantive`);
  }
  const expectedAnswers = [...a.clues]
    .sort((x, y) => (x.direction === y.direction ? x.number - y.number : x.direction === 'Across' ? -1 : 1))
    .map(clue => `${clue.number} ${clue.direction}: ${clue.answer}`);
  assert.deepEqual(sheet.answers, expectedAnswers, `${sheet.slug} answer list matches clues in print order`);
}
for (const sheet of batch.filter(r => r.leafId === 'W02')) checkCrossword(sheet);

// ---------------- W06 vocabulary builders: review-guide shape ----------------
for (const sheet of batch.filter(r => r.leafId === 'W06')) {
  assert.equal(sheet.activity, undefined, `${sheet.slug} mirrors W06-01/02 with no form activity`);
  assert.ok(Array.isArray(sheet.answers), `${sheet.slug} carries a review guide`);
  assert.equal(sheet.answers.length, sheet.prompts.length, `${sheet.slug} answers parallel prompts`);
  for (const answer of sheet.answers) {
    assert.ok(answer.length >= 30, `${sheet.slug} guide answer is substantive`);
  }
}

// ---------------- W07/W10 open-response shape ----------------
for (const sheet of batch.filter(r => r.leafId === 'W07' || r.leafId === 'W10')) {
  assert.equal(sheet.activity?.type, 'form', `${sheet.slug} uses a form activity`);
  checkForm(sheet);
  assert.equal(sheet.answers, undefined, `${sheet.slug} carries no fixed answer key`);
  assert.equal(sheet.verification?.kind, 'open-response', `${sheet.slug} verification kind`);
}

// ---------------- Registry agreement (via Vite SSR) ----------------
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ configFile: path.join(rootDir, 'vite.config.ts'), root: rootDir, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
try {
  const registry = await server.ssrLoadModule('/src/content/registry.ts');
  const issues = registry.validateContentRegistry(registry.contentRegistry);
  assert.deepEqual(issues, [], `registry reports no issues for the new batch: ${JSON.stringify(issues.slice(0, 3))}`);
  const published = registry.getPublishedEntries().filter(e => e.kind === 'printable');
  const taxonomy = await server.ssrLoadModule('/src/content/printableTaxonomy.ts');
  const leafOf = (e) => e.leafId ?? taxonomy.getProposedPrintableLeaf(e.slug)?.id;
  for (const leaf of ['W02', 'W06', 'W07', 'W10']) {
    assert.equal(published.filter(e => leafOf(e) === leaf).length, 20, `${leaf} has twenty live sheets in the registry`);
  }
  const bySlug = new Map(published.map(e => [e.slug, e]));
  for (const record of batch) {
    const entry = bySlug.get(record.slug);
    assert.ok(entry, `${record.slug} is published in the registry`);
    assert.equal(entry.title, record.title, `${record.slug} registry title agrees`);
    assert.equal(entry.leafId, record.leafId, `${record.slug} registry leaf agrees`);
    assert.equal(entry.category, 'Words & Language', `${record.slug} registry category agrees`);
    if (record.activity) {
      assert.deepEqual(JSON.parse(JSON.stringify(entry.sheetData.activity)), JSON.parse(JSON.stringify(record.activity)), `${record.slug} registry activity agrees with the batch`);
    } else {
      assert.equal(entry.sheetData.activity, undefined, `${record.slug} registry carries no activity, matching the batch`);
    }
    assert.equal(entry.answerKeyAvailable, Boolean(record.answers?.length), `${record.slug} answer-key flag agrees`);
    assert.equal(entry.sheetData.difficulty, undefined, `${record.slug} declares no difficulty tier (tiers derive from sudoku grids only)`);
    if (record.leafId === 'W10') assert.equal(entry.sheetType, 'reading-log', `${record.slug} is a reading-log sheet`);
  }
} finally {
  await server.close();
}

console.log(`Prompt 8 words & language batch test passed: ${batch.length} sheets, crossword slots/numbering/solutions recomputed from stored grids, vocabulary guides parallel to prompts, registry agreement at twenty live sheets per leaf.`);
