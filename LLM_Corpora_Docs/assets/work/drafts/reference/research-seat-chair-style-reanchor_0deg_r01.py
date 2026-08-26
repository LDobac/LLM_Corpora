"""Create deterministic review sheets for the 0-degree chair style re-anchor."""
from __future__ import annotations

import hashlib
import shutil
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
RAW = DRAFT / "research-seat-chair-style-reanchor_0deg_r01_raw.png"
ALPHA = DRAFT / "research-seat-chair-style-reanchor_0deg_r01_alpha.png"
REVIEW_CANDIDATE = REVIEW / "research-seat-chair-style-reanchor_0deg_r01.png"
DESK = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
OLD_CHAIR = ROOT / "work/approved/reference/research-seat-ergonomic-chair_0deg_r01.png"
PROMPT = ROOT / "prompts/reference/research-seat-chair-style-reanchor.md"
INSPECTION = REVIEW / "research-seat-chair-style-reanchor_0deg-inspection_r01.png"
COMPARISON = REVIEW / "research-seat-chair-style-comparison_0deg_r01.png"
META = DRAFT / "research-seat-chair-style-reanchor_0deg_r01.metadata.yaml"

EXPECTED_DESK_SHA = "09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
PRESENTATION_HEIGHT_4X = 270


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def alpha_crop(path: Path) -> tuple[Image.Image, tuple[int, int, int, int]]:
    image = Image.open(path).convert("RGBA")
    bounds = image.getchannel("A").getbbox()
    assert bounds
    return image.crop(bounds), bounds


def resize_height(image: Image.Image, target: int) -> Image.Image:
    width = round(image.width * target / image.height)
    return image.resize((width, target), Image.Resampling.LANCZOS)


def fit(image: Image.Image, max_w: int, max_h: int) -> Image.Image:
    copy = image.copy()
    copy.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    return copy


def checker(size: tuple[int, int], cell: int = 20) -> Image.Image:
    image = Image.new("RGBA", size, (40, 50, 59, 255))
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(67, 79, 89, 255))
    return image


def make_inspection(metrics: dict) -> None:
    out = Image.new("RGB", (1800, 1120), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 22), "0 DEG CHAIR STYLE RE-ANCHOR r01 - ISOLATED REVIEW", font=font(29, True), fill=(239, 244, 247))
    draw.text((30, 64), "One ImageGen call - old chair not used as a visual input - review only", font=font(16), fill=(153, 178, 194))
    raw = Image.open(RAW).convert("RGBA")
    alpha, _ = alpha_crop(ALPHA)
    for x, title in ((30, "GENERATED CHROMA SOURCE"), (615, "ALPHA REMOVAL / ACTUAL BOUNDS")):
        draw.rounded_rectangle((x, 105, x + 555, 780), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 18, 123), title, font=font(18, True), fill=(229, 237, 242))
    raw_view = fit(raw, 515, 580)
    out.paste(raw_view.convert("RGB"), (50 + (515 - raw_view.width) // 2, 175))
    alpha_view = fit(alpha, 500, 570)
    board = checker((515, 580)).convert("RGBA")
    board.alpha_composite(alpha_view, ((515 - alpha_view.width) // 2, (580 - alpha_view.height) // 2))
    out.paste(board.convert("RGB"), (635, 175))

    draw.rounded_rectangle((1200, 105, 1770, 780), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((1218, 123), "STRUCTURE / CAMERA / ALPHA", font=font(18, True), fill=(229, 237, 242))
    lines = (
        ("Subject count", "1 chair", True),
        ("Seat", "1 short / wide", True),
        ("Backrest", "1 broad shell + 1 inset", True),
        ("Armrests", "2 chunky block forms", True),
        ("Center column", "1 short support", True),
        ("Base spokes", "5-spoke construction", True),
        ("Casters", "4 full + 1 partially occluded", False),
        ("0 DEG camera", "visual orthographic read", True),
        ("Exact 2:1 proof", "not deterministic from ImageGen", False),
        ("Micro texture", "absent", True),
        ("Shadow / floor / text", "absent", True),
        ("Transparent corners", "4 / 4", True),
    )
    y = 175
    for label, value, passed in lines:
        draw.text((1220, y), label, font=font(14, True), fill=(191, 205, 214))
        draw.text((1450, y), value, font=font(14), fill=((103, 222, 159) if passed else (255, 190, 67)))
        y += 45
    draw.rounded_rectangle((30, 815, 1770, 1080), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    summary = (
        f"Source {metrics['source_size'][0]}x{metrics['source_size'][1]} | alpha bounds x=[{metrics['bbox'][0]},{metrics['bbox'][2]}) y=[{metrics['bbox'][1]},{metrics['bbox'][3]}) = {metrics['bbox_size'][0]}x{metrics['bbox_size'][1]}",
        f"Alpha pixels: opaque {metrics['opaque']} | partial {metrics['partial']} | transparent {metrics['transparent']}",
        "PASS: isolated complete silhouette; broad low-frequency molded panels; no realistic mesh/fiber/mechanism density",
        "LIMITATION: the rear fifth caster is partially occluded and exact 2:1 projection is a visual read, not deterministic camera proof",
        "BOUNDARY: style candidate only; no 90 DEG, seat-height/contact, character pose, origin or runtime approval",
    )
    y = 842
    for index, line in enumerate(summary):
        color = (103, 222, 159) if index == 2 else ((255, 190, 67) if index >= 3 else (195, 207, 215))
        draw.text((55, y), line, font=font(15, index >= 2), fill=color)
        y += 43
    out.save(INSPECTION)


def desk_mask(image: Image.Image) -> tuple[int, int, int, int]:
    bg = Image.new("RGB", image.size, image.getpixel((0, 0)))
    difference = ImageChops.difference(image.convert("RGB"), bg).convert("L")
    mask = difference.point(lambda value: 255 if value > 10 else 0)
    bounds = mask.getbbox()
    assert bounds
    return bounds


def make_comparison() -> dict:
    out = Image.new("RGB", (1800, 1240), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 22), "APPROVED DESK / NEW CHAIR STYLE-FAMILY COMPARISON r01", font=font(29, True), fill=(239, 244, 247))
    draw.text((30, 64), "Desk at native 4x; chairs at provisional 270px@4x height - aspect ratios preserved, no width normalization", font=font(16), fill=(153, 178, 194))
    draw.rounded_rectangle((25, 105, 1165, 845), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((45, 123), "SAME PLANNED RELATIVE PRESENTATION SCALE - NO CHARACTER", font=font(18, True), fill=(229, 237, 242))
    desk = Image.open(DESK).convert("RGB")
    out.paste(desk, (45, 160))
    new_crop, _ = alpha_crop(ALPHA)
    new_scaled = resize_height(new_crop, PRESENTATION_HEIGHT_4X)
    new_pos = (890, 585 - new_scaled.height)
    out_rgba = out.convert("RGBA")
    out_rgba.alpha_composite(new_scaled, new_pos)
    out = out_rgba.convert("RGB")
    draw = ImageDraw.Draw(out)
    draw.text((790, 605), f"NEW r01 | {new_scaled.width}x{new_scaled.height}px@4x", font=font(14, True), fill=(103, 222, 159))

    draw.rounded_rectangle((1190, 105, 1775, 845), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((1210, 123), "OLD r01 / NEW r01 AT SAME HEIGHT", font=font(18, True), fill=(229, 237, 242))
    old_crop, _ = alpha_crop(OLD_CHAIR)
    old_scaled = resize_height(old_crop, PRESENTATION_HEIGHT_4X)
    old_x, new_x = 1270, 1530
    baseline = 535
    out_rgba = out.convert("RGBA")
    out_rgba.alpha_composite(old_scaled, (old_x - old_scaled.width // 2, baseline - old_scaled.height))
    out_rgba.alpha_composite(new_scaled, (new_x - new_scaled.width // 2, baseline - new_scaled.height))
    out = out_rgba.convert("RGB")
    draw = ImageDraw.Draw(out)
    draw.line((1220, baseline, 1745, baseline), fill=(107, 214, 246), width=2)
    draw.text((1230, 565), f"OLD: {old_scaled.width}x270", font=font(14, True), fill=(255, 190, 67))
    draw.text((1500, 565), f"NEW: {new_scaled.width}x270", font=font(14, True), fill=(103, 222, 159))
    improvements = (
        "OLD: thin frame + mesh/fiber + lumbar bands",
        "NEW: broad shell + one inset + chunky arms",
        "OLD: photoreal product-catalog frequency",
        "NEW: desk-matched low-frequency miniature planes",
    )
    y = 635
    for line in improvements:
        draw.text((1215, y), line, font=font(14, line.startswith("NEW")), fill=((103, 222, 159) if line.startswith("NEW") else (195, 207, 215)))
        y += 43

    draw.rounded_rectangle((25, 875, 1775, 1200), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((45, 895), "STYLE-FAMILY REVIEW", font=font(20, True), fill=(229, 237, 242))
    criteria = (
        ("Edge radius language", "PASS - small consistent desk-like safety radii"),
        ("Silhouette chunkiness", "PASS - short/wide masses and thick arm/base forms"),
        ("Material palette", "PASS - cool white / graphite / muted steel-blue"),
        ("Detail density", "PASS - one inset; no mesh, bands or micro mechanisms"),
        ("Highlight / shading softness", "PASS - broad restrained bevel highlights"),
        ("Miniature readability", "PASS - seat/back/arms/column/base separate at 67.5px preview"),
        ("Same furniture family", "PROVISIONAL PASS - visual style matches; user approval required"),
    )
    for index, (label, result) in enumerate(criteria):
        column = 0 if index < 4 else 1
        row = index if column == 0 else index - 4
        x = 55 + column * 880
        y = 945 + row * 56
        draw.text((x, y), label, font=font(15, True), fill=(191, 205, 214))
        draw.text((x + 255, y), result, font=font(14), fill=((255, 190, 67) if result.startswith("PROVISIONAL") else (103, 222, 159)))
    out.save(COMPARISON)
    return {
        "desk_bounds": desk_mask(desk),
        "old_scaled_size": old_scaled.size,
        "new_scaled_size": new_scaled.size,
    }


def main() -> None:
    assert sha(DESK) == EXPECTED_DESK_SHA
    alpha = Image.open(ALPHA).convert("RGBA")
    channel = alpha.getchannel("A")
    bbox = channel.getbbox()
    assert bbox and all(channel.getpixel(point) == 0 for point in ((0, 0), (alpha.width - 1, 0), (0, alpha.height - 1), (alpha.width - 1, alpha.height - 1)))
    counts = {"opaque": 0, "partial": 0, "transparent": 0}
    for value in channel.getdata():
        if value == 255:
            counts["opaque"] += 1
        elif value == 0:
            counts["transparent"] += 1
        else:
            counts["partial"] += 1
    metrics = {
        "source_size": alpha.size,
        "bbox": bbox,
        "bbox_size": (bbox[2] - bbox[0], bbox[3] - bbox[1]),
        **counts,
    }
    shutil.copy2(ALPHA, REVIEW_CANDIDATE)
    make_inspection(metrics)
    comparison = make_comparison()
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-style-reanchor
category: reference
status: review
revision: r01
operation: one-call-imagegen-style-reanchor-chroma-key-alpha-and-deterministic-style-review
generation:
  tool: built-in-imagegen
  model_identifier: not-exposed-by-tool
  use_case: stylized-concept
  imagegen_calls: 1
  old_chair_used_as_visual_input: false
  prompt: ../../../prompts/reference/research-seat-chair-style-reanchor.md
references:
  approved_desk_0: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(DESK)}, role: strongest-style-material-projection-anchor }}
  main_visual: {{ path: ../../../references/main_visual_concept.png, sha256: {sha(ROOT / 'references/main_visual_concept.png')}, role: mood-only }}
  character_form_c: {{ path: ../../../references/characters/character_form_anchor_c_r01.png, sha256: {sha(ROOT / 'references/characters/character_form_anchor_c_r01.png')}, role: proportion-only-not-rendered }}
  historical_chair_r01: {{ path: ../../approved/reference/research-seat-ergonomic-chair_0deg_r01.png, sha256: {sha(OLD_CHAIR)}, role: comparison-only-not-generation-input }}
source:
  raw: {{ path: ./research-seat-chair-style-reanchor_0deg_r01_raw.png, sha256: {sha(RAW)} }}
  alpha: {{ path: ./research-seat-chair-style-reanchor_0deg_r01_alpha.png, sha256: {sha(ALPHA)} }}
  alpha_method: remove-chroma-key-auto-border-soft-matte-threshold-12-220-despill
alpha_validation:
  source_pixels: [{alpha.width}, {alpha.height}]
  bounds: [{bbox[0]}, {bbox[1]}, {bbox[2]}, {bbox[3]}]
  bounds_pixels: [{metrics['bbox_size'][0]}, {metrics['bbox_size'][1]}]
  transparent_corners: 4
  opaque_pixels: {metrics['opaque']}
  partial_pixels: {metrics['partial']}
  transparent_pixels: {metrics['transparent']}
component_review:
  seat: 1
  backrest: 1
  armrests: 2
  center_column: 1
  spokes: 5
  casters: 5-construction-intent-four-full-one-partially-occluded
direction_review:
  intended_label: 0-degree
  visual_read: 90-degree-like
  backrest_position: screen-left
  seat_front_direction: screen-upper-right
  result: fail-as-0-degree
  disposition: preserve-as-mislabeled-review-history-not-approved-as-90-degree
camera_review:
  requested: approved-0deg-orthographic-2-to-1-isometric
  visual_read: pass
  exact_deterministic_projection_proof: unavailable-imagegen-limitation
presentation_scale:
  provisional_height_4x: {PRESENTATION_HEIGHT_4X}
  provisional_runtime_height: {PRESENTATION_HEIGHT_4X / 4:.1f}
  width_normalized: false
  old_size_4x: [{comparison['old_scaled_size'][0]}, {comparison['old_scaled_size'][1]}]
  new_size_4x: [{comparison['new_scaled_size'][0]}, {comparison['new_scaled_size'][1]}]
style_review:
  edge_radius_language: pass
  silhouette_chunkiness: pass
  material_palette: pass
  detail_density: pass
  highlight_shading_softness: pass
  miniature_readability: pass
  same_furniture_family: provisional-pass-user-approval-required
  zero_degree_direction: fail
outputs:
  review_candidate: {{ path: ../../review/reference/research-seat-chair-style-reanchor_0deg_r01.png, sha256: {sha(REVIEW_CANDIDATE)} }}
  isolated_inspection: {{ path: ../../review/reference/research-seat-chair-style-reanchor_0deg-inspection_r01.png, sha256: {sha(INSPECTION)} }}
  style_comparison: {{ path: ../../review/reference/research-seat-chair-style-comparison_0deg_r01.png, sha256: {sha(COMPARISON)} }}
known_limitations:
  - fifth-rear-caster-is-partially-occluded-in-rear-three-quarter-view
  - exact-2-to-1-camera-cannot-be-proven-from-imagegen-pixels
  - final-runtime-scale-and-seat-contact-remain-unresolved
decision_boundary: review-only-user-approval-required
not_approved: [chair-style-replacement, 90-degree-view, seat-height, seated-contact, sit-idle, work, final-origin, runtime-alpha]
""", encoding="utf-8")
    print(f"candidate={REVIEW_CANDIDATE}\ninspection={INSPECTION}\ncomparison={COMPARISON}\nmetadata={META}")


if __name__ == "__main__":
    main()
