import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { printableEntries } = await server.ssrLoadModule('/src/content/printables.ts');
  const { sudokuPuzzleIssue, validateContentRegistry } = await server.ssrLoadModule('/src/content/registry.ts');
  const { readSudokuDifficulty, printableDifficultyLabel } = await server.ssrLoadModule('/src/lib/printableDifficulty.ts');
  const sudoku = printableEntries.filter(entry => entry.sheetType === 'sudoku' || entry.sheetType === 'mini-sudoku');
  // Fourteen existing sudoku and mini-sudoku sheets plus the six Prompt 4 P01 slots (4×4 jigsaw, 6×6 and 9×9 classics).
  assert.equal(sudoku.length, 20, 'expected twenty sudoku and mini-sudoku records');
  const sizes = new Set(sudoku.map(entry => entry.sheetData.grid.length));
  assert.ok(sizes.has(4) && sizes.has(6) && sizes.has(9), 'the sudoku set covers 4×4, 6×6 and 9×9 grids');
  assert.ok(sudoku.some(entry => entry.sheetData.regions), 'at least one sudoku sheet uses an irregular region map');

  for (const entry of sudoku) {
    assert.ok(entry.sheetData?.grid, `${entry.slug} has no authored grid`);
    assert.ok(entry.sheetData?.answers?.length, `${entry.slug} has no answer key`);
    assert.equal(sudokuPuzzleIssue(entry), undefined, `${entry.slug}: ${sudokuPuzzleIssue(entry)}`);
  }

  // Every puzzle renders its own givens: no two records share the same DOM grid.
  const fingerprints = sudoku.map(entry => JSON.stringify(entry.sheetData.grid));
  assert.equal(new Set(fingerprints).size, sudoku.length, 'two sudoku records render the same grid');

  // No two records may share a clue mask (same filled positions, renamed digits).
  const masks = sudoku.map(entry => entry.sheetData.grid.flat().map(cell => (cell ? '1' : '0')).join(''));
  assert.equal(new Set(masks).size, sudoku.length, 'two sudoku records share a clue mask');

  // Botanical sheets carry a puzzle-specific opening instead of one copied block:
  // distinct instructions, distinct starting tips and a difficulty tier that is
  // recomputed from the grid rather than trusted.
  const botanical = sudoku.filter(entry => entry.publishedAt === '2026-12-09' && entry.slug.endsWith('-4x4-sudoku'));
  assert.equal(botanical.length, 8, 'the botanical set is eight 4x4 sheets');
  assert.equal(new Set(botanical.map(entry => entry.instructions)).size, 8, 'no two botanical sheets share an instruction block');
  for (const entry of botanical) {
    assert.equal(entry.sheetData.prompts.length, 2, `${entry.slug} carries two starting tips`);
    assert.ok(entry.sheetData.prompts.every(prompt => !/fewest gaps|Check every box before checking the answer/iu.test(prompt)), `${entry.slug} drops the copied filler prompt`);
    assert.ok(!entry.sheetData.prompts.some(prompt => entry.instructions.includes(prompt)), `${entry.slug} tips are not a restatement of the instructions`);
    const reading = readSudokuDifficulty(entry.sheetData.grid);
    assert.ok(reading, `${entry.slug} has a readable grid`);
    assert.equal(entry.sheetData.difficulty, reading.difficulty, `${entry.slug} declares the tier its grid reads`);
    assert.ok(printableDifficultyLabel(reading).startsWith(reading.difficulty === 'starter' ? 'Starter' : reading.difficulty === 'steady' ? 'Steady' : 'Considered'));
  }
  assert.ok(new Set(botanical.map(entry => entry.sheetData.prompts[0])).size === 8, 'every botanical sheet opens with a different tip');
  assert.ok(new Set(botanical.map(entry => entry.sheetData.difficulty)).size >= 2, 'the botanical set spreads across difficulty tiers');
  // A tier that does not match the grid is a publication error, not a label.
  const mislabelled = { ...botanical[0], sheetData: { ...botanical[0].sheetData, difficulty: botanical[0].sheetData.difficulty === 'starter' ? 'considered' : 'starter' } };
  assert.ok(validateContentRegistry([mislabelled]).some(issue => /does not match the grid reading/u.test(issue.message)), 'a mislabelled difficulty fails publication');

  // The validator must reject broken puzzles.
  const base = sudoku.find(entry => entry.slug === 'mini-4x4-sudoku');
  const withGrid = (grid, answers = base.sheetData.answers) => ({ ...base, sheetData: { ...base.sheetData, grid, answers } });
  assert.match(sudokuPuzzleIssue({ ...base, sheetData: { ...base.sheetData, answers: undefined } }), /require an authored grid/);
  assert.match(sudokuPuzzleIssue(withGrid([['2', '2', '', ''], ['3', '4', '', ''], ['', '', '4', '3'], ['', '', '2', '']])), /givens must match/);
  assert.match(sudokuPuzzleIssue(withGrid(base.sheetData.grid, ['1 2 3 4 / 3 4 1 2 / 2 1 4 3 / 4 3 1 2'])), /columns|boxes|complete grid/);
  assert.match(sudokuPuzzleIssue(withGrid(base.sheetData.grid, ['1 2 3 4 / 3 4 1 2 / 2 1 4 3'])), /complete grid/);
  console.log(`sudoku printables: ${sudoku.length} records, distinct grids and clue masks, givens, answer keys, per-sheet openings and grid-derived difficulty tiers valid`);
} finally {
  await server.close();
}
