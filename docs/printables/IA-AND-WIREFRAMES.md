# Printables expansion: research, IA and production contract

Research snapshot: 2026-12-09. Status: ten teacher categories implemented; remaining categories are a production plan, not a claim of 1,200 published sheets.

> Follow-up: the 74-activity empty-category starter release is documented in [EMPTY-CATEGORY-ROLLOUT.md](./EMPTY-CATEGORY-ROLLOUT.md). The taxonomy remains 60 leaves with exactly ten teacher-focused leaves; it is not a claim that all 1,200 sheets are finished.

## Scope and honest inventory

**60 leaf categories × 20 activities = 1,200 target slots.** Six collection headings organize those leaves; they are not six extra categories. Exactly ten leaves (E01–E10) are teacher-focused: 200 target activities. Audience filters cross collections rather than creating duplicate teacher, parent and homeschool copies.

The pre-expansion registry contained 63 sheets. The teacher batch adds 191, bringing the live registry to 254 sheets (200 in the ten teacher categories). The proposed mapping provisionally reuses 62 and retains the existing Pixel Sail Color-by-Number URL outside this rollout. The original plan required **1,138 new activities** if all 62 qualify. Of those, 191 are now implemented and 947 remain. No existing page is removed. Coloring sheets/books are excluded from new production. Nonograms remain deduction puzzles, not coloring sheets. Drawing and pattern tasks require original construction, not filling pre-drawn art.

`production-plan.json` is the structured source of truth: 60 leaf contracts, 1,200 named slots, per-slot answer/validation requirements, audience tags, research references, and all 63 legacy URL decisions. `ACTIVITY-BRIEFS.md` is its readable editorial companion. A brief is not a finished worksheet: final questions, assets, solutions and review evidence must still be authored.

## Research interpretation and SEO opportunity

Sources and observations are recorded individually in the JSON and in the generated brief directory. Public catalogs demonstrate established **formats and navigation patterns**, not attainable traffic. No keyword-volume, ranking-difficulty or revenue data was available. Keyword phrases in the plan are hypotheses, not measured recommendations.

- Puzzle families have clear individual intents and require real solution infrastructure (R01).
- Subject/skill organization supports classroom retrieval; worked examples and keys are essential (R04–R07). No NoCharge curriculum alignment, validated grade level, learning outcome or therapeutic claim is implied.
- Reading organizers support evidence and reflection, not just book-count logging (R03).
- Planning workflows should solve different jobs; a changed border or paper size is not a new activity (R08).
- Measured paper needs true geometry and calibration, not decorative approximations (R09).
- Brackets and round robins require checked pairings, advancement and byes, not blank boxes (R10).
- Drawing, creative writing, conversation and paper-game families include **editorial-fit hypotheses** inferred from adjacent sources. Their relative demand remains unverified. Audience tags are intended uses, not evidence those audiences are the largest markets.
- Google's scaled-content and doorway policies (R11) make the numerical target subordinate to usefulness. Do not release thin pages just to reach 1,200.

First release candidates: deepen existing Sudoku, ciphers, arithmetic and scorecard families, plus a reviewed number-sense, phonics, original reading-passage and classroom-organizer pilot. These are production-fit priorities, **not a quantified SEO ranking**. Later release solver-heavy Kakuro, bridges, loops and binary puzzles only after their rule engines and uniqueness tests exist.

Measure future Search Console impressions/clicks by existing page and query cluster, manually inspect representative search results, and track print completion and feedback without sensitive user data. Reorder production based on observed usefulness and performance, never invent volume numbers. Do not export private analytics into third-party search queries.

## Proposed URL architecture

- Existing root: `/printables/`.
- Preserve six collection URLs, e.g. `/printables/categories/puzzles-logic/` (use current slug helper as source of truth when wiring routes).
- New curated leaf hubs: `/printables/topics/sudoku/`, `/printables/topics/number-sense/`, etc.
- Preserve every existing detail URL `/printables/{slug}/`. New details use the same flat convention; no duplicate audience-specific copies.
- The legacy `entry.category` continues describing a collection. New leaf classification is separate; never replace collection strings wholesale.
- A detail receives one primary leaf and optional audience/context tags. Related links can cross leaves without creating canonical duplicates.
- Ten completed teacher leaves now have 20-activity hubs. Do not route other planned leaves, insert them into sitemap, or link to nonexistent details. A leaf becomes public only after at least three independently reviewed useful activities, a distinct introduction, related paths, and complete SSR/404/metadata coverage. Then grow toward 20.
- Collection pages stay useful and indexable; do not redirect their established URLs to a single child. No redirect needed for unchanged details. Publish only genuine new hubs.

### Filters and crawl policy

Audience: teachers, homeschoolers, families, adult learners, students, libraries, puzzle solvers, makers, group hosts. Context: independent practice, early finishers, small groups, exit tickets, quiet time, game night. Additional filters: skill prerequisite, actual reviewed difficulty, answer-key availability, estimated session length, low-ink, paper size.

Use client state or URL fragments for combinable filters, e.g. `#audience=teachers&answers=yes`; root/curated hub canonical excludes fragments. Real category links remain standard crawlable anchors and work without JavaScript. Do not create the audience × grade × skill × difficulty × size URL product. R12 explicitly discusses fragment-based filtering and the crawl cost of faceted URLs. Robots blocking is not equivalent to noindex; canonical alone is not a crawl-control mechanism.

Empty client-side results show a clear message and reset action, not an indexable empty hub. Invalid actual route paths must return a real 404. Dynamic query-indexing would require a separate reviewed policy, stable parameter order and proper invalid-combination responses.

## Text wireframes

### `/printables/` — mobile-first discovery

```text
Breadcrumb / Printables
H1 Free printable activities
Short truthful introduction; published count only
[Search published sheets........................]
[Audience v] [Answer keys v] [Difficulty v] [Reset]
Six collection links (wrap; keyboard accessible)
Teacher spotlight: four reviewed classroom uses
Collection heading + description + See all
  Leaf tile: name / useful description / live count
Featured published sheets (title / preview / type / key badge)
How printing works: Letter/A4 / 100% calibration where needed
FAQ with factual, visible answers
```

### Collection and leaf hub

```text
Breadcrumb Printables > Collection [> Leaf]
H1 + unique scope description + live activity count
Collection: ten leaf links, only when published
Leaf: prerequisite/rules introduction, not generic SEO padding
Optional audience and difficulty controls (not new URLs)
Activity cards: actual preview / title / goal / time estimate
Answer-guide availability; no fake PDF download promise
Related skills and collections; printing instructions
```

### Activity detail

```text
Breadcrumb Printables > Collection > Leaf
H1 / one concrete learning or play goal
Prerequisites / players / materials / rules
[Letter or A4] [Answer guide only if applicable] [Print]
Existing ad positions unchanged
Printable sheet: instructions / authored content / sufficient workspace
Separate answer sheet or exemplar guide (never overprint questions)
Screen-only explanation / validation note / related published sheets
```

Preview at 320, 768 and 1440 pixels; check keyboard labels, focus order, grayscale contrast, Letter/A4 print-to-PDF, clipping and page breaks. Keep print controls and ads out of printed output, preserving the current renderer's behavior. No new remote fonts, trackers or copied worksheet assets.

## Production gates and rollout

1. **Inventory and contract (this change):** schema-backed plan, stable legacy mapping, taxonomy constants and automatic count/uniqueness checks. The original planning pass imported no planned content into the public registry; the completed teacher batch is now explicitly authored and registered.
2. **Infrastructure:** add separate optional leaf/audience metadata; preserve collection helpers. Build a useful pilot hub, SSR paths, metadata, sitemap/404 tests and fragment filters. Do not enable all 60 empty hubs.
3. **Pilot authoring:** 3–5 original activities in several selected leaves. Store explicit questions/grids/answers; human-review instructions, educational assumptions, wording and worked examples. Broad “review pending” is not sufficient for publication.
4. **Objective checking:** independent arithmetic/encoding checks; solver-count=1 for uniqueness claims; exact clue-grid agreement; coordinate/path checking; bracket simulations; round-robin pair-count n(n−1)/2. Open-ended sheets get a real checklist/exemplar, not a fake single answer.
5. **Print and accessibility:** automated browser screenshots and print PDFs for both sizes, manual visual review, readable labels, enough writing space, sensible breaks. Record reviewer, check date, correction history and test outputs.
6. **Small publication batches:** route only approved leaves and details; maintain truthful live counts and sitemap. Re-run content registry, localization parity, ads, assets and browser regressions. Measure usefulness before the next batch.
7. **Fill toward 20:** review the remaining briefs for genuine distinction. Do not count paper-size options, answer-key copies, recolors, translations or bundled copies as additional activities. Replace repetitive concepts rather than mechanically exhausting a list.

### Non-negotiable compatibility

No changes to ad dimensions/contracts or inline banner spacing. No Amazon affiliate reintroduction. No storage-key or gameplay changes. Existing six-locale key/placeholder parity remains mandatory; the current editorial English scope remains explicit. The new plan itself is internal production data, not localized chrome and not a published content count.

## Tracking decision

The user chose to skip custom analytics events and public counters. Use the existing GA page-view setup to compare stable detail and topic URLs later. No additional tracking infrastructure is introduced.

## Known limitations

Legacy reuse is provisional; a failed review increases required new production while retaining the old URL until an intentional remediation decision. Some new briefs share a ruleset and vary a meaningful constraint: reviewers must reject trivial reskins. Specialized puzzle naming/IP and all glyph/font licenses need review before release. Quantified demand, final worksheet assets, final grade bands, real difficulty calibration and completion-time estimates are not yet available.
