# Arcade expansion — batch one

## Scope

Adds Mancala (two-player, same-device Kalah) and Slitherlink (one-player Pocket Loops). Published Arcade count is 32. Existing game/category URLs, advertising contracts, storage keys and analytics are unchanged. No network opponents, accounts, tracking, external art requests or new dependencies are introduced.

Future pairs remain separate work: Word Ladder + Pyramid Solitaire, then Takuzu + Visual Change Detective. Pipe Connect already exists and is not counted as a new game. This batch does not change existing Pass & Play interfaces or consolidate categories.

## Visual and interaction design

- Mancala uses an original CSS wood-grain board, illustrated pebble clusters, numeric pit totals, a last-landing highlight and a persistent current-player/result status. Pebbles are decorative and capped at twelve per pit; numeric totals are authoritative. Brief arrival feedback respects reduced motion; distribution is committed atomically rather than staged into individual animation steps.
- On wide stages, the sowing circuit is lower row → right store → upper row → left store. On narrow stages the equivalent circuit is left column down → bottom store → right column up → top store. Instructions change with the layout. Phone pit targets are at least 44×44px.
- A valid Mancala move automatically switches players unless it earns an extra turn. No start-turn, ready or handoff confirmation is required. Two-player Kalah, six pits each, four stones each; opponent store skipped; own-empty-pit capture requires occupied opposite; either row empty ends play and sweeps remaining stones. Equal stores draw. All 48 stones are conserved.
- Slitherlink has three original 2×3 introductory boards. Each edge cycles blank → line → cross → blank. Crosses are optional. Clue overfill has a non-color double-underline warning. Completion requires exact clue totals and a single connected cycle, not multiple loops. No hint, generated daily puzzle or difficulty-progression claim is made.
- Both boards use native labeled buttons, keyboard Enter/Space and direct touch input. SSR controls remain disabled until the component's first effect; hidden/blurred pages pause input through the existing Arcade coordinator. Restart is explicit; results remain visible. No progress persistence is added.
- Uses the existing stage, fullscreen and ad-strip behavior. The runtime helper now accepts an optional terminal outcome so a Mancala draw is reported as a draw; other games retain the default win outcome.

## Local evidence

- `npm run build`: typecheck, build and prerender passed; 747 indexable sitemap URLs.
- `npm run test:content`: full retained content/advertising/storage/publication suite plus the new static rules suite passed. Registry and audit snapshot counts increased only for the two new titles.
- `node scripts/arcade-batch-one-test.mjs`: 100 complete legal Kalah traces compared to a separate oriented-route reference implementation; extra-turn/capture/sweep/illegal-input/immutability/terminal checks; all 2^17 Slitherlink edge subsets independently searched per board, exactly one solution each.
- `node scripts/playwright-arcade-batch-one-test.mjs`: 16 game × viewport × light/dark visits at 320, 390, 844 landscape and 1440 desktop; complete Kalah rounds, automatic handoffs/extra turns/results, all three Slitherlink solutions, mark cycling, restart, keyboard and touch, 44px phone pits, blur/focus pause, unchanged text contrast checker, fullscreen/Escape and no page errors. Screenshots inspected at narrow widths; this led to replacing squeezed six-pit rows with the vertical phone layout.
- `node scripts/playwright-arcade-audit-test.mjs`: 32 games / 96 responsive visits, including retained fullscreen/banner/exit checks and older Minesweeper/countdown regressions, passed.
- `node scripts/ci-contract-test.mjs`: unchanged full-release gate and deployment conditions passed. No workflow edits.

The two new regressions are included in the existing static/core release groups. Full remote release CI must pass on the PR head before merge, followed by the main deployment and live-page verification. Physical iOS/Android hardware and screen-reader output have not been tested; touch checks use a touch-enabled Chromium browser.

## Full-CI follow-up

The initial PR run exposed an existing pre-hydration topic-filter click on the printable hub (the expected filtered catalog never appeared). Its SSR topic buttons now stay disabled until the component effect installs the handlers, consistent with the previously gated printable controls. The held-JavaScript readiness regression now also proves the hub topic buttons are disabled before hydration and that the first enabled tap opens the expected 12-of-20 catalog. That regression and the retained full pagination/filter/back/reload/no-JavaScript suite both passed locally after the safeguard; no assertions, advertising behavior or filter storage changed.

The next full run passed printables, advertising, localization, smoke, edge and all six seasonal shards. Core correctly rejected an outdated exact catalog count of 30. The catalog browser assertion now requires exactly 32 entries before and after filtering, and the engine-loading inventory requires exactly 32 Arcade / 35 total local engines. The retained content browser suite passed locally (244 visits and 76 Pass & Play layout assertions). These are inventory increments for the two added games, not reduced behavior coverage.
