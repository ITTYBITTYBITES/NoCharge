# NoCharge Studio — Segmentation Pipeline

> **Status:** Bootstrap contract (PR #1 / Phase 1 docs). Normative spec for
> `pipeline.py segment` (PR #2). Outputs feed
> [contracts.md](./contracts.md) §2–3 — when this doc and contracts.md
> disagree, contracts.md wins and the drift is logged.
>
> Related: [architecture.md](./architecture.md) ·
> [contracts.md](./contracts.md) · [`drift-log.md`](./drift-log.md)

## 1. Purpose

Turn a black-and-white line-art sheet (scan or digital export) into the
three runtime artifacts contracts.md requires — `regions.json`,
`label-map.png`, `outline.webp` — or fail honestly into `print-only`.
The pipeline is an **offline authoring tool**, not part of the website
runtime: nothing in `pipeline.py` ships to browsers.

## 2. Command surface

```text
python pipeline.py segment <input-image> --slug <slug> \
    [--threshold otsu|adaptive] [--max-gap-passes 1|2] \
    [--out public/studio/art/<slug>/] [--qa]
```

- `segment` is the only subcommand in PR #2 scope.
- Default `--max-gap-passes` is **2**; values above 2 are rejected
  (§4.2). Values are validated, never silently clamped.
- Output directory receives `regions.json`, `label-map.png`, and
  `outline.webp`. The QA contact sheet (`qa-contact-sheet.png`) and
  `summary.json` are written outside the output directory by default
  (`pipeline/qa/<slug>/`) so review artifacts never ship.
- Exit non-zero on validation failure; stdout is a machine-readable
  summary (region count, seam count, speck merges, pass count, verdict).

## 3. Intake

1. Load source image; convert to grayscale.
2. Reject (→ `print-only` candidate, §6) if: unreadable file, zero
   usable ink, dimensions below the sheet minimum *(threshold TBD — §8)*,
   or extreme aspect distortion vs. its printable counterpart.
3. Record source dimensions — they become `regions.json` `width`/`height`
   and the label-map dimensions exactly. No resampling after labeling.

## 4. Thresholding and line repair

### 4.1 Binarization

- Default: **Otsu** threshold (global). Fallback: **adaptive** threshold
  for uneven scans (shadows, show-through). The mode used is recorded in
  the run summary and QA sheet (§7); `--threshold` forces a mode.
- **Escalation (locked default):** otherwise the pipeline starts with
  Otsu and escalates to adaptive when illumination is uneven — measured
  as a >40 gray-level range in tile-median background luminance across
  an 8×8 tile grid — or when Otsu's ink coverage falls outside a sane
  2–40% band. These numbers are the v1 locked defaults; tuning them on
  pilot evidence is a drift-log amendment (§8), not a silent tweak.
- Output of this stage: binary ink/paper mask. Ink = barrier pixels.

### 4.2 Gap closing — max 2 passes

- Morphological closing (dilate → erode) repairs broken lines so regions
  actually enclose. **At most 2 passes per sheet**, with escalating
  kernel size (pass 2 strictly stronger than pass 1).
- Pass 2 runs only if pass 1 leaves detected leaks (§6). A sheet that
  still leaks after 2 passes is **not** given pass 3 — it goes
  `print-only`. Unbounded closing destroys detail (mandala spokes, fine
  botanical lines) to save bad geometry; the cap is the contract.
- Every pass dilates ink only; paper-side pixels are never invented
  beyond the closing kernel's reach, and the final `outline.webp` is
  derived from the *repaired* mask so what the user sees is what enclosed
  the regions.

## 5. Region extraction and classification

### 5.1 Connected components

- Paper-side connected components (4-connectivity) on the repaired mask
  become candidate regions. The component touching the image border is
  the sheet background → label `0` in contracts.md §3.1, never a region.
- **Edge-bleeding sheets auto-flag `print-only` (locked):** when ink or
  region geometry is clipped by the canvas edge — lines terminating at
  the boundary instead of closing, or enclosed areas running off-edge —
  the sheet is flagged `print-only` (§6) and stamped on the QA sheet.
  A closed frame fully contained inside the canvas is not bleeding.
  Bleeding sources must be re-cropped/padded and re-run; they are never
  promoted by QA eyeballing alone.

### 5.2 Speck merge (1–4px)

- Components of **≤ 4 px** area are specks (scanning noise, threshold
  crumbs), not regions. Each speck merges into:
  1. its **nearest neighboring region** by shared-border length (ties →
     larger neighbor), or
  2. the adjacent **seam** if it borders one (§5.3), preferring seam
     absorption when a speck sits on a line junction.
- Specks with no neighboring region (isolated in background) merge into
  background (`0`).
- Merge count is reported in the summary and stamped on the QA sheet.
- **Area bound (locked):** total speck-merged area must stay **< 0.05%
  of image area**. At or above that bound the sheet is a threshold
  failure → `print-only` (§6), not a merge success (contracts.md §2.2
  invariants must never be rescued by mass speck absorption).

### 5.3 `panel` vs. `seam` classification

- **`panel`** — a normal enclosed area meant to be colored individually.
- **`seam`** — a thin, elongated enclosed strip between panels: stained-
  glass leading came, mandala divider rings, tight botanical stems.
  Seams are real fillable regions (`kind: "seam"` in contracts.md §2.1)
  whose collective affordance is "Fill all seams" (PR #3).
- Classification heuristic (initial, QA-tunable): a component is a seam
  when its width is thin relative to its length (high perimeter²/area,
  low inscribed-radius) **and** it borders ≥ 2 panels. Exact thresholds
  are §8 assumptions until the PR #2 pilot tunes them on real sheets.
  **Pilot-tuned and locked (PR #2):** width ≤ 1.1% of the long edge,
  length ≥ 96px, area ≥ 0.06% of image area, aspect ≥ 2.5 or closed-ring
  geometry; border-touching components are never seams. These gates keep
  star points, hub-flower slivers, and leaf-tip crescents as panels.
- Misclassification cost is asymmetric: a panel marked seam gets bulk-
  filled by "Fill all seams"; a seam marked panel merely misses the
  shortcut. The heuristic therefore errs toward `panel`.

## 6. Leak detection and `print-only` fallback

A sheet is **`print-only`** (contracts.md §2.3: `webReady: false`,
`printOnly: true`) when any of these holds after §4–5:

- A region **leaks**: flood/connected-component analysis shows an
  intended enclosure open to a neighbor or to background despite 2
  gap-close passes (stained-glass lead breaks are the canonical case).
- Region count mismatches the QA expectation for that sheet after
  2 gap-close passes (runaway merge, shattered detail). An oversized
  single region (>45% of paper area) is a QA-sheet warning only: framed
  scenes legitimately contain one large interior region, so area alone
  never demotes a sheet (PR #2 pilot finding).
- Speck merges (§5.2) exceed the sanity fraction, or thresholding
  produced no stable mask in either mode.
- Validation against contracts.md §2.2 invariants fails.

`print-only` is a **successful pipeline outcome**, not a crash: the
sheet keeps its printable (`/printables/`) life, gets line-art-only
artifacts for reference, and can be re-run after source repair. It must
never be promoted to `webReady` by hand-editing flags (contracts.md §2.3).

## 7. Outputs and QA review

| Artifact | Contract |
| --- | --- |
| `regions.json` | contracts.md §2 schema/invariants; `rev` bumped iff geometry changed |
| `label-map.png` | contracts.md §3.1 RGB encoding, hard edges, no anti-aliasing |
| `outline.webp` | Lossless-WebP repaired-mask line art on transparent ground, sheet dimensions |
| `qa-contact-sheet.png` | Review image (below); never shipped to the workspace route |

**`qa-contact-sheet.png`** composes, per sheet: source thumbnail,
thresholded mask, label map rendered as flat distinct colors, region
overlay with seam regions highlighted, and the run verdict
(`webReady` candidate vs. `print-only`) with counts (regions, seams,
speck merges, gap passes used, threshold mode). PR #2's 5-sheet pilot —
including a stained-glass sheet with seams and a dense botanical/
mandala sheet — is reviewed **only** through these contact sheets;
promotion to `webReady: true` requires a clean sheet sign-off recorded
in [`drift-log.md`](./drift-log.md).

## 8. Locked defaults & remaining pilot tuning

Locked 2026-12-26 (see [`drift-log.md`](./drift-log.md)): 1500px minimum
long edge (§3); Otsu→adaptive escalation on uneven illumination (§4.1);
gap-close capped at 2 passes with 3×3 / 5×5 kernels (§4.2); speck area
bound < 0.05% (§5.2/§6); edge-bleeding sheets auto-flag `print-only`
(§5.1/§6). Changing a locked default is a drift-log amendment.

Still tuned on PR #2 pilot evidence (stained-glass + dense botanical/
mandala sheets), within the locked bounds above:

1. **Seam heuristic thresholds** (§5.3) — width/length/border criteria. **Tuned and locked in the PR #2 pilot** (see §5.3).
2. **Adaptive-threshold tile sizing** (§4.1) — the 8×8 grid and 40-level
   illumination range are v1 defaults; tile geometry may be tuned, the
   escalation rule itself may not be removed silently.
3. **Closed-frame vs. edge-bleed detection** (§5.1) — distinguishing a
   contained border frame from clipped geometry on real pilot sheets.

## 9. Source creation, prompt rules & provenance (upstream alignment)

Adopted from the upstream coloring-book creation handoff (drift-log,
final PR checkpoint). This section governs how source sheets are
*created* before §3 intake — it changes no runtime contract:
`/studio/` isolation, `--st-*` scoping, the `regions.json` schema, RGB
hit-maps, and `#s=` sharing are untouched. Intermediates stay in the
offline pipeline tree (`pipeline/`), never in `public/`.

### 9.1 Creation stages (all versioned)

Every sheet moves through versioned stages, each retained so any stage
can be re-run without regenerating upstream work:

1. **Recipe** — subject, style, region intent (panels vs. seams), size
   class, and source kind (procedural / scan / AI-generated).
2. **Source** — the base drawing/photo/scan or procedural render.
3. **Crop / pad** — framed to the ≥1500px intake (§3); edge-bleeding
   geometry is re-cropped or padded here, never promoted past §5.1.
4. **AI line-art** (when applicable) — generated line art from the
   cropped source under the §9.2 prompt rules.
5. **`refine` cleanup** — line repair, stray-mark removal, and closure
   fixes under source control; this is the stage that decides whether
   §4.2 gap-closing should ever be needed.
6. **A/B/C QA thresholds** — the sheet is graded **A** (clean:
   encloses, no leaks/specks/signage issues), **B** (minor defects,
   fixable in `refine`), or **C** (reject/regenerate). Only A-grade
   sources enter `segment`; the pipeline's own §6 leak/speck gates and
   the §7 contact-sheet sign-off remain the promotion authority.

Pilot sheets (PR #2) collapsed stages 2–5 into procedural builders
(`pipeline/run_pilot.py`); the stage records below apply from the
first non-procedural sheet onward.

### 9.2 Subject-specific prompt rules

- **Stained glass:** ask for explicit lead/came seams — paired parallel
  lines forming closed strips between panels — so §5.3 can classify
  real seams instead of guessing. Seam strips must close at hub/ring
  boundaries (open strip ends leak into panels).
- **Mandalas / dense geometric:** divider rings as closed double
  circles; spokes must fully connect ring to ring (no near-miss
  endpoints — the botanical vein lesson, PR #2).
- **Scenes / objects:** single-weight outlines with closed contours;
  overlaps must either fully cross (creating real sub-regions) or stop
  cleanly short — never graze another line at a tangent, which pinches
  off sliver regions (the owl beak lesson, PR #3 source check).
- **Botanical:** veins/ribs must reach the leaf edge or stop well
  short with visible clearance; near-miss endpoints leak cells.

### 9.3 Signage & trademark guardrail (release-blocking)

Storefronts, signs, labels, props, and textures in a source must be
**blank, generic, or clearly fictional** — no real business names, no
logos, no copyrighted characters or trademarked marks rendered as
signage. This is checked at the §9.1 stage-6 QA grade *and* again on
the §7 contact sheet: a sheet showing real-world signage/marks is
graded C (or print-only at best) and must **never** be marked
`webReady: true` until the source is regenerated or the mark is
removed in `refine`.

### 9.4 AI-process & disclosure metadata (pipeline-side provenance)

Each artwork record in the pipeline tree (e.g. the pilot/source
manifest that feeds `segment`) preserves accurate provenance fields:
source kind (procedural / scan / AI-generated), creation stages used,
AI process summary where applicable, disclosure/license notes, and
the source `rev` it derived from. These fields describe the sheet's
origin for QA and audit; they are pipeline-side metadata only and are
**not** added to the runtime `regions.json` schema (contracts.md §2
unchanged) — the workspace never displays or depends on them.
