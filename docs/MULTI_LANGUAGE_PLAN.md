# V2 multi-language plan (lightweight)

**Status:** proposal; phase 0 (locale hygiene) shipped 2026-12-09. Nothing
else in V2 is localized today; this plan describes a low-overhead way to add
languages without destabilizing the static build, the advertising contract, or
the test suite.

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

## 3. Proposed structure

```
src/i18n/
  config.ts          # supported locales, default 'en', fallback chain
  dictionaries/
    en.chrome.json   # header, footer, stage chrome, buttons, filters, consent UI
    en.games.json    # HUD, status lines, per-game instructions overlays
    en.tools.json    # tool controls + result labels
    <locale>.*.json  # same keys, translated values
  t.ts               # t(locale, key, vars?) with fallback + dev warnings
  useT.ts            # React hook: reads <html lang> + subscribes to changes
```

- **Resolution order:** exact locale (`es-MX`) → base language (`es`) → `en` →
  the key itself (development warning). Dictionary files are flat
  `{"key": "value"}` maps; pluralization via a `key_one` / `key_other` suffix at
  first need.
- **Activation (phase 1–2):** a compact **language selector** in the site
  footer (and on legal pages). Choice persists in `localStorage` under
  `nocharge-locale` (disclosed with the other keys on the Privacy page's
  Storage Inspector) and sets `document.documentElement.lang`. **No
  `Accept-Language` auto-redirect** — surprise rewrites split crawls and annoy
  shared-device users.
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
| RTL (Arabic, Hebrew) | Flex rows mirror; boards must NOT auto-flip | Use CSS logical properties (`inset-inline`, `padding-inline`, `border-block-start`) in new rules; set `dir` on `<html>`; review each game individually — spatial boards (word search, grids) keep LTR geometry unless a game explicitly opts in |
| Dates/numbers | Prose dates in content are English strings | Use `Intl.DateTimeFormat`/`Intl.NumberFormat` for any *computed* display; leave editorial prose to the translation pipeline |
| Build-time string ops | `toLocaleLowerCase()`/`localeCompare` follow the build machine locale | Pin to `'en'` (or use `toLowerCase()` for ASCII keys) in `registry.ts`, `printableDiscovery.ts`, feed/asset scripts — do this **before** any locale ships |

## 6. Test contracts to update when localization lands

- `scripts/smoke-test.mjs` — asserts `<html lang="en"` on every route.
- `scripts/playwright-content-test.mjs` — asserts verbatim HUD strings
  (e.g. `"Player 2's Turn. Place your O."`).
- `scripts/playwright-holiday-test.mjs` / `playwright-asset-test.mjs` — assert
  the `"Seasonal theme preference"` select label and related chrome.
- All Playwright suites should pin `locale: 'en-US'` (or the locale under test)
  in their browser contexts, so dictionary state is deterministic.

## 7. Phased rollout

0. **Hygiene — shipped 2026-12-09:** pinned the build-time and content-facing
   string ops to `'en'` (see the phase 0 audit above). No behavior change under
   `en-US`; a non-`en` host locale can no longer reorder or re-key published
   content. Guarded by `scripts/locale-pinning-test.mjs` inside `test:content`.
1. **UI chrome (1–2 days per locale):** `src/i18n/` + `useT` + dictionaries for
   header/footer/arcade bar/consent UI + footer language selector +
   `nocharge-locale` storage key + Privacy disclosure + test updates above.
   Add a key-parity check to `test:content` that compares every locale with
   English and fails on missing or extra dictionary keys and mismatched
   interpolation placeholders.
   Spanish (`es`) is the natural pilot (large audience, Latin script, familiar
   diacritics).
2. **Game/tool strings:** HUDs, tool controls, result labels. Per-game review
   of layout; no URL changes.
3. **Content + SEO:** translated content records, `/xx/` route prefixes,
   `hreflang`, sitemap alternates, per-locale `llms` notes. Editorial process
   owned by the publishing checklist (`docs/EDITORIAL_STANDARDS.md`).
4. **RTL pilot:** one language, logical-property sweep, per-game board review.

Each phase ships independently and can stop at any point without leaving dead
code — phase 0 is worth doing even if no other phase ever ships.
