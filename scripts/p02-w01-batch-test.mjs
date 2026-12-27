// Independent checks for the generated P02 nonogram and W01 word-search batches. The nonogram solution count
// uses a row-by-row search that shares no code with the generator's line-propagation solver.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const nonograms = JSON.parse(readFileSync(new URL('../src/content/nonogram-batch.json', import.meta.url), 'utf8'));
const words = JSON.parse(readFileSync(new URL('../src/content/word-search-batch.json', import.meta.url), 'utf8'));
const BLOCKED = ['FUCK', 'SHIT', 'BITCH', 'CUNT', 'COCK', 'DICK', 'PISS', 'SLUT', 'NAZI', 'RAPE', 'TWAT', 'WHORE', 'KIKE', 'SPIC'];

// Independent solver: enumerate every row that matches its clue, then depth-first through the rows,
// pruning when a column's partial run list can no longer match its clue. Stops after two solutions.
function rowCandidates(length, clue) {
  const out = [];
  const build = (index, line) => {
    if (line.length === length) {
      const runs = []; let run = 0;
      for (const cell of line) { if (cell) run += 1; else if (run) { runs.push(run); run = 0; } }
      if (run) runs.push(run);
      if (runs.join() === clue.join()) out.push(line.slice());
      return;
    }
    for (const v of [0, 1]) { line.push(v); build(index + 1, line); line.pop(); }
  };
  build(0, []);
  return out;
}
function countSolutions(rows, cols, limit) {
  const height = rows.length, width = cols.length;
  const candidates = rows.map(clue => rowCandidates(width, clue));
  const grid = [];
  let count = 0;
  const columnPrefixOk = (c, complete) => {
    const column = grid.map(row => row[c]);
    const runs = []; let run = 0;
    for (const cell of column) { if (cell) run += 1; else if (run) { runs.push(run); run = 0; } }
    if (run) runs.push(run);
    const clue = cols[c];
    if (complete) return runs.join() === clue.join();
    // A partial column is acceptable while its finished runs are a prefix of the clue and the last run cannot exceed its clue slot.
    if (runs.length > clue.length) return false;
    for (let i = 0; i < runs.length - 1; i += 1) if (runs[i] !== clue[i]) return false;
    if (runs.length && runs[runs.length - 1] > clue[runs.length - 1]) return false;
    return true;
  };
  const dfs = (r) => {
    if (count >= limit) return;
    if (r === height) {
      if (cols.every((_, c) => columnPrefixOk(c, true))) count += 1;
      return;
    }
    for (const candidate of candidates[r]) {
      grid.push(candidate);
      if (cols.every((_, c) => columnPrefixOk(c, false))) dfs(r + 1);
      grid.pop();
      if (count >= limit) return;
    }
  };
  dfs(0);
  return count;
}

assert.equal(nonograms.length, 20, 'P02 has twenty nonogram records');
assert.equal(new Set(nonograms.map(r => r.slug)).size, 20, 'nonogram slugs are unique');
assert.equal(nonograms[0].slug, 'flower-garden-nonogram', 'P02-01 keeps the existing flower slug');
assert.equal(nonograms[0].title, 'Flower Garden 5×5 Nonogram', 'P02-01 keeps its published title');
for (const [index, record] of nonograms.entries()) {
  assert.equal(record.slotId, `P02-${String(index + 1).padStart(2, '0')}`, `${record.slug} occupies its planned slot`);
  const { rows, columns, solution, tier } = record.activity;
  assert.equal(record.activity.type, 'nonogram');
  assert.ok(['line-logic', 'trial-check'].includes(tier), `${record.slug} has a known tier`);
  const n = solution.length;
  assert.ok(n >= 5 && n <= 10, `${record.slug} is 5 to 10 cells square`);
  assert.equal(columns.length, n, `${record.slug} column clue count`);
  assert.ok(solution.every(row => row.length === n && /^[#.]+$/u.test(row)), `${record.slug} bitmap is square`);
  const bitRuns = line => line.split('').reduce((acc, cell) => { if (cell === '#') acc.current += 1; else if (acc.current) { acc.runs.push(acc.current); acc.current = 0; } return acc; }, { runs: [], current: 0 }).runs.concat([]);
  const trailing = line => { const { runs, current } = line.split('').reduce((acc, cell) => { if (cell === '#') acc.current += 1; else if (acc.current) { acc.runs.push(acc.current); acc.current = 0; } return acc; }, { runs: [], current: 0 }); return current ? [...runs, current] : runs; };
  assert.deepEqual(rows, solution.map(trailing), `${record.slug} row clues match the bitmap`);
  assert.deepEqual(columns, Array.from({ length: n }, (_, c) => trailing(solution.map(row => row[c]).join(''))), `${record.slug} column clues match the bitmap`);
  assert.equal(countSolutions(rows, columns, 2), 1, `${record.slug} has exactly one solution`);
  assert.ok(record.prompts.length === 2 && record.answers.length >= 1, `${record.slug} has prompts and an answer note`);
}
assert.equal(nonograms.filter(r => r.activity.tier === 'trial-check').length, 2, 'two sheets require a checked guess');

assert.equal(words.length, 20, 'W01 has twenty word-search records');
assert.equal(new Set(words.map(r => r.slug)).size, 20, 'word-search slugs are unique');
assert.equal(words[0].slug, 'space-word-search', 'W01-01 keeps the existing space slug');
const ALL = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
const DIR = { E:[0,1], W:[0,-1], S:[1,0], N:[-1,0], SE:[1,1], SW:[1,-1], NE:[-1,1], NW:[-1,-1] };
const countAt = (grid, word) => {
  const n = grid.length; let total = 0;
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) for (const [dr, dc] of ALL) {
    if ([...word].every((ch, i) => { const rr = r + dr * i, cc = c + dc * i; return rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc] === ch; })) total += 1;
  }
  return total;
};
for (const [index, record] of words.entries()) {
  assert.equal(record.slotId, `W01-${String(index + 1).padStart(2, '0')}`, `${record.slug} occupies its planned slot`);
  const { grid, words: placed, size, directions } = record.activity;
  assert.equal(record.activity.type, 'word-search');
  assert.equal(grid.length, size, `${record.slug} has ${size} rows`);
  assert.ok(grid.every(row => row.length === size && /^[A-Z]+$/u.test(row)), `${record.slug} grid is square A–Z`);
  assert.ok(placed.length >= 6, `${record.slug} lists at least six words`);
  assert.equal(new Set(placed.map(p => p.word)).size, placed.length, `${record.slug} words are unique`);
  for (const p of placed) {
    const [dr, dc] = DIR[p.direction];
    assert.ok(directions.includes(p.direction), `${record.slug} ${p.word} uses a declared direction`);
    const letters = [...p.word].map((ch, i) => grid[p.row - 1 + dr * i]?.[p.column - 1 + dc * i]);
    assert.equal(letters.join(''), p.word, `${record.slug} ${p.word} sits where its coordinates say`);
    assert.equal(countAt(grid, p.word), 1, `${record.slug} ${p.word} appears exactly once in any direction`);
  }
  for (const bad of BLOCKED) assert.equal(countAt(grid, bad), 0, `${record.slug} contains no blocked sequence`);
  const longest = placed.reduce((a, b) => (b.word.length > a.word.length ? b : a)).word;
  assert.ok(record.prompts[1].includes(longest), `${record.slug} longest-word prompt is correct`);
}
console.log(`P02/W01 batch checks passed: 20 nonograms (${nonograms.filter(r => r.activity.tier === 'line-logic').length} line-logic, ${nonograms.filter(r => r.activity.tier === 'trial-check').length} trial-check) each with exactly one solution, 20 word searches with every word placed once and no blocked sequences.`);
