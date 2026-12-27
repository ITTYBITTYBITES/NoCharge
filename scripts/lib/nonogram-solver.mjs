// Line-propagation nonogram solver used by the batch generator. Cells: 1 filled, 0 empty, -1 unknown.
// It enumerates line candidates per clue and branches only when propagation stalls.

export function runsOf(line) {
  const runs = [];
  let count = 0;
  for (const cell of line) {
    if (cell === 1) count += 1;
    else if (count) { runs.push(count); count = 0; }
  }
  if (count) runs.push(count);
  return runs;
}

const candidateCache = new Map();
export function lineCandidates(length, clue) {
  const key = `${length}:${clue.join(',')}`;
  if (candidateCache.has(key)) return candidateCache.get(key);
  const out = [];
  for (let bits = 0; bits < 2 ** length; bits += 1) {
    const line = Array.from({ length }, (_, i) => (bits >> i) & 1);
    if (runsOf(line).join(',') === clue.join(',')) out.push(line);
  }
  candidateCache.set(key, out);
  return out;
}

/** Returns { contradiction, grid } after propagating every row and column to a fixed point. */
function propagate(grid, rowClues, colClues) {
  const rows = rowClues.length, cols = colClues.length;
  let changed = true;
  while (changed) {
    changed = false;
    const lines = [];
    for (let r = 0; r < rows; r += 1) lines.push({ cells: grid[r].slice(), clue: rowClues[r], set: (i, v) => { grid[r][i] = v; } });
    for (let c = 0; c < cols; c += 1) lines.push({ cells: Array.from({ length: rows }, (_, r) => grid[r][c]), clue: colClues[c], set: (i, v) => { grid[i][c] = v; } });
    for (const line of lines) {
      const candidates = lineCandidates(line.cells.length, line.clue).filter(candidate => candidate.every((v, i) => line.cells[i] === -1 || line.cells[i] === v));
      if (!candidates.length) return { contradiction: true, grid };
      for (let i = 0; i < line.cells.length; i += 1) {
        if (line.cells[i] !== -1) continue;
        const first = candidates[0][i];
        if (candidates.every(candidate => candidate[i] === first)) { line.set(i, first); changed = true; }
      }
    }
  }
  return { contradiction: false, grid };
}

/** Counts solutions up to `limit`; `lineOnly` is true when propagation alone fixes every cell. */
export function solveNonogram(rowClues, colClues, limit = 2) {
  const rows = rowClues.length, cols = colClues.length;
  const solutions = [];
  let lineOnly = null;
  const search = (grid, depth) => {
    if (solutions.length >= limit) return;
    const result = propagate(grid, rowClues, colClues);
    if (result.contradiction) return;
    const g = result.grid;
    const unknown = g.flatMap((row, r) => row.map((v, c) => (v === -1 ? [r, c] : null))).filter(Boolean);
    if (!unknown.length) {
      if (depth === 0) lineOnly = true;
      solutions.push(g.map(row => row.join('')));
      return;
    }
    if (depth === 0) lineOnly = false;
    const [r, c] = unknown[0];
    for (const v of [1, 0]) {
      const next = g.map(row => row.slice());
      next[r][c] = v;
      search(next, depth + 1);
    }
  };
  search(Array.from({ length: rows }, () => Array(cols).fill(-1)), 0);
  return { solutions, lineOnly: lineOnly === true };
}

export function cluesFromPicture(rows) {
  const cols = rows[0].length;
  const grid = rows.map(row => [...row].map(ch => (ch === '#' ? 1 : 0)));
  return {
    rowClues: grid.map(runsOf),
    colClues: Array.from({ length: cols }, (_, c) => runsOf(grid.map(row => row[c]))),
  };
}
