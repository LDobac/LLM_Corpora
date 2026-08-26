"""Compose readable first-gate review sheets from deterministic Blender renders."""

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

SHEET_BG = (13, 19, 28, 255)
PANEL_BG = (24, 34, 47, 255)
PANEL_INNER = (18, 26, 36, 255)
TEXT = (226, 235, 244, 255)
MUTED = (151, 166, 183, 255)
LINE = (62, 82, 104, 255)
GREEN = (83, 224, 167, 255)
CYAN = (74, 203, 229, 255)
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


def panel(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], title: str, subtitle: str = "") -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=24, fill=PANEL_BG, outline=LINE, width=2)
    draw.text((x0 + 24, y0 + 18), title, font=font(25, bold=True), fill=TEXT)
    if subtitle:
        draw.text((x0 + 24, y0 + 53), subtitle, font=font(17), fill=MUTED)
    return (x0 + 20, y0 + 82, x1 - 20, y1 - 20)


def checker(size: tuple[int, int], cell: int = 14) -> Image.Image:
    image = Image.new("RGBA", size, PANEL_INNER)
    draw = ImageDraw.Draw(image)
    colors = ((24, 33, 44, 255), (30, 41, 54, 255))
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            draw.rectangle((x, y, min(size[0], x + cell), min(size[1], y + cell)), fill=colors[(x // cell + y // cell) % 2])
    return image


def composite_render(path: str | Path, background: tuple[int, int, int, int] = PANEL_INNER) -> Image.Image:
    source = Image.open(path).convert("RGBA")
    base = Image.new("RGBA", source.size, background)
    base.alpha_composite(source)
    return base


def paste_fit(
    canvas: Image.Image,
    path: str | Path,
    box: tuple[int, int, int, int],
    *,
    actual_native: bool = False,
    use_checker: bool = False,
    nearest: bool = False,
) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = box
    width, height = x1 - x0, y1 - y0
    background = checker((width, height)) if use_checker else Image.new("RGBA", (width, height), PANEL_INNER)
    source = Image.open(path).convert("RGBA")
    if actual_native:
        resized = source
    else:
        scale = min(width / source.width, height / source.height)
        size = (max(1, round(source.width * scale)), max(1, round(source.height * scale)))
        resized = source.resize(size, Image.Resampling.NEAREST if nearest else Image.Resampling.LANCZOS)
    offset = ((width - resized.width) // 2, (height - resized.height) // 2)
    background.alpha_composite(resized, offset)
    canvas.alpha_composite(background, (x0, y0))
    return (x0 + offset[0], y0 + offset[1], x0 + offset[0] + resized.width, y0 + offset[1] + resized.height)


def arrow(draw: ImageDraw.ImageDraw, points: list[tuple[float, float]], fill: tuple[int, int, int, int], width: int = 5) -> None:
    if len(points) < 2:
        return
    draw.line(points, fill=fill, width=width, joint="curve")
    x0, y0 = points[-2]
    x1, y1 = points[-1]
    dx, dy = x1 - x0, y1 - y0
    length = max((dx * dx + dy * dy) ** 0.5, 1.0)
    ux, uy = dx / length, dy / length
    left = (x1 - ux * 18 - uy * 9, y1 - uy * 18 + ux * 9)
    right = (x1 - ux * 18 + uy * 9, y1 - uy * 18 - ux * 9)
    draw.polygon((points[-1], left, right), fill=fill)


def annotated_top(meta: dict[str, Any]) -> Image.Image:
    source = composite_render(meta["outputs"]["structure_top"])
    draw = ImageDraw.Draw(source)
    scale = source.width / 2.35

    def point(world: list[float] | tuple[float, ...]) -> tuple[float, float]:
        return (source.width / 2.0 + (world[0] - 1.0) * scale, source.height / 2.0 - (world[1] - 1.0) * scale)

    boundary = [point((0, 0)), point((2, 0)), point((2, 2)), point((0, 2)), point((0, 0))]
    draw.line(boundary, fill=CYAN, width=5, joint="curve")
    draw.line((point((1, 0)), point((1, 2))), fill=LINE, width=3)
    draw.line((point((0, 1)), point((2, 1))), fill=LINE, width=3)
    for support in meta["ground_supports"]["o000"]:
        px, py = point(support)
        draw.ellipse((px - 7, py - 7, px + 7, py + 7), fill=GREEN, outline=(220, 255, 238, 255), width=2)
    path = [point(world) for world in meta["interaction_envelope"]["o000_world"]]
    arrow(draw, path, YELLOW, width=6)
    radius = meta["interaction_envelope"]["clearance_radius_bu"] * scale
    chair = meta["design"]["chair"]["center"]
    cx, cy = point(chair)
    draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=MAGENTA, width=4)
    draw.rounded_rectangle((18, 18, 360, 88), radius=14, fill=(8, 15, 23, 220))
    draw.text((34, 28), "2×2 HARD BOUNDARY", font=font(22, bold=True), fill=CYAN)
    draw.text((34, 57), "green: floor contact  yellow: approach  magenta: seat clearance", font=font(14), fill=TEXT)
    return source


def annotated_contact(meta: dict[str, Any], orientation: str) -> Image.Image:
    key = "seated_o000_4x" if orientation == "o000" else "seated_o090_4x"
    source = composite_render(meta["outputs"][key])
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
        px, py = (entry["pixel_1x"][0] * 4.0, entry["pixel_1x"][1] * 4.0)
        color = colors[name]
        draw.ellipse((px - 18, py - 18, px + 18, py + 18), fill=(10, 16, 24, 235), outline=color, width=6)
        draw.text((px - 8, py - 14), labels[name], font=font(22, bold=True), fill=color)
    draw.rounded_rectangle((22, 22, 570, 103), radius=14, fill=(8, 15, 23, 225))
    draw.text((40, 34), f"{orientation.upper()} CONTACT / CLEARANCE", font=font(25, bold=True), fill=TEXT)
    draw.text((40, 68), "P pelvis-seat · B back-backrest · F feet-floor · H hands-work", font=font(16), fill=MUTED)
    return source


def paste_image_fit(canvas: Image.Image, image: Image.Image, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    scale = min((x1 - x0) / image.width, (y1 - y0) / image.height)
    size = (round(image.width * scale), round(image.height * scale))
    resized = image.resize(size, Image.Resampling.LANCZOS)
    canvas.alpha_composite(resized, (x0 + (x1 - x0 - size[0]) // 2, y0 + (y1 - y0 - size[1]) // 2))


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, max_width: int, font_value: ImageFont.FreeTypeFont) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = word if not current else f"{current} {word}"
        if draw.textbbox((0, 0), candidate, font=font_value)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def review_sheet(meta: dict[str, Any]) -> Path:
    canvas = Image.new("RGBA", (2600, 3400), SHEET_BG)
    draw = ImageDraw.Draw(canvas)
    accent = tuple(int(meta["design"]["accent"].lstrip("#")[index:index + 2], 16) for index in (0, 2, 4)) + (255,)
    draw.text((60, 40), f"INTEGRATED RESEARCH WORKSTATION TF · {meta['label']}", font=font(46, bold=True), fill=TEXT)
    draw.text((60, 103), meta["design"]["short"], font=font(25), fill=accent)
    draw.text((60, 145), "EXPERIMENTAL REPLACEMENT CANDIDATE · FIRST VISUAL GATE · NO AUTHORITY REPLACEMENT", font=font(18, bold=True), fill=MUTED)

    left = panel(draw, (50, 200, 1280, 910), "SEATED WORK · 0°", "same canonical system · fixed 2:1 camera")
    right = panel(draw, (1320, 200, 2550, 910), "SEATED WORK · 90°", "whole-system rigid transform [y, 2-x, z]")
    paste_fit(canvas, meta["outputs"]["seated_o000_4x"], left)
    paste_fit(canvas, meta["outputs"]["seated_o090_4x"], right)

    actual = panel(draw, (50, 950, 920, 1300), "ACTUAL 1× · NATIVE PIXELS", "256×205 canvas; image is not enlarged")
    actual_mid = (actual[0] + actual[2]) // 2
    paste_fit(canvas, meta["outputs"]["seated_o000_1x"], (actual[0], actual[1], actual_mid - 10, actual[3]), actual_native=True, use_checker=True)
    paste_fit(canvas, meta["outputs"]["seated_o090_1x"], (actual_mid + 10, actual[1], actual[2], actual[3]), actual_native=True, use_checker=True)
    draw.text((actual[0] + 155, actual[3] - 28), "0°", font=font(16, bold=True), fill=CYAN)
    draw.text((actual_mid + 165, actual[3] - 28), "90°", font=font(16, bold=True), fill=CYAN)

    chars = panel(draw, (960, 950, 2550, 1300), "CHARACTER · FOUR DIRECTIONS · ACTUAL SCALE", f"theoretical crown→ground {meta['standing']['projected_pixels_1x']:.2f}px; root rotation only")
    cell_w = (chars[2] - chars[0]) // 4
    for index, direction in enumerate(("front", "right", "back", "left")):
        x0 = chars[0] + index * cell_w
        x1 = chars[0] + (index + 1) * cell_w
        paste_fit(canvas, meta["outputs"][f"character_{direction}_1x"], (x0, chars[1], x1, chars[3] - 28), actual_native=True, use_checker=True)
        draw.text(((x0 + x1) // 2 - 32, chars[3] - 25), direction.upper(), font=font(14, bold=True), fill=MUTED)

    top_box = panel(draw, (50, 1340, 870, 2075), "2×2 TOP / GROUND / ENVELOPE", "entire route and supports stay inside the hard boundary")
    front_box = panel(draw, (910, 1340, 1730, 2075), "FRONT STRUCTURE", "width, knee bay, bilateral work contact")
    side_box = panel(draw, (1770, 1340, 2550, 2075), "SIDE STRUCTURE", "pelvis-seat, backrest, feet and reach")
    paste_image_fit(canvas, annotated_top(meta), top_box)
    paste_fit(canvas, meta["outputs"]["structure_front"], front_box)
    paste_fit(canvas, meta["outputs"]["structure_side"], side_box)

    contact_left = panel(draw, (50, 2115, 1280, 2810), "CONTACT OVERLAY · 0°", "visual contact is primary; numeric gaps are supporting evidence")
    contact_right = panel(draw, (1320, 2115, 2550, 2810), "CONTACT OVERLAY · 90°", "same pose and contact graph after rigid transform")
    paste_image_fit(canvas, annotated_contact(meta, "o000"), contact_left)
    paste_image_fit(canvas, annotated_contact(meta, "o090"), contact_right)

    info = panel(draw, (50, 2850, 2550, 3350), "DIMENSIONS / CHANGES / APPROVAL BOUNDARY")
    dims = meta["dimensions"]
    info_lines = [
        f"head ratio {meta['standing']['head_count']:.2f} · standing {meta['standing']['projected_pixels_1x']:.2f}px@1× · seat top {dims['seat_top_bu']:.3f} BU · desk top {dims['work_surface_top_bu']:.3f} BU · keyboard top {dims['keyboard_top_bu']:.3f} BU",
        f"approach: {meta['design']['interaction']['access_side']} · chair action: {meta['design']['chair']['movement']}",
        "contacts: pelvis/seat 0 · back/backrest 0 · both feet/floor 0 · both hands/keyboard 0 (constructed greybox surface gaps)",
        f"normalization feasibility: mesh scales unit={meta['normalization_feasibility']['all_mesh_object_scales_unit']} · pose-bone scales unit={meta['normalization_feasibility']['all_pose_bone_scales_unit']} · final skin binding deferred until selection",
    ]
    y = info[1] + 4
    for line in info_lines:
        draw.text((info[0] + 10, y), line, font=font(19), fill=TEXT)
        y += 33
    draw.text((info[0] + 10, y + 5), "WHOLE-SYSTEM DELTAS", font=font(20, bold=True), fill=accent)
    y += 38
    for change in meta["design"]["delta_summary"]:
        draw.text((info[0] + 18, y), f"• {change}", font=font(18), fill=MUTED)
        y += 31
    draw.rounded_rectangle((info[0] + 8, info[3] - 62, info[2] - 8, info[3] - 10), radius=12, fill=(12, 19, 28, 255), outline=accent, width=2)
    draw.text((info[0] + 24, info[3] - 49), "STOP: visual choice only. No production material, final rig, runtime packaging, catalog, or existing authority change.", font=font(18, bold=True), fill=accent)

    output = REVIEW_DIR / f"integrated-research-workstation_concept-{meta['concept'].lower()}_{meta['design']['id']}_review_{meta['revision']}.png"
    canvas.convert("RGB").save(output, quality=95)
    return output


def comparison_sheet(metas: list[dict[str, Any]]) -> Path:
    canvas = Image.new("RGBA", (3000, 2200), SHEET_BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((70, 42), "INTEGRATED RESEARCH WORKSTATION TF · FIRST VISUAL CHOICE", font=font(50, bold=True), fill=TEXT)
    draw.text((70, 112), "Three zero-base 2×2 systems. Existing P1/4B/4C/C0/R2 remain read-only authority.", font=font(24), fill=MUTED)
    draw.text((70, 153), "Judge the seated silhouette and desk relationship before collision counts.", font=font(22, bold=True), fill=GREEN)

    column_width = 920
    starts = (60, 1040, 2020)
    for meta, x0 in zip(metas, starts):
        x1 = x0 + column_width
        accent = tuple(int(meta["design"]["accent"].lstrip("#")[index:index + 2], 16) for index in (0, 2, 4)) + (255,)
        draw.rounded_rectangle((x0, 210, x1, 1910), radius=28, fill=PANEL_BG, outline=accent if meta["concept"] == "A" else LINE, width=5 if meta["concept"] == "A" else 2)
        draw.text((x0 + 28, 236), meta["label"], font=font(34, bold=True), fill=TEXT)
        draw.text((x0 + 28, 283), meta["design"]["short"], font=font(18), fill=accent)
        if meta["concept"] == "A":
            draw.rounded_rectangle((x1 - 238, 232, x1 - 28, 280), radius=12, fill=(28, 72, 62, 255))
            draw.text((x1 - 220, 244), "TF RECOMMENDED", font=font(17, bold=True), fill=GREEN)
        paste_fit(canvas, meta["outputs"]["seated_o000_4x"], (x0 + 24, 320, x1 - 24, 895))
        draw.text((x0 + 40, 855), "0° SEATED WORK · ENLARGED", font=font(16, bold=True), fill=MUTED)
        paste_fit(canvas, meta["outputs"]["seated_o090_4x"], (x0 + 24, 915, x1 - 24, 1370))
        draw.text((x0 + 40, 1328), "90° · SAME SYSTEM ROOT", font=font(16, bold=True), fill=MUTED)
        draw.text((x0 + 28, 1400), "ACTUAL 1×", font=font(20, bold=True), fill=TEXT)
        mid = (x0 + x1) // 2
        paste_fit(canvas, meta["outputs"]["seated_o000_1x"], (x0 + 25, 1435, mid - 8, 1670), actual_native=True, use_checker=True)
        paste_fit(canvas, meta["outputs"]["seated_o090_1x"], (mid + 8, 1435, x1 - 25, 1670), actual_native=True, use_checker=True)
        dims = meta["dimensions"]
        lines = [
            f"body {meta['standing']['head_count']:.2f} heads · stand {meta['standing']['projected_pixels_1x']:.0f}px",
            f"seat {dims['seat_top_bu']:.2f} BU · surface {dims['work_surface_top_bu']:.2f} BU",
            f"access {meta['design']['interaction']['access_side']}",
            f"chair: {meta['design']['chair']['movement']}",
        ]
        y = 1700
        for line in lines:
            for wrapped in wrap_lines(draw, line, column_width - 70, font(18)):
                draw.text((x0 + 32, y), wrapped, font=font(18), fill=TEXT if y < 1760 else MUTED)
                y += 29

    draw.rounded_rectangle((60, 1950, 2940, 2140), radius=26, fill=(18, 29, 39, 255), outline=GREEN, width=3)
    draw.text((92, 1980), "TF RECOMMENDATION: A — HALO DOCK", font=font(31, bold=True), fill=GREEN)
    draw.text((92, 2027), "Best 1× separation of worker / chair / desk, low relaxed reach, and the clearest open interaction envelope.", font=font(22), fill=TEXT)
    draw.text((92, 2072), "VISUAL CHOICE: Which whole system should proceed to rig/mesh/contact refinement — A, B, or C?", font=font(25, bold=True), fill=YELLOW)
    output = REVIEW_DIR / "integrated-research-workstation_tf-first-visual-gate_comparison_r01.png"
    canvas.convert("RGB").save(output, quality=95)
    return output


def main() -> None:
    metadata_paths = [
        HERE / "concept-a_halo-dock_r01.metadata.json",
        HERE / "concept-b_bridge-bay_r01.metadata.json",
        HERE / "concept-c_sidecar-step_r01.metadata.json",
    ]
    metas = [json.loads(path.read_text(encoding="utf-8")) for path in metadata_paths]
    concept_sheets = [review_sheet(meta) for meta in metas]
    comparison = comparison_sheet(metas)
    manifest = {
        "schema_version": 1,
        "status": "first-visual-gate-generated-unapproved",
        "concept_sheets": [{"path": str(path), "sha256": sha256(path)} for path in concept_sheets],
        "comparison_sheet": {"path": str(comparison), "sha256": sha256(comparison)},
        "approval_boundary": "visual-choice-only-no-authority-replacement",
    }
    manifest_path = HERE / "integrated-research-workstation_tf-review-manifest_r01.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

