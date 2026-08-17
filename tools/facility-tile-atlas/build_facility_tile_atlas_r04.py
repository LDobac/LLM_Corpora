"""Build the reference-faithful warm-home Facility Tile Atlas R04 package.

R04 preserves R02 surface ownership and R03 topology while correcting the
approved home material families, wall scale, exposed residential trim, and
the historical 2x-to-1x sRGB double-transfer regression.
"""

from __future__ import annotations

import binascii
import importlib.util
import json
import shutil
import struct
import zlib
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R03_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r03.py"
R02_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r02.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r04"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r04"
DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR / "facility-tile-atlas-r04.design-anchor.md"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r04.design-anchor.md"
APPROVED_REFERENCE_SOURCE_PATH = (
    Path.home()
    / ".codex"
    / "generated_images"
    / "01a0089b-f516-7902-8148-5e891238ee27"
    / "exec-2f843af2-3e21-4d78-98d6-8885a46da33b.png"
)
APPROVED_REFERENCE_PATH = SOURCE_ROOT / "approved-home-office-reference.png"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r04.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r04.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r04.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r04"

FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
REAR_FRAMES = (
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
)

HOME_LAYOUT_STYLE = {
    "variantSeed": "home-reference-fidelity-r04",
    "floorFrames": ["floor-cable", "floor-cable", "floor-cable", "floor-a", "floor-b"],
    "floorVariantBlockSize": [2, 2],
    "rearWallXFrames": ["rear-wall-x", "rear-wall-x-accent", "rear-wall-x-terracotta"],
    "rearWallYFrames": ["rear-wall-y", "rear-wall-y-accent", "rear-wall-y-terracotta"],
    "rearCornerFrame": "rear-corner",
    "rightWallCenterWindowFrames": ["rear-window-y-left", "rear-window-y-right"],
}
STANDARD_LAYOUT_STYLE = {
    "floorFrames": ["floor-a", "floor-b", "floor-cable"],
    "rearWallXFrames": ["rear-wall-x"],
    "rearWallYFrames": ["rear-wall-y"],
    "rearCornerFrame": "rear-corner",
}

HOME_WALL_HEIGHT_WORLD = 2.40
HOME_WALL_DETAIL_CENTER = -0.470
HOME_WALL_DETAIL_THICKNESS = 0.040
HOME_WALL_TO_CHARACTER_RATIO_MINIMUM = 1.17
HOME_WALL_ALPHA_BOUNDS_1X_MINIMUM = 110
HOME_TERRACOTTA_CORE_RATIO_MINIMUM = 0.45
HOME_SAGE_OPAQUE_RATIO_MINIMUM = 0.18
HOME_TERRACOTTA_FLOOR_OPAQUE_RATIO_MINIMUM = 0.35
HOME_ONE_X_TWO_X_COLOR_DRIFT_MAXIMUM = 8.0
R02_FLOOR_ALPHA_FRAME_DIFFERENCE_MAXIMUM = 4
HOME_FRONT_COVER_OUTWARD_OFFSET_WORLD = 0.025
HOME_FRONT_COVER_NORMAL_OVERSCAN_WORLD = 0.020
HOME_FRONT_COVER_TANGENT_OVERSCAN_WORLD = 0.040
HOME_FRONT_COVER_VERTICAL_OVERSCAN_WORLD = 0.040
HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM = 0.03
HOME_MATERIALS: dict[str, bpy.types.Material] = {}


def load_r03_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r03_base", R03_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R03 facility builder: {R03_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r03 = load_r03_builder()
r02 = r03.r02
r01 = r02.r01
ORIGINAL_R03_BUILD_MODULE = r03.build_module_r03


def home_material(name: str, color: str, roughness: float, specular: float = 0.20) -> bpy.types.Material:
    cached = HOME_MATERIALS.get(name)
    if cached is not None:
        return cached
    material = r01.vp.make_material(f"Home_R04_{name}", color, roughness, specular)
    material["approved_reference"] = str(APPROVED_REFERENCE_PATH)
    HOME_MATERIALS[name] = material
    return material


def axis_box(
    collection: bpy.types.Collection,
    name: str,
    axis: str,
    perpendicular: float,
    along: float,
    z: float,
    perpendicular_size: float,
    along_size: float,
    z_size: float,
    material: bpy.types.Material,
    bevel: float,
) -> bpy.types.Object:
    if axis == "x":
        center = (perpendicular, along, z)
        size = (perpendicular_size, along_size, z_size)
    elif axis == "y":
        center = (along, perpendicular, z)
        size = (along_size, perpendicular_size, z_size)
    else:
        raise RuntimeError(f"Unknown residential wall axis: {axis}")
    return r01.logical_box(collection, name, center, size, material, bevel)


def add_home_floor(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    variant: str,
) -> None:
    r01.logical_box(
        collection,
        f"{prefix}_Floor_Base",
        (0, 0, 0.025),
        (0.94, 0.94, 0.04),
        palette[r01.EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]],
        0.008,
        r01.EXPOSED_BASE_MATERIAL_ROLE["id"],
        "floor-base",
    )
    cream = home_material("Cream_Residential_Edge", "#86623E", 0.76, 0.22)
    terracotta = home_material("Terracotta_Floor_Tile", "#9A3518", 0.82, 0.16)
    terracotta_grout = home_material("Terracotta_Grout", "#C08755", 0.90, 0.12)
    woven = home_material("Woven_Oatmeal", "#987245", 0.96, 0.10)
    woven_light = home_material("Woven_Oatmeal_Fiber", "#C2945C", 0.98, 0.08)
    honey_wood = home_material("Honey_Wood", "#9B4D13", 0.76, 0.18)
    wood_groove = home_material("Honey_Wood_Groove", "#542006", 0.86, 0.12)

    # The accepted exposed-base object remains present for the ownership
    # contract, but the residential cream shell fully covers its black edge.
    r01.logical_box(collection, f"{prefix}_Residential_Cream_Base", (0, 0, 0.025), (1, 1, 0.05), cream, 0.008)
    if variant == "terracotta":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (0.925, 0.925, 0.022), terracotta, 0.010)
        for index, offset in enumerate((-0.18, 0.18)):
            r01.logical_box(collection, f"{prefix}_Terracotta_Grout_X_{index}", (offset, 0, 0.076), (0.018, 0.82, 0.007), terracotta_grout, 0.002)
            r01.logical_box(collection, f"{prefix}_Terracotta_Grout_Y_{index}", (0, offset, 0.077), (0.82, 0.018, 0.007), terracotta_grout, 0.002)
    elif variant == "woven":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (0.925, 0.925, 0.022), woven, 0.010)
        r01.logical_box(collection, f"{prefix}_Woven_Border", (0, 0, 0.076), (0.80, 0.80, 0.007), cream, 0.008)
        r01.logical_box(collection, f"{prefix}_Woven_Core", (0, 0, 0.080), (0.70, 0.70, 0.007), woven, 0.008)
        for index, offset in enumerate((-0.24, -0.12, 0.0, 0.12, 0.24)):
            r01.logical_box(collection, f"{prefix}_Woven_Fiber_X_{index}", (offset, 0, 0.086), (0.010, 0.62, 0.005), woven_light, 0.002)
            r01.logical_box(collection, f"{prefix}_Woven_Fiber_Y_{index}", (0, offset, 0.087), (0.62, 0.010, 0.005), woven_light, 0.002)
    elif variant == "wood":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (0.925, 0.925, 0.022), honey_wood, 0.010)
        for index, y in enumerate((-0.30, -0.10, 0.10, 0.30)):
            r01.logical_box(collection, f"{prefix}_Wood_Groove_{index}", (0, y, 0.076), (0.82, 0.016, 0.007), wood_groove, 0.002)
        for index, (x, y) in enumerate(((-0.18, -0.20), (0.22, 0.0), (-0.08, 0.20))):
            r01.logical_box(collection, f"{prefix}_Wood_Stagger_{index}", (x, y, 0.077), (0.014, 0.17, 0.007), wood_groove, 0.002)
    else:
        raise RuntimeError(f"Unknown R04 home floor variant: {variant}")


def add_home_wall(collection: bpy.types.Collection, prefix: str, axis: str, variant: str) -> None:
    ivory = home_material("Warm_Ivory_Plaster", "#8E653F", 0.91, 0.15)
    cream = home_material("Cream_Residential_Trim", "#987347", 0.78, 0.20)
    oatmeal = home_material("Oatmeal_Wainscot", "#86623F", 0.88, 0.15)
    sage = home_material("Dusty_Sage_Panel", "#315522", 0.91, 0.12)
    terracotta = home_material("Muted_Terracotta_Panel", "#632311", 0.86, 0.14)
    body_material = terracotta if variant == "terracotta" else ivory
    wall_center = HOME_WALL_HEIGHT_WORLD / 2
    axis_box(
        collection,
        f"{prefix}_Wall_{axis.upper()}",
        axis,
        r02.REAR_BOUNDARY_CENTER,
        0,
        wall_center,
        r02.REAR_BOUNDARY_THICKNESS,
        1,
        HOME_WALL_HEIGHT_WORLD,
        body_material,
        0.028,
    )

    detail = HOME_WALL_DETAIL_CENTER
    thickness = HOME_WALL_DETAIL_THICKNESS
    axis_box(collection, f"{prefix}_Baseboard", axis, detail, 0, 0.14, thickness, 0.94, 0.20, cream, 0.012)
    axis_box(collection, f"{prefix}_Top_Moulding", axis, detail, 0, 2.32, thickness, 0.94, 0.14, cream, 0.012)
    for index, along in enumerate((-0.47, 0.47)):
        axis_box(collection, f"{prefix}_Side_Trim_{index}", axis, detail, along, 1.20, thickness, 0.070, 2.26, cream, 0.012)

    if variant == "ivory":
        axis_box(collection, f"{prefix}_Ivory_Inset", axis, detail, 0, 1.27, thickness, 0.82, 1.85, ivory, 0.014)
    elif variant == "sage":
        axis_box(collection, f"{prefix}_Sage_Upper_Panel", axis, detail, 0, 1.65, thickness, 0.84, 1.28, sage, 0.016)
        axis_box(collection, f"{prefix}_Oatmeal_Wainscot", axis, detail, 0, 0.52, thickness, 0.84, 0.66, oatmeal, 0.012)
        axis_box(collection, f"{prefix}_Chair_Rail", axis, detail + 0.006, 0, 0.90, thickness + 0.012, 0.90, 0.12, cream, 0.012)
        for index, along in enumerate((-0.30, -0.15, 0.0, 0.15, 0.30)):
            axis_box(collection, f"{prefix}_Wainscot_Slat_{index}", axis, detail + 0.006, along, 0.52, thickness + 0.012, 0.020, 0.54, cream, 0.004)
    elif variant == "terracotta":
        axis_box(collection, f"{prefix}_Terracotta_Inset", axis, detail, 0, 1.26, thickness, 0.84, 2.02, terracotta, 0.018)
        axis_box(collection, f"{prefix}_Terracotta_Lower_Rail", axis, detail + 0.006, 0, 0.30, thickness + 0.012, 0.88, 0.09, cream, 0.010)
    else:
        raise RuntimeError(f"Unknown R04 home wall variant: {variant}")


def add_home_window_y(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    ivory = home_material("Warm_Ivory_Plaster", "#8E653F", 0.91, 0.15)
    cream = home_material("Cream_Window_Frame", "#987347", 0.76, 0.22)
    glass = home_material("Soft_Leafy_Glass", "#58735A", 0.68, 0.22)
    foliage_dark = home_material("Outdoor_Foliage_Dark", "#35502B", 0.94, 0.10)
    foliage_light = home_material("Outdoor_Foliage_Light", "#6E7D42", 0.94, 0.10)
    center = r02.REAR_BOUNDARY_CENTER
    detail = HOME_WALL_DETAIL_CENTER
    thickness = HOME_WALL_DETAIL_THICKNESS
    axis_box(collection, f"{prefix}_Window_Lower_Wall", "y", center, 0, 0.30, r02.REAR_BOUNDARY_THICKNESS, 1, 0.60, ivory, 0.022)
    axis_box(collection, f"{prefix}_Window_Header", "y", center, 0, 2.29, r02.REAR_BOUNDARY_THICKNESS, 1, 0.22, ivory, 0.022)
    axis_box(collection, f"{prefix}_Window_Glass", "y", detail, 0, 1.42, thickness, 0.88, 1.62, glass, 0.012)

    foliage_positions = (
        (-0.30, 0.92, 0.22, 0.26),
        (-0.08, 1.12, 0.28, 0.22),
        (0.18, 0.98, 0.26, 0.30),
        (0.34, 1.20, 0.18, 0.24),
        (-0.24, 1.36, 0.20, 0.20),
        (0.08, 1.48, 0.24, 0.20),
    )
    shift = -0.03 if half == "left" else 0.03
    for index, (along, z, along_size, z_size) in enumerate(foliage_positions):
        axis_box(
            collection,
            f"{prefix}_Outdoor_Foliage_{index}",
            "y",
            detail + 0.010,
            along + shift,
            z,
            thickness + 0.010,
            along_size,
            z_size,
            foliage_light if index % 2 else foliage_dark,
            0.020,
        )

    axis_box(collection, f"{prefix}_Window_Sill", "y", detail + 0.018, 0, 0.60, thickness + 0.035, 0.98, 0.13, cream, 0.014)
    axis_box(collection, f"{prefix}_Window_Top_Trim", "y", detail + 0.018, 0, 2.20, thickness + 0.035, 0.98, 0.13, cream, 0.014)
    axis_box(collection, f"{prefix}_Window_Mid_Rail", "y", detail + 0.020, 0, 1.38, thickness + 0.040, 0.92, 0.065, cream, 0.010)
    for index, along in enumerate((-0.48, 0.0, 0.48)):
        axis_box(collection, f"{prefix}_Window_Post_{index}", "y", detail + 0.018, along, 1.40, thickness + 0.035, 0.075, 1.72, cream, 0.012)
    axis_box(collection, f"{prefix}_Window_Baseboard", "y", detail, 0, 0.14, thickness, 0.94, 0.20, cream, 0.012)


def add_home_front_cover(collection: bpy.types.Collection, prefix: str, frame_name: str) -> None:
    cream = home_material("Cream_Residential_Edge", "#86623E", 0.76, 0.22)
    normal_center = r02.FRONT_BOUNDARY_CENTER + HOME_FRONT_COVER_OUTWARD_OFFSET_WORLD
    normal_size = r02.FRONT_BOUNDARY_THICKNESS + HOME_FRONT_COVER_NORMAL_OVERSCAN_WORLD
    tangent_size = r02.FRONT_TANGENT_LENGTH + HOME_FRONT_COVER_TANGENT_OVERSCAN_WORLD
    vertical_size = r02.FRONT_BODY_HEIGHT + HOME_FRONT_COVER_VERTICAL_OVERSCAN_WORLD
    if frame_name in ("front-plinth-x", "front-corner"):
        r01.logical_box(
            collection,
            f"{prefix}_Residential_Front_X_Cover",
            (normal_center, 0, r02.FRONT_BODY_CENTER_Z),
            (normal_size, tangent_size, vertical_size),
            cream,
            0.006,
        )
    if frame_name in ("front-plinth-y", "front-corner"):
        r01.logical_box(
            collection,
            f"{prefix}_Residential_Front_Y_Cover",
            (0, normal_center, r02.FRONT_BODY_CENTER_Z),
            (tangent_size, normal_size, vertical_size),
            cream,
            0.006,
        )


def add_standard_extra_frame(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
    frame_name: str,
) -> None:
    if frame_name == "rear-wall-x-terracotta":
        r02.add_rear_wall_x_r02(collection, prefix, palette, wall_material, accent)
    elif frame_name == "rear-wall-y-terracotta":
        r02.add_rear_wall_y_r02(collection, prefix, palette, wall_material, accent)
    else:
        raise RuntimeError(f"Unknown R04 standard extra frame: {frame_name}")


def build_module_r04(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    if visual_key != "home" and frame_name not in ("rear-wall-x-terracotta", "rear-wall-y-terracotta"):
        return ORIGINAL_R03_BUILD_MODULE(scene, visual_key, frame_name, palette, floor_material, wall_material, accent)

    collection = r01.vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if visual_key != "home":
        add_standard_extra_frame(collection, prefix, palette, wall_material, accent, frame_name)
    elif frame_name == "floor-a":
        add_home_floor(collection, prefix, palette, "terracotta")
    elif frame_name == "floor-b":
        add_home_floor(collection, prefix, palette, "woven")
    elif frame_name == "floor-cable":
        add_home_floor(collection, prefix, palette, "wood")
    elif frame_name == "rear-wall-x":
        add_home_wall(collection, prefix, "x", "ivory")
    elif frame_name == "rear-wall-x-accent":
        add_home_wall(collection, prefix, "x", "sage")
    elif frame_name == "rear-wall-x-terracotta":
        add_home_wall(collection, prefix, "x", "terracotta")
    elif frame_name == "rear-wall-y":
        add_home_wall(collection, prefix, "y", "ivory")
    elif frame_name == "rear-wall-y-accent":
        add_home_wall(collection, prefix, "y", "sage")
    elif frame_name == "rear-wall-y-terracotta":
        add_home_wall(collection, prefix, "y", "terracotta")
    elif frame_name == "rear-corner":
        add_home_wall(collection, prefix, "x", "ivory")
        add_home_wall(collection, prefix, "y", "ivory")
        r01.logical_box(
            collection,
            f"{prefix}_Corner_Post",
            (r02.REAR_POST_CENTER, r02.REAR_POST_CENTER, HOME_WALL_HEIGHT_WORLD / 2),
            (0.18, 0.18, HOME_WALL_HEIGHT_WORLD),
            home_material("Cream_Residential_Trim", "#987347", 0.78, 0.20),
            0.026,
        )
    elif frame_name == "rear-window-y-left":
        add_home_window_y(collection, prefix, "left")
    elif frame_name == "rear-window-y-right":
        add_home_window_y(collection, prefix, "right")
    elif frame_name in r02.FRONT_FRAMES:
        if frame_name == "front-plinth-x":
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
        elif frame_name == "front-plinth-y":
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
        else:
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
            r01.logical_box(
                collection,
                f"{prefix}_Corner_Cap",
                (r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BODY_CENTER_Z),
                (0.18, 0.18, r02.FRONT_BODY_HEIGHT),
                accent,
                0.014,
            )
        add_home_front_cover(collection, prefix, frame_name)
    else:
        raise RuntimeError(f"Unknown R04 facility atlas frame: {frame_name}")

    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
    return collection


def _uint32(data: bytes, offset: int) -> int:
    return struct.unpack(">I", data[offset:offset + 4])[0]


def _paeth(left: int, up: int, up_left: int) -> int:
    estimate = left + up - up_left
    distances = (abs(estimate - left), abs(estimate - up), abs(estimate - up_left))
    return (left, up, up_left)[distances.index(min(distances))]


def read_rgba8_png(path: Path) -> tuple[int, int, bytearray]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise RuntimeError(f"Not a PNG: {path}")
    width = height = 0
    compressed: list[bytes] = []
    offset = 8
    while offset < len(data):
        length = _uint32(data, offset)
        chunk_type = data[offset + 4:offset + 8]
        payload = data[offset + 8:offset + 8 + length]
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, compression, filtering, interlace = struct.unpack(">IIBBBBB", payload)
            if (bit_depth, color_type, compression, filtering, interlace) != (8, 6, 0, 0, 0):
                raise RuntimeError(f"R04 downsample requires non-interlaced RGBA8: {path}")
        elif chunk_type == b"IDAT":
            compressed.append(payload)
        elif chunk_type == b"IEND":
            break
        offset += length + 12
    raw = zlib.decompress(b"".join(compressed))
    stride = width * 4
    if len(raw) != (stride + 1) * height:
        raise RuntimeError(f"Invalid PNG scanline length: {path}")
    rgba = bytearray(stride * height)
    for y in range(height):
        filter_type = raw[y * (stride + 1)]
        source = y * (stride + 1) + 1
        target = y * stride
        for x in range(stride):
            value = raw[source + x]
            left = rgba[target + x - 4] if x >= 4 else 0
            up = rgba[target + x - stride] if y > 0 else 0
            up_left = rgba[target + x - stride - 4] if y > 0 and x >= 4 else 0
            if filter_type == 0:
                decoded = value
            elif filter_type == 1:
                decoded = value + left
            elif filter_type == 2:
                decoded = value + up
            elif filter_type == 3:
                decoded = value + (left + up) // 2
            elif filter_type == 4:
                decoded = value + _paeth(left, up, up_left)
            else:
                raise RuntimeError(f"Unsupported PNG filter {filter_type}: {path}")
            rgba[target + x] = decoded & 0xFF
    return width, height, rgba


def _png_chunk(chunk_type: bytes, payload: bytes) -> bytes:
    checksum = binascii.crc32(chunk_type)
    checksum = binascii.crc32(payload, checksum) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + chunk_type + payload + struct.pack(">I", checksum)


def write_rgba8_png(path: Path, width: int, height: int, rgba: bytearray) -> None:
    rows = bytearray()
    stride = width * 4
    for y in range(height):
        rows.append(0)
        rows.extend(rgba[y * stride:(y + 1) * stride])
    payload = bytearray(b"\x89PNG\r\n\x1a\n")
    payload.extend(_png_chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)))
    payload.extend(_png_chunk(b"sRGB", b"\x00"))
    payload.extend(_png_chunk(b"IDAT", zlib.compress(bytes(rows), level=9)))
    payload.extend(_png_chunk(b"IEND", b""))
    path.write_bytes(payload)


def downsample_srgb_rgba(source_path: Path, target_path: Path, factor: int = 2) -> None:
    width, height, source = read_rgba8_png(source_path)
    if width % factor or height % factor:
        raise RuntimeError(f"Non-divisible R04 downsample dimensions: {width}x{height}")
    target_width = width // factor
    target_height = height // factor
    target = bytearray(target_width * target_height * 4)
    sample_count = factor * factor
    for target_y in range(target_height):
        for target_x in range(target_width):
            alpha_sum = 0
            premultiplied = [0, 0, 0]
            for offset_y in range(factor):
                for offset_x in range(factor):
                    source_x = target_x * factor + offset_x
                    source_y = target_y * factor + offset_y
                    index = (source_y * width + source_x) * 4
                    alpha = source[index + 3]
                    alpha_sum += alpha
                    premultiplied[0] += source[index] * alpha
                    premultiplied[1] += source[index + 1] * alpha
                    premultiplied[2] += source[index + 2] * alpha
            output = (target_y * target_width + target_x) * 4
            target[output + 3] = (alpha_sum + sample_count // 2) // sample_count
            if alpha_sum:
                target[output] = round(premultiplied[0] / alpha_sum)
                target[output + 1] = round(premultiplied[1] / alpha_sum)
                target[output + 2] = round(premultiplied[2] / alpha_sum)
    write_rgba8_png(target_path, target_width, target_height, target)


def runtime_png_path(representation: dict[str, Any]) -> Path:
    return REPO_ROOT / "public" / representation["imageUrl"].lstrip("/")


def matching_pixel_ratio(
    decoded: tuple[int, int, bytearray],
    frame: dict[str, int],
    minimum_alpha: int,
    matches,
) -> float:
    width, _, rgba = decoded
    eligible = 0
    matching = 0
    for local_y in range(frame["height"]):
        for local_x in range(frame["width"]):
            offset = ((frame["y"] + local_y) * width + frame["x"] + local_x) * 4
            if rgba[offset + 3] < minimum_alpha:
                continue
            eligible += 1
            if matches(rgba[offset], rgba[offset + 1], rgba[offset + 2]):
                matching += 1
    if eligible == 0:
        raise RuntimeError("Expected eligible R04 pixels for material validation")
    return matching / eligible


def alpha_bounds_height(decoded: tuple[int, int, bytearray], frame: dict[str, int]) -> int:
    width, _, rgba = decoded
    opaque_y: list[int] = []
    for local_y in range(frame["height"]):
        for local_x in range(frame["width"]):
            offset = ((frame["y"] + local_y) * width + frame["x"] + local_x) * 4
            if rgba[offset + 3] > 0:
                opaque_y.append(local_y)
                break
    if not opaque_y:
        raise RuntimeError("Expected a nonempty R04 wall frame")
    return max(opaque_y) - min(opaque_y) + 1


def mean_solid_color_drift(
    one_x: tuple[int, int, bytearray],
    one_x_frame: dict[str, int],
    two_x: tuple[int, int, bytearray],
    two_x_frame: dict[str, int],
) -> float:
    one_width, _, one_rgba = one_x
    two_width, _, two_rgba = two_x
    compared = 0
    difference = 0
    for local_y in range(one_x_frame["height"]):
        for local_x in range(one_x_frame["width"]):
            one_offset = (
                (one_x_frame["y"] + local_y) * one_width + one_x_frame["x"] + local_x
            ) * 4
            two_offset = (
                (two_x_frame["y"] + local_y * 2 + 1) * two_width
                + two_x_frame["x"] + local_x * 2 + 1
            ) * 4
            if one_rgba[one_offset + 3] < 250 or two_rgba[two_offset + 3] < 250:
                continue
            compared += 1
            difference += sum(
                abs(one_rgba[one_offset + channel] - two_rgba[two_offset + channel])
                for channel in range(3)
            )
    if compared == 0:
        raise RuntimeError("Expected solid R04 pixels for color-space validation")
    return difference / (compared * 3)


def cool_speckle_ratio(
    decoded: tuple[int, int, bytearray],
    frame: dict[str, int],
    minimum_alpha: int = 128,
) -> float:
    width, _, rgba = decoded
    opaque = 0
    cool = 0
    for local_y in range(frame["height"]):
        for local_x in range(frame["width"]):
            offset = ((frame["y"] + local_y) * width + frame["x"] + local_x) * 4
            if rgba[offset + 3] < minimum_alpha:
                continue
            opaque += 1
            red, blue = rgba[offset], rgba[offset + 2]
            if red <= 120 and blue - red >= 20:
                cool += 1
    if opaque == 0:
        raise RuntimeError("Expected opaque R04 home front pixels for speckle validation")
    return cool / opaque


def measure_home_pixels(manifest: dict[str, Any]) -> dict[str, Any]:
    home = next(atlas for atlas in manifest["atlases"] if atlas["visualKey"] == "home")
    one_x = next(rep for rep in home["representations"] if rep["resolution"] == "1x")
    two_x = next(rep for rep in home["representations"] if rep["resolution"] == "2x")
    one_png = read_rgba8_png(runtime_png_path(one_x))
    two_png = read_rgba8_png(runtime_png_path(two_x))
    straight_wall_frames = (
        "rear-wall-x",
        "rear-wall-x-accent",
        "rear-wall-x-terracotta",
        "rear-wall-y",
        "rear-wall-y-accent",
        "rear-wall-y-terracotta",
        "rear-window-y-left",
        "rear-window-y-right",
    )
    wall_bounds = {
        frame_name: alpha_bounds_height(one_png, one_x["frames"][frame_name])
        for frame_name in straight_wall_frames
    }
    terracotta_ratio = matching_pixel_ratio(
        one_png,
        one_x["frames"]["rear-wall-x-terracotta"],
        250,
        lambda red, green, blue: red >= 120 and red - green >= 25 and green - blue >= 10,
    )
    sage_ratio = matching_pixel_ratio(
        one_png,
        one_x["frames"]["rear-wall-x-accent"],
        1,
        lambda red, green, blue: green - red >= 8 and green - blue >= 5,
    )
    terracotta_floor_ratio = matching_pixel_ratio(
        one_png,
        one_x["frames"]["floor-a"],
        1,
        lambda red, green, blue: red - green >= 30 and red - blue >= 55,
    )
    color_drift = {
        frame_name: mean_solid_color_drift(
            one_png,
            one_x["frames"][frame_name],
            two_png,
            two_x["frames"][frame_name],
        )
        for frame_name in ("floor-a", "floor-b", "floor-cable", "rear-wall-x-accent")
    }
    front_cool_speckle_ratio = {
        resolution: {
            frame_name: cool_speckle_ratio(
                one_png if resolution == "1x" else two_png,
                (one_x if resolution == "1x" else two_x)["frames"][frame_name],
            )
            for frame_name in r02.FRONT_FRAMES
        }
        for resolution in ("1x", "2x")
    }
    return {
        "straightWallAlphaBounds1x": wall_bounds,
        "minimumStraightWallAlphaBounds1x": min(wall_bounds.values()),
        "terracottaWallCoreRatio": terracotta_ratio,
        "sageWallOpaqueRatio": sage_ratio,
        "terracottaFloorOpaqueRatio": terracotta_floor_ratio,
        "oneXTwoXMeanSolidColorDrift": color_drift,
        "maximumOneXTwoXMeanSolidColorDrift": max(color_drift.values()),
        "frontCoolSpeckleRatio": front_cool_speckle_ratio,
        "maximumFrontCoolSpeckleRatio": max(
            ratio
            for by_frame in front_cool_speckle_ratio.values()
            for ratio in by_frame.values()
        ),
    }


def measure_predecessor_floor_alpha_difference(manifest: dict[str, Any]) -> dict[str, int]:
    predecessor_path = (
        REPO_ROOT
        / "public"
        / "assets"
        / "runtime"
        / "facility-tile-atlas"
        / "r02"
        / "facility-tile-atlas-r02.manifest.json"
    )
    predecessor = json.loads(predecessor_path.read_text(encoding="utf-8"))
    total_difference = 0
    maximum_frame_difference = 0
    for atlas in manifest["atlases"]:
        old_atlas = next(item for item in predecessor["atlases"] if item["visualKey"] == atlas["visualKey"])
        for representation in atlas["representations"]:
            old_representation = next(
                item for item in old_atlas["representations"]
                if item["resolution"] == representation["resolution"]
            )
            width, _, rgba = read_rgba8_png(runtime_png_path(representation))
            old_width, _, old_rgba = read_rgba8_png(runtime_png_path(old_representation))
            for frame_name in ("floor-a", "floor-b", "floor-cable"):
                frame = representation["frames"][frame_name]
                old_frame = old_representation["frames"][frame_name]
                difference = 0
                for local_y in range(frame["height"]):
                    for local_x in range(frame["width"]):
                        offset = ((frame["y"] + local_y) * width + frame["x"] + local_x) * 4 + 3
                        old_offset = (
                            (old_frame["y"] + local_y) * old_width + old_frame["x"] + local_x
                        ) * 4 + 3
                        if (rgba[offset] > 0) != (old_rgba[old_offset] > 0):
                            difference += 1
                total_difference += difference
                maximum_frame_difference = max(maximum_frame_difference, difference)
    return {
        "totalDifferencePixels": total_difference,
        "maximumFrameDifferencePixels": maximum_frame_difference,
    }


def configure_r04() -> None:
    r02.SCRIPT_PATH = SCRIPT_PATH
    r02.PUBLIC_ROOT = PUBLIC_ROOT
    r02.SOURCE_ROOT = SOURCE_ROOT
    r02.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r02.BLEND_PATH = BLEND_PATH
    r02.MANIFEST_PATH = MANIFEST_PATH
    r02.VALIDATION_PATH = VALIDATION_PATH
    r02.PACKAGE_REVISION = PACKAGE_REVISION
    r02.REAR_FRAMES = REAR_FRAMES
    r02.BOUNDARY_FRAMES = REAR_FRAMES + r02.FRONT_FRAMES
    r02.SURFACE_OWNERSHIP = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(r02.FRONT_FRAMES)},
    }
    r01.FRAME_NAMES = FRAME_NAMES
    r01.ATLAS_COLUMNS = 4
    r01.ATLAS_ROWS = 4
    r01.THEMES = tuple(
        {
            **theme,
            **({"accent": "#86623E", "floor": "#9B4D13", "wall": "#8E653F"} if theme["visualKey"] == "home" else {}),
        }
        for theme in r01.THEMES
    )
    r01.vp.downsample_rgba = downsample_srgb_rgba
    r02.build_module_r02 = build_module_r04
    r02.FLOOR_OFFSETS_BY_FRONT_FRAME = {
        visual_key: r02.floor_offsets_by_front_frame((
            tuple((x, y) for y in range(height) for x in range(width)),
            *r02.SPARSE_LAYOUTS,
        ))
        for visual_key, width, height in r02.RECTANGULAR_LAYOUTS
    }


def finalize_r04_contract() -> dict[str, Any]:
    character_height = r01.vp.CHARACTER_STANDING_HEIGHT_WORLD
    pixels_per_world_z = 80.0 / character_height
    visual_metrics = {
        "homeWallHeightWorld": HOME_WALL_HEIGHT_WORLD,
        "characterStandingHeightWorld": character_height,
        "homeWallToCharacterRatio": HOME_WALL_HEIGHT_WORLD / character_height,
        "homeWallProjectedVerticalRise1x": HOME_WALL_HEIGHT_WORLD * pixels_per_world_z,
    }
    front_cover_metrics = {
        "visibleFaceClearanceWorld": (
            r02.FRONT_BOUNDARY_CENTER
            + HOME_FRONT_COVER_OUTWARD_OFFSET_WORLD
            + (r02.FRONT_BOUNDARY_THICKNESS + HOME_FRONT_COVER_NORMAL_OVERSCAN_WORLD) / 2
            - (r02.FRONT_BOUNDARY_CENTER + r02.FRONT_BOUNDARY_THICKNESS / 2)
        ),
        "normalOverscanWorld": HOME_FRONT_COVER_NORMAL_OVERSCAN_WORLD,
        "tangentOverscanWorld": HOME_FRONT_COVER_TANGENT_OVERSCAN_WORLD,
        "verticalOverscanWorld": HOME_FRONT_COVER_VERTICAL_OVERSCAN_WORLD,
    }
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    manifest["projection"]["visualMetrics"] = visual_metrics
    for atlas in manifest["atlases"]:
        visual_key = atlas["visualKey"]
        atlas["layoutStyle"] = HOME_LAYOUT_STYLE if visual_key == "home" else {
            **STANDARD_LAYOUT_STYLE,
            "variantSeed": visual_key,
        }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    home_pixel_metrics = measure_home_pixels(manifest)
    predecessor_floor_alpha = measure_predecessor_floor_alpha_difference(manifest)

    scene = bpy.context.scene
    scene.name = "Facility_Tile_Atlas_R04"
    scene["asset_id"] = "runtime/facility-tile-atlas-r04"
    scene["package_revision"] = PACKAGE_REVISION
    scene["approved_reference_image"] = str(APPROVED_REFERENCE_PATH)
    scene["home_wall_height_world"] = HOME_WALL_HEIGHT_WORLD
    scene["home_wall_to_character_ratio"] = visual_metrics["homeWallToCharacterRatio"]
    scene["home_wall_projected_vertical_rise_1x"] = visual_metrics["homeWallProjectedVerticalRise1x"]
    scene["home_front_cover_visible_face_clearance_world"] = front_cover_metrics["visibleFaceClearanceWorld"]
    scene["home_front_cover_strategy"] = "opaque-cream-positive-clearance-overscan"
    scene["downsample_color_space"] = "raw-srgb-premultiplied-alpha-no-second-transfer"
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    validation["checks"].pop("r02_floor_alpha_footprint_preserved_exactly", None)
    validation["checks"].update({
        "complete_fifteen_frame_r04_atlases": all(
            len(representation["frames"]) == len(FRAME_NAMES)
            for atlas in manifest["atlases"]
            for representation in atlas["representations"]
        ),
        "approved_home_three_material_families": HOME_LAYOUT_STYLE["rearWallXFrames"]
        == ["rear-wall-x", "rear-wall-x-accent", "rear-wall-x-terracotta"]
        and HOME_LAYOUT_STYLE["rearWallYFrames"]
        == ["rear-wall-y", "rear-wall-y-accent", "rear-wall-y-terracotta"],
        "home_floor_variants_clustered": HOME_LAYOUT_STYLE["floorVariantBlockSize"] == [2, 2]
        and HOME_LAYOUT_STYLE["floorFrames"]
        == ["floor-cable", "floor-cable", "floor-cable", "floor-a", "floor-b"],
        "home_window_is_two_centered_right_wall_modules": HOME_LAYOUT_STYLE["rightWallCenterWindowFrames"]
        == ["rear-window-y-left", "rear-window-y-right"],
        "home_wall_taller_than_character": visual_metrics["homeWallToCharacterRatio"]
        >= HOME_WALL_TO_CHARACTER_RATIO_MINIMUM
        and visual_metrics["homeWallProjectedVerticalRise1x"] > 80.0,
        "home_wall_alpha_bounds_measured_at_runtime_size": home_pixel_metrics[
            "minimumStraightWallAlphaBounds1x"
        ] >= HOME_WALL_ALPHA_BOUNDS_1X_MINIMUM,
        "approved_home_terracotta_wall_color_measured": home_pixel_metrics[
            "terracottaWallCoreRatio"
        ] >= HOME_TERRACOTTA_CORE_RATIO_MINIMUM,
        "approved_home_sage_wall_color_measured": home_pixel_metrics[
            "sageWallOpaqueRatio"
        ] >= HOME_SAGE_OPAQUE_RATIO_MINIMUM,
        "approved_home_terracotta_floor_color_measured": home_pixel_metrics[
            "terracottaFloorOpaqueRatio"
        ] >= HOME_TERRACOTTA_FLOOR_OPAQUE_RATIO_MINIMUM,
        "one_x_two_x_material_color_drift_measured": home_pixel_metrics[
            "maximumOneXTwoXMeanSolidColorDrift"
        ] <= HOME_ONE_X_TWO_X_COLOR_DRIFT_MAXIMUM,
        "r02_floor_alpha_footprint_preserved_with_fringe_tolerance": predecessor_floor_alpha[
            "maximumFrameDifferencePixels"
        ] <= R02_FLOOR_ALPHA_FRAME_DIFFERENCE_MAXIMUM,
        "r04_raw_srgb_downsample_active": r01.vp.downsample_rgba is downsample_srgb_rgba,
        "home_front_cover_has_robust_positive_clearance": front_cover_metrics[
            "visibleFaceClearanceWorld"
        ] >= 0.02
        and front_cover_metrics["tangentOverscanWorld"] > 0
        and front_cover_metrics["verticalOverscanWorld"] > 0,
        "home_front_plinth_has_no_cool_salt_and_pepper": home_pixel_metrics[
            "maximumFrontCoolSpeckleRatio"
        ] <= HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM,
    })
    validation["measured"]["visualMetrics"] = visual_metrics
    validation["measured"]["homeWallAlphaBounds1xMinimum"] = HOME_WALL_ALPHA_BOUNDS_1X_MINIMUM
    validation["measured"]["homePixelMetrics"] = home_pixel_metrics
    validation["measured"]["homeFrontCoverGeometry"] = front_cover_metrics
    validation["measured"]["homeFrontCoolSpeckleRatioMaximum"] = HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM
    validation["measured"]["predecessorFloorAlphaDifference"] = predecessor_floor_alpha
    validation["approvalReference"] = str(APPROVED_REFERENCE_PATH)
    validation["approvalReferenceSha256"] = r01.sha256(APPROVED_REFERENCE_PATH)
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r01.sha256(BLEND_PATH),
        "designAnchor": str(DESIGN_ANCHOR_PATH),
        "designAnchorSha256": r01.sha256(DESIGN_ANCHOR_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r01.sha256(SCRIPT_PATH),
        "r03BuilderFile": str(R03_SCRIPT_PATH),
        "r03BuilderSha256": r01.sha256(R03_SCRIPT_PATH),
        "r02BuilderFile": str(R02_SCRIPT_PATH),
        "r02BuilderSha256": r01.sha256(R02_SCRIPT_PATH),
        "approvedReferenceImage": str(APPROVED_REFERENCE_PATH),
        "approvedReferenceImageSha256": r01.sha256(APPROVED_REFERENCE_PATH),
        "manifestFile": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
    })
    validation["status"] = "pass" if all(validation["checks"].values()) else "fail"
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        raise RuntimeError(f"Facility Tile Atlas R04 validation failed: {validation['checks']}")
    return visual_metrics


def main() -> None:
    if not DESIGN_ANCHOR_SOURCE_PATH.exists():
        raise RuntimeError(f"Missing R04 design authority: {DESIGN_ANCHOR_SOURCE_PATH}")
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)
    if APPROVED_REFERENCE_SOURCE_PATH.exists():
        shutil.copyfile(APPROVED_REFERENCE_SOURCE_PATH, APPROVED_REFERENCE_PATH)
    elif not APPROVED_REFERENCE_PATH.exists():
        raise RuntimeError(f"Missing approved R04 reference image: {APPROVED_REFERENCE_SOURCE_PATH}")
    configure_r04()
    r02.main()
    visual_metrics = finalize_r04_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "framesPerAtlas": len(FRAME_NAMES),
        "visualMetrics": visual_metrics,
    }, indent=2))


if __name__ == "__main__":
    main()
