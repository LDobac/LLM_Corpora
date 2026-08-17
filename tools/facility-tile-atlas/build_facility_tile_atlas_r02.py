"""Build Facility Tile Atlas R02 without mutating the accepted R01 package.

R02 reuses the deterministic R01 Blender render setup while applying the
hybrid ownership contract: rear frames remain connected beneath the floor
pass, and front frames are alpha-disjoint from every accepted floor layout.
"""

from __future__ import annotations

import importlib.util
import json
from array import array
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R01_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r01.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r02"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r02"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r02.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r02.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r02.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r02.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r02"

FLOOR_FRAMES = ("floor-a", "floor-b", "floor-cable")
REAR_FRAMES = (
    "rear-wall-x",
    "rear-wall-y",
    "rear-corner",
)
FRONT_FRAMES = (
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
BOUNDARY_FRAMES = REAR_FRAMES + FRONT_FRAMES
SURFACE_OWNERSHIP = {
    "floor": "exclusive-composited",
    "rear": {
        "strategy": "under-floor-composite",
        "frames": list(REAR_FRAMES),
    },
    "front": {
        "strategy": "alpha-disjoint-world-depth",
        "frames": list(FRONT_FRAMES),
    },
}
REAR_BOUNDARY_CENTER = -0.56
REAR_BOUNDARY_THICKNESS = 0.12
REAR_DETAIL_CENTER = -0.515
REAR_POST_CENTER = -0.53
FRONT_BOUNDARY_CENTER = 0.58
FRONT_BOUNDARY_THICKNESS = 0.14
FRONT_TANGENT_LENGTH = 1.08
FRONT_BODY_CENTER_Z = -0.16
FRONT_BODY_HEIGHT = 0.18
FRONT_CAP_CENTER = 0.62
FRONT_CAP_CENTER_Z = -0.06
FRONT_CAP_HEIGHT = 0.06
FLOOR_SURFACE_MASK_OUTSET_PIXELS_1X = 1.0
OPAQUE_CORE_ALPHA = 0.95
MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X = 128
MIN_BOUNDARY_BBOX_WIDTH_1X = 16
MIN_BOUNDARY_BBOX_HEIGHT_1X = 6
RECTANGULAR_LAYOUTS = (
    ("home", 6, 5),
    ("starter-office", 10, 8),
    ("expansion-office", 14, 10),
    ("data-center", 16, 12),
    ("ocean-facility", 20, 14),
    ("space-facility", 24, 16),
)
SPARSE_LAYOUTS = (
    ((0, 0),),
    ((0, 0), (0, 1)),
    ((0, 0), (1, 0)),
    ((0, 0), (1, 0), (0, 1)),
)
MAX_FRONT_MASK_REMOVAL_RATIO = 0.05


def load_r01_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r01_base", R01_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R01 facility builder: {R01_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r01 = load_r01_builder()
ORIGINAL_PACK_ATLAS = r01.pack_atlas
MASK_METRICS: dict[str, dict[str, dict[str, int]]] = {}
OWNERSHIP_METRICS: dict[str, dict[str, int]] = {}


def add_rear_wall_x_r02(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall: bpy.types.Material,
    accent: bpy.types.Material,
) -> None:
    r01.logical_box(collection, f"{prefix}_Wall_X", (REAR_BOUNDARY_CENTER, 0, 0.81), (REAR_BOUNDARY_THICKNESS, 1, 1.62), wall, 0.018)
    r01.logical_box(collection, f"{prefix}_Wall_X_Inner_Rail", (REAR_DETAIL_CENTER, 0, 1.18), (0.025, 0.78, 0.12), accent, 0.006)
    r01.logical_box(collection, f"{prefix}_Wall_X_Glass", (REAR_DETAIL_CENTER, 0, 0.76), (0.02, 0.48, 0.34), palette["glass"], 0.006)
    for index, y in enumerate((-0.46, 0.46)):
        r01.logical_box(collection, f"{prefix}_Wall_X_Post_{index}", (REAR_POST_CENTER, y, 0.81), (0.06, 0.07, 1.68), palette["steel"], 0.008)


def add_rear_wall_y_r02(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall: bpy.types.Material,
    accent: bpy.types.Material,
) -> None:
    r01.logical_box(collection, f"{prefix}_Wall_Y", (0, REAR_BOUNDARY_CENTER, 0.81), (1, REAR_BOUNDARY_THICKNESS, 1.62), wall, 0.018)
    r01.logical_box(collection, f"{prefix}_Wall_Y_Inner_Rail", (0, REAR_DETAIL_CENTER, 1.18), (0.78, 0.025, 0.12), accent, 0.006)
    r01.logical_box(collection, f"{prefix}_Wall_Y_Glass", (0, REAR_DETAIL_CENTER, 0.76), (0.48, 0.02, 0.34), palette["glass"], 0.006)
    for index, x in enumerate((-0.46, 0.46)):
        r01.logical_box(collection, f"{prefix}_Wall_Y_Post_{index}", (x, REAR_POST_CENTER, 0.81), (0.07, 0.06, 1.68), palette["steel"], 0.008)


def add_front_plinth_x_r02(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    accent: bpy.types.Material,
) -> None:
    role = r01.EXPOSED_BASE_MATERIAL_ROLE
    r01.logical_box(
        collection,
        f"{prefix}_Front_X",
        (FRONT_BOUNDARY_CENTER, 0, FRONT_BODY_CENTER_Z),
        (FRONT_BOUNDARY_THICKNESS, FRONT_TANGENT_LENGTH, FRONT_BODY_HEIGHT),
        palette[role["paletteKey"]],
        0.012,
        role["id"],
        "front-plinth-body",
    )
    r01.logical_box(
        collection,
        f"{prefix}_Front_X_Cap",
        (FRONT_CAP_CENTER, 0, FRONT_CAP_CENTER_Z),
        (0.05, FRONT_TANGENT_LENGTH, FRONT_CAP_HEIGHT),
        accent,
        0.006,
    )


def add_front_plinth_y_r02(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    accent: bpy.types.Material,
) -> None:
    role = r01.EXPOSED_BASE_MATERIAL_ROLE
    r01.logical_box(
        collection,
        f"{prefix}_Front_Y",
        (0, FRONT_BOUNDARY_CENTER, FRONT_BODY_CENTER_Z),
        (FRONT_TANGENT_LENGTH, FRONT_BOUNDARY_THICKNESS, FRONT_BODY_HEIGHT),
        palette[role["paletteKey"]],
        0.012,
        role["id"],
        "front-plinth-body",
    )
    r01.logical_box(
        collection,
        f"{prefix}_Front_Y_Cap",
        (0, FRONT_CAP_CENTER, FRONT_CAP_CENTER_Z),
        (FRONT_TANGENT_LENGTH, 0.05, FRONT_CAP_HEIGHT),
        accent,
        0.006,
    )


def build_module_r02(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    collection = r01.vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if frame_name == "floor-a":
        r01.add_floor(collection, prefix, palette, floor_material, accent, "a")
    elif frame_name == "floor-b":
        r01.add_floor(collection, prefix, palette, floor_material, accent, "b")
    elif frame_name == "floor-cable":
        r01.add_floor(collection, prefix, palette, floor_material, accent, "cable")
    elif frame_name == "rear-wall-x":
        add_rear_wall_x_r02(collection, prefix, palette, wall_material, accent)
    elif frame_name == "rear-wall-y":
        add_rear_wall_y_r02(collection, prefix, palette, wall_material, accent)
    elif frame_name == "rear-corner":
        add_rear_wall_x_r02(collection, prefix, palette, wall_material, accent)
        add_rear_wall_y_r02(collection, prefix, palette, wall_material, accent)
        r01.logical_box(collection, f"{prefix}_Corner_Post", (REAR_POST_CENTER, REAR_POST_CENTER, 0.84), (0.16, 0.16, 1.74), palette["aluminum"], 0.018)
    elif frame_name == "front-plinth-x":
        add_front_plinth_x_r02(collection, prefix, palette, accent)
    elif frame_name == "front-plinth-y":
        add_front_plinth_y_r02(collection, prefix, palette, accent)
    elif frame_name == "front-corner":
        add_front_plinth_x_r02(collection, prefix, palette, accent)
        add_front_plinth_y_r02(collection, prefix, palette, accent)
        r01.logical_box(
            collection,
            f"{prefix}_Corner_Cap",
            (FRONT_BOUNDARY_CENTER, FRONT_BOUNDARY_CENTER, FRONT_BODY_CENTER_Z),
            (0.18, 0.18, FRONT_BODY_HEIGHT),
            accent,
            0.014,
        )
    else:
        raise RuntimeError(f"Unknown facility atlas frame: {frame_name}")
    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
    return collection


def tile_key(tile: tuple[int, int]) -> str:
    return f"{tile[0]},{tile[1]}"


def create_layout(tiles: tuple[tuple[int, int], ...]) -> tuple[tuple[tuple[int, int], str], ...]:
    occupied = {tile_key(tile) for tile in tiles}
    boundaries: list[tuple[tuple[int, int], str]] = []
    for x, y in sorted(tiles, key=lambda tile: (tile[1], tile[0])):
        rear_x = tile_key((x - 1, y)) not in occupied
        rear_y = tile_key((x, y - 1)) not in occupied
        if rear_x and rear_y:
            boundaries.append(((x, y), "rear-corner"))
        else:
            if rear_y:
                boundaries.append(((x, y), "rear-wall-y"))
            if rear_x:
                boundaries.append(((x, y), "rear-wall-x"))
        front_x = tile_key((x + 1, y)) not in occupied
        front_y = tile_key((x, y + 1)) not in occupied
        if front_x and front_y:
            boundaries.append(((x, y), "front-corner"))
        else:
            if front_x:
                boundaries.append(((x, y), "front-plinth-x"))
            if front_y:
                boundaries.append(((x, y), "front-plinth-y"))
    return tuple(boundaries)


def floor_offsets_by_front_frame(
    layouts: tuple[tuple[tuple[int, int], ...], ...],
) -> dict[str, tuple[tuple[int, int], ...]]:
    """Collect every protected floor offset possible for a front instance."""

    offsets: dict[str, set[tuple[int, int]]] = {frame: set() for frame in FRONT_FRAMES}
    for tiles in layouts:
        for (front_x, front_y), frame in create_layout(tiles):
            if frame not in offsets:
                continue
            offsets[frame].update(
                (floor_x - front_x, floor_y - front_y)
                for floor_x, floor_y in tiles
            )
    missing = [frame for frame, values in offsets.items() if not values or (0, 0) not in values]
    if missing:
        raise RuntimeError(f"Front fixtures do not cover same-origin ownership for: {missing}")
    return {frame: tuple(sorted(values)) for frame, values in offsets.items()}


FLOOR_OFFSETS_BY_FRONT_FRAME = {
    visual_key: floor_offsets_by_front_frame((
        tuple((x, y) for y in range(height) for x in range(width)),
        *SPARSE_LAYOUTS,
    ))
    for visual_key, width, height in RECTANGULAR_LAYOUTS
}


def top_down_alpha_points(pixels: array, size: int) -> tuple[tuple[int, int], ...]:
    points: list[tuple[int, int]] = []
    for top_y in range(size):
        bottom_y = size - 1 - top_y
        for x in range(size):
            if pixels[(bottom_y * size + x) * 4 + 3] > 0.0:
                points.append((x, top_y))
    return tuple(points)


def floor_surface_alpha_points(pixels: array, size: int, scale: int) -> tuple[tuple[int, int], ...]:
    origin_x, origin_y = r01.vp.project_1x(bpy.context.scene, (0.0, 0.0, 0.0))
    origin_x *= scale
    origin_y *= scale
    half_width = 32 * scale
    half_height = 16 * scale
    maximum_distance = 1.0 + FLOOR_SURFACE_MASK_OUTSET_PIXELS_1X / 16.0
    return tuple(
        (x, top_y)
        for x, top_y in top_down_alpha_points(pixels, size)
        if abs(x + 0.5 - origin_x) / half_width + abs(top_y + 0.5 - origin_y) / half_height <= maximum_distance
    )


def opaque_core_count(pixels: array, size: int) -> int:
    return sum(
        pixels[(bottom_y * size + x) * 4 + 3] >= OPAQUE_CORE_ALPHA
        for bottom_y in range(size)
        for x in range(size)
    )


def point_bounds(points: tuple[tuple[int, int], ...]) -> tuple[int, int, int, int]:
    if not points:
        return (0, 0, 0, 0)
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]
    return min(xs), min(ys), max(xs), max(ys)


def connected_component_count(points: tuple[tuple[int, int], ...]) -> int:
    remaining = set(points)
    components = 0
    while remaining:
        components += 1
        stack = [remaining.pop()]
        while stack:
            x, y = stack.pop()
            for neighbor_y in range(y - 1, y + 2):
                for neighbor_x in range(x - 1, x + 2):
                    neighbor = (neighbor_x, neighbor_y)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        stack.append(neighbor)
    return components


def clear_pixel(pixels: array, size: int, x: int, top_y: int) -> bool:
    bottom_y = size - 1 - top_y
    index = (bottom_y * size + x) * 4
    if pixels[index + 3] <= 0.0:
        return False
    pixels[index:index + 4] = array("f", (0.0, 0.0, 0.0, 0.0))
    return True


def expand_to_downsample_blocks(
    points: tuple[tuple[int, int], ...],
    size: int,
) -> tuple[tuple[int, int], ...]:
    expanded: set[tuple[int, int]] = set()
    for x, top_y in points:
        block_x = x - x % 2
        block_y = top_y - top_y % 2
        for offset_y in (0, 1):
            for offset_x in (0, 1):
                candidate = (block_x + offset_x, block_y + offset_y)
                if candidate[0] < size and candidate[1] < size:
                    expanded.add(candidate)
    return tuple(sorted(expanded))


def inspect_and_mask_frames(
    frame_paths: dict[str, Path],
    scale: int,
    metric_key: str,
    apply_front_mask: bool,
) -> None:
    size = r01.FRAME_SIZE_1X * scale
    visual_key = next(iter(frame_paths.values())).name.split("__", 1)[0]
    front_offsets = FLOOR_OFFSETS_BY_FRONT_FRAME[visual_key]
    floor_points: dict[str, tuple[tuple[int, int], ...]] = {}
    for frame_name in FLOOR_FRAMES:
        width, height, pixels = r01.read_pixels(frame_paths[frame_name])
        if (width, height) != (size, size):
            raise RuntimeError(f"Unexpected R02 floor frame size: {frame_paths[frame_name]}")
        points = floor_surface_alpha_points(pixels, size, scale)
        floor_points[frame_name] = (
            expand_to_downsample_blocks(points, size)
            if apply_front_mask and scale == 2
            else points
        )

    metrics: dict[str, dict[str, int]] = {}
    remaining_overlap_pixels = 0
    for boundary_frame in BOUNDARY_FRAMES:
        width, height, boundary_pixels = r01.read_pixels(frame_paths[boundary_frame])
        if (width, height) != (size, size):
            raise RuntimeError(f"Unexpected R02 boundary frame size: {frame_paths[boundary_frame]}")
        before_points = top_down_alpha_points(boundary_pixels, size)
        before_count = len(before_points)
        before_opaque_count = opaque_core_count(boundary_pixels, size)
        before_component_count = connected_component_count(before_points)
        cleared = 0
        if boundary_frame in FRONT_FRAMES and apply_front_mask:
            for offset_x, offset_y in front_offsets[boundary_frame]:
                pixel_dx = (offset_x - offset_y) * 32 * scale
                pixel_dy = (offset_x + offset_y) * 16 * scale
                if pixel_dx <= -size or pixel_dx >= size or pixel_dy <= -size or pixel_dy >= size:
                    continue
                for points in floor_points.values():
                    for floor_x, floor_y in points:
                        boundary_x = floor_x + pixel_dx
                        boundary_y = floor_y + pixel_dy
                        if 0 <= boundary_x < size and 0 <= boundary_y < size:
                            cleared += int(clear_pixel(boundary_pixels, size, boundary_x, boundary_y))
        retained_points = top_down_alpha_points(boundary_pixels, size)
        retained_point_set = set(retained_points)
        if boundary_frame in FRONT_FRAMES:
            for offset_x, offset_y in front_offsets[boundary_frame]:
                pixel_dx = (offset_x - offset_y) * 32 * scale
                pixel_dy = (offset_x + offset_y) * 16 * scale
                for points in floor_points.values():
                    remaining_overlap_pixels += sum(
                        (floor_x + pixel_dx, floor_y + pixel_dy) in retained_point_set
                        for floor_x, floor_y in points
                    )
        after_count = len(retained_points)
        opaque_count = opaque_core_count(boundary_pixels, size)
        retained_component_count = connected_component_count(retained_points)
        min_x, min_y, max_x, max_y = point_bounds(retained_points)
        retained_width = max_x - min_x + 1
        retained_height = max_y - min_y + 1
        if (after_count == 0
            or opaque_count < MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X * scale * scale
            or retained_width < MIN_BOUNDARY_BBOX_WIDTH_1X * scale
            or retained_height < MIN_BOUNDARY_BBOX_HEIGHT_1X * scale
            or (boundary_frame in FRONT_FRAMES
                and (cleared / before_count > MAX_FRONT_MASK_REMOVAL_RATIO
                    or retained_component_count != before_component_count))
        ):
            raise RuntimeError(
                f"R02 silhouette gate failed for {metric_key}/{boundary_frame}: "
                f"alpha={after_count}/{before_count}, cleared={cleared}, "
                f"core={opaque_count}/{before_opaque_count}, "
                f"components={retained_component_count}/{before_component_count}, "
                f"bounds={retained_width}x{retained_height}"
            )
        if apply_front_mask and boundary_frame in FRONT_FRAMES:
            r01.vp.write_png_rgba8(frame_paths[boundary_frame], size, size, boundary_pixels)
        metrics[boundary_frame] = {
            "beforeAlphaPixels": before_count,
            "beforeOpaqueCorePixels": before_opaque_count,
            "beforeConnectedComponents": before_component_count,
            "clearedAlphaPixels": cleared,
            "retainedAlphaPixels": after_count,
            "retainedOpaqueCorePixels": opaque_count,
            "retainedConnectedComponents": retained_component_count,
            "retainedBounds": [min_x, min_y, retained_width, retained_height],
        }
    MASK_METRICS[metric_key] = metrics
    OWNERSHIP_METRICS[metric_key] = {
        "frameLocalPairs": len(FLOOR_FRAMES) * len(FRONT_FRAMES),
        "distinctLayoutOffsetPairs": sum(
            len(front_offsets[frame]) * len(FLOOR_FRAMES)
            for frame in FRONT_FRAMES
        ),
        "overlapPixels": remaining_overlap_pixels,
    }


def accepted_layout_pair_count() -> int:
    total = 0
    for visual_key, width, height in RECTANGULAR_LAYOUTS:
        tiles = tuple((x, y) for y in range(height) for x in range(width))
        front_count = sum(frame in FRONT_FRAMES for _tile, frame in create_layout(tiles))
        total += front_count * len(tiles) * len(FLOOR_FRAMES) * 2
        total += sum(
            sum(frame in FRONT_FRAMES for _tile, frame in create_layout(sparse_tiles))
            * len(sparse_tiles) * len(FLOOR_FRAMES) * 2
            for sparse_tiles in SPARSE_LAYOUTS
        )
    return total


def pack_atlas_r02(frame_paths: dict[str, Path], output: Path, scale: int) -> dict[str, dict[str, int]]:
    if scale == 1:
        two_x_paths = {
            frame_name: path.parent.parent / "frames-2x" / path.name.replace("_1x.png", "_2x.png")
            for frame_name, path in frame_paths.items()
        }
        inspect_and_mask_frames(two_x_paths, 2, f"{output.stem.replace('_1x', '_2x')}:2x", True)
        for frame_name in r01.FRAME_NAMES:
            r01.vp.downsample_rgba(two_x_paths[frame_name], frame_paths[frame_name], factor=2)
        inspect_and_mask_frames(frame_paths, 1, f"{output.stem}:1x", False)
    return ORIGINAL_PACK_ATLAS(frame_paths, output, scale)


def representation_r02(
    visual_key: str,
    resolution: str,
    frames: dict[str, dict[str, int]],
) -> dict[str, Any]:
    scale = 1 if resolution == "1x" else 2
    image_path = PUBLIC_ROOT / f"{visual_key}_{resolution}.png"
    atlas_path = PUBLIC_ROOT / f"{visual_key}_{resolution}.atlas.json"
    return {
        "resolution": resolution,
        "pixelScale": scale,
        "textureKey": f"llm.visual::facility-atlas/{visual_key}::{PACKAGE_REVISION}::{resolution}",
        "imageUrl": f"/assets/runtime/facility-tile-atlas/{PUBLIC_ROOT.name}/{image_path.name}",
        "atlasUrl": f"/assets/runtime/facility-tile-atlas/{PUBLIC_ROOT.name}/{atlas_path.name}",
        "imageSha256": r01.sha256(image_path),
        "atlasSha256": r01.sha256(atlas_path),
        "dimensions": [r01.ATLAS_COLUMNS * r01.FRAME_SIZE_1X * scale, r01.ATLAS_ROWS * r01.FRAME_SIZE_1X * scale],
        "frames": frames,
    }


def configure_r01_for_r02() -> None:
    r01.SCRIPT_PATH = SCRIPT_PATH
    r01.PUBLIC_ROOT = PUBLIC_ROOT
    r01.SOURCE_ROOT = SOURCE_ROOT
    r01.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r01.BLEND_PATH = BLEND_PATH
    r01.MANIFEST_PATH = MANIFEST_PATH
    r01.VALIDATION_PATH = VALIDATION_PATH
    r01.PACKAGE_REVISION = PACKAGE_REVISION
    r01.build_module = build_module_r02
    r01.pack_atlas = pack_atlas_r02
    r01.representation = representation_r02


def finalize_r02_contract() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    manifest["projection"]["surfaceOwnership"] = SURFACE_OWNERSHIP
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    scene = bpy.context.scene
    scene.name = PACKAGE_REVISION.replace("-", "_").title()
    scene["asset_id"] = f"runtime/{PACKAGE_REVISION}"
    scene["package_revision"] = PACKAGE_REVISION
    scene["floor_surface_ownership"] = "exclusive-composited"
    scene["rear_surface_strategy"] = "under-floor-composite"
    scene["front_surface_strategy"] = "alpha-disjoint-world-depth"
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    validation["checks"].update({
        "floor_surface_exclusive_contract": manifest["projection"]["surfaceOwnership"] == SURFACE_OWNERSHIP,
        "front_masking_applied_at_2x_before_premultiplied_1x": len(MASK_METRICS) == len(r01.THEMES) * 2,
        "front_frame_local_surface_overlap_zero": sum(
            metrics["frameLocalPairs"] for metrics in OWNERSHIP_METRICS.values()
        ) == len(r01.THEMES) * 2 * len(FLOOR_FRAMES) * len(FRONT_FRAMES)
        and all(metrics["overlapPixels"] == 0 for metrics in OWNERSHIP_METRICS.values()),
        "front_layout_global_surface_overlap_zero": accepted_layout_pair_count() > 0
        and all(metrics["overlapPixels"] == 0 for metrics in OWNERSHIP_METRICS.values()),
        "boundary_silhouette_preserved": all(
            set(metrics) == set(BOUNDARY_FRAMES)
            and all(entry["retainedOpaqueCorePixels"] >= MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X for entry in metrics.values())
            and all(
                entry["clearedAlphaPixels"] == 0
                for frame, entry in metrics.items()
                if frame in REAR_FRAMES
            )
            and all(
                entry["clearedAlphaPixels"] / entry["beforeAlphaPixels"] <= MAX_FRONT_MASK_REMOVAL_RATIO
                and entry["retainedConnectedComponents"] == entry["beforeConnectedComponents"]
                for frame, entry in metrics.items()
                if frame in FRONT_FRAMES
            )
            for metrics in MASK_METRICS.values()
        ),
        "predecessor_runtime_package_not_targeted": (
            PUBLIC_ROOT.name == PACKAGE_REVISION.rsplit("-", 1)[-1]
            and SOURCE_ROOT.name == PACKAGE_REVISION
        ),
    })
    validation["status"] = "pass" if all(validation["checks"].values()) else "fail"
    validation["surfaceOwnership"] = SURFACE_OWNERSHIP
    validation["measured"]["maskClearedPixelsByRepresentation"] = MASK_METRICS
    validation["measured"]["surfaceOwnership"] = {
        "frameLocalPairs": len(r01.THEMES) * 2 * len(FLOOR_FRAMES) * len(FRONT_FRAMES),
        "layoutGlobalPairs": accepted_layout_pair_count(),
        "overlapPixels": sum(metrics["overlapPixels"] for metrics in OWNERSHIP_METRICS.values()),
        "representations": OWNERSHIP_METRICS,
    }
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r01.sha256(BLEND_PATH),
        "baseScriptFile": str(R01_SCRIPT_PATH),
        "baseScriptSha256": r01.sha256(R01_SCRIPT_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r01.sha256(SCRIPT_PATH),
        "manifestFile": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
    })
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        raise RuntimeError(f"Facility Tile Atlas R02 build validation failed: {validation['checks']}")


def main() -> None:
    if not DESIGN_ANCHOR_PATH.exists():
        raise RuntimeError(f"Missing R02 design authority: {DESIGN_ANCHOR_PATH}")
    configure_r01_for_r02()
    r01.main()
    finalize_r02_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "maskedRepresentations": len(MASK_METRICS),
    }, indent=2))


if __name__ == "__main__":
    main()
