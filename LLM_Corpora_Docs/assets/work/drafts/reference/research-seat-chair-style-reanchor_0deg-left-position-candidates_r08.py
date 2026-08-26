from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R07_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-position-candidates_r07.py"

PLAN_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-left-position-candidates-planar_r08.png"
VISUAL_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-left-position-candidates-visual_r08.png"
METRIC_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-left-position-candidates-metrics_r08.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-left-position-candidates_r08.metadata.yaml"


def load_module():
    spec = importlib.util.spec_from_file_location("r07", R07_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


q = load_module()
m = q.m
r06 = q.r06

BASE_CENTER = (1.02, 0.51)
CANDIDATES = [
    {"id": "A", "label": "TANGENT", "center": (0.97, 0.51), "intent": "smallest left move; proxy tangent"},
    {"id": "B", "label": "SMALL CLEARANCE", "center": (0.96, 0.51), "intent": "recommended; 0.01 grid proxy gap"},
    {"id": "C", "label": "VISIBLE CLEARANCE", "center": (0.94, 0.51), "intent": "0.03 grid proxy gap"},
]


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def fit(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw: ImageDraw.ImageDraw, box, title: str):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=m.font(15, True), fill=m.TEXT)


def pp_factory(box):
    def pp(point):
        x, y = point
        ox = box[0] + 330
        oy = box[1] + 430
        return (ox + (x - y) * 190, oy - (x + y) * 95)
    return pp


def draw_plan(draw: ImageDraw.ImageDraw, box, candidate, met):
    pp = pp_factory(box)
    grid = [(0, 0), (2, 0), (2, 1), (0, 1)]
    tabletop = [(0.10, 0.45), (1.25, 0.45), (1.25, 0.16), (1.90, 0.16), (1.90, 0.88), (0.10, 0.88)]
    draw.polygon([pp(v) for v in grid], fill=(31, 61, 76), outline=m.CYAN)
    draw.line([pp((1, 0)), pp((1, 1))], fill=(75, 125, 150), width=2)
    draw.polygon([pp(v) for v in tabletop], fill=(215, 223, 228), outline=(255, 255, 255))
    draw.polygon([pp(v) for v in q.rect_poly(met["seat"])], fill=(72, 132, 108), outline=m.GREEN)
    draw.polygon([pp(v) for v in q.rect_poly(met["back"])], fill=(45, 112, 155), outline=m.CYAN)

    old = pp(BASE_CENTER)
    new = pp(met["center"])
    draw.line([old, new], fill=m.AMBER, width=5)
    draw.ellipse((old[0] - 6, old[1] - 6, old[0] + 6, old[1] + 6), fill=m.RED)
    draw.ellipse((new[0] - 7, new[1] - 7, new[0] + 7, new[1] + 7), fill=m.AMBER)

    for contact in met["contacts"].values():
        p = pp(contact)
        draw.ellipse((p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4), fill=(236, 214, 92))

    lines = [
        f"center [{met['center'][0]:.2f}, {met['center'][1]:.2f}]",
        f"left shift {met['delta'][0]:+.2f} grid / screen {met['screen_shift']} px@4x",
        f"backrest proxy: {met['back_status']} / gap {met['back_gap']:.3f}",
        f"caster bounds x[{met['caster_bounds'][0]:.3f},{met['caster_bounds'][2]:.3f}]",
        f"caster bounds y[{met['caster_bounds'][1]:.3f},{met['caster_bounds'][3]:.3f}]",
        f"strict [2,1] margin {met['footprint_margin']:.4f}",
    ]
    y = box[1] + 625
    for idx, line in enumerate(lines):
        color = m.GREEN if idx in (2, 5) else m.TEXT
        draw.text((box[0] + 28, y), line, font=m.font(14, idx in (0, 2)), fill=color)
        y += 39


def make_plan_sheet(metrics):
    out = Image.new("RGB", (2100, 1120), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "r08 LEFT-ONLY CENTER MOVEMENT - PLANAR CANDIDATES", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Fixed: 204x240@4x, center y=0.51, facing +y, r06 semantics. Only grid x decreases.", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 680, 995), (720, 95, 1376, 995), (1416, 95, 2072, 995)]
    for candidate, box in zip(CANDIDATES, boxes):
        panel(draw, box, f"{candidate['id']} - {candidate['label']}")
        draw_plan(draw, box, candidate, metrics[candidate["id"]])
        draw.text((box[0] + 28, box[3] - 55), candidate["intent"], font=m.font(14, True), fill=m.AMBER)
    draw.text((38, 1045), "All three caster envelopes remain inside [2,1]. A is tangent; B/C add conservative backrest-proxy clearance.", font=m.font(15, True), fill=m.CYAN)
    out.save(PLAN_SHEET)


def make_visual_sheet(previews, metrics, overlaps):
    out = Image.new("RGB", (2100, 1180), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "r08 LEFT-ONLY MOVEMENT - DIAGNOSTIC COMPOSITES", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "No ImageGen, no rescale, no rotation, no shadow. r06 backrest_full remains a continuous foreground diagnostic.", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 680, 1020), (720, 95, 1376, 1020), (1416, 95, 2072, 1020)]
    for candidate, box in zip(CANDIDATES, boxes):
        met = metrics[candidate["id"]]
        panel(draw, box, f"{candidate['id']} - center {met['center']}")
        crop = previews[candidate["id"]].crop((275, 225, 735, 700))
        view = fit(crop, (610, 720))
        out.paste(view.convert("RGB"), (box[0] + (656 - view.width) // 2, box[1] + 62))
        draw.text((box[0] + 28, 845), f"planar proxy {met['back_status']} / gap {met['back_gap']:.3f}", font=m.font(15, True), fill=m.GREEN)
        draw.text((box[0] + 28, 885), f"screen backrest-tabletop overlap {overlaps[candidate['id']]} px@4x", font=m.font(14), fill=m.TEXT)
        draw.text((box[0] + 28, 925), "visual overlap is height/depth, not planar penetration", font=m.font(13), fill=m.MUTED)
        draw.text((box[0] + 28, 963), "placement review only - not final depth", font=m.font(14, True), fill=m.AMBER)
    draw.text((38, 1065), "Recommendation: B is the smallest candidate with positive conservative planar clearance. User selection is still required.", font=m.font(15, True), fill=m.AMBER)
    draw.text((38, 1105), "A/B/C keep exactly the same chair pixels, scale, direction and y center; each is translated as one rigid raster.", font=m.font(15), fill=m.TEXT)
    out.save(VISUAL_SHEET)


def make_metric_sheet(metrics, overlaps):
    out = Image.new("RGB", (1900, 1040), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "r08 LEFT-MOVEMENT METRICS", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Conservative planar proxies and measured caster contacts; hidden 3D geometry remains unresolved.", font=m.font(15), fill=m.MUTED)
    panel(draw, (24, 95, 1875, 990), "CANDIDATE TABLE")
    columns = [50, 760, 1120, 1480]
    for x, text in zip(columns, ["metric", "A tangent", "B recommended", "C clearer"]):
        draw.text((x, 145), text, font=m.font(15, True), fill=m.CYAN)

    rows = []
    rows.append(("center", [f"[{metrics[c['id']]['center'][0]:.2f},{metrics[c['id']]['center'][1]:.2f}]" for c in CANDIDATES]))
    rows.append(("delta from r06", [f"[{metrics[c['id']]['delta'][0]:+.2f},{metrics[c['id']]['delta'][1]:+.2f}]" for c in CANDIDATES]))
    rows.append(("screen shift @4x", [str(metrics[c["id"]]["screen_shift"]) for c in CANDIDATES]))
    rows.append(("backrest proxy", [metrics[c["id"]]["back_status"] for c in CANDIDATES]))
    rows.append(("proxy minimum gap", [f"{metrics[c['id']]['back_gap']:.3f}" for c in CANDIDATES]))
    rows.append(("caster envelope", [f"x[{metrics[c['id']]['caster_bounds'][0]:.3f},{metrics[c['id']]['caster_bounds'][2]:.3f}] y[{metrics[c['id']]['caster_bounds'][1]:.3f},{metrics[c['id']]['caster_bounds'][3]:.3f}]" for c in CANDIDATES]))
    rows.append(("strict footprint margin", [f"{metrics[c['id']]['footprint_margin']:.4f}" for c in CANDIDATES]))
    rows.append(("min clearance S1", [f"{metrics[c['id']]['clearances']['S1']:.3f}" for c in CANDIDATES]))
    rows.append(("min clearance S2", [f"{metrics[c['id']]['clearances']['S2']:.3f}" for c in CANDIDATES]))
    rows.append(("min clearance S3", [f"{metrics[c['id']]['clearances']['S3']:.3f}" for c in CANDIDATES]))
    rows.append(("min clearance drawer", [f"{metrics[c['id']]['clearances']['D']:.3f}" for c in CANDIDATES]))
    rows.append(("seat proxy insertion", [f"{metrics[c['id']]['seat_proxy_insertion']:+.3f}" for c in CANDIDATES]))
    rows.append(("screen backrest-table overlap", [f"{overlaps[c['id']]} px@4x" for c in CANDIDATES]))

    y = 205
    for i, (label, values) in enumerate(rows):
        if i % 2 == 0:
            draw.rectangle((42, y - 7, 1850, y + 29), fill=(29, 41, 53))
        draw.text((55, y), label, font=m.font(13, True), fill=m.MUTED)
        for x, value in zip(columns[1:], values):
            draw.text((x, y), value, font=m.font(13), fill=m.TEXT)
        y += 51

    draw.text((55, 900), "Gate: footprint PASS for A/B/C; proxy A TANGENT; proxy B/C CLEAR. B is recommended but not selected.", font=m.font(14, True), fill=m.GREEN)
    draw.text((55, 940), "Screen overlap is expected for a tall backrest and is resolved by depth, not by shrinking or hiding the chair.", font=m.font(14), fill=m.MUTED)
    out.save(METRIC_SHEET)


def write_metadata(metrics, overlaps):
    candidate_lines = []
    for candidate in CANDIDATES:
        met = metrics[candidate["id"]]
        role = "recommended-smallest-positive-proxy-clearance" if candidate["id"] == "B" else "review-alternative"
        candidate_lines.append(
            f"  {candidate['id']}:\n"
            f"    center: [{met['center'][0]:.2f}, {met['center'][1]:.2f}]\n"
            f"    delta_from_r06: [{met['delta'][0]:.2f}, {met['delta'][1]:.2f}]\n"
            f"    screen_shift_4x: [{met['screen_shift'][0]}, {met['screen_shift'][1]}]\n"
            f"    backrest_proxy_status: {met['back_status']}\n"
            f"    backrest_minimum_gap_grid: {met['back_gap']:.4f}\n"
            f"    caster_bounds: [{met['caster_bounds'][0]:.4f}, {met['caster_bounds'][1]:.4f}, {met['caster_bounds'][2]:.4f}, {met['caster_bounds'][3]:.4f}]\n"
            f"    footprint_margin: {met['footprint_margin']:.4f}\n"
            f"    obstacle_clearance: {{ S1: {met['clearances']['S1']:.4f}, S2: {met['clearances']['S2']:.4f}, S3: {met['clearances']['S3']:.4f}, drawer: {met['clearances']['D']:.4f} }}\n"
            f"    backrest_tabletop_screen_overlap_pixels: {overlaps[candidate['id']]}\n"
            f"    role: {role}\n"
            f"    status: review-not-approved"
        )

    METADATA.write_text(
        f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-left-position-candidates
category: reference
status: review
revision: r08
operation: deterministic-grid-minus-x-center-only-candidates
imagegen_used: false
user_instruction: slight-left-movement
approved_input:
  r06_mask_and_collision_diagnostic: {{ status: user-approved-as-valid, metadata: ./research-seat-chair-style-reanchor_0deg-backrest-collision-diagnostic_r06.metadata.yaml }}
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(m.CHAIR_PATH)} }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(m.DESK_PATH)} }}
  chair_size_4x: [204, 240]
  base_center: [1.02, 0.51]
  center_y: 0.51
  direction: {{ back: screen-right, seat_front: screen-upper-left, facing: [0, 1] }}
  semantic_partition: r06
  shadow: none
movement_rule:
  axis: grid-x-only
  direction: negative-x-left
  whole_chair_rigid_translation: true
  scale_rotation_color_or_component_pixels_changed: false
candidates:
{chr(10).join(candidate_lines)}
proxy_boundary:
  exact_hidden_3d_available: false
  backrest_proxy_method: r06-conservative-axis-aligned-grid-proxy
  caster_contacts: measured-visible-four-plus-structural-estimated-fifth
  all_candidates_inside_strict_2x1_footprint: true
  recommendation: B-smallest-positive-conservative-proxy-clearance
outputs:
  planar_candidates: {{ path: ../../review/reference/{PLAN_SHEET.name}, sha256: {sha(PLAN_SHEET)} }}
  visual_candidates: {{ path: ../../review/reference/{VISUAL_SHEET.name}, sha256: {sha(VISUAL_SHEET)} }}
  metric_table: {{ path: ../../review/reference/{METRIC_SHEET.name}, sha256: {sha(METRIC_SHEET)} }}
decision_boundary: user-must-select-A-B-or-C-before-final-pairwise-depth-composite
not_approved: [scale-204x240, any-candidate-center, final-depth, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",
        encoding="utf-8",
    )


def main():
    desk, _source, chair, _layer, _pos = m.load_inputs()
    local, _new_back, alpha = r06.semantic_partition(chair)
    validation = r06.validate_partition(chair, local, alpha)
    assert validation["missing"] == validation["excess"] == validation["overlap"] == validation["rgba_diff"] == 0
    desk_masks, _ = m.desk_reference_layers()

    metrics = {candidate["id"]: q.metrics(candidate) for candidate in CANDIDATES}
    previews = {}
    overlaps = {}
    for candidate in CANDIDATES:
        preview, _pos, overlap = q.diagnostic_preview(desk, chair, local, desk_masks, candidate["center"])
        previews[candidate["id"]] = preview
        overlaps[candidate["id"]] = overlap

    assert metrics["A"]["back_status"] == "tangent"
    assert metrics["B"]["back_status"] == "clear" and abs(metrics["B"]["back_gap"] - 0.01) < 1e-9
    assert metrics["C"]["back_status"] == "clear" and abs(metrics["C"]["back_gap"] - 0.03) < 1e-9
    assert all(met["footprint_margin"] > 0 for met in metrics.values())
    assert all(abs(met["center"][1] - BASE_CENTER[1]) < 1e-12 for met in metrics.values())

    make_plan_sheet(metrics)
    make_visual_sheet(previews, metrics, overlaps)
    make_metric_sheet(metrics, overlaps)
    write_metadata(metrics, overlaps)

    for candidate in CANDIDATES:
        print(candidate["id"], metrics[candidate["id"]], "screen_overlap", overlaps[candidate["id"]])
    for path in (PLAN_SHEET, VISUAL_SHEET, METRIC_SHEET, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
