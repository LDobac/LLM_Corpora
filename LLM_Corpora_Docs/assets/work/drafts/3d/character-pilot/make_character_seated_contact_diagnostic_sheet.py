"""Create the P2 proxy-versus-actual-mesh diagnostic review sheet."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SCRIPT_DIR = Path(__file__).resolve().parent
REVIEW_DIR = SCRIPT_DIR.parents[2] / "review" / "3d" / "character-pilot"
REPORT = SCRIPT_DIR / "character-c_seated-contact-blender-diagnostic_r01.json"
RENDER = SCRIPT_DIR / "character-c_seated-contact-blender-diagnostic_r01.png"
OUTPUT = REVIEW_DIR / "character-c_seated-contact-diagnostic_r01.png"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "seguisb.ttf" if bold else "segoeui.ttf"
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / name), size)


def text(draw: ImageDraw.ImageDraw, xy: tuple[int, int], value: str, size: int, color: str, bold: bool = False) -> None:
    draw.text(xy, value, font=font(size, bold), fill=color)


def main() -> None:
    data = json.loads(REPORT.read_text(encoding="utf-8"))
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    canvas = Image.new("RGB", (1800, 1040), "#101d29")
    draw = ImageDraw.Draw(canvas)
    white = "#e7f0f7"
    muted = "#9db3c3"
    cyan = "#54d9ef"
    green = "#50e3ae"
    orange = "#ffba49"
    red = "#ff6b6b"

    text(draw, (48, 30), "CHARACTER C · P2 SEATED-CONTACT DIAGNOSTIC", 38, white, True)
    text(draw, (48, 82), "PROXY RESULT AND ACTUAL BLENDER MESH RESULT ARE REPORTED SEPARATELY", 22, cyan, True)

    draw.rounded_rectangle((48, 132, 790, 650), 18, fill="#172a39", outline="#3b7590", width=2)
    text(draw, (76, 158), "1 · PLANAR / AABB PROXY", 27, white, True)
    text(draw, (76, 198), "Conservative 4C workspace rule; not a mesh collision test", 18, muted)
    axis_left, axis_right, axis_y = 110, 742, 520
    y_min, y_max = 0.30, 0.80

    def sx(value: float) -> int:
        return int(axis_left + (value - y_min) / (y_max - y_min) * (axis_right - axis_left))

    draw.line((axis_left, axis_y, axis_right, axis_y), fill=muted, width=3)
    for value in (0.30, 0.355, 0.470, 0.755, 0.80):
        x = sx(value)
        draw.line((x, axis_y - 8, x, axis_y + 8), fill=muted, width=2)
        text(draw, (x - 28, axis_y + 16), f"{value:.3f}", 15, muted)

    back_x = sx(0.355)
    table_x = sx(0.470)
    torso_end = sx(0.755)
    draw.rectangle((back_x, 292, torso_end, 382), fill="#a53e52", outline=red, width=3)
    text(draw, (back_x + 12, 317), "P1 TORSO DEPTH 0.400 BU", 20, white, True)
    draw.rectangle((table_x, 400, axis_right, 472), fill="#815f25", outline=orange, width=3)
    text(draw, (table_x + 12, 421), "TABLETOP PLAN REGION", 18, white, True)
    draw.line((back_x, 260, back_x, 500), fill=cyan, width=4)
    draw.line((table_x, 260, table_x, 500), fill=orange, width=4)
    text(draw, (76, 562), "Available gap: 0.115 BU", 21, white, True)
    text(draw, (390, 562), "Proxy overlap: 0.285 BU", 21, red, True)
    text(draw, (76, 606), "PROXY RESULT: FAIL", 24, red, True)

    draw.rounded_rectangle((820, 132, 1752, 650), 18, fill="#172a39", outline="#3b7590", width=2)
    text(draw, (848, 158), "2 · ACTUAL EVALUATED BLENDER MESH", 27, white, True)
    text(draw, (848, 198), "Contact-constrained diagnostic pose; no .blend saved", 18, muted)
    render = Image.open(RENDER).convert("RGB")
    mask = render.convert("L").point(lambda value: 255 if value > 8 else 0)
    bbox = mask.getbbox()
    if bbox is not None:
        margin = 24
        bbox = (
            max(0, bbox[0] - margin),
            max(0, bbox[1] - margin),
            min(render.width, bbox[2] + margin),
            min(render.height, bbox[3] + margin),
        )
        render = render.crop(bbox)
    render.thumbnail((876, 400), Image.Resampling.LANCZOS)
    canvas.paste(render, (848 + (876 - render.width) // 2, 232))

    contacts = data["diagnostic_pose"]["contacts"]
    tabletop = len(data["actual_mesh_test"]["tabletop"])
    other_desk = len(data["actual_mesh_test"]["other_desk"])
    chair = len(data["actual_mesh_test"]["unexpected_chair"])
    knee = data["clearance_and_reach"]["knee_tabletop_clearance"]
    arms = data["clearance_and_reach"]["arms"]
    max_scale = max(data["diagnostic_pose"]["bone_length_scale"].values())

    draw.rounded_rectangle((48, 682, 1752, 980), 18, fill="#172a39", outline="#3b7590", width=2)
    text(draw, (76, 706), "DIAGNOSTIC FINDINGS", 27, white, True)
    text(draw, (76, 752), "Required contacts", 19, muted, True)
    text(draw, (76, 784), "pelvis-seat / back-backrest / both feet-floor", 18, white)
    text(draw, (76, 818), f"PASS · max absolute gap {max(abs(value) for value in contacts.values()):.9f} BU", 19, green, True)

    text(draw, (570, 752), "Actual triangle intersections", 19, muted, True)
    text(draw, (570, 784), f"tabletop {tabletop} groups · other desk {other_desk} · unexpected chair {chair}", 18, white)
    text(draw, (570, 818), "ACTUAL UNWANTED COLLISION: YES", 19, red, True)

    text(draw, (1160, 752), "Clearance / reach / pose validity", 19, muted, True)
    text(draw, (1160, 784), f"knee clearance {knee:+.4f} BU (required +0.1000)", 17, white)
    text(draw, (1160, 814), f"reach margin L {arms['L']['unscaled_reach_margin']:+.4f} · R {arms['R']['unscaled_reach_margin']:+.4f} BU", 17, white)
    text(draw, (1160, 844), f"max bone-length scale {max_scale:.3f}× · pose not approvable", 17, orange, True)

    text(draw, (76, 892), "INTERPRETATION", 18, orange, True)
    text(draw, (76, 922), "The proxy failure is reproduced, and this diagnostic pose also has actual mesh intersections.", 18, white)
    text(draw, (76, 950), "This does not prove every possible pose collides; it does prove P2 cannot be approved from the current evidence.", 17, muted)

    canvas.save(OUTPUT)
    print(f"P2_DIAGNOSTIC_SHEET={OUTPUT}")


if __name__ == "__main__":
    main()
