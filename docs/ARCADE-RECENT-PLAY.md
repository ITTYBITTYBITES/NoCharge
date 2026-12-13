# Arcade-only return links

> Current contract: see [ARCADE-DAILY-AND-RETURN-USE.md](ARCADE-DAILY-AND-RETURN-USE.md), which supersedes the return-link placement below.

Moves “Jump back in” from the homepage to the main `/arcade/` landing, ahead of the flagship collection. Category landings do not mount it. The homepage retains its newest Arcade feature and editorial Experience highlights; only the private return-links block moves.

`getRecentlyPlayedArcadeEntries` resolves unique IDs against published content and accepts Arcade entries only. Interactive Experiences, unknown IDs, guides and other content cannot appear. Empty or Experience-only history leaves the section absent. No local history enters prerendered HTML.

The existing recent-play storage key, six-ID cap, play-start recording, event synchronization and clear behavior are unchanged. Clear removes the existing return-link history, not game saves or preferences. This is display filtering, not a new history store or recording policy. No gameplay, ads, analytics, route, dictionary or dependency changes.

Verification: build/typecheck passed (747 sitemap URLs); home discovery static checks passed; expanded discovery browser suite passed 164 locale/theme/width/season visits, including homepage absence, mixed-history Arcade-only links, Experience-only hidden state, canonical navigation without claiming play/save restoration, reload, keyboard clear, cross-tab clear, blocked storage and existing saved-game/theme isolation. Existing homepage feature/layout checks remain; the localized/seasonal tests now visit both homepage and Arcade. Contrast stays at the unchanged 4.5:1 checker, no horizontal overflow or page errors. CI contract checks passed. Full remote release checks remain the merge gate.
