// Solvers for the Prompt 4 logic-puzzle leaves: sudoku, kakuro, futoshiki and binary.
// Each solver counts solutions up to `limit`; a puzzle is unique exactly when the count is 1.
// An optional `rand` shuffles candidate order so the generator can draw varied full grids.

const popcount = (x) => { let k = 0; for (let v = x; v; v &= v - 1) k += 1; return k; };

function ordered(values, rand) {
  if (!rand) return values;
  const out = values.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Sudoku on 4x4 (2x2 boxes), 6x6 (2x3 boxes) or 9x9 (3x3 boxes). Blanks are ''.
 * `regions` optionally replaces the box layout with an n-by-n map of region labels (irregular "jigsaw" regions).
 */
export function solveSudoku(grid, { limit = 2, rand, regions } = {}) {
  const n = grid.length;
  const [br, bc] = n === 4 ? [2, 2] : n === 6 ? [2, 3] : n === 9 ? [3, 3] : [0, 0];
  if (!regions && !br) throw new Error(`unsupported sudoku size ${n}`);
  const regionIds = regions ? [...new Set(regions.flat())] : null;
  const regionOf = regions
    ? (r, c) => regionIds.indexOf(regions[r][c])
    : (r, c) => Math.floor(r / br) * (n / bc) + Math.floor(c / bc);
  const regionCount = regions ? regionIds.length : n;
  const board = grid.map((row) => row.map((v) => (v ? Number(v) : 0)));
  const rowMask = Array(n).fill(0), colMask = Array(n).fill(0), boxMask = Array(regionCount).fill(0);
  const full = ((1 << (n + 1)) - 1) & ~1;
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
    const v = board[r][c];
    if (!v) continue;
    const bit = 1 << v, b = regionOf(r, c);
    if ((rowMask[r] | colMask[c] | boxMask[b]) & bit) return { count: 0, solution: null };
    rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit;
  }
  let count = 0, first = null;
  const search = () => {
    let best = null, bestMask = 0, bestCount = n + 1;
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
      if (board[r][c]) continue;
      const cand = full & ~(rowMask[r] | colMask[c] | boxMask[regionOf(r, c)]);
      const k = popcount(cand);
      if (k < bestCount) { best = [r, c]; bestMask = cand; bestCount = k; if (k === 0) return; }
    }
    if (!best) { count += 1; if (!first) first = board.map((row) => row.slice()); return; }
    const [r, c] = best, b = regionOf(r, c);
    const values = [];
    for (let v = 1; v <= n; v += 1) if (bestMask & (1 << v)) values.push(v);
    for (const v of ordered(values, rand)) {
      const bit = 1 << v;
      board[r][c] = v; rowMask[r] |= bit; colMask[c] |= bit; boxMask[b] |= bit;
      search();
      board[r][c] = 0; rowMask[r] &= ~bit; colMask[c] &= ~bit; boxMask[b] &= ~bit;
      if (count >= limit) return;
    }
  };
  search();
  return { count, solution: first ? first.map((row) => row.map(String)) : null };
}

/**
 * Mirror of src/lib/printableDifficulty.ts readSudokuDifficulty (naked singles at the start of the grid).
 * The release test compares this mirror with the TypeScript reader for every sudoku sheet.
 */
export function readSudokuDifficulty(grid, regions) {
  const n = grid.length;
  const regionOf = regions
    ? (r, c) => regions[r][c]
    : (r, c) => {
      const [br, bc] = n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3];
      return Math.floor(r / br) * (n / bc) + Math.floor(c / bc);
    };
  let immediate = 0, empty = 0, given = 0;
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
    if (grid[r][c]) { given += 1; continue; }
    empty += 1;
    const used = new Set();
    for (let i = 0; i < n; i += 1) { if (grid[r][i]) used.add(Number(grid[r][i])); if (grid[i][c]) used.add(Number(grid[i][c])); }
    for (let rr = 0; rr < n; rr += 1) for (let cc = 0; cc < n; cc += 1) if (grid[rr][cc] && regionOf(rr, cc) === regionOf(r, c)) used.add(Number(grid[rr][cc]));
    if (n - used.size === 1) immediate += 1;
  }
  const difficulty = immediate * 20 >= empty * 12 ? 'starter' : immediate * 20 >= empty * 9 ? 'steady' : 'considered';
  return { difficulty, immediatePlacements: immediate, emptyCells: empty, givenCells: given };
}

/**
 * Kakuro. `cells` marks black cells '#' and empty white cells ''. Each clue sits in a black cell:
 * `across` is the sum of the white run to its right, `down` the sum of the run below it.
 */
export function kakuroRuns(cells, clues) {
  const n = cells.length;
  const runs = [];
  for (const clue of clues) {
    for (const dir of ['across', 'down']) {
      if (clue[dir] === undefined) continue;
      const [dr, dc] = dir === 'across' ? [0, 1] : [1, 0];
      const runCells = [];
      for (let r = clue.row + dr, c = clue.column + dc; r < n && c < n && cells[r][c] !== '#'; r += dr, c += dc) runCells.push([r, c]);
      runs.push({ dir, sum: clue[dir], cells: runCells, clue });
    }
  }
  return runs;
}

export function solveKakuro(cells, clues, { limit = 2, rand, maxDigit = 9, maxNodes = Infinity } = {}) {
  const n = cells.length;
  const runs = kakuroRuns(cells, clues);
  const cellRuns = Array.from({ length: n }, () => Array.from({ length: n }, () => []));
  runs.forEach((run, id) => run.cells.forEach(([r, c]) => cellRuns[r][c].push(id)));
  const whites = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (cells[r][c] !== '#') whites.push([r, c]);
  if (whites.some(([r, c]) => cellRuns[r][c].length !== 2)) return { count: 0, solution: null, error: 'unclued-white-cell' };
  const used = runs.map(() => 0), partial = runs.map(() => 0), remaining = runs.map((run) => run.cells.length);
  const digits = Array.from({ length: maxDigit }, (_, i) => i + 1);
  // Can k distinct unused digits sum to target? Checked by the smallest and largest possible sums.
  const feasible = (mask, k, target) => {
    const free = digits.filter((v) => !(mask & (1 << v)));
    if (free.length < k) return false;
    const low = free.slice(0, k).reduce((s, v) => s + v, 0);
    const high = free.slice(free.length - k).reduce((s, v) => s + v, 0);
    return target >= low && target <= high;
  };
  const grid = Array.from({ length: n }, () => Array(n).fill(0));
  let count = 0, first = null;
  let nodes = 0;
  const found = [];
  const search = (index) => {
    if (count >= limit) return;
    nodes += 1;
    // A search that runs out of budget reports itself as ambiguous, so the generator rejects that layout.
    if (nodes > maxNodes) { count = limit; return; }
    if (index === whites.length) {
      count += 1;
      const snapshot = grid.map((row, r) => row.map((v, c) => (cells[r][c] === '#' ? '#' : String(v))));
      found.push(snapshot);
      if (!first) first = snapshot;
      return;
    }
    const [r, c] = whites[index];
    const ids = cellRuns[r][c];
    for (const d of ordered(digits, rand)) {
      const bit = 1 << d;
      if (ids.some((id) => used[id] & bit)) continue;
      const fits = ids.every((id) => {
        const sum = partial[id] + d, rest = remaining[id] - 1;
        if (sum > runs[id].sum) return false;
        if (rest === 0) return sum === runs[id].sum;
        return feasible(used[id] | bit, rest, runs[id].sum - sum);
      });
      if (!fits) continue;
      for (const id of ids) { used[id] |= bit; partial[id] += d; remaining[id] -= 1; }
      grid[r][c] = d;
      search(index + 1);
      grid[r][c] = 0;
      for (const id of ids) { used[id] &= ~bit; partial[id] -= d; remaining[id] += 1; }
      if (count >= limit) return;
    }
  };
  search(0);
  return { count, solution: first, solutions: found };
}

/** Futoshiki: Latin square with givens. Each inequality reads `value(a) sign value(b)` with '<' or '>'. */
export function solveFutoshiki(n, givens, inequalities, { limit = 2, rand } = {}) {
  const grid = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (givens[r][c] ? Number(givens[r][c]) : 0)));
  const adjacent = Array.from({ length: n }, () => Array.from({ length: n }, () => []));
  for (const { a, b, sign } of inequalities) {
    adjacent[a[0]][a[1]].push({ other: b, sign, self: 'a' });
    adjacent[b[0]][b[1]].push({ other: a, sign, self: 'b' });
  }
  // A value at (r, c) is legal when it is unused in its row and column and every inequality whose other cell is filled holds.
  const legal = (r, c, v) => {
    for (let i = 0; i < n; i += 1) {
      if (i !== c && grid[r][i] === v) return false;
      if (i !== r && grid[i][c] === v) return false;
    }
    for (const { other, sign, self } of adjacent[r][c]) {
      const w = grid[other[0]][other[1]];
      if (!w) continue;
      const [lo, hi] = self === 'a' ? [v, w] : [w, v];
      if (sign === '<' ? !(lo < hi) : !(lo > hi)) return false;
    }
    return true;
  };
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (grid[r][c]) {
    const v = grid[r][c];
    grid[r][c] = 0;
    const ok = legal(r, c, v);
    grid[r][c] = v;
    if (!ok) return { count: 0, solution: null };
  }
  const values = Array.from({ length: n }, (_, i) => i + 1);
  let count = 0, first = null;
  const search = (index) => {
    if (count >= limit) return;
    if (index === n * n) { count += 1; if (!first) first = grid.map((row) => row.map(String)); return; }
    const r = Math.floor(index / n), c = index % n;
    if (grid[r][c]) { search(index + 1); return; }
    for (const v of ordered(values, rand)) {
      if (!legal(r, c, v)) continue;
      grid[r][c] = v;
      search(index + 1);
      grid[r][c] = 0;
      if (count >= limit) return;
    }
  };
  search(0);
  return { count, solution: first };
}

/** Binary: n/2 zeros and n/2 ones per row and column, no three equal in a row or column, no repeated row or column. */
export function solveBinary(grid, { limit = 2, rand } = {}) {
  const n = grid.length, half = n / 2;
  const board = grid.map((row) => row.map((v) => (v === '' ? -1 : Number(v))));
  const givenRow = board.map((row) => row.map((v) => v !== -1));
  const rowOnes = Array(n).fill(0), colOnes = Array(n).fill(0);
  let count = 0, first = null;
  // A value is blocked when it would complete three equal cells in a row or column.
  const fitsTriple = (r, c, v) => {
    if (c >= 2 && board[r][c - 1] === v && board[r][c - 2] === v) return false;
    if (r >= 2 && board[r - 1][c] === v && board[r - 2][c] === v) return false;
    return true;
  };
  const rowKey = (r) => board[r].join('');
  const search = (index) => {
    if (count >= limit) return;
    if (index === n * n) {
      if (colOnes.some(x => x !== half)) return;
      const cols = new Set();
      for (let c = 0; c < n; c += 1) cols.add(board.map((row) => row[c]).join(''));
      if (cols.size !== n) return;
      count += 1;
      if (!first) first = board.map((row) => row.map(String));
      return;
    }
    const r = Math.floor(index / n), c = index % n;
    const choices = givenRow[r][c] ? [board[r][c]] : ordered([0, 1], rand);
    for (const v of choices) {
      if (!fitsTriple(r, c, v)) continue;
      board[r][c] = v;
      if (v) { rowOnes[r] += 1; colOnes[c] += 1; }
      const zerosInRow = c + 1 - rowOnes[r];
      const zerosInCol = (r + 1) - colOnes[c];
      const counted = rowOnes[r] <= half && zerosInRow <= half && colOnes[c] <= half && zerosInCol <= half;
      // Each row is finished when its last cell is placed: it must be balanced and differ from every earlier row.
      const rowOk = c < n - 1 || (rowOnes[r] === half && Array.from({ length: r }, (_, i) => i).every(i => rowKey(i) !== rowKey(r)));
      if (counted && rowOk) search(index + 1);
      if (v) { rowOnes[r] -= 1; colOnes[c] -= 1; }
      if (!givenRow[r][c]) board[r][c] = -1;
      if (count >= limit) return;
    }
  };
  // Givens that already break a rule make the puzzle unsolvable; the search then finds nothing.
  search(0);
  return { count, solution: first };
}
