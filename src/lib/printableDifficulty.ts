import type { PrintableDifficulty } from '../content/schemas';

/**
 * Data-derived puzzle difficulty.
 *
 * The tier is computed from the authored puzzle instead of being typed in by
 * hand: it measures how many placements are already available when the solver
 * first looks at the grid (naked singles). A puzzle with many immediate
 * placements opens quickly; one with few requires scanning several units first.
 * Keeping the rule here means a later batch of puzzles cannot label two
 * comparable sheets differently, and the release test can recompute every
 * label from the grid.
 */
export const PRINTABLE_DIFFICULTY_LABELS: Readonly<Record<PrintableDifficulty, string>> = {
  starter: 'Starter',
  steady: 'Steady',
  considered: 'Considered',
};

/** 4x4, 6x6 and 9x9 box shapes, matching the published sudoku validators. */
function boxShape(size: number): readonly [number, number] | null {
  if (size === 4) return [2, 2];
  if (size === 6) return [2, 3];
  if (size === 9) return [3, 3];
  return null;
}

function candidatesFor(grid: readonly (readonly string[])[], row: number, column: number): number[] {
  const size = grid.length;
  const used = new Set<number>();
  for (let index = 0; index < size; index += 1) {
    const across = Number(grid[row]?.[index]);
    const down = Number(grid[index]?.[column]);
    if (across) used.add(across);
    if (down) used.add(down);
  }
  const [boxRows, boxCols] = boxShape(size) ?? [0, 0];
  const startRow = Math.floor(row / boxRows) * boxRows;
  const startColumn = Math.floor(column / boxCols) * boxCols;
  for (let r = startRow; r < startRow + boxRows; r += 1) {
    for (let c = startColumn; c < startColumn + boxCols; c += 1) {
      const value = Number(grid[r]?.[c]);
      if (value) used.add(value);
    }
  }
  return Array.from({ length: size }, (_, index) => index + 1).filter((value) => !used.has(value));
}

export interface SudokuDifficultyReading {
  difficulty: PrintableDifficulty;
  /** Empty cells that already have exactly one legal digit. */
  immediatePlacements: number;
  emptyCells: number;
  givenCells: number;
}

/**
 * Reads the difficulty of a sudoku grid. Returns null when the grid is not a
 * square sudoku with a supported box shape, so callers can validate instead of
 * guessing a tier.
 */
export function readSudokuDifficulty(grid: readonly (readonly string[])[] | undefined): SudokuDifficultyReading | null {
  if (!grid?.length || !boxShape(grid.length)) return null;
  const size = grid.length;
  if (grid.some((row) => row.length !== size)) return null;
  let immediatePlacements = 0;
  let emptyCells = 0;
  let givenCells = 0;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (grid[row]?.[column]) { givenCells += 1; continue; }
      emptyCells += 1;
      if (candidatesFor(grid, row, column).length === 1) immediatePlacements += 1;
    }
  }
  if (!emptyCells) return null;
  // Ratios are compared with integers so the tier boundary cannot drift with
  // floating-point rounding: 3/5 of the blanks open at once is a starter sheet,
  // 45% is steady, and fewer than that asks the solver to scan units first.
  const difficulty: PrintableDifficulty = immediatePlacements * 20 >= emptyCells * 12
    ? 'starter'
    : immediatePlacements * 20 >= emptyCells * 9
      ? 'steady'
      : 'considered';
  return { difficulty, immediatePlacements, emptyCells, givenCells };
}

/** One printed sentence, so every sheet states its tier the same way. */
export function printableDifficultyLabel(reading: SudokuDifficultyReading): string {
  return `${PRINTABLE_DIFFICULTY_LABELS[reading.difficulty]} · ${reading.givenCells} given digit${reading.givenCells === 1 ? '' : 's'}, ${reading.immediatePlacements} of ${reading.emptyCells} blanks open at a glance`;
}
