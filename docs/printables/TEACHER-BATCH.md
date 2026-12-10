# Teacher batch: 10 categories × 20 activities

Date: 2026-12-09. This implements the user's selected 200-activity batch, not all 1,200 planned activities.

## Inventory

| ID | Category | Existing retained | New | Total |
|---|---|---:|---:|---:|
| E01 | Number Sense & Place Value | 0 | 20 | 20 |
| E02 | Arithmetic Practice | 9 | 11 | 20 |
| E03 | Fractions & Decimals | 0 | 20 | 20 |
| E04 | Geometry & Measurement | 0 | 20 | 20 |
| E05 | Time Money & Data | 0 | 20 | 20 |
| E06 | Phonics & Spelling Practice | 0 | 20 | 20 |
| E07 | Reading Comprehension Passages | 0 | 20 | 20 |
| E08 | Grammar & Sentence Writing | 0 | 20 | 20 |
| E09 | Science Observation & Inquiry | 0 | 20 | 20 |
| E10 | Teacher & Classroom Organizers | 0 | 20 | 20 |

Site totals: 254 printable details; 200 belong to these ten teacher hubs. All 63 previous detail URLs remain unchanged. One previous coloring sheet stays outside the 1,200 non-coloring target. The master target still requires 947 additional new activities beyond this batch, assuming the other mapped legacy activities continue to qualify.

## Implementation

- `src/content/teacher-printables.ts`: 191 explicit original records with instructions, four substantive prompts each, response space, original passages/examples where needed, and separate guides when meaningful. No runtime worksheet generation or external processing.
- `leafId` is a stable primary topic ID, separate from the legacy collection label. Nine existing arithmetic records retain their IDs and URLs through the legacy mapping.
- Ten dedicated `/printables/topics/{slug}/` hubs: SSR, individual metadata, CollectionPage/ItemList data, sitemap, visible hub/collection links and detail breadcrumbs.
- Only complete teacher topics are routed. Other categories remain production briefs. No automatic 60-empty-page publication.
- Geometry activities use described dimensions and learner drawings. They do not misrepresent uncalibrated screen art as a measured ruler or angle tool.
- Money tasks explicitly use US values; data tasks are fictional; phonics notes recognize accent differences. No curriculum alignment, validated grade band, clinical benefit or proven search demand is claimed.
- Classroom forms avoid collecting learner identities. Science observation sheets state safe setups, evidence limitations and no invented measurements. They are low-risk observation/planning activities, not a lab safety certification.
- No new analytics, public counts, backend, storage keys, advertising providers or gameplay changes.

## Validation and review record

- TypeScript and production build pass; sitemap grows from 447 to 648 URLs (191 details + 10 hubs). Base prerender pages: 639; base canonical paths: 613. Localized editorial scope remains English.
- Plan/taxonomy tests verify 60 target leaves, ten completed teacher leaves, 20 per leaf, stable legacy mapping and no duplicate activity paths.
- Teacher-content tests verify 191 unique prompt sets, twenty original passages, question/key alignment, instructions/workspace, hub counts, SSR/SEO, arithmetic computations and twenty independently evaluated fraction expressions. Invalid worksheet data fails publication validation.
- Content registry, localization parity, advertising, asset, analytics/consent and smoke checks pass. Existing analytics remains unchanged.
- Dedicated browser pass: all 191 new worksheets at 320px, all ten topic hubs, answer controls, print-button behavior, both paper selectors and 382 Letter/A4 PDFs, plus tablet/desktop samples. No horizontal overflow or page errors in that pass. Print media hides page controls.
- PDF samples for number sense, reading and exit tickets were rasterized and visually inspected at both paper sizes. Text bounding boxes remain on the physical pages. Number-sense and reading examples are one worksheet page plus a separate answer page; the exit ticket is one page. Readable rules, complete prompts and response spaces were visible.
- Retained arithmetic prompt/key sets were reviewed for correct sums, differences, products, quotients and missing addends. Existing Sudoku/cipher checks remain intact.

The authored content has been checked as described, but has **not** been certified by a subject specialist or validated as a standardized assessment. Teachers should select tasks by prerequisites and review fit for their learners. CI performs the full existing site regression suite before merge.

## Reproduction

```sh
npm ci
npm run build
npm run test:content
npm run test:assets
npm run test:analytics
node scripts/smoke-test.mjs
npx playwright install chromium
npm run test:printables-browser
```

Browser/PDF review artifacts are local ignored files, not production assets. `npm run test:printables-browser` runs both the retained legacy sheet suite and the new teacher suite. The latter additionally checks PDF page counts and physical paper sizes in ongoing regression runs.
