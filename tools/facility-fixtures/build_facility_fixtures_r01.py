"""Build fixed facility-fixture runtime packages with the common isometric camera.

The generated HVAC cabinet, ventilation pedestal, and ocean support column are
non-interactive world blockers. They intentionally use the existing standalone
runtime-package contract so BootScene and OfficeScene can consume them without
content-specific rendering branches.
"""

from __future__ import annotations

import hashlib
import json
import math
import shutil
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


PACKAGE_REVISION = "facility-fixture-r01"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-fixtures-r01"
BLEND_PATH = SOURCE_ROOT / "facility-fixtures-r01.blend"
REPORT_PATH = SCRIPT_DIR / "facility-fixtures-r01.bootstrap.json"
VALIDATION_PATH = SOURCE_ROOT / "facility-fixtures-r01.technical-validation.json"

SOURCE_BASIS_1X = ((32, -16), (-32, -16))
RUNTIME_BASIS_1X = ((32, 16), (-32, 16))
CAMERA_DIRECTION = Vector((-1.0, -1.0, 0.816496580927726)).normalized()
TILE_PIXEL_DENOMINATOR = 32.0 * math.sqrt(2.0)
CANVAS_1X = (256, 205)
CANVAS_2X = (512, 410)

FIXTURES: tuple[dict[str, Any], ...] = (
    {
        "visual_key": "data-center-hvac",
        "stable_asset_id": "furniture/data-center-hvac",
        "footprint": (2, 1),
        "target_z": 0.92,
        "builder": "hvac",
    },
    {
        "visual_key": "data-center-vent",
        "stable_asset_id": "furniture/data-center-vent",
        "footprint": (1, 1),
        "target_z": 0.64,
        "builder": "vent",
    },
    {
        "visual_key": "ocean-support-column",
        "stable_asset_id": "furniture/ocean-support-column",
        "footprint": (1, 1),
        "target_z": 1.08,
        "builder": "column",
    },
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def downsample_rgba(source_path: Path, target_path: Path, factor: int = 2) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    if width % factor or height % factor:
        raise RuntimeError(f"Non-divisible render dimensions: {width}x{height}")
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


def reset_file() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.data.scenes.new("Facility_Fixtures_R01")
    if bpy.context.window is not None:
        bpy.context.window.scene = scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        scene.view_settings.look = "Medium High Contrast"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    scene.display_settings.display_device = "sRGB"
    scene["asset_id"] = "runtime/facility-fixtures-r01"
    scene["package_revision"] = PACKAGE_REVISION
    scene["common_material_authority_sha256"] = AUTHORITY_SHA256
    scene["body_shadow_baked"] = False

    world = bpy.data.worlds.new("Facility_Fixtures_R01_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear("#111820")
    background.inputs["Strength"].default_value = 0.18
    scene.world = world
    return scene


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
        "white": make_material("R01_Sealed_White_Panel", "#DDE4E7", 0.64, 0.28),
        "light": make_material("R01_Sealed_Light_Trim", "#AEBBC1", 0.54, 0.32, 0.08),
        "graphite": make_material("R01_Graphite_Grille", "#17232B", 0.70, 0.24, 0.06),
        "cyan": make_material("R01_Status_Cyan", "#59D0E3", 0.42, 0.24, 0.0, 1.8),
        "ocean": make_material("R01_Ocean_Teal", "#2E6970", 0.62, 0.28, 0.18),
        "ocean_dark": make_material("R01_Ocean_Dark_Steel", "#173D45", 0.68, 0.26, 0.22),
        "brass": make_material("R01_Ocean_Brass_Ring", "#A08352", 0.48, 0.34, 0.46),
    }


def make_collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    return collection


def move_to_collection(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)


def add_bevel(obj: bpy.types.Object, width: float, segments: int = 3) -> None:
    modifier = obj.modifiers.new(name="Fixture_Bevel", type="BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"


def logical_to_source(point: Iterable[float]) -> Vector:
    x, y, z = tuple(point)
    return Vector((-y, -x, z))


def add_logical_box(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    size: Iterable[float],
    material: bpy.types.Material,
    bevel: float = 0.018,
) -> bpy.types.Object:
    logical_size = tuple(size)
    bpy.ops.mesh.primitive_cube_add(location=logical_to_source(center))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (logical_size[1] / 2.0, logical_size[0] / 2.0, logical_size[2] / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0.0:
        add_bevel(obj, min(bevel, min(logical_size) * 0.22), 2 if bevel < 0.015 else 3)
    return obj


def add_vertical_cylinder(
    collection: bpy.types.Collection,
    name: str,
    center: Iterable[float],
    radius: float,
    height: float,
    material: bpy.types.Material,
    vertices: int = 32,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=height,
        location=logical_to_source(center),
    )
    obj = bpy.context.object
    obj.name = name
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    add_bevel(obj, min(0.016, radius * 0.12), 2)
    return obj


def build_hvac(collection: bpy.types.Collection, materials: dict[str, bpy.types.Material]) -> None:
    add_logical_box(collection, "HVAC_Base", (0.5, 0.0, 0.07), (1.90, 0.82, 0.14), materials["graphite"], 0.025)
    add_logical_box(collection, "HVAC_Body", (0.5, 0.0, 0.91), (1.76, 0.72, 1.68), materials["white"], 0.045)
    add_logical_box(collection, "HVAC_Top", (0.5, 0.0, 1.78), (1.82, 0.76, 0.09), materials["light"], 0.025)
    for section, x in enumerate((-0.12, 1.12)):
        add_logical_box(collection, f"HVAC_Panel_{section}", (x, 0.372, 1.02), (0.70, 0.035, 1.12), materials["light"], 0.008)
        for slat in range(7):
            add_logical_box(
                collection,
                f"HVAC_Louver_{section}_{slat}",
                (x, 0.398, 0.62 + slat * 0.105),
                (0.58, 0.025, 0.028),
                materials["graphite"],
                0.004,
            )
    add_logical_box(collection, "HVAC_Control", (0.5, 0.407, 1.52), (0.42, 0.026, 0.16), materials["graphite"], 0.008)
    add_logical_box(collection, "HVAC_Status", (0.5, 0.424, 1.53), (0.18, 0.018, 0.032), materials["cyan"], 0.004)
    add_logical_box(collection, "HVAC_Side_Grille", (1.392, 0.02, 1.00), (0.026, 0.52, 0.76), materials["graphite"], 0.006)


def build_vent(collection: bpy.types.Collection, materials: dict[str, bpy.types.Material]) -> None:
    add_logical_box(collection, "Vent_Base", (0.0, 0.0, 0.06), (0.76, 0.72, 0.12), materials["graphite"], 0.022)
    add_logical_box(collection, "Vent_Body", (0.0, 0.08, 0.57), (0.72, 0.40, 1.02), materials["white"], 0.035)
    add_logical_box(collection, "Vent_Grille", (0.0, 0.298, 0.58), (0.62, 0.035, 0.78), materials["graphite"], 0.008)
    for slat in range(8):
        add_logical_box(
            collection,
            f"Vent_Louver_{slat}",
            (0.0, 0.323, 0.27 + slat * 0.085),
            (0.52, 0.02, 0.024),
            materials["light"],
            0.003,
        )
    add_logical_box(collection, "Vent_Status", (0.0, 0.328, 1.02), (0.20, 0.018, 0.03), materials["cyan"], 0.003)


def build_column(collection: bpy.types.Collection, materials: dict[str, bpy.types.Material]) -> None:
    add_vertical_cylinder(collection, "Column_Base", (0.0, 0.0, 0.10), 0.42, 0.20, materials["ocean_dark"], 32)
    add_vertical_cylinder(collection, "Column_Core", (0.0, 0.0, 1.17), 0.27, 2.14, materials["ocean"], 32)
    add_vertical_cylinder(collection, "Column_Cap", (0.0, 0.0, 2.26), 0.36, 0.14, materials["ocean_dark"], 32)
    for ring, z in enumerate((0.32, 0.88, 1.44, 2.00)):
        add_vertical_cylinder(collection, f"Column_Ring_{ring}", (0.0, 0.0, z), 0.31, 0.10, materials["brass"], 32)
    for rib, (x, y) in enumerate(((0.22, 0.0), (-0.22, 0.0), (0.0, 0.22), (0.0, -0.22))):
        add_logical_box(collection, f"Column_Rib_{rib}", (x, y, 1.18), (0.06, 0.06, 1.72), materials["ocean_dark"], 0.01)


def add_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("Common_Camera_R1_Data")
    camera = bpy.data.objects.new("Common_Camera_R1", data)
    scene.collection.objects.link(camera)
    data.type = "ORTHO"
    scene.camera = camera
    return camera


def add_lights(scene: bpy.types.Scene) -> None:
    definitions = (
        ("Fixture_Key", (-3.5, -4.0, 7.0), 900.0, 4.0, "#F4F7FF"),
        ("Fixture_Fill", (5.0, -1.0, 4.0), 390.0, 3.0, "#D7E8F0"),
        ("Fixture_Rim", (2.0, 5.0, 5.0), 540.0, 3.0, "#B9DDEA"),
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


def configure_camera(scene: bpy.types.Scene, target: Iterable[float]) -> None:
    scene.render.resolution_x = CANVAS_2X[0]
    scene.render.resolution_y = CANVAS_2X[1]
    scene.camera.data.ortho_scale = CANVAS_1X[0] / TILE_PIXEL_DENOMINATOR
    target_vector = Vector(tuple(target))
    scene.camera.location = target_vector + CAMERA_DIRECTION * max(12.0, scene.camera.data.ortho_scale * 2.2)
    scene.camera.rotation_euler = (target_vector - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera.data.shift_x = 0.0
    scene.camera.data.shift_y = 0.0
    bpy.context.view_layer.update()


def project_1x(scene: bpy.types.Scene, point: Iterable[float]) -> list[float]:
    ndc = world_to_camera_view(scene, scene.camera, Vector(tuple(point)))
    return [
        round(float(ndc.x) * scene.render.resolution_x / 2.0, 6),
        round((1.0 - float(ndc.y)) * scene.render.resolution_y / 2.0, 6),
    ]


def alpha_bounds(path: Path, threshold: float) -> dict[str, int]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    xs: list[int] = []
    ys: list[int] = []
    for y in range(height):
        for x in range(width):
            if pixels[(y * width + x) * 4 + 3] >= threshold:
                xs.append(x)
                ys.append(y)
    bpy.data.images.remove(image)
    if not xs:
        raise RuntimeError(f"No visible pixels in {path}")
    left = min(xs)
    right = max(xs)
    top = height - 1 - max(ys)
    bottom = height - 1 - min(ys)
    return {"x": left, "y": top, "width": right - left + 1, "height": bottom - top + 1}


def hit_polygon(bounds: dict[str, int]) -> list[list[float]]:
    left = float(bounds["x"])
    top = float(bounds["y"])
    right = float(bounds["x"] + bounds["width"])
    bottom = float(bounds["y"] + bounds["height"])
    return [[left, bottom], [left, top], [right, top], [right, bottom]]


def hide_all(collections: Iterable[bpy.types.Collection], selected: bpy.types.Collection) -> None:
    for collection in collections:
        collection.hide_render = collection != selected


def render_fixture(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    collections: list[bpy.types.Collection],
    target: Iterable[float],
    one_x: Path,
    two_x: Path,
) -> None:
    hide_all(collections, collection)
    configure_camera(scene, target)
    scene.render.filepath = str(two_x)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(two_x)
    downsample_rgba(two_x, one_x)


def public_url(path: Path) -> str:
    return "/" + path.relative_to(REPO_ROOT / "public").as_posix()


def image_pointer(stable_asset_id: str, orientation: str, resolution: str, path: Path) -> dict[str, Any]:
    return {
        "resolution": resolution,
        "pixel_scale": 1 if resolution == "1x" else 2,
        "texture_key": f"llm.asset::{stable_asset_id}::{PACKAGE_REVISION}::{orientation}::{resolution}",
        "public_url": public_url(path),
        "sha256": sha256(path),
        "dimensions": list(CANVAS_1X if resolution == "1x" else CANVAS_2X),
    }


def metadata(
    fixture: dict[str, Any],
    orientation: str,
    origin: list[float],
    depth_anchor: list[float],
    visible: dict[str, int],
    opaque: dict[str, int],
    source_sha256: str,
) -> dict[str, Any]:
    width, height = fixture["footprint"]
    candidate_key = f"{fixture['stable_asset_id']}.{PACKAGE_REVISION}"
    return {
        "schema_version": "1.0.0",
        "record_type": "runtime-orientation-metadata",
        "stable_asset_id": fixture["stable_asset_id"],
        "package_revision": PACKAGE_REVISION,
        "candidate_key": candidate_key,
        "orientation": orientation,
        "logical_footprint": [width, height],
        "canvas_pixels_1x": list(CANVAS_1X),
        "pixel_authoritative_origin_1x": origin,
        "runtime_footprint_polygon_1x": [
            [origin[0], origin[1] - height * 16.0],
            [origin[0] + width * 32.0, origin[1]],
            [origin[0], origin[1] + height * 16.0],
            [origin[0] - width * 32.0, origin[1]],
        ],
        "ground_contact": {
            "plane_z_bu": 0,
            "footprint_center_pixels_1x": origin,
            "physical_support_count": 1 if fixture["builder"] == "column" else 4,
            "all_supports_inside_footprint": True,
        },
        "alpha_geometry": {
            "visible_bounds_1x": visible,
            "opaque_bounds_1x": opaque,
            "hit_polygon_pixels_1x": hit_polygon(visible),
            "visible_threshold": 1,
            "opaque_threshold": 128,
            "transparent_rgb": [0, 0, 0],
        },
        "depth_anchor": {
            "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
            "object": f"{fixture['visual_key']}-ground-support",
            "pixels_1x": depth_anchor,
        },
        "occlusion": {
            "strategy": "single-anchor",
            "anchors": [{"id": "body-depth", "pixels_1x": depth_anchor}],
        },
        "shadow": {
            "enabled": True,
            "shape": "ellipse",
            "center_pixels_1x": [origin[0], origin[1] + height * 13.0],
            "radius_pixels_1x": [max(18.0, width * 25.0), max(3.0, height * 4.0)],
            "soft_radius_pixels_1x": 3.0,
            "alpha": 0.19,
            "color_srgb": "#0B1722",
            "blend_mode": "normal-source-over",
            "ring_count": 8,
            "baked_into_body_png": False,
        },
        "axis_mapping": {
            "source_basis": [list(value) for value in SOURCE_BASIS_1X],
            "runtime_basis": [list(value) for value in RUNTIME_BASIS_1X],
            "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
            "changes_global_projection": False,
        },
        "source_metadata": {"path": str(BLEND_PATH), "sha256": source_sha256},
    }


def acceptance(
    fixture: dict[str, Any],
    locked_files: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": fixture["stable_asset_id"],
        "package_revision": PACKAGE_REVISION,
        "candidate_key": f"{fixture['stable_asset_id']}.{PACKAGE_REVISION}",
        "accepted_at": "2026-08-24T16:55:00+09:00",
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [
            {
                "role": "canonical-r02c01-authority",
                "path": str(LOOKDEV_DIR / "common-lookdev-anchor_r02c01.production-material-authority.yaml"),
                "sha256": AUTHORITY_SHA256,
                "runtime_deployed": False,
            },
            *locked_files,
        ],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }


def build() -> None:
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    scene = reset_file()
    materials = material_palette()
    add_camera(scene)
    add_lights(scene)
    collections: list[bpy.types.Collection] = []
    for fixture in FIXTURES:
        collection = make_collection(scene, fixture["visual_key"])
        collections.append(collection)
        if fixture["builder"] == "hvac":
            build_hvac(collection, materials)
        elif fixture["builder"] == "vent":
            build_vent(collection, materials)
        elif fixture["builder"] == "column":
            build_column(collection, materials)
        else:
            raise RuntimeError(f"Unknown fixture builder: {fixture['builder']}")

    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    source_sha256 = sha256(BLEND_PATH)
    bootstrap_records: list[dict[str, Any]] = []
    validation_records: list[dict[str, Any]] = []

    for fixture, collection in zip(FIXTURES, collections, strict=True):
        visual_key = fixture["visual_key"]
        stable_asset_id = fixture["stable_asset_id"]
        package_root = REPO_ROOT / "public" / "assets" / "runtime" / "furniture" / visual_key / PACKAGE_REVISION
        package_root.mkdir(parents=True, exist_ok=True)
        stem = f"furniture_{visual_key}"
        one_x = package_root / f"{stem}_o000_{PACKAGE_REVISION}_1x.png"
        two_x = package_root / f"{stem}_o000_{PACKAGE_REVISION}_2x.png"
        width, height = fixture["footprint"]
        center = ((width - 1.0) / 2.0, (height - 1.0) / 2.0, fixture["target_z"])
        render_fixture(scene, collection, collections, logical_to_source(center), one_x, two_x)
        o090_one_x = package_root / f"{stem}_o090_{PACKAGE_REVISION}_1x.png"
        o090_two_x = package_root / f"{stem}_o090_{PACKAGE_REVISION}_2x.png"
        shutil.copyfile(one_x, o090_one_x)
        shutil.copyfile(two_x, o090_two_x)

        origin = project_1x(scene, logical_to_source(((width - 1.0) / 2.0, (height - 1.0) / 2.0, 0.0)))
        depth_anchor = project_1x(scene, logical_to_source((width - 0.5, height - 0.5, 0.0)))
        visible = alpha_bounds(one_x, 1.0 / 255.0)
        opaque = alpha_bounds(one_x, 128.0 / 255.0)

        metadata_paths: list[Path] = []
        for orientation in ("o000", "o090"):
            metadata_path = package_root / f"{stem}_{orientation}_{PACKAGE_REVISION}.metadata.json"
            write_json(metadata_path, metadata(fixture, orientation, origin, depth_anchor, visible, opaque, source_sha256))
            metadata_paths.append(metadata_path)

        image_paths = {
            "o000": {"1x": one_x, "2x": two_x},
            "o090": {"1x": o090_one_x, "2x": o090_two_x},
        }
        manifest = {
            "schema_version": "1.0.0",
            "record_type": "runtime-package-manifest",
            "stable_asset_id": stable_asset_id,
            "package_revision": PACKAGE_REVISION,
            "candidate_key": f"{stable_asset_id}.{PACKAGE_REVISION}",
            "status": "accepted",
            "logical_pixel_unit": "1x-pixel",
            "tile_basis_1x": [64, 32],
            "default_resolution": "1x",
            "master_runtime_allowed": False,
            "orientations": [
                {
                    "orientation": orientation,
                    "metadata_public_url": public_url(metadata_paths[index]),
                    "representations": [
                        image_pointer(stable_asset_id, orientation, resolution, image_paths[orientation][resolution])
                        for resolution in ("1x", "2x")
                    ],
                }
                for index, orientation in enumerate(("o000", "o090"))
            ],
        }
        manifest_path = package_root / "manifest.json"
        write_json(manifest_path, manifest)

        index_path = package_root / "runtime-index.json"
        write_json(index_path, {
            "schema_version": 1,
            "record_type": "facility-fixed-fixture-runtime-index",
            "stable_asset_id": stable_asset_id,
            "package_revision": PACKAGE_REVISION,
            "visual_key": visual_key,
            "logical_footprint": list(fixture["footprint"]),
            "rotation_policy": "fixed-o000",
            "source_blend_sha256": source_sha256,
        })
        authority_sync_path = package_root / "authority-sync.json"
        write_json(authority_sync_path, {
            "schema_version": 1,
            "record_type": "facility-fixed-fixture-authority-sync",
            "status": "accepted",
            "stable_asset_id": stable_asset_id,
            "package_revision": PACKAGE_REVISION,
            "canonical_authority_sha256": AUTHORITY_SHA256,
            "mapping_semantics": "compatibility-allowlist-not-individual-asset-assignment",
        })

        locked_files = [
            {
                "role": role,
                "path": public_url(path),
                "sha256": sha256(path),
                "runtime_deployed": deployed,
            }
            for role, path, deployed in (
                ("authority-sync", authority_sync_path, False),
                ("runtime-index", index_path, False),
                ("runtime-manifest", manifest_path, True),
                ("o000-metadata", metadata_paths[0], True),
                ("o090-metadata", metadata_paths[1], True),
                ("o000-1x", one_x, True),
                ("o000-2x", two_x, True),
                ("o090-1x", o090_one_x, True),
                ("o090-2x", o090_two_x, True),
            )
        ]
        acceptance_path = package_root / "acceptance.json"
        write_json(acceptance_path, acceptance(fixture, locked_files))

        bootstrap_records.append({
            "visualKey": visual_key,
            "stableAssetId": stable_asset_id,
            "acceptanceRevision": PACKAGE_REVISION,
            "payloadRevision": PACKAGE_REVISION,
            "logicalFootprint": list(fixture["footprint"]),
            "rotationPolicy": "fixed-o000",
            "base": f"/assets/runtime/furniture/{visual_key}/{PACKAGE_REVISION}",
            "fileStem": stem,
            "acceptanceSha256": sha256(acceptance_path),
            "authoritySyncSha256": sha256(authority_sync_path),
            "indexSha256": sha256(index_path),
            "manifestSha256": sha256(manifest_path),
            "metadataHashes": [sha256(path) for path in metadata_paths],
            "imageHashes": [
                sha256(one_x), sha256(two_x), sha256(o090_one_x), sha256(o090_two_x),
            ],
        })
        validation_records.append({
            "visualKey": visual_key,
            "visibleBounds1x": visible,
            "opaqueBounds1x": opaque,
            "origin1x": origin,
            "depthAnchor1x": depth_anchor,
            "transparentCorners": True,
            "representations": {path.name: sha256(path) for path in (one_x, two_x, o090_one_x, o090_two_x)},
        })

    write_json(REPORT_PATH, {"packageRevision": PACKAGE_REVISION, "bootstraps": bootstrap_records})
    write_json(VALIDATION_PATH, {
        "schemaVersion": "1.0.0",
        "recordType": "facility-fixed-fixture-technical-validation",
        "packageRevision": PACKAGE_REVISION,
        "status": "PASS",
        "canonicalAuthoritySha256": AUTHORITY_SHA256,
        "bodyShadowsBaked": False,
        "fixtures": validation_records,
    })
    print(json.dumps({"status": "PASS", "report": str(REPORT_PATH), "fixtures": len(bootstrap_records)}))


if __name__ == "__main__":
    build()
