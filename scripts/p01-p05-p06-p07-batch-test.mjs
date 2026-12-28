// Independent checks for the Prompt 4 logic leaves: sudoku (P01), kakuro (P05), futoshiki (P06) and binary (P07).
// Each puzzle is re-solved here with a separate search (plain row-major backtracking, no shared solver code),
// so the stored answer keys, clues, signs and tiers are checked against rules rather than against the generator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const batch = JSON.parse(readFileSync(new URL('../src/content/logic-leaf-batch.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));

// ---------- Independent solvers: count solutions up to `limit` by plain depth-first search. ----------

function countSudoku(grid, regions, limit = 2) {
  const n = grid.length;
  const board = grid.map(row => row.map(v => (v === '' ? 0 : Number(v))));
  const box = (r, c) => {
    if (regions) return regions[r][c];
    const br = n === 4 ? 2 : n === 6 ? 2 : 3, bc = n === 4 ? 2 : n === 6 ? 3 : 3;
    return `${Math.floor(r / br)}:${Math.floor(c / bc)}`;
  };
  const ok = (r, c, v) => {
    for (let i = 0; i < n; i += 1) {
      if (board[r][i] === v && i !== c) return false;
      if (board[i][c] === v && i !== r) return false;
    }
    for (let rr = 0; rr < n; rr += 1) for (let cc = 0; cc < n; cc += 1) {
      if ((rr !== r || cc !== c) && board[rr][cc] === v && box(rr, cc) === box(r, c)) return false;
    }
    return true;
  };
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (board[r][c] && !ok(r, c, board[r][c])) return { count: 0 };
  let count = 0;
  const go = (index) => {
    if (count >= limit) return;
    if (index === n * n) { count += 1; return; }
    const r = Math.floor(index / n), c = index % n;
    if (board[r][c]) { go(index + 1); return; }
    for (let v = 1; v <= n; v += 1) {
      if (!ok(r, c, v)) continue;
      board[r][c] = v;
      go(index + 1);
      board[r][c] = 0;
      if (count >= limit) return;
    }
  };
  go(0);
  return { count };
}

function countKakuro(grid, clues, limit = 2) {
  const n = grid.length;
  const black = (r, c) => grid[r][c] === '#';
  // Each white cell maps to its across run and down run, identified by the clue cell that starts them.
  const runs = [];
  for (const clue of clues) {
    for (const dir of ['across', 'down']) {
      if (clue[dir] === undefined) continue;
      const [dr, dc] = dir === 'across' ? [0, 1] : [1, 0];
      const cells = [];
      for (let r = clue.row + dr, c = clue.column + dc; r < n && c < n && !black(r, c); r += dr, c += dc) cells.push([r, c]);
      runs.push({ sum: clue[dir], cells });
    }
  }
  const whites = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (!black(r, c)) whites.push([r, c]);
  const value = Array.from({ length: n }, () => Array(n).fill(0));
  const runOf = new Map();
  whites.forEach(([r, c]) => runOf.set(`${r},${c}`, runs.map((run, i) => (run.cells.some(([x, y]) => x === r && y === c) ? i : -1)).filter(i => i >= 0)));
  let count = 0;
  const runOK = (run, complete) => {
    const vals = run.cells.map(([r, c]) => value[r][c]).filter(Boolean);
    if (new Set(vals).size !== vals.length) return false;
    const sum = vals.reduce((a, b) => a + b, 0);
    if (sum > run.sum) return false;
    if (complete) return sum === run.sum && vals.length === run.cells.length;
    return true;
  };
  const go = (index) => {
    if (count >= limit) return;
    if (index === whites.length) { count += 1; return; }
    const [r, c] = whites[index];
    for (let d = 1; d <= 9; d += 1) {
      value[r][c] = d;
      const ids = runOf.get(`${r},${c}`);
      const good = ids.every(i => {
        const run = runs[i];
        const complete = run.cells.every(([x, y]) => value[x][y] !== 0);
        return runOK(run, complete);
      });
      if (good) go(index + 1);
      value[r][c] = 0;
      if (count >= limit) return;
    }
  };
  go(0);
  return { count };
}

function countFutoshiki(n, givens, inequalities, limit = 2) {
  const perms = [];
  const permute = (prefix, rest) => { if (!rest.length) { perms.push(prefix); return; } rest.forEach((x, i) => permute([...prefix, x], rest.filter((_, j) => j !== i))); };
  permute([], Array.from({ length: n }, (_, i) => i + 1));
  const grid = Array.from({ length: n }, () => Array(n).fill(0));
  let count = 0;
  // An inequality is tested as soon as both of its cells hold a value.
  const holds = () => inequalities.every(e => {
    const x = grid[e.a[0]][e.a[1]], y = grid[e.b[0]][e.b[1]];
    if (!x || !y) return true;
    return e.sign === '<' ? x < y : x > y;
  });
  const go = (r) => {
    if (count >= limit) return;
    if (r === n) { count += 1; return; }
    for (const row of perms) {
      if (row.some((v, c) => givens[r][c] && Number(givens[r][c]) !== v)) continue;
      if (row.some((v, c) => [...Array(r).keys()].some(i => grid[i][c] === v))) continue;
      row.forEach((v, c) => { grid[r][c] = v; });
      if (holds()) go(r + 1);
      row.forEach((_, c) => { grid[r][c] = 0; });
      if (count >= limit) return;
    }
  };
  go(0);
  return { count };
}

function countBinary(grid, limit = 2) {
  const n = grid.length, half = n / 2;
  const rows = [];
  for (let m = 0; m < 2 ** n; m += 1) {
    const bits = Array.from({ length: n }, (_, i) => (m >> i) & 1);
    if (bits.filter(x => x === 0).length !== half) continue;
    if (bits.some((x, i) => i < n - 2 && x === bits[i + 1] && x === bits[i + 2])) continue;
    rows.push(bits);
  }
  const chosen = [];
  let count = 0;
  const columnOK = (rowsSoFar, final) => {
    for (let c = 0; c < n; c += 1) {
      const col = rowsSoFar.map(row => row[c]);
      const zeros = col.filter(x => x === 0).length;
      if (zeros > half || col.length - zeros > half) return false;
      if (col.some((x, i) => i < col.length - 2 && x === col[i + 1] && x === col[i + 2])) return false;
      if (final && (zeros !== half)) return false;
    }
    return true;
  };
  const go = (r) => {
    if (count >= limit) return;
    if (r === n) {
      const cols = Array.from({ length: n }, (_, c) => chosen.map(row => row[c]).join(''));
      if (new Set(cols).size === n && columnOK(chosen, true)) count += 1;
      return;
    }
    for (const row of rows) {
      if (row.some((v, c) => grid[r][c] !== '' && Number(grid[r][c]) !== v)) continue;
      if (chosen.some(prev => prev.join('') === row.join(''))) continue;
      chosen.push(row);
      if (columnOK(chosen, false)) go(r + 1);
      chosen.pop();
      if (count >= limit) return;
    }
  };
  go(0);
  return { count };
}

// ---------- Known-answer self-checks: the independent searches must reproduce published counts first. ----------

assert.equal(countSudoku(Array.from({ length: 4 }, () => Array(4).fill('')), undefined, 1000).count, 288, 'empty 4x4 sudoku has 288 grids');
assert.equal(countFutoshiki(4, Array.from({ length: 4 }, () => Array(4).fill('')), [], 1000).count, 576, 'empty 4x4 Latin squares number 576');
assert.equal(countBinary(Array.from({ length: 4 }, () => Array(4).fill('')), 1000).count, 72, 'empty 4x4 binary grid has 72 solutions (matches brute force)');

// ---------- Per-record checks. ----------

const counts = {};
const byLeaf = (id) => batch.filter(r => r.leafId === id);
const slotsFor = (id) => plan.categories.find(c => c.id === id).activities;
let verified = 0;

for (const record of batch) {
  counts[record.leafId] = (counts[record.leafId] ?? 0) + 1;
  assert.ok(record.prompts.length >= 2, `${record.slug} carries two starting prompts`);
  assert.ok(record.prompts.every(p => p.length > 20 && !p.includes(record.title)), `${record.slug} prompts are specific and do not echo the title`);
  assert.ok(record.answers.length > 0, `${record.slug} has an answer key`);
  if (record.sheetType === 'sudoku' || record.grid && record.regions) {
    const n = record.grid.length;
    const solution = record.answers.map(row => row.split(' '));
    const result = countSudoku(record.grid, record.regions, 2);
    assert.equal(result.count, 1, `${record.slug}: exactly one sudoku solution`);
    assert.equal(solution.length, n, `${record.slug}: answer key has ${n} rows`);
    assert.equal(solution.every(row => new Set(row).size === n), true, `${record.slug}: answer rows hold every digit`);
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
      if (record.grid[r][c]) assert.equal(record.grid[r][c], solution[r][c], `${record.slug}: given (${r + 1},${c + 1}) matches the key`);
    }
    if (!record.regions) {
      const br = n === 4 ? 2 : n === 6 ? 2 : 3, bc = n === 4 ? 2 : n === 6 ? 3 : 3;
      for (let r = 0; r < n; r += br) for (let c = 0; c < n; c += bc) {
        const box = []; for (let i = 0; i < br; i += 1) for (let j = 0; j < bc; j += 1) box.push(solution[r + i][c + j]);
        assert.equal(new Set(box).size, n, `${record.slug}: box holds every digit`);
      }
    }
    assert.ok(['starter', 'steady', 'considered'].includes(record.difficulty), `${record.slug} declares a tier`);
  } else if (record.activity?.type === 'kakuro') {
    const { grid, clues, solution } = record.activity;
    assert.equal(countKakuro(grid, clues).count, 1, `${record.slug}: exactly one kakuro solution`);
    const n = grid.length;
    for (const clue of clues) {
      for (const dir of ['across', 'down']) {
        if (clue[dir] === undefined) continue;
        const [dr, dc] = dir === 'across' ? [0, 1] : [1, 0];
        let sum = 0; const seen = [];
        for (let r = clue.row + dr, c = clue.column + dc; r < n && c < n && grid[r][c] !== '#'; r += dr, c += dc) { sum += Number(solution[r][c]); seen.push(solution[r][c]); }
        assert.equal(sum, clue[dir], `${record.slug}: ${dir} clue at (${clue.row + 1},${clue.column + 1}) matches the key`);
        assert.equal(new Set(seen).size, seen.length, `${record.slug}: runs do not repeat digits`);
      }
    }
    assert.equal(record.answers.length, n, `${record.slug}: one answer line per row`);
  } else if (record.activity?.type === 'futoshiki') {
    const { grid, inequalities, solution } = record.activity;
    const n = grid.length;
    assert.equal(countFutoshiki(n, grid, inequalities).count, 1, `${record.slug}: exactly one futoshiki solution`);
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
      if (grid[r][c]) assert.equal(grid[r][c], solution[r][c], `${record.slug}: given matches key`);
    }
    for (const e of inequalities) {
      const x = Number(solution[e.a[0]][e.a[1]]), y = Number(solution[e.b[0]][e.b[1]]);
      assert.equal(e.sign === '<' ? x < y : x > y, true, `${record.slug}: sign ${e.sign} holds in the key`);
      assert.ok(['<', '>'].includes(e.sign));
    }
  } else if (record.activity?.type === 'binary') {
    const { grid, solution } = record.activity;
    const n = grid.length;
    assert.equal(countBinary(grid).count, 1, `${record.slug}: exactly one binary solution`);
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
      if (grid[r][c] !== '') assert.equal(grid[r][c], solution[r][c], `${record.slug}: given matches key`);
    }
  } else {
    throw new Error(`${record.slug}: unknown logic activity`);
  }
  verified += 1;
}

// ---------- Leaf counts: each leaf reaches twenty live sheets under the plan's own rule. ----------

for (const id of ['P01', 'P05', 'P06', 'P07']) {
  const category = plan.categories.find(c => c.id === id);
  assert.ok(category.liveMinimum >= 20, `${id} declares a live minimum of at least twenty`);
  const live = category.activities.filter(a => a.status === 'implemented' || a.status === 'existing-live-reviewed').length;
  assert.ok(live >= 20, `${id} has at least twenty live sheets (found ${live})`);
  assert.equal(category.activities.length, 20, `${id} keeps its twenty planned slots`);
}
assert.equal(byLeaf('P05').length, 20, 'P05 kakuro batch carries twenty sheets');
assert.equal(byLeaf('P06').length, 20, 'P06 futoshiki batch carries twenty sheets');
assert.equal(byLeaf('P07').length, 20, 'P07 binary batch carries twenty sheets');
assert.equal(byLeaf('P01').length, 6, 'P01 batch carries the six brief-only sudoku slots');
for (const id of ['P05', 'P06', 'P07']) {
  const sizes = new Set(byLeaf(id).map(r => r.grid?.length ?? r.activity.grid.length));
  assert.ok(sizes.size >= 3, `${id} spans at least three grid sizes`);
}
assert.equal(new Set(batch.map(r => r.title)).size, batch.length, 'titles are unique');
assert.equal(new Set(batch.map(r => r.summary)).size, batch.length, 'summaries are unique');
assert.equal(new Set(batch.map(r => r.slug)).size, batch.length, 'slugs are unique');
assert.ok(slotsFor('P05').some(a => a.slug === 'kakuro-mixed-size-cross-sum-sampler'), 'the sampler slot carries its renamed slug');

// ---------- Registry: the records publish through the same validators the site uses. ----------

const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { logicLeafPrintables } = await vite.ssrLoadModule('/src/content/logic-leaf-batch.ts');
  const { validateContentRegistry, contentRegistry } = await vite.ssrLoadModule('/src/content/registry.ts');
  const { readSudokuDifficulty } = await vite.ssrLoadModule('/src/lib/printableDifficulty.ts');
  const { isPaperActivity } = await vite.ssrLoadModule('/src/content/paperActivities.ts');
  assert.equal(logicLeafPrintables.length, batch.length, 'every logic record is registered');
  // Related links resolve against the whole registry, so validate it complete and check that the logic sheets are in it.
  const issues = validateContentRegistry(contentRegistry);
  assert.deepEqual(issues.map(i => `${i.slug ?? ''} ${i.message}`), [], 'the full registry accepts every sheet, including the logic sheets');
  const registered = new Set(contentRegistry.map(e => e.slug));
  for (const entry of logicLeafPrintables) assert.ok(registered.has(entry.slug), `${entry.slug} is in the registry`);
  for (const entry of logicLeafPrintables) {
    if (entry.sheetType === 'sudoku') {
      const reading = readSudokuDifficulty(entry.sheetData.grid, entry.sheetData.regions);
      assert.equal(reading.difficulty, entry.sheetData.difficulty, `${entry.slug}: tier matches the grid`);
    } else {
      assert.ok(isPaperActivity(entry.sheetData.activity), `${entry.slug}: activity validates`);
    }
  }
  // Negative controls: validators reject a clue with the wrong run shape, and a key that repeats a digit in a run.
  const kakuro = logicLeafPrintables.find(e => e.sheetData?.activity?.type === 'kakuro');
  const badSum = structuredClone(kakuro.sheetData.activity);
  badSum.clues[0] = { ...badSum.clues[0], across: 2 };
  assert.equal(isPaperActivity(badSum), false, 'an out-of-range clue sum is rejected');
  const repeated = structuredClone(kakuro.sheetData.activity);
  const firstRun = kakuro.sheetData.activity.clues.find(k => k.across !== undefined);
  repeated.solution = repeated.solution.map((row, r) => row.map((v, c) => (r === firstRun.row && c === firstRun.column + 1 ? '1' : v)));
  repeated.solution[firstRun.row][firstRun.column + 2] = '1';
  assert.equal(isPaperActivity(repeated), false, 'a key that repeats a digit in a run is rejected');
  console.log(`Logic leaves: ${verified} puzzles re-solved independently (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}); registry and tier readings agree.`);
} finally {
  await vite.close();
}
