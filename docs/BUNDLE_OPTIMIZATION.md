# Bundle optimization

Measured against foundation commit `4f883ba` with Vite production builds. Sizes are decimal kB; gzip totals sum independently compressed JS files, not browser timing or INP scores.

| Measurement | Before | After |
| --- | ---: | ---: |
| Largest entry chunk | 551.24 kB | 381.73 kB |
| Registry chunk | 886.08 kB | 182.01 kB |
| New teacher / printable / Arcade / tool catalog chunks | part of registry | 288.67 / 156.26 / 132.13 / 122.28 kB |
| Bootstrap static import graph | 551.68 kB / 145.36 kB gzip | 414.14 kB / 108.33 kB gzip |
| Home startup graph, including route + SEO | 1535.47 kB / 381.61 kB gzip | 1400.37 kB / 347.67 kB gzip |
| JS chunks exceeding 500 kB | 2 | 0 |

## What changed

- `vite.config.ts`: emit the build manifest; split authored catalog modules at explicit boundaries with `onlyExplicitManualChunks`. Do not raise `chunkSizeWarningLimit` or force all dependencies into vendor chunks.
- `src/i18n/t.ts`: keep English fallback dictionaries static, load other language pairs on demand with shared promises and atomic registration. SSR still has all dictionaries synchronously available through an SSR-only eager glob.
- `src/main.tsx`: preload the route language and optional saved preference before hydration. Existing static HTML remains visible during network fetches.
- `src/i18n/useT.ts`: retain synchronous preference persistence; load dictionaries before switching visible text. Superseded selections cannot overwrite a later choice. Failed loads retain the current interface.
- `src/modules/InteractiveModuleSlot.tsx`, `src/styles.css`: keep the existing React.lazy module boundary; expose its module ID and reserve persistent tool/game minimum heights through loading, errors and successful rendering. Taller accessible modules are not clipped. This reduces chunk-loading shifts; it is not a guarantee of zero CLS for every game, viewport or subsequent gameplay state.
- `src/modules/arcade/GameFullscreen.tsx`: explicitly save and restore page scroll across viewport-expanded mode; do not depend on scroll anchoring after removing a tall reserved stage from flow.
- `scripts/bundle-budget-test.mjs`, `package.json`: enforce actual JS file sizes, verify home startup excludes game engines and unused locales, and check representative static HTML/SEO. The budget check runs in the existing content suite.
- `scripts/playwright-bundle-loading-test.mjs`: mobile engine-isolation, delayed Last Token stage geometry and lazy-language smoke test. Run with `node scripts/playwright-bundle-loading-test.mjs` using an installed Playwright Chromium.

## Prerender and remaining shared code

The server still resolves route components before calling `renderToString`. Full headings, instructions, rules and SEO are outside the interactive module boundary. The only intentional loading placeholder is the playable module itself, matching its first client render. No headless-browser prerender or streaming fallback was introduced.

Individual game/tool components and editorial article bodies were already dynamically imported; these boundaries remain intact. Phase4C games share a roughly 76.5 kB renderer/engine chunk, loaded only on relevant game pages. Each of the three Experience engines remains an on-demand chunk below 87 kB. English fallback strings and React/router runtime remain shared.

Catalog partitioning removes the oversized registry chunk but does not itself reduce total catalog bytes. Synchronous publication-gated selectors still need the full catalog, including authored rules and printable data, on catalog-consuming routes. This pass's real startup-byte saving comes primarily from not shipping seven unused interface languages. Further separating listing summaries from detail/worksheet payloads is a larger schema/loader migration, deliberately not hidden behind inflated performance claims here. The editorial hub chunk remains about 299.5 kB and is route-lazy.

No dependencies or workflow files were changed. No field INP/CLS score is claimed.

## Track 4.1 — Per-section content registry split (2026-12-24)

The global `src/content/registry.ts` module (506 published entries across five sections) is no longer in any client chunk. Route code reads either the generated, lightweight `src/content/catalogManifest.json` (card/search/facet/related projection, ~337 kB pretty, ~38 kB gzip) or the per-section catalogs, which are loaded on demand through `import()` behind `src/content/loaders.ts` and cached in `src/content/catalogCache.ts`.

- `src/content/catalogs/{arcade,experiences,tools,guides,printables}.ts` — the five authored catalogs, imported only through `loaders.ts`.
- `src/content/loaders.ts` — memoized dynamic loaders; `warmCatalogsForRouteId()` maps each content route id to its own section(s) and runs in parallel with the page chunk (`withCatalogWarm` in `src/App.tsx`), so `hydrateRoot` waits only on the current route's loader. F1 prefetch (`routePrefetch`) warms the same loaders on intent.
- `src/content/manifest.ts` + `src/content/catalogManifest.json` — published-card projection for `/`, nav, search, Discover, related rails and facets. Regenerated by `scripts/generate-content-manifests.mjs` (`--check` runs in `test:content-manifests`).
- `src/content/homePrintablePreviews.json` — the three homepage printable preview sheets, so the homepage never pulls a printable catalog chunk.
- `src/seo/pageSeoManifest.json` + `src/seo/clientPageSeo.ts` — title/description/robots/canonical for 932 routes (~47 kB gzip, lazy chunk) so client-side navigation no longer imports the prerender-only `src/site.ts` (which pulled every catalog into the browser). Structured data stays in the prerendered static HTML; `usePageSEO` drops the stale `<script id="structured-data">` when the resolved record has none.
- `src/content/entries.ts` was split into `toolEntries.ts` / `guideArticles.ts` (re-exported for compatibility) so the guides catalog chunk no longer statically imports the tools catalog chunk.
- The prerender (`scripts/prerender.mjs`) runs against a Vite SSR middleware server that warms all section catalogs once at server boot (`vite.config.ts`, `nocharge-ssr-content-warm`); `src/site.ts` evaluates the prerender manifest at module scope, so this is a build-time concern only. Client hydration and client navigation warm only the current route.

Measured on this branch (Vite production build, gzip -9, file-summed closures):

| Measurement | Before | After |
| --- | ---: | ---: |
| Bootstrap static import graph | 435.77 kB / 114.37 kB gzip | 428.35 kB / 112.39 kB gzip |
| `/` home startup | 1566.47 kB / 389.26 kB gzip | 788.36 kB / 175.26 kB gzip |
| `/setup/<slug>/` | 451.42 kB / 121.38 kB gzip | 443.45 kB / 119.26 kB gzip |
| `/printables/<slug>/` incl. printables catalog | 1596.03 kB / 396.64 kB gzip | 1374.27 kB / 282.34 kB gzip |
| `/arcade/<slug>/` incl. arcade catalog | 1680.35 kB / 422.50 kB gzip | 1054.19 kB / 254.58 kB gzip |
| `/experiences/shattered-foil/` incl. experiences catalog | 1680.35 kB / 422.50 kB gzip | 958.86 kB / 225.50 kB gzip |

`scripts/bundle-budget-test.mjs` now asserts the split: the registry and `src/site.ts` are absent from the client manifest, every per-section catalog is a dynamic entry, no route's static closure contains a catalog chunk, and no content route's initial closure contains a catalog chunk outside its own section.
