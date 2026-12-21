# NoCharge V2

The React + Vite + TypeScript static site for nocharge.net. Production builds pre-render the public routes and generate a sitemap and GitHub Pages 404 page. Analytics is consent-gated (GA4), display banners are served by Adsterra inside strict sandboxed frames, and the site includes printable activity sheets designed for ad-free printing.

## Run locally

```sh
npm install
npm run dev
```

The development server binds to `0.0.0.0` for the workspace live preview. `npm run build` type-checks, generates the Quiet Setup feed, bundles the client, and statically renders the public routes. `npm test` runs the full project verification suites (static checks plus the Playwright browser suites).

### Windows one-click setup

Install Node.js 24 LTS once, extract the workspace, and double-click [`Start-NoCharge.bat`](./Start-NoCharge.bat). It installs packages on first use, starts the local server, and opens the site in your browser. See [WINDOWS-SETUP.md](./WINDOWS-SETUP.md) for the exact Windows download and troubleshooting steps.

## Routes

- `/` — Home
- `/arcade/` — Arcade hub; `/arcade/:slug/` and `/arcade/categories/:slug/` — gated game and game-category templates
- `/experiences/` — App Experiences (ITTYBITTYBITES products and in-browser experiences); `/experiences/:slug/` — gated experience template; `/experiences/coosjoint/theater/` — Coo's Joint animated theater
- `/tools/` — Tools; `/tools/:slug/` — gated tool template; `/tools/:slug/embed/` — ad-free embeddable variant (permitted to be framed by external sites)
- `/guides/` — Guides; `/guides/:slug/` — gated guide template
- `/printables/` — Printables hub; `/printables/categories/:slug/` — six category directories; `/printables/:slug/` — 381 printable sheet pages (Letter/A4 print CSS, ad-free in print)
- `/articles/` — editorial articles hub; `/articles/:slug/` — article detail
- `/setup/` — Quiet Setup hub; `/setup/:slug/` — Quiet Setup detail (`/setup/feed.xml` is the generated RSS feed)
- `/discover/` — Discover directory with filters
- `/search/` — Search page
- `/shop/` — hidden, `noindex` Shop route; no store destination is active
- `/shop/:brandSlug/` — gated individual brand/store landing page; only complete, published records are built
- `/about/` — About; `/contact/` — limited accessibility-barrier reporting details; `/advertising/` — advertising and affiliate disclosure
- `/privacy/`, `/terms/` — current website privacy policy and terms; `/privacy/:appSlug/`, `/terms/:appSlug/` — app-specific legal pages
- Legacy alias paths redirect to their canonical V2 routes (noindex stubs)
- `404.html` — GitHub Pages not-found page

All public pages have page-specific titles and descriptions, canonical/OG metadata, and robots directives. The homepage is indexable; empty destination/support pages and the 404 page are `noindex`. The generated sitemap lists 858 canonical URLs: 809 base URLs plus 49 localized URLs across seven routes in each of seven non-English interface locales. The homepage emits `Organization` and `WebSite` JSON-LD; NoCharge's Facebook Page URL remains pending verification and is not added to `sameAs`. Empty pages emit no content schema. `public/llms.txt` and `public/llms-full.txt` describe the site for AI/consumer crawlers.

## Static output and GitHub Pages

The production build writes `dist/index.html`, route-specific `dist/<route>/index.html` documents, `dist/404.html`, `dist/robots.txt`, a generated `dist/sitemap.xml`, and GitHub Pages’ `.nojekyll` marker. The route HTML contains server-rendered page content before client hydration; JavaScript is not required to see page copy or navigation.

`SITE_URL` in `src/site.ts` is set to `https://nocharge.net` for canonical URLs and the sitemap. Vite uses `/` by default, which is correct for a custom/root domain. For a GitHub Pages project path, set `VITE_BASE_PATH=/repository-name/` at build time; client routing and pre-rendered links use that base. GitHub Pages builds and deploys `dist/` from `main` (`.github/workflows/deploy.yml`); the custom domain is retained in `public/CNAME`. A scheduled workflow (`.github/workflows/production-uptime.yml`) probes the public endpoints every 15 minutes.

`public/_redirects` is copied into the static build output, but **GitHub Pages does not interpret its rules**, so it is inert for routing on the current deployment. Compatible static hosts such as Cloudflare Pages can consume this format. For GitHub Pages production, the list must be imported into separately managed edge redirect configuration and verified there; this repository does not apply or prove the state of Cloudflare dashboard/Worker rules. See the [Cloudflare owner checklist](docs/CLOUDFLARE_OWNER_CHECKLIST.md) before activating the redirects.

## Content templates and publishing gate

`src/templates/` contains the reusable templates: catalog detail pages (`DetailPageTemplate.tsx`), printable sheets (`PrintableSheetPage.tsx`), section landings, and experience showcases/mini-sites. Published Arcade, Experience, Tool, Guide, and Printable records are typed (`src/content/schemas.ts`) and publication-gated in `src/content/registry.ts`; only published, validated records produce public detail routes and sitemap entries. The current source inventory contains 458 published details—32 Arcade games, 7 Experiences, 23 Tools, 15 Guides, and 381 Printables—and 835 prerendered pages. All 32 Arcade games have decorative inline SVG card previews; all 23 Tools have approved registry-backed icons. Editorial articles and Quiet Setup guides live in `src/content/articles/` and `src/content/setup/` and are rendered as trusted content HTML. ITTYBITTYBITES external app websites use their separate product directory (`src/content/experienceProducts.ts`) and do not alter those content records.

## Printables

`/printables/` publishes 381 printable sheets across six categories (`art-design`, `learning-practice`, `planning-logs`, `puzzles-logic`, `tabletop-game-night`, `words-language`) plus five printable-support guides. The pipeline is zero-backend: pages print directly from the browser with Letter/A4 `@page` CSS and an optional answer-key page break. Print CSS hides every ad slot on printed output. Ad slots on printable routes reuse only the four approved Adsterra units (see `docs/ADVERTISING_STATE.md`).

## Shop and independent storefronts

`/shop/` is a central directory scaffold. `src/integrations/storefronts.ts` is the per-brand configuration point: each future entry has its own internal slug, Square Online destination URL, optional NoCharge subdomain alias, publication status, and SEO metadata. The registry is empty. Published brand landing pages are pre-rendered only when required metadata and real introductory copy are present. The `nochargeSubdomain` field is an architectural placeholder only; no domain or DNS is configured for the Shop registry. Experience records use canonical `/experiences/{slug}/` URLs; the repository does not verify live DNS or edge redirects for legacy app subdomains.

Square Online is expected to own products, inventory, cart, checkout, payments, and orders. NoCharge only prepares the outbound-link seam. Outbound clicks are typed in `src/integrations/analytics.ts`. Privacy and Terms scaffolds explicitly require finalized language about independently operated external storefronts before launch.

## ITTYBITTYBITES application directory

`/experiences/` publishes seven Experience detail pages: three locally hosted interactive experiences (Barn Road Chronicles: Act 1, Shattered Foil, and Yearglass Sanctuary), two Android game showcases, and two editorial product overviews; Coo's Joint Theater is a separate route. Its separate ITTYBITTYBITES product directory lives in `src/content/experienceProducts.ts` and groups four Android destinations under Games & Interactive Releases and Practical Utilities. Those publisher sites are optional HTTPS destinations—not Square Online storefronts—and are never added to `src/integrations/storefronts.ts`. The Shop route, storefront registry, and external-commerce boundary remain separate. BRC’s supplied Act I game assets live under `public/experiences/barn-road-chronicles/game/`; its itch.io listing is an optional outbound link, and no ad frame is placed inside the game's play area. The Coo's Joint experience documents its own verified Facebook page and the `cooze joint` / `coozejoint` spelling variants for entity consistency; this is not a NoCharge social profile (see `docs/GEO_ENTITY_SEO_AUDIT.md`). NoCharge's own Facebook Page URL remains pending owner verification.

## Integrations

- `src/integrations/analytics.ts` — consent-gated GA4 (`G-GYQ8TEM6DS`) with a registered, centrally gated adapter; active safe events for printable print/download, Arcade game starts/levels/endings, client-side tool runs, diagnostics, manual page views, and one `tool_embed_load` per embedded tool page. Typed experience, guide, and outbound event variants remain available but are not wired to call sites yet.
- `src/integrations/advertising.ts` — the four approved Adsterra display units (`728×90`, `468×60`, `300×250`, `320×50`), the sandboxed-frame document builder, and the still-dormant, hard-locked H5 Games Ads seam. AdSense is hard-locked off.
- `src/integrations/consent.ts` — the consent gate behind analytics.
- `src/search/index.ts` — search index and filter helper for `/search/`.

No Square connection, account system, backend, or database is active.

## Structure

```text
src/
  components/       shared navigation, brand, primitives, ad slot
  content/          publication-gated content registry, articles, setup guides, printables
  design-system/    brand tokens and visual identity primitives
  integrations/     analytics, advertising, consent, independent storefront config
  layouts/          shared site shell
  modules/          arcade game modules, tools, experience modules
  pages/            home, destination, supporting, legal, and 404 pages
  search/           search index and query helper
  seo/              client metadata synchronization
  templates/        reusable content-page templates and types
  styles.css        global resets, component patterns, and responsive layouts
assets/             asset library: source/optimized artwork and manifest.csv registry
scripts/
  dev.mjs                 timed Vite development-server startup
  prerender.mjs           static route HTML, sitemap, and 404 generation
  generate-setup-feed.mjs Quiet Setup RSS feed
  generate-favicons.mjs   favicon raster family from public/favicon.svg
  smoke-test.mjs          dependency-free build/output checks
  run-verification.mjs    ordered full verification suite (npm test)
```

## Documentation

Operational and policy docs live in [`docs/`](./docs/):

- [ARCHIVE_V1_NOTES.md](./docs/ARCHIVE_V1_NOTES.md) — concise historical archive of retired V1 docs and superseded audits
- [ADVERTISING_STATE.md](./docs/ADVERTISING_STATE.md) — Adsterra state, approved unit keys, sandbox contract, print-safe slots
- [IN_GAMEPLAY_ADSTERRA_AUDIT.md](./docs/IN_GAMEPLAY_ADSTERRA_AUDIT.md) — in-gameplay banner architecture and ad-size audit
- [GEO_ENTITY_SEO_AUDIT.md](./docs/GEO_ENTITY_SEO_AUDIT.md) — GEO and entity SEO audit for experiences and site signals
- [EDITORIAL_STANDARDS.md](./docs/EDITORIAL_STANDARDS.md) — voice, terminology, metadata, and publishing rules
- [QUIET_SETUP_EDITORIAL_POLICY.md](./docs/QUIET_SETUP_EDITORIAL_POLICY.md) — Quiet Setup editorial and affiliate policy
- [PASS_AND_PLAY.md](./docs/PASS_AND_PLAY.md) — Pass & Play design contract and roster
- [ART_DIRECTION.md](./docs/ART_DIRECTION.md) — palette, ratios, budgets, artwork accessibility
- [BRAND_GUIDE.md](./docs/BRAND_GUIDE.md) — identity, canonical files, approved descriptions, voice
- [SOUND_DESIGN.md](./docs/SOUND_DESIGN.md) — audio policy and the current audio surfaces
- [MOBILE_GAME_QA.md](./docs/MOBILE_GAME_QA.md) — manual mobile game QA
- [MANUAL_ACCESSIBILITY_CHECKLIST.md](./docs/MANUAL_ACCESSIBILITY_CHECKLIST.md) — manual accessibility owner checklist
- [LEGAL_REVIEW.md](./docs/LEGAL_REVIEW.md) — legal review checklist
- [AMAZON_ASSOCIATES_OWNER_CHECKLIST.md](./docs/AMAZON_ASSOCIATES_OWNER_CHECKLIST.md) — Amazon Associates owner checklist
- [CLOUDFLARE_OWNER_CHECKLIST.md](./docs/CLOUDFLARE_OWNER_CHECKLIST.md) — edge/CSP owner checklist
- [SOCIAL_MEDIA_OWNER_CHECKLIST.md](./docs/SOCIAL_MEDIA_OWNER_CHECKLIST.md) — social media owner checklist
- [MONITORING.md](./docs/MONITORING.md) — privacy-aware error reporting and monitoring
- [MULTI_LANGUAGE_PLAN.md](./docs/MULTI_LANGUAGE_PLAN.md) — localization audit and lightweight V2 multi-language plan
- [CI_UPTIME.md](./docs/CI_UPTIME.md) — production uptime workflow
- [tool-discovery-research.md](./docs/tool-discovery-research.md) — research notes behind tools/guides and llms.txt

Repository-wide policy: [SECURITY.md](./SECURITY.md). Windows setup: [WINDOWS-SETUP.md](./WINDOWS-SETUP.md).

## Performance and checks

The project uses React, React Router, Vite, and TypeScript without a component library or CSS framework.

- `npm run build` — type-check, feed generation, bundle, prerender
- `npm run test:content` — content registry, theater, ad placement, experience shop, edge headers, route timeouts
- `npm run test:assets` — asset registry and manifest checks
- `npm test` — the full ordered verification suite, including the Playwright browser suites (Chromium is the required gate)

Run `npm test` before deployment; CI runs the same suite on pull requests and the fast static subset on `main` pushes.
