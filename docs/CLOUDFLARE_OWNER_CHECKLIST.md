# Cloudflare owner checklist

Repository code cannot apply Cloudflare dashboard settings. Every item below is an **owner action** and remains unconfirmed until the owner records evidence. Do not put account IDs, tokens, API keys, or private DNS verification values in this repository.

## Before changing traffic or headers

- [ ] In **DNS**, confirm website records used by `nocharge.net` and `www` are proxied where appropriate (orange cloud).
- [ ] Identify mail routing records first. Preserve MX records and mail-related TXT/CNAME records exactly; do not proxy records that the email provider requires to remain DNS-only.
- [ ] In **Web Analytics** and any performance/observability injection setting, disable Cloudflare Web Analytics/RUM script injection. Confirm page source and the Network panel contain no unexpected Beacon/RUM script.

## Baseline response headers

- [ ] Add `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, the documented `Permissions-Policy`, `X-Frame-Options: DENY`, and `Cross-Origin-Opener-Policy: same-origin` through a response-header rule. The embed-only exception below must take precedence over the baseline X-Frame-Options rule.
- [ ] Copy the current edge CSP from [`SECURITY.md`](../SECURITY.md). It must cover both integrations: GA4 (`https://www.googletagmanager.com`, `https://*.google-analytics.com`, `https://*.analytics.google.com`) and Adsterra (`https://bauval.org`, `https://*.bauval.org`, plus `https://*.adsterra.com` / `https://*.highperformanceformat.com` for creative subframes and assets). AdSense/DoubleClick hosts stay omitted while AdSense is disabled.
- [ ] Keep Adsterra hosts scoped to `script-src`, `connect-src`, `img-src`, and `frame-src` only. Do not add any directive or response header that would allow an ad frame to navigate the top-level document; the in-page sandbox omits `allow-top-navigation` on purpose and the edge policy must not reintroduce it.
- [ ] Apply that policy as **Content-Security-Policy-Report-Only** first. Collect and review reports; do not weaken directives broadly to silence one request.
- [ ] Test games, each Adsterra banner without clicking it, the YouTube click-to-load trailer, and analytics both denied and allowed. Confirm gameplay, fonts, artwork, audio, and full screen still work, and confirm a sandboxed banner cannot change or replace the top-level page.
- [ ] Enforce `Content-Security-Policy` only after the report-only review has no unexplained required-resource blocks.
- [ ] Do **not** enable Cross-Origin-Embedder-Policy (COEP): third-party advertising and consent frames are not designed for that isolation requirement.

## Third-party tool iframe exception (required owner action)

- [ ] Add a narrowly scoped, higher-priority response-header rule matching **`/tools/*/embed/`** (one published tool slug segment followed by `/embed/`; for example `/tools/word-counter/embed/`). The supported public path is `/tools/<slug>/embed/`; `?embed=1` is not used.
- [ ] On this embed path only, remove/unset `X-Frame-Options`. Keep `X-Frame-Options: DENY` on `/tools/<slug>/` and every other non-embed response.
- [ ] On this embed path only, ensure the effective enforced `Content-Security-Policy` includes **`frame-ancestors https:`** to permit HTTPS parent sites. Preserve the rest of the working app CSP directives.
- [ ] Check every simultaneously applied/enforced CSP header or rule: CSP policies combine restrictively, so a second policy with `frame-ancestors 'self'` or `'none'` still prevents external framing. `frame-ancestors` must be delivered as a response header; a meta CSP cannot implement this exception.
- [ ] Do not widen the exception to `/tools/*`, site-wide paths, or ordinary detail pages. Use Cloudflare rule precedence that reliably applies the embed exception after/before the global rule as appropriate.
- [ ] Verify response headers on an ordinary `/tools/<slug>/` page and its `/tools/<slug>/embed/` counterpart after deployment. The ordinary page must retain DENY; the embed route must omit X-Frame-Options and report the chosen effective `frame-ancestors` directive.
- [ ] Load an embed from an external HTTPS test page on desktop and mobile. Confirm the tool works, “Powered by NoCharge” links to its canonical page, site chrome/documentation/consent UI are absent, and no Adsterra request or ad iframe occurs. The CI live-response check covers representative paths, but cannot deploy the Worker or replace this external embedding test; record the live response evidence here.

- [ ] Confirm the deployed `Permissions-Policy` contains no `usb` directive. A CI check on 2026-12-06 observed `camera=(), microphone=(), geolocation=(), payment=(), usb=()`; the owner subsequently reported removing `usb=()` from the Worker. Run `npm run test:edge-headers` against the live edge; the full policy remains managed outside this repository.

## HSTS safety

- [ ] Begin with a conservative HSTS `max-age` only after HTTPS and redirects are stable.
- [ ] Delay `includeSubDomains` until every present and future subdomain, including mail-related web endpoints, is confirmed HTTPS-safe.
- [ ] Delay preload until the owner understands the long-lived browser-list commitment and all preload requirements are continuously met. Do not submit merely because an example header contains `preload`.

## Deployment verification

- [ ] After a deployment, use **Caching → Configuration → Purge Cache**. Prefer purging only changed URLs; use purge-everything only when a broad stale deployment requires it.
- [ ] Open `https://nocharge.net/ads.txt` directly and confirm the one expected public line remains reachable as plain text.
- [ ] Open `https://nocharge.net/llms.txt` and `https://nocharge.net/llms-full.txt` and confirm they return HTTP 200 plain text.
- [ ] In browser developer tools, inspect the main document under **Network → Headers**. Confirm the CSP and baseline response headers are response headers, not only the repository’s meta CSP.
- [ ] Check Console and Network while testing an Adsterra banner, the YouTube click-to-load trailer, analytics consent transitions, all four games, platform articles, and collections. Do not click live advertisements.
- [ ] In the DevTools Elements panel, confirm each ad `<iframe>` shows the sandbox value `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox` and that no ad frame is granted top-level navigation.
- [ ] Recheck DNS and mail delivery after any DNS edit.

Record the date, tester, affected Cloudflare rule names, and non-sensitive evidence in an owner-controlled change record. This checklist does not claim any dashboard setting has been applied.

## Exact legacy redirects (December 2026 foundation pass)

- [ ] Import the exact `301` mappings from [`public/_redirects`](../public/_redirects) into the production edge redirect configuration. The current workflow deploys **GitHub Pages**, which does **not** read or execute `_redirects` rules; the file is copied into the static output but is inert for GitHub Pages routing. Compatible static hosts such as Cloudflare Pages may consume it. Because the current deployment is GitHub Pages, the file is only the reviewable import list unless a separate edge configuration is applied. This repository change does not apply dashboard/Worker rules, and the repository contains no evidence that these rules are already live; record owner-controlled evidence after import and verification.
- [ ] Include both slash and non-slash source variants, preserve incoming query parameters, and send directly to the absolute `https://nocharge.net/.../` destination. The list covers 59 previously approved exact migrations and the two bracket aliases (122 rules with slash variants). Do not add catch-all redirects from missing content to a hub.
- [ ] Verify `curl -I 'https://nocharge.net/guides/last-token/?source=redirect-check'` returns **301** with `Location: https://nocharge.net/arcade/last-token/?source=redirect-check`, then confirm the destination is 200 with its self-canonical. Repeat for `/games/four-in-a-row/` and both bracket aliases. Browser navigation/HTML scripts alone are not proof of an HTTP redirect.
- [ ] Keep HTTPS and preferred-host normalization at the edge. HTML canonicals use `https://nocharge.net` with trailing slashes; verify HTTP/www normalization separately, without introducing a loop or modifying mail records.

Historical fixture ledgers remain historical approval snapshots, not production deployment evidence. `node scripts/foundations-test.mjs` checks the current static redirect list against built canonical replacements and checks sitemap/metadata/discovery invariants.

## Deployment freshness (blank-screen prevention)

- [ ] Apply and verify the HTML-bypass / browser-revalidation / immutable-hashed-assets policy in [DEPLOYMENT-FRESHNESS.md](DEPLOYMENT-FRESHNESS.md). The tested cache-header integration reference is not deployed by GitHub Pages; existing Cloudflare Cache Rules must also stop serving stale HTML. Purge old HTML once when introducing the policy, then verify repeat navigation and recovery-query behavior. Preserve all existing CSP and embed exceptions.
