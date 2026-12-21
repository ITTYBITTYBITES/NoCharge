# Amazon Associates placement plan (report only)

**Status:** Planning only. This document adds no affiliate links, product recommendations, or outbound destinations. New placements require separate editorial and owner approval.

## Current restored baseline

The current V2 Quiet Setup library has 210 detail articles. The 195 articles that previously carried Amazon links are restored with all 284 historical link instances to 109 distinct direct category-search URLs, updated to the approved `nochargenet-20` tag and `rel="sponsored noopener noreferrer"`. The 15 remaining Setup articles have no paid links. This change restores the historical set only; it does not expand that set.

## Candidates for a later editorial review

These are the clearest purchase-intent topics among the currently unlinked articles. A candidate is not an approval to add a link. Each article currently emphasizes no-purchase checks or says it has no paid product destination; that copy must be reconsidered and reviewed before any placement is proposed for publication.

| Article | Purchase-intent signal | Possible review location | Gate before any future link |
| --- | --- | --- | --- |
| [Small desks for two players](../src/content/setup/small-desk-for-two-players.json) (`/setup/small-desk-for-two-players/`) | A reader comparing desk dimensions and a shared-use setup may be evaluating furniture. | Only after the existing measurement and stability checklist, if a remaining size constraint is documented. | Keep room measurements, existing furniture, and no-purchase alternatives first. Do not imply a product improves comfort or play. |
| [Puzzle-book formats](../src/content/setup/puzzle-book-for-kids-vs-adults-general-audience.json) (`/setup/puzzle-book-for-kids-vs-adults-general-audience/`) | Explicit comparison of puzzle-book formats may precede a book purchase. | Only after the format-comparison criteria, if readers need a broad category destination. | Avoid age-suitability, developmental, educational, or safety claims. Do not target children; require owner/editorial review of the page framing. |
| [Desk materials](../src/content/setup/desk-material-and-surface-feel.json) (`/setup/desk-material-and-surface-feel/`) | Material and surface tradeoffs can inform a furniture purchase. | Only after describing measurable constraints and alternatives, if the article becomes a genuinely useful buying guide. | No durability, sustainability, acoustic, ergonomic, or performance claims without adequate evidence. Start with what the reader already owns. |
| [Headphone impedance](../src/content/setup/headphone-impedance-and-volume-for-quiet-play.json) (`/setup/headphone-impedance-and-volume-for-quiet-play/`) | Impedance and device compatibility can be part of a headphone selection decision. | Only after a clear compatibility checklist, if the article supports a broad category search. | Do not make health, hearing-safety, loudness, or universal compatibility claims. Verify the page remains useful without buying anything. |
| [Screen brightness/ambient light](../src/content/setup/screen-brightness-and-ambient-light.json) (`/setup/screen-brightness-and-ambient-light/`) | Readers comparing room lighting may consider a lamp or other lighting category. | Only after the existing screen-setting, placement, and ambient-light checks. | No-purchase adjustments must remain primary. Avoid claims about eye health, comfort outcomes, or product performance. |

## Do not add placements to

- `/experiences/*`, games, game controls, results, tools, printable pages, ads, or any interaction surface.
- Informational or settings-only articles without a clear product-selection task.
- The Quiet Setup feed, cards, or other surfaces that lack article-level context and disclosure.

## Publication checklist for any later proposal

1. Confirm that the article has genuine purchase intent and remains useful if the link is removed.
2. Preserve no-purchase checks, alternatives, evidence limits, and a clear reason for the link.
3. Use a direct HTTPS Amazon.com URL with `tag=nochargenet-20`; do not use a shortener, redirect, cloak, or automated tag injection.
4. Add the visible “(paid link)” label, `target="_blank"`, and exactly `rel="sponsored noopener noreferrer"`.
5. Put the article-level disclosure and exact statement, “As an Amazon Associate I earn from qualifying purchases.”, before or alongside the first paid link as required by the content template.
6. Verify local markup and responsive disclosure readability without visiting or clicking Amazon destinations.
7. Obtain owner approval before publication; update the article review record only after its editorial content has actually been reviewed.
