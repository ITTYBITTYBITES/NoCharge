# Archive — V1 and superseded notes

This file is the single concise historical archive for retired V1 (Astro-era)
documentation and superseded one-off audits that were consolidated and deleted.
It preserves only the design, policy, and factual takeaways that can still
inform V2 work. Nothing here describes current behavior unless the current V2
docs say so too; for live reality, trust the content registry, the runtime code,
and the operational docs linked from [`README.md`](../README.md).

Deleted files (all with zero code/test references at removal time): `MY_ARCADE_DATA_MODEL.md`,
`MY_ARCADE_VISUAL_REVIEW.md`, `LAB_INTEGRATION_AUDIT.md`, `CI_LIGHTHOUSE.md`, `CI_BROWSER_MATRIX.md`,
`AWIN_INTEGRATION.md`, `BARN_ROAD_AND_PRINTABLES_AUDIT.md`, `BRAND_VISUAL_REVIEW.md`,
`CONTENT_ACCURACY_MATRIX.md`, `CONTENT_DEPTH_REVIEW.md`, `FUNCTIONAL_GAME_QA_MATRIX.md`,
`NEW_SOLO_GAMES_VISUAL_REVIEW.md`, `QUIET_SETUP_VISUAL_REVIEW.md`, `QUIET_SETUP_ILLUSTRATION_AUDIT.md`,
`PASS_AND_PLAY_VISUAL_REVIEW.md`, `SOLITAIRE_SHARED.md`, `SOUND_DESIGN_BASELINE_2026-08-27.md`,
`SOUND_DESIGN.md`'s V1 audio system (rewritten for V2), `BEACON_LATTICE_CAPTURE.md`,
`BEACON_LATTICE_PUZZLE_REVIEW.md`, `H5_GAMES_MONETIZATION_AUDIT.md`, `ART_ASSETS.md`, `MEMORY_MATCH_ART.md`,
`FREECELL.md`, `KLONDIKE.md`, `MINI_SUDOKU.md`, `NONOGRAM.md`, `TILE_GARDEN.md`, `TWENTY_FORTY_EIGHT.md`,
`WORD_SEARCH.md`, `COLOR_FLIP.md`, and `specs/expansion-summary.md`.

---

## Retired V1 features

### My Arcade (`MY_ARCADE_DATA_MODEL.md`, `MY_ARCADE_VISUAL_REVIEW.md`)

V1 shipped a `/my-arcade/` dashboard (solo records, Recently Played, and a Pass & Play section)
reading per-game `localStorage` keys such as `nocharge:<game>:high`, `nocharge:<game>:best-moves`,
`nocharge:pref:recently-played`, `nocharge:pref:beacon-lattice-progress`, and the six
`nocharge:passplay:match:*` records. The dashboard, its route, and those keys are all retired.

Durable takeaways:

- Records are local-only, optional, and must never block play; storage-unavailable states explain
  themselves and leave every game link usable.
- Display only metrics the game itself presents; never invent history, streaks, or "time played".
- Clear-game-data flows must clear every game record in one confirmed action without touching the
  analytics consent choice (V2 keeps this boundary in `src/pages/LegalPages.tsx`).
- V2 storage is the single `nocharge:arcade-slice-v1` record set (`best`, `highest`, `completed[]`,
  capped and validated in `src/modules/arcade/game-storage.ts`), plus the documented preference keys.

### Lab / high-intensity section (`LAB_INTEGRATION_AUDIT.md`)

A 2026-09-09 plan for a separate high-intensity HTML5 section with a nav mode toggle, canvas HUD
rules, three brand naming pairs, and ad lifecycle hooks. The section was never built.

Durable takeaways: keep calm/quiet arcade aesthetics separated from any high-intensity surface;
never mix a fixed-viewport HUD with page scrolling; ad lifecycle hooks must pause through the
shared runtime pause reasons (this boundary now lives in `src/modules/arcade/runtime.ts` and
`docs/ADVERTISING_STATE.md`).

### Shared Solitaire infrastructure (`SOLITAIRE_SHARED.md`)

V1 kept `src/games/shared/solitaire/` (card types, seeded xorshift128+ PRNG, Fisher–Yates shuffle)
for Klondike and FreeCell. V2 card play is a clean-room engine in
`src/modules/arcade/phase4c-engines.ts`. Durable takeaways: seeded, reproducible deals; standard
suits only; never display or imply winnability percentages or optimal-strategy claims.

### Awin affiliate program (`AWIN_INTEGRATION.md`)

An Awin publisher integration (publisher 3025417, Convert-a-Link) was planned behind a feature
flag and then retired. Display advertising was later reinstated via Adsterra. No Awin script has
ever shipped in V2. Amazon Associates remains the only affiliate program (see
`AMAZON_ASSOCIATES_OWNER_CHECKLIST.md`).

### V1 sound system (`SOUND_DESIGN.md` V1 content, `SOUND_DESIGN_BASELINE_2026-08-27.md`)

V1 ran a large ambient engine (`audio/catalog.ts`, `audio/engine.ts`, an AudioWorklet noise source
at `public/audio/nocharge-ambient-worklet.js`), ten procedural soundscapes, per-game
`shared/audio/play(name)` events, and `nocharge:pref:*` audio keys. The 2026-08-27 baseline recorded
that system before a redesign on PR #35. All of it is retired; the current audio surfaces are
documented in `SOUND_DESIGN.md` (V2).

Durable takeaways: every audible sample is procedural (no recordings, loops, or third-party audio);
sound is opt-in with a visible mute control and never autoplays; `prefers-reduced-motion` governs
visual motion only, sound has its own controls; live announcements never depend on audio.

---

## Superseded audits and plans

### Barn Road diagnostics + Printables audit (`BARN_ROAD_AND_PRINTABLES_AUDIT.md`)

A two-part one-off: (1) BRC right-edge clipping/touch root causes (fixed HUD grid, `dvh` stage
height, DPR caps, CSS cascade order, hit-test hygiene) and (2) the Printables architecture and
rollout plan. Both parts shipped (PR #72 BRC HUD/fullscreen work, PR #73 the 15-sheet Printables
catalog). Current state lives in `docs/ADVERTISING_STATE.md` (printables ad slots and print CSS)
and the site routes.

Durable takeaways for the printables catalog: `/printables/` is a hub, six category routes
(`art-design`, `learning-practice`, `planning-logs`, `puzzles-logic`, `tabletop-game-night`, and
`words-language`), and 15 sheet detail routes with a zero-backend print pipeline (Letter/A4 print
CSS, optional answer-key page break, no ad creative in print). Host brand CSS must never leak
into an embedded game, and canvas hit-testing must exclude inactive scenes.

### H5 Games monetization audit and elevation plan (`H5_GAMES_MONETIZATION_AUDIT.md`)

A 2026-11-29 source review ranking all 28 arcade games for future rewarded-ad potential, with a
shared implementation boundary and per-game hint/restore designs. Never implemented; the H5 seam
stays hard-locked in `src/integrations/advertising.ts`.

Durable takeaways: do not activate the seam as-is (the runtime's automatic `next` breakpoint flow
is not a rewarded flow); a reward must be explicit opt-in, granted exactly once in `adViewed`,
never placed over a board or near a display ad, must never affect competitive comparisons, and
must go through provider lifecycle and consent review first. Two-player games must not receive
asymmetric paid advantages.

### GEO/Entity SEO era references

`docs/specs/expansion-summary.md` recorded V1 expansion specs (games, `llms.txt` endpoints) and
pointed at a since-deleted `IMPLEMENTATION_STATUS.md`; its remaining useful facts (llms.txt
exists; spec acceptance criteria live with the code and tests) are reflected in the current docs.

### Content accuracy matrix and content-depth review (`CONTENT_ACCURACY_MATRIX.md`, `CONTENT_DEPTH_REVIEW.md`)

2026-08-19 editorial audits mapping public claims to V1 runtime files (`src/games/*/main.ts`).
Durable takeaway (now part of `EDITORIAL_STANDARDS.md`): every public gameplay/storage claim is
verified against current code and tests before publishing, and material reviews are recorded with
honest dates in content metadata.

### Functional game QA matrix (`FUNCTIONAL_GAME_QA_MATRIX.md`)

A one-time 2026-08-25 functional verification of the 17 V1 games (engine unit tests, mobile
interaction, persistence, pause/recovery). Superseded by the V2 verification suites
(`npm test`, `MOBILE_GAME_QA.md`, `MANUAL_ACCESSIBILITY_CHECKLIST.md`).

### CI Lighthouse and browser matrix (`CI_LIGHTHOUSE.md`, `CI_BROWSER_MATRIX.md`)

V1 offered `npm run lighthouse` (Lighthouse CI against Astro preview) and a Playwright config with
a Chromium merge gate plus `FULL_BROWSER_MATRIX=1` extended runs (`npm run test:e2e:matrix`). All
of that tooling is gone. Durable takeaways: Chromium is the required browser gate (V2 runs it
inside `npm test` and the deploy workflow); extended browsers are manual-only checks and must not
be described as passing unless a recorded manual run says so; Lighthouse-style budgets are release
guidance, not merge requirements.

---

## One-off visual reviews

`BRAND_VISUAL_REVIEW.md`, `MY_ARCADE_VISUAL_REVIEW.md`, `NEW_SOLO_GAMES_VISUAL_REVIEW.md`,
`QUIET_SETUP_VISUAL_REVIEW.md`, `PASS_AND_PLAY_VISUAL_REVIEW.md`, and
`QUIET_SETUP_ILLUSTRATION_AUDIT.md` were milestone reviews built from mounted-DOM Playwright
captures and pixel/geometry assertions (2026-08 era). Their findings were resolved and their
capture artifacts expired.

Durable takeaways: verify visuals from the rendered DOM of a real mounted game (never reconstructed
artwork presented as a screenshot); measure geometry rather than trusting width assertions; check
focus visibility, consent-layer stacking, layout shift, and 320 px reflow; generated decorative
art is never presented as live gameplay; Quiet Setup illustrations must show the article's actual
subject, carry no baked-in words, and be regenerated at the source when defective (batch
generation of at most five images, each inspected before the next batch).

---

## Per-game V1 design notes

`FREECELL.md`, `KLONDIKE.md`, `MINI_SUDOKU.md`, `NONOGRAM.md`, `TILE_GARDEN.md`,
`TWENTY_FORTY_EIGHT.md`, `WORD_SEARCH.md`, and `COLOR_FLIP.md` documented the feature-rich V1
games (per-game storage keys, pencil marks, difficulty tiers, curated puzzle libraries, Visual vs
Turn-based Color Flip modes). The V2 games are clean-room modules
(`src/modules/arcade/`, registry records in `src/content/arcade-phase4c.ts` and
`arcade-batch.ts`) whose rules, controls, storage, and claims are documented by their own
registry records and game pages — those are authoritative.

Durable takeaways shared by all games:

- No timers, streaks, leaderboards, winnability percentages, "optimal play" claims, or health/
  cognitive/educational claims. Records are factual local notes only ("Best: 1024" is a record,
  never a judgment).
- Accessibility: labeled controls and cells, keyboard paths with visible focus, live status
  announcements, forced-colors-friendly borders, zoom/reflow without horizontal overflow, and
  reduced-motion handling that never removes information.
- Color Flip terminology (Visual/Turn-based; Green/Blue/Amber/Rose labels) and Word Tile Rush
  terminology (adjacent letter paths, valid words) from the V1 era are retained in the editorial
  vocabulary where the V2 runtime still uses them.

### Beacon Lattice reviews (`BEACON_LATTICE_CAPTURE.md`, `BEACON_LATTICE_PUZZLE_REVIEW.md`)

V1 maintained a 24-puzzle catalogue (`bl-01` … `bl-24`, single- and multi-solution boards with
par/beacon notes) and mounted-DOM screenshot capture commands (`npm run capture:beacon`) at the
old `/games/beacon-lattice/` route. The V2 Beacon Lattice is a clean-room module with its own
registry record. Durable takeaways: gameplay screenshots are captures of the mounted game DOM at
1440×900 / 720×1280 conventions with analytics consent seeded denied; puzzle reviews are
development artifacts, never published answer keys; authored par values are editorial targets,
never proven optima.

---

## Art pipeline V1 (`ART_ASSETS.md`, `MEMORY_MATCH_ART.md`)

V1 generated per-game art packages under `public/game-art/<slug>/` (icon, covers, social cards,
guide headers, screenshots, control diagrams) with `art:*` npm scripts writing canonical SVGs to
`scripts/art-sources/`. The Memory Match pilot (`scripts/generate-memory-match-art.mjs`,
`npm run art:memory`) is documented there too. The whole pipeline is retired.

Durable takeaways: original artwork only (no stock, borrowed game art, or another title's
imitation); raster covers were reproducible from vector sources and checked by an art-drift gate;
file-size budgets (SVG ≤ 20 KB, square cover ≤ 90 KB, landscape/guide header ≤ 130 KB, social
card ≤ 160 KB, mobile screenshot ≤ 140 KB, desktop screenshot ≤ 180 KB); never bake body copy
into raster artwork. Current asset governance is `assets/README.md`, `assets/manifest.csv`, and
`src/assets/assetRegistry.ts` (enforced by `npm run test:assets`); current editorial art lives in
`public/setup-art/` and `public/editorial-art/`.

---

## V1 routes and commands referenced anywhere in this archive

`/my-arcade/`, `/lab/`, `/games/<slug>/`, `/media/`, `src/pages/*.astro`, `src/games/**`,
`src/lib/local-game-data.ts`, `npm run check`, `npm run lighthouse`, `npm run art:*`,
`npm run capture:beacon`, `npm run kit:media`, `npm run test:e2e:matrix`, `astro preview`, and
`tests/e2e/*` are all retired V1 names. The V2 equivalents are the routes in
[`README.md`](../README.md), `src/modules/**`, `src/content/**`, and the npm scripts in
`package.json` (`npm run build`, `npm run test:content`, `npm run test:assets`, `npm test`).
