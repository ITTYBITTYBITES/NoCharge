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

One slot is three-tier. `arcade-gameplay-leaderboard` declares `wideUnit`,
`mediumUnit` **and** an optional `narrowUnit`; `resolveAdsterraUnit()` walks all
three by measured width:

| Container width (after the slot's 32px padding) | Unit selected |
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
  1440px and 390px in Light and Dark with `scripts/adsterra-route-stub.mjs`
  stubbing `bauval.org` and the creative hosts, asserts every frame's sandbox,
  refuses a hostile top-navigation attempt, and keeps game/tool geometry clear.
- Free play is unchanged: H5 rewarded video stays inactive, and no ad frame is
  mounted inside a playable game surface.

## Printable directories, sheets, and guides

- `/printables/` uses `printables-hub-footer` and every `/printables/categories/<slug>/` route uses `printables-category-footer`, each placed after its directory content.
- Printable detail routes use `printables-detail-header` between the page intro and print controls. It selects the existing 728×90 leaderboard, 468×60 banner, or 320×50 mobile leaderboard according to container width.
- `printables-detail-below-sheet` is outside the sheet, after the paper surface and before related content. It uses the existing 728×90 leaderboard at wide sizes and the approved 300×250 rectangle when the leaderboard no longer fits; narrow containers remain uncropped and empty.
- The two printable-support guides keep the same `guides-detail-mid-editorial` section-boundary placement used by every other Guide detail. No ad is placed inside a printable sheet.
- On every printable and Guide route, print CSS sets ad slots to `display:none` and resets their minimum height, height, margins, padding, and border. Letter and A4 output therefore has no ad creative and no reserved blank gap, including when an answer key is requested. Browser/PDF regression coverage lives in `scripts/playwright-printables-test.mjs` and the static route matrix in `scripts/ad-placement-test.mjs`.
- These placements reuse only the four existing verified keys in `ADSTERRA_UNITS`; the 468×60 record remains `05341facdbdd1fd01334371a4430eb5b`.

## Gameplay banner and full-screen

### Placement

`arcade-gameplay-leaderboard` renders on `/arcade/<slug>/` **only**, directly
below the playable stage and above the game guide, and keeps
`arcade-detail-companion` below it.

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

### Full-screen and the expanded stage

Standard arcade games use the shared `ArcadeGameStage` wrapper
(`src/modules/arcade/ArcadeGameStage.tsx`) plus `useGameFullscreen`
(`src/modules/arcade/GameFullscreen.tsx`). The wrapper — never the page and
never the ad column — is the fullscreen target. The stage chrome carries two
compact controls: **Expand** (the expanded/theater stage) and **Full screen**
(native Fullscreen).

| Situation | Behaviour |
| --- | --- |
| Expanded stage (**Expand**) | CSS viewport-fill stage (`data-game-fullscreen="fallback"`) minus a reserved bottom strip (`.arcade-inline-banner-strip`, `--arcade-expanded-strip-h`) that pins the on-page inline banner below the play surface. The banner `<aside>` stays `position: static` inside the strip. The strip collapses (and the stage takes the full viewport) when the slot is inactive or no unit fits. Page scroll is locked; the stage ends exactly at the strip's top edge — zero overlap with play or input targets. |
| Native Fullscreen (**Full screen**) | `requestFullscreen()` on the stage element. The banner is a **sibling** of that element and is therefore not painted — while native fullscreen is active the banner is intentionally not visible. It is never rendered *inside* the stage, so it can neither clip a board nor sit under a thumb. |
| Native Fullscreen refused (iOS Safari, restricted webviews) | Falls back to the expanded stage above, so the inline banner stays visible even where native fullscreen does not exist. |
| Exit | The matching toggle button, `Escape`, or the browser's own fullscreen control. `fullscreenchange` keeps the buttons' `aria-pressed` in step, and the scroll position and layout are restored without a jump. |

## Do not ship these

- An Adsterra script, `atOptions` object, or `bauval.org` URL in the main
  document instead of an iframe `srcdoc`.
- An ad frame with `allow-top-navigation` or any script that redirects the top
  document.
- A popunder, social bar, in-page push, or interstitial unit.
- An AdSense/H5 host, publisher ID, or SDK while those networks stay off.
- An ad unit the network has not approved. Only units with status **Active** in
  the Adsterra dashboard may be rendered.
