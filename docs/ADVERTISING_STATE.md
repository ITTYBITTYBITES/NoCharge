# Advertising state

**Status: Adsterra display banners are live; AdSense and H5 Games Ads stay off.**

Four already-approved Adsterra standard display units are wired into reserved
slots; the printable placements reuse those units and add no unverified key.
Every banner renders inside an isolated `<iframe>` that cannot navigate the
top-level page.

| Network | State | Where |
| --- | --- | --- |
| Adsterra display (`728×90`, `468×60`, `300×250`, `320×50`) | **active** | `src/integrations/advertising.ts`, `src/components/AdSlot.tsx` |
| Google AdSense | off (hard-locked) | `src/integrations/advertising.ts` (`adsense.enabled: false`) |
| Google H5 Games Ads | off (hard-locked seam) | `src/integrations/advertising.ts` (`h5GamesAdsAdapter`) |

## Adsterra units

| Size | Key | Script |
| --- | --- | --- |
| 728×90 leaderboard | `a199226578c2c0b962341e6036074857` | `https://bauval.org/22/a199226578c2c0b962341e6036074857` |
| 300×250 medium rectangle | `bbf27229842bc99d26b859e45478df34` | `https://bauval.org/22/bbf27229842bc99d26b859e45478df34` |
| 320×50 mobile leaderboard | `40e152263863504f784358cd6dba0c2b` | `https://bauval.org/22/40e152263863504f784358cd6dba0c2b` |
| 468×60 banner | `05341facdbdd1fd01334371a4430eb5b` | `https://bauval.org/22/05341facdbdd1fd01334371a4430eb5b` |

Each slot measures its own container after hydration and mounts the largest
approved unit that fits: the 728×90 leaderboard when the container is at least
728px wide, otherwise the 300×250 rectangle in editorial columns or the 320×50
mobile leaderboard in full-width mobile zones. A container narrower than every
approved unit stays empty instead of cropping a creative.

The fit decision reads the slot's **computed** horizontal padding rather than a
hard-coded gutter. Desktop keeps its 16px inset; at ≤ 680px the inset drops to 0
so the 320×50 unit still fits the 322px of inner width a 360px phone provides.
That is why 360px phones now show the mobile creative instead of an empty
reserved box.

One slot is three-tier. `arcade-gameplay-leaderboard` declares `wideUnit`,
`mediumUnit` **and** an optional `narrowUnit`; `resolveAdsterraUnit()` walks all
three by measured width:

| Container width (after the slot's own horizontal padding) | Unit selected |
| --- | --- |
| ≥ 728 px | `728×90` leaderboard |
| ≥ 468 px | `468×60` banner |
| ≥ 320 px | `320×50` mobile leaderboard |
| < 320 px (e.g. a 320px phone) | none — the slot keeps its reserved height and shows no creative |

`mobileMinHeight` reserves the *tallest* unit the narrow tiers can select, so a
728→468→320 swap never collapses the space underneath.

## Sandbox contract

No `atOptions` object and no `https://bauval.org/22/...` script is written into
the host document. Each banner is one `<iframe>` whose `srcdoc` contains:

```html
<script type="text/javascript">atOptions = { 'key' : '<key>', 'format' : 'iframe', 'height' : <h>, 'width' : <w>, 'params' : {} };</script>
<script type="text/javascript" data-cfasync="false" src="https://bauval.org/22/<key>"></script>
```

The frame carries:

- `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"`
- **no** `allow-top-navigation` and **no** `allow-top-navigation-by-user-activation`
- `loading="lazy"` and `referrerPolicy="no-referrer-when-downgrade"`

Because top-level navigation is denied, a creative cannot redirect
`window.top.location` or hijack an iOS Safari tab. Clicking an ad opens a new
tab/window and leaves `nocharge.net` intact. No popunder, social bar, in-page
push, or auto-interstitial unit is approved anywhere on the site.

## Verification

- `npm run test:ads-placement` — unit keys, `atOptions` shape, sandbox tokens,
  reserved heights, unit selection, prerendered slot markup, and the prohibition
  on writing Adsterra markup into the host document or shipping AdSense.
- `npm run test:ads-placement-browser` — Playwright visits every approved zone at
  1440px, 360px, and 412px in Light and Dark with `scripts/adsterra-route-stub.mjs`
  stubbing `bauval.org` and the creative hosts, asserts every frame's sandbox,
  refuses a hostile top-navigation attempt, keeps game/tool geometry clear, keeps
  the article reserved anchors stable, and holds the Arcade banner unchanged for
  120 seconds to prove no hidden creative rotation exists.
- Free play is unchanged: H5 rewarded video stays inactive, and no ad frame is
  mounted inside a playable game surface.

## Printable directories, sheets, and guides

- `/printables/` uses `printables-hub-top` (after the intro, before the featured sheets) and `printables-hub-footer`; every `/printables/categories/<slug>/` route uses `printables-category-footer` after its directory content. The curated December collection at `/printables/holiday/` is a category-style listing and uses the same single `printables-category-footer` slot; it never mounts a detail or sheet slot.
- Printable detail routes use `printables-detail-below-sheet` outside the sheet and `printables-detail-related-footer` between the related cards and the back links. Both use the 728×90 leaderboard at wide sizes and the approved 300×250 rectangle when the leaderboard no longer fits; narrow containers remain uncropped and empty. The old pre-controls header slot was removed so no banner sits between the intro and the print controls.
- The two printable-support guides keep the same `guides-detail-mid-editorial` section-boundary placement used by every other Guide detail, plus `guides-detail-late-editorial` on long guides. No ad is placed inside a printable sheet.
- On every printable and Guide route, print CSS sets ad slots to `display:none` and resets their minimum height, height, margins, padding, and border. Letter and A4 output therefore has no ad creative and no reserved blank gap, including when an answer key is requested. Browser/PDF regression coverage lives in `scripts/playwright-printables-test.mjs` and the static route matrix in `scripts/ad-placement-test.mjs`.
- These placements reuse only the four existing verified keys in `ADSTERRA_UNITS`; the 468×60 record remains `05341facdbdd1fd01334371a4430eb5b`.

## Articles and Guides

- `/guides/` adds `guides-hub-top` between the intro and the browse controls, and keeps `guides-hub-footer` after the directory. Both use the 728×90 → 320×50 ladder, and the upper banner is verified inside the first viewport at 360px, 412px, and 1440px.
- Guide detail pages place `guides-detail-mid-editorial` after a finished section, plus `guides-detail-late-editorial` only when at least two sections separate it from the mid banner. No ad is inserted before the first section or after the last one.
- `/articles/` renders `articles-hub-top` directly after the hero header and before the browse sections.
- Article detail pages author their prose as one HTML blob, so `src/lib/articleAdSlots.ts` inserts deterministic, height-reserved placeholders (`.article-ad-anchor`) at one or two top-level `<h2>` boundaries, skipping nested headings inside callouts, checklists, and the closing CTA/related panels. `ArticleAdPortals` mounts the real `AdSlot` into those anchors after hydration; the reserved height is in the server-rendered markup, so the creative never shifts the reading column. Slots are `articles-detail-inline` and `articles-detail-late-inline` (728×90 → 468×60 → 320×50).
- Article and Guide print CSS removes the anchors along with every ad slot, so a printed article has no blank reserved block.

## Quiet Setup library

- `/setup/` renders `setup-hub-top` directly after the hero header and before the browse sections (728×90 → 320×50).
- Each of the 210 `/setup/<slug>/` guides keeps a single `setup-detail-inline` banner (728×90 → 468×60 → 320×50). `src/lib/articleAdSlots.ts` treats `.setup-prose` exactly like `.article-prose`, so the anchor lands at a top-level `<h2>` boundary inside the reading column: never in the hero, the affiliate disclosure, a FAQ panel, the paid-link block, or the related-links nav.
- `ArticleAdPortals` mounts the creative into the reserved anchor after hydration, so the prerendered HTML already contains the reserved height and the reading column stays CLS-free.
- Print CSS hides the anchor with every other slot, so printed Setup guides have no blank reserved block.

## Gameplay banner and full-screen

### Placement

`arcade-gameplay-leaderboard` is the **only** banner on `/arcade/<slug>/`. It
renders directly below the playable stage and above the game guide. The retired
`arcade-detail-companion` slot used to render a second, identically sized
leaderboard directly beneath it, so a game page showed the same creative twice
in a row; it is removed.

Spacing is one measured gap: the layout grid adds 24px and the slot's own
24px non-ad margin brings the banner 48px below the stage.

- The `<aside>` itself is never `position: fixed` or `sticky` during page
  reading, so it can never track the viewport over a board or under a thumb.
  Its only pinned state is the expanded-stage strip (below), which is a
  dedicated non-play region.
- It carries a dedicated class, `.ad-slot--arcade-gameplay-leaderboard`, with a
  24px non-ad tap buffer (`margin-block: 24px 0`) outside the slot border, so
  the frame is visually and physically separated from the last game control.
- The ad iframe is `tabIndex={-1}`: it can be clicked but never receives
  keyboard focus, so a player's arrow or letter keys can't be routed into a
  creative.

### Exclusions (all enforced by `npm run test:ads-placement`)

| Surface | Gameplay banner |
| --- | --- |
| `/arcade/<slug>/` (28 routes) | present |
| `/arcade/`, `/arcade/categories/<slug>/` | absent |
| `/experiences/*` incl. Barn Road Chronicles | absent |
| `/tools/<slug>/` | absent |
| `/tools/<slug>/embed/` | absent (the embed template returns before any `<AdSlot>`) |
| `@media print` | absent — the host stylesheet hides `.ad-slot`, `[data-ad-slot]` and the arcade stage chrome |

### Arcade full screen

Standard arcade games use `ArcadeGameStage` and `useGameFullscreen`. The
shared bar has one **Full screen** toggle. It expands the stage with CSS, not
native browser Fullscreen, so the sibling inline banner is never hidden by the
browser's fullscreen subtree.

| Situation | Behaviour |
| --- | --- |
| Full screen | The viewport-fill stage (`data-game-fullscreen="fallback"`) reserves the bottom `.arcade-inline-banner-strip` outside the play surface. The banner `<aside>` remains static inside the strip. Page scroll is locked. |
| Inactive slot or no fitting unit | The strip collapses and the stage takes the full viewport; no empty ad space is forced. |
| Exit | **Exit full screen** or `Escape` restores the page layout and scrolling. Unmounting the stage also releases the scroll lock. |

This applies only to arcade routes, not experiences or standalone HTML games.

## Do not ship these

- An Adsterra script, `atOptions` object, or `bauval.org` URL in the main
  document instead of an iframe `srcdoc`.
- An ad frame with `allow-top-navigation` or any script that redirects the top
  document.
- A popunder, social bar, in-page push, or interstitial unit.
- An AdSense/H5 host, publisher ID, or SDK while those networks stay off.
- An ad unit the network has not approved. Only units with status **Active** in
  the Adsterra dashboard may be rendered.
