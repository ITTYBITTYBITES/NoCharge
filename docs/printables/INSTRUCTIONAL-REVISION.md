# Instructional revision progress

## Implemented in this branch

- Four time sheets have local SVG analog/digital models, explanatory captions, short vocabulary definitions, and suggested US grade ranges/skills/prerequisites in descriptions.
- Eleven authored arithmetic sheets have distinct worked examples, vocabulary, and skill/prerequisite/grade descriptions.
- Twenty fraction/decimal sheets have individually authored examples, vocabulary and descriptions; supported proper-fraction examples include equal-part strip models.
- Twenty reading passages have distinct strategy models using a different mini-text (to avoid giving away the passage answers), vocabulary, and skill descriptions. Grade suggestions explicitly are not measured reading levels.
- Teacher topic navigation separates Math, Reading & Language, and Science & Classroom, retaining category IDs and existing URLs.
- The two existing printable guides now include math/reading instructional support and related links to revised sheets. Revised sheets already link back to both guides.
- Existing optional answer keys already start on a separate print page; that contract is preserved.
- New regression script checks all 55 revised entries and four clock projections.

## Verification and scope

- Later editorial batches can extend this treatment to number sense, measurement, phonics, grammar, science and classroom-planning sheets. This PR revises the 55 explicitly enumerated math/reading sheets, not all 200 teacher activities.
- Dedicated browser checks passed for all 55 revised sheets: Letter/A4 PDF output, vocabulary, mobile overflow, answer-key page separation, subject navigation and guide links. Clock screenshot reviewed. Existing full teacher browser regression passed.
- Production build, full content checks (including ad placement/localization parity), assets and targeted instructional tests passed. Full GitHub verification remains the merge gate.
- New optional vocabulary, clock and fraction structures have publication validation and negative tests.

## Reference review

Reviewed https://www.k5learning.com/free-math-worksheets : its catalog provides grade and topic navigation and states that answers are on the second page. Used as organizational reference only; no worksheet content/assets copied, and its grade classifications do not validate NoCharge material.

## Separate future PRs (not this branch's scope)

1. Port Shattered Foil and Yearglass Sanctuary as isolated Experiences with local assets and the requested test/deployment gates.
2. Add Russian and Italian using the established localization approach. Audit dictionaries, routing, locale configuration and tests; maintain all shared key/placeholder parity and preserve existing storage/ad contracts. Do not imply existing English educational passages have been translated unless they actually are.

No changes to analytics, ad placements, storage keys, planned 60 topics / ten teacher topics, or affiliate links are intended.
