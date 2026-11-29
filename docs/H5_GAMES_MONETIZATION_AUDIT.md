# Arcade H5 monetization audit and elevation plan

2026-11-29 · Source review, not a revenue forecast or an approval claim.

## Scope and method

The current checkout has **28 published arcade games**, not 26: 3 inline in `src/content/registry.ts`, 7 in `arcade-batch.ts`, 18 in `arcade-phase4c.ts`. Their implementations are in `src/modules/arcade/`, not `src/games/`. The canonical hub and detail routes are `/arcade/` and `/arcade/<slug>/`, not `/games/`. The shelf uses those existing URLs and does not change routing. All 28 are included below. Scores are subjective source-based potential, not observed engagement or measured session duration. Equal weights: loop/retention (L), opt-in reward opportunity (R), input/pause readiness (I), polish/standalone appeal (P), each 1–5, total /20. Ties are ordered by judgment about the cost of building a fair reward and durable content. A high score does not mean currently ready for ads. The 2–10+ minute goal requires playtesting and analytics; no average session data is available.

| Rank | Game | L | R | I | P | Total | Source-based assessment |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Sudoku 9×9 | 4 | 5 | 4 | 3 | 16 | Long puzzle, natural optional hint; fixed puzzle limits retention. |
| 2 | Nonogram | 4 | 5 | 4 | 3 | 16 | Optional cell hint; only two fixed diamond boards. |
| 3 | Minesweeper | 4 | 5 | 4 | 3 | 16 | Loss recovery/safe hint; deterministic seed and loss snapshot needed. |
| 4 | Word Search | 4 | 4 | 4 | 3 | 15 | Word hint fits; fixed grid and four words limit replay. |
| 5 | FreeCell | 4 | 4 | 4 | 3 | 15 | Long strategic deals; optional move suggestion; fixed seed. |
| 6 | Klondike | 4 | 4 | 4 | 3 | 15 | Familiar card loop; hint possible but deterministic deal. |
| 7 | Twenty Forty-Eight | 4 | 4 | 4 | 3 | 15 | Score and merges; undo needs state history and fairness rules. |
| 8 | Word Tile Rush | 4 | 4 | 3 | 3 | 14 | Timed score loop; extra time at terminal state needs careful clock handling. |
| 9 | Mini Sudoku | 3 | 4 | 4 | 3 | 14 | Hint fits but small, fixed puzzle is short. |
| 10 | Tile Garden | 3 | 4 | 4 | 3 | 14 | Board choices support hints; needs varied layouts. |
| 11 | Lights Out | 3 | 4 | 4 | 3 | 14 | Hint is natural; add generated solvable boards and milestones. |
| 12 | Beacon Lattice | 3 | 4 | 4 | 3 | 14 | Optional placement hint; limited fixed inventory and board. |
| 13 | Memory Match | 3 | 4 | 4 | 3 | 14 | Brief reveal hint; fixed seed limits repeated play. |
| 14 | Pattern Pairs | 3 | 4 | 4 | 3 | 14 | Similar memory hook; modest one-board scope. |
| 15 | Hangman | 3 | 4 | 4 | 3 | 14 | Optional letter clue; expand word pool and avoid penalizing accessibility. |
| 16 | Word Loom | 3 | 4 | 4 | 3 | 14 | Optional clue; daily format caps sessions. |
| 17 | Simon | 3 | 4 | 3 | 3 | 13 | Sequence replay help; audio and playback must pause safely. |
| 18 | Color Flip | 3 | 3 | 4 | 3 | 13 | Sequence assistance possible; short fixed target. |
| 19 | Checkers | 4 | 2 | 4 | 3 | 13 | Long two-player match; paid advantage would compromise fairness. |
| 20 | Reversi | 4 | 2 | 4 | 3 | 13 | Two-player strategy; avoid asymmetric reward. |
| 21 | Nine Men's Morris | 4 | 2 | 4 | 3 | 13 | Deep pass-and-play; reward must not favor one player. |
| 22 | Gomoku | 3 | 2 | 4 | 3 | 12 | Two-player board; asymmetric hints undermine fairness. |
| 23 | Dots & Boxes | 3 | 2 | 4 | 3 | 12 | Local multiplayer and short board constrain fair hooks. |
| 24 | Four in a Row | 3 | 2 | 4 | 3 | 12 | Short two-player rounds; no competitive advantage reward. |
| 25 | Sum Sprint | 2 | 3 | 4 | 3 | 12 | One-minute clock; continuation would distort comparable scores. |
| 26 | Pass the Picture | 3 | 2 | 3 | 3 | 11 | Collaborative drawing; cosmetics more suitable than interruptions. |
| 27 | Last Token | 2 | 2 | 4 | 3 | 11 | Short shared strategy round; fair reward opportunity weak. |
| 28 | Tic-Tac-Toe | 1 | 2 | 4 | 3 | 10 | Very short solved game; weak repeat and reward value. |

## Shared implementation boundary (future work, not enabled)

The five wrappers (`Sudoku9x9.tsx`, `Nonogram.tsx`, `Minesweeper.tsx`, `WordSearch.tsx`, `FreeCell.tsx`) all render `Phase4CGame.tsx`; actual transitions and initial data live in `phase4c-engines.ts`. The current coordinator in `runtime.ts` requests **`next` automatically** at declared terminal breakpoints; the adapter in `src/integrations/advertising.ts` is hard-disabled and has no reward-viewed callback. Do not activate it as-is: remove/disable automatic `next` calls for this opt-in-only plan, add a separate explicit reward request API and provider callbacks, and leave both network kill switches locked until H5 approval and a separate safety review. Current terminal reporting is not a rewarded flow.

Each proposed button is optional, clearly states the exact reward and that an ad may play, and is never placed over the board or near a display ad. Clicking it captures a run ID and state revision, disables repeat requests, and requests `adBreak({type: 'reward', name, beforeAd, afterAd, beforeReward, adDismissed, adViewed, adBreakDone})` through an approved adapter. In `beforeReward(showAd)`, only invoke `showAd()` after that explicit click; never call on initial load or a transition. Grant exactly once **only** in `adViewed`, and only if the same mounted run/revision is still eligible. `adDismissed`, unavailable/not-filled, errors, timeout and `adBreakDone` without `adViewed` grant nothing and restore controls; guard against double callbacks, stale runs, restart and unmount. Keep ordinary free play and restart available; avoid degrading existing free features to force ads. Rewards should not affect competitive comparisons: label assisted results and keep separate score records.

`beforeAd` synchronously adds the coordinator's `ad-break` pause reason; `afterAd` removes only that reason (including exceptional/no-fill cleanup). Existing blur/visibility reasons must remain authoritative. Phase4C's `pause` sets `pausedRef` and `paused`, and its timer effect cleans up/restarts; test race conditions on queued ticks and use a monotonic deadline adjusted for pause where subsecond accuracy matters. These five currently have no Web Audio or requestAnimationFrame loop in `Phase4CGame`; if added, pause audio via the existing `useLocalArcadeAudio` pattern and cancel RAF/record elapsed time on pause, then resume only when all reasons clear, respecting user mute and browser autoplay. Do not resume an already user-paused game. Pause input and animations, test hidden tab, focus changes, ad failure, rapid repeat click, restart and unmount. Integration requires provider-specific lifecycle and consent review before release; configure `adConfig` only with approved provider setup, and never add unapproved external scripts.

Display slots remain in existing `AdSlot` locations, outside gameplay; no new slot is introduced. Keep controls and ads physically separated at all responsive sizes, prevent layout shifts and accidental taps, and verify with `test:ads-placement` and browser geometry tests. Do not assert a universal Google-mandated pixel distance: verify current provider policy and use the repository's existing tested separation as a minimum. Review current Google H5, AdSense, consent, privacy and rewarded-ad policies and actual account approval before launch. No ad SDK, reward button, or payment is implemented by this shelf.

## Top five: specific elevation and future hooks

1. **Sudoku 9×9** — Good depth and an understandable optional hint, but `makeSudokuState(9)` always returns one board. Add a validated, unique-solution puzzle library with difficulty tiers, notes/pencil marks, progress and local-only opt-in statistics. In `Phase4CGame.tsx` `case 'sudoku-9x9'` add a separate “Watch for one cell hint” outside the grid, enabled only on an editable empty cell. Add a reward-only transition in `phase4c-engines.ts` alongside `select`/`digit` to fill the selected cell from `solution`, revalidating eligibility at grant; never expose the answer before `adViewed`. Ensure accessible 9×9 touch targets, keyboard and large-text layout.
2. **Nonogram** — Clues and 5/10 sizes provide room for progression, but `makeNonogramState` generates the same diamond for each size. Add curated, uniqueness-validated pictures and difficulty packs, clear fill/empty modes, accessible clue labels and touch drag safeguards. In `Phase4CGame.tsx` `case 'nonogram'`, offer an optional selected-cell hint while a puzzle is active; add a guarded hint action next to `toggle` in the engine, setting the correct fill/empty mark from `solution` only after viewing. Preserve free cycling and avoid making completion dependent on a hint.
3. **Minesweeper** — Strong natural loss boundary; `minesweeperAction` exposes all mines on loss and its fixed seed repeats boards. Add seeded variable boards and difficulty presets, flag/chord controls and touch-safe reveal/flag mode. Before the losing reveal, retain an immutable pre-action snapshot; at the `case 'minesweeper'` game-over UI offer one optional “restore before last reveal” per run. `adViewed` restores that snapshot, not the already-exposed mine map, and marks the run assisted; verify first-click safety and no information leak from loss screen (alternatively use an active-play safe-cell hint). Existing `act` rejects `model.complete`, so restoration needs a distinct guarded path, not a normal `act` call.
4. **Word Search** — Clear progress and low-pressure hint opportunity, but `makeWordSearchState` hardcodes one grid/four words. Add themed validated grids, larger word sets, difficulty, found-word highlighting and optional touch drag while retaining endpoint keyboard controls. In `case 'word-search'` offer a hint naming the start cell of an unfound word. Add a guarded transition using `placements` and `found`, tied to the selected unfound word and revision; do not reveal all placements. Improve narrow-screen grid sizing and non-color indication.
5. **FreeCell** — Long familiar strategy and move milestones; `createInitialPhase4cState` uses a fixed deal, and `freecellAction` has no history. Add numbered solvable deals, legal-move highlighting, optional free undo and compact mobile card selection. In `case 'freecell'` offer a separate optional “show one legal move” button; calculate a legal suggestion using the same rules/capacity as `freecellAction`, then display it after `adViewed` without moving cards automatically. A new engine helper must share validation so hints cannot recommend illegal moves. If no legal suggestion exists, do not offer the button.

## Release gates

Before activation: instrument consent-aware aggregate session length, completion, opt-in, fill, dismissal and reward delivery without storing sensitive player data; compare retention to the 2–10+ minute goal; test keyboard, screen readers, touch, both themes and 320/390/desktop geometry. Add deterministic unit tests for all terminal callbacks and reward idempotency and browser tests with a mock adapter; verify approved Google test ads in a separately authorized environment. Audit and shelf are editorial prioritization, not a guarantee of monetization eligibility.
