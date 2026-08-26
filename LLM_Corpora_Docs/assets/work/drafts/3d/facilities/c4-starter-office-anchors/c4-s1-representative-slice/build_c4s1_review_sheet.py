"""Compose the C4-S1 visual gate deterministically with Pillow."""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4s1_slice_spec import AUTHORITY_INPUTS, OUTPUTS  # noqa: E402


WIDTH, HEIGHT = 2800, 1800
BACKGROUND = (15, 25, 35, 255)
WHITE = (234, 241, 247, 255)
CYAN = (110, 223, 246, 255)
YELLOW = (255, 199, 90, 255)
GREEN = (111, 227, 155, 255)
CHECKER_LIGHT = (215, 220, 226, 255)
CHECKER_DARK = (117, 128, 140, 255)
BORDER = (58, 78, 93, 255)
FONT_REGULAR = Path(AUTHORITY_INPUTS["review_font_regular"]["path"])
FONT_BOLD = Path(AUTHORITY_INPUTS["review_font_bold"]["path"])


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_BOLD if bold else FONT_REGULAR), size=size)


def checker(size: tuple[int, int], tile: int = 48) -> Image.Image:
    result = Image.new("RGBA", size, CHECKER_LIGHT)
    draw = ImageDraw.Draw(result)
    for y in range(0, size[1], tile):
        for x in range(0, size[0], tile):
            if (x // tile + y // tile) % 2:
                draw.rectangle((x, y, min(x + tile - 1, size[0] - 1), min(y + tile - 1, size[1] - 1)), fill=CHECKER_DARK)
    return result


def paste_panel(
    canvas: Image.Image,
    source: Path,
    position: tuple[int, int],
    scale: int,
    frame_size: tuple[int, int] | None = None,
) -> tuple[int, int]:
    image = Image.open(source).convert("RGBA")
    if scale != 1:
        image = image.resize((image.width * scale, image.height * scale), Image.Resampling.NEAREST)
    panel_size = frame_size or image.size
    panel = checker(panel_size)
    x = (panel.width - image.width) // 2
    y = (panel.height - image.height) // 2
    panel.alpha_composite(image, (x, y))
    framed = Image.new("RGBA", (panel.width + 4, panel.height + 4), BORDER)
    framed.alpha_composite(panel, (2, 2))
    canvas.alpha_composite(framed, position)
    return framed.size


def centered(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, fill: tuple[int, int, int, int], size: int, bold: bool = False) -> None:
    draw.text(xy, text, font=font(size, bold), fill=fill, anchor="ma")


def main() -> None:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    draw.text((100, 54), "C4-S1 REPRESENTATIVE FACILITY SLICE / L1 VISUAL GATE", font=font(50, True), fill=WHITE)
    draw.text((100, 126), "3X3 C4-A B FLOOR + 4X C4-B W1 + C4-C K2 O000 / SEPARATE BASE + BODY / REVIEW ONLY", font=font(24, True), fill=CYAN)

    centered(draw, (344, 218), "ACTUAL 1X COMPOSITE", CYAN, 23, True)
    paste_panel(canvas, OUTPUTS["composite_one"], (150, 255), 1, frame_size=(384, 320))

    centered(draw, (1006, 218), "3X NEAREST / ASSEMBLY FEEL", CYAN, 23, True)
    paste_panel(canvas, OUTPUTS["composite_one"], (620, 255), 3)

    centered(draw, (1966, 194), "ORIGIN CYAN / DEPTH MAGENTA", YELLOW, 21, True)
    centered(draw, (1966, 222), "WALL BASELINES YELLOW+ORANGE / K2 SEGMENTS GREEN", YELLOW, 18)
    paste_panel(canvas, OUTPUTS["depth_overlay"], (1580, 255), 3)

    bottom = [("base", 150, "BASE-SURFACE ONLY"), ("body", 1050, "BODY ONLY"), ("composite", 1950, "REVIEW COMPOSITE")]
    for pass_id, x, label in bottom:
        centered(draw, (x + 258, 900), label, CYAN, 23, True)
        paste_panel(canvas, OUTPUTS[f"{pass_id}_one"], (x, 930), 2)

    draw.text((100, 1380), "RUNTIME INTENT: tileable floor/base + individually instanced wall/corner body; composite above is review-only", font=font(25, True), fill=GREEN)
    draw.text((100, 1435), "CHECK: overall value hierarchy / K2 post rhythm / 3x3 floor seams / W1 repeat + W1-to-K2 connections", font=font(23), fill=WHITE)
    draw.text((100, 1488), "O000 avoids front walls. O090/O270 still require segmented occlusion metadata if front arms become visible.", font=font(22), fill=CYAN)
    draw.text((100, 1540), "NOT APPROVED: production materials / runtime / catalog / cutaway / doors-windows / outer-end-T-cross / full office", font=font(22), fill=CYAN)
    draw.text((100, 1630), "VISUAL DECISION: approve L1 representative slice feel, or name one specific value/seam/post change.", font=font(26, True), fill=YELLOW)

    OUTPUTS["review_sheet"].parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUTS["review_sheet"], format="PNG", compress_level=9, optimize=False)
    print({"status": "built", "review_sheet": str(OUTPUTS["review_sheet"]), "pixels": [WIDTH, HEIGHT]})


if __name__ == "__main__":
    main()
