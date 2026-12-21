# Quiet Setup editorial policy

## Purpose and architecture

Quiet Setup is NoCharge's first-party practical editorial section at `/setup/`. It is visually related to the Quiet Arcade but structurally separate from gameplay. A dedicated `src/content/setup/` JSON content set avoids a false game association. The index is chronological and holds topic groupings until enough independently useful content exists for category routes. There are no category, tag, search, product, or generated ASIN routes.

The section covers keyboards, pointing devices, screens and stands, low-noise desk and comfort choices, and offline puzzles. It does not function as a store, deal feed, product database, medical resource, or professional ergonomic service. An article must remain useful if every affiliate link is removed. Commercial incentives never determine game content, scores, progression, or access.

## Evidence levels

- `editorial-research`: comparison of documented category characteristics and directly observable design criteria; no personal-use or hands-on claim.
- `personally-used`: owner-supplied evidence that a named item was used, with scope and dates recorded before publication.
- `hands-on-tested`: a documented, repeatable evaluation of a named item. The method and limitations must be stated.

Research, personal use, and hands-on testing are not interchangeable. All launch content is `editorial-research`. Never imply laboratory measurement, professional expertise, universal accessibility, guaranteed comfort or compatibility, or health, cognitive, learning, memory, vision, productivity, or ergonomic benefits.

## Selection and limitations

Define the reader's task and selection criteria before linking outward. Address tradeoffs, no-purchase paths, alternatives, what was and was not evaluated, compatibility variables, and a clear next action. Avoid unsupported superlatives. Do not publish current price, discount, stock, availability, Prime status, merchant rating, customer review, or review excerpt claims.

## Affiliate disclosure and paid links

An affiliate article renders the page-level disclosure before its first paid link and includes exactly: **As an Amazon Associate I earn from qualifying purchases.** Each paid link identifies Amazon and `(paid link)`, uses `rel="sponsored noopener noreferrer"`, works without JavaScript, and opens in a new tab with a visible cue.

The public Associate tag is `nochargenet-20`. Links must be manually authored HTTPS links directly to `amazon.com` or `www.amazon.com`, with that exact tag. No redirect, cloaking, shortener, automatic tag injection, automated click, script, widget, iframe, API, merchant image, logo, or copied Amazon Program Content is permitted. The restored set uses only the existing, audited category-search destinations; new links require separate editorial and owner approval.

## Review and retirement

Review evergreen copy and evidence scope at least every six months. Manually check paid destinations monthly and after reports; automation may inspect local markup but must not request Amazon or click links. A broken link is removed or replaced with another direct, accurately scoped link after manual review. If a recommendation becomes stale, preserve the useful article, remove the paid link, update `hasAffiliateLinks`, disclosure metadata, and reviewed date after actual review. Never conceal retirement with a deceptive NoCharge redirect.

Record material reviews in the article's content metadata (updated date and changelog notes) following [`EDITORIAL_STANDARDS.md`](./EDITORIAL_STANDARDS.md). Recheck the current Amazon Operating Agreement and disclosure requirements through the owner checklist. Merchant changes do not silently change NoCharge's evidence level.

## Artwork and separation

Quiet Setup uses original editorial illustrations, never Amazon imagery or fake gameplay screenshots. Paid links never enter game boards, controls, results, cards, instructions, record readouts, pause UI, or ad containers. Setup routes set `showAds={false}`; this means no display-ad unit, not that compensated links are absent.

Each published article carries its own illustration concept. Reusing one concept across two articles is permitted, but two cards showing the same illustration must never appear adjacent in the feed grid — the feed is date-ordered, so this has to be resolved by the concept assignment itself rather than by re-sorting. A defective source concept is regenerated at the source; recolouring, repainting a background, or compositing during derivative production does not count as a repair. Generation runs in batches of at most five images, every result is inspected before another batch is requested, and rejected variants and temporary sources are never committed. Committed illustrations follow [`ART_DIRECTION.md`](./ART_DIRECTION.md); the current asset register is `assets/manifest.csv` (see `assets/README.md`), and the historical V1 art-pipeline notes are in [`ARCHIVE_V1_NOTES.md`](./ARCHIVE_V1_NOTES.md).

## Presentation rules

These are product rules, not cosmetic preferences, and each is covered by assertions in the Playwright content suites (`npm run test:content-browser`).

- **Counting.** Topic counts on the index count each published article exactly once, under its single primary `topic`, and are labelled plainly ("2 guides", "1 guide"). Secondary `topics` tags are metadata for structured data and keywords; they are never summed into a reader-facing count, because doing so implied nineteen guides for a section of eight.
- **Honest click targets.** A card exposes exactly one link, on its title. No full-card overlay may cover the evidence label, the paid-link label, or the published/reviewed dates: disclosure metadata must never look or behave clickable.
- **Badges.** The evidence label and `Contains paid links` always keep visible separation and may wrap only in a controlled, readable way. Metadata moves onto additional rows before it can collide.
- **Disclosure.** The affiliate disclosure renders before the first paid link, stays fully readable at 320 px and at 200% zoom, is visually separate from the article prose, does not rely on amber colour alone, and must not resemble an error alert or the consent panel.
- **Paid recommendations.** `Why this link`, `May suit` and `Limitations` keep a clear gap from their descriptions on wide layouts and stack above them on narrow ones. The paid link is an underlined text link, never a filled retail-style button.
- **Reflow.** No horizontal overflow at 320 px, 390 px, 200% or 400%. The card grid becomes a single column before content is cramped, and cards never fall below a usable content width. Body text is never shrunk to resolve a layout problem, no fixed heights are used, and no meaningful title or disclosure text is truncated.
- **Focus.** Focus outlines stay visible outside links and buttons; cards must not use `overflow: hidden`, which clips them.
- **Zoom verification.** Browser zoom is verified at the equivalent CSS-pixel viewport (1280×1024 divided by the zoom factor). The CSS `zoom` property leaves media queries at the unzoomed width and therefore proves only that a desktop layout scales, not that the page reflows.
