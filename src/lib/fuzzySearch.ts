/**
 * Lightweight client-side typo tolerance for local search (no network, no
 * dependencies): Damerau–Levenshtein (optimal string alignment) token
 * matching with a length-based edit budget, plus a small synonym map for
 * common misspellings. Pure functions — unit-testable in Node.
 *
 * Budgets: words under 4 letters match exactly only; 4–6 letters allow
 * 1 edit; 7+ letters allow 2 edits. Exact substring matches always win
 * and keep their existing ranking; fuzzy token matches score lower.
 */

const SYNONYMS: Readonly<Record<string, string>> = {
  soduku: 'sudoku',
  suduko: 'sudoku',
  kakuru: 'kakuro',
  battleship: 'fleet',
  takuzu: 'binary',
  binairo: 'binary',
  wordsearch: 'word search',
  tictactoe: 'tic tac toe',
};

/** Optimal-string-alignment distance (adjacent transposition costs 1). */
export function damerauLevenshtein(a: string, b: string, maxDistance = Number.POSITIVE_INFINITY): number {
  const aLen = a.length;
  const bLen = b.length;
  if (a === b) return 0;
  if (Math.abs(aLen - bLen) > maxDistance) return maxDistance + 1;
  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;
  let prevPrev: number[] | null = null;
  let prev: number[] = Array.from({ length: bLen + 1 }, (_, j) => j);
  let current: number[] = new Array(bLen + 1);
  for (let i = 1; i <= aLen; i += 1) {
    current[0] = i;
    let rowMin = current[0];
    for (let j = 1; j <= bLen; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(prev[j] + 1, current[j - 1] + 1, prev[j - 1] + cost);
      if (prevPrev && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, prevPrev[j - 2] + 1);
      }
      current[j] = best;
      if (best < rowMin) rowMin = best;
    }
    if (rowMin > maxDistance) return maxDistance + 1;
    prevPrev = prev;
    prev = current;
    current = new Array(bLen + 1);
  }
  return prev[bLen];
}

export function editBudget(term: string): number {
  if (term.length < 4) return 0;
  if (term.length < 7) return 1;
  return 2;
}

/** Split already-normalized text into word tokens. */
export function tokenizeNormalized(text: string): readonly string[] {
  return text.split(/[^a-z0-9]+/u).filter(Boolean);
}

/**
 * Expand common misspellings in a normalized (lowercased, space-separated)
 * query. Whole-token replacement on the whitespace split, so punctuation
 * attached to a token does not block the few map entries that need it.
 */
export function expandSynonyms(normalizedQuery: string): string {
  return normalizedQuery
    .split(/\s+/u)
    .map((token) => SYNONYMS[token] ?? token)
    .join(' ');
}

/** Synonym-expanded, de-duplicated query terms from a normalized query. */
export function queryTermsFrom(normalizedQuery: string): readonly string[] {
  return [...new Set(expandSynonyms(normalizedQuery).split(/\s+/u).filter(Boolean))];
}

/**
 * True when a document token is within the term's edit budget. Tokens must
 * share the term's first letter: without that anchor, 2-edit matching on
 * 7+ letter words produces semantic false positives (e.g. the query term
 * "reading" fuzzy-matching the unrelated token "meeting" in a summary).
 */
export function hasFuzzyToken(term: string, tokens: ReadonlySet<string> | readonly string[]): boolean {
  const budget = editBudget(term);
  if (budget === 0) return false;
  for (const token of tokens) {
    if (token[0] !== term[0]) continue;
    if (Math.abs(token.length - term.length) > budget) continue;
    if (damerauLevenshtein(term, token, budget) <= budget) return true;
  }
  return false;
}

/** Exact substring, or a fuzzy token hit within budget. */
export function termMatchesText(term: string, text: string, tokens: ReadonlySet<string> | readonly string[]): boolean {
  return text.includes(term) || hasFuzzyToken(term, tokens);
}

export interface ClosestCandidate {
  readonly tokens: readonly string[];
}

/**
 * Rank candidates by summed per-term minimum edit distance to their tokens
 * (the "Did you mean…?" fallback). Returns candidate indexes, best first;
 * ties keep input order, so callers pre-sort by their preferred tiebreak
 * (featured, then newest) before calling.
 */
export function closestMatches(
  queryTerms: readonly string[],
  candidates: readonly ClosestCandidate[],
  limit = 3,
): readonly number[] {
  if (!queryTerms.length || !candidates.length) return [];
  const scored: { index: number; score: number }[] = [];
  candidates.forEach((candidate, index) => {
    let score = 0;
    for (const term of queryTerms) {
      let best = Number.POSITIVE_INFINITY;
      for (const token of candidate.tokens) {
        const distance = damerauLevenshtein(term, token, 8);
        if (distance < best) best = distance;
        if (best === 0) break;
      }
      score += Number.isFinite(best) ? best : 6;
    }
    scored.push({ index, score });
  });
  scored.sort((a, b) => a.score - b.score || a.index - b.index);
  // Only offer suggestions that are plausibly close: per term, distance at
  // most max(3, half the term length) — so a 7-letter near-miss like
  // "sodukoo" (distance 4 to "sudoku") still suggests, while gibberish
  // ("zzzz") stays suggestion-free.
  const threshold = queryTerms.reduce((sum, term) => sum + Math.max(3, Math.ceil(term.length / 2)), 0);
  return scored.filter(({ score }) => score <= threshold).slice(0, limit).map(({ index }) => index);
}
