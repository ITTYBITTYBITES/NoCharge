# Arcade code and browser-playability audit

Scope: the user requested an Arcade review in the same PR as the 74-printable release. This is a regression-focused audit, not a redesign or a guarantee of no remaining bugs.

## Code reviewed

Reviewed the shared runtime coordinator/provider, fullscreen stage, timer ownership, phase-4C dispatch/reset and engines (cards, board games, number/word puzzles), plus dedicated Pattern Pairs, Sum Sprint, Simon, Lights Out, Last Token, Tic-Tac-Toe, Four in a Row, Twenty Forty-Eight and spatial-puzzle paths. Existing independent engine/browser suites remain in force. No advertising provider/unit, storage key, consent, locale dictionary or workflow change.

## Reproduced and fixed

1. **Minesweeper — flags erased by first reveal.** Mine placement rebuilt every cell with `flag: false` while retaining the old flag counter. Preserve the existing flags when placing mines. Regression enumerates all 81 first-click positions, verifies ten mines, safe clicked cell, preserved flag, correct counters and adjacent-mine numbers; visible UI tests cover flag/reveal/reset.
2. **Word Tile Rush — insertion overwrote survivors.** Settling letters then writing the bottom row destroyed unrelated tiles instead of raising the grid. Shift surviving letters up before inserting the six new tiles. Tests verify tile conservation, score, row count and the real top-row loss condition.
3. **Word Tile Rush — active input postponed the clock.** The interval depended on the entire changing model, so frequent tile/path input repeatedly rearmed it. Use the latest action ref with dependencies only on running/paused/terminal state. A controlled browser clock alternates tile selection and clearing every 200ms and verifies the countdown continues.
4. **Nine Men's Morris — false blocked loss during flying.** The non-mill movement branch checked only adjacent moves, unlike the removal branch and the written three-stone flying rule. Use any empty destination for a three-stone opponent; keep adjacent-only blockage for four or more stones and do not declare a reserve-phase player blocked. Tests cover both phases and a legal nonadjacent flying move.
5. **Checkers — capture continued after crowning.** A man reaching the back row immediately gained a backward continuation in the same turn. The published game is English draughts, where crowning ends the turn. End the jump chain on promotion and clarify the existing English rules text. A regression position proves the turn passes despite an apparent newly-kinged backward capture.

The first, second, fourth and fifth cases were observed failing in their new engine regression before their fixes. The timer dependency was identified in code review and is covered by the controlled-clock browser regression. No blanket error suppression or relaxed gameplay/ad/contrast assertions were added.

## Local checks

- New engine audit: all first-click mine positions, flag/counter consistency, immutability, letter conservation/top-out, Morris phase edges, Checkers crowning and a real 100-move-or-terminal legal trace, a complete legal Reversi game, and unique 52-card solitaire decks.
- New browser audit: all **30 games**, **90 visits** at 320×780, 844×390 landscape and 1440×900. Each route mounts; game controls are labeled; no page overflow; expanded-stage entry/Escape exit works; a live banner is outside the playable stage, or a too-narrow no-unit strip collapses and returns its height. No ad size is forced to fit an unsupported width.
- The Minesweeper UI and rapid-input countdown regressions run in each viewport. Existing comprehensive content, spatial, fullscreen, runtime/storage, seasonal and solitaire tests remain mandatory in full CI.
- Vertical-slice engine tests pass, including 2048 kinematics/swipes/storage fallback, 24 independently checked Nonograms and dormant reward gating. Spatial tests verify every authored Warehouse Push solution and Pipe Connect level.

## Limits

Browser mobile emulation is not a physical-device test. Actual phone/tablet browser chrome, safe areas, assistive technology and hardware-specific touch behavior remain unverified. Expanded Arcade mode is the existing theater/fallback stage, not a newly introduced native Fullscreen API mode. Long-play random-deal solvability and every possible state of every game are not proven by this audit. Physical-device review and future small content batches remain follow-up work, not automatic scheduled tasks.

Final release requires the full PR workflow green on the latest head, followed by merge, a successful real deploy job and production spot checks. See the PR for authoritative run IDs and outcome.
