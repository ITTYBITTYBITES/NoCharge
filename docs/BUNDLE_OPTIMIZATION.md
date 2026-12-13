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
