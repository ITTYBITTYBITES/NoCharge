# Barn Road Chronicles — Act 2 ("Pine Valley") & Menu Architecture

## Module Split
- `src/modules/experiences/brc/act1Data.ts`: Act 1 view metadata, item icons, loot tables, lock code, chapter titles, and field clues.
- `src/modules/experiences/brc/act2Data.ts`: Act 2 view metadata, item icons, loot tables, chapter titles, and `Act2State` schema.
- `src/modules/experiences/brc/act2Handlers.ts`: Registers Act 2 views, hotspot handlers, and ambience hooks via the `BrcRegistry` seam (`registerView`, `registerHotspotHandler`, `setAmbienceHook`).
- `src/modules/experiences/initBarnRoadGame.js`: Core DOM/canvas engine, lifecycle (`AbortController` + wrapped timers), `SoundEngine` (procedural Web Audio only, 0 KB recordings), and menu controllers.

## Act 2 Views & Puzzles
1. `view-main-street` (*Pine Valley · Main Street*): Hub connecting Diner, Clock Tower, Town Archive, and Silas's Cabin.
2. `view-diner` (*Pine Valley · Rosie's Diner*): Talk to Rosie; inspect the corner booth to collect `ledger-page`.
3. `view-clock-tower` (*Pine Valley · Clock Tower*): Inspect the bronze plaque to collect `cache-key`.
4. `view-archive` (*Pine Valley · Town Archive*): Combine `ledger-page` + `cache-key` at the Archive Cabinet to unlock `cabin-key`.
5. `view-silas-cabin` (*Pine Valley · Silas's Cabin*): Inspect Silas's workbench to complete Act 2 and reveal `#act2-finale-card` (with disabled `"Continue to Act 3 — Coming soon"`).

## Save Schema (`brc_act1_state`, `version: 2`)
- Keeps `brc_act1_state` and `brc_act1_mute` keys unchanged.
- Adds `version: 2`, `act2: { unlocked, completed, unlockedStates }`, and `settings: { volume, subtitles }`.
- `loadState()` treats missing `version` as v1 and preserves `parsed.act2` and `parsed.settings` on v2 loads.
- `resetState()` clears both Act 1 and Act 2 progress and returns to `view-exterior`.

## Dormant H5 Ads Seam
- `MONETIZATION_CONFIG.h5GamesAds.enabled` remains `false as const`.
- `onChapterEnd` fires only at natural scene/chapter boundaries (`endArrival`, `playViewNarrative`, `completeCrank`, `finishRestoration`).
- `DetailPageTemplate.tsx` keeps `allowedBreakpoints: []` for BRC in production.

## Asset Manifest
See `public/experiences/barn-road-chronicles/game/assets/MANIFEST.md` for ready WebP/JPG assets and Act 2 / menu placeholder plates.
