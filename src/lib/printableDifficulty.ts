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

/** Cell region test: standard boxes, or the authored irregular regions when a jigsaw map is supplied. */
function regionTest(size: number, regions?: readonly (readonly string[])[]): (r1: number, c1: number, r2: number, c2: number) => boolean {
  if (regions) return (r1, c1, r2, c2) => regions[r1]?.[c1] === regions[r2]?.[c2];
  const [boxRows, boxCols] = boxShape(size) ?? [0, 0];
  return (r1, c1, r2, c2) => Math.floor(r1 / boxRows) === Math.floor(r2 / boxRows) && Math.floor(c1 / boxCols) === Math.floor(c2 / boxCols);
}

function candidatesFor(grid: readonly (readonly string[])[], row: number, column: number, sameRegion: (r1: number, c1: number, r2: number, c2: number) => boolean): number[] {
  const size = grid.length;
  const used = new Set<number>();
  for (let index = 0; index < size; index += 1) {
    const across = Number(grid[row]?.[index]);
    const down = Number(grid[index]?.[column]);
    if (across) used.add(across);
    if (down) used.add(down);
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!sameRegion(row, column, r, c)) continue;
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
export function readSudokuDifficulty(grid: readonly (readonly string[])[] | undefined, regions?: readonly (readonly string[])[]): SudokuDifficultyReading | null {
  if (!grid?.length || (!regions && !boxShape(grid.length))) return null;
  const size = grid.length;
  if (grid.some((row) => row.length !== size)) return null;
  if (regions && (regions.length !== size || regions.some((row) => row.length !== size))) return null;
  const sameRegion = regionTest(size, regions);
  let immediatePlacements = 0;
  let emptyCells = 0;
  let givenCells = 0;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (grid[row]?.[column]) { givenCells += 1; continue; }
      emptyCells += 1;
      if (candidatesFor(grid, row, column, sameRegion).length === 1) immediatePlacements += 1;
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
