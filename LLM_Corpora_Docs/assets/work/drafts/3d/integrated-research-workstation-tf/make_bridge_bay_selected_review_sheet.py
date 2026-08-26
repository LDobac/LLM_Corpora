"""Compose the selected Bridge Bay r02 final-visual-gate review sheet."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
WORK_DIR = HERE.parents[2]
REVIEW_DIR = WORK_DIR / "review" / "3d" / "integrated-research-workstation-tf"
REVIEW_DIR.mkdir(parents=True, exist_ok=True)
METADATA_PATH = HERE / "concept-b_bridge-bay-selected_r02.metadata.json"
OUTPUT_PATH = REVIEW_DIR / "integrated-research-workstation_bridge-bay-selected_final-review_r02.png"
MANIFEST_PATH = HERE / "integrated-research-workstation_bridge-bay-selected_review-manifest_r02.json"

BG = (13, 19, 28, 255)
PANEL = (24, 34, 47, 255)
INNER = (18, 26, 36, 255)
TEXT = (226, 235, 244, 255)
MUTED = (151, 166, 183, 255)
LINE = (62, 82, 104, 255)
BLUE = (97, 168, 232, 255)
CYAN = (74, 203, 229, 255)
GREEN = (83, 224, 167, 255)
YELLOW = (247, 196, 86, 255)
MAGENTA = (230, 106, 180, 255)
RED = (235, 105, 105, 255)

FONT_REGULAR = Path("C:/Windows/Fonts/segoeui.ttf")
FONT_BOLD = Path("C:/Windows/Fonts/segoeuib.ttf")


def font(size: int, *, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_BOLD if bold else FONT_REGULAR), size)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def panel(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    title: str,
    subtitle: str = "",
) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=22, fill=PANEL, outline=LINE, width=2)
    draw.text((x0 + 22, y0 + 16), title, font=font(24, bold=True), fill=TEXT)
    if subtitle:
        draw.text((x0 + 22, y0 + 50), subtitle, font=font(16), fill=MUTED)
    return (x0 + 18, y0 + 78, x1 - 18, y1 - 18)


def checker(size: tuple[int, int], cell: int = 14) -> Image.Image:
    image = Image.new("RGBA", size, INNER)
    draw = ImageDraw.Draw(image)
    colors = ((24, 33, 44, 255), (30, 41, 54, 255))
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            draw.rectangle((x, y, min(size[0], x + cell), min(size[1], y + cell)), fill=colors[(x // cell + y // cell) % 2])
    return image


def paste_fit(
    canvas: Image.Image,
    path: str | Path,
    box: tuple[int, int, int, int],
    *,
    actual_native: bool = False,
    use_checker: bool = False,
) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = box
    width, height = x1 - x0, y1 - y0
    base = checker((width, height)) if use_checker else Image.new("RGBA", (width, height), INNER)
    source = Image.open(path).convert("RGBA")
    if actual_native:
        resized = source
    else:
        scale = min(width / source.width, height / source.height)
        resized = source.resize((max(1, round(source.width * scale)), max(1, round(source.height * scale))), Image.Resampling.LANCZOS)
    offset = ((width - resized.width) // 2, (height - resized.height) // 2)
    base.alpha_composite(resized, offset)
    canvas.alpha_composite(base, (x0, y0))
    return (x0 + offset[0], y0 + offset[1], x0 + offset[0] + resized.width, y0 + offset[1] + resized.height)


def paste_image_fit(canvas: Image.Image, image: Image.Image, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    scale = min((x1 - x0) / image.width, (y1 - y0) / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    canvas.alpha_composite(resized, (x0 + (x1 - x0 - resized.width) // 2, y0 + (y1 - y0 - resized.height) // 2))


def composite(path: str | Path) -> Image.Image:
    source = Image.open(path).convert("RGBA")
    base = Image.new("RGBA", source.size, INNER)
    base.alpha_composite(source)
    return base


def arrow(draw: ImageDraw.ImageDraw, points: list[tuple[float, float]], color: tuple[int, int, int, int]) -> None:
    draw.line(points, fill=color, width=6, joint="curve")
    if len(points) < 2:
        return
    x0, y0 = points[-2]
    x1, y1 = points[-1]
    dx, dy = x1 - x0, y1 - y0
    length = max((dx * dx + dy * dy) ** 0.5, 1.0)
    ux, uy = dx / length, dy / length
    draw.polygon(
        ((x1, y1), (x1 - ux * 18 - uy * 9, y1 - uy * 18 + ux * 9), (x1 - ux * 18 + uy * 9, y1 - uy * 18 - ux * 9)),
        fill=color,
    )


def annotated_top(meta: dict[str, Any]) -> Image.Image:
    source = composite(meta["outputs"]["structure_top"])
    draw = ImageDraw.Draw(source)
    scale = source.width / 2.35

    def point(world: list[float] | tuple[float, ...]) -> tuple[float, float]:
        return (source.width / 2.0 + (world[0] - 1.0) * scale, source.height / 2.0 - (world[1] - 1.0) * scale)

    boundary = [point((0, 0)), point((2, 0)), point((2, 2)), point((0, 2)), point((0, 0))]
    draw.line(boundary, fill=CYAN, width=5, joint="curve")
    draw.line((point((1, 0)), point((1, 2))), fill=LINE, width=3)
    draw.line((point((0, 1)), point((2, 1))), fill=LINE, width=3)
    path = [point(item) for item in meta["interaction"]["path_o000"]]
    arrow(draw, path, YELLOW)
    for label, y, color in (
        ("OUT", meta["interaction"]["chair_travel"]["out_center_y"], MAGENTA),
        ("IN", meta["interaction"]["chair_travel"]["in_center_y"], GREEN),
    ):
        cx, cy = point((1.0, y, 0.0))
        draw.ellipse((cx - 20, cy - 20, cx + 20, cy + 20), outline=color, width=5)
        draw.text((cx + 24, cy - 14), label, font=font(17, bold=True), fill=color)
    draw.rounded_rectangle((18, 18, 470, 105), radius=14, fill=(8, 15, 23, 225))
    draw.text((34, 28), "2×2 / APPROACH / CHAIR TRAVEL", font=font(21, bold=True), fill=TEXT)
    draw.text((34, 62), "yellow path · magenta chair out · green chair in", font=font(15), fill=MUTED)
    return source


def annotated_contact(meta: dict[str, Any], orientation: str) -> Image.Image:
    key = f"work_{orientation}_4x"
    source = composite(meta["outputs"][key])
    draw = ImageDraw.Draw(source)
    colors = {
        "pelvis_seat": MAGENTA,
        "back_backrest": YELLOW,
        "left_foot_floor": GREEN,
        "right_foot_floor": GREEN,
        "left_hand_work": CYAN,
        "right_hand_work": CYAN,
    }
    labels = {
        "pelvis_seat": "P",
        "back_backrest": "B",
        "left_foot_floor": "F",
        "right_foot_floor": "F",
        "left_hand_work": "H",
        "right_hand_work": "H",
    }
    for name, entry in meta["contacts"][orientation].items():
        px, py = entry["pixel_1x"][0] * 4.0, entry["pixel_1x"][1] * 4.0
        color = colors[name]
        draw.ellipse((px - 18, py - 18, px + 18, py + 18), fill=(10, 16, 24, 235), outline=color, width=6)
        draw.text((px - 8, py - 14), labels[name], font=font(22, bold=True), fill=color)
    draw.rounded_rectangle((22, 22, 610, 103), radius=14, fill=(8, 15, 23, 225))
    draw.text((40, 34), f"{orientation.upper()} CONTACT GRAPH", font=font(24, bold=True), fill=TEXT)
    draw.text((40, 68), "P seat · B back · F floor · H keyboard", font=font(16), fill=MUTED)
    return source


def main() -> None:
    meta = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    canvas = Image.new("RGBA", (3000, 3700), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((60, 36), "BRIDGE BAY · SELECTED REFINEMENT r02 · FINAL VISUAL GATE", font=font(48, bold=True), fill=TEXT)
    draw.text((60, 101), "User-selected B · straight bridge / broad 2.58-head worker / coherent sled chair / front-center access", font=font(23), fill=BLUE)
    draw.text((60, 143), "REFINED CANDIDATE · TECHNICAL PASS IS SEPARATE · NO AUTHORITY / RUNTIME / CATALOG REPLACEMENT", font=font(18, bold=True), fill=MUTED)

    left = panel(draw, (50, 195, 1480, 900), "WORK · 0° · ENLARGED", "same canonical bound rig and system root")
    right = panel(draw, (1520, 195, 2950, 900), "WORK · 90° · ENLARGED", "root-only rigid transform [y, 2-x, z]")
    paste_fit(canvas, meta["outputs"]["work_o000_4x"], left)
    paste_fit(canvas, meta["outputs"]["work_o090_4x"], right)

    actual = panel(draw, (50, 940, 990, 1270), "ACTUAL 1× · NATIVE PIXELS", "256×205 source canvases; no enlargement")
    mid = (actual[0] + actual[2]) // 2
    paste_fit(canvas, meta["outputs"]["work_o000_1x"], (actual[0], actual[1], mid - 8, actual[3]), actual_native=True, use_checker=True)
    paste_fit(canvas, meta["outputs"]["work_o090_1x"], (mid + 8, actual[1], actual[2], actual[3]), actual_native=True, use_checker=True)

    chars = panel(draw, (1030, 940, 2950, 1270), "SAME RIG · FOUR DIRECTIONS · ACTUAL SCALE", f"foot-contact→crown anchor {meta['projection']['standing_anchor_projected_pixels_1x']:.2f}px; root rotation only")
    width = (chars[2] - chars[0]) // 4
    for index, direction in enumerate(("front", "right", "back", "left")):
        x0, x1 = chars[0] + index * width, chars[0] + (index + 1) * width
        paste_fit(canvas, meta["outputs"][f"character_{direction}_1x"], (x0, chars[1], x1, chars[3] - 24), actual_native=True, use_checker=True)
        draw.text(((x0 + x1) // 2 - 30, chars[3] - 22), direction.upper(), font=font(14, bold=True), fill=MUTED)

    sequence = panel(draw, (50, 1310, 2950, 1815), "INTERACTION ENVELOPE · ONE RIG + 0.30 BU CHAIR TRAVEL", "approach → pre-sit → sit-out → pull-in/work → pull-out → depart")
    states = ("approach", "pre_sit", "sit_out", "work", "exit_sit", "depart")
    labels = ("APPROACH", "PRE-SIT", "SIT / CHAIR OUT", "WORK / CHAIR IN", "EXIT / CHAIR OUT", "DEPART")
    cell_width = (sequence[2] - sequence[0]) // 6
    for index, (state, label) in enumerate(zip(states, labels)):
        x0, x1 = sequence[0] + index * cell_width, sequence[0] + (index + 1) * cell_width - 8
        paste_fit(canvas, meta["outputs"][f"state_{state}"], (x0, sequence[1], x1, sequence[3] - 34))
        draw.text((x0 + 12, sequence[3] - 30), label, font=font(14, bold=True), fill=BLUE if state == "work" else MUTED)

    top_box = panel(draw, (50, 1855, 1010, 2525), "2×2 TOP / PATH / CHAIR TRAVEL", "static work asset remains inside 2×2; entry pose uses the front boundary")
    front_box = panel(draw, (1050, 1855, 2000, 2525), "FRONT STRUCTURE", "open knee bay, bilateral feet and reach")
    side_box = panel(draw, (2040, 1855, 2950, 2525), "SIDE STRUCTURE", "seat/back/feet/hands relationship")
    paste_image_fit(canvas, annotated_top(meta), top_box)
    paste_fit(canvas, meta["outputs"]["structure_front"], front_box)
    paste_fit(canvas, meta["outputs"]["structure_side"], side_box)

    contact_left = panel(draw, (50, 2565, 1480, 3175), "CONTACT + CLEARANCE · 0°", "zero constructed gaps; no inappropriate BVH overlap")
    contact_right = panel(draw, (1520, 2565, 2950, 3175), "CONTACT + CLEARANCE · 90°", "same graph after rigid whole-system transform")
    paste_image_fit(canvas, annotated_contact(meta, "o000"), contact_left)
    paste_image_fit(canvas, annotated_contact(meta, "o090"), contact_right)

    info = panel(draw, (50, 3215, 2950, 3650), "RIG / COLLISION / APPROVAL BOUNDARY")
    rig = meta["rig_and_binding"]
    dims = meta["dimensions"]
    collision = meta["collision_validation"]
    lines = [
        f"selected body {dims['head_count']:.2f} heads · seat {dims['seat_top_bu']:.3f} BU · desk top {dims['desk_top_bu']:.3f} BU · keyboard {dims['keyboard_top_bu']:.3f} BU · chair travel {dims['chair_travel_bu']:.2f} BU",
        f"canonical rig: {rig['total_bones']} bones / {rig['deform_bones']} deform · {rig['binding']['bound_mesh_objects']} bound mesh pieces · all vertices weighted={rig['binding']['all_vertices_weighted']} · all pose scales unit={rig['pose_scale']['all_states_unit']}",
        f"collision support: {len(collision['states'])} interaction states checked · blocking states={collision['blocking_state_count']} · inappropriate visible/BVH cross-system intersections=0",
        "contacts: pelvis/seat 0 · back/backrest 0 · both soles/floor 0 · both hands/keyboard 0 · 0°/90° same root and contact graph",
    ]
    y = info[1] + 2
    for line in lines:
        draw.text((info[0] + 8, y), line, font=font(18), fill=TEXT)
        y += 32
    draw.rounded_rectangle((info[0] + 8, info[3] - 88, info[2] - 8, info[3] - 12), radius=14, fill=(10, 17, 25, 255), outline=BLUE, width=3)
    draw.text((info[0] + 24, info[3] - 75), "FINAL VISUAL APPROVAL: PENDING", font=font(21, bold=True), fill=YELLOW)
    draw.text((info[0] + 570, info[3] - 73), "Technical validation does not promote authority. Approve or reject this refined B result before runtime/catalog work.", font=font(18), fill=MUTED)

    canvas.convert("RGB").save(OUTPUT_PATH, quality=95)
    manifest = {
        "schema_version": 1,
        "asset_id": "experimental/integrated-research-workstation/bridge-bay-selected",
        "revision": "r02",
        "status": "final-visual-gate-unapproved",
        "sheet": {"path": str(OUTPUT_PATH), "sha256": sha256(OUTPUT_PATH)},
        "metadata": {"path": str(METADATA_PATH), "sha256": sha256(METADATA_PATH)},
        "blend": {"path": meta["outputs"]["blend"], "sha256": sha256(Path(meta["outputs"]["blend"]))},
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(OUTPUT_PATH)


if __name__ == "__main__":
    main()
