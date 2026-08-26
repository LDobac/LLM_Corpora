"""Build A/B/C review sheets for the corrected 0-degree chair direction candidate."""
from __future__ import annotations

import hashlib
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
RAW = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_raw.png"
ALPHA = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"
REJECTED_ATTEMPT = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_attempt01_rejected_raw.png"
R01 = REVIEW / "research-seat-chair-style-reanchor_0deg_r01.png"
OLD0 = ROOT / "work/approved/reference/research-seat-ergonomic-chair_0deg_r01.png"
OLD90 = ROOT / "work/approved/reference/research-seat-ergonomic-chair_90deg_r01.png"
DESK = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
PROMPT = ROOT / "prompts/reference/research-seat-chair-style-reanchor.md"

CANDIDATE = REVIEW / "research-seat-chair-style-reanchor_corrected-0deg_r02.png"
INSPECTION = REVIEW / "research-seat-chair-style-reanchor_corrected-0deg_inspection_r02.png"
DIRECTION = REVIEW / "research-seat-chair-style-reanchor_direction-comparison_r02.png"
PLACEMENT = REVIEW / "research-seat-chair-style-reanchor_corrected-0deg_desk-placement_r02.png"
PLACEMENT_COMPOSITE = REVIEW / "research-seat-chair-style-reanchor_corrected-0deg_desk-composite_r02.png"
META = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02.metadata.yaml"

EXPECTED_DESK_SHA = "09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
TEMP_HEIGHT_4X = 270
APPROVED_CENTER_SCREEN_4X = (520, 573)  # center [0.95,0.25], lowest caster contact


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def crop_alpha(path: Path) -> tuple[Image.Image, tuple[int, int, int, int]]:
    image = Image.open(path).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    assert bbox
    return image.crop(bbox), bbox


def scale_height(image: Image.Image, height: int) -> Image.Image:
    return image.resize((round(image.width * height / image.height), height), Image.Resampling.LANCZOS)


def fit(image: Image.Image, max_w: int, max_h: int) -> Image.Image:
    copy = image.copy()
    copy.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    return copy


def checker(size: tuple[int, int], cell: int = 20) -> Image.Image:
    out = Image.new("RGBA", size, (42, 53, 62, 255))
    draw = ImageDraw.Draw(out)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(67, 79, 89, 255))
    return out


def arrow(draw: ImageDraw.ImageDraw, start: tuple[int, int], end: tuple[int, int], color=(82, 204, 255), width=8) -> None:
    draw.line((start, end), fill=color, width=width)
    dx, dy = end[0] - start[0], end[1] - start[1]
    length = max((dx * dx + dy * dy) ** 0.5, 1)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    size = 20
    p1 = (round(end[0] - ux * size + px * size * 0.55), round(end[1] - uy * size + py * size * 0.55))
    p2 = (round(end[0] - ux * size - px * size * 0.55), round(end[1] - uy * size - py * size * 0.55))
    draw.polygon((end, p1, p2), fill=color)


def alpha_metrics() -> dict:
    image = Image.open(ALPHA).convert("RGBA")
    channel = image.getchannel("A")
    bbox = channel.getbbox()
    assert bbox
    corners = tuple(channel.getpixel(point) for point in ((0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1)))
    assert corners == (0, 0, 0, 0)
    opaque = partial = transparent = 0
    for value in channel.getdata():
        if value == 255:
            opaque += 1
        elif value == 0:
            transparent += 1
        else:
            partial += 1
    return {
        "source_size": image.size,
        "bbox": bbox,
        "bbox_size": (bbox[2] - bbox[0], bbox[3] - bbox[1]),
        "opaque": opaque,
        "partial": partial,
        "transparent": transparent,
    }


def make_inspection(metrics: dict) -> None:
    out = Image.new("RGB", (1800, 1140), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 22), "A - CORRECTED 0 DEG CHAIR / ISOLATED DIRECTION REVIEW r02", font=font(29, True), fill=(239, 244, 247))
    draw.text((30, 64), "Design identity from style r01; entire chair rotated as one assembly; review only", font=font(16), fill=(153, 178, 194))
    raw = Image.open(RAW).convert("RGBA")
    alpha, _ = crop_alpha(ALPHA)
    for x, title in ((30, "CHROMA SOURCE"), (615, "ALPHA CANDIDATE / ACTUAL BOUNDS")):
        draw.rounded_rectangle((x, 105, x + 555, 785), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 18, 123), title, font=font(18, True), fill=(229, 237, 242))
    raw_view = fit(raw, 515, 580)
    out.paste(raw_view.convert("RGB"), (50 + (515 - raw_view.width) // 2, 175))
    alpha_view = fit(alpha, 500, 570)
    board = checker((515, 580))
    offset = ((515 - alpha_view.width) // 2, (580 - alpha_view.height) // 2)
    board.alpha_composite(alpha_view, offset)
    out.paste(board.convert("RGB"), (635, 175))
    # Back-to-front vector is a review overlay, not baked into the source.
    panel_origin = (635, 175)
    start = (panel_origin[0] + offset[0] + round(alpha_view.width * 0.72), panel_origin[1] + offset[1] + round(alpha_view.height * 0.50))
    end = (panel_origin[0] + offset[0] + round(alpha_view.width * 0.27), panel_origin[1] + offset[1] + round(alpha_view.height * 0.29))
    arrow(draw, start, end)
    draw.text((end[0] - 5, end[1] - 38), "FRONT / FACING", font=font(14, True), fill=(82, 204, 255))
    draw.text((start[0] - 20, start[1] + 15), "BACK", font=font(14, True), fill=(255, 190, 67))

    draw.rounded_rectangle((1200, 105, 1770, 785), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((1218, 123), "COMPONENT / DIRECTION CHECK", font=font(18, True), fill=(229, 237, 242))
    lines = (
        ("Seat", "1", True), ("Backrest", "1 broad shell + inset", True),
        ("Armrests", "2", True), ("Center column", "1 short support", True),
        ("Spokes", "5", True), ("Casters", "4 full + 1 partial", False),
        ("Back position", "screen right", True),
        ("Seat front", "screen upper-left", True),
        ("Facing", "grid +y / [0,+1]", True),
        ("Perspective convergence", "not severe", True),
        ("Exact 2:1 proof", "unavailable from ImageGen", False),
        ("Mirror used", "no; lighting remains upper-left", True),
    )
    y = 175
    for label, value, passed in lines:
        draw.text((1220, y), label, font=font(14, True), fill=(191, 205, 214))
        draw.text((1460, y), value, font=font(14), fill=((103, 222, 159) if passed else (255, 190, 67)))
        y += 45

    draw.rounded_rectangle((30, 820, 1770, 1100), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    notes = (
        f"Source {metrics['source_size'][0]}x{metrics['source_size'][1]} | alpha bounds x=[{metrics['bbox'][0]},{metrics['bbox'][2]}) y=[{metrics['bbox'][1]},{metrics['bbox'][3]}) = {metrics['bbox_size'][0]}x{metrics['bbox_size'][1]}",
        f"Alpha pixels: opaque {metrics['opaque']} | partial {metrics['partial']} | transparent {metrics['transparent']} | corners 4/4 transparent",
        "PASS: backrest screen-right / seat front screen-upper-left / faces grid +y",
        "PASS: broad white shell, blue inset/seat, two block arms, short column and thick five-spoke identity retained",
        "LIMITATION: fifth caster partly occluded; 2:1 is a visual read rather than deterministic camera proof",
        "BOUNDARY: direction + design review only; no approval, 90 DEG generation, character, contact, origin or runtime work",
    )
    y = 848
    for index, line in enumerate(notes):
        color = (103, 222, 159) if index in (2, 3) else ((255, 190, 67) if index >= 4 else (195, 207, 215))
        draw.text((55, y), line, font=font(15, index >= 2), fill=color)
        y += 41
    out.save(INSPECTION)


def make_direction_comparison() -> None:
    out = Image.new("RGB", (1900, 1080), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 22), "B - CHAIR DIRECTION MAPPING COMPARISON r02", font=font(29, True), fill=(239, 244, 247))
    draw.text((30, 64), "All images use the same 260px review height; aspect ratios preserved; no width normalization", font=font(16), fill=(153, 178, 194))
    panels = (
        (25, "APPROVED OLD 0 DEG / DIRECTION ONLY", OLD0, "0deg", True),
        (495, "APPROVED OLD 90 DEG / DIRECTION ONLY", OLD90, "90deg", True),
        (965, "STYLE r01 / MISLABELED 0 DEG", R01, "90deg", False),
        (1435, "CORRECTED r02 / 0 DEG REVIEW", ALPHA, "0deg", True),
    )
    for x, title, path, direction, passed in panels:
        draw.rounded_rectangle((x, 110, x + 440, 820), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 15, 128), title, font=font(15, True), fill=((103, 222, 159) if passed else (255, 110, 100)))
        image, _ = crop_alpha(path)
        image = scale_height(image, 260)
        image_x = x + (440 - image.width) // 2
        image_y = 245
        out_rgba = out.convert("RGBA")
        out_rgba.alpha_composite(image, (image_x, image_y))
        out = out_rgba.convert("RGB")
        draw = ImageDraw.Draw(out)
        if direction == "0deg":
            start = (x + 305, 465); end = (x + 135, 360)
            explanation = "BACK right -> FRONT upper-left -> +y"
        else:
            start = (x + 140, 465); end = (x + 310, 360)
            explanation = "BACK left -> FRONT upper-right -> +x"
        arrow(draw, start, end, width=7)
        draw.text((start[0] - 15, start[1] + 15), "BACK", font=font(13, True), fill=(255, 190, 67))
        draw.text((end[0] - 25, end[1] - 34), "FRONT", font=font(13, True), fill=(82, 204, 255))
        draw.text((x + 22, 675), explanation, font=font(14, True), fill=((103, 222, 159) if passed else (255, 110, 100)))
        state = "REFERENCE" if x < 900 else ("DIRECTION FAIL AS 0 DEG" if not passed else "DIRECTION PASS CANDIDATE")
        draw.text((x + 22, 724), state, font=font(14, True), fill=((103, 222, 159) if passed else (255, 110, 100)))
    draw.rounded_rectangle((25, 850, 1875, 1040), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    notes = (
        "r01 FAIL: backrest is screen-left and the open seat front points screen upper-right, matching the approved 90-degree direction read.",
        "r02 PASS CANDIDATE: backrest is screen-right and the open seat front points screen upper-left, matching facing [0,+1].",
        "Design identity remains the new white-shell / blue-inset product line; old chairs are direction references only.",
    )
    for i, text in enumerate(notes):
        draw.text((52, 880 + i * 48), text, font=font(16, True if i < 2 else False), fill=((255, 110, 100) if i == 0 else ((103, 222, 159) if i == 1 else (195, 207, 215))))
    out.save(DIRECTION)


def make_placement() -> tuple[tuple[int, int], tuple[int, int]]:
    desk = Image.open(DESK).convert("RGBA")
    chair, _ = crop_alpha(ALPHA)
    chair = scale_height(chair, TEMP_HEIGHT_4X)
    pos = (round(APPROVED_CENTER_SCREEN_4X[0] - chair.width / 2), APPROVED_CENTER_SCREEN_4X[1] - chair.height)
    composite = desk.copy()
    composite.alpha_composite(chair, pos)
    composite.convert("RGB").save(PLACEMENT_COMPOSITE)

    out = Image.new("RGB", (1600, 1080), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 22), "C - APPROVED 0 DEG DESK / CORRECTED CHAIR DIRECTION PLACEMENT r02", font=font(27, True), fill=(239, 244, 247))
    draw.text((30, 64), "Approved desk pixels unchanged - center [0.95,0.25], facing [0,+1] - temporary 270px@4x height", font=font(16), fill=(153, 178, 194))
    draw.rounded_rectangle((25, 105, 1125, 970), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    view = composite.convert("RGB")
    out.paste(view, (63, 130))
    # Direction overlay is outside the immutable asset source and points toward the desk.
    start = (63 + 585, 130 + 470)
    end = (63 + 455, 130 + 380)
    arrow(draw, start, end, width=8)
    draw.text((start[0] + 5, start[1] + 12), "BACK", font=font(14, True), fill=(255, 190, 67))
    draw.text((end[0] - 35, end[1] - 38), "FRONT / +y / TOWARD DESK", font=font(14, True), fill=(82, 204, 255))

    draw.rounded_rectangle((1150, 105, 1575, 970), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((1170, 125), "PLACEMENT VERIFICATION", font=font(18, True), fill=(229, 237, 242))
    checks = (
        ("Desk pixels", "hash-locked / unchanged", True),
        ("Logical center", "[0.95,0.25]", True),
        ("Screen ground", f"{APPROVED_CENTER_SCREEN_4X}", True),
        ("Facing", "[0,+1] / toward desk", True),
        ("Back position", "screen right", True),
        ("Seat front", "screen upper-left", True),
        ("Chair size", f"{chair.width}x{chair.height}px@4x", False),
        ("Scale status", "temporary review only", False),
        ("Seated contact", "not evaluated", False),
        ("Runtime origin", "not evaluated", False),
    )
    y = 180
    for label, value, passed in checks:
        draw.text((1172, y), label, font=font(14, True), fill=(191, 205, 214))
        draw.text((1360, y), value, font=font(14), fill=((103, 222, 159) if passed else (255, 190, 67)))
        y += 54
    draw.text((1172, 770), "DIRECTION: PASS CANDIDATE", font=font(16, True), fill=(103, 222, 159))
    draw.text((1172, 820), "DESIGN: USER RECONFIRMATION NEEDED", font=font(15, True), fill=(255, 190, 67))
    draw.text((1172, 870), "NO 90 DEG / CHARACTER / CONTACT", font=font(14, True), fill=(255, 190, 67))
    draw.text((1172, 910), "NO ORIGIN / RUNTIME APPROVAL", font=font(14, True), fill=(255, 190, 67))
    out.save(PLACEMENT)
    return chair.size, pos


def main() -> None:
    assert sha(DESK) == EXPECTED_DESK_SHA
    metrics = alpha_metrics()
    shutil.copy2(ALPHA, CANDIDATE)
    make_inspection(metrics)
    make_direction_comparison()
    chair_size, position = make_placement()
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-style-reanchor
category: reference
status: review
revision: r02
operation: imagegen-rigid-direction-partner-chroma-key-alpha-and-deterministic-direction-review
generation:
  tool: built-in-imagegen
  model_identifier: not-exposed-by-tool
  selected_call_use_case: stylized-concept
  r02_calls: 2
  attempt_01_status: rejected-seat-front-screen-lower-left
  selected_attempt: 2
  horizontal_mirror_used: false
  prompt: ../../../prompts/reference/research-seat-chair-style-reanchor.md
direction_history:
  r01: {{ status: review-style-pass-direction-fail-as-0deg, visual_read: 90deg-like, back: screen-left, front: screen-upper-right }}
  r02_attempt_01: {{ status: draft-rejected, back: screen-right, front: screen-lower-left }}
  r02_selected: {{ status: review-with-user-approved-design-and-zero-degree-direction, back: screen-right, front: screen-upper-left, facing: [0, 1], approval_date: 2026-08-14 }}
references:
  design_identity_r01: {{ path: ../../review/reference/research-seat-chair-style-reanchor_0deg_r01.png, sha256: {sha(R01)}, role: direct-design-identity-reference }}
  approved_old_chair_0: {{ path: ../../approved/reference/research-seat-ergonomic-chair_0deg_r01.png, sha256: {sha(OLD0)}, role: direction-only }}
  approved_old_chair_90: {{ path: ../../approved/reference/research-seat-ergonomic-chair_90deg_r01.png, sha256: {sha(OLD90)}, role: direction-only }}
  approved_desk_0: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(DESK)}, role: direction-style-and-immutable-placement-reference }}
source:
  rejected_attempt_01: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_attempt01_rejected_raw.png, sha256: {sha(REJECTED_ATTEMPT)} }}
  selected_raw: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_raw.png, sha256: {sha(RAW)} }}
  selected_alpha: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(ALPHA)} }}
  alpha_method: remove-chroma-key-auto-border-soft-matte-threshold-12-220-despill
alpha_validation:
  source_pixels: [{metrics['source_size'][0]}, {metrics['source_size'][1]}]
  bounds: [{metrics['bbox'][0]}, {metrics['bbox'][1]}, {metrics['bbox'][2]}, {metrics['bbox'][3]}]
  bounds_pixels: [{metrics['bbox_size'][0]}, {metrics['bbox_size'][1]}]
  transparent_corners: 4
  opaque_pixels: {metrics['opaque']}
  partial_pixels: {metrics['partial']}
  transparent_pixels: {metrics['transparent']}
component_review: {{ seat: 1, backrest: 1, armrests: 2, center_column: 1, spokes: 5, casters: 5-construction-intent-four-full-one-partially-occluded }}
design_identity_review:
  white-shell-blue-inset-and-seat: pass
  chunky-two-armrests: pass
  short-column-and-five-spoke-base: pass
  radii-panel-thickness-low-frequency-detail: visual-pass
  user_decision: approved-design-identity-retained-from-r01
direction_review:
  backrest_screen_right: pass
  seat_front_screen_upper_left: pass
  facing_grid: [0, 1]
  former_comparison_center: [0.95, 0.25]
  desk_facing_direction_only: pass
  user_decision: approved-zero-degree-direction
  approval_date: 2026-08-14
  exact_2_to_1_camera_proof: unavailable-imagegen-limitation
placement_review:
  status: rejected-placement-composite-provisional-scale-origin-and-depth-order
  temporary_height_4x: {TEMP_HEIGHT_4X}
  temporary_runtime_height: {TEMP_HEIGHT_4X / 4:.1f}
  width_normalized: false
  chair_size_4x: [{chair_size[0]}, {chair_size[1]}]
  paste_xy: [{position[0]}, {position[1]}]
  lowest_caster_screen_contact: [{APPROVED_CENTER_SCREEN_4X[0]}, {APPROVED_CENTER_SCREEN_4X[1]}]
  natural_scale_height_origin_spacing_depth_composite: fail
  alpha-lower-midpoint-used-as-origin: true
  canonical_replacement_allowed: false
outputs:
  candidate: {{ path: ../../review/reference/research-seat-chair-style-reanchor_corrected-0deg_r02.png, sha256: {sha(CANDIDATE)} }}
  isolated_inspection_A: {{ path: ../../review/reference/research-seat-chair-style-reanchor_corrected-0deg_inspection_r02.png, sha256: {sha(INSPECTION)} }}
  direction_comparison_B: {{ path: ../../review/reference/research-seat-chair-style-reanchor_direction-comparison_r02.png, sha256: {sha(DIRECTION)} }}
  desk_composite: {{ path: ../../review/reference/research-seat-chair-style-reanchor_corrected-0deg_desk-composite_r02.png, sha256: {sha(PLACEMENT_COMPOSITE)} }}
  desk_placement_C: {{ path: ../../review/reference/research-seat-chair-style-reanchor_corrected-0deg_desk-placement_r02.png, sha256: {sha(PLACEMENT)} }}
known_limitations:
  - fifth-rear-caster-partially-occluded
  - exact-orthographic-2-to-1-camera-not-mathematically-proven
  - imagegen-direction-partner-is-not-deterministic-3d-rotation-proof
  - r01-r02-five-spoke-base-appears-nearly-fixed-rigid-assembly-rotation-proof-insufficient
decision_boundary: design-identity-and-zero-degree-direction-user-approved-only-placement-and-canonical-replacement-unapproved
not_approved: [canonical-chair-style-replacement, r01-as-90deg, placement-scale, placement-center, depth-composite, shadow-preview, 90-degree-generation, seat-height, seated-contact, character, work, final-origin, runtime-alpha]
""", encoding="utf-8")
    print(f"candidate={CANDIDATE}\nA={INSPECTION}\nB={DIRECTION}\nC={PLACEMENT}\nmeta={META}")


if __name__ == "__main__":
    main()
