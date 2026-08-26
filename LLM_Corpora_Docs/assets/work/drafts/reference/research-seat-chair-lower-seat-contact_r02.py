"""Compose lower-seat chair revisions with fixed-scale seated characters for review."""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
DESK = {
    0: ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png",
    90: ROOT / "work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png",
}
CHAIR = {
    0: DRAFT / "research-seat-ergonomic-chair_0deg_lower-seat_r02_alpha.png",
    90: DRAFT / "research-seat-ergonomic-chair_90deg_lower-seat_r02_alpha.png",
}
ORIGINAL_CHAIR = {
    0: ROOT / "work/approved/reference/research-seat-ergonomic-chair_0deg_r01.png",
    90: ROOT / "work/approved/reference/research-seat-ergonomic-chair_90deg_r01.png",
}
CHAR = {
    0: DRAFT / "research-seat-character_0deg_sit-idle_r02_alpha.png",
    90: DRAFT / "research-seat-character_90deg_sit-idle_r02_alpha.png",
}
OUT = REVIEW / "research-seat-chair-lower-seat-contact_r02.png"
FORM_OUT = REVIEW / "research-seat-chair-lower-seat-form-comparison_r02.png"
META = DRAFT / "research-seat-chair-lower-seat-contact_r02.metadata.yaml"

CHAIR_WIDTH_4X = {0: 193, 90: 188}  # approved r01 review width, preserved
CHAR_HEIGHT_4X = 356  # same standing-source-to-runtime scale; not 80px normalization
CHAIR_X = {0: 424, 90: 314}
# Immutable lowest-caster contact inherited from the approved r01 composites.
CHAIR_GROUND_Y = {0: 573, 90: 617}

# Measured source landmarks in cropped alpha, kept explicit for reproducibility.
CHAIR_SEAT_FROM_BOTTOM_SOURCE = {0: 239, 90: 235}
CHAR_HIP_FROM_BOTTOM_SOURCE = {0: 181, 90: 181}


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


def resize_width(image: Image.Image, width: int) -> Image.Image:
    return image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)


def resize_height(image: Image.Image, height: int) -> Image.Image:
    return image.resize((round(image.width * height / image.height), height), Image.Resampling.LANCZOS)


def make_composite(orientation: int) -> tuple[Image.Image, dict]:
    base = Image.open(DESK[orientation]).convert("RGBA")
    chair_source = crop(CHAIR[orientation])
    char_source = crop(CHAR[orientation])
    chair = resize_width(chair_source, CHAIR_WIDTH_4X[orientation])
    char = resize_height(char_source, CHAR_HEIGHT_4X)
    ground_y = CHAIR_GROUND_Y[orientation]
    chair_pos = (CHAIR_X[orientation], ground_y - chair.height)
    seat_delta = CHAIR_SEAT_FROM_BOTTOM_SOURCE[orientation] * chair.width / chair_source.width
    hip_delta = CHAR_HIP_FROM_BOTTOM_SOURCE[orientation] * char.height / char_source.height
    seat_y = ground_y - seat_delta
    char_bottom = seat_y + hip_delta
    contact_error = ground_y - char_bottom

    center_x = chair_pos[0] + chair.width / 2
    char_shift = -9 if orientation == 0 else 9
    char_pos = (round(center_x - char.width / 2 + char_shift), round(char_bottom - char.height))

    # Character is behind the chair back/arm frame from the camera; use alpha overlap.
    base.alpha_composite(char, char_pos)
    base.alpha_composite(chair, chair_pos)
    return base.convert("RGB"), {
        "chair_size": chair.size,
        "chair_position": chair_pos,
        "character_size": char.size,
        "character_position": char_pos,
        "ground_y": ground_y,
        "approved_lowest_caster_ground_y_preserved": True,
        "seat_y": seat_y,
        "character_bottom": char_bottom,
        "contact_error_4x": contact_error,
    }


def make_form_comparison() -> None:
    out = Image.new("RGBA", (1500, 900), (17, 24, 33, 255))
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "ERGONOMIC CHAIR LOWER-SEAT STRUCTURAL REVISION r02", font=font(27, True), fill=(239, 244, 247))
    draw.text((28, 58), "Same review width and lowest-caster ground line - upper seating assembly and exposed center column only", font=font(15), fill=(153, 178, 194))
    for column, orientation in enumerate((0, 90)):
        x0 = 25 + column * 740
        draw.rounded_rectangle((x0, 95, x0 + 710, 820), radius=14, fill=(24, 34, 45, 255), outline=(62, 88, 104, 255), width=2)
        draw.text((x0 + 18, 112), f"{orientation} DEG", font=font(20, True), fill=(229, 237, 242))
        ground_y = 730
        draw.line((x0 + 30, ground_y, x0 + 680, ground_y), fill=(107, 214, 246, 255), width=2)
        draw.text((x0 + 35, ground_y + 8), "shared lowest-caster contact line", font=font(13), fill=(107, 214, 246))
        for column_index, (label, path) in enumerate((
            ("APPROVED r01 - CURRENT HEIGHT", ORIGINAL_CHAIR[orientation]),
            ("REVIEW r02 - LOWER SEAT", CHAIR[orientation]),
        )):
            source = crop(path)
            image = resize_width(source, CHAIR_WIDTH_4X[orientation])
            center_x = x0 + (205 if column_index == 0 else 505)
            position = (center_x - image.width // 2, ground_y - image.height)
            out.alpha_composite(image, position)
            color = (195, 207, 215) if column_index == 0 else (255, 190, 67)
            label_width = draw.textlength(label, font=font(14, True))
            draw.text((center_x - label_width / 2, 165), label, font=font(14, True), fill=color)
        old_h = resize_width(crop(ORIGINAL_CHAIR[orientation]), CHAIR_WIDTH_4X[orientation]).height
        new_h = resize_width(crop(CHAIR[orientation]), CHAIR_WIDTH_4X[orientation]).height
        draw.text((x0 + 400, 775), f"silhouette top lowered {(old_h-new_h)/4:.1f}px runtime", font=font(14, True), fill=(255, 190, 67))
    draw.text((35, 855), "REVIEW BOUNDARY: r02 does not replace the approved chair until explicit user approval.", font=font(16, True), fill=(255, 190, 67))
    out.convert("RGB").save(FORM_OUT)


def main() -> None:
    composites = {orientation: make_composite(orientation) for orientation in (0, 90)}
    out = Image.new("RGB", (1800, 1120), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((30, 20), "LOWER-SEAT CHAIR REVISION r02 - SEATED CONTACT REVIEW", font=font(28, True), fill=(239, 244, 247))
    draw.text((30, 60), "Approved desk pixels and chair center/facing unchanged - chair upper assembly lowered; character uses standing-source scale", font=font(15), fill=(153, 178, 194))
    for index, orientation in enumerate((0, 90)):
        x = 30 + index * 895
        draw.rounded_rectangle((x, 100, x + 845, 800), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 18, 118), f"{orientation} DEG {'[2,1]' if orientation == 0 else '[1,2]'}", font=font(21, True), fill=(229, 237, 242))
        comp, metrics = composites[orientation]
        comp_path = REVIEW / f"research-seat-chair-lower-seat-contact_{orientation}deg_r02.png"
        comp.save(comp_path)
        crop_view = comp.crop((130, 150, 890, 790))
        crop_view.thumbnail((800, 610), Image.Resampling.LANCZOS)
        out.paste(crop_view, (x + (845 - crop_view.width) // 2, 165))
        color = (103, 222, 159) if abs(metrics["contact_error_4x"]) <= 8 else (255, 190, 67)
        draw.text((x + 18, 758), f"hip-seat aligned | foot-floor error {metrics['contact_error_4x']/4:+.1f}px runtime", font=font(15, True), fill=color)

    m0, m90 = composites[0][1], composites[90][1]
    make_form_comparison()
    lines = (
        "PRESERVED: chair form identity, 0/90 view, overall width, back/headrest size, two armrests, five-spoke base, planar centers and facing",
        f"0 DEG: chair {m0['chair_size'][0]}x{m0['chair_size'][1]}px at 4x | contact error {m0['contact_error_4x']/4:+.1f}px runtime",
        f"90 DEG: chair {m90['chair_size'][0]}x{m90['chair_size'][1]}px at 4x | contact error {m90['contact_error_4x']/4:+.1f}px runtime",
        "REVIEW ONLY: ImageGen revisions are not deterministic 3D edits; exact component identity and seat-height acceptance require user approval",
        "NEXT GATE AFTER APPROVAL: work pose and hand-to-keyboard/desk reach calibration; no automatic promotion",
    )
    y = 835
    for index, line in enumerate(lines):
        color = (103, 222, 159) if index < 3 else ((255, 190, 67) if index == 3 else (195, 207, 215))
        draw.text((48, y), line, font=font(16, index != 4), fill=color)
        y += 48
    out.save(OUT)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-lower-seat-contact
category: reference
status: draft
revision: r02
operation: imagegen-upper-chair-assembly-lowered-and-deterministic-seated-contact-composite
generation:
  tool: built-in-imagegen
  mode: precise-object-edit
  model_identifier: not-exposed-by-tool
  direction_calls_are_isolated: true
  prompt_document: ../../../prompts/reference/research-seat-chair-lower-seat-revision.md
preserved: [chair-form-identity, visual-0-90-pair, chair-width, back-headrest-size, armrests-2, caster-base-5, planar-centers, facing, approved-desk-pixels]
changed: [upper-seat-assembly-vertical-position, central-column-length]
chair_width_4x: {{ 0: {CHAIR_WIDTH_4X[0]}, 90: {CHAIR_WIDTH_4X[90]} }}
character_height_4x: {CHAR_HEIGHT_4X}
seated_character_normalized_to_80px: false
contact_error_runtime_pixels: {{ 0: {m0['contact_error_4x']/4:.2f}, 90: {m90['contact_error_4x']/4:.2f} }}
inputs:
  approved_chair_0: {{ path: ../../approved/reference/research-seat-ergonomic-chair_0deg_r01.png, sha256: {sha(ORIGINAL_CHAIR[0])} }}
  approved_chair_90: {{ path: ../../approved/reference/research-seat-ergonomic-chair_90deg_r01.png, sha256: {sha(ORIGINAL_CHAIR[90])} }}
  raw_revision_0: {{ path: ./research-seat-ergonomic-chair_0deg_lower-seat_r02_raw.png, sha256: {sha(DRAFT / 'research-seat-ergonomic-chair_0deg_lower-seat_r02_raw.png')} }}
  raw_revision_90: {{ path: ./research-seat-ergonomic-chair_90deg_lower-seat_r02_raw.png, sha256: {sha(DRAFT / 'research-seat-ergonomic-chair_90deg_lower-seat_r02_raw.png')} }}
  chair_0: {{ path: ./research-seat-ergonomic-chair_0deg_lower-seat_r02_alpha.png, sha256: {sha(CHAIR[0])} }}
  chair_90: {{ path: ./research-seat-ergonomic-chair_90deg_lower-seat_r02_alpha.png, sha256: {sha(CHAIR[90])} }}
  character_0: {{ path: ./research-seat-character_0deg_sit-idle_r02_alpha.png, sha256: {sha(CHAR[0])} }}
  character_90: {{ path: ./research-seat-character_90deg_sit-idle_r02_alpha.png, sha256: {sha(CHAR[90])} }}
output: {{ path: ../../review/reference/research-seat-chair-lower-seat-contact_r02.png, sha256: {sha(OUT)} }}
form_comparison: {{ path: ../../review/reference/research-seat-chair-lower-seat-form-comparison_r02.png, sha256: {sha(FORM_OUT)} }}
revision_history:
  - {{ revision: r01, status: rejected-insufficient-seat-lowering-about-4-percent-versus-19-percent-target }}
  - {{ revision: r02, status: stopped-style-family-mismatch-despite-contact-error-within-1.3-runtime-pixels }}
decision_boundary: stopped-history-not-an-input-for-further-seated-pose-work
not_approved: [lower-seat-chair-revision, seated-contact, work-pose, final-origin, runtime-alpha]
known_limitations:
  - approved-desk-and-historical-chair-do-not-read-as-the-same-furniture-family
  - imagegen-edit-is-not-deterministic-3d-component-proof
  - slight-foot-floor-penetration-about-1.2-to-1.3-runtime-pixels
  - work-hand-reach-not-yet-calibrated
""", encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\nform={FORM_OUT}\nform_sha256={sha(FORM_OUT)}\n0={m0}\n90={m90}")


if __name__ == "__main__":
    main()
