"""Build the deterministic Blender 5.1 visual-production R01 runtime package.

The package is a non-persistent visual projection.  It preserves the accepted
64x32 isometric basis, the Character C structure, and the canonical R02C01
common-look material/light family.  ImageGen is intentionally not involved.
"""

from __future__ import annotations

import hashlib
import binascii
import json
import math
import os
import statistics
import struct
import sys
import tempfile
import time
import zlib
from array import array
from datetime import date
from pathlib import Path
from typing import Any, Iterable

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
LOOKDEV_DIR = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "common-lookdev-anchor"
if str(LOOKDEV_DIR) not in sys.path:
    sys.path.insert(0, str(LOOKDEV_DIR))

from common_lookdev_blender import write_png_rgba8 as write_png_rgba8_canonical  # noqa: E402


PACKAGE_REVISION = "visual-production-r01"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "visual-production" / "r01"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "visual-production-r01"
BLEND_PATH = SOURCE_ROOT / "visual-production-r01.blend"
MANIFEST_PATH = PUBLIC_ROOT / "visual-production-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "visual-production-r01.technical-validation.json"
CHECKPOINT_LOG_PATH = SOURCE_ROOT / "visual-production-r01.checkpoint-log.md"

TILE_PIXELS_1X = (64, 32)
SOURCE_BASIS_1X = ((32, -16), (-32, -16))
RUNTIME_BASIS_1X = ((32, 16), (-32, 16))
CAMERA_DIRECTION = Vector((-1.0, -1.0, 0.816496580927726)).normalized()
TILE_PIXEL_DENOMINATOR = 32.0 * math.sqrt(2.0)
VERTICAL_PIXELS_PER_WORLD_1X = TILE_PIXEL_DENOMINATOR * math.cos(math.radians(30.0))
ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X = 0.5
CHARACTER_STANDING_HEIGHT_WORLD = 80.0 / ((128.0 / (128.0 / TILE_PIXEL_DENOMINATOR)) * math.cos(math.radians(30.0)))

FACILITIES: tuple[dict[str, Any], ...] = (
    {"visualKey": "home", "footprint": (6, 5), "canvas": (448, 320), "accent": "#4D6870"},
    {"visualKey": "starter-office", "footprint": (10, 8), "canvas": (672, 432), "accent": "#45677B"},
    {"visualKey": "expansion-office", "footprint": (14, 10), "canvas": (864, 528), "accent": "#526C82"},
    {"visualKey": "data-center", "footprint": (16, 12), "canvas": (992, 592), "accent": "#3C6D76"},
    {"visualKey": "ocean-facility", "footprint": (20, 14), "canvas": (1184, 688), "accent": "#48747A"},
    {"visualKey": "space-facility", "footprint": (24, 16), "canvas": (1376, 784), "accent": "#5B607B"},
)

PLACEABLES: tuple[dict[str, Any], ...] = (
    {"visualKey": "basic-rack", "footprint": (2, 1), "kind": "rack", "tier": 1, "rotationPolicy": "furniture-orientations"},
    {"visualKey": "expansion-rack", "footprint": (2, 2), "kind": "rack", "tier": 2, "rotationPolicy": "furniture-orientations"},
    {"visualKey": "high-density-rack", "footprint": (2, 2), "kind": "rack", "tier": 3, "rotationPolicy": "furniture-orientations"},
    {"visualKey": "personal-pc-station", "footprint": (2, 2), "kind": "pc", "tier": 1, "rotationPolicy": "fixed-o000"},
)

PLACEABLE_ORIENTATIONS = ("o000", "o090")
RACK_BAY_COUNTS = {
    "basic-rack": 1,
    "expansion-rack": 1,
    "high-density-rack": 2,
}
RACK_BODY_CANVAS_1X = (256, 205)
SERVER_FACEPLATE_ALPHA_THRESHOLD = 0.05
SERVER_FACEPLATE_CROP_ALPHA_THRESHOLD = 0.001
SERVER_FACEPLATE_CROP_PADDING_1X = 1
SERVER_FACEPLATE_STRUCTURE_ROLE = "server-faceplate-component"
SERVER_FACEPLATE_STRICT_LED_GREEN_MIN = 0.12
SERVER_FACEPLATE_STRICT_LED_BLUE_MIN = 0.18
SERVER_FACEPLATE_STRICT_LED_GREEN_DELTA_MIN = 0.10
SERVER_FACEPLATE_STRICT_LED_BLUE_DELTA_MIN = 0.16
SERVER_FACEPLATE_STRICT_LED_SOURCE_RED_TO_GREEN_MAX = 0.45
SERVER_FACEPLATE_STRICT_LED_RED_TO_GREEN_MAX = 0.20
SERVER_FACEPLATE_STRICT_LED_MAX_VISIBLE_FRACTION = 0.03
SERVER_FACEPLATE_STRICT_LED_MAX_LOGICAL_SPAN = 6
SERVER_FACEPLATE_STRICT_LED_COMPONENT_RADIUS_PER_SCALE = 1
SERVER_FACEPLATE_STRICT_LED_TINY_MAX_COMPONENTS = 1
SERVER_FACEPLATE_STRICT_LED_TINY_MAX_PIXELS_PER_SCALE_SQUARED = 4
SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_WIDTH = 2
SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_HEIGHT = 2
SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS = 2
SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN = 0.50
SERVER_FACEPLATE_SEMANTIC_NEUTRALIZATION_METHOD = (
    "linear-luma-preserving-chroma-neutralization-v1"
)
SERVER_FACEPLATE_DOWNSAMPLE_METHOD = (
    "raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2"
)
SERVER_FACEPLATE_NATIVE_ONE_X_READABILITY_METHOD = (
    "native-1x-midtone-horizontal-equipment-v1"
)
SERVER_FACEPLATE_READABLE_MEDIAN_LUMA_MIN = 32.0
SERVER_FACEPLATE_MIDTONE_LUMA_MIN = 30.0
SERVER_FACEPLATE_MIDTONE_VISIBLE_FRACTION_MIN = 0.50
SERVER_FACEPLATE_DEEP_SHADOW_LUMA_MAX = 20.0
SERVER_FACEPLATE_DEEP_SHADOW_VISIBLE_FRACTION_MAX = 0.25
SERVER_FACEPLATE_READABLE_ROW_MIN_WIDTH_FRACTION = 2.0 / 3.0
SERVER_FACEPLATE_HORIZONTAL_BAND_PROMINENCE_LUMA = 6.0
SERVER_FACEPLATE_HORIZONTAL_BAND_MIN_ROWS = 2
SERVER_FACEPLATE_STRONG_BOUNDARY_DELTA_LUMA = 8.0
SERVER_FACEPLATE_HORIZONTAL_BAND_COUNT_MIN = 2
SERVER_FACEPLATE_STRONG_BOUNDARY_COUNT_MIN = 2
OBSOLETE_GENERIC_FACEPLATE_SUFFIXES = (
    "faceplate_1x.png",
    "faceplate_2x.png",
    "faceplate_o090_1x.png",
    "faceplate_o090_2x.png",
)

COMPACT_RACK_METADATA_PATHS = {
    orientation: REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / "compact-rack"
    / "c3-b-r02p01" / f"equipment_compact-rack_{orientation}_c3-b-r02p01.metadata.json"
    for orientation in PLACEABLE_ORIENTATIONS
}

# Rack profile geometry is the same geometry that defines each physical mount
# bay.  Compact rack lives in its accepted layered package, so its world-space
# cavity is reconstructed from that package's exact projected bay dimensions.
RACK_PROFILES: dict[str, dict[str, Any]] = {
    "compact-rack": {
        "capacityU": 6,
        "footprint": (1, 1),
        "center": (0.0, 0.0),
        "cavityWidth": 0.542,
        "cavityDepth": 0.018,
        "cavityBottom": 0.27,
        "cavityHeight": 1.360,
        "frontY": 0.30,
    },
    "basic-rack": {
        "capacityU": 12,
        "footprint": (2, 1),
        "center": (0.0, 0.0),
        "cavityWidth": 1.52,
        "cavityDepth": 0.018,
        "cavityBottom": 0.27,
        "cavityHeight": 1.42,
        "frontY": 0.36,
    },
    "expansion-rack": {
        "capacityU": 36,
        "footprint": (2, 2),
        "center": (0.0, -0.28),
        "cavityWidth": 1.56,
        "cavityDepth": 0.018,
        "cavityBottom": 0.27,
        "cavityHeight": 1.52,
        "frontY": 0.15,
    },
    "high-density-rack": {
        "capacityU": 30,
        "footprint": (2, 2),
        "center": (-0.43, -0.30),
        "cavityWidth": 0.60,
        "cavityDepth": 0.018,
        "cavityBottom": 0.27,
        "cavityHeight": 1.66,
        "frontY": 0.15,
    },
}

SERVERS: tuple[dict[str, Any], ...] = (
    {"visualKey": "efficient-server", "family": "efficient", "grade": 1, "requiredU": 2},
    {"visualKey": "basic-server", "family": "balanced", "grade": 1, "requiredU": 4},
    {"visualKey": "compute-server", "family": "compute", "grade": 1, "requiredU": 6},
    {"visualKey": "efficient-server-v2", "family": "efficient", "grade": 2, "requiredU": 4},
    {"visualKey": "efficient-server-v3", "family": "efficient", "grade": 3, "requiredU": 8},
    {"visualKey": "balanced-server-v2", "family": "balanced", "grade": 2, "requiredU": 8},
    {"visualKey": "balanced-server-v3", "family": "balanced", "grade": 3, "requiredU": 16},
    {"visualKey": "compute-server-v2", "family": "compute", "grade": 2, "requiredU": 12},
    {"visualKey": "compute-server-v3", "family": "compute", "grade": 3, "requiredU": 24},
)

DIRECTIONS = (
    ("front", 0.0),
    ("right", 90.0),
    ("back", 180.0),
    ("left", 270.0),
)
ANIMATION_STATES = (
    ("idle", 4, 4),
    ("walk", 8, 8),
    ("sit-idle", 4, 4),
    ("work", 8, 8),
)

RACK_READABLE_FRONT_ROLE = "rack-readable-front"
RACK_AUXILIARY_ROLE = "rack-auxiliary"
RACK_MOUNT_BAY_ROLE = "rack-mount-bay"
RACK_FOREGROUND_ROLE = "rack-foreground-frame-and-rails"
PNG_WRITE_METHOD = "temporary-render-and-staged-replace-v1"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def stable_hash(value: Any) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    ).hexdigest().upper()


def write_bytes_staged(path: Path, payload: bytes) -> None:
    """Prefer atomic replacement, with a bounded in-place Windows fallback."""

    temporary = path.with_name(f".{path.name}.{os.getpid()}.stage")
    try:
        temporary.write_bytes(payload)
        for attempt in range(6):
            try:
                temporary.replace(path)
                return
            except OSError as replacement_error:
                try:
                    path.write_bytes(payload)
                    return
                except OSError:
                    if attempt == 5:
                        raise replacement_error
                    time.sleep(0.05 * (attempt + 1))
    finally:
        temporary.unlink(missing_ok=True)


def write_png_rgba8(path: Path, width: int, height: int, pixels_linear: array) -> None:
    """Encode canonical PNG bytes away from the destination before replacing it."""

    encoded = path.with_name(f".{path.name}.{os.getpid()}.encoded")
    try:
        write_png_rgba8_canonical(encoded, width, height, pixels_linear)
        write_bytes_staged(path, encoded.read_bytes())
    finally:
        encoded.unlink(missing_ok=True)


def normalize_rgba_png(path: Path) -> None:
    """Normalize a Blender render after releasing its image datablock handle."""

    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        width, height = image.size
        pixels = array("f", [0.0]) * (width * height * 4)
        image.pixels.foreach_get(pixels)
    finally:
        bpy.data.images.remove(image)
    write_png_rgba8(path, width, height, pixels)


def downsample_rgba(source_path: Path, target_path: Path, factor: int = 2) -> None:
    """Generic deterministic premultiplied-alpha box downsample.

    The canonical helper is deliberately fixed to its historical 256x205
    common-look canvas.  This package reuses its deterministic PNG writer and
    applies the exact same sampling math to the facility and sheet canvases.
    """

    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    if width % factor or height % factor:
        raise RuntimeError(f"Non-divisible downsample dimensions for {source_path}: {width}x{height}")
    target_width, target_height = width // factor, height // factor
    source_pixels = array("f", [0.0]) * (width * height * 4)
    source.pixels.foreach_get(source_pixels)
    target_pixels = array("f", [0.0]) * (target_width * target_height * 4)
    for target_y in range(target_height):
        for target_x in range(target_width):
            alpha_sum = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            for offset_y in range(factor):
                source_y = target_y * factor + offset_y
                for offset_x in range(factor):
                    source_x = target_x * factor + offset_x
                    index = (source_y * width + source_x) * 4
                    alpha = source_pixels[index + 3]
                    alpha_sum += alpha
                    premultiplied[0] += source_pixels[index] * alpha
                    premultiplied[1] += source_pixels[index + 1] * alpha
                    premultiplied[2] += source_pixels[index + 2] * alpha
            output_index = (target_y * target_width + target_x) * 4
            target_pixels[output_index + 3] = alpha_sum / (factor * factor)
            if alpha_sum > 1e-8:
                target_pixels[output_index] = premultiplied[0] / alpha_sum
                target_pixels[output_index + 1] = premultiplied[1] / alpha_sum
                target_pixels[output_index + 2] = premultiplied[2] / alpha_sum
    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def server_faceplate_cyan_strength(
    red: float,
    green: float,
    blue: float,
    alpha: float,
) -> float | None:
    """Return a semantic status-light score for a sufficiently visible sample."""

    if (
        alpha <= SERVER_FACEPLATE_ALPHA_THRESHOLD
        or green < SERVER_FACEPLATE_STRICT_LED_GREEN_MIN
        or blue < SERVER_FACEPLATE_STRICT_LED_BLUE_MIN
        or green - red < SERVER_FACEPLATE_STRICT_LED_GREEN_DELTA_MIN
        or blue - red < SERVER_FACEPLATE_STRICT_LED_BLUE_DELTA_MIN
        or red > green * SERVER_FACEPLATE_STRICT_LED_SOURCE_RED_TO_GREEN_MAX
    ):
        return None
    return alpha * ((green - red) + (blue - red))


def downsample_server_faceplate_rgba(
    source_path: Path,
    target_path: Path,
    factor: int = 2,
) -> dict[str, Any]:
    """Downsample a native faceplate while retaining its one shared status light.

    Alpha and ordinary color use the same premultiplied box filter as every
    other production asset.  If a 2x sampling box contains a sufficiently
    visible high-chroma cyan source sample, its strongest cyan chroma and the
    block's maximum source alpha are retained.  The selected sample's red
    channel is capped relative to its own green channel before canonical PNG
    encoding so the encoded 1x texel remains cyan.  This semantic mip/detail
    rule is derived entirely from rendered source pixels; it does not paint
    synthetic pixels.
    """

    width, height, source_pixels = load_png_rgba8_bytes(source_path)
    if factor != 2 or width % factor or height % factor:
        raise RuntimeError(
            f"Faceplate semantic downsample requires an even 2x source: {source_path} "
            f"({width}x{height}, factor={factor})"
        )
    target_width, target_height = width // factor, height // factor
    target_pixels = array("f", [0.0]) * (target_width * target_height * 4)
    semantic_candidates: list[
        tuple[float, int, int, int, float, float, float, float]
    ] = []
    for target_top_y in range(target_height):
        for target_x in range(target_width):
            alpha_sum = 0.0
            maximum_alpha = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            strongest_cyan: tuple[float, float, float, float] | None = None
            for offset_y in range(factor):
                source_top_y = target_top_y * factor + offset_y
                for offset_x in range(factor):
                    source_x = target_x * factor + offset_x
                    index = (source_top_y * width + source_x) * 4
                    red_byte, green_byte, blue_byte, alpha_byte = source_pixels[index:index + 4]
                    red = srgb_byte_to_linear(red_byte)
                    green = srgb_byte_to_linear(green_byte)
                    blue = srgb_byte_to_linear(blue_byte)
                    alpha = alpha_byte / 255.0
                    alpha_sum += alpha
                    maximum_alpha = max(maximum_alpha, alpha)
                    premultiplied[0] += red * alpha
                    premultiplied[1] += green * alpha
                    premultiplied[2] += blue * alpha
                    cyan_strength = server_faceplate_cyan_strength(red, green, blue, alpha)
                    if cyan_strength is not None and (
                        strongest_cyan is None or cyan_strength > strongest_cyan[0]
                    ):
                        strongest_cyan = (cyan_strength, red, green, blue)
            target_y = target_height - 1 - target_top_y
            output_index = (target_y * target_width + target_x) * 4
            target_pixels[output_index + 3] = alpha_sum / (factor * factor)
            if alpha_sum > 1e-8:
                target_pixels[output_index] = premultiplied[0] / alpha_sum
                target_pixels[output_index + 1] = premultiplied[1] / alpha_sum
                target_pixels[output_index + 2] = premultiplied[2] / alpha_sum
            if strongest_cyan is not None:
                semantic_candidates.append(
                    (
                        strongest_cyan[0],
                        target_x,
                        target_top_y,
                        output_index,
                        maximum_alpha,
                        strongest_cyan[1],
                        strongest_cyan[2],
                        strongest_cyan[3],
                    )
                )

    # Preserve only the strongest connected one- or two-pixel target mark.  A
    # larger physical source face gives every 2x rack camera enough real LED
    # samples, while this mip rule prevents that source footprint from turning
    # into a conspicuous cyan patch at gameplay-native 1x.
    retained_candidates: list[
        tuple[float, int, int, int, float, float, float, float]
    ] = []
    if semantic_candidates:
        ordered_candidates = sorted(
            semantic_candidates,
            key=lambda candidate: candidate[0],
            reverse=True,
        )
        retained_candidates.append(ordered_candidates[0])
        seed_x = ordered_candidates[0][1]
        seed_y = ordered_candidates[0][2]
        adjacent_candidates = [
            candidate
            for candidate in ordered_candidates[1:]
            if abs(candidate[1] - seed_x) <= 1
            and abs(candidate[2] - seed_y) <= 1
        ]
        retained_candidates.extend(
            adjacent_candidates[
                : SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS - 1
            ]
        )
    retained_output_indices = {
        candidate[3]
        for candidate in retained_candidates
    }
    neutralized_blocks = 0
    for candidate in semantic_candidates:
        output_index = candidate[3]
        if output_index in retained_output_indices:
            continue
        red = target_pixels[output_index]
        green = target_pixels[output_index + 1]
        blue = target_pixels[output_index + 2]
        alpha = target_pixels[output_index + 3]
        if server_faceplate_cyan_strength(red, green, blue, alpha) is None:
            continue
        # Interpolate toward the pixel's own linear-light luma until its
        # red/green ratio is just outside the strict LED predicate.  Blending
        # toward a same-luma gray preserves luminance and alpha exactly while
        # preventing non-retained source-edge blocks from becoming extra LEDs.
        luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue
        ratio = SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN
        denominator = (luma - red) - ratio * (luma - green)
        interpolation = (
            (ratio * green - red) / denominator
            if denominator > 1e-8
            else 1.0
        )
        interpolation = min(1.0, max(0.0, interpolation))
        target_pixels[output_index] = red + (luma - red) * interpolation
        target_pixels[output_index + 1] = (
            green + (luma - green) * interpolation
        )
        target_pixels[output_index + 2] = blue + (luma - blue) * interpolation
        neutralized_blocks += 1

    for (
        _strength,
        _target_x,
        _target_top_y,
        output_index,
        maximum_alpha,
        red,
        green,
        blue,
    ) in retained_candidates:
        target_pixels[output_index + 3] = maximum_alpha
        target_pixels[output_index:output_index + 3] = array(
            "f",
            (
                min(
                    red,
                    green * SERVER_FACEPLATE_STRICT_LED_RED_TO_GREEN_MAX,
                ),
                green,
                blue,
            ),
        )
    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    return {
        "method": SERVER_FACEPLATE_DOWNSAMPLE_METHOD,
        "factor": factor,
        "semanticStrictLedCandidateBlocks": len(semantic_candidates),
        "semanticStrictLedBlocks": len(retained_candidates),
        "semanticStrictLedMaxTargetPixels": (
            SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS
        ),
        "semanticNeutralizedBlocks": neutralized_blocks,
        "semanticNonRetainedCandidateMethod": (
            SERVER_FACEPLATE_SEMANTIC_NEUTRALIZATION_METHOD
        ),
        "semanticNonRetainedLinearRedToGreenMin": (
            SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN
        ),
        "uniformSrgbByteRoundTripExact": all(
            linear_to_srgb_byte(srgb_byte_to_linear(value)) == value
            for value in range(256)
        ),
        "semanticSourcePredicate": {
            "alphaMinExclusive": SERVER_FACEPLATE_ALPHA_THRESHOLD,
            "linearGreenMin": SERVER_FACEPLATE_STRICT_LED_GREEN_MIN,
            "linearBlueMin": SERVER_FACEPLATE_STRICT_LED_BLUE_MIN,
            "linearGreenMinusRedMin": SERVER_FACEPLATE_STRICT_LED_GREEN_DELTA_MIN,
            "linearBlueMinusRedMin": SERVER_FACEPLATE_STRICT_LED_BLUE_DELTA_MIN,
            "linearRedToGreenMaxInclusive": (
                SERVER_FACEPLATE_STRICT_LED_SOURCE_RED_TO_GREEN_MAX
            ),
        },
    }


def crop_rgba_png(
    source_path: Path,
    target_path: Path,
    rect_top_left: tuple[int, int, int, int],
) -> None:
    """Crop an RGBA PNG using the runtime top-left pixel convention."""

    source = bpy.data.images.load(str(source_path), check_existing=False)
    try:
        source_width, source_height = source.size
        source_pixels = array("f", [0.0]) * (source_width * source_height * 4)
        source.pixels.foreach_get(source_pixels)
    finally:
        bpy.data.images.remove(source)
    left, top, width, height = rect_top_left
    if (
        left < 0
        or top < 0
        or width <= 0
        or height <= 0
        or left + width > source_width
        or top + height > source_height
    ):
        raise RuntimeError(
            f"Invalid crop {rect_top_left} for {source_path} ({source_width}x{source_height})"
        )
    target_pixels = array("f", [0.0]) * (width * height * 4)
    source_bottom = source_height - top - height
    for target_y in range(height):
        source_y = source_bottom + target_y
        source_offset = (source_y * source_width + left) * 4
        target_offset = target_y * width * 4
        target_pixels[target_offset:target_offset + width * 4] = source_pixels[
            source_offset:source_offset + width * 4
        ]
    write_png_rgba8(target_path, width, height, target_pixels)


def srgb_hex_to_linear(value: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    channels = [int(value[index:index + 2], 16) / 255.0 for index in (1, 3, 5)]
    linear = [channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4 for channel in channels]
    return (linear[0], linear[1], linear[2], alpha)


def ensure_directories() -> None:
    for path in (
        PUBLIC_ROOT / "facility",
        PUBLIC_ROOT / "equipment",
        PUBLIC_ROOT / "server",
        PUBLIC_ROOT / "character",
        SOURCE_ROOT,
        SOURCE_ROOT / "frames-2x",
    ):
        path.mkdir(parents=True, exist_ok=True)


def reset_file() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.data.scenes.new("Visual_Production_R01")
    if bpy.context.window is not None:
        bpy.context.window.scene = scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    available_looks = {item.name for item in bpy.context.scene.bl_rna.properties["view_settings"].fixed_type.properties.get("look", ()).enum_items} if False else set()
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    scene.display_settings.display_device = "sRGB"
    scene["asset_id"] = "runtime/visual-production-r01"
    scene["package_revision"] = PACKAGE_REVISION
    scene["status"] = "first-pass-integrated"
    scene["projection_anchor"] = "anchor/projection@r03"
    scene["common_material_authority_sha256"] = AUTHORITY_SHA256
    scene["tile_pixels_1x"] = TILE_PIXELS_1X
    scene["character_standing_height_1x"] = 80
    scene["imagegen_used"] = False
    scene["body_shadow_baked"] = False

    world = bpy.data.worlds.new("Visual_Production_R01_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear("#101621")
    background.inputs["Strength"].default_value = 0.18
    scene.world = world
    return scene


def make_collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    return collection


def move_to_collection(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)


def make_material(
    name: str,
    color: str,
    roughness: float,
    specular: float = 0.25,
    metallic: float = 0.0,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = srgb_hex_to_linear(color)
    material["authority_sha256"] = AUTHORITY_SHA256
    material["source_color_srgb"] = color
    node = material.node_tree.nodes.get("Principled BSDF")
    if node is not None:
        node.inputs["Base Color"].default_value = srgb_hex_to_linear(color)
        node.inputs["Roughness"].default_value = roughness
        node.inputs["Metallic"].default_value = metallic
        if "Specular IOR Level" in node.inputs:
            node.inputs["Specular IOR Level"].default_value = specular
        if emission_strength > 0.0:
            if "Emission Color" in node.inputs:
                node.inputs["Emission Color"].default_value = srgb_hex_to_linear(color)
            elif "Emission" in node.inputs:
                node.inputs["Emission"].default_value = srgb_hex_to_linear(color)
            if "Emission Strength" in node.inputs:
                node.inputs["Emission Strength"].default_value = emission_strength
    return material


def material_palette() -> dict[str, bpy.types.Material]:
    return {
        "steel": make_material("R02C01_Powder_Coated_Steel", "#111A23", 0.72, 0.25),
        "graphite": make_material("R02C01_Molded_Graphite", "#0D141C", 0.62, 0.22),
        "blue": make_material("R02C01_Steel_Blue", "#28465D", 0.62, 0.24),
        "aluminum": make_material("R02C01_Anodized_Aluminum", "#6C8290", 0.50, 0.34, 0.18),
        # Installed faceplates are judged at the native game scale.  A solid
        # midtone blue-slate hierarchy keeps the chassis distinct from the
        # empty blue cavity while the accepted foreground rails stay brighter.
        "faceplate_shell": make_material(
            "R01_Faceplate_Midtone_Blue_Slate",
            "#5B6A72",
            0.90,
            0.06,
        ),
        "faceplate_recess": make_material(
            "R01_Faceplate_Vent_Recess",
            "#161B1E",
            0.98,
            0.02,
        ),
        "faceplate_rail": make_material(
            "R01_Faceplate_Horizontal_Edge",
            "#90999E",
            0.82,
            0.10,
        ),
        "faceplate_shelf": make_material(
            "R01_Faceplate_Desaturated_Slate_Shelf",
            "#6F7D84",
            0.86,
            0.08,
        ),
        "faceplate_tab": make_material(
            "R01_Faceplate_Medium_Slate_Tab",
            "#969FA4",
            0.82,
            0.10,
        ),
        "faceplate_screw": make_material(
            "R01_Faceplate_Neutral_Screw",
            "#A5ABAE",
            0.78,
            0.12,
        ),
        "faceplate_control": make_material(
            "R01_Faceplate_Control_Strip",
            "#7D898F",
            0.88,
            0.06,
        ),
        "faceplate_vent": make_material(
            "R01_Faceplate_Vent_Slot",
            "#20282D",
            0.98,
            0.02,
        ),
        "concrete": make_material("R02C01_Concrete_Resin", "#69757D", 0.88, 0.18),
        "glass": make_material("R02C01_Frosted_Glass", "#2E4858", 0.68, 0.20),
        "cyan": make_material("R01_Status_Cyan", "#62D5E8", 0.46, 0.24, 0.0, 2.2),
        "cyan_dim": make_material("R01_Status_Cyan_Dim", "#2D8795", 0.58, 0.22, 0.0, 0.9),
        # The installed faceplate indicator is rendered into very small native
        # rack-profile PNGs.  A dedicated lower-red cyan keeps that one shared
        # control light chromatically legible after AgX and 2x-to-1x filtering,
        # without changing the common cyan used by thumbnails and equipment.
        "faceplate_cyan": make_material(
            "R01_Faceplate_Status_Cyan",
            "#00B8D4",
            0.42,
            0.18,
            0.0,
            0.8,
        ),
        "skin": make_material("Character_C_Skin", "#B78370", 0.78, 0.20),
        "hair": make_material("Character_C_Hair", "#192631", 0.82, 0.18),
        "jacket": make_material("Character_C_Jacket", "#314F63", 0.76, 0.22),
        "shirt": make_material("Character_C_Shirt", "#8AA0AA", 0.80, 0.18),
        "trouser": make_material("Character_C_Trouser", "#1D2A36", 0.80, 0.18),
        "shoe": make_material("Character_C_Shoe", "#0B1117", 0.68, 0.22),
        "badge": make_material("Character_C_Badge", "#67C7D5", 0.52, 0.20, 0.0, 0.45),
    }


def add_bevel(obj: bpy.types.Object, width: float, segments: int = 3) -> None:
    modifier = obj.modifiers.new(name="Production_Bevel", type="BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"


def add_box(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    size: Iterable[float],
    material: bpy.types.Material,
    bevel: float = 0.022,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    center_values = tuple(center)
    size_values = tuple(size)
    bpy.ops.mesh.primitive_cube_add(location=center_values)
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(value / 2.0 for value in size_values)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0:
        add_bevel(obj, min(bevel, min(size_values) * 0.24), 2 if bevel <= 0.012 else 3)
    if parent is not None:
        obj.parent = parent
    return obj


def mark_rack_readability_box(
    obj: bpy.types.Object,
    role: str,
    center: Iterable[float],
    size: Iterable[float],
) -> bpy.types.Object:
    center_values = tuple(float(value) for value in center)
    size_values = tuple(float(value) for value in size)
    obj["rack_readability_role"] = role
    obj["rack_readability_bounds"] = [
        center_values[0] - size_values[0] / 2.0,
        center_values[0] + size_values[0] / 2.0,
        center_values[1] - size_values[1] / 2.0,
        center_values[1] + size_values[1] / 2.0,
        center_values[2] - size_values[2] / 2.0,
        center_values[2] + size_values[2] / 2.0,
    ]
    return obj


def add_uv(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    size: Iterable[float],
    material: bpy.types.Material,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    center_values = tuple(center)
    size_values = tuple(size)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=center_values)
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(value / 2.0 for value in size_values)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    if parent is not None:
        obj.parent = parent
    return obj


def add_cylinder(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    radius: float,
    depth: float,
    material: bpy.types.Material,
    rotation: Iterable[float] = (0.0, 0.0, 0.0),
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=depth, location=tuple(center), rotation=tuple(rotation))
    obj = bpy.context.object
    obj.name = name
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    add_bevel(obj, min(0.012, radius * 0.18), 2)
    if parent is not None:
        obj.parent = parent
    return obj


def add_segment(
    collection: bpy.types.Collection,
    name: str,
    start: Iterable[float],
    end: Iterable[float],
    radius: float,
    material: bpy.types.Material,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    start_vector = Vector(tuple(start))
    end_vector = Vector(tuple(end))
    axis = end_vector - start_vector
    obj = add_cylinder(
        collection,
        name,
        (start_vector + end_vector) / 2.0,
        radius,
        axis.length,
        material,
        parent=parent,
    )
    obj.rotation_euler = Vector((0.0, 0.0, 1.0)).rotation_difference(axis.normalized()).to_euler()
    return obj


def add_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("Common_Camera_R1_Data")
    camera = bpy.data.objects.new("Common_Camera_R1", data)
    scene.collection.objects.link(camera)
    data.type = "ORTHO"
    camera["camera_id"] = "common-camera-r1"
    camera["source_basis_1x"] = SOURCE_BASIS_1X
    camera["runtime_basis_1x"] = RUNTIME_BASIS_1X
    scene.camera = camera
    return camera


def add_lights(scene: bpy.types.Scene) -> None:
    definitions = (
        ("Common_Key_Area", (-3.5, -4.0, 7.0), 850.0, 4.0, "#EAF2FF"),
        ("Common_Fill_Area", (5.0, -1.0, 4.0), 360.0, 3.0, "#D4DFED"),
        ("Common_Rim_Area", (2.0, 5.0, 5.0), 500.0, 3.0, "#BDD7FF"),
    )
    for name, location, energy, size, color in definitions:
        data = bpy.data.lights.new(name, type="AREA")
        data.energy = energy
        data.shape = "DISK"
        data.size = size
        data.color = srgb_hex_to_linear(color)[:3]
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = location
        light.rotation_euler = (Vector((0.0, 0.0, 0.9)) - light.location).to_track_quat("-Z", "Y").to_euler()
        light["rig_id"] = "common-rig-r1"


def configure_camera(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    dimensions_1x: tuple[int, int],
    target: tuple[float, float, float],
) -> None:
    width, height = dimensions_1x
    scene.render.resolution_x = width * 2
    scene.render.resolution_y = height * 2
    # Blender's orthographic scale is the horizontal world span for these
    # landscape canvases.  Width therefore controls the accepted 32/-16
    # projected unit vectors; using height would zoom every non-square canvas.
    camera.data.ortho_scale = width / TILE_PIXEL_DENOMINATOR
    target_vector = Vector(target)
    camera.location = target_vector + CAMERA_DIRECTION * max(12.0, camera.data.ortho_scale * 2.2)
    camera.rotation_euler = (target_vector - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.shift_x = 0.0
    camera.data.shift_y = 0.0
    bpy.context.view_layer.update()


def project_1x(scene: bpy.types.Scene, point: Iterable[float]) -> list[float]:
    ndc = world_to_camera_view(scene, scene.camera, Vector(tuple(point)))
    return [
        round(float(ndc.x) * scene.render.resolution_x / 2.0, 6),
        round((1.0 - float(ndc.y)) * scene.render.resolution_y / 2.0, 6),
    ]


def logical_grid_to_source_world(point: Iterable[float]) -> Vector:
    """Map runtime-logical grid coordinates into the approved source camera.

    The approved Blender camera projects source +X/+Y upward. Runtime tileToIso
    projects logical +X/+Y downward.  Swapping and negating the planar axes
    preserves the approved camera while producing the runtime-positive basis:
    source = (-logical_y, -logical_x, logical_z).
    """

    x, y, z = tuple(point)
    return Vector((-y, -x, z))


def hide_all(render_collections: list[bpy.types.Collection], selected: bpy.types.Collection) -> None:
    for collection in render_collections:
        collection.hide_render = collection != selected


def render_pair(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    render_collections: list[bpy.types.Collection],
    dimensions_1x: tuple[int, int],
    target: tuple[float, float, float],
    one_x: Path,
    two_x: Path,
) -> None:
    hide_all(render_collections, collection)
    configure_camera(scene, scene.camera, dimensions_1x, target)
    render_output = two_x.with_name(f".{two_x.stem}.{os.getpid()}.render{two_x.suffix}")
    try:
        scene.render.filepath = str(render_output)
        bpy.ops.render.render(write_still=True)
        normalize_rgba_png(render_output)
        write_bytes_staged(two_x, render_output.read_bytes())
    finally:
        render_output.unlink(missing_ok=True)
    downsample_rgba(two_x, one_x, factor=2)


def render_server_faceplate_profile_pair(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    render_collections: list[bpy.types.Collection],
    target: tuple[float, float, float],
    one_x: Path,
    two_x: Path,
    preserve_status_mip: bool = True,
) -> dict[str, Any]:
    """Render a rack-projected profile and crop the 1x/2x pair identically.

    The full common-camera canvas is only an authoring intermediate.  Runtime
    receives a tight native image plus a logical 1x offset; no destination
    stretch or nonuniform scale is involved.
    """

    hide_all(render_collections, collection)
    configure_camera(scene, scene.camera, RACK_BODY_CANVAS_1X, target)
    full_two_x = two_x.with_name(f".{two_x.stem}.{os.getpid()}.full{two_x.suffix}")
    full_one_x = one_x.with_name(f".{one_x.stem}.{os.getpid()}.full{one_x.suffix}")
    try:
        scene.render.filepath = str(full_two_x)
        bpy.ops.render.render(write_still=True)
        normalization_record = normalize_faceplate_rgba8_png(full_two_x)
        if preserve_status_mip:
            downsample_record = downsample_server_faceplate_rgba(
                full_two_x,
                full_one_x,
                factor=2,
            )
        else:
            # Visual prototypes must expose the physical render as-is.  They
            # deliberately bypass the package's semantic status-light mip so
            # silhouette and detail size can be judged without pixel rescue.
            downsample_record = downsample_faceplate_rgba8_srgb_linear(
                full_two_x,
                full_one_x,
                factor=2,
            )
        visible = alpha_visible_bounds_1x(full_one_x, SERVER_FACEPLATE_CROP_ALPHA_THRESHOLD)
        padding = SERVER_FACEPLATE_CROP_PADDING_1X
        left = max(0, visible["x"] - padding)
        top = max(0, visible["y"] - padding)
        right = min(RACK_BODY_CANVAS_1X[0], visible["x"] + visible["width"] + padding)
        bottom = min(RACK_BODY_CANVAS_1X[1], visible["y"] + visible["height"] + padding)
        crop_1x = (left, top, right - left, bottom - top)
        crop_2x = tuple(value * 2 for value in crop_1x)
        crop_rgba8_png_bytes(full_one_x, one_x, crop_1x)
        crop_rgba8_png_bytes(full_two_x, two_x, crop_2x)
    finally:
        full_one_x.unlink(missing_ok=True)
        full_two_x.unlink(missing_ok=True)
    return {
        "cropRect1x": {"x": left, "y": top, "width": right - left, "height": bottom - top},
        "dimensions1x": [right - left, bottom - top],
        "colorPipeline": {
            "normalization": normalization_record,
            "downsample": downsample_record,
            "cropMethod": "raw-rgba8-byte-preserving-v1",
        },
    }


def representation(
    stable_asset_id: str,
    resolution: str,
    path: Path,
    dimensions: tuple[int, int],
    orientation: str | None = None,
) -> dict[str, Any]:
    relative = path.relative_to(REPO_ROOT / "public").as_posix()
    orientation_segment = f"{orientation}::" if orientation is not None else ""
    return {
        "resolution": resolution,
        "pixelScale": 1 if resolution == "1x" else 2,
        "textureKey": f"llm.visual::{stable_asset_id}::{PACKAGE_REVISION}::{orientation_segment}{resolution}",
        "publicUrl": f"/{relative}",
        "sha256": sha256(path),
        "dimensions": [dimensions[0], dimensions[1]],
    }


def asset_paths(category: str, visual_key: str) -> tuple[Path, Path]:
    directory = PUBLIC_ROOT / category
    return directory / f"{visual_key}_1x.png", directory / f"{visual_key}_2x.png"


def placeable_asset_paths(visual_key: str, orientation: str) -> tuple[Path, Path]:
    file_stem = visual_key if orientation == "o000" else f"{visual_key}_{orientation}"
    return asset_paths("equipment", file_stem)


def rack_foreground_asset_paths(visual_key: str, orientation: str) -> tuple[Path, Path]:
    orientation_segment = "" if orientation == "o000" else f"_{orientation}"
    return asset_paths("equipment", f"{visual_key}_foreground{orientation_segment}")


def server_faceplate_profile_asset_paths(
    visual_key: str,
    rack_visual_key: str,
    orientation: str,
) -> tuple[Path, Path]:
    return asset_paths(
        "server",
        f"{visual_key}_faceplate_{rack_visual_key}_{orientation}",
    )


def build_facility(
    scene: bpy.types.Scene,
    definition: dict[str, Any],
    palette: dict[str, bpy.types.Material],
) -> bpy.types.Collection:
    visual_key = definition["visualKey"]
    width, height = definition["footprint"]
    collection = make_collection(scene, f"FACILITY_{visual_key.upper().replace('-', '_')}")
    root = bpy.data.objects.new(f"Facility_{visual_key}_Root", None)
    collection.objects.link(root)
    root["visual_key"] = visual_key
    root["stable_asset_id"] = f"facility/{visual_key}-shell"
    root["logical_footprint"] = f"{width}x{height}"
    root["gameplay_topology_changed"] = False
    root.rotation_euler[2] = math.radians(90.0)
    root.scale.x = -1.0
    root["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"
    root["projected_screen_basis_1x"] = "runtime-positive:[[32,16],[-32,16]]"

    accent = make_material(f"Facility_{visual_key}_Accent", definition["accent"], 0.60, 0.25, 0.08)
    floor = add_box(collection, f"{visual_key}_Floor_Slab", (width / 2, height / 2, 0.025), (width, height, 0.05), palette["blue"], 0.012, root)
    floor["module_role"] = "base-surface"
    for index in range(1, width):
        seam = add_box(collection, f"{visual_key}_Floor_Seam_X_{index:02d}", (index, height / 2, 0.058), (0.018, height - 0.03, 0.012), palette["steel"], 0.0, root)
        seam["module_role"] = "tile-seam"
    for index in range(1, height):
        seam = add_box(collection, f"{visual_key}_Floor_Seam_Y_{index:02d}", (width / 2, index, 0.059), (width - 0.03, 0.018, 0.012), palette["steel"], 0.0, root)
        seam["module_role"] = "tile-seam"

    wall_height = 1.62
    wall_thickness = 0.18
    front_height = 0.46
    add_box(collection, f"{visual_key}_Back_Wall_X", (wall_thickness / 2, height / 2, wall_height / 2), (wall_thickness, height, wall_height), palette["concrete"], 0.022, root)
    add_box(collection, f"{visual_key}_Back_Wall_Y", (width / 2, wall_thickness / 2, wall_height / 2), (width, wall_thickness, wall_height), palette["concrete"], 0.022, root)
    add_box(collection, f"{visual_key}_Front_Plinth_X", (width - wall_thickness / 2, height / 2, front_height / 2), (wall_thickness, height, front_height), palette["steel"], 0.022, root)
    add_box(collection, f"{visual_key}_Front_Plinth_Y", (width / 2, height - wall_thickness / 2, front_height / 2), (width, wall_thickness, front_height), palette["steel"], 0.022, root)

    for axis, length in (("X", height), ("Y", width)):
        for index in range(0, length + 1, 2):
            if axis == "X":
                center = (0.105, min(float(index), height - 0.06), wall_height / 2)
                size = (0.045, 0.09, wall_height + 0.04)
            else:
                center = (min(float(index), width - 0.06), 0.105, wall_height / 2)
                size = (0.09, 0.045, wall_height + 0.04)
            add_box(collection, f"{visual_key}_Wall_Frame_{axis}_{index:02d}", center, size, palette["steel"], 0.010, root)

    add_box(collection, f"{visual_key}_Back_Accent_X", (0.205, height / 2, 1.16), (0.035, height - 0.22, 0.13), accent, 0.010, root)
    add_box(collection, f"{visual_key}_Back_Accent_Y", (width / 2, 0.205, 1.16), (width - 0.22, 0.035, 0.13), accent, 0.010, root)
    add_box(collection, f"{visual_key}_Inner_Corner_Post", (0.15, 0.15, wall_height / 2), (0.25, 0.25, wall_height + 0.12), palette["aluminum"], 0.028, root)
    add_box(collection, f"{visual_key}_Front_Corner_Cap", (width - 0.12, height - 0.12, front_height / 2), (0.24, 0.24, front_height + 0.08), accent, 0.028, root)

    panel_step = max(3, int(round(max(width, height) / 5)))
    for index in range(panel_step, width, panel_step):
        add_box(collection, f"{visual_key}_Wall_Infill_Y_{index:02d}", (index, 0.204, 0.78), (0.62, 0.025, 0.46), palette["glass"], 0.010, root)
    for index in range(panel_step, height, panel_step):
        add_box(collection, f"{visual_key}_Wall_Infill_X_{index:02d}", (0.204, index, 0.78), (0.025, 0.62, 0.46), palette["glass"], 0.010, root)
    return collection


def rack_shell(
    body_collection: bpy.types.Collection,
    foreground_collection: bpy.types.Collection,
    body_root: bpy.types.Object,
    foreground_root: bpy.types.Object,
    prefix: str,
    center: tuple[float, float],
    size: tuple[float, float],
    height: float,
    palette: dict[str, bpy.types.Material],
    bay_index: int,
) -> None:
    """Build a genuinely empty rack shell plus a separately rendered front frame.

    The body layer owns the recessed cavity, side/top panels, and plinth.  The
    foreground layer owns only thin posts, rails, tick marks, and fasteners so
    runtime-installed server faceplates can sit between the two renders.
    """

    cx, cy = center
    sx, sy = size
    front_y = cy + sy / 2.0
    base_z = 0.10
    cavity_bottom = base_z + 0.17
    cavity_top = base_z + height - 0.13
    cavity_height = cavity_top - cavity_bottom
    cavity_width = sx - 0.20
    panel_thickness = 0.10

    add_box(
        body_collection,
        f"{prefix}_Plinth",
        (cx, cy, 0.06),
        (sx + 0.10, sy + 0.10, 0.12),
        palette["steel"],
        0.022,
        body_root,
    )
    # A recessed back wall supplies depth without pretending that servers are
    # installed.  No module rectangles or status LEDs are baked into this layer.
    add_box(
        body_collection,
        f"{prefix}_RecessedBack",
        (cx, cy - sy / 2.0 + 0.075, base_z + height / 2.0),
        (cavity_width, 0.075, height - 0.18),
        palette["graphite"],
        0.008,
        body_root,
    )
    for side, x in (("Left", cx - sx / 2.0 + panel_thickness / 2.0), ("Right", cx + sx / 2.0 - panel_thickness / 2.0)):
        add_box(
            body_collection,
            f"{prefix}_{side}SidePanel",
            (x, cy, base_z + height / 2.0),
            (panel_thickness, sy, height),
            palette["steel"],
            0.018,
            body_root,
        )
    add_box(
        body_collection,
        f"{prefix}_TopShell",
        (cx, cy, base_z + height - 0.045),
        (sx, sy, 0.09),
        palette["aluminum"],
        0.016,
        body_root,
    )
    add_box(
        body_collection,
        f"{prefix}_BottomShelf",
        (cx, cy, cavity_bottom - 0.035),
        (sx - 0.10, sy, 0.07),
        palette["steel"],
        0.012,
        body_root,
    )

    # Hidden geometry is the Blender-authored source of runtime mount metadata.
    # It is a shallow volume instead of a painted pixel rectangle.
    mount_center = (cx, front_y - 0.025, cavity_bottom + cavity_height / 2.0)
    mount_size = (cavity_width, 0.018, cavity_height)
    mount = add_box(
        body_collection,
        f"{prefix}_MountBay_{bay_index}",
        mount_center,
        mount_size,
        palette["graphite"],
        0.0,
        body_root,
    )
    mount.hide_render = True
    mount.display_type = "WIRE"
    mount["rack_layer_role"] = RACK_MOUNT_BAY_ROLE
    mount["rack_mount_bay_index"] = bay_index
    mark_rack_readability_box(mount, RACK_READABLE_FRONT_ROLE, mount_center, mount_size)

    frame_depth = 0.07
    frame_y = front_y + 0.018
    post_width = 0.075
    for side, x in (("Left", cx - sx / 2.0 + 0.055), ("Right", cx + sx / 2.0 - 0.055)):
        post = add_box(
            foreground_collection,
            f"{prefix}_{side}ForegroundPost",
            (x, frame_y, base_z + height / 2.0),
            (post_width, frame_depth, height - 0.10),
            palette["aluminum"],
            0.010,
            foreground_root,
        )
        post["rack_layer_role"] = RACK_FOREGROUND_ROLE
    for rail_name, z in (("Top", cavity_top + 0.045), ("Bottom", cavity_bottom - 0.045)):
        rail = add_box(
            foreground_collection,
            f"{prefix}_{rail_name}ForegroundRail",
            (cx, frame_y, z),
            (sx - 0.08, frame_depth, 0.075),
            palette["aluminum"],
            0.009,
            foreground_root,
        )
        rail["rack_layer_role"] = RACK_FOREGROUND_ROLE

    # Small paired rack-unit ticks and fasteners make the overlay read as a
    # physical rail system while leaving the bay center transparent.
    tick_count = 12
    for tick_index in range(tick_count):
        z = cavity_bottom + (tick_index + 0.5) * cavity_height / tick_count
        for side, x in (("L", cx - sx / 2.0 + 0.095), ("R", cx + sx / 2.0 - 0.095)):
            tick = add_box(
                foreground_collection,
                f"{prefix}_UTick_{side}_{tick_index:02d}",
                (x, frame_y + 0.040, z),
                (0.040, 0.018, 0.022),
                palette["blue"] if tick_index % 3 == 0 else palette["steel"],
                0.003,
                foreground_root,
            )
            tick["rack_layer_role"] = RACK_FOREGROUND_ROLE
    for corner_index, (x, z) in enumerate((
        (cx - sx / 2.0 + 0.055, cavity_bottom),
        (cx + sx / 2.0 - 0.055, cavity_bottom),
        (cx - sx / 2.0 + 0.055, cavity_top),
        (cx + sx / 2.0 - 0.055, cavity_top),
    )):
        fastener = add_box(
            foreground_collection,
            f"{prefix}_Fastener_{corner_index}",
            (x, frame_y + 0.052, z),
            (0.026, 0.014, 0.026),
            palette["cyan_dim"],
            0.003,
            foreground_root,
        )
        fastener["rack_layer_role"] = RACK_FOREGROUND_ROLE


def build_placeable(
    scene: bpy.types.Scene,
    definition: dict[str, Any],
    palette: dict[str, bpy.types.Material],
) -> tuple[bpy.types.Collection, bpy.types.Collection | None]:
    visual_key = definition["visualKey"]
    width, height = definition["footprint"]
    collection = make_collection(scene, f"PLACEABLE_{visual_key.upper().replace('-', '_')}")
    root = bpy.data.objects.new(f"Placeable_{visual_key}_Root", None)
    collection.objects.link(root)
    footprint_center = ((width - 1) / 2.0, (height - 1) / 2.0)
    source_center = logical_grid_to_source_world((footprint_center[0], footprint_center[1], 0.0))
    root.location = source_center
    root.rotation_euler[2] = math.radians(90.0)
    root.scale.x = -1.0
    root["visual_key"] = visual_key
    root["stable_asset_id"] = f"equipment/{visual_key}"
    root["orientation"] = "o000"
    root["body_shadow_baked"] = False
    root["domain_origin_logical"] = [0.0, 0.0, 0.0]
    root["logical_footprint_center"] = footprint_center
    root["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"

    foreground_collection: bpy.types.Collection | None = None
    foreground_root: bpy.types.Object | None = None
    if definition["kind"] == "rack":
        foreground_collection = make_collection(scene, f"RACK_FOREGROUND_{visual_key.upper().replace('-', '_')}")
        foreground_root = bpy.data.objects.new(f"Placeable_{visual_key}_Foreground_Root", None)
        foreground_collection.objects.link(foreground_root)
        foreground_root.location = source_center
        foreground_root.rotation_euler[2] = math.radians(90.0)
        foreground_root.scale.x = -1.0
        foreground_root["visual_key"] = visual_key
        foreground_root["stable_asset_id"] = f"equipment/{visual_key}/foreground-frame"
        foreground_root["orientation"] = "o000"
        foreground_root["body_shadow_baked"] = False
        foreground_root["domain_origin_logical"] = [0.0, 0.0, 0.0]
        foreground_root["logical_footprint_center"] = footprint_center
        foreground_root["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"

    if definition["kind"] == "rack":
        assert foreground_collection is not None and foreground_root is not None
        if definition["tier"] == 1:
            rack_shell(
                collection,
                foreground_collection,
                root,
                foreground_root,
                "BasicRack",
                (0.0, 0.0),
                (1.72, 0.72),
                1.72,
                palette,
                0,
            )
        elif definition["tier"] == 2:
            rack_shell(
                collection,
                foreground_collection,
                root,
                foreground_root,
                "ExpansionRack",
                (0.0, -0.28),
                (1.76, 0.86),
                1.82,
                palette,
                0,
            )
            bridge_center = (0.0, -0.76, 2.03)
            bridge_size = (1.76, 0.20, 0.20)
            service_bridge = add_box(
                collection,
                "ExpansionRack_RearServiceBridge",
                bridge_center,
                bridge_size,
                palette["blue"],
                0.025,
                root,
            )
            mark_rack_readability_box(service_bridge, RACK_AUXILIARY_ROLE, bridge_center, bridge_size)
            for index, x in enumerate((-0.48, 0.0, 0.48)):
                marker_center = (x, -0.648, 2.035)
                marker_size = (0.24, 0.024, 0.07)
                marker = add_box(
                    collection,
                    f"ExpansionRack_ServiceBridgeVent_{index}",
                    marker_center,
                    marker_size,
                    palette["graphite"],
                    0.006,
                    root,
                )
                mark_rack_readability_box(marker, RACK_AUXILIARY_ROLE, marker_center, marker_size)
        else:
            for column, x in enumerate((-0.43, 0.43)):
                rack_shell(
                    collection,
                    foreground_collection,
                    root,
                    foreground_root,
                    f"HighDensityRack{column}",
                    (x, -0.30),
                    (0.80, 0.90),
                    1.96,
                    palette,
                    column,
                )
            spine_center = (0.90, -0.37, 2.25)
            spine_size = (0.12, 0.76, 0.20)
            cooling_spine = add_box(
                collection,
                "HighDensityRack_RaisedSideCoolingSpine",
                spine_center,
                spine_size,
                palette["aluminum"],
                0.024,
                root,
            )
            mark_rack_readability_box(cooling_spine, RACK_AUXILIARY_ROLE, spine_center, spine_size)
            for index, y in enumerate((-0.63, -0.50, -0.37, -0.24, -0.11)):
                slot_center = (0.972, y, 2.25)
                slot_size = (0.024, 0.08, 0.08)
                slot = add_box(
                    collection,
                    f"HighDensityRack_RaisedSideCoolingSlot_{index}",
                    slot_center,
                    slot_size,
                    palette["glass"],
                    0.006,
                    root,
                )
                mark_rack_readability_box(slot, RACK_AUXILIARY_ROLE, slot_center, slot_size)
    else:
        add_box(collection, "PCStation_DeskTop", (0.0, 0.05, 0.78), (1.72, 0.86, 0.12), palette["concrete"], 0.028, root)
        for x in (-0.70, 0.70):
            add_box(collection, f"PCStation_Leg_{x}", (x, 0.22, 0.39), (0.10, 0.56, 0.72), palette["steel"], 0.018, root)
        add_box(collection, "PCStation_Monitor", (0.0, -0.02, 1.26), (0.88, 0.10, 0.54), palette["graphite"], 0.028, root)
        add_box(collection, "PCStation_Screen", (0.0, 0.038, 1.27), (0.74, 0.022, 0.40), palette["glass"], 0.010, root)
        add_box(collection, "PCStation_ScreenGlow", (-0.19, 0.053, 1.32), (0.26, 0.010, 0.055), palette["cyan_dim"], 0.004, root)
        add_box(collection, "PCStation_MonitorStand", (0.0, 0.02, 0.96), (0.12, 0.20, 0.34), palette["aluminum"], 0.016, root)
        add_box(collection, "PCStation_Keyboard", (0.0, 0.35, 0.87), (0.66, 0.26, 0.055), palette["graphite"], 0.012, root)
        add_box(collection, "PCStation_Tower", (0.58, 0.24, 1.03), (0.35, 0.52, 0.64), palette["steel"], 0.024, root)
        add_box(collection, "PCStation_TowerVent", (0.58, 0.512, 1.06), (0.22, 0.025, 0.32), palette["glass"], 0.008, root)
        for index in range(3):
            add_box(collection, f"PCStation_TowerLED_{index}", (0.47 + index * 0.08, 0.531, 1.31), (0.035, 0.015, 0.035), palette["cyan" if index == 0 else "cyan_dim"], 0.004, root)
        add_box(collection, "PCStation_StoolBase", (0.0, 0.78, 0.12), (0.58, 0.48, 0.10), palette["steel"], 0.028, root)
        add_uv(collection, "PCStation_StoolSeat", (0.0, 0.76, 0.48), (0.62, 0.48, 0.18), palette["blue"], root)
        add_cylinder(collection, "PCStation_StoolPost", (0.0, 0.76, 0.30), 0.07, 0.34, palette["aluminum"], parent=root)
    return collection, foreground_collection


def placeable_orientations(definition: dict[str, Any]) -> tuple[str, ...]:
    if definition["rotationPolicy"] == "furniture-orientations":
        return PLACEABLE_ORIENTATIONS
    return ("o000",)


def configure_placeable_orientation(
    collection: bpy.types.Collection,
    footprint: tuple[int, int],
    orientation: str,
) -> tuple[int, int]:
    root = next(obj for obj in collection.objects if obj.name.startswith("Placeable_") and obj.name.endswith("_Root"))
    width, height = footprint
    if orientation == "o000":
        oriented_footprint = (width, height)
        source_rotation_degrees = 90.0
    elif orientation == "o090":
        oriented_footprint = (height, width)
        # Runtime o090 is the rigid logical transform (x,y)->(y,width-1-x).
        # Conjugating that -90 degree turn through source=(-logicalY,-logicalX)
        # produces a +90 degree source-space turn from the o000 root.
        source_rotation_degrees = 180.0
    else:
        raise ValueError(f"Unsupported placeable orientation: {orientation}")
    oriented_center = (
        (oriented_footprint[0] - 1) / 2.0,
        (oriented_footprint[1] - 1) / 2.0,
    )
    root.location = logical_grid_to_source_world((oriented_center[0], oriented_center[1], 0.0))
    root.rotation_euler[2] = math.radians(source_rotation_degrees)
    root["orientation"] = orientation
    root["logical_footprint_center"] = oriented_center
    bpy.context.view_layer.update()
    return oriented_footprint


def convex_hull_2d(points: Iterable[tuple[float, float]]) -> list[tuple[float, float]]:
    unique = sorted(set(points))
    if len(unique) <= 1:
        return unique

    def cross(
        origin: tuple[float, float],
        first: tuple[float, float],
        second: tuple[float, float],
    ) -> float:
        return (
            (first[0] - origin[0]) * (second[1] - origin[1])
            - (first[1] - origin[1]) * (second[0] - origin[0])
        )

    lower: list[tuple[float, float]] = []
    for point in unique:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0.0:
            lower.pop()
        lower.append(point)
    upper: list[tuple[float, float]] = []
    for point in reversed(unique):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0.0:
            upper.pop()
        upper.append(point)
    return lower[:-1] + upper[:-1]


def projected_readability_box(
    scene: bpy.types.Scene,
    obj: bpy.types.Object,
    depsgraph: bpy.types.Depsgraph,
) -> dict[str, Any]:
    evaluated = obj.evaluated_get(depsgraph)
    screen_points: list[tuple[float, float]] = []
    camera_depths: list[float] = []
    for corner in evaluated.bound_box:
        world_corner = evaluated.matrix_world @ Vector(corner)
        projected = world_to_camera_view(scene, scene.camera, world_corner)
        screen_points.append((float(projected.x), float(projected.y)))
        camera_depths.append(float(projected.z))
    return {
        "screenHull": convex_hull_2d(screen_points),
        "minimumCameraDepth": min(camera_depths),
        "maximumCameraDepth": max(camera_depths),
    }


def convex_polygons_overlap(first: list[tuple[float, float]], second: list[tuple[float, float]]) -> bool:
    tolerance = 0.0000001
    for polygon in (first, second):
        for index, start in enumerate(polygon):
            end = polygon[(index + 1) % len(polygon)]
            axis = (-(end[1] - start[1]), end[0] - start[0])
            first_projection = [point[0] * axis[0] + point[1] * axis[1] for point in first]
            second_projection = [point[0] * axis[0] + point[1] * axis[1] for point in second]
            if (
                max(first_projection) <= min(second_projection) + tolerance
                or max(second_projection) <= min(first_projection) + tolerance
            ):
                return False
    return True


def rack_front_readability_record(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
) -> dict[str, Any] | None:
    readable_fronts = [
        obj for obj in collection.objects
        if obj.get("rack_readability_role") == RACK_READABLE_FRONT_ROLE
    ]
    auxiliaries = [
        obj for obj in collection.objects
        if obj.get("rack_readability_role") == RACK_AUXILIARY_ROLE
    ]
    if not readable_fronts or not auxiliaries:
        return None

    depsgraph = bpy.context.evaluated_depsgraph_get()
    projected_fronts = [
        (obj, projected_readability_box(scene, obj, depsgraph))
        for obj in readable_fronts
    ]
    projected_auxiliaries = [
        (obj, projected_readability_box(scene, obj, depsgraph))
        for obj in auxiliaries
    ]
    blocking_names: set[str] = set()
    for auxiliary, auxiliary_projection in projected_auxiliaries:
        for _readable_front, front_projection in projected_fronts:
            auxiliary_reaches_camera_side = (
                auxiliary_projection["minimumCameraDepth"]
                < front_projection["maximumCameraDepth"] - 0.000001
            )
            overlaps_front_on_screen = convex_polygons_overlap(
                auxiliary_projection["screenHull"],
                front_projection["screenHull"],
            )
            if auxiliary_reaches_camera_side and overlaps_front_on_screen:
                blocking_names.add(auxiliary.name)

    return {
        "projectionMethod": "evaluated-world-bounds-through-common-camera",
        "frontFaceCount": len(readable_fronts),
        "auxiliaryCount": len(auxiliaries),
        "blockingAuxiliaryNames": sorted(blocking_names),
        "frontFacesUnobstructed": not blocking_names,
    }


def rack_mount_bay_records(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    origin_1x: list[float],
) -> list[dict[str, Any]]:
    """Project authored bay volumes into rack-position-relative 1x rectangles."""

    depsgraph = bpy.context.evaluated_depsgraph_get()
    records: list[dict[str, Any]] = []
    mount_objects = sorted(
        (
            obj for obj in collection.objects
            if obj.get("rack_layer_role") == RACK_MOUNT_BAY_ROLE
        ),
        key=lambda obj: int(obj["rack_mount_bay_index"]),
    )
    for obj in mount_objects:
        evaluated = obj.evaluated_get(depsgraph)
        projected = [
            project_1x(scene, evaluated.matrix_world @ Vector(corner))
            for corner in evaluated.bound_box
        ]
        minimum_x = min(point[0] for point in projected)
        maximum_x = max(point[0] for point in projected)
        minimum_y = min(point[1] for point in projected)
        maximum_y = max(point[1] for point in projected)
        records.append({
            "bayIndex": int(obj["rack_mount_bay_index"]),
            "x": round(minimum_x - origin_1x[0], 6),
            "y": round(minimum_y - origin_1x[1], 6),
            "width": round(maximum_x - minimum_x, 6),
            "height": round(maximum_y - minimum_y, 6),
        })
    return records


def build_server(scene: bpy.types.Scene, definition: dict[str, Any], palette: dict[str, bpy.types.Material]) -> bpy.types.Collection:
    visual_key = definition["visualKey"]
    family = definition["family"]
    grade = definition["grade"]
    collection = make_collection(scene, f"SERVER_{visual_key.upper().replace('-', '_')}")
    root = bpy.data.objects.new(f"Server_{visual_key}_Root", None)
    collection.objects.link(root)
    root["visual_key"] = visual_key
    root["stable_asset_id"] = f"server/{visual_key}"
    root["chassis_family"] = "R01-common-1U-family"
    root["grade"] = grade

    base_depth = {"efficient": 0.62, "balanced": 0.72, "compute": 0.82}[family]
    face_material = palette["blue"] if family == "efficient" else palette["steel"]
    add_box(collection, f"{visual_key}_Chassis", (0.0, 0.0, 0.18), (1.82, base_depth, 0.34), face_material, 0.028, root)
    add_box(collection, f"{visual_key}_FrontPanel", (0.0, -base_depth / 2 - 0.025, 0.18), (1.72, 0.045, 0.25), palette["graphite"], 0.010, root)
    bay_count = {"efficient": 3, "balanced": 4, "compute": 5}[family] + grade - 1
    bay_width = 1.20 / bay_count
    for index in range(bay_count):
        x = -0.60 + bay_width / 2 + index * bay_width
        add_box(collection, f"{visual_key}_Bay_{index}", (x, -base_depth / 2 - 0.052, 0.17), (bay_width - 0.035, 0.018, 0.15), palette["blue"] if index % 3 == 0 else palette["steel"], 0.006, root)
    vent_rows = grade + (1 if family == "compute" else 0)
    for row in range(vent_rows):
        z = 0.12 + row * 0.07
        for index in range(4 + grade):
            x = 0.46 + index * 0.095
            add_box(collection, f"{visual_key}_Vent_{row}_{index}", (x, -base_depth / 2 - 0.054, z), (0.055, 0.016, 0.025), palette["aluminum"], 0.003, root)
    led_count = grade + (2 if family == "compute" else 1)
    for index in range(led_count):
        add_box(collection, f"{visual_key}_LED_{index}", (-0.78 + index * 0.07, -base_depth / 2 - 0.065, 0.26), (0.025, 0.012, 0.025), palette["cyan" if index == 0 else "cyan_dim"], 0.003, root)
    add_box(collection, f"{visual_key}_TopRail", (0.0, 0.01, 0.37), (1.72, base_depth - 0.08, 0.045), palette["aluminum"], 0.010, root)
    return collection


def mark_server_faceplate_component(
    obj: bpy.types.Object,
    role: str,
) -> bpy.types.Object:
    obj[SERVER_FACEPLATE_STRUCTURE_ROLE] = role
    return obj


def compatible_rack_visual_keys(definition: dict[str, Any]) -> tuple[str, ...]:
    return tuple(
        rack_visual_key
        for rack_visual_key, rack_profile in RACK_PROFILES.items()
        if definition["requiredU"] <= rack_profile["capacityU"]
    )


def build_server_faceplate_profile(
    scene: bpy.types.Scene,
    definition: dict[str, Any],
    rack_visual_key: str,
    palette: dict[str, bpy.types.Material],
) -> bpy.types.Collection:
    """Build one coherent server chassis at the rack profile's physical U size."""

    visual_key = definition["visualKey"]
    family = definition["family"]
    grade = definition["grade"]
    required_u = definition["requiredU"]
    rack_profile = RACK_PROFILES[rack_visual_key]
    capacity_u = rack_profile["capacityU"]
    profile_token = f"{visual_key}_{rack_visual_key}".upper().replace("-", "_")
    collection = make_collection(scene, f"SERVER_FACEPLATE_PROFILE_{profile_token}")
    root = bpy.data.objects.new(f"ServerFaceplateProfile_{visual_key}_{rack_visual_key}_Root", None)
    collection.objects.link(root)
    footprint = rack_profile["footprint"]
    footprint_center = ((footprint[0] - 1) / 2.0, (footprint[1] - 1) / 2.0)
    root.location = logical_grid_to_source_world((footprint_center[0], footprint_center[1], 0.0))
    root.rotation_euler[2] = math.radians(90.0)
    root.scale.x = -1.0
    root["visual_key"] = visual_key
    root["rack_visual_key"] = rack_visual_key
    root["stable_asset_id"] = f"server/{visual_key}/rack-faceplate-profile/{rack_visual_key}"
    root["rack_layer_role"] = "server-faceplate"
    root["orientation"] = "o000"
    root["presentation"] = "rack-projected-tight-native-single-chassis"
    root["authored_required_u"] = required_u
    root["reference_bay_capacity_u"] = capacity_u
    root["reference_bay_index"] = 0
    root["mount_profile_id"] = f"{rack_visual_key}::bay-0::{capacity_u}u"
    root["topology_contract"] = "one-shell-two-ears-one-control-two-handles-one-to-three-fields"

    cx, _cy = rack_profile["center"]
    cavity_width = rack_profile["cavityWidth"]
    occupied_height = rack_profile["cavityHeight"] * required_u / capacity_u
    authored_bottom = rack_profile["cavityBottom"]
    authored_top = authored_bottom + occupied_height
    maximum_front_depth = 0.024
    # Keep the facade's projected width native to the bay after accounting for
    # the slightly deeper mounting ears.  For U intervals tall enough to carry
    # the fixed isometric planar span, also fit the projected height inside the
    # runtime occupied rectangle without any image scaling.
    facade_width = (
        cavity_width
        - (maximum_front_depth - rack_profile["cavityDepth"])
        - 0.018
    )
    full_bay_height_1x = (
        16.0 * (cavity_width + rack_profile["cavityDepth"])
        + VERTICAL_PIXELS_PER_WORLD_1X * rack_profile["cavityHeight"]
    )
    full_bay_planar_span_1x = (
        16.0 * (cavity_width + rack_profile["cavityDepth"])
    )
    full_bay_vertical_span_1x = (
        full_bay_height_1x - full_bay_planar_span_1x
    )
    target_occupied_height_1x = (
        full_bay_planar_span_1x
        + full_bay_vertical_span_1x * required_u / capacity_u
    )
    planar_height_1x = 16.0 * (facade_width + maximum_front_depth)
    fitted_world_height = max(
        0.025,
        (target_occupied_height_1x - planar_height_1x - 1.0) / VERTICAL_PIXELS_PER_WORLD_1X,
    )
    chassis_height = min(occupied_height * 0.98, fitted_world_height)
    center_z = authored_bottom + occupied_height / 2.0
    front_y = rack_profile["frontY"] - 0.004
    ear_width = max(0.018, min(0.040, facade_width * 0.045))
    chassis_width = facade_width - ear_width * 1.55

    # The authored 4U envelope remains physically occupied, but this nearly
    # black, shallow backplate merges with the rack cavity instead of reading
    # as a portrait-oriented door panel.
    shell = add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_OuterChassisShell",
        (cx, front_y, center_z),
        (chassis_width, 0.010, chassis_height),
        palette["faceplate_shell"],
        0.0,
        root,
    )
    mark_server_faceplate_component(shell, "outer-chassis-shell")
    chassis_edge_height = min(
        max(0.016, chassis_height * 0.045),
        chassis_height * 0.25,
    )
    for vertical, z in (
        (
            "Top",
            center_z + chassis_height / 2.0 - chassis_edge_height / 2.0,
        ),
        (
            "Bottom",
            center_z - chassis_height / 2.0 + chassis_edge_height / 2.0,
        ),
    ):
        add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_{vertical}ChassisBoundary",
            (cx, front_y + 0.012, z),
            (chassis_width * 0.97, 0.006, chassis_edge_height),
            palette["faceplate_rail"],
            min(0.002, chassis_edge_height * 0.08),
            root,
        )

    for side, x in (
        ("Left", cx - facade_width / 2.0 + ear_width / 2.0),
        ("Right", cx + facade_width / 2.0 - ear_width / 2.0),
    ):
        ear = add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_{side}MountEar",
            (x, front_y, center_z),
            (ear_width, 0.014, chassis_height * 0.96),
            palette["faceplate_recess"],
            0.001,
            root,
        )
        mark_server_faceplate_component(ear, "mount-ear")
        for vertical, z in (
            ("Upper", center_z + chassis_height * 0.42),
            ("Lower", center_z - chassis_height * 0.42),
        ):
            add_box(
                collection,
                f"{visual_key}_{rack_visual_key}_{side}{vertical}MountScrew",
                (x, front_y + 0.010, z),
                (0.010, 0.004, 0.010),
                palette["faceplate_screw"],
                0.001,
                root,
            )

    # Readable hardware is grouped into three broad horizontal functions within
    # one continuous midtone chassis: upper vent, middle caddies, and lower
    # controls.  Strong top/bottom edges keep the 1x result from reading as an
    # empty recess while avoiding a bright vertical door-like perimeter.
    shelf_width = chassis_width * 0.88
    shelf_height = chassis_height * 0.23
    shelf_z = center_z + chassis_height * 0.015
    add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_HorizontalEquipmentShelf",
        (cx, front_y + 0.010, shelf_z),
        (shelf_width, 0.018, shelf_height),
        palette["faceplate_shelf"],
        min(0.002, shelf_height * 0.025),
        root,
    )
    shelf_lip_height = max(0.010, min(shelf_height * 0.08, 0.014))
    for vertical, z in (
        ("Top", shelf_z + shelf_height / 2.0 - shelf_lip_height / 2.0),
        ("Bottom", shelf_z - shelf_height / 2.0 + shelf_lip_height / 2.0),
    ):
        add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_{vertical}ChassisLip",
            (cx, front_y + 0.020, z),
            (shelf_width * 0.94, 0.006, shelf_lip_height),
            palette["faceplate_rail"],
            0.001,
            root,
        )

    # Two short release tabs share the shelf datum.  They retain the required
    # handle topology without introducing any vertical pull or perimeter bar.
    handle_width = max(0.060, facade_width * 0.125)
    handle_height = max(0.016, min(shelf_height * 0.095, 0.020))
    lower_band_height = min(
        max(0.035, chassis_height * 0.15),
        chassis_height * 0.20,
    )
    lower_band_z = center_z - chassis_height * 0.30
    add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_LowerEquipmentBand",
        (cx, front_y + 0.010, lower_band_z),
        (shelf_width, 0.018, lower_band_height),
        palette["faceplate_shelf"],
        min(0.002, lower_band_height * 0.025),
        root,
    )
    handle_z = lower_band_z
    for side, x in (
        ("Left", cx - shelf_width * 0.42),
        ("Right", cx + shelf_width * 0.42),
    ):
        handle = add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_{side}SharedHandle",
            (x, front_y + 0.020, handle_z),
            (handle_width, 0.006, handle_height),
            palette["faceplate_tab"],
            min(0.002, handle_height * 0.12),
            root,
        )
        mark_server_faceplate_component(handle, "shared-handle")

    control_width = max(0.036, chassis_width * 0.10)
    control_height = max(0.014, min(shelf_height * 0.13, 0.020))
    control_x = cx + shelf_width * 0.34
    control = add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_SharedControlCluster",
        (control_x, front_y + 0.020, lower_band_z),
        (control_width, 0.006, control_height),
        palette["faceplate_control"],
        min(0.002, control_height * 0.08),
        root,
    )
    mark_server_faceplate_component(control, "shared-control-cluster")
    # One physical status lamp only.  Preview renders use the ordinary box mip
    # so this remains a genuinely tiny localized 1--2 pixel detail.
    # A sub-pixel face can collapse to three strict samples in some o000 rack
    # projections.  This remains a tiny localized lamp at 1x, while its native
    # 2x source footprint is large enough for an independent four-pixel check.
    # Give the physical source face a stable 2x sampling footprint in every
    # rack camera.  The semantic mip retains only its strongest one or two 1x
    # target blocks; this size avoids subpixel/disconnected 2x LEDs.
    led_width = 0.032
    led_height = 0.024
    add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_LocalizedCyanIndicator",
        (control_x + control_width * 0.12, front_y + 0.025, lower_band_z),
        (led_width, 0.004, led_height),
        palette["faceplate_cyan"],
        0.001,
        root,
    )
    add_box(
        collection,
        f"{visual_key}_{rack_visual_key}_DarkPowerMark",
        (control_x - control_width * 0.22, front_y + 0.025, lower_band_z),
        (0.010, 0.004, 0.010),
        palette["faceplate_recess"],
        0.001,
        root,
    )

    macro_field_count = min(3, grade)
    total_field_width = chassis_width * 0.66
    field_gap = max(0.006, facade_width * 0.012)
    field_width = (
        total_field_width - field_gap * (macro_field_count - 1)
    ) / macro_field_count
    # Fixed-height details overran the authored interval for the physically
    # shallow 2U expansion/high-density profiles.  Keep their hierarchy, but
    # cap them to the fitted chassis height instead of changing placement or U.
    field_height = min(
        max(0.070, chassis_height * 0.22),
        chassis_height * 0.32,
    )
    field_left = cx - total_field_width / 2.0
    field_z = center_z + chassis_height * 0.245
    for field_index in range(macro_field_count):
        field_x = field_left + field_width / 2.0 + field_index * (field_width + field_gap)
        field = add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_MacroVentField_{field_index}",
            (field_x, front_y + 0.020, field_z),
            (field_width, 0.006, field_height),
            palette["faceplate_shelf"],
            min(0.003, field_height * 0.04),
            root,
        )
        mark_server_faceplate_component(field, "macro-vent-service-field")
        louver_count = 3
        usable_width = field_width * 0.82
        usable_height = field_height * 0.64
        louver_step = usable_height / louver_count
        for louver_index in range(louver_count):
            louver_z = (
                field_z - usable_height / 2.0
                + louver_step * (louver_index + 0.5)
            )
            add_box(
                collection,
                f"{visual_key}_{rack_visual_key}_VentLouver_"
                f"{field_index}_{louver_index}",
                (field_x, front_y + 0.025, louver_z),
                (
                    usable_width,
                    0.004,
                    max(0.012, louver_step * 0.28),
                ),
                palette["faceplate_vent"],
                0.001,
                root,
            )

    # Three caddies form one horizontal row inside the same equipment shelf.
    # This is one chassis-level service row, never a repeated per-U stack.
    caddy_count = 3
    caddy_row_width = chassis_width * 0.70
    caddy_gap = max(0.005, facade_width * 0.010)
    caddy_width = (caddy_row_width - caddy_gap * (caddy_count - 1)) / caddy_count
    caddy_height = min(
        max(0.034, chassis_height * 0.11),
        chassis_height * 0.18,
    )
    caddy_center_x = cx - shelf_width * 0.06
    caddy_left = caddy_center_x - caddy_row_width / 2.0
    caddy_z = shelf_z
    for caddy_index in range(caddy_count):
        caddy_x = caddy_left + caddy_width / 2.0 + caddy_index * (caddy_width + caddy_gap)
        add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_DriveCaddy_{caddy_index}",
            (caddy_x, front_y + 0.020, caddy_z),
            (caddy_width, 0.006, caddy_height),
            palette["faceplate_control"],
            min(0.002, caddy_height * 0.04),
            root,
        )
        add_box(
            collection,
            f"{visual_key}_{rack_visual_key}_DriveCaddyLatch_{caddy_index}",
            (
                caddy_x + caddy_width * 0.30,
                front_y + 0.025,
                caddy_z,
            ),
            (0.012, 0.004, max(0.012, caddy_height * 0.34)),
            palette["faceplate_tab"],
            0.001,
            root,
        )

    root["outer_chassis_shell_count"] = 1
    root["mount_ear_count"] = 2
    root["control_cluster_count"] = 1
    root["handle_count"] = 2
    root["macro_field_count"] = macro_field_count
    root["authored_z_min"] = authored_bottom
    root["authored_z_max"] = authored_top
    return collection


def configure_server_faceplate_profile_orientation(
    collection: bpy.types.Collection,
    rack_visual_key: str,
    orientation: str,
) -> tuple[int, int]:
    root = next(
        obj for obj in collection.objects
        if obj.name.startswith("ServerFaceplateProfile_") and obj.name.endswith("_Root")
    )
    width, height = RACK_PROFILES[rack_visual_key]["footprint"]
    if rack_visual_key == "compact-rack":
        # The accepted standalone compact rack is authored directly in the
        # common camera with roots 0/-90 degrees and its opening on local -Y.
        # Reflect the profile across local Y so its +Y detail offsets remain
        # camera-facing, then use the rack's exact directional root. Reusing
        # the production-rack 90/180-degree adapter swaps the two projected
        # mounting planes and makes the server look pasted onto the side.
        root.scale.x = 1.0
        root.scale.y = -1.0
        if orientation == "o000":
            oriented_footprint = (width, height)
            source_rotation_degrees = 0.0
        elif orientation == "o090":
            oriented_footprint = (height, width)
            source_rotation_degrees = -90.0
        else:
            raise ValueError(f"Unsupported server faceplate profile orientation: {orientation}")
    else:
        root.scale.x = -1.0
        root.scale.y = 1.0
        if orientation == "o000":
            oriented_footprint = (width, height)
            source_rotation_degrees = 90.0
        elif orientation == "o090":
            oriented_footprint = (height, width)
            source_rotation_degrees = 180.0
        else:
            raise ValueError(f"Unsupported server faceplate profile orientation: {orientation}")
    oriented_center = (
        (oriented_footprint[0] - 1) / 2.0,
        (oriented_footprint[1] - 1) / 2.0,
    )
    root.location = logical_grid_to_source_world((oriented_center[0], oriented_center[1], 0.0))
    root.rotation_euler[2] = math.radians(source_rotation_degrees)
    root["orientation"] = orientation
    bpy.context.view_layer.update()
    return oriented_footprint


def assign_vertices_to_bone(obj: bpy.types.Object, bone_name: str) -> None:
    group = obj.vertex_groups.new(name=bone_name)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    obj["deform_bone"] = bone_name


def character_part(obj: bpy.types.Object, bone_name: str) -> bpy.types.Object:
    assign_vertices_to_bone(obj, bone_name)
    return obj


def join_character_parts(parts: list[bpy.types.Object]) -> bpy.types.Object:
    if not parts:
        raise ValueError("Character assembly requires at least one mesh part")

    target_collection = parts[0].users_collection[0]
    vertices: list[tuple[float, float, float]] = []
    faces: list[tuple[int, ...]] = []
    polygon_attributes: list[tuple[int, bool]] = []
    material_slots: list[bpy.types.Material] = []
    material_indices: dict[str, int] = {}
    bone_vertex_indices: dict[str, list[int]] = {}

    for part in parts:
        if part.parent is not None:
            raise RuntimeError(f"Character part {part.name} must be unparented during assembly")
        part_transform = Matrix.LocRotScale(
            part.location,
            part.rotation_euler.to_quaternion(),
            part.scale,
        )
        transformed_vertices = []
        for vertex in part.data.vertices:
            transformed = part_transform @ vertex.co
            transformed_vertices.append(tuple(
                0.0 if (quantized := round(float(value), 7)) == 0.0 else quantized
                for value in transformed
            ))
        if len(set(transformed_vertices)) != len(transformed_vertices):
            raise RuntimeError(f"Character part {part.name} has duplicate canonical vertices")
        canonical_old_indices = sorted(
            range(len(transformed_vertices)),
            key=lambda index: transformed_vertices[index],
        )
        canonical_index_by_old = {
            old_index: canonical_index
            for canonical_index, old_index in enumerate(canonical_old_indices)
        }
        canonical_vertices = [transformed_vertices[index] for index in canonical_old_indices]
        vertex_offset = len(vertices)
        vertices.extend(canonical_vertices)

        local_material_indices: dict[int, int] = {}
        for local_index, material in enumerate(part.data.materials):
            if material.name not in material_indices:
                material_indices[material.name] = len(material_slots)
                material_slots.append(material)
            local_material_indices[local_index] = material_indices[material.name]
        canonical_polygons: list[tuple[tuple[int, ...], int, bool]] = []
        for polygon in part.data.polygons:
            mapped = tuple(canonical_index_by_old[index] for index in polygon.vertices)
            rotations = [mapped[index:] + mapped[:index] for index in range(len(mapped))]
            canonical_polygons.append((
                min(rotations),
                local_material_indices[polygon.material_index],
                polygon.use_smooth,
            ))
        canonical_polygons.sort(key=lambda record: (record[0], record[1], record[2]))
        for polygon_vertices, material_index, use_smooth in canonical_polygons:
            faces.append(tuple(vertex_offset + index for index in polygon_vertices))
            polygon_attributes.append((material_index, use_smooth))

        bone_name = str(part.get("deform_bone", ""))
        if not bone_name:
            raise RuntimeError(f"Character part {part.name} has no deform bone")
        bone_vertex_indices.setdefault(bone_name, []).extend(
            range(vertex_offset, vertex_offset + len(canonical_vertices))
        )

    mesh_data = bpy.data.meshes.new("Character_C_Canonical_Mesh_Data")
    mesh_data.from_pydata(vertices, [], faces)
    mesh_data.update(calc_edges=True)
    for material in material_slots:
        mesh_data.materials.append(material)
    for polygon, (material_index, use_smooth) in zip(mesh_data.polygons, polygon_attributes):
        polygon.material_index = material_index
        polygon.use_smooth = use_smooth

    mesh = bpy.data.objects.new("Character_C_Canonical_Mesh", mesh_data)
    target_collection.objects.link(mesh)
    for bone_name, indices in bone_vertex_indices.items():
        group = mesh.vertex_groups.new(name=bone_name)
        group.add(indices, 1.0, "REPLACE")

    source_meshes = [part.data for part in parts]
    for part in parts:
        bpy.data.objects.remove(part, do_unlink=True)
    for source_mesh in source_meshes:
        if source_mesh.users == 0:
            bpy.data.meshes.remove(source_mesh)

    mesh["stable_asset_id"] = "character/staff-c"
    mesh["canonical_mesh"] = True
    mesh["direction_specific_mesh_edit"] = False
    mesh["assembly_method"] = "deterministic-quantized-topology-concatenation-v2"
    return mesh


def add_bone(armature: bpy.types.Armature, name: str, head: Iterable[float], tail: Iterable[float], parent: str | None, deform: bool = True) -> None:
    bone = armature.edit_bones.new(name)
    bone.head = tuple(head)
    bone.tail = tuple(tail)
    bone.use_deform = deform
    if parent is not None:
        bone.parent = armature.edit_bones[parent]


def build_character_rig(collection: bpy.types.Collection, joints: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    data = bpy.data.armatures.new("Character_C_Canonical_Armature_Data")
    rig = bpy.data.objects.new("Character_C_Canonical_Armature", data)
    collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    height = CHARACTER_STANDING_HEIGHT_WORLD
    add_bone(data, "root", (0, 0, 0), (0, 0, 0.20), None, False)
    add_bone(data, "pelvis", (0, 0, 0.48), (0, 0, 0.86), "root")
    add_bone(data, "spine", (0, 0, 0.86), (0, 0, 1.40), "pelvis")
    add_bone(data, "neck", (0, 0, 1.38), (0, 0, 1.49), "spine")
    add_bone(data, "head", (0, 0, 1.49), (0, 0, height), "neck")
    for side, suffix in (("left", "L"), ("right", "R")):
        add_bone(data, f"upper_arm.{suffix}", joints[f"{side}_shoulder"], joints[f"{side}_elbow"], "spine")
        add_bone(data, f"lower_arm.{suffix}", joints[f"{side}_elbow"], joints[f"{side}_wrist"], f"upper_arm.{suffix}")
        add_bone(data, f"hand.{suffix}", joints[f"{side}_wrist"], joints[f"{side}_hand_tail"], f"lower_arm.{suffix}")
        add_bone(data, f"thigh.{suffix}", joints[f"{side}_hip"], joints[f"{side}_knee"], "pelvis")
        add_bone(data, f"shin.{suffix}", joints[f"{side}_knee"], joints[f"{side}_ankle"], f"thigh.{suffix}")
        add_bone(data, f"foot.{suffix}", joints[f"{side}_ankle"], joints[f"{side}_foot_tail"], f"shin.{suffix}")
    bpy.ops.object.mode_set(mode="OBJECT")
    rig["stable_asset_id"] = "character/staff-c"
    rig["canonical_armature"] = True
    rig["orientation_policy"] = "root-object-z-rotation-only"
    return rig


def build_character(scene: bpy.types.Scene, palette: dict[str, bpy.types.Material]) -> tuple[bpy.types.Collection, bpy.types.Object, bpy.types.Object]:
    collection = make_collection(scene, "CHARACTER_C_CANONICAL")
    height = CHARACTER_STANDING_HEIGHT_WORLD
    joints: dict[str, tuple[float, float, float]] = {
        "left_shoulder": (-0.38, 0.0, 1.30), "left_elbow": (-0.43, -0.02, 1.02), "left_wrist": (-0.41, -0.04, 0.79), "left_hand": (-0.41, -0.06, 0.70), "left_hand_tail": (-0.41, -0.08, 0.59),
        "right_shoulder": (0.38, 0.0, 1.30), "right_elbow": (0.43, -0.02, 1.02), "right_wrist": (0.41, -0.04, 0.79), "right_hand": (0.41, -0.06, 0.70), "right_hand_tail": (0.41, -0.08, 0.59),
        "left_hip": (-0.17, 0.01, 0.82), "left_knee": (-0.17, -0.01, 0.44), "left_ankle": (-0.17, -0.01, 0.14), "left_foot": (-0.17, -0.11, 0.07), "left_foot_tail": (-0.17, -0.26, 0.07),
        "right_hip": (0.17, 0.01, 0.82), "right_knee": (0.17, -0.01, 0.44), "right_ankle": (0.17, -0.01, 0.14), "right_foot": (0.17, -0.11, 0.07), "right_foot_tail": (0.17, -0.26, 0.07),
    }
    parts: list[bpy.types.Object] = []
    parts.append(character_part(add_uv(collection, "Character_Head", (0, 0, height - 0.35), (0.66, 0.58, 0.70), palette["skin"]), "head"))
    parts.append(character_part(add_uv(collection, "Character_Hair_Cap", (0, 0.045, height - 0.20), (0.69, 0.60, 0.42), palette["hair"]), "head"))
    parts.append(character_part(add_uv(collection, "Character_Hair_Asymmetry", (-0.17, -0.275, height - 0.25), (0.28, 0.10, 0.24), palette["hair"]), "head"))
    parts.append(character_part(add_uv(collection, "Character_Nose", (0, -0.305, height - 0.40), (0.08, 0.08, 0.09), palette["skin"]), "head"))
    parts.append(character_part(add_box(collection, "Character_Glasses", (0, -0.318, height - 0.31), (0.45, 0.035, 0.105), palette["glass"], 0.012), "head"))
    parts.append(character_part(add_uv(collection, "Character_Jacket_Torso", (0, 0.01, 1.12), (0.72, 0.40, 0.60), palette["jacket"]), "spine"))
    parts.append(character_part(add_box(collection, "Character_Shirt_Panel", (0, -0.205, 1.19), (0.25, 0.035, 0.38), palette["shirt"], 0.010), "spine"))
    parts.append(character_part(add_box(collection, "Character_Badge", (-0.22, -0.229, 1.27), (0.12, 0.025, 0.16), palette["badge"], 0.008), "spine"))
    parts.append(character_part(add_uv(collection, "Character_Pelvis", (0, 0.015, 0.78), (0.52, 0.34, 0.25), palette["trouser"]), "pelvis"))
    for side, suffix in (("left", "L"), ("right", "R")):
        parts.append(character_part(add_segment(collection, f"Character_UpperArm_{suffix}", joints[f"{side}_shoulder"], joints[f"{side}_elbow"], 0.105, palette["jacket"]), f"upper_arm.{suffix}"))
        parts.append(character_part(add_segment(collection, f"Character_LowerArm_{suffix}", joints[f"{side}_elbow"], joints[f"{side}_wrist"], 0.095, palette["jacket"]), f"lower_arm.{suffix}"))
        parts.append(character_part(add_uv(collection, f"Character_Hand_{suffix}", joints[f"{side}_hand"], (0.17, 0.14, 0.20), palette["skin"]), f"hand.{suffix}"))
        parts.append(character_part(add_segment(collection, f"Character_Thigh_{suffix}", joints[f"{side}_hip"], joints[f"{side}_knee"], 0.14, palette["trouser"]), f"thigh.{suffix}"))
        parts.append(character_part(add_segment(collection, f"Character_Shin_{suffix}", joints[f"{side}_knee"], joints[f"{side}_ankle"], 0.125, palette["trouser"]), f"shin.{suffix}"))
        parts.append(character_part(add_box(collection, f"Character_Foot_{suffix}", joints[f"{side}_foot"], (0.24, 0.38, 0.14), palette["shoe"], 0.042), f"foot.{suffix}"))
    mesh = join_character_parts(parts)
    rig = build_character_rig(collection, joints)
    mesh.parent = rig
    modifier = mesh.modifiers.new(name="Character_C_Canonical_Armature_Modifier", type="ARMATURE")
    modifier.object = rig
    modifier.use_vertex_groups = True
    modifier.use_bone_envelopes = False
    rig["canonical_mesh_name"] = mesh.name
    return collection, mesh, rig


def reset_pose(rig: bpy.types.Object) -> None:
    for bone in rig.pose.bones:
        bone.rotation_mode = "XYZ"
        bone.rotation_euler = (0.0, 0.0, 0.0)
        bone.location = (0.0, 0.0, 0.0)
        bone.scale = (1.0, 1.0, 1.0)


def apply_character_pose(rig: bpy.types.Object, state: str, frame_index: int, frame_count: int) -> None:
    reset_pose(rig)
    phase = 2.0 * math.pi * frame_index / frame_count
    pose = rig.pose.bones
    if state == "idle":
        pose["spine"].rotation_euler[1] = math.radians(1.5) * math.sin(phase)
        pose["head"].rotation_euler[2] = math.radians(3.0) * math.sin(phase + 0.4)
        pose["upper_arm.L"].rotation_euler[1] = math.radians(2.0) * math.sin(phase)
        pose["upper_arm.R"].rotation_euler[1] = -math.radians(2.0) * math.sin(phase)
    elif state == "walk":
        swing = math.radians(28.0) * math.sin(phase)
        pose["thigh.L"].rotation_euler[0] = swing
        pose["thigh.R"].rotation_euler[0] = -swing
        pose["shin.L"].rotation_euler[0] = max(0.0, -math.sin(phase)) * math.radians(34.0)
        pose["shin.R"].rotation_euler[0] = max(0.0, math.sin(phase)) * math.radians(34.0)
        pose["upper_arm.L"].rotation_euler[0] = -swing * 0.75
        pose["upper_arm.R"].rotation_euler[0] = swing * 0.75
        pose["pelvis"].location.z = 0.025 * (1.0 - math.cos(phase * 2.0))
        pose["spine"].rotation_euler[2] = math.radians(2.0) * math.sin(phase)
    elif state in {"sit-idle", "work"}:
        pose["pelvis"].location.z = -0.31
        pose["spine"].rotation_euler[0] = math.radians(-4.0 if state == "sit-idle" else -10.0)
        for suffix in ("L", "R"):
            pose[f"thigh.{suffix}"].rotation_euler[0] = math.radians(-72.0)
            pose[f"shin.{suffix}"].rotation_euler[0] = math.radians(78.0)
            pose[f"foot.{suffix}"].rotation_euler[0] = math.radians(-8.0)
        if state == "sit-idle":
            pose["head"].rotation_euler[2] = math.radians(2.0) * math.sin(phase)
            pose["upper_arm.L"].rotation_euler[0] = math.radians(-18.0)
            pose["upper_arm.R"].rotation_euler[0] = math.radians(-18.0)
            pose["lower_arm.L"].rotation_euler[0] = math.radians(22.0)
            pose["lower_arm.R"].rotation_euler[0] = math.radians(22.0)
        else:
            hand_phase = math.sin(phase)
            pose["upper_arm.L"].rotation_euler[0] = math.radians(-50.0)
            pose["upper_arm.R"].rotation_euler[0] = math.radians(-50.0)
            pose["upper_arm.L"].rotation_euler[2] = math.radians(-10.0)
            pose["upper_arm.R"].rotation_euler[2] = math.radians(10.0)
            pose["lower_arm.L"].rotation_euler[0] = math.radians(58.0 + hand_phase * 6.0)
            pose["lower_arm.R"].rotation_euler[0] = math.radians(58.0 - hand_phase * 6.0)
            pose["head"].rotation_euler[0] = math.radians(-6.0 + 2.0 * math.sin(phase * 0.5))
    # A restrained secondary head motion keeps every cyclic slot visually and
    # technically distinct without changing the approved state silhouette.
    state_offset = {"idle": 0.0, "walk": 0.45, "sit-idle": 0.90, "work": 1.35}[state]
    pose["head"].rotation_euler[1] += math.radians(state_offset + frame_index * 0.22)
    bpy.context.view_layer.update()


def create_character_actions(rig: bpy.types.Object) -> dict[str, bpy.types.Action]:
    actions: dict[str, bpy.types.Action] = {}
    for state, frame_count, fps in ANIMATION_STATES:
        action = bpy.data.actions.new(f"Character_C_{state.replace('-', '_')}")
        rig.animation_data_create()
        rig.animation_data.action = action
        for frame in range(frame_count):
            apply_character_pose(rig, state, frame, frame_count)
            for bone in rig.pose.bones:
                bone.keyframe_insert(data_path="rotation_euler", frame=frame)
                bone.keyframe_insert(data_path="location", frame=frame)
                bone.keyframe_insert(data_path="scale", frame=frame)
        action["state"] = state
        action["fps"] = fps
        action["loop"] = True
        action["direction_independent"] = True
        actions[state] = action
    rig.animation_data.action = None
    reset_pose(rig)
    return actions


def image_dimensions(path: Path) -> tuple[int, int]:
    image = bpy.data.images.load(str(path), check_existing=False)
    dimensions = (int(image.size[0]), int(image.size[1]))
    bpy.data.images.remove(image)
    return dimensions


def compose_sheet(frame_paths: list[Path], output: Path, frame_size: tuple[int, int], columns: int, rows: int) -> None:
    frame_width, frame_height = frame_size
    width, height = frame_width * columns, frame_height * rows
    pixels = array("f", [0.0]) * (width * height * 4)
    for frame_index, path in enumerate(frame_paths):
        image = bpy.data.images.load(str(path), check_existing=False)
        if tuple(image.size) != frame_size:
            raise RuntimeError(f"Unexpected frame size for {path}: {tuple(image.size)}")
        source = array("f", [0.0]) * (frame_width * frame_height * 4)
        image.pixels.foreach_get(source)
        bpy.data.images.remove(image)
        column = frame_index % columns
        row_from_top = frame_index // columns
        row_from_bottom = rows - 1 - row_from_top
        for y in range(frame_height):
            source_offset = y * frame_width * 4
            target_y = row_from_bottom * frame_height + y
            target_offset = (target_y * width + column * frame_width) * 4
            pixels[target_offset:target_offset + frame_width * 4] = source[source_offset:source_offset + frame_width * 4]
    write_png_rgba8(output, width, height, pixels)


def alpha_summary(path: Path) -> dict[str, Any]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    corner_indices = (3, (width - 1) * 4 + 3, ((height - 1) * width) * 4 + 3, ((height * width) - 1) * 4 + 3)
    summary = {
        "cornerAlpha": [round(float(pixels[index]), 6) for index in corner_indices],
        "transparentCorners": all(pixels[index] <= 0.001 for index in corner_indices),
        "nonTransparentPixels": sum(1 for alpha in pixels[3::4] if alpha > 0.001),
    }
    bpy.data.images.remove(image)
    return summary


def strict_led_pixel_coordinates(
    path: Path,
) -> tuple[int, int, list[tuple[int, int]], list[tuple[int, int]]]:
    width, height, pixels = load_png_rgba8_bytes(path)
    visible: list[tuple[int, int]] = []
    strict_led: list[tuple[int, int]] = []
    for top_y in range(height):
        for x in range(width):
            index = (top_y * width + x) * 4
            red_byte, green_byte, blue_byte, alpha_byte = pixels[index:index + 4]
            alpha = alpha_byte / 255.0
            if alpha <= SERVER_FACEPLATE_ALPHA_THRESHOLD:
                continue
            visible.append((x, top_y))
            red = srgb_byte_to_linear(red_byte)
            green = srgb_byte_to_linear(green_byte)
            blue = srgb_byte_to_linear(blue_byte)
            if server_faceplate_cyan_strength(red, green, blue, alpha) is not None:
                strict_led.append((x, top_y))
    return width, height, visible, strict_led


def connected_component_sizes(
    coordinates: list[tuple[int, int]],
    connectivity_radius: int = 1,
) -> list[int]:
    remaining = set(coordinates)
    sizes: list[int] = []
    while remaining:
        stack = [remaining.pop()]
        size = 0
        while stack:
            x, y = stack.pop()
            size += 1
            for offset_y in range(-connectivity_radius, connectivity_radius + 1):
                for offset_x in range(-connectivity_radius, connectivity_radius + 1):
                    if offset_x == 0 and offset_y == 0:
                        continue
                    neighbor = (x + offset_x, y + offset_y)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        stack.append(neighbor)
        sizes.append(size)
    return sorted(sizes, reverse=True)


def server_faceplate_native_one_x_readability_summary(path: Path) -> dict[str, Any]:
    """Measure whether the native 1x facade reads as horizontal equipment."""

    width, height, pixels = load_png_rgba8_bytes(path)
    visible_lumas: list[float] = []
    row_lumas: list[tuple[int, float]] = []
    row_visible_counts: list[int] = []
    per_row_lumas: list[tuple[int, list[float]]] = []
    for top_y in range(height):
        lumas: list[float] = []
        for x in range(width):
            index = (top_y * width + x) * 4
            red, green, blue, alpha = pixels[index:index + 4]
            if alpha / 255.0 <= SERVER_FACEPLATE_ALPHA_THRESHOLD:
                continue
            luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue
            lumas.append(luma)
            visible_lumas.append(luma)
        if lumas:
            per_row_lumas.append((top_y, lumas))
            row_visible_counts.append(len(lumas))
    if not visible_lumas or not row_visible_counts:
        raise RuntimeError(f"Server faceplate has no readable 1x pixels: {path}")

    maximum_row_width = max(row_visible_counts)
    minimum_readable_row_width = math.ceil(
        maximum_row_width * SERVER_FACEPLATE_READABLE_ROW_MIN_WIDTH_FRACTION
    )
    row_lumas = [
        (top_y, float(statistics.median(lumas)))
        for top_y, lumas in per_row_lumas
        if len(lumas) >= minimum_readable_row_width
    ]
    if len(row_lumas) < SERVER_FACEPLATE_HORIZONTAL_BAND_MIN_ROWS:
        raise RuntimeError(f"Server faceplate has too few full-width 1x rows: {path}")

    sorted_row_lumas = sorted(value for _top_y, value in row_lumas)
    lower_quartile_index = math.floor((len(sorted_row_lumas) - 1) * 0.25)
    band_baseline = sorted_row_lumas[lower_quartile_index]
    band_threshold = (
        band_baseline + SERVER_FACEPLATE_HORIZONTAL_BAND_PROMINENCE_LUMA
    )
    candidate_rows = [
        top_y
        for top_y, value in row_lumas
        if value >= band_threshold
    ]
    band_lengths: list[int] = []
    previous_candidate_row: int | None = None
    for top_y in candidate_rows:
        if previous_candidate_row is None or top_y > previous_candidate_row + 1:
            band_lengths.append(1)
        else:
            band_lengths[-1] += 1
        previous_candidate_row = top_y
    horizontal_band_count = sum(
        length >= SERVER_FACEPLATE_HORIZONTAL_BAND_MIN_ROWS
        for length in band_lengths
    )
    strong_boundary_count = sum(
        abs(row_lumas[index][1] - row_lumas[index - 1][1])
            >= SERVER_FACEPLATE_STRONG_BOUNDARY_DELTA_LUMA
        for index in range(1, len(row_lumas))
        if row_lumas[index][0] == row_lumas[index - 1][0] + 1
    )
    median_luma = float(statistics.median(visible_lumas))
    midtone_fraction = sum(
        value >= SERVER_FACEPLATE_MIDTONE_LUMA_MIN
        for value in visible_lumas
    ) / len(visible_lumas)
    deep_shadow_fraction = sum(
        value <= SERVER_FACEPLATE_DEEP_SHADOW_LUMA_MAX
        for value in visible_lumas
    ) / len(visible_lumas)
    readable = (
        median_luma >= SERVER_FACEPLATE_READABLE_MEDIAN_LUMA_MIN
        and midtone_fraction
            >= SERVER_FACEPLATE_MIDTONE_VISIBLE_FRACTION_MIN
        and deep_shadow_fraction
            <= SERVER_FACEPLATE_DEEP_SHADOW_VISIBLE_FRACTION_MAX
        and horizontal_band_count >= SERVER_FACEPLATE_HORIZONTAL_BAND_COUNT_MIN
        and strong_boundary_count >= SERVER_FACEPLATE_STRONG_BOUNDARY_COUNT_MIN
    )
    return {
        "medianVisibleLuma": round(median_luma, 4),
        "midtoneVisiblePixelFraction": round(midtone_fraction, 8),
        "deepShadowVisiblePixelFraction": round(deep_shadow_fraction, 8),
        "horizontalEquipmentBandCount": horizontal_band_count,
        "strongHorizontalBoundaryCount": strong_boundary_count,
        "nativeOneXBandBaselineLuma": round(band_baseline, 4),
        "nativeOneXBandThresholdLuma": round(band_threshold, 4),
        "nativeOneXEquipmentReadable": readable,
    }


def server_faceplate_profile_pixel_summary(path: Path, pixel_scale: int) -> dict[str, Any]:
    """Measure native profile pixels with one strict localized LED predicate."""

    width, height, visible, strict_led = strict_led_pixel_coordinates(path)
    if not visible:
        raise RuntimeError(f"Server faceplate render has no visible pixels: {path}")
    xs = [coordinate[0] for coordinate in visible]
    ys = [coordinate[1] for coordinate in visible]
    strict_xs = [coordinate[0] for coordinate in strict_led]
    strict_ys = [coordinate[1] for coordinate in strict_led]
    strict_bounds = (
        {
            "x": min(strict_xs),
            "y": min(strict_ys),
            "width": max(strict_xs) - min(strict_xs) + 1,
            "height": max(strict_ys) - min(strict_ys) + 1,
        }
        if strict_led
        else None
    )
    component_sizes = connected_component_sizes(
        strict_led,
        SERVER_FACEPLATE_STRICT_LED_COMPONENT_RADIUS_PER_SCALE * pixel_scale,
    )
    strict_fraction = len(strict_led) / len(visible)
    minimum_led_pixels = pixel_scale * pixel_scale
    strict_density_within_limit = (
        strict_fraction <= SERVER_FACEPLATE_STRICT_LED_MAX_VISIBLE_FRACTION
    )
    strict_tiny_asset_absolute_fallback = bool(strict_bounds) and (
        len(component_sizes) == SERVER_FACEPLATE_STRICT_LED_TINY_MAX_COMPONENTS
        and len(strict_led)
            <= SERVER_FACEPLATE_STRICT_LED_TINY_MAX_PIXELS_PER_SCALE_SQUARED
                * pixel_scale
                * pixel_scale
        and strict_bounds["width"]
            <= SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_WIDTH * pixel_scale
        and strict_bounds["height"]
            <= SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_HEIGHT * pixel_scale
    )
    strict_in_control_region = bool(strict_bounds) and (
        strict_bounds["x"] >= math.floor(width * 0.50)
        and strict_bounds["x"] + strict_bounds["width"] <= width
        and strict_bounds["y"] >= math.floor(height * 0.15)
        and strict_bounds["y"] + strict_bounds["height"] <= math.ceil(height * 0.85)
    )
    strict_localized = bool(strict_bounds) and (
        len(strict_led) >= minimum_led_pixels
        and (
            strict_density_within_limit
            or strict_tiny_asset_absolute_fallback
        )
        and 1 <= len(component_sizes) <= 2
        and strict_bounds["width"]
            <= SERVER_FACEPLATE_STRICT_LED_MAX_LOGICAL_SPAN * pixel_scale
        and strict_bounds["height"]
            <= SERVER_FACEPLATE_STRICT_LED_MAX_LOGICAL_SPAN * pixel_scale
        and strict_in_control_region
    )
    summary = {
        "dimensions": [width, height],
        "visibleBounds": {
            "x": min(xs),
            "y": min(ys),
            "width": max(xs) - min(xs) + 1,
            "height": max(ys) - min(ys) + 1,
        },
        "cyanPixelCount": len(strict_led),
        "cyanIndicatorsPresent": len(strict_led) >= minimum_led_pixels,
        "strictLedPixelCount": len(strict_led),
        "strictLedFractionOfVisiblePixels": round(strict_fraction, 8),
        "strictLedDensityWithinLimit": strict_density_within_limit,
        "strictLedUsesTinyAssetAbsoluteFallback": (
            not strict_density_within_limit
            and strict_tiny_asset_absolute_fallback
        ),
        "strictLedConnectedComponentCount": len(component_sizes),
        "largestStrictLedComponentPixels": component_sizes[0] if component_sizes else 0,
        "strictLedLocalized": strict_localized,
        "strictLedInControlRegion": strict_in_control_region,
        "strictLedBounds": strict_bounds,
    }
    if pixel_scale == 1:
        summary.update(server_faceplate_native_one_x_readability_summary(path))
    return summary


def strict_led_1x_source_correspondence(one_x_path: Path, two_x_path: Path) -> bool:
    one_width, one_height, _one_visible, one_strict = strict_led_pixel_coordinates(one_x_path)
    two_width, two_height, _two_visible, two_strict = strict_led_pixel_coordinates(two_x_path)
    if (two_width, two_height) != (one_width * 2, one_height * 2) or not one_strict:
        return False
    two_strict_set = set(two_strict)
    return all(
        any(
            (one_x * 2 + offset_x, one_y * 2 + offset_y) in two_strict_set
            for offset_y in range(2)
            for offset_x in range(2)
        )
        for one_x, one_y in one_strict
    )


def alpha_visible_bounds_1x(path: Path, threshold: float = 0.001) -> dict[str, int]:
    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        width, height = image.size
        pixels = array("f", [0.0]) * (width * height * 4)
        image.pixels.foreach_get(pixels)
    finally:
        bpy.data.images.remove(image)
    visible_coordinates = [
        (pixel_index % width, height - 1 - pixel_index // width)
        for pixel_index, alpha in enumerate(pixels[3::4])
        if alpha > threshold
    ]
    if not visible_coordinates:
        raise RuntimeError(f"Placeable render has no visible pixels: {path}")
    xs = [coordinate[0] for coordinate in visible_coordinates]
    ys = [coordinate[1] for coordinate in visible_coordinates]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    return {
        "x": min_x,
        "y": min_y,
        "width": max_x - min_x + 1,
        "height": max_y - min_y + 1,
    }


def compact_rack_reference_bays() -> dict[str, dict[str, Any]]:
    records: dict[str, dict[str, Any]] = {}
    for orientation, metadata_path in COMPACT_RACK_METADATA_PATHS.items():
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        rack_mount = metadata["rack_mount"]
        if rack_mount["capacity_u"] != RACK_PROFILES["compact-rack"]["capacityU"]:
            raise RuntimeError(f"Compact rack capacity mismatch in {metadata_path}")
        bay = rack_mount["mount_bays_1x"][0]
        if bay["bay_index"] != 0:
            raise RuntimeError(f"Compact rack reference bay must be bay 0 in {metadata_path}")
        records[orientation] = {
            "bayIndex": 0,
            "x": float(bay["x"]),
            "y": float(bay["y"]),
            "width": float(bay["width"]),
            "height": float(bay["height"]),
        }
    return records


def occupied_bounds_for_required_u(
    bay: dict[str, Any],
    required_u: int,
    capacity_u: int,
) -> dict[str, float]:
    planar_span = (
        float(bay["width"])
        * ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X
    )
    vertical_rail_span = float(bay["height"]) - planar_span
    if vertical_rail_span <= 0.0:
        raise RuntimeError("Rack mount bay has no positive projected vertical rail span")
    occupied_height = (
        planar_span + vertical_rail_span * required_u / capacity_u
    )
    return {
        "x": round(float(bay["x"]), 6),
        "y": round(float(bay["y"]) + float(bay["height"]) - occupied_height, 6),
        "width": round(float(bay["width"]), 6),
        "height": round(occupied_height, 6),
    }


def server_faceplate_component_summary(collection: bpy.types.Collection) -> dict[str, Any]:
    role_counts: dict[str, int] = {}
    for obj in collection.objects:
        role = obj.get(SERVER_FACEPLATE_STRUCTURE_ROLE)
        if isinstance(role, str):
            role_counts[role] = role_counts.get(role, 0) + 1
    root = next(
        obj for obj in collection.objects
        if obj.name.startswith("ServerFaceplateProfile_") and obj.name.endswith("_Root")
    )
    authored_min = float(root["authored_z_min"])
    authored_max = float(root["authored_z_max"])
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh_z_values = [
        float((obj.evaluated_get(depsgraph).matrix_world @ Vector(corner)).z)
        for obj in collection.objects
        if obj.type == "MESH"
        for corner in obj.evaluated_get(depsgraph).bound_box
    ]
    geometry_within_u = (
        bool(mesh_z_values)
        and min(mesh_z_values) >= authored_min - 0.000001
        and max(mesh_z_values) <= authored_max + 0.000001
    )
    summary = {
        "outerChassisShellCount": role_counts.get("outer-chassis-shell", 0),
        "mountEarCount": role_counts.get("mount-ear", 0),
        "controlClusterCount": role_counts.get("shared-control-cluster", 0),
        "handleCount": role_counts.get("shared-handle", 0),
        "macroFieldCount": role_counts.get("macro-vent-service-field", 0),
        "geometryWithinAuthoredU": geometry_within_u,
        "authoredWorldZ": [round(authored_min, 6), round(authored_max, 6)],
        "visibleGeometryWorldZ": [round(min(mesh_z_values), 6), round(max(mesh_z_values), 6)],
    }
    summary["singleChassisExact"] = (
        summary["outerChassisShellCount"] == 1
        and summary["mountEarCount"] == 2
        and summary["controlClusterCount"] == 1
        and summary["handleCount"] == 2
        and 1 <= summary["macroFieldCount"] <= 3
    )
    return summary


def obsolete_generic_faceplate_paths() -> list[Path]:
    return [
        PUBLIC_ROOT / "server" / f"{definition['visualKey']}_{suffix}"
        for definition in SERVERS
        for suffix in OBSOLETE_GENERIC_FACEPLATE_SUFFIXES
    ]


def slot_hashes(path: Path, frame_size: tuple[int, int], columns: int, rows: int) -> list[str]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    frame_width, frame_height = frame_size
    hashes: list[str] = []
    for frame_index in range(columns * rows):
        column = frame_index % columns
        row_from_top = frame_index // columns
        row_from_bottom = rows - 1 - row_from_top
        digest = hashlib.sha256()
        for y in range(frame_height):
            source_y = row_from_bottom * frame_height + y
            offset = (source_y * width + column * frame_width) * 4
            digest.update(array("f", pixels[offset:offset + frame_width * 4]).tobytes())
        hashes.append(digest.hexdigest().upper())
    bpy.data.images.remove(image)
    return hashes


def mesh_signature(mesh: bpy.types.Object) -> str:
    payload = {
        "vertices": [[round(float(value), 7) for value in vertex.co] for vertex in mesh.data.vertices],
        "polygons": [list(polygon.vertices) for polygon in mesh.data.polygons],
        "groups": sorted(group.name for group in mesh.vertex_groups),
    }
    return stable_hash(payload)


def armature_signature(rig: bpy.types.Object) -> str:
    payload = {
        bone.name: {
            "head": [round(float(value), 7) for value in bone.head_local],
            "tail": [round(float(value), 7) for value in bone.tail_local],
            "parent": bone.parent.name if bone.parent else None,
        }
        for bone in rig.data.bones
    }
    return stable_hash(payload)


def placeable_runtime_metadata_matches(entry: dict[str, Any], tolerance: float = 0.001) -> bool:
    canonical_width, canonical_height = entry["footprint"]
    for orientation_entry in entry["orientations"]:
        if orientation_entry["orientation"] == "o000":
            width, height = canonical_width, canonical_height
        else:
            width, height = canonical_height, canonical_width
        origin_x, origin_y = orientation_entry["origin1x"]
        logical_corners = (
            (-0.5, -0.5),
            (width - 0.5, -0.5),
            (width - 0.5, height - 0.5),
            (-0.5, height - 0.5),
        )
        expected = [
            [origin_x + x * 32.0 - y * 32.0, origin_y + x * 16.0 + y * 16.0]
            for x, y in logical_corners
        ]
        polygon_matches = all(
            abs(actual_value - expected_value) <= tolerance
            for actual, expected_point in zip(orientation_entry["hitPolygon1x"], expected)
            for actual_value, expected_value in zip(actual, expected_point)
        )
        depth_matches = all(
            abs(actual - expected_value) <= tolerance
            for actual, expected_value in zip(orientation_entry["depthAnchor1x"], expected[2])
        )
        if not polygon_matches or not depth_matches:
            return False
    return True


def png_chunk(chunk_type: bytes, payload: bytes) -> bytes:
    checksum = binascii.crc32(chunk_type)
    checksum = binascii.crc32(payload, checksum) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + chunk_type + payload + struct.pack(">I", checksum)


def load_png_rgba8_bytes(path: Path) -> tuple[int, int, bytearray]:
    """Read non-interlaced RGBA8 PNG bytes in top-left row order."""

    payload = path.read_bytes()
    if payload[:8] != b"\x89PNG\r\n\x1a\n":
        raise RuntimeError(f"Preview compositor requires PNG input: {path}")
    offset = 8
    width = height = 0
    bit_depth = color_type = -1
    compressed = bytearray()
    while offset < len(payload):
        chunk_length = struct.unpack(">I", payload[offset:offset + 4])[0]
        chunk_type = payload[offset + 4:offset + 8]
        chunk_payload = payload[offset + 8:offset + 8 + chunk_length]
        offset += 12 + chunk_length
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, compression, filtering, interlace = (
                struct.unpack(">IIBBBBB", chunk_payload)
            )
            if (bit_depth, color_type, compression, filtering, interlace) != (8, 6, 0, 0, 0):
                raise RuntimeError(
                    f"Preview compositor requires non-interlaced RGBA8 PNG: {path}"
                )
        elif chunk_type == b"IDAT":
            compressed.extend(chunk_payload)
        elif chunk_type == b"IEND":
            break
    decoded = zlib.decompress(bytes(compressed))
    stride = width * 4
    expected_size = (stride + 1) * height
    if width <= 0 or height <= 0 or len(decoded) != expected_size:
        raise RuntimeError(f"Malformed canonical RGBA8 PNG: {path}")
    pixels = bytearray(width * height * 4)
    prior_row = bytearray(stride)
    bytes_per_pixel = 4

    def paeth_predictor(left: int, above: int, upper_left: int) -> int:
        estimate = left + above - upper_left
        left_distance = abs(estimate - left)
        above_distance = abs(estimate - above)
        upper_left_distance = abs(estimate - upper_left)
        if left_distance <= above_distance and left_distance <= upper_left_distance:
            return left
        if above_distance <= upper_left_distance:
            return above
        return upper_left

    for top_y in range(height):
        row_offset = top_y * (stride + 1)
        filter_type = decoded[row_offset]
        if filter_type not in (0, 1, 2, 3, 4):
            raise RuntimeError(f"Unsupported PNG row filter {filter_type}: {path}")
        filtered_row = decoded[row_offset + 1:row_offset + 1 + stride]
        reconstructed = bytearray(stride)
        for index, filtered_value in enumerate(filtered_row):
            left = reconstructed[index - bytes_per_pixel] if index >= bytes_per_pixel else 0
            above = prior_row[index]
            upper_left = prior_row[index - bytes_per_pixel] if index >= bytes_per_pixel else 0
            if filter_type == 0:
                predictor = 0
            elif filter_type == 1:
                predictor = left
            elif filter_type == 2:
                predictor = above
            elif filter_type == 3:
                predictor = (left + above) // 2
            else:
                predictor = paeth_predictor(left, above, upper_left)
            reconstructed[index] = (filtered_value + predictor) & 0xFF
        target_offset = top_y * stride
        pixels[target_offset:target_offset + stride] = reconstructed
        prior_row = reconstructed
    return width, height, pixels


def write_png_rgba8_bytes(
    path: Path,
    width: int,
    height: int,
    pixels_top_left_rgba8: bytearray,
) -> None:
    """Write display-encoded RGBA bytes without any color-space transform."""

    stride = width * 4
    if len(pixels_top_left_rgba8) != stride * height:
        raise RuntimeError(f"Unexpected RGBA byte count for {path}")
    rows = bytearray()
    for top_y in range(height):
        rows.append(0)
        offset = top_y * stride
        rows.extend(pixels_top_left_rgba8[offset:offset + stride])
    payload = bytearray(b"\x89PNG\r\n\x1a\n")
    payload.extend(png_chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)))
    payload.extend(png_chunk(b"sRGB", b"\x00"))
    payload.extend(png_chunk(b"IDAT", zlib.compress(bytes(rows), level=9)))
    payload.extend(png_chunk(b"IEND", b""))
    write_bytes_staged(path, bytes(payload))


def srgb_byte_to_linear(value: int) -> float:
    channel = value / 255.0
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def linear_to_srgb_byte(value: float) -> int:
    channel = min(max(value, 0.0), 1.0)
    if channel <= 0.0031308:
        encoded = channel * 12.92
    else:
        encoded = 1.055 * channel ** (1.0 / 2.4) - 0.055
    return round(encoded * 255.0)


def normalize_faceplate_rgba8_png(path: Path) -> dict[str, Any]:
    """Canonicalize a Blender faceplate render without changing visible RGB."""

    width, height, source = load_png_rgba8_bytes(path)
    normalized = bytearray(source)
    for index in range(0, len(normalized), 4):
        if normalized[index + 3] == 0:
            normalized[index:index + 3] = b"\x00\x00\x00"
    write_png_rgba8_bytes(path, width, height, normalized)
    _, _, round_trip = load_png_rgba8_bytes(path)
    visible_indices = [
        index
        for index in range(0, len(source), 4)
        if source[index + 3] > 0
    ]
    return {
        "visiblePixelCount": len(visible_indices),
        "visibleRgbaByteExact": all(
            source[index:index + 4] == round_trip[index:index + 4]
            for index in visible_indices
        ),
        "transparentRgbZeroed": all(
            round_trip[index:index + 3] == b"\x00\x00\x00"
            for index in range(0, len(round_trip), 4)
            if round_trip[index + 3] == 0
        ),
    }


def downsample_faceplate_rgba8_srgb_linear(
    source_path: Path,
    target_path: Path,
    factor: int = 2,
) -> dict[str, Any]:
    """Premultiplied box filter with explicit sRGB decode and one encode."""

    source_width, source_height, source = load_png_rgba8_bytes(source_path)
    if source_width % factor or source_height % factor:
        raise RuntimeError(
            f"Non-divisible faceplate downsample dimensions for {source_path}: "
            f"{source_width}x{source_height}"
        )
    target_width = source_width // factor
    target_height = source_height // factor
    target_linear = array("f", [0.0]) * (target_width * target_height * 4)
    block_range_exact = True
    for target_top_y in range(target_height):
        for target_x in range(target_width):
            alpha_sum = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            visible_channel_bytes = [[], [], []]
            for offset_y in range(factor):
                source_top_y = target_top_y * factor + offset_y
                for offset_x in range(factor):
                    source_x = target_x * factor + offset_x
                    source_index = (source_top_y * source_width + source_x) * 4
                    alpha = source[source_index + 3] / 255.0
                    alpha_sum += alpha
                    if alpha <= 0.0:
                        continue
                    for channel in range(3):
                        channel_byte = source[source_index + channel]
                        visible_channel_bytes[channel].append(channel_byte)
                        premultiplied[channel] += srgb_byte_to_linear(channel_byte) * alpha
            output_y = target_height - 1 - target_top_y
            output_index = (output_y * target_width + target_x) * 4
            target_linear[output_index + 3] = alpha_sum / (factor * factor)
            if alpha_sum > 1e-8:
                for channel in range(3):
                    linear_value = premultiplied[channel] / alpha_sum
                    target_linear[output_index + channel] = linear_value
                    encoded = linear_to_srgb_byte(linear_value)
                    block_range_exact = block_range_exact and (
                        min(visible_channel_bytes[channel])
                        <= encoded
                        <= max(visible_channel_bytes[channel])
                    )
    write_png_rgba8(target_path, target_width, target_height, target_linear)
    return {
        "method": "raw-rgba8-srgb-decode-premultiplied-box-single-encode-v1",
        "factor": factor,
        "uniformSrgbByteRoundTripExact": all(
            linear_to_srgb_byte(srgb_byte_to_linear(value)) == value
            for value in range(256)
        ),
        "eachOutputChannelWithinVisibleSourceBlockRange": block_range_exact,
    }


def crop_rgba8_png_bytes(
    source_path: Path,
    target_path: Path,
    rect_top_left: tuple[int, int, int, int],
) -> None:
    """Crop display RGBA bytes without a color-space conversion."""

    source_width, source_height, source = load_png_rgba8_bytes(source_path)
    left, top, width, height = rect_top_left
    if (
        left < 0
        or top < 0
        or width <= 0
        or height <= 0
        or left + width > source_width
        or top + height > source_height
    ):
        raise RuntimeError(
            f"Invalid RGBA8 crop {rect_top_left} for {source_path} "
            f"({source_width}x{source_height})"
        )
    target = bytearray(width * height * 4)
    for target_top_y in range(height):
        source_offset = ((top + target_top_y) * source_width + left) * 4
        target_offset = target_top_y * width * 4
        target[target_offset:target_offset + width * 4] = source[
            source_offset:source_offset + width * 4
        ]
    write_png_rgba8_bytes(target_path, width, height, target)


def compose_rgba_layers(
    output: Path,
    dimensions: tuple[int, int],
    layers: list[tuple[Path, int, int]],
) -> None:
    """Source-over display RGBA bytes without re-encoding accepted colors."""

    width, height = dimensions
    canvas = bytearray(width * height * 4)
    for path, left, top in layers:
        source_width, source_height, source = load_png_rgba8_bytes(path)
        for source_top_y in range(source_height):
            target_top_y = top + source_top_y
            if target_top_y < 0 or target_top_y >= height:
                continue
            for source_x in range(source_width):
                target_x = left + source_x
                if target_x < 0 or target_x >= width:
                    continue
                source_index = (source_top_y * source_width + source_x) * 4
                source_alpha_byte = source[source_index + 3]
                if source_alpha_byte == 0:
                    continue
                target_index = (target_top_y * width + target_x) * 4
                if source_alpha_byte == 255:
                    canvas[target_index:target_index + 4] = source[
                        source_index:source_index + 4
                    ]
                    continue
                source_alpha = source_alpha_byte / 255.0
                target_alpha = canvas[target_index + 3] / 255.0
                output_alpha = source_alpha + target_alpha * (1.0 - source_alpha)
                for channel in range(3):
                    canvas[target_index + channel] = round(
                        (
                            source[source_index + channel] * source_alpha
                            + canvas[target_index + channel]
                            * target_alpha
                            * (1.0 - source_alpha)
                        )
                        / output_alpha
                    )
                canvas[target_index + 3] = round(output_alpha * 255.0)
    write_png_rgba8_bytes(output, width, height, canvas)


def nearest_scale_rgba_png(source_path: Path, target_path: Path, scale: int) -> None:
    """Nearest-neighbor inspection enlargement without altering source pixels."""

    source_width, source_height, source = load_png_rgba8_bytes(source_path)
    target_width, target_height = source_width * scale, source_height * scale
    target = bytearray(target_width * target_height * 4)
    for source_y in range(source_height):
        for source_x in range(source_width):
            source_index = (source_y * source_width + source_x) * 4
            pixel = source[source_index:source_index + 4]
            for offset_y in range(scale):
                target_y = source_y * scale + offset_y
                for offset_x in range(scale):
                    target_x = source_x * scale + offset_x
                    target_index = (target_y * target_width + target_x) * 4
                    target[target_index:target_index + 4] = pixel
    write_png_rgba8_bytes(target_path, target_width, target_height, target)


def preview_rgba8_regression(
    source_path: Path,
    round_trip_path: Path,
    nearest_path: Path,
) -> dict[str, Any]:
    """Prove accepted opaque colors and nearest samples remain byte exact."""

    width, height, source = load_png_rgba8_bytes(source_path)
    compose_rgba_layers(round_trip_path, (width, height), [(source_path, 0, 0)])
    round_width, round_height, round_trip = load_png_rgba8_bytes(round_trip_path)
    opaque_indices = [
        index
        for index in range(0, len(source), 4)
        if source[index + 3] == 255
    ]
    opaque_exact = (
        (round_width, round_height) == (width, height)
        and all(
            source[index:index + 4] == round_trip[index:index + 4]
            for index in opaque_indices
        )
    )
    nearest_scale_rgba_png(source_path, nearest_path, 2)
    nearest_width, nearest_height, nearest = load_png_rgba8_bytes(nearest_path)
    nearest_exact = (
        (nearest_width, nearest_height) == (width * 2, height * 2)
        and all(
            nearest[(target_y * nearest_width + target_x) * 4:
                    (target_y * nearest_width + target_x) * 4 + 4]
            == source[((target_y // 2) * width + target_x // 2) * 4:
                      ((target_y // 2) * width + target_x // 2) * 4 + 4]
            for target_y in range(nearest_height)
            for target_x in range(nearest_width)
        )
    )
    return {
        "source": str(source_path),
        "roundTrip": str(round_trip_path),
        "nearest2x": str(nearest_path),
        "opaquePixelCount": len(opaque_indices),
        "opaquePixelsRgbaByteExact": opaque_exact,
        "allPixelsRgbaByteExact": source == round_trip,
        "nearestReplicationRgbaByteExact": nearest_exact,
    }


def metadata_layer_path(
    metadata: dict[str, Any],
    layer_key: str,
    resolution: str,
) -> Path:
    record = next(
        entry
        for entry in metadata["layer_composition"][layer_key]
        if entry["resolution"] == resolution
    )
    return REPO_ROOT / "public" / record["public_url"].lstrip("/")


def preview_basic_server_compact_rack() -> None:
    """Render only the visual-review prototype outside public runtime assets."""

    output_root = (
        Path(tempfile.gettempdir())
        / f"visual-production-r01-basic-compact-prototype-{date.today():%Y%m%d}"
    )
    output_root.mkdir(parents=True, exist_ok=True)
    scene = reset_file()
    palette = material_palette()
    add_camera(scene)
    add_lights(scene)
    definition = next(item for item in SERVERS if item["visualKey"] == "basic-server")
    collection = build_server_faceplate_profile(
        scene,
        definition,
        "compact-rack",
        palette,
    )
    render_collections = [collection]
    bpy.context.view_layer.update()
    records: dict[str, Any] = {}
    for orientation in PLACEABLE_ORIENTATIONS:
        oriented_width, oriented_height = configure_server_faceplate_profile_orientation(
            collection,
            "compact-rack",
            orientation,
        )
        camera_target = tuple(logical_grid_to_source_world((
            (oriented_width - 1) / 2.0,
            (oriented_height - 1) / 2.0,
            0.90,
        )))
        raw_one_x = output_root / f"basic-server_compact-rack_{orientation}_raw_1x.png"
        raw_two_x = output_root / f"basic-server_compact-rack_{orientation}_raw_2x.png"
        render_record = render_server_faceplate_profile_pair(
            scene,
            collection,
            render_collections,
            camera_target,
            raw_one_x,
            raw_two_x,
            preserve_status_mip=False,
        )
        metadata = json.loads(
            COMPACT_RACK_METADATA_PATHS[orientation].read_text(encoding="utf-8")
        )
        source_bay = metadata["rack_mount"]["mount_bays_1x"][0]
        reference_bay = {
            "bayIndex": int(source_bay["bay_index"]),
            "x": float(source_bay["x"]),
            "y": float(source_bay["y"]),
            "width": float(source_bay["width"]),
            "height": float(source_bay["height"]),
        }
        occupied = occupied_bounds_for_required_u(
            reference_bay,
            definition["requiredU"],
            RACK_PROFILES["compact-rack"]["capacityU"],
        )
        visible = alpha_visible_bounds_1x(
            raw_one_x,
            SERVER_FACEPLATE_ALPHA_THRESHOLD,
        )
        image_offset = [
            round(
                (occupied["width"] - visible["width"]) / 2.0 - visible["x"],
                6,
            ),
            round(-float(visible["y"]), 6),
        ]
        origin = metadata["pixel_authoritative_origin_1x"]
        logical_top_left = [
            float(origin[0]) + occupied["x"] + image_offset[0],
            float(origin[1]) + occupied["y"] + image_offset[1],
        ]
        composite_paths: dict[str, str] = {}
        for resolution, pixel_scale in (("1x", 1), ("2x", 2)):
            body = metadata_layer_path(
                metadata,
                "body_representations",
                resolution,
            )
            foreground = metadata_layer_path(
                metadata,
                "foreground_representations",
                resolution,
            )
            faceplate = raw_one_x if pixel_scale == 1 else raw_two_x
            composite = output_root / (
                f"basic-server_compact-rack_{orientation}_"
                f"body-faceplate-foreground_exact_{resolution}.png"
            )
            compose_rgba_layers(
                composite,
                (
                    RACK_BODY_CANVAS_1X[0] * pixel_scale,
                    RACK_BODY_CANVAS_1X[1] * pixel_scale,
                ),
                [
                    (body, 0, 0),
                    (
                        faceplate,
                        round(logical_top_left[0] * pixel_scale),
                        round(logical_top_left[1] * pixel_scale),
                    ),
                    (foreground, 0, 0),
                ],
            )
            composite_paths[resolution] = str(composite)
        accepted_body_two_x = metadata_layer_path(
            metadata,
            "body_representations",
            "2x",
        )
        accepted_foreground_two_x = metadata_layer_path(
            metadata,
            "foreground_representations",
            "2x",
        )
        accepted_rack_only = output_root / (
            f"basic-server_compact-rack_{orientation}_accepted-rack-only_exact_2x.png"
        )
        compose_rgba_layers(
            accepted_rack_only,
            (RACK_BODY_CANVAS_1X[0] * 2, RACK_BODY_CANVAS_1X[1] * 2),
            [
                (accepted_body_two_x, 0, 0),
                (accepted_foreground_two_x, 0, 0),
            ],
        )
        accepted_rack_preview = output_root / (
            f"basic-server_compact-rack_{orientation}_accepted-rack-only_preview_4x.png"
        )
        nearest_scale_rgba_png(accepted_rack_only, accepted_rack_preview, 2)
        compositor_regression = preview_rgba8_regression(
            accepted_body_two_x,
            output_root / (
                f"basic-server_compact-rack_{orientation}_"
                "accepted-body-byte-roundtrip_2x.png"
            ),
            output_root / (
                f"basic-server_compact-rack_{orientation}_"
                "accepted-body-nearest-preview_4x.png"
            ),
        )
        magnified = output_root / (
            f"basic-server_compact-rack_{orientation}_"
            "body-faceplate-foreground_preview_4x.png"
        )
        nearest_scale_rgba_png(Path(composite_paths["2x"]), magnified, 2)
        raw_magnified = output_root / (
            f"basic-server_compact-rack_{orientation}_raw_preview_8x.png"
        )
        nearest_scale_rgba_png(raw_two_x, raw_magnified, 4)
        semantic_one_x = output_root / (
            f"basic-server_compact-rack_{orientation}_semantic-dry-run_1x.png"
        )
        semantic_two_x = output_root / (
            f"basic-server_compact-rack_{orientation}_semantic-dry-run_2x.png"
        )
        write_bytes_staged(semantic_two_x, raw_two_x.read_bytes())
        semantic_downsample = downsample_server_faceplate_rgba(
            semantic_two_x,
            semantic_one_x,
            factor=2,
        )
        semantic_one_summary = server_faceplate_profile_pixel_summary(semantic_one_x, 1)
        semantic_two_summary = server_faceplate_profile_pixel_summary(semantic_two_x, 2)
        semantic_correspondence = strict_led_1x_source_correspondence(
            semantic_one_x,
            semantic_two_x,
        )
        logical_visible = {
            "x": round(image_offset[0] + visible["x"], 6),
            "y": round(image_offset[1] + visible["y"], 6),
            "width": visible["width"],
            "height": visible["height"],
        }
        records[orientation] = {
            "raw1x": str(raw_one_x),
            "raw2x": str(raw_two_x),
            "rawPreview8x": str(raw_magnified),
            "semanticDryRun1x": str(semantic_one_x),
            "semanticDryRun2x": str(semantic_two_x),
            "semanticDryRun": {
                "downsample": semantic_downsample,
                "oneX": semantic_one_summary,
                "twoX": semantic_two_summary,
                "strictLedSourceCorrespondence": semantic_correspondence,
                "pass": (
                    semantic_one_summary["strictLedLocalized"]
                    and semantic_one_summary["strictLedInControlRegion"]
                    and semantic_two_summary["strictLedLocalized"]
                    and semantic_two_summary["strictLedInControlRegion"]
                    and semantic_correspondence
                ),
            },
            "compositeExact1x": composite_paths["1x"],
            "compositeExact2x": composite_paths["2x"],
            "compositePreview4x": str(magnified),
            "acceptedRackOnlyExact2x": str(accepted_rack_only),
            "acceptedRackOnlyPreview4x": str(accepted_rack_preview),
            "compositorRegression": compositor_regression,
            "render": render_record,
            "referenceOccupiedBounds1x": occupied,
            "imageOffsetFromOccupiedBounds1x": image_offset,
            "logicalVisibleBoundsFromOccupiedTopLeft1x": logical_visible,
            "u5U6Untouched": (
                logical_visible["y"] >= -1.0
                and logical_visible["y"] + logical_visible["height"]
                <= occupied["height"] + 1.0
            ),
        }
    source_blend = output_root / "basic-server_compact-rack_prototype.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(source_blend), compress=True)
    report = {
        "status": "prototype-only-no-public-runtime-writes",
        "outputRoot": str(output_root),
        "sourceBlend": str(source_blend),
        "serverVisualKey": "basic-server",
        "rackVisualKey": "compact-rack",
        "authoredRequiredU": definition["requiredU"],
        "referenceBayCapacityU": RACK_PROFILES["compact-rack"]["capacityU"],
        "downsampleMethod": "ordinary-premultiplied-alpha-box-preview",
        "layerOrder": ["accepted-body", "prototype-faceplate", "accepted-foreground"],
        "compositorRegressionPass": all(
            record["compositorRegression"]["opaquePixelsRgbaByteExact"]
            and record["compositorRegression"]["nearestReplicationRgbaByteExact"]
            for record in records.values()
        ),
        "faceplateColorPipelinePass": all(
            record["render"]["colorPipeline"]["normalization"]["visibleRgbaByteExact"]
            and record["render"]["colorPipeline"]["downsample"][
                "uniformSrgbByteRoundTripExact"
            ]
            and record["render"]["colorPipeline"]["downsample"][
                "eachOutputChannelWithinVisibleSourceBlockRange"
            ]
            for record in records.values()
        ),
        "semanticDryRunPass": all(
            record["semanticDryRun"]["pass"]
            for record in records.values()
        ),
        "nativeOneXReadabilityPass": all(
            record["semanticDryRun"]["oneX"]["nativeOneXEquipmentReadable"]
            for record in records.values()
        ),
        "geometry": server_faceplate_component_summary(collection),
        "orientations": records,
    }
    report_path = output_root / "basic-server_compact-rack_prototype.report.json"
    report_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({**report, "report": str(report_path)}, indent=2))


def preview_server_faceplate_led_sampling() -> None:
    """Render all faceplate profiles to temp for fast LED gate iteration."""

    output_root = (
        Path(tempfile.gettempdir())
        / f"visual-production-r01-faceplate-led-sampling-{date.today():%Y%m%d}"
    )
    output_root.mkdir(parents=True, exist_ok=True)
    scene = reset_file()
    palette = material_palette()
    add_camera(scene)
    add_lights(scene)
    collections: dict[tuple[str, str], bpy.types.Collection] = {}
    for definition in SERVERS:
        for rack_visual_key in compatible_rack_visual_keys(definition):
            collections[(definition["visualKey"], rack_visual_key)] = (
                build_server_faceplate_profile(
                    scene,
                    definition,
                    rack_visual_key,
                    palette,
                )
            )
    render_collections = list(collections.values())
    bpy.context.view_layer.update()
    records: dict[str, Any] = {}
    for definition in SERVERS:
        visual_key = definition["visualKey"]
        for rack_visual_key in compatible_rack_visual_keys(definition):
            collection = collections[(visual_key, rack_visual_key)]
            for orientation in PLACEABLE_ORIENTATIONS:
                oriented_width, oriented_height = (
                    configure_server_faceplate_profile_orientation(
                        collection,
                        rack_visual_key,
                        orientation,
                    )
                )
                camera_target = tuple(logical_grid_to_source_world((
                    (oriented_width - 1) / 2.0,
                    (oriented_height - 1) / 2.0,
                    0.90,
                )))
                stem = f"{visual_key}_{rack_visual_key}_{orientation}"
                one_x = output_root / f"{stem}_1x.png"
                two_x = output_root / f"{stem}_2x.png"
                render_record = render_server_faceplate_profile_pair(
                    scene,
                    collection,
                    render_collections,
                    camera_target,
                    one_x,
                    two_x,
                    preserve_status_mip=True,
                )
                one_summary = server_faceplate_profile_pixel_summary(one_x, 1)
                two_summary = server_faceplate_profile_pixel_summary(two_x, 2)
                correspondence = strict_led_1x_source_correspondence(one_x, two_x)
                records[f"{visual_key}::{rack_visual_key}::{orientation}"] = {
                    "oneX": one_summary,
                    "twoX": two_summary,
                    "strictLedSourceCorrespondence": correspondence,
                    "colorPipeline": render_record["colorPipeline"],
                    "pass": bool(
                        one_summary["strictLedLocalized"]
                        and two_summary["strictLedLocalized"]
                        and correspondence
                    ),
                }
    report = {
        "status": (
            "pass" if all(record["pass"] for record in records.values()) else "fail"
        ),
        "outputRoot": str(output_root),
        "profileOrientations": len(records),
        "records": records,
    }
    report_path = output_root / "faceplate-led-sampling.report.json"
    report_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({**report, "report": str(report_path)}, indent=2))


def main() -> None:
    ensure_directories()
    scene = reset_file()
    palette = material_palette()
    camera = add_camera(scene)
    add_lights(scene)

    render_collections: list[bpy.types.Collection] = []
    facility_collections: dict[str, bpy.types.Collection] = {}
    placeable_collections: dict[str, bpy.types.Collection] = {}
    rack_foreground_collections: dict[str, bpy.types.Collection] = {}
    server_collections: dict[str, bpy.types.Collection] = {}
    server_faceplate_profile_collections: dict[tuple[str, str], bpy.types.Collection] = {}
    rack_front_readability_records: dict[str, Any] = {}

    for definition in FACILITIES:
        collection = build_facility(scene, definition, palette)
        facility_collections[definition["visualKey"]] = collection
        render_collections.append(collection)
    for definition in PLACEABLES:
        body_collection, foreground_collection = build_placeable(scene, definition, palette)
        placeable_collections[definition["visualKey"]] = body_collection
        render_collections.append(body_collection)
        if foreground_collection is not None:
            rack_foreground_collections[definition["visualKey"]] = foreground_collection
            render_collections.append(foreground_collection)
    for definition in SERVERS:
        collection = build_server(scene, definition, palette)
        server_collections[definition["visualKey"]] = collection
        render_collections.append(collection)
        for rack_visual_key in compatible_rack_visual_keys(definition):
            faceplate_collection = build_server_faceplate_profile(
                scene,
                definition,
                rack_visual_key,
                palette,
            )
            server_faceplate_profile_collections[(definition["visualKey"], rack_visual_key)] = faceplate_collection
            render_collections.append(faceplate_collection)
    character_collection, character_mesh, character_rig = build_character(scene, palette)
    character_actions = create_character_actions(character_rig)
    render_collections.append(character_collection)
    bpy.context.view_layer.update()

    manifest: dict[str, Any] = {
        "schemaVersion": "1.1.0",
        "recordType": "visual-production-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "first-pass-integrated",
        "authoritySha256": AUTHORITY_SHA256,
        "projection": {
            "tileBasis1x": [64, 32],
            "sourceBasis1x": [[32, -16], [-32, -16]],
            "runtimeBasis1x": [[32, 16], [-32, 16]],
            "characterStandingHeight1x": 80,
            "bodyShadowBaked": False,
        },
        "facilityShells": [],
        "placeables": [],
        "serverAssets": [],
        "character": {},
    }

    validation_checks: list[dict[str, Any]] = []
    facility_basis_records: dict[str, Any] = {}
    for definition in FACILITIES:
        visual_key = definition["visualKey"]
        width, height = definition["footprint"]
        one_x, two_x = asset_paths("facility", visual_key)
        target = tuple(logical_grid_to_source_world((width / 2, height / 2, 0.60)))
        render_pair(scene, facility_collections[visual_key], render_collections, definition["canvas"], target, one_x, two_x)
        origin = project_1x(scene, logical_grid_to_source_world((0.5, 0.5, 0.06)))
        basis_x_point = project_1x(scene, logical_grid_to_source_world((1.5, 0.5, 0.06)))
        basis_y_point = project_1x(scene, logical_grid_to_source_world((0.5, 1.5, 0.06)))
        basis = [
            [round(basis_x_point[0] - origin[0], 6), round(basis_x_point[1] - origin[1], 6)],
            [round(basis_y_point[0] - origin[0], 6), round(basis_y_point[1] - origin[1], 6)],
        ]
        facility_basis_records[visual_key] = {
            "origin1x": origin,
            "runtimeBasisMeasured1x": basis,
            "logicalGridToSourceWorld": "source=(-logicalY,-logicalX,logicalZ)",
        }
        stable_id = f"facility/{visual_key}-shell"
        manifest["facilityShells"].append({
            "visualKey": visual_key,
            "stableAssetId": stable_id,
            "footprint": [width, height],
            "origin1x": origin,
            "representations": [
                representation(stable_id, "1x", one_x, definition["canvas"]),
                representation(stable_id, "2x", two_x, (definition["canvas"][0] * 2, definition["canvas"][1] * 2)),
            ],
        })

    for definition in PLACEABLES:
        visual_key = definition["visualKey"]
        width, height = definition["footprint"]
        stable_id = f"equipment/{visual_key}"
        orientation_records: list[dict[str, Any]] = []
        readability_by_orientation: dict[str, Any] = {}
        for orientation in placeable_orientations(definition):
            oriented_width, oriented_height = configure_placeable_orientation(
                placeable_collections[visual_key],
                (width, height),
                orientation,
            )
            foreground_collection = rack_foreground_collections.get(visual_key)
            if foreground_collection is not None:
                configure_placeable_orientation(foreground_collection, (width, height), orientation)
            one_x, two_x = placeable_asset_paths(visual_key, orientation)
            footprint_center = ((oriented_width - 1) / 2.0, (oriented_height - 1) / 2.0)
            camera_target = tuple(logical_grid_to_source_world((footprint_center[0], footprint_center[1], 0.90)))
            render_pair(
                scene,
                placeable_collections[visual_key],
                render_collections,
                (256, 205),
                camera_target,
                one_x,
                two_x,
            )
            origin = project_1x(scene, logical_grid_to_source_world((0.0, 0.0, 0.0)))
            mount_bays_1x: list[dict[str, Any]] | None = None
            foreground_representations: list[dict[str, Any]] | None = None
            if foreground_collection is not None:
                mount_bays_1x = rack_mount_bay_records(
                    scene,
                    placeable_collections[visual_key],
                    origin,
                )
                foreground_one_x, foreground_two_x = rack_foreground_asset_paths(visual_key, orientation)
                render_pair(
                    scene,
                    foreground_collection,
                    render_collections,
                    RACK_BODY_CANVAS_1X,
                    camera_target,
                    foreground_one_x,
                    foreground_two_x,
                )
                foreground_stable_id = f"equipment/{visual_key}/foreground-frame"
                foreground_representations = [
                    representation(
                        foreground_stable_id,
                        "1x",
                        foreground_one_x,
                        RACK_BODY_CANVAS_1X,
                        orientation,
                    ),
                    representation(
                        foreground_stable_id,
                        "2x",
                        foreground_two_x,
                        (RACK_BODY_CANVAS_1X[0] * 2, RACK_BODY_CANVAS_1X[1] * 2),
                        orientation,
                    ),
                ]
            readability_record = rack_front_readability_record(scene, placeable_collections[visual_key])
            if readability_record is not None:
                readability_by_orientation[orientation] = readability_record
            support = [
                project_1x(scene, logical_grid_to_source_world((-0.5, -0.5, 0.0))),
                project_1x(scene, logical_grid_to_source_world((oriented_width - 0.5, -0.5, 0.0))),
                project_1x(scene, logical_grid_to_source_world((oriented_width - 0.5, oriented_height - 0.5, 0.0))),
                project_1x(scene, logical_grid_to_source_world((-0.5, oriented_height - 0.5, 0.0))),
            ]
            depth = support[2]
            xs = [point[0] for point in support]
            ys = [point[1] for point in support]
            orientation_record: dict[str, Any] = {
                "orientation": orientation,
                "origin1x": origin,
                "hitPolygon1x": support,
                "depthAnchor1x": depth,
                "visibleBoundsPixels1x": alpha_visible_bounds_1x(one_x),
                "shadow": {
                    "enabled": True,
                    "centerPixels1x": [round((min(xs) + max(xs)) / 2 + 1, 6), round(max(ys) + 2, 6)],
                    "radiusPixels1x": [round((max(xs) - min(xs)) / 2, 6), round(max(3.0, (max(ys) - min(ys)) * 0.11), 6)],
                    "softRadiusPixels1x": 3.0,
                    "alpha": 0.19,
                    "color": "#0B1722",
                    "ringCount": 8,
                    "bakedIntoBody": False,
                },
                "representations": [
                    representation(stable_id, "1x", one_x, (256, 205), orientation),
                    representation(stable_id, "2x", two_x, (512, 410), orientation),
                ],
            }
            if mount_bays_1x is not None and foreground_representations is not None:
                orientation_record["mountBays1x"] = mount_bays_1x
                orientation_record["foregroundRepresentations"] = foreground_representations
            orientation_records.append(orientation_record)
        if readability_by_orientation:
            rack_front_readability_records[visual_key] = readability_by_orientation
        configure_placeable_orientation(placeable_collections[visual_key], (width, height), "o000")
        if visual_key in rack_foreground_collections:
            configure_placeable_orientation(rack_foreground_collections[visual_key], (width, height), "o000")
        manifest["placeables"].append({
            "visualKey": visual_key,
            "stableAssetId": stable_id,
            "footprint": [width, height],
            "rotationPolicy": definition["rotationPolicy"],
            "orientations": orientation_records,
        })

    reference_rack_bays: dict[str, dict[str, dict[str, Any]]] = {
        "compact-rack": compact_rack_reference_bays(),
    }
    for rack_entry in manifest["placeables"]:
        if rack_entry["visualKey"] not in RACK_BAY_COUNTS:
            continue
        reference_rack_bays[rack_entry["visualKey"]] = {
            orientation_entry["orientation"]: next(
                bay for bay in orientation_entry["mountBays1x"] if bay["bayIndex"] == 0
            )
            for orientation_entry in rack_entry["orientations"]
        }

    profile_component_summaries: dict[tuple[str, str], dict[str, Any]] = {}
    faceplate_color_pipeline_records: dict[str, Any] = {}
    for definition in SERVERS:
        visual_key = definition["visualKey"]
        one_x, two_x = asset_paths("server", visual_key)
        render_pair(scene, server_collections[visual_key], render_collections, (128, 64), (0.0, 0.0, 0.22), one_x, two_x)
        stable_id = f"server/{visual_key}"
        rack_faceplate_profiles: list[dict[str, Any]] = []
        for rack_visual_key in compatible_rack_visual_keys(definition):
            rack_profile = RACK_PROFILES[rack_visual_key]
            capacity_u = rack_profile["capacityU"]
            faceplate_collection = server_faceplate_profile_collections[(visual_key, rack_visual_key)]
            faceplate_stable_id = f"server/{visual_key}/rack-faceplate-profile/{rack_visual_key}"
            for orientation in PLACEABLE_ORIENTATIONS:
                oriented_width, oriented_height = configure_server_faceplate_profile_orientation(
                    faceplate_collection,
                    rack_visual_key,
                    orientation,
                )
                camera_target = tuple(logical_grid_to_source_world((
                    (oriented_width - 1) / 2.0,
                    (oriented_height - 1) / 2.0,
                    0.90,
                )))
                faceplate_one_x, faceplate_two_x = server_faceplate_profile_asset_paths(
                    visual_key,
                    rack_visual_key,
                    orientation,
                )
                render_record = render_server_faceplate_profile_pair(
                    scene,
                    faceplate_collection,
                    render_collections,
                    camera_target,
                    faceplate_one_x,
                    faceplate_two_x,
                )
                faceplate_color_pipeline_records[
                    f"{visual_key}::{rack_visual_key}::{orientation}"
                ] = render_record["colorPipeline"]
                reference_bay = reference_rack_bays[rack_visual_key][orientation]
                occupied_bounds = occupied_bounds_for_required_u(
                    reference_bay,
                    definition["requiredU"],
                    capacity_u,
                )
                visible_bounds = alpha_visible_bounds_1x(
                    faceplate_one_x,
                    SERVER_FACEPLATE_ALPHA_THRESHOLD,
                )
                image_offset = [
                    round(
                        (occupied_bounds["width"] - visible_bounds["width"]) / 2.0
                        - visible_bounds["x"],
                        6,
                    ),
                    round(-float(visible_bounds["y"]), 6),
                ]
                dimensions_1x = tuple(render_record["dimensions1x"])
                rack_faceplate_profiles.append({
                    "rackVisualKey": rack_visual_key,
                    "mountProfileId": f"{rack_visual_key}::bay-0::{capacity_u}u",
                    "authoredRequiredU": definition["requiredU"],
                    "referenceBayCapacityU": capacity_u,
                    "referenceBayIndex": 0,
                    "orientation": orientation,
                    "referenceOccupiedBounds1x": occupied_bounds,
                    "imageOffsetFromOccupiedBounds1x": image_offset,
                    "representations": [
                        representation(
                            faceplate_stable_id,
                            "1x",
                            faceplate_one_x,
                            dimensions_1x,
                            orientation,
                        ),
                        representation(
                            faceplate_stable_id,
                            "2x",
                            faceplate_two_x,
                            (dimensions_1x[0] * 2, dimensions_1x[1] * 2),
                            orientation,
                        ),
                    ],
                })
            configure_server_faceplate_profile_orientation(
                faceplate_collection,
                rack_visual_key,
                "o000",
            )
            profile_component_summaries[(visual_key, rack_visual_key)] = (
                server_faceplate_component_summary(faceplate_collection)
            )
        manifest["serverAssets"].append({
            "visualKey": visual_key,
            "stableAssetId": stable_id,
            "representations": [
                representation(stable_id, "1x", one_x, (128, 64)),
                representation(stable_id, "2x", two_x, (256, 128)),
            ],
            "rackFaceplateProfiles": rack_faceplate_profiles,
        })

    frame_paths_2x: list[Path] = []
    animations: list[dict[str, Any]] = []
    frame_cursor = 0
    hide_all(render_collections, character_collection)
    configure_camera(scene, camera, (128, 128), (0.0, 0.0, CHARACTER_STANDING_HEIGHT_WORLD / 2.0))
    character_ground_1x = project_1x(scene, (0.0, 0.0, 0.0))
    character_crown_1x = project_1x(scene, (0.0, 0.0, CHARACTER_STANDING_HEIGHT_WORLD))
    character_projected_height_1x = round(abs(character_crown_1x[1] - character_ground_1x[1]), 6)
    rig_rotation_records: dict[str, list[list[float]]] = {}
    for direction, rotation in DIRECTIONS:
        character_rig.rotation_euler = (0.0, 0.0, math.radians(rotation))
        bpy.context.view_layer.update()
        rig_rotation_records[direction] = [[round(float(value), 9) for value in row] for row in character_rig.matrix_world]
        for state, frame_count, fps in ANIMATION_STATES:
            frames: list[int] = []
            character_rig.animation_data.action = character_actions[state]
            for local_frame in range(frame_count):
                scene.frame_set(local_frame)
                bpy.context.view_layer.update()
                path = SOURCE_ROOT / "frames-2x" / f"frame_{frame_cursor:03d}_{direction}_{state}_{local_frame:02d}_2x.png"
                scene.render.filepath = str(path)
                bpy.ops.render.render(write_still=True)
                normalize_rgba_png(path)
                frame_paths_2x.append(path)
                frames.append(frame_cursor)
                frame_cursor += 1
            animations.append({"direction": direction, "state": state, "frames": frames, "fps": fps, "repeat": -1})
    character_rig.animation_data.action = None
    character_rig.rotation_euler = (0.0, 0.0, 0.0)
    reset_pose(character_rig)
    scene.frame_set(0)
    bpy.context.view_layer.update()

    sheet_2x = PUBLIC_ROOT / "character" / "staff-c_2x.png"
    sheet_1x = PUBLIC_ROOT / "character" / "staff-c_1x.png"
    compose_sheet(frame_paths_2x, sheet_2x, (256, 256), 12, 8)
    downsample_rgba(sheet_2x, sheet_1x, factor=2)
    character_stable_id = "character/staff-c"
    manifest["character"] = {
        "stableAssetId": character_stable_id,
        "framePixels1x": [128, 128],
        "columns": 12,
        "rows": 8,
        "standingHeight1x": 80,
        "representations": [
            representation(character_stable_id, "1x", sheet_1x, (1536, 1024)),
            representation(character_stable_id, "2x", sheet_2x, (3072, 2048)),
        ],
        "animations": animations,
    }

    # The superseded generic facade filenames are a closed, deterministic list.
    # Remove them only after every native profile representation exists.
    generated_profile_paths = [
        REPO_ROOT / "public" / representation_record["publicUrl"].lstrip("/")
        for server_entry in manifest["serverAssets"]
        for profile in server_entry["rackFaceplateProfiles"]
        for representation_record in profile["representations"]
    ]
    if len(generated_profile_paths) != 116 or not all(path.exists() for path in generated_profile_paths):
        raise RuntimeError("Refusing obsolete faceplate cleanup before all 116 profile PNGs exist")
    obsolete_paths = obsolete_generic_faceplate_paths()
    if len(obsolete_paths) != 36 or len(set(obsolete_paths)) != 36:
        raise RuntimeError("Obsolete generic faceplate deletion list must contain exactly 36 unique files")
    obsolete_generic_faceplate_records = [
        {"path": str(path), "existedBeforeCleanup": path.exists()}
        for path in obsolete_paths
    ]
    for path in obsolete_paths:
        path.unlink(missing_ok=True)

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for collection in render_collections:
        collection.hide_render = False
    scene["character_mesh_sha256"] = mesh_signature(character_mesh)
    scene["character_armature_rest_sha256"] = armature_signature(character_rig)
    scene["character_action_names"] = sorted(action.name for action in character_actions.values())
    scene["character_direction_root_rotations"] = [entry[1] for entry in DIRECTIONS]
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)

    image_records = []
    representation_records = [
        representation
        for catalog in (manifest["facilityShells"], manifest["serverAssets"])
        for asset in catalog
        for representation in asset["representations"]
    ] + [
        representation
        for asset in manifest["serverAssets"]
        for profile in asset["rackFaceplateProfiles"]
        for representation in profile["representations"]
    ] + [
        representation
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation["representations"]
    ] + [
        representation
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation.get("foregroundRepresentations", [])
    ] + list(manifest["character"]["representations"])
    for record in representation_records:
        path = REPO_ROOT / "public" / record["publicUrl"].lstrip("/")
        dimensions = image_dimensions(path)
        alpha = alpha_summary(path)
        image_records.append({
            "publicUrl": record["publicUrl"],
            "exists": path.exists(),
            "rgba": True,
            "dimensions": list(dimensions),
            "expectedDimensions": record["dimensions"],
            "dimensionsMatch": list(dimensions) == record["dimensions"],
            "sha256": sha256(path),
            "manifestSha256Match": sha256(path) == record["sha256"],
            "alpha": alpha,
        })

    character_slot_hashes = slot_hashes(sheet_1x, (128, 128), 12, 8)
    character_collection_meshes = [obj for obj in character_collection.objects if obj.type == "MESH"]
    character_collection_armatures = [obj for obj in character_collection.objects if obj.type == "ARMATURE"]
    rack_entries = [entry for entry in manifest["placeables"] if entry["visualKey"] in RACK_BAY_COUNTS]
    rack_layer_urls = {
        representation["publicUrl"]
        for rack in rack_entries
        for orientation in rack["orientations"]
        for representation in orientation["foregroundRepresentations"]
    }
    server_faceplate_profile_urls = {
        representation["publicUrl"]
        for server in manifest["serverAssets"]
        for profile in server["rackFaceplateProfiles"]
        for representation in profile["representations"]
    }
    alpha_by_url = {item["publicUrl"]: item["alpha"] for item in image_records}
    representation_by_url = {record["publicUrl"]: record for record in representation_records}
    profile_validation_by_url: dict[str, Any] = {}
    profile_pairs_native_scale_exact: list[bool] = []
    for server in manifest["serverAssets"]:
        visual_key = server["visualKey"]
        for profile in server["rackFaceplateProfiles"]:
            rack_visual_key = profile["rackVisualKey"]
            structural = profile_component_summaries[(visual_key, rack_visual_key)]
            pixel_summaries = {
                representation_record["resolution"]: server_faceplate_profile_pixel_summary(
                    REPO_ROOT / "public" / representation_record["publicUrl"].lstrip("/"),
                    int(representation_record["pixelScale"]),
                )
                for representation_record in profile["representations"]
            }
            one_x_summary = pixel_summaries["1x"]
            two_x_summary = pixel_summaries["2x"]
            one_x_path = REPO_ROOT / "public" / profile["representations"][0][
                "publicUrl"
            ].lstrip("/")
            two_x_path = REPO_ROOT / "public" / profile["representations"][1][
                "publicUrl"
            ].lstrip("/")
            strict_source_correspondence = strict_led_1x_source_correspondence(
                one_x_path,
                two_x_path,
            )
            native_pair_exact = (
                profile["representations"][1]["dimensions"]
                == [value * 2 for value in profile["representations"][0]["dimensions"]]
                and all(
                    abs(two_x_summary["visibleBounds"][key] / 2.0 - one_x_summary["visibleBounds"][key]) <= 1.0
                    for key in ("x", "y", "width", "height")
                )
            )
            profile_pairs_native_scale_exact.append(native_pair_exact)
            occupied = profile["referenceOccupiedBounds1x"]
            fraction = profile["authoredRequiredU"] / profile["referenceBayCapacityU"]
            # Occupied bounds retain the mounting plane's fixed diagonal span;
            # no extra AABB-ratio allowance is required after U projection.
            isometric_planar_allowance = 0.0
            for representation_record in profile["representations"]:
                url = representation_record["publicUrl"]
                pixel_scale = int(representation_record["pixelScale"])
                pixel_summary = pixel_summaries[representation_record["resolution"]]
                visible = pixel_summary["visibleBounds"]
                offset_x, offset_y = profile["imageOffsetFromOccupiedBounds1x"]
                logical_visible = {
                    "x": round(offset_x + visible["x"] / pixel_scale, 6),
                    "y": round(offset_y + visible["y"] / pixel_scale, 6),
                    "width": round(visible["width"] / pixel_scale, 6),
                    "height": round(visible["height"] / pixel_scale, 6),
                }
                logical_right = logical_visible["x"] + logical_visible["width"]
                logical_bottom = logical_visible["y"] + logical_visible["height"]
                compact_visible_rect_exact = (
                    rack_visual_key != "compact-rack"
                    or (
                        logical_visible["y"] >= -1.0
                        and logical_bottom <= occupied["height"] + 1.0
                    )
                )
                projected_u_envelope_exact = (
                    logical_visible["x"] >= -2.0
                    and logical_right <= occupied["width"] + 2.0
                    and logical_visible["y"] >= -1.0
                    and logical_bottom
                        <= occupied["height"] + isometric_planar_allowance + 2.0
                    and compact_visible_rect_exact
                )
                profile_validation_by_url[url] = {
                    "serverVisualKey": visual_key,
                    "rackVisualKey": rack_visual_key,
                    "orientation": profile["orientation"],
                    "resolution": representation_record["resolution"],
                    "pixelScale": pixel_scale,
                    "authoredRequiredU": profile["authoredRequiredU"],
                    "referenceBayCapacityU": profile["referenceBayCapacityU"],
                    "dimensions": representation_record["dimensions"],
                    "visibleBounds": visible,
                    "logicalVisibleBoundsFromOccupiedTopLeft1x": logical_visible,
                    "referenceOccupiedBounds1x": occupied,
                    "imageOffsetFromOccupiedBounds1x": profile["imageOffsetFromOccupiedBounds1x"],
                    "isometricPlanarAllowanceBelowOccupiedRect1x": round(isometric_planar_allowance, 6),
                    "compactVisibleRectWithinOccupiedU": compact_visible_rect_exact,
                    **structural,
                    "nativeScaleExact": native_pair_exact,
                    "visiblePixelsWithinAuthoredU": (
                        structural["geometryWithinAuthoredU"] and projected_u_envelope_exact
                    ),
                    "cyanPixelCount": pixel_summary["cyanPixelCount"],
                    "cyanIndicatorsPresent": pixel_summary["cyanIndicatorsPresent"],
                    "strictLedPixelCount": pixel_summary["strictLedPixelCount"],
                    "strictLedFractionOfVisiblePixels": pixel_summary[
                        "strictLedFractionOfVisiblePixels"
                    ],
                    "strictLedDensityWithinLimit": pixel_summary[
                        "strictLedDensityWithinLimit"
                    ],
                    "strictLedUsesTinyAssetAbsoluteFallback": pixel_summary[
                        "strictLedUsesTinyAssetAbsoluteFallback"
                    ],
                    "strictLedConnectedComponentCount": pixel_summary[
                        "strictLedConnectedComponentCount"
                    ],
                    "largestStrictLedComponentPixels": pixel_summary[
                        "largestStrictLedComponentPixels"
                    ],
                    "strictLedLocalized": pixel_summary["strictLedLocalized"],
                    "strictLedInControlRegion": pixel_summary["strictLedInControlRegion"],
                    "strictLedSourceCorrespondence": (
                        strict_source_correspondence
                        if representation_record["resolution"] == "1x"
                        else True
                    ),
                    "strictLedBounds": pixel_summary["strictLedBounds"],
                    **(
                        {
                            key: pixel_summary[key]
                            for key in (
                                "medianVisibleLuma",
                                "midtoneVisiblePixelFraction",
                                "deepShadowVisiblePixelFraction",
                                "horizontalEquipmentBandCount",
                                "strongHorizontalBoundaryCount",
                                "nativeOneXBandBaselineLuma",
                                "nativeOneXBandThresholdLuma",
                                "nativeOneXEquipmentReadable",
                            )
                        }
                        if pixel_scale == 1
                        else {}
                    ),
                }

    expected_profile_keys = [
        (definition["visualKey"], rack_visual_key, orientation)
        for definition in SERVERS
        for rack_visual_key in compatible_rack_visual_keys(definition)
        for orientation in PLACEABLE_ORIENTATIONS
    ]
    actual_profile_keys = [
        (server["visualKey"], profile["rackVisualKey"], profile["orientation"])
        for server in manifest["serverAssets"]
        for profile in server["rackFaceplateProfiles"]
    ]
    high_density_entry = next(
        entry for entry in manifest["placeables"] if entry["visualKey"] == "high-density-rack"
    )
    high_density_translation_exact = True
    for orientation_entry in high_density_entry["orientations"]:
        bay_zero, bay_one = orientation_entry["mountBays1x"]
        for server in manifest["serverAssets"]:
            for profile in server["rackFaceplateProfiles"]:
                if (
                    profile["rackVisualKey"] != "high-density-rack"
                    or profile["orientation"] != orientation_entry["orientation"]
                ):
                    continue
                expected_bay_one = occupied_bounds_for_required_u(
                    bay_one,
                    profile["authoredRequiredU"],
                    profile["referenceBayCapacityU"],
                )
                translated = {
                    "x": profile["referenceOccupiedBounds1x"]["x"] + bay_one["x"] - bay_zero["x"],
                    "y": profile["referenceOccupiedBounds1x"]["y"] + bay_one["y"] - bay_zero["y"],
                    "width": profile["referenceOccupiedBounds1x"]["width"],
                    "height": profile["referenceOccupiedBounds1x"]["height"],
                }
                high_density_translation_exact = high_density_translation_exact and all(
                    abs(translated[key] - expected_bay_one[key]) <= 0.001
                    for key in ("x", "y", "width", "height")
                )
    checks = {
        "allRepresentationPathsExist": all(item["exists"] for item in image_records),
        "allPngRgba": all(item["rgba"] for item in image_records),
        "allDimensionsMatch": all(item["dimensionsMatch"] for item in image_records),
        "allHashesMatchManifest": all(item["manifestSha256Match"] for item in image_records),
        "allAlphaCornersTransparent": all(item["alpha"]["transparentCorners"] for item in image_records),
        "allOneXTwoXPairsPresent": len(representation_records) == 174,
        "facilityRuntimeBasisExact": all(
            all(
                abs(measured - expected) <= 0.001
                for measured_vector, expected_vector in zip(record["runtimeBasisMeasured1x"], [[32.0, 16.0], [-32.0, 16.0]])
                for measured, expected in zip(measured_vector, expected_vector)
            )
            for record in facility_basis_records.values()
        ),
        "facilityOriginsRecorded": len(facility_basis_records) == 6 and all(len(record["origin1x"]) == 2 for record in facility_basis_records.values()),
        "placeableDomainOriginsAndRuntimeFootprintsExact": all(placeable_runtime_metadata_matches(entry) for entry in manifest["placeables"]),
        "rackOrientationPairsComplete": all(
            [orientation["orientation"] for orientation in entry["orientations"]] == ["o000", "o090"]
            for entry in manifest["placeables"]
            if entry["rotationPolicy"] == "furniture-orientations"
        ),
        "rackLayerAssetsComplete": (
            {entry["visualKey"] for entry in rack_entries} == set(RACK_BAY_COUNTS)
            and all(
                [orientation["orientation"] for orientation in entry["orientations"]] == ["o000", "o090"]
                and all(
                    [record["resolution"] for record in orientation["foregroundRepresentations"]] == ["1x", "2x"]
                    and [record["dimensions"] for record in orientation["foregroundRepresentations"]] == [[256, 205], [512, 410]]
                    for orientation in entry["orientations"]
                )
                for entry in rack_entries
            )
        ),
        "rackMountBayMetadataExact": all(
            all(
                len(orientation["mountBays1x"]) == RACK_BAY_COUNTS[entry["visualKey"]]
                and [bay["bayIndex"] for bay in orientation["mountBays1x"]]
                    == list(range(RACK_BAY_COUNTS[entry["visualKey"]]))
                and all(
                    all(math.isfinite(float(bay[key])) for key in ("x", "y", "width", "height"))
                    and bay["width"] > 0.0
                    and bay["height"] > 0.0
                    and [round(bay["width"]), round(bay["height"])] != [34, 72]
                    for bay in orientation["mountBays1x"]
                )
                for orientation in entry["orientations"]
            )
            for entry in rack_entries
        ),
        "rackForegroundLayersHaveTransparentCorners": (
            len(rack_layer_urls) == 12
            and all(alpha_by_url[url]["transparentCorners"] for url in rack_layer_urls)
        ),
        "serverRackFaceplateProfilesComplete": (
            len(expected_profile_keys) == 58
            and actual_profile_keys == expected_profile_keys
            and len(server_faceplate_profile_urls) == 116
            and all(
                profile["referenceBayIndex"] == 0
                and profile["mountProfileId"]
                    == f"{profile['rackVisualKey']}::bay-0::{profile['referenceBayCapacityU']}u"
                and [record["resolution"] for record in profile["representations"]] == ["1x", "2x"]
                for entry in manifest["serverAssets"]
                for profile in entry["rackFaceplateProfiles"]
            )
        ),
        "serverRackFaceplateProfilesHaveTransparentCorners": (
            len(server_faceplate_profile_urls) == 116
            and all(alpha_by_url[url]["transparentCorners"] for url in server_faceplate_profile_urls)
        ),
        "serverRackFaceplatesNativeScaleExact": (
            len(profile_pairs_native_scale_exact) == 58
            and all(profile_pairs_native_scale_exact)
            and all(record["nativeScaleExact"] for record in profile_validation_by_url.values())
        ),
        "serverRackFaceplatesSingleChassis": (
            len(profile_validation_by_url) == 116
            and all(record["singleChassisExact"] for record in profile_validation_by_url.values())
        ),
        "serverRackFaceplatesStayWithinAuthoredU": (
            len(profile_validation_by_url) == 116
            and all(record["visiblePixelsWithinAuthoredU"] for record in profile_validation_by_url.values())
        ),
        "compactBasicU5U6Untouched": all(
            record["compactVisibleRectWithinOccupiedU"]
            and record["logicalVisibleBoundsFromOccupiedTopLeft1x"]["y"] >= -1.0
            for record in profile_validation_by_url.values()
            if record["serverVisualKey"] == "basic-server"
            and record["rackVisualKey"] == "compact-rack"
        ),
        "serverRackFaceplatesHighDensityBayTranslationExact": high_density_translation_exact,
        "serverRackFaceplatesRetainCyanIndicators": (
            len(profile_validation_by_url) == 116
            and all(
                record["cyanIndicatorsPresent"]
                for record in profile_validation_by_url.values()
            )
        ),
        "serverRackFaceplatesHaveLocalizedStatusLed": (
            len(profile_validation_by_url) == 116
            and all(
                record["strictLedLocalized"]
                and record["strictLedInControlRegion"]
                and record["strictLedSourceCorrespondence"]
                for record in profile_validation_by_url.values()
            )
        ),
        "serverRackFaceplatesReadAsHorizontalEquipmentAtNative1x": (
            len([
                record
                for record in profile_validation_by_url.values()
                if record["serverVisualKey"] == "basic-server"
                and record["rackVisualKey"] == "compact-rack"
                and record["resolution"] == "1x"
            ]) == 2
            and all(
                record["nativeOneXEquipmentReadable"]
                for record in profile_validation_by_url.values()
                if record["serverVisualKey"] == "basic-server"
                and record["rackVisualKey"] == "compact-rack"
                and record["resolution"] == "1x"
            )
        ),
        "serverRackFaceplateColorPipelineExact": (
            len(faceplate_color_pipeline_records) == 58
            and all(
                record["normalization"]["visibleRgbaByteExact"]
                and record["normalization"]["transparentRgbZeroed"]
                and record["downsample"]["method"] == SERVER_FACEPLATE_DOWNSAMPLE_METHOD
                and record["downsample"]["uniformSrgbByteRoundTripExact"]
                and 1 <= record["downsample"]["semanticStrictLedBlocks"]
                    <= SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS
                and record["downsample"]["semanticStrictLedMaxTargetPixels"]
                    == SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS
                and record["downsample"]["semanticStrictLedCandidateBlocks"]
                    >= record["downsample"]["semanticStrictLedBlocks"]
                and record["downsample"]["semanticNonRetainedCandidateMethod"]
                    == SERVER_FACEPLATE_SEMANTIC_NEUTRALIZATION_METHOD
                and record["downsample"]["semanticNonRetainedLinearRedToGreenMin"]
                    == SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN
                and isinstance(
                    record["downsample"]["semanticNeutralizedBlocks"], int
                )
                and record["downsample"]["semanticNeutralizedBlocks"] >= 0
                for record in faceplate_color_pipeline_records.values()
            )
        ),
        "obsoleteGenericFaceplatesRemoved": (
            len(obsolete_paths) == 36
            and all(not path.exists() for path in obsolete_paths)
            and '"rackfaceplates"' not in json.dumps(manifest, sort_keys=True).lower()
        ),
        "rackFrontFacesUnobstructed": (
            set(rack_front_readability_records) == {"expansion-rack", "high-density-rack"}
            and all(
                set(by_orientation) == {"o000", "o090"}
                and all(record["frontFacesUnobstructed"] for record in by_orientation.values())
                for by_orientation in rack_front_readability_records.values()
            )
        ),
        "serverAndCharacterSingleAttachmentsUnaffected": all("footprint" not in entry for entry in manifest["serverAssets"]) and "footprint" not in manifest["character"],
        "characterFrameCount96": frame_cursor == 96,
        "characterStandingHeight80": abs(character_projected_height_1x - 80.0) <= 0.001,
        "characterAnimationMappingCovers96": sorted(frame for animation in animations for frame in animation["frames"]) == list(range(96)),
        "characterSlotsUnique96": len(set(character_slot_hashes)) == 96,
        "characterOneMesh": len(character_collection_meshes) == 1 and character_collection_meshes[0] == character_mesh,
        "characterOneArmature": len(character_collection_armatures) == 1 and character_collection_armatures[0] == character_rig,
        "characterRootOnlyOrientation": [rotation for _, rotation in DIRECTIONS] == [0.0, 90.0, 180.0, 270.0],
        "characterCommonActions": sorted(action["state"] for action in character_actions.values()) == ["idle", "sit-idle", "walk", "work"],
        "bodyShadowsNotBaked": manifest["projection"]["bodyShadowBaked"] is False and all(
            not orientation["shadow"]["bakedIntoBody"]
            for item in manifest["placeables"]
            for orientation in item["orientations"]
        ),
        "blendPreserved": BLEND_PATH.exists(),
        "canonicalAuthorityRecorded": manifest["authoritySha256"] == AUTHORITY_SHA256,
    }
    validation = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": "pass" if all(checks.values()) else "fail",
        "blenderVersion": bpy.app.version_string,
        "checks": checks,
        "summary": {"passed": sum(1 for value in checks.values() if value), "failed": sum(1 for value in checks.values() if not value), "total": len(checks)},
        "facilityProjection": facility_basis_records,
        "rackFrontReadability": rack_front_readability_records,
        "serverRackFaceplateProfiles": profile_validation_by_url,
        "serverRackFaceplateColorPipeline": faceplate_color_pipeline_records,
        "obsoleteGenericFaceplates": obsolete_generic_faceplate_records,
        "character": {
            "assemblyMethod": character_mesh["assembly_method"],
            "frameCount": frame_cursor,
            "standingHeightMeasured1x": character_projected_height_1x,
            "uniqueSlotHashes": len(set(character_slot_hashes)),
            "meshCount": len(character_collection_meshes),
            "armatureCount": len(character_collection_armatures),
            "meshSha256": mesh_signature(character_mesh),
            "armatureRestSha256": armature_signature(character_rig),
            "rootMatrices": rig_rotation_records,
            "actionNames": sorted(action.name for action in character_actions.values()),
        },
        "images": image_records,
        "source": {
            "pngWriteMethod": PNG_WRITE_METHOD,
            "serverFaceplateDownsampleMethod": SERVER_FACEPLATE_DOWNSAMPLE_METHOD,
            "serverFaceplateNativeOneXReadabilityMethod": (
                SERVER_FACEPLATE_NATIVE_ONE_X_READABILITY_METHOD
            ),
            "serverFaceplateNativeOneXReadabilityPolicy": {
                "medianVisibleLumaMin": SERVER_FACEPLATE_READABLE_MEDIAN_LUMA_MIN,
                "midtoneLumaMin": SERVER_FACEPLATE_MIDTONE_LUMA_MIN,
                "midtoneVisibleFractionMin": (
                    SERVER_FACEPLATE_MIDTONE_VISIBLE_FRACTION_MIN
                ),
                "deepShadowLumaMax": SERVER_FACEPLATE_DEEP_SHADOW_LUMA_MAX,
                "deepShadowVisibleFractionMax": (
                    SERVER_FACEPLATE_DEEP_SHADOW_VISIBLE_FRACTION_MAX
                ),
                "readableRowMinWidthFraction": (
                    SERVER_FACEPLATE_READABLE_ROW_MIN_WIDTH_FRACTION
                ),
                "horizontalBandProminenceLuma": (
                    SERVER_FACEPLATE_HORIZONTAL_BAND_PROMINENCE_LUMA
                ),
                "horizontalBandMinRows": SERVER_FACEPLATE_HORIZONTAL_BAND_MIN_ROWS,
                "strongBoundaryDeltaLuma": (
                    SERVER_FACEPLATE_STRONG_BOUNDARY_DELTA_LUMA
                ),
                "horizontalBandCountMin": SERVER_FACEPLATE_HORIZONTAL_BAND_COUNT_MIN,
                "strongBoundaryCountMin": SERVER_FACEPLATE_STRONG_BOUNDARY_COUNT_MIN,
            },
            "serverFaceplateStrictLedLocalizationPolicy": {
                "maximumVisibleFraction": (
                    SERVER_FACEPLATE_STRICT_LED_MAX_VISIBLE_FRACTION
                ),
                "minimumPixelsPerPixelScaleSquared": 1,
                "maximumConnectedComponents": 2,
                "componentConnectivityRadiusPerPixelScale": (
                    SERVER_FACEPLATE_STRICT_LED_COMPONENT_RADIUS_PER_SCALE
                ),
                "minimumPixelsMaySpanNearbyComponents": True,
                "maximumLogicalSpan": SERVER_FACEPLATE_STRICT_LED_MAX_LOGICAL_SPAN,
                "tinyAssetAbsoluteFallback": {
                    "maximumConnectedComponents": (
                        SERVER_FACEPLATE_STRICT_LED_TINY_MAX_COMPONENTS
                    ),
                    "maximumPixelsPerPixelScaleSquared": (
                        SERVER_FACEPLATE_STRICT_LED_TINY_MAX_PIXELS_PER_SCALE_SQUARED
                    ),
                    "maximumLogicalWidth": (
                        SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_WIDTH
                    ),
                    "maximumLogicalHeight": (
                        SERVER_FACEPLATE_STRICT_LED_TINY_MAX_LOGICAL_HEIGHT
                    ),
                },
            },
            "blendFile": str(BLEND_PATH),
            "blendSha256": sha256(BLEND_PATH),
            "scriptFile": str(SCRIPT_PATH),
            "scriptSha256": sha256(SCRIPT_PATH),
            "manifestFile": str(MANIFEST_PATH),
            "manifestSha256": sha256(MANIFEST_PATH),
            "commonAuthoritySha256": AUTHORITY_SHA256,
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    log = f"""# Visual Production R01 checkpoint log

## CP-01 — Authority and structure lock

- Projection authority: `anchor/projection r03`, 64×32 at 1x.
- Common material/light authority: R02C01 `{AUTHORITY_SHA256}`.
- Character structure: approved Character C single-mesh/single-armature proportions.
- Generation path: Blender {bpy.app.version_string} headless; ImageGen not used.

## CP-02 — Deterministic 3D production

- Six integrated facility shells built as visual-only projections with floor grid, rear walls, inner corner, low front cutaway plinth, frames, and restrained facility accent variants.
- Four missing placeables built on the shared 256×205 / 512×410 canvas with direction metadata and engine-separated shadow definitions; the three player-managed racks provide `o000` and `o090` while the legacy PC station remains `fixed-o000`.
- Nine server UI thumbnails plus rack-profile-specific installed-server facias built from one graphite/steel-blue chassis language; grade changes finish and vent density without changing chassis count.

## CP-03 — Character animation production

- One canonical Character C mesh and one canonical armature retained in the source blend.
- Four directions use armature-object root Z rotation only.
- Shared idle/walk/sit-idle/work actions produced 96 fixed-order slots at 4/8 FPS.
- 1x crown-to-ground scale authority remains 80 px; body shadows are absent.

## CP-04 — Runtime package and verification

- Manifest: `{MANIFEST_PATH}`
- Technical validation: `{VALIDATION_PATH}`
- Source blend: `{BLEND_PATH}`
- Result: `{validation['status']}` ({validation['summary']['passed']}/{validation['summary']['total']} checks).

## CP-05 — Runtime-basis integration correction

- Browser QA exposed that source-camera +X/+Y projected upward while runtime `tileToIso` +X/+Y projects downward.
- Facility and placeable geometry now use the structural mapping `source=(-logicalY,-logicalX,logicalZ)`; the common camera and global runtime basis remain unchanged.
- Facility walls were moved to logical low-edge rear boundaries and cutaway plinths to logical high-edge front boundaries before projection.
- Placeable origin metadata now represents domain tile `(0,0)` center, and hit/depth polygons use cell boundaries `[-0.5, width-0.5] × [-0.5, height-0.5]` in the runtime basis.
- Server thumbnails and the character sheet remain single-attachment assets without logical grid footprints and required no coordinate remap.

## CP-06 — Runtime authority and UI completion correction

- Bridge Bay authoring package was re-audited: all six interaction states remain `runtime_supported=false`, and the package remains `runtime_registered=false` / `production_approved=false`.
- Runtime preload and Office rendering now use only the approved empty-seat `static + chair-in` layers for o000/o090; unsupported state textures remain preserved on disk but are not registered or rendered.
- Assigned researchers use the independent R01 Staff C work animation with named first-pass attachments `o000=(-2,+13,right)` and `o090=(+2,+13,left)` in `static → actor → chair-in` order.
- Facility, furniture, rack, server, and character management cards resolve accepted Bridge, standalone, or R01 representations through one layered preview contract.

## CP-07 — Rack-front readability correction

- The expansion rack's opaque front slab was replaced by a shallow raised rear service bridge, preserving the blue service identity without covering either server fascia.
- The high-density rack's opaque front slab was replaced by a raised slim louvered side cooling spine, leaving both physical server bays readable in both rack orientations.
- Build-time geometry validation projects evaluated world bounds through the common camera and rejects any closer service or cooling auxiliary whose screen hull overlaps a readable rack front.

## CP-08 — Player-managed rack orientation completion

- Basic, expansion, and high-density racks now render distinct rigid `o000` and `o090` views from the same procedural geometry.
- Every direction records its own origin, footprint hit polygon, depth anchor, visible alpha bounds, shadow, and 1x/2x representation.
- Runtime texture keys carry the direction and build validation requires complete pairs plus readable expansion/high-density fronts in both views.

## CP-09 — Physical rack-layer composition correction

- Static painted module fronts were removed. Basic and expansion racks now expose one empty recessed physical bay; high-density exposes exactly two.
- Each rack orientation records Blender-projected, rack-position-relative `mountBays1x` rectangles and a transparent full-canvas `foregroundRepresentations` pair containing only the physical frame, rails, U ticks, and fasteners.
- Every capacity-compatible server/rack pair provides tight native `rackFaceplateProfiles` for `o000` and `o090` at 1x/2x while retaining the original UI-thumbnail representations: 29 pairs, 58 directional profiles, and 116 profile PNGs.
- Runtime composition is explicitly `empty rack body → installed server faceplate profile → foreground frame/rails`; no common backplate asset, generic destination-stretched facade, or nonuniform scale remains.

## CP-10 — Rack-native single-chassis installed-server correction

- Each compatible profile uses the rack's common isometric camera, light rig, bay geometry, capacity, and the server's authored `requiredU`; the resulting PNG is tightly cropped and placed at native size with a logical 1x offset.
- Every server is one coherent midtone neutral-slate chassis: strong horizontal top/bottom boundaries group one broad upper three-louver vent bank, one middle service shelf with a single three-caddy row, and one lower service/control band. Two short horizontal release tabs and one tiny localized cyan indicator remain shared chassis details. Dark pixels are limited to recesses and louver slots; there is no per-U repetition, dot mesh, bright vertical perimeter, vertical pull, or cyan panel. Grade changes finish and density, never chassis count.
- Faceplate-only 2x→1x generation uses `{SERVER_FACEPLATE_DOWNSAMPLE_METHOD}`. Blender RGBA8 is normalized and cropped without changing visible bytes; ordinary blocks receive one explicit sRGB decode, one linear premultiplied box filter, and one encode. Only a sufficiently bright strict high-chroma rendered source sample can trigger localized status-light preservation, capped to the strongest connected one or two target blocks; non-retained candidate averages are moved just beyond the strict cyan predicate with linear luma and alpha preserved.
- Native 1x readability uses `{SERVER_FACEPLATE_NATIVE_ONE_X_READABILITY_METHOD}` and independently requires a midtone-dominant facade, limited deep shadow, at least two broad horizontal equipment bands, and at least two strong row boundaries for compact basic o000/o090.
- Build and independent verification require complete capacity-derived profile coverage, exact 1x/2x native scale, single-chassis topology, authored-U containment, compact basic U5–U6 clearance, high-density bay-0-to-bay-1 translation equivalence, strict right-half control-region LED localization with aligned 2x source correspondence, native-1x horizontal-equipment readability, and removal of the obsolete generic facade files. LED connected-component grouping uses a one-logical-pixel scale-aware radius so adjacent 2x AA fragments from the same physical lamp contribute to the required source footprint.

## First-pass design assumptions for later review

- Facility-specific colors are restrained derived accents, not new gameplay distinctions.
- Facility doors, windows, and connection topology remain decorative shell details; gameplay topology is unchanged.
- Rack bay count is physical (`1 / 1 / 2` for basic / expansion / high-density); rack U capacity remains domain data and is not baked into pixels.
- `personal-pc-station` includes an integrated stool as a visual completeness assumption; it does not create an additional placeable.
- Character face/clothing identity is a production-friendly first pass derived from approved Character C proportions; final identity art review may revise surface details without changing rig, scale, or animation layout.
- Sit/work poses target generic desk ergonomics because a specific runtime seat/desk attachment contract was not supplied for these global animations.
"""
    CHECKPOINT_LOG_PATH.write_text(log, encoding="utf-8")

    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "representations": len(representation_records),
        "characterFrames": frame_cursor,
    }, indent=2))


if __name__ == "__main__":
    script_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--preview-basic-compact" in script_args:
        preview_basic_server_compact_rack()
    elif "--preview-faceplate-led-sampling" in script_args:
        preview_server_faceplate_led_sampling()
    else:
        main()
