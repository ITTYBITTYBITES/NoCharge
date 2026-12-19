# Batch 03 · adaptive tool-entry icons (PR A)

**Asset count:** 13 distinct, hand-authored source SVGs plus 13 losslessly minified derivatives.\
**Format / dimensions:** transparent SVG, `viewBox="0 0 24 24"`, explicit 24 × 24 px.\
**Style:** matches the Batch 02 tool-entry treatment: neutral linework inherits `currentColor`; accents use `--nocharge-icon-accent`; recessed fills use `currentColor`.\
**Scope:** the 13 published tools that had no `assetIconId`. No Arcade/game entry receives Batch 03 artwork.\
**Authorization:** explicit user request for PR A (2026-12-17), scoped to the 13 manifest-listed tool targets.\
**Integration:** each semantic ID is assigned to one published tool entry and rendered inline in its `ContentCard` and detail-page heading by `AdaptiveIcon`; no external image request is made.

## Asset map

| Manifest ID | Tool path | Semantic ID | Source | Optimized derivative |
|---|---|---|---|---|
| NC21-B03-R3.1 | `/tools/word-counter/` | `word-counter-tool` | `source/nc21-b03-r3-1-word-counter.svg` | `optimized/nc21-b03-r3-1-word-counter-min.svg` |
| NC22-B03-R3.1 | `/tools/json-workbench/` | `json-workbench-tool` | `source/nc22-b03-r3-1-json-workbench.svg` | `optimized/nc22-b03-r3-1-json-workbench-min.svg` |
| NC23-B03-R3.1 | `/tools/contrast-checker/` | `contrast-checker-tool` | `source/nc23-b03-r3-1-contrast-checker.svg` | `optimized/nc23-b03-r3-1-contrast-checker-min.svg` |
| NC24-B03-R3.1 | `/tools/nonogram-clue-calculator/` | `nonogram-clue-tool` | `source/nc24-b03-r3-1-nonogram-clue-calculator.svg` | `optimized/nc24-b03-r3-1-nonogram-clue-calculator-min.svg` |
| NC25-B03-R3.1 | `/tools/solitaire-comparator/` | `solitaire-comparator-tool` | `source/nc25-b03-r3-1-solitaire-comparator.svg` | `optimized/nc25-b03-r3-1-solitaire-comparator-min.svg` |
| NC26-B03-R3.1 | `/tools/sudoku-helper/` | `sudoku-helper-tool` | `source/nc26-b03-r3-1-sudoku-helper.svg` | `optimized/nc26-b03-r3-1-sudoku-helper-min.svg` |
| NC27-B03-R3.1 | `/tools/focus-order-demo/` | `focus-order-tool` | `source/nc27-b03-r3-1-focus-order-demo.svg` | `optimized/nc27-b03-r3-1-focus-order-demo-min.svg` |
| NC28-B03-R3.1 | `/tools/word-scoring/` | `word-scoring-tool` | `source/nc28-b03-r3-1-word-scoring.svg` | `optimized/nc28-b03-r3-1-word-scoring-min.svg` |
| NC29-B03-R3.1 | `/tools/visual-timer/` | `visual-timer-tool` | `source/nc29-b03-r3-1-visual-timer.svg` | `optimized/nc29-b03-r3-1-visual-timer-min.svg` |
| NC30-B03-R3.1 | `/tools/tournament-bracket/` | `tournament-bracket-tool` | `source/nc30-b03-r3-1-tournament-bracket.svg` | `optimized/nc30-b03-r3-1-tournament-bracket-min.svg` |
| NC31-B03-R3.1 | `/tools/dice-roller/` | `dice-roller-tool` | `source/nc31-b03-r3-1-dice-roller.svg` | `optimized/nc31-b03-r3-1-dice-roller-min.svg` |
| NC32-B03-R3.1 | `/tools/tap-metronome/` | `tap-metronome-tool` | `source/nc32-b03-r3-1-tap-metronome.svg` | `optimized/nc32-b03-r3-1-tap-metronome-min.svg` |
| NC33-B03-R3.1 | `/tools/screen-calculator/` | `screen-calculator-tool` | `source/nc33-b03-r3-1-screen-calculator.svg` | `optimized/nc33-b03-r3-1-screen-calculator-min.svg` |

## Validation

`assets/manifest.csv` is the canonical file-level record. `src/assets/iconIds.ts` is the typed semantic allowlist and `src/assets/assetRegistry.ts` is the only runtime SVG mapping. `scripts/asset-registry-test.mjs` checks the manifest rows, byte counts, SVG safety, resolver paths, and exact tool assignments.
