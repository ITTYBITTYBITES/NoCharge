# Arcade and Experiences: current return-use contract

This document supersedes the return-link placement described in ARCADE-RECENT-PLAY.md and ARCADE-NEW-RELEASE-SHELF.md. The new-release shelf remains on Arcade; compact, section-separated return links are now mounted too.

## Section boundary

The catalog has 32 lightweight Arcade games and seven App Experiences. Locally playable HTML5 builds remain Experiences. Arcade directories, category/tag facets, counts and all three game-picker tools exclude Experiences. Discover offers independent section types and derives category/tag options from the chosen section. Original taxonomy values and legacy category slugs still match consolidated display aliases.

## Return links

- `/arcade/`: Recently Played Arcade, recorded on actual game starts.
- `/experiences/`: Recently Opened Experiences, recorded on detail-page opens.
- Independent six-item lists: `nocharge-recent-play-v1` and `nocharge-experience-history-v1`.
- Old mixed history is filtered by section. Before an Arcade write can overwrite that old key, its Experience IDs are preserved in the separate Experience key.
- Clear is section-specific and leaves game saves and preferences alone. Empty and blocked-storage states render no strip. Only identifiers are stored: no timestamps, names, scores or saved boards. SSR never renders private history.
- These are return links, not quick-resume promises. Neither strip appears on the homepage or Arcade category pages.

## Daily audit and implementation

`/arcade/daily/` is a prerendered hub linked from the main Arcade banner. Word Loom uses its existing local-calendar word hash; Nonogram uses its existing UTC rotation through a finite bundled puzzle library. Spotlight rotation changes by UTC date. Both accept validated `?daily=YYYY-MM-DD` links, pin the round's date and preserve normal practice/selection modes.

Mini Sudoku and Sudoku 9×9 have fixed authored boards, not a validated date-driven generator. Their existing seeded reset behavior is not advertised as daily variety. A future expansion needs a tested puzzle bank or a uniqueness-preserving transformation/generation contract before joining `DAILY_GAMES`. Other deterministic initial states are likewise not automatically daily games.

`nocharge-arcade-daily-v1` stores schema-versioned solved game/date pairs after an actual solve. Word Loom practice does not award daily completion. Nonogram assisted reveals do not award completion. Existing Nonogram completion records and Twenty Forty-Eight records remain separate and intact. The daily hub reads completion metadata only; it does not infer progress from recently opened links. Local badges are not board saves or public leaderboards. Storage can be blocked or cleared.

## Experience availability

The Experience directory replaces raw keyword navigation with All Experiences, Play Here, Android App and Product Overview. Category and sort controls remain; search keywords remain in metadata. The gallery and directory follow availability selection. Android game details put verified Google Play and separately labeled itch.io links near the beginning. Browser/Android feature parity and save transfer are not implied. ITTYBITTYBITES credits, audience notes and legal links remain.

## Hybrid kit

`/guides/game-night-kit/` uses four ordered sections: Print, Set Up, Play and Score. It links existing Letter/A4 sheets, bracket/group modes, dice, timer and nine same-device Arcade games. It contains no app-specific promotions. Bracket and random-team actions are modes of one existing tool, not invented separate applications.

## Safeguards and verification

No advertising configuration, disabled H5 initialization hook, adapter or runtime-provider code was changed. There are no new dependencies, accounts, public profiles or backend services. Release verification uses the repository's full CI matrix; local checks additionally cover foundation metadata, taxonomy compatibility, separate history, dated solves and the kit's canonical links. Browser contrast/reflow tests are regression evidence, not a claim of complete accessibility certification or physical-device coverage.

The requested XP/rank/mastery/badge/Trophy Case/personal-best/smart-merge system is explicitly **out of this PR**. Its latest separate-PR scope excludes all credits, vaults and spending. No progression or sync module or route is created here.
