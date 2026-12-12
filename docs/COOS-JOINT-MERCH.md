# Coo’s Joint merch handoff

## Scope

Approved flow: two links on `/experiences/coosjoint/` →
`/coos-joint-shop/` → `https://coosjoint.printful.me/`.
The new path follows the site's trailing-slash convention; the router also
recognizes its slashless form. No existing routes were renamed or repurposed.

The upper experience callout includes the supplied café artwork; the lower
callout remains text-only. Both include “US shipping only” and link to the
collection landing page, not the external shop. The landing page explains
United States shipping, made-to-order items and the collection's café theme.
Customer-facing copy does not name the fulfillment provider or describe the
collection as a test. Its plain anchor opens the store in
a new tab with noopener/noreferrer. Its explicit Go back link returns to the
experience page. Nothing opens Printful automatically.

The user supplied `EXPERIENCES_SCENE_CONCEPT.png` and
`STORE_LANDING_SCENE_CONCEPT.png`. They were resized/encoded, not regenerated,
into local 640/1280/1568px WebP assets. The full 16:9 compositions are retained.
The notice uses the collection artwork, described as illustration rather than
as a product-accurate inventory or documentary photograph. The images are the
approved exception to the earlier no-product-image requirement. No product
cards, prices, individual item links or store iframe were added. US-only text
remains HTML outside the images.

No main-navigation addition, homepage shop shortcut, Square-store change,
analytics change or Google H5 enablement is included. ProfiVue website resources
are documented in `docs/WEBSITE-RESOURCES.md`; no app work is in scope.

## Verification

- Production build/typecheck and complete content/static checks.
- Static merch contract scans all prerendered pages: exactly two notice links,
  only on the experience page, and one external shop link, only on the notice.
- Browser checks: 320/390/1440px, light/dark, default/Halloween theme; both entry
  links, US-only notice, image load and aspect ratio, explicit return, no shop
  request until deliberate click, new-tab destination and opener isolation.
- Existing unchanged 4.5:1 contrast probe and overflow assertions.
- Existing Experience/Shop regression suite (including seasonal palettes,
  optional trailer behavior, approved external links and native games).
- New canonical notice is prerendered/indexable; sitemap and route-count ledger
  include the one new page. Existing route/link contracts remain in place.

## Release

The deployment-condition fix and its regression tests are part of this branch.
Full final-SHA CI is required before merge; after merge confirm the `deploy` job
actually succeeds, not just that the aggregate build is green. No live
publication is claimed by local validation or PR creation.

### Pre-hydration layout regression

The first full CI run caught intrinsic image-width overflow during two seasonal
probes before lazy route CSS arrived. This was reproduced with JavaScript off:
a 390px viewport had a 1626px scroll width. Merch sizing now ships in the main
stylesheet rather than a lazy component stylesheet. No-JavaScript browser
checks cover both pages at 320/390/1440px; direct notice palette checks also
cover Presidents Day and Thanksgiving. No overflow or contrast threshold was
relaxed. A fresh full CI run is required for this fix.

### Asset-suite navigation synchronization

The second full run passed every seasonal shard but exposed an asset-suite
navigation race: prerendered icons were checked before the tool's lazy engine
and CSS had completed loading, so the next navigation canceled those requests.
The suite now waits for the actual interactive module (and rejects loading/error
fallbacks) before its icon assertions and next navigation. No additional request
failure is ignored, and existing icon, contrast and overflow checks are retained.
The complete local suite passes all 408 mapped-icon checks and four structural
fallbacks with zero page, console or request errors.

### Collection landing content

The same canonical URL now carries descriptive collection content and visible
FAQs, a unique search title/description and WebPage/CollectionPage structured
data. The schema describes this NoCharge page, not the external storefront or
individual products. No Product, Offer, price, stock, review or merchant-feed
markup is added. The external address remains visible to browsers as the link
destination, but the provider is not named in customer-facing copy or metadata.
Search ranking, indexing and generative-search inclusion are not guaranteed.
