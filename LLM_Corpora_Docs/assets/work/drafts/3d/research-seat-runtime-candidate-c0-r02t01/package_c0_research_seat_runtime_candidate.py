from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
from typing import Any, Iterable

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from c0_research_seat_runtime_spec import (
    ALPHA_POLICY,
    ASSET_AXIS_MAPPING,
    AUTHORITY,
    CANDIDATE,
    COMMON_CROP,
    ORIENTATIONS,
    OUTPUTS,
    PLACEMENT_AUTHORITY,
    RIGID_TRANSFORM,
    SHADOW_DERIVATION,
    VISUAL_APPROVAL,
)


HERE = Path(__file__).resolve().parent
SOURCE_SCENE_MANIFEST = (
    HERE.parent / "research-seat-pilot" / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.scene-manifest.json"
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def save_rgba(path: Path, pixels: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    normalized = np.asarray(pixels, dtype=np.uint8).copy()
    normalized[normalized[:, :, 3] == 0, :3] = 0
    Image.fromarray(normalized, mode="RGBA").save(path, format="PNG", compress_level=9, optimize=False)


def premultiplied_downsample(source: np.ndarray, factor: int) -> np.ndarray:
    height, width, channels = source.shape
    if channels != 4 or width % factor or height % factor:
        raise ValueError("RGBA dimensions must be divisible by factor")
    values = source.astype(np.float64)
    alpha = values[:, :, 3:4] / 255.0
    premultiplied = values[:, :, :3] * alpha
    target_height, target_width = height // factor, width // factor
    alpha_blocks = alpha.reshape(target_height, factor, target_width, factor, 1)
    color_blocks = premultiplied.reshape(target_height, factor, target_width, factor, 3)
    output_alpha = alpha_blocks.mean(axis=(1, 3))
    output_premultiplied = color_blocks.mean(axis=(1, 3))
    output_rgb = np.divide(
        output_premultiplied,
        output_alpha,
        out=np.zeros_like(output_premultiplied),
        where=output_alpha > 0.0,
    )
    output = np.clip(np.rint(np.concatenate((output_rgb, output_alpha * 255.0), axis=2)), 0, 255).astype(np.uint8)
    output[output[:, :, 3] == 0, :3] = 0
    return output


def convex_hull(points: Iterable[tuple[float, float]]) -> list[list[float]]:
    unique = sorted(set(points))
    if len(unique) <= 1:
        return [[x, y] for x, y in unique]

    def cross(origin: tuple[float, float], first: tuple[float, float], second: tuple[float, float]) -> float:
        return (first[0] - origin[0]) * (second[1] - origin[1]) - (first[1] - origin[1]) * (second[0] - origin[0])

    lower: list[tuple[float, float]] = []
    for point in unique:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    upper: list[tuple[float, float]] = []
    for point in reversed(unique):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    return [[x, y] for x, y in lower[:-1] + upper[:-1]]


def alpha_geometry(rgba: np.ndarray) -> dict[str, Any]:
    alpha = rgba[:, :, 3]
    visible_y, visible_x = np.nonzero(alpha >= ALPHA_POLICY["visible_threshold"])
    opaque_y, opaque_x = np.nonzero(alpha >= ALPHA_POLICY["opaque_threshold"])
    if not len(opaque_x) or not len(visible_x):
        raise ValueError("Body render has no visible opaque geometry")

    def bounds(xs: np.ndarray, ys: np.ndarray) -> dict[str, int]:
        minimum_x, maximum_x = int(xs.min()), int(xs.max())
        minimum_y, maximum_y = int(ys.min()), int(ys.max())
        return {
            "x": minimum_x,
            "y": minimum_y,
            "width": maximum_x - minimum_x + 1,
            "height": maximum_y - minimum_y + 1,
        }

    hull = convex_hull((float(x) + 0.5, float(y) + 0.5) for x, y in zip(opaque_x, opaque_y))
    return {
        "visible_bounds": bounds(visible_x, visible_y),
        "opaque_bounds": bounds(opaque_x, opaque_y),
        "hit_polygon_pixels": hull,
        "visible_pixel_count": int(len(visible_x)),
        "opaque_pixel_count": int(len(opaque_x)),
        "semi_transparent_pixel_count": int(np.count_nonzero((alpha > 0) & (alpha < 255))),
        "alpha_policy": ALPHA_POLICY,
    }


def derive_contact_shadow(rgba: np.ndarray) -> dict[str, Any]:
    alpha = rgba[:, :, 3]
    ys, xs = np.nonzero(alpha >= ALPHA_POLICY["opaque_threshold"])
    minimum_y, maximum_y = int(ys.min()), int(ys.max())
    lower_quartile_start = minimum_y + math.floor((maximum_y - minimum_y) * 0.75)
    selected_x = xs[ys >= lower_quartile_start]
    minimum_x, maximum_x = int(selected_x.min()), int(selected_x.max())
    radius_x = (maximum_x - minimum_x + 1) / 2.0
    center_x = (minimum_x + maximum_x + 1) / 2.0 + SHADOW_DERIVATION["offset_pixels_1x"][0]
    center_y = maximum_y + SHADOW_DERIVATION["offset_pixels_1x"][1]
    return {
        "enabled": True,
        "render_layer": SHADOW_DERIVATION["render_layer"],
        "shape": "ellipse",
        "center_pixels_1x": [round(center_x, 6), round(float(center_y), 6)],
        "radius_pixels_1x": [round(radius_x, 6), SHADOW_DERIVATION["soft_radius_pixels_1x"]],
        "alpha": SHADOW_DERIVATION["alpha"],
        "offset_pixels_1x": SHADOW_DERIVATION["offset_pixels_1x"],
        "soft_radius_pixels_1x": SHADOW_DERIVATION["soft_radius_pixels_1x"],
        "source_opaque_lower_quartile": {
            "y_start": lower_quartile_start,
            "lowest_y": maximum_y,
            "x_min": minimum_x,
            "x_max": maximum_x,
        },
        "derivation": SHADOW_DERIVATION["ellipse_source"],
        "baked_into_body_png": False,
    }


def runtime_footprint_polygon(origin: list[float], footprint: list[int]) -> list[list[float]]:
    """Match the approved 64x32 runtime footprint polygon around tile centers."""

    origin_x, origin_y = origin
    width, height = footprint
    half_width, half_height = 32.0, 16.0
    along_x = [origin_x + (width - 1) * 32.0, origin_y + (width - 1) * 16.0]
    opposite = [
        along_x[0] - (height - 1) * 32.0,
        along_x[1] + (height - 1) * 16.0,
    ]
    along_y = [origin_x - (height - 1) * 32.0, origin_y + (height - 1) * 16.0]
    return [
        [origin_x, origin_y - half_height],
        [along_x[0] + half_width, along_x[1]],
        [opposite[0], opposite[1] + half_height],
        [along_y[0] - half_width, along_y[1]],
    ]


def matrix_multiply(left: list[list[float]], right_flat: list[float]) -> list[float]:
    right = [right_flat[index : index + 4] for index in range(0, 16, 4)]
    return [
        sum(left[row][inner] * right[inner][column] for inner in range(4))
        for row in range(4)
        for column in range(4)
    ]


def vectors_close(left: list[float], right: list[float], tolerance: float = 1e-5) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def zero_alpha_rgb_count(rgba: np.ndarray) -> int:
    mask = rgba[:, :, 3] == 0
    return int(np.count_nonzero(np.any(rgba[:, :, :3] != 0, axis=2) & mask))


def checker(width: int, height: int, cell: int = 16) -> Image.Image:
    image = Image.new("RGB", (width, height), (35, 42, 52))
    draw = ImageDraw.Draw(image)
    for y in range(0, height, cell):
        for x in range(0, width, cell):
            color = (56, 65, 76) if (x // cell + y // cell) % 2 == 0 else (29, 35, 43)
            draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=color)
    return image


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [Path("C:/Windows/Fonts/segoeui.ttf"), Path("C:/Windows/Fonts/arial.ttf")]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def paste_rgba(background: Image.Image, body: Path, position: tuple[int, int], scale: int = 1) -> None:
    image = Image.open(body).convert("RGBA")
    if scale != 1:
        image = image.resize((image.width * scale, image.height * scale), Image.Resampling.NEAREST)
    background.paste(image, position, image)


def create_review_sheets(metadata: dict[str, dict[str, Any]]) -> None:
    OUTPUTS["review_structure"].parent.mkdir(parents=True, exist_ok=True)
    title_font, label_font, small_font = font(28), font(19), font(14)

    structure = checker(2100, 980, 32)
    draw = ImageDraw.Draw(structure)
    draw.text((40, 28), "C0 RESEARCH-SEAT | R02T01 FOOTPRINT-ORIGIN FIX | 4X", font=title_font, fill=(233, 240, 247))
    paste_rgba(structure, OUTPUTS["master_o000"], (20, 100))
    paste_rgba(structure, OUTPUTS["master_o090"], (1056, 100))
    draw.text((440, 86), "o000 | 2x2 | chair shift 0.614 BU", font=label_font, fill=(94, 215, 232))
    draw.text((1470, 86), "o090 | 2x2 | same rigid pair", font=label_font, fill=(94, 215, 232))
    structure.save(OUTPUTS["review_structure"], compress_level=9)

    actual = checker(600, 270, 8)
    draw = ImageDraw.Draw(actual)
    draw.text((18, 12), "ACTUAL 1X (NATIVE PIXELS)", font=label_font, fill=(235, 241, 247))
    paste_rgba(actual, OUTPUTS["png_1x_o000"], (18, 52))
    paste_rgba(actual, OUTPUTS["png_1x_o090"], (318, 52))
    draw.text((18, 242), "o000 256x205", font=small_font, fill=(94, 215, 232))
    draw.text((318, 242), "o090 256x205", font=small_font, fill=(94, 215, 232))
    actual.save(OUTPUTS["review_1x"], compress_level=9)

    overlay = checker(1160, 560, 16)
    draw = ImageDraw.Draw(overlay)
    draw.text((20, 14), "R02T01 | ORIGIN / DEPTH / 2X2 FOOTPRINT / ENGINE-SHADOW (1X SHOWN AT 2X)", font=label_font, fill=(235, 241, 247))
    for index, orientation in enumerate(("o000", "o090")):
        base_x, base_y = 20 + index * 570, 70
        image_path = OUTPUTS[f"png_1x_{orientation}"]
        paste_rgba(overlay, image_path, (base_x, base_y), scale=2)
        data = metadata[orientation]
        origin = data["pixel_authoritative_origin"]["1x_pixels"]
        corners = data["runtime_footprint_polygon_1x"]
        points = [(base_x + round(x * 2), base_y + round(y * 2)) for x, y in corners]
        draw.line(points + [points[0]], fill=(80, 231, 187), width=3)
        ox, oy = base_x + round(origin[0] * 2), base_y + round(origin[1] * 2)
        draw.line((ox - 9, oy, ox + 9, oy), fill=(255, 202, 78), width=3)
        draw.line((ox, oy - 9, ox, oy + 9), fill=(255, 202, 78), width=3)
        depth = data["depth_ordering"]["anchor"]["1x_pixels"]
        dx, dy = base_x + round(depth[0] * 2), base_y + round(depth[1] * 2)
        draw.ellipse((dx - 7, dy - 7, dx + 7, dy + 7), outline=(255, 95, 124), width=3)
        shadow = data["engine_contact_shadow"]
        sx, sy = shadow["center_pixels_1x"]
        rx, ry = shadow["radius_pixels_1x"]
        draw.ellipse(
            (base_x + round((sx - rx) * 2), base_y + round((sy - ry) * 2), base_x + round((sx + rx) * 2), base_y + round((sy + ry) * 2)),
            outline=(125, 166, 255),
            width=3,
        )
        draw.text((base_x, 490), f"{orientation} | green=runtime 2x2 | ground supports must be inside", font=small_font, fill=(228, 235, 242))
    overlay.save(OUTPUTS["review_overlay"], compress_level=9)

    comparison = checker(1160, 520, 16)
    draw = ImageDraw.Draw(comparison)
    draw.text((20, 14), "C0 RUNTIME CANDIDATE | o000 / o090 | SAME 256x205 MASTER CROP", font=label_font, fill=(235, 241, 247))
    for index, orientation in enumerate(("o000", "o090")):
        x = 20 + index * 570
        paste_rgba(comparison, OUTPUTS[f"png_1x_{orientation}"], (x, 68), scale=2)
        bounds = metadata[orientation]["alpha_geometry"]["opaque_bounds"]
        origin = metadata[orientation]["pixel_authoritative_origin"]["1x_pixels"]
        draw.text((x, 480), f"{orientation} bounds={bounds['x']},{bounds['y']} {bounds['width']}x{bounds['height']} origin={origin[0]:.3f},{origin[1]:.3f}", font=small_font, fill=(94, 215, 232))
    comparison.save(OUTPUTS["review_comparison"], compress_level=9)


def build_metadata(scene_manifest: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    script_hash = sha256(Path(__file__))
    spec_hash = sha256(HERE / "c0_research_seat_runtime_spec.py")
    for orientation in ("o000", "o090"):
        master_path = OUTPUTS[f"master_{orientation}"]
        master = load_rgba(master_path)
        two_x = premultiplied_downsample(master, 2)
        one_x = premultiplied_downsample(master, 4)
        two_x_path = OUTPUTS[f"png_2x_{orientation}"]
        one_x_path = OUTPUTS[f"png_1x_{orientation}"]
        save_rgba(two_x_path, two_x)
        save_rgba(one_x_path, one_x)
        measurements = scene_manifest["orientations"][orientation]["measurements"]
        data = {
            "schema_version": 1,
            **CANDIDATE,
            "orientation": orientation,
            "logical_footprint": ORIENTATIONS[orientation]["logical_footprint"],
            "canvas_pixels": {"1x": COMMON_CROP["outputs"]["1x"], "2x": COMMON_CROP["outputs"]["2x"], "master_4x": COMMON_CROP["master_pixels"]},
            "pixel_authoritative_origin": measurements["pixel_authoritative_origin"],
            "pixel_origin_derivation": {
                "source_world_point": measurements["pixel_authoritative_origin"]["world"],
                "rule": "far-tile-center-after-source-to-runtime-planar-axis-swap-and-reversal",
                "runtime_grid_coordinate": [0.0, 0.0],
                "model_plan_bounds_world": PLACEMENT_AUTHORITY["model_plan_bounds_world"],
            },
            "runtime_footprint_polygon_1x": runtime_footprint_polygon(
                measurements["pixel_authoritative_origin"]["1x_pixels"],
                ORIENTATIONS[orientation]["logical_footprint"],
            ),
            "ground_contact": measurements["ground_contact"],
            "alpha_geometry": alpha_geometry(one_x),
            "depth_ordering": measurements["depth_ordering"],
            "engine_contact_shadow": derive_contact_shadow(one_x),
            "asset_axis_mapping": ASSET_AXIS_MAPPING,
            "render_contract": {
                "camera": scene_manifest["camera"],
                "color_management": "AgX - Medium High Contrast",
                "light_rig": "common-rig-r1 / three-area-light",
                "alpha": "straight-RGBA-with-zero-RGB-at-zero-alpha",
                "downsample": COMMON_CROP["downsample"],
                "floor_geometry": False,
                "baked_floor_shadow": False,
                "same_master_crop_for_orientations": True,
                "direction_specific_crop_scale_or_offset": False,
            },
            "scoped_visual_approval": {
                "path": str(VISUAL_APPROVAL["path"]),
                "sha256": VISUAL_APPROVAL["sha256"],
                "kind": VISUAL_APPROVAL["kind"],
                "status": VISUAL_APPROVAL["status"],
                "package_contract_accepted": VISUAL_APPROVAL["package_contract_accepted"],
                "production_authority": VISUAL_APPROVAL["production_authority"],
            },
            "provenance": {
                "source_4b_blend": {"path": str(AUTHORITY["gate_4b_source_0"]), "sha256": sha256(AUTHORITY["gate_4b_source_0"])},
                "approved_C0_placement": {"path": str(AUTHORITY["c0_placement_approval"]), "sha256": sha256(AUTHORITY["c0_placement_approval"])},
                "approved_C0_placement_source": {"path": str(AUTHORITY["c0_placement_source_0"]), "sha256": sha256(AUTHORITY["c0_placement_source_0"])},
                "candidate_blend": scene_manifest["orientations"][orientation]["blend"],
                "lookdev_R2_blend": {"path": str(AUTHORITY["lookdev_blend"]), "sha256": sha256(AUTHORITY["lookdev_blend"])},
                "lookdev_R2_data": {"path": str(AUTHORITY["lookdev_data"]), "sha256": sha256(AUTHORITY["lookdev_data"])},
                "master_4x": {"path": str(master_path), "sha256": sha256(master_path)},
                "png_2x": {"path": str(two_x_path), "sha256": sha256(two_x_path)},
                "png_1x": {"path": str(one_x_path), "sha256": sha256(one_x_path)},
                "downsample_script": {"path": str(Path(__file__)), "sha256": script_hash},
                "candidate_spec": {"path": str(HERE / "c0_research_seat_runtime_spec.py"), "sha256": spec_hash},
            },
            "approval_boundary": "scoped-visual-approved-runtime-package-acceptance-pending",
            "runtime_registered": False,
            "production_approved": False,
        }
        result[orientation] = data
        OUTPUTS[f"metadata_{orientation}"].write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return result


def main() -> None:
    scene_manifest = json.loads(OUTPUTS["scene_manifest"].read_text(encoding="utf-8"))
    metadata = build_metadata(scene_manifest)
    create_review_sheets(metadata)

    files = {}
    for key in (
        "blend_o000", "blend_o090", "master_o000", "master_o090", "png_2x_o000", "png_2x_o090",
        "png_1x_o000", "png_1x_o090", "metadata_o000", "metadata_o090", "scene_manifest",
        "review_structure", "review_1x", "review_overlay", "review_comparison",
    ):
        path = OUTPUTS[key]
        files[key] = {"path": str(path), "sha256": sha256(path)}

    manifest = {
        "schema_version": 1,
        **CANDIDATE,
        "orientations": ["o000", "o090"],
        "logical_footprints": {key: value["logical_footprint"] for key, value in ORIENTATIONS.items()},
        "common_master_crop": COMMON_CROP,
        "asset_axis_mapping": ASSET_AXIS_MAPPING,
        "rigid_transform": RIGID_TRANSFORM,
        "scoped_visual_approval": {
            "path": str(VISUAL_APPROVAL["path"]),
            "sha256": VISUAL_APPROVAL["sha256"],
            "kind": VISUAL_APPROVAL["kind"],
            "status": VISUAL_APPROVAL["status"],
            "package_contract_accepted": VISUAL_APPROVAL["package_contract_accepted"],
            "production_authority": VISUAL_APPROVAL["production_authority"],
        },
        "supersedes": {
            "candidate_key": "furniture/research-seat.c0-r02-r2",
            "manifest_path": str(OUTPUTS["package_manifest"].parent.with_name("c0-r02") / "manifest.json"),
            "status": "superseded-by-targeted-origin-footprint-overlay-fix",
            "reason": "r02 projected model-space [0,0] as the runtime tile origin, placing the runtime-Y-down footprint below the unchanged source-camera raster",
        },
        "history_only_precanonical": {
            "candidate_key": "furniture/research-seat.c0-r01-r2",
            "manifest_path": str(OUTPUTS["package_manifest"].parent.with_name("c0-r01") / "manifest.json"),
            "status": "superseded-pre-canonical-attempt-not-for-approval",
        },
        "files": files,
        "reproduction_scripts": {
            name: {"path": str(HERE / name), "sha256": sha256(HERE / name)}
            for name in (
                "c0_research_seat_runtime_spec.py",
                "build_c0_research_seat_runtime_candidate.py",
                "package_c0_research_seat_runtime_candidate.py",
                "validate_c0_research_seat_runtime_candidate.py",
                "test_c0_research_seat_runtime_spec.py",
            )
        },
        "metadata_sha256": {
            orientation: files[f"metadata_{orientation}"]["sha256"] for orientation in ("o000", "o090")
        },
        "not_registered_paths": ["catalog/assets.yaml", "src/runtime", "BootScene", "InitialGameContent", "SaveData"],
        "approval_boundary": "visual-approved-package-contract-and-production-promotion-not-approved",
    }
    OUTPUTS["package_manifest"].write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"C0_PACKAGE_MANIFEST={OUTPUTS['package_manifest']}")
    print(f"C0_REVIEW_COMPARISON={OUTPUTS['review_comparison']}")


if __name__ == "__main__":
    main()
