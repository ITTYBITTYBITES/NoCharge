# Manual mobile game QA

Check Android Chrome and iOS Safari, portrait and landscape. The content registry
records for each game are authoritative for rules and controls; this checklist
covers shared chrome and the physical-device checks automation cannot complete.

## Families

- Card/tableau (Phase4C engine): Klondike, FreeCell
- Fixed grid (Phase4C engine): Mini Sudoku, Sudoku 9×9, Nonogram, Minesweeper, Word Search, Memory Match, Pattern Pairs, Beacon Lattice, Color Flip, Tile Garden
- Score/run (standalone modules): Twenty Forty-Eight, Word Tile Rush, Word Loom, Sum Sprint, Simon, Lights Out, Hangman
- Pass &amp; Play: Tic-Tac-Toe, Last Token, Four in a Row, Checkers, Dots &amp; Boxes, Gomoku, Nine Men's Morris, Reversi, Pass the Picture (see [`PASS_AND_PLAY.md`](./PASS_AND_PLAY.md))

## Touch and layout

- Direct-tap buttons and cells are at least 44×44 CSS px when space allows.
- Board edges stay tappable; selected-card or selected-cell state is never cropped.
- Wide card boards scroll horizontally inside the game board, not the page.
- The document does not scroll sideways at 320–390 px.

## Card games (Klondike, FreeCell)

- Scrolling the page with a finger that starts on a card never selects or moves it (card input is native `click`, not `pointerdown`). Drag-to-move is therefore deliberately not offered: a drag that begins on a card is the same gesture as scrolling the tableau, so pointer parity is delivered by tap to select, tap again to send to a foundation, and the labelled destination buttons.
- Selection then a destination button completes a move; tapping an invalid destination announces why and never strands the selection.
- Klondike keeps pointer/touch/keyboard parity: tapping the same exposed card twice, double-clicking it, or selecting it and activating its suit foundation all send the card to a foundation, and only the exposed top card is eligible.
- Klondike's Undo move, New deal and Auto-finish buttons are reachable by Tab and stay disabled in the states that cannot use them (no history, or a board that is not fully exposed).
- Foundations and free cells stay keyboard-operable (Tab + Enter/Space) and keep visible labels.
- The shared stage chrome (Pause/Resume, full-screen toggle) never covers the tableau.

## Shared chrome (ArcadeGameStage + Phase4CGame)

- Stage wrapper carries Pause/Resume, the full-screen toggle, a State readout (Ready / Playing / Paused / Complete), and a polite live status line.
- Pause preserves the current board; resume continues without a jump. Hidden-tab and blur pauses follow the same path.
- Restart / Play again returns focus to its trigger and never double-fires.
- The gameplay ad banner stays below the stage, outside the full-screen subtree (verified by `npm run test:ads-placement`; see [`ADVERTISING_STATE.md`](./ADVERTISING_STATE.md)).

## Focus and full screen

- Native full screen when the browser allows it; otherwise the CSS viewport-fill fallback (`data-game-fullscreen="fallback"`).
- Escape, orientation change, and browser back / pagehide restore scroll and focus.
- The ad banner is not visible in full screen (it sits outside the painted stage).

## Audio

- Sound is opt-in and unlocked by a first gesture (`useLocalArcadeAudio` toggles in game; the Ambient Mixer tool has its own play control). Volume and mute states stay silent when set silent.
- Rapid input does not queue a backlog of move tones ahead of a result cue.
- Nothing autoplays (see [`SOUND_DESIGN.md`](./SOUND_DESIGN.md)).

## Word Search and Tile Garden (V2 clean-room scope)

- Word Search ships one seeded 8×8 board with four words; verify each word's start/end selection path, the found-word highlight, and keyboard row/column entry against that fixed board.
- Tile Garden ships one seeded garden board; verify the 2×2 merge (a block merges into its top-left cell) and the center-flower completion callout.

## Records

- Twenty Forty-Eight shows a factual best-tile readout; Nonogram marks completed puzzles via `nocharge:arcade-slice-v1`. Verify both at narrow widths and in forced-colors mode.
- With site data blocked, games still play and never throw.
