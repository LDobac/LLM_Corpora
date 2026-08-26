from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R09_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-selected-B-depth_r09.py"

R02_ALPHA = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"
R01_ALPHA = DRAFT / "research-seat-chair-style-reanchor_0deg_r01_alpha.png"
R01_RAW = DRAFT / "research-seat-chair-style-reanchor_0deg_r01_raw.png"
REJECTED = DRAFT / "research-seat-chair-style-reanchor_90deg_r01_attempt01_rejected_raw.png"
DESK_90 = ROOT / "work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png"

DIRECTION = REVIEW / "research-seat-chair-style-reanchor_90deg-reuse-audit_direction_r01.png"
COMPONENTS = REVIEW / "research-seat-chair-style-reanchor_90deg-reuse-audit_components_r01.png"
FAILURE = REVIEW / "research-seat-chair-style-reanchor_90deg-reuse-audit_failure-comparison_r01.png"
DESK_PREVIEW = REVIEW / "research-seat-chair-style-reanchor_90deg-reuse-audit_desk-axis-preview_r01.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_90deg-reuse-audit_r01.metadata.yaml"


def load_module():
    spec = importlib.util.spec_from_file_location("r09", R09_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


r09 = load_module()
m = r09.m


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def crop_alpha(path: Path):
    image = Image.open(path).convert("RGBA")
    alpha = np.asarray(image)[:, :, 3]
    ys, xs = np.where(alpha > 0)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))
    return image.crop(bbox), bbox


def fit(image: Image.Image, size: tuple[int, int]):
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw: ImageDraw.ImageDraw, box, title: str):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=m.font(15, True), fill=m.TEXT)


def checker(size, step=24):
    out = Image.new("RGBA", size, (42, 52, 61, 255))
    draw = ImageDraw.Draw(out)
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            if (x // step + y // step) % 2:
                draw.rectangle((x, y, x + step - 1, y + step - 1), fill=(54, 65, 75, 255))
    return out


def normalized_sources():
    r02, b02 = crop_alpha(R02_ALPHA)
    r01, b01 = crop_alpha(R01_ALPHA)
    target_h = 686
    n02 = r02.resize((round(r02.width * target_h / r02.height), target_h), Image.Resampling.LANCZOS)
    n01 = r01.resize((round(r01.width * target_h / r01.height), target_h), Image.Resampling.LANCZOS)
    return n02, n01, b02, b01


def base_similarity(n02: Image.Image, n01: Image.Image):
    canvas = []
    for image in (n02, n01):
        board = np.zeros((686, 700, 4), np.uint8)
        array = np.asarray(image)
        x = (700 - image.width) // 2
        board[:, x:x + image.width] = array
        canvas.append(board)
    region = np.indices((686, 700))[0] > 420
    masks = [(array[:, :, 3] > 64) & region for array in canvas]
    a, b = masks
    iou = float((a & b).sum() / (a | b).sum())
    mirror = np.fliplr(b)
    mirror_iou = float((a & mirror).sum() / (a | mirror).sum())
    return iou, mirror_iou, int((a ^ b).sum())


def paste_subject(out, image, box):
    board = checker((box[2] - box[0] - 40, box[3] - box[1] - 95))
    view = fit(image, (board.width - 30, board.height - 30))
    board.alpha_composite(view, ((board.width - view.width) // 2, (board.height - view.height) // 2))
    out.paste(board.convert("RGB"), (box[0] + 20, box[1] + 55))
    return (box[0] + 20 + (board.width - view.width) // 2, box[1] + 55 + (board.height - view.height) // 2, view.width, view.height)


def map_point(pos, point, source_size):
    x, y, w, h = pos
    return (x + point[0] * w / source_size[0], y + point[1] * h / source_size[1])


def arrow(draw, start, end, color, label):
    draw.line((start, end), fill=color, width=6)
    vx, vy = end[0] - start[0], end[1] - start[1]
    length = max((vx * vx + vy * vy) ** 0.5, 1)
    ux, uy = vx / length, vy / length
    px, py = -uy, ux
    tip = end
    left = (tip[0] - ux * 18 + px * 9, tip[1] - uy * 18 + py * 9)
    right = (tip[0] - ux * 18 - px * 9, tip[1] - uy * 18 - py * 9)
    draw.polygon((tip, left, right), fill=color)
    draw.text((end[0] + 8, end[1] - 10), label, font=m.font(13, True), fill=color)


def make_direction_sheet(n02, n01):
    out = Image.new("RGB", (1900, 1120), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg REUSE AUDIT r01 - EQUAL SUBJECT-BBOX HEIGHT", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Both candidates normalized to 686px subject height; base pivot, seat, backrest and facing vectors annotated", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 925, 990), (975, 95, 1876, 990)]
    positions = []
    for box, title, image in zip(boxes, ("APPROVED r02 0deg", "HISTORICAL r01 AS 90deg REUSE CANDIDATE"), (n02, n01)):
        panel(draw, box, title)
        positions.append(paste_subject(out, image, box))

    landmarks = [
        # base pivot, seat center, backrest center, seat-front endpoint
        ((292, 556), (292, 300), (465, 238), (110, 210)),
        ((290, 548), (290, 300), (125, 238), (460, 210)),
    ]
    for idx, (pos, pts, source) in enumerate(zip(positions, landmarks, ((584, 686), (580 * 686 / 678, 686)))):
        base, seat, back, front = [map_point(pos, point, source) for point in pts]
        for point, label, color in ((base, "BASE", m.AMBER), (seat, "SEAT", m.GREEN), (back, "BACK", m.CYAN)):
            draw.ellipse((point[0] - 8, point[1] - 8, point[0] + 8, point[1] + 8), fill=color, outline=(255, 255, 255), width=2)
            draw.text((point[0] + 10, point[1] - 8), label, font=m.font(12, True), fill=color)
        arrow(draw, seat, front, m.MAGENTA, "SEAT FRONT")
        grid_end = (seat[0] + (-115 if idx == 0 else 115), seat[1] - 58)
        arrow(draw, seat, grid_end, m.CYAN, "grid +y" if idx == 0 else "grid +x")
        draw.rectangle((pos[0], pos[1] + pos[3] * 0.62, pos[0] + pos[2], pos[1] + pos[3]), outline=m.RED, width=3)

    draw.text((42, 1025), "Direction: r01 back screen-left / seat front screen-upper-right / rear-three-quarter = VISUAL PASS", font=m.font(15, True), fill=m.GREEN)
    draw.text((42, 1065), "Red base region requires independent rigid-assembly audit; direction appearance alone cannot approve the pair.", font=m.font(15, True), fill=m.AMBER)
    out.save(DIRECTION)


def make_component_sheet(iou, mirror_iou, diff_pixels):
    out = Image.new("RGB", (1900, 1050), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg REUSE AUDIT r01 - COMPONENT / RIGID ROTATION TABLE", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Visual audit only; ImageGen sources have no recoverable hidden 3D coordinates", font=m.font(15), fill=m.MUTED)
    panel(draw, (24, 95, 1875, 985), "r02 0deg vs historical r01")
    cols = [52, 560, 920, 1290, 1690]
    headers = ["component / rule", "r02 0deg", "r01 candidate", "result", "evidence"]
    for x, header in zip(cols, headers):
        draw.text((x, 145), header, font=m.font(14, True), fill=m.CYAN)
    rows = [
        ("chair count", "1", "1", "PASS", "isolated subject"),
        ("seat / backrest", "1 / 1", "1 / 1", "PASS", "same shell + inset language"),
        ("chunky armrests", "2", "2", "PASS", "near/far order changes"),
        ("center column", "1 short", "1 short", "PASS", "same massing"),
        ("spokes / casters", "5 / 5 intent", "5 / 5 intent", "COUNT PASS", "fifth caster partially occluded"),
        ("back + seat-front direction", "right / upper-left", "left / upper-right", "PASS", "target grid +x visual"),
        ("rear three-quarter camera", "visual pass", "visual pass", "PASS", "not front product view"),
        ("fixed screen-upper-left light", "visual pass", "visual pass", "PASS", "not obvious light mirror"),
        ("lower-base silhouette IoU", "reference", f"{iou:.3f}", "FAIL PROOF", "too similar after supposed 90deg"),
        ("lower-base mirrored IoU", "reference", f"{mirror_iou:.3f}", "FAIL PROOF", "mirror match exceeds direct match"),
        ("lower-base differing pixels", "reference", str(diff_pixels), "INSUFFICIENT", "screen-space only; no rigid 3D proof"),
        ("whole rigid assembly pair", "approved 0deg", "historical candidate", "FAIL", "base/caster rotation remains unproven"),
    ]
    y = 205
    for idx, row in enumerate(rows):
        if idx % 2 == 0:
            draw.rectangle((42, y - 7, 1850, y + 29), fill=(29, 41, 53))
        for x, value in zip(cols, row):
            color = m.RED if value.startswith("FAIL") else (m.GREEN if value in ("PASS", "COUNT PASS") else m.TEXT)
            draw.text((x, y), value, font=m.font(13, x == cols[0]), fill=color)
        y += 55
    draw.text((55, 905), "AUDIT RESULT: direction/design pass, but historical r01 cannot be reused unchanged because rigid base rotation proof fails.", font=m.font(15, True), fill=m.RED)
    draw.text((55, 945), "Allowed branch: one targeted attempt02 using r01 as camera scaffold; correct only lower base/spoke/caster rotation consistency.", font=m.font(14), fill=m.AMBER)
    out.save(COMPONENTS)


def subject_bbox_from_green(raw: Image.Image):
    array = np.asarray(raw.convert("RGB"))
    green = (array[:, :, 1] > 180) & (array[:, :, 1] > array[:, :, 0] * 1.7) & (array[:, :, 1] > array[:, :, 2] * 1.7)
    subject = ~green
    ys, xs = np.where(subject)
    return (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))


def make_failure_sheet(n01):
    rejected = Image.open(REJECTED).convert("RGBA")
    rb = subject_bbox_from_green(rejected)
    failed_crop = rejected.crop(rb)
    out = Image.new("RGB", (1900, 1040), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "HISTORICAL r01 vs REJECTED attempt01 - CAMERA/DIRECTION", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Rejected attempt is comparison-only and is not an edit target or positive reference", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 95, 925, 905), (975, 95, 1876, 905)]
    poses = []
    for box, title, image in zip(boxes, ("r01 correct 90-like camera scaffold", "attempt01 rejected front product view"), (n01, failed_crop)):
        panel(draw, box, title)
        poses.append(paste_subject(out, image, box))
    # Explicit direction arrows; these are audit annotations, never source pixels.
    p = poses[0]
    arrow(draw, (p[0] + p[2] * .52, p[1] + p[3] * .46), (p[0] + p[2] * .82, p[1] + p[3] * .31), m.GREEN, "upper-right PASS")
    p = poses[1]
    arrow(draw, (p[0] + p[2] * .48, p[1] + p[3] * .48), (p[0] + p[2] * .78, p[1] + p[3] * .72), m.RED, "lower-right FAIL")
    draw.text((42, 940), "r01: backrest-left + rear three-quarter + seat-front upper-right", font=m.font(15, True), fill=m.GREEN)
    draw.text((975, 940), "attempt01: front three-quarter product view; seat-front lower-right", font=m.font(15, True), fill=m.RED)
    out.save(FAILURE)


def make_desk_preview(n01):
    desk = Image.open(DESK_90).convert("RGBA")
    chair = n01.resize((round(n01.width * 240 / n01.height), 240), Image.Resampling.LANCZOS)
    scale = 240 / 686
    pivot_local = (290 * (686 / 678), 548 * (686 / 678))
    pivot = (pivot_local[0] * scale, pivot_local[1] * scale)
    center = (0.51, 1.04)
    origin = m.project(center)
    pos = (round(origin[0] - pivot[0]), round(origin[1] - pivot[1]))
    composite = desk.copy()
    composite.alpha_composite(chair, pos)

    out = Image.new("RGB", (1900, 1000), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg r01 REUSE AUDIT - APPROVED DESK AXIS PREVIEW", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Provisional center [0.51,1.04] from (x,y)->(y,2-x); simple overlay only, no position/depth approval", font=m.font(15), fill=m.MUTED)
    panel(draw, (24, 95, 1250, 925), "approved 90deg desk + provisional r01 chair axis overlay")
    crop = composite.crop((180, 130, 850, 760))
    view = fit(crop, (1130, 720))
    out.paste(view.convert("RGB"), (70, 160))
    panel(draw, (1280, 95, 1875, 925), "axis / gate notes")
    ox, oy = 1530, 340
    arrow(draw, (ox, oy), (ox + 180, oy - 90), m.CYAN, "+x / target facing")
    arrow(draw, (ox, oy), (ox - 180, oy - 90), m.MAGENTA, "+y")
    notes = [
        "target: grid +x",
        "start center: [0.51,1.04]",
        "scale: provisional 240px@4x height",
        "desk pixels unchanged",
        "simple overlay; depth not evaluated",
        "position not approved",
        "reuse gate fails only rigid base proof",
    ]
    y = 520
    for idx, note in enumerate(notes):
        draw.text((1320, y), note, font=m.font(14, idx == 6), fill=(m.RED if idx == 6 else m.TEXT))
        y += 45
    out.save(DESK_PREVIEW)


def write_metadata(iou, mirror_iou, diff_pixels, b02, b01):
    METADATA.write_text(
        f"""schema_version: 1
asset_id: reference/research-seat-chair-90deg-reuse-audit
category: reference
status: review-audit-failed-reuse-requires-targeted-edit
revision: r01
operation: deterministic-historical-r01-90-degree-reuse-audit
imagegen_used: false
inputs:
  approved_zero_degree_alpha: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(R02_ALPHA)}, subject_bbox: {list(b02)} }}
  historical_r01_alpha: {{ path: ./research-seat-chair-style-reanchor_0deg_r01_alpha.png, sha256: {sha(R01_ALPHA)}, subject_bbox: {list(b01)} }}
  historical_r01_raw: {{ path: ./research-seat-chair-style-reanchor_0deg_r01_raw.png, sha256: {sha(R01_RAW)} }}
  rejected_attempt01: {{ path: ./research-seat-chair-style-reanchor_90deg_r01_attempt01_rejected_raw.png, sha256: {sha(REJECTED)}, role: negative-comparison-only }}
  approved_90_degree_desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(DESK_90)}, role: projection-axis-only }}
normalization:
  equal_subject_bbox_height_pixels: 686
  base_pivot_r02_local: [292, 556]
  base_pivot_r01_local_estimate: [290, 548]
direction_audit:
  backrest_screen_left: pass
  seat_front_screen_upper_right: pass
  rear_three_quarter: pass
  target_facing_grid_plus_x: visual-pass
  exact_two_to_one_proof: unavailable-imagegen-source
identity_audit:
  seat: 1
  backrest: 1
  armrests: 2
  center_column: 1
  spokes: 5
  casters: 5-construction-intent-four-full-one-partially-occluded
  white_shell_blue_inset: pass
  panel_radius_material_language: pass
rigid_rotation_audit:
  lower_base_alpha_iou_equal_height: {iou:.6f}
  lower_base_horizontal_mirror_iou: {mirror_iou:.6f}
  lower_base_differing_pixels: {diff_pixels}
  result: fail-proof-base-and-caster-screen-pattern-too-similar-and-more-mirror-correlated
  limitation: screen-space-alpha-comparison-not-hidden-3d-proof
reuse_decision: historical-r01-cannot-be-reused-unchanged
allowed_next_branch: one-targeted-imagegen-attempt02-correct-lower-base-spoke-caster-rotation-only
provisional_90_degree_center: [0.51, 1.04]
outputs:
  direction_sheet: {{ path: ../../review/reference/{DIRECTION.name}, sha256: {sha(DIRECTION)} }}
  component_sheet: {{ path: ../../review/reference/{COMPONENTS.name}, sha256: {sha(COMPONENTS)} }}
  failure_comparison: {{ path: ../../review/reference/{FAILURE.name}, sha256: {sha(FAILURE)} }}
  desk_axis_preview: {{ path: ../../review/reference/{DESK_PREVIEW.name}, sha256: {sha(DESK_PREVIEW)} }}
decision_boundary: targeted-attempt02-required-before-user-direction-pair-approval
not_approved: [historical-r01-as-90deg, attempt02, 90-degree-position, 90-degree-depth, scale, shadow, character, seated-contact, work, final-origin, runtime-alpha]
""",
        encoding="utf-8",
    )


def main():
    n02, n01, b02, b01 = normalized_sources()
    iou, mirror_iou, diff_pixels = base_similarity(n02, n01)
    assert iou > 0.90
    assert mirror_iou > iou
    make_direction_sheet(n02, n01)
    make_component_sheet(iou, mirror_iou, diff_pixels)
    make_failure_sheet(n01)
    make_desk_preview(n01)
    write_metadata(iou, mirror_iou, diff_pixels, b02, b01)
    print("base_iou", iou, "mirror_iou", mirror_iou, "diff", diff_pixels)
    for path in (DIRECTION, COMPONENTS, FAILURE, DESK_PREVIEW, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
