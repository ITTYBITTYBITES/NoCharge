import ruChrome from './dictionaries/ru.chrome.json';
import itChrome from './dictionaries/it.chrome.json';
import ruTools from './dictionaries/ru.tools.json';
import itTools from './dictionaries/it.tools.json';
import ptBRChrome from './dictionaries/pt-BR.chrome.json';
import hiChrome from './dictionaries/hi.chrome.json';
import ptBRTools from './dictionaries/pt-BR.tools.json';
import hiTools from './dictionaries/hi.tools.json';
/**
 * Dictionary lookup with the Phase 1 fallback chain
 * (docs/MULTI_LANGUAGE_PLAN.md §3):
 *
 *   exact locale (`es-MX`) → base language (`es`) → `en` → the key itself.
 *
 * Design rules, all enforced by `test:content`'s key-parity check:
 * - Flat `{"key": "value"}` maps. Plural forms use the `_one` / `_other`
 *   suffix decided by the plan; ICU MessageFormat arrives only if a real case
 *   needs it.
 * - Interpolation is `{token}` replacement with a single pass. Values are
 *   inserted verbatim (never re-scanned for tokens), so a variable can never
 *   leak a second substitution or blank a string.
 * - A resolved string is never empty: missing keys and blank dictionary values
 *   fall through the chain, and the last resort is the key itself rather than
 *   an empty node, so screen readers always get something to announce.
 * - `en` must be exhaustive. Non-English dictionaries may omit keys and still
 *   render English for them, though `test:content` requires exact key parity so
 *   a shipped locale never silently reads English mid-sentence.
 * - Two namespaces share this one engine: `chrome` (site-wide shells, header,
 *   footer, filters, storage inspector) and `tools` (game and tool shell copy:
 *   buttons, scoreboards, status lines, board aria labels).
 *
 * This module has no React and no DOM dependency: the prerender, the React
 * hook, and Node tests all share it.
 */

import enChrome from './dictionaries/en.chrome.json';
import esChrome from './dictionaries/es.chrome.json';
import zhHansChrome from './dictionaries/zh-Hans.chrome.json';
import koChrome from './dictionaries/ko.chrome.json';
import enTools from './dictionaries/en.tools.json';
import esTools from './dictionaries/es.tools.json';
import zhHansTools from './dictionaries/zh-Hans.tools.json';
import koTools from './dictionaries/ko.tools.json';
import {
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  localeChain,
  resolveSupportedLocale,
  type LocaleId,
} from './config';

/** Flat key → string map. */
export type Dictionary = Readonly<Record<string, string>>;

/** Namespace suffix of the dictionary file (`en.chrome.json` → `chrome`). */
export type DictionaryNamespace = 'chrome' | 'tools';

/** Interpolation values. Numbers are formatted as plain decimal text. */
export type TranslationVars = Readonly<Record<string, string | number>>;

/** Reports a key that has no entry in any dictionary on the fallback chain. */
export type MissingKeyReporter = (details: {
  locale: string;
  key: string;
  attempted: readonly string[];
}) => void;

/**
 * Dictionaries keyed by normalized locale tag. Every supported locale is
 * registered here; a locale without an entry simply resolves through `en`.
 */
const DICTIONARIES: Readonly<Record<DictionaryNamespace, Readonly<Record<string, Dictionary>>>> = {
  chrome: {
    en: enChrome as Dictionary,
    es: esChrome as Dictionary,
    'zh-Hans': zhHansChrome as Dictionary,
    ko: koChrome as Dictionary,
    'pt-BR': ptBRChrome as Dictionary,
    hi: hiChrome as Dictionary,
    ru: ruChrome as Dictionary,
    it: itChrome as Dictionary,
  },
  tools: {
    en: enTools as Dictionary,
    es: esTools as Dictionary,
    'zh-Hans': zhHansTools as Dictionary,
    ko: koTools as Dictionary,
    'pt-BR': ptBRTools as Dictionary,
    hi: hiTools as Dictionary,
    ru: ruTools as Dictionary,
    it: itTools as Dictionary,
  },
};

/** Single-pass `{token}` interpolation. Unknown tokens stay visible on purpose. */
export function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_.-]+)\}/gu, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

/**
 * Candidate dictionary tags for `locale`, in resolution order. The final
 * `en` entry is always present, so callers can treat the chain as total.
 */
export function candidateTags(locale: unknown): string[] {
  const chain = localeChain(locale);
  return chain.includes(FALLBACK_LOCALE) ? chain : [...chain, FALLBACK_LOCALE];
}

/**
 * Raw dictionary value for `key` under `locale`, before interpolation.
 * Returns `undefined` when the key is missing or resolves to a blank string.
 */
export function lookupTemplate(
  locale: unknown,
  key: string,
  namespace: DictionaryNamespace = 'chrome',
): string | undefined {
  const namespaces: DictionaryNamespace[] = namespace === 'chrome' ? ['chrome', 'tools'] : [namespace];
  for (const ns of namespaces) {
    const dictionaries = DICTIONARIES[ns];
    for (const tag of candidateTags(locale)) {
      const dictionary = dictionaries[resolveSupportedLocale(tag) ?? tag];
      const value = dictionary?.[key];
      if (typeof value === 'string' && value.trim() !== '') return value;
    }
  }
  return undefined;
}

/**
 * Translate `key` for `locale`, interpolating `vars`.
 *
 * Never returns an empty string: a key that is absent from every candidate
 * dictionary, or that exists with a blank value, resolves to the key itself and
 * (in development) reports the miss to `onMissingKey`.
 */
export function t(
  locale: unknown,
  key: string,
  vars?: TranslationVars,
  options: { namespace?: DictionaryNamespace; onMissingKey?: MissingKeyReporter } = {},
): string {
  const { namespace = 'chrome', onMissingKey } = options;
  const template = lookupTemplate(locale, key, namespace);
  if (template === undefined) {
    onMissingKey?.({ locale: String(locale), key, attempted: candidateTags(locale) });
    return key;
  }
  return interpolate(template, vars);
}

/**
 * Plural-aware lookup: `key_one` for `1`, `key_other` otherwise. A dictionary
 * that ships only the base key still resolves (and an `_other`-only dictionary
 * falls back to the base key), so locales can opt into plurals gradually.
 */
export function tn(
  locale: unknown,
  key: string,
  count: number,
  vars: TranslationVars = {},
  options: { namespace?: DictionaryNamespace; onMissingKey?: MissingKeyReporter } = {},
): string {
  const suffix = count === 1 ? '_one' : '_other';
  const pluralKey = `${key}${suffix}`;
  const withCount = { count, ...vars };
  if (lookupTemplate(locale, pluralKey, options.namespace) !== undefined) {
    return t(locale, pluralKey, withCount, options);
  }
  if (lookupTemplate(locale, key, options.namespace) !== undefined) {
    return t(locale, key, withCount, options);
  }
  return t(locale, pluralKey, withCount, options);
}

/** Every key in a dictionary namespace for `locale` (empty for unknown locales). */
export function dictionaryKeys(
  locale: string,
  namespace: DictionaryNamespace = 'chrome',
): string[] {
  return Object.keys(DICTIONARIES[namespace][locale] ?? {});
}

/** The raw dictionary object, for parity checks and tests. */
export function getDictionary(
  locale: string,
  namespace: DictionaryNamespace = 'chrome',
): Dictionary | undefined {
  return DICTIONARIES[namespace][locale];
}

/**
 * Coerce arbitrary input (storage, `UseT` state, tests) to a supported locale.
 * Unknown values become the default source language.
 */
export function toLocaleId(value: unknown): LocaleId {
  return resolveSupportedLocale(value) ?? DEFAULT_LOCALE;
}
