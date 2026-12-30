# NoCharge (`nocharge.net`) — GEO & Entity SEO Audit

**Reconciled:** 2026-12-19

**Scope:** Repository-backed route inventory, structured data, internal links, sitemap, and AI-crawler reference files. This is a source audit, not a live DNS, edge-configuration, social-profile, or search-engine verification.

## 1. Current inventory

| Measure | Current count | Source / interpretation |
| --- | ---: | --- |
| Published registry detail routes | **458** | 32 Arcade, 7 App Experiences, 23 Tools, 15 Guides, and 381 Printables. Articles and Quiet Setup are separate catalogs. |
| Arcade games with card previews | **32** | Each published Arcade card uses a decorative, inline SVG preview in a fixed 16:9 box; the preview does not load a remote image. |
| Published Tools with icons | **23** | Every published Tool has an approved `assetIconId` resolved through the asset registry. |
| Prerendered pages | **835** | Current base route prerender inventory, including noindex and alias pages. |
| Base canonical sitemap URLs | **809** | Unlocalized indexable routes. |
| Localized canonical sitemap URLs | **49** | Seven paths for each of seven non-English interface locales. |
| Canonical sitemap URLs | **858** | 809 base URLs + 49 localized URLs. |

The published Experience routes are:

- Three locally hosted interactive experiences: Barn Road Chronicles: Act 1, Shattered Foil, and Yearglass Sanctuary.
- Two Android game showcases: Coo's Joint: Coffee Idle and The 2-Second Witness.
- Two editorial product overviews: ProfiVue and RideSide.

`src/content/registry.ts`, `src/site.ts`, `src/i18n/config.ts`, and the build/prerender scripts are the implementation sources for these counts. `scripts/fixtures/content-audit/redirect-plan.json` records the current inventory snapshot. The existing route/count assertions are intentionally not changed by this documentation update.

## 2. Structured data and entity boundaries

### NoCharge Organization and WebSite

The homepage emits `Organization` and `WebSite` nodes in a JSON-LD `@graph`, with the site connected to its publisher through the Organization `@id`. Both nodes now list the verified NoCharge Facebook Page URL, `https://www.facebook.com/nochargenet/`, in `sameAs`. `SiteFooter` renders one accessible link to that Page; the route guard excludes it from `/experiences/` and all descendants. Keep social-profile links out of `SiteHeader`. The Facebook URL recorded for the Coo's Joint experience belongs to that separately described experience, not to NoCharge's Organization or WebSite entity.

### Experience directory and detail pages

- `/experiences/` is a `CollectionPage` whose `ItemList` is built from the complete published Experience registry. The directory and homepage render all seven Experience entries; older audit notes saying that only five exist or that only one is linked from the homepage are obsolete.
- Each Experience detail page has a canonical NoCharge route and generated page/application/FAQ structured data. The application type and external links are based on that record's presentation and explicitly supplied metadata.
- Experience-level external links and `sameAs` values describe the relevant product or publisher record. They must not be copied into NoCharge's Organization/WebSite identity without separate verification.

### Arcade and Tools presentation

`ArcadeGamePreview` draws card art as inline SVG from a slug-to-motif map. These are decorative catalog previews, not screenshots or evidence of gameplay state. The fixed 16:9 preview box reserves space, and the tests verify no image/network request or preview motion. Published Tool cards and detail headings use the 23 approved asset-registry icons; Arcade games do not receive those Tool icons.

## 3. Routes, localization, and crawl signals

- `scripts/prerender.mjs` generates the sitemap from indexable canonical routes. Current totals are 809 base URLs and 49 localized variants, for 858 URLs overall.
- Eight LTR interface locales are supported: `en`, `es`, `zh-Hans`, `ko`, `pt-BR`, `hi`, `ru`, and `it`. Seven localized paths are available for each non-English locale: `/`, `/arcade/`, `/tools/`, `/about/`, `/advertising/`, `/privacy/`, and `/terms/`.
- Localized routes use their own canonical URL and reciprocal language alternates. Most body copy remains English; the locale-prefixed route is not a claim that the full article or catalog has been translated.
- `dist/llms.txt` is generated from the published registry by `scripts/prerender.mjs` (the single source of truth; there is no hand-maintained `public/llms.txt`). `public/llms-full.txt` is the maintained extended-reference base template that the generator expands with registry-derived inventory counts.

`public/_redirects` contains exact legacy path redirects, but the current production workflow publishes to **GitHub Pages**, which does **not** interpret this file. It is copied as a static asset and is inert for GitHub Pages routing. The rules are a reviewable import list for compatible static hosts or separately managed production-edge configuration. The repository does not deploy Cloudflare dashboard/Worker rules and contains no evidence that this list has been applied to the live edge; an owner must import and verify them. This file also does not establish whether any legacy app subdomain currently resolves or redirects: live DNS and separately managed edge behavior must be checked separately. Do not infer subdomain consolidation from the file's presence.

## 4. Social sharing and profile links

`src/components/ShareControl.tsx` is an active share widget. It offers the browser's native share UI where available and explicit-click links to Facebook sharing, X, Reddit, and optional Pinterest, plus copy-link support. These are share intents, not NoCharge-owned profile links; the component does not embed social feeds or load social SDKs.

The verified NoCharge Facebook Page URL, `https://www.facebook.com/nochargenet/`, is published in the homepage Organization/WebSite `sameAs` fields and the accessible footer link. No other NoCharge social-profile URL or `twitter:site` handle is published. The existing share widget is separate from owned-profile links, and no social links belong in the header.

## 5. Current documentation and follow-up

- `README.md`, the Registry facts article, this audit, the multi-language plan, the directory kit, and `public/llms-full.txt` use the reconciled counts above.
- `docs/SOCIAL_MEDIA_OWNER_CHECKLIST.md` distinguishes the current share widget from profile links and records the verified NoCharge Facebook Page URL.
- Confirm the Facebook Page remains under NoCharge control; if its canonical URL changes, update the Organization/WebSite data and footer in a reviewed change.
- Recheck live DNS, redirects, and third-party profile ownership separately; those states cannot be proved from the repository alone.
