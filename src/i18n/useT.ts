/**
 * React binding for the Phase 1 dictionaries.
 *
 * The active locale lives on `<html data-locale>` / `<html lang>` so that it is
 * a single observable contract (tests, the inline head bootstrap, and the
 * selector all read the same thing) rather than React-only state. The hook
 * subscribes to a custom `nocharge:localechange` event plus `storage` events
 * so every mounted subtree re-renders when a visitor changes language.
 *
 * Server rendering uses the route locale, shared with the first hydration
 * render through InitialLocaleContext. A stored preference is adopted in a
 * layout effect after that matching render.
 */

import { createContext, useContext, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_STORAGE_KEY,
  applyDocumentLocale,
  getLocaleDefinition,
  isSupportedLocale,
  readStoredLocale,
  resolveSupportedLocale,
  writeStoredLocale,
  type LocaleDefinition,
  type LocaleId,
} from './config';
import { isLocaleLoaded, loadLocale, t, tn, toLocaleId, type TranslationVars } from './t';

/** Fired on `window` after the active locale changes in this document. */
export const LOCALE_CHANGE_EVENT = 'nocharge:localechange';

export interface Translator {
  /** Active locale id. */
  locale: LocaleId;
  /** BCP-47 tag written to `<html lang>` (e.g. `es`). */
  tag: string;
  /** Translate a chrome key for the active locale. */
  t: (key: string, vars?: TranslationVars) => string;
  /** Plural-aware translation: `key_one` / `key_other` with `{count}`. */
  tn: (key: string, count: number, vars?: TranslationVars) => string;
  /** Persist a new locale, apply it to the document, and notify the tree. */
  setLocale: (locale: LocaleId) => void;
}

/** Route locale shared by SSR and the first hydration render. */
export const InitialLocaleContext = createContext<LocaleId>(DEFAULT_LOCALE);

let warningSuppressed = false;

/** Development-only warning; a preview build must not spam the console. */
function warnMissingKey(details: { locale: string; key: string; attempted: readonly string[] }): void {
  if (warningSuppressed || typeof import.meta === 'undefined' || !import.meta.env?.DEV) return;
  warningSuppressed = true;
  console.warn(
    `[i18n] Missing chrome key "${details.key}" for locale "${details.locale}" (tried ${details.attempted.join(' → ')}).`,
  );
}

function currentDocumentLocale(): LocaleId | null {
  if (typeof document === 'undefined') return null;
  const root = document.documentElement;
  const fromData = root.dataset.locale;
  if (isSupportedLocale(fromData)) return fromData;
  return resolveSupportedLocale(root.lang);
}

/**
 * Announce a locale change. The sidebar selector and the header both read the
 * document, so a storage event or a second selector stays in sync.
 */
let localeRequest = 0;

function announce(locale: LocaleId): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ locale: LocaleId }>(LOCALE_CHANGE_EVENT, { detail: { locale } }));
}

// `useLayoutEffect` on the client applies a stored locale before the first
// paint; server rendering gets a no-op `useEffect` instead.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useT(): Translator {
  // The first client render must match the prerendered markup byte for byte, so
  // hydration starts from the same route locale as SSR. A stored
  // `nocharge-locale` choice is adopted in a layout effect, before paint.
  const [locale, setLocaleState] = useState<LocaleId>(useContext(InitialLocaleContext));

  useIsomorphicLayoutEffect(() => {
    const stored = readStoredLocale();
    const active = stored ?? currentDocumentLocale() ?? DEFAULT_LOCALE;
    if (isLocaleLoaded(active)) {
      applyDocumentLocale(active);
      setLocaleState((previous) => (previous === active ? previous : active));
    }

    const onLocaleChange = () => {
      const next = currentDocumentLocale() ?? DEFAULT_LOCALE;
      setLocaleState((previous) => (previous === next ? previous : next));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LOCALE_STORAGE_KEY && event.key !== null) return;
      const next = event.key === LOCALE_STORAGE_KEY
        ? resolveSupportedLocale(event.newValue) ?? DEFAULT_LOCALE
        : readStoredLocale() ?? DEFAULT_LOCALE;
      const request = ++localeRequest;
      void loadLocale(next).then(() => {
        if (request !== localeRequest) return;
        applyDocumentLocale(next);
        announce(next);
      }).catch(() => { /* Keep the current interface if offline. */ });
    };

    window.addEventListener(LOCALE_CHANGE_EVENT, onLocaleChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(LOCALE_CHANGE_EVENT, onLocaleChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setLocale = useCallback((next: LocaleId) => {
    const supported = toLocaleId(next);
    const request = ++localeRequest;
    // Persist the selection immediately; apply text only once both dictionaries arrive.
    writeStoredLocale(supported);
    const apply = () => {
      if (request !== localeRequest) return;
      applyDocumentLocale(supported);
      setLocaleState(supported);
      announce(supported);
    };
    if (isLocaleLoaded(supported)) apply();
    else void loadLocale(supported).then(apply).catch(() => { /* Keep the current interface if offline. */ });
  }, []);

  return useMemo<Translator>(() => ({
    locale,
    tag: getLocaleDefinition(locale).tag,
    t: (key, vars) => t(locale, key, vars, { onMissingKey: warnMissingKey }),
    tn: (key, count, vars) => tn(locale, key, count, vars, { onMissingKey: warnMissingKey }),
    setLocale,
  }), [locale, setLocale]);
}

/** Selector options (endonyms) and the resolved supported-locale list. */
export function localeOptions(): readonly LocaleDefinition[] {
  return LOCALES;
}
