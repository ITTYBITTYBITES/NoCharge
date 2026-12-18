# Seasonal themes and the Christmas experience

_Decision record, implementation notes, and QA for the December/Christmas season._

## 1. Audit — how seasonal theming works

Seasonal theming is **implemented and live**, not stubbed.

| Piece | Where | What it does |
| --- | --- | --- |
| Event registry | `src/theme/holidayCalendar.ts` | 17 recurring events with fixed, nth-weekday, last-weekday, Easter, and inclusive-range rules. |
| Window resolution | `getHolidayWindow`, `getMatchingHolidayEvents`, `resolveSeasonalSelection` | Windows are computed in the visitor's **local** calendar. `day` = the date only; `week` = Sunday–Saturday containing the anchor; `range` = inclusive, crossing the year when the end month/day precedes the start. |
| Precedence | `WINDOW_SPECIFICITY` plus priority/span/anchor rules | A `day` window beats a `week`, which beats a `range`. Ties fall to higher priority, shorter span, nearer anchor, then event id. |
| Runtime | `src/theme/SeasonalThemeProvider.tsx` | Resolves at hydration, writes `data-event`/`data-event-preference` on `<html>`, re-resolves at local midnight, on focus, on tab return, and on cross-tab storage changes. |
| First paint | head bootstrap (`index.html`, before `<title>`) | Resolves the event — including `?previewEvent=` / `?previewDate=` — and writes `data-event` **before styles paint**, so a seasonal surface is never shown late or shifted into place. |
| Visuals | `src/theme/event-palettes.css` | Four layout tokens (`--event-accent`, `--event-surface`, `--event-border`, `--event-text`) plus one decorative token (`--event-berry`) for Light and Dark. |
| Controls | `SiteHeader` seasonal select | `Auto` follows the calendar, `Standard` opts out; `?previewEvent=` / `?previewDate=` preview any event for QA. |
| Tests | `scripts/holiday-calendar-test.mjs`, `scripts/holiday-season-test.mjs`, `scripts/playwright-holiday-test.mjs` | Window math, precedence, persistence, preview params, palette contrast, markup contracts, and per-route rendering. |

### The December windows

| Event | Window | Priority | Palette |
| --- | --- | --- | --- |
| `holiday-season` | December 1 – January 1 (inclusive range) | 5 | evergreen / cream |
| `winter-holiday-season` | December 20–26 (inclusive range) | 10 | deep evergreen / cream |
| `christmas-day` | December 25 only (`day`) | 100 | deepest evergreen, berry note |
| `new-years-day` | Sunday–Saturday week containing January 1 | 80 | gold |
| `new-years-eve` | December 31 only (`day`) | 95 | violet |

Resolution order in practice: **December 1–19** → `holiday-season`; **December 20–24 and 26** → `winter-holiday-season`; **December 25** → `christmas-day`; **December 27 – January 2** → the `new-years-day` week (with `new-years-eve` on the 31st). `Standard` resolves to `none` and clears every surface below, including an explicit preview.

Before the follow-up the site was neutral from December 1 to 19 and again from December 27 to 31 — most of the month. The December 1 – January 1 range is deliberately the **lowest-priority** window so it fills only the days the specific holidays do not claim.

## 2. What ships now

### Palette

Deep evergreen accents, warm cream surfaces, and a single berry note:

| Event | Light accent / surface | Dark accent / surface |
| --- | --- | --- |
| `holiday-season` | `#2c5b40` on `#fbf6ea` (7.27:1) | `#a6d5b4` on `#1b2620` (9.52:1) |
| `winter-holiday-season` | `#22523a` on `#f7f2e4` (8.04:1) | `#93cba6` on `#18241d` (8.66:1) |
| `christmas-day` | `#1c4a30` on `#fdf6e6` (9.41:1) | `#8ad7a8` on `#16231b` (9.58:1) |

Body text on every one of those surfaces is ≥ 12.5:1 in both modes. The berry (`--event-berry`) is decorative only — the round eyebrow mark and the third snow gradient — so it never carries text contrast duty. All seventeen events keep their own palettes; `scripts/holiday-season-test.mjs` asserts the ratios for the three winter events and `scripts/playwright-holiday-test.mjs` keeps measuring every event on real pages.

### CSS-only accents

`src/styles.css` → "Christmas / winter-season layer":

- Home hero: three `radial-gradient` layers (two snow tones, one berry twinkle), `seasonal-snow-drift 24s linear infinite`, `pointer-events: none`, no DOM and no layout change.
- `prefers-reduced-motion: reduce` sets `animation: none`; print removes the layer (`content: none`) and hides every seasonal surface (`display: none !important`), exactly like `.ad-slot`.
- Decorative `✳` / `❄` marks reuse the `.eyebrow-star` shape (`aria-hidden="true"`, no text duty); the `--event-berry` chip flips its glyph to ink in Dark so the mark stays legible on the light tint.

### Holiday content

| Surface | Where | What it is |
| --- | --- | --- |
| Home rail | `HolidayHomeRail` on `/` | "Quiet things to do on a slow December evening": a maze and a sudoku sheet, three 2-Player Pass & Play games, the visual countdown timer plus a creative-writing prompt, and a link to the collection. |
| Guides card | `HolidayGuidesCard` on `/guides/` | "Plan a screen-light holiday afternoon", reusing the Game Night Kit's print → set up → play → score order. |
| Printables teaser | `HolidayPrintablesCard` on `/printables/` | Points at the curated collection. |
| Collection page | `/printables/holiday/` | Twenty-two published sheets: twelve **existing** sheets (three mazes, three sudokus, two writing prompts, two journals, a cipher, a scorecard) plus the ten Christmas-themed mazes P03-21–30. Indexable, canonical, in the sitemap and RSS. |

All of it is built from the same registry the rest of the site uses; there are no new art assets, no new printables, and no generated files.

### Isolation and layout

- Seasonal surfaces are rendered in the prerendered HTML and revealed by `:root[data-event=…] [data-holiday-surface]`. The bootstrap resolves `data-event` before first paint, so the reveal happens in the first frame — **no post-hydration insertion, therefore no CLS**. Non-seasonal visitors get `display: none` from the first frame.
- Nothing seasonal is ever mounted inside `.interactive-module`, `.arcade-game-stage`, `.tool-embed-page`, `.printable-sheet`, or a fullscreen stage. `scripts/holiday-season-test.mjs` fails the build if a gated surface is nested inside one.
- Arcade pages are untouched: one gameplay leaderboard per game, 48px below the stage, with the existing 120-second no-rotation guard.
- The rail and cards use `min()`/`auto-fit` grids, no fixed widths above 320px, no `100vw`, and no fixed-position overlays (all asserted statically).

## 3. Deliberately not included

- No countdown banner, popup, modal, auto-playing audio, or video.
- No snow inside games, tools, printables, or fullscreen stages.
- No new raster artwork, web font, or JavaScript animation loop.
- No per-visitor "reduce seasonal effects" preference beyond the existing Auto/Standard control; `prefers-reduced-motion` covers motion, and Standard covers the rest.

## 4. Follow-ups worth considering

1. A user-level "reduce seasonal effects" setting if the rail proves distracting for people who keep Auto on.
2. Extending the collection with a visible "winter" tag so the same sheets can be filtered from `/printables/` outside December.
3. ~~Real-device QA of the rail on a 320px phone~~ **Done (emulated viewports).** Headless Chromium against the prerendered production build (`npm run build`, served by `vite preview`) at 320, 360, 412 and 1440 px, with `previewEvent=holiday-season` and `none`, on `/`, `/guides/`, `/printables/`, `/printables/holiday/`, `/arcade/last-token/` and a printable detail page:

   | Width | Layout shift over the whole load | Post-load CLS (shifts after load + 1 s) | Horizontal overflow |
   | --- | --- | --- | --- |
   | 320 px | 0.0000 (all six routes, event on and off) | 0.0000 | 0 px |
   | 360 px | ≤ 0.0004 (on `/guides/` and `/printables/`) | 0.0000 | 0 px |
   | 412 px | ≤ 0.0003 (on `/guides/` and `/printables/`) | 0.0000 | 0 px |
   | 1440 px | ≤ 0.0007 (on `/guides/`, `/printables/` and the other routes with holiday on) | ≤ 0.0006 (on `/`) | 0 px |

   At 1440 px on `/`, the holiday-on page measures 0.0006 against 0.0004 with the event off. The ~15px nudge of the header actions was diagnosed there with both states present, so the difference from the event-off page is a header shift, not the seasonal layer. The 360 px and 412 px shifts were not attributed to a specific element. These are emulated viewports, not physical phones; a handheld pass remains a useful spot check but is no longer a gate.

   An earlier draft of this note reported a load-phase shift of about 0.85 (mobile) and 0.58 (desktop). That came from a build without prerendering, where the homepage mounted client-side and its footer collapsed about a second after load. The production build prerenders every route, so it does not occur there.
