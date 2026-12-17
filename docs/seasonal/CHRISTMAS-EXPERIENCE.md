# Seasonal themes and the Christmas experience

_Decision record and prototype notes for the December/Christmas season._

## 1. Audit — what ships today

Seasonal theming is **implemented and live**, not stubbed.

| Piece | Where | What it does |
| --- | --- | --- |
| Event registry | `src/theme/holidayCalendar.ts` | 16 recurring events with fixed, nth-weekday, last-weekday, Easter, and inclusive-range rules. |
| Window resolution | `getHolidayWindow`, `getMatchingHolidayEvents`, `resolveSeasonalSelection` | Windows are computed in the visitor's **local** calendar. `day` = the date only; `week` = Sunday–Saturday containing the anchor; `range` = inclusive, crossing the year when the end month/day precedes the start. |
| Precedence | `WINDOW_SPECIFICITY` plus priority/span/anchor rules | A `day` window beats a `week`, which beats a `range`. Ties fall to higher priority, shorter span, nearer anchor, then event id. |
| Runtime | `src/theme/SeasonalThemeProvider.tsx` | Resolves at hydration, writes `data-event`/`data-event-preference` on `<html>`, re-resolves at local midnight, on focus, on tab return, and on cross-tab storage changes. |
| First paint | head bootstrap (`data-event-preference`) | The saved preference is applied before styles paint, so an auto event never flashes the standard palette. |
| Visuals | `src/theme/event-palettes.css` | Four tokens per event (`--event-accent`, `--event-surface`, `--event-border`, `--event-text`) for Light and Dark. |
| Controls | `SiteHeader` seasonal select | `Auto` follows the calendar, `Standard` opts out; `?previewEvent=` / `?previewDate=` preview any event for QA. |
| Tests | `scripts/holiday-calendar-test.mjs`, `scripts/playwright-holiday-test.mjs` | Window math, precedence, persistence, preview params, and palette application. |

### Christmas today

- **Christmas Day** (`christmas-day`) is a `day` window: December 25 only, priority 100, green palette.
- **Winter Holiday Season** (`winter-holiday-season`) is an inclusive `range`: December 20–26, priority 10, blue palette. It covers December 20–24 and 26; Christmas Day wins on the 25th.
- **Outside December 20–26 there is no seasonal treatment at all** — including most of December.
- There is **no motion, no decoration, and no holiday content module**. The seasonal system is a palette swap plus a header control.
- On the audit date (December 17) the live site resolves `data-event="none"`: standard palette, no festive changes.

### What the prototype adds (this PR)

A single, deliberately small flourish, `src/styles.css` → "Christmas / winter-season accent (prototype)":

- A CSS-only snow layer on the **decorative home hero** (`::after`, `pointer-events: none`), active only for `christmas-day` and `winter-holiday-season`.
- The hero surface also picks up `--event-surface` so the accent and palette agree.
- **No new DOM, no JavaScript, no layout change** — so no hydration work, no CLS, and no effect on games, tools, printables, or embeds.
- `prefers-reduced-motion: reduce` disables the drift; print removes the layer entirely.
- Verified per event in `playwright-ad-placement-test.mjs`: the accent exists only for the two winter events, and `animation-name` is `none` under reduced motion.

Why ship this small piece now: it is reversible (pure CSS), expires by itself after December 26, and gives the December build something real to look at while the larger experience is planned.

## 2. Proposed Christmas experience (follow-up)

Goals: festive but quiet, readable, fast on a 360px phone, zero CLS, reduced-motion safe, and gameplay/tools stay clean.

### Window

- Keep `christmas-day` at December 25, but consider a **December 1–January 1** `range` event ("Holiday Season") with a low priority, so December visitors see a tasteful treatment all month rather than only six days.
- Keep the one-day Christmas palette above it (priority), and keep New Year's Eve/New Year's Day as they are.
- Product decision required: a month-long seasonal site changes brand perception; it should be opt-in-able (`Standard`) exactly as now.

### Visual accents (all CSS-only, token-driven)

- Palette: deep evergreen + warm cream + a single berry accent, with the existing dark-mode counterparts. Reuse `--event-*` so every component inherits it.
- Hero: the prototype snow layer, optionally a subtle pine-cone/star motif drawn with CSS gradients (no raster assets).
- Cards/panels: a 1px evergreen hairline and a soft cream surface; no tinsel borders, no blinking.
- Section headings: a small ✳/❄ glyph as a decorative marker (`aria-hidden`), matching the existing `eyebrow-star` pattern.

### Optional lightweight motion

- Slow snow drift (24s linear) on the hero only, capped at ~3 layers of CSS gradients.
- Hover accents reuse the existing `--ease` transitions; no autoplaying video, no canvas, no JS loops.
- All motion behind `prefers-reduced-motion: reduce` **and** a site-level "reduce effects" preference if one is added.

### Holiday content highlights

- A home rail: "Quiet things to do on a slow December evening" — printable mazes/sudokus, pass-and-play games, a timed writing prompt from the tools directory.
- A Guides hub card: "Plan a screen-light holiday afternoon" (print, set up, play, score) reusing the Game Night Kit.
- A Printables collection page for winter/holiday sheets (existing mazes and logic grids need no new art).
- No countdown banners, no popups, no auto-playing audio.

### Keeping gameplay and tools clean

- Decorations never render inside `.interactive-module`, `.arcade-game-stage`, `.tool-embed-page`, `.printable-sheet`, or fullscreen stages.
- The prototype already scopes the accent to the home hero; a follow-up should keep that rule: seasonal chrome on hubs and article heroes, never on play or print surfaces.
- Print CSS zeroes every seasonal layer alongside ads (the existing print block already collapses `.ad-slot`; add any new decoration to it).

### Performance and CLS

- CSS gradients and tokens only; no extra fonts, images, or JS bundles.
- No layout-affecting elements: every accent is a pseudo-element or a filter on an existing box.
- Reuse the existing tests: palette contrast (all 16 events × Light/Dark), horizontal overflow at 320–1440px, and the 120s no-rotation/no-injection checks for ads.

## 3. Ship order

1. **This PR:** audit + prototype accent (shipped, safe, self-expiring).
2. **Follow-up PR:** December 1–January 1 window decision, home rail and Guides/Printables holiday highlights, palette refinement, screenshot-based visual checks.
3. **Later:** optional user-level "reduce seasonal effects" preference if the accent proves distracting.
