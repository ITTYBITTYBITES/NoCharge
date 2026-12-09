# V2 multi-language plan (lightweight)

**Status (2026-12-09):** Six LTR interface locales are supported: `en`, `es`,
`zh-Hans`, `ko`, `pt-BR` (**Português (Brasil)**), and `hi` (**हिन्दी**).
Chrome and game/tool shell dictionaries have full key and placeholder parity
(125 chrome keys and 153 tools keys per locale). Article, guide, printable,
and other editorial body copy remains English; this is not a claim of full
editorial translation.

### Current localized route contract

- Seven canonical paths are available in every locale: `/`, `/arcade/`,
  `/tools/`, `/about/`, `/advertising/`, `/privacy/`, and `/terms/`.
  English is unprefixed; other locales use their exact BCP-47 prefix,
  including case-sensitive `/pt-BR/` and `/hi/`.
- `src/i18n/config.ts` defines the locale and path allowlists. `pt` and regional
  Portuguese tags resolve to `pt-BR`; `hi-IN` resolves to `hi`. Neither locale
  changes text direction. No Accept-Language sniffing or automatic redirect.
- The footer selector persists the explicit choice under the unchanged
  `nocharge-locale` key. SSR and initial hydration share the route locale;
  a stored preference is adopted before paint. Unprefixed routes remain English
  at build time. Head bootstrapping also recognizes both new locales.
- About is indexable in English and every prefixed locale so its sitemap
  alternates do not point at a noindex source page.
- Prerendered localized pages contain real content and translated chrome,
  correct HTML language, a self canonical, six bidirectional language alternates,
  and English `x-default`. The sitemap repeats these alternates for every
  localized canonical URL. Each prefixed locale has its own `llms.txt`.
- The 48 added printable sheets use existing canonical `/printables/:slug/`
  routes, not untranslated locale-prefixed duplicates. The six category
  directories and both LLM directories derive their entries from the registry.
- Hindi uses a self-hosted Noto Sans Devanagari variable font (SIL OFL,
  `public/fonts/OFL-NotoSansDevanagari.txt`), with generous chrome line height
  for vowel marks and ascenders; no external font requests are needed.
- `dist/` stays ignored: build generates the 447-URL sitemap and localized LLM
  files. The nonlocalized registry has 126 published detail routes and 63
  printables: Art & Design 10, Learning & Practice 9, Planning & Logs 10,
  Puzzles & Logic 12, Tabletop & Game Night 12, Words & Language 10.

### Verification

`test:content` enforces six-language dictionary/placeholder parity, canonical
and hreflang tags, registry/category counts, printable metadata and links.
`test:i18n-browser` exercises both new locales at 1440×900, 390×844, and
320×700, including persistence, unclipped controls, and arcade-label overlap.
`test:printables-browser` covers all 63 sheets at those widths, answer toggles,
Letter/A4 page sizing, PDF pagination, print-only ad removal, and overflow.
Existing ad dimensions, 40px arcade banner spacing, storage keys, and game
rules are unchanged.

The sections below retain the original phased audit and planning context.

## 1. Audit: what exists today (2026-12-08)

There is **no internationalization framework, dictionary, locale route, or
language toggle** anywhere in V2, and **no V1 localization leftovers** (no dead
i18n code in `src/`, `scripts/`, `public/`, `.github/`, or `docs/`). The
language-adjacent pieces that do exist:

| Piece | Where | What it is |
| --- | --- | --- |
| `<html lang="en">` | `index.html`, every prerendered page | Hard-coded. **Asserted by tests** (`scripts/smoke-test.mjs` checks `lang="en"` on every route). |
| Ad iframe `<html lang="en">` | `src/integrations/advertising.ts` (`srcDoc`) | Inside the sandboxed creative document only; the ad network owns that content. |
| Locale sniffing | `src/integrations/consent.ts` | `Intl.Locale(...).region` + `navigator.languages` → EEA/UK/CH consent region. Consent policy, **not** UI language. Test-covered (`de-DE`, `en-US` contexts). |
| Locale-sensitive string ops | **Phase 0 done (2026-12-09):** every content/build case-fold and collation is pinned through `src/lib/localePinning.ts` (`foldAsciiCase`, `compareForDisplay`, `compareUpdatedAt`), and `scripts/locale-pinning-test.mjs` fails `test:content` if an unpinned `toLocaleLowerCase()` / `toLocaleUpperCase()` / `localeCompare()` reappears. See the audit note below the table. |
| Diacritic folding | `src/content/printableDiscovery.ts` (NFD + strip diacritics for slugs) | Already the right shape for Spanish/French content slugs. |
| English-only SEO surface | `sitemap.xml`, `llms.txt`, `llms-full.txt`, OG/meta, JSON-LD | No `hreflang` or locale alternates anywhere. |
| Verbatim English UI strings | shared arcade bar (`ArcadeGameStage` chrome: **Full screen**), game HUDs (`Phase4CGame` scoreline/handoff/number-pad), filters/search, legal pages | Inline in components; some are **asserted verbatim by tests** (e.g. `"Player 2's Turn. Place your O."` in `scripts/playwright-content-test.mjs`, `"Seasonal theme preference"` in the holiday/asset suites). |

### Phase 0 audit (2026-12-09)

On the base commit there were 34 bare `toLocaleLowerCase()`, 0
`toLocaleUpperCase()`, and 21 bare `localeCompare()` calls across `src/` and
`scripts/`. Grouped by role:

| Role | Sites | Pinned as |
| --- | --- | --- |
| Slug / id / tag / lookup normalization (build + runtime) | `src/content/registry.ts` (13), `src/content/printableDiscovery.ts` (1), `src/content/toolDiscovery.ts` (2), `src/search/index.ts` (1), `src/site.ts` (2), `src/templates/DetailPageTemplate.tsx` (1), `src/templates/PrintableSheetPage.tsx` (1), `src/templates/SectionLandingTemplate.tsx` (2), `src/pages/ArcadeCategoryRoute.tsx` (1), `src/pages/DiscoverPage.tsx` (1), `src/pages/PrintableCategoryRoute.tsx` (2) | `foldAsciiCase()` → plain `toLowerCase()` (locale-independent by definition; identical output for ASCII keys) |
| Display / directory sorting | `src/content/registry.ts` (5), `src/content/printableDiscovery.ts` (2), `src/content/toolDiscovery.ts` (2), `src/search/index.ts` (2), `src/templates/SectionLandingTemplate.tsx` (3), `src/pages/DiscoverPage.tsx` (2), `src/theme/holidayCalendar.ts` (1), `index.html` early-bootstrap script (1) | `compareForDisplay()` / `compareUpdatedAt()` → `localeCompare(x, 'en', CONTENT_COLLATION)`, or `localeCompare(x, 'en')` in the dependency-free inline scripts |
| Wording derived from content labels (user-visible text, not identity) | `src/templates/DetailPageTemplate.tsx` (1), `src/templates/PrintableSheetPage.tsx` (1), `src/templates/SectionLandingTemplate.tsx` (1), `src/pages/PrintableCategoryRoute.tsx` (2), `src/site.ts` (1) | `foldAsciiCase()` — copy stays identical on `en-*` hosts and no longer shifts on `tr`/`lt` hosts |
| Registry/CI scripts | `scripts/generate-setup-feed.mjs` (2), `scripts/asset-registry-test.mjs` (2), `scripts/experience-shop-test.mjs` (2) | explicit `'en'` argument so feed order and assertions are host-independent |
| Ad / analytics / environment flags | `src/integrations/advertising.ts` (1), `src/integrations/analytics.ts` (1) | explicit `'en'` argument (ASCII `true` flag and `G-[A-Z0-9]+` id) |
| Interactive modules (client-only) | `src/modules/arcade/TicTacToe.tsx` (1), `src/modules/tools/GameFinder.tsx` (3), `src/modules/tools/SessionPlanner.tsx` (1), `src/modules/tools/StorageInspector.tsx` (1) | `foldAsciiCase()` / `compareForDisplay()` |

Intentionally **not** touched:

- `src/integrations/consent.ts` — `region.toUpperCase()` (and the regex-captured
  fallback) operate on a whitespace-trimmed ASCII region subtag. The default
  locale cannot change the result, and the file is pure ASCII, so pinning would
  add noise to consent policy that tests cover end to end.
- `src/modules/arcade/phase4c-engines.ts` — nine `toLowerCase()`/
  `toUpperCase()` calls on the ASCII piece markers `r`/`b`/`R`/`B`. Plain
  `toLowerCase()` is already locale-independent; these modules are lazy,
  client-only chunks and never participate in prerendering or normalization.
- `localeCompare` in the Playwright suites' luminance/route-set sorts: numbers
  only, or default string comparison that is not locale-sensitive.

Verification: `en-US` and `tr_TR.UTF-8` builds produce identical prerendered
HTML (only inline-script locale argument and content-hashed chunk names differ),
and `sitemap.xml`, `llms.txt`, `llms-full.txt`, `public/setup/feed.xml` are
byte-identical to the pre-change build.

## 2. Principles

1. **Default language + fallback.** English (`en`) is the source language and
   the fallback for every missing key. Never show a blank string.
2. **No framework until needed.** A ~60-line `t()` + dictionary module beats an
   i18n dependency for the first locales. Adopt ICU MessageFormat only when a
   real plural/interpolation case arrives.
3. **UI strings first, content later.** Translating chrome/HUD/buttons needs no
   new routes and no SEO changes. Translating articles/setup/printables is an
   editorial pipeline (phase 3) with URL + `hreflang` consequences.
4. **One-way door awareness.** `lang` attributes, storage keys, and URL shapes
   are contracts (tests and Privacy page read them). Each phase below names the
   contracts it touches.
5. **Ad inventory is untouched.** Localized UI keeps the same slot ids, units,
   reserved heights, and sandbox contract (`docs/ADVERTISING_STATE.md`).

## 3. Structure (phase 1 part 1 shipped)

```
src/i18n/
  config.ts                 # supported locales, default 'en', fallback chain,
                            # nocharge-locale read/write, <html lang> apply
  t.ts                      # t/tn + {placeholder} interpolation + fallback
  useT.ts                   # React hook: reads <html data-locale>, subscribes
  dictionaries/
    en.chrome.json          # NOW: header, footer, stage bar, consent, filters,
                            #      search, shared tool chrome (source of truth)
    es.chrome.json          # NOW: same keys, Spanish pilot
    en.games.json           # phase 2: HUD, status lines, per-game overlays
    en.tools.json           # phase 2: tool controls + result labels
    <locale>.*.json         # same keys as the `en` file of that namespace
```

**What phase 1 part 1 actually covers**

| Piece | Status |
| --- | --- |
| `config.ts` | Supported locales `['en', 'es']`, default/fallback `en`, `localeChain()` (exact → base → `en`), `resolveSupportedLocale()`, `LOCALE_STORAGE_KEY = 'nocharge-locale'`, `applyDocumentLocale()` writing `<html lang>` + `<html data-locale>`. No `Accept-Language` read anywhere. |
| `t.ts` / `tn()` | Flat dictionaries, single-pass `{token}` interpolation, `key_one`/`key_other` plurals, never returns a blank string (last resort is the key), development-only console warning for misses. |
| `useT.ts` | Hydration-safe: first render is English (matching prerender), a stored choice is applied in a layout effect before paint. Subscribes to the `nocharge:localechange` event and `storage` events. |
| Translated chrome | Header (nav, search, theme, seasonal, menu), footer (columns, analytics toggle, language selector, bottom row), breadcrumbs, brand link, consent banner, arcade stage bar + full-screen control, catalog filters/results counts/sort, search page/dialog, Storage Inspector status copy. |
| Untranslated on purpose | Article/guide/setup/printable body copy, page intros and SEO metadata, game HUDs and board text (phase 2), ad labels/slots (advertising contract), tool internals. |
| Prerender | Still `lang="en"` with English chrome. `index.html` carries a tiny pre-paint bootstrap that applies a **stored** `nocharge-locale` to `<html>` for returning visitors; nothing sniffs a header or redirects. |
| Tests | `scripts/i18n-chrome-parity-test.mjs` (inside `test:content`) checks key parity + `{placeholder}` parity + the runtime fallback contract; `scripts/smoke-test.mjs` still pins `<html lang="en"`; the Playwright suites pin `locale: 'en-US'` and seed `nocharge-locale: 'en'` wherever verbatim English chrome is asserted. |

- **Resolution order:** exact locale (`es-MX`) → base language (`es`) → `en` →
  the key itself (development warning). Dictionary files are flat
  `{"key": "value"}` maps; pluralization via a `key_one` / `key_other` suffix at
  first need.
- **Activation (phase 1 shipped):** a compact **language selector** in the site
  footer's brand block (the shared footer renders on legal pages too). Choice
  persists in `localStorage` under `nocharge-locale` (named in the Privacy
  page's storage paragraph with the other keys, and visible to the Storage
  Inspector's `nocharge:` prefix scan only as an unrelated key) and sets
  `document.documentElement.lang` + `data-locale`. **No `Accept-Language`
  auto-redirect** — surprise rewrites split crawls and annoy shared-device
  users. A stored value the site cannot resolve (`de-DE`) is left untouched and
  the interface stays English; the site never rewrites a value it did not set.
- **Prerendered HTML stays `lang="en"` at build time** in phases 1–2 (it is
  English content). The selector swaps *UI chrome* strings client-side after
  hydration. Update the smoke-test contract deliberately in the same PR that
  introduces dynamic `lang`.

## 4. URL and SEO plan (phase 3, when content is actually translated)

- **Subfolder locales** (`/es/arcade/checkers/`), not subdomains: one domain
  authority, one deploy, `VITE_BASE_PATH` already exists for path handling.
- `hreflang` alternates in `<head>` + `xhtml:link` alternates in `sitemap.xml`;
  canonical points at the locale's own URL; `x-default` → English.
- The prerender must emit each published route per locale (a locale allowlist
  keeps the 392-route build from multiplying silently; add a fixture count
  assertion like the current 363-path one).
- `llms.txt` / `llms-full.txt`: keep English as `x-default`; add per-locale
  files only when a locale's content is real (no machine-translated stubs).
- Articles/Setup translations are **separate content records** with
  `locale` + `translationOf` fields in the existing JSON schema — never
  machine-injected into `articleHtml`.

## 5. UI areas that need care (longer text, RTL)

| Area | Risk | Guard |
| --- | --- | --- |
| Shared arcade bar (`.arcade-game-stage__chrome`) — label + **Full screen** compact button | German/Finnish labels run 1.5–2× longer than English; the bar is one row on 320px | `flex-wrap` + `min-width: 0` on the actions cluster (already in place); visual pass at 320/390px per locale; keep labels to one word where possible |
| Game HUDs (`phase4c-game-controls`, scoreline, handoff, number-pad) | Turn prompts and status lines wrap; fixed-width buttons | Keep the existing 44px min targets and flex-wrap; never truncate status text (screen-reader users lose it too) |
| Inline banner strip (`--arcade-expanded-strip-h`) | Reserved height assumes the one-line `Advertisement` label; some locales are longer | Label is uppercase 10px single-line by design — cap with `text-overflow` per locale and re-measure the strip allowance; safe-area math is direction-agnostic |
| Filters, search, catalog cards | Longer words overflow chips and card titles | Existing `text-overflow: ellipsis` + wrapping; add overflow checks (the browser suites already measure 344 responsive overflow assertions) |
| Footer language selector | A two-line label + hint in a narrow brand column | Compact row with `flex-wrap`, a 34px select (40px under 680px), `max-width: 100%`, and a 290px hint; verified at 320/390/1440px in `en` and `es` (see the phase 1 verification note) |
| Arcade stage bar | `Full screen` pill on the right of a one-line stage label | Label ellipsizes; the actions box keeps its intrinsic width so longer translations (`Pantalla completa`) truncate the label instead of covering it |
| RTL (Arabic, Hebrew) | Flex rows mirror; boards must NOT auto-flip | Use CSS logical properties (`inset-inline`, `padding-inline`, `border-block-start`) in new rules; set `dir` on `<html>`; review each game individually — spatial boards (word search, grids) keep LTR geometry unless a game explicitly opts in |
| Dates/numbers | Prose dates in content are English strings | Use `Intl.DateTimeFormat`/`Intl.NumberFormat` for any *computed* display; leave editorial prose to the translation pipeline |
| Build-time string ops | `toLocaleLowerCase()`/`localeCompare` follow the build machine locale | Pin to `'en'` (or use `toLowerCase()` for ASCII keys) in `registry.ts`, `printableDiscovery.ts`, feed/asset scripts — do this **before** any locale ships |

## 6. Test contracts (updated in phase 1)

| Test | Contract after phase 1 |
| --- | --- |
| `scripts/smoke-test.mjs` | Unchanged: every prerendered route still ships `<html lang="en" data-event="none" …`; the language swap is client-side only. |
| `scripts/i18n-chrome-parity-test.mjs` (new, runs inside `test:content`) | Every non-`en` chrome dictionary has exactly the `en` keys and exactly the same `{placeholder}` tokens; also asserts the runtime chain (`es-MX` → `es` → `en` → key), single-pass interpolation, `_one`/`_other` plurals, and that `nocharge-locale` is the storage key. |
| `scripts/playwright-content-test.mjs` | Verbose English chrome/HUD assertions unchanged; the context now pins `locale: 'en-US'` and seeds `nocharge-locale: 'en'`. Every route also asserts the footer language selector exists once. |
| `scripts/playwright-holiday-test.mjs` / `playwright-asset-test.mjs` / `playwright-experience-shop-test.mjs` / `playwright-ad-placement-test.mjs` / `playwright-engine-loading-test.mjs` / `playwright-arcade-fullscreen-test.mjs` / `playwright-printables-test.mjs` / `playwright-theme-state-test.mjs` | Pin `locale: 'en-US'` (or seed `nocharge-locale: 'en'`) so `"Seasonal theme preference"`, `"Full screen"`, and the other English chrome names stay deterministic. |
| `scripts/content-registry-test.mjs` | Footer navigation still equals `{ label: 'Advertising Disclosure', to: '/advertising/', labelKey: 'nav.advertising' }`; Privacy must name `nocharge-locale`, the footer language selector, the missing `Accept-Language` sniffing, and the English-copy boundary. |

Adding a new chrome string means: add the key to `en.chrome.json`, add the same
key + placeholders to every other `*.chrome.json`, and use `t()` at the render
site (or `tn()` with `key_one`/`key_other` when the sentence names a count).

## 7. Phased rollout

0. **Hygiene — shipped 2026-12-09:** pinned the build-time and content-facing
   string ops to `'en'` (see the phase 0 audit above). No behavior change under
   `en-US`; a non-`en` host locale can no longer reorder or re-key published
   content. Guarded by `scripts/locale-pinning-test.mjs` inside `test:content`.
1. **UI chrome — part 1 shipped 2026-12-09 (English + Spanish):** `src/i18n/`
   (`config.ts`, `t.ts`, `useT.ts`, `dictionaries/en.chrome.json`,
   `dictionaries/es.chrome.json`), the footer language selector, the
   `nocharge-locale` storage key + Privacy disclosure, the `<html lang>` swap,
   and the `test:content` key/placeholder parity check
   (`scripts/i18n-chrome-parity-test.mjs`). Prerender stays `lang="en"`.
   Remaining phase 1 work: page intros, empty states, and 404 copy; the
   secondary-route chrome (alias redirect page); and translation review of the
   Spanish pilot by a fluent editor (the current strings are a working draft).

2. **Game/tool strings:** HUDs, tool controls, result labels. Per-game review
   of layout; no URL changes.
3. **Content + SEO:** translated content records, `/xx/` route prefixes,
   `hreflang`, sitemap alternates, per-locale `llms` notes. Editorial process
   owned by the publishing checklist (`docs/EDITORIAL_STANDARDS.md`).
4. **RTL pilot:** one language, logical-property sweep, per-game board review.

Each phase ships independently and can stop at any point without leaving dead
code — phase 0 is worth doing even if no other phase ever ships.

### Phase 1 part 1 verification (2026-12-09)

- `npm run build` prerenders all 363 routes with `lang="en"` and English chrome;
  `npm run test:content` now includes the chrome key/placeholder parity check.
- `scripts/playwright-i18n-test.mjs` (`npm run test:i18n-browser`) drives a
  production preview at 1440×900, 390×844, and 320×700 in both languages:
  selector persistence under `nocharge-locale`, `<html lang>`/`data-locale`
  swaps, English restoration, an unsupported stored value falling back to
  English without being rewritten, and translated header/footer/consent/arcade
  stage-bar chrome with no page-level horizontal overflow and a contained
  footer, stage row, full-screen button, and consent banner.
- Translating the stage bar exposed a narrow-viewport layout bug that English
  hid: Spanish "Pantalla completa" (183px) is 51px wider than "Full screen"
  (132px), so the flex-shrinking actions box let the control spill left and
  cover the stage label by 26.4px at 320px. The actions row no longer shrinks
  (`flex: 0 0 auto`), so the label ellipsizes as it already did in English.
  The browser suite compares the label and control rectangles directly, because
  a viewport-edge overflow check cannot see one element covering another; the
  check fails on the old CSS and passes now.
- Existing browser suites keep their English assertions deterministic by
  pinning `locale: 'en-US'` and seeding `nocharge-locale: 'en'` where needed.
- Prerendered English HTML was diffed against a pre-change build with the new
  head bootstrap removed: the visible text of `/`, `/arcade/`, `/tools/`,
  `/search/`, `/privacy/`, `/terms/`, and a catalog page is unchanged. Only
  React interpolation comments, the bootstrap script, the footer selector, and
  the Privacy disclosure differ.

## Phase 2 Status (Completed)

- Added `src/i18n/dictionaries/zh-Hans.chrome.json` and `src/i18n/dictionaries/ko.chrome.json` with full key and placeholder parity against `en.chrome.json` (125 keys each).
- Registered `zh-Hans` and `ko` in `src/i18n/config.ts`, `src/i18n/t.ts`, and `index.html` head bootstrap (`nocharge-locale`).
- Added `src/i18n/dictionaries/{en,es,zh-Hans,ko}.tools.json` (153 keys each) and wired `InteractiveModuleSlot`, `TicTacToe`, `LastToken`, `Hangman`, `LightsOut`, `TwentyFortyEight`, `Phase4CGame`, and `DetailPageTemplate` (`EmbedInstructions`) to `useT()` with `'en'` fallback.
- Tightened non-full-screen arcade banner spacing (`.arcade-game-ad-layout > .arcade-game-stage:not(.arcade-game-stage--fullscreen) + .arcade-inline-banner-strip { margin-top: -120px; }`, reducing stage-to-banner gap from 160px to 40px while preserving fullscreen `.arcade-inline-banner-strip` and companion ad separation).

## Phase 3 Status (Completed)

- Added the Phase 3 localized route allowlist (`PHASE3_LOCALIZED_PATHS`, `PHASE3_PREFIX_LOCALES`, `stripLocalePrefix`, `localizePath`) in `src/i18n/config.ts` and wired `/es/`, `/zh-Hans/`, and `/ko/` routes in `src/App.tsx`.
- Updated `scripts/prerender.mjs` to prerender all 21 allowlisted localized routes with `<html lang="...">`, `data-locale="..."`, self-referencing `<link rel="canonical">`, bidirectional `<link rel="alternate" hreflang="en|es|zh-Hans|ko">` and `hreflang="x-default"` tags, `xmlns:xhtml="http://www.w3.org/1999/xhtml"` `<xhtml:link>` alternates in `sitemap.xml` (384 indexable URLs), and per-locale `llms.txt` files.
- Updated `scripts/content-registry-test.mjs` to verify the 384-URL sitemap and `hreflang` / `x-default` alternates.
