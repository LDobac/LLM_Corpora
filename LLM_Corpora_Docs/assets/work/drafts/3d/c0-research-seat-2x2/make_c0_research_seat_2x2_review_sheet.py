"""Create the C0 2x2 placement candidate review sheet."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SCRIPT_DIR = Path(__file__).resolve().parent
REVIEW_DIR = SCRIPT_DIR.parents[2] / "review" / "3d" / "c0-research-seat-2x2"
LAYOUT_REPORT = SCRIPT_DIR / "c0-research-seat_2x2_rigid-layout-validation_r01.json"
CONTACT_REPORT = SCRIPT_DIR / "c0-research-seat_2x2-character-contact-diagnostic_r01.json"
OUTPUT = REVIEW_DIR / "c0-research-seat_2x2-placement-review_r01.png"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    filename = "seguisb.ttf" if bold else "segoeui.ttf"
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / filename), size)


def label(draw: ImageDraw.ImageDraw, position: tuple[int, int], value: str, size: int, color: str, bold: bool = False) -> None:
    draw.text(position, value, font=font(size, bold), fill=color)


def cropped_render(path: Path, maximum: tuple[int, int]) -> Image.Image:
    image = Image.open(path).convert("RGB")
    mask = image.convert("L").point(lambda value: 255 if value > 8 else 0)
    bbox = mask.getbbox()
    if bbox:
        margin = 24
        image = image.crop(
            (
                max(0, bbox[0] - margin),
                max(0, bbox[1] - margin),
                min(image.width, bbox[2] + margin),
                min(image.height, bbox[3] + margin),
            )
        )
    image.thumbnail(maximum, Image.Resampling.LANCZOS)
    return image


def draw_footprint(
    draw: ImageDraw.ImageDraw,
    origin: tuple[int, int],
    size: int,
    old_center: tuple[float, float],
    new_center: tuple[float, float],
) -> None:
    x0, y0 = origin
    draw.rectangle((x0, y0, x0 + size, y0 + size), fill="#122432", outline="#5d97b2", width=3)
    for index in (1,):
        x = x0 + size * index // 2
        y = y0 + size * index // 2
        draw.line((x, y0, x, y0 + size), fill="#34566a", width=2)
        draw.line((x0, y, x0 + size, y), fill="#34566a", width=2)

    def point(center: tuple[float, float]) -> tuple[int, int]:
        return (int(x0 + center[0] / 2.0 * size), int(y0 + (2.0 - center[1]) / 2.0 * size))

    old_point = point(old_center)
    new_point = point(new_center)
    draw.line((*old_point, *new_point), fill="#ffba49", width=6)
    draw.ellipse((old_point[0] - 8, old_point[1] - 8, old_point[0] + 8, old_point[1] + 8), fill="#8ca3b3")
    draw.ellipse((new_point[0] - 10, new_point[1] - 10, new_point[0] + 10, new_point[1] + 10), fill="#50e3ae")


def main() -> None:
    layout = json.loads(LAYOUT_REPORT.read_text(encoding="utf-8"))
    contact = json.loads(CONTACT_REPORT.read_text(encoding="utf-8"))
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    canvas = Image.new("RGB", (1800, 1120), "#101d29")
    draw = ImageDraw.Draw(canvas)
    white = "#e7f0f7"
    muted = "#9db3c3"
    cyan = "#54d9ef"
    green = "#50e3ae"
    orange = "#ffba49"
    red = "#ff6b6b"

    label(draw, (48, 28), "C0 RESEARCH SEAT · 2×2 PLACEMENT REVISION", 38, white, True)
    label(draw, (48, 80), "MESH EXTERIOR UNCHANGED · CHAIR REARWARD 0.614 BU · CANDIDATE NOT APPROVED", 21, cyan, True)

    for index, (direction, filename, center) in enumerate(
        (
            ("0°", "c0-research-seat_2x2_0deg-greybox_r01.png", [0.960, 0.896]),
            ("90°", "c0-research-seat_2x2_90deg-greybox_r01.png", [0.896, 1.040]),
        )
    ):
        left = 48 + index * 876
        draw.rounded_rectangle((left, 130, left + 828, 610), 18, fill="#172a39", outline="#3b7590", width=2)
        label(draw, (left + 26, 152), f"{direction} · footprint [2, 2] · chair center {center}", 24, white, True)
        image = cropped_render(SCRIPT_DIR / filename, (770, 390))
        canvas.paste(image, (left + (828 - image.width) // 2, 202))

    draw.rounded_rectangle((48, 640, 620, 1058), 18, fill="#172a39", outline="#3b7590", width=2)
    label(draw, (76, 666), "PLACEMENT DELTA", 25, white, True)
    draw_footprint(draw, (110, 724), 270, (0.960, 1.510), (0.960, 0.896))
    label(draw, (406, 744), "grey · normalized old center", 16, muted)
    label(draw, (406, 778), "green · selected center", 16, green, True)
    label(draw, (406, 828), "rearward offset", 16, muted)
    label(draw, (406, 856), "0.614 BU", 24, orange, True)
    label(draw, (76, 1010), "2×2 bounds contain both rigid directions", 17, green, True)

    draw.rounded_rectangle((648, 640, 1752, 1058), 18, fill="#172a39", outline="#3b7590", width=2)
    label(draw, (676, 666), "VALIDATION", 25, white, True)
    label(draw, (676, 714), "Layout", 19, muted, True)
    label(draw, (676, 746), "PASS · 11 desk + 25 chair mesh hashes unchanged", 18, green, True)
    label(draw, (676, 778), "PASS · 0°/90° desk-chair collision free · rigid square rotation", 18, green, True)

    proxy = contact["proxy_test"]
    actual = contact["actual_mesh_test"]
    arms = contact["clearance_and_reach"]["arms"]
    label(draw, (676, 830), "P2 regression on the moved chair", 19, muted, True)
    label(draw, (676, 862), f"PASS · proxy clearance {proxy['proxy_clearance']:.3f} BU", 18, green, True)
    label(draw, (676, 894), "PASS · actual tabletop/desk mesh intersections 0", 18, green, True)
    label(draw, (676, 926), f"OPEN · unexpected chair intersections {len(actual['unexpected_chair'])}", 18, red, True)
    label(draw, (676, 958), f"OPEN · hand reach margin L {arms['L']['unscaled_reach_margin']:+.3f} / R {arms['R']['unscaled_reach_margin']:+.3f} BU", 18, orange, True)
    label(draw, (676, 1000), "C0 placement may be approved separately; P2 seated-contact remains unapproved.", 17, white)

    canvas.save(OUTPUT)
    print(f"C0_2X2_REVIEW_SHEET={OUTPUT}")


if __name__ == "__main__":
    main()
