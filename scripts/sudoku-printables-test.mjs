import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { printableEntries } = await server.ssrLoadModule('/src/content/printables.ts');
  const { sudokuPuzzleIssue } = await server.ssrLoadModule('/src/content/registry.ts');
  const sudoku = printableEntries.filter(entry => entry.sheetType === 'sudoku' || entry.sheetType === 'mini-sudoku');
  assert.equal(sudoku.length, 14, 'expected fourteen sudoku and mini-sudoku records');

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

  // The validator must reject broken puzzles.
  const base = sudoku.find(entry => entry.slug === 'mini-4x4-sudoku');
  const withGrid = (grid, answers = base.sheetData.answers) => ({ ...base, sheetData: { ...base.sheetData, grid, answers } });
  assert.match(sudokuPuzzleIssue({ ...base, sheetData: { ...base.sheetData, answers: undefined } }), /require an authored grid/);
  assert.match(sudokuPuzzleIssue(withGrid([['2', '2', '', ''], ['3', '4', '', ''], ['', '', '4', '3'], ['', '', '2', '']])), /givens must match/);
  assert.match(sudokuPuzzleIssue(withGrid(base.sheetData.grid, ['1 2 3 4 / 3 4 1 2 / 2 1 4 3 / 4 3 1 2'])), /columns|boxes|complete grid/);
  assert.match(sudokuPuzzleIssue(withGrid(base.sheetData.grid, ['1 2 3 4 / 3 4 1 2 / 2 1 4 3'])), /complete grid/);
  console.log(`sudoku printables: ${sudoku.length} records, distinct grids and clue masks, givens and answer keys valid`);
} finally {
  await server.close();
}
