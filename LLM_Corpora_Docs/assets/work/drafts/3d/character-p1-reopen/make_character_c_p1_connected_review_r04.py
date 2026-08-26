"""Build the deterministic G-connected-human R04 visual review artifact.

The review deliberately keeps three separate questions visible:

* Does the 80 px-class standing silhouette remain connected at literal 1x?
* Does the candidate still look coherent when the same pixels are enlarged 4x
  with nearest-neighbour sampling?
* Did the Blender technical validator pass every required gate?

Pixel metrics are diagnostic evidence, not a substitute for human recognition.
This script therefore never promotes G and never reports visual approval.
"""
from __future__ import annotations

from collections import deque
import hashlib
import json
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
P1_DIR = HERE.parent / "character-pilot"
C0_DIR = HERE.parent / "c0-research-seat-2x2"

VALIDATION = HERE / "character-c_p1-pareto-validation_r04.json"
VALIDATION_R03 = HERE / "character-c_p1-pareto-validation_r03.json"
OUTPUT = HERE / "character-c_p1-G-connected-human-visual-review_r04.png"
OUTPUT_JSON = HERE / "character-c_p1-G-connected-human-visual-review_r04.json"

SOURCE_RENDER_SCALE = 4
ALPHA_THRESHOLD = 32
METRIC_ROUND_DIGITS = 6
DIRECTIONS = ("front", "right", "back", "left")
SEAT_ANGLES = ("0deg", "90deg")

# These are intentionally conservative raster-continuity diagnostics. Meeting
# them does not mean that a human-looking character has been visually approved.
SILHOUETTE_THRESHOLDS = {
    "component_count_8_max": 1,
    "largest_component_fraction_8_min": 0.99,
    "eroded_1px_largest_component_fraction_8_min": 0.65,
    "eroded_1px_foreground_retention_fraction_min": 0.80,
    "bbox_fill_fraction_min": 0.16,
    "bbox_fill_ratio_vs_current_P1_min": 0.90,
    "internal_gap_fraction_max": 0.08,
}

W, H = 3300, 3745
BG = (15, 19, 26, 255)
PANEL = (27, 34, 44, 255)
PANEL_DARK = (9, 12, 17, 255)
LINE = (69, 83, 101, 255)
TEXT = (235, 240, 246, 255)
MUTED = (159, 176, 196, 255)
PASS = (93, 215, 153, 255)
WARN = (255, 181, 70, 255)
FAIL = (255, 103, 109, 255)
BLUE = (104, 181, 255, 255)


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    path = Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf")
    return ImageFont.truetype(str(path), size)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def round_metric(value: float) -> float:
    return round(value, METRIC_ROUND_DIGITS)


def source_to_literal_1x(path: Path) -> Image.Image:
    """Downsample the full 4x source canvas exactly once before any crop.

    Resizing the full canvas preserves the original camera pixel phase. Cropping
    first would align every character to a different sampling grid and would
    make the continuity comparison misleading.
    """
    source = Image.open(path).convert("RGBA")
    if source.width % SOURCE_RENDER_SCALE or source.height % SOURCE_RENDER_SCALE:
        raise ValueError(f"source dimensions are not divisible by {SOURCE_RENDER_SCALE}: {path}")
    return source.resize(
        (source.width // SOURCE_RENDER_SCALE, source.height // SOURCE_RENDER_SCALE),
        Image.Resampling.LANCZOS,
    )


def crop_alpha(image: Image.Image, pad: int = 4) -> Image.Image:
    alpha = image.getchannel("A")
    box = alpha.point(lambda value: 255 if value >= ALPHA_THRESHOLD else 0).getbbox()
    if box is None:
        return image.copy()
    left, top, right, bottom = box
    return image.crop(
        (
            max(0, left - pad),
            max(0, top - pad),
            min(image.width, right + pad),
            min(image.height, bottom + pad),
        )
    )


def mask_from_alpha(image: Image.Image) -> tuple[list[list[bool]], tuple[int, int, int, int] | None]:
    alpha = image.getchannel("A")
    width, height = image.size
    values = list(alpha.get_flattened_data())
    mask = [[values[y * width + x] >= ALPHA_THRESHOLD for x in range(width)] for y in range(height)]
    xs: list[int] = []
    ys: list[int] = []
    for y, row in enumerate(mask):
        for x, filled in enumerate(row):
            if filled:
                xs.append(x)
                ys.append(y)
    bbox = None if not xs else (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
    return mask, bbox


def component_sizes(mask: list[list[bool]], connectivity: int) -> list[int]:
    if not mask or not mask[0]:
        return []
    height = len(mask)
    width = len(mask[0])
    visited = [[False] * width for _ in range(height)]
    if connectivity == 8:
        offsets = (
            (-1, -1), (0, -1), (1, -1),
            (-1, 0), (1, 0),
            (-1, 1), (0, 1), (1, 1),
        )
    elif connectivity == 4:
        offsets = ((0, -1), (-1, 0), (1, 0), (0, 1))
    else:
        raise ValueError(f"unsupported connectivity: {connectivity}")

    sizes: list[int] = []
    for y in range(height):
        for x in range(width):
            if not mask[y][x] or visited[y][x]:
                continue
            queue = deque([(x, y)])
            visited[y][x] = True
            size = 0
            while queue:
                px, py = queue.popleft()
                size += 1
                for dx, dy in offsets:
                    nx, ny = px + dx, py + dy
                    if 0 <= nx < width and 0 <= ny < height and mask[ny][nx] and not visited[ny][nx]:
                        visited[ny][nx] = True
                        queue.append((nx, ny))
            sizes.append(size)
    return sorted(sizes, reverse=True)


def erode_1px(mask: list[list[bool]]) -> list[list[bool]]:
    if not mask or not mask[0]:
        return []
    height = len(mask)
    width = len(mask[0])
    eroded = [[False] * width for _ in range(height)]
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            eroded[y][x] = all(mask[ny][nx] for ny in range(y - 1, y + 2) for nx in range(x - 1, x + 2))
    return eroded


def internal_gaps(mask: list[list[bool]], bbox: tuple[int, int, int, int]) -> dict[str, int | float]:
    """Measure background islands using 4-connected background topology."""
    left, top, right, bottom = bbox
    local = [row[left:right] for row in mask[top:bottom]]
    height = len(local)
    width = len(local[0])
    background = [[not value for value in row] for row in local]
    visited = [[False] * width for _ in range(height)]
    queue: deque[tuple[int, int]] = deque()

    def seed(x: int, y: int) -> None:
        if background[y][x] and not visited[y][x]:
            visited[y][x] = True
            queue.append((x, y))

    for x in range(width):
        seed(x, 0)
        seed(x, height - 1)
    for y in range(height):
        seed(0, y)
        seed(width - 1, y)
    while queue:
        x, y = queue.popleft()
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height and background[ny][nx] and not visited[ny][nx]:
                visited[ny][nx] = True
                queue.append((nx, ny))

    gap_mask = [[background[y][x] and not visited[y][x] for x in range(width)] for y in range(height)]
    sizes = component_sizes(gap_mask, 4)
    pixels = sum(sizes)
    area = width * height
    return {
        "component_count_4_background": len(sizes),
        "pixels": pixels,
        "fraction_of_bbox": round_metric(pixels / area if area else 0.0),
        "component_sizes_desc": sizes,
    }


def alpha_metrics(image: Image.Image) -> dict[str, Any]:
    mask, bbox = mask_from_alpha(image)
    if bbox is None:
        return {
            "alpha_threshold": ALPHA_THRESHOLD,
            "bbox": None,
            "foreground_pixels": 0,
            "component_count_8": 0,
            "largest_component_fraction_8": 0.0,
            "eroded_1px_foreground_retention_fraction": 0.0,
            "eroded_1px_component_count_8": 0,
            "eroded_1px_largest_component_fraction_8": 0.0,
            "internal_gaps": {
                "component_count_4_background": 0,
                "pixels": 0,
                "fraction_of_bbox": 0.0,
                "component_sizes_desc": [],
            },
        }

    left, top, right, bottom = bbox
    bbox_area = (right - left) * (bottom - top)
    foreground = sum(sum(1 for value in row if value) for row in mask)
    sizes = component_sizes(mask, 8)
    eroded = erode_1px(mask)
    eroded_sizes = component_sizes(eroded, 8)
    eroded_foreground = sum(eroded_sizes)
    return {
        "alpha_threshold": ALPHA_THRESHOLD,
        "bbox": {
            "min_x": left,
            "min_y": top,
            "max_x_exclusive": right,
            "max_y_exclusive": bottom,
            "width": right - left,
            "height": bottom - top,
        },
        "foreground_pixels": foreground,
        "bbox_fill_fraction": round_metric(foreground / bbox_area if bbox_area else 0.0),
        "component_count_8": len(sizes),
        "component_sizes_desc": sizes,
        "largest_component_fraction_8": round_metric(sizes[0] / foreground if foreground else 0.0),
        "eroded_1px_foreground_pixels": eroded_foreground,
        "eroded_1px_foreground_retention_fraction": round_metric(
            eroded_foreground / foreground if foreground else 0.0
        ),
        "eroded_1px_component_count_8": len(eroded_sizes),
        "eroded_1px_component_sizes_desc": eroded_sizes,
        "eroded_1px_largest_component_fraction_8": round_metric(
            eroded_sizes[0] / eroded_foreground if eroded_foreground else 0.0
        ),
        "internal_gaps": internal_gaps(mask, bbox),
    }


def threshold_checks(metrics: dict[str, Any], current_p1_metrics: dict[str, Any]) -> dict[str, bool]:
    current_fill = current_p1_metrics["bbox_fill_fraction"]
    fill_ratio = metrics["bbox_fill_fraction"] / current_fill if current_fill else 0.0
    return {
        "component_count_8": metrics["component_count_8"] <= SILHOUETTE_THRESHOLDS["component_count_8_max"],
        "largest_component_fraction_8": metrics["largest_component_fraction_8"] >= SILHOUETTE_THRESHOLDS["largest_component_fraction_8_min"],
        "eroded_1px_largest_component_fraction_8": metrics["eroded_1px_largest_component_fraction_8"] >= SILHOUETTE_THRESHOLDS["eroded_1px_largest_component_fraction_8_min"],
        "eroded_1px_foreground_retention_fraction": metrics["eroded_1px_foreground_retention_fraction"] >= SILHOUETTE_THRESHOLDS["eroded_1px_foreground_retention_fraction_min"],
        "bbox_fill_fraction": metrics["bbox_fill_fraction"] >= SILHOUETTE_THRESHOLDS["bbox_fill_fraction_min"],
        "bbox_fill_ratio_vs_current_P1": fill_ratio >= SILHOUETTE_THRESHOLDS["bbox_fill_ratio_vs_current_P1_min"],
        "internal_gap_fraction": metrics["internal_gaps"]["fraction_of_bbox"] <= SILHOUETTE_THRESHOLDS["internal_gap_fraction_max"],
    }


def standing_paths() -> dict[str, dict[str, Path]]:
    return {
        "current-P1": {
            direction: P1_DIR / f"character-c_structure-pilot_{direction}_r01.png"
            for direction in DIRECTIONS
        },
        "D-minimal": {
            direction: HERE / f"character-c_p1-D-minimal_stand-{direction}_r03.png"
            for direction in DIRECTIONS
        },
        "G-connected-human": {
            direction: HERE / f"character-c_p1-G-connected-human_stand-{direction}_r04.png"
            for direction in DIRECTIONS
        },
    }


def seated_paths() -> dict[str, dict[str, Path]]:
    return {
        "current-P1": {
            "0deg": C0_DIR / "c0-research-seat_2x2-character-contact-pose-combined_0deg_r05.png",
            "90deg": C0_DIR / "c0-research-seat_2x2-character-contact-pose-combined_90deg_r05.png",
        },
        "D-minimal": {
            angle: HERE / f"character-c_p1-D-minimal_seated-c0-{angle}_r03.png"
            for angle in SEAT_ANGLES
        },
        "G-connected-human": {
            angle: HERE / f"character-c_p1-G-connected-human_seated-c0-{angle}_r04.png"
            for angle in SEAT_ANGLES
        },
    }


def seated_character_only_paths(g_validation: dict[str, Any]) -> dict[str, Path]:
    """Resolve validator-owned character-only renders without duplicating names."""
    return {
        "0deg": HERE / g_validation["render_character_only_0deg"],
        "90deg": HERE / g_validation["render_character_only_90deg"],
    }


def panel(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], title: str, color: tuple[int, int, int, int] = TEXT) -> None:
    x, y, width, height = box
    draw.rounded_rectangle((x, y, x + width, y + height), radius=16, fill=PANEL, outline=LINE, width=2)
    draw.text((x + 16, y + 12), title, font=font(22, True), fill=color)


def paste_center(canvas: Image.Image, image: Image.Image, box: tuple[int, int, int, int]) -> None:
    x, y, width, height = box
    canvas.alpha_composite(image, (x + (width - image.width) // 2, y + (height - image.height) // 2))


def format_metric(value: float) -> str:
    return f"{value:.3f}"


def draw_standing_cell(
    canvas: Image.Image,
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    path: Path,
    metrics: dict[str, Any],
    current_p1_metrics: dict[str, Any],
    checks: dict[str, bool],
) -> None:
    cell_w, cell_h = 720, 500
    draw.rounded_rectangle((x, y, x + cell_w, y + cell_h), 14, fill=PANEL_DARK, outline=LINE, width=2)
    literal = crop_alpha(source_to_literal_1x(path), pad=3)
    nearest = literal.resize((literal.width * 4, literal.height * 4), Image.Resampling.NEAREST)
    paste_center(canvas, literal, (x + 18, y + 48, 86, 380))
    paste_center(canvas, nearest, (x + 108, y + 48, 210, 390))
    draw.text((x + 28, y + 18), "literal 1x", font=font(17, True), fill=MUTED)
    draw.text((x + 138, y + 18), "same pixels · 4x nearest", font=font(17, True), fill=MUTED)

    metric_x = x + 335
    metric_y = y + 66
    fill_ratio = metrics["bbox_fill_fraction"] / current_p1_metrics["bbox_fill_fraction"]
    lines = (
        f"bbox {metrics['bbox']['width']}×{metrics['bbox']['height']} px",
        f"fill {format_metric(metrics['bbox_fill_fraction'])} · P1×{format_metric(fill_ratio)}",
        f"8-conn {metrics['component_count_8']} · largest {format_metric(metrics['largest_component_fraction_8'])}",
        f"erode1 8-conn {metrics['eroded_1px_component_count_8']}",
        f"erode1 largest {format_metric(metrics['eroded_1px_largest_component_fraction_8'])}",
        f"erode1 retained {format_metric(metrics['eroded_1px_foreground_retention_fraction'])}",
        f"gaps {metrics['internal_gaps']['component_count_4_background']} · fill {format_metric(metrics['internal_gaps']['fraction_of_bbox'])}",
    )
    for index, line in enumerate(lines):
        draw.text((metric_x, metric_y + index * 39), line, font=font(19, index in (2, 4)), fill=TEXT)
    diagnostic_pass = all(checks.values())
    draw.text(
        (metric_x, metric_y + 315),
        "raster diagnostic: meets thresholds" if diagnostic_pass else "raster diagnostic: REVIEW",
        font=font(18, True),
        fill=PASS if diagnostic_pass else WARN,
    )
    draw.text((x + 18, y + 458), path.name, font=font(14), fill=MUTED)


def draw_seated_cell(
    canvas: Image.Image,
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    path: Path,
    angle: str,
) -> dict[str, Any]:
    width, height = 490, 510
    draw.rounded_rectangle((x, y, x + width, y + height), 14, fill=PANEL_DARK, outline=LINE, width=2)
    literal = crop_alpha(source_to_literal_1x(path), pad=3)
    nearest = literal.resize((literal.width * 4, literal.height * 4), Image.Resampling.NEAREST)
    draw.text((x + 16, y + 14), f"{angle[:-3]}° · literal 1x", font=font(18, True), fill=MUTED)
    paste_center(canvas, literal, (x + 14, y + 50, 105, 405))
    paste_center(canvas, nearest, (x + 120, y + 50, 354, 405))
    draw.text((x + 16, y + 472), path.name, font=font(12), fill=MUTED)
    return alpha_metrics(source_to_literal_1x(path))


def draw_seated_character_only_cell(
    canvas: Image.Image,
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    path: Path,
    angle: str,
    metrics: dict[str, Any],
) -> None:
    width, height = 1560, 500
    draw.rounded_rectangle((x, y, x + width, y + height), 14, fill=PANEL_DARK, outline=LINE, width=2)
    literal = crop_alpha(source_to_literal_1x(path), pad=3)
    nearest = literal.resize((literal.width * 4, literal.height * 4), Image.Resampling.NEAREST)
    draw.text((x + 18, y + 15), f"seated {angle[:-3]}° · character only", font=font(20, True), fill=BLUE)
    draw.text((x + 30, y + 55), "literal 1x", font=font(17, True), fill=MUTED)
    draw.text((x + 195, y + 55), "same pixels · 4x nearest", font=font(17, True), fill=MUTED)
    paste_center(canvas, literal, (x + 20, y + 88, 125, 335))
    paste_center(canvas, nearest, (x + 165, y + 88, 390, 335))

    metric_x = x + 600
    metric_y = y + 78
    lines = (
        f"bbox {metrics['bbox']['width']}×{metrics['bbox']['height']} px · fill {format_metric(metrics['bbox_fill_fraction'])}",
        f"8-connected components {metrics['component_count_8']}",
        f"largest component {format_metric(metrics['largest_component_fraction_8'])}",
        f"1 px erosion components {metrics['eroded_1px_component_count_8']}",
        f"1 px erosion largest {format_metric(metrics['eroded_1px_largest_component_fraction_8'])}",
        f"1 px erosion retained {format_metric(metrics['eroded_1px_foreground_retention_fraction'])}",
        f"internal gaps {metrics['internal_gaps']['component_count_4_background']} · fill {format_metric(metrics['internal_gaps']['fraction_of_bbox'])}",
    )
    for index, line in enumerate(lines):
        draw.text((metric_x, metric_y + index * 40), line, font=font(19, index in (1, 3)), fill=TEXT)
    single_component = metrics["component_count_8"] == 1
    draw.text(
        (metric_x, metric_y + 308),
        "literal 1x observation: one 8-connected component" if single_component
        else f"literal 1x observation: {metrics['component_count_8']} components · REVIEW",
        font=font(19, True),
        fill=PASS if single_component else WARN,
    )
    draw.text(
        (metric_x, metric_y + 350),
        "Topology evidence only · human-form approval remains manual",
        font=font(17),
        fill=WARN,
    )
    draw.text((x + 18, y + 466), path.name, font=font(13), fill=MUTED)


def main() -> None:
    validation = json.loads(VALIDATION.read_text(encoding="utf-8"))
    validation_r03 = json.loads(VALIDATION_R03.read_text(encoding="utf-8"))
    g_validation = validation["candidates"]["G-connected-human"]
    technical_pass = bool(validation["all_candidates_technical_pass"] and g_validation["simultaneous_pass"])
    technical_result = "pass" if technical_pass else "fail"
    review_status = f"review-required-technical-{technical_result}-draft-only"
    technical_label = "PASS" if technical_pass else "FAIL"
    technical_color = PASS if technical_pass else FAIL
    semantic_continuity = g_validation.get("semantic_joint_continuity", {})
    semantic_continuity_pass = bool(semantic_continuity) and all(
        item.get("pass", False) for item in semantic_continuity.values()
    )

    stand_sources = standing_paths()
    seat_sources = seated_paths()
    g_character_only_sources = seated_character_only_paths(g_validation)
    for candidate_paths in (*stand_sources.values(), *seat_sources.values(), g_character_only_sources):
        for path in candidate_paths.values():
            if not path.is_file():
                raise FileNotFoundError(path)

    records: dict[str, Any] = {}
    for candidate, paths in stand_sources.items():
        standing: dict[str, Any] = {}
        for direction, path in paths.items():
            literal = source_to_literal_1x(path)
            metrics = alpha_metrics(literal)
            standing[direction] = {
                "source": path.name,
                "source_sha256": sha256(path),
                "literal_1x_canvas": {"width": literal.width, "height": literal.height},
                "metrics": metrics,
            }
        records[candidate] = {"standing": standing}

    for candidate in records:
        for direction in DIRECTIONS:
            entry = records[candidate]["standing"][direction]
            current_metrics = records["current-P1"]["standing"][direction]["metrics"]
            checks = threshold_checks(entry["metrics"], current_metrics)
            entry["bbox_fill_ratio_vs_current_P1"] = round_metric(
                entry["metrics"]["bbox_fill_fraction"] / current_metrics["bbox_fill_fraction"]
            )
            entry["threshold_checks"] = checks
            entry["meets_all_raster_continuity_thresholds"] = all(checks.values())

    for candidate, paths in seat_sources.items():
        records[candidate]["seated"] = {}
        for angle, path in paths.items():
            literal = source_to_literal_1x(path)
            records[candidate]["seated"][angle] = {
                "source": path.name,
                "source_sha256": sha256(path),
                "composition_alpha_metrics": alpha_metrics(literal),
                "metric_scope": "whole chair-plus-character composition; not used for character silhouette gate",
            }

    records["G-connected-human"]["seated_character_only"] = {}
    for angle, path in g_character_only_sources.items():
        literal = source_to_literal_1x(path)
        metrics = alpha_metrics(literal)
        records["G-connected-human"]["seated_character_only"][angle] = {
            "source": path.name,
            "source_sha256": sha256(path),
            "literal_1x_canvas": {"width": literal.width, "height": literal.height},
            "metrics": metrics,
            "actual_component_count_8": metrics["component_count_8"],
            "actual_eroded_1px_component_count_8": metrics["eroded_1px_component_count_8"],
            "single_component_observation": metrics["component_count_8"] == 1,
            "visual_recognition_approval": "not-automated",
        }

    for candidate in records:
        directions_pass = [
            records[candidate]["standing"][direction]["meets_all_raster_continuity_thresholds"]
            for direction in DIRECTIONS
        ]
        records[candidate]["standing_summary"] = {
            "directions_meeting_all_raster_continuity_thresholds": sum(directions_pass),
            "direction_count": len(DIRECTIONS),
            "all_directions_meet_raster_continuity_thresholds": all(directions_pass),
            "visual_recognition_approval": "not-automated",
        }

    g_actual_component_counts = {
        "standing": {
            direction: records["G-connected-human"]["standing"][direction]["metrics"]["component_count_8"]
            for direction in DIRECTIONS
        },
        "standing_eroded_1px": {
            direction: records["G-connected-human"]["standing"][direction]["metrics"]["eroded_1px_component_count_8"]
            for direction in DIRECTIONS
        },
        "seated_character_only": {
            angle: records["G-connected-human"]["seated_character_only"][angle]["metrics"]["component_count_8"]
            for angle in SEAT_ANGLES
        },
        "seated_character_only_eroded_1px": {
            angle: records["G-connected-human"]["seated_character_only"][angle]["metrics"]["eroded_1px_component_count_8"]
            for angle in SEAT_ANGLES
        },
    }

    g_vs_d: dict[str, Any] = {}
    for direction in DIRECTIONS:
        g = records["G-connected-human"]["standing"][direction]["metrics"]
        d = records["D-minimal"]["standing"][direction]["metrics"]
        g_vs_d[direction] = {
            "bbox_fill_fraction_delta": round_metric(g["bbox_fill_fraction"] - d["bbox_fill_fraction"]),
            "largest_component_fraction_8_delta": round_metric(
                g["largest_component_fraction_8"] - d["largest_component_fraction_8"]
            ),
            "eroded_1px_largest_component_fraction_8_delta": round_metric(
                g["eroded_1px_largest_component_fraction_8"]
                - d["eroded_1px_largest_component_fraction_8"]
            ),
            "component_count_8_delta": g["component_count_8"] - d["component_count_8"],
            "internal_gap_fraction_delta": round_metric(
                g["internal_gaps"]["fraction_of_bbox"] - d["internal_gaps"]["fraction_of_bbox"]
            ),
        }

    canvas = Image.new("RGBA", (W, H), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((54, 34), "Character C · G-connected-human R04 · Visual Review", font=font(42, True), fill=TEXT)
    header_status_font = font(25, True)
    header_boundary = "DRAFT ONLY · REVIEW REQUIRED · "
    draw.text(
        (54, 94),
        header_boundary,
        font=header_status_font,
        fill=WARN,
    )
    draw.text(
        (54 + round(draw.textlength(header_boundary, font=header_status_font)), 94),
        f"technical simultaneous gate {technical_label}",
        font=header_status_font,
        fill=technical_color,
    )
    draw.text(
        (54, 137),
        "Literal 1x is the complete 4x render downsampled on its original camera grid; every enlarged view uses nearest-neighbour only.",
        font=font(19),
        fill=MUTED,
    )

    draw.text((54, 188), "Standing · four root-rotation directions · 80 px-class readability", font=font(29, True), fill=TEXT)
    grid_x = 280
    for index, direction in enumerate(DIRECTIONS):
        draw.text((grid_x + index * 745 + 18, 235), direction.upper(), font=font(21, True), fill=BLUE)

    candidate_labels = {
        "current-P1": ("Current P1", "authority reference", TEXT),
        "D-minimal": ("D-minimal", "rejected visual reference", WARN),
        "G-connected-human": ("G-connected", "new draft · review required", BLUE),
    }
    row_y = 270
    for row_index, candidate in enumerate(("current-P1", "D-minimal", "G-connected-human")):
        y = row_y + row_index * 535
        label, subtitle, color = candidate_labels[candidate]
        draw.text((58, y + 35), label, font=font(24, True), fill=color)
        draw.text((58, y + 78), subtitle, font=font(17), fill=MUTED)
        for column_index, direction in enumerate(DIRECTIONS):
            entry = records[candidate]["standing"][direction]
            draw_standing_cell(
                canvas,
                draw,
                grid_x + column_index * 745,
                y,
                stand_sources[candidate][direction],
                entry["metrics"],
                records["current-P1"]["standing"][direction]["metrics"],
                entry["threshold_checks"],
            )

    seat_y = 1895
    draw.text((54, seat_y), "Seated composition · C0 2×2 · exact 0° / rigid 90°", font=font(29, True), fill=TEXT)
    draw.text(
        (54, seat_y + 42),
        "Composition metrics include chair geometry and are provenance only; standing metrics above are the silhouette diagnostics.",
        font=font(18),
        fill=MUTED,
    )
    for candidate_index, candidate in enumerate(("current-P1", "D-minimal", "G-connected-human")):
        x = 54 + candidate_index * 1080
        label, subtitle, color = candidate_labels[candidate]
        panel(draw, (x, seat_y + 78, 1030, 600), f"{label} · {subtitle}", color)
        for angle_index, angle in enumerate(SEAT_ANGLES):
            draw_seated_cell(
                canvas,
                draw,
                x + 15 + angle_index * 500,
                seat_y + 135,
                seat_sources[candidate][angle],
                angle,
            )

    character_only_y = 2625
    draw.text(
        (54, character_only_y),
        "G seated character-only silhouette · exact 0° / rigid 90°",
        font=font(29, True),
        fill=TEXT,
    )
    draw.text(
        (54, character_only_y + 42),
        "Furniture is hidden here so literal-1x component and erosion metrics measure the character alpha only.",
        font=font(18),
        fill=MUTED,
    )
    for angle_index, angle in enumerate(SEAT_ANGLES):
        entry = records["G-connected-human"]["seated_character_only"][angle]
        draw_seated_character_only_cell(
            canvas,
            draw,
            54 + angle_index * 1605,
            character_only_y + 80,
            g_character_only_sources[angle],
            angle,
            entry["metrics"],
        )

    footer_y = 3245
    draw.rounded_rectangle((54, footer_y, W - 54, H - 54), 18, fill=PANEL, outline=LINE, width=2)
    draw.text((78, footer_y + 22), "Decision boundary", font=font(26, True), fill=FAIL)
    draw.text(
        (78, footer_y + 67),
        "No P1 / P2 / catalog / runtime promotion. Raster continuity is diagnostic; user visual recognition is still required.",
        font=font(20),
        fill=TEXT,
    )
    draw.text(
        (78, footer_y + 107),
        f"G technical: collisions 0°/90° = {g_validation['chair_collision_0deg']['object_pair_count']} / {g_validation['chair_collision_canonical_90deg']['object_pair_count']} object pairs",
        font=font(19),
        fill=PASS,
    )
    draw.text(
        (78, footer_y + 143),
        f"reach = {'PASS' if g_validation['hands_reach']['pass'] else 'FAIL'} · exact rigid = {'PASS' if g_validation['exact_rigid_invariance']['pass'] else 'FAIL'} · unit scale = {'PASS' if g_validation['unit_scale']['pass'] else 'FAIL'} · semantic continuity = {'PASS' if semantic_continuity_pass else 'FAIL'} · simultaneous = {'PASS' if g_validation['simultaneous_pass'] else 'FAIL'}",
        font=font(19, True),
        fill=technical_color,
    )
    draw.text(
        (78, footer_y + 189),
        "Raster diagnostics: 8-connected 1; largest ≥ .99; eroded largest ≥ .65; eroded retention ≥ .80; bbox fill ≥ .16 and ≥ .90× current P1; gaps ≤ .08.",
        font=font(18),
        fill=MUTED,
    )
    draw.text(
        (78, footer_y + 229),
        "Even when all raster thresholds are met, the result remains REVIEW REQUIRED because these measurements cannot establish a human-readable form.",
        font=font(18, True),
        fill=WARN,
    )
    draw.text(
        (78, footer_y + 286),
        f"STATUS · review_required / technical_{technical_result} / draft_only",
        font=font(28, True),
        fill=WARN,
    )

    canvas.convert("RGB").save(OUTPUT, format="PNG", optimize=False)

    result = {
        "schema_version": 1,
        "asset_id": "pilot/character-c-p1-G-connected-human-visual-review-r04",
        "status": review_status,
        "approval_boundary": {
            "candidate": "draft-unapproved",
            "current_P1": "preserved as comparison authority",
            "promotion": "no P1/P2/catalog/runtime promotion performed",
            "human_visual_decision": "required; raster metrics are diagnostic only",
        },
        "sheet": OUTPUT.name,
        "sheet_sha256": sha256(OUTPUT),
        "validation": VALIDATION.name,
        "validation_sha256": sha256(VALIDATION),
        "comparison_validation": VALIDATION_R03.name,
        "comparison_validation_sha256": sha256(VALIDATION_R03),
        "render_scale_contract": {
            "source": "4x Blender render",
            "literal_1x": "full source canvas downsampled exactly 4:1 with LANCZOS before alpha crop",
            "enlarged_review": "literal 1x pixels enlarged exactly 4:1 with nearest-neighbour",
            "source_scale": SOURCE_RENDER_SCALE,
        },
        "alpha_metric_contract": {
            "alpha_threshold_0_to_255": ALPHA_THRESHOLD,
            "bbox_fill": "foreground pixels divided by tight thresholded-alpha bbox area",
            "component_connectivity": 8,
            "erosion": "one pixel; all 3x3 neighbours must be foreground",
            "internal_gaps": "4-connected background islands inside the tight alpha bbox",
            "round_digits": METRIC_ROUND_DIGITS,
        },
        "raster_continuity_thresholds": SILHOUETTE_THRESHOLDS,
        "technical_gate": {
            "validation_status": validation["status"],
            "chair_collision_object_pairs_0deg": g_validation["chair_collision_0deg"]["object_pair_count"],
            "chair_collision_object_pairs_90deg": g_validation["chair_collision_canonical_90deg"]["object_pair_count"],
            "hands_reach_pass": g_validation["hands_reach"]["pass"],
            "exact_rigid_invariance_pass": g_validation["exact_rigid_invariance"]["pass"],
            "unit_scale_pass": g_validation["unit_scale"]["pass"],
            "semantic_joint_continuity": {
                "standing_pass": semantic_continuity.get("standing", {}).get("pass", False),
                "seated_0deg_pass": semantic_continuity.get("seated_0deg", {}).get("pass", False),
                "seated_exact_rigid_90deg_pass": semantic_continuity.get("seated_exact_rigid_90deg", {}).get("pass", False),
                "all_pass": semantic_continuity_pass,
            },
            "simultaneous_pass": g_validation["simultaneous_pass"],
            "all_candidates_technical_pass": validation["all_candidates_technical_pass"],
        },
        "candidates": records,
        "G_connected_human_actual_literal_1x_component_counts": g_actual_component_counts,
        "G_connected_human_delta_vs_D_minimal": g_vs_d,
        "review_conclusion": {
            "automated_visual_pass": False,
            "reason": "human-form recognition cannot be established by raster topology metrics",
            "decision": "review_required",
            "technical_result": technical_result,
            "authority_result": "draft_only",
        },
        "reference_r03_status": validation_r03["status"],
    }
    OUTPUT_JSON.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"REVIEW_SHEET={OUTPUT}")
    print(f"REVIEW_JSON={OUTPUT_JSON}")
    print(f"REVIEW_STATUS={result['status']}")
    print(f"REVIEW_SHEET_SHA256={result['sheet_sha256']}")


if __name__ == "__main__":
    main()
