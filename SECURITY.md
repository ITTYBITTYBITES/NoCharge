# Security policy

## Reporting a vulnerability

Please email **hello@nocharge.net** with a description, reproduction steps, and affected URL. Do not include player data or run destructive tests against the production site.

## V2 browser-resource baseline

The V2 source and generated output were audited for external scripts, frames, network APIs, images, fonts, and stylesheets:

- **Google Analytics 4 (GA4, `G-GYQ8TEM6DS`):** Consent-gated via `nocharge:consent` (strict opt-in default for EEA/UK/CH or unavailable timezone; auto-accepted for non-EEA/UK/CH with one-click footer opt-out and 180-day opt-out window). When active, it dynamically loads `https://www.googletagmanager.com/gtag/js?id=G-GYQ8TEM6DS` and sends measurement beacons to `https://*.google-analytics.com` / `https://*.analytics.google.com` with advertising signals denied (`ad_storage`, `ad_user_data`, `ad_personalization`).
- **YouTube click-to-load embeds:** `https://www.youtube-nocookie.com/embed/...` is loaded only after an explicit Play click; the app does not directly reference `www.youtube.com` or `i.ytimg.com` thumbnails.
- **Advertising / CMP / affiliate runtime:** AdSense, H5 Games Ads, and retired affiliate scripts remain inactive in V2 (`VITE_ADS_ENABLED=false`, `VITE_H5_ADS_ENABLED=false`). Outbound links are navigations, not embedded resource loads.

The app has inline executable boot scripts and inline style attributes. Any strict CSP must allow the current inline scripts (prefer build-specific hashes) and inline styles, allow GA4 hosts above when analytics is active, and allow only the direct YouTube frame host. Recompute script hashes if the generated inline blocks change.

## Response headers and hosting boundary

GitHub Pages does not provide configurable custom response headers through repository files. This repository does not contain or deploy the separate Cloudflare `nocharge-headers` Worker. Do not assume that CSP or other edge headers changed when this site repository is pushed. A live response check during release preparation showed that the current Cloudflare CSP should be verified for both the YouTube frame host and GA4 endpoints.

The separately managed Worker should allow the following sources and preserve baseline headers (while keeping AdSense/DoubleClick hosts omitted while ads are disabled):

```text
script-src: 'self' <inline-hashes-or-policy> https://www.googletagmanager.com
connect-src: 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com
img-src: 'self' data: https://www.googletagmanager.com https://*.google-analytics.com
frame-src: 'self' https://www.youtube-nocookie.com
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

No Worker edit or deployment is included in this repository release. Verify the active edge policy and response headers independently before treating them as updated.
