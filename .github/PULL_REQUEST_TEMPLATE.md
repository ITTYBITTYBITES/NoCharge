## Checklist

- [ ] `npm run build` passes (type-check, setup-feed generation, bundle, and prerender).
- [ ] `npm run test:content` passes (content registry, theater, ad placement, experience shop, edge-header unit, and route-timeout checks).
- [ ] `npm run test:assets` passes (asset registry, manifest targets, and provenance checks).
- [ ] Full `npm test` verification suite passes, including the Playwright browser suites (use `LD_LIBRARY_PATH=/tmp/al2023/lib` locally if headless Chromium needs it).
- [ ] **If content changed** (`src/content/**`): publication gates, unique SEO metadata, and prerendered routes still pass `npm run test:content`, and new or changed copy follows `docs/EDITORIAL_STANDARDS.md`.
- [ ] **If modules changed** (`src/modules/**`): game/tool behavior matches its content-registry record, browser storage stays on the documented V2 keys (`nocharge:arcade-slice-v1`, `nocharge:consent`, `nocharge-theme`, `nocharge-seasonal-mode`, `nocharge-locale`, `brc_act1_state`, `brc_act1_mute`), and `docs/PASS_AND_PLAY.md` or other affected docs are updated alongside the code.
- [ ] **If assets changed** (`src/assets/**`, `assets/`, `public/`): `npm run test:assets` passes, new artwork is registered in `assets/manifest.csv`, and no unapproved artwork is imported into `src/` or copied into `public/`.
- [ ] **If interface chrome changed** (`src/i18n/**`): `npm run test:content` passes its chrome-dictionary key-parity and placeholder checks, `src/i18n/dictionaries/en.chrome.json` stays the source of truth, and `docs/MULTI_LANGUAGE_PLAN.md` records the phase status.
- [ ] **If ad slots or `src/integrations/advertising.ts` changed:** placements match `docs/ADVERTISING_STATE.md`, only approved Adsterra unit keys are used, ad frames keep the sandbox without `allow-top-navigation`, and `npm run test:ads-placement` passes.
- [ ] Catalog-count copy checked against the content registry (About, legal pages, and any article that names the game/tool/printables catalog).
