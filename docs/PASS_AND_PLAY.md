# Pass &amp; Play architecture and design notes

Reviewed 2026-12-08 against the V2 arcade modules under `src/modules/arcade/` and the content
registry records in `src/content/arcade-phase4c.ts` and `src/content/arcade-batch.ts`.

Pass &amp; Play is NoCharge's family of local two-player games: turn-based, one device, no
accounts, no network play, no leaderboards, no timers, and no computer opponents anywhere.
Family name in all user-facing copy is **Pass &amp; Play**, tagline **"Two players, one device."**
The word "multiplayer" is deliberately never used in user-facing copy, because these games are
strictly local. The V1 handoff-dialog system (session names, match tallies, `nocharge:passplay:match:*`
records) is retired; see [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md).

## 1. The V2 roster

Nine published games carry Pass &amp; Play design; they appear under three registry categories but
share one contract. The registry record of each game (rules, controls, keyboard path, pause,
scoring) is authoritative.

| Game | Route | Registry category | Summary |
|---|---|---|---|
| Tic-Tac-Toe | `/arcade/tic-tac-toe/` | Pass &amp; Play | Line of three or four marks on a 3×3/4×4 board; alternating starters; a match settles in at most five boards |
| Last Token | `/arcade/last-token/` | Pass &amp; Play | Take-away game: remove one to three tokens per turn and avoid taking the final token |
| Four in a Row | `/arcade/four-in-a-row/` | Pass &amp; Play | Alternating disc drops into a seven-column gravity board; connect four to win |
| Checkers | `/arcade/checkers/` | Pass &amp; Play strategy | English draughts: diagonal moves, mandatory jumps, kings, live turn status |
| Dots &amp; Boxes | `/arcade/dots-and-boxes/` | Pass &amp; Play strategy | Draw edges on a box board; completing a square claims it and keeps the turn |
| Gomoku | `/arcade/gomoku/` | Pass &amp; Play strategy | Alternating stones on a 15×15 grid; connect five in a line to win |
| Nine Men's Morris | `/arcade/nine-mens-morris/` | Pass &amp; Play strategy | Place, then move along lines; mills remove stones; three stones may fly |
| Reversi | `/arcade/reversi/` | Pass &amp; Play strategy | Bracket and flip opposing discs; most discs wins when neither side can move |
| Pass the Picture | `/arcade/pass-the-picture/` | Creative play | Cooperative shared drawing in eight passes; no winner — the finished picture is the result |

## 2. Shared design contract

- **Direct turn changes.** The live status region states whose turn it is ("Player 1"/"Player 2"
  or the game's own actor names) and announces every completed turn, pass, and result. There is
  no handoff dialog and no modal between turns; the device simply changes hands.
- **Session-only match state.** Turn, board, and match state live in module memory. Reloading the
  page starts a fresh game; nothing about a two-player session is persisted to `localStorage`.
  The V2 storage keys (`nocharge:arcade-slice-v1` and the preference keys documented in
  [`MANUAL_ACCESSIBILITY_CHECKLIST.md`](./MANUAL_ACCESSIBILITY_CHECKLIST.md) and `/privacy/`) are
  not written by Pass &amp; Play games.
- **Equal footing.** No player receives hints, advantages, or information the other does not get.
  Starter alternation (Tic-Tac-Toe, Four in a Row) is the built-in fairness mechanism. Any future
  assisted or rewarded feature must not advantage one player over the other.
- **One input surface per action.** Buttons and cells serve touch, pointer, and keyboard alike;
  each control has a visible label and an accessible name describing the move it makes. Arrow-key
  cursor movement, when present, moves only between legal destinations.
- **Tabletop sizing.** Cells and buttons meet the 44×44 CSS px touch minimum where space allows,
  and wide boards scroll inside the game board — never the page.
- **Reduced motion.** Drop, flip, and claim animations are decorative; under
  `prefers-reduced-motion` the resting state appears immediately and no information is lost.
- **Cooperative result.** Pass the Picture has no winner; its result is labelled as a shared
  picture, never as a draw.

## 3. Copy rules (unchanged from V1)

- Say **Pass &amp; Play** and **"Two players, one device."** Never "multiplayer", "online", or
  "versus" framing that implies network play.
- Never claim optimal play, a solved strategy, or a "best" opening for any variant. Claim limits
  per game are recorded in [`EDITORIAL_STANDARDS.md`](./EDITORIAL_STANDARDS.md).
- The generic names are used everywhere (Four in a Row, Reversi); trademarked alternatives never
  appear.
- Game pages, not this document, state current rules and controls; keep this file at contract
  level so details cannot drift twice.

## 4. Verification

- `npm run test:content` asserts the registry records, route integrity, and copy gates.
- `npm test` includes the Playwright suites that mount the games and drive real two-player turns.
- [`MOBILE_GAME_QA.md`](./MOBILE_GAME_QA.md) and
  [`MANUAL_ACCESSIBILITY_CHECKLIST.md`](./MANUAL_ACCESSIBILITY_CHECKLIST.md) cover the manual
  two-player and shared-device checks automation cannot complete.
