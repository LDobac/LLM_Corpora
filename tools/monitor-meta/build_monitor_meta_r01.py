"""Build the deterministic Blender 5.1 monitor-meta R01 runtime package.

The package supplies a single retro-future monitor in a dark observation room,
three camera stops on one perspective dolly, and live/black signal variants.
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

CANVAS_1X = (1280, 720)
CANVAS_2X = (2560, 1440)
CAMERA_LENS_MM = 50.0
CAMERA_SENSOR_WIDTH_MM = 36.0
SCREEN_CENTER = Vector((0.0, -0.43, 2.72))
SCREEN_WIDTH_WORLD = 3.2
SCREEN_HEIGHT_WORLD = SCREEN_WIDTH_WORLD * 506.0 / 900.0
SCREEN_APERTURE_1X = {"x": 190, "y": 107, "width": 900, "height": 506}
SCREEN_QUAD_1X = [[190, 107], [1090, 107], [1090, 613], [190, 613]]
LED_CENTER_WORLD = Vector((1.54, -0.455, 1.615))
LED_RADIUS_WORLD = 0.042
VIEW_DISTANCE_MULTIPLIERS = {
    "monitor-close": 1.0,
    "monitor-mid": 1.55,
    "room-wide": 2.55,
}
VIEW_ORDER = ("monitor-close", "monitor-mid", "room-wide")
SIGNAL_STATES = ("live", "black")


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
    scene.view_settings.exposure = -0.35
    scene.view_settings.gamma = 1.0
    scene.display_settings.display_device = "sRGB"
    scene["asset_id"] = "presentation/monitor-meta/room"
    scene["package_revision"] = PACKAGE_REVISION
    scene["status"] = "first-pass-integrated"
    scene["common_material_authority_sha256"] = AUTHORITY_SHA256
    scene["imagegen_used"] = False
    scene["screen_ui_baked"] = False
    scene["static_noise_baked"] = False
    scene["logical_canvas_1x"] = CANVAS_1X
    scene["title_screen_aperture_1x"] = tuple(SCREEN_APERTURE_1X.values())

    world = bpy.data.worlds.new("Monitor_Meta_R01_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear("#03060A")
    background.inputs["Strength"].default_value = 0.055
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
        "room": make_material("R02C01_Room_Graphite", "#080D13", 0.9),
        "room_panel": make_material("R02C01_Room_Steel_Blue", "#15232F", 0.82),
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


def build_room(collection: bpy.types.Collection, palette: dict[str, bpy.types.Material]) -> None:
    add_box(collection, "Room_Floor", (0.0, -5.5, -0.11), (16.0, 27.0, 0.22), palette["room"], 0.0)
    add_box(collection, "Room_Back_Wall", (0.0, 6.0, 3.0), (16.0, 0.24, 6.0), palette["room"], 0.0)
    add_box(collection, "Room_Left_Wall", (-7.9, -5.5, 3.0), (0.24, 27.0, 6.0), palette["room"], 0.0)
    add_box(collection, "Room_Right_Wall", (7.9, -5.5, 3.0), (0.24, 27.0, 6.0), palette["room"], 0.0)
    add_box(collection, "Room_Ceiling", (0.0, -5.5, 6.05), (16.0, 27.0, 0.18), palette["room"], 0.0)

    for index, x in enumerate((-6.4, -4.8, -3.2, 3.2, 4.8, 6.4)):
        add_box(
            collection,
            f"Back_Wall_Rib_{index:02d}",
            (x, 5.84, 3.0),
            (0.08, 0.08, 5.6),
            palette["room_panel"],
            0.01,
        )
    add_box(collection, "Back_Center_Panel", (0.0, 5.82, 3.15), (5.5, 0.08, 4.7), palette["room_panel"], 0.03)
    add_box(collection, "Back_Center_Seam", (0.0, 5.75, 3.15), (0.025, 0.03, 4.35), palette["blue"], 0.004)
    for index, x in enumerate((-5.9, -2.0, 2.0, 5.9)):
        add_box(
            collection,
            f"Ceiling_Light_Housing_{index:02d}",
            (x, 0.4, 5.88),
            (1.5, 0.42, 0.08),
            palette["steel"],
            0.018,
        )
        add_box(
            collection,
            f"Ceiling_Light_Diffuser_{index:02d}",
            (x, 0.38, 5.82),
            (1.16, 0.28, 0.035),
            palette["aluminum"],
            0.01,
        )
    # Subtle floor guide lines converge toward the isolated terminal.
    for index, x in enumerate((-4.8, -2.4, 0.0, 2.4, 4.8)):
        add_box(
            collection,
            f"Floor_Guide_{index:02d}",
            (x, -4.2, 0.015),
            (0.025, 18.0, 0.018),
            palette["room_panel"],
            0.0,
        )


def build_monitor(
    collection: bpy.types.Collection,
    palette: dict[str, bpy.types.Material],
) -> tuple[bpy.types.Object, bpy.types.Object]:
    # Shallow console support: enough structure to ground the unit without
    # introducing another furniture focal point.
    add_box(collection, "Console_Slab", (0.0, 0.08, 0.94), (4.55, 1.55, 0.16), palette["steel"], 0.06)
    add_box(collection, "Console_Front_Infill", (0.0, -0.665, 0.84), (3.8, 0.08, 0.34), palette["graphite"], 0.035)
    for index, x in enumerate((-1.9, 1.9)):
        add_box(collection, f"Console_Leg_{index}", (x, 0.32, 0.45), (0.18, 0.86, 0.9), palette["graphite"], 0.035)
        add_box(collection, f"Console_Foot_{index}", (x, 0.0, 0.08), (0.65, 1.25, 0.13), palette["steel"], 0.045)

    add_box(collection, "Monitor_Base", (0.0, 0.03, 1.10), (2.1, 1.0, 0.18), palette["graphite"], 0.07)
    add_box(collection, "Monitor_Base_Trim", (0.0, -0.47, 1.11), (1.45, 0.035, 0.07), palette["blue"], 0.012)
    add_box(collection, "Monitor_Neck", (0.0, 0.14, 1.43), (0.62, 0.46, 0.72), palette["steel"], 0.08)
    add_box(collection, "Monitor_Neck_Infill", (0.0, -0.10, 1.46), (0.35, 0.035, 0.46), palette["blue"], 0.012)

    add_box(collection, "Monitor_Main_Housing", (0.0, 0.0, 2.72), (3.86, 0.82, 2.54), palette["graphite"], 0.12)
    add_box(collection, "Monitor_Rear_Chassis", (0.0, 0.34, 2.72), (3.45, 0.58, 2.18), palette["steel"], 0.085)
    screen = add_box(
        collection,
        "Monitor_Screen_Aperture",
        SCREEN_CENTER,
        (SCREEN_WIDTH_WORLD, 0.035, SCREEN_HEIGHT_WORLD),
        palette["screen_live"],
        0.018,
    )
    screen["runtime_role"] = "procedural-overlay-aperture"
    screen["screen_ui_baked"] = False
    screen["static_noise_baked"] = False

    # Bezel details stay outside the measured aperture.
    top_z = SCREEN_CENTER.z + SCREEN_HEIGHT_WORLD / 2.0
    bottom_z = SCREEN_CENTER.z - SCREEN_HEIGHT_WORLD / 2.0
    add_box(collection, "Bezel_Top_Rail", (0.0, -0.458, top_z + 0.11), (3.34, 0.035, 0.14), palette["aluminum"], 0.018)
    add_box(collection, "Bezel_Bottom_Rail", (0.0, -0.458, bottom_z - 0.16), (3.34, 0.035, 0.22), palette["blue"], 0.025)
    for side, x in (("L", -1.69), ("R", 1.69)):
        add_box(collection, f"Bezel_{side}_Rail", (x, -0.458, 2.72), (0.12, 0.035, 1.94), palette["aluminum"], 0.018)
    for index in range(5):
        add_box(
            collection,
            f"Lower_Vent_{index:02d}",
            (-0.72 + index * 0.18, -0.481, bottom_z - 0.17),
            (0.09, 0.025, 0.055),
            palette["graphite"],
            0.006,
        )
    add_box(collection, "Model_Badge_Blank", (-1.28, -0.482, bottom_z - 0.17), (0.42, 0.025, 0.055), palette["aluminum"], 0.008)

    led = add_cylinder(
        collection,
        "Power_LED",
        LED_CENTER_WORLD,
        LED_RADIUS_WORLD,
        0.025,
        palette["cyan"],
    )
    led["runtime_role"] = "power-indicator"
    return screen, led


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
) -> bpy.types.Object:
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = srgb_hex_to_linear(color)[:3]
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = tuple(location)
    obj.rotation_euler = (Vector(tuple(target)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def add_lights(scene: bpy.types.Scene) -> bpy.types.Object:
    add_area_light(scene, "Room_Key", (-4.5, -3.0, 5.4), (0.0, 0.0, 2.0), 620.0, 5.0, "#C7D8EA")
    add_area_light(scene, "Room_Fill", (4.2, -0.5, 3.7), (0.0, 0.0, 2.2), 260.0, 4.0, "#799AB3")
    add_area_light(scene, "Room_Back_Rim", (0.0, 5.0, 4.9), (0.0, 0.0, 2.4), 480.0, 3.5, "#5F89A7")
    return add_area_light(scene, "Screen_Glow", (0.0, -1.2, 2.72), (0.0, 0.1, 2.72), 115.0, 3.0, "#62C6DE")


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
    low = 1.0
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
    glow.data.energy = 115.0 if state == "live" else 0.0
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
    room_collection = make_collection(scene, "Monitor_Meta_Room")
    monitor_collection = make_collection(scene, "Monitor_Meta_Terminal")
    build_room(room_collection, palette)
    screen, led = build_monitor(monitor_collection, palette)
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
                "room-wide": "dark-observation-room-reveal",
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

- Built one isolated retro-future monitor and shallow console in a dark architectural observation room with no additional furniture or characters.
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
