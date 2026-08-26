"""Create the deterministic P1 four-direction and 1x readability review sheet."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
REVIEW_DIR = ROOT.parents[2] / "review" / "3d" / "character-pilot"
REVIEW_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST = json.loads((ROOT / "character-c_structure-pilot_r01.manifest.json").read_text(encoding="utf-8"))
OUTPUT = REVIEW_DIR / "character-c_structure-pilot_4dir-review_r01.png"

CANVAS = (1840, 980)
BACKGROUND = (17, 27, 39, 255)
PANEL = (24, 39, 53, 255)
LINE = (73, 113, 137, 255)
TEXT = (235, 244, 251, 255)
MUTED = (158, 185, 203, 255)
CYAN = (89, 220, 235, 255)
GREEN = (91, 230, 167, 255)
AMBER = (248, 193, 92, 255)


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def alpha_crop(image: Image.Image, padding: int = 20) -> Image.Image:
    alpha = image.getchannel("A")
    box = alpha.getbbox()
    if box is None:
        return image
    left = max(0, box[0] - padding)
    top = max(0, box[1] - padding)
    right = min(image.width, box[2] + padding)
    bottom = min(image.height, box[3] + padding)
    return image.crop((left, top, right, bottom))


def place_center(canvas: Image.Image, image: Image.Image, center_x: int, top: int, max_size: tuple[int, int]) -> None:
    ratio = min(max_size[0] / image.width, max_size[1] / image.height, 1.0)
    if ratio != 1.0:
        image = image.resize((round(image.width * ratio), round(image.height * ratio)), Image.Resampling.LANCZOS)
    canvas.alpha_composite(image, (center_x - image.width // 2, top))


canvas = Image.new("RGBA", CANVAS, BACKGROUND)
draw = ImageDraw.Draw(canvas)
draw.text((48, 30), "CHARACTER C · P1 STRUCTURE PILOT", fill=TEXT, font=font(34, True))
draw.text((48, 78), "ONE CANONICAL MESH + ONE ARMATURE · FIXED 2:1 CAMERA/LIGHT · ROOT ROTATION ONLY", fill=CYAN, font=font(18, True))
draw.text((48, 108), "Grey identification materials and nose/hair proxies are review-only; face, clothing finish and runtime art remain unapproved.", fill=MUTED, font=font(16))

panel_width = 425
panel_top = 148
panel_height = 660
gap = 22
left_start = 48
directions = ["front", "right", "back", "left"]

for index, direction in enumerate(directions):
    x = left_start + index * (panel_width + gap)
    draw.rounded_rectangle((x, panel_top, x + panel_width, panel_top + panel_height), radius=16, fill=PANEL, outline=LINE, width=2)
    data = MANIFEST["directions"][direction]
    draw.text((x + 22, panel_top + 18), direction.upper(), fill=TEXT, font=font(24, True))
    draw.text((x + 22, panel_top + 53), f"facing {data['facing']} · root {data['root_rotation_degrees']}°", fill=MUTED, font=font(15))
    source = Image.open(ROOT / data["render"]["path"]).convert("RGBA")
    crop = alpha_crop(source)
    place_center(canvas, crop, x + panel_width // 2, panel_top + 92, (330, 390))
    preview = crop.resize((max(1, crop.width // 4), max(1, crop.height // 4)), Image.Resampling.LANCZOS)
    place_center(canvas, preview, x + panel_width // 2, panel_top + 500, (120, 120))
    draw.text((x + 22, panel_top + 606), f"crown→ground: {data['crown_to_ground_projection_pixels_1x']:.3f}px @1x", fill=GREEN, font=font(15, True))
    bounds = data["alpha_bounds_4x"]
    draw.text((x + 22, panel_top + 632), f"alpha bounds: {bounds['width']}×{bounds['height']}px @4x", fill=MUTED, font=font(14))

checks_passed = sum(1 for value in MANIFEST["checks"].values() if value)
checks_total = len(MANIFEST["checks"])
draw.text((48, 838), f"AUTOMATED STRUCTURE RESULT: {MANIFEST['status'].upper()} · {checks_passed}/{checks_total} checks", fill=GREEN, font=font(20, True))
draw.text((48, 875), "PASS: one mesh, one rig, required bones, shared mesh/rest pose, unit scale, 80px crown-to-ground projection, fixed camera/light, no baked shadow.", fill=TEXT, font=font(15))
draw.text((48, 907), "NOT APPROVED: formal C face/clothing identity, production materials, production-mesh seated contact, sit-idle/work, final origin/canvas or runtime registration.", fill=AMBER, font=font(15, True))
draw.text((48, 939), "Direction labels use the proposed world mapping front [0,-1] · right [1,0] · back [0,1] · left [-1,0]; visual acceptance is a user gate.", fill=MUTED, font=font(14))

canvas.convert("RGB").save(OUTPUT, quality=95)
print(OUTPUT)
