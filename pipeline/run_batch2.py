#!/usr/bin/env python3
"""Generate the 4-sheet Studio wave-2 sources and segment each one.

Sources:   pipeline/sources/<slug>.png
Runner:    python3 pipeline/run_batch2.py [--sheet SLUG]

All four sheets publish to public/studio/art/<slug>/. Designs are strictly
original procedural line art with chunky closed regions only: no parallel
strip lines, no overlapping outlines that pinch slivers, and every closed
decorative shape is either well under the 96px seam-length floor or wide
enough (width metric > ~30px) to stay a panel. Expected region/seam counts
in MANIFEST are the leak QA gate (pipeline.md §6); seams must be 0 so the
workspace "Fill all seams" shortcut is a no-op status message on these.
"""

import json
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "pipeline" / "sources"
INK = 0
PAPER = 255
FRAME = [80, 80, 1920, 1920]


def canvas(size=2000):
    img = Image.new("L", (size, size), PAPER)
    return img, ImageDraw.Draw(img)


def polar(cx, cy, r, deg):
    rad = math.radians(deg)
    return (cx + r * math.cos(rad), cy + r * math.sin(rad))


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


def star(draw, sx, sy, half=44, width=6):
    draw.polygon(
        [(sx, sy - half), (sx + 13, sy - 13), (sx + half, sy), (sx + 13, sy + 13),
         (sx, sy + half), (sx - 13, sy + 13), (sx - half, sy), (sx - 13, sy - 13)],
        outline=INK, width=width,
    )


def cloud(draw, cx, cy, w, h=None, width=8):
    """Closed bumpy cloud outline: three top arcs over a flat bottom.

    `cy` is the flat bottom baseline. Arcs sweep 180°→360° so sine is
    negative (upward on screen) — the bump tops, never bowls.
    """
    radii = [w * 0.16, w * 0.215, w * 0.16]
    centres = []
    x = cx - sum(radii) + radii[0]
    for i, r in enumerate(radii):
        centres.append((x, r))
        if i + 1 < len(radii):
            x += r + radii[i + 1]  # adjacent arcs meet exactly at the baseline
    pts = []
    for bx, r in centres:
        for i in range(13):
            rad = math.radians(180 + i * 15)
            pts.append((bx + r * math.cos(rad), cy + r * math.sin(rad)))
    pts.append((cx - w / 2, cy))
    draw.polygon(pts, outline=INK, width=width)


def rounded_rect(draw, box, radius, width=9):
    draw.rounded_rectangle(box, radius=radius, outline=INK, width=width)


def frame(draw):
    rounded_rect(draw, FRAME, 36, width=9)


# ------------------------------------------------------------- lighthouse

def cozy_lighthouse():
    img, d = canvas()
    frame(d)
    cloud(d, 430, 360, 520)
    cloud(d, 1250, 230, 320)
    # Sun: ring + inner circle (annulus is a chunky panel, not a seam).
    d.ellipse([1620 - 110, 330 - 110, 1620 + 110, 330 + 110], outline=INK, width=9)
    d.ellipse([1620 - 62, 330 - 62, 1620 + 62, 330 + 62], outline=INK, width=8)
    for deg in range(0, 360, 45):
        d.line([polar(1620, 330, 140, deg), polar(1620, 330, 195, deg)], fill=INK, width=7)
    for sx, sy in ((300, 620), (1760, 640), (420, 900)):
        star(d, sx, sy)

    # Lamp beams (closed triangles attached to the lamp-room sides).
    d.polygon([(800, 600), (800, 720), (430, 820), (430, 680)], outline=INK, width=9)
    d.polygon([(1200, 600), (1200, 720), (1570, 820), (1570, 680)], outline=INK, width=9)
    # Lamp room with one mullion; lamp circle sits inside the left pane.
    d.rectangle([800, 560, 1200, 760], outline=INK, width=10)
    d.line([(1000, 560), (1000, 760)], fill=INK, width=8)
    d.ellipse([900 - 70, 660 - 70, 900 + 70, 660 + 70], outline=INK, width=9)
    # Roof cap + finial.
    d.polygon([(760, 560), (1240, 560), (1120, 430), (880, 430)], outline=INK, width=10)
    d.ellipse([1000 - 30, 400 - 30, 1000 + 30, 400 + 30], outline=INK, width=8)

    # Tapered tower with three band lines edge-to-edge.
    tower = [(830, 760), (1170, 760), (1260, 1500), (740, 1500)]
    d.polygon(tower, outline=INK, width=11)
    for y in (950, 1150, 1330):
        t = (y - 760) / 740.0
        xl = 830 - 90 * t
        xr = 1170 + 90 * t
        d.line([(xl, y), (xr, y)], fill=INK, width=9)
    # Arched door inside the bottom band (fully enclosed, clear of edges).
    door_pts = []
    for i in range(13):
        door_pts.append(polar(1000, 1420, 62, 180 + i * 15))
    door_pts += [(1062, 1472), (938, 1472)]
    d.polygon(door_pts, outline=INK, width=9)
    # Windows centred in the two middle bands.
    rounded_rect(d, [925, 1015, 1075, 1095], 18, width=8)
    rounded_rect(d, [925, 1210, 1075, 1290], 18, width=8)

    # Ground line coincident with the tower base, then two sea dividers.
    d.line([(89, 1500), (1911, 1500)], fill=INK, width=9)
    for base_y in (1740, 1862):
        wave = [(89 + (1911 - 89) * i / 44, base_y + 26 * math.sin(i * 1.15)) for i in range(45)]
        d.line(wave, fill=INK, width=8, joint="curve")
    # Rocks resting on the ground line.
    for pts in (
        [(300, 1500), (320, 1380), (430, 1340), (540, 1400), (560, 1500)],
        [(1440, 1500), (1460, 1400), (1570, 1340), (1680, 1380), (1700, 1500)],
    ):
        d.polygon(pts, outline=INK, width=9)
    # Sailboat fully inside the middle sea band (below the ground line).
    d.line([(530, 1520), (530, 1608)], fill=INK, width=8)
    d.polygon([(530, 1530), (530, 1608), (640, 1608)], outline=INK, width=8)
    d.polygon([(425, 1608), (635, 1608), (595, 1670), (465, 1670)], outline=INK, width=9)
    # Grass tufts on the ground line.
    for gx in (700, 1320):
        d.polygon(leaf_polygon((gx, 1500), (gx - 14, 1412), 34), outline=INK, width=7)
    return img


# ------------------------------------------------------------- terrarium

def terrarium_jar():
    img, d = canvas()
    frame(d)
    for sx, sy in ((320, 330), (1680, 300), (1760, 700)):
        star(d, sx, sy, half=40)
    # Knob + lid + rim (shared edges, no pockets). No hanging string: a
    # frame-to-knob line would split the sky paper into two regions.
    d.ellipse([945, 360, 1055, 470], outline=INK, width=9)
    d.polygon([(610, 600), (1390, 600), (1300, 470), (700, 470)], outline=INK, width=10)
    d.rectangle([580, 600, 1420, 720], outline=INK, width=10)
    # Jar body; bottom edge coincident with the table line.
    rounded_rect(d, [620, 720, 1380, 1700], 110, width=11)
    d.line([(89, 1700), (1911, 1700)], fill=INK, width=9)
    # Soil zone divider edge-to-edge inside the jar.
    soil = [(622, 1452), (830, 1438), (1080, 1460), (1378, 1442)]
    d.line(soil, fill=INK, width=9, joint="curve")
    for px, py in ((790, 1590), (1010, 1615), (1230, 1590)):
        d.ellipse([px - 72, py - 40, px + 72, py + 40], outline=INK, width=8)
    # Central sprout: stem + three leaves, each split by its midrib.
    # Leaf placements are spread so no outlines cross: left leaf clears
    # the rosette, right leaf clears the mushroom, top leaf clears both.
    d.line([(1100, 1460), (1100, 1010)], fill=INK, width=9)
    leaf_specs = [
        ((1100, 1230), (850, 1075), 110),
        ((1100, 1150), (1340, 1005), 110),
        ((1100, 1010), (1100, 825), 100),
    ]
    for base, tip, wdt in leaf_specs:
        d.polygon(leaf_polygon(base, tip, wdt), outline=INK, width=8)
        d.line([base, tip], fill=INK, width=6)
    # Little cactus, lower left inside the jar: rounded body + two arm
    # polygons whose stubs cross the body wall in chunky steps (no lenses).
    rounded_rect(d, [752, 1175, 832, 1452], 38, width=9)
    d.polygon([(695, 1235), (745, 1235), (745, 1295), (795, 1295), (795, 1345), (695, 1345)],
              outline=INK, width=8)
    d.polygon([(845, 1265), (895, 1265), (895, 1375), (795, 1375), (795, 1325), (845, 1325)],
              outline=INK, width=8)
    star(d, 792, 1145, half=30, width=6)
    for sx_, sy_ in ((754, 1240), (754, 1400), (812, 1240), (812, 1400)):
        d.line([(sx_, sy_), (sx_ + 18, sy_)], fill=INK, width=6)
    # Little mushroom, lower right inside the jar (stem base on the soil).
    d.rectangle([1185, 1340, 1265, 1450], outline=INK, width=8)
    cap_pts = [polar(1225, 1340, 105, 180 + i * 15) for i in range(13)]
    d.polygon(cap_pts, outline=INK, width=8)
    d.ellipse([1225 - 22, 1298 - 22, 1225 + 22, 1298 + 22], outline=INK, width=6)
    # Grass sprigs standing on the table outside the jar.
    for gx, tipx in ((320, 285), (1680, 1715)):
        d.polygon(leaf_polygon((gx, 1700), (tipx, 1545), 42), outline=INK, width=7)
    return img


# ------------------------------------------------------------- cottage

def mushroom_cottage():
    img, d = canvas()
    frame(d)
    # Crescent moon (paper cut) + butterfly, top corners.
    d.ellipse([1545, 255, 1755, 465], outline=INK, width=9)
    d.ellipse([1610, 225, 1800, 435], fill=PAPER)
    d.ellipse([1610, 225, 1800, 435], outline=INK, width=9)
    bcx, bcy = 440, 470
    for base, tip, wdt in (
        ((bcx, 425), (240, 365), 60), ((bcx, 425), (640, 365), 60),
        ((bcx, 515), (300, 590), 48), ((bcx, 515), (580, 590), 48),
    ):
        d.polygon(leaf_polygon(base, tip, wdt), outline=INK, width=8)
    d.line([(bcx, 385), (bcx, 555)], fill=INK, width=10)
    # Ink thorax covers the wing base points so no crossing lenses form.
    d.ellipse([bcx - 24, bcy - 52, bcx + 24, bcy + 52], fill=INK)
    d.line([(bcx, 390), (bcx - 55, 310)], fill=INK, width=6)
    d.line([(bcx, 390), (bcx + 55, 310)], fill=INK, width=6)
    d.ellipse([bcx - 68, 297, bcx - 42, 323], fill=INK)
    d.ellipse([bcx + 42, 297, bcx + 68, 323], fill=INK)

    # Cap dome + underside band + spots fully below the band arc.
    # Angles sweep 180°→360° so sine is negative: a dome, never a bowl.
    cap_pts = []
    for i in range(19):
        rad = math.radians(180 + i * 10)
        cap_pts.append((1000 + 560 * math.cos(rad), 820 + 380 * math.sin(rad)))
    d.polygon(cap_pts, outline=INK, width=11)
    band_pts = []
    for i in range(19):
        rad = math.radians(180 + i * 10)
        band_pts.append((1000 + 470 * math.cos(rad), 820 + 300 * math.sin(rad)))
    d.line(band_pts, fill=INK, width=9)
    for sx, sy, sr in ((720, 665, 60), (1080, 600, 58), (1340, 690, 50), (900, 745, 38)):
        d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], outline=INK, width=8)

    # House walls from the cap underside to the ground line.
    d.line([(640, 820), (640, 1620)], fill=INK, width=11)
    d.line([(1360, 820), (1360, 1620)], fill=INK, width=11)
    d.line([(89, 1620), (1911, 1620)], fill=INK, width=9)
    # Arched door (bottom edge coincident with the ground line).
    door_pts = [polar(1000, 1330, 120, 180 + i * 12) for i in range(16)]
    door_pts += [(1120, 1620), (880, 1620)]
    d.polygon(door_pts, outline=INK, width=10)
    d.ellipse([1062 - 22, 1480 - 22, 1062 + 22, 1480 + 22], outline=INK, width=6)
    # Round windows with cross mullions.
    for wx in (790, 1210):
        d.ellipse([wx - 95, 1080 - 95, wx + 95, 1080 + 95], outline=INK, width=9)
        d.line([(wx - 95, 1080), (wx + 95, 1080)], fill=INK, width=7)
        d.line([(wx, 1080 - 95), (wx, 1080 + 95)], fill=INK, width=7)

    # Bushes with berry dots, bottom edges on the ground line.
    for pts, berries in (
        ([(190, 1620), (200, 1520), (260, 1460), (340, 1490), (400, 1425), (470, 1470), (540, 1500), (565, 1620)],
         [(320, 1545), (450, 1565)]),
        ([(1435, 1620), (1460, 1500), (1530, 1470), (1600, 1425), (1660, 1490), (1740, 1460), (1800, 1520), (1810, 1620)],
         [(1550, 1565), (1680, 1545)]),
    ):
        d.polygon(pts, outline=INK, width=9)
        for bx, by in berries:
            d.ellipse([bx - 28, by - 28, bx + 28, by + 28], outline=INK, width=7)
    # Tulip left of the door: one cup region + centre-petal arc + leaves.
    fx = 430
    d.polygon(
        [(375, 1695), (400, 1760), (430, 1785), (460, 1760), (485, 1695),
         (460, 1725), (430, 1700), (400, 1725)],
        outline=INK, width=8,
    )
    d.arc([392, 1682, 468, 1782], start=15, end=165, fill=INK, width=7)
    d.line([(fx, 1785), (fx, 1885)], fill=INK, width=8)
    d.polygon(leaf_polygon((fx, 1855), (350, 1790), 34), outline=INK, width=7)
    d.polygon(leaf_polygon((fx, 1875), (510, 1815), 36), outline=INK, width=7)
    for gx in (640, 1380, 1660):
        gy = 1780 if gx == 1660 else 1760
        d.polygon(leaf_polygon((gx, gy + 120), (gx - 10, gy - 40), 36), outline=INK, width=7)
    # Stepping stones below the door.
    d.ellipse([1000 - 110, 1730 - 42, 1000 + 110, 1730 + 42], outline=INK, width=8)
    d.ellipse([1000 - 130, 1860 - 48, 1000 + 130, 1860 + 48], outline=INK, width=8)
    return img


# ------------------------------------------------------------- koi

def koi_body(draw, head, tailbase, halfwidth):
    """Lens-shaped geometric koi body; returns (left_pts, right_pts, axis pts)."""
    hx, hy = head
    tx, ty = tailbase
    dx, dy = tx - hx, ty - hy
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    vx, vy = -uy, ux
    left, right, axis = [], [], []
    steps = 24
    for i in range(steps + 1):
        t = i / steps
        cx = hx + dx * t
        cy = hy + dy * t
        wdt = halfwidth * math.sin(math.pi * (0.06 + 0.88 * t)) ** 0.75
        axis.append((cx, cy))
        left.append((cx + vx * wdt, cy + vy * wdt))
        right.append((cx - vx * wdt, cy - vy * wdt))
    draw.polygon(left + right[::-1], outline=INK, width=10)
    return left, right, axis, (ux, uy), (vx, vy)


def geometric_koi():
    img, d = canvas()
    frame(d)
    # Main koi, diagonal head (top-left) to tail (bottom-right).
    left, right, axis, u, v = koi_body(d, (650, 650), (1300, 1250), 235)
    def at(t, off):
        idx = min(24, max(0, round(t * 24)))
        ax, ay = axis[idx]
        return (ax + v[0] * off, ay + v[1] * off)
    def side_point(t, side_pts):
        idx = min(24, max(0, round(t * 24)))
        return side_pts[idx]
    # Facet dividers edge-to-edge.
    for t in (0.18, 0.32, 0.52, 0.72):
        d.line([side_point(t, left), side_point(t, right)], fill=INK, width=8)
    # Eye near the head.
    ex, ey = at(0.10, 55)
    d.ellipse([ex - 34, ey - 34, ex + 34, ey + 34], outline=INK, width=8)
    d.ellipse([ex - 9, ey - 9, ex + 9, ey + 9], fill=INK)
    # Chunky spots centred inside facet segments (clear of facet lines).
    for t, off, sr in ((0.25, 0, 52), (0.42, 45, 70), (0.62, -45, 70), (0.86, 20, 55)):
        sx, sy = at(t, off)
        d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], outline=INK, width=8)
    # Forked tail: two triangles sharing the tail-base-to-notch edge.
    tb = axis[-1]
    notch = (tb[0] + u[0] * 150, tb[1] + u[1] * 150)
    tip1 = (tb[0] + u[0] * 230 + v[0] * 280, tb[1] + u[1] * 230 + v[1] * 280)
    tip2 = (tb[0] + u[0] * 230 - v[0] * 280, tb[1] + u[1] * 230 - v[1] * 280)
    d.polygon([tb, tip1, notch], outline=INK, width=9)
    d.polygon([tb, notch, tip2], outline=INK, width=9)

    # Small companion koi, top-right.
    s_left, s_right, s_axis, su, sv = koi_body(d, (1330, 460), (1640, 640), 100)
    smid = s_axis[12]
    d.line([s_left[12], s_right[12]], fill=INK, width=7)
    sex, sey = s_axis[3]
    d.ellipse([sex - 18, sey - 18, sex + 18, sey + 18], fill=INK)
    stb = s_axis[-1]
    snotch = (stb[0] + su[0] * 80, stb[1] + su[1] * 80)
    stip1 = (stb[0] + su[0] * 130 + sv[0] * 130, stb[1] + su[1] * 130 + sv[1] * 130)
    stip2 = (stb[0] + su[0] * 130 - sv[0] * 130, stb[1] + su[1] * 130 - sv[1] * 130)
    d.polygon([stb, stip1, snotch], outline=INK, width=8)
    d.polygon([stb, snotch, stip2], outline=INK, width=8)

    # Pond flower, bottom-left: six separate petal circles around an
    # ink heart (petals neither touch nor lens; white gaps between them).
    lcx, lcy = 430, 1660
    for k in range(6):
        px_, py_ = polar(lcx, lcy, 115, k * 60 + 30)
        d.ellipse([px_ - 55, py_ - 55, px_ + 55, py_ + 55], outline=INK, width=8)
    d.ellipse([lcx - 45, lcy - 45, lcx + 45, lcy + 45], fill=INK)
    # Lily pad with sector veins + bud standing on its rim, bottom-right.
    pcx, pcy, pr = 1680, 1620, 200
    d.pieslice([pcx - pr, pcy - pr, pcx + pr, pcy + pr], start=35, end=335, outline=INK, width=9)
    for deg in (90, 170, 260):
        d.line([(pcx, pcy), polar(pcx, pcy, pr - 6, deg)], fill=INK, width=6)
    d.polygon(leaf_polygon((1620, 1435), (1620, 1260), 52), outline=INK, width=8)
    # Ripple rings top-left + one ellipse bottom-centre.
    d.ellipse([450 - 260, 400 - 85, 450 + 260, 400 + 85], outline=INK, width=8)
    d.ellipse([450 - 150, 400 - 50, 450 + 150, 400 + 50], outline=INK, width=7)
    d.ellipse([900 - 210, 1780 - 68, 900 + 210, 1780 + 68], outline=INK, width=8)
    # Bubbles + reeds from the bottom frame edge.
    for bx, by, br in ((1150, 420, 38), (1250, 330, 26), (700, 1500, 30)):
        d.ellipse([bx - br, by - br, bx + br, by + br], outline=INK, width=7)
    d.polygon(leaf_polygon((1350, 1911), (1335, 1720), 40), outline=INK, width=8)
    return img


BUILDERS = {
    "cozy-lighthouse": cozy_lighthouse,
    "terrarium-jar": terrarium_jar,
    "mushroom-cottage": mushroom_cottage,
    "geometric-koi": geometric_koi,
}

MANIFEST = {
    "cozy-lighthouse": {"title": "Cozy Lighthouse", "subject": "scene", "style": "storybook",
                        "expected_regions": 35, "expected_seams": 0, "publish": True},
    "terrarium-jar": {"title": "Terrarium Jar", "subject": "botanical", "style": "storybook",
                      "expected_regions": 31, "expected_seams": 0, "publish": True},
    "mushroom-cottage": {"title": "Mushroom Cottage", "subject": "scene", "style": "storybook",
                         "expected_regions": 39, "expected_seams": 0, "publish": True},
    "geometric-koi": {"title": "Geometric Koi", "subject": "animals", "style": "geometric",
                      "expected_regions": 36, "expected_seams": 0, "publish": True},
}


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    only = None
    if "--sheet" in argv:
        only = argv[argv.index("--sheet") + 1]
    SOURCES.mkdir(parents=True, exist_ok=True)
    for slug, builder in BUILDERS.items():
        if only and slug != only:
            continue
        builder().save(SOURCES / f"{slug}.png", optimize=True)
        meta = MANIFEST[slug]
        cmd = [
            sys.executable, str(ROOT / "pipeline.py"), "segment", str(SOURCES / f"{slug}.png"),
            "--slug", slug, "--title", meta["title"], "--subject", meta["subject"], "--style", meta["style"],
            "--rev", str(meta.get("rev", 1)),
        ]
        if meta.get("expected_regions") is not None:
            cmd += ["--expected-regions", str(meta["expected_regions"])]
        if meta.get("expected_seams") is not None:
            cmd += ["--expected-seams", str(meta["expected_seams"])]
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if proc.returncode != 0:
            print(f"{slug}: FAILED\n{proc.stderr}", file=sys.stderr)
            return 1
        summary = json.loads(proc.stdout.strip().splitlines()[-1])
        verdict = "webReady" if summary["webReady"] else "print-only"
        print(f"{slug}: {verdict} regions={summary['regionCount']} seams={summary['seamCount']} "
              f"specks={summary['speckCount']} passes={summary['gapPassesUsed']} "
              f"threshold={summary['thresholdMode']} reasons={summary['reasons'] or 'clean'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
