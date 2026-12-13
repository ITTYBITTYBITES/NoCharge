# Arcade pacing audit and tuning

## Compatibility and scope

Schema 1, storage keys, session interval accounting, numeric game IDs, three-bit tiers, badge bitsets, and both 12/13-field sync envelopes are unchanged. XP awards stay **10/session + 5/win + 25/game-date daily + 100/tier + 50/badge**. Daily sessions are sessions too; daily XP is the explicit additional completion reward, not an extra invented session.

Ranks are derived from XP. Every new rank threshold is at or below its legacy threshold (including the first 100-XP rank-up), so no valid saved rank falls. Tiers use max(saved, completions, skill); badges use union(saved, newly eligible). Loading a saved record evaluates new rules in memory without rewriting it; the next normal save/export persists the additive upgrades. Existing earned or unknown future badge IDs are retained even if today's raw history would not earn them. No accounts, credits, vaults, backend, telemetry or network dependencies were added. Disabled H5 provider/configuration/hooks and Experiences are untouched.

## Rank curve

Costs to enter each level:

- Level 2: 100 XP (retains the old first-rank boundary).
- Levels 3–15: 150 XP each.
- Levels 16–50: `200 + 40 * (level - 16)` XP each.
- Levels 51–100: `1600 + 60 * (level - 51)` XP each.

Per-level costs never decrease and increase by at most 60 XP between adjacent levels. The last level costs 4,540 XP; there is no exponential cliff. The first finished game can award several ranks via first mastery/victory badges; replay-only and breadth-first onboarding naturally differ.

| Rank | Old cumulative XP | New cumulative XP |
|---|---:|---:|
| 10 | 8,100 | 1,300 |
| 25 | 57,600 | 5,850 |
| 50 | 240,100 | 32,850 |
| 75 | 547,600 | 90,850 |
| 100 | 980,100 | 186,350 |

## Completion mastery and optional skill routes

Every one of the 32 games retains a completion-only path at **1 / 5 / 15 / 40 / 100** (Bronze / Silver / Gold / Platinum / Obsidian), replacing 1 / 5 / 20 / 75 / 250. Faster play is never required. Mastery uses the higher earned tier, rather than adding completion and skill tiers together.

Optional initial skill targets (Silver / Gold / Platinum / Obsidian):

| Game / exact mode | Metric | Targets |
|---|---|---|
| Sum Sprint / default | Score at least | 12 / 20 / 30 / 45 |
| 2048 / default | Score at least | 2,000 / 6,000 / 12,000 / 20,000 |
| Pattern Pairs / default | Successful completion at most | 180 / 120 / 90 / 60 seconds |
| Word Loom / practice, separately daily | Successful completion at most | 240 / 150 / 90 / 45 seconds |
| Nonogram / size-5 | Successful completion at most | 180 / 120 / 75 / 45 seconds |
| Nonogram / size-10 | Successful completion at most | 600 / 420 / 300 / 180 seconds |

These are inspectable starting design targets, not empirically calibrated percentiles: no player telemetry was collected. Sum Sprint targets correspond to approximately 5 / 3 / 2 / 1.33 seconds per correct answer in its minute-long round. The memory/puzzle targets allow deliberate initial solves before increasingly brisk repeat play. 2048 score targets span a developing board through strong 2048-range play; no tile-score equivalence is promised. Word/picture puzzles have a finite, replayable library, so fast replays and lucky guesses can unlock skill tiers. This is personal motivation, not verified competition.

At least one finished session is required; time targets additionally require a recorded win and a positive finite duration. A missing mode/difficulty matches only the unscoped legacy/default PB, **not every mode**. For example, a fast unscoped historical Nonogram PB cannot be assumed to belong to size-10. Other games keep completion-only mastery until meaningful, consistently scoped metrics are available. Exact targets appear under Game Mastery in the Trophy Case.

## Daily and calendar rules

Distinct daily **dates**, not streaks, unlock milestones at **1 / 3 / 7 / 14 / 30 / 60 / 100 / 180 / 365 / 500 / 730 / 1,000**. Two daily puzzles on one date earn two game/date rewards but only one date toward these badges. Missed dates never reset anything.

Old IDs 40–46 still mean 1/7/30/100/365/730/1000 dates. New IDs are 47=3, 48=14, 49=60, 55=180, 56=500. These fill unused positions within the existing 16-byte active badge bitset (highest active ID remains 123); no old position changes meaning and no codec capacity is enlarged.

New Year accepts local calendar January 1–7, inclusive. Other seasonal stamps retain month-long windows. Rules inspect recorded local `YYYY-MM-DD` activity keys, not UTC conversions of those keys. Puzzle-day conventions (Word Loom local and Nonogram UTC) remain separate from seasonal activity dates.

For a February 29 first-seen date, an anniversary begins February 28 in a non-leap year. March 1 or any later return qualifies too. In leap years the boundary remains February 29. Ordinary anniversaries retain their exact calendar date. Century behavior uses Gregorian validity (2100 is not leap, 2400 is).

## Reproducible trajectory simulation

Run `node scripts/arcade-pacing-simulation.mjs`. It prints exact estimated completed-session/calendar-day pairs using deterministic schedules starting January 1, 2027. The baseline uses old mastery, old daily badges/New Year eligibility and the old curve; other rules/rewards are held constant.

- **Casual:** 5 non-daily games per 14 days (2.5/week), one Word Loom daily per 30 days; rotates six Arcade titles plus the daily; 70% non-daily wins.
- **Regular:** nine non-daily games per week (three games on three days' worth of average play), both daily puzzles each day; rotates 12 Arcade titles plus daily titles; 80% non-daily wins.
- **Multi-year completionist:** six non-daily games plus both daily puzzles each day; rotates all 32; 85% non-daily wins.
- All specified daily puzzles are successfully completed. They count in total sessions. Non-daily wins are rounded down per game. The averaged game schedules are deterministic approximations, not a model of exact weekly clustering.
- **No skill PBs are assumed.** Skill unlocks can make the new results faster. Badge, mastery and breadth XP are included, not just a constant average XP/session.
- Rates, win chances and the 32-game catalog remain constant, including very long projections. Estimates are not promises and do not imply that casual users should grind to Rank 100.

| Profile | Rank | Before sessions / days | After sessions / days |
|---|---:|---:|---:|
| Casual | 10 | 310 / 796 | 14 / 37 |
| Casual | 25 | 3,333 / 8,538 | 166 / 426 |
| Casual | 50 | 14,901 / 38,162 | 1,754 / 4,494 |
| Casual | 75 | 34,410 / 88,125 | 5,427 / 13,900 |
| Casual | 100 | 61,850 / 158,399 | 11,480 / 29,400 |
| Regular | 10 | 151 / 46 | 13 / 4 |
| Regular | 25 | 1,738 / 529 | 111 / 34 |
| Regular | 50 | 7,774 / 2,366 | 910 / 277 |
| Regular | 75 | 18,081 / 5,503 | 2,806 / 854 |
| Regular | 100 | 32,581 / 9,916 | 5,963 / 1,815 |
| Multi-year completionist | 10 | 176 / 22 | 8 / 1 |
| Multi-year completionist | 25 | 2,232 / 279 | 88 / 11 |
| Multi-year completionist | 50 | 10,736 / 1,342 | 1,032 / 129 |
| Multi-year completionist | 75 | 25,600 / 3,200 | 3,672 / 459 |
| Multi-year completionist | 100 | 46,504 / 5,813 | 8,136 / 1,017 |

At 180 / 365 / 1,095 days, new ranks are Casual **19 / 24 / 31**, Regular **43 / 55 / 82**, Completionist **54 / 69 / 100**. Rank 100 is approximately 2.8 years for the dedicated profile and 5 years for the regular profile. The casual profile gets sustained lower/mid-rank rewards, but its stationary top-rank estimate is roughly 80 years; top rank is not a three-year casual-play target. This tradeoff keeps multi-year dedication meaningful without resetting or penalizing infrequent users.

## Verification

`test:arcade-progression` includes the new pacing unit suite: all 100 threshold boundaries and legacy-rank comparisons, bounded cost increments, completion-only boundaries for all 32 games, every configured skill target and near miss, score/time directionality, scope isolation, successful-time eligibility, stable bit positions, irregular daily dates, local time-zone edges, New Year boundaries, leap/century anniversaries, and old JSON/fragment reload/merge/round trips. Browser coverage includes loading an old schema-1 save, additive Gold upgrade, unchanged raw storage, visible skill targets, real daily wins, QR/import previews and reduced-motion/seasonal contrast.

Local results on this branch: production build and full content suite passed (751 canonical URLs, zero internal 404s, bundle budgets and disabled-H5 lifecycle checks); progression units passed; progression/daily browser suites passed; the 32-game audit passed 96 viewport visits; batch-one passed 16 visits including complete outcomes/restarts/fullscreen; release smoke passed 56 representative visits. These are automated accessibility/regression checks, not comprehensive accessibility certification. Full remote CI remains a separate PR gate.
