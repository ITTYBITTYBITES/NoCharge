# Multi-language implementation and next steps

**Status (2026-12-19):** NoCharge ships eight left-to-right interface locales: English (`en`), Spanish (`es`), Simplified Chinese (`zh-Hans`), Korean (`ko`), Brazilian Portuguese (`pt-BR`), Hindi (`hi`), Russian (`ru`), and Italian (`it`). English is the source and fallback. Shared chrome and game/tool shell strings are localized; most page-body, article, guide, setup, and printable content remains English. This is not a claim of complete site translation.

## Current route and sitemap contract

- `src/i18n/config.ts` is the source of truth for supported locales, aliases, localized routes, and locale resolution.
- Seven paths are localized for each of the seven non-English locales: `/`, `/arcade/`, `/tools/`, `/about/`, `/advertising/`, `/privacy/`, and `/terms/`. English routes stay unprefixed. The case-sensitive Brazilian Portuguese prefix is `/pt-BR/`.
- That is **49 localized canonical URLs** (7 locales × 7 paths). They supplement **809 base canonical URLs** for **858 canonical sitemap URLs** in total. The current prerender inventory contains **835 pages**.
- Localized pages have self-canonicals and reciprocal `hreflang` alternates, including `x-default` for English. The sitemap carries the same alternates for localized URLs.
- Eight supported locales do not mean eight fully translated content catalogs. Localized route copy and metadata identify the interface locale while making the English page-body boundary explicit.
- No `Accept-Language` sniffing or automatic locale redirect is used. A visitor may choose a locale in the footer; the selection uses the existing `nocharge-locale` storage key and can be changed at any time.

## Current content boundary

- Shared navigation, footer, consent UI, filters/search, and game/tool shell strings have locale dictionaries under `src/i18n/dictionaries/`.
- Article, guide, Quiet Setup, printable, and most product-description bodies remain English unless a page has been deliberately translated and reviewed. Do not treat translated chrome or a localized URL as a translated article.
- All eight shipped locales are LTR. RTL languages are not currently supported; do not add `dir="rtl"` or mirror spatial game boards without a separate design and accessibility review.
- Computed locale-sensitive sorting and casing remain pinned to deterministic English rules through `src/lib/localePinning.ts`; user-selected UI locale does not change canonical slugs or registry order.

## Future translation work

1. Keep the existing locale allowlists and explicit footer choice; do not add surprise redirects.
2. Translate body content only through a reviewed editorial workflow. Keep translations as distinct, source-traceable records rather than replacing English HTML with an unreviewed machine translation.
3. Add a localized canonical route and reciprocal alternates only when its translated content is complete. Update the sitemap and LLM directory intentionally, then revise route-count tests in a separately scoped change.
4. Treat RTL as its own product phase: test logical CSS properties, screen-reader language/direction, spatial boards, and every supported viewport before publishing a locale.

## Verification

- `scripts/i18n-chrome-parity-test.mjs` runs inside `npm run test:content`; it checks dictionary-key and placeholder parity, the eight-locale configuration, runtime fallback behavior, and translated examples.
- `scripts/content-registry-test.mjs` verifies localized route generation, canonical/hreflang relationships, localized LLM files, and the sitemap total of **858** (809 base + 49 localized). Existing route/count assertions are maintained.
- `scripts/playwright-i18n-test.mjs` exercises locale choice, persistence, rendered language, and responsive shared chrome at desktop and narrow mobile widths.
- The production build generates the prerendered route HTML and canonical sitemap from the source allowlists; `dist/` remains generated output and is not committed.
