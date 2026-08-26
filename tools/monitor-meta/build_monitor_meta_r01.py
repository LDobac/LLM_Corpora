"""Build the deterministic Blender 5.1 monitor-meta R01 runtime package.

The package supplies a retro-future monitor in a bright physical expansion of
the starter `home` facility, three camera stops on one perspective dolly, and
live/black signal variants. Broad workstation silhouettes are intentional;
pixel-level visual overfitting is out of scope for this first-pass change.
All title text, menus, scanlines, noise, and chromatic drift remain code-native
Phaser overlays and are intentionally absent from the raster assets.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
import sys
from array import array
from pathlib import Path
from typing import Any, Iterable

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
LOOKDEV_DIR = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "common-lookdev-anchor"
if str(LOOKDEV_DIR) not in sys.path:
    sys.path.insert(0, str(LOOKDEV_DIR))

from common_lookdev_blender import normalize_rgba_png, write_png_rgba8  # noqa: E402


PACKAGE_REVISION = "monitor-meta-r01"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "monitor-meta" / "r01"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / PACKAGE_REVISION
BLEND_PATH = SOURCE_ROOT / f"{PACKAGE_REVISION}.blend"
MANIFEST_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.technical-validation.json"
CHECKPOINT_LOG_PATH = SOURCE_ROOT / f"{PACKAGE_REVISION}.checkpoint-log.md"
PREVIEW_PATH = DOCS_ROOT / "assets" / "work" / "review" / "runtime" / "monitor-meta-r01" / "monitor-meta-starter-home-wide-preview.png"

CANVAS_1X = (1280, 720)
CANVAS_2X = (2560, 1440)
CAMERA_LENS_MM = 50.0
CAMERA_SENSOR_WIDTH_MM = 36.0
SCREEN_CENTER = Vector((0.0, -0.07, 1.22))
SCREEN_CENTER_Z_WORLD = 1.22
SCREEN_WIDTH_WORLD = 0.44
SCREEN_HEIGHT_WORLD = SCREEN_WIDTH_WORLD * 506.0 / 900.0
SCREEN_APERTURE_1X = {"x": 190, "y": 107, "width": 900, "height": 506}
SCREEN_QUAD_1X = [[190, 107], [1090, 107], [1090, 613], [190, 613]]
LED_CENTER_WORLD = Vector((0.238, -0.081, 1.035))
LED_RADIUS_WORLD = 0.007
BEZEL_OBJECT_NAME = "Bezel_Continuous_Rail"
BEZEL_RAIL_WIDTH_WORLD = 0.022
BEZEL_DEPTH_WORLD = 0.012
BEZEL_CENTER_Y = -0.075
DESK_WIDTH_WORLD = 1.58
DESK_TOP_Z_WORLD = 0.76
MONITOR_BODY_WIDTH_WORLD = 0.54
MONITOR_BODY_HEIGHT_WORLD = 0.42
CHAIR_WIDTH_WORLD = 0.62
CHAIR_SEAT_TOP_WORLD = 0.38
CHAIR_BACK_TOP_WORLD = 0.82
DESKTOP_TOWER_HEIGHT_WORLD = 0.72
COMPACT_RACK_WIDTH_WORLD = 0.82
COMPACT_RACK_BASE_HEIGHT_WORLD = 1.42
COMPACT_RACK_HEIGHT_SCALE = 1.3
COMPACT_RACK_HEIGHT_WORLD = COMPACT_RACK_BASE_HEIGHT_WORLD * COMPACT_RACK_HEIGHT_SCALE
RACK_VERTICAL_COMPONENT_BASE = {
    "HomeOffice_Compact_Rack_Chassis": (0.71, 1.42),
    "HomeOffice_Compact_Rack_Front": (0.71, 1.18),
    "HomeOffice_Compact_Rack_Top_Cap": (1.365, 0.09),
    "HomeOffice_Compact_Rack_Bottom_Plinth": (0.07, 0.14),
    "HomeOffice_Compact_Rack_Rail_00": (0.71, 1.10),
    "HomeOffice_Compact_Rack_Rail_01": (0.71, 1.10),
    "HomeOffice_Compact_Rack_Vent_00": (1.20, 0.035),
    "HomeOffice_Compact_Rack_Vent_01": (1.13, 0.035),
    "HomeOffice_Compact_Rack_Vent_02": (0.25, 0.035),
}
RATIO_CONTRACTS = {
    "rackWidthToDeskWidth": [0.45, 0.60],
    "rackHeightToDesktopTowerHeight": [2.2, 2.9],
    "rackTopToMonitorTop": [1.15, 1.45],
    "monitorWidthToDeskWidth": [0.30, 0.45],
    "chairSeatTopToDeskTop": [0.45, 0.55],
    "chairBackTopToDeskTop": [0.95, 1.15],
}


def rack_z(value: float) -> float:
    """Scale a rack Z coordinate from the accepted floor-anchored source form."""
    return value * COMPACT_RACK_HEIGHT_SCALE


def rack_height(value: float) -> float:
    """Scale a rack component height without changing its width or depth."""
    return value * COMPACT_RACK_HEIGHT_SCALE
ROOM_EXPOSURE_EV = -0.25
SCREEN_GLOW_ENERGY = 45.0
VIEW_DISTANCE_MULTIPLIERS = {
    "monitor-close": 1.0,
    "monitor-mid": 4.0,
    "room-wide": 7.0,
}
VIEW_ORDER = ("monitor-close", "monitor-mid", "room-wide")
SIGNAL_STATES = ("live", "black")
HOME_OFFICE_REQUIRED_CUES = (
    "starter-personal-pc-desk-form",
    "side-desktop-tower",
    "empty-chair",
    "adjacent-compact-rack",
    "warm-paneled-home-shell",
)
HOME_OFFICE_PALETTE = (
    "warm-cream",
    "light-natural-wood",
    "home-tile",
    "sage",
    "steel-blue",
    "monitor-cyan",
)
HOME_OFFICE_CUE_OBJECTS = {
    "starter-personal-pc-desk-form": ("HomeOffice_Desk_Top", "HomeOffice_Starter_Desk_Pedestal"),
    "side-desktop-tower": ("HomeOffice_PC_Tower_Chassis", "HomeOffice_PC_Tower_Front"),
    "empty-chair": ("HomeOffice_Empty_Chair_Back", "HomeOffice_Empty_Chair_Seat"),
    "adjacent-compact-rack": (
        "HomeOffice_Compact_Rack_Chassis",
        "HomeOffice_Compact_Rack_Front",
    ),
    "warm-paneled-home-shell": (
        "HomeOffice_Back_Wall",
        "HomeOffice_Window_Day_Glass",
        "HomeOffice_Light_Wood_Floor",
        "HomeOffice_Home_Tile_00",
    ),
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def srgb_hex_to_linear(value: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    channels = [int(value[index:index + 2], 16) / 255.0 for index in (1, 3, 5)]
    linear = [
        channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4
        for channel in channels
    ]
    return linear[0], linear[1], linear[2], alpha


def ensure_directories() -> None:
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)


def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.data.scenes.new("Monitor_Meta_R01")
    if bpy.context.window is not None:
        bpy.context.window.scene = scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.film_transparent = False
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = CANVAS_2X[0]
    scene.render.resolution_y = CANVAS_2X[1]
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = ROOM_EXPOSURE_EV
    scene.view_settings.gamma = 1.0
    scene.display_settings.display_device = "sRGB"
    scene["asset_id"] = "presentation/monitor-meta/room"
    scene["package_revision"] = PACKAGE_REVISION
    scene["status"] = "first-pass-integrated"
    scene["common_material_authority_sha256"] = AUTHORITY_SHA256
    scene["imagegen_used"] = False
    scene["screen_ui_baked"] = False
    scene["static_noise_baked"] = False
    scene["environment_setting"] = "bright-warm-starter-home-office"
    scene["observer_cue"] = "empty-chair-facing-starter-workstation"
    scene["human_presence"] = "absent"
    scene["rack_screen_side"] = "screen-left-of-workstation"
    scene["rack_height_scale"] = COMPACT_RACK_HEIGHT_SCALE
    scene["rack_height_world"] = COMPACT_RACK_HEIGHT_WORLD
    scene["lighting_mode"] = "bright-warm-starter-home"
    scene["continuity_facility_id"] = "home"
    scene["continuity_fixed_items"] = "home-personal-pc-desk:o000@(0,0),home-compact-rack:o000@(0,2)"
    scene["continuity_form_packages"] = "personal-pc-desk-r02,compact-rack-c3-b-r01p02"
    scene["logical_canvas_1x"] = CANVAS_1X
    scene["title_screen_aperture_1x"] = tuple(SCREEN_APERTURE_1X.values())

    world = bpy.data.worlds.new("Monitor_Meta_R01_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear("#F1D9AE")
    background.inputs["Strength"].default_value = 0.12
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
            node.inputs["Specular IOR Level"].default_value = 0.24
        if "Emission Color" in node.inputs:
            node.inputs["Emission Color"].default_value = srgb_hex_to_linear(color)
        elif "Emission" in node.inputs:
            node.inputs["Emission"].default_value = srgb_hex_to_linear(color)
        if "Emission Strength" in node.inputs:
            node.inputs["Emission Strength"].default_value = emission_strength
    return material


def material_palette() -> dict[str, bpy.types.Material]:
    return {
        "warm_cream": make_material("HomeOffice_Warm_Cream", "#D8C7AA", 0.9),
        "warm_ivory": make_material("HomeOffice_Warm_Ivory", "#E2D5BE", 0.9),
        "oatmeal": make_material("HomeOffice_Oatmeal_Fabric", "#9C8A70", 0.96),
        "sage": make_material("HomeOffice_Sage", "#78917D", 0.84),
        "terracotta": make_material("HomeOffice_Terracotta", "#8D4936", 0.9),
        "light_wood": make_material("HomeOffice_Light_Natural_Wood", "#D1A977", 0.78),
        "wood": make_material("HomeOffice_Natural_Wood", "#795138", 0.76),
        "wood_dark": make_material("HomeOffice_Dark_Wood", "#35251F", 0.8),
        "home_tile": make_material("HomeOffice_Home_Tile", "#C89C7C", 0.93),
        "steel_blue": make_material("HomeOffice_Steel_Blue", "#35566C", 0.58, 0.08),
        "rug_border": make_material("HomeOffice_Rug_Border", "#4B3028", 0.98),
        "day_glass": make_material("HomeOffice_Soft_Daylight_Window", "#83AEBB", 0.34, 0.0, 0.18),
        "leaf": make_material("HomeOffice_Plant_Leaf", "#29493A", 0.86),
        "ceramic": make_material("HomeOffice_Ceramic", "#BFAE91", 0.42),
        "lamp_warm": make_material("HomeOffice_Lamp_Warm", "#F3B56B", 0.42, 0.0, 1.7),
        "book_terracotta": make_material("HomeOffice_Book_Terracotta", "#7E3E32", 0.86),
        "book_sage": make_material("HomeOffice_Book_Sage", "#435E51", 0.86),
        "book_oatmeal": make_material("HomeOffice_Book_Oatmeal", "#AA9574", 0.9),
        "steel": make_material("R02C01_Powder_Coated_Steel", "#111A23", 0.72),
        "graphite": make_material("R02C01_Molded_Graphite", "#0D141C", 0.64),
        "blue": make_material("R02C01_Steel_Blue", "#28465D", 0.62),
        "aluminum": make_material("R02C01_Anodized_Aluminum", "#6C8290", 0.5, 0.18),
        "concrete": make_material("R02C01_Concrete_Resin_Dark", "#343F48", 0.9),
        "screen_live": make_material("Monitor_Signal_Live", "#153747", 0.36, 0.0, 0.72),
        "screen_black": make_material("Monitor_Signal_Black", "#000000", 0.96),
        "cyan": make_material("Monitor_Status_Cyan", "#62D5E8", 0.4, 0.0, 2.0),
        "cyan_off": make_material("Monitor_Status_Off", "#071015", 0.72),
    }


def add_bevel(obj: bpy.types.Object, width: float, segments: int = 3) -> None:
    modifier = obj.modifiers.new(name="Monitor_Meta_Bevel", type="BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"


def add_box(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    size: Iterable[float],
    material: bpy.types.Material,
    bevel: float = 0.025,
) -> bpy.types.Object:
    size_tuple = tuple(size)
    bpy.ops.mesh.primitive_cube_add(location=tuple(center))
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(value / 2.0 for value in size_tuple)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0:
        add_bevel(obj, min(bevel, min(size_tuple) * 0.22), 3)
    return obj


def add_rectangular_ring(
    collection: bpy.types.Collection,
    name: str,
    inner_bounds: dict[str, float],
    rail_width: float,
    center_y: float,
    depth: float,
    material: bpy.types.Material,
) -> bpy.types.Object:
    """Build one coplanar frame mesh so no independently beveled rail can step at a corner."""
    left = inner_bounds["left"]
    right = inner_bounds["right"]
    bottom = inner_bounds["bottom"]
    top = inner_bounds["top"]
    outer_left = left - rail_width
    outer_right = right + rail_width
    outer_bottom = bottom - rail_width
    outer_top = top + rail_width
    front_y = center_y - depth / 2.0
    back_y = center_y + depth / 2.0

    layer = [
        (outer_left, front_y, outer_top),
        (outer_right, front_y, outer_top),
        (outer_right, front_y, outer_bottom),
        (outer_left, front_y, outer_bottom),
        (left, front_y, top),
        (right, front_y, top),
        (right, front_y, bottom),
        (left, front_y, bottom),
    ]
    vertices = layer + [(x, back_y, z) for x, _y, z in layer]
    front_faces = [
        (0, 4, 5, 1),
        (1, 5, 6, 2),
        (2, 6, 7, 3),
        (3, 7, 4, 0),
    ]
    back_faces = [tuple(reversed(tuple(index + 8 for index in face))) for face in front_faces]
    outer_walls = [(0, 1, 9, 8), (1, 2, 10, 9), (2, 3, 11, 10), (3, 0, 8, 11)]
    inner_walls = [(4, 12, 13, 5), (5, 13, 14, 6), (6, 14, 15, 7), (7, 15, 12, 4)]

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], front_faces + back_faces + outer_walls + inner_walls)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    obj["construction"] = "single-continuous-rectangular-ring"
    obj["corner_join"] = "coplanar-continuous"
    obj["continuous_corners"] = "top-left,top-right,bottom-right,bottom-left"
    obj["inner_bounds_world"] = [left, right, bottom, top]
    obj["rail_width_world"] = rail_width
    obj["depth_world"] = depth
    obj["center_y"] = center_y
    return obj


def add_cylinder(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    radius: float,
    depth: float,
    material: bpy.types.Material,
    rotation: Iterable[float] = (math.radians(90.0), 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32,
        radius=radius,
        depth=depth,
        location=tuple(center),
        rotation=tuple(rotation),
    )
    obj = bpy.context.object
    obj.name = name
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    add_bevel(obj, min(0.01, radius * 0.16), 2)
    return obj


def add_sphere(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    scale: Iterable[float],
    material: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=tuple(center))
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    return obj


def add_cone(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    radius_bottom: float,
    radius_top: float,
    depth: float,
    material: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cone_add(
        vertices=32,
        radius1=radius_bottom,
        radius2=radius_top,
        depth=depth,
        location=tuple(center),
    )
    obj = bpy.context.object
    obj.name = name
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    add_bevel(obj, 0.015, 2)
    return obj


def add_tube_curve(
    collection: bpy.types.Collection,
    name: str,
    points: Iterable[Iterable[float]],
    radius: float,
    material: bpy.types.Material,
) -> bpy.types.Object:
    curve_data = bpy.data.curves.new(f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 1
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 2
    spline = curve_data.splines.new(type="POLY")
    point_list = [tuple(point) for point in points]
    spline.points.add(len(point_list) - 1)
    for spline_point, point in zip(spline.points, point_list):
        spline_point.co = (*point, 1.0)
    obj = bpy.data.objects.new(name, curve_data)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def build_home_office(collection: bpy.types.Collection, palette: dict[str, bpy.types.Material]) -> None:
    # A bright physical expansion of the starter `home` facility: cream panels,
    # light wood, square tile inserts, sage accents, and soft daylight.
    add_box(collection, "HomeOffice_Light_Wood_Floor", (0.0, -1.5, -0.04), (6.0, 9.0, 0.08), palette["light_wood"], 0.0)
    add_box(collection, "HomeOffice_Back_Wall", (0.0, 3.0, 1.4), (6.0, 0.12, 2.8), palette["warm_cream"], 0.0)
    add_box(collection, "HomeOffice_Left_Wall", (-3.0, -1.5, 1.4), (0.12, 9.0, 2.8), palette["warm_cream"], 0.0)
    add_box(collection, "HomeOffice_Right_Wall", (3.0, -1.5, 1.4), (0.12, 9.0, 2.8), palette["warm_cream"], 0.0)
    add_box(collection, "HomeOffice_Ceiling", (0.0, -1.5, 2.82), (6.0, 9.0, 0.10), palette["warm_ivory"], 0.0)
    add_box(collection, "HomeOffice_Back_Baseboard", (0.0, 2.91, 0.09), (5.8, 0.07, 0.18), palette["light_wood"], 0.018)
    for index, x in enumerate((-2.5, -1.7, -0.9, 0.9, 1.7, 2.5)):
        add_box(collection, f"HomeOffice_Wall_Panel_Trim_{index:02d}", (x, 2.92, 1.4), (0.035, 0.04, 2.5), palette["warm_ivory"], 0.008)
    add_box(collection, "HomeOffice_Sage_Wall_Inset_Left", (-2.55, 2.89, 1.38), (0.50, 0.035, 0.82), palette["sage"], 0.022)

    tile_centers = ((-1.35, -0.62), (-0.68, -0.62), (-0.01, -0.62), (0.66, -0.62), (1.33, -0.62),
                    (-1.35, 0.05), (-0.68, 0.05), (-0.01, 0.05), (0.66, 0.05), (1.33, 0.05))
    for index, (x, y) in enumerate(tile_centers):
        add_box(collection, f"HomeOffice_Home_Tile_{index:02d}", (x, y, 0.018), (0.63, 0.63, 0.036), palette["home_tile"], 0.018)

    add_box(collection, "HomeOffice_Window_Day_Glass", (1.95, 2.92, 1.58), (1.35, 0.055, 1.18), palette["day_glass"], 0.02)
    for x in (1.61, 1.95, 2.29):
        add_box(collection, f"HomeOffice_Window_Mullion_{x:+.2f}", (x, 2.88, 1.58), (0.035, 0.04, 1.18), palette["light_wood"], 0.008)
    add_box(collection, "HomeOffice_Window_Mullion_Horizontal", (1.95, 2.88, 1.58), (1.35, 0.04, 0.035), palette["light_wood"], 0.008)

    # The compact rack is immediately screen-left of the workstation. Its broad
    # proportions follow the starter runtime fixture rather than an arbitrary
    # oversized rack/tower contrast.
    rack_x = -1.24
    rack = add_box(
        collection,
        "HomeOffice_Compact_Rack_Chassis",
        (rack_x, 0.12, COMPACT_RACK_HEIGHT_WORLD / 2.0),
        (COMPACT_RACK_WIDTH_WORLD, 0.74, COMPACT_RACK_HEIGHT_WORLD),
        palette["steel_blue"],
        0.055,
    )
    rack["continuity_role"] = "home-compact-rack"
    rack["fixed_layout_reference"] = "o000@(0,2)"
    rack["height_scale"] = COMPACT_RACK_HEIGHT_SCALE
    add_box(collection, "HomeOffice_Compact_Rack_Front", (rack_x, -0.265, rack_z(0.71)), (0.68, 0.045, rack_height(1.18)), palette["blue"], 0.028)
    add_box(collection, "HomeOffice_Compact_Rack_Top_Cap", (rack_x, -0.275, rack_z(1.365)), (0.74, 0.07, rack_height(0.09)), palette["aluminum"], 0.018)
    add_box(collection, "HomeOffice_Compact_Rack_Bottom_Plinth", (rack_x, -0.27, rack_z(0.07)), (0.86, 0.76, rack_height(0.14)), palette["steel_blue"], 0.025)
    for index, x in enumerate((rack_x - 0.32, rack_x + 0.32)):
        add_box(collection, f"HomeOffice_Compact_Rack_Rail_{index:02d}", (x, -0.295, rack_z(0.71)), (0.04, 0.04, rack_height(1.10)), palette["aluminum"], 0.008)
    for index, z in enumerate((1.20, 1.13, 0.25)):
        add_box(collection, f"HomeOffice_Compact_Rack_Vent_{index:02d}", (rack_x, -0.315, rack_z(z)), (0.50, 0.025, rack_height(0.035)), palette["graphite"], 0.004)

    # Human-scale empty chair, offset screen-right so the close aperture stays clear.
    chair_x = 1.10
    chair_y = -0.62
    seat_height = 0.08
    back_height = 0.44
    seat = add_box(
        collection,
        "HomeOffice_Empty_Chair_Seat",
        (chair_x, chair_y, CHAIR_SEAT_TOP_WORLD - seat_height / 2.0),
        (CHAIR_WIDTH_WORLD, 0.50, seat_height),
        palette["sage"],
        0.045,
    )
    chair_back = add_box(
        collection,
        "HomeOffice_Empty_Chair_Back",
        (chair_x, chair_y - 0.22, CHAIR_BACK_TOP_WORLD - back_height / 2.0),
        (CHAIR_WIDTH_WORLD, 0.09, back_height),
        palette["sage"],
        0.055,
    )
    seat["continuity_role"] = "empty-founder-chair"
    chair_back["observer_cue"] = "empty-chair-facing-starter-workstation"
    add_cylinder(collection, "HomeOffice_Empty_Chair_Post", (chair_x, chair_y, 0.24), 0.045, 0.28, palette["graphite"], (0.0, 0.0, 0.0))
    for index, (x, y) in enumerate((
        (chair_x - 0.26, -0.82),
        (chair_x + 0.26, -0.82),
        (chair_x - 0.26, -0.43),
        (chair_x + 0.26, -0.43),
    )):
        add_tube_curve(collection, f"HomeOffice_Empty_Chair_Leg_{index:02d}", ((chair_x, chair_y, 0.20), (x, y, 0.11)), 0.025, palette["graphite"])
        add_cylinder(collection, f"HomeOffice_Empty_Chair_Caster_{index:02d}", (x, y, 0.08), 0.05, 0.055, palette["graphite"], (math.radians(90.0), 0.0, 0.0))


def build_monitor(
    collection: bpy.types.Collection,
    palette: dict[str, bpy.types.Material],
) -> tuple[bpy.types.Object, bpy.types.Object, bpy.types.Object]:
    # Human-scale physical counterpart of the narrow in-game starter fixture.
    desk_height = 0.03
    desk = add_box(
        collection,
        "HomeOffice_Desk_Top",
        (0.0, 0.08, DESK_TOP_Z_WORLD - desk_height / 2.0),
        (DESK_WIDTH_WORLD, 0.44, desk_height),
        palette["light_wood"],
        0.014,
    )
    desk["continuity_role"] = "home-personal-pc-desk"
    desk["fixed_layout_reference"] = "o000@(0,0)"
    add_box(collection, "HomeOffice_Starter_Desk_Pedestal", (-0.70, 0.10, 0.37), (0.12, 0.38, 0.70), palette["warm_cream"], 0.025)
    add_box(collection, "HomeOffice_Starter_Desk_Back_Beam", (-0.02, 0.265, 0.66), (1.36, 0.07, 0.14), palette["wood_dark"], 0.018)
    tower_x = 0.60
    tower = add_box(
        collection,
        "HomeOffice_PC_Tower_Chassis",
        (tower_x, 0.08, DESKTOP_TOWER_HEIGHT_WORLD / 2.0),
        (0.34, 0.48, DESKTOP_TOWER_HEIGHT_WORLD),
        palette["steel_blue"],
        0.03,
    )
    tower["continuity_role"] = "side-desktop-tower"
    tower["fixture_parent"] = "home-personal-pc-desk"
    add_box(collection, "HomeOffice_PC_Tower_Front", (tower_x, -0.178, 0.36), (0.27, 0.035, 0.58), palette["blue"], 0.016)
    add_box(collection, "HomeOffice_PC_Tower_Power_Accent", (tower_x, -0.201, 0.42), (0.055, 0.018, 0.16), palette["terracotta"], 0.005)

    add_box(collection, "Monitor_Base", (0.0, 0.02, 0.79), (0.30, 0.20, 0.05), palette["graphite"], 0.020)
    add_box(collection, "Monitor_Base_Trim", (0.0, -0.085, 0.792), (0.22, 0.018, 0.018), palette["blue"], 0.005)
    add_box(collection, "Monitor_Neck", (0.0, 0.04, 0.90), (0.09, 0.08, 0.24), palette["steel"], 0.020)
    add_box(collection, "Monitor_Neck_Infill", (0.0, -0.005, 0.91), (0.050, 0.016, 0.15), palette["blue"], 0.004)

    add_box(
        collection,
        "Monitor_Main_Housing",
        (0.0, 0.0, 1.21),
        (MONITOR_BODY_WIDTH_WORLD, 0.10, MONITOR_BODY_HEIGHT_WORLD),
        palette["graphite"],
        0.025,
    )
    add_box(collection, "Monitor_Rear_Chassis", (0.0, 0.045, 1.21), (0.48, 0.08, 0.36), palette["steel"], 0.022)
    screen = add_box(
        collection,
        "Monitor_Screen_Aperture",
        SCREEN_CENTER,
        (SCREEN_WIDTH_WORLD, 0.025, SCREEN_HEIGHT_WORLD),
        palette["screen_live"],
        0.018,
    )
    screen["runtime_role"] = "procedural-overlay-aperture"
    screen["screen_ui_baked"] = False
    screen["static_noise_baked"] = False

    # A single coplanar ring keeps every inner edge straight and joins all four
    # corners without the inset steps produced by separately beveled boxes.
    top_z = SCREEN_CENTER_Z_WORLD + SCREEN_HEIGHT_WORLD / 2.0
    bottom_z = SCREEN_CENTER_Z_WORLD - SCREEN_HEIGHT_WORLD / 2.0
    bezel = add_rectangular_ring(
        collection,
        BEZEL_OBJECT_NAME,
        {
            "left": SCREEN_CENTER.x - SCREEN_WIDTH_WORLD / 2.0,
            "right": SCREEN_CENTER.x + SCREEN_WIDTH_WORLD / 2.0,
            "bottom": bottom_z,
            "top": top_z,
        },
        BEZEL_RAIL_WIDTH_WORLD,
        BEZEL_CENTER_Y,
        BEZEL_DEPTH_WORLD,
        palette["aluminum"],
    )
    for index in range(5):
        add_box(
            collection,
            f"Lower_Vent_{index:02d}",
            (-0.09 + index * 0.045, -0.082, bottom_z - 0.032),
            (0.022, 0.010, 0.012),
            palette["graphite"],
            0.003,
        )
    add_box(collection, "Model_Badge_Blank", (-0.165, -0.082, bottom_z - 0.032), (0.07, 0.010, 0.012), palette["aluminum"], 0.003)

    led = add_cylinder(
        collection,
        "Power_LED",
        LED_CENTER_WORLD,
        LED_RADIUS_WORLD,
        0.010,
        palette["cyan"],
    )
    led["runtime_role"] = "power-indicator"

    # Foreground desk props stay below/outside the calibrated screen aperture.
    keyboard = add_box(collection, "HomeOffice_Keyboard", (-0.05, -0.075, 0.785), (0.42, 0.13, 0.022), palette["graphite"], 0.010)
    keyboard.rotation_euler.z = math.radians(-2.0)
    for index, y in enumerate((-0.11, -0.075, -0.04)):
        add_box(collection, f"HomeOffice_Keyboard_Row_{index:02d}", (-0.05, y, 0.799), (0.34, 0.010, 0.006), palette["aluminum"], 0.002)
    mouse = add_sphere(collection, "HomeOffice_Mouse", (0.32, -0.08, 0.785), (0.05, 0.075, 0.028), palette["graphite"])
    mouse.rotation_euler.z = math.radians(8.0)

    return screen, led, bezel


def add_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("Monitor_Meta_Dolly_Camera_Data")
    camera = bpy.data.objects.new("Monitor_Meta_Dolly_Camera", data)
    scene.collection.objects.link(camera)
    data.type = "PERSP"
    data.lens = CAMERA_LENS_MM
    data.sensor_fit = "HORIZONTAL"
    data.sensor_width = CAMERA_SENSOR_WIDTH_MM
    data.clip_start = 0.05
    data.clip_end = 100.0
    camera["camera_path"] = "screen-normal-perspective-dolly"
    camera["shared_lens_mm"] = CAMERA_LENS_MM
    camera["target_world"] = tuple(SCREEN_CENTER)
    scene.camera = camera
    return camera


def point_camera(camera: bpy.types.Object, distance: float) -> None:
    camera.location = SCREEN_CENTER + Vector((0.0, -distance, 0.0))
    camera.rotation_euler = (SCREEN_CENTER - camera.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()


def add_area_light(
    scene: bpy.types.Scene,
    name: str,
    location: Iterable[float],
    target: Iterable[float],
    energy: float,
    size: float,
    color: str,
    casts_shadow: bool = True,
) -> bpy.types.Object:
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = srgb_hex_to_linear(color)[:3]
    data.use_shadow = casts_shadow
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = tuple(location)
    obj.rotation_euler = (Vector(tuple(target)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def add_lights(scene: bpy.types.Scene) -> bpy.types.Object:
    add_area_light(scene, "HomeOffice_Warm_Key", (-2.0, -1.6, 2.55), (0.0, 0.1, 1.0), 260.0, 2.2, "#FFD7AB")
    add_area_light(scene, "HomeOffice_Daylight_Window_Fill", (2.0, 2.5, 2.15), (0.2, 0.0, 1.0), 180.0, 1.6, "#B9DCE0", False)
    add_area_light(scene, "HomeOffice_Soft_Fill", (1.8, -0.8, 1.85), (0.0, 0.1, 1.0), 110.0, 2.0, "#E7D7C0", False)
    return add_area_light(scene, "Screen_Glow", (0.0, -0.45, SCREEN_CENTER_Z_WORLD), (0.0, -0.05, SCREEN_CENTER_Z_WORLD), SCREEN_GLOW_ENERGY, 0.55, "#62C6DE", False)


def project_1x(scene: bpy.types.Scene, point: Iterable[float]) -> list[float]:
    ndc = world_to_camera_view(scene, scene.camera, Vector(tuple(point)))
    return [
        round(float(ndc.x) * CANVAS_1X[0], 6),
        round((1.0 - float(ndc.y)) * CANVAS_1X[1], 6),
    ]


def screen_world_quad() -> list[Vector]:
    half_width = SCREEN_WIDTH_WORLD / 2.0
    half_height = SCREEN_HEIGHT_WORLD / 2.0
    y = SCREEN_CENTER.y - 0.019
    return [
        Vector((SCREEN_CENTER.x - half_width, y, SCREEN_CENTER.z + half_height)),
        Vector((SCREEN_CENTER.x + half_width, y, SCREEN_CENTER.z + half_height)),
        Vector((SCREEN_CENTER.x + half_width, y, SCREEN_CENTER.z - half_height)),
        Vector((SCREEN_CENTER.x - half_width, y, SCREEN_CENTER.z - half_height)),
    ]


def measured_screen_quad(scene: bpy.types.Scene) -> list[list[float]]:
    return [project_1x(scene, point) for point in screen_world_quad()]


def calibrate_close_distance(scene: bpy.types.Scene, camera: bpy.types.Object) -> float:
    low = 0.2
    high = 30.0
    for _ in range(72):
        middle = (low + high) / 2.0
        point_camera(camera, middle)
        quad = measured_screen_quad(scene)
        width = quad[1][0] - quad[0][0]
        if width > SCREEN_APERTURE_1X["width"]:
            low = middle
        else:
            high = middle
    distance = (low + high) / 2.0
    point_camera(camera, distance)
    return distance


def rect_from_quad(quad: list[list[float]]) -> dict[str, float]:
    xs = [point[0] for point in quad]
    ys = [point[1] for point in quad]
    return {
        "x": round(min(xs), 3),
        "y": round(min(ys), 3),
        "width": round(max(xs) - min(xs), 3),
        "height": round(max(ys) - min(ys), 3),
    }


def safe_area(rect: dict[str, float]) -> dict[str, float]:
    horizontal = rect["width"] * 0.06
    vertical = rect["height"] * 0.08
    return {
        "x": round(rect["x"] + horizontal, 3),
        "y": round(rect["y"] + vertical, 3),
        "width": round(rect["width"] - 2.0 * horizontal, 3),
        "height": round(rect["height"] - 2.0 * vertical, 3),
    }


def bezel_geometry_contract() -> dict[str, Any]:
    half_width = SCREEN_WIDTH_WORLD / 2.0
    half_height = SCREEN_HEIGHT_WORLD / 2.0
    return {
        "construction": "single-continuous-rectangular-ring",
        "objectName": BEZEL_OBJECT_NAME,
        "cornerJoin": "coplanar-continuous",
        "continuousCorners": ["top-left", "top-right", "bottom-right", "bottom-left"],
        "innerBoundsWorld": {
            "left": round(float(SCREEN_CENTER.x - half_width), 9),
            "right": round(float(SCREEN_CENTER.x + half_width), 9),
            "bottom": round(SCREEN_CENTER_Z_WORLD - half_height, 9),
            "top": round(SCREEN_CENTER_Z_WORLD + half_height, 9),
        },
        "railWidthWorld": BEZEL_RAIL_WIDTH_WORLD,
        "depthWorld": BEZEL_DEPTH_WORLD,
        "centerY": BEZEL_CENTER_Y,
    }


def bezel_geometry_is_continuous(bezel: bpy.types.Object, collection: bpy.types.Collection) -> bool:
    contract = bezel_geometry_contract()
    bounds = contract["innerBoundsWorld"]
    width = contract["railWidthWorld"]
    front_y = contract["centerY"] - contract["depthWorld"] / 2.0
    back_y = contract["centerY"] + contract["depthWorld"] / 2.0
    left = bounds["left"]
    right = bounds["right"]
    bottom = bounds["bottom"]
    top = bounds["top"]
    expected_layer = {
        (left - width, front_y, top + width),
        (right + width, front_y, top + width),
        (right + width, front_y, bottom - width),
        (left - width, front_y, bottom - width),
        (left, front_y, top),
        (right, front_y, top),
        (right, front_y, bottom),
        (left, front_y, bottom),
    }
    expected = expected_layer | {(x, back_y, z) for x, _y, z in expected_layer}
    actual = [tuple(float(value) for value in vertex.co) for vertex in bezel.data.vertices]
    expected_vertices = [tuple(float(value) for value in vertex) for vertex in expected]
    vertices_match = len(actual) == len(expected_vertices) and all(
        any(max(abs(left - right) for left, right in zip(actual_vertex, expected_vertex)) <= 1e-6 for actual_vertex in actual)
        for expected_vertex in expected_vertices
    )
    adjacency = {index: set() for index in range(len(bezel.data.vertices))}
    for polygon in bezel.data.polygons:
        indices = list(polygon.vertices)
        for index, neighbor in zip(indices, indices[1:] + indices[:1]):
            adjacency[index].add(neighbor)
            adjacency[neighbor].add(index)
    visited: set[int] = set()
    pending = [0] if adjacency else []
    while pending:
        index = pending.pop()
        if index in visited:
            continue
        visited.add(index)
        pending.extend(adjacency[index] - visited)

    rail_objects = [
        obj for obj in collection.objects
        if obj.name.startswith("Bezel_") and obj.name.endswith("_Rail")
    ]
    return (
        bezel.name == BEZEL_OBJECT_NAME
        and bezel.type == "MESH"
        and rail_objects == [bezel]
        and len(bezel.data.vertices) == 16
        and len(bezel.data.polygons) == 16
        and all(len(polygon.vertices) == 4 for polygon in bezel.data.polygons)
        and len(visited) == 16
        and vertices_match
        and len(bezel.modifiers) == 0
    )


def object_world_bounds(obj: bpy.types.Object) -> dict[str, float]:
    coordinates = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return {
        "minX": min(point.x for point in coordinates),
        "maxX": max(point.x for point in coordinates),
        "minY": min(point.y for point in coordinates),
        "maxY": max(point.y for point in coordinates),
        "minZ": min(point.z for point in coordinates),
        "maxZ": max(point.z for point in coordinates),
    }


def starter_layout_clear_screen_aperture() -> bool:
    chair = bpy.data.objects.get("HomeOffice_Empty_Chair_Back")
    tower = bpy.data.objects.get("HomeOffice_PC_Tower_Chassis")
    rack = bpy.data.objects.get("HomeOffice_Compact_Rack_Chassis")
    if chair is None or tower is None or rack is None:
        return False
    screen_bottom = SCREEN_CENTER.z - SCREEN_HEIGHT_WORLD / 2.0
    screen_left = SCREEN_CENTER.x - SCREEN_WIDTH_WORLD / 2.0
    return (
        object_world_bounds(chair)["maxZ"] < screen_bottom
        and object_world_bounds(tower)["maxZ"] < screen_bottom
        and object_world_bounds(rack)["maxX"] < screen_left
    )


def starter_home_layout_matches_reference() -> bool:
    desk = bpy.data.objects.get("HomeOffice_Desk_Top")
    tower = bpy.data.objects.get("HomeOffice_PC_Tower_Chassis")
    rack = bpy.data.objects.get("HomeOffice_Compact_Rack_Chassis")
    monitor = bpy.data.objects.get("Monitor_Main_Housing")
    chair_seat = bpy.data.objects.get("HomeOffice_Empty_Chair_Seat")
    chair_back = bpy.data.objects.get("HomeOffice_Empty_Chair_Back")
    if desk is None or tower is None or rack is None or monitor is None or chair_seat is None or chair_back is None:
        return False
    desk_bounds = object_world_bounds(desk)
    tower_bounds = object_world_bounds(tower)
    rack_bounds = object_world_bounds(rack)
    monitor_bounds = object_world_bounds(monitor)
    chair_seat_bounds = object_world_bounds(chair_seat)
    chair_back_bounds = object_world_bounds(chair_back)
    rack_gap = desk_bounds["minX"] - rack_bounds["maxX"]
    measured_ratios = {
        "rackWidthToDeskWidth": (
            (rack_bounds["maxX"] - rack_bounds["minX"])
            / (desk_bounds["maxX"] - desk_bounds["minX"])
        ),
        "rackHeightToDesktopTowerHeight": (
            (rack_bounds["maxZ"] - rack_bounds["minZ"])
            / (tower_bounds["maxZ"] - tower_bounds["minZ"])
        ),
        "rackTopToMonitorTop": rack_bounds["maxZ"] / monitor_bounds["maxZ"],
        "monitorWidthToDeskWidth": (
            (monitor_bounds["maxX"] - monitor_bounds["minX"])
            / (desk_bounds["maxX"] - desk_bounds["minX"])
        ),
        "chairSeatTopToDeskTop": chair_seat_bounds["maxZ"] / desk_bounds["maxZ"],
        "chairBackTopToDeskTop": chair_back_bounds["maxZ"] / desk_bounds["maxZ"],
    }
    ratios_inside_contract = all(
        RATIO_CONTRACTS[name][0] <= measured <= RATIO_CONTRACTS[name][1]
        for name, measured in measured_ratios.items()
    )
    return (
        desk.get("continuity_role") == "home-personal-pc-desk"
        and desk.get("fixed_layout_reference") == "o000@(0,0)"
        and tower.get("continuity_role") == "side-desktop-tower"
        and tower_bounds["minX"] >= desk_bounds["minX"]
        and tower_bounds["maxX"] <= desk_bounds["maxX"]
        and rack.get("continuity_role") == "home-compact-rack"
        and rack.get("fixed_layout_reference") == "o000@(0,2)"
        and 0.0 < rack_gap < 0.25
        and rack_bounds["maxX"] < desk_bounds["minX"]
        and ratios_inside_contract
    )


def rack_vertical_structure_matches_height_scale() -> bool:
    for object_name, (base_center_z, base_height) in RACK_VERTICAL_COMPONENT_BASE.items():
        component = bpy.data.objects.get(object_name)
        if component is None:
            return False
        if abs(component.location.z - rack_z(base_center_z)) > 1e-6:
            return False
        if abs(component.dimensions.z - rack_height(base_height)) > 1e-6:
            return False
    chassis = bpy.data.objects.get("HomeOffice_Compact_Rack_Chassis")
    plinth = bpy.data.objects.get("HomeOffice_Compact_Rack_Bottom_Plinth")
    if chassis is None or plinth is None:
        return False
    return (
        abs(object_world_bounds(chassis)["minZ"]) <= 1e-6
        and abs(object_world_bounds(plinth)["minZ"]) <= 1e-6
        and chassis.get("height_scale") == COMPACT_RACK_HEIGHT_SCALE
    )


def projected_object_bounds_1x(scene: bpy.types.Scene, obj: bpy.types.Object) -> dict[str, float]:
    points = [project_1x(scene, obj.matrix_world @ Vector(corner)) for corner in obj.bound_box]
    return {
        "minX": min(point[0] for point in points),
        "maxX": max(point[0] for point in points),
        "minY": min(point[1] for point in points),
        "maxY": max(point[1] for point in points),
    }


def measure_spatial_composition_views(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    close_distance: float,
) -> dict[str, dict[str, Any]]:
    rack = bpy.data.objects["HomeOffice_Compact_Rack_Chassis"]
    desk = bpy.data.objects["HomeOffice_Desk_Top"]
    records: dict[str, dict[str, Any]] = {}
    for view_id in VIEW_ORDER:
        point_camera(camera, close_distance * VIEW_DISTANCE_MULTIPLIERS[view_id])
        rack_bounds = projected_object_bounds_1x(scene, rack)
        desk_bounds = projected_object_bounds_1x(scene, desk)
        rack_center = project_1x(scene, rack.location)
        desk_center = project_1x(scene, desk.location)
        rack_visible = rack_bounds["maxX"] >= 0.0 and rack_bounds["minX"] <= CANVAS_1X[0] and rack_bounds["maxY"] >= 0.0 and rack_bounds["minY"] <= CANVAS_1X[1]
        desk_visible = desk_bounds["maxX"] >= 0.0 and desk_bounds["minX"] <= CANVAS_1X[0] and desk_bounds["maxY"] >= 0.0 and desk_bounds["minY"] <= CANVAS_1X[1]
        records[view_id] = {
            "rackCenterX1x": round(rack_center[0], 3),
            "workstationCenterX1x": round(desk_center[0], 3),
            "rackVisible": rack_visible,
            "workstationVisible": desk_visible,
            "rackIsScreenLeft": rack_center[0] < desk_center[0],
        }
    point_camera(camera, close_distance)
    return records


def png_dimensions(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise RuntimeError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def downsample_rgba(source_path: Path, target_path: Path, factor: int = 2) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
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
                    for channel in range(3):
                        premultiplied[channel] += source_pixels[index + channel] * alpha
            output = (target_y * target_width + target_x) * 4
            target_pixels[output + 3] = alpha_sum / (factor * factor)
            if alpha_sum > 1e-8:
                for channel in range(3):
                    target_pixels[output + channel] = premultiplied[channel] / alpha_sum
    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def output_paths(view_id: str, state: str) -> tuple[Path, Path]:
    if view_id == "monitor-close" and state == "live":
        stem = "monitor-meta-room"
    elif view_id == "monitor-close":
        stem = "monitor-meta-room_black"
    else:
        stem = f"monitor-meta-{view_id}_{state}"
    return PUBLIC_ROOT / f"{stem}_1x.png", PUBLIC_ROOT / f"{stem}_2x.png"


def texture_key(view_id: str, state: str, resolution: str) -> str:
    if view_id == "monitor-close" and state == "live":
        return f"llm.presentation::monitor-meta/room::{PACKAGE_REVISION}::{resolution}"
    return f"llm.presentation::monitor-meta/{view_id}/{state}::{PACKAGE_REVISION}::{resolution}"


def representation(view_id: str, state: str, resolution: str, path: Path) -> dict[str, Any]:
    dimensions = CANVAS_1X if resolution == "1x" else CANVAS_2X
    relative = path.relative_to(REPO_ROOT / "public").as_posix()
    return {
        "state": state,
        "screenSignal": "procedural-static" if state == "live" else "unlit-black",
        "powerIndicator": "cyan-on" if state == "live" else "off",
        "resolution": resolution,
        "pixelScale": 1 if resolution == "1x" else 2,
        "displayScale": 1.0 if resolution == "1x" else 0.5,
        "textureKey": texture_key(view_id, state, resolution),
        "publicUrl": f"/{relative}",
        "sha256": sha256(path),
        "dimensions": list(dimensions),
    }


def set_signal_state(
    screen: bpy.types.Object,
    led: bpy.types.Object,
    glow: bpy.types.Object,
    palette: dict[str, bpy.types.Material],
    state: str,
) -> None:
    screen.data.materials[0] = palette["screen_live"] if state == "live" else palette["screen_black"]
    led.data.materials[0] = palette["cyan"] if state == "live" else palette["cyan_off"]
    glow.data.energy = SCREEN_GLOW_ENERGY if state == "live" else 0.0
    screen["signal_state"] = state
    led["power_state"] = "on" if state == "live" else "off"
    bpy.context.view_layer.update()


def render_pair(scene: bpy.types.Scene, one_x: Path, two_x: Path) -> None:
    scene.render.filepath = str(two_x)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(two_x)
    downsample_rgba(two_x, one_x)


def main() -> None:
    ensure_directories()
    scene = reset_scene()
    palette = material_palette()
    room_collection = make_collection(scene, "Monitor_Meta_Home_Office")
    monitor_collection = make_collection(scene, "Monitor_Meta_Terminal")
    build_home_office(room_collection, palette)
    screen, led, bezel = build_monitor(monitor_collection, palette)
    camera = add_camera(scene)
    glow = add_lights(scene)

    close_distance = calibrate_close_distance(scene, camera)
    close_measured = measured_screen_quad(scene)
    aperture_error = max(
        abs(measured - expected)
        for measured_point, expected_point in zip(close_measured, SCREEN_QUAD_1X)
        for measured, expected in zip(measured_point, expected_point)
    )
    if aperture_error > 0.01:
        raise RuntimeError(f"Close aperture calibration error: {aperture_error:.6f}px")

    if "--preview-wide" in sys.argv:
        PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
        point_camera(camera, close_distance * VIEW_DISTANCE_MULTIPLIERS["room-wide"])
        set_signal_state(screen, led, glow, palette, "live")
        scene.render.resolution_x = CANVAS_1X[0]
        scene.render.resolution_y = CANVAS_1X[1]
        scene.render.filepath = str(PREVIEW_PATH)
        bpy.ops.render.render(write_still=True)
        normalize_rgba_png(PREVIEW_PATH)
        print(json.dumps({
            "status": "preview",
            "preview": str(PREVIEW_PATH),
            "sha256": sha256(PREVIEW_PATH),
            "titleApertureErrorPixels1x": aperture_error,
        }, indent=2))
        return

    manifest: dict[str, Any] = {
        "schemaVersion": "1.0.0",
        "recordType": "monitor-meta-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "first-pass-integrated",
        "authoritySha256": AUTHORITY_SHA256,
        "logicalCanvas1x": list(CANVAS_1X),
        "qualityTiers": {
            "default": "1x",
            "1x": {"dimensions": list(CANVAS_1X), "displayScale": 1.0},
            "2x": {"dimensions": list(CANVAS_2X), "displayScale": 0.5},
        },
        "cameraPath": {
            "type": "perspective-dolly",
            "viewOrder": list(VIEW_ORDER),
            "entryOrder": ["room-wide", "monitor-mid", "monitor-close", "in-game"],
            "endingOrder": ["in-game", "monitor-close", "monitor-mid", "room-wide", "room-wide/black"],
            "sharedLensMm": CAMERA_LENS_MM,
            "sensorWidthMm": CAMERA_SENSOR_WIDTH_MM,
            "targetWorld": [round(float(value), 6) for value in SCREEN_CENTER],
            "axisWorld": [0.0, -1.0, 0.0],
            "interpolation": "screen-normal-dolly",
        },
        "proceduralOverlay": {
            "staticNoiseBaked": False,
            "screenUiBaked": False,
            "liveSignal": "procedural-static",
            "blackSignal": "unlit-black",
            "clipRegion": "screenRect1x",
            "uiRegion": "safeAreaRect1x",
            "recommendedLayers": ["blue-black-signal", "static-noise", "scanlines", "chromatic-drift", "title-ui"],
        },
        "environmentDesign": {
            "setting": "bright-warm-starter-home-office",
            "recognitionPriority": "first-pass-broad-silhouettes",
            "monitorRole": "physical-counterpart-of-founder-workstation",
            "observerCue": "empty-chair-facing-starter-workstation",
            "humanPresence": "absent",
            "readableText": False,
            "requiredCues": list(HOME_OFFICE_REQUIRED_CUES),
            "palette": list(HOME_OFFICE_PALETTE),
            "spatialComposition": {
                "rackSide": "screen-left-of-workstation",
                "relationVisibleInViews": ["monitor-mid", "room-wide"],
                "scaleAuthority": "starter-home-runtime-assets",
                "ratioContracts": RATIO_CONTRACTS,
            },
            "lightingDesign": {
                "mode": "bright-warm-starter-home",
                "windowState": "soft-daylight",
                "exposureEv": ROOM_EXPOSURE_EV,
                "blackScreenRemainsUnlit": True,
            },
            "continuityReference": {
                "facilityId": "home",
                "fixedItems": ["home-personal-pc-desk:o000@(0,0)", "home-compact-rack:o000@(0,2)"],
                "formPackages": ["personal-pc-desk-r02", "compact-rack-c3-b-r01p02"],
                "interpretation": "real-world-counterpart-not-exact-copy",
            },
        },
        "bezelGeometry": bezel_geometry_contract(),
        "views": [],
        "source": {
            "blendFile": str(BLEND_PATH),
            "buildScript": str(SCRIPT_PATH),
            "imageGenerationUsed": False,
        },
    }

    camera_records: dict[str, Any] = {}
    for view_id in VIEW_ORDER:
        distance = close_distance * VIEW_DISTANCE_MULTIPLIERS[view_id]
        point_camera(camera, distance)
        measured_quad = measured_screen_quad(scene)
        if view_id == "monitor-close":
            manifest_quad = SCREEN_QUAD_1X
            screen_rect: dict[str, float] = dict(SCREEN_APERTURE_1X)
        else:
            manifest_quad = [[round(value, 3) for value in point] for point in measured_quad]
            screen_rect = rect_from_quad(manifest_quad)
        led_center = project_1x(scene, LED_CENTER_WORLD)
        led_edge = project_1x(scene, LED_CENTER_WORLD + Vector((LED_RADIUS_WORLD, 0.0, 0.0)))
        led_radius = round(abs(led_edge[0] - led_center[0]), 3)
        view: dict[str, Any] = {
            "viewId": view_id,
            "narrativeRole": {
                "monitor-close": "title-and-screen-threshold",
                "monitor-mid": "entry-ending-transition-bridge",
                "room-wide": "bright-starter-home-workstation-reveal",
            }[view_id],
            "camera": {
                "location": [round(float(value), 6) for value in camera.location],
                "target": [round(float(value), 6) for value in SCREEN_CENTER],
                "lensMm": CAMERA_LENS_MM,
                "distanceFromScreen": round(distance, 6),
            },
            "screenQuad1x": manifest_quad,
            "screenRect1x": screen_rect,
            "screenCenter1x": [
                round(screen_rect["x"] + screen_rect["width"] / 2.0, 3),
                round(screen_rect["y"] + screen_rect["height"] / 2.0, 3),
            ],
            "safeAreaRect1x": safe_area(screen_rect),
            "powerLed1x": {
                "center": [round(value, 3) for value in led_center],
                "radius": max(0.5, led_radius),
            },
            "representations": [],
        }
        for state in SIGNAL_STATES:
            set_signal_state(screen, led, glow, palette, state)
            one_x, two_x = output_paths(view_id, state)
            render_pair(scene, one_x, two_x)
            view["representations"].extend([
                representation(view_id, state, "1x", one_x),
                representation(view_id, state, "2x", two_x),
            ])
        manifest["views"].append(view)
        camera_records[view_id] = {
            "distance": round(distance, 6),
            "screenQuadMeasured1x": [[round(value, 6) for value in point] for point in measured_quad],
            "screenRectManifest1x": screen_rect,
        }

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    set_signal_state(screen, led, glow, palette, "live")
    point_camera(camera, close_distance)
    camera["view_distances"] = [
        close_distance * VIEW_DISTANCE_MULTIPLIERS[view_id]
        for view_id in VIEW_ORDER
    ]
    screen["screen_quad_1x"] = [value for point in SCREEN_QUAD_1X for value in point]
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)

    representations = [
        representation
        for view in manifest["views"]
        for representation in view["representations"]
    ]
    images = []
    for record in representations:
        path = REPO_ROOT / "public" / record["publicUrl"].lstrip("/")
        width, height, color_type = png_dimensions(path)
        images.append({
            "publicUrl": record["publicUrl"],
            "exists": path.exists(),
            "rgba": color_type == 6,
            "dimensions": [width, height],
            "expectedDimensions": record["dimensions"],
            "dimensionsMatch": [width, height] == record["dimensions"],
            "sha256": sha256(path),
            "manifestSha256Match": sha256(path) == record["sha256"],
        })

    view_distances = [
        next(view for view in manifest["views"] if view["viewId"] == view_id)["camera"]["distanceFromScreen"]
        for view_id in VIEW_ORDER
    ]
    spatial_composition_views = measure_spatial_composition_views(scene, camera, close_distance)
    relation_visible_in = manifest["environmentDesign"]["spatialComposition"]["relationVisibleInViews"]
    checks = {
        "allRepresentationPathsExist": all(record["exists"] for record in images),
        "allPngRgba": all(record["rgba"] for record in images),
        "allDimensionsMatch": all(record["dimensionsMatch"] for record in images),
        "allHashesMatchManifest": all(record["manifestSha256Match"] for record in images),
        "threeCameraStops": [view["viewId"] for view in manifest["views"]] == list(VIEW_ORDER),
        "liveBlackPairsAtEveryStop": all(
            {(record["state"], record["resolution"]) for record in view["representations"]}
            == {(state, resolution) for state in SIGNAL_STATES for resolution in ("1x", "2x")}
            for view in manifest["views"]
        ),
        "oneXTwoXContract": len(representations) == 12 and all(
            record["displayScale"] == (1.0 if record["resolution"] == "1x" else 0.5)
            for record in representations
        ),
        "titleRuntimePathAndKeyLocked": any(
            record["publicUrl"] == "/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png"
            and record["textureKey"] == "llm.presentation::monitor-meta/room::monitor-meta-r01::1x"
            for record in representations
        ) and any(
            record["publicUrl"] == "/assets/runtime/monitor-meta/r01/monitor-meta-room_2x.png"
            and record["textureKey"] == "llm.presentation::monitor-meta/room::monitor-meta-r01::2x"
            for record in representations
        ),
        "titleApertureExact": aperture_error <= 0.01
        and manifest["views"][0]["screenRect1x"] == SCREEN_APERTURE_1X
        and manifest["views"][0]["screenQuad1x"] == SCREEN_QUAD_1X,
        "screenCentersStable": all(view["screenCenter1x"] == [640.0, 360.0] for view in manifest["views"]),
        "safeAreasInsideScreens": all(
            view["safeAreaRect1x"]["x"] >= view["screenRect1x"]["x"]
            and view["safeAreaRect1x"]["y"] >= view["screenRect1x"]["y"]
            and view["safeAreaRect1x"]["x"] + view["safeAreaRect1x"]["width"]
            <= view["screenRect1x"]["x"] + view["screenRect1x"]["width"] + 0.001
            and view["safeAreaRect1x"]["y"] + view["safeAreaRect1x"]["height"]
            <= view["screenRect1x"]["y"] + view["screenRect1x"]["height"] + 0.001
            for view in manifest["views"]
        ),
        "singleLensNormalDolly": all(
            view["camera"]["lensMm"] == CAMERA_LENS_MM
            and abs(view["camera"]["location"][0] - SCREEN_CENTER.x) <= 1e-6
            and abs(view["camera"]["location"][2] - SCREEN_CENTER.z) <= 1e-6
            for view in manifest["views"]
        ),
        "strictCloseMidWideDistances": view_distances[0] < view_distances[1] < view_distances[2],
        "proceduralUiAndStaticNotBaked": manifest["proceduralOverlay"]["screenUiBaked"] is False
        and manifest["proceduralOverlay"]["staticNoiseBaked"] is False,
        "blackAndLiveBytesDiffer": all(
            next(record["sha256"] for record in view["representations"] if record["state"] == "live" and record["resolution"] == "1x")
            != next(record["sha256"] for record in view["representations"] if record["state"] == "black" and record["resolution"] == "1x")
            for view in manifest["views"]
        ),
        "singleContinuousBezelRail": bezel_geometry_is_continuous(bezel, monitor_collection),
        "homeOfficeCueObjectsPresent": all(
            bpy.data.objects.get(object_name) is not None
            for object_names in HOME_OFFICE_CUE_OBJECTS.values()
            for object_name in object_names
        ),
        "homeOfficeSemanticContract": manifest["environmentDesign"] == {
            "setting": "bright-warm-starter-home-office",
            "recognitionPriority": "first-pass-broad-silhouettes",
            "monitorRole": "physical-counterpart-of-founder-workstation",
            "observerCue": "empty-chair-facing-starter-workstation",
            "humanPresence": "absent",
            "readableText": False,
            "requiredCues": list(HOME_OFFICE_REQUIRED_CUES),
            "palette": list(HOME_OFFICE_PALETTE),
            "spatialComposition": {
                "rackSide": "screen-left-of-workstation",
                "relationVisibleInViews": ["monitor-mid", "room-wide"],
                "scaleAuthority": "starter-home-runtime-assets",
                "ratioContracts": RATIO_CONTRACTS,
            },
            "lightingDesign": {
                "mode": "bright-warm-starter-home",
                "windowState": "soft-daylight",
                "exposureEv": ROOM_EXPOSURE_EV,
                "blackScreenRemainsUnlit": True,
            },
            "continuityReference": {
                "facilityId": "home",
                "fixedItems": ["home-personal-pc-desk:o000@(0,0)", "home-compact-rack:o000@(0,2)"],
                "formPackages": ["personal-pc-desk-r02", "compact-rack-c3-b-r01p02"],
                "interpretation": "real-world-counterpart-not-exact-copy",
            },
        }
        and next(view for view in manifest["views"] if view["viewId"] == "room-wide")["narrativeRole"] == "bright-starter-home-workstation-reveal",
        "rackScreenLeftInEveryVisibleAuthoredView": all(
            spatial_composition_views[view_id]["rackVisible"]
            and spatial_composition_views[view_id]["workstationVisible"]
            and spatial_composition_views[view_id]["rackIsScreenLeft"]
            for view_id in relation_visible_in
        ),
        "starterLayoutClearScreenAperture": starter_layout_clear_screen_aperture(),
        "starterHomeLayoutMatchesReference": starter_home_layout_matches_reference(),
        "rackVerticalStructureScaledExactly": rack_vertical_structure_matches_height_scale(),
        "noReadableTextOrVisiblePerson": not any(obj.type == "FONT" for obj in bpy.data.objects)
        and not any("person" in obj.name.casefold() or "human" in obj.name.casefold() for obj in bpy.data.objects),
        "sourceBlendPreserved": BLEND_PATH.exists(),
        "canonicalAuthorityRecorded": manifest["authoritySha256"] == AUTHORITY_SHA256,
        "imageGenerationNotUsed": manifest["source"]["imageGenerationUsed"] is False,
    }
    validation = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": "pass" if all(checks.values()) else "fail",
        "blenderVersion": bpy.app.version_string,
        "checks": checks,
        "summary": {
            "passed": sum(1 for value in checks.values() if value),
            "failed": sum(1 for value in checks.values() if not value),
            "total": len(checks),
        },
        "titleApertureCalibration": {
            "expectedScreenQuad1x": SCREEN_QUAD_1X,
            "measuredScreenQuad1x": [[round(value, 6) for value in point] for point in close_measured],
            "maxErrorPixels1x": round(aperture_error, 9),
            "calibratedCloseDistance": round(close_distance, 9),
        },
        "cameraViews": camera_records,
        "spatialCompositionViews": spatial_composition_views,
        "bezelGeometry": {
            **bezel_geometry_contract(),
            "vertexCount": len(bezel.data.vertices),
            "quadCount": len(bezel.data.polygons),
        },
        "environmentDesign": {
            **manifest["environmentDesign"],
            "cueObjects": HOME_OFFICE_CUE_OBJECTS,
        },
        "images": images,
        "source": {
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

    existing_log = CHECKPOINT_LOG_PATH.read_text(encoding="utf-8") if CHECKPOINT_LOG_PATH.exists() else "# Monitor Meta R01 checkpoint log\n"
    completed_log = existing_log.replace(
        "## Pending checkpoints\n\n- CP-03: deterministic Blender scene and render batch.\n- CP-04: independent verification, visual inspection, exact SHA evidence, and runtime handoff contract.\n",
        f"""## CP-03 — Deterministic Blender scene and render batch

- Built one retro-future monitor as the physical counterpart of the bright starter `home` workstation, with the adjacent compact rack screen-left and an empty human-scale chair; no person or readable text is present.
- Rendered three fixed camera stops and both `live` / `black` material states at native 2x, then generated deterministic premultiplied-alpha box-downsampled 1x derivatives.
- Calibrated the actual screen plane projection to the title aperture with maximum 1x error `{aperture_error:.9f}px`.
- Preserved one 50 mm camera, one target, and screen-normal distances `{view_distances}`.

## CP-04 — Runtime package and build-time verification

- Manifest: `{MANIFEST_PATH}`
- Technical validation: `{VALIDATION_PATH}`
- Source blend: `{BLEND_PATH}`
- Manifest SHA-256: `{sha256(MANIFEST_PATH)}`
- Blend SHA-256: `{sha256(BLEND_PATH)}`
- Build-time result: `{validation['status']}` ({validation['summary']['passed']}/{validation['summary']['total']} checks).

## Pending checkpoint

- CP-05: independent verifier and rendered-frame visual inspection.
""",
    )
    CHECKPOINT_LOG_PATH.write_text(completed_log, encoding="utf-8")

    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "blendSha256": sha256(BLEND_PATH),
        "representations": len(representations),
        "titleApertureErrorPixels1x": aperture_error,
    }, indent=2))


if __name__ == "__main__":
    main()
