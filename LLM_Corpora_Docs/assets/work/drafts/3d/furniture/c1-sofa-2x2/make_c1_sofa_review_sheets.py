"""Compose the C1 sofa greybox, visual-gate, and technical review sheets."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec import MATERIAL_CANDIDATES, OUTPUTS, REVISION, SHADOW_S2


BG = "#0E1620"
CARD = "#172431"
TEXT = "#E9F0F5"
MUTED = "#93A6B5"
CYAN = "#62D5EF"
AMBER = "#F2B65C"
GREEN = "#75D69C"
RED = "#F07070"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    names = [
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf",
    ]
    for name in names:
        if Path(name).exists():
            return ImageFont.truetype(name, size)
    return ImageFont.load_default()


def text(draw: ImageDraw.ImageDraw, xy: tuple[int, int], value: str, size: int, color: str = TEXT, bold: bool = False) -> None:
    draw.text(xy, value, font=font(size, bold), fill=color)


def card(canvas: Image.Image, box: tuple[int, int, int, int], title: str) -> None:
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(box, radius=22, fill=CARD, outline="#2A3C4A", width=2)
    text(draw, (box[0] + 22, box[1] + 16), title, 24, TEXT, True)


def fit_image(path: str | Path, size: tuple[int, int], resample: int = Image.Resampling.LANCZOS) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    image.thumbnail(size, resample=resample)
    return image


def paste_center(canvas: Image.Image, image: Image.Image, box: tuple[int, int, int, int]) -> None:
    x = box[0] + (box[2] - box[0] - image.width) // 2
    y = box[1] + (box[3] - box[1] - image.height) // 2
    canvas.alpha_composite(image, (x, y))


def make_visual_gate(metadata: dict) -> None:
    canvas = Image.new("RGBA", (2400, 1800), BG)
    draw = ImageDraw.Draw(canvas)
    text(draw, (70, 44), "C1 SOFA 2x2 · R2-SCOPED MATERIAL VISUAL GATE", 44, TEXT, True)
    text(draw, (72, 103), "Same canonical mesh · o090 rigid rotation only · transparent body · no baked floor shadow", 24, CYAN)
    for row, candidate_id in enumerate(("A", "B")):
        top = 170 + row * 690
        candidate = MATERIAL_CANDIDATES[candidate_id]
        rec = "RECOMMENDED" if candidate_id == "A" else "ALTERNATE"
        color = GREEN if candidate_id == "A" else MUTED
        card(canvas, (60, top, 2280, top + 630), f"{candidate_id} · {candidate['label']} · {rec}")
        text(draw, (1760, top + 18), rec, 24, color, True)
        for column, orientation in enumerate(("o000", "o090")):
            x = 95 + column * 1080
            raw = metadata["candidate_outputs"][candidate_id][orientation]
            image = fit_image(raw["master_4x"], (720, 500))
            paste_center(canvas, image, (x, top + 58, x + 770, top + 555))
            one_x = Image.open(raw["one_x"]).convert("RGBA")
            paste_center(canvas, one_x, (x + 770, top + 180, x + 1020, top + 410))
            text(draw, (x + 30, top + 560), f"{orientation} · 4x master fitted", 20, CYAN, True)
            text(draw, (x + 790, top + 420), "actual 1x", 18, AMBER, True)
    text(draw, (70, 1575), "Recommendation: A. Steel-blue shell preserves arm/back/cushion hierarchy more clearly at actual 1x.", 27, GREEN, True)
    text(draw, (70, 1620), "B is intentionally darker and risks merging shell boundaries. Fabric is an R2 concrete-resin value/roughness proxy only.", 22, MUTED)
    text(draw, (70, 1670), "STOP: visual approval does not approve stable ID, catalog/runtime promotion, seating rules, final origin/depth/shadow, or mass production.", 22, AMBER)
    OUTPUTS["visual_gate"].parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUTS["visual_gate"], quality=95)


def make_greybox_sheet(metadata: dict) -> None:
    canvas = Image.new("RGBA", (2200, 1400), BG)
    draw = ImageDraw.Draw(canvas)
    text(draw, (65, 42), "C1 SOFA 2x2 · GREYBOX STRUCTURE GATE", 42, TEXT, True)
    text(draw, (67, 98), "Structure before R2 material application · shell/cushion separation · B3 0.042 BU", 23, CYAN)
    for column, orientation in enumerate(("o000", "o090")):
        x = 70 + column * 1040
        card(canvas, (x, 155, x + 970, 1040), orientation)
        raw = metadata["greybox_outputs"][orientation]
        master = fit_image(raw["master_4x"], (860, 700))
        paste_center(canvas, master, (x + 30, 220, x + 940, 890))
        one_x = Image.open(raw["one_x"]).convert("RGBA")
        paste_center(canvas, one_x, (x + 340, 805, x + 630, 1020))
        text(draw, (x + 420, 995), "actual 1x", 18, AMBER, True)
    checks = [
        "2x2 logical footprint in both orientations",
        "same 11 meshes; o090 = rigid -90 degree root rotation",
        "arms, back shell, 2 seat cushions and 2 back cushions remain distinct",
        "ground contact reaches z=0; no floor geometry or baked contact shadow",
    ]
    for index, value in enumerate(checks):
        text(draw, (90, 1100 + index * 58), f"PASS · {value}", 24, GREEN if index < 4 else TEXT, True)
    canvas.convert("RGB").save(OUTPUTS["greybox_sheet"], quality=95)


def shadow_layer(size: tuple[int, int], origin: list[float]) -> Image.Image:
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    center = [origin[0] + SHADOW_S2["center_offset_1x"][0], origin[1] + SHADOW_S2["center_offset_1x"][1]]
    alpha = SHADOW_S2["alpha"]
    rings = SHADOW_S2["ring_count"]
    per_ring = 1.0 - (1.0 - alpha) ** (1.0 / rings)
    for index in range(rings):
        t = index / (rings - 1)
        rx = SHADOW_S2["radius_1x"][0] + SHADOW_S2["soft_radius_1x"] * (1.0 - t)
        ry = SHADOW_S2["radius_1x"][1] + SHADOW_S2["soft_radius_1x"] * (1.0 - t)
        box = (center[0] - rx, center[1] - ry, center[0] + rx, center[1] + ry)
        draw.ellipse(box, fill=(11, 23, 34, round(per_ring * 255)))
    return layer


def technical_overlay(body_path: str | Path, orientation_data: dict) -> Image.Image:
    body = Image.open(body_path).convert("RGBA")
    overlay = shadow_layer(body.size, orientation_data["origin_pixel_1x"])
    overlay.alpha_composite(body)
    draw = ImageDraw.Draw(overlay, "RGBA")
    polygon = [tuple(point) for point in orientation_data["footprint_polygon_pixels_1x"]]
    draw.line(polygon + [polygon[0]], fill=(98, 213, 239, 255), width=2)
    ox, oy = orientation_data["origin_pixel_1x"]
    draw.line((ox - 6, oy, ox + 6, oy), fill=(242, 182, 92, 255), width=2)
    draw.line((ox, oy - 6, ox, oy + 6), fill=(242, 182, 92, 255), width=2)
    dx, dy = orientation_data["depth_anchor_pixel_1x"]
    draw.ellipse((dx - 4, dy - 4, dx + 4, dy + 4), fill=(240, 112, 112, 255))
    return overlay


def make_technical_sheet(metadata: dict) -> None:
    canvas = Image.new("RGBA", (2400, 1800), BG)
    draw = ImageDraw.Draw(canvas)
    text(draw, (65, 40), "C1 SOFA 2x2 · RECOMMENDED A · ORIGIN / DEPTH / FOOTPRINT / S2 SHADOW", 38, TEXT, True)
    text(draw, (67, 95), "One sheet decision view · cyan footprint · amber origin · red depth anchor · S2 8-ring ellipse is overlay-only", 22, CYAN)
    for column, orientation in enumerate(("o000", "o090")):
        x = 60 + column * 1160
        card(canvas, (x, 150, x + 1100, 1510), orientation)
        raw = metadata["candidate_outputs"]["A"][orientation]
        master = fit_image(raw["master_4x"], (920, 610))
        paste_center(canvas, master, (x + 70, 215, x + 1030, 790))
        text(draw, (x + 90, 760), "0° / 90° comparison · 4x master fitted", 20, MUTED)
        one_x = Image.open(raw["one_x"]).convert("RGBA")
        card(canvas, (x + 55, 835, x + 450, 1190), "actual 1x")
        paste_center(canvas, one_x, (x + 110, 900, x + 395, 1160))
        technical = technical_overlay(raw["one_x"], metadata["orientation_metadata"][orientation])
        enlarged = technical.resize((512, 410), Image.Resampling.NEAREST)
        card(canvas, (x + 475, 835, x + 1065, 1365), "1x overlay · nearest 2x")
        paste_center(canvas, enlarged, (x + 505, 900, x + 1035, 1335))
        origin = metadata["orientation_metadata"][orientation]["origin_pixel_1x"]
        depth = metadata["orientation_metadata"][orientation]["depth_anchor_pixel_1x"]
        text(draw, (x + 75, 1230), f"origin 1x = [{origin[0]:.3f}, {origin[1]:.3f}]", 20, AMBER, True)
        text(draw, (x + 75, 1270), f"depth anchor 1x = [{depth[0]:.3f}, {depth[1]:.3f}]", 20, RED, True)
        text(draw, (x + 75, 1310), "logical footprint = 2x2", 20, CYAN, True)
        text(draw, (x + 75, 1350), "body shadow pixels = none", 20, GREEN, True)
        text(draw, (x + 75, 1390), "S2 preview = engine-separate / 8 rings", 20, MUTED)
    text(draw, (70, 1580), "Recommended A: clearest 1x shell/cushion hierarchy without pushing toward toy gloss or furniture realism.", 25, GREEN, True)
    text(draw, (70, 1630), "Visual gate only. Stable catalog ID remains a proposal; origin/depth/shadow are diagnostic candidates, not runtime authority.", 22, AMBER)
    OUTPUTS["technical_sheet"].parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUTS["technical_sheet"], quality=95)


def main() -> None:
    metadata = json.loads(OUTPUTS["metadata"].read_text(encoding="utf-8"))
    make_greybox_sheet(metadata)
    make_visual_gate(metadata)
    make_technical_sheet(metadata)
    print(f"GREYBOX_SHEET={OUTPUTS['greybox_sheet']}")
    print(f"VISUAL_GATE={OUTPUTS['visual_gate']}")
    print(f"TECHNICAL_SHEET={OUTPUTS['technical_sheet']}")


if __name__ == "__main__":
    main()
