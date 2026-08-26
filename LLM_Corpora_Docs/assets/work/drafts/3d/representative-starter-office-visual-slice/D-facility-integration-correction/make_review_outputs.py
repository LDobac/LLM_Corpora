from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\D-facility-integration-correction")
A_ROOT = ROOT.parent / "A-office-scene"
FONT_PATH = Path(r"C:\Windows\Fonts\arial.ttf")
FONT_BOLD_PATH = Path(r"C:\Windows\Fonts\arialbd.ttf")


def font(size, bold=False):
    path = FONT_BOLD_PATH if bold else FONT_PATH
    return ImageFont.truetype(str(path), size=size) if path.exists() else ImageFont.load_default()


def checker(size):
    out = Image.new("RGBA", size, (18, 22, 28, 255))
    draw = ImageDraw.Draw(out)
    step = 16
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            color = (29, 35, 43, 255) if (x // step + y // step) % 2 == 0 else (23, 28, 35, 255)
            draw.rectangle((x, y, x + step - 1, y + step - 1), fill=color)
    return out


def framed(image, label, width=512):
    canvas = checker((width, image.height + 34))
    canvas.alpha_composite(image, ((width - image.width) // 2, 34))
    draw = ImageDraw.Draw(canvas)
    draw.text((12, 8), label, font=font(16, True), fill=(235, 241, 246, 255))
    return canvas


def side_by_side(left, right, left_label, right_label, output):
    l = framed(left, left_label)
    r = framed(right, right_label)
    canvas = Image.new("RGBA", (l.width + r.width, max(l.height, r.height)), (17, 21, 27, 255))
    canvas.alpha_composite(l, (0, 0))
    canvas.alpha_composite(r, (l.width, 0))
    canvas.save(output)


def make_nearest_4x():
    for variant in ("full-wall", "cutaway"):
        src = Image.open(ROOT / f"starter-office_R2_{variant}_actual-1x.png").convert("RGBA")
        src.resize((2048, 1280), Image.Resampling.NEAREST).save(ROOT / f"starter-office_R2_{variant}_nearest-4x.png")


def make_direct_comparisons():
    r1 = Image.open(A_ROOT / "starter-office_R1_cutaway_actual-1x.png").convert("RGBA")
    r2 = Image.open(ROOT / "starter-office_R2_cutaway_actual-1x.png").convert("RGBA")
    side_by_side(r1, r2, "R1 — floating/disconnected", "R2 — grounded/connected", ROOT / "starter-office_R1-R2_cutaway-direct-comparison_actual-1x.png")
    full = Image.open(ROOT / "starter-office_R2_full-wall_actual-1x.png").convert("RGBA")
    side_by_side(full, r2, "R2 full wall", "R2 front-wall cutaway", ROOT / "starter-office_R2_full-vs-cutaway_actual-1x.png")


def make_r1_diagnostic_overlay():
    image = Image.open(A_ROOT / "starter-office_R1_cutaway_actual-1x.png").convert("RGBA")
    draw = ImageDraw.Draw(image, "RGBA")
    regions = {
        "CAP1": (39, 72, 91, 166),
        "N1": (125, 32, 204, 128),
        "D1": (405, 68, 475, 190),
        "E1": (458, 42, 510, 167),
    }
    for label, box in regions.items():
        draw.ellipse(box, outline=(255, 45, 45, 255), width=4)
        tx, ty = box[0], max(2, box[1] - 22)
        draw.rounded_rectangle((tx, ty, tx + 54, ty + 20), radius=4, fill=(100, 0, 0, 220))
        draw.text((tx + 5, ty + 2), label, font=font(14, True), fill=(255, 240, 240, 255))
    image.save(ROOT / "starter-office_R1_four-module-diagnostic-overlay_actual-1x.png")
    diagnosis = {
        "schema_version": 1,
        "input": str(A_ROOT / "starter-office_R1_cutaway_actual-1x.png"),
        "marked_regions_px_actual_1x": {key: list(value) for key, value in regions.items()},
        "identified_modules": ["CAP1", "N1", "D1", "E1"],
        "blocking_reason": "bottom gap and wall-plane/run disconnection, not the full-height policy itself",
    }
    (ROOT / "starter-office_R1_four-module-overlay.json").write_text(json.dumps(diagnosis, indent=2), encoding="utf-8")


def make_footprint_overlay():
    base = Image.open(ROOT / "starter-office_R2_cutaway_actual-1x.png").convert("RGBA")
    layout = json.loads((A_ROOT / "starter-office_R1.layout.json").read_text(encoding="utf-8"))
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay, "RGBA")
    colors = [(66, 200, 255, 115), (255, 191, 64, 115), (99, 230, 150, 125), (210, 106, 255, 125)]
    for placement, color in zip(layout["placements"], colors):
        polygon = [tuple(point) for point in placement["footprint_polygon_px_1x"]]
        draw.polygon(polygon, fill=color, outline=(*color[:3], 255), width=2)
        ox, oy = placement["origin_px_1x"]
        draw.text((ox + 4, oy - 8), placement["kind"].split(" ")[0], font=font(11, True), fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0, 220))
    Image.alpha_composite(base, overlay).save(ROOT / "starter-office_R2_footprint-overlay_actual-1x.png")


def make_origin_depth_overlay():
    base = Image.open(ROOT / "starter-office_R2_cutaway_actual-1x.png").convert("RGBA")
    layout = json.loads((A_ROOT / "starter-office_R1.layout.json").read_text(encoding="utf-8"))
    draw = ImageDraw.Draw(base, "RGBA")
    for placement in layout["placements"]:
        ox, oy = placement["origin_px_1x"]
        dx, dy = placement["depth_anchor_px_1x"]
        draw.line((ox, oy, dx, dy), fill=(255, 205, 70, 255), width=2)
        draw.ellipse((ox - 4, oy - 4, ox + 4, oy + 4), fill=(76, 220, 255, 255), outline=(255, 255, 255, 255), width=1)
        draw.rectangle((dx - 4, dy - 4, dx + 4, dy + 4), fill=(255, 102, 86, 255), outline=(255, 255, 255, 255), width=1)
    draw.rounded_rectangle((12, 8, 218, 31), radius=4, fill=(9, 13, 18, 220))
    draw.text((19, 12), "cyan circle: origin | red square: depth", font=font(11), fill=(245, 248, 250, 255))
    base.save(ROOT / "starter-office_R2_origin-depth-overlay_actual-1x.png")


def make_connection_overlay():
    base = Image.open(ROOT / "starter-office_R2_cutaway_actual-1x.png").convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    regions = {
        "CAP1  gap 0.000": (42, 81, 92, 168),
        "N1  gaps 0.000": (130, 53, 205, 137),
        "D1  gaps 0.000": (397, 131, 466, 260),
        "E1  gaps 0.000": (451, 90, 511, 225),
    }
    for label, box in regions.items():
        draw.rounded_rectangle(box, radius=6, outline=(68, 245, 151, 255), width=3)
        tx = max(2, min(box[0], 512 - 122))
        ty = max(2, box[1] - 18)
        draw.rectangle((tx, ty, tx + 118, ty + 17), fill=(0, 55, 35, 225))
        draw.text((tx + 3, ty + 2), label, font=font(10, True), fill=(220, 255, 236, 255))
    draw.rounded_rectangle((12, 286, 352, 312), radius=5, fill=(9, 13, 18, 225))
    draw.text((20, 292), "green: grounded + wall-run connected | measured BU gaps", font=font(11), fill=(235, 245, 240, 255))
    base.save(ROOT / "starter-office_R2_facility-connection-overlay_actual-1x.png")


def make_closeups():
    source = Image.open(ROOT / "starter-office_R2_cutaway_master-4x.png").convert("RGBA")
    # Crop coordinates are 4x the actual 1x review regions, with modest context.
    regions = {
        "CAP1": (20, 210, 420, 760),
        "N1": (420, 120, 880, 650),
        "D1": (1500, 420, 1940, 1120),
        "E1": (1740, 220, 2048, 970),
    }
    cell_w, cell_h = 480, 420
    sheet = checker((cell_w * 2, cell_h * 2))
    draw = ImageDraw.Draw(sheet)
    for index, (label, box) in enumerate(regions.items()):
        crop = source.crop(box)
        crop.thumbnail((cell_w - 24, cell_h - 54), Image.Resampling.LANCZOS)
        x = (index % 2) * cell_w
        y = (index // 2) * cell_h
        sheet.alpha_composite(crop, (x + (cell_w - crop.width) // 2, y + 38 + (cell_h - 50 - crop.height) // 2))
        draw.text((x + 12, y + 10), f"{label} — grounded connection", font=font(17, True), fill=(232, 241, 246, 255))
    sheet.save(ROOT / "starter-office_R2_four-facility-closeups.png")


def copy_s2():
    shutil.copy2(A_ROOT / "starter-office_R1_S2-contact-shadow_separate_actual-1x.png", ROOT / "starter-office_R2_S2-contact-shadow_separate_actual-1x.png")
    shutil.copy2(A_ROOT / "starter-office_R1_S2-contact-shadow_separate_nearest-4x.png", ROOT / "starter-office_R2_S2-contact-shadow_separate_nearest-4x.png")


def main():
    make_nearest_4x()
    make_direct_comparisons()
    make_r1_diagnostic_overlay()
    make_footprint_overlay()
    make_origin_depth_overlay()
    make_connection_overlay()
    make_closeups()
    copy_s2()


if __name__ == "__main__":
    main()
