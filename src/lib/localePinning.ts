/**
 * Phase 0 localization hygiene: every build-time and content-facing string
 * case-fold and collation in V2 is pinned to English (`'en'`) here instead of
 * following the build machine's or the visitor's default locale.
 *
 * Why this exists (docs/MULTI_LANGUAGE_PLAN.md §7, phase 0): the default
 * locale of `toLocaleLowerCase()` / `toLocaleUpperCase()` / `localeCompare()`
 * is resolved from the host environment. The same published content can then
 * produce different slugs, duplicate-key verdicts, and sorted lists on a
 * developer machine (Turkish dotless-ı, Lithuanian dotted-i) than in `en-US`
 * CI. Pinning removes that drift without changing any `en-US` output, so the
 * prerendered HTML, sitemap, feeds, and directories stay byte-identical.
 *
 * Rules of thumb:
 * - Lookup/identity normalization (ids, slugs, tags, search keys) uses
 *   `foldAsciiCase`, which is plain `toLowerCase()`. It never depends on a
 *   locale and is exactly what V2 has always produced for its ASCII keys.
 * - Sort/comparison uses `compareForDisplay` / `compareUpdatedAt`, which pass
 *   `'en'` explicitly so list order is identical on every machine.
 */

/** Locale every build-time and content-facing string operation is pinned to. */
export const CONTENT_LOCALE = 'en' as const;

/**
 * Collation options shared by every build-time/content sort. `'en'` ICU
 * collation is case-insensitive at the first level, with lowercase before
 * uppercase for otherwise-equal strings — the ordering V2 already ships.
 */
export const CONTENT_COLLATION: Readonly<Intl.CollatorOptions> = Object.freeze({
  usage: 'sort',
  sensitivity: 'variant',
  numeric: false,
  caseFirst: 'false',
});

/**
 * ASCII/locale-independent case folding for lookup keys: slugs, ids, tags,
 * categories, and search keys. `toLowerCase()` has no locale parameter, so it
 * cannot drift the way a bare `toLocaleLowerCase()` can.
 */
export function foldAsciiCase(value: string): string {
  return value.toLowerCase();
}

/**
 * Deterministic string ordering for content lists, filters, and directory
 * output. Pinned to `'en'` so a non-`en` host locale cannot reorder the
 * prerendered directories, feeds, or sitemaps.
 */
export function compareForDisplay(left: string, right: string): number {
  return left.localeCompare(right, CONTENT_LOCALE, CONTENT_COLLATION);
}

/**
 * Deterministic ISO `YYYY-MM-DD` ordering. Dates are ASCII fixed-width, so a
 * plain code-unit comparison is both faster and locale-proof; it also matches
 * `localeCompare('en')` output for every date in the registry.
 */
export function compareUpdatedAt(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
