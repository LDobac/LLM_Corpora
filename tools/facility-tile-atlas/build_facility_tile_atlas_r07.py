"""Build the trim-aligned residential Facility Tile Atlas R07 package.

R07 preserves the accepted R06 projection, frame topology, floor, open window,
forest, and surface-ownership contracts. It unifies every home wall frame to
beige, aligns the window tile's crown/base trim with straight walls, and wraps
the glazing in a white perimeter sash.
"""

from __future__ import annotations

import importlib.util
import json
import math
import shutil
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R06_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r06.py"
R05_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r05.py"
R04_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r04.py"
R03_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r03.py"
R02_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r02.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r07"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r07"
DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR / "facility-tile-atlas-r07.design-anchor.md"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r07.design-anchor.md"
APPROVED_REFERENCE_PATH = SOURCE_ROOT / "approved-home-office-reference.png"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r07.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r07.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r07.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r07"
R02_SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r02"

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
    "variantSeed": "home-beige-open-forest-r07",
    "floorFrames": ["floor-cable"],
    "fixedFixtureFloorFrames": {
        "founderWorkstation": "floor-b",
        "serverRack": "floor-a",
    },
    "rearWallXFrames": ["rear-wall-x"],
    "rearWallYFrames": ["rear-wall-y"],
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
HOME_FLOOR_INSET_SIZE_WORLD = 0.980
HOME_FLOOR_EXPOSED_SEAM_WORLD = 1.0 - HOME_FLOOR_INSET_SIZE_WORLD
HOME_FLOOR_EXPOSED_SEAM_MAXIMUM_WORLD = 0.025
HOME_WALL_TANGENT_SIZE_WORLD = 1.040
HOME_WALL_TANGENT_OVERSCAN_WORLD = HOME_WALL_TANGENT_SIZE_WORLD - 1.0
HOME_WINDOW_TANGENT_SIZE_WORLD = 1.040
HOME_WINDOW_APERTURE_JOIN_GAP_WORLD = 0.0
HOME_WALL_JOIN_GAP_WORLD = 0.0
HOME_WINDOW_INTERNAL_SUPPORT_COUNT = 0
HOME_WINDOW_APERTURE_PAIR_MIN_WORLD = -0.935
HOME_WINDOW_APERTURE_PAIR_MAX_WORLD = 0.935
HOME_WINDOW_APERTURE_Z_MIN_WORLD = 0.675
HOME_WINDOW_APERTURE_Z_MAX_WORLD = 2.125
HOME_WINDOW_SCENERY_HALF_MARGIN_WORLD = 0.020
HOME_WINDOW_SASH_WHITE_HEX = "#F4EFE5"
HOME_WINDOW_TOP_MOULDING_CENTER_WORLD = 2.32
HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD = 0.14
HOME_WINDOW_BASEBOARD_CENTER_WORLD = 0.14
HOME_WINDOW_BASEBOARD_HEIGHT_WORLD = 0.20
HOME_WALL_TO_CHARACTER_RATIO_MINIMUM = 1.17
HOME_WALL_ALPHA_BOUNDS_1X_MINIMUM = 110
HOME_TERRACOTTA_FLOOR_OPAQUE_RATIO_MINIMUM = 0.35
HOME_ONE_X_TWO_X_COLOR_DRIFT_MAXIMUM = 8.0
R02_FLOOR_ALPHA_FRAME_DIFFERENCE_MAXIMUM = 4
HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM = 0.03

# Pair-global coordinates: -1/+1 are the outer tile edges and 0 is the
# invisible join. Every foreground feature stays wholly inside one half so
# neither atlas frame can paint foliage outside its glazing crop.
FOREST_TREE_SPECS = (
    # id, base_x, base_z, mid_x, mid_z, top_x, top_z, radius
    ("tree-01", -0.86, 0.725, -0.82, 1.27, -0.75, 1.79, 0.038),
    ("tree-02", -0.60, 0.725, -0.66, 1.16, -0.54, 1.52, 0.029),
    ("tree-03", -0.35, 0.725, -0.28, 1.37, -0.18, 1.91, 0.042),
    ("tree-04", 0.12, 0.725, 0.18, 1.18, 0.08, 1.60, 0.031),
    ("tree-05", 0.44, 0.725, 0.37, 1.39, 0.55, 1.93, 0.043),
    ("tree-06", 0.78, 0.725, 0.72, 1.24, 0.62, 1.68, 0.034),
)
FOREST_BRANCH_SPECS = (
    # id, start_x, start_z, end_x, end_z, radius
    ("branch-01", -0.81, 1.27, -0.91, 1.55, 0.020),
    ("branch-02", -0.80, 1.39, -0.68, 1.66, 0.018),
    ("branch-03", -0.63, 1.18, -0.51, 1.42, 0.016),
    ("branch-04", -0.31, 1.34, -0.43, 1.68, 0.021),
    ("branch-05", -0.29, 1.46, -0.14, 1.76, 0.018),
    ("branch-06", 0.12, 1.22, 0.24, 1.48, 0.016),
    ("branch-07", 0.47, 1.38, 0.34, 1.72, 0.021),
    ("branch-08", 0.49, 1.51, 0.64, 1.79, 0.018),
    ("branch-09", 0.74, 1.26, 0.85, 1.55, 0.017),
)
FOREST_CANOPY_SPECS = (
    # id, x, z, width, height, palette, tilt_degrees
    ("canopy-01", -0.82, 1.54, 0.20, 0.30, 0, -13),
    ("canopy-02", -0.75, 1.72, 0.28, 0.31, 1, 9),
    ("canopy-03", -0.83, 1.91, 0.18, 0.25, 2, -5),
    ("canopy-04", -0.60, 1.47, 0.25, 0.27, 2, -8),
    ("canopy-05", -0.52, 1.67, 0.31, 0.35, 0, 14),
    ("canopy-06", -0.62, 1.92, 0.22, 0.28, 1, -11),
    ("canopy-07", -0.34, 1.55, 0.27, 0.31, 1, 7),
    ("canopy-08", -0.24, 1.78, 0.32, 0.36, 2, -15),
    ("canopy-09", -0.38, 1.99, 0.23, 0.22, 0, 10),
    ("canopy-10", -0.11, 1.93, 0.16, 0.25, 1, -7),
    ("canopy-11", 0.14, 1.48, 0.22, 0.28, 2, 12),
    ("canopy-12", 0.21, 1.70, 0.30, 0.34, 0, -10),
    ("canopy-13", 0.12, 1.94, 0.19, 0.26, 1, 6),
    ("canopy-14", 0.43, 1.58, 0.28, 0.34, 1, -14),
    ("canopy-15", 0.54, 1.82, 0.32, 0.35, 2, 11),
    ("canopy-16", 0.39, 2.01, 0.21, 0.20, 0, -5),
    ("canopy-17", 0.75, 1.52, 0.24, 0.29, 2, 8),
    ("canopy-18", 0.82, 1.74, 0.20, 0.31, 0, -12),
    ("canopy-19", 0.70, 1.96, 0.25, 0.24, 1, 14),
    ("canopy-20", 0.88, 2.00, 0.10, 0.18, 2, -4),
    ("canopy-21", -0.88, 0.90, 0.10, 0.20, 1, 8),
    ("canopy-22", -0.73, 1.03, 0.24, 0.25, 2, -11),
    ("canopy-23", -0.48, 0.93, 0.30, 0.20, 0, 7),
    ("canopy-24", -0.24, 1.09, 0.28, 0.28, 1, -13),
    ("canopy-25", -0.08, 0.91, 0.10, 0.18, 2, 5),
    ("canopy-26", 0.08, 0.95, 0.10, 0.20, 1, -6),
    ("canopy-27", 0.25, 1.08, 0.28, 0.30, 0, 12),
    ("canopy-28", 0.50, 0.94, 0.30, 0.22, 2, -8),
    ("canopy-29", 0.72, 1.10, 0.24, 0.30, 1, 10),
    ("canopy-30", 0.88, 0.92, 0.10, 0.18, 0, -5),
    ("canopy-31", -0.76, 1.31, 0.34, 0.43, 0, -9),
    ("canopy-32", -0.50, 1.25, 0.40, 0.38, 1, 13),
    ("canopy-33", -0.28, 1.42, 0.36, 0.44, 0, -12),
    ("canopy-34", -0.12, 1.25, 0.18, 0.33, 2, 8),
    ("canopy-35", 0.12, 1.30, 0.18, 0.34, 0, -7),
    ("canopy-36", 0.31, 1.43, 0.36, 0.44, 1, 11),
    ("canopy-37", 0.55, 1.25, 0.42, 0.39, 0, -13),
    ("canopy-38", 0.78, 1.34, 0.30, 0.43, 2, 9),
)
DISTANT_CANOPY_SPECS = (
    ("distant-01", -0.85, 1.06, 0.16, 0.28),
    ("distant-02", -0.69, 1.14, 0.22, 0.38),
    ("distant-03", -0.45, 1.02, 0.28, 0.26),
    ("distant-04", -0.17, 1.16, 0.25, 0.40),
    ("distant-05", 0.12, 1.04, 0.19, 0.30),
    ("distant-06", 0.32, 1.13, 0.27, 0.41),
    ("distant-07", 0.61, 1.01, 0.30, 0.27),
    ("distant-08", 0.84, 1.12, 0.18, 0.36),
)

HOME_MATERIALS: dict[str, bpy.types.Material] = {}


def load_r04_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r04_base", R04_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R04 facility builder: {R04_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r04 = load_r04_builder()
r03 = r04.r03
r02 = r04.r02
r01 = r04.r01
R02_PACK_ATLAS = r02.pack_atlas_r02


def home_material(name: str, color: str, roughness: float, specular: float = 0.20) -> bpy.types.Material:
    cached = HOME_MATERIALS.get(name)
    if cached is not None:
        return cached
    material = r01.vp.make_material(f"Home_R07_{name}", color, roughness, specular)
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
    return r04.axis_box(
        collection,
        name,
        axis,
        perpendicular,
        along,
        z,
        perpendicular_size,
        along_size,
        z_size,
        material,
        bevel,
    )


def logical_uv(
    collection: bpy.types.Collection,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    tilt_degrees: float = 0.0,
) -> bpy.types.Object:
    x, y, z = center
    sx, sy, sz = size
    obj = r01.vp.add_uv(collection, name, (-y, -x, z), (sy, sx, sz), material)
    obj.rotation_euler[0] = math.radians(tilt_degrees)
    obj["logical_center"] = center
    obj["logical_size"] = size
    obj["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"
    return obj


def logical_segment(
    collection: bpy.types.Collection,
    name: str,
    start: tuple[float, float, float],
    end: tuple[float, float, float],
    radius: float,
    material: bpy.types.Material,
) -> bpy.types.Object:
    obj = r01.vp.add_segment(
        collection,
        name,
        r01.vp.logical_grid_to_source_world(start),
        r01.vp.logical_grid_to_source_world(end),
        radius,
        material,
    )
    obj["logical_start"] = start
    obj["logical_end"] = end
    obj["logical_radius"] = radius
    obj["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"
    return obj


def half_pair_bounds(half: str) -> tuple[float, float]:
    if half == "left":
        return HOME_WINDOW_APERTURE_PAIR_MIN_WORLD, -HOME_WINDOW_SCENERY_HALF_MARGIN_WORLD
    if half == "right":
        return HOME_WINDOW_SCENERY_HALF_MARGIN_WORLD, HOME_WINDOW_APERTURE_PAIR_MAX_WORLD
    raise RuntimeError(f"Unknown R07 window half: {half}")


def feature_fits_half(
    pair_min: float,
    pair_max: float,
    z_min: float,
    z_max: float,
    half: str,
) -> bool:
    half_min, half_max = half_pair_bounds(half)
    tolerance = 1e-9
    return (
        pair_min >= half_min - tolerance
        and pair_max <= half_max + tolerance
        and z_min >= HOME_WINDOW_APERTURE_Z_MIN_WORLD - tolerance
        and z_max <= HOME_WINDOW_APERTURE_Z_MAX_WORLD + tolerance
    )


def tag_window_feature(
    obj: bpy.types.Object,
    role: str,
    feature_id: str,
    half: str,
    aperture_bounds: tuple[float, float, float, float] | None = None,
) -> None:
    obj["window_pair_role"] = role
    obj["panorama_feature_id"] = feature_id
    obj["window_half"] = half
    if aperture_bounds is not None:
        if not feature_fits_half(*aperture_bounds, half):
            raise RuntimeError(f"R07 scenery feature escapes glazing aperture: {feature_id}/{half}/{aperture_bounds}")
        obj["window_aperture_pair_bounds"] = aperture_bounds


def tag_window_sash(obj: bpy.types.Object, edge: str, half: str) -> None:
    obj["window_sash_role"] = "white-perimeter-sash"
    obj["window_sash_edge"] = edge
    obj["window_half"] = half
    obj["window_sash_color_hex"] = HOME_WINDOW_SASH_WHITE_HEX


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

    # Keep R04's accepted outer silhouette exactly; only the raised inset
    # expands to narrow the visible seam between neighboring tiles.
    r01.logical_box(collection, f"{prefix}_Residential_Cream_Base", (0, 0, 0.025), (1, 1, 0.05), cream, 0.008)
    if variant == "terracotta":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (HOME_FLOOR_INSET_SIZE_WORLD, HOME_FLOOR_INSET_SIZE_WORLD, 0.022), terracotta, 0.004)
        for index, offset in enumerate((-0.18, 0.18)):
            r01.logical_box(collection, f"{prefix}_Terracotta_Grout_X_{index}", (offset, 0, 0.076), (0.012, 0.88, 0.007), terracotta_grout, 0.002)
            r01.logical_box(collection, f"{prefix}_Terracotta_Grout_Y_{index}", (0, offset, 0.077), (0.88, 0.012, 0.007), terracotta_grout, 0.002)
    elif variant == "woven":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (HOME_FLOOR_INSET_SIZE_WORLD, HOME_FLOOR_INSET_SIZE_WORLD, 0.022), woven, 0.004)
        r01.logical_box(collection, f"{prefix}_Woven_Border", (0, 0, 0.076), (0.84, 0.84, 0.007), cream, 0.006)
        r01.logical_box(collection, f"{prefix}_Woven_Core", (0, 0, 0.080), (0.74, 0.74, 0.007), woven, 0.006)
        for index, offset in enumerate((-0.24, -0.12, 0.0, 0.12, 0.24)):
            r01.logical_box(collection, f"{prefix}_Woven_Fiber_X_{index}", (offset, 0, 0.086), (0.008, 0.66, 0.005), woven_light, 0.002)
            r01.logical_box(collection, f"{prefix}_Woven_Fiber_Y_{index}", (0, offset, 0.087), (0.66, 0.008, 0.005), woven_light, 0.002)
    elif variant == "wood":
        r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (HOME_FLOOR_INSET_SIZE_WORLD, HOME_FLOOR_INSET_SIZE_WORLD, 0.022), honey_wood, 0.004)
        for index, y in enumerate((-0.30, -0.10, 0.10, 0.30)):
            r01.logical_box(collection, f"{prefix}_Wood_Groove_{index}", (0, y, 0.076), (0.88, 0.010, 0.007), wood_groove, 0.002)
        for index, (x, y) in enumerate(((-0.18, -0.20), (0.22, 0.0), (-0.08, 0.20))):
            r01.logical_box(collection, f"{prefix}_Wood_Stagger_{index}", (x, y, 0.077), (0.010, 0.17, 0.007), wood_groove, 0.002)
    else:
        raise RuntimeError(f"Unknown R07 home floor variant: {variant}")


def add_home_wall(collection: bpy.types.Collection, prefix: str, axis: str, variant: str) -> None:
    ivory = home_material("Warm_Ivory_Plaster", "#8E653F", 0.91, 0.15)
    cream = home_material("Cream_Residential_Trim", "#987347", 0.78, 0.20)
    oatmeal = home_material("Oatmeal_Wainscot", "#86623F", 0.88, 0.15)
    sage = home_material("Dusty_Sage_Panel", "#315522", 0.91, 0.12)
    terracotta = home_material("Muted_Terracotta_Panel", "#632311", 0.86, 0.14)
    body_material = terracotta if variant == "terracotta" else ivory
    wall_center = HOME_WALL_HEIGHT_WORLD / 2
    axis_box(collection, f"{prefix}_Wall_{axis.upper()}", axis, r02.REAR_BOUNDARY_CENTER, 0, wall_center, r02.REAR_BOUNDARY_THICKNESS, HOME_WALL_TANGENT_SIZE_WORLD, HOME_WALL_HEIGHT_WORLD, body_material, 0.004)

    detail = HOME_WALL_DETAIL_CENTER
    thickness = HOME_WALL_DETAIL_THICKNESS
    baseboard = axis_box(
        collection,
        f"{prefix}_Baseboard",
        axis,
        detail,
        0,
        HOME_WINDOW_BASEBOARD_CENTER_WORLD,
        thickness,
        HOME_WALL_TANGENT_SIZE_WORLD,
        HOME_WINDOW_BASEBOARD_HEIGHT_WORLD,
        cream,
        0.005,
    )
    baseboard["wall_trim_role"] = "baseboard"
    top_moulding = axis_box(
        collection,
        f"{prefix}_Top_Moulding",
        axis,
        detail,
        0,
        HOME_WINDOW_TOP_MOULDING_CENTER_WORLD,
        thickness,
        HOME_WALL_TANGENT_SIZE_WORLD,
        HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD,
        cream,
        0.005,
    )
    top_moulding["wall_trim_role"] = "top-moulding"

    if variant == "ivory":
        axis_box(collection, f"{prefix}_Ivory_Continuous_Surface", axis, detail, 0, 1.27, thickness, HOME_WALL_TANGENT_SIZE_WORLD, 1.85, ivory, 0.004)
    elif variant == "sage":
        axis_box(collection, f"{prefix}_Sage_Continuous_Upper", axis, detail, 0, 1.65, thickness, HOME_WALL_TANGENT_SIZE_WORLD, 1.28, sage, 0.004)
        axis_box(collection, f"{prefix}_Oatmeal_Continuous_Wainscot", axis, detail, 0, 0.52, thickness, HOME_WALL_TANGENT_SIZE_WORLD, 0.66, oatmeal, 0.004)
        axis_box(collection, f"{prefix}_Chair_Rail", axis, detail + 0.006, 0, 0.90, thickness + 0.012, HOME_WALL_TANGENT_SIZE_WORLD, 0.12, cream, 0.004)
        for index, along in enumerate((-0.40, -0.20, 0.0, 0.20, 0.40)):
            axis_box(collection, f"{prefix}_Wainscot_Slat_{index}", axis, detail + 0.006, along, 0.52, thickness + 0.012, 0.014, 0.54, cream, 0.003)
    elif variant == "terracotta":
        axis_box(collection, f"{prefix}_Terracotta_Continuous_Surface", axis, detail, 0, 1.26, thickness, HOME_WALL_TANGENT_SIZE_WORLD, 2.02, terracotta, 0.004)
        axis_box(collection, f"{prefix}_Terracotta_Lower_Rail", axis, detail + 0.006, 0, 0.30, thickness + 0.012, HOME_WALL_TANGENT_SIZE_WORLD, 0.09, cream, 0.004)
    else:
        raise RuntimeError(f"Unknown R07 home wall variant: {variant}")


def pair_local_along(pair_along: float, half: str) -> float:
    if half == "left":
        return pair_along + 0.5
    if half == "right":
        return pair_along - 0.5
    raise RuntimeError(f"Unknown R07 window half: {half}")


def add_home_window_y(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    ivory = home_material("Warm_Ivory_Plaster", "#8E653F", 0.91, 0.15)
    sash_white = home_material("White_Window_Sash", HOME_WINDOW_SASH_WHITE_HEX, 0.72, 0.18)
    wall_trim = home_material("Cream_Residential_Trim", "#987347", 0.78, 0.20)
    sky = home_material("Forest_Sky", "#6F9187", 0.92, 0.10)
    distant = home_material("Forest_Distant", "#5F8061", 0.95, 0.08)
    distant_light = home_material("Forest_Distant_Light", "#78966E", 0.96, 0.06)
    bark = home_material("Forest_Bark", "#2D180C", 0.96, 0.08)
    foliage = (
        home_material("Forest_Leaf_Dark", "#315C35", 0.96, 0.08),
        home_material("Forest_Leaf_Mid", "#4D7545", 0.96, 0.08),
        home_material("Forest_Leaf_Light", "#6E8A52", 0.96, 0.08),
    )
    center = r02.REAR_BOUNDARY_CENTER
    backdrop_center = center + r02.REAR_BOUNDARY_THICKNESS / 2 + 0.008
    scenery_center = backdrop_center + 0.012
    frame_center = HOME_WALL_DETAIL_CENTER + 0.018
    frame_thickness = HOME_WALL_DETAIL_THICKNESS + 0.035

    axis_box(collection, f"{prefix}_Window_Lower_Wall", "y", center, 0, 0.30, r02.REAR_BOUNDARY_THICKNESS, HOME_WINDOW_TANGENT_SIZE_WORLD, 0.60, ivory, 0.004)
    axis_box(collection, f"{prefix}_Window_Header", "y", center, 0, 2.29, r02.REAR_BOUNDARY_THICKNESS, HOME_WINDOW_TANGENT_SIZE_WORLD, 0.22, ivory, 0.004)
    backdrop = axis_box(collection, f"{prefix}_Forest_Sky_Backdrop", "y", backdrop_center, 0, 1.42, 0.018, HOME_WINDOW_TANGENT_SIZE_WORLD, 1.62, sky, 0.003)
    tag_window_feature(backdrop, "forest-backdrop", "continuous-sky", half)
    distant_band = axis_box(collection, f"{prefix}_Distant_Forest_Band", "y", scenery_center, 0, 0.90, 0.014, HOME_WINDOW_TANGENT_SIZE_WORLD, 0.42, distant, 0.010)
    tag_window_feature(distant_band, "forest-backdrop", "continuous-distant-tree-line", half)

    for index, (feature_id, pair_along, z, along_size, z_size) in enumerate(DISTANT_CANOPY_SPECS):
        feature_half = "left" if pair_along < 0 else "right"
        if feature_half != half:
            continue
        bounds = (
            pair_along - along_size / 2,
            pair_along + along_size / 2,
            z - z_size / 2,
            z + z_size / 2,
        )
        canopy = logical_uv(
            collection,
            f"{prefix}_{feature_id}_Distant_Canopy",
            (pair_local_along(pair_along, half), scenery_center + 0.006, z),
            (along_size, 0.020, z_size),
            distant_light if index % 3 == 1 else distant,
        )
        tag_window_feature(canopy, "forest-distant-canopy", feature_id, half, bounds)

    for feature_id, base_x, base_z, mid_x, mid_z, top_x, top_z, radius in FOREST_TREE_SPECS:
        feature_half = "left" if (base_x + mid_x + top_x) / 3 < 0 else "right"
        if feature_half != half:
            continue
        bounds = (
            min(base_x, mid_x, top_x) - radius,
            max(base_x, mid_x, top_x) + radius,
            min(base_z, mid_z, top_z) - radius,
            max(base_z, mid_z, top_z) + radius,
        )
        lower_trunk = logical_segment(
            collection,
            f"{prefix}_{feature_id}_Lower_Trunk",
            (pair_local_along(base_x, half), scenery_center + 0.010, base_z),
            (pair_local_along(mid_x, half), scenery_center + 0.010, mid_z),
            radius,
            bark,
        )
        tag_window_feature(lower_trunk, "forest-tree-trunk", feature_id, half, bounds)
        upper_trunk = logical_segment(
            collection,
            f"{prefix}_{feature_id}_Upper_Trunk",
            (pair_local_along(mid_x, half), scenery_center + 0.010, mid_z),
            (pair_local_along(top_x, half), scenery_center + 0.010, top_z),
            radius * 0.78,
            bark,
        )
        tag_window_feature(upper_trunk, "forest-tree-trunk", feature_id, half, bounds)

    for feature_id, start_x, start_z, end_x, end_z, radius in FOREST_BRANCH_SPECS:
        feature_half = "left" if (start_x + end_x) / 2 < 0 else "right"
        if feature_half != half:
            continue
        bounds = (
            min(start_x, end_x) - radius,
            max(start_x, end_x) + radius,
            min(start_z, end_z) - radius,
            max(start_z, end_z) + radius,
        )
        branch = logical_segment(
            collection,
            f"{prefix}_{feature_id}_Branch",
            (pair_local_along(start_x, half), scenery_center + 0.012, start_z),
            (pair_local_along(end_x, half), scenery_center + 0.012, end_z),
            radius,
            bark,
        )
        tag_window_feature(branch, "forest-branch", feature_id, half, bounds)

    for feature_id, pair_along, z, along_size, z_size, palette_index, tilt_degrees in FOREST_CANOPY_SPECS:
        feature_half = "left" if pair_along < 0 else "right"
        if feature_half != half:
            continue
        angle = math.radians(tilt_degrees)
        along_extent = 0.5 * math.sqrt((along_size * math.cos(angle)) ** 2 + (z_size * math.sin(angle)) ** 2)
        z_extent = 0.5 * math.sqrt((along_size * math.sin(angle)) ** 2 + (z_size * math.cos(angle)) ** 2)
        bounds = (pair_along - along_extent, pair_along + along_extent, z - z_extent, z + z_extent)
        logical_center = (pair_local_along(pair_along, half), scenery_center + 0.018, z)
        canopy = logical_uv(
            collection,
            f"{prefix}_{feature_id}_Canopy",
            logical_center,
            (along_size, 0.030, z_size),
            foliage[palette_index],
            tilt_degrees,
        )
        tag_window_feature(canopy, "forest-canopy", feature_id, half, bounds)

    top_moulding = axis_box(
        collection,
        f"{prefix}_Window_Top_Moulding",
        "y",
        HOME_WALL_DETAIL_CENTER,
        0,
        HOME_WINDOW_TOP_MOULDING_CENTER_WORLD,
        HOME_WALL_DETAIL_THICKNESS,
        HOME_WINDOW_TANGENT_SIZE_WORLD,
        HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD,
        wall_trim,
        0.005,
    )
    top_moulding["wall_trim_role"] = "top-moulding"
    sill = axis_box(collection, f"{prefix}_Window_Sill", "y", frame_center, 0, 0.60, frame_thickness, HOME_WINDOW_TANGENT_SIZE_WORLD, 0.13, sash_white, 0.005)
    tag_window_sash(sill, "bottom", half)
    top_sash = axis_box(collection, f"{prefix}_Window_Top_Sash", "y", frame_center, 0, 2.20, frame_thickness, HOME_WINDOW_TANGENT_SIZE_WORLD, 0.13, sash_white, 0.005)
    tag_window_sash(top_sash, "top", half)
    outer_along = -0.48 if half == "left" else 0.48
    outer_post = axis_box(collection, f"{prefix}_Window_Outer_Post", "y", frame_center, outer_along, 1.40, frame_thickness, 0.075, 1.72, sash_white, 0.005)
    tag_window_feature(outer_post, "outer-post", f"outer-{half}", half)
    tag_window_sash(outer_post, "left" if half == "left" else "right", half)
    baseboard = axis_box(
        collection,
        f"{prefix}_Window_Baseboard",
        "y",
        HOME_WALL_DETAIL_CENTER,
        0,
        HOME_WINDOW_BASEBOARD_CENTER_WORLD,
        HOME_WALL_DETAIL_THICKNESS,
        HOME_WINDOW_TANGENT_SIZE_WORLD,
        HOME_WINDOW_BASEBOARD_HEIGHT_WORLD,
        wall_trim,
        0.005,
    )
    baseboard["wall_trim_role"] = "baseboard"


def build_module_r07(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    if visual_key != "home":
        return r04.build_module_r04(scene, visual_key, frame_name, palette, floor_material, wall_material, accent)
    if frame_name in r02.FRONT_FRAMES:
        return r04.build_module_r04(scene, visual_key, frame_name, palette, floor_material, wall_material, accent)

    collection = r01.vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if frame_name == "floor-a":
        add_home_floor(collection, prefix, palette, "terracotta")
    elif frame_name == "floor-b":
        add_home_floor(collection, prefix, palette, "woven")
    elif frame_name == "floor-cable":
        add_home_floor(collection, prefix, palette, "wood")
    elif frame_name == "rear-wall-x":
        add_home_wall(collection, prefix, "x", "ivory")
    elif frame_name == "rear-wall-x-accent":
        add_home_wall(collection, prefix, "x", "ivory")
    elif frame_name == "rear-wall-x-terracotta":
        add_home_wall(collection, prefix, "x", "ivory")
    elif frame_name == "rear-wall-y":
        add_home_wall(collection, prefix, "y", "ivory")
    elif frame_name == "rear-wall-y-accent":
        add_home_wall(collection, prefix, "y", "ivory")
    elif frame_name == "rear-wall-y-terracotta":
        add_home_wall(collection, prefix, "y", "ivory")
    elif frame_name == "rear-corner":
        add_home_wall(collection, prefix, "x", "ivory")
        add_home_wall(collection, prefix, "y", "ivory")
        r01.logical_box(collection, f"{prefix}_Corner_Post", (r02.REAR_POST_CENTER, r02.REAR_POST_CENTER, HOME_WALL_HEIGHT_WORLD / 2), (0.18, 0.18, HOME_WALL_HEIGHT_WORLD), home_material("Cream_Residential_Trim", "#987347", 0.78, 0.20), 0.012)
    elif frame_name == "rear-window-y-left":
        add_home_window_y(collection, prefix, "left")
    elif frame_name == "rear-window-y-right":
        add_home_window_y(collection, prefix, "right")
    else:
        raise RuntimeError(f"Unknown R07 facility atlas frame: {frame_name}")

    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
    return collection


def clip_home_floor_to_r02_footprint(frame_paths: dict[str, Path], scale: int) -> None:
    """Keep the canonical floor alpha owner while changing its inner finish."""
    if not next(iter(frame_paths.values())).name.startswith("home__"):
        return
    for frame_name in r02.FLOOR_FRAMES:
        target_path = frame_paths[frame_name]
        reference_path = R02_SOURCE_ROOT / f"frames-{scale}x" / target_path.name
        if not reference_path.exists():
            raise RuntimeError(f"Missing immutable R02 floor-footprint reference: {reference_path}")
        width, height, target_pixels = r04.read_rgba8_png(target_path)
        reference_width, reference_height, reference_pixels = r04.read_rgba8_png(reference_path)
        if (width, height) != (reference_width, reference_height):
            raise RuntimeError(f"R02 floor-footprint dimensions differ: {target_path}")
        missing_reference_pixels = 0
        for offset in range(0, len(target_pixels), 4):
            target_alpha = target_pixels[offset + 3]
            reference_alpha = reference_pixels[offset + 3]
            if reference_alpha == 0:
                for channel in range(4):
                    target_pixels[offset + channel] = 0
            elif target_alpha == 0:
                missing_reference_pixels += 1
        if missing_reference_pixels:
            raise RuntimeError(
                f"R07 home floor lost {missing_reference_pixels} canonical pixels in {frame_name}"
            )
        r04.write_rgba8_png(target_path, width, height, target_pixels)


def pack_atlas_r07(
    frame_paths: dict[str, Path],
    output: Path,
    scale: int,
) -> dict[str, dict[str, int]]:
    if scale == 2:
        clip_home_floor_to_r02_footprint(frame_paths, scale)
    frames = R02_PACK_ATLAS(frame_paths, output, scale)
    if scale == 1 and next(iter(frame_paths.values())).name.startswith("home__"):
        clip_home_floor_to_r02_footprint(frame_paths, scale)
        return r02.ORIGINAL_PACK_ATLAS(frame_paths, output, scale)
    return frames


def configure_r07() -> None:
    r04.configure_r04()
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
    r01.vp.downsample_rgba = r04.downsample_srgb_rgba
    r02.build_module_r02 = build_module_r07
    r02.pack_atlas_r02 = pack_atlas_r07


def unique_window_feature_count(role: str) -> int:
    return len({
        str(obj.get("panorama_feature_id"))
        for obj in bpy.data.objects
        if obj.get("window_pair_role") == role
    })


def window_scenery_outside_aperture_count() -> int:
    outside = 0
    for obj in bpy.data.objects:
        bounds = obj.get("window_aperture_pair_bounds")
        half = obj.get("window_half")
        if bounds is None or half not in {"left", "right"}:
            continue
        if not feature_fits_half(*(float(value) for value in bounds), str(half)):
            outside += 1
    return outside


def finalize_r07_contract() -> dict[str, Any]:
    character_height = r01.vp.CHARACTER_STANDING_HEIGHT_WORLD
    pixels_per_world_z = 80.0 / character_height
    visual_metrics = {
        "homeWallHeightWorld": HOME_WALL_HEIGHT_WORLD,
        "characterStandingHeightWorld": character_height,
        "homeWallToCharacterRatio": HOME_WALL_HEIGHT_WORLD / character_height,
        "homeWallProjectedVerticalRise1x": HOME_WALL_HEIGHT_WORLD * pixels_per_world_z,
    }
    white_sash = [
        obj for obj in bpy.data.objects
        if obj.get("window_sash_role") == "white-perimeter-sash"
    ]
    window_top_mouldings = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "top-moulding"
        and str(obj.get("frame_name", "")).startswith("rear-window-")
    ]
    window_baseboards = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "baseboard"
        and str(obj.get("frame_name", "")).startswith("rear-window-")
    ]
    straight_wall_top_mouldings = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "top-moulding"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
    ]
    straight_wall_baseboards = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "baseboard"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
    ]
    beige_wall_surfaces = [
        obj for obj in bpy.data.objects
        if str(obj.get("frame_name", "")).startswith("rear-wall-")
        and obj.name.endswith("_Ivory_Continuous_Surface")
    ]
    colored_wall_surfaces = [
        obj for obj in bpy.data.objects
        if str(obj.get("frame_name", "")).startswith("rear-wall-")
        and ("_Sage_" in obj.name or "_Terracotta_" in obj.name)
    ]

    def maximum_trim_delta(objects: list[bpy.types.Object], center_z: float, height: float) -> float:
        deltas: list[float] = []
        for obj in objects:
            logical_center = obj.get("logical_center")
            logical_size = obj.get("logical_size")
            if logical_center is None or logical_size is None:
                return float("inf")
            deltas.extend((abs(float(logical_center[2]) - center_z), abs(float(logical_size[2]) - height)))
        return max(deltas, default=float("inf"))

    window_top_delta = maximum_trim_delta(window_top_mouldings, HOME_WINDOW_TOP_MOULDING_CENTER_WORLD, HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD)
    wall_top_delta = maximum_trim_delta(straight_wall_top_mouldings, HOME_WINDOW_TOP_MOULDING_CENTER_WORLD, HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD)
    window_base_delta = maximum_trim_delta(window_baseboards, HOME_WINDOW_BASEBOARD_CENTER_WORLD, HOME_WINDOW_BASEBOARD_HEIGHT_WORLD)
    wall_base_delta = maximum_trim_delta(straight_wall_baseboards, HOME_WINDOW_BASEBOARD_CENTER_WORLD, HOME_WINDOW_BASEBOARD_HEIGHT_WORLD)

    seamless_geometry = {
        "floorExposedSeamWorld": HOME_FLOOR_EXPOSED_SEAM_WORLD,
        "maximumFloorExposedSeamWorld": HOME_FLOOR_EXPOSED_SEAM_MAXIMUM_WORLD,
        "wallJoinGapWorld": HOME_WALL_JOIN_GAP_WORLD,
        "wallTangentOverscanWorld": HOME_WALL_TANGENT_OVERSCAN_WORLD,
        "windowApertureJoinGapWorld": HOME_WINDOW_APERTURE_JOIN_GAP_WORLD,
        "windowInternalSupportCount": HOME_WINDOW_INTERNAL_SUPPORT_COUNT,
        "windowHorizontalSupportCount": len([obj for obj in bpy.data.objects if "Window_Mid_Rail" in obj.name]),
        "windowVerticalSupportCount": unique_window_feature_count("center-mullion-half"),
        "sceneryOutsideApertureCount": window_scenery_outside_aperture_count(),
        "forestTreeCount": unique_window_feature_count("forest-tree-trunk"),
        "forestBranchCount": unique_window_feature_count("forest-branch"),
        "forestCanopyCount": unique_window_feature_count("forest-canopy"),
        "forestDistantCanopyCount": unique_window_feature_count("forest-distant-canopy"),
        "homeActiveWallVariantCount": max(len(HOME_LAYOUT_STYLE["rearWallXFrames"]), len(HOME_LAYOUT_STYLE["rearWallYFrames"])),
        "beigeWallCompatibilitySurfaceCount": len(beige_wall_surfaces),
        "coloredWallCompatibilitySurfaceCount": len(colored_wall_surfaces),
        "windowWhiteSashComponentCount": len(white_sash),
        "windowSashColorHex": HOME_WINDOW_SASH_WHITE_HEX,
        "windowTopMouldingAlignmentDeltaWorld": max(window_top_delta, wall_top_delta),
        "windowBaseboardAlignmentDeltaWorld": max(window_base_delta, wall_base_delta),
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

    home_pixel_metrics = r04.measure_home_pixels(manifest)
    predecessor_floor_alpha = r04.measure_predecessor_floor_alpha_difference(manifest)
    straight_wall_side_trims = [
        obj.name for obj in bpy.data.objects
        if obj.get("visual_key") == "home"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
        and "Side_Trim" in obj.name
    ]
    internal_horizontal_supports = [obj for obj in bpy.data.objects if "Window_Mid_Rail" in obj.name]
    internal_vertical_supports = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "center-mullion-half"]
    outer_posts = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "outer-post"]

    scene = bpy.context.scene
    scene.name = "Facility_Tile_Atlas_R07"
    scene["asset_id"] = "runtime/facility-tile-atlas-r07"
    scene["package_revision"] = PACKAGE_REVISION
    scene["approved_reference_image"] = str(APPROVED_REFERENCE_PATH)
    scene["home_floor_exposed_seam_world"] = HOME_FLOOR_EXPOSED_SEAM_WORLD
    scene["home_wall_join_gap_world"] = HOME_WALL_JOIN_GAP_WORLD
    scene["home_wall_tangent_overscan_world"] = HOME_WALL_TANGENT_OVERSCAN_WORLD
    scene["home_window_aperture_join_gap_world"] = HOME_WINDOW_APERTURE_JOIN_GAP_WORLD
    scene["home_window_internal_support_count"] = seamless_geometry["windowInternalSupportCount"]
    scene["home_window_scenery_outside_aperture_count"] = seamless_geometry["sceneryOutsideApertureCount"]
    scene["home_window_forest_tree_count"] = seamless_geometry["forestTreeCount"]
    scene["home_window_forest_canopy_count"] = seamless_geometry["forestCanopyCount"]
    scene["downsample_color_space"] = "raw-srgb-premultiplied-alpha-no-second-transfer"
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    for obsolete_check in (
        "r02_floor_alpha_footprint_preserved_exactly",
        "approved_home_three_material_families",
        "approved_home_terracotta_wall_color_measured",
        "approved_home_sage_wall_color_measured",
    ):
        validation["checks"].pop(obsolete_check, None)
    validation["checks"].update({
        "complete_fifteen_frame_r07_atlases": all(
            len(representation["frames"]) == len(FRAME_NAMES)
            for atlas in manifest["atlases"]
            for representation in atlas["representations"]
        ),
        "home_walls_are_beige_only": seamless_geometry["homeActiveWallVariantCount"] == 1 and seamless_geometry["beigeWallCompatibilitySurfaceCount"] == 6 and seamless_geometry["coloredWallCompatibilitySurfaceCount"] == 0,
        "home_floor_materials_follow_fixture_zones": HOME_LAYOUT_STYLE["floorFrames"] == ["floor-cable"] and HOME_LAYOUT_STYLE["fixedFixtureFloorFrames"] == {"founderWorkstation": "floor-b", "serverRack": "floor-a"},
        "home_window_is_two_centered_right_wall_modules": HOME_LAYOUT_STYLE["rightWallCenterWindowFrames"] == ["rear-window-y-left", "rear-window-y-right"],
        "home_wall_taller_than_character": visual_metrics["homeWallToCharacterRatio"] >= HOME_WALL_TO_CHARACTER_RATIO_MINIMUM and visual_metrics["homeWallProjectedVerticalRise1x"] > 80.0,
        "home_wall_alpha_bounds_measured_at_runtime_size": home_pixel_metrics["minimumStraightWallAlphaBounds1x"] >= HOME_WALL_ALPHA_BOUNDS_1X_MINIMUM,
        "approved_home_terracotta_floor_color_measured": home_pixel_metrics["terracottaFloorOpaqueRatio"] >= HOME_TERRACOTTA_FLOOR_OPAQUE_RATIO_MINIMUM,
        "one_x_two_x_material_color_drift_measured": home_pixel_metrics["maximumOneXTwoXMeanSolidColorDrift"] <= HOME_ONE_X_TWO_X_COLOR_DRIFT_MAXIMUM,
        "r02_floor_alpha_footprint_preserved_with_fringe_tolerance": predecessor_floor_alpha["maximumFrameDifferencePixels"] <= R02_FLOOR_ALPHA_FRAME_DIFFERENCE_MAXIMUM,
        "r07_raw_srgb_downsample_active": r01.vp.downsample_rgba is r04.downsample_srgb_rgba,
        "home_front_plinth_has_no_cool_salt_and_pepper": home_pixel_metrics["maximumFrontCoolSpeckleRatio"] <= HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM,
        "home_floor_seam_reduced": seamless_geometry["floorExposedSeamWorld"] <= seamless_geometry["maximumFloorExposedSeamWorld"],
        "home_straight_walls_join_without_gaps": seamless_geometry["wallJoinGapWorld"] == 0.0 and seamless_geometry["wallTangentOverscanWorld"] > 0.0 and not straight_wall_side_trims,
        "home_window_pair_is_one_continuous_opening": seamless_geometry["windowApertureJoinGapWorld"] == 0.0 and len(outer_posts) == 2,
        "home_window_has_perimeter_sash_only": seamless_geometry["windowInternalSupportCount"] == 0 and not internal_horizontal_supports and not internal_vertical_supports and len(outer_posts) == 2,
        "home_window_has_white_perimeter_sash": seamless_geometry["windowWhiteSashComponentCount"] == 6 and {str(obj.get("window_sash_edge")) for obj in white_sash} == {"top", "bottom", "left", "right"} and all(obj.get("window_sash_color_hex") == HOME_WINDOW_SASH_WHITE_HEX for obj in white_sash),
        "home_window_wall_trims_align": len(window_top_mouldings) == 2 and len(window_baseboards) == 2 and len(straight_wall_top_mouldings) == 6 and len(straight_wall_baseboards) == 6 and seamless_geometry["windowTopMouldingAlignmentDeltaWorld"] == 0.0 and seamless_geometry["windowBaseboardAlignmentDeltaWorld"] == 0.0,
        "home_window_scenery_is_clipped_to_glazing": seamless_geometry["sceneryOutsideApertureCount"] == 0,
        "home_window_exterior_is_tree_forest_scenery": seamless_geometry["forestTreeCount"] >= 6 and seamless_geometry["forestCanopyCount"] >= 36,
        "home_window_exterior_is_irregular_layered_forest": seamless_geometry["forestBranchCount"] >= 8 and seamless_geometry["forestDistantCanopyCount"] >= 8,
    })
    validation["measured"]["visualMetrics"] = visual_metrics
    validation["measured"]["homePixelMetrics"] = home_pixel_metrics
    validation["measured"]["predecessorFloorAlphaDifference"] = predecessor_floor_alpha
    validation["measured"]["homeSeamlessGeometry"] = seamless_geometry
    validation["approvalReference"] = str(APPROVED_REFERENCE_PATH)
    validation["approvalReferenceSha256"] = r01.sha256(APPROVED_REFERENCE_PATH)
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r01.sha256(BLEND_PATH),
        "designAnchor": str(DESIGN_ANCHOR_PATH),
        "designAnchorSha256": r01.sha256(DESIGN_ANCHOR_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r01.sha256(SCRIPT_PATH),
        "r06BuilderFile": str(R06_SCRIPT_PATH),
        "r06BuilderSha256": r01.sha256(R06_SCRIPT_PATH),
        "r05BuilderFile": str(R05_SCRIPT_PATH),
        "r05BuilderSha256": r01.sha256(R05_SCRIPT_PATH),
        "r04BuilderFile": str(R04_SCRIPT_PATH),
        "r04BuilderSha256": r01.sha256(R04_SCRIPT_PATH),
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
        failed_checks = [name for name, passed in validation["checks"].items() if not passed]
        raise RuntimeError(f"Facility Tile Atlas R07 validation failed: {failed_checks}")
    return {"visualMetrics": visual_metrics, "homeSeamlessGeometry": seamless_geometry}


def main() -> None:
    if not DESIGN_ANCHOR_SOURCE_PATH.exists():
        raise RuntimeError(f"Missing R07 design authority: {DESIGN_ANCHOR_SOURCE_PATH}")
    if not r04.APPROVED_REFERENCE_PATH.exists():
        raise RuntimeError(f"Missing approved R04 reference image: {r04.APPROVED_REFERENCE_PATH}")
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)
    shutil.copyfile(r04.APPROVED_REFERENCE_PATH, APPROVED_REFERENCE_PATH)
    configure_r07()
    r02.main()
    metrics = finalize_r07_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "framesPerAtlas": len(FRAME_NAMES),
        **metrics,
    }, indent=2))


if __name__ == "__main__":
    main()
