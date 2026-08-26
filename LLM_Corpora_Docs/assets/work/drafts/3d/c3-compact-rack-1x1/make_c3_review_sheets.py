"""Create deterministic C3 visual-gate sheets from the rendered RGBA candidates."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

from c3_compact_rack_spec import CANDIDATES, CONTRACT, ORIENTATIONS, OUTPUTS


BG = "#0D151D"
PANEL = "#16232D"
TEXT = "#E9F1F5"
MUTED = "#A9BBC5"
CYAN = "#61D5E8"
AMBER = "#F6C768"
GREEN = "#83D69C"
RED = "#FF7580"
VIOLET = "#BFA5FF"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf"),
        Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.is_file():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def rgba(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def checker(size: tuple[int, int], dark: bool = False, step: int = 16) -> Image.Image:
    colors = ((24, 35, 44, 255), (42, 57, 68, 255)) if dark else ((216, 225, 229, 255), (239, 244, 246, 255))
    image = Image.new("RGBA", size, colors[0])
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            if (x // step + y // step) % 2:
                draw.rectangle((x, y, min(x + step - 1, size[0] - 1), min(y + step - 1, size[1] - 1)), fill=colors[1])
    return image


def alpha_crop(image: Image.Image, padding: int = 8) -> tuple[int, int, int, int]:
    box = image.getchannel("A").getbbox()
    if box is None:
        return (0, 0, image.width, image.height)
    return (max(0, box[0] - padding), max(0, box[1] - padding), min(image.width, box[2] + padding), min(image.height, box[3] + padding))


def fit_zoom(image: Image.Image, target: tuple[int, int], background: Image.Image | None = None) -> Image.Image:
    crop = image.crop(alpha_crop(image))
    scale = min(target[0] / crop.width, target[1] / crop.height)
    resized = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))), Image.Resampling.NEAREST)
    canvas = background if background is not None else checker(target, dark=True)
    canvas.alpha_composite(resized, ((target[0] - resized.width) // 2, (target[1] - resized.height) // 2))
    return canvas


def translated(points: list[tuple[float, float]], offset: tuple[float, float]) -> list[tuple[float, float]]:
    return [(x + offset[0], y + offset[1]) for x, y in points]


def overlay_image(source: Image.Image, record: dict[str, Any]) -> Image.Image:
    base = Image.new("RGBA", source.size, (0, 0, 0, 0))
    base.alpha_composite(source)
    draw = ImageDraw.Draw(base, "RGBA")
    footprint = [tuple(point) for point in record["footprint_polygon_pixels_1x"]]
    for offset in ((32, -16), (-32, -16), (32, 16), (-32, 16)):
        neighbor = translated(footprint, offset)
        draw.line(neighbor + [neighbor[0]], fill=(191, 165, 255, 105), width=1)
    draw.line(footprint + [footprint[0]], fill=(97, 213, 232, 255), width=2)
    origin = record["origin_pixels_1x"]
    draw.line((origin[0] - 5, origin[1], origin[0] + 5, origin[1]), fill=(246, 199, 104, 255), width=2)
    draw.line((origin[0], origin[1] - 5, origin[0], origin[1] + 5), fill=(246, 199, 104, 255), width=2)
    depth = record["depth_anchor"]["pixels_1x"]
    draw.line((origin[0], origin[1], depth[0], depth[1]), fill=(255, 117, 128, 220), width=2)
    draw.ellipse((depth[0] - 3, depth[1] - 3, depth[0] + 3, depth[1] + 3), fill=(255, 117, 128, 255))
    for support in record["ground_support_points_pixels_1x"]:
        draw.ellipse((support[0] - 2, support[1] - 2, support[0] + 2, support[1] + 2), fill=(233, 241, 245, 230))
    shadow = record["engine_shadow"]
    center = shadow["center_pixels_1x"]
    radius = shadow["radius_pixels_1x"]
    draw.ellipse((center[0] - radius[0], center[1] - radius[1], center[0] + radius[0], center[1] + radius[1]), outline=(131, 214, 156, 255), width=2)
    return base


def make_greybox_sheet() -> None:
    canvas = Image.new("RGB", (1600, 900), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((55, 36), "C3 COMPACT RACK · GREYBOX GATE", font=font(40, True), fill=TEXT)
    draw.text((55, 90), "Structure · silhouette · 1×1 footprint · rigid o000/o090 before scoped R2 materials", font=font(21), fill=MUTED)
    for row, candidate in enumerate(CANDIDATES):
        top = 145 + row * 355
        accent = AMBER if candidate == CONTRACT["recommended_candidate"] else CYAN
        draw.rounded_rectangle((45, top, 1555, top + 325), radius=18, fill=PANEL, outline=accent, width=3)
        draw.text((70, top + 18), f"{candidate} · {CANDIDATES[candidate]['label']}" + (" · RECOMMENDED" if candidate == "A" else " · ALTERNATE"), font=font(26, True), fill=accent)
        for column, orientation in enumerate(ORIENTATIONS):
            image = rgba(OUTPUTS[f"greybox_1x_{candidate}_{orientation}"])
            zoom = fit_zoom(image, (620, 235))
            x = 70 + column * 740
            canvas.paste(zoom.convert("RGB"), (x, top + 70))
            draw.text((x + 12, top + 79), orientation, font=font(18, True), fill=TEXT)
    OUTPUTS["review_greybox"].parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUTPUTS["review_greybox"], format="PNG", compress_level=9, optimize=False)


def make_actual_sheet() -> None:
    canvas = Image.new("RGBA", (1300, 1040), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((52, 34), "C3 R2 CANDIDATES · ACTUAL 1×", font=font(38, True), fill=TEXT)
    draw.text((52, 84), "No texture dependency · carcass / rail / module mass / frosted glass / depth hierarchy", font=font(20), fill=MUTED)
    for row, candidate in enumerate(CANDIDATES):
        top = 130 + row * 440
        accent = AMBER if candidate == "A" else CYAN
        draw.rounded_rectangle((40, top, 1260, top + 405), radius=18, fill=PANEL, outline=accent, width=3)
        draw.text((65, top + 16), f"{candidate} · {CANDIDATES[candidate]['label']}" + (" · RECOMMENDED" if candidate == "A" else ""), font=font(25, True), fill=accent)
        for index, orientation in enumerate(ORIENTATIONS):
            source = rgba(OUTPUTS[f"r2_1x_{candidate}_{orientation}"])
            bg = checker(source.size, dark=index == 0)
            bg.alpha_composite(source)
            px = 70 + index * 278
            canvas.alpha_composite(bg, (px, top + 82))
            draw.text((px + 8, top + 300), f"{orientation} · ACTUAL 1×", font=font(15, True), fill=TEXT, stroke_width=2, stroke_fill="#0A1117")
        draw.text((650, top + 88), "1× structural contract", font=font(21, True), fill=TEXT)
        bullets = ["• 1×1 support + tall silhouette", "• B2 carcass / B1 rail hierarchy", "• coarse module masses, no micro texture", "• frosted glass remains a separate alpha layer"]
        for idx, value in enumerate(bullets):
            draw.text((650, top + 130 + idx * 42), value, font=font(18), fill=MUTED)
    canvas.convert("RGB").save(OUTPUTS["review_actual_1x"], format="PNG", compress_level=9, optimize=False)


def make_overlay_sheet(manifest: dict[str, Any]) -> None:
    canvas = Image.new("RGB", (1600, 980), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((55, 34), "C3 ORIGIN · WORLD DEPTH · FOOTPRINT · S2 SHADOW", font=font(37, True), fill=TEXT)
    draw.text((55, 84), "cyan footprint · violet neighbors · amber origin · red depth · white supports · green engine-separate shadow", font=font(19), fill=MUTED)
    for row, candidate in enumerate(CANDIDATES):
        top = 130 + row * 405
        accent = AMBER if candidate == "A" else CYAN
        draw.text((60, top), f"{candidate} · {CANDIDATES[candidate]['label']}", font=font(25, True), fill=accent)
        for column, orientation in enumerate(ORIENTATIONS):
            source = rgba(OUTPUTS[f"r2_1x_{candidate}_{orientation}"])
            record = manifest["candidates"][candidate]["orientations"][orientation]
            over = overlay_image(source, record)
            zoom = fit_zoom(over, (700, 335), checker((700, 335), dark=True))
            x = 60 + column * 760
            canvas.paste(zoom.convert("RGB"), (x, top + 45))
            draw.text((x + 12, top + 57), orientation, font=font(18, True), fill=TEXT)
    canvas.save(OUTPUTS["review_overlay"], format="PNG", compress_level=9, optimize=False)


def make_visual_gate(manifest: dict[str, Any]) -> None:
    canvas = Image.new("RGBA", (2400, 1500), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((60, 34), "C3 COMPACT RACK 1×1 · VISUAL APPROVAL GATE", font=font(44, True), fill=TEXT)
    draw.text((60, 94), "RECOMMENDED A · Split Spine — clearest actual-1× carcass / rail / module / glass / depth separation", font=font(24, True), fill=AMBER)
    draw.text((60, 132), "Review only · Common Lookdev R2 is scoped input, not global production authority · no approved/stable/catalog/runtime promotion", font=font(19), fill=MUTED)
    columns = [(50, "GREYBOX · STRUCTURE"), (640, "R2 · MATERIAL LAYERS"), (1230, "ACTUAL 1× · UNRESIZED"), (1800, "FOOTPRINT / ORIGIN / DEPTH / S2")]
    for left, title in columns:
        draw.text((left + 12, 184), title, font=font(21, True), fill=CYAN)
    for row, candidate in enumerate(CANDIDATES):
        top = 225 + row * 605
        accent = AMBER if candidate == "A" else CYAN
        draw.rounded_rectangle((40, top, 2360, top + 565), radius=20, fill=PANEL, outline=accent, width=3)
        draw.text((65, top + 16), f"{candidate} · {CANDIDATES[candidate]['label']}" + (" · RECOMMENDED" if candidate == "A" else " · ALTERNATE"), font=font(28, True), fill=accent)
        for col, mode in enumerate(("greybox", "r2")):
            for idx, orientation in enumerate(ORIENTATIONS):
                source = rgba(OUTPUTS[f"{mode}_1x_{candidate}_{orientation}"])
                zoom = fit_zoom(source, (255, 420), checker((255, 420), dark=idx == 0))
                x = (65 if col == 0 else 655) + idx * 270
                canvas.alpha_composite(zoom, (x, top + 75))
                draw.text((x + 8, top + 86), orientation, font=font(17, True), fill=TEXT)
        for idx, orientation in enumerate(ORIENTATIONS):
            source = rgba(OUTPUTS[f"r2_1x_{candidate}_{orientation}"])
            actual_bg = checker(source.size, dark=idx == 0)
            actual_bg.alpha_composite(source)
            x = 1245 + idx * 270
            canvas.alpha_composite(actual_bg, (x, top + 150))
            draw.text((x + 8, top + 365), f"{orientation} · ACTUAL 1×", font=font(16, True), fill=TEXT)
        for idx, orientation in enumerate(ORIENTATIONS):
            source = rgba(OUTPUTS[f"r2_1x_{candidate}_{orientation}"])
            record = manifest["candidates"][candidate]["orientations"][orientation]
            over = overlay_image(source, record)
            zoom = fit_zoom(over, (255, 420), checker((255, 420), dark=True))
            x = 1815 + idx * 270
            canvas.alpha_composite(zoom, (x, top + 75))
            draw.text((x + 8, top + 86), orientation, font=font(17, True), fill=TEXT)
        finding = "A: four coarse module fascia steps survive 1×; split glass and center spine keep layer/depth hierarchy." if candidate == "A" else "B: stable enclosed silhouette, but the broad full glass compresses module hierarchy more at 1×."
        draw.text((65, top + 515), finding, font=font(18), fill=MUTED)
    draw.text((60, 1450), "VISUAL GATE: approve A, choose B, or request one targeted correction. No automatic promotion follows this sheet.", font=font(21, True), fill=GREEN)
    canvas.convert("RGB").save(OUTPUTS["review_visual_gate"], format="PNG", compress_level=9, optimize=False)


def main() -> None:
    manifest = json.loads(OUTPUTS["scene_manifest"].read_text(encoding="utf-8"))
    make_greybox_sheet()
    make_actual_sheet()
    make_overlay_sheet(manifest)
    make_visual_gate(manifest)
    print(json.dumps({"status": "review-sheets-created", "visual_gate": str(OUTPUTS["review_visual_gate"]), "recommended": CONTRACT["recommended_candidate"]}, indent=2))


if __name__ == "__main__":
    main()

