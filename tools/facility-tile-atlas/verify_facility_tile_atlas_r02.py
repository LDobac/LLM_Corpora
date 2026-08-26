"""Independently verify Facility Tile Atlas R02 surface ownership and locks."""

from __future__ import annotations

import hashlib
import json
import re
import struct
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
TOOLS_ROOT = SCRIPT_DIR.parent
if str(TOOLS_ROOT) not in sys.path:
    sys.path.insert(0, str(TOOLS_ROOT))

from provenance_relocation import provenance_file_matches, resolve_recorded_path  # noqa: E402

DOCS_ROOT = REPO_ROOT / "LLM_Corpora_Docs"
PACKAGE_REVISION = "facility-tile-atlas-r02"
PUBLIC_REVISION = "r02"
ATLAS_COLUMNS = 3
ATLAS_ROWS = 3
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r02.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r02"
R01_PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r01"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r02"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r02.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r02.technical-validation.json"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r02.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r02.blend"
R01_MANIFEST_PATH = R01_PUBLIC_ROOT / "facility-tile-atlas-r01.manifest.json"
R01_VALIDATION_PATH = R01_PUBLIC_ROOT / "facility-tile-atlas-r01.technical-validation.json"
R01_BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r01.py"

FRAME_NAMES = (
    "floor-a", "floor-b", "floor-cable",
    "rear-wall-x", "rear-wall-y", "rear-corner",
    "front-plinth-x", "front-plinth-y", "front-corner",
)
FLOOR_FRAMES = FRAME_NAMES[:3]
REAR_FRAMES = ("rear-wall-x", "rear-wall-y", "rear-corner")
FRONT_FRAMES = ("front-plinth-x", "front-plinth-y", "front-corner")
BOUNDARY_FRAMES = REAR_FRAMES + FRONT_FRAMES
VISUAL_KEYS = (
    "home", "starter-office", "expansion-office",
    "data-center", "ocean-facility", "space-facility",
)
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
EXPOSED_BASE_MATERIAL_ROLE = {
    "id": "exposed-base",
    "paletteKey": "near-black-graphite",
    "paletteHex": "#030405",
    "targetParts": ["floor-base", "front-plinth-body"],
}
RECTANGULAR_LAYOUTS = {
    "home": (6, 5),
    "starter-office": (10, 8),
    "expansion-office": (14, 10),
    "data-center": (16, 12),
    "ocean-facility": (20, 14),
    "space-facility": (24, 16),
}
SPARSE_LAYOUTS = (
    ("single", ((0, 0),)),
    ("straight-x", ((0, 0), (1, 0))),
    ("straight-y", ((0, 0), (0, 1))),
    ("concave-l", ((0, 0), (1, 0), (0, 1))),
)
FLOOR_SURFACE_EDGE_INSET_RATIO = 0.06
FLOOR_SURFACE_MASK_OUTSET_PIXELS_1X = 1.0
OPAQUE_CORE_ALPHA = 0.95
MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X = 128
MIN_BOUNDARY_BBOX_WIDTH_1X = 16
MIN_BOUNDARY_BBOX_HEIGHT_1X = 6
MAX_FRONT_MASK_REMOVAL_RATIO = 0.05
MIN_LAYOUT_SIDE_CORE_COMPONENT_RATIO = 1.0


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


def load_image_pixels(path: Path) -> tuple[int, int, array]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return width, height, pixels


def frame_alpha_points(
    atlas_width: int,
    atlas_height: int,
    pixels: array,
    frame: dict[str, int],
    threshold: float = 0.0,
) -> frozenset[tuple[int, int]]:
    points: set[tuple[int, int]] = set()
    for local_y in range(frame["height"]):
        atlas_top_y = frame["y"] + local_y
        atlas_bottom_y = atlas_height - 1 - atlas_top_y
        for local_x in range(frame["width"]):
            atlas_x = frame["x"] + local_x
            if pixels[(atlas_bottom_y * atlas_width + atlas_x) * 4 + 3] > threshold:
                points.add((local_x, local_y))
    return frozenset(points)


def alpha_frames(
    path: Path,
    frames: dict[str, dict[str, int]],
    threshold: float = 0.0,
    frame_names: tuple[str, ...] | None = None,
) -> dict[str, frozenset[tuple[int, int]]]:
    width, height, pixels = load_image_pixels(path)
    return {
        frame_name: frame_alpha_points(width, height, pixels, frames[frame_name], threshold)
        for frame_name in (FRAME_NAMES if frame_names is None else frame_names)
    }


def bounds(points: frozenset[tuple[int, int]]) -> tuple[int, int, int, int]:
    if not points:
        raise AssertionError("Expected a nonempty alpha frame")
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]
    return min(xs), min(ys), max(xs), max(ys)


def largest_component_ratio(points: frozenset[tuple[int, int]]) -> float:
    """Return the 8-connected share of the largest opaque component."""

    remaining = set(points)
    largest = 0
    while remaining:
        seed = remaining.pop()
        stack = [seed]
        component_size = 1
        while stack:
            x, y = stack.pop()
            for neighbor_y in range(y - 1, y + 2):
                for neighbor_x in range(x - 1, x + 2):
                    neighbor = (neighbor_x, neighbor_y)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        stack.append(neighbor)
                        component_size += 1
        largest = max(largest, component_size)
    return largest / len(points) if points else 0.0


def connected_component_count(points: frozenset[tuple[int, int]]) -> int:
    """Count 8-connected opaque components without accepting empty unions."""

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


def placed_alpha_union(
    alpha: dict[str, frozenset[tuple[int, int]]],
    instances: tuple[tuple[tuple[int, int], str], ...],
    scale: int,
) -> frozenset[tuple[int, int]]:
    placed: set[tuple[int, int]] = set()
    for tile, frame_name in instances:
        offset_x, offset_y = tile_position(tile, scale)
        placed.update((x + offset_x, y + offset_y) for x, y in alpha[frame_name])
    return frozenset(placed)


def rectangular_boundary_sides(
    width: int,
    height: int,
) -> dict[str, tuple[tuple[tuple[int, int], str], ...]]:
    return {
        "rear-x": tuple(
            ((0, y), "rear-corner" if y == 0 else "rear-wall-x")
            for y in range(height)
        ),
        "rear-y": tuple(
            ((x, 0), "rear-corner" if x == 0 else "rear-wall-y")
            for x in range(width)
        ),
        "front-x": tuple(
            ((width - 1, y), "front-corner" if y == height - 1 else "front-plinth-x")
            for y in range(height)
        ),
        "front-y": tuple(
            ((x, height - 1), "front-corner" if x == width - 1 else "front-plinth-y")
            for x in range(width)
        ),
    }


def complete_floor_surface(
    points: frozenset[tuple[int, int]],
    origin1x: list[float],
    scale: int,
) -> bool:
    origin_x = origin1x[0] * scale
    origin_y = origin1x[1] * scale
    half_width = 32 * scale
    half_height = 16 * scale
    maximum_distance = 1.0 - FLOOR_SURFACE_EDGE_INSET_RATIO
    frame_size = 160 * scale
    for y in range(frame_size):
        for x in range(frame_size):
            distance = abs(x + 0.5 - origin_x) / half_width + abs(y + 0.5 - origin_y) / half_height
            if distance <= maximum_distance and (x, y) not in points:
                return False
    return True


def floor_surface_points(
    points: frozenset[tuple[int, int]],
    origin1x: list[float],
    scale: int,
) -> frozenset[tuple[int, int]]:
    origin_x = origin1x[0] * scale
    origin_y = origin1x[1] * scale
    half_width = 32 * scale
    half_height = 16 * scale
    maximum_distance = 1.0 + FLOOR_SURFACE_MASK_OUTSET_PIXELS_1X / 16.0
    return frozenset(
        (x, y)
        for x, y in points
        if abs(x + 0.5 - origin_x) / half_width + abs(y + 0.5 - origin_y) / half_height <= maximum_distance
    )


def create_layout(tiles: tuple[tuple[int, int], ...]) -> tuple[tuple[tuple[int, int], str], ...]:
    occupied = set(tiles)
    boundaries: list[tuple[tuple[int, int], str]] = []
    for x, y in sorted(tiles, key=lambda tile: (tile[1], tile[0])):
        rear_x = (x - 1, y) not in occupied
        rear_y = (x, y - 1) not in occupied
        if rear_x and rear_y:
            boundaries.append(((x, y), "rear-corner"))
        else:
            if rear_y:
                boundaries.append(((x, y), "rear-wall-y"))
            if rear_x:
                boundaries.append(((x, y), "rear-wall-x"))
        front_x = (x + 1, y) not in occupied
        front_y = (x, y + 1) not in occupied
        if front_x and front_y:
            boundaries.append(((x, y), "front-corner"))
        else:
            if front_x:
                boundaries.append(((x, y), "front-plinth-x"))
            if front_y:
                boundaries.append(((x, y), "front-plinth-y"))
    return tuple(boundaries)


def tile_position(tile: tuple[int, int], scale: int) -> tuple[int, int]:
    return (tile[0] - tile[1]) * 32 * scale, (tile[0] + tile[1]) * 16 * scale


def projected_overlap_count(
    floor_points: frozenset[tuple[int, int]],
    floor_bounds: tuple[int, int, int, int],
    floor_tile: tuple[int, int],
    boundary_points: frozenset[tuple[int, int]],
    boundary_bounds: tuple[int, int, int, int],
    boundary_tile: tuple[int, int],
    scale: int,
) -> int:
    floor_x, floor_y = tile_position(floor_tile, scale)
    boundary_x, boundary_y = tile_position(boundary_tile, scale)
    if (floor_x + floor_bounds[2] < boundary_x + boundary_bounds[0]
        or boundary_x + boundary_bounds[2] < floor_x + floor_bounds[0]
        or floor_y + floor_bounds[3] < boundary_y + boundary_bounds[1]
        or boundary_y + boundary_bounds[3] < floor_y + floor_bounds[1]
    ):
        return 0
    local_dx = floor_x - boundary_x
    local_dy = floor_y - boundary_y
    return sum((x + local_dx, y + local_dy) in boundary_points for x, y in floor_points)


def representation_by_resolution(atlas: dict[str, Any], resolution: str) -> dict[str, Any]:
    return next(item for item in atlas["representations"] if item["resolution"] == resolution)


def validate_representation_contract(
    errors: list[str],
    visual_key: str,
    representation: dict[str, Any],
) -> tuple[Path, Path] | None:
    resolution = representation.get("resolution")
    scale = 1 if resolution == "1x" else 2
    if representation.get("pixelScale") != scale:
        errors.append(f"pixel scale {visual_key} {resolution}")
    expected_texture = f"llm.visual::facility-atlas/{visual_key}::{PACKAGE_REVISION}::{resolution}"
    expected_image_url = f"/assets/runtime/facility-tile-atlas/{PUBLIC_REVISION}/{visual_key}_{resolution}.png"
    expected_atlas_url = f"/assets/runtime/facility-tile-atlas/{PUBLIC_REVISION}/{visual_key}_{resolution}.atlas.json"
    if representation.get("textureKey") != expected_texture:
        errors.append(f"texture key {visual_key} {resolution}")
    if representation.get("imageUrl") != expected_image_url or representation.get("atlasUrl") != expected_atlas_url:
        errors.append(f"{PACKAGE_REVISION} URL ownership {visual_key} {resolution}")
    image_path = REPO_ROOT / "public" / expected_image_url.lstrip("/")
    atlas_path = REPO_ROOT / "public" / expected_atlas_url.lstrip("/")
    if not image_path.exists() or not atlas_path.exists():
        errors.append(f"missing files {visual_key} {resolution}")
        return None
    width, height, depth, color_type = png_ihdr(image_path)
    if (width, height, depth, color_type) != (160 * ATLAS_COLUMNS * scale, 160 * ATLAS_ROWS * scale, 8, 6):
        errors.append(f"PNG dimensions/RGBA {visual_key} {resolution}")
    if representation.get("dimensions") != [width, height]:
        errors.append(f"manifest dimensions {visual_key} {resolution}")
    if representation.get("imageSha256") != sha256(image_path) or representation.get("atlasSha256") != sha256(atlas_path):
        errors.append(f"representation hash {visual_key} {resolution}")
    atlas_json = json.loads(atlas_path.read_text(encoding="utf-8"))
    if (atlas_json.get("meta", {}).get("image") != image_path.name
        or atlas_json.get("meta", {}).get("size") != {"w": width, "h": height}
    ):
        errors.append(f"atlas meta {visual_key} {resolution}")
    for frame_name in FRAME_NAMES:
        frame = representation.get("frames", {}).get(frame_name)
        if frame is None:
            errors.append(f"missing frame {visual_key} {resolution} {frame_name}")
            continue
        expected = {"x": frame["x"], "y": frame["y"], "w": frame["width"], "h": frame["height"]}
        if atlas_json.get("frames", {}).get(frame_name, {}).get("frame") != expected:
            errors.append(f"atlas frame sync {visual_key} {resolution} {frame_name}")
        if frame["width"] != 160 * scale or frame["height"] != 160 * scale:
            errors.append(f"frame size {visual_key} {resolution} {frame_name}")
        if frame["x"] < 0 or frame["y"] < 0 or frame["x"] + frame["width"] > width or frame["y"] + frame["height"] > height:
            errors.append(f"frame bounds {visual_key} {resolution} {frame_name}")
    return image_path, atlas_path


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    r01_manifest = json.loads(R01_MANIFEST_PATH.read_text(encoding="utf-8"))
    r01_validation = json.loads(R01_VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")

    if manifest.get("schemaVersion") != "1.0.0" or manifest.get("recordType") != "facility-tile-atlas-runtime-package":
        errors.append("manifest schema identity")
    if manifest.get("packageRevision") != PACKAGE_REVISION or manifest.get("status") != "first-pass-integrated":
        errors.append(f"manifest {PACKAGE_REVISION} identity")
    if not sha_pattern.fullmatch(manifest.get("authoritySha256", "")) or manifest.get("authoritySha256") != sha256(DESIGN_ANCHOR_PATH):
        errors.append("design anchor authority")
    projection = manifest.get("projection", {})
    if projection.get("tileBasis1x") != [64, 32] or projection.get("runtimeBasis1x") != [[32, 16], [-32, 16]]:
        errors.append("runtime projection basis")
    if projection.get("sourceBasis1x") != [[32, -16], [-32, -16]] or projection.get("framePixels1x") != [160, 160]:
        errors.append("source projection/frame basis")
    if projection.get("bodyShadowBaked") is not False:
        errors.append("body shadow contract")
    if projection.get("materialRoles") != {"exposedBase": EXPOSED_BASE_MATERIAL_ROLE}:
        errors.append("exposed base material role")
    if projection.get("surfaceOwnership") != SURFACE_OWNERSHIP:
        errors.append("exclusive floor surface ownership contract")
    if r01_validation.get("source", {}).get("manifestSha256") != sha256(R01_MANIFEST_PATH):
        errors.append("R01 baseline manifest lock")

    atlases = manifest.get("atlases", [])
    r01_atlases = r01_manifest.get("atlases", [])
    if [atlas.get("visualKey") for atlas in atlases] != list(VISUAL_KEYS):
        errors.append("facility visual key order")
    if [atlas.get("visualKey") for atlas in r01_atlases] != list(VISUAL_KEYS):
        errors.append("R01 baseline visual key order")

    front_frame_local_pairs = 0
    rear_composite_pairs = 0
    front_layout_global_pairs = 0
    rear_layout_composite_pairs = 0
    sparse_layout_core_checks = 0
    for atlas in atlases:
        visual_key = atlas.get("visualKey", "unknown")
        if atlas.get("stableAssetId") != f"facility-atlas/{visual_key}":
            errors.append(f"stable id {visual_key}")
        r01_atlas = next(item for item in r01_atlases if item.get("visualKey") == visual_key)
        for resolution in ("1x", "2x"):
            representation = representation_by_resolution(atlas, resolution)
            r01_representation = representation_by_resolution(r01_atlas, resolution)
            paths = validate_representation_contract(errors, visual_key, representation)
            if paths is None:
                continue
            image_path, _atlas_path = paths
            alpha = alpha_frames(image_path, representation["frames"])
            opaque_core_alpha = alpha_frames(image_path, representation["frames"], OPAQUE_CORE_ALPHA)
            r01_image_path = REPO_ROOT / "public" / r01_representation["imageUrl"].lstrip("/")
            r01_atlas_path = REPO_ROOT / "public" / r01_representation["atlasUrl"].lstrip("/")
            if (r01_representation.get("imageSha256") != sha256(r01_image_path)
                or r01_representation.get("atlasSha256") != sha256(r01_atlas_path)
            ):
                errors.append(f"R01 representation lock {visual_key} {resolution}")
            r01_alpha = alpha_frames(r01_image_path, r01_representation["frames"], frame_names=FLOOR_FRAMES)
            scale = representation["pixelScale"]
            surface_alpha = {
                frame_name: floor_surface_points(alpha[frame_name], projection["origin1x"], scale)
                for frame_name in FLOOR_FRAMES
            }
            alpha_bounds = {frame_name: bounds(points) for frame_name, points in alpha.items()}
            surface_bounds = {frame_name: bounds(points) for frame_name, points in surface_alpha.items()}

            for floor_frame in FLOOR_FRAMES:
                if not alpha[floor_frame] or alpha[floor_frame] != r01_alpha[floor_frame]:
                    errors.append(f"preserved floor footprint {visual_key} {resolution} {floor_frame}")
                if not complete_floor_surface(alpha[floor_frame], projection["origin1x"], scale):
                    errors.append(f"complete floor surface {visual_key} {resolution} {floor_frame}")
                for front_frame in FRONT_FRAMES:
                    front_frame_local_pairs += 1
                    if surface_alpha[floor_frame].intersection(alpha[front_frame]):
                        errors.append(f"front frame-local alpha overlap {visual_key} {resolution} {floor_frame} {front_frame}")
                for _rear_frame in REAR_FRAMES:
                    # Rear is composited first. The later floor Image is the
                    # deterministic final owner of every protected surface pixel.
                    rear_composite_pairs += 1
            for boundary_frame in BOUNDARY_FRAMES:
                if not alpha[boundary_frame]:
                    errors.append(f"empty boundary exterior {visual_key} {resolution} {boundary_frame}")
                boundary_bounds = bounds(alpha[boundary_frame])
                if len(opaque_core_alpha[boundary_frame]) < MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X * scale * scale:
                    errors.append(f"missing boundary opaque core {visual_key} {resolution} {boundary_frame}")
                if (boundary_bounds[2] - boundary_bounds[0] + 1 < MIN_BOUNDARY_BBOX_WIDTH_1X * scale
                    or boundary_bounds[3] - boundary_bounds[1] + 1 < MIN_BOUNDARY_BBOX_HEIGHT_1X * scale
                ):
                    errors.append(f"collapsed boundary bounds {visual_key} {resolution} {boundary_frame}")
            for front_frame in FRONT_FRAMES:
                if not alpha[front_frame]:
                    errors.append(f"empty front exterior {visual_key} {resolution} {front_frame}")

            for side_name, instances in rectangular_boundary_sides(*RECTANGULAR_LAYOUTS[visual_key]).items():
                side_core = placed_alpha_union(opaque_core_alpha, instances, scale)
                component_ratio = largest_component_ratio(side_core)
                if component_ratio < MIN_LAYOUT_SIDE_CORE_COMPONENT_RATIO:
                    errors.append(
                        f"broken boundary silhouette {visual_key} {resolution} {side_name}: "
                        f"{component_ratio:.6f}"
                    )

            width, height = RECTANGULAR_LAYOUTS[visual_key]
            layouts = [(f"{visual_key}-{width}x{height}", tuple((x, y) for y in range(height) for x in range(width)))]
            layouts.extend(SPARSE_LAYOUTS)
            for layout_name, tiles in layouts:
                boundary_instances = create_layout(tiles)
                if layout_name in {name for name, _tiles in SPARSE_LAYOUTS}:
                    for layer_name, layer_frames in (("rear", REAR_FRAMES), ("front", FRONT_FRAMES)):
                        layer_instances = tuple(
                            (tile, frame)
                            for tile, frame in boundary_instances
                            if frame in layer_frames
                        )
                        component_count = connected_component_count(
                            placed_alpha_union(opaque_core_alpha, layer_instances, scale)
                        )
                        sparse_layout_core_checks += 1
                        if component_count != 1:
                            errors.append(
                                f"broken sparse boundary silhouette {visual_key} {resolution} "
                                f"{layout_name} {layer_name}: {component_count} components"
                            )
                for boundary_tile, boundary_frame in boundary_instances:
                    for floor_tile in tiles:
                        for floor_frame in FLOOR_FRAMES:
                            if boundary_frame in REAR_FRAMES:
                                rear_layout_composite_pairs += 1
                                continue
                            front_layout_global_pairs += 1
                            overlap = projected_overlap_count(
                                surface_alpha[floor_frame],
                                surface_bounds[floor_frame],
                                floor_tile,
                                alpha[boundary_frame],
                                alpha_bounds[boundary_frame],
                                boundary_tile,
                                scale,
                            )
                            if overlap:
                                errors.append(
                                    f"front layout alpha overlap {visual_key} {resolution} {layout_name} "
                                    f"{floor_frame}@{floor_tile} {boundary_frame}@{boundary_tile}: {overlap}"
                                )

        one_x = representation_by_resolution(atlas, "1x")
        two_x = representation_by_resolution(atlas, "2x")
        for frame_name in FRAME_NAMES:
            if any(two_x["frames"][frame_name][key] != one_x["frames"][frame_name][key] * 2 for key in ("x", "y", "width", "height")):
                errors.append(f"1x/2x frame scale {visual_key} {frame_name}")

    expected_front_frame_local_pairs = len(VISUAL_KEYS) * 2 * len(FLOOR_FRAMES) * len(FRONT_FRAMES)
    expected_rear_composite_pairs = len(VISUAL_KEYS) * 2 * len(FLOOR_FRAMES) * len(REAR_FRAMES)
    if front_frame_local_pairs != expected_front_frame_local_pairs:
        errors.append(
            f"front frame-local pair coverage {front_frame_local_pairs}/{expected_front_frame_local_pairs}"
        )
    if rear_composite_pairs != expected_rear_composite_pairs:
        errors.append(f"rear composite pair coverage {rear_composite_pairs}/{expected_rear_composite_pairs}")
    expected_sparse_layout_core_checks = len(VISUAL_KEYS) * 2 * len(SPARSE_LAYOUTS) * 2
    if sparse_layout_core_checks != expected_sparse_layout_core_checks:
        errors.append(
            f"sparse layout core coverage {sparse_layout_core_checks}/{expected_sparse_layout_core_checks}"
        )
    if validation.get("status") != "pass" or not all(validation.get("checks", {}).values()):
        errors.append("build-time validation")
    if validation.get("surfaceOwnership") != SURFACE_OWNERSHIP:
        errors.append("build-time surface ownership")
    measured_ownership = validation.get("measured", {}).get("surfaceOwnership", {})
    if (measured_ownership.get("frameLocalPairs") != front_frame_local_pairs
        or measured_ownership.get("layoutGlobalPairs") != front_layout_global_pairs
        or measured_ownership.get("overlapPixels") != 0
    ):
        errors.append("build-time surface ownership measurements")
    mask_metrics = validation.get("measured", {}).get("maskClearedPixelsByRepresentation", {})
    for representation_name, frame_metrics in mask_metrics.items():
        for boundary_frame in BOUNDARY_FRAMES:
            entry = frame_metrics.get(boundary_frame, {})
            before_alpha = entry.get("beforeAlphaPixels")
            cleared_alpha = entry.get("clearedAlphaPixels")
            before_components = entry.get("beforeConnectedComponents")
            retained_components = entry.get("retainedConnectedComponents")
            if (not isinstance(before_alpha, int) or before_alpha <= 0
                or not isinstance(cleared_alpha, int)
                or before_components != retained_components
            ):
                errors.append(f"boundary component preservation {representation_name} {boundary_frame}")
            elif boundary_frame in REAR_FRAMES and cleared_alpha != 0:
                errors.append(f"rear alpha carve forbidden {representation_name} {boundary_frame}")
            elif boundary_frame in FRONT_FRAMES and cleared_alpha / before_alpha > MAX_FRONT_MASK_REMOVAL_RATIO:
                errors.append(f"front mask removal ratio {representation_name} {boundary_frame}")
    source = validation.get("source", {})
    if source.get("manifestSha256") != sha256(MANIFEST_PATH):
        errors.append("build-time manifest lock")
    if not provenance_file_matches(
        source.get("scriptFile", str(BUILD_SCRIPT_PATH)),
        source.get("scriptSha256"),
        REPO_ROOT,
    ):
        errors.append("build script lock")
    if not provenance_file_matches(
        source.get("baseScriptFile", str(R01_BUILD_SCRIPT_PATH)),
        source.get("baseScriptSha256"),
        REPO_ROOT,
    ):
        errors.append("R01 base script lock")
    if source.get("designAnchorSha256") != sha256(DESIGN_ANCHOR_PATH):
        errors.append("build-time design anchor lock")
    r01_source = r01_validation.get("source", {})
    r01_blend_value = r01_source.get("blendFile")
    r01_blend_path = resolve_recorded_path(r01_blend_value, REPO_ROOT) if isinstance(r01_blend_value, str) and r01_blend_value else None
    if r01_blend_path is None or not r01_blend_path.is_file() or r01_source.get("blendSha256") != sha256(r01_blend_path):
        errors.append("R01 baseline blend lock")
    if not BLEND_PATH.exists() or source.get("blendSha256") != sha256(BLEND_PATH):
        errors.append("source blend lock")
    else:
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
        scene = bpy.context.scene
        if scene.get("asset_id") != f"runtime/{PACKAGE_REVISION}" or scene.get("package_revision") != PACKAGE_REVISION:
            errors.append(f"blend {PACKAGE_REVISION} identity")
        if (scene.get("floor_surface_ownership") != "exclusive-composited"
            or scene.get("rear_surface_strategy") != "under-floor-composite"
            or scene.get("front_surface_strategy") != "alpha-disjoint-world-depth"
        ):
            errors.append("blend surface ownership metadata")
        role_objects = [obj for obj in bpy.data.objects if obj.get("material_role") == EXPOSED_BASE_MATERIAL_ROLE["id"]]
        expected_role_objects = [
            obj for obj in bpy.data.objects
            if obj.name.split(".", 1)[0].endswith(("_Floor_Base", "_Front_X", "_Front_Y"))
        ]
        preserved_objects = [
            obj for obj in bpy.data.objects
            if "_Floor_Inset" in obj.name or "_Wall_X" in obj.name or "_Wall_Y" in obj.name
        ]
        if len(role_objects) != 42 or {obj.name for obj in role_objects} != {obj.name for obj in expected_role_objects}:
            errors.append("blend exposed base role assignment")
        if any(obj.get("material_part") not in EXPOSED_BASE_MATERIAL_ROLE["targetParts"] for obj in role_objects):
            errors.append("blend exposed base target part")
        if any(
            obj.active_material is None
            or obj.active_material.get("source_color_srgb") != EXPOSED_BASE_MATERIAL_ROLE["paletteHex"]
            for obj in role_objects
        ):
            errors.append("blend exposed base graphite palette")
        if any(obj.get("material_role") == EXPOSED_BASE_MATERIAL_ROLE["id"] for obj in preserved_objects):
            errors.append("blend walking floor/wall role preservation")

    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "frontFrameLocalPairs": front_frame_local_pairs,
        "rearCompositePairs": rear_composite_pairs,
        "frontLayoutGlobalPairs": front_layout_global_pairs,
        "rearLayoutCompositePairs": rear_layout_composite_pairs,
        "sparseLayoutCoreChecks": sparse_layout_core_checks,
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
