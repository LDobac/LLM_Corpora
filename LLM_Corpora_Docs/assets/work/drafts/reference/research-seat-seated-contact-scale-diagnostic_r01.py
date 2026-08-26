"""Deterministic seated-contact scale diagnostic; no source asset is modified."""
from __future__ import annotations

import hashlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
APPROVED = ROOT / "work/approved/reference"
REVIEW = ROOT / "work/review/reference"

CHAIRS = {
    0: APPROVED / "research-seat-ergonomic-chair_0deg_r01.png",
    90: APPROVED / "research-seat-ergonomic-chair_90deg_r01.png",
}
CHARS = {
    0: DRAFT / "research-seat-character_0deg_sit-idle_r02_alpha.png",
    90: DRAFT / "research-seat-character_90deg_sit-idle_r02_alpha.png",
}
STANDING = DRAFT / "character-direction-anchor_r01_alpha.png"
OUT = REVIEW / "research-seat-seated-contact-scale-diagnostic_r01.png"
META = DRAFT / "research-seat-seated-contact-scale-diagnostic_r01.metadata.yaml"

# All values below are 4x inspection pixels. Runtime values are exactly /4.
STANDING_SOURCE_HEIGHT = 658
STANDING_RUNTIME_4X = 320
SOURCE_TO_RUNTIME_4X = STANDING_RUNTIME_4X / STANDING_SOURCE_HEIGHT
SEATED_SOURCE_HEIGHT = 731
SEATED_RUNTIME_4X = round(SEATED_SOURCE_HEIGHT * SOURCE_TO_RUNTIME_4X)  # 356
CHAR_HIP_TO_GROUND_SOURCE = 181
CHAR_HIP_TO_GROUND_4X = CHAR_HIP_TO_GROUND_SOURCE * SOURCE_TO_RUNTIME_4X
CHAIR_REVIEW_HEIGHT_4X = 270
CHAIR_SEAT_TO_GROUND_SOURCE = {0: 405, 90: 402}
CHAIR_SOURCE_HEIGHT = {0: 790, 90: 777}
CHAIR_SEAT_TO_GROUND_4X = {
    orientation: CHAIR_SEAT_TO_GROUND_SOURCE[orientation] * CHAIR_REVIEW_HEIGHT_4X / CHAIR_SOURCE_HEIGHT[orientation]
    for orientation in (0, 90)
}
COMPATIBLE_HEIGHT_4X = {
    orientation: round(CHAIR_REVIEW_HEIGHT_4X * CHAR_HIP_TO_GROUND_4X / CHAIR_SEAT_TO_GROUND_4X[orientation])
    for orientation in (0, 90)
}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def crop(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    bounds = image.getchannel("A").getbbox()
    assert bounds
    return image.crop(bounds)


def resize_height(image: Image.Image, height: int) -> Image.Image:
    return image.resize((round(image.width * height / image.height), height), Image.Resampling.LANCZOS)


def panel(out: Image.Image, bounds: tuple[int, int, int, int], orientation: int, chair_height: int, title: str, compatible: bool) -> None:
    draw = ImageDraw.Draw(out)
    x0, y0, x1, y1 = bounds
    draw.rounded_rectangle(bounds, radius=12, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    draw.text((x0 + 18, y0 + 15), title, font=font(18, True), fill=(229, 237, 242))
    chair = resize_height(crop(CHAIRS[orientation]), chair_height)
    char = resize_height(crop(CHARS[orientation]), SEATED_RUNTIME_4X)

    ground_y = y1 - 35
    seat_delta = CHAIR_SEAT_TO_GROUND_SOURCE[orientation] * chair_height / CHAIR_SOURCE_HEIGHT[orientation]
    seat_y = ground_y - seat_delta
    char_hip_delta = CHAR_HIP_TO_GROUND_4X
    char_bottom_y = seat_y + char_hip_delta
    gap = ground_y - char_bottom_y

    center_x = (x0 + x1) // 2
    chair_pos = (center_x - chair.width // 2, round(ground_y - chair.height))
    char_pos = (center_x - char.width // 2 - (8 if orientation == 0 else -8), round(char_bottom_y - char.height))
    translucent = chair.copy()
    translucent.putalpha(translucent.getchannel("A").point(lambda alpha: round(alpha * 0.72)))
    out.alpha_composite(translucent, chair_pos)
    out.alpha_composite(char, char_pos)

    draw.line((x0 + 25, ground_y, x1 - 25, ground_y), fill=(107, 214, 246), width=2)
    draw.line((x0 + 25, round(seat_y), x1 - 25, round(seat_y)), fill=(255, 190, 67), width=2)
    draw.text((x0 + 28, ground_y + 4), "floor contact", font=font(13), fill=(107, 214, 246))
    draw.text((x0 + 28, round(seat_y) - 20), "seat/hip plane", font=font(13), fill=(255, 190, 67))
    if gap > 1:
        marker_x = x1 - 55
        draw.line((marker_x, round(char_bottom_y), marker_x, ground_y), fill=(255, 91, 91), width=4)
        draw.line((marker_x - 7, round(char_bottom_y), marker_x + 7, round(char_bottom_y)), fill=(255, 91, 91), width=3)
        draw.line((marker_x - 7, ground_y, marker_x + 7, ground_y), fill=(255, 91, 91), width=3)
        draw.text((x1 - 150, round((char_bottom_y + ground_y) / 2) - 10), f"feet float {gap:.1f}px", font=font(14, True), fill=(255, 91, 91))
    else:
        draw.text((x1 - 165, ground_y - 23), "hip + feet align", font=font(14, True), fill=(103, 222, 159))
    result = "PASS CONTACT" if compatible else "FAIL CONTACT"
    color = (103, 222, 159) if compatible else (255, 91, 91)
    draw.text((x0 + 18, y1 - 62), f"{result} | chair {chair_height/4:.1f}px runtime | seated character {SEATED_RUNTIME_4X/4:.1f}px preview", font=font(14, True), fill=color)


def main() -> None:
    assert round(SOURCE_TO_RUNTIME_4X * STANDING_SOURCE_HEIGHT) == STANDING_RUNTIME_4X
    assert all(168 <= value <= 176 for value in COMPATIBLE_HEIGHT_4X.values())
    out = Image.new("RGBA", (1500, 1050), (17, 24, 33, 255))
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "SEATED CONTACT / CHAIR RUNTIME-SCALE DIAGNOSTIC r01", font=font(27, True), fill=(239, 244, 247))
    draw.text((28, 58), "Chair form, 0/90 identity, planar centers and facing unchanged - deterministic uniform-scale comparison only", font=font(15), fill=(153, 178, 194))

    panel(out, (25, 95, 735, 500), 0, CHAIR_REVIEW_HEIGHT_4X, "CURRENT REVIEW SIZE - 0 DEG", False)
    panel(out, (765, 95, 1475, 500), 90, CHAIR_REVIEW_HEIGHT_4X, "CURRENT REVIEW SIZE - 90 DEG", False)
    panel(out, (25, 525, 735, 930), 0, COMPATIBLE_HEIGHT_4X[0], "CONTACT-COMPATIBLE UNIFORM SCALE - 0 DEG", True)
    panel(out, (765, 525, 1475, 930), 90, COMPATIBLE_HEIGHT_4X[90], "CONTACT-COMPATIBLE UNIFORM SCALE - 90 DEG", True)

    lines = (
        f"Standing anchor: 80px runtime (320px at 4x); standing source height {STANDING_SOURCE_HEIGHT}px; scale factor {SOURCE_TO_RUNTIME_4X:.4f}",
        f"Seated pose: {SEATED_SOURCE_HEIGHT}px source -> {SEATED_RUNTIME_4X/4:.1f}px runtime readability; not normalized to 80px",
        f"Current chair: {CHAIR_REVIEW_HEIGHT_4X/4:.1f}px runtime; hip-seat alignment leaves feet ~{(CHAIR_SEAT_TO_GROUND_4X[0]-CHAR_HIP_TO_GROUND_4X)/4:.1f}px above floor",
        f"Contact-only chair height: 0 DEG {COMPATIBLE_HEIGHT_4X[0]/4:.1f}px / 90 DEG {COMPATIBLE_HEIGHT_4X[90]/4:.1f}px; common 43px is not recommended",
        "DECISION REQUIRED: accept floating feet, accept undersized 43px chair, or review a lower-seat structural revision",
    )
    y = 945
    for index, line in enumerate(lines):
        color = (255, 190, 67) if index == len(lines) - 1 else (195, 207, 215)
        draw.text((32, y), line, font=font(13, index == len(lines) - 1), fill=color)
        y += 19
    out.convert("RGB").save(OUT)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-seated-contact-scale-diagnostic
category: reference
status: review
revision: r01
operation: deterministic-uniform-scale-contact-diagnostic
imagegen_used_for_diagnostic: false
standing_scale:
  runtime_height: 80
  inspection_multiplier: 4
  source_height: {STANDING_SOURCE_HEIGHT}
  source_to_runtime_4x: {SOURCE_TO_RUNTIME_4X:.6f}
seated_pose:
  source_height: {SEATED_SOURCE_HEIGHT}
  inspection_height: {SEATED_RUNTIME_4X}
  runtime_readability_height: {SEATED_RUNTIME_4X/4:.2f}
  normalized_to_80px: false
contact_measurement_4x:
  character_hip_to_ground: {CHAR_HIP_TO_GROUND_4X:.2f}
  current_chair_height: {CHAIR_REVIEW_HEIGHT_4X}
  chair_seat_to_ground_0: {CHAIR_SEAT_TO_GROUND_4X[0]:.2f}
  chair_seat_to_ground_90: {CHAIR_SEAT_TO_GROUND_4X[90]:.2f}
  feet_float_if_hip_aligned_0: {CHAIR_SEAT_TO_GROUND_4X[0]-CHAR_HIP_TO_GROUND_4X:.2f}
  feet_float_if_hip_aligned_90: {CHAIR_SEAT_TO_GROUND_4X[90]-CHAR_HIP_TO_GROUND_4X:.2f}
candidate_uniform_scale:
  chair_height_0_4x: {COMPATIBLE_HEIGHT_4X[0]}
  chair_height_90_4x: {COMPATIBLE_HEIGHT_4X[90]}
  contact_only_common_runtime_height: 43
  changes_form_identity: false
  changes_planar_center_or_facing: false
  requires_user_approval: true
  fit_limitation: 43px-makes-backrest-and-headrest-too-small-for-character
output: {{ path: ../../review/reference/research-seat-seated-contact-scale-diagnostic_r01.png, sha256: {sha(OUT)} }}
decision_boundary: no-seated-contact-approval-until-scale-or-seat-height-revision-choice
""", encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\ncompatible_4x={COMPATIBLE_HEIGHT_4X}")


if __name__ == "__main__":
    main()
