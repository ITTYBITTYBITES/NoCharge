// Independent checks for the generated T01 Dots & Boxes and T02 Tic-Tac-Toe & Alignment batches.
// The tic-tac-toe answers come from a plain recursive search with no memo, and the dots answers come from a
// separate edge-key implementation, so neither shares code with scripts/lib/*.mjs used by the generator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dots = JSON.parse(readFileSync(new URL('../src/content/dots-boxes-batch.json', import.meta.url), 'utf8'));
const ttt = JSON.parse(readFileSync(new URL('../src/content/tic-tac-toe-batch.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));

const SEED_DOTS = 'dots-and-boxes-pass-and-play';
const SEED_TTT = 'ultimate-tic-tac-toe-board';

// ---------- counts, slugs, and plan agreement ----------
assert.equal(dots.length, 20, 'T01 needs 20 live Dots & Boxes sheets');
assert.equal(ttt.length, 20, 'T02 needs 20 live Tic-Tac-Toe sheets');
assert.ok(dots.some(r => r.slug === SEED_DOTS), 'T01 seed slug must stay live');
assert.ok(ttt.some(r => r.slug === SEED_TTT), 'T02 seed slug must stay live');
for (const [leaf, records] of [['T01', dots], ['T02', ttt]]) {
  const planned = plan.categories.find(c => c.id === leaf).activities.map(a => a.slug);
  assert.deepEqual(records.map(r => r.slug), planned, `${leaf} slugs must match the production plan in order`);
  assert.equal(new Set(records.map(r => r.slug)).size, records.length, `${leaf} slugs must be unique`);
  assert.equal(new Set(records.map(r => r.slotId)).size, records.length, `${leaf} slot ids must be unique`);
}

// ---------- prompt and copy quality ----------
for (const record of [...dots, ...ttt]) {
  assert.ok(record.instructions.trim().length > 40, `${record.slug}: instructions are too short`);
  assert.ok(record.prompts.length >= 3, `${record.slug}: needs at least three concrete prompts`);
  assert.ok(record.summary.trim().length > 40, `${record.slug}: summary is too short`);
  for (const prompt of record.prompts) {
    assert.notEqual(prompt.trim(), record.title, `${record.slug}: a prompt echoes the title`);
    assert.ok(!/write your idea here/i.test(prompt), `${record.slug}: filler prompt`);
  }
}

// ---------- Dots & Boxes geometry and answers, recomputed from the masks ----------
function edgesFor(mask) {
  const rows = mask.length, columns = mask[0].length;
  const box = (r, c) => r >= 0 && c >= 0 && r < rows && c < columns && mask[r][c] === '#';
  const edges = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) if (box(r - 1, c) || box(r, c)) edges.push(`h${r},${c}`);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= columns; c++) if (box(r, c - 1) || box(r, c)) edges.push(`v${r},${c}`);
  const boxes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) if (box(r, c)) boxes.push({ r, c, sides: [`h${r},${c}`, `h${r + 1},${c}`, `v${r},${c}`, `v${r},${c + 1}`] });
  return { edges, boxes };
}
const keyOf = e => `${e.orientation}${e.row},${e.column}`;

for (const record of dots) {
  const { mask, drawn, candidates, tracker } = record.activity;
  const { edges, boxes } = edgesFor(mask);
  assert.ok(mask.every(row => row.length === mask[0].length && /^[#.]+$/.test(row)), `${record.slug}: ragged mask`);
  const drawnSet = new Set(drawn.map(keyOf));
  for (const key of drawnSet) assert.ok(edges.includes(key), `${record.slug}: drawn line ${key} is off the board`);
  assert.equal(drawnSet.size, drawn.length, `${record.slug}: a line is drawn twice`);
  const sides = b => b.sides.filter(k => drawnSet.has(k)).length;
  assert.ok(boxes.every(b => sides(b) < 4), `${record.slug}: a box starts closed`);
  const claimable = boxes.filter(b => sides(b) === 3);
  const safe = key => !drawnSet.has(key) && boxes.filter(b => b.sides.includes(key)).every(b => sides(b) <= 1);
  const safeCount = edges.filter(k => !drawnSet.has(k) && safe(k)).length;
  if (record.slotId === 'T01-16') {
    assert.equal(claimable.length >= 2, true, 'chain recognition needs at least two claimable boxes');
    assert.equal(record.answers[0], `Boxes with three sides: ${claimable.map(b => `row ${b.r + 1}, column ${b.c + 1}`).join('; ')}. Claim each by drawing its fourth side.`);
    assert.equal(record.answers[1], `Safe moves (no box gets a third side): ${safeCount}.`);
  }
  if (record.slotId === 'T01-17') {
    assert.ok(candidates && candidates.length >= 2, 'comparison needs labelled candidates');
    const labels = candidates.map(c => c.label).join('');
    assert.equal(labels, 'ABCD'.slice(0, candidates.length), 'candidate labels must run A, B, C, D');
    const safeFlags = candidates.map(c => safe(keyOf(c.edge)));
    assert.ok(safeFlags.includes(true) && safeFlags.includes(false), 'candidates must mix safe and unsafe lines');
    candidates.forEach((c, i) => assert.ok(record.answers[i].startsWith(`${c.label}: ${safeFlags[i] ? 'safe' : 'gives a box away'}`), `${record.slug}: answer ${c.label} disagrees with the rules`));
  }
  if (record.slotId === 'T01-18') {
    assert.equal(safeCount, 0, 'endgame position must have no safe line');
    assert.equal(claimable.length, 0, 'endgame position must not start with claimable boxes');
    assert.ok(record.answers[0].startsWith('Safe moves: 0.'), 'endgame answer must report zero safe moves');
  }
  if (record.answerKeyAvailable) assert.ok(record.answers && record.answers.length >= 1, `${record.slug}: answer key missing`);
  assert.ok(['score-rounds', 'match-of-three', 'team-par', 'explain', 'design', 'none'].includes(tracker), `${record.slug}: unknown tracker`);
}

// Every dots sheet must be a distinct board so the set is not a copy of one layout.
assert.ok(new Set(dots.map(r => JSON.stringify(r.activity.mask))).size >= 12, 'T01 needs at least 12 distinct board shapes');
const variants = new Set(dots.map(r => r.activity.variant));
for (const v of ['classic', 'chain-bonus', 'team']) assert.ok(variants.has(v), `T01 must include the ${v} house rule`);
const sizes = new Set(dots.map(r => `${r.activity.mask.length}x${r.activity.mask[0].length}`));
for (const size of ['3x3', '4x4', '5x5', '6x6']) assert.ok(sizes.has(size), `T01 must include a ${size} board`);

// ---------- Tic-tac-toe: independent exhaustive search ----------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function won(b, p) { return LINES.some(l => l.every(i => b[i] === p)); }
function outcome(b, toMove) { // from the mover's point of view: 1 win, 0 draw, -1 loss
  if (won(b, toMove)) return 1;
  const other = toMove === 'X' ? 'O' : 'X';
  if (won(b, other)) return -1;
  const moves = [...b].map((c, i) => (c === '.' ? i : -1)).filter(i => i >= 0);
  if (!moves.length) return 0;
  let best = -2;
  for (const i of moves) best = Math.max(best, -outcome(b.slice(0, i) + toMove + b.slice(i + 1), other));
  return best;
}
function bestCells(b, toMove) {
  const moves = [...b].map((c, i) => (c === '.' ? i : -1)).filter(i => i >= 0);
  const scored = moves.map(i => [i, -outcome(b.slice(0, i) + toMove + b.slice(i + 1), toMove === 'X' ? 'O' : 'X')]);
  const top = Math.max(...scored.map(([, v]) => v));
  return scored.filter(([, v]) => v === top).map(([i]) => i);
}
const cellWord = i => `row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`;
const flat = board => board.cells.map(r => r).join('');
const other = p => (p === 'X' ? 'O' : 'X');

for (const record of ttt) {
  const { activity } = record;
  assert.ok([3, 4, 5].includes(activity.size), `${record.slug}: size`);
  assert.ok(activity.boards.length >= 1 && activity.boards.length <= 9, `${record.slug}: board count`);
  if (activity.format === 'ultimate') assert.equal(activity.boards.length, 9, `${record.slug}: ultimate needs nine boards`);
  if (activity.format === 'alignment') assert.equal(activity.boards.length, 1, `${record.slug}: alignment is one board`);
  if (activity.misere) assert.ok(record.slug.includes('misere'), `${record.slug}: misère flag without a misère slug`);
  if (activity.format !== 'position') continue;
  assert.equal(activity.size, 3, `${record.slug}: position sheets use 3×3`);
  activity.boards.forEach((board, index) => {
    const b = flat(board);
    assert.ok(board.toMove === 'X' || board.toMove === 'O', `${record.slug}: board ${index + 1} needs a mover`);
    const x = [...b].filter(c => c === 'X').length, o = [...b].filter(c => c === 'O').length;
    assert.ok(x === o || x === o + 1, `${record.slug}: impossible mark counts`);
    assert.equal(board.toMove, x === o ? 'X' : 'O', `${record.slug}: wrong mover for board ${index + 1}`);
    assert.ok(!won(b, 'X') && !won(b, 'O'), `${record.slug}: board ${index + 1} is already finished`);
  });
  assert.equal(record.answers.length, activity.boards.length, `${record.slug}: one answer per board`);
  activity.boards.forEach((board, index) => {
    const b = flat(board), mover = board.toMove, opp = other(mover);
    const winCount = p => [...b].map((c, i) => (c === '.' && won(b.slice(0, i) + p + b.slice(i + 1), p) ? i : -1)).filter(i => i >= 0).length;
    const answer = record.answers[index];
    if (record.slotId === 'T02-05') {
      assert.ok(winCount(mover) >= 1, `${record.slug}: board ${index + 1} has no immediate win`);
      const cells = [...b].map((c, i) => (c === '.' && won(b.slice(0, i) + mover + b.slice(i + 1), mover) ? cellWord(i) : null)).filter(Boolean);
      assert.equal(answer, `Position ${index + 1}: ${mover} wins at ${cells.join('; ')}.`);
    }
    if (record.slotId === 'T02-06') {
      assert.equal(winCount(mover), 0, `${record.slug}: board ${index + 1} lets the mover win at once`);
      assert.equal(winCount(opp), 1, `${record.slug}: board ${index + 1} needs exactly one block`);
    }
    if (record.slotId === 'T02-10') {
      assert.equal(outcome(b, mover), 0, `${record.slug}: board ${index + 1} is not a draw`);
      assert.ok(answer.includes('keeps the draw'), `${record.slug}: wording`);
    }
    if (record.slotId === 'T02-11') {
      assert.equal(outcome(b, mover), 1, `${record.slug}: board ${index + 1} is not a forced win`);
      const expected = bestCells(b, mover).map(cellWord).join('; ');
      assert.equal(answer, `Position ${index + 1}: ${mover} forces a win at ${expected}.`);
    }
    if (record.slotId === 'T02-07' || record.slotId === 'T02-08') {
      assert.ok(answer.includes(`${mover}`), `${record.slug}: answer names the mover`);
    }
  });
}
// Openings: centre and corner.
const centre = ttt.find(r => r.slotId === 'T02-09');
assert.ok(centre.answers[0].includes('is a draw'), 'centre opening is a draw');
assert.ok(centre.answers[1].includes('is a draw'), 'corner opening is a draw');
assert.equal(bestCells('....X....', 'O').length, 4, 'after a centre opening every corner holds the draw');
assert.deepEqual(bestCells('X........', 'O'), [4], 'after a corner opening only the centre holds the draw');

// Wrapper and kits must reference only the slugs in these batches.
const kitSource = readFileSync(new URL('../src/content/printableKits.ts', import.meta.url), 'utf8');
for (const slug of ['dots-and-boxes-3x3-box-first-game', 'tic-tac-toe-find-an-immediate-win', 'tic-tac-toe-cooperative-draw-challenge']) {
  assert.ok(kitSource.includes(`'${slug}'`), `kit must include ${slug}`);
}

console.log(`T01 ${dots.length} Dots & Boxes sheets and T02 ${ttt.length} Tic-Tac-Toe sheets pass the independent checks.`);
