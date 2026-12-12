# Empty-category rollout: two per empty category, retaining completed work

Revised user direction: add two activities to each still-empty category and retain the ten logic-grid activities already implemented. This supersedes the earlier 330-activity batch. This is a phased subset of the 60 × 20 long-term plan, not a change to the 1,200 target.

## Scope and baseline

- Baseline: 254 published details; 253 count toward the non-coloring target.
- 27 planned leaves already had content, including all ten completed teacher categories. Leave those activities unchanged in this rollout.
- At baseline there were 33 empty leaves. P04 now has ten implemented activities; the remaining 32 receive two each: **74 new activities total** in this rollout (10 + 32 × 2).
- Current implementation: **74/74**: ten P04 logic puzzles and two activities in each of the other 32 baseline-empty categories. Release checks and PR deployment status are tracked in the PR.
- Current code inventory: 328 details (327 within the non-coloring target), including the retained coloring sheet. The long-term 1,200 target still has 873 slots remaining. No new public counters, tracking, storage or backend.
- No coloring expansion, curriculum/grade claims, or extra teacher categories.
- Topic hubs remain limited to the ten complete teacher topics for now. The new P04 sheets are discoverable through the collection, search and topic filter; no incomplete hub is indexed. Revisit non-teacher hubs deliberately as the larger batch develops.

## Fixed rollout inventory

| ID | Category | Added here | Remaining in this rollout |
|---|---|---:|---:|
| P04 | Logic Grid Puzzles | 10 | 0 |
| P05 | Kakuro | 2 | 0 |
| P06 | Futoshiki | 2 | 0 |
| P07 | Binary Logic Puzzles | 2 | 0 |
| P08 | Bridges Puzzles | 2 | 0 |
| P09 | Loop Puzzles | 2 | 0 |
| P10 | Number Path Puzzles | 2 | 0 |
| W02 | Crosswords | 2 | 0 |
| W03 | Word Ladders | 2 | 0 |
| W04 | Anagrams & Word Scrambles | 2 | 0 |
| W06 | Vocabulary Builders | 2 | 0 |
| W07 | Creative Writing Prompts | 2 | 0 |
| W09 | Language & Conversation Games | 2 | 0 |
| O01 | Daily Planners | 2 | 0 |
| O02 | Weekly Planners | 2 | 0 |
| O03 | Monthly Planners & Calendars | 2 | 0 |
| O04 | Project Planners | 2 | 0 |
| O06 | Study & Assignment Planners | 2 | 0 |
| O07 | Practice & Skill Logs | 2 | 0 |
| O08 | Household Checklists | 2 | 0 |
| O09 | Event & Gathering Planners | 2 | 0 |
| O10 | Reflection Journals | 2 | 0 |
| A01 | Graph & Coordinate Paper | 2 | 0 |
| A02 | Dot Grid Paper | 2 | 0 |
| A03 | Lined & Note Paper | 2 | 0 |
| A04 | Handwriting Practice Paper | 2 | 0 |
| A07 | Storyboard Templates | 2 | 0 |
| A08 | Comic Strip Templates | 2 | 0 |
| T06 | Tournament Brackets | 2 | 0 |
| T07 | Round Robin Schedules | 2 | 0 |
| T08 | Dice & Roll-and-Write Games | 2 | 0 |
| T09 | Cooperative Paper Games | 2 | 0 |
| T10 | Make Your Own Tabletop Games | 2 | 0 |

## P04 implementation and checks

Ten fixed original instances follow plan slots P04-01–P04-10: five three-item and five four-item puzzles, each with three linked deduction matrices. Labels and clues are visible, every item is used once, and the separate key lists complete assignments. Instances are local fixed JSON, not generated at runtime.

- Independent exhaustive enumeration checks 36 or 576 complete assignments, respectively. Each puzzle has exactly one solution; every printed clue matches the finite model; the key matches that unique solution. Each clue is necessary.
- Semantic row/column headers, blank pencil cells and shared print/paper/key controls. Existing worksheet layouts retain their response lines. Invalid matrix group definitions fail publication validation.
- New static and browser checks are included in the existing content and printable-browser release suites; no workflow changes.
- Production build and full content suite passed. CI contract checks passed.
- Dedicated browser checks passed all ten sheets at 320/768/1440, answer toggles, print invocation, no-JavaScript output, and forty Letter/A4 PDFs: one puzzle page without answers; two pages with the separate key.
- Four representative PDFs (three- and four-item, Letter/A4) were checked for text outside physical bounds. The longest four-item Letter worksheet was rasterized and visually reviewed: clear clues, complete labeled grids and readable output.
- The retained full printable browser suite passed before the 64-sheet addition; the combined suite must pass again on the final PR head. Dedicated new-sheet checks do not substitute for that gate.

## Remaining-category implementation (64 sheets)

- P05–P10: actual cross-sum, inequality, binary, bridges, single-loop and consecutive-number grids. Twelve fixed instances have independently enumerated unique solutions, not generic arithmetic substitutes. Rules and complete keys match the finite models. Bridges require one connected noncrossing network; loop proofs exhaust all cell interiors and require a single nonbranching cycle.
- W02–W09 selected leaves: connected mini-crosswords with every run clued, one-letter ladders, six-word themed scrambles, contextual vocabulary tasks, original writing plans and playable partner language games. Open-ended writing/games have no invented unique answers.
- O01–O10 selected leaves: eighteen distinct undated organizers, with task-specific columns, write-in rows, dependencies/review areas and practical instructions. The monthly calendar has six Monday–Sunday rows with dates entered by the user. No private records are requested or transmitted.
- A01–A08 selected leaves: coordinate/square paper, dot and ruled workspaces, Cornell notes, visual handwriting models/guides, storyboards and comics. Physical grid size is not claimed; no curriculum or clinical claims. Line/dot surfaces are local vector artwork, not image downloads.
- T06–T10: four/eight-player connected brackets, complete round robins, two fully specified dice games, two cooperative games and two game-design forms. Schedule tests prove each pair meets once; the route-game goal is reachable within its turn budget. Bracket final connectors are covered by browser assertions after visual review caught a missing connection in the draft.
- `src/content/empty-category-printables.json` contains explicit records; the TypeScript mapper only supplies common publication fields. `paperActivities.ts` supplies typed layout/publication guards and `PrintableActivityLayout.tsx` renders static semantic tables and vector surfaces. No runtime puzzle generation, storage, uploads or new tracking.

## Release evidence

- `npm run build`, `npm run test:content`, `node scripts/ci-contract-test.mjs`, vertical-slice and spatial-puzzle engine checks passed locally (final PR CI must repeat after any later changes).
- Dedicated 64-sheet browser check: all records at 320/390/1440, no horizontal overflow, print/key controls, no-JavaScript sample, 256 Letter/A4 PDFs. Every worksheet is one page; showing a key adds exactly one separate page. Paper dimensions checked independently of file size.
- Ten logic sheets: 40 PDFs and 320/768/1440 browser coverage.
- 120 representative PDFs from the 64-sheet batch were checked for text outside physical page bounds. Raster review covered inequality/crossword grids, handwriting, coordinate axes, monthly calendar, comic panels, cooperative map and the eight-player bracket. Generated review files stay ignored.
- No additional public topic hubs are indexed: all 60 topics are available in existing discovery filters, while only ten complete teacher hubs remain routed. No empty/thin hub publication.
- Existing legacy and teacher suites remain mandatory in the final full PR verification. See `docs/ARCADE-PLAYABILITY-AUDIT.md` for the additional user-authorized game review.

## Full-CI follow-up: control readiness

The first full run exposed lost clicks on prerendered answer/theme controls before hydration or saved-preference initialization completed. Printable paper/key/print controls now remain disabled until their component effect has run. Header preference controls remain disabled until the providers commit their initial saved preferences; initial rendering stays SSR-compatible. No storage keys, bootstrap palette logic or assertion thresholds changed. A browser regression holds JavaScript delivery, verifies the SSR disabled state, releases it and checks that the first key/theme/seasonal interactions work. No-JavaScript visitors retain readable printable paper and browser-native printing. The 191-sheet/382-PDF teacher regression passed locally after this fix.

## Full-CI follow-up: tracing contrast

The second run passed the complete printable/core/advertising/localization suites and five seasonal shards; the remaining shard correctly rejected the new light-gray handwriting models (2.85:1). Their fill is now #666 (over 5.7:1 on white), and square/coordinate guide strokes were darkened to #888. The existing 4.5:1 text assertion is unchanged. A focused regression passed 136 combinations (two sheets × light/dark × 17 event states × 320/1440 viewports), and is included in the printable browser release group. The next full PR run is the final release gate.
