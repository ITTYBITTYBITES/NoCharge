/**
 * Phase 1 locale configuration (docs/MULTI_LANGUAGE_PLAN.md §3, §7).
 *
 * This module is the single source of truth for which interface locales the
 * site supports, how a visitor's stored or reported locale resolves to one of
 * them, and the one new browser storage key (`nocharge-locale`). It imports
 * nothing, so build scripts and unit-level checks can use it without React.
 *
 * Current scope:
 * - English (`en`) is the source language and the fallback for every missing
 *   key. Prerendered HTML uses the route locale; the browser applies an explicit
 *   stored preference after matching hydration.
 * - There is no `Accept-Language` sniffing and no redirect. A visitor lands on
 *   their chosen route locale, and a stored choice is honored on the
 *   next visit. Surprise rewrites split crawls and confuse shared devices.
 * - Only UI chrome and game/tool shell strings are translated. Article, guide,
 *   setup, printable, and page body copy stays English until the phase 3
 *   content pipeline lands.
 */

/** Source language and fallback for every dictionary lookup. */
export const DEFAULT_LOCALE = 'en' as const;

/** Locale whose dictionary answers when a key is missing higher in the chain. */
export const FALLBACK_LOCALE = DEFAULT_LOCALE;

/** Browser storage key for the visitor-selected interface language. */
export const LOCALE_STORAGE_KEY = 'nocharge-locale';

/** Smallest BCP-47 language tag we accept after normalization. */
const LOCALE_TAG_PATTERN = /^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/u;

export type LocaleId = 'en' | 'es' | 'zh-Hans' | 'ko' | 'pt-BR' | 'hi' | 'ru' | 'it';

export interface LocaleDefinition {
  /** Stable id used in dictionaries, storage, and the selector's option value. */
  readonly id: LocaleId;
  /** BCP-47 tag written to `<html lang>`. */
  readonly tag: string;
  /** Endonym shown in the language selector; language names are not translated. */
  readonly label: string;
  /**
   * Regional or script tags that resolve to this locale even though they are
   * not the canonical id. Simplified Chinese is the only locale that needs
   * them: browsers and `Intl` report `zh-CN`, `zh-SG`, `zh-Hans-CN`, … for the
   * same written language, and the base-language step (`zh`) deliberately stays
   * unmatched so a Traditional Chinese visitor is not silently served
   * Simplified. Matching is on the normalized (lowercase) tag.
   */
  readonly aliases?: readonly string[];
  /** Writing direction. Every supported locale is left-to-right. */
  readonly dir?: 'ltr' | 'rtl';
}

/** Supported interface locales, in selector order. English is first/default. */
export const LOCALES: readonly LocaleDefinition[] = Object.freeze([
  { id: 'en', tag: 'en', label: 'English', dir: 'ltr' },
  { id: 'es', tag: 'es', label: 'Español', dir: 'ltr' },
  {
    id: 'zh-Hans',
    tag: 'zh-Hans',
    label: '简体中文',
    aliases: Object.freeze(['zh-cn', 'zh-sg', 'zh-my', 'zh-hans-cn', 'zh-hans-sg', 'zh-hans-my']),
    dir: 'ltr',
  },
  { id: 'ko', tag: 'ko', label: '한국어', dir: 'ltr' },
  { id: 'pt-BR', tag: 'pt-BR', label: 'Português (Brasil)', aliases: ['pt'], dir: 'ltr' },
  { id: 'hi', tag: 'hi', label: 'हिन्दी', dir: 'ltr' },
  { id: 'ru', tag: 'ru', label: 'Русский', dir: 'ltr' },
  { id: 'it', tag: 'it', label: 'Italiano', dir: 'ltr' },
]);

export const SUPPORTED_LOCALES: readonly LocaleId[] = Object.freeze(
  LOCALES.map((locale) => locale.id),
);

/** Locales with a dictionary but not the source language. */
export const TRANSLATED_LOCALES: readonly LocaleId[] = Object.freeze(
  SUPPORTED_LOCALES.filter((locale) => locale !== DEFAULT_LOCALE),
);

/**
 * Normalize any locale-ish input (`es_mx`, `ES-MX`, `es-MX.UTF-8`, `en_US`) to
 * a lowercase, hyphenated BCP-47-ish tag. Returns `''` when the value cannot be
 * a locale tag, so callers never compare junk against the fallback chain.
 */
export function normalizeLocaleTag(value: unknown): string {
  if (typeof value !== 'string') return '';
  const normalized = value
    .trim()
    // Build machines and POSIX env vars report `tr_TR.UTF-8` / `es_MX.utf8`.
    .replace(/\.[a-z0-9-]*$/iu, '')
    .replace(/[._]/gu, '-')
    .toLowerCase()
    .replace(/-+/gu, '-')
    .replace(/^-|-$/gu, '');
  if (!normalized) return '';
  if (LOCALE_TAG_PATTERN.test(normalized)) return normalized;
  // Keep a usable language subtag (`tr-TR-UTF-8` → `tr-tr`) or give up.
  const [language, region] = normalized.split('-');
  const fallbackTag = region && /^[a-z]{2}$|^[0-9]{3}$/u.test(region) ? `${language}-${region}` : language;
  return LOCALE_TAG_PATTERN.test(fallbackTag) ? fallbackTag : '';
}

/** True when `value` is exactly one of the supported locale ids. */
export function isSupportedLocale(value: unknown): value is LocaleId {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function getLocaleDefinition(locale: LocaleId): LocaleDefinition {
  return LOCALES.find((entry) => entry.id === locale) ?? LOCALES[0];
}

/**
 * The visitor's own tags: exact tag (`es-MX`) then base language (`es`). The
 * `en` fallback is appended by `localeChain`, not here, so "is this input a
 * supported locale?" never answers yes just because English is the fallback.
 */
function visitorLocaleTags(value: unknown): string[] {
  const normalized = normalizeLocaleTag(value);
  if (!normalized) return [];
  const chain = [normalized];
  const base = normalized.split('-')[0] ?? '';
  if (base && !chain.includes(base)) chain.push(base);
  return chain;
}

/**
 * Resolution chain for a visitor-reported or stored locale:
 * exact tag (`es-MX`) → base language (`es`) → fallback (`en`).
 *
 * The chain is returned as normalized tags, never as unsupported junk. An empty
 * or unusable input yields just the fallback locale.
 */
export function localeChain(value: unknown): string[] {
  const chain = visitorLocaleTags(value);
  if (!chain.includes(FALLBACK_LOCALE)) chain.push(FALLBACK_LOCALE);
  return chain;
}

/**
 * First supported locale among the visitor's own tags, or `null` when the input
 * is not part of the supported set (callers then use `DEFAULT_LOCALE`).
 */
export function resolveSupportedLocale(value: unknown): LocaleId | null {
  for (const tag of visitorLocaleTags(value)) {
    const match = LOCALES.find((locale) => locale.id === tag
      || locale.tag.toLowerCase() === tag
      || locale.aliases?.includes(tag));
    if (match) return match.id;
  }
  return null;
}

/** Stored choice, validated and normalized; `null` when absent or unreadable. */
export function readStoredLocale(): LocaleId | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return stored ? resolveSupportedLocale(stored) : null;
  } catch {
    // Storage can be disabled by browser privacy settings; the UI stays in English.
    return null;
  }
}

/** Persist the visitor's explicit choice. Returns false when storage is blocked. */
export function writeStoredLocale(locale: LocaleId): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    return true;
  } catch {
    // Keep the selection active for this page view when storage is unavailable.
    return false;
  }
}

/**
 * Reflect the active locale on the document element. Prerendered HTML keeps
 * `lang="en"`; this runs in the browser (and in the inline head bootstrap for
 * a returning visitor) so assistive technology announces the real language.
 *
 * `dir` stays `ltr` for every shipped locale (English, Spanish, Simplified
 * Chinese, Korean). The attribute is written from the locale definition so the
 * RTL pilot (phase 4) only has to declare `dir: 'rtl'` here.
 */
export function applyDocumentLocale(locale: LocaleId): void {
  if (typeof document === 'undefined') return;
  const definition = getLocaleDefinition(locale);
  const root = document.documentElement;
  if (root.lang !== definition.tag) root.lang = definition.tag;
  if (root.dataset.locale !== definition.id) root.dataset.locale = definition.id;
  const dir = definition.dir ?? 'ltr';
  if (root.dir !== dir) root.dir = dir;
}

/** Phase 3 paths with dedicated canonical routes for every prefix locale. */
export const PHASE3_LOCALIZED_PATHS: readonly string[] = [
  '/',
  '/arcade/',
  '/tools/',
  '/about/',
  '/advertising/',
  '/privacy/',
  '/terms/',
];

export const PHASE3_PREFIX_LOCALES: readonly LocaleId[] = ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'];

export function isPhase3LocalizedPath(pathname: string): boolean {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return PHASE3_LOCALIZED_PATHS.includes(normalized);
}

export function stripLocalePrefix(pathname: string): { locale: LocaleId; basePath: string } {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  for (const loc of PHASE3_PREFIX_LOCALES) {
    const prefix = `/${loc}`;
    if (clean === prefix || clean === `${prefix}/`) {
      return { locale: loc, basePath: '/' };
    }
    if (clean.startsWith(`${prefix}/`)) {
      const rest = clean.slice(prefix.length);
      return { locale: loc, basePath: rest.endsWith('/') ? rest : `${rest}/` };
    }
  }
  return { locale: 'en', basePath: clean.endsWith('/') ? clean : `${clean}/` };
}

export function localizePath(pathname: string, locale: LocaleId): string {
  const { basePath } = stripLocalePrefix(pathname);
  if (locale === 'en' || !isPhase3LocalizedPath(basePath)) return basePath;
  return basePath === '/' ? `/${locale}/` : `/${locale}${basePath}`;
}
