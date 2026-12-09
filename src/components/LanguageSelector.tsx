import { LOCALES, type LocaleId } from '../i18n/config';
import { useT } from '../i18n/useT';

/**
 * Compact footer language selector (docs/MULTI_LANGUAGE_PLAN.md §3, phase 1).
 *
 * - Visible label plus `<select>`: keyboard- and screen-reader-first, and it
 *   works with the same no-JS-safe shape as the theme controls. The value is
 *   the locale id from `src/i18n/config.ts`; the option text is each locale's
 *   endonym, which is intentionally never translated.
 * - A visible hint explains the Phase 1 boundary: interface chrome changes,
 *   article and page copy stays English.
 * - Choosing a language persists `nocharge-locale`, updates
 *   `<html lang>`/`<html data-locale>`, and re-renders the chrome in place.
 *   There is no `Accept-Language` sniffing and no navigation.
 */
export function LanguageSelector() {
  const { locale, t, setLocale } = useT();
  // The site footer renders once per page, so stable IDs are safe here and stay
  // readable in tests and docs (React's useId would emit `:R11b:` atoms).
  const selectId = 'site-footer-language';
  const hintId = 'site-footer-language-hint';

  return (
    <div className="site-footer__language" data-language-selector="true">
      <label className="site-footer__language-label" htmlFor={selectId}>
        <GlobeIcon />
        <span>{t('footer.languageLabel')}</span>
      </label>
      <select
        id={selectId}
        className="site-footer__language-select"
        aria-describedby={hintId}
        value={locale}
        onChange={(event) => setLocale(event.target.value as LocaleId)}
      >
        {LOCALES.map((option) => (
          <option key={option.id} value={option.id} lang={option.tag}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="site-footer__language-hint" id={hintId}>{t('footer.languageHint')}</span>
    </div>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9Z" />
    </svg>
  );
}
