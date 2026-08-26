"""Re-verify the generated visual-production R01 package with Blender Python."""

from __future__ import annotations

import hashlib
import json
import math
import re
import statistics
import struct
import sys
import zlib
from array import array
from pathlib import Path

import bpy


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
TOOLS_ROOT = SCRIPT_DIR.parent
if str(TOOLS_ROOT) not in sys.path:
    sys.path.insert(0, str(TOOLS_ROOT))

from provenance_relocation import provenance_file_matches, resolve_recorded_path  # noqa: E402

PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "visual-production" / "r01"
MANIFEST_PATH = PUBLIC_ROOT / "visual-production-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "visual-production-r01.technical-validation.json"
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_visual_production_r01.py"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
RACK_BAY_COUNTS = {"basic-rack": 1, "expansion-rack": 1, "high-density-rack": 2}
RACK_CAPACITY_U = {
    "compact-rack": 6,
    "basic-rack": 12,
    "expansion-rack": 36,
    "high-density-rack": 30,
}
SERVER_REQUIRED_U = {
    "efficient-server": 2,
    "basic-server": 4,
    "compute-server": 6,
    "efficient-server-v2": 4,
    "efficient-server-v3": 8,
    "balanced-server-v2": 8,
    "balanced-server-v3": 16,
    "compute-server-v2": 12,
    "compute-server-v3": 24,
}
PROFILE_ORIENTATIONS = ("o000", "o090")
PROFILE_ALPHA_THRESHOLD = 0.05
PROFILE_HORIZONTAL_TOLERANCE_1X = 2.0
PROFILE_TOP_ALIGNMENT_TOLERANCE_1X = 1.0
PROFILE_COMPACT_BOTTOM_TOLERANCE_1X = 1.0
SERVER_FACEPLATE_DOWNSAMPLE_METHOD = (
    "raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2"
)
SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS = 2
SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN = 0.50
SERVER_FACEPLATE_SEMANTIC_NEUTRALIZATION_METHOD = (
    "linear-luma-preserving-chroma-neutralization-v1"
)
STRICT_LED_ALPHA_MIN = 0.05
STRICT_LED_GREEN_MIN = 0.12
STRICT_LED_BLUE_MIN = 0.18
STRICT_LED_GREEN_RED_DELTA_MIN = 0.10
STRICT_LED_BLUE_RED_DELTA_MIN = 0.16
STRICT_LED_SOURCE_RED_TO_GREEN_MAX = 0.45
STRICT_LED_VISIBLE_FRACTION_MAX = 0.03
STRICT_LED_COMPONENT_COUNT_MAX = 2
STRICT_LED_COMPONENT_RADIUS_PER_SCALE = 1
STRICT_LED_TINY_MAX_PIXEL_MULTIPLIER = 4
STRICT_LED_TINY_MAX_LOGICAL_SPAN = 2
STRICT_LED_SOURCE_PREDICATE = {
    "alphaMinExclusive": STRICT_LED_ALPHA_MIN,
    "linearGreenMin": STRICT_LED_GREEN_MIN,
    "linearBlueMin": STRICT_LED_BLUE_MIN,
    "linearGreenMinusRedMin": STRICT_LED_GREEN_RED_DELTA_MIN,
    "linearBlueMinusRedMin": STRICT_LED_BLUE_RED_DELTA_MIN,
    "linearRedToGreenMaxInclusive": STRICT_LED_SOURCE_RED_TO_GREEN_MAX,
}
SERVER_FACEPLATE_NATIVE_ONE_X_READABILITY_METHOD = (
    "native-1x-midtone-horizontal-equipment-v1"
)
NATIVE_ONE_X_READABILITY_POLICY = {
    "medianVisibleLumaMin": 32.0,
    "midtoneLumaMin": 30.0,
    "midtoneVisibleFractionMin": 0.50,
    "deepShadowLumaMax": 20.0,
    "deepShadowVisibleFractionMax": 0.25,
    "readableRowMinWidthFraction": 2.0 / 3.0,
    "horizontalBandProminenceLuma": 6.0,
    "horizontalBandMinRows": 2,
    "strongBoundaryDeltaLuma": 8.0,
    "horizontalBandCountMin": 2,
    "strongBoundaryCountMin": 2,
}
SERVER_FACEPLATE_CROP_METHOD = "raw-rgba8-byte-preserving-v1"
ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X = 0.5
COMPACT_RACK_MOUNT_PLANE_MIN_ABS_SLOPE = 0.25
STRICT_LED_LOCALIZATION_POLICY = {
    "maximumVisibleFraction": STRICT_LED_VISIBLE_FRACTION_MAX,
    "minimumPixelsPerPixelScaleSquared": 1,
    "maximumConnectedComponents": STRICT_LED_COMPONENT_COUNT_MAX,
    "componentConnectivityRadiusPerPixelScale": (
        STRICT_LED_COMPONENT_RADIUS_PER_SCALE
    ),
    "minimumPixelsMaySpanNearbyComponents": True,
    "maximumLogicalSpan": 6,
    "tinyAssetAbsoluteFallback": {
        "maximumConnectedComponents": 1,
        "maximumPixelsPerPixelScaleSquared": STRICT_LED_TINY_MAX_PIXEL_MULTIPLIER,
        "maximumLogicalWidth": STRICT_LED_TINY_MAX_LOGICAL_SPAN,
        "maximumLogicalHeight": STRICT_LED_TINY_MAX_LOGICAL_SPAN,
    },
}
COMPACT_RACK_METADATA_PATHS = {
    orientation: REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / "compact-rack"
    / "c3-b-r02p01" / f"equipment_compact-rack_{orientation}_c3-b-r02p01.metadata.json"
    for orientation in PROFILE_ORIENTATIONS
}
OBSOLETE_GENERIC_FACEPLATE_PATHS = [
    PUBLIC_ROOT / "server" / f"{visual_key}_{suffix}"
    for visual_key in SERVER_REQUIRED_U
    for suffix in (
        "faceplate_1x.png",
        "faceplate_2x.png",
        "faceplate_o090_1x.png",
        "faceplate_o090_2x.png",
    )
]
EXPECTED_PROFILE_COUNT = sum(
    2
    for required_u in SERVER_REQUIRED_U.values()
    for capacity_u in RACK_CAPACITY_U.values()
    if required_u <= capacity_u
)
EXPECTED_PROFILE_REPRESENTATION_COUNT = EXPECTED_PROFILE_COUNT * 2
EXPECTED_REPRESENTATION_COUNT = 58 + EXPECTED_PROFILE_REPRESENTATION_COUNT


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def transparent_corners(path: Path) -> bool:
    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        width, height = image.size
        pixels = array("f", [0.0]) * (width * height * 4)
        image.pixels.foreach_get(pixels)
    finally:
        bpy.data.images.remove(image)
    corner_indices = (
        3,
        (width - 1) * 4 + 3,
        ((height - 1) * width) * 4 + 3,
        ((height * width) - 1) * 4 + 3,
    )
    return all(pixels[index] <= 0.001 for index in corner_indices)


def load_png_rgba8_bytes(path: Path) -> tuple[int, int, bytearray]:
    """Decode non-interlaced RGBA8 PNG bytes in top-left row order.

    Faceplate color gates intentionally operate on the canonical encoded bytes,
    not Blender's color-managed float view.  This makes the verifier independent
    of scene/view-transform settings and checks the exact runtime texture.
    """

    payload = path.read_bytes()
    if payload[:8] != b"\x89PNG\r\n\x1a\n":
        raise AssertionError(f"Not a PNG: {path}")
    offset = 8
    width = height = 0
    compressed = bytearray()
    has_srgb_chunk = False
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
                raise AssertionError(f"Faceplate must be non-interlaced RGBA8: {path}")
        elif chunk_type == b"IDAT":
            compressed.extend(chunk_payload)
        elif chunk_type == b"sRGB":
            has_srgb_chunk = chunk_payload == b"\x00"
        elif chunk_type == b"IEND":
            break
    if not has_srgb_chunk:
        raise AssertionError(f"Faceplate must declare canonical sRGB intent: {path}")
    decoded = zlib.decompress(bytes(compressed))
    stride = width * 4
    if width <= 0 or height <= 0 or len(decoded) != (stride + 1) * height:
        raise AssertionError(f"Malformed RGBA8 PNG: {path}")
    pixels = bytearray(width * height * 4)
    prior_row = bytearray(stride)

    def paeth(left: int, above: int, upper_left: int) -> int:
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
            raise AssertionError(f"Unsupported PNG filter {filter_type}: {path}")
        filtered = decoded[row_offset + 1:row_offset + 1 + stride]
        reconstructed = bytearray(stride)
        for index, value in enumerate(filtered):
            left = reconstructed[index - 4] if index >= 4 else 0
            above = prior_row[index]
            upper_left = prior_row[index - 4] if index >= 4 else 0
            predictor = (
                0 if filter_type == 0
                else left if filter_type == 1
                else above if filter_type == 2
                else (left + above) // 2 if filter_type == 3
                else paeth(left, above, upper_left)
            )
            reconstructed[index] = (value + predictor) & 0xFF
        target_offset = top_y * stride
        pixels[target_offset:target_offset + stride] = reconstructed
        prior_row = reconstructed
    return width, height, pixels


def srgb_byte_to_linear(value: int) -> float:
    channel = value / 255.0
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def strict_led_pixel(red: int, green: int, blue: int, alpha: int) -> bool:
    linear_red = srgb_byte_to_linear(red)
    linear_green = srgb_byte_to_linear(green)
    linear_blue = srgb_byte_to_linear(blue)
    return (
        alpha / 255.0 > STRICT_LED_ALPHA_MIN
        and linear_green >= STRICT_LED_GREEN_MIN
        and linear_blue >= STRICT_LED_BLUE_MIN
        and linear_green - linear_red >= STRICT_LED_GREEN_RED_DELTA_MIN
        and linear_blue - linear_red >= STRICT_LED_BLUE_RED_DELTA_MIN
        and linear_red <= linear_green * STRICT_LED_SOURCE_RED_TO_GREEN_MAX
    )


def connected_component_sizes(
    coordinates: set[tuple[int, int]],
    connectivity_radius: int = 1,
) -> list[int]:
    remaining = set(coordinates)
    sizes: list[int] = []
    while remaining:
        seed = remaining.pop()
        frontier = [seed]
        size = 0
        while frontier:
            x, y = frontier.pop()
            size += 1
            for neighbor_y in range(
                y - connectivity_radius,
                y + connectivity_radius + 1,
            ):
                for neighbor_x in range(
                    x - connectivity_radius,
                    x + connectivity_radius + 1,
                ):
                    neighbor = (neighbor_x, neighbor_y)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        frontier.append(neighbor)
        sizes.append(size)
    return sorted(sizes, reverse=True)


def coordinate_bounds(coordinates: set[tuple[int, int]]) -> dict[str, int]:
    if not coordinates:
        return {"x": 0, "y": 0, "width": 0, "height": 0}
    xs = [coordinate[0] for coordinate in coordinates]
    ys = [coordinate[1] for coordinate in coordinates]
    return {
        "x": min(xs),
        "y": min(ys),
        "width": max(xs) - min(xs) + 1,
        "height": max(ys) - min(ys) + 1,
    }


def native_one_x_readability_summary(
    width: int,
    height: int,
    pixels: bytearray,
) -> dict:
    """Independently measure native 1x midtone and horizontal-band readability."""

    visible_lumas: list[float] = []
    row_visible_counts: list[int] = []
    per_row_lumas: list[tuple[int, list[float]]] = []
    for top_y in range(height):
        lumas: list[float] = []
        for x in range(width):
            index = (top_y * width + x) * 4
            red, green, blue, alpha = pixels[index:index + 4]
            if alpha / 255.0 <= PROFILE_ALPHA_THRESHOLD:
                continue
            luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue
            lumas.append(luma)
            visible_lumas.append(luma)
        if lumas:
            per_row_lumas.append((top_y, lumas))
            row_visible_counts.append(len(lumas))
    if not visible_lumas or not row_visible_counts:
        return {
            "medianVisibleLuma": 0.0,
            "midtoneVisiblePixelFraction": 0.0,
            "deepShadowVisiblePixelFraction": 1.0,
            "horizontalEquipmentBandCount": 0,
            "strongHorizontalBoundaryCount": 0,
            "nativeOneXBandBaselineLuma": 0.0,
            "nativeOneXBandThresholdLuma": 0.0,
            "nativeOneXEquipmentReadable": False,
        }
    minimum_row_width = math.ceil(
        max(row_visible_counts)
        * NATIVE_ONE_X_READABILITY_POLICY["readableRowMinWidthFraction"]
    )
    row_lumas = [
        (top_y, float(statistics.median(lumas)))
        for top_y, lumas in per_row_lumas
        if len(lumas) >= minimum_row_width
    ]
    if len(row_lumas) < NATIVE_ONE_X_READABILITY_POLICY["horizontalBandMinRows"]:
        return {
            "medianVisibleLuma": round(float(statistics.median(visible_lumas)), 4),
            "midtoneVisiblePixelFraction": 0.0,
            "deepShadowVisiblePixelFraction": 1.0,
            "horizontalEquipmentBandCount": 0,
            "strongHorizontalBoundaryCount": 0,
            "nativeOneXBandBaselineLuma": 0.0,
            "nativeOneXBandThresholdLuma": 0.0,
            "nativeOneXEquipmentReadable": False,
        }
    sorted_row_lumas = sorted(value for _top_y, value in row_lumas)
    lower_quartile_index = math.floor((len(sorted_row_lumas) - 1) * 0.25)
    band_baseline = sorted_row_lumas[lower_quartile_index]
    band_threshold = (
        band_baseline
        + NATIVE_ONE_X_READABILITY_POLICY["horizontalBandProminenceLuma"]
    )
    band_lengths: list[int] = []
    previous_candidate_row: int | None = None
    for top_y, value in row_lumas:
        if value < band_threshold:
            continue
        if previous_candidate_row is None or top_y > previous_candidate_row + 1:
            band_lengths.append(1)
        else:
            band_lengths[-1] += 1
        previous_candidate_row = top_y
    horizontal_band_count = sum(
        length >= NATIVE_ONE_X_READABILITY_POLICY["horizontalBandMinRows"]
        for length in band_lengths
    )
    strong_boundary_count = sum(
        abs(row_lumas[index][1] - row_lumas[index - 1][1])
            >= NATIVE_ONE_X_READABILITY_POLICY["strongBoundaryDeltaLuma"]
        for index in range(1, len(row_lumas))
        if row_lumas[index][0] == row_lumas[index - 1][0] + 1
    )
    median_luma = float(statistics.median(visible_lumas))
    midtone_fraction = sum(
        value >= NATIVE_ONE_X_READABILITY_POLICY["midtoneLumaMin"]
        for value in visible_lumas
    ) / len(visible_lumas)
    deep_shadow_fraction = sum(
        value <= NATIVE_ONE_X_READABILITY_POLICY["deepShadowLumaMax"]
        for value in visible_lumas
    ) / len(visible_lumas)
    readable = (
        median_luma >= NATIVE_ONE_X_READABILITY_POLICY["medianVisibleLumaMin"]
        and midtone_fraction
            >= NATIVE_ONE_X_READABILITY_POLICY["midtoneVisibleFractionMin"]
        and deep_shadow_fraction
            <= NATIVE_ONE_X_READABILITY_POLICY["deepShadowVisibleFractionMax"]
        and horizontal_band_count
            >= NATIVE_ONE_X_READABILITY_POLICY["horizontalBandCountMin"]
        and strong_boundary_count
            >= NATIVE_ONE_X_READABILITY_POLICY["strongBoundaryCountMin"]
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


def profile_pixel_summary(path: Path, pixel_scale: int) -> dict:
    width, height, pixels = load_png_rgba8_bytes(path)
    visible_coordinates: set[tuple[int, int]] = set()
    strict_coordinates: set[tuple[int, int]] = set()
    for top_y in range(height):
        for x in range(width):
            index = (top_y * width + x) * 4
            red, green, blue, alpha = pixels[index:index + 4]
            if alpha / 255.0 > PROFILE_ALPHA_THRESHOLD:
                visible_coordinates.add((x, top_y))
            if strict_led_pixel(red, green, blue, alpha):
                strict_coordinates.add((x, top_y))
    component_sizes = connected_component_sizes(
        strict_coordinates,
        STRICT_LED_COMPONENT_RADIUS_PER_SCALE * pixel_scale,
    )
    strict_count = len(strict_coordinates)
    visible_count = len(visible_coordinates)
    strict_fraction = strict_count / visible_count if visible_count else 0.0
    minimum_pixels = pixel_scale * pixel_scale
    strict_bounds = coordinate_bounds(strict_coordinates)
    strict_right = strict_bounds["x"] + strict_bounds["width"]
    strict_bottom = strict_bounds["y"] + strict_bounds["height"]
    in_control_region = (
        strict_count > 0
        and strict_bounds["x"] >= math.floor(width * 0.50)
        and strict_right <= width
        and strict_bounds["y"] >= math.floor(height * 0.15)
        and strict_bottom <= math.ceil(height * 0.85)
    )
    tiny_native_density_fallback = (
        len(component_sizes) == 1
        and strict_count <= STRICT_LED_TINY_MAX_PIXEL_MULTIPLIER * minimum_pixels
        and strict_bounds["width"] <= STRICT_LED_TINY_MAX_LOGICAL_SPAN * pixel_scale
        and strict_bounds["height"] <= STRICT_LED_TINY_MAX_LOGICAL_SPAN * pixel_scale
    )
    fraction_density_within_limit = strict_fraction <= STRICT_LED_VISIBLE_FRACTION_MAX
    density_localized = fraction_density_within_limit or tiny_native_density_fallback
    uses_tiny_native_density_fallback = (
        not fraction_density_within_limit
        and tiny_native_density_fallback
    )
    visible_columns: dict[int, list[int]] = {}
    for x, top_y in visible_coordinates:
        visible_columns.setdefault(x, []).append(top_y)
    column_centroids = [
        (x, sum(rows) / len(rows))
        for x, rows in sorted(visible_columns.items())
    ]
    mean_x = sum(point[0] for point in column_centroids) / len(column_centroids)
    mean_y = sum(point[1] for point in column_centroids) / len(column_centroids)
    covariance = sum(
        (x - mean_x) * (y - mean_y)
        for x, y in column_centroids
    )
    variance_x = sum((x - mean_x) ** 2 for x, _y in column_centroids)
    visible_alpha_centroid_slope = covariance / variance_x
    localized = (
        strict_count >= minimum_pixels
        and density_localized
        and 1 <= len(component_sizes) <= STRICT_LED_COMPONENT_COUNT_MAX
        and strict_bounds["width"] <= 6 * pixel_scale
        and strict_bounds["height"] <= 6 * pixel_scale
        and in_control_region
    )
    summary = {
        "dimensions": [width, height],
        "visibleBounds": coordinate_bounds(visible_coordinates),
        "visiblePixelCount": visible_count,
        "visibleAlphaCentroidSlope": visible_alpha_centroid_slope,
        "cyanPixelCount": strict_count,
        "cyanIndicatorsPresent": strict_count >= minimum_pixels,
        "strictLedPixelCount": strict_count,
        "strictLedFractionOfVisiblePixels": strict_fraction,
        "strictLedConnectedComponentCount": len(component_sizes),
        "largestStrictLedComponentPixels": component_sizes[0] if component_sizes else 0,
        "strictLedBounds": strict_bounds,
        "strictLedLocalized": localized,
        "strictLedInControlRegion": in_control_region,
        "strictLedDensityWithinLimit": fraction_density_within_limit,
        "strictLedUsesTinyAssetAbsoluteFallback": uses_tiny_native_density_fallback,
        "_strictLedCoordinates": strict_coordinates,
    }
    if pixel_scale == 1:
        summary.update(native_one_x_readability_summary(width, height, pixels))
    return summary


def strict_led_source_correspondence(one_x: dict, two_x: dict) -> bool:
    """Every retained 1x status texel must originate in its aligned 2x block."""

    if (
        two_x["dimensions"] != [value * 2 for value in one_x["dimensions"]]
        or not one_x["_strictLedCoordinates"]
    ):
        return False
    two_x_coordinates = two_x["_strictLedCoordinates"]
    return all(
        any(
            (x * 2 + offset_x, y * 2 + offset_y) in two_x_coordinates
            for offset_y in range(2)
            for offset_x in range(2)
        )
        for x, y in one_x["_strictLedCoordinates"]
    )


def strict_led_validation_record_errors(
    record: dict,
    summary: dict,
    source_correspondence: bool,
    label: str,
) -> list[str]:
    errors: list[str] = []
    exact_fields = (
        "cyanPixelCount",
        "cyanIndicatorsPresent",
        "strictLedPixelCount",
        "strictLedConnectedComponentCount",
        "largestStrictLedComponentPixels",
        "strictLedBounds",
        "strictLedLocalized",
        "strictLedInControlRegion",
        "strictLedDensityWithinLimit",
        "strictLedUsesTinyAssetAbsoluteFallback",
    )
    for field in exact_fields:
        if record.get(field) != summary[field]:
            errors.append(f"validation strict LED {field} {label}")
    recorded_fraction = record.get("strictLedFractionOfVisiblePixels")
    if (
        not isinstance(recorded_fraction, (int, float))
        or not math.isfinite(recorded_fraction)
        or abs(float(recorded_fraction) - summary["strictLedFractionOfVisiblePixels"]) > 0.000001
    ):
        errors.append(f"validation strict LED fraction {label}")
    if record.get("strictLedSourceCorrespondence") is not source_correspondence:
        errors.append(f"validation strict LED source correspondence {label}")
    return errors


def native_one_x_readability_record_errors(
    record: dict,
    summary: dict,
    label: str,
) -> list[str]:
    errors: list[str] = []
    for field in (
        "horizontalEquipmentBandCount",
        "strongHorizontalBoundaryCount",
        "nativeOneXEquipmentReadable",
    ):
        if record.get(field) != summary[field]:
            errors.append(f"validation native 1x readability {field} {label}")
    for field in (
        "medianVisibleLuma",
        "midtoneVisiblePixelFraction",
        "deepShadowVisiblePixelFraction",
        "nativeOneXBandBaselineLuma",
        "nativeOneXBandThresholdLuma",
    ):
        value = record.get(field)
        if (
            not isinstance(value, (int, float))
            or not math.isfinite(float(value))
            or abs(float(value) - summary[field]) > 0.000001
        ):
            errors.append(f"validation native 1x readability {field} {label}")
    return errors


def occupied_bounds_for_required_u(bay: dict, required_u: int, capacity_u: int) -> dict:
    planar_span = (
        float(bay["width"])
        * ISOMETRIC_MOUNT_PLANE_VERTICAL_PER_HORIZONTAL_1X
    )
    vertical_rail_span = float(bay["height"]) - planar_span
    if vertical_rail_span <= 0.0:
        raise RuntimeError("Rack mount bay has no positive projected vertical rail span")
    height = planar_span + vertical_rail_span * required_u / capacity_u
    return {
        "x": float(bay["x"]),
        "y": float(bay["y"]) + float(bay["height"]) - height,
        "width": float(bay["width"]),
        "height": height,
    }


def reference_rack_bays(manifest: dict) -> dict[str, dict[str, list[dict]]]:
    records: dict[str, dict[str, list[dict]]] = {}
    for rack in manifest["placeables"]:
        if rack["visualKey"] not in RACK_BAY_COUNTS:
            continue
        records[rack["visualKey"]] = {
            orientation["orientation"]: orientation["mountBays1x"]
            for orientation in rack["orientations"]
        }
    records["compact-rack"] = {}
    for orientation, path in COMPACT_RACK_METADATA_PATHS.items():
        metadata = json.loads(path.read_text(encoding="utf-8"))
        if metadata["rack_mount"]["capacity_u"] != RACK_CAPACITY_U["compact-rack"]:
            raise AssertionError(f"Compact rack capacity mismatch: {path}")
        records["compact-rack"][orientation] = [
            {
                "bayIndex": int(bay["bay_index"]),
                "x": float(bay["x"]),
                "y": float(bay["y"]),
                "width": float(bay["width"]),
                "height": float(bay["height"]),
            }
            for bay in metadata["rack_mount"]["mount_bays_1x"]
        ]
    return records


def representation_paths(manifest: dict) -> list[tuple[dict, Path]]:
    single_orientation_assets = manifest["facilityShells"] + manifest["serverAssets"] + [manifest["character"]]
    return [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in single_orientation_assets
        for representation in asset["representations"]
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation["representations"]
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation.get("foregroundRepresentations", [])
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["serverAssets"]
        for profile in asset.get("rackFaceplateProfiles", [])
        for representation in profile["representations"]
    ]


def inspect_profile_source_blend(blend_path: Path, prior: dict) -> list[str]:
    """Independently inspect single-chassis topology in the preserved source."""

    expected_pairs = [
        (server_visual_key, rack_visual_key)
        for server_visual_key, required_u in SERVER_REQUIRED_U.items()
        for rack_visual_key, capacity_u in RACK_CAPACITY_U.items()
        if required_u <= capacity_u
    ]
    expected_names = {
        f"SERVER_FACEPLATE_PROFILE_{server}_{rack}".upper().replace("-", "_")
        for server, rack in expected_pairs
    }
    with bpy.data.libraries.load(str(blend_path), link=False) as (data_from, data_to):
        data_to.collections = [
            name for name in data_from.collections if name in expected_names
        ]
    collections = {
        collection.name: collection
        for collection in data_to.collections
        if collection is not None
    }
    errors: list[str] = []
    if set(collections) != expected_names:
        errors.append(f"source blend profile collections {len(collections)}/{len(expected_names)}")
    prior_records = prior.get("serverRackFaceplateProfiles", {})
    for server_visual_key, rack_visual_key in expected_pairs:
        collection_name = (
            f"SERVER_FACEPLATE_PROFILE_{server_visual_key}_{rack_visual_key}".upper().replace("-", "_")
        )
        collection = collections.get(collection_name)
        if collection is None:
            continue
        root = next(
            (
                obj for obj in collection.objects
                if obj.name.startswith("ServerFaceplateProfile_") and obj.name.endswith("_Root")
            ),
            None,
        )
        if root is None:
            errors.append(f"source blend profile root {server_visual_key} {rack_visual_key}")
            continue
        required_u = SERVER_REQUIRED_U[server_visual_key]
        capacity_u = RACK_CAPACITY_U[rack_visual_key]
        if (
            root.get("authored_required_u") != required_u
            or root.get("reference_bay_capacity_u") != capacity_u
            or root.get("reference_bay_index") != 0
            or root.get("mount_profile_id") != f"{rack_visual_key}::bay-0::{capacity_u}u"
            or root.get("topology_contract")
                != "one-shell-two-ears-one-control-two-handles-one-to-three-fields"
        ):
            errors.append(f"source blend profile root contract {server_visual_key} {rack_visual_key}")
        role_counts: dict[str, int] = {}
        for obj in collection.objects:
            role = obj.get("server-faceplate-component")
            if isinstance(role, str):
                role_counts[role] = role_counts.get(role, 0) + 1
            if "FacadeRow" in obj.name or "facade_stack_rows" in obj.keys():
                errors.append(f"obsolete stacked topology {server_visual_key} {rack_visual_key}")
        expected_counts = {
            "outer-chassis-shell": 1,
            "mount-ear": 2,
            "shared-control-cluster": 1,
            "shared-handle": 2,
        }
        if any(role_counts.get(role, 0) != count for role, count in expected_counts.items()):
            errors.append(f"source blend single chassis counts {server_visual_key} {rack_visual_key}: {role_counts}")
        macro_count = role_counts.get("macro-vent-service-field", 0)
        if not 1 <= macro_count <= 3:
            errors.append(f"source blend macro field count {server_visual_key} {rack_visual_key}: {macro_count}")
        authored_min = float(root.get("authored_z_min", math.nan))
        authored_max = float(root.get("authored_z_max", math.nan))
        mesh_z = [
            float(obj.location.z + corner[2])
            for obj in collection.objects
            if obj.type == "MESH"
            for corner in obj.bound_box
        ]
        if (
            not mesh_z
            or not math.isfinite(authored_min)
            or not math.isfinite(authored_max)
            or min(mesh_z) < authored_min - 0.000001
            or max(mesh_z) > authored_max + 0.000001
        ):
            errors.append(f"source blend authored U geometry {server_visual_key} {rack_visual_key}")
        matching_prior = [
            record
            for record in prior_records.values()
            if record.get("serverVisualKey") == server_visual_key
            and record.get("rackVisualKey") == rack_visual_key
        ]
        if len(matching_prior) != 4 or any(
            record.get("outerChassisShellCount") != 1
            or record.get("mountEarCount") != 2
            or record.get("controlClusterCount") != 1
            or record.get("handleCount") != 2
            or record.get("macroFieldCount") != macro_count
            for record in matching_prior
        ):
            errors.append(f"validation/source topology disagreement {server_visual_key} {rack_visual_key}")
    return errors


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    prior = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    records = representation_paths(manifest)
    rack_bays_by_profile = reference_rack_bays(manifest)
    errors: list[str] = []
    if manifest["schemaVersion"] != "1.1.0" or manifest["recordType"] != "visual-production-package":
        errors.append("manifest schema identity")
    if manifest["status"] != "first-pass-integrated":
        errors.append("manifest status")
    if manifest["authoritySha256"] != AUTHORITY_SHA256:
        errors.append("canonical authority")
    required_layer_checks = (
        "rackLayerAssetsComplete",
        "rackMountBayMetadataExact",
        "rackForegroundLayersHaveTransparentCorners",
        "serverRackFaceplateProfilesComplete",
        "serverRackFaceplateProfilesHaveTransparentCorners",
        "serverRackFaceplatesNativeScaleExact",
        "serverRackFaceplatesSingleChassis",
        "serverRackFaceplatesStayWithinAuthoredU",
        "compactBasicU5U6Untouched",
        "serverRackFaceplatesHighDensityBayTranslationExact",
        "serverRackFaceplatesRetainCyanIndicators",
        "serverRackFaceplatesHaveLocalizedStatusLed",
        "serverRackFaceplatesReadAsHorizontalEquipmentAtNative1x",
        "serverRackFaceplateColorPipelineExact",
        "obsoleteGenericFaceplatesRemoved",
    )
    for check_name in required_layer_checks:
        if prior.get("checks", {}).get(check_name) is not True:
            errors.append(f"technical validation {check_name}")
    rack_readability = prior.get("rackFrontReadability", {})
    if set(rack_readability) != {"expansion-rack", "high-density-rack"}:
        errors.append("rack front readability records")
    if prior.get("checks", {}).get("rackFrontFacesUnobstructed") is not True:
        errors.append("rack front readability check")
    for visual_key, by_orientation in rack_readability.items():
        if set(by_orientation) != {"o000", "o090"}:
            errors.append(f"rack front orientation records {visual_key}")
        for orientation, record in by_orientation.items():
            if (
                record.get("projectionMethod") != "evaluated-world-bounds-through-common-camera"
                or
                record.get("frontFaceCount", 0) <= 0
                or record.get("auxiliaryCount", 0) <= 0
                or record.get("blockingAuxiliaryNames") != []
                or record.get("frontFacesUnobstructed") is not True
            ):
                errors.append(f"blocked rack front {visual_key} {orientation}")
    rack_placeables = [entry for entry in manifest["placeables"] if entry["rotationPolicy"] == "furniture-orientations"]
    if {entry["visualKey"] for entry in rack_placeables} != {"basic-rack", "expansion-rack", "high-density-rack"}:
        errors.append("player-managed rack catalog")
    for rack in rack_placeables:
        if [entry["orientation"] for entry in rack["orientations"]] != ["o000", "o090"]:
            errors.append(f"rack orientation pair {rack['visualKey']}")
        expected_bay_count = RACK_BAY_COUNTS.get(rack["visualKey"])
        for orientation in rack["orientations"]:
            foreground = orientation.get("foregroundRepresentations", [])
            if (
                [entry.get("resolution") for entry in foreground] != ["1x", "2x"]
                or [entry.get("dimensions") for entry in foreground] != [[256, 205], [512, 410]]
            ):
                errors.append(f"rack foreground pair {rack['visualKey']} {orientation['orientation']}")
            bays = orientation.get("mountBays1x", [])
            if expected_bay_count is None or len(bays) != expected_bay_count:
                errors.append(f"rack bay count {rack['visualKey']} {orientation['orientation']}")
                continue
            if [bay.get("bayIndex") for bay in bays] != list(range(expected_bay_count)):
                errors.append(f"rack bay indexes {rack['visualKey']} {orientation['orientation']}")
            for bay in bays:
                values = [bay.get(key) for key in ("x", "y", "width", "height")]
                if (
                    not all(isinstance(value, (int, float)) and math.isfinite(value) for value in values)
                    or bay["width"] <= 0
                    or bay["height"] <= 0
                    or [round(bay["width"]), round(bay["height"])] == [34, 72]
                ):
                    errors.append(f"rack bay rectangle {rack['visualKey']} {orientation['orientation']}")
    if {server.get("visualKey") for server in manifest["serverAssets"]} != set(SERVER_REQUIRED_U):
        errors.append("server catalog required-U coverage")
    profile_validation_records = prior.get("serverRackFaceplateProfiles", {})
    if not isinstance(profile_validation_records, dict):
        errors.append("validation server rack faceplate profile records")
        profile_validation_records = {}
    manifest_profile_count = 0
    for server in manifest["serverAssets"]:
        visual_key = server.get("visualKey")
        required_u = SERVER_REQUIRED_U.get(visual_key)
        profiles = server.get("rackFaceplateProfiles", [])
        manifest_profile_count += len(profiles)
        if required_u is None:
            continue
        compatible_racks = [
            rack_visual_key
            for rack_visual_key, capacity_u in RACK_CAPACITY_U.items()
            if required_u <= capacity_u
        ]
        expected_profile_keys = [
            (rack_visual_key, orientation)
            for rack_visual_key in compatible_racks
            for orientation in PROFILE_ORIENTATIONS
        ]
        actual_profile_keys = [
            (profile.get("rackVisualKey"), profile.get("orientation"))
            for profile in profiles
        ]
        if actual_profile_keys != expected_profile_keys:
            errors.append(f"rack-profile completeness {visual_key}: {actual_profile_keys}")
        for profile in profiles:
            rack_visual_key = profile.get("rackVisualKey")
            orientation = profile.get("orientation")
            capacity_u = RACK_CAPACITY_U.get(rack_visual_key)
            label = f"{visual_key} {rack_visual_key} {orientation}"
            if capacity_u is None:
                errors.append(f"unknown rack profile {label}")
                continue
            if (
                profile.get("mountProfileId") != f"{rack_visual_key}::bay-0::{capacity_u}u"
                or profile.get("authoredRequiredU") != required_u
                or profile.get("referenceBayCapacityU") != capacity_u
                or profile.get("referenceBayIndex") != 0
            ):
                errors.append(f"rack-profile identity {label}")
            occupied = profile.get("referenceOccupiedBounds1x", {})
            occupied_values = [occupied.get(key) for key in ("x", "y", "width", "height")]
            if (
                not all(isinstance(value, (int, float)) and math.isfinite(value) for value in occupied_values)
                or occupied.get("width", 0) <= 0
                or occupied.get("height", 0) <= 0
            ):
                errors.append(f"occupied bounds {label}")
                continue
            reference_bays = rack_bays_by_profile.get(rack_visual_key, {}).get(orientation, [])
            if not reference_bays or reference_bays[0].get("bayIndex") != 0:
                errors.append(f"reference rack bay {label}")
                continue
            expected_occupied = occupied_bounds_for_required_u(
                reference_bays[0],
                required_u,
                capacity_u,
            )
            if any(abs(float(occupied[key]) - expected_occupied[key]) > 0.001 for key in occupied):
                errors.append(f"reference occupied bounds mismatch {label}")
            offset = profile.get("imageOffsetFromOccupiedBounds1x", [])
            if (
                not isinstance(offset, list)
                or len(offset) != 2
                or not all(isinstance(value, (int, float)) and math.isfinite(value) for value in offset)
            ):
                errors.append(f"image offset {label}")
                continue
            representations = profile.get("representations", [])
            if [entry.get("resolution") for entry in representations] != ["1x", "2x"]:
                errors.append(f"rack-profile resolution pair {label}")
                continue
            if [entry.get("pixelScale") for entry in representations] != [1, 2]:
                errors.append(f"rack-profile pixel scale {label}")
            one_x, two_x = representations
            if two_x.get("dimensions") != [value * 2 for value in one_x.get("dimensions", [])]:
                errors.append(f"rack-profile 2x dimensions {label}")
            stable_fragment = f"server/{visual_key}/rack-faceplate-profile/{rack_visual_key}"
            expected_url_fragment = f"_{rack_visual_key}_{orientation}_"
            if any(
                stable_fragment not in entry.get("textureKey", "")
                or expected_url_fragment not in entry.get("publicUrl", "")
                for entry in representations
            ):
                errors.append(f"rack-profile stable identity {label}")
            pixel_summaries: dict[str, dict] = {}
            for representation in representations:
                path = REPO_ROOT / "public" / representation.get("publicUrl", "").lstrip("/")
                if not path.exists():
                    continue
                pixel_scale = representation["pixelScale"]
                summary = profile_pixel_summary(path, pixel_scale)
                pixel_summaries[representation["resolution"]] = summary
                visible = summary["visibleBounds"]
                left = offset[0] + visible["x"] / pixel_scale
                top = offset[1] + visible["y"] / pixel_scale
                right = left + visible["width"] / pixel_scale
                bottom = top + visible["height"] / pixel_scale
                isometric_planar_allowance = 0.0
                compact_bottom = (
                    rack_visual_key != "compact-rack"
                    or bottom <= occupied["height"] + PROFILE_COMPACT_BOTTOM_TOLERANCE_1X
                )
                if (
                    left < -PROFILE_HORIZONTAL_TOLERANCE_1X
                    or abs(top) > PROFILE_TOP_ALIGNMENT_TOLERANCE_1X
                    or right > occupied["width"] + PROFILE_HORIZONTAL_TOLERANCE_1X
                    or bottom > occupied["height"] + isometric_planar_allowance + 2.0
                    or not compact_bottom
                ):
                    errors.append(
                        f"visible pixels outside authored U {label} {representation['resolution']}: "
                        f"[{left:.3f},{top:.3f},{right:.3f},{bottom:.3f}] vs "
                        f"[0,0,{occupied['width']:.3f},{occupied['height']:.3f}]"
                    )
                if rack_visual_key == "compact-rack":
                    slope = summary["visibleAlphaCentroidSlope"]
                    expected_slope_direction = -1.0 if orientation == "o000" else 1.0
                    if (
                        abs(slope) <= COMPACT_RACK_MOUNT_PLANE_MIN_ABS_SLOPE
                        or slope * expected_slope_direction <= 0.0
                    ):
                        errors.append(
                            f"compact faceplate mounting-plane direction {label} "
                            f"{representation['resolution']}: slope={slope:.6f}"
                        )
                if not summary["cyanIndicatorsPresent"]:
                    errors.append(f"missing localized cyan {label} {representation['resolution']}")
                if not summary["strictLedLocalized"]:
                    errors.append(
                        f"strict LED is not localized {label} {representation['resolution']}: "
                        f"count={summary['strictLedPixelCount']}, "
                        f"fraction={summary['strictLedFractionOfVisiblePixels']:.6f}, "
                        f"components={summary['strictLedConnectedComponentCount']}, "
                        f"largest={summary['largestStrictLedComponentPixels']}, "
                        f"bounds={summary['strictLedBounds']}, "
                        f"density={summary['strictLedDensityWithinLimit']}, "
                        f"tinyFallback={summary['strictLedUsesTinyAssetAbsoluteFallback']}, "
                        f"control={summary['strictLedInControlRegion']}"
                    )
                if (
                    visual_key == "basic-server"
                    and rack_visual_key == "compact-rack"
                    and representation["resolution"] == "1x"
                    and not summary["nativeOneXEquipmentReadable"]
                ):
                    errors.append(
                        f"native 1x horizontal equipment readability {label}: "
                        f"median={summary['medianVisibleLuma']:.4f}, "
                        f"midtone={summary['midtoneVisiblePixelFraction']:.6f}, "
                        f"shadow={summary['deepShadowVisiblePixelFraction']:.6f}, "
                        f"bands={summary['horizontalEquipmentBandCount']}, "
                        f"boundaries={summary['strongHorizontalBoundaryCount']}"
                    )
            if set(pixel_summaries) == {"1x", "2x"}:
                if any(
                    abs(pixel_summaries["2x"]["visibleBounds"][key] / 2.0
                        - pixel_summaries["1x"]["visibleBounds"][key]) > 1.0
                    for key in ("x", "y", "width", "height")
                ):
                    errors.append(f"native 1x/2x visible geometry {label}")
                source_correspondence = strict_led_source_correspondence(
                    pixel_summaries["1x"],
                    pixel_summaries["2x"],
                )
                if not source_correspondence:
                    errors.append(f"strict LED 1x/2x source correspondence {label}")
                correspondence_by_resolution = {"1x": source_correspondence, "2x": True}
                for representation in representations:
                    resolution = representation["resolution"]
                    url = representation.get("publicUrl", "")
                    record = profile_validation_records.get(url)
                    if not isinstance(record, dict):
                        errors.append(f"missing validation strict LED record {label} {resolution}")
                        continue
                    errors.extend(
                        strict_led_validation_record_errors(
                            record,
                            pixel_summaries[resolution],
                            correspondence_by_resolution[resolution],
                            f"{label} {resolution}",
                        )
                    )
                    if (
                        visual_key == "basic-server"
                        and rack_visual_key == "compact-rack"
                        and resolution == "1x"
                    ):
                        errors.extend(
                            native_one_x_readability_record_errors(
                                record,
                                pixel_summaries[resolution],
                                f"{label} {resolution}",
                            )
                        )
    if manifest_profile_count != EXPECTED_PROFILE_COUNT:
        errors.append(f"rack-profile count {manifest_profile_count}, expected {EXPECTED_PROFILE_COUNT}")
    for orientation in PROFILE_ORIENTATIONS:
        high_density_bays = rack_bays_by_profile["high-density-rack"][orientation]
        if len(high_density_bays) != 2:
            errors.append(f"high-density translation bay count {orientation}")
            continue
        bay_zero, bay_one = high_density_bays
        for server in manifest["serverAssets"]:
            for profile in server.get("rackFaceplateProfiles", []):
                if (
                    profile.get("rackVisualKey") != "high-density-rack"
                    or profile.get("orientation") != orientation
                ):
                    continue
                expected_bay_one = occupied_bounds_for_required_u(
                    bay_one,
                    profile["authoredRequiredU"],
                    profile["referenceBayCapacityU"],
                )
                reference = profile["referenceOccupiedBounds1x"]
                translated = {
                    "x": reference["x"] + bay_one["x"] - bay_zero["x"],
                    "y": reference["y"] + bay_one["y"] - bay_zero["y"],
                    "width": reference["width"],
                    "height": reference["height"],
                }
                if any(abs(translated[key] - expected_bay_one[key]) > 0.001 for key in translated):
                    errors.append(
                        f"high-density bay translation {server['visualKey']} {orientation}"
                    )
    manifest_text = json.dumps(manifest, sort_keys=True).lower()
    if '"rackfaceplates"' in manifest_text:
        errors.append("obsolete generic rackFaceplates field")
    if len(OBSOLETE_GENERIC_FACEPLATE_PATHS) != 36:
        errors.append("obsolete generic faceplate deletion list")
    for path in OBSOLETE_GENERIC_FACEPLATE_PATHS:
        if path.exists():
            errors.append(f"obsolete generic faceplate still exists {path}")
    validation_source = prior.get("source", {})
    if validation_source.get("serverFaceplateDownsampleMethod") != SERVER_FACEPLATE_DOWNSAMPLE_METHOD:
        errors.append("validation server-faceplate downsample method")
    if (
        validation_source.get("serverFaceplateNativeOneXReadabilityMethod")
        != SERVER_FACEPLATE_NATIVE_ONE_X_READABILITY_METHOD
    ):
        errors.append("validation server-faceplate native 1x readability method")
    if (
        validation_source.get("serverFaceplateNativeOneXReadabilityPolicy")
        != NATIVE_ONE_X_READABILITY_POLICY
    ):
        errors.append("validation server-faceplate native 1x readability policy")
    if (
        validation_source.get("serverFaceplateStrictLedLocalizationPolicy")
        != STRICT_LED_LOCALIZATION_POLICY
    ):
        errors.append("validation server-faceplate strict LED localization policy")
    expected_color_pipeline_keys = {
        f"{server['visualKey']}::{profile['rackVisualKey']}::{profile['orientation']}"
        for server in manifest["serverAssets"]
        for profile in server.get("rackFaceplateProfiles", [])
    }
    color_pipeline_records = prior.get("serverRackFaceplateColorPipeline", {})
    if (
        not isinstance(color_pipeline_records, dict)
        or set(color_pipeline_records) != expected_color_pipeline_keys
    ):
        errors.append("validation server-faceplate color pipeline coverage")
    else:
        for key, record in color_pipeline_records.items():
            if not isinstance(record, dict):
                errors.append(f"validation server-faceplate color pipeline {key}")
                continue
            normalization = record.get("normalization", {})
            downsample = record.get("downsample", {})
            if (
                not isinstance(normalization, dict)
                or not isinstance(downsample, dict)
                or normalization.get("visibleRgbaByteExact") is not True
                or normalization.get("transparentRgbZeroed") is not True
                or record.get("cropMethod") != SERVER_FACEPLATE_CROP_METHOD
                or downsample.get("method") != SERVER_FACEPLATE_DOWNSAMPLE_METHOD
                or downsample.get("factor") != 2
                or downsample.get("uniformSrgbByteRoundTripExact") is not True
                or not isinstance(downsample.get("semanticStrictLedBlocks"), int)
                or downsample.get("semanticStrictLedBlocks", 0) < 1
                or downsample.get("semanticStrictLedBlocks", 0)
                    > SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS
                or downsample.get("semanticStrictLedMaxTargetPixels")
                    != SERVER_FACEPLATE_SEMANTIC_LED_MAX_TARGET_PIXELS
                or not isinstance(
                    downsample.get("semanticStrictLedCandidateBlocks"), int
                )
                or downsample.get("semanticStrictLedCandidateBlocks", 0)
                    < downsample.get("semanticStrictLedBlocks", 0)
                or downsample.get("semanticNonRetainedCandidateMethod")
                    != SERVER_FACEPLATE_SEMANTIC_NEUTRALIZATION_METHOD
                or downsample.get("semanticNonRetainedLinearRedToGreenMin")
                    != SERVER_FACEPLATE_SEMANTIC_NEUTRAL_RED_TO_GREEN_MIN
                or not isinstance(downsample.get("semanticNeutralizedBlocks"), int)
                or downsample.get("semanticNeutralizedBlocks", -1) < 0
                or downsample.get("semanticSourcePredicate") != STRICT_LED_SOURCE_PREDICATE
            ):
                errors.append(f"validation server-faceplate color pipeline {key}")
    if validation_source.get("manifestSha256") != sha256(MANIFEST_PATH):
        errors.append("validation manifest source hash")
    if not provenance_file_matches(
        validation_source.get("scriptFile", str(BUILD_SCRIPT_PATH)),
        validation_source.get("scriptSha256"),
        REPO_ROOT,
    ):
        errors.append("validation build-script source hash")
    blend_value = validation_source.get("blendFile")
    blend_path = resolve_recorded_path(blend_value, REPO_ROOT) if isinstance(blend_value, str) else None
    blend_source_valid = not (
        blend_path is None
        or not blend_path.exists()
        or validation_source.get("blendSha256") != sha256(blend_path)
    )
    if not blend_source_valid:
        errors.append("validation blend source hash")
    else:
        assert blend_path is not None
        errors.extend(inspect_profile_source_blend(blend_path, prior))
    if len(records) != EXPECTED_REPRESENTATION_COUNT:
        errors.append(f"representation count {len(records)}")
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")
    by_asset: dict[str, list[dict]] = {}
    for representation, path in records:
        if not path.exists():
            errors.append(f"missing {path}")
            continue
        width, height, color_type = png_ihdr(path)
        if color_type != 6:
            errors.append(f"not RGBA {path}")
        if [width, height] != representation["dimensions"]:
            errors.append(f"dimension mismatch {path}")
        if sha256(path) != representation["sha256"] or not sha_pattern.fullmatch(representation["sha256"]):
            errors.append(f"hash mismatch {path}")
        if (
            ("_foreground" in path.name or "_faceplate" in path.name)
            and not transparent_corners(path)
        ):
            errors.append(f"opaque layer corners {path}")
        pair_key = "::".join(representation["textureKey"].split("::")[:-1])
        by_asset.setdefault(pair_key, []).append(representation)
    for pair_key, representations in by_asset.items():
        if {entry["resolution"] for entry in representations} != {"1x", "2x"}:
            errors.append(f"resolution pair {pair_key}")
            continue
        one_x = next(entry for entry in representations if entry["resolution"] == "1x")
        two_x = next(entry for entry in representations if entry["resolution"] == "2x")
        if two_x["dimensions"] != [one_x["dimensions"][0] * 2, one_x["dimensions"][1] * 2]:
            errors.append(f"2x pair dimensions {pair_key}")
    frames = [frame for animation in manifest["character"]["animations"] for frame in animation["frames"]]
    if sorted(frames) != list(range(96)):
        errors.append("character frame mapping")
    if prior["status"] != "pass" or not all(prior["checks"].values()):
        errors.append("build-time technical validation")
    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "representationCount": len(records),
        "assetPairCount": len(by_asset),
        "characterMappedFrames": len(frames),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
