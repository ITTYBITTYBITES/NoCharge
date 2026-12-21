# Amazon Associates: five approved high-intent placements

**Status:** Implemented in this branch; awaiting local checks, PR review, and CI.

## Existing baseline and additions

The Quiet Setup library has 210 detail articles. The 195 articles that previously carried Amazon links retain their 284 historical link instances and 109 historical search destinations. This follow-up adds one contextual link to each of five previously unlinked articles: **200 linked articles, 289 links, and 111 unique direct search destinations**. Ten Setup articles remain unlinked.

All five additions are broad Amazon.com search pages, not product endorsements or specific-item recommendations. Three reuse an existing audited destination; two introduce new category searches. The visible criteria, no-purchase checks, and evidence limits remain primary.

| Article | Placement context | Direct Amazon search query | Editorial boundary |
| --- | --- | --- | --- |
| [Small desk for two players](../src/content/setup/small-desk-for-two-players.json) (`/setup/small-desk-for-two-players/`) | After measuring clear width/depth, sightlines, handoff path, and chair clearance. | `small+computer+desk` | Check exact dimensions and supports; NoCharge has not tested or endorsed a desk. |
| [Puzzle book formats for general readers](../src/content/setup/puzzle-book-for-kids-vs-adults-general-audience.json) (`/setup/puzzle-book-for-kids-vs-adults-general-audience/`) | After comparing publisher samples, clue formats, print, writing space, binding, and answer placement. | `puzzle+book+variety` | No age-suitability or educational claims; check the publisher's own description and samples. |
| [Desk materials and surface feel](../src/content/setup/desk-material-and-surface-feel.json) (`/setup/desk-material-and-surface-feel/`) | After discussing finish texture, contact sound, cleaning instructions, and surface feel. | `desk+surface+material` | No durability, sustainability, acoustic, ergonomic, or performance claims. |
| [Headphone impedance and volume for quiet play](../src/content/setup/headphone-impedance-and-volume-for-quiet-play.json) (`/setup/headphone-impedance-and-volume-for-quiet-play/`) | After the impedance, sensitivity, source-output, connection, and volume-step checklist. | `headphones+impedance` | Verify the exact manufacturer specs; no health, hearing-safety, or universal compatibility claims. |
| [Screen brightness and ambient light](../src/content/setup/screen-brightness-and-ambient-light.json) (`/setup/screen-brightness-and-ambient-light/`) | After no-purchase screen-setting and ambient-light checks, only if a separate room-light constraint remains. | `desk+lamp+dimmable` | No eye-health or comfort-outcome claims; no product testing. |

Each link is a direct `https://www.amazon.com/s?k=...&tag=nochargenet-20` URL with no ASIN, redirect, shortener, or extra tracking parameter. The visible label ends in “(paid link)”; each anchor opens in a new tab and uses exactly `rel="sponsored noopener noreferrer"`. Each page has the required disclosure and exact Associate statement before its paid link.

## Placement guardrails

- Keep no-purchase checks and alternatives first; keep links optional and outside gameplay.
- Verify model-specific dimensions/specifications and seller terms on Amazon; the article does not claim current listing availability or testing.
- Do not add affiliate links, disclosures, or paid-link markers to `/experiences/*`, tools, printables, games, or interaction surfaces.
- Preserve the exact qualifying-purchase statement: “As an Amazon Associate I earn from qualifying purchases.”
- Keep the other ten previously unlinked Setup articles unlinked unless separately approved.
