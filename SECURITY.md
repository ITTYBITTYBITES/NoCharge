# Security policy

## Reporting a vulnerability

Please email **hello@nocharge.net** with a description, reproduction steps, and affected URL. Do not include player data or run destructive tests against the production site.

## V2 browser-resource baseline

The V2 source and generated output were audited for external scripts, frames, network APIs, images, fonts, and stylesheets:

- **Google Analytics 4 (GA4, `G-GYQ8TEM6DS`):** Consent-gated via `nocharge:consent` (strict opt-in default for EEA/UK/CH or unavailable timezone; auto-accepted for non-EEA/UK/CH with one-click footer opt-out and 180-day opt-out window). When active, it dynamically loads `https://www.googletagmanager.com/gtag/js?id=G-GYQ8TEM6DS` and sends measurement beacons to `https://*.google-analytics.com` / `https://*.analytics.google.com` with advertising signals denied (`ad_storage`, `ad_user_data`, `ad_personalization`). Analytics is decoupled from ad slots; it works whether or not an ad blocker hides a banner.
- **Adsterra display banners (`728×90`, `300×250`, `320×50`):** Three approved units are delivered from `https://bauval.org` (unit script path `/22/<key>`). No `atOptions` object or delivery script is ever written into the host document. Each banner is rendered inside an isolated `<iframe>` whose `srcdoc` document contains the exact `atOptions` object (`'format': 'iframe'`, matching `'width'`/`'height'`) and `<script data-cfasync="false" src="https://bauval.org/22/<key>"></script>`. The frame carries `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"`, `loading="lazy"`, and `referrerPolicy="no-referrer-when-downgrade"`.
- **Top-level navigation is denied to ads.** `allow-top-navigation` and `allow-top-navigation-by-user-activation` are deliberately absent from every ad frame, so an ad script cannot redirect `window.top.location` or hijack an iOS Safari tab. An ad click opens a new tab/window and leaves `nocharge.net` intact. No popunder, social bar, in-page push, or auto-interstitial unit is approved anywhere on the site.
- **YouTube click-to-load embeds:** `https://www.youtube-nocookie.com/embed/...` is loaded only after an explicit Play click; the app does not directly reference `www.youtube.com` or `i.ytimg.com` thumbnails.
- **AdSense / H5 Games Ads / CMP / affiliate runtime:** AdSense and H5 Games Ads placements and adapters remain inactive in V2 (`VITE_ADS_ENABLED=false`, `VITE_H5_ADS_ENABLED=false`) and are hard-locked in `src/integrations/advertising.ts`. Retired affiliate scripts remain absent, apart from the optional Amazon Associates links described on `/advertising/`.

The app has inline executable boot scripts and inline style attributes. `index.html` does **not** contain a CSP meta tag: the enforced policy is owned by the Cloudflare response headers. A strict edge CSP must allow the current inline scripts (prefer build-specific hashes) and inline styles, allow the GA4 and Adsterra hosts above when those features are active, and allow only the direct YouTube frame host on ordinary site pages.

## Response headers and hosting boundary

GitHub Pages does not provide configurable custom response headers through repository files. This repository does not contain or deploy the separate Cloudflare `nocharge-headers` Worker. Do not assume that CSP or other edge headers changed when this site repository is pushed. A live response check during release preparation showed that the current Cloudflare CSP should be verified for the YouTube frame host, the GA4 endpoints, and the Adsterra delivery/creative hosts.

The separately managed Worker should allow the following sources and preserve baseline headers. AdSense/DoubleClick hosts stay omitted while AdSense is disabled; Adsterra hosts are scoped to frames, scripts, connects, and creatives so a creative subframe can load, but nothing permits a top-level navigation:

```text
script-src: 'self' <inline-hashes-or-policy> https://www.googletagmanager.com https://bauval.org https://*.bauval.org
connect-src: 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://bauval.org https://*.bauval.org https://*.adsterra.com https://*.highperformanceformat.com
img-src: 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://bauval.org https://*.bauval.org https://*.adsterra.com https://*.highperformanceformat.com
frame-src: 'self' https://www.youtube-nocookie.com https://bauval.org https://*.bauval.org https://*.adsterra.com https://*.highperformanceformat.com
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

### Third-party tool embeds (owner action at the edge)

Published tools expose a dedicated, prerendered embed document at the exact route pattern **`/tools/<slug>/embed/`** (for example, `/tools/word-counter/embed/`). The regular canonical page remains `/tools/<slug>/`; `?embed=1` is not the supported embed mode. Embed documents render the interactive tool only, omit site chrome, documentation, consent UI, and every `<AdSlot>`, and show a bottom-right “Powered by NoCharge” link to the canonical tool page. The embed routes are `noindex` and canonicalize to their regular tool page.

The owner reports that the separately managed Cloudflare `nocharge-headers` Worker uses a more-specific exception for `/tools/<slug>/embed/`. The intended live configuration is:

- Remove/unset `X-Frame-Options` on matching embed responses only. Do not remove it from the ordinary `/tools/<slug>/` pages or any other path; those continue to send `X-Frame-Options: DENY`.
- In the effective `Content-Security-Policy` on matching embed responses, set `frame-ancestors https:` to allow HTTPS parent sites. Ensure no other simultaneously enforced CSP header carries a more restrictive `frame-ancestors` directive: multiple CSP policies are intersected, not overridden.
- Keep the existing script, style, connect, image, and frame directives needed by the app. `frame-ancestors` is a response-header directive and cannot be supplied by a CSP meta element.
- Keep the ordinary-page CSP and `X-Frame-Options: DENY` unchanged for all non-embed paths. Do not use a broad `/tools/*` exception.

Verify response headers from both an ordinary tool URL and an embed URL after deployment. Confirm the ordinary page still denies framing, the embed response has no X-Frame-Options header and has the intended `frame-ancestors`, and actual embeds from an approved external HTTPS test page load without any ad iframe or Adsterra request. This repository cannot change or deploy the separately managed Worker; changes to the exception must be applied by the Cloudflare owner. The live edge-header CI check verifies representative routes, but cannot prove all Cloudflare rules or replace an external embedding test.

The intended Permissions-Policy excludes `usb`. A CI response check on 2026-12-06 observed `camera=(), microphone=(), geolocation=(), payment=(), usb=()` on the live embed, the owner subsequently reports that `usb=()` was removed from the separately managed Worker. The live CI check verifies the correction. The remaining policy is separately managed and must be verified at the edge rather than inferred from repository code. Run `npm run test:edge-headers` to check representative production responses.

No Worker edit or deployment is included in this repository release. Verify the active edge policy and response headers independently before treating them as updated.
