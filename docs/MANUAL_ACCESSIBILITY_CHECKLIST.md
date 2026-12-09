# Manual accessibility owner checklist

This handoff records checks automation cannot complete. It does not claim certification. Mark an item complete only after a person performs it and records date, tester, browser/device, pages, result, and issue links.

## 1. Automated checks completed by the repository suite

- [x] Chromium Playwright interaction checks for the published arcade games (solo titles plus the nine Pass &amp; Play games and their direct turn changes), shared game lifecycle (pause, restart, mute, full screen), and platform pages
- [x] HTML, headings, internal links, sitemap, structured data, and prerender checks across the public route matrix
- [x] Keyboard interaction checks for representative game and platform paths, including keyboard-only runs of the keyboard-operable Pass &amp; Play games (Pass the Picture's pointer-dominant drawing is documented on its page)
- [x] Consent-gated network checks with third-party endpoints stubbed and no ad clicks
- [x] Ad-slot geometry and sandbox checks (`npm run test:ads-placement`) so no banner covers controls

Automation reduces risk. It does not prove assistive-technology compatibility, physical-device usability, or WCAG conformance.

## 2. Manual checks completed

None recorded as of 2026-08-19. No manual assistive-technology or physical-device checks are marked complete.

## 3. Owner test sequence still required

Use the same core route set for each applicable sequence:

1. Homepage, then a game detail page with saved records and with nothing saved
2. Arcade hub and one category route
3. Representative games: one puzzle (Mini Sudoku or Nonogram), one card game (Klondike), one timed-style score game (Twenty Forty-Eight), and one Pass &amp; Play game (Dots &amp; Boxes or Reversi)
4. Articles index and one platform article; one Quiet Setup article
5. Discover directory and one Printables sheet (screen and printed output)
6. Privacy page storage disclosure, confirming the key list matches the keys actually used and that browser-level clearing removes records while analytics consent is unchanged
7. Local records in three states: nothing saved, one game with a saved record (Twenty Forty-Eight best tile, Nonogram completed puzzles), and local storage blocked

For every sequence, confirm one H1, logical headings, visible focus, readable status feedback, no horizontal overflow, and no advertisement/consent layer covering controls.

### Keyboard only

- [ ] Date: ______ Tester: ______ Browser/device: ______
  - Complete navigation and one meaningful action in each game without a pointer.
  - Pause/resume, restart, mute, and full-screen controls; return focus after exit.
  - Reach the catalog cards on each hub in a sensible order.
  - In a game with records, confirm the record readouts are reachable and labeled, and that restart/new-game flows return focus to their trigger.
  - Result/findings/issues: ______

### Local records and storage-unavailable states

- [ ] Date: ______ Tester: ______ Browser/device: ______
  - Load a game with nothing saved and confirm no zero-filled record table or completion percentage is shown.
  - Play until a record exists (Twenty Forty-Eight best tile or a completed Nonogram puzzle), return, and confirm the record is stated as a plain factual metric with a text label, not an icon or colour alone.
  - Block site data in browser settings and confirm the game still plays and every link remains usable when `nocharge:arcade-slice-v1` cannot be written.
  - Confirm the Privacy page's documented keys (`nocharge-theme`, `nocharge-seasonal-mode`, `nocharge-locale`, `nocharge:consent`, `nocharge:arcade-slice-v1`, `brc_act1_state`, `brc_act1_mute`) match what the site actually writes (the Storage Inspector tool lists key names read-only).
  - Result/findings/issues: ______

### 200% browser zoom

- [ ] Date: ______ Tester: ______ Browser/device: ______
  - Run the core routes at 200% zoom; confirm reflow, no clipped controls or horizontal page scrolling, readable articles, cards, game boards, consent UI, Privacy text, and record readouts.
  - Result/findings/issues: ______

### Reduced motion

- [ ] Date: ______ Tester: ______ Browser/device: ______
  - Enable the OS/browser reduced-motion preference before loading; inspect navigation, card transitions, game feedback, pause overlays, and consent layers.
  - Confirm essential state is not communicated only through animation.
  - Result/findings/issues: ______

### Mobile touch

- [ ] Date: ______ Tester: ______ Physical device/browser: ______
  - Use touch for one meaningful action across the game families (a card game, a grid puzzle, and a Pass &amp; Play turn), including board edges and secondary controls.
  - Check a records-bearing game, a platform article, pause, restart, and the Privacy storage disclosure.
  - Result/findings/issues: ______

### Windows High Contrast

- [ ] Date: ______ Tester: ______ Browser/device: ______
  - Check visible focus, selected/disabled states, card faces, tile labels, labeled game status lines, record labels, links, buttons, and consent layers.
  - Result/findings/issues: ______

### NVDA + Chrome and Firefox

- [ ] Chrome date/tester/version: ______ Result/issues: ______
- [ ] Firefox date/tester/version: ______ Result/issues: ______
  - In each browser, navigate landmarks/headings; operate one full or representative game loop per family; verify selected state, scores/status lines, pause announcements, turn announcements in Pass &amp; Play games, record readouts, article metadata, and the Privacy storage disclosure.

### VoiceOver + Safari and iOS

- [ ] macOS Safari date/tester/version: ______ Result/issues: ______
- [ ] iOS Safari date/tester/device: ______ Result/issues: ______
  - Use keyboard on macOS and touch/rotor on iOS. Test representative games, navigation, a platform article structure, consent layering, and full-screen entry/exit.

### TalkBack + Android

- [ ] Date: ______ Tester/device/Chrome version: ______
  - Use swipe navigation and activation through the core routes. Confirm game controls and changing states have useful names, touch exploration does not require color/sound, and overlays do not strand focus.
  - Result/findings/issues: ______

### Optional additional coverage

- [ ] JAWS + Chrome — Date/tester/version/result/issues: ______
- [ ] Other physical browsers/devices — Details/result/issues: ______

## Recording results

For a pass, record what was exercised—not only “works.” For a failure, link an issue with route, exact steps, expected/actual result, assistive technology and version, browser, OS/device, and severity. Retest the issue before marking the sequence complete. WCAG 2.2 AA remains a target, not a certification.
