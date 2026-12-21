# Structured-data audit: homepage, Quiet Setup, tools, printables, and experiences

**Scope:** Repository-side audit of `src/site.ts`, the SEO injector/prerender path, and generated JSON-LD patterns. This is not a Search Console report; the workspace has no Search Console connector, so this change cannot attribute an impressions or rich-results dip to a specific Google report.

## Finding and fix

- **Quiet Setup detail pages had generic `CreativeWork` markup only.** Each page is a dated editorial article with a visible Home → Quiet Setup → article breadcrumb, but its generated JSON-LD omitted Article dates and author/publisher entities, a representative image, and a `BreadcrumbList`.
- **Fix:** All 210 Quiet Setup detail routes now emit one connected JSON-LD graph containing `WebPage`, `Article`, and `BreadcrumbList` nodes. The graph uses each route's exact canonical URL, publication/update dates, topic, the visible local topic artwork, and `NoCharge` Organization / WebSite references. Breadcrumb positions and URLs match the visible hierarchy. The verified NoCharge Facebook `sameAs` value was not changed or copied to unrelated article entities.
- The five newly monetized Setup pages keep the same visible title/H1 and SEO title/description synchronized with the source catalog. The paid-link disclosure and copy remain visible in static prerendered HTML; no `Product` schema is used for broad category searches or untested items.

## Existing patterns reviewed and preserved

- **Homepage:** The `Organization` and `WebSite` nodes use the canonical homepage and retain the verified `https://www.facebook.com/nochargenet/` `sameAs` entry.
- **Tools:** `WebPage`, `WebApplication`, `Offer`, and authored FAQ nodes remain registry-derived; no ratings or reviews are invented.
- **Printables:** Detail pages remain free `CreativeWork` resources; category/topic collection inventories and existing topic breadcrumb chains remain canonical and registry-derived.
- **Experiences:** `WebPage`, application, and visible FAQ nodes remain intact. Existing product/social references and the affiliate-free `/experiences/*` boundary are unchanged.

The static content audit verifies valid JSON-LD, one script at most per prerendered route, unique graph IDs, absolute/canonical URLs, Article-to-WebPage entity references, breadcrumb positions/hierarchies, and the unchanged Facebook identity entry. Schema validity does not guarantee a Google rich result; Google eligibility and Search Console reporting can change independently of repository markup.
