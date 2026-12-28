// Generates src/content/logic-leaf-batch.json: the Prompt 4 sudoku (P01), kakuro (P05), futoshiki (P06) and
// binary (P07) sheets. Slugs and titles come from docs/printables/production-plan.json, so the plan stays the
// source of truth. Every puzzle is generated from a seeded random full solution, reduced clue by clue while
// the solver still reports exactly one solution, and then written with that solution as its answer key.
// Run `node scripts/generate-p01-p05-p06-p07-batches.mjs --check` to fail when the committed JSON is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import {
  readSudokuDifficulty, solveBinary, solveFutoshiki, solveKakuro, solveSudoku,
} from './lib/logic-puzzle-solvers.mjs';

const OUT = new URL('../src/content/logic-leaf-batch.json', import.meta.url);
const PLAN = new URL('../docs/printables/production-plan.json', import.meta.url);
const LEAVES = ['P01', 'P05', 'P06', 'P07'];

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (text) => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
const shuffle = (items, rand) => {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
const blank = (n) => Array.from({ length: n }, () => Array(n).fill(''));
const copy = (grid) => grid.map(row => row.slice());

// ---------- Sudoku -------------------------------------------------------------------------------------------

const TIER_RANK = { considered: 0, steady: 1, starter: 2 };

/** Random sudoku whose clue reduction stops at the requested tier; uniqueness is checked on every removal. */
function sudokuPuzzle({ n, regions, tier, rand }) {
  const full = solveSudoku(blank(n), { limit: 1, rand, regions }).solution;
  if (!full) throw new Error('no full sudoku grid');
  let puzzle = copy(full);
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n]), rand);
  for (const [r, c] of cells) {
    const keep = puzzle[r][c];
    puzzle[r][c] = '';
    const reading = readSudokuDifficulty(puzzle, regions);
    const unique = solveSudoku(puzzle, { limit: 2, regions }).count === 1;
    if (!unique || TIER_RANK[reading.difficulty] < TIER_RANK[tier]) puzzle[r][c] = keep;
  }
  return { puzzle, solution: full };
}

/** Jigsaw regions: four-cell connected shapes in a 4x4 that are not the 2x2 boxes. */
function jigsawRegions4(rand) {
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const regions = blank(4).map(row => row.map(() => -1));
    const seeds = shuffle(Array.from({ length: 16 }, (_, i) => i), rand).slice(0, 4);
    seeds.forEach((cell, id) => { regions[Math.floor(cell / 4)][cell % 4] = id; });
    let grown = true;
    while (grown) {
      grown = false;
      for (const id of shuffle([0, 1, 2, 3], rand)) {
        const size = regions.flat().filter(x => x === id).length;
        if (size >= 4) continue;
        const frontier = [];
        regions.forEach((row, r) => row.forEach((v, c) => {
          if (v !== -1) return;
          const touches = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([rr, cc]) => regions[rr]?.[cc] === id);
          if (touches) frontier.push([r, c]);
        }));
        if (!frontier.length) continue;
        const [r, c] = frontier[Math.floor(rand() * frontier.length)];
        regions[r][c] = id;
        grown = true;
        break;
      }
    }
    if (regions.flat().includes(-1)) continue;
    // A region map is a jigsaw only when some region is not a 2x2 box; labels are arbitrary, so compare cell sets.
    const boxSets = [0, 1, 2, 3].map(b => new Set([0, 1, 2, 3].flatMap(i => [[Math.floor(b / 2) * 2 + Math.floor(i / 2), (b % 2) * 2 + (i % 2)]]).map(([r, c]) => r * 4 + c)));
    const regionSets = [0, 1, 2, 3].map(id => new Set(regions.flatMap((row, r) => row.flatMap((v, c) => (v === id ? [r * 4 + c] : [])))));
    const allBoxes = regionSets.every(set => boxSets.some(box => box.size === set.size && [...set].every(x => box.has(x))));
    if (!allBoxes) return regions.map(row => row.map(v => String.fromCharCode(65 + v)));
  }
  throw new Error('no jigsaw region map found');
}

function sudokuRecord(spec, rand) {
  const n = spec.n;
  const regions = spec.regions ? jigsawRegions4(rand) : undefined;
  let result;
  for (let attempt = 0; attempt < 400; attempt += 1) {
    result = sudokuPuzzle({ n, regions, tier: spec.tier, rand });
    if (readSudokuDifficulty(result.puzzle, regions).difficulty === spec.tier) break;
  }
  const reading = readSudokuDifficulty(result.puzzle, regions);
  if (reading.difficulty !== spec.tier) throw new Error(`${spec.slug}: could not reach tier ${spec.tier}`);
  return {
    grid: result.puzzle,
    answers: result.solution.map(row => row.join(' ')),
    ...(regions ? { regions } : {}),
    difficulty: reading.difficulty,
    givens: reading.givenCells,
    solution: result.solution,
  };
}

/** Sentence about the most-given row: a concrete starting point, computed from the grid. */
function openingPrompt(grid) {
  let best = 0, bestCount = -1;
  grid.forEach((row, index) => { const count = row.filter(Boolean).length; if (count > bestCount) { best = index; bestCount = count; } });
  const missing = Array.from({ length: grid.length }, (_, i) => String(i + 1)).filter(d => !grid[best].includes(d));
  return `Row ${best + 1} has ${bestCount} given digit${bestCount === 1 ? '' : 's'}; it still needs ${missing.join(', ')}.`;
}

// ---------- Kakuro -------------------------------------------------------------------------------------------

/** Black cells: top row and left column always hold clues; interior black cells follow the pattern rule. */
function kakuroPattern(pattern, n, rand) {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    // Each attempt draws its own black-cell density around the family mean, so the search covers denser and sparser layouts.
    const density = pattern.black * (0.75 + 0.5 * rand());
    const cells = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
      if (r === 0 || c === 0) return '#';
      const p = density * (pattern.asymmetric ? (c < n / 2 ? 1.4 : 0.6) : 1);
      return rand() < p ? '#' : '';
    }));
    let changed = true;
    while (changed) {
      changed = false;
      for (let r = 1; r < n; r += 1) for (let c = 1; c < n; c += 1) {
        if (cells[r][c] === '#') continue;
        let h = 1, v = 1;
        for (let x = c - 1; x >= 0 && cells[r][x] !== '#'; x -= 1) h += 1;
        for (let x = c + 1; x < n && cells[r][x] !== '#'; x += 1) h += 1;
        for (let y = r - 1; y >= 0 && cells[y][c] !== '#'; y -= 1) v += 1;
        for (let y = r + 1; y < n && cells[y][c] !== '#'; y += 1) v += 1;
        if (h < 2 || v < 2) { cells[r][c] = '#'; changed = true; }
      }
      // Cap run length: a run longer than the cap gets a black cell near its middle.
      for (let r = 1; r < n; r += 1) {
        let run = [];
        for (let c = 1; c <= n; c += 1) {
          if (c < n && cells[r][c] !== '#') { run.push([r, c]); continue; }
          if (run.length > pattern.maxRun) { const [br, bc] = run[Math.floor(run.length / 2)]; cells[br][bc] = '#'; changed = true; }
          run = [];
        }
      }
      for (let c = 1; c < n; c += 1) {
        let run = [];
        for (let r = 1; r <= n; r += 1) {
          if (r < n && cells[r][c] !== '#') { run.push([r, c]); continue; }
          if (run.length > pattern.maxRun) { const [br, bc] = run[Math.floor(run.length / 2)]; cells[br][bc] = '#'; changed = true; }
          run = [];
        }
      }
    }
    const whites = cells.flat().filter(x => x === '').length;
    if (whites >= pattern.minWhites) return cells;
  }
  return null;
}

function kakuroRunsOf(cells) {
  const n = cells.length, runs = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
    if (cells[r][c] === '#') continue;
    const startsAcross = c === 0 || cells[r][c - 1] === '#';
    const startsDown = r === 0 || cells[r - 1][c] === '#';
    if (startsAcross) { const cs = []; for (let x = c; x < n && cells[r][x] !== '#'; x += 1) cs.push([r, x]); runs.push({ dir: 'across', row: r, column: c - 1, cells: cs }); }
    if (startsDown) { const cs = []; for (let y = r; y < n && cells[y][c] !== '#'; y += 1) cs.push([y, c]); runs.push({ dir: 'down', row: r - 1, column: c, cells: cs }); }
  }
  return runs;
}

function randomKakuroFill(cells, rand, maxNodes = 20000) {
  const n = cells.length, runs = kakuroRunsOf(cells);
  const runIds = Array.from({ length: n }, () => Array(n).fill(null));
  runs.forEach((run, id) => run.cells.forEach(([r, c]) => { runIds[r][c] = runIds[r][c] ?? []; runIds[r][c].push(id); }));
  const used = runs.map(() => new Set());
  const grid = blank(n).map((row, r) => row.map((_, c) => (cells[r][c] === '#' ? '#' : 0)));
  const whites = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (cells[r][c] !== '#') whites.push([r, c]);
  let nodes = 0;
  const place = (index) => {
    if (index === whites.length) return true;
    nodes += 1;
    if (nodes > maxNodes) return false;
    const [r, c] = whites[index];
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand)) {
      if (runIds[r][c].some(id => used[id].has(d))) continue;
      grid[r][c] = d;
      runIds[r][c].forEach(id => used[id].add(d));
      if (place(index + 1)) return true;
      runIds[r][c].forEach(id => used[id].delete(d));
    }
    grid[r][c] = 0;
    return false;
  };
  return place(0) ? grid : null;
}

function kakuroClues(cells, fill) {
  const clueMap = new Map();
  for (const run of kakuroRunsOf(cells)) {
    const key = `${run.row},${run.column}`;
    const clue = clueMap.get(key) ?? { row: run.row, column: run.column };
    clue[run.dir] = run.cells.reduce((sum, [r, c]) => sum + fill[r][c], 0);
    clueMap.set(key, clue);
  }
  return [...clueMap.values()].sort((a, b) => a.row - b.row || a.column - b.column);
}

/** A white cell can turn black only if every remaining white cell still sits in an across and a down run of two or more. */
function kakuroCanBlacken(cells, r, c) {
  const n = cells.length;
  cells[r][c] = '#';
  let ok = true;
  for (let i = 0; i < n && ok; i += 1) for (let j = 0; j < n && ok; j += 1) {
    if (cells[i][j] === '#') continue;
    let h = 1, v = 1;
    for (let x = j - 1; x >= 0 && cells[i][x] !== '#'; x -= 1) h += 1;
    for (let x = j + 1; x < n && cells[i][x] !== '#'; x += 1) h += 1;
    for (let y = i - 1; y >= 0 && cells[y][j] !== '#'; y -= 1) v += 1;
    for (let y = i + 1; y < n && cells[y][j] !== '#'; y += 1) v += 1;
    if (h < 2 || v < 2) ok = false;
  }
  cells[r][c] = '';
  return ok;
}

function kakuroRecord(spec, rand) {
  const n = spec.n;
  // Size floor: the grid keeps enough white cells that the sheet never shrinks into a fragment.
  const minWhites = Math.max(spec.pattern.minWhites, { 3: 4, 4: 6, 5: 8, 6: 12, 7: 14, 8: 18 }[n]);
  for (let attempt = 0; attempt < 4000; attempt += 1) {
    let cells = kakuroPattern({ ...spec.pattern, minWhites }, n, rand);
    if (!cells) continue;
    const fill = randomKakuroFill(cells, rand);
    if (!fill) continue;
    // Information is added by splitting runs: blacken whites (keeping every run at least two cells long) until the
    // solver reports one solution. The fill stays a valid answer key because only cells are removed from it.
    for (let step = 0; step < 300; step += 1) {
      const clues = kakuroClues(cells, fill);
      const solved = solveKakuro(cells.map(row => row.map(v => (v === '#' ? '#' : ''))), clues, { limit: 2, maxNodes: 200000 });
      if (solved.count === 1) {
        const runs = kakuroRunsOf(cells);
        const whiteCount = cells.flat().filter(v => v === '').length;
        const longest = Math.max(...runs.map(run => run.cells.length));
        const sample = runs.filter(run => run.cells.length >= 2).sort((a, b) => b.cells.length - a.cells.length)[0];
        const sampleSum = clues.find(c => c.row === sample.row && c.column === sample.column)[sample.dir];
        return {
          grid: cells.map(row => row.map(v => (v === '#' ? '#' : ''))), clues, solution: solved.solution,
          whiteCount, sumRunCount: runs.length, longest,
          sample: { dir: sample.dir, length: sample.cells.length, sum: sampleSum, row: sample.row, column: sample.column },
        };
      }
      // Prefer a cell where two competing solutions disagree: removing it targets the ambiguity directly.
      const whites = [];
      for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (cells[r][c] === '') whites.push([r, c]);
      if (whites.length <= minWhites) break;
      const [first, second] = solved.solutions ?? [];
      const differing = first && second ? whites.filter(([r, c]) => first[r][c] !== second[r][c]) : [];
      // If no disagreeing cell can go black safely, any other white cell may still split a run.
      const choice = shuffle(differing, rand).find(([r, c]) => kakuroCanBlacken(cells, r, c))
        ?? shuffle(whites, rand).find(([r, c]) => kakuroCanBlacken(cells, r, c));
      if (!choice) break;
      cells[choice[0]][choice[1]] = '#';
    }
  }
  throw new Error(`${spec.slug}: no unique kakuro grid`);
}

// ---------- Futoshiki ----------------------------------------------------------------------------------------

function futoshikiRecord(spec, rand) {
  const n = spec.n;
  const latin = solveFutoshiki(n, blank(n), [], { limit: 1, rand }).solution;
  const pairs = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
    if (c + 1 < n) pairs.push({ a: [r, c], b: [r, c + 1], sign: latin[r][c] < latin[r][c + 1] ? '<' : '>', kind: 'horizontal' });
    if (r + 1 < n) pairs.push({ a: [r, c], b: [r + 1, c], sign: latin[r][c] < latin[r + 1][c] ? '<' : '>', kind: 'vertical' });
  }
  const preferred = (ineq) => {
    if (spec.prefer === 'horizontal') return ineq.kind === 'horizontal';
    if (spec.prefer === 'vertical') return ineq.kind === 'vertical';
    if (spec.prefer === 'edge') return [ineq.a, ineq.b].some(([r, c]) => r === 0 || c === 0 || r === n - 1 || c === n - 1);
    if (spec.prefer === 'central') return [ineq.a, ineq.b].every(([r, c]) => r > 0 && c > 0 && r < n - 1 && c < n - 1);
    return false;
  };
  // Keep preferred inequalities longest: removal tries the others first.
  const ordered = shuffle(pairs, rand).sort((x, y) => Number(preferred(x)) - Number(preferred(y)));
  let inequalities = pairs.slice();
  let givens = blank(n);
  const cellsAll = shuffle(Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n]), rand);
  const unique = () => solveFutoshiki(n, givens, inequalities, { limit: 2 }).count === 1;
  // Start from the full inequality set and ask for givens only if the inequalities alone leave ambiguity.
  for (const [r, c] of cellsAll) {
    if (unique() || givens.flat().filter(Boolean).length >= spec.givens) break;
    givens[r][c] = String(latin[r][c]);
  }
  if (!unique()) {
    givens = blank(n);
    for (const [r, c] of cellsAll) { givens[r][c] = String(latin[r][c]); if (unique()) break; }
  }
  // Reduce: drop inequalities first (non-preferred first), then givens, while the solution stays unique.
  // A futoshiki keeps at least one sign per row or column, so the board always carries inequalities.
  for (const ineq of ordered) {
    if (inequalities.length <= n) break;
    const trial = inequalities.filter(x => x !== ineq);
    const saved = inequalities;
    inequalities = trial;
    if (!unique()) inequalities = saved;
  }
  for (const [r, c] of shuffle(cellsAll, rand)) {
    const keep = givens[r][c];
    if (!keep) continue;
    if (givens.flat().filter(Boolean).length <= spec.minGivens) break;
    givens[r][c] = '';
    if (!unique()) givens[r][c] = keep;
  }
  if (!unique()) throw new Error(`${spec.slug}: futoshiki not unique`);
  const solved = solveFutoshiki(n, givens, inequalities, { limit: 2 });
  return { grid: givens, inequalities: inequalities.map(({ a, b, sign }) => ({ a, b, sign })).sort((x, y) => x.a[0] - y.a[0] || x.a[1] - y.a[1] || x.b[0] - y.b[0] || x.b[1] - y.b[1]), solution: solved.solution };
}

// ---------- Binary -------------------------------------------------------------------------------------------

function binaryRecord(spec, rand) {
  const n = spec.n;
  const full = solveBinary(blank(n), { limit: 1, rand }).solution;
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n]), rand);
  const puzzle = blank(n).map((row, r) => row.map((_, c) => full[r][c]));
  let givens = n * n;
  for (const [r, c] of cells) {
    if (givens <= spec.minGivens) break;
    const keep = puzzle[r][c];
    puzzle[r][c] = '';
    if (solveBinary(puzzle, { limit: 2 }).count !== 1) puzzle[r][c] = keep;
    else givens -= 1;
  }
  const solved = solveBinary(puzzle, { limit: 2 });
  if (solved.count !== 1) throw new Error(`${spec.slug}: binary not unique`);
  return { grid: puzzle, solution: solved.solution };
}

// ---------- Slot specs ---------------------------------------------------------------------------------------

const KAKURO_PATTERNS = {
  short: { black: 0.36, maxRun: 3, minWhites: 4 },
  mixed: { black: 0.3, maxRun: 5, minWhites: 6 },
  long: { black: 0.24, maxRun: 6, minWhites: 8 },
  exact3: { black: 0.22, maxRun: 3, minWhites: 4 },
  asymmetric: { black: 0.32, maxRun: 5, minWhites: 6, asymmetric: true },
};

const SPECS = {
  // P01 sudoku (plan slots 15–20).
  'sudoku-4x4-mixed-region-practice': { family: 'sudoku', n: 4, regions: true, tier: 'starter' },
  'sudoku-6x6-two-by-three-introduction': { family: 'sudoku', n: 6, tier: 'starter' },
  'sudoku-6x6-region-scanning': { family: 'sudoku', n: 6, tier: 'steady' },
  'sudoku-6x6-hidden-singles': { family: 'sudoku', n: 6, tier: 'considered' },
  'sudoku-9x9-classic-easy-to-hard': { family: 'sudoku', n: 9, tier: 'steady' },
  'sudoku-6x6-balanced-clue-layout': { family: 'sudoku', n: 6, tier: 'steady' },
  // P05 kakuro (plan slots 01–20).
  'kakuro-two-cell-sums-introduction': { family: 'kakuro', n: 3, pattern: KAKURO_PATTERNS.short },
  'kakuro-three-cell-sums-introduction': { family: 'kakuro', n: 4, pattern: KAKURO_PATTERNS.exact3 },
  'kakuro-distinct-digit-sum-practice': { family: 'kakuro', n: 4, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-5x5-crossing-starter': { family: 'kakuro', n: 5, pattern: KAKURO_PATTERNS.short },
  'kakuro-5x5-short-run-grid': { family: 'kakuro', n: 5, pattern: KAKURO_PATTERNS.short },
  'kakuro-5x5-edge-crossing-grid': { family: 'kakuro', n: 5, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-5x5-mixed-sums': { family: 'kakuro', n: 5, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-6x6-two-cell-focus': { family: 'kakuro', n: 6, pattern: KAKURO_PATTERNS.short },
  'kakuro-6x6-three-cell-focus': { family: 'kakuro', n: 6, pattern: KAKURO_PATTERNS.exact3 },
  'kakuro-6x6-mixed-run-focus': { family: 'kakuro', n: 6, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-6x6-asymmetric-grid': { family: 'kakuro', n: 6, pattern: KAKURO_PATTERNS.asymmetric },
  'kakuro-7x7-low-sum-combinations': { family: 'kakuro', n: 7, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-7x7-high-sum-combinations': { family: 'kakuro', n: 7, pattern: KAKURO_PATTERNS.long },
  'kakuro-7x7-forced-crossing-digits': { family: 'kakuro', n: 7, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-7x7-mixed-combinations': { family: 'kakuro', n: 7, pattern: KAKURO_PATTERNS.asymmetric },
  'kakuro-8x8-long-run-introduction': { family: 'kakuro', n: 8, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-8x8-alternating-run-lengths': { family: 'kakuro', n: 8, pattern: KAKURO_PATTERNS.mixed },
  'kakuro-8x8-sparse-crossing-structure': { family: 'kakuro', n: 8, pattern: KAKURO_PATTERNS.long },
  'kakuro-8x8-dense-crossing-structure': { family: 'kakuro', n: 8, pattern: KAKURO_PATTERNS.short },
  'kakuro-mixed-size-cross-sum-sampler': { family: 'kakuro', n: 6, pattern: KAKURO_PATTERNS.mixed },
  // P06 futoshiki (plan slots 01–20).
  'futoshiki-4x4-inequality-orientation': { family: 'futoshiki', n: 4, prefer: 'horizontal', givens: 2, minGivens: 0 },
  'futoshiki-4x4-row-chains': { family: 'futoshiki', n: 4, prefer: 'horizontal', givens: 1, minGivens: 0 },
  'futoshiki-4x4-column-chains': { family: 'futoshiki', n: 4, prefer: 'vertical', givens: 1, minGivens: 0 },
  'futoshiki-4x4-edge-constraints': { family: 'futoshiki', n: 4, prefer: 'edge', givens: 2, minGivens: 0 },
  'futoshiki-4x4-central-constraints': { family: 'futoshiki', n: 4, prefer: 'central', givens: 2, minGivens: 0 },
  'futoshiki-4x4-sparse-givens': { family: 'futoshiki', n: 4, prefer: 'none', givens: 0, minGivens: 0 },
  'futoshiki-4x4-mixed-comparisons': { family: 'futoshiki', n: 4, prefer: 'none', givens: 2, minGivens: 0 },
  'futoshiki-5x5-first-latin-square': { family: 'futoshiki', n: 5, prefer: 'none', givens: 3, minGivens: 0 },
  'futoshiki-5x5-horizontal-chains': { family: 'futoshiki', n: 5, prefer: 'horizontal', givens: 2, minGivens: 0 },
  'futoshiki-5x5-vertical-chains': { family: 'futoshiki', n: 5, prefer: 'vertical', givens: 2, minGivens: 0 },
  'futoshiki-5x5-crossing-chains': { family: 'futoshiki', n: 5, prefer: 'none', givens: 1, minGivens: 0 },
  'futoshiki-5x5-few-numeral-givens': { family: 'futoshiki', n: 5, prefer: 'none', givens: 1, minGivens: 0 },
  'futoshiki-5x5-asymmetric-constraints': { family: 'futoshiki', n: 5, prefer: 'edge', givens: 2, minGivens: 0 },
  'futoshiki-5x5-corner-led-deductions': { family: 'futoshiki', n: 5, prefer: 'edge', givens: 2, minGivens: 0 },
  'futoshiki-6x6-row-exclusions': { family: 'futoshiki', n: 6, prefer: 'horizontal', givens: 3, minGivens: 0 },
  'futoshiki-6x6-column-exclusions': { family: 'futoshiki', n: 6, prefer: 'vertical', givens: 3, minGivens: 0 },
  'futoshiki-6x6-long-inequality-chain': { family: 'futoshiki', n: 6, prefer: 'horizontal', givens: 2, minGivens: 0 },
  'futoshiki-6x6-disconnected-clue-groups': { family: 'futoshiki', n: 6, prefer: 'central', givens: 2, minGivens: 0 },
  'futoshiki-6x6-mixed-deductions': { family: 'futoshiki', n: 6, prefer: 'none', givens: 2, minGivens: 0 },
  'futoshiki-mixed-size-inequality-sampler': { family: 'futoshiki', n: 5, prefer: 'none', givens: 2, minGivens: 0 },
  // P07 binary (plan slots 01–20).
  'binary-puzzles-4x4-equal-count-introduction': { family: 'binary', n: 4, minGivens: 6 },
  'binary-puzzles-4x4-no-three-introduction': { family: 'binary', n: 4, minGivens: 5 },
  'binary-puzzles-4x4-row-comparison': { family: 'binary', n: 4, minGivens: 6 },
  'binary-puzzles-4x4-column-comparison': { family: 'binary', n: 4, minGivens: 5 },
  'binary-puzzles-4x4-mixed-starter': { family: 'binary', n: 4, minGivens: 5 },
  'binary-puzzles-6x6-paired-symbols': { family: 'binary', n: 6, minGivens: 14 },
  'binary-puzzles-6x6-separated-identical-symbols': { family: 'binary', n: 6, minGivens: 14 },
  'binary-puzzles-6x6-row-balancing': { family: 'binary', n: 6, minGivens: 13 },
  'binary-puzzles-6x6-column-balancing': { family: 'binary', n: 6, minGivens: 13 },
  'binary-puzzles-6x6-row-uniqueness': { family: 'binary', n: 6, minGivens: 12 },
  'binary-puzzles-6x6-column-uniqueness': { family: 'binary', n: 6, minGivens: 12 },
  'binary-puzzles-6x6-edge-led-reasoning': { family: 'binary', n: 6, minGivens: 14 },
  'binary-puzzles-8x8-balanced-clue-spread': { family: 'binary', n: 8, minGivens: 26 },
  'binary-puzzles-8x8-sparse-center': { family: 'binary', n: 8, minGivens: 22 },
  'binary-puzzles-8x8-dense-center': { family: 'binary', n: 8, minGivens: 30 },
  'binary-puzzles-8x8-mixed-line-comparisons': { family: 'binary', n: 8, minGivens: 26 },
  'binary-puzzles-8x8-asymmetric-givens': { family: 'binary', n: 8, minGivens: 26 },
  'binary-puzzles-10x10-longer-line-reasoning': { family: 'binary', n: 10, minGivens: 44 },
  'binary-puzzles-10x10-mixed-deductions': { family: 'binary', n: 10, minGivens: 48 },
  'binary-puzzles-mixed-size-sampler': { family: 'binary', n: 6, minGivens: 15 },
};

const PROMPT_TEXT = {};

function rulesFor(family, n) {
  if (family === 'kakuro') return `Write digits 1–9 in the white cells. An arrow beside a clue sums the white run it points to: → for the row, ↓ for the column. A digit may not repeat inside one run.`;
  if (family === 'futoshiki') return `Place 1–${n} once in each row and each column. A < or > sign between two cells is exact: < means the cell on the left, or above, is smaller; > means it is larger.`;
  if (family === 'binary') return `Fill every blank with 0 or 1. Each row and each column holds ${n / 2} zeros and ${n / 2} ones. Never place three equal digits side by side. No two rows match, and no two columns match.`;
  return '';
}

function kakuroSummary(spec, rec, focus) {
  return `${focus}: a ${spec.n}×${spec.n} cross-sum grid with ${rec.whiteCount} white cells, ${rec.sumRunCount} clued runs and a longest run of ${rec.longest} cells; one solution.`;
}

function build(plan) {
  const records = [];
  for (const category of plan.categories.filter(c => LEAVES.includes(c.id))) {
    for (const activity of category.activities) {
      // P01-01..14 already live in their own source files; P01-15..20 are the six sudoku slots this batch builds.
      // Selection is by slot id, not status, so the plan's status changes never drop a slot from the batch.
      if (category.id === 'P01' && !/^P01-(1[5-9]|20)$/u.test(activity.id)) continue;
      const spec = SPECS[activity.slug];
      if (!spec) throw new Error(`no generator spec for ${activity.slug}`);
      const rand = prng(hash(activity.slug));
      const base = { leafId: category.id, slotId: activity.id, slug: activity.slug, title: activity.title };
      // The plan's brief names each slot's focus; it opens every summary so no two sheets share one.
      const focus = (activity.brief ?? activity.title).replace(/^[^:]+:\s*/u, '');
      const focusText = `${focus.charAt(0).toUpperCase()}${focus.slice(1)}`;
      if (spec.family === 'sudoku') {
        const rec = sudokuRecord(spec, rand);
        const { givens, solution, ...sheet } = rec;
        const shape = rec.regions ? 'irregular regions in place of boxes' : `${spec.n === 4 ? '2×2' : spec.n === 6 ? '2×3' : '3×3'} boxes marked with heavy lines`;
        records.push({
          ...base,
          sheetType: 'sudoku',
          summary: `${focusText}: a ${spec.n}×${spec.n} sudoku with ${givens} given digits, a ${rec.difficulty} starting point, and ${shape}.`,
          instructions: `Fill every blank with a digit from 1 to ${spec.n}. Each row and each column must hold every digit once, and so must each ${rec.regions ? 'irregular region' : 'box'}. Given digits stay where they are.`,
          prompts: [openingPrompt(rec.grid), 'Work through the rows and columns with the fewest blanks first, then check each box or region.'],
          ...sheet,
          answers: sheet.answers,
        });
      } else if (spec.family === 'kakuro') {
        const rec = kakuroRecord(spec, rand);
        const sample = rec.sample ? `The ${rec.sample.length}-cell ${rec.sample.dir} run beside the clue in row ${rec.sample.row + 1}, column ${rec.sample.column + 1}, sums to ${rec.sample.sum}.` : '';
        const answers = rec.solution.map((row, r) => {
          const digits = row.filter(v => v !== '#');
          return `Row ${r + 1}: ${digits.length ? digits.join(' · ') : 'no white cells'}`;
        });
        records.push({ ...base, summary: kakuroSummary(spec, rec, focusText), instructions: rulesFor('kakuro', spec.n), prompts: [sample || 'Start with the clue that has the fewest cells.', 'Check every row total, every column total, and the no-repeat rule before you finish.'], answers, activity: { type: 'kakuro', grid: rec.grid, clues: rec.clues, solution: rec.solution } });
      } else if (spec.family === 'futoshiki') {
        const rec = futoshikiRecord(spec, rand);
        const answers = rec.solution.map((row, r) => `Row ${r + 1}: ${row.join(' ')}`);
        const givenCount = rec.grid.flat().filter(Boolean).length;
        records.push({ ...base, summary: `${focusText}: a ${spec.n}×${spec.n} futoshiki with ${rec.inequalities.length} exact < and > signs and ${givenCount} given digit${givenCount === 1 ? '' : 's'}; the Latin square has one solution.`, instructions: rulesFor('futoshiki', spec.n), prompts: [`Mark the digits each row still needs before comparing the signs.`, `Check every < and > sign against the finished row and column.`], answers, activity: { type: 'futoshiki', grid: rec.grid, inequalities: rec.inequalities, solution: rec.solution } });
      } else if (spec.family === 'binary') {
        const rec = binaryRecord(spec, rand);
        const answers = rec.solution.map((row, r) => `Row ${r + 1}: ${row.join(' ')}`);
        const givenCount = rec.grid.flat().filter(v => v !== '').length;
        records.push({ ...base, summary: `${focusText}: a ${spec.n}×${spec.n} binary grid with ${givenCount} starting digits; every row and column keeps the equal-count, no-three and no-repeat rules.`, instructions: rulesFor('binary', spec.n), prompts: [`Start with the line that already holds ${spec.n / 2} of one digit.`, `Test each blank by asking whether it would create three equal digits in a row or column.`], answers, activity: { type: 'binary', grid: rec.grid, solution: rec.solution } });
      }
    }
  }
  return records;
}

const plan = JSON.parse(readFileSync(PLAN, 'utf8'));
const records = build(plan);
const json = `${JSON.stringify(records, null, 2)}\n`;
if (process.argv.includes('--check')) {
  let committed = '';
  try { committed = readFileSync(OUT, 'utf8'); } catch { /* missing file */ }
  if (committed !== json) { console.error('logic-leaf-batch.json is stale; run node scripts/generate-p01-p05-p06-p07-batches.mjs'); process.exit(1); }
  console.log(`logic-leaf-batch.json is current (${records.length} records)`);
} else {
  writeFileSync(OUT, json);
  console.log(`wrote ${records.length} records to src/content/logic-leaf-batch.json`);
}
