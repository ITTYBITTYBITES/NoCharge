import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { filterPrintableEntries, suggestPrintableEntries } = await vite.ssrLoadModule('/src/content/printableSearch.ts');
  const { searchSite, suggestSearches } = await vite.ssrLoadModule('/src/search/index.ts');
  const { getPublishedBySection } = await vite.ssrLoadModule('/src/content/registry.ts');
  const entries = getPublishedBySection('printables');

  // Synonym map (spec Part 1c): misspellings and aliases resolve to canonical terms.
  assert.ok(filterPrintableEntries(entries, 'soduku').length > 0, 'soduku -> sudoku');
  assert.ok(filterPrintableEntries(entries, 'suduko').length > 0, 'suduko -> sudoku');
  assert.ok(filterPrintableEntries(entries, 'kakuru').length > 0, 'kakuru -> kakuro');
  assert.ok(filterPrintableEntries(entries, 'wordsearch').length > 0, 'wordsearch -> word search');
  assert.ok(filterPrintableEntries(entries, 'tictactoe').length > 0, 'tictactoe -> tic-tac-toe');

  // Damerau-Levenshtein typo tolerance.
  assert.ok(filterPrintableEntries(entries, 'sudokku').length > 0, 'one-edit typo matches');
  assert.ok(filterPrintableEntries(entries, 'crssword').length > 0, 'transposition typo matches crossword');

  // Zero-result fallback: closest matches suggested, bounded to 3.
  const suggestions = suggestPrintableEntries(entries, 'sodukoo');
  assert.ok(suggestions.length > 0 && suggestions.length <= 3, 'did-you-mean suggestions present and bounded');
  const siteSuggestions = suggestSearches('zzzsudoku');
  assert.ok(siteSuggestions.length > 0 && siteSuggestions.length <= 3, 'site did-you-mean suggestions present and bounded');

  // Site search: synonym + fuzzy still find the Sudoku guide.
  const sodukuHits = searchSite('soduku');
  assert.ok(sodukuHits.length > 0, 'site search finds results for soduku');
  assert.ok(sodukuHits.some((hit) => /sudoku/iu.test(hit.title)), 'site search surfaces sudoku');

  // Exact behavior unchanged: case/accent-insensitive exact matches still work.
  assert.deepEqual(filterPrintableEntries(entries, 'SUDOKU'), filterPrintableEntries(entries, 'sudoku'));

  console.log('Fuzzy search passed: synonyms, typo tolerance, did-you-mean fallback, exact-match parity.');
} finally {
  await vite.close();
}
