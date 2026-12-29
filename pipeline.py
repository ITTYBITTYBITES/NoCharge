#!/usr/bin/env python3
"""NoCharge Studio segmentation pipeline (docs/studio/pipeline.md).

`pipeline.py segment` turns a line-art sheet into the rev-pinned runtime
artifacts of docs/studio/contracts.md:

  regions.json   rev-pinned region manifest (panel/seam kinds, webReady flags)
  label-map.png  RGB hit-map: id = (R<<16)|(G<<8)|B, 0 = ink/background
  outline.webp   lossless line-art overlay on transparency (single runtime)

QA contact sheets are written outside public/ (default pipeline/qa/<slug>/)
so they never ship to the workspace route.

Locked pipeline defaults (pipeline.md): >=1500px long-edge intake, Otsu with
adaptive escalation on uneven illumination, max 2 gap-close passes with
3x3/5x5 kernels, 1-4px speck merge bounded by <0.05% of image area,
print-only demotion on leaks / edge-bleeds / speck overflow.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

MIN_LONG_EDGE = 1500
ILLUMINATION_RANGE = 40          # gray levels across 8x8 tile medians
INK_COVERAGE_BAND = (0.02, 0.40)  # sane Otsu ink coverage
GAP_KERNELS = [3, 5]              # pass 1, pass 2 (locked)
MAX_GAP_PASSES_LIMIT = 2
SPECK_MAX_PX = 4
SPECK_AREA_FRACTION = 0.0005      # 0.05% of image area
SEAM_WIDTH_FRACTION = 0.011       # max seam width vs long edge
SEAM_MIN_LENGTH = 96
SEAM_MIN_AREA_FRACTION = 0.0006  # slivers below this are panels, not seams
SEAM_MAX_TAPER = 0.50            # one-ended taper at/below this is a leaf tip, not a seam
EDGE_BLEED_PERIMETER_FRACTION = 0.01
RUNAWAY_REGION_FRACTION = 0.45    # of paper area, non-background


# --------------------------------------------------------------------------
# Thresholding
# --------------------------------------------------------------------------

def otsu_threshold(gray: np.ndarray) -> int:
    hist = np.bincount(gray.ravel(), minlength=256).astype(np.float64)
    total = gray.size
    levels = np.arange(256)
    weight_bg = np.cumsum(hist)
    weight_fg = total - weight_bg
    mean_bg = np.cumsum(hist * levels) / np.maximum(weight_bg, 1)
    mean_fg = (np.cumsum(hist * levels)[-1] - np.cumsum(hist * levels)) / np.maximum(weight_fg, 1)
    between = weight_bg * weight_fg * (mean_bg - mean_fg) ** 2
    between[weight_bg == 0] = 0
    between[weight_fg == 0] = 0
    return int(np.argmax(between))


def illumination_range(gray: np.ndarray) -> float:
    h, w = gray.shape
    medians = []
    for ty in range(8):
        for tx in range(8):
            tile = gray[ty * h // 8:(ty + 1) * h // 8, tx * w // 8:(tx + 1) * w // 8]
            if tile.size:
                medians.append(float(np.median(tile)))
    return (max(medians) - min(medians)) if medians else 0.0


def adaptive_ink_mask(gray: np.ndarray) -> np.ndarray:
    """Ink = pixel notably darker than its local (integral-image) mean."""
    radius = max(15, (max(gray.shape) // 40) | 1)
    padded = np.pad(gray.astype(np.float64), radius, mode="edge")
    integral = np.cumsum(np.cumsum(padded, axis=0), axis=1)
    integral = np.pad(integral, ((1, 0), (1, 0)))
    d = 2 * radius + 1
    h, w = gray.shape
    # Window sums aligned so each pixel's window is fully inside `padded`.
    sums = (integral[d:d + h, d:d + w] - integral[0:h, d:d + w]
            - integral[d:d + h, 0:w] + integral[0:h, 0:w])
    means = sums / (d * d)
    return gray.astype(np.float64) < means * 0.92


def binarize(gray: np.ndarray, mode: str) -> tuple[np.ndarray, str, dict]:
    """Return (ink_mask, mode_used, diagnostics)."""
    info = {"illumination_range": round(illumination_range(gray), 2)}
    if mode == "adaptive":
        return adaptive_ink_mask(gray), "adaptive", info
    otsu_level = otsu_threshold(gray)
    ink = gray <= otsu_level
    coverage = float(ink.mean())
    info["otsu_level"] = otsu_level
    info["otsu_ink_coverage"] = round(coverage, 4)
    if mode == "otsu":
        return ink, "otsu", info
    uneven = info["illumination_range"] > ILLUMINATION_RANGE
    anomalous = not (INK_COVERAGE_BAND[0] <= coverage <= INK_COVERAGE_BAND[1])
    info["escalated"] = bool(uneven or anomalous)
    if uneven or anomalous:
        return adaptive_ink_mask(gray), "adaptive", info
    return ink, "otsu", info


# --------------------------------------------------------------------------
# Morphology (ink closing with small odd square kernels)
# --------------------------------------------------------------------------

def _dilate(mask: np.ndarray, k: int) -> np.ndarray:
    r = k // 2
    padded = np.pad(mask, r)
    out = np.zeros_like(mask)
    for dy in range(k):
        for dx in range(k):
            out |= padded[dy:dy + mask.shape[0], dx:dx + mask.shape[1]]
    return out


def _erode(mask: np.ndarray, k: int) -> np.ndarray:
    r = k // 2
    padded = np.pad(mask, r)
    out = np.ones_like(mask)
    for dy in range(k):
        for dx in range(k):
            out &= padded[dy:dy + mask.shape[0], dx:dx + mask.shape[1]]
    return out


def close_gaps(ink: np.ndarray, passes: int) -> np.ndarray:
    out = ink.copy()
    for kernel in GAP_KERNELS[:passes]:
        out = _erode(_dilate(out, kernel), kernel)
    return out


# --------------------------------------------------------------------------
# Run-length connected components (paper side, 4-connectivity)
# --------------------------------------------------------------------------

class _UnionFind:
    def __init__(self):
        self.parent = []

    def new(self) -> int:
        self.parent.append(len(self.parent))
        return len(self.parent) - 1

    def find(self, x: int) -> int:
        parent = self.parent
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(self, a: int, b: int) -> None:
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.parent[rb] = ra


def label_paper_full(paper: np.ndarray):
    """Full labeling: returns (labels, components) with raw ids 1..N.

    components: list of dicts {raw_id, area, bbox, touches_border, perimeter}
    in raw-id order. Ink pixels are 0.
    """
    h, w = paper.shape
    labels = np.zeros((h, w), dtype=np.int32)
    uf = _UnionFind()
    stats = []
    row_runs_all = []
    prev_runs = []
    for y in range(h):
        row = paper[y]
        padded = np.concatenate(([0], row.view(np.int8), [0]))
        transitions = np.flatnonzero(np.diff(padded))
        starts = transitions[0::2].tolist(); ends = transitions[1::2].tolist()
        runs = []
        for x0, x1 in zip(starts, ends):
            idx = uf.new()
            stats.append([x1 - x0, x0, x1 - 1, y, y,
                          (y == 0 or y == h - 1 or x0 == 0 or x1 == w)])
            runs.append((idx, x0, x1))
        i = j = 0
        while i < len(prev_runs) and j < len(runs):
            p_idx, p_x0, p_x1 = prev_runs[i]
            c_idx, c_x0, c_x1 = runs[j]
            if p_x1 <= c_x0:
                i += 1
            elif c_x1 <= p_x0:
                j += 1
            else:
                uf.union(p_idx, c_idx)
                if c_x1 < p_x1:
                    j += 1
                elif p_x1 < c_x1:
                    i += 1
                else:
                    i += 1; j += 1
        row_runs_all.append(runs)
        prev_runs = runs
    root_stats = {}
    for idx, st in enumerate(stats):
        root = uf.find(idx)
        if root not in root_stats:
            root_stats[root] = list(st)
        else:
            acc = root_stats[root]
            acc[0] += st[0]
            acc[1] = min(acc[1], st[1]); acc[2] = max(acc[2], st[2])
            acc[3] = min(acc[3], st[3]); acc[4] = max(acc[4], st[4])
            acc[5] = acc[5] or bool(st[5])
    root_ids = {root: n + 1 for n, root in enumerate(sorted(root_stats))}
    for y, runs in enumerate(row_runs_all):
        for idx, x0, x1 in runs:
            labels[y, x0:x1] = root_ids[uf.find(idx)]
    components = []
    for root, raw_id in sorted(root_ids.items(), key=lambda kv: kv[1]):
        area, minx, maxx, miny, maxy, touches = root_stats[root]
        components.append({
            "raw_id": raw_id, "area": int(area),
            "bbox": (int(minx), int(miny), int(maxx), int(maxy)),
            "touches_border": bool(touches),
        })
    return labels, components


def add_perimeters(labels: np.ndarray, components: list) -> None:
    """Perimeter = pixel edges adjacent to a different label (incl. ink=0)."""
    pad = np.pad(labels, 1)
    centre = pad[1:-1, 1:-1]
    perim = np.zeros(int(labels.max()) + 1, dtype=np.int64)
    for other in (pad[:-2, 1:-1], pad[2:, 1:-1], pad[1:-1, :-2], pad[1:-1, 2:]):
        boundary = centre != other
        np.add.at(perim, centre[boundary].ravel(), 1)
    for comp in components:
        comp["perimeter"] = int(perim[comp["raw_id"]])


def add_taper_ratios(labels: np.ndarray, components: list) -> None:
    """PCA-thirds width taper per component: min(end thirds) / max(end thirds).

    A true seam strip keeps a near-uniform width along its major axis
    (taper ~1.0); a leaf tip tapers monotonically from base to point
    (taper ~0.34-0.40 on the botanical-leaves pilot). Computed from the
    component's bbox crop so seam classification can reject leaf tips.
    Small components (no reliable axis) get None and are never rejected
    on taper alone.
    """
    for comp in components:
        minx, miny, maxx, maxy = comp["bbox"]
        crop = labels[miny:maxy + 1, minx:maxx + 1] == comp["raw_id"]
        ys, xs = np.nonzero(crop)
        if len(ys) < 24:
            comp["taper_ratio"] = None
            continue
        pts = np.stack([xs.astype(np.float64), ys.astype(np.float64)], axis=1)
        centred = pts - pts.mean(axis=0)
        cov = centred.T @ centred / len(pts)
        _, vecs = np.linalg.eigh(cov)
        proj = centred @ vecs[:, -1]
        lo = float(proj.min()); hi = float(proj.max()); rng = hi - lo
        if rng <= 0:
            comp["taper_ratio"] = None
            continue
        widths = []
        for i in range(3):
            lower = proj >= lo + rng * i / 3
            upper = proj <= hi if i == 2 else proj < lo + rng * (i + 1) / 3
            widths.append(float(np.sum(lower & upper)) / (rng / 3))
        widest_end = max(widths[0], widths[2]); narrowest_end = min(widths[0], widths[2])
        comp["taper_ratio"] = float(narrowest_end / widest_end) if widest_end > 0 else None


# --------------------------------------------------------------------------
# Speck merge
# --------------------------------------------------------------------------

def merge_specks(labels, components, seam_raw_ids, border_ids=()):
    """Merge paper components of <=4px into nearest neighbor (or seam).

    Targets must be real regions: border/background ids and fellow
    specks are ineligible (a speck folding into either would keep a
    1-4px pseudo-region alive after remapping). Specks with no
    eligible neighbor fold to background (0), per pipeline.md §5.2.

    Returns (remap, merged_px, speck_count). Caller applies remap
    with dense renumbering.
    """
    h, w = labels.shape
    remap = {c["raw_id"]: c["raw_id"] for c in components}
    speck_ids = [c["raw_id"] for c in components if c["area"] <= SPECK_MAX_PX]
    ineligible = set(border_ids) | set(speck_ids)
    merged_px = 0
    for speck in speck_ids:
        ys, xs = np.nonzero(labels == speck)
        if len(xs) == 0:
            continue
        target = 0
        for radius in (2, 4, 8, 16, 32, 64):
            y0, y1 = max(0, ys.min() - radius), min(h, ys.max() + radius + 1)
            x0, x1 = max(0, xs.min() - radius), min(w, xs.max() + radius + 1)
            window = labels[y0:y1, x0:x1]
            candidates = [int(v) for v in np.unique(window)
                          if v != 0 and v != speck and v not in ineligible]
            if candidates:
                counts = {v: int((window == v).sum()) for v in candidates}
                seam_candidates = [v for v in candidates if v in seam_raw_ids]
                pool = seam_candidates if (radius <= 4 and seam_candidates) else candidates
                target = max(pool, key=lambda v: (counts[v], v in seam_raw_ids))
                break
        remap[speck] = target
        merged_px += int(len(xs))
    return remap, merged_px, len(speck_ids)


def apply_remap(labels, remap):
    lut = np.zeros(int(labels.max()) + 1, dtype=np.int32)
    for src, dst in remap.items():
        lut[src] = dst
    return lut[labels]


def classify_seams(components, long_edge, image_area=None):
    """Thin + long paper strips are seams; err toward panel (pipeline §5.3).

    Pilot-tuned (pipeline.md §8): a seam must also have real area
    (>=0.06% of the image) and length >=96px, which keeps star points,
    hub-flower slivers, and leaf-tip crescents classified as panels.
    A strongly one-ended taper (PCA thirds end-width ratio <= SEAM_MAX_TAPER)
    is a leaf tip, not a structural seam: botanical-leaves tips measured
    0.34-0.40, while true seams measure >=0.71 (owl) to ~1.0 (stained glass).
    """
    max_width = max(10.0, SEAM_WIDTH_FRACTION * long_edge)
    min_area = SEAM_MIN_AREA_FRACTION * image_area if image_area else 0
    seam_ids = set()
    for comp in components:
        if comp["touches_border"] or comp["area"] < min_area:
            continue
        area = comp["area"]; perim = max(comp.get("perimeter", 0), 1)
        width = 2.0 * area / perim
        minx, miny, maxx, maxy = comp["bbox"]
        bw, bh = maxx - minx + 1, maxy - miny + 1
        length = max(bw, bh)
        aspect = length / max(min(bw, bh), 1)
        ring_like = perim / area > 1.5 / max_width  # closed thin ring: long perimeter, tiny width
        taper = comp.get("taper_ratio")
        if taper is not None and taper <= SEAM_MAX_TAPER:
            continue  # tapered leaf tip, not a structural seam
        if width <= max_width and length >= SEAM_MIN_LENGTH and (aspect >= 2.5 or ring_like):
            seam_ids.add(comp["raw_id"])
    return seam_ids


def dense_renumber(labels):
    """Renumber nonzero labels densely by first raster occurrence."""
    flat = labels.ravel()
    nonzero = flat[flat > 0]
    if nonzero.size == 0:
        return labels, {}
    uniq, first_idx = np.unique(nonzero, return_index=True)
    ordered_unique = uniq[np.argsort(first_idx, kind="stable")].tolist()
    lut = np.zeros(int(labels.max()) + 1, dtype=np.int32)
    mapping = {}
    for new_id, old_id in enumerate(ordered_unique, start=1):
        lut[old_id] = new_id
        mapping[new_id] = old_id
    return lut[labels], mapping


# --------------------------------------------------------------------------
# QA contact sheet
# --------------------------------------------------------------------------

def label_color_image(labels, seam_ids, size=620):
    h, w = labels.shape
    rng = np.random.default_rng(20261226)
    lut = rng.integers(40, 255, size=(int(labels.max()) + 1, 3), dtype=np.uint8)
    lut[0] = (255, 255, 255)
    img = lut[labels]
    if seam_ids:
        mask = np.isin(labels, list(seam_ids))
        img[mask] = (255, 90, 40)
    return Image.fromarray(img).resize((size, size), Image.NEAREST)


def contact_sheet(source_gray, ink, labels, seam_ids, summary, path):
    tile = 620
    label_img = 400
    src = Image.fromarray(source_gray).convert("RGB").resize((tile, tile))
    mask_img = Image.fromarray(((~ink) * 255).astype(np.uint8)).convert("RGB").resize((tile, tile), Image.NEAREST)
    lab_img = label_color_image(labels, seam_ids, tile)
    outline = np.where(ink, 0, 255).astype(np.uint8)
    out_img = Image.fromarray(outline).convert("RGB").resize((tile, tile), Image.NEAREST)
    sheet_w = tile * 2 + 30
    sheet_h = tile * 2 + 250
    sheet = Image.new("RGB", (sheet_w, sheet_h), (246, 243, 236))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=22)
    small = ImageFont.load_default(size=17)
    for idx, (img, caption) in enumerate([
        (src, "source"), (mask_img, "threshold mask (ink=black)"),
        (lab_img, "labels (orange = seam)"), (out_img, "outline"),
    ]):
        x = 10 + (idx % 2) * (tile + 10)
        y = 10 + (idx // 2) * (tile + 44)
        sheet.paste(img, (x, y))
        draw.text((x + 4, y + tile + 8), caption, fill=(24, 24, 27), font=small)
    verdict = "webReady CANDIDATE" if summary["webReady"] else "print-only"
    lines = [
        f'{summary["slug"]}  rev {summary["rev"]}  ->  {verdict}',
        f'regions={summary["regionCount"]} seams={summary["seamCount"]} '
        f'specks_merged={summary["speckCount"]} ({summary["speckPx"]} px) gap_passes={summary["gapPassesUsed"]}',
        f'threshold={summary["thresholdMode"]} reasons={"; ".join(summary["reasons"]) or "clean"}',
    ]
    if summary.get("expectedRegions") is not None:
        lines.append(f'expected_regions={summary["expectedRegions"]} expected_seams={summary.get("expectedSeams")}')
    y = tile * 2 + 112
    for line in lines:
        draw.text((14, y), line, fill=(24, 24, 27), font=font if y < tile * 2 + 150 else small)
        y += 30
    sheet.save(path)


# --------------------------------------------------------------------------
# Segment
# --------------------------------------------------------------------------

def segment(args) -> dict:
    slug = args.slug
    source = Image.open(args.input)
    gray_img = source.convert("L")
    gray = np.asarray(gray_img)
    h, w = gray.shape
    long_edge = max(h, w)
    reasons = []

    if long_edge < MIN_LONG_EDGE:
        reasons.append(f"intake: long edge {long_edge}px < {MIN_LONG_EDGE}px minimum")

    # Edge-bleed: ink clipped at the canvas boundary (locked auto-flag).
    ink, mode_used, diag = binarize(gray, args.threshold)
    perimeter_px = 2 * (h + w)
    boundary_ink = int(ink[0, :].sum() + ink[-1, :].sum() + ink[:, 0].sum() + ink[:, -1].sum())
    edge_bleed = boundary_ink / max(perimeter_px, 1) > EDGE_BLEED_PERIMETER_FRACTION
    if edge_bleed:
        reasons.append("edge-bleed: ink clipped at canvas edge")

    # Gap-close loop: leak == expected-region mismatch (when provided) or
    # runaway merged component; apply passes until clean or cap reached.
    passes_used = 0
    labels = components = None
    region_count = None
    while True:
        candidate_ink = close_gaps(ink, passes_used) if passes_used else ink
        labels, components = label_paper_full(~candidate_ink)
        border_ids = {c["raw_id"] for c in components if c["touches_border"]}
        non_bg = [c for c in components if c["raw_id"] not in border_ids]
        # Effective count excludes <=4px specks (they merge away in §5.2).
        region_count = sum(1 for c in non_bg if c["area"] > SPECK_MAX_PX)
        paper_area = max(sum(c["area"] for c in components), 1)
        # Runaway is a diagnostic warning only: framed scenes (e.g. a
        # botanical plate) legitimately have one large interior region.
        # The verdict gate is the expected-region mismatch (leak proof).
        runaway = bool(non_bg) and max(c["area"] for c in non_bg) / paper_area > RUNAWAY_REGION_FRACTION
        if runaway:
            diag["runaway_warning"] = "largest region exceeds 45% of paper area (diagnostic only)"
        mismatch = args.expected_regions is not None and region_count != args.expected_regions
        if not mismatch:
            ink = candidate_ink
            break
        if passes_used >= args.max_gap_passes:
            ink = candidate_ink
            reasons.append(
                f"leak: region count {region_count} != expected {args.expected_regions} "
                f"after {passes_used} gap-close passes")
            break
        passes_used += 1

    final_ink = ink
    labels, components = label_paper_full(~final_ink)
    add_perimeters(labels, components)
    add_taper_ratios(labels, components)
    border_ids = {c["raw_id"] for c in components if c["touches_border"]}
    # Preliminary seam flags (pre-speck-merge) guide seam-preferring merges.
    prelim_seams = classify_seams(
        [c for c in components if c["raw_id"] not in border_ids], long_edge, h * w)
    remap, speck_px, speck_count = merge_specks(labels, components, prelim_seams, border_ids)
    # Border components fold to background (0); merged-to-0 specks included.
    for bid in border_ids:
        remap[bid] = 0
    labels = apply_remap(labels, remap)
    speck_fraction = speck_px / max(h * w, 1)
    if speck_fraction >= SPECK_AREA_FRACTION:
        reasons.append(
            f"speck overflow: {speck_px}px merged >= 0.05% of image area ({speck_fraction:.4%})")

    # Dense-renumber the remapped labels directly. Do NOT re-derive
    # components from (labels > 0): merged specks keep their target
    # region's id but sit isolated inside ink, and a connectivity
    # relabel would resurrect them as 1-4px pseudo-regions (pilot bug).
    # Seam status comes from the pre-merge classification, mapped
    # through the same remap.
    seam_raw_after = {remap[s] for s in prelim_seams if remap.get(s, 0)}
    labels, id_mapping = dense_renumber(labels)
    inv_mapping = {old: new for new, old in id_mapping.items()}
    seam_dense = {inv_mapping[s] for s in seam_raw_after if s in inv_mapping}
    areas = np.bincount(labels.ravel())
    regions = [
        {
            "id": int(dense_id),
            "kind": "seam" if dense_id in seam_dense else "panel",
            "areaPx": int(areas[dense_id]),
        }
        for dense_id in range(1, len(areas))
        if areas[dense_id] > 0
    ]
    has_seams = any(r["kind"] == "seam" for r in regions)

    web_ready = len(reasons) == 0
    summary = {
        "slug": slug,
        "rev": args.rev,
        "webReady": web_ready,
        "printOnly": not web_ready,
        "regionCount": len(regions),
        "seamCount": int(has_seams and sum(1 for r in regions if r["kind"] == "seam")),
        "speckCount": speck_count,
        "speckPx": speck_px,
        "speckFraction": round(float(speck_fraction), 6),
        "gapPassesUsed": passes_used,
        "thresholdMode": mode_used,
        "diagnostics": diag,
        "expectedRegions": args.expected_regions,
        "expectedSeams": args.expected_seams,
        "reasons": reasons,
        "width": int(w),
        "height": int(h),
    }

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    qa_dir = Path(args.qa_dir)
    qa_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "schema": 1,
        "slug": slug,
        "rev": args.rev,
        "title": args.title or slug.replace("-", " ").title(),
        "subject": args.subject or "uncategorized",
        "style": args.style or "line-art",
        "width": int(w),
        "height": int(h),
        "regionCount": len(regions),
        "hasSeams": has_seams,
        "webReady": web_ready,
        "printOnly": not web_ready,
        "regions": regions,
    }
    if args.printable_slug:
        manifest["printableSlug"] = args.printable_slug
    (out_dir / "regions.json").write_text(json.dumps(manifest, indent=2) + "\n")

    # RGB label map: exact ids, hard edges (no anti-aliasing by construction).
    rgb = np.zeros((h, w, 3), dtype=np.uint8)
    rgb[..., 0] = (labels >> 16) & 0xFF
    rgb[..., 1] = (labels >> 8) & 0xFF
    rgb[..., 2] = labels & 0xFF
    Image.fromarray(rgb, "RGB").save(out_dir / "label-map.png", optimize=True)

    # Lossless outline overlay: ink black on transparency.
    outline = np.zeros((h, w, 4), dtype=np.uint8)
    outline[final_ink] = (0, 0, 0, 255)
    Image.fromarray(outline, "RGBA").save(out_dir / "outline.webp", lossless=True)

    contact_sheet(gray, final_ink, labels, seam_dense, summary, qa_dir / "qa-contact-sheet.png")
    (qa_dir / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    return summary


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="pipeline.py")
    sub = parser.add_subparsers(dest="command", required=True)
    seg = sub.add_parser("segment", help="Segment a line-art sheet")
    seg.add_argument("input")
    seg.add_argument("--slug", required=True)
    seg.add_argument("--out", default=None, help="output dir (default public/studio/art/<slug>/)")
    seg.add_argument("--qa-dir", default=None, help="QA output dir (default pipeline/qa/<slug>/)")
    seg.add_argument("--rev", type=int, default=1)
    seg.add_argument("--title")
    seg.add_argument("--subject")
    seg.add_argument("--style")
    seg.add_argument("--printable-slug")
    seg.add_argument("--threshold", choices=["otsu", "adaptive", "auto"], default="auto")
    seg.add_argument("--max-gap-passes", type=int, default=2)
    seg.add_argument("--expected-regions", type=int)
    seg.add_argument("--expected-seams", type=int)
    args = parser.parse_args(argv)
    if args.command == "segment":
        if args.max_gap_passes > MAX_GAP_PASSES_LIMIT or args.max_gap_passes < 0:
            parser.error("--max-gap-passes must be between 0 and 2")
        if args.rev < 1:
            parser.error("--rev must be >= 1")
        args.out = args.out or f"public/studio/art/{args.slug}"
        args.qa_dir = args.qa_dir or f"pipeline/qa/{args.slug}"
        summary = segment(args)
        print(json.dumps(summary))
        return 0
    return 2


if __name__ == "__main__":
    sys.exit(main())
