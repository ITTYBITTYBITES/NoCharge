# Deployment freshness and blank-screen recovery

## Findings (confirmed in repository)

- This is Vite + React with 801 prerendered indexable URLs, not Astro. Hashed bundles live under `/assets/`, not `/_astro/`.
- `vite.config.ts` empties `dist` on build. GitHub Pages deployments replace the site, so an older cached document or already-open tab can reference bundles removed by the next release. Previous bundles were not retained.
- `src/main.tsx` previously caught initial locale/page-chunk loading failures by calling `createRoot(...).render(...)` against the readable prerender. That can discard working static content and then hit the same unavailable chunk again.
- There was no early entry-script/stylesheet or lazy-import recovery handler.
- No registered service worker, Workbox/PWA config, or `sw.js` exists in this repository. No worker/cache deletion or new service worker is added.
- Theme/locale bootstrap changes data attributes; it does not hide the body while waiting for hydration. No page-wide visibility gate was found.
- GitHub Pages cannot apply a repository `_headers` file. The current Cloudflare security-header Worker/rules are owner-managed outside this repository. No Cloudflare account/cache rule configuration was available for inspection here. Stale edge HTML is a plausible contributor, not an observed/proven live header configuration. The exact historical phone request that went blank was not captured.

## Implemented

1. An early **inlined classic-script** guard precedes the hashed entry module. It handles Vite preload failures, failed same-origin hashed entry JS/CSS resources, dynamic-import errors and rejected imports. It needs no working bundle to execute.
2. One cache-busting navigation per tab per **30 seconds**, guarded by a dedicated sessionStorage timestamp and an in-page latch. It retains all other query parameters and the fragment, including sync payloads. No progression/sync/localStorage key is read, removed or changed. Offline or blocked sessionStorage means visible manual retry, not automatic repeated reloads. Persistent failure after recovery shows an accessible notice instead of a blank page. Ordinary application errors do not trigger it.
3. Bootstrap failure retains readable prerendered HTML rather than replacing it with a second doomed React mount. Non-prerender fallbacks display a plain-text retry surface.
4. Small inline paint defaults leave static text legible even if the hashed stylesheet fails. No JS-controlled visibility gate is introduced.
5. The main deployment retains the preceding successful main release's content-hashed assets. Only current assets are snapshotted for the next release, preventing unbounded historical accumulation. The `current-release-assets` snapshot is published only after a successful Pages deployment, and lookup requires a successful `deploy` job on `main`; scheduled and fast manual runs cannot provide or select the snapshot. Temporary downloaded assets are removed after retention. Current files win; HTML is never copied from an old build. The first rollout or an expired/missing snapshot falls back to the recovery guard. Snapshot retention is 14 days; this cannot support every indefinitely old/offline tab.
6. `infra/cloudflare/cache-policy.mjs` is a **tested integration reference**, not a deployed Worker. It sets HTML to `no-cache, must-revalidate`, CDN HTML to `no-store`, and successful hashed JS/CSS assets to `public, max-age=31536000, immutable`. Missing/error asset responses are never immutable. Existing security/embed headers are preserved.

## Required owner-managed Cloudflare actions — NOT APPLIED BY THIS PR

Keep the existing security/embed Worker. Integrate `deploymentCacheHeaders` into its response processing if desired; do not replace its CSP/framing logic. The reference alone does not change live traffic.

- Add a higher-priority Cache Rule to **bypass edge cache for HTML/navigation** (extensionless paths, trailing-slash routes, `/index.html`, other `.html` routes and recovery `__nc_refresh` requests). Remove conflicting Cache Everything / ignore-origin-cache-control overrides on these routes. Merely changing response headers on an already-cached response is not sufficient.
- Browser HTML: `Cache-Control: no-cache, must-revalidate`. CDN HTML: bypass/no-store. Keep ETag/Last-Modified validators.
- Successful content-hashed `/assets/<name>-<hash>.js` and `.css`: `public, max-age=31536000, immutable`. Do not apply immutable caching to unhashed files, HTML error responses or missing assets. Do not cache asset 404s as HTML fallbacks.
- Purge existing cached HTML **once when introducing these rules**. Subsequent deploys should not depend on manual purges with HTML caching bypassed. Never purge all old hashed assets as a deployment step.
- Verify actual response headers and `CF-Cache-Status` for `/`, `/arcade/`, an Experience, a hashed JS/CSS file, a missing asset and a cache-busting navigation. A repeat HTML visit must validate/fetch current HTML instead of serving a stale cached HIT.
- Do not add a new service worker or alter progression storage to fix HTTP caching.

The code cannot promise that a browser will always receive fresh bytes if external edge rules ignore cache controls, the device is offline, storage is blocked, or a returning visitor has HTML cached from before this guard existed. The guard, retained assets and visible static fallback mitigate failures; the owner-managed cache changes complete the freshness policy.

## Verification

- `npm run build` passed after the inline guard/bootstrap change.
- `scripts/deployment-freshness-test.mjs` checks built inline placement, prerender, cache-policy response headers, error assets, retained-asset copying and no save-storage mutations. Included in `test:content`.
- `scripts/playwright-deployment-recovery-test.mjs` simulates blocked entry JS and CSS, disabled JS, delayed modules, blocked sessionStorage, repeated old JS/CSS failures, Vite preload failures and rejected dynamic imports. It checks static paint, exactly one reload, visible retry after repeated failure, preserved URL/hash/localStorage, and no reload for unrelated errors. Included in full core CI.
- The normal production content suite and remote release matrix remain required before merge. No disabled Google H5 Games Ads hook, progression rule, sync schema or account/backend behavior is changed.
