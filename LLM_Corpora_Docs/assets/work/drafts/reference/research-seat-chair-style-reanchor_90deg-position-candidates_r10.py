from __future__ import annotations

import hashlib
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
APPROVED = ROOT / "work/approved/reference"

CHAIR_PATH = DRAFT / "research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png"
DESK_PATH = APPROVED / "research-seat-angular-l-desk_90deg_material-detail_r01.png"
APPROVAL_PATH = APPROVED / "research-seat-chair-style-reanchor_90deg-direction_r02.approval.yaml"
CALIBRATION_DOC = ROOT / "prompts/reference/research-seat-chair-90deg-position-depth-calibration.md"

CONTACT_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-origin-contact-diagnostic_r10.png"
PLAN_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-position-candidates-planar_r10.png"
VISUAL_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-position-candidates-visual_r10.png"
METRIC_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-position-candidates-metrics_r10.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_90deg-position-candidates_r10.metadata.yaml"

CANVAS = (1024, 820)
SOURCE_BBOX = (411, 224, 991, 926)
SOURCE_SIZE = (580, 702)
TARGET_HEIGHT_4X = 240
TARGET_SIZE = (round(SOURCE_SIZE[0] * TARGET_HEIGHT_4X / SOURCE_SIZE[1]), TARGET_HEIGHT_4X)
SOURCE_BASE_PIVOT = (290, 550)

# Visible ground-contact pixels measured on the alpha source crop. C5 is the
# partly occluded rear caster and is retained as a conservative structural
# estimate at the visible lower boundary rather than invented hidden geometry.
SOURCE_CONTACTS = {
    "C1": (64, 586),
    "C2": (493, 552),
    "C3": (199, 700),
    "C4": (421, 683),
    "C5_est": (215, 488),
}

GRID_ORIGIN = (510, 700)
HALF_W, HALF_H = 128, 64
PROVISIONAL_ROTATED_CENTER = (0.51, 1.04)
PROXY_BASE_CENTER = (0.51, 0.98)

CANDIDATES = [
    {"id": "A", "label": "MINIMUM FIT / TANGENT", "center": (0.523, 1.03), "role": "review-alternative"},
    {"id": "B", "label": "SMALL POSITIVE CLEARANCE", "center": (0.53, 1.04), "role": "recommended-smallest-dual-clearance"},
    {"id": "C", "label": "VISIBLE CLEARANCE", "center": (0.54, 1.06), "role": "review-alternative"},
]

TABLETOP = [(0.45, 1.90), (0.45, 0.75), (0.16, 0.75), (0.16, 0.10), (0.88, 0.10), (0.88, 1.90)]
MAIN_PROXY = (0.45, 0.75, 0.88, 1.90)
RETURN_PROXY = (0.16, 0.10, 0.88, 0.75)
SUPPORTS = {"S1": ((0.67, 1.83), (1, 0)), "S2": ((0.83, 0.36), (0, -1)), "S3": ((0.19, 0.36), (0, -1))}
DRAWER = [(0.24, 0.50), (0.24, 0.29), (0.48, 0.29), (0.48, 0.50)]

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


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def project(point):
    x, y = point
    return (GRID_ORIGIN[0] + (x - y) * HALF_W, GRID_ORIGIN[1] - (x + y) * HALF_H)


def inv_project_delta(dx, dy):
    return (dx / (2 * HALF_W) - dy / (2 * HALF_H), -dx / (2 * HALF_W) - dy / (2 * HALF_H))


def load_chair():
    full = Image.open(CHAIR_PATH).convert("RGBA")
    assert full.getbbox() == SOURCE_BBOX
    source = full.crop(SOURCE_BBOX)
    chair = source.resize(TARGET_SIZE, Image.Resampling.LANCZOS)
    scale = TARGET_HEIGHT_4X / SOURCE_SIZE[1]
    pivot = (SOURCE_BASE_PIVOT[0] * scale, SOURCE_BASE_PIVOT[1] * scale)
    return full, source, chair, scale, pivot


def place_chair(chair, pivot, center):
    origin = project(center)
    pos = (round(origin[0] - pivot[0]), round(origin[1] - pivot[1]))
    layer = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    layer.alpha_composite(chair, pos)
    return layer, pos, origin


def contact_grid(center, scale):
    out = {}
    for name, q in SOURCE_CONTACTS.items():
        dx = (q[0] - SOURCE_BASE_PIVOT[0]) * scale
        dy = (q[1] - SOURCE_BASE_PIVOT[1]) * scale
        gx, gy = inv_project_delta(dx, dy)
        out[name] = (center[0] + gx, center[1] + gy)
    return out


def shift_rect(bounds, dx, dy):
    return (bounds[0] + dx, bounds[1] + dy, bounds[2] + dx, bounds[3] + dy)


def rect_poly(bounds):
    return [(bounds[0], bounds[1]), (bounds[2], bounds[1]), (bounds[2], bounds[3]), (bounds[0], bounds[3])]


def overlap_rect(a, b):
    x0, y0 = max(a[0], b[0]), max(a[1], b[1])
    x1, y1 = min(a[2], b[2]), min(a[3], b[3])
    return max(0.0, x1 - x0) * max(0.0, y1 - y0)


def rect_distance(a, b):
    dx = max(b[0] - a[2], a[0] - b[2], 0.0)
    dy = max(b[1] - a[3], a[1] - b[3], 0.0)
    return math.hypot(dx, dy)


def point_rect_distance(point, poly):
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    dx = max(min(xs) - point[0], 0.0, point[0] - max(xs))
    dy = max(min(ys) - point[1], 0.0, point[1] - max(ys))
    return math.hypot(dx, dy)


def foot_rect(center, axis):
    x, y = center
    if abs(axis[0]) == 1:
        return [(x - .14, y - .032), (x + .14, y - .032), (x + .14, y + .032), (x - .14, y + .032)]
    return [(x - .032, y - .14), (x + .032, y - .14), (x + .032, y + .14), (x - .032, y + .14)]


def metrics(candidate, scale):
    center = candidate["center"]
    dx, dy = center[0] - PROXY_BASE_CENTER[0], center[1] - PROXY_BASE_CENTER[1]
    # Exact 90-degree transforms of the accepted 0-degree conservative proxies.
    seat = shift_rect((0.33, 0.70, 0.69, 1.26), dx, dy)
    back = shift_rect((0.25, 0.70, 0.34, 1.26), dx, dy)
    overlap_area = overlap_rect(back, MAIN_PROXY) + overlap_rect(back, RETURN_PROXY)
    gap = min(rect_distance(back, MAIN_PROXY), rect_distance(back, RETURN_PROXY))
    back_status = "clear" if overlap_area == 0 and gap > 1e-9 else ("tangent" if overlap_area == 0 else "collision")
    contacts = contact_grid(center, scale)
    bounds = (
        min(q[0] for q in contacts.values()), min(q[1] for q in contacts.values()),
        max(q[0] for q in contacts.values()), max(q[1] for q in contacts.values()),
    )
    footprint_margin = min(bounds[0], bounds[1], 1 - bounds[2], 2 - bounds[3])
    obstacles = {name: foot_rect(q, axis) for name, (q, axis) in SUPPORTS.items()}
    obstacles["D"] = DRAWER
    clearances = {name: min(point_rect_distance(q, poly) for q in contacts.values()) for name, poly in obstacles.items()}
    ddx, ddy = center[0] - PROVISIONAL_ROTATED_CENTER[0], center[1] - PROVISIONAL_ROTATED_CENTER[1]
    screen_shift = (round((ddx - ddy) * HALF_W), round(-(ddx + ddy) * HALF_H))
    return {
        "center": center,
        "delta": (ddx, ddy),
        "seat": seat,
        "back": back,
        "back_status": back_status,
        "back_gap": gap,
        "back_overlap_area": overlap_area,
        "contacts": contacts,
        "caster_bounds": bounds,
        "footprint_margin": footprint_margin,
        "clearances": clearances,
        "seat_insertion_x": seat[2] - MAIN_PROXY[0],
        "screen_shift": screen_shift,
        "pass": footprint_margin > 0 and back_status == "clear" and min(clearances.values()) > 0,
    }


def panel(draw, box, title):
    draw.rounded_rectangle(box, radius=12, fill=PANEL, outline=LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=font(15, True), fill=TEXT)


def checker(size, step=24):
    image = Image.new("RGBA", size, (200, 206, 212, 255))
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            if (x // step + y // step) % 2:
                draw.rectangle((x, y, x + step - 1, y + step - 1), fill=(164, 173, 181, 255))
    return image


def make_contact_sheet(source, scale):
    out = Image.new("RGB", (1900, 1030), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg CHAIR BASE-PIVOT / CASTER-CONTACT DIAGNOSTIC r10", font=font(28, True), fill=TEXT)
    draw.text((28, 58), "Actual attempt02 alpha; landmarks only, no source pixels changed; current review height 240px@4x", font=font(15), fill=MUTED)
    panel(draw, (24, 95, 1220, 960), "source alpha crop with measured landmarks")
    view_scale = min(1.05, 1080 / source.width, 750 / source.height)
    view = source.resize((round(source.width * view_scale), round(source.height * view_scale)), Image.Resampling.LANCZOS)
    chk = checker(view.size)
    chk.alpha_composite(view)
    px, py = 70, 155
    out.paste(chk.convert("RGB"), (px, py))
    colors = [CYAN, GREEN, AMBER, MAGENTA, RED]
    for (name, q), color in zip(SOURCE_CONTACTS.items(), colors):
        x, y = px + q[0] * view_scale, py + q[1] * view_scale
        draw.ellipse((x - 8, y - 8, x + 8, y + 8), fill=color, outline=(255, 255, 255), width=2)
        draw.text((x + 10, y - 10), name, font=font(13, True), fill=color)
    bx, by = px + SOURCE_BASE_PIVOT[0] * view_scale, py + SOURCE_BASE_PIVOT[1] * view_scale
    draw.line((bx - 13, by, bx + 13, by), fill=(255, 255, 255), width=3)
    draw.line((bx, by - 13, bx, by + 13), fill=(255, 255, 255), width=3)
    draw.text((bx + 16, by - 14), "BASE PIVOT", font=font(13, True), fill=(255, 255, 255))

    panel(draw, (1250, 95, 1875, 960), "landmark table")
    y = 150
    draw.text((1280, y), f"source bbox {SOURCE_BBOX} / crop {SOURCE_SIZE}", font=font(14), fill=TEXT); y += 34
    draw.text((1280, y), f"review resize {TARGET_SIZE} / scale {scale:.6f}", font=font(14), fill=TEXT); y += 34
    draw.text((1280, y), f"base pivot {SOURCE_BASE_PIVOT}", font=font(14, True), fill=AMBER); y += 48
    b_contacts = contact_grid(PROVISIONAL_ROTATED_CENTER, scale)
    for name, q in SOURCE_CONTACTS.items():
        g = b_contacts[name]
        draw.text((1280, y), f"{name:6s} pixel {q!s:>10s}", font=font(13, True), fill=TEXT)
        draw.text((1280, y + 22), f"grid @ [0.51,1.04] = [{g[0]:.4f},{g[1]:.4f}]", font=font(12), fill=MUTED)
        y += 62
    draw.text((1280, y + 10), "C5_est: partly occluded rear caster;", font=font(13, True), fill=AMBER)
    draw.text((1280, y + 34), "visible lower boundary used conservatively.", font=font(13), fill=AMBER)
    draw.text((1280, y + 78), "Result: rotated center alone gives", font=font(13), fill=TEXT)
    draw.text((1280, y + 102), "C3 x < 0 by about 0.012 grid.", font=font(14, True), fill=RED)
    out.save(CONTACT_SHEET)


def pp_factory(box):
    def pp(point):
        x, y = point
        return (box[0] + 345 + (x - y) * 145, box[1] + 430 - (x + y) * 72.5)
    return pp


def make_plan_sheet(all_metrics):
    out = Image.new("RGB", (1900, 1110), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg POSITION CANDIDATES r10 - PLANAR / [1,2] FOOTPRINT", font=font(28, True), fill=TEXT)
    draw.text((28, 58), "Fixed: approved direction/design, 198x240@4x equal-height review scale, facing +x; position only", font=font(15), fill=MUTED)
    boxes = [(24, 95, 625, 1010), (650, 95, 1250, 1010), (1275, 95, 1876, 1010)]
    for candidate, box in zip(CANDIDATES, boxes):
        met = all_metrics[candidate["id"]]
        panel(draw, box, f"{candidate['id']} - {candidate['label']}")
        pp = pp_factory(box)
        for cell in ([(0, 0), (1, 0), (1, 1), (0, 1)], [(0, 1), (1, 1), (1, 2), (0, 2)]):
            draw.polygon([pp(v) for v in cell], fill=(31, 61, 76), outline=CYAN)
        draw.polygon([pp(v) for v in TABLETOP], fill=(215, 223, 228), outline=(255, 255, 255))
        draw.polygon([pp(v) for v in rect_poly(met["seat"])], fill=(72, 132, 108), outline=GREEN)
        draw.polygon([pp(v) for v in rect_poly(met["back"])], fill=(45, 112, 155), outline=MAGENTA)
        for name, (q, axis) in SUPPORTS.items():
            draw.polygon([pp(v) for v in foot_rect(q, axis)], outline=AMBER, fill=(70, 60, 40))
            p = pp(q); draw.text((p[0] + 5, p[1] - 16), name, font=font(10, True), fill=AMBER)
        draw.polygon([pp(v) for v in DRAWER], outline=(255, 255, 255), fill=(145, 151, 158))
        for name, q in met["contacts"].items():
            p = pp(q); draw.ellipse((p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4), fill=CYAN)
        old, new = pp(PROVISIONAL_ROTATED_CENTER), pp(met["center"])
        draw.line((old, new), fill=RED, width=4)
        draw.ellipse((new[0] - 6, new[1] - 6, new[0] + 6, new[1] + 6), fill=GREEN if met["pass"] else AMBER)

        y = box[1] + 575
        lines = [
            f"center [{met['center'][0]:.3f},{met['center'][1]:.3f}]",
            f"delta from rotated start [{met['delta'][0]:+.3f},{met['delta'][1]:+.3f}]",
            f"caster bounds x[{met['caster_bounds'][0]:.4f},{met['caster_bounds'][2]:.4f}]",
            f"caster bounds y[{met['caster_bounds'][1]:.4f},{met['caster_bounds'][3]:.4f}]",
            f"footprint margin {met['footprint_margin']:.4f}",
            f"backrest proxy {met['back_status']} / gap {met['back_gap']:.3f}",
            f"minimum obstacle gap {min(met['clearances'].values()):.3f}",
            f"screen shift {met['screen_shift']} px@4x",
        ]
        for line in lines:
            draw.text((box[0] + 25, y), line, font=font(13), fill=TEXT); y += 28
        result = "PASS" if met["pass"] else ("RISK / TANGENT" if met["footprint_margin"] >= 0 else "FAIL")
        draw.text((box[0] + 25, y + 10), result, font=font(15, True), fill=GREEN if met["pass"] else AMBER)
    draw.text((40, 1050), "A is the minimum fit but backrest is tangent. B is the smallest positive dual-clearance candidate. C adds visible margin.", font=font(15, True), fill=AMBER)
    out.save(PLAN_SHEET)


def fit(image, size):
    copy = image.copy(); copy.thumbnail(size, Image.Resampling.LANCZOS); return copy


def make_visual_sheet(desk, chair, pivot, all_metrics):
    out = Image.new("RGB", (1900, 1020), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg POSITION CANDIDATES r10 - SIMPLE OVERLAY", font=font(28, True), fill=TEXT)
    draw.text((28, 58), "Same chair pixels and scale; only grid center changes. Ignore occlusion/depth in this sheet.", font=font(15), fill=MUTED)
    boxes = [(24, 95, 625, 920), (650, 95, 1250, 920), (1275, 95, 1876, 920)]
    for candidate, box in zip(CANDIDATES, boxes):
        met = all_metrics[candidate["id"]]
        panel(draw, box, f"{candidate['id']} center [{met['center'][0]:.3f},{met['center'][1]:.3f}]")
        layer, pos, origin = place_chair(chair, pivot, met["center"])
        comp = desk.copy(); comp.alpha_composite(layer)
        crop = comp.crop((180, 145, 850, 760))
        view = fit(crop, (550, 650))
        out.paste(view.convert("RGB"), (box[0] + (box[2] - box[0] - view.width) // 2, box[1] + 75))
        draw.text((box[0] + 25, 805), "SIMPLE WHOLE-CHAIR OVERLAY", font=font(13, True), fill=RED)
        draw.text((box[0] + 25, 832), "depth masks not applied", font=font(13), fill=RED)
        draw.text((box[0] + 25, 862), f"pivot screen [{origin[0]:.1f},{origin[1]:.1f}] / paste {pos}", font=font(12), fill=MUTED)
    draw.text((40, 955), "Only position readability is evaluated here. Final tabletop/armrest/backrest/support occlusion follows after user center selection.", font=font(14, True), fill=AMBER)
    out.save(VISUAL_SHEET)


def make_metric_sheet(all_metrics):
    out = Image.new("RGB", (1900, 980), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg POSITION CANDIDATES r10 - MEASUREMENTS", font=font(28, True), fill=TEXT)
    draw.text((28, 58), "Grid units; actual 90deg alpha contacts; exact hidden 3D footprint remains unavailable", font=font(15), fill=MUTED)
    panel(draw, (24, 95, 1876, 900), "candidate table")
    cols = [52, 610, 980, 1345]
    for x, text in zip(cols, ("metric", "A", "B", "C")):
        draw.text((x, 145), text, font=font(14, True), fill=CYAN)
    rows = [
        ("center", lambda m: f"[{m['center'][0]:.3f},{m['center'][1]:.3f}]"),
        ("delta from [0.51,1.04]", lambda m: f"[{m['delta'][0]:+.3f},{m['delta'][1]:+.3f}]"),
        ("screen shift @4x", lambda m: str(m["screen_shift"])),
        ("caster envelope x", lambda m: f"[{m['caster_bounds'][0]:.4f},{m['caster_bounds'][2]:.4f}]"),
        ("caster envelope y", lambda m: f"[{m['caster_bounds'][1]:.4f},{m['caster_bounds'][3]:.4f}]"),
        ("strict [1,2] margin", lambda m: f"{m['footprint_margin']:.4f}"),
        ("backrest proxy", lambda m: f"{m['back_status']} / {m['back_gap']:.3f}"),
        ("seat proxy insertion +x", lambda m: f"{m['seat_insertion_x']:+.3f}"),
        ("clearance S1", lambda m: f"{m['clearances']['S1']:.3f}"),
        ("clearance S2", lambda m: f"{m['clearances']['S2']:.3f}"),
        ("clearance S3", lambda m: f"{m['clearances']['S3']:.3f}"),
        ("clearance drawer", lambda m: f"{m['clearances']['D']:.3f}"),
        ("automatic gate", lambda m: "PASS" if m["pass"] else "RISK / TANGENT"),
    ]
    y = 195
    for idx, (label, fn) in enumerate(rows):
        if idx % 2 == 0:
            draw.rectangle((40, y - 10, 1850, y + 28), fill=(29, 42, 55))
        draw.text((52, y), label, font=font(13, True), fill=TEXT)
        for x, candidate in zip(cols[1:], CANDIDATES):
            value = fn(all_metrics[candidate["id"]])
            color = GREEN if value == "PASS" else (AMBER if "TANGENT" in value else TEXT)
            draw.text((x, y), value, font=font(13), fill=color)
        y += 48
    draw.text((55, 845), "Recommendation: B is the smallest candidate with both strict caster-footprint margin and positive backrest clearance.", font=font(15, True), fill=GREEN)
    draw.text((55, 875), "No candidate is approved here. Scale 198x240@4x, depth, shadow, origin, character and runtime packaging remain unresolved.", font=font(14), fill=AMBER)
    out.save(METRIC_SHEET)


def write_metadata(all_metrics):
    contact_yaml = "{ " + ", ".join(f"{name}: [{q[0]}, {q[1]}]" for name, q in SOURCE_CONTACTS.items()) + " }"
    lines = []
    for candidate in CANDIDATES:
        met = all_metrics[candidate["id"]]
        lines.append(f"  {candidate['id']}:")
        lines.append(f"    center: [{met['center'][0]:.3f}, {met['center'][1]:.3f}]")
        lines.append(f"    delta_from_rotated_start: [{met['delta'][0]:+.3f}, {met['delta'][1]:+.3f}]")
        lines.append(f"    screen_shift_4x: [{met['screen_shift'][0]}, {met['screen_shift'][1]}]")
        lines.append(f"    caster_bounds: [{', '.join(f'{v:.4f}' for v in met['caster_bounds'])}]")
        lines.append(f"    footprint_margin: {met['footprint_margin']:.4f}")
        lines.append(f"    backrest_proxy: {{ status: {met['back_status']}, gap: {met['back_gap']:.4f}, overlap_area: {met['back_overlap_area']:.4f} }}")
        lines.append(f"    obstacle_clearance: {{ S1: {met['clearances']['S1']:.4f}, S2: {met['clearances']['S2']:.4f}, S3: {met['clearances']['S3']:.4f}, drawer: {met['clearances']['D']:.4f} }}")
        lines.append(f"    automatic_gate: {'pass' if met['pass'] else 'risk-tangent'}")
        lines.append(f"    role: {candidate['role']}")
        lines.append("    status: review-not-approved")
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-90deg-position-candidates
category: reference
status: review
revision: r10
operation: deterministic-90-degree-pivot-contact-and-grid-position-calibration
imagegen_used: false
calibration_document: {{ path: ../../../prompts/reference/research-seat-chair-90deg-position-depth-calibration.md, sha256: {sha(CALIBRATION_DOC)} }}
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png, sha256: {sha(CHAIR_PATH)}, user_approved_scope: [design-identity, 90-degree-direction] }}
  chair_direction_approval: {{ path: ../../approved/reference/research-seat-chair-style-reanchor_90deg-direction_r02.approval.yaml, sha256: {sha(APPROVAL_PATH)} }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(DESK_PATH)} }}
  footprint: [1, 2]
  chair_subject_size_4x: {list(TARGET_SIZE)}
  scale_status: review-not-approved-equal-subject-height-to-0-degree-review
  facing: [1, 0]
  shadow: none
projection:
  type: orthographic-isometric-2to1
  tile_pixels_1x: [64, 32]
  work_scale: 4
  column_vector_4x: [128, -64]
  row_vector_4x: [-128, -64]
  desk_grid_origin_4x: {list(GRID_ORIGIN)}
landmarks:
  source_bbox: {list(SOURCE_BBOX)}
  source_size: {list(SOURCE_SIZE)}
  base_pivot_pixel: {list(SOURCE_BASE_PIVOT)}
  caster_contact_pixels: {contact_yaml}
  fifth_caster: partly-occluded-conservative-visible-lower-boundary-estimate
rotated_start_diagnostic:
  center: [0.51, 1.04]
  source: transform-of-approved-0deg-center-y-two-minus-x
  result: fails-actual-90deg-caster-contact-footprint-by-approximately-0.012-grid-x
proxy_method:
  seat_and_backrest: exact-90-degree-transform-of-approved-0deg-conservative-proxies
  hidden_3d_geometry_available: false
candidates:
{chr(10).join(lines)}
recommendation: B-smallest-positive-strict-footprint-and-backrest-clearance
outputs:
  origin_contact_diagnostic: {{ path: ../../review/reference/{CONTACT_SHEET.name}, sha256: {sha(CONTACT_SHEET)} }}
  planar_candidates: {{ path: ../../review/reference/{PLAN_SHEET.name}, sha256: {sha(PLAN_SHEET)} }}
  visual_candidates: {{ path: ../../review/reference/{VISUAL_SHEET.name}, sha256: {sha(VISUAL_SHEET)} }}
  metric_table: {{ path: ../../review/reference/{METRIC_SHEET.name}, sha256: {sha(METRIC_SHEET)} }}
decision_boundary: user-must-select-A-B-or-C-before-90-degree-semantic-partition-and-pairwise-depth
not_approved: [any-90-degree-center, scale-198x240, 90-degree-depth, shadow, canonical-chair-replacement, character, seated-contact, work, final-origin, runtime-alpha]
""", encoding="utf-8")


def main():
    assert sha(CHAIR_PATH) == "965A06FCD5D6FE46E3B8962A944BBF4D7EA431383FB50CC5D0CDA83B1BA13686"
    assert sha(DESK_PATH) == "558094960DD115D0A896D12CECBAB644F10C07DF1472D1E089DC6B3BCB09D397"
    assert TABLETOP == [(0.45, 1.90), (0.45, 0.75), (0.16, 0.75), (0.16, 0.10), (0.88, 0.10), (0.88, 1.90)]
    full, source, chair, scale, pivot = load_chair()
    desk = Image.open(DESK_PATH).convert("RGBA")
    assert desk.size == CANVAS and chair.size == TARGET_SIZE
    all_metrics = {candidate["id"]: metrics(candidate, scale) for candidate in CANDIDATES}
    assert all(met["footprint_margin"] >= 0 for met in all_metrics.values())
    assert all_metrics["A"]["back_status"] == "tangent"
    assert all_metrics["B"]["pass"] and all_metrics["C"]["pass"]
    assert metrics({"center": PROVISIONAL_ROTATED_CENTER}, scale)["footprint_margin"] < 0
    make_contact_sheet(source, scale)
    make_plan_sheet(all_metrics)
    make_visual_sheet(desk, chair, pivot, all_metrics)
    make_metric_sheet(all_metrics)
    write_metadata(all_metrics)
    for path in (CONTACT_SHEET, PLAN_SHEET, VISUAL_SHEET, METRIC_SHEET, METADATA):
        print(path, sha(path))
    for key, value in all_metrics.items():
        print(key, value)


if __name__ == "__main__":
    main()
