#!/usr/bin/env python3
"""Generate the 5-sheet Studio pilot sources and segment each one.

Sources:   pipeline/sources/<slug>.png   (+ pipeline/pilot-manifest.json)
Runner:    python3 pipeline/run_pilot.py [--sheet SLUG]

Four sheets publish to public/studio/art/<slug>/; the deliberately leaky
sheet is QA-only and writes to pipeline/pilot-output/<slug>/ so the
print-only demotion path is exercised without publishing a broken sheet.
Expected region/seam counts live in pilot-manifest.json and are passed to
pipeline.py as the leak QA gate (pipeline.md §6).
"""

import json
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "pipeline" / "sources"
MANIFEST_PATH = ROOT / "pipeline" / "pilot-manifest.json"
INK = 0
PAPER = 255


def canvas(size):
    img = Image.new("L", (size, size), PAPER)
    return img, ImageDraw.Draw(img)


def polar(cx, cy, r, deg):
    rad = math.radians(deg)
    return (cx + r * math.cos(rad), cy + r * math.sin(rad))


def add_specks(draw, rng_points):
    for x, y in rng_points:
        draw.point((int(x), int(y)), fill=PAPER)


def leaf_polygon(base, tip, width, steps=24):
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    length = math.hypot(dx, dy) or 1.0
    px, py = -dy / length, dx / length
    left, right = [], []
    for i in range(steps + 1):
        t = i / steps
        cx = bx + dx * t
        cy = by + dy * t
        half = width * math.sin(math.pi * t) ** 0.8
        left.append((cx + px * half, cy + py * half))
        right.append((cx - px * half, cy - py * half))
    return left + right[::-1]


def stained_glass_sun():
    img, d = canvas(2000)
    cx = cy = 1000
    for r in (880, 700, 520, 340, 150):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=10)
    seam_spokes = set(range(0, 360, 60))
    for deg in range(0, 360, 30):
        p1 = polar(cx, cy, 150, deg)
        p2 = polar(cx, cy, 880, deg)
        d.line([p1, p2], fill=INK, width=9)
        if deg in seam_spokes:
            # Parallel strip line starts inside the hub circle (r=120) so
            # the hub arc closes the innermost strip segment.
            rad = math.radians(deg)
            ox, oy = -math.sin(rad) * 30, math.cos(rad) * 30
            q1 = polar(cx, cy, 120, deg)
            d.line([(q1[0] + ox, q1[1] + oy), (p2[0] + ox, p2[1] + oy)], fill=INK, width=9)
    # Sun face inside the hub circle.
    for ex in (945, 1055):
        d.ellipse([ex - 26, 965, ex + 26, 1017], outline=INK, width=7)
    d.arc([955, 1000, 1045, 1090], start=15, end=165, fill=INK, width=7)
    # Deliberate 1px paper specks inside thick rings (speck-merge exercise).
    pts = []
    for i in range(40):
        ang = i * 137.5
        r = 700 if i % 2 == 0 else 520
        pts.append(polar(cx, cy, r, ang))
    add_specks(d, pts)
    return img


def mandala_garden():
    size = 2200
    img, d = canvas(size)
    cx = cy = size // 2
    for r in (940, 798, 770, 600, 458, 430, 260, 120):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=8)

    def band_spokes(r1, r2, step, width, offset=0):
        for deg in range(offset, 360, step):
            d.line([polar(cx, cy, r1, deg), polar(cx, cy, r2, deg)], fill=INK, width=width)

    band_spokes(600, 770, 15, 6)
    band_spokes(798, 940, 10, 6, offset=5)
    # Petals with midribs between r=260 and r=430.
    for k in range(16):
        deg = k * 22.5
        tip = polar(cx, cy, 430, deg)
        base = polar(cx, cy, 260, deg)
        d.polygon(leaf_polygon(base, tip, 88), outline=INK, width=7)
        d.line([base, tip], fill=INK, width=5)
    # Small circles in the 458-600 band.
    for k in range(12):
        deg = k * 30 + 15
        x, y = polar(cx, cy, 529, deg)
        d.ellipse([x - 38, y - 38, x + 38, y + 38], outline=INK, width=7)
    # Ink dots in the outer band (ink islands; paper stays connected).
    for k in range(24):
        deg = k * 15
        x, y = polar(cx, cy, 869, deg)
        d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=INK)
    # Hub flower: centre circle + 8 small petals inside r=120.
    for k in range(8):
        deg = k * 45
        tip = polar(cx, cy, 118, deg)
        base = polar(cx, cy, 30, deg)
        d.polygon(leaf_polygon(base, tip, 30), outline=INK, width=5)
    pts = []
    for i in range(24):
        pts.append(polar(cx, cy, 600, i * 149.0))
    add_specks(d, pts)
    return img


def botanical_leaves():
    img, d = canvas(2000)
    d.rounded_rectangle([80, 80, 1920, 1920], radius=36, outline=INK, width=9)
    stem = [(1000, 1880), (985, 1600), (1030, 1300), (990, 1000), (1025, 700), (1000, 430), (1010, 240)]
    d.line(stem, fill=INK, width=9, joint="curve")
    leaf_specs = [
        ((1010, 1500), (560, 1330), 120), ((1015, 1420), (1480, 1240), 120),
        ((1005, 1150), (540, 980), 110), ((1000, 1080), (1500, 900), 110),
        ((1015, 820), (580, 660), 95), ((1010, 760), (1460, 600), 95),
    ]
    for base, tip, wdt in leaf_specs:
        poly = leaf_polygon(base, tip, wdt)
        d.polygon(poly, outline=INK, width=8)
        d.line([base, tip], fill=INK, width=6)
        # Side veins from midrib toward the edge.
        bx, by = base; tx, ty = tip
        for t in (0.35, 0.55, 0.75):
            mx, my = bx + (tx - bx) * t, by + (ty - by) * t
            dx, dy = tx - bx, ty - by
            ln = math.hypot(dx, dy) or 1.0
            px, py = -dy / ln, dx / ln
            vein_len = wdt * math.sin(math.pi * t) ** 0.8 * 1.02  # overshoot into the leaf outline so cells enclose
            d.line([(mx, my), (mx + px * vein_len, my + py * vein_len)], fill=INK, width=4)
            d.line([(mx, my), (mx - px * vein_len, my - py * vein_len)], fill=INK, width=4)
    # Berry cluster (top right).
    for bx, by in ((1420, 330), (1505, 395), (1405, 440)):
        d.ellipse([bx - 52, by - 52, bx + 52, by + 52], outline=INK, width=8)
    d.line([(1300, 520), (1440, 380)], fill=INK, width=6)
    # Simple flower (top left): centre + petal circles.
    fx, fy = 520, 360
    d.ellipse([fx - 58, fy - 58, fx + 58, fy + 58], outline=INK, width=8)
    for k in range(6):
        x, y = polar(fx, fy, 105, k * 60)
        d.ellipse([x - 52, y - 52, x + 52, y + 52], outline=INK, width=7)
    # Ground + grass.
    d.line([(220, 1780), (1780, 1780)], fill=INK, width=8)
    for gx in (420, 700, 1250, 1560):
        d.arc([gx - 60, 1660, gx + 60, 1790], start=200, end=340, fill=INK, width=6)
    return img


def owl_on_branch():
    img, d = canvas(2000)
    # Moon + stars.
    d.ellipse([1450, 180, 1750, 480], outline=INK, width=9)
    d.ellipse([1560, 150, 1840, 450], fill=PAPER)
    d.ellipse([1560, 150, 1840, 450], outline=INK, width=9)
    for sx, sy in ((320, 300), (560, 180), (250, 560), (1700, 700)):
        d.polygon([(sx, sy - 46), (sx + 13, sy - 13), (sx + 46, sy), (sx + 13, sy + 13),
                   (sx, sy + 46), (sx - 13, sy + 13), (sx - 46, sy), (sx - 13, sy - 13)],
                  outline=INK, width=6)
    # Branch.
    d.line([(260, 1520), (900, 1460), (1740, 1380)], fill=INK, width=16, joint="curve")
    d.line([(1150, 1430), (1380, 1240)], fill=INK, width=9)
    # Body + belly.
    d.ellipse([690, 620, 1320, 1570], outline=INK, width=11)
    d.ellipse([830, 1060, 1190, 1460], outline=INK, width=8)
    # Ear tufts.
    d.polygon([(760, 700), (700, 520), (880, 620)], outline=INK, width=9)
    d.polygon([(1250, 700), (1310, 520), (1130, 620)], outline=INK, width=9)
    # Eyes with pupils.
    for ex in (855, 1155):
        d.ellipse([ex - 98, 800, ex + 98, 996], outline=INK, width=9)
        d.ellipse([ex - 36, 862, ex + 36, 934], fill=INK)
    # Beak.
    d.polygon([(960, 1010), (1050, 1010), (1005, 1054)], outline=INK, width=8)  # tip stops above belly arc; crossing it pinched a 5px sliver (PR #3 check)
    # Wing arcs.
    d.arc([640, 950, 880, 1400], start=100, end=250, fill=INK, width=8)
    d.arc([1130, 950, 1370, 1400], start=290, end=80, fill=INK, width=8)
    # Feet gripping the branch.
    for fx in (920, 1090):
        d.line([(fx, 1450), (fx, 1500)], fill=INK, width=8)
        d.line([(fx - 34, 1506), (fx + 34, 1506)], fill=INK, width=8)
    # Tail feathers below the branch line.
    for tx in (880, 960, 1040, 1120):
        d.line([(tx, 1560), (tx - 16, 1660)], fill=INK, width=8)
    return img


def broken_sun():
    img, d = canvas(2000)
    cx = cy = 1000
    d.rounded_rectangle([90, 90, 1910, 1910], radius=32, outline=INK, width=10)
    for r in (880, 640, 380, 180):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=10)
    for deg in range(0, 360, 45):
        d.line([polar(cx, cy, 180, deg), polar(cx, cy, 880, deg)], fill=INK, width=9)
    # Deliberate leaks: erase a chunk of the r=640 ring and a spoke segment.
    gx, gy = polar(cx, cy, 640, 40)
    d.rectangle([gx - 55, gy - 55, gx + 55, gy + 55], fill=PAPER)
    sx, sy = polar(cx, cy, 510, 135)
    d.rectangle([sx - 30, sy - 30, sx + 30, sy + 30], fill=PAPER)
    return img


BUILDERS = {
    "stained-glass-sun": stained_glass_sun,
    "mandala-garden": mandala_garden,
    "botanical-leaves": botanical_leaves,
    "owl-on-branch": owl_on_branch,
    "broken-sun-pilot": broken_sun,
}

DEFAULT_MANIFEST = {
    "stained-glass-sun": {"title": "Stained Glass Sun", "subject": "abstract", "style": "stained-glass",
                          "expected_regions": 75, "expected_seams": 24, "publish": True},
    "mandala-garden": {"title": "Mandala Garden", "subject": "botanical", "style": "mandala",
                       "expected_regions": 173, "expected_seams": 2, "publish": True},
    "botanical-leaves": {"title": "Botanical Leaves", "subject": "botanical", "style": "botanical",
                         "expected_regions": 66, "expected_seams": 0, "publish": True, "rev": 2},
    "owl-on-branch": {"title": "Owl on a Branch", "subject": "animals", "style": "storybook",
                      "expected_regions": 16, "expected_seams": 1, "publish": True, "rev": 2},
    "broken-sun-pilot": {"title": "Broken Sun (pilot)", "subject": "abstract", "style": "stained-glass",
                         "expected_regions": 26, "expected_seams": 0, "publish": False},
}


def write_sources(manifest):
    SOURCES.mkdir(parents=True, exist_ok=True)
    for slug, builder in BUILDERS.items():
        img = builder()
        img.save(SOURCES / f"{slug}.png", optimize=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n")


def load_manifest():
    if MANIFEST_PATH.exists():
        return json.loads(MANIFEST_PATH.read_text())
    return DEFAULT_MANIFEST


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    only = None
    if "--sheet" in argv:
        only = argv[argv.index("--sheet") + 1]
    manifest = load_manifest()
    if not MANIFEST_PATH.exists() or any(not (SOURCES / f"{slug}.png").exists() for slug in BUILDERS):
        write_sources(manifest)
    results = []
    for slug, meta in manifest.items():
        if only and slug != only:
            continue
        cmd = [
            sys.executable, str(ROOT / "pipeline.py"), "segment", str(SOURCES / f"{slug}.png"),
            "--slug", slug, "--title", meta["title"], "--subject", meta["subject"], "--style", meta["style"],
            "--rev", str(meta.get("rev", 1)),
        ]
        if not meta.get("publish", True):
            cmd += ["--out", f"pipeline/pilot-output/{slug}"]
        if meta.get("expected_regions") is not None:
            cmd += ["--expected-regions", str(meta["expected_regions"])]
        if meta.get("expected_seams") is not None:
            cmd += ["--expected-seams", str(meta["expected_seams"])]
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if proc.returncode != 0:
            print(f"{slug}: FAILED\n{proc.stderr}", file=sys.stderr)
            return 1
        summary = json.loads(proc.stdout.strip().splitlines()[-1])
        results.append(summary)
        verdict = "webReady" if summary["webReady"] else "print-only"
        print(f"{slug}: {verdict} regions={summary['regionCount']} seams={summary['seamCount']} "
              f"specks={summary['speckCount']} passes={summary['gapPassesUsed']} "
              f"threshold={summary['thresholdMode']} reasons={summary['reasons'] or 'clean'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
