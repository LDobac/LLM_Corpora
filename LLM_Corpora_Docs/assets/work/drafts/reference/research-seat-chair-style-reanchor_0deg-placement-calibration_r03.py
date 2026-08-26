"""Deterministic 0-degree chair placement/scale/depth calibration r03.

No ImageGen.  The approved desk and the user-approved r02 chair pixels are
immutable inputs.  Only uniform scaling, grid-derived placement, masks and a
single common downsample are used.
"""
from __future__ import annotations

import hashlib
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
DESK = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
CHAIR = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"

SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-placement-calibration_r03.py"
ORIGIN_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-origin-contact-diagnostic_r03.png"
CANDIDATE_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-scale-placement-candidates_r03.png"
METRIC_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-clearance-metrics_r03.png"
DEPTH_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-mask-diagnostic_r03.png"
RECOMMENDED_4X = REVIEW / "research-seat-chair-style-reanchor_0deg-placement-recommended_r03.png"
RECOMMENDED_1X = REVIEW / "research-seat-chair-style-reanchor_0deg-placement-recommended_runtime-1x_r03.png"
RECOMMENDED_SHADOW = REVIEW / "research-seat-chair-style-reanchor_0deg-placement-recommended_contact-shadow-preview_r03.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-placement-calibration_r03.metadata.yaml"

EXPECTED_DESK_SHA = "09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
EXPECTED_CHAIR_SHA = "A854D65D18BEA368557F7B330AEB708CEF0CE08EC0F106BE23A0F3E3C10B9315"

CANVAS = (1024, 820)
S = 4
HALF_W = 32 * S
HALF_H = 16 * S
Z_SCALE = 58 * S
GRID_ORIGIN = (430, 650)
TABLE_BOTTOM_Z = 0.67
TABLETOP = [(0.10, 0.45), (1.25, 0.45), (1.25, 0.16), (1.90, 0.16), (1.90, 0.88), (0.10, 0.88)]
SUPPORTS = {"S1": (0.17, 0.67), "S2": (1.64, 0.83), "S3": (1.64, 0.19)}
SUPPORT_AXES = {"S1": (0, 1), "S2": (1, 0), "S3": (1, 0)}
DRAWER = [(1.50, 0.24), (1.71, 0.24), (1.71, 0.48), (1.50, 0.48)]

# Measured on the cropped 584x686 r02 alpha, not on its transparent canvas.
SOURCE_BBOX = (418, 245, 1002, 931)
SOURCE_SIZE = (584, 686)
LANDMARKS = {
    "base_origin": (292, 556),
    "seat_center": (292, 300),
    "backrest_center": (465, 238),
    "armrest_near_peak": (75, 188),
    "armrest_far_peak": (302, 24),
}
CASTER_CONTACTS = {
    "C1_visible": (78, 558),
    "C2_visible": (513, 558),
    "C3_visible": (174, 682),
    "C4_visible": (406, 682),
    "C5_expected_occluded": (357, 477),
}

CANDIDATES = [
    {"id": "A", "label": "LOWER / OLD-WIDTH EQUIVALENT", "width": 193, "center": (1.05, 0.50)},
    {"id": "B", "label": "DERIVED RECOMMENDED", "width": 204, "center": (1.02, 0.51)},
    {"id": "C", "label": "UPPER / CLEARANCE LIMIT", "width": 215, "center": (0.99, 0.53)},
]

BG = (17, 24, 33)
PANEL = (24, 34, 45)
LINE = (62, 88, 104)
TEXT = (233, 240, 244)
MUTED = (153, 178, 194)
GREEN = (103, 222, 159)
AMBER = (255, 190, 67)
CYAN = (82, 204, 255)
RED = (255, 103, 104)
MAGENTA = (229, 92, 217)


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def project(q: tuple[float, float], z: float = 0.0) -> tuple[float, float]:
    x, y = q
    return (
        GRID_ORIGIN[0] + (x - y) * HALF_W,
        GRID_ORIGIN[1] - (x + y) * HALF_H - z * Z_SCALE,
    )


def inv_project_delta(dx: float, dy: float) -> tuple[float, float]:
    # Inverse of [screen-x, screen-y] = [128(x-y), -64(x+y)] at 4x.
    return (dx / (2 * HALF_W) - dy / (2 * HALF_H), -dx / (2 * HALF_W) - dy / (2 * HALF_H))


def rect(cx: float, cy: float, hx: float, hy: float):
    return [(cx - hx, cy - hy), (cx + hx, cy - hy), (cx + hx, cy + hy), (cx - hx, cy + hy)]


def foot_rect(center, axis):
    x, y = center
    return rect(x, y, 0.14, 0.032) if abs(axis[0]) == 1 else rect(x, y, 0.032, 0.14)


def distance_point_rect(point, poly):
    x, y = point
    xmin, xmax = min(p[0] for p in poly), max(p[0] for p in poly)
    ymin, ymax = min(p[1] for p in poly), max(p[1] for p in poly)
    dx = max(xmin - x, 0.0, x - xmax)
    dy = max(ymin - y, 0.0, y - ymax)
    return math.hypot(dx, dy)


def mask_from_poly(poly, z=0.0):
    mask = Image.new("L", CANVAS, 0)
    ImageDraw.Draw(mask).polygon([project(q, z) for q in poly], fill=255)
    return mask


def cuboid_mask(poly, z0, z1):
    mask = Image.new("L", CANVAS, 0)
    d = ImageDraw.Draw(mask)
    low, high = [project(q, z0) for q in poly], [project(q, z1) for q in poly]
    d.polygon(high, fill=255)
    for i in range(len(poly)):
        j = (i + 1) % len(poly)
        d.polygon([low[i], low[j], high[j], high[i]], fill=255)
    return mask


def tabletop_mask():
    return cuboid_mask(TABLETOP, 0.67, 0.74)


def support_mask(name: str):
    q = SUPPORTS[name]
    axis = SUPPORT_AXES[name]
    pieces = [
        cuboid_mask(foot_rect(q, axis), 0.0, 0.035),
        cuboid_mask(rect(q[0], q[1], 0.032, 0.032), 0.0, 0.62),
        cuboid_mask(rect(q[0], q[1], 0.095, 0.05) if abs(axis[0]) == 1 else rect(q[0], q[1], 0.05, 0.095), 0.62, 0.67),
    ]
    out = Image.new("L", CANVAS, 0)
    for piece in pieces:
        out = ImageChops.lighter(out, piece)
    return out


def crop_chair() -> Image.Image:
    image = Image.open(CHAIR).convert("RGBA")
    assert image.getbbox() == SOURCE_BBOX
    return image.crop(SOURCE_BBOX)


def semantic_masks(size: tuple[int, int]):
    """Return raster semantic masks scaled from the immutable source crop.

    Behind-desk identifies the seat/front volume and the far arm.  It is used
    only where those pixels intersect the tabletop; the nearer shell, near arm,
    column and near caster assembly remain chair foreground.
    """
    base = Image.new("L", SOURCE_SIZE, 0)
    d = ImageDraw.Draw(base)
    d.polygon([(58, 105), (305, 80), (382, 178), (320, 438), (92, 401), (22, 250)], fill=255)
    d.polygon([(228, 0), (407, 0), (405, 174), (248, 188)], fill=255)
    # Keep the obvious near arm in front, even where the broad seat polygon overlaps it.
    d.polygon([(0, 168), (205, 168), (205, 375), (0, 375)], fill=0)
    behind = base.resize(size, Image.Resampling.NEAREST)
    return behind


def resize_and_place(source: Image.Image, candidate):
    scale = candidate["width"] / source.width
    size = (candidate["width"], round(source.height * scale))
    chair = source.resize(size, Image.Resampling.LANCZOS)
    pivot = (LANDMARKS["base_origin"][0] * scale, LANDMARKS["base_origin"][1] * scale)
    origin = project(candidate["center"], 0.0)
    pos = (round(origin[0] - pivot[0]), round(origin[1] - pivot[1]))
    layer = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    layer.alpha_composite(chair, pos)
    behind_local = semantic_masks(size)
    behind = Image.new("L", CANVAS, 0)
    behind.paste(behind_local, pos)
    behind = Image.composite(layer.getchannel("A"), Image.new("L", CANVAS, 0), behind)
    return chair, layer, behind, scale, size, origin, pos


def candidate_metrics(candidate):
    scale = candidate["width"] / SOURCE_SIZE[0]
    size = (candidate["width"], round(SOURCE_SIZE[1] * scale))
    center = candidate["center"]
    contacts = {}
    for name, point in CASTER_CONTACTS.items():
        dx = (point[0] - LANDMARKS["base_origin"][0]) * scale
        dy = (point[1] - LANDMARKS["base_origin"][1]) * scale
        gx, gy = inv_project_delta(dx, dy)
        contacts[name] = (center[0] + gx, center[1] + gy)
    bounds = (
        min(p[0] for p in contacts.values()), min(p[1] for p in contacts.values()),
        max(p[0] for p in contacts.values()), max(p[1] for p in contacts.values()),
    )
    obstacles = {name: foot_rect(SUPPORTS[name], SUPPORT_AXES[name]) for name in SUPPORTS}
    obstacles["D"] = DRAWER
    clearances = {name: min(distance_point_rect(p, poly) for p in contacts.values()) for name, poly in obstacles.items()}
    footprint_margin = min(bounds[0], bounds[1], 2.0 - bounds[2], 1.0 - bounds[3])
    # Projection-guided estimates; no hidden 3D exists in the ImageGen source.
    seat_z_est = (LANDMARKS["base_origin"][1] - LANDMARKS["seat_center"][1]) * scale / Z_SCALE
    arm_z_est = (LANDMARKS["base_origin"][1] - 217) * scale / Z_SCALE
    front_edge_y = 0.45
    insertion = center[1] - front_edge_y
    screen_gap = abs(insertion) * math.hypot(HALF_W, HALF_H)
    return {
        "scale": scale,
        "size": size,
        "runtime": (size[0] / 4.0, size[1] / 4.0),
        "center": center,
        "origin_screen": project(center),
        "contacts": contacts,
        "bounds": bounds,
        "footprint_margin": footprint_margin,
        "clearances": clearances,
        "seat_clearance": TABLE_BOTTOM_Z - seat_z_est,
        "arm_clearance": TABLE_BOTTOM_Z - arm_z_est,
        "insertion": insertion,
        "screen_gap": screen_gap,
        "height_to_character": size[1] / 4.0 / 80.0,
    }


def composite_candidate(desk: Image.Image, source: Image.Image, candidate):
    _, chair_layer, behind, scale, size, origin, pos = resize_and_place(source, candidate)
    result = Image.alpha_composite(desk, chair_layer)

    # The tabletop only occludes semantic chair regions that are actually under/
    # behind it.  This keeps the near back shell and near arm in the foreground.
    restore_table = Image.composite(tabletop_mask(), Image.new("L", CANVAS, 0), behind)
    result.paste(desk, (0, 0), restore_table)

    # S1 is camera-near relative to every candidate center; S2/S3/drawer are
    # camera-far and are therefore allowed to be occluded by the chair.
    restore_s1 = support_mask("S1")
    result.paste(desk, (0, 0), restore_s1)

    foreground = Image.composite(chair_layer.getchannel("A"), Image.new("L", CANVAS, 0), Image.eval(behind, lambda p: 255 - p))
    return result, chair_layer, behind, restore_table, restore_s1, foreground


def shadowed_desk_preview(desk: Image.Image, metrics):
    """Add a weak, review-only common shadow to the floor before compositing."""
    alpha = Image.new("L", CANVAS, 0)
    d = ImageDraw.Draw(alpha)
    pts = [project(p) for p in metrics["contacts"].values()]
    xmin, xmax = min(p[0] for p in pts), max(p[0] for p in pts)
    ymin, ymax = min(p[1] for p in pts), max(p[1] for p in pts)
    d.ellipse((xmin - 5, ymin - 3, xmax + 5, ymax + 4), fill=32)
    alpha = alpha.filter(ImageFilter.GaussianBlur(7))
    floor = mask_from_poly([(0, 0), (2, 0), (2, 1), (0, 1)])
    alpha = ImageChops.multiply(alpha, floor)
    shade = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    shade.paste(Image.new("RGBA", CANVAS, (0, 0, 0, 105)), (0, 0), alpha)
    return Image.alpha_composite(desk, shade)


def arrow(draw, start, end, color=CYAN, width=5):
    draw.line([start, end], fill=color, width=width)
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    for delta in (-0.55, 0.55):
        p = (end[0] - 16 * math.cos(angle + delta), end[1] - 16 * math.sin(angle + delta))
        draw.line([end, p], fill=color, width=width)


def panel(draw, box, title):
    draw.rounded_rectangle(box, radius=14, fill=PANEL, outline=LINE, width=2)
    draw.text((box[0] + 18, box[1] + 14), title, font=font(19, True), fill=TEXT)


def fit(image: Image.Image, size):
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def make_origin_sheet(source: Image.Image):
    out = Image.new("RGB", (1800, 1180), BG)
    d = ImageDraw.Draw(out)
    d.text((28, 22), "0 DEG CHAIR - ACTUAL ORIGIN / CONTACT DIAGNOSTIC r03", font=font(29, True), fill=TEXT)
    d.text((28, 63), "Immutable r02 alpha pixels - landmarks measured on actual 584x686 alpha bounds - no ImageGen", font=font(16), fill=MUTED)
    panel(d, (24, 100, 1035, 1138), "A. MEASURED SOURCE LANDMARKS (4x working source)")
    scale = 1.34
    view = source.resize((round(source.width * scale), round(source.height * scale)), Image.Resampling.LANCZOS)
    vx, vy = 58, 160
    board = Image.new("RGBA", view.size, (20, 29, 39, 255))
    board.alpha_composite(view)
    out.paste(board.convert("RGB"), (vx, vy))
    colors = {"base_origin": GREEN, "seat_center": CYAN, "backrest_center": AMBER, "armrest_near_peak": MAGENTA, "armrest_far_peak": MAGENTA}
    for name, q in LANDMARKS.items():
        x, y = vx + round(q[0] * scale), vy + round(q[1] * scale)
        color = colors[name]
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=color, outline=(255, 255, 255), width=2)
        d.text((x + 10, y - 8), f"{name} {q}", font=font(13, True), fill=color)
    for name, q in CASTER_CONTACTS.items():
        x, y = vx + round(q[0] * scale), vy + round(q[1] * scale)
        d.rectangle((x - 6, y - 6, x + 6, y + 6), fill=RED, outline=(255, 255, 255), width=1)
        d.text((x + 8, y - 5), name.replace("_visible", ""), font=font(12, True), fill=RED)
    bottom = (vx + round(292 * scale), vy + round(686 * scale))
    pivot = (vx + round(292 * scale), vy + round(556 * scale))
    d.line([pivot, bottom], fill=RED, width=4)
    d.text((pivot[0] + 12, (pivot[1] + bottom[1]) // 2), "130px source delta", font=font(14, True), fill=RED)

    panel(d, (1070, 100, 1775, 1138), "B. ORIGIN / PROJECTION RECORD")
    lines = [
        ("Alpha bounds", "[418,245,1002,931] / 584x686", TEXT),
        ("Logical base pivot", "local [292,556] / full [710,801]", GREEN),
        ("Alpha-bottom center", "local [292,686] / full [710,931]", RED),
        ("Origin error", "[0,+130] px @ source", RED),
        ("Rule", "grid center -> base/column floor pivot", GREEN),
        ("Rejected rule", "grid center -> alpha lower midpoint", RED),
        ("Grid tile", "64x32 px @1x / 256x128 @4x", TEXT),
        ("Projection +x", "screen vector [+128,-64] @4x", CYAN),
        ("Projection +y", "screen vector [-128,-64] @4x", CYAN),
        ("Projection +z", "screen vector [0,-232] @4x", CYAN),
        ("Screen origin", "[430,650] @4x", TEXT),
    ]
    y = 160
    for label, value, color in lines:
        d.text((1095, y), label, font=font(15, True), fill=MUTED)
        d.text((1310, y), value, font=font(15), fill=color)
        y += 53
    d.line((1125, 805, 1450, 805), fill=CYAN, width=3)
    arrow(d, (1285, 920), (1425, 850), CYAN, 4)
    arrow(d, (1285, 920), (1145, 850), CYAN, 4)
    d.text((1435, 838), "+x", font=font(16, True), fill=CYAN)
    d.text((1110, 838), "+y / chair facing", font=font(16, True), fill=CYAN)
    d.text((1095, 1005), "C5 is a structural expected contact because it is partially occluded.", font=font(14), fill=AMBER)
    d.text((1095, 1040), "Exact chair-camera 2:1 remains visual-only; grid placement math is exact.", font=font(14), fill=AMBER)
    out.save(ORIGIN_SHEET)


def crop_scene(image: Image.Image, box=(250, 210, 745, 690)):
    return image.crop(box)


def make_candidate_sheet(composites, metrics):
    out = Image.new("RGB", (1920, 1250), BG)
    d = ImageDraw.Draw(out)
    d.text((28, 22), "0 DEG CHAIR - SCALE / GRID PLACEMENT CANDIDATES r03", font=font(29, True), fill=TEXT)
    d.text((28, 63), "One immutable chair source - uniform scale only - positions derived in grid space - no shadow", font=font(16), fill=MUTED)
    boxes = [(24, 105, 625, 940), (660, 105, 1260, 940), (1295, 105, 1895, 940)]
    for candidate, box in zip(CANDIDATES, boxes):
        panel(d, box, f"{candidate['id']} - {candidate['label']}")
        comp = crop_scene(composites[candidate["id"]]).convert("RGB")
        view = fit(comp, (555, 545))
        out.paste(view, (box[0] + (box[2] - box[0] - view.width) // 2, box[1] + 65))
        m = metrics[candidate["id"]]
        status = "RECOMMENDED REVIEW" if candidate["id"] == "B" else "BOUNDARY CANDIDATE"
        d.text((box[0] + 22, box[1] + 612), status, font=font(15, True), fill=(GREEN if candidate["id"] == "B" else AMBER))
        lines = [
            f"uniform 4x: {m['size'][0]}x{m['size'][1]} px",
            f"runtime 1x: {m['runtime'][0]:.2f}x{m['runtime'][1]:.2f} px",
            f"grid center: [{m['center'][0]:.2f},{m['center'][1]:.2f}]",
            f"base screen: [{m['origin_screen'][0]:.1f},{m['origin_screen'][1]:.1f}]",
            f"caster bounds x[{m['bounds'][0]:.3f},{m['bounds'][2]:.3f}]",
            f"caster bounds y[{m['bounds'][1]:.3f},{m['bounds'][3]:.3f}]",
            f"footprint margin: {m['footprint_margin']:.3f}",
        ]
        y = box[1] + 635
        for line in lines:
            d.text((box[0] + 22, y), line, font=font(14), fill=TEXT)
            y += 29
    panel(d, (24, 970, 1895, 1218), "DECISION BOUNDARY")
    notes = [
        "A: matches the historical chair's 193px width; safest silhouette size, largest visual desk gap.",
        "B: balances 60px runtime height, visible furniture-family massing and 0.011 grid-unit footprint margin.",
        "C: largest size with positive footprint margin; only 0.004 grid unit remains, so placement tolerance is poor.",
        "All candidates preserve approved r02 design and 0deg direction. Scale, grid center, depth masks and shadow remain unapproved.",
    ]
    for i, line in enumerate(notes):
        d.text((50, 1028 + i * 40), line, font=font(16, i == 3), fill=(AMBER if i == 3 else TEXT))
    out.save(CANDIDATE_SHEET)


def make_metric_sheet(metrics):
    out = Image.new("RGB", (1900, 1110), BG)
    d = ImageDraw.Draw(out)
    d.text((28, 22), "0 DEG CHAIR - PLANAR / HEIGHT CLEARANCE METRICS r03", font=font(29, True), fill=TEXT)
    d.text((28, 63), "Planar values are exact from measured caster pixels + approved projection; vertical values are projection-guided visual estimates", font=font(16), fill=MUTED)
    panel(d, (24, 105, 1875, 1025), "CANDIDATE TABLE (grid units unless noted)")
    headers = ["metric", "A lower", "B recommended", "C upper"]
    xs = [55, 740, 1120, 1500]
    for x, h in zip(xs, headers):
        d.text((x, 155), h, font=font(16, True), fill=CYAN)
    rows = []
    for key, label, formatter in [
        ("size", "4x size", lambda v: f"{v[0]}x{v[1]} px"),
        ("runtime", "1x runtime size", lambda v: f"{v[0]:.2f}x{v[1]:.2f} px"),
        ("height_to_character", "height / 80px character", lambda v: f"{v:.3f}"),
        ("center", "grid base center", lambda v: f"[{v[0]:.2f},{v[1]:.2f}]"),
        ("bounds", "caster contact envelope", lambda v: f"x[{v[0]:.3f},{v[2]:.3f}] y[{v[1]:.3f},{v[3]:.3f}]"),
        ("footprint_margin", "minimum footprint margin", lambda v: f"{v:.3f}"),
        ("seat_clearance", "seat to desk underside*", lambda v: f"{v:.3f}"),
        ("arm_clearance", "armrest to desk underside*", lambda v: f"{v:.3f}"),
        ("insertion", "under-table insertion y", lambda v: f"{v:.3f}"),
        ("screen_gap", "screen-space floor gap @4x", lambda v: f"{v:.1f}px"),
    ]:
        rows.append((label, [formatter(metrics[c["id"]][key]) for c in CANDIDATES]))
    for obstacle in ("S1", "S2", "S3", "D"):
        rows.append((f"caster contact -> {obstacle} min", [f"{metrics[c['id']]['clearances'][obstacle]:.3f}" for c in CANDIDATES]))
    y = 210
    for index, (label, values) in enumerate(rows):
        if index % 2 == 0:
            d.rectangle((42, y - 6, 1850, y + 30), fill=(29, 41, 53))
        d.text((55, y), label, font=font(14, True), fill=MUTED)
        for x, value in zip(xs[1:], values):
            d.text((x, y), value, font=font(14), fill=TEXT)
        y += 49
    d.text((55, 925), "* Vertical clearance is not deterministic 3D proof: the r02 ImageGen source has no recoverable hidden 3D coordinates.", font=font(14), fill=AMBER)
    d.text((55, 960), "It is a projection-guided screen-fit estimate for this gate; seated contact and final origin remain unresolved.", font=font(14), fill=AMBER)
    out.save(METRIC_SHEET)


def make_depth_sheet(desk, full, chair_layer, behind, restore_table, restore_s1, foreground):
    out = Image.new("RGB", (1900, 1080), BG)
    d = ImageDraw.Draw(out)
    d.text((28, 22), "0 DEG CHAIR - DEPTH MASK DIAGNOSTIC r03 / CANDIDATE B", font=font(29, True), fill=TEXT)
    d.text((28, 63), "Magenta chair-behind-desk / cyan desk-foreground restoration / green chair foreground", font=font(16), fill=MUTED)
    panel(d, (24, 105, 910, 1000), "MASK CLASSIFICATION")
    diag = desk.copy()
    tint = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    colors = [(behind, (229, 92, 217, 185)), (restore_table, (82, 204, 255, 185)), (restore_s1, (255, 190, 67, 170)), (foreground, (103, 222, 159, 135))]
    for mask, color in colors:
        color_layer = Image.new("RGBA", CANVAS, color)
        tint.paste(color_layer, (0, 0), mask)
    diag = Image.alpha_composite(diag, tint)
    view = fit(crop_scene(diag), (820, 760))
    out.paste(view.convert("RGB"), (55, 170))

    panel(d, (950, 105, 1875, 1000), "FINAL OCCLUSION RESULT (NO DEBUG COLOR)")
    view2 = fit(crop_scene(full), (850, 760))
    out.paste(view2.convert("RGB"), (990, 170))
    notes = [
        ("chair behind-desk", "seat/front + far arm only where tabletop overlaps", MAGENTA),
        ("desk foreground", "tabletop intersection + camera-near S1 restoration", CYAN),
        ("chair foreground", "near back shell, near arm, column and caster assembly", GREEN),
        ("desk background", "S2/S3/drawer may be occluded by chair", TEXT),
        ("prohibited", "no whole-desk-over-chair or whole-chair-over-desk stacking", RED),
    ]
    y = 790
    for label, value, color in notes:
        d.text((985, y), label, font=font(14, True), fill=color)
        d.text((1180, y), value, font=font(14), fill=TEXT)
        y += 37
    out.save(DEPTH_SHEET)


def write_metadata(metrics):
    b = metrics["B"]
    contacts_yaml = "\n".join(f"      {k}: [{v[0]:.4f}, {v[1]:.4f}]" for k, v in b["contacts"].items())
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-placement-calibration
category: reference
status: review
revision: r03
operation: deterministic-uniform-scale-grid-placement-and-depth-mask-calibration
imagegen_used: false
date: 2026-08-14
immutable_inputs:
  chair_r02: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(CHAIR)} }}
  approved_desk_0: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(DESK)} }}
user_approved_scope:
  chair_design_identity: approved
  zero_degree_direction: {{ status: approved, back: screen-right, seat_front: screen-upper-left, facing: [0, 1] }}
  approval_date: 2026-08-14
rejected_history:
  desk_composite_r02:
    status: rejected-placement-composite-provisional-scale-origin-and-depth-order
    direction_toward_desk_only: pass
    natural_scale_height_origin_spacing_depth_composite: fail
source_measurement:
  alpha_bounds_full: [418, 245, 1002, 931]
  alpha_bounds_pixels: [584, 686]
  logical_base_origin_local: [292, 556]
  alpha_lower_midpoint_local: [292, 686]
  former_origin_error_pixels_source: [0, 130]
  seat_center_local: [292, 300]
  backrest_center_local: [465, 238]
  armrest_peaks_local: [[75, 188], [302, 24]]
  caster_contacts_local: [[78,558], [513,558], [174,682], [406,682]]
  fifth_caster_expected_local: [357,477]
projection:
  tile_1x: [64, 32]
  work_scale: 4
  plus_x_screen_4x: [128, -64]
  plus_y_screen_4x: [-128, -64]
  plus_z_screen_4x: [0, -232]
  screen_origin_4x: [430, 650]
  grid_to_screen: screen=[origin_x+(x-y)*128,origin_y-(x+y)*64-z*232]
  exact_chair_camera_2_to_1_proof: unavailable-imagegen-source-visual-pass-only
candidates:
  A: {{ size_4x: [193,227], center: [1.05,0.50], role: lower-old-approved-width-equivalent }}
  B: {{ size_4x: [204,240], center: [1.02,0.51], role: derived-recommended-review }}
  C: {{ size_4x: [215,253], center: [0.99,0.53], role: upper-positive-footprint-margin-limit }}
recommended_candidate_B:
  status: review-not-approved
  runtime_size: [{b['runtime'][0]:.2f}, {b['runtime'][1]:.2f}]
  base_origin_screen_4x: [{b['origin_screen'][0]:.2f}, {b['origin_screen'][1]:.2f}]
  caster_contacts_grid:
{contacts_yaml}
  caster_bounds: [{b['bounds'][0]:.4f}, {b['bounds'][1]:.4f}, {b['bounds'][2]:.4f}, {b['bounds'][3]:.4f}]
  footprint_margin: {b['footprint_margin']:.4f}
  obstacle_clearance: {{ S1: {b['clearances']['S1']:.4f}, S2: {b['clearances']['S2']:.4f}, S3: {b['clearances']['S3']:.4f}, drawer: {b['clearances']['D']:.4f} }}
  vertical_clearance_visual_estimate: {{ seat_to_table_underside: {b['seat_clearance']:.4f}, armrest_to_table_underside: {b['arm_clearance']:.4f}, deterministic_3d_proof: false }}
  under_table_insertion_grid_y: {b['insertion']:.4f}
  screen_floor_gap_4x: {b['screen_gap']:.2f}
depth_composite:
  method: semantic-chair-mask-plus-approved-desk-pixel-restoration
  chair_behind_desk: seat-front-and-far-arm-only-at-tabletop-overlap
  desk_foreground_restored: tabletop-overlap-and-camera-near-S1
  chair_foreground: near-back-shell-near-arm-column-and-caster-assembly
  desk_background: S2-S3-and-drawer-may-be-occluded
  whole-layer-stacking_used: false
  approved_desk_pixels_modified: false
render_integration:
  common_final_downsample: combined-1024x820-to-256x205-lanczos-once
  per-source-independent_sharpening: false
  shadow_baked_into_source: false
  optional_shadow_preview_status: separate-unapproved-preview
outputs:
  origin_diagnostic: {{ path: ../../review/reference/{ORIGIN_SHEET.name}, sha256: {sha(ORIGIN_SHEET)} }}
  candidate_comparison: {{ path: ../../review/reference/{CANDIDATE_SHEET.name}, sha256: {sha(CANDIDATE_SHEET)} }}
  clearance_metrics: {{ path: ../../review/reference/{METRIC_SHEET.name}, sha256: {sha(METRIC_SHEET)} }}
  depth_mask_diagnostic: {{ path: ../../review/reference/{DEPTH_SHEET.name}, sha256: {sha(DEPTH_SHEET)} }}
  recommended_4x_no_shadow: {{ path: ../../review/reference/{RECOMMENDED_4X.name}, sha256: {sha(RECOMMENDED_4X)} }}
  recommended_1x_no_shadow: {{ path: ../../review/reference/{RECOMMENDED_1X.name}, sha256: {sha(RECOMMENDED_1X)} }}
  optional_contact_shadow: {{ path: ../../review/reference/{RECOMMENDED_SHADOW.name}, sha256: {sha(RECOMMENDED_SHADOW)} }}
known_limitations:
  - fifth-caster-partially-occluded-structural-position-estimated
  - exact-chair-camera-2-to-1-not-mathematically-proven
  - r01-r02-entire-rigid-assembly-rotation-proof-insufficient-deferred-to-90-degree-gate
  - vertical-clearance-is-projection-guided-not-hidden-3d-proof
decision_boundary: placement-scale-depth-and-shadow-await-separate-user-approval
not_approved: [canonical-chair-replacement, placement-scale, grid-center, depth-composite, common-shadow, 90-degree-view, seated-contact, sit-idle, work, final-origin, runtime-alpha]
""", encoding="utf-8")


def main():
    assert sha(DESK) == EXPECTED_DESK_SHA
    assert sha(CHAIR) == EXPECTED_CHAIR_SHA
    desk = Image.open(DESK).convert("RGBA")
    assert desk.size == CANVAS
    source = crop_chair()
    metrics = {candidate["id"]: candidate_metrics(candidate) for candidate in CANDIDATES}
    for m in metrics.values():
        assert m["footprint_margin"] > 0
        assert min(m["clearances"].values()) > 0

    composites = {}
    depth_data = {}
    for candidate in CANDIDATES:
        result, *parts = composite_candidate(desk, source, candidate)
        composites[candidate["id"]] = result
        depth_data[candidate["id"]] = parts

    recommended = composites["B"]
    recommended.save(RECOMMENDED_4X)
    # Single common downsample after the full 4x composite is complete.
    recommended.resize((256, 205), Image.Resampling.LANCZOS).save(RECOMMENDED_1X)
    shadowed_desk = shadowed_desk_preview(desk, metrics["B"])
    shadow_composite, *_ = composite_candidate(shadowed_desk, source, CANDIDATES[1])
    shadow_composite.save(RECOMMENDED_SHADOW)

    make_origin_sheet(source)
    make_candidate_sheet(composites, metrics)
    make_metric_sheet(metrics)
    chair_layer, behind, restore_table, restore_s1, foreground = depth_data["B"]
    make_depth_sheet(desk, recommended, chair_layer, behind, restore_table, restore_s1, foreground)
    write_metadata(metrics)

    print(f"origin={ORIGIN_SHEET}")
    print(f"candidates={CANDIDATE_SHEET}")
    print(f"metrics={METRIC_SHEET}")
    print(f"depth={DEPTH_SHEET}")
    print(f"recommended4x={RECOMMENDED_4X}")
    print(f"recommended1x={RECOMMENDED_1X}")
    print(f"shadow={RECOMMENDED_SHADOW}")
    print(f"metadata={METADATA}")


if __name__ == "__main__":
    main()
