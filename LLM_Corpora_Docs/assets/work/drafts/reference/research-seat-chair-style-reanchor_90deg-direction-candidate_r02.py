from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
AUDIT_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_90deg-reuse-audit_r01.py"

R02_0_ALPHA = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"
R01_ALPHA = DRAFT / "research-seat-chair-style-reanchor_0deg_r01_alpha.png"
ATTEMPT01 = DRAFT / "research-seat-chair-style-reanchor_90deg_r01_attempt01_rejected_raw.png"
ATTEMPT02_RAW = DRAFT / "research-seat-chair-style-reanchor_90deg_r02_attempt02_raw.png"
ATTEMPT02_ALPHA = DRAFT / "research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png"
DESK_90 = ROOT / "work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png"

PAIR = REVIEW / "research-seat-chair-style-reanchor_0deg-90deg-direction-pair_r02.png"
COMPONENTS = REVIEW / "research-seat-chair-style-reanchor_90deg-rigid-assembly_r02.png"
HISTORY = REVIEW / "research-seat-chair-style-reanchor_90deg-history-comparison_r02.png"
DESK_PREVIEW = REVIEW / "research-seat-chair-style-reanchor_90deg-desk-axis-preview_r02.png"
ALPHA_INSPECTION = REVIEW / "research-seat-chair-style-reanchor_90deg-alpha-inspection_r02.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_90deg-direction-candidate_r02.metadata.yaml"


def load_module():
    spec = importlib.util.spec_from_file_location("audit", AUDIT_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


audit = load_module()
m = audit.m


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def crop_alpha(path: Path):
    image = Image.open(path).convert("RGBA")
    alpha = np.asarray(image)[:, :, 3]
    ys, xs = np.where(alpha > 0)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))
    return image.crop(bbox), bbox


def normalize(path: Path, target_h=702):
    crop, bbox = crop_alpha(path)
    return crop.resize((round(crop.width * target_h / crop.height), target_h), Image.Resampling.LANCZOS), bbox


def fit(image: Image.Image, size: tuple[int, int]):
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw: ImageDraw.ImageDraw, box, title: str):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=m.font(15, True), fill=m.TEXT)


def checker(size, step=24, colors=((44, 54, 64, 255), (58, 68, 78, 255))):
    out = Image.new("RGBA", size, colors[0])
    draw = ImageDraw.Draw(out)
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            if (x // step + y // step) % 2:
                draw.rectangle((x, y, x + step - 1, y + step - 1), fill=colors[1])
    return out


def paste_subject(out, image, box):
    board = checker((box[2] - box[0] - 40, box[3] - box[1] - 100))
    view = fit(image, (board.width - 24, board.height - 24))
    board.alpha_composite(view, ((board.width - view.width) // 2, (board.height - view.height) // 2))
    out.paste(board.convert("RGB"), (box[0] + 20, box[1] + 58))
    return (box[0] + 20 + (board.width - view.width) // 2, box[1] + 58 + (board.height - view.height) // 2, view.width, view.height)


def map_point(pos, point, source_size):
    x, y, w, h = pos
    return (x + point[0] * w / source_size[0], y + point[1] * h / source_size[1])


def arrow(draw, start, end, color, label):
    audit.arrow(draw, start, end, color, label)


def aligned_arrays(a: Image.Image, b: Image.Image, canvas_w=720):
    arrays = []
    for image in (a, b):
        source = np.asarray(image)
        board = np.zeros((a.height, canvas_w, 4), np.uint8)
        x = (canvas_w - image.width) // 2
        board[:, x:x + image.width] = source
        arrays.append(board)
    return arrays


def similarity_metrics(n0: Image.Image, n90: Image.Image, historical: Image.Image):
    a0, a90 = aligned_arrays(n0, n90)
    _, ah = aligned_arrays(n0, historical)
    yy = np.indices((n0.height, a0.shape[1]))[0]
    upper = yy < 430
    lower = yy > 430

    def iou(x, y, region):
        mx = (x[:, :, 3] > 64) & region
        my = (y[:, :, 3] > 64) & region
        return float((mx & my).sum() / (mx | my).sum()), int((mx ^ my).sum())

    upper_iou, upper_diff = iou(a90, ah, upper)
    lower_iou, lower_diff = iou(a0, a90, lower)
    lower_mirror_iou, _ = iou(a0, np.fliplr(a90), lower)
    old_lower_iou, _ = iou(a0, ah, lower)
    return {
        "upper_attempt02_vs_r01_iou": upper_iou,
        "upper_attempt02_vs_r01_diff": upper_diff,
        "lower_r02_vs_attempt02_iou": lower_iou,
        "lower_r02_vs_attempt02_mirror_iou": lower_mirror_iou,
        "lower_r02_vs_attempt02_diff": lower_diff,
        "historical_lower_r02_vs_r01_iou": old_lower_iou,
    }


def make_pair_sheet(n0, n90):
    out = Image.new("RGB", (1900, 1120), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "CHAIR 0deg / 90deg DIRECTION PAIR r02 - EQUAL BBOX HEIGHT", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Both subjects normalized to 702px height; direction/design review only, not scale or placement approval", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 925, 990), (975, 95, 1876, 990)]
    positions = []
    for box, title, image in zip(boxes, ("APPROVED r02 0deg / facing grid +y", "REVIEW attempt02 90deg / facing grid +x"), (n0, n90)):
        panel(draw, box, title)
        positions.append(paste_subject(out, image, box))

    landmark_sets = [
        ((292, 556), (292, 300), (465, 238), (110, 210), (584 * 702 / 686, 702)),
        ((290, 550), (290, 310), (125, 245), (465, 215), (580, 702)),
    ]
    for index, (pos, data) in enumerate(zip(positions, landmark_sets)):
        base, seat, back, front, size = data
        base, seat, back, front = [map_point(pos, point, size) for point in (base, seat, back, front)]
        for point, label, color in ((base, "BASE", m.AMBER), (seat, "SEAT", m.GREEN), (back, "BACK", m.CYAN)):
            draw.ellipse((point[0] - 8, point[1] - 8, point[0] + 8, point[1] + 8), fill=color, outline=(255, 255, 255), width=2)
            draw.text((point[0] + 10, point[1] - 8), label, font=m.font(12, True), fill=color)
        arrow(draw, seat, front, m.MAGENTA, "SEAT FRONT")
        grid_end = (seat[0] + (-120 if index == 0 else 120), seat[1] - 60)
        arrow(draw, seat, grid_end, m.CYAN, "+y" if index == 0 else "+x")

    draw.text((42, 1028), "0deg: back screen-right / front upper-left    90deg: back screen-left / front upper-right", font=m.font(15, True), fill=m.GREEN)
    draw.text((42, 1066), "PASS candidate: same identity and rear-three-quarter language; exact ImageGen camera proof remains visual-only.", font=m.font(15), fill=m.AMBER)
    out.save(PAIR)


def make_component_sheet(metrics):
    out = Image.new("RGB", (1900, 1060), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg attempt02 - COMPONENT / RIGID-ASSEMBLY VISUAL AUDIT", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Counts and normalized alpha comparisons; exact hidden 3D rotation remains unavailable", font=m.font(15), fill=m.MUTED)
    panel(draw, (24, 95, 1875, 1000), "approved r02 0deg vs attempt02 90deg")
    cols = [52, 550, 910, 1280, 1630]
    for x, text in zip(cols, ("component / rule", "0deg", "90deg attempt02", "result", "evidence")):
        draw.text((x, 145), text, font=m.font(14, True), fill=m.CYAN)
    rows = [
        ("chair / seat / backrest", "1 / 1 / 1", "1 / 1 / 1", "PASS", "same shell + inset"),
        ("chunky armrests", "2", "2", "PASS", "near/far order rotated"),
        ("center column", "1 short", "1 short", "PASS", "mechanically connected"),
        ("spokes / casters", "5 / 5 intent", "5 / 5 visible intent", "PASS", "separate spoke ends"),
        ("back + seat front", "right / upper-left", "left / upper-right", "PASS", "target grid +x"),
        ("rear three-quarter camera", "visual pass", "visual pass", "PASS", "not front product view"),
        ("upper assembly identity IoU", "historical r01 scaffold", f"{metrics['upper_attempt02_vs_r01_iou']:.3f}", "PASS", "upper assembly preserved"),
        ("old historical lower-base IoU", "r02 vs r01", f"{metrics['historical_lower_r02_vs_r01_iou']:.3f}", "FAIL HISTORY", "frozen-like old evidence"),
        ("new lower-base direct IoU", "r02 vs attempt02", f"{metrics['lower_r02_vs_attempt02_iou']:.3f}", "PASS CHANGE", "substantial spoke-pattern change"),
        ("new lower-base mirror IoU", "r02 vs mirrored attempt02", f"{metrics['lower_r02_vs_attempt02_mirror_iou']:.3f}", "VISUAL ONLY", "not treated as proof"),
        ("new lower-base differing pixels", "reference", str(metrics['lower_r02_vs_attempt02_diff']), "PASS CHANGE", "greater change than old r01"),
        ("whole rigid assembly pair", "approved 0deg", "attempt02 candidate", "VISUAL PASS", "user approval required"),
    ]
    y = 205
    for index, row in enumerate(rows):
        if index % 2 == 0:
            draw.rectangle((42, y - 7, 1850, y + 29), fill=(29, 41, 53))
        for x, text in zip(cols, row):
            color = m.RED if text.startswith("FAIL") else (m.GREEN if text.startswith("PASS") or text == "VISUAL PASS" else m.TEXT)
            draw.text((x, y), text, font=m.font(13, x == cols[0]), fill=color)
        y += 55
    draw.text((55, 915), "AUDIT RESULT: attempt02 passes the requested visual direction, design identity and lower-base change gate.", font=m.font(15, True), fill=m.GREEN)
    draw.text((55, 955), "Approval request is direction/design pair only; center [0.51,1.04], depth, scale and runtime remain unapproved.", font=m.font(14), fill=m.AMBER)
    out.save(COMPONENTS)


def green_subject_crop(path: Path):
    image = Image.open(path).convert("RGBA")
    array = np.asarray(image.convert("RGB"))
    green = (array[:, :, 1] > 160) & (array[:, :, 1] > array[:, :, 0] * 1.45) & (array[:, :, 1] > array[:, :, 2] * 1.45)
    subject = ~green
    ys, xs = np.where(subject)
    return image.crop((int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)))


def make_history_sheet(historical, candidate):
    failed = green_subject_crop(ATTEMPT01)
    out = Image.new("RGB", (2100, 980), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg DIRECTION HISTORY - r01 / rejected attempt01 / attempt02", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "attempt01 remains negative comparison only and was not an attempt02 input", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 680, 865), (720, 95, 1376, 865), (1416, 95, 2072, 865)]
    items = [
        ("historical r01 - direction pass / base proof fail", historical, m.AMBER),
        ("attempt01 - camera/direction rejected", failed, m.RED),
        ("attempt02 - review direction candidate", candidate, m.GREEN),
    ]
    positions = []
    for box, (title, image, color) in zip(boxes, items):
        panel(draw, box, title)
        positions.append(paste_subject(out, image, box))
        draw.rectangle((box[0] + 16, box[1] + 48, box[2] - 16, box[3] - 16), outline=color, width=3)
    p = positions[0]
    arrow(draw, (p[0] + p[2] * .52, p[1] + p[3] * .46), (p[0] + p[2] * .82, p[1] + p[3] * .31), m.GREEN, "upper-right")
    p = positions[1]
    arrow(draw, (p[0] + p[2] * .48, p[1] + p[3] * .48), (p[0] + p[2] * .78, p[1] + p[3] * .72), m.RED, "lower-right FAIL")
    p = positions[2]
    arrow(draw, (p[0] + p[2] * .52, p[1] + p[3] * .46), (p[0] + p[2] * .82, p[1] + p[3] * .31), m.GREEN, "upper-right")
    draw.text((42, 915), "attempt02 keeps the r01 camera scaffold while changing the lower spoke/caster screen pattern; no automatic repeat was used.", font=m.font(15, True), fill=m.TEXT)
    out.save(HISTORY)


def make_desk_preview(candidate):
    desk = Image.open(DESK_90).convert("RGBA")
    chair = candidate.resize((round(candidate.width * 240 / candidate.height), 240), Image.Resampling.LANCZOS)
    # Attempt02 local pivot estimate on the 580x702 subject crop.
    pivot = (290 * 240 / 702, 550 * 240 / 702)
    center = (0.51, 1.04)
    origin = m.project(center)
    pos = (round(origin[0] - pivot[0]), round(origin[1] - pivot[1]))
    composite = desk.copy()
    composite.alpha_composite(chair, pos)

    out = Image.new("RGB", (1900, 1000), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "attempt02 90deg - APPROVED DESK AXIS PREVIEW", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Provisional center [0.51,1.04] and 240px@4x height; simple axis overlay, no position/depth/scale approval", font=m.font(15), fill=m.MUTED)
    panel(draw, (24, 95, 1250, 925), "approved 90deg desk + direction candidate")
    crop = composite.crop((180, 130, 850, 760))
    view = fit(crop, (1130, 720))
    out.paste(view.convert("RGB"), (70, 160))
    panel(draw, (1280, 95, 1875, 925), "direction-only gate")
    ox, oy = 1530, 340
    arrow(draw, (ox, oy), (ox + 180, oy - 90), m.CYAN, "+x / target")
    arrow(draw, (ox, oy), (ox - 180, oy - 90), m.MAGENTA, "+y")
    notes = [
        "backrest: screen-left",
        "seat front: screen-upper-right",
        "facing: grid +x",
        "desk pixels unchanged",
        "simple overlay only",
        "position/depth not evaluated",
        "scale remains provisional",
    ]
    y = 520
    for note in notes:
        draw.text((1320, y), note, font=m.font(14), fill=m.TEXT)
        y += 45
    out.save(DESK_PREVIEW)


def make_alpha_sheet(raw, alpha, bbox):
    out = Image.new("RGB", (1900, 1000), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "attempt02 CHROMA / ALPHA INSPECTION", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Built-in ImageGen raw preserved; alpha made with remove_chroma_key auto-border soft-matte + despill", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 925, 885), (975, 95, 1876, 885)]
    for box, title, image in zip(boxes, ("raw #00ff00 source", "alpha candidate on checker"), (raw, alpha)):
        panel(draw, box, title)
        board = checker((830, 680), colors=((220, 224, 228, 255), (184, 191, 198, 255)))
        view = fit(image, (790, 640))
        board.alpha_composite(view, ((830 - view.width) // 2, (680 - view.height) // 2))
        out.paste(board.convert("RGB"), (box[0] + 35, box[1] + 60))
    alpha_array = np.asarray(alpha)[:, :, 3]
    draw.text((42, 925), f"canvas {alpha.size} / alpha bounds {bbox} / subject {bbox[2]-bbox[0]}x{bbox[3]-bbox[1]} / transparent corners 4 / partial alpha {int(((alpha_array>0)&(alpha_array<255)).sum())}", font=m.font(14, True), fill=m.GREEN)
    draw.text((42, 960), "No floor, shadow or reflection is baked into the alpha candidate.", font=m.font(14), fill=m.AMBER)
    out.save(ALPHA_INSPECTION)


def write_metadata(metrics, bbox, alpha_validation):
    METADATA.write_text(
        f"""schema_version: 1
asset_id: reference/research-seat-chair-90deg-direction-candidate
category: reference
status: review
revision: r02-attempt02
operation: one-call-imagegen-targeted-lower-base-rotation-correction-and-chroma-alpha
generation:
  tool: built-in-imagegen
  model_identifier: not-exposed-by-tool
  use_case: precise-object-edit
  calls: 1
  prompt: ../../../prompts/reference/research-seat-chair-90deg-direction.md
input_roles:
  edit_target_historical_r01: {{ path: ./research-seat-chair-style-reanchor_0deg_r01_raw.png, sha256: {sha(DRAFT / 'research-seat-chair-style-reanchor_0deg_r01_raw.png')}, role: correct-camera-and-upper-assembly-scaffold }}
  approved_zero_degree_identity: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_raw.png, sha256: {sha(DRAFT / 'research-seat-chair-style-reanchor_corrected-0deg_r02_raw.png')}, role: design-material-component-identity }}
  approved_90_degree_desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(DESK_90)}, role: projection-axis-only-not-rendered }}
  rejected_attempt01_used_as_input: false
source:
  raw: {{ path: ./research-seat-chair-style-reanchor_90deg_r02_attempt02_raw.png, sha256: {sha(ATTEMPT02_RAW)} }}
  alpha: {{ path: ./research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png, sha256: {sha(ATTEMPT02_ALPHA)} }}
  alpha_method: remove-chroma-key-auto-border-soft-matte-threshold-12-220-despill
alpha_validation:
  canvas_pixels: [{alpha_validation['canvas'][0]}, {alpha_validation['canvas'][1]}]
  bounds: {list(bbox)}
  bounds_pixels: [{bbox[2]-bbox[0]}, {bbox[3]-bbox[1]}]
  transparent_corners: 4
  opaque_pixels: {alpha_validation['opaque']}
  partial_pixels: {alpha_validation['partial']}
  transparent_pixels: {alpha_validation['transparent']}
component_review:
  seat: 1
  backrest: 1
  armrests: 2
  center_column: 1
  spokes: 5
  casters: 5-construction-intent-four-full-one-rear-partially-occluded
direction_review:
  facing_grid: [1, 0]
  backrest_screen_left: pass
  seat_front_screen_upper_right: pass
  rear_three_quarter: pass
  front_product_view: absent
  horizontal_mirror_used: false
  approved_90_degree_desk_axis_visual_match: pass
  exact_two_to_one_camera_proof: unavailable-imagegen-limitation
identity_review:
  upper_assembly_alpha_iou_vs_historical_r01: {metrics['upper_attempt02_vs_r01_iou']:.6f}
  white_shell_blue_inset: pass
  panel_thickness_radius_material: pass
rigid_assembly_visual_review:
  historical_frozen_like_lower_base_iou: {metrics['historical_lower_r02_vs_r01_iou']:.6f}
  new_lower_base_iou_vs_zero_degree: {metrics['lower_r02_vs_attempt02_iou']:.6f}
  new_lower_base_mirror_iou_vs_zero_degree: {metrics['lower_r02_vs_attempt02_mirror_iou']:.6f}
  new_lower_base_differing_pixels: {metrics['lower_r02_vs_attempt02_diff']}
  result: visual-pass-substantial-base-spoke-caster-pattern-change
  exact_hidden_3d_rotation_proof: unavailable
provisional_preview:
  transformed_center_from_0deg: [0.51, 1.04]
  status: direction-axis-preview-only-not-position-depth-or-scale-approval
outputs:
  direction_pair: {{ path: ../../review/reference/{PAIR.name}, sha256: {sha(PAIR)} }}
  rigid_assembly: {{ path: ../../review/reference/{COMPONENTS.name}, sha256: {sha(COMPONENTS)} }}
  history_comparison: {{ path: ../../review/reference/{HISTORY.name}, sha256: {sha(HISTORY)} }}
  desk_axis_preview: {{ path: ../../review/reference/{DESK_PREVIEW.name}, sha256: {sha(DESK_PREVIEW)} }}
  alpha_inspection: {{ path: ../../review/reference/{ALPHA_INSPECTION.name}, sha256: {sha(ALPHA_INSPECTION)} }}
decision_boundary: user-approval-required-for-90-degree-direction-and-design-pair-only
not_approved: [90-degree-position, 90-degree-depth, scale, shadow, canonical-chair-replacement, character, seated-contact, work, final-origin, runtime-alpha-packaging]
""",
        encoding="utf-8",
    )


def main():
    n0, b0 = normalize(R02_0_ALPHA)
    nh, bh = normalize(R01_ALPHA)
    n90, b90 = normalize(ATTEMPT02_ALPHA)
    metrics = similarity_metrics(n0, n90, nh)
    alpha = Image.open(ATTEMPT02_ALPHA).convert("RGBA")
    raw = Image.open(ATTEMPT02_RAW).convert("RGBA")
    alpha_array = np.asarray(alpha)[:, :, 3]
    alpha_validation = {
        "canvas": alpha.size,
        "opaque": int((alpha_array == 255).sum()),
        "partial": int(((alpha_array > 0) & (alpha_array < 255)).sum()),
        "transparent": int((alpha_array == 0).sum()),
    }

    assert metrics["upper_attempt02_vs_r01_iou"] > 0.90
    assert metrics["lower_r02_vs_attempt02_iou"] < 0.80
    assert metrics["historical_lower_r02_vs_r01_iou"] > 0.90
    assert all(alpha_array[y, x] == 0 for x, y in ((0, 0), (alpha.width - 1, 0), (0, alpha.height - 1), (alpha.width - 1, alpha.height - 1)))

    make_pair_sheet(n0, n90)
    make_component_sheet(metrics)
    make_history_sheet(nh, n90)
    make_desk_preview(n90)
    make_alpha_sheet(raw, alpha, b90)
    write_metadata(metrics, b90, alpha_validation)
    print(metrics)
    print("bbox", b90, "alpha", alpha_validation)
    for path in (PAIR, COMPONENTS, HISTORY, DESK_PREVIEW, ALPHA_INSPECTION, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
