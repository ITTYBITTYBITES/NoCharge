# PR 114 mobile fit investigation

Exploratory local Chromium measurement: 360, 375, 390 and 412px wide, 800px high, 10 games, light theme, initial playing state, collapsed settings. `scripts/pass-play-mobile-audit-report.mjs` records selected board/control bounding boxes in normal flow and expanded mode. It forces the existing ad-slot attributes to reserve the 124px strip; this is a geometry fixture, **not a test of a live creative**. Stage bottom/strip top was 676px. Normal-flow numbers are content heights, not proof of correct scrolling or full interaction; the report does not assert fit. See `playwright-pass-play-handoff-test.mjs` for separate handoff and keyboard checks.

After the Mancala disclosure and Tic-Tac-Toe width adjustments, the selected Last Token, Tic-Tac-Toe, Four in a Row and Mancala surfaces fit inside the expanded stage in this fixture at all four widths. The following still exceed the stage at **every** measured width (the furthest bottom across the four widths is listed):

| Game | Last selected element bottom | Stage bottom |
| --- | ---: | ---: |
| Checkers | 839px | 676px |
| Dots & Boxes | 1155px | 676px |
| Gomoku | 856px | 676px |
| Nine Men's Morris | 857px | 676px |
| Pass the Picture | 958px | 676px |
| Reversi | 929px | 676px |

Some selected coordinate controls are alternatives to direct board input, but hiding or removing them would reduce accessibility. Dots & Boxes' separate edge lists and claimed-box grid are particularly tall. These games require a deliberate compact design retaining accessible controls, a mid-turn interaction audit in both modes, and re-verification at all widths. Do not treat CI or this exploratory measurement as an all-game mobile pass, and do not merge PR 114 on that basis.
