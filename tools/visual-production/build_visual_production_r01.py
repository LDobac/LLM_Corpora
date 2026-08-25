"""Build the deterministic Blender 5.1 visual-production R01 runtime package.

The package is a non-persistent visual projection.  It preserves the accepted
64x32 isometric basis, the Character C structure, and the canonical R02C01
common-look material/light family.  ImageGen is intentionally not involved.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import sys
import time
from array import array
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
SERVER_FACEPLATE_CANVAS_1X = (128, 64)

SERVERS: tuple[dict[str, Any], ...] = (
    {"visualKey": "efficient-server", "family": "efficient", "grade": 1},
    {"visualKey": "basic-server", "family": "balanced", "grade": 1},
    {"visualKey": "compute-server", "family": "compute", "grade": 1},
    {"visualKey": "efficient-server-v2", "family": "efficient", "grade": 2},
    {"visualKey": "efficient-server-v3", "family": "efficient", "grade": 3},
    {"visualKey": "balanced-server-v2", "family": "balanced", "grade": 2},
    {"visualKey": "balanced-server-v3", "family": "balanced", "grade": 3},
    {"visualKey": "compute-server-v2", "family": "compute", "grade": 2},
    {"visualKey": "compute-server-v3", "family": "compute", "grade": 3},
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
        "concrete": make_material("R02C01_Concrete_Resin", "#69757D", 0.88, 0.18),
        "glass": make_material("R02C01_Frosted_Glass", "#2E4858", 0.68, 0.20),
        "cyan": make_material("R01_Status_Cyan", "#62D5E8", 0.46, 0.24, 0.0, 2.2),
        "cyan_dim": make_material("R01_Status_Cyan_Dim", "#2D8795", 0.58, 0.22, 0.0, 0.9),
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


def server_faceplate_asset_paths(visual_key: str, orientation: str) -> tuple[Path, Path]:
    orientation_segment = "" if orientation == "o000" else f"_{orientation}"
    return asset_paths("server", f"{visual_key}_faceplate{orientation_segment}")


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


def build_server_faceplate(
    scene: bpy.types.Scene,
    definition: dict[str, Any],
    palette: dict[str, bpy.types.Material],
) -> bpy.types.Collection:
    """Build a shallow, perforated server front with transparent open regions."""

    visual_key = definition["visualKey"]
    family = definition["family"]
    grade = definition["grade"]
    collection = make_collection(scene, f"SERVER_FACEPLATE_{visual_key.upper().replace('-', '_')}")
    root = bpy.data.objects.new(f"ServerFaceplate_{visual_key}_Root", None)
    collection.objects.link(root)
    root["visual_key"] = visual_key
    root["stable_asset_id"] = f"server/{visual_key}/rack-faceplate"
    root["rack_layer_role"] = "server-faceplate"
    root["orientation"] = "o000"
    root.scale.x = -1.0

    front_y = 0.055
    full_width = 1.82
    full_height = 0.34
    rail_depth = 0.11
    face_material = palette["blue"] if family == "efficient" else palette["steel"]

    # Thin perimeter rails and ears imply a physical 1U chassis without a
    # canvas-filling opaque plate.
    for rail_name, z in (("Top", full_height - 0.035), ("Bottom", 0.035)):
        add_box(
            collection,
            f"{visual_key}_Faceplate{rail_name}Rail",
            (0.0, front_y, z),
            (full_width - 0.20, rail_depth, 0.052),
            palette["aluminum"],
            0.006,
            root,
        )
    for side, x in (("Left", -full_width / 2.0 + 0.055), ("Right", full_width / 2.0 - 0.055)):
        add_box(
            collection,
            f"{visual_key}_Faceplate{side}Ear",
            (x, front_y, full_height / 2.0),
            (0.11, rail_depth + 0.025, full_height - 0.025),
            face_material,
            0.008,
            root,
        )
        for fastener_index, z in enumerate((0.09, full_height - 0.09)):
            add_box(
                collection,
                f"{visual_key}_{side}Fastener_{fastener_index}",
                (x, front_y + 0.075, z),
                (0.026, 0.014, 0.026),
                palette["cyan_dim"],
                0.003,
                root,
            )

    control_on_left = family != "compute"
    control_x = -0.69 if control_on_left else 0.69
    add_box(
        collection,
        f"{visual_key}_ControlIsland",
        (control_x, front_y + 0.016, full_height / 2.0),
        (0.22 + grade * 0.025, rail_depth, 0.20),
        palette["graphite"],
        0.007,
        root,
    )
    led_count = grade + (2 if family == "compute" else 1)
    for led_index in range(led_count):
        add_box(
            collection,
            f"{visual_key}_FaceplateLED_{led_index}",
            (control_x - 0.070 + led_index * 0.050, front_y + 0.084, 0.22),
            (0.024, 0.012, 0.024),
            palette["cyan"] if led_index == 0 else palette["cyan_dim"],
            0.003,
            root,
        )

    # Vent blades are individually modelled so the faceplate retains alpha
    # between them; family and grade alter density without changing the schema.
    vent_min_x = -0.53 if control_on_left else -0.78
    vent_max_x = 0.78 if control_on_left else 0.53
    vent_columns = {"efficient": 7, "balanced": 9, "compute": 11}[family] + grade
    vent_rows = 2 + (1 if grade >= 3 else 0)
    vent_step_x = (vent_max_x - vent_min_x) / vent_columns
    for row in range(vent_rows):
        z = 0.105 + row * (0.13 / max(1, vent_rows - 1))
        for column in range(vent_columns):
            x = vent_min_x + (column + 0.5) * vent_step_x
            add_box(
                collection,
                f"{visual_key}_FaceplateVent_{row}_{column}",
                (x, front_y + 0.055, z),
                (max(0.026, vent_step_x * 0.52), 0.018, 0.038),
                palette["blue"] if (column + row + grade) % 5 == 0 else palette["steel"],
                0.003,
                root,
            )

    handle_x = 0.61 if control_on_left else -0.61
    for z in (0.105, 0.235):
        add_box(
            collection,
            f"{visual_key}_Handle_{z}",
            (handle_x, front_y + 0.070, z),
            (0.17, 0.024, 0.035),
            palette["aluminum"],
            0.004,
            root,
        )
    return collection


def configure_server_faceplate_orientation(
    collection: bpy.types.Collection,
    orientation: str,
) -> None:
    root = next(obj for obj in collection.objects if obj.name.startswith("ServerFaceplate_") and obj.name.endswith("_Root"))
    if orientation == "o000":
        source_rotation_degrees = 90.0
    elif orientation == "o090":
        source_rotation_degrees = 180.0
    else:
        raise ValueError(f"Unsupported server faceplate orientation: {orientation}")
    root.location = (0.0, 0.0, 0.0)
    root.rotation_euler[2] = math.radians(source_rotation_degrees)
    root["orientation"] = orientation
    bpy.context.view_layer.update()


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
    server_faceplate_collections: dict[str, bpy.types.Collection] = {}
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
        faceplate_collection = build_server_faceplate(scene, definition, palette)
        server_faceplate_collections[definition["visualKey"]] = faceplate_collection
        render_collections.append(faceplate_collection)
    character_collection, character_mesh, character_rig = build_character(scene, palette)
    character_actions = create_character_actions(character_rig)
    render_collections.append(character_collection)
    bpy.context.view_layer.update()

    manifest: dict[str, Any] = {
        "schemaVersion": "1.0.0",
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

    for definition in SERVERS:
        visual_key = definition["visualKey"]
        one_x, two_x = asset_paths("server", visual_key)
        render_pair(scene, server_collections[visual_key], render_collections, (128, 64), (0.0, 0.0, 0.22), one_x, two_x)
        stable_id = f"server/{visual_key}"
        rack_faceplates: list[dict[str, Any]] = []
        faceplate_stable_id = f"server/{visual_key}/rack-faceplate"
        for orientation in PLACEABLE_ORIENTATIONS:
            configure_server_faceplate_orientation(server_faceplate_collections[visual_key], orientation)
            faceplate_one_x, faceplate_two_x = server_faceplate_asset_paths(visual_key, orientation)
            render_pair(
                scene,
                server_faceplate_collections[visual_key],
                render_collections,
                SERVER_FACEPLATE_CANVAS_1X,
                (0.0, 0.0, 0.17),
                faceplate_one_x,
                faceplate_two_x,
            )
            rack_faceplates.append({
                "orientation": orientation,
                "representations": [
                    representation(
                        faceplate_stable_id,
                        "1x",
                        faceplate_one_x,
                        SERVER_FACEPLATE_CANVAS_1X,
                        orientation,
                    ),
                    representation(
                        faceplate_stable_id,
                        "2x",
                        faceplate_two_x,
                        (SERVER_FACEPLATE_CANVAS_1X[0] * 2, SERVER_FACEPLATE_CANVAS_1X[1] * 2),
                        orientation,
                    ),
                ],
            })
        configure_server_faceplate_orientation(server_faceplate_collections[visual_key], "o000")
        manifest["serverAssets"].append({
            "visualKey": visual_key,
            "stableAssetId": stable_id,
            "representations": [
                representation(stable_id, "1x", one_x, (128, 64)),
                representation(stable_id, "2x", two_x, (256, 128)),
            ],
            "rackFaceplates": rack_faceplates,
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
        for faceplate in asset["rackFaceplates"]
        for representation in faceplate["representations"]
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
    server_faceplate_urls = {
        representation["publicUrl"]
        for server in manifest["serverAssets"]
        for faceplate in server["rackFaceplates"]
        for representation in faceplate["representations"]
    }
    alpha_by_url = {item["publicUrl"]: item["alpha"] for item in image_records}
    checks = {
        "allRepresentationPathsExist": all(item["exists"] for item in image_records),
        "allPngRgba": all(item["rgba"] for item in image_records),
        "allDimensionsMatch": all(item["dimensionsMatch"] for item in image_records),
        "allHashesMatchManifest": all(item["manifestSha256Match"] for item in image_records),
        "allAlphaCornersTransparent": all(item["alpha"]["transparentCorners"] for item in image_records),
        "allOneXTwoXPairsPresent": len(representation_records) == 94,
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
        "serverRackFaceplatesComplete": (
            len(manifest["serverAssets"]) == len(SERVERS)
            and all(
                [faceplate["orientation"] for faceplate in entry["rackFaceplates"]] == ["o000", "o090"]
                and all(
                    [record["resolution"] for record in faceplate["representations"]] == ["1x", "2x"]
                    and [record["dimensions"] for record in faceplate["representations"]] == [[128, 64], [256, 128]]
                    for faceplate in entry["rackFaceplates"]
                )
                for entry in manifest["serverAssets"]
            )
        ),
        "serverRackFaceplatesHaveTransparentCorners": (
            len(server_faceplate_urls) == 36
            and all(alpha_by_url[url]["transparentCorners"] for url in server_faceplate_urls)
        ),
        "serverRackFaceplatesRemainPerforated": all(
            alpha_by_url[url]["nonTransparentPixels"]
                < image_dimensions(REPO_ROOT / "public" / url.lstrip("/"))[0]
                * image_dimensions(REPO_ROOT / "public" / url.lstrip("/"))[1]
                * 0.35
            for url in server_faceplate_urls
        ),
        "noCommonRackBackplateConcept": (
            "backplate" not in json.dumps(manifest, sort_keys=True).lower()
            and all(
                [round(bay["width"]), round(bay["height"])] != [34, 72]
                for entry in rack_entries
                for orientation in entry["orientations"]
                for bay in orientation["mountBays1x"]
            )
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
- Nine server UI thumbnails plus direction-specific shallow rack faceplates built from one graphite/steel-blue chassis language; grade is expressed through vent, control, handle, and status-light density.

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
- All nine server visual keys provide perforated shallow 3D-authored `rackFaceplates` for `o000` and `o090` at 1x/2x while retaining their original UI-thumbnail representations.
- Runtime composition is explicitly `empty rack body → installed server faceplates → foreground frame/rails`; no common 34×72 backplate asset or metadata field exists.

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
    main()
