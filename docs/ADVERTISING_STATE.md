# Advertising state

**Status: Adsterra display banners are live; AdSense and H5 Games Ads stay off.**

Three Adsterra standard display units are wired into the existing reserved ad
slots. Every banner renders inside an isolated `<iframe>` that cannot navigate
the top-level page.

| Network | State | Where |
| --- | --- | --- |
| Adsterra display (`728×90`, `300×250`, `320×50`) | **active** | `src/integrations/advertising.ts`, `src/components/AdSlot.tsx` |
| Google AdSense | off (hard-locked) | `src/integrations/advertising.ts` (`adsense.enabled: false`) |
| Google H5 Games Ads | off (hard-locked seam) | `src/integrations/advertising.ts` (`h5GamesAdsAdapter`) |

## Adsterra units

| Size | Key | Script |
| --- | --- | --- |
| 728×90 leaderboard | `a199226578c2c0b962341e6036074857` | `https://bauval.org/22/a199226578c2c0b962341e6036074857` |
| 300×250 medium rectangle | `bbf27229842bc99d26b859e45478df34` | `https://bauval.org/22/bbf27229842bc99d26b859e45478df34` |
| 320×50 mobile leaderboard | `40e152263863504f784358cd6dba0c2b` | `https://bauval.org/22/40e152263863504f784358cd6dba0c2b` |

Each slot measures its own container after hydration and mounts the largest
approved unit that fits: the 728×90 leaderboard when the container is at least
728px wide, otherwise the 300×250 rectangle in editorial columns or the 320×50
mobile leaderboard in full-width mobile zones. A container narrower than every
approved unit stays empty instead of cropping a creative.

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

## Do not ship these

- An Adsterra script, `atOptions` object, or `bauval.org` URL in the main
  document instead of an iframe `srcdoc`.
- An ad frame with `allow-top-navigation` or any script that redirects the top
  document.
- A popunder, social bar, in-page push, or interstitial unit.
- An AdSense/H5 host, publisher ID, or SDK while those networks stay off.
- An ad unit the network has not approved. Only units with status **Active** in
  the Adsterra dashboard may be rendered.
