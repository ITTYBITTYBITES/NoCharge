# NoCharge Studio — Monetization & Compliance

> **Status:** Bootstrap contract (PR #1 / Phase 1 docs). Normative for
> PR #1 scaffolding through PR #5 cutover. Deviations require a same-commit
> update here + a [`drift-log.md`](./drift-log.md) row — and, for anything
> in §1–3, explicit owner sign-off.
>
> Related: [architecture.md](./architecture.md) ·
> [contracts.md](./contracts.md)

## 1. The Studio ad kill-switch (normative)

**HTML5 game ads are hard-disabled in Color Studio. No exceptions.**

- Game ads (the H5 Games Ads seam that exists, dormant, for Experiences)
  belong **strictly to `/experiences/`**. That scoping is the existing
  main-site rule and Studio inherits it absolutely: the kill-switch is
  not a flag Studio may flip, configure, or A/B test.
- Studio code must not import the H5 seam, must not read any
  `VITE_H5_ADS_ENABLED`-style environment flag, and must not render a game
  ad placeholder, house-ad game card, or "play to unlock" gate of any
  kind — in the workspace, on the hub, or in exports.
- If a future proposal wants game ads anywhere near Studio, it is a new
  contract: new drift-log row, explicit sign-off, and §1 of this doc
  rewritten first. Until then, any PR that wires an H5 unit into a Studio
  route fails review on sight.

## 2. Zero third-party ad scripts in Studio

- **Zero** Adsterra (or any third-party ad network) scripts, frames,
  preconnects, or sandboxed ad documents in:
  - any Studio source module (`src/studio/**`),
  - any chunk that loads on a Studio route, or
  - any prerendered Studio HTML document.
- This is stricter than the main site on purpose: the main site's approved
  display units and `AdSlot` component are **not available** to Studio —
  not imported, not lazy-loaded, not feature-flagged off. Absence, not
  dormancy, is the Studio state.
- Studio routes must not alternatively load ad code through analytics,
  consent, font, or embed side channels. If a Studio chunk needs a
  third-party origin, that origin is listed here by amendment or the
  dependency does not ship.
- **Build-output rule:** the CI banned-string sweep (architecture.md §5)
  covers Studio-attributable output — Studio chunks and Studio documents.
  Ad code legitimately present in main-site chunks is out of scope for
  these checks and must never be *moved into* a shared chunk that Studio
  loads; a shared-chunk leak is a Studio failure, not a loophole.

## 3. Zero ads on canvas or inside PDFs

- The workspace canvas, its fills, and every export (`pdf-lib` PDFs,
  downloads, shares via `#s=`) contain **only the user's sheet**: line art
  + fills on white (contracts.md §6). No banners, watermarks, house ads,
  "made with" footers carrying ad code, or sponsored-color placements.
- Color *suggestions* (palette, recent swatches, eyedropper) are content,
  not inventory: no promoted hex values, no sponsored swatch rows.
- Print fallbacks for Studio sheets resolve to their `/printables/`
  counterpart's normal print rules (which already hide ad slots in
  print); Studio itself adds nothing to printed output.

## 4. Banned-string enforcement (specified; CI wired in PR #1 scaffold)

The following classes of strings are banned from Studio source, Studio
chunks, and prerendered Studio HTML. The exact regex list is implemented
by the CI check (`scripts/studio-isolation-test.mjs`, scaffold batch) and
amended here when it changes:

| Class | Examples (patterns, not live code) |
| --- | --- |
| Ad-network delivery hosts | Adsterra serving domains, `atOptions`-style config blocks |
| Ad component imports | `AdSlot`, `ArticleAdPortals`, ad-preconnect modules |
| H5 game-ad seam | H5 enable flags, game-ad unit ids, game-ad loader paths |
| Ad iframe builders | sandboxed ad-document builders from the integrations layer |

A hit is a build failure. Allow-listing a hit requires amending this doc
first, in the same commit, with a drift-log row.

## 5. Future browse-page slots (gated — not in PR #1–#3 scope)

Studio may *someday* carry display/native units on **browse surfaces
only** (hub `/studio/color-studio/` and the `/studio/` landing) — never
in the workspace (`…/art/{slug}/`), never on canvas, never in PDFs. Until
a separate signed-off batch implements them:

- **No slot exists.** No placeholder boxes, no reserved ad heights, no
  `IntersectionObserver` scaffolding shipped early.
- When/if enabled, the rules are:
  1. Slots load **only** when observed (`IntersectionObserver`, root
     margin tuned so below-fold units never fetch on page load) — the
     same lazy discipline as main-site slots.
  2. Slots are outside the workspace chrome entirely; entering an artwork
     leaves every ad behind (no sticky units, no interstitials between
     hub and workspace).
  3. §1 is untouched by any browse-page decision: H5 game ads remain
     Experiences-only even if display units ever appear on browse pages.
  4. Any browse-page unit must pass the HSL/CLS discipline the main site
     already enforces (reserved space, no layout shift in the desk theme).

## 6. `/printables/` overlap and canonical plan

Studio and `/printables/` will overlap by design: the same artwork can be
a **printable sheet** (today's `/printables/{slug}/`) and a **colorable
Studio sheet** (`/studio/color-studio/art/{slug}/`). Rules:

1. **One canonical per intent.** The printable page owns the *print*
   intent (Letter/A4, answer keys, teacher-classification context) and
   keeps its existing canonical. The Studio artwork page owns the
   *interactive coloring* intent. Neither page canonicalizes to the
   other; duplicate-content risk is managed by distinct, honest content
   (workspace UI + region metadata vs. print instructions), not by
   merging the routes.
2. **`printableSlug` link (contracts.md §2.1).** A Studio sheet that has a
   printable counterpart declares it, and the workspace links to it
   ("Print this sheet"). The printable page may reciprocally link to the
   Studio version ("Color it in your browser") once the Studio sheet is
   `webReady`.
3. **`print-only` sheets** stay printable-only: canonical remains the
   `/printables/` page; no Studio workspace route is generated
   (contracts.md §2.3), so there is nothing to canonicalize.
4. **Slug parity is not assumed.** Studio slugs and printable slugs are
   reconciled case-by-case at cutover (PR #5), but a mismatch is allowed:
   `printableSlug` is the source of truth for the cross-link, never a
   string-templated guess.
5. **Cutover verification (PR #5):** every `webReady` Studio sheet's
   canonical, hub indexability (≥12-sheet rule, architecture.md §2.5),
   and printable cross-links are verified live before `noindex` is
   removed from any Studio route.

## 7. Compliance notes

- Studio collection is local-only (contracts.md §5): no new analytics
  events carrying fill data, `#s=` payloads, or artwork-level user
  behaviour beyond the site's existing consent-gated page-view discipline.
- The main site's advertising disclosure remains accurate as long as
  §1–3 hold; if §5 is ever activated, the disclosure must be amended in
  the same batch.
- Accessibility bar: Studio's "quiet" theme must still meet the site's
  contrast expectations on `--st-paper`/`--st-mat`; the desk/mat split is
  decorative, never a substitute for focus visibility in the workspace.
