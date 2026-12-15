# Arcade and phone landscape follow-up

## Changes

- Removed Recently played and New in the Arcade from the Arcade landing page. Kept Daily, the Game Night Kit link, and the complete sorted/filterable directory. Homepage and Experiences behavior and private history storage are unchanged.
- Restricted the special wide landscape layouts for Barn Road and Shattered Foil to the shared stage's native `:fullscreen` target. Coarse-pointer phones retain a compact, scrollable surface outside native fullscreen. This controls layout, not the operating system's orientation; there is no forced screen rotation or orientation lock. Unsupported/rejected fullscreen remains a compact usable fallback.
- Kept the banner rail within the immersive viewport instead of placing it below a fixed 360px game in short landscape. Only game content scrolls; banner dimensions and the play buffer are preserved.
- Kept the mobile 320x50 Experience creative on coarse-pointer devices through rotation rather than replacing a loaded mobile iframe with a leaderboard. Other slots and desktop creative selection are unchanged. The third-party network can still return no fill; this change does not promise live inventory.
- Replaced Shattered Foil's trailing resize debounce with a coalesced next-animation-frame board layout, with teardown cancellation. Engine/deal/save identity stays intact. Browser/OS orientation animations are outside the page's control; no physical-device timing claim is made.

## Local verification

- Production build and TypeScript checks passed; sitemap: 801 indexable URLs.
- Static smoke and home-discovery tests passed with shelf-removal assertions updated.
- Original immersive browser suite passed: 24 game/theme/viewport visits, localized controls, engine/deal identity, native/rejected fullscreen, single unscaled banner and cleanup.
- Rotation/flip suite passed: both Experiences, 320/390 widths, normal/reduced motion, two-axis buttons and touch swipes, same item/deal/save, native/rejected fullscreen. Compact non-native inspection content is intentionally scrollable, not forced into the short browser viewport; exit stays reachable.
- New `playwright-experience-banner-rotation-test.mjs` passed for both Experiences: same 320x50 iframe before/after rotation, banner inside viewport, compact fallback and expanded native fullscreen. Ad delivery is stubbed, never live ad traffic. Included in `test:immersive-browser`.
- Recent-hubs suite passed: 80 route/viewport/theme visits, seeded history, removed Arcade shelves, Seasonal Auto, contrast, focus and no horizontal overflow.

## Remaining manual QA

On Galaxy A36, check both Experiences with browser chrome visible, then native fullscreen: rotate both ways, confirm banner placement and back-to-portrait responsiveness, inspect/flip items, resume the existing deal/scene, and exit. Confirm actual network ad fill separately. Physical Android/Safari behavior has not been certified by these Chromium tests.

These changes are local to the working branch, not a production deployment.

## Follow-up: explicit Play / Back entry

- All three local interactive Experiences (Yearglass Sanctuary, Shattered Foil, Barn Road Chronicles) now expose a Play gate on their own detail page rather than a directly playable inline surface. Back hides the game and returns focus to Play. The child session remains mounted, so Back → Play does not reset a deal or scene. The hidden surface is also inert and aria-hidden; this is a presentation/input gate, not deferred asset loading or engine suspension.
- Updated the shared Play / Back labels in all eight UI locales. These routes remain App Experiences, separate from Arcade games.
- Expanded the mobile banner regression to all three Experiences. It checks the actual iframe rectangle inside native fullscreen (not just DOM ancestry), unchanged iframe identity, non-fullscreen rotation, hidden/inert pre-Play surface, and Back → Play preserving the mounted session.
- Updated engine/seasonal/shop/smoke regression entry paths for the new gate. Existing original immersive suite passed again (24 visits and eight localized toolbars). Updated rotation/flip suite passed. Migrated engine suite passed: five card modes, undo/stock/atelier, sanctuary care/focus/settings/persistence, 320/390/1440 light/dark, banner isolation and SPA teardown. TypeScript, static smoke and home-discovery checks also passed.
- Native-fullscreen banner checks use stubbed delivery: visible container/iframe geometry is verified, actual third-party creative fill is not. The user's screenshots are from production before these local branch changes; deployment has not been requested/performed for this follow-up.

## Shattered Foil menu preview and audio lifecycle

- The Shattered Foil menu is now visible before Play as a preview only. The shared stage keeps the surface `inert`, `aria-hidden` and free of pointer events while it is unlaunched, so the gate is still explicit: dragging, the menu hero button, keyboard and assistive tech cannot deal or resume a game, and no audio context is created. Yearglass Sanctuary and Barn Road Chronicles keep the fully hidden pre-Play surface.
- Shattered Foil's synthesized Zen music and deal timer now follow the stage and the tab/window. Back replaces Exit, stops the scheduler, suspends the audio context, closes any open modal and returns to the menu while the mounted deal is preserved for Play. A hidden tab or an unfocused window pauses music and the timer; they resume only when the stage is active, the page is visible and the window is focused. Route unmount still closes the context.
- Added a browser regression block for both phone and desktop widths: preview visibility and inertness, no audio before Play, one running context while playing, Back/exit suspension, blur/visibility suspension and resume, duplicate exit signals not restarting sound, and an identical card/deal list across Back → Play. The shared banner rotation suite now waits for the client-mounted gate before asserting Shattered-Foil-only preview visibility.

## Short landscape: board fit and banner rail

- A landscape phone (browser chrome visible, or native fullscreen) was handing Shattered Foil a short board. Card width was capped by width only, so each card grew to its 1:1.42 ratio, the foundations rail alone filled the board, and the tableau was clipped inside the frame. The board is now a size container: card width follows the board's height as well as its width, so the rail, at least two tableau rows and all seven columns stay visible. Spider (ten columns) and FreeCell (eight) get their own cap.
- The measurements are container-relative (`cqw`/`cqh`) rather than viewport-relative, so the native-fullscreen landscape rail can no longer push its outer tableau column off the board edge, and the compact in-page landscape board keeps seven equal columns.
- The experience banner rail in short landscape sizes to the delivered creative instead of reserving a desktop leaderboard slot, and the experience slot selects the 320x50 phone creative there even on a fine pointer. The rail is then ~115px including the 40px play buffer rather than ~175px, the creative is still unscaled and the single iframe still survives rotation. The in-game HUD is 36px and its action buttons 26px in that state to return height to the board.
- Added browser assertions to the banner rotation suite at 844x390: surface, board and tableau never scroll horizontally, the outer tableau column is not clipped, the foundations rail stays inside the board, cards stay at least 30px wide, the board keeps at least 35% of the viewport height, the banner rail takes at most 32% and it uses the 320x50 phone creative. Native fullscreen additionally asserts the board never overflows.
- Portrait layouts, saves, pointer coordinates, the explicit Play gate and the 420px compact-landscape column are unchanged.

## Card readability

- Increased native fullscreen-landscape card width caps about 12–15% for the rail and all tableau modes; retained responsive shrinking rather than expanding beyond the available board width.
- Increased standard rank/suit labels from 16/14px to 17/15px, removed text shadows, and slightly tightened standard board gaps. Narrow Spider/FreeCell label sizes remain unchanged to avoid crowding.
- Added opaque face backing beneath translucent suit gradients, preventing underlying card backs/ranks from ghosting through a face-up card. Theme colors, four-color suit preferences and gameplay are unchanged.
- TypeScript and production build passed. Mobile native-fullscreen banner test passed with additional enlarged-card-width and all-seven-columns-fit assertions. Migrated gameplay suite passed on retry; its first run timed out on the unrelated Yearglass mute-persistence-after-reload assertion (no production or test changes were made for that retry). Added opaque-card regression assertion.

## Final shelf preference

Removed Recently played from the main Experiences page too. Neither Arcade nor Experiences renders the shelf, including with populated private history. Existing history storage and saves are not deleted or changed. Updated browser assertions for both hubs.

## Full-width landscape board (no fullscreen needed)

- The live Shattered Foil board in short landscape was confined to a centered 420px column until the user entered native fullscreen, which read as a small square of cards in a wide screen. That confinement now applies only to the inert menu preview (a portrait-shaped menu). The playing board uses the full landscape viewport width; the container-query card sizing from the previous follow-up keeps the foundations rail and tableau inside the short height, so the wide arrangement fits without fullscreen.
- Raised the card height cap (22cqh to 28cqh) so the cards grow to fill the wider board instead of sitting as a small centered cluster. Spider and FreeCell caps were raised in step. Saves, pointer coordinates, the explicit Play gate, the 40px play buffer and the unscaled 320x50 creative are unchanged.
- Updated the banner rotation suite: the compact-landscape block now asserts the live surface fills the landscape width, and the old "wide layout only in native fullscreen" / "compact fallback" width assertions were replaced with the full-width expectation. Native fullscreen still asserts enlarged cards and no board overflow.

## Landscape board layout shared with fullscreen + silent music auto-rotation

- Landscape now spreads the live board across the full width whether or not native fullscreen is active. The compact in-page landscape board previously used a portrait-ish column layout (7 equal columns, foundations across the top), which sat as a narrow cluster in a wide screen; it now uses the same two-column rail + tableau row the fullscreen layout uses, with the frame edge-to-edge. The rail is 2 columns sized in vh (9.5vh) so it cannot outgrow the short board, the tableau columns are sized in vh (12vh klondike / 9.5vh spider / 11.5vh freecell), and both rail and tableau scroll instead of clipping the waste/stock row and the last tableau column at the board's bottom edge. Native fullscreen gets the same rules plus its safe-area padding and edge-to-edge frame treatment.
- The post-#105 one-off compact-landscape sizing (container-query --sf-card-w caps of 28cqh) is removed; the board-area container-type sizing stays only so the vh/cqw caps resolve against the board, not the viewport.
- Landscape is still handled by CSS media queries on rotation and the stage already re-measures on orientationchange/resize; fullscreen is deliberately not requested on rotation because browsers only honour requestFullscreen from a user gesture. Portrait, the inert menu preview, the explicit Play gate, the 40px play buffer, the unscaled creative and the mounted-session Back→Play behavior are unchanged.
- The in-game music auto-rotation no longer pops the track-name toast ("🎵 3. Copper Artisan Waltz") over the menu row every ~15 seconds. Auto-rotation is silent; the track is still announced on explicit user actions (start/mute/loop change) and in the HUD/settings status line.

## HUD icon strip never clips the frame edge in landscape

- The game HUD row (menu button + center pill + icon strip) pushed the last icon (settings gear) past the frame's right edge in tight landscape: the mode chip kept its width, the center pill did not yield space, and the icon strip was non-shrinkable, so the whole row overflowed and the gear was clipped at the frame boundary.
- In landscape immersive mode the center pill now yields space (min-width 0, overflow hidden, nowrap), the mode chip (including its separator pipe) drops away so the live values stay readable, and the icon strip scrolls inside its own right-hand box (flex-shrink 1, min-width 0, overflow-x auto with the scrollbar hidden). Settings remains reachable without hiding any buttons. A browser assertion in the short-landscape block now checks the icon strip never extends past the frame's right edge.

## Landscape frame fills the stage; ad strip gap gone; preview hides the duplicate hero CTA

- The immersive stage's surface now carries an explicit `min-height: 0` (flex: 1 1 0), so the Shattered Foil frame fills the remaining height instead of leaving dark gaps between the frame and the banner strip or clipping the waste/stock rail and bottom tableau columns at the frame edge. The ad strip margin above it is dropped in short landscape (margin-block: 0 with the 4px padding/gap/min-height rules), so the advertisement sits directly beneath the frame with no white gap. Portrait is unchanged.
- The 7-column tableau and its spider/freecell variants now use `justify-content: space-between` and vh+cqw caps that keep the fan readable, so the columns spread across the full landscape width instead of center-stacking with wide empty margins on either side. The rail keeps `flex: 0 0 auto` and both rail and tableau still scroll inside the board rather than clipping the waste/stock row.
- The inert preview no longer renders a redundant in-game `.btn-hero` "Play Solitaire" button directly under the toolbar's primary Play button; the stage's Play CTA is now a stage-specific class (`experience-stage__play-cta`, dark pill, 38px min-height) instead of borrowing the site-wide `.button--primary` token. The non-immersive `min-width: 120px` rule for the primary button is removed. Saves, pointer coordinates, the 40px play buffer, the unscaled 320x50 creative, and the inert preview's Back/Play session behavior are unchanged.
- The dead Barn Road Chronicles `data-game-fullscreen="fallback"` / `data-game-stage` / `data-game-fullscreen-toggle` wiring and its matching fallback-mode CSS selectors (which targeted a class the ExperienceStage never carries) are removed; Barn Road Chronicles uses the standard ExperienceStage immersive path (Enter/Exit, Escape, native fullscreen toggle, persistent banner strip) like every other Experience. The spatial-puzzles browser suite now drives the BRC expanded stage through the Play button and the `data-immersive` contract instead of the removed fallback contract; the existing Playwright rotation/banner suites are untouched.
- Child-stage fullscreen wiring is unchanged: the in-game `#btnFullscreen` stays hidden inside immersive mode (exactly one Enter/Exit full-screen control lives in the toolbar), and fullscreen failure still leaves immersive mode available.
- CI browser groups (immersive, arcade fullscreen, experience rotation/banner, spatial puzzles) run in CI, not in this sandbox.
