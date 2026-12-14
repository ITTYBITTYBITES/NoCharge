# Layout, destination identity and immersive Experience audit

## Scope

Continues from PR #99 on `arena/5b5df742-nocharge`. Covers the homepage and hubs, Arcade, Daily, Trophies and Sync, plus mobile immersive presentation for **Barn Road Chronicles: Act 1** (the repository name of the requested Barnyard experience) and **Shattered Foil**.

## Layout findings and changes

| Finding | Change |
| --- | --- |
| Daily had an outer bordered panel containing another bordered game card | The section is an unboxed heading with individually surfaced game cards: one border per activity |
| Expanded Daily repeated the spotlight game above the same game in the all-games list | Each of the two games appears once; a small spotlight label and primary action identify the day's pick |
| Return shelves combined repeated titles with plain text actions | Consistent secondary buttons, naturally wrapping labels and bottom-aligned actions in equal-height cards |
| New-release Play links sat outside their cards | Optional ContentCard action slot keeps each Play button inside its associated card |
| Arcade progress links appeared before the hero and differed across four routes | Shared ArcadeNavigation after the introduction, with neutral buttons and no current-page link or decorative separator text |
| Newly added headings used placeholder icon marks rather than the established destination identity | Shared decorative SectionBadge reuses the homepage's existing inline DestinationGlyph and tint; reused by homepage destinations, Arcade headings/return shelves, Daily, progress pages, App Experiences, Printables and Discover |
| Discover's eyebrow was numbered 05 despite being destination 06 | Corrected to 06 |
| Section badge beside “App Experiences” exceeded 320px min-content width | Stack the badge above long page titles on small phones; desktop retains the inline title layout |
| Arcade shelf-to-shelf and shelf-to-directory rhythm was uneven | One responsive shelf cadence, including the full directory transition |
| Daily dates made mobile action labels unnecessarily long | The date stays visible in the card and in the accessible action name, not repeated visually inside the button |

Tools and Guides retain their approved mapped AdaptiveIcons. Existing game artwork, studio palettes, attribution, age/privacy/terms notes and homepage 01–06 numbering remain intact. No new icon downloads or unapproved assets were added.

## Immersive orientation findings and changes

- Fullscreen shell uses `100dvw` / `100dvh`, safe-area padding and manipulation touch behavior. Native fullscreen uses the same shell, not a separate mounted game.
- At normal zoom, a cleaned-up VisualViewport listener tracks available height as mobile browser chrome or the keyboard changes. Resize, orientation, visibility and fullscreen changes schedule geometry updates without reinitializing either game. Pinch zoom/native fullscreen defer to CSS viewport sizing.
- Existing layout observers are retained. Shattered Foil additionally relayouts on VisualViewport and visibility changes, cancelling only a stale drag gesture rather than changing the deal.
- Barn Road's active magnifier is reprojected in normalized postcard coordinates after its bounds change. The photo keeps its actual 1200×896 proportions.
- Short landscape layouts keep the exit toolbar sticky. The existing non-overlay banner/play buffer and scroll-to-reach behavior are retained; fullscreen does not pin advertising over the game.
- Shattered Foil's short-landscape menu uses two columns and a smaller proportional deck preview rather than forcing the tall portrait menu into a short window.
- Barn Road's postcard dialog uses a landscape two-column inspection layout, bounded panel height and a viewport-sized photo. Long dialog content remains internally scrollable; its close control is reachable at the top.

## Bidirectional inspection flips

A shared presentation-only `createItemFlip` controller provides:

- Horizontal `rotateY(180deg)` and vertical `rotateX(180deg)` flips, with buttons that also work with keyboard activation.
- A perspective container, preserve-3D inner wrapper, separately rendered front/back faces and hidden backfaces (including the WebKit-prefixed property).
- Axis rebasing when alternating directions, preventing compound transforms and mirrored reverse text. Transform origins remain centered.
- Real pointer/touch swipes on a **dedicated swipe strip**, not across page scrolling, the magnifier, solitaire dragging or system-edge exit gestures. Pointer cancellation, blur and rotation cancel only an unfinished swipe.
- Live front/back announcements, pressed states, inert/hidden inactive faces, reduced-motion transitions and listener/DOM teardown.

Applied to Barn Road's **1958 Postcard** (front photo/magnifier and existing Uncle Silas reverse note) and Shattered Foil's **menu deck-preview card** (existing deck art and a labeled decorative reverse). The preview's old whole-hero tilt/sensor controller was replaced so it cannot overwrite the flip transform. **Solitaire playing cards do not gain arbitrary face changes:** their face-up/down state remains rule-governed. No puzzle clues, scoring, inventory ownership or saves are changed by inspection flips.

## Verification evidence

- `npm run build`: PASS, 801 sitemap URLs.
- `npm run test:content`: PASS, including progression/pacing, sync codecs/schema, advertising disabled-no-op/lifecycle checks, Experience isolation, static routes/SEO/internal links and bundle budgets.
- `npm run test:recent-hubs-browser`: PASS, **80 route/viewport/theme visits**, including `/`, Arcade, Daily, Trophies, Sync, App Experiences and Printables; 320/1440px, Light/Dark, Standard/active Seasonal Auto, reduced motion, seeded Arcade history, text contrast, focus, selected filters and overflow checks. Screenshots include `/`, `/arcade/` and `/arcade/daily/` in each combination.
- `npm run test:home-discovery-browser`: PASS, **164 locale/theme/width/season visits**, history isolation, actual game starts, clearing/reload, blocked storage, save preservation, contrast and no overflow; plus 26 discovery routes and actual dated daily solves/persistence.
- `npm run test:assets-browser`: PASS, **408** mapped-icon route/palette/viewport checks, **1,224** contrast comparisons and four homepage-glyph badge checks. Updated the obsolete structural-placeholder assertions for the intentionally reused destination glyphs.
- `npm run test:arcade-progression-browser`: PASS, Trophy Case, real QR/link import preview/confirmation, reduced-motion reflow, actual game reporting and blocked-storage handling.
- Existing immersive browser script: PASS, **24** game/theme/viewport visits, eight localized toolbars, engine/deal identity, help, native/rejected fullscreen, one unscaled banner with buffer, inert background and cleanup.
- New rotation/flip browser test is chained into `test:immersive-browser`: both target Experiences at 320/390px portrait and corresponding landscape, normal/reduced motion, mid-inspection rotation, both axes, real CDP touch swipes, active-magnifier reprojection, inactive-face semantics, same DOM item and unchanged Barn Road save / Shattered Foil deal, actual Chromium native fullscreen entry/exit and rejected-native fallback.
- Screenshot inspection drove the 320px title stacking, shorter daily action labels, landscape menu/dialog and flip-control specificity fixes. The flipped postcard label initially measured 2.46:1 in Light mode; it now inherits the legible reverse-face ink, and the rotation test checks reversed-face contrast and complete item bounds/no button overlap. Review screenshots are in ignored `.nocharge-review/recent-hubs/` and `.nocharge-review/rotation/`; they are not shipped.

## Preserved boundaries and limits

No progression rules, sync logic/schema, Arcade/Experiences separation, disabled Google H5 Games Ads config/hooks, ArcadeRuntimeProvider lifecycle, banner unit policy or save formats were changed. No merge or deployment is included in this task.

Browser evidence is **Chromium with emulated mobile viewports/touch**, not physical-device testing. Mobile Safari/WebKit, real browser-chrome collapse, device notches, OS tab suspension and Android/iOS native fullscreen behavior still require physical-device QA. The unavailable/rejected Fullscreen API path is tested, so immersive presentation does not depend on native fullscreen support. This is not a full accessibility or cross-browser certification.
