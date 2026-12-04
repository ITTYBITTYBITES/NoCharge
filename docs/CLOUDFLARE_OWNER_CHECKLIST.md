# Cloudflare owner checklist

Repository code cannot apply Cloudflare dashboard settings. Every item below is an **owner action** and remains unconfirmed until the owner records evidence. Do not put account IDs, tokens, API keys, or private DNS verification values in this repository.

## Before changing traffic or headers

- [ ] In **DNS**, confirm website records used by `nocharge.net` and `www` are proxied where appropriate (orange cloud).
- [ ] Identify mail routing records first. Preserve MX records and mail-related TXT/CNAME records exactly; do not proxy records that the email provider requires to remain DNS-only.
- [ ] In **Web Analytics** and any performance/observability injection setting, disable Cloudflare Web Analytics/RUM script injection. Confirm page source and the Network panel contain no unexpected Beacon/RUM script.

## Baseline response headers

- [ ] Add `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, the documented `Permissions-Policy`, `X-Frame-Options: DENY`, and `Cross-Origin-Opener-Policy: same-origin` through a response-header rule.
- [ ] Copy the current edge CSP from [`SECURITY.md`](../SECURITY.md). It must cover both integrations: GA4 (`https://www.googletagmanager.com`, `https://*.google-analytics.com`, `https://*.analytics.google.com`) and Adsterra (`https://bauval.org`, `https://*.bauval.org`, plus `https://*.adsterra.com` / `https://*.highperformanceformat.com` for creative subframes and assets). AdSense/DoubleClick hosts stay omitted while AdSense is disabled.
- [ ] Keep Adsterra hosts scoped to `script-src`, `connect-src`, `img-src`, and `frame-src` only. Do not add any directive or response header that would allow an ad frame to navigate the top-level document; the in-page sandbox omits `allow-top-navigation` on purpose and the edge policy must not reintroduce it.
- [ ] Apply that policy as **Content-Security-Policy-Report-Only** first. Collect and review reports; do not weaken directives broadly to silence one request.
- [ ] Test games, each Adsterra banner without clicking it, the YouTube click-to-load trailer, and analytics both denied and allowed. Confirm gameplay, fonts, artwork, audio, and full screen still work, and confirm a sandboxed banner cannot change or replace the top-level page.
- [ ] Enforce `Content-Security-Policy` only after the report-only review has no unexplained required-resource blocks.
- [ ] Do **not** enable Cross-Origin-Embedder-Policy (COEP): third-party advertising and consent frames are not designed for that isolation requirement.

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
