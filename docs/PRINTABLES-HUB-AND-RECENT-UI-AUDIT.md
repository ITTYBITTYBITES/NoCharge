# Printables hub and recent UI consistency audit

## Implemented

- `/printables/` now has a short Letter/A4/browser-only introduction, immediately followed by **A Few Good Pages** (six direct sheet links, one per collection).
- Replaced the duplicated category/topic/filter/accordion stacks with one grouped, crawlable subject/purpose index. All 60 populated topics have static `/printables/topics/<slug>/` routes.
- Topic pages provide collection breadcrumbs, unique overview and actual sheet count, compact activity cards, consolidated readiness/answer-guide notes and related topics. Full directions, safety/prerequisite information and original sheet URLs remain on individual sheets.
- Preserved search, pagination, no-JavaScript sheet discovery, US Letter/A4, answer guides, browser PDF/print output and existing ad placements. Retained the legacy Pixel Sail sheet in the featured shelf even though it has no topic assignment.
- Topic SEO now uses real counts and singular/plural wording; CollectionPage/ItemList data includes breadcrumb schema. Sitemap: **801** indexable URLs (50 additional topic pages).

## Recent-route CSS findings and fixes

Reviewed Arcade, Daily, Trophies, Sync, App Experiences, Game Night Kit and Printables against the existing design system.

| Inconsistency | Resolution |
| --- | --- |
| Progress notice referenced undefined `--color-surface` / `--color-text`, falling back to light-only colors | Existing paper, ink, border and radius tokens |
| Daily panel/card corners and spacing differed from other recent surfaces | Shared `.surface-panel` treatment using responsive padding and `--radius-md` |
| Trophy filters all looked primary, with no selected visual state | Neutral category pills with explicit tokenized `aria-pressed` styling |
| Backup textareas/file inputs used browser-default presentation | Shared `.form-control` / `.form-field` styling, focus, inset surface and file selector treatment |
| Every sync action had equal primary emphasis | Create/preview/confirm remain primary; copy/download/cancel use secondary buttons |
| Daily/progress pages used handmade introductions | Shared PageIntro, consistent eyebrow/title/lead rhythm and wrapped local navigation |
| Global textarea overflow rule leaked beyond progression | Scoped to progression pages |
| Catalog cards/search/filter controls had one-off corner values | Shared radius tokens for cards and relevant form controls |
| Studio filter and guide navigation targets were smaller than the shared touch target | 44px targets; studio brand-specific palette retained |
| New Printables UI needed theme-safe cards, focus/hover and mobile layout | Tokenized cards/index, keyboard-scrollable featured shelf, wrapped links and reduced-motion treatment |

Existing game boards, printable paper/ink styling, studio identity, working QR black/white contrast, attribution, privacy/terms/age notes and native disclosure semantics were intentionally retained. The removed topic accordion wall was not replaced with another disclosure stack. Game Night Kit continues to use the shared guide template, not a custom theme. Arcade and App Experiences remain separate.

No advertising configuration, disabled Google H5 Games Ads hooks, ArcadeRuntimeProvider lifecycle, progression rules, schema/transport, or save semantics were changed.

## Verification

All results below use the final production build unless noted.

- `npm run build`: **PASS**, 801 sitemap URLs.
- `npm run test:content`: **PASS**, including publication/SEO/link checks, all 60 topic route assertions, progression/pacing, ads disabled-no-op checks, Game Night Kit, discovery, Experience isolation, edge-header unit tests and bundle budgets.
- Content-registry audit: **zero internal 404s**, 402 published detail routes, unique SEO and published-only indexing.
- Bundle budget: **PASS**, 406 JS chunks at or below 500kB; bootstrap 115.21kB gzip; no game engines or unused languages in startup.
- `node scripts/printable-topic-routes-test.mjs`: **PASS**, every topic's static hub link, sheet links, sheet existence, canonical, sitemap and breadcrumb schema; six featured cards and legacy Pixel Sail discovery.
- `npm run test:recent-hubs-browser`: **PASS**, 72 route/viewport/theme combinations: 320/1440px × Light/Dark × Standard/Seasonal Auto across nine routes (the seven requested routes plus two representative topics). Seasonal Auto uses a fixed Thanksgiving date so the active event palette is actually exercised. Reduced motion enabled. Shared visible-text contrast probe passes; no document overflow or page errors. Checks include keyboard focus, selected trophy filters, backup input styling and no-JavaScript hub → topic → sheet navigation.
- Pagination browser test: **PASS**, search, counts, boundary controls, reload/back, topic navigation, 320px and no-JavaScript links.
- Control-readiness browser test: **PASS**, held JavaScript proves print/theme controls remain safely disabled before hydration, while native topic navigation works without it.
- Printables/guide browser suite: **PASS**, 222 route visits, 210 overflow checks, 105 answer/local-progress/print interactions, 1,523 print/PDF assertions, zero unapproved requests/uploads. This run preceded only breadcrumb-schema and guide-link target-size changes; the final matrix and content suite were rerun afterward.
- Teacher browser suite: **PASS** on final build, 10 teacher hubs, 191 worksheets at 320px, 382 Letter/A4 PDFs and tablet/desktop samples, no page errors.
- Arcade progression browser suite: **PASS**, Trophy Case, QR/link preview/confirmation, reduced-motion reflow and actual game completion reporting.
- Arcade daily browser suite: **PASS**, dated game startup, completion persistence/reload and both widths.
- Theme-state browser suite: **PASS**, local midnight, preview exit, saved preferences and real palette changes. Fixed its reload assertion to wait for the hydrated theme selector rather than reading its SSR `system` default.
- `git diff --check`: **PASS**.

Screenshots and sample PDFs are local review artifacts under `.nocharge-review/` (ignored, not shipped). Browser dependencies were installed outside the repository. No deployment or merge was performed. This is automated/local visual evidence, not a full accessibility certification or production/Cloudflare redirect check.
