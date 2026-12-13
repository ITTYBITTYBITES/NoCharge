# Arcade new-release shelf — supersedes prior shelf placement

> Current contract: see [ARCADE-DAILY-AND-RETURN-USE.md](ARCADE-DAILY-AND-RETURN-USE.md), which supersedes the return-link placement below.

At the user's request, the main Arcade page now has **New in the Arcade** in place of both **Flagship games** and **Jump back in**. The same two-card release feature was removed from the homepage. It is extracted into `NewArcadeGames`, uses the existing publication-date comparator and links directly to the two latest games. Its Browse all games link jumps down to the full directory. Category pages do not mount the feature.

This supersedes the placement described in ARCADE-RECENT-PLAY.md and the homepage placement in ARCADE-DISCOVERY-AND-MIXER.md. No new titles: all 32 remain in the full newest-first directory, with A–Z, featured and filters unchanged. Homepage editorial Experience highlights remain. Existing history storage/recording and saved-game data are not deleted or migrated; the return-link component is simply no longer mounted. No advertising contracts, analytics, dictionaries, dependencies or workflows change.

Local evidence:
- Build/typecheck and full content suite passed; sitemap remains 747 URLs.
- Static smoke test requires exactly two canonical new-release cards on Arcade and no retired shelves.
- Home static test requires the new shelf on Arcade, not homepage, and retains history privacy/storage unit checks.
- Discovery browser suite passed 164 locale/theme/viewport/season visits. It checks direct Play navigation, exactly two feature cards, all 32 directory entries, newest/A–Z/category behavior, no retired shelves even with populated history, no history or save deletion, blocked storage, homepage editorial features, and unchanged 4.5:1 contrast/no overflow.
- Tests for intentionally removed return-link UI were replaced with its absence and storage preservation checks; storage unit tests still cover clearing, corruption and permission denial.
- CI contract and diff checks passed. Full latest-head release CI is required before merge, followed by deployment verification.

Physical-device testing remains unverified; no game input or rules changed.
