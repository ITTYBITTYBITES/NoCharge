import type { PublishedPrintableItem } from './schemas';
import { foldAsciiCase } from '../lib/localePinning';
import { closestMatches, hasFuzzyToken, queryTermsFrom, tokenizeNormalized } from '../lib/fuzzySearch';

const normalize = (value: string) => foldAsciiCase(value.normalize('NFD').replace(/\p{Diacritic}/gu, ''));

export function filterPrintableEntries(entries: readonly PublishedPrintableItem[], query: string): readonly PublishedPrintableItem[] {
  const words = queryTermsFrom(normalize(query).trim());
  if (!words.length) return entries;
  return entries.filter(entry => {
    const text = normalize([entry.title, entry.summary, entry.category, entry.sheetType, ...entry.tags].join(' '));
    const tokens = tokenizeNormalized(text);
    // Exact substring as before; otherwise a small-edit fuzzy token hit
    // (e.g. "soduku" -> sudoku sheets) keeps near-miss queries useful.
    return words.every(word => text.includes(word) || hasFuzzyToken(word, tokens));
  });
}

/**
 * "Did you mean…?" fallback for zero-result printable searches: closest
 * titles/categories/tags by edit distance, in registry order on ties.
 */
export function suggestPrintableEntries(
  entries: readonly PublishedPrintableItem[],
  query: string,
  limit = 3,
): readonly PublishedPrintableItem[] {
  const words = queryTermsFrom(normalize(query).trim());
  if (!words.length) return [];
  const candidates = entries.map(entry => ({
    tokens: tokenizeNormalized(normalize([entry.title, entry.category, ...entry.tags].join(' '))),
  }));
  return closestMatches(words, candidates, limit).map(index => entries[index]);
}
