"""Build the immutable personal-pc-desk R01 o090 runtime package with Blender 5.1."""

from __future__ import annotations

import binascii
import hashlib
import json
import struct
import sys
import zlib
from pathlib import Path
from typing import Any, Iterable

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


SCRIPT_PATH = Path(__file__).resolve()
REPO_ROOT = SCRIPT_PATH.parents[2]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
LOOKDEV_DIR = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "common-lookdev-anchor"
if str(LOOKDEV_DIR) not in sys.path:
    sys.path.insert(0, str(LOOKDEV_DIR))

from common_lookdev_blender import normalize_rgba_png  # noqa: E402


PACKAGE_REVISION = "personal-pc-desk-r01"
VISUAL_KEY = "personal-pc-desk"
STABLE_ASSET_ID = "equipment/personal-pc-desk"
ORIENTATION = "o090"
CANVAS_1X = (256, 205)
CANVAS_2X = (512, 410)
MASTER_CANVAS = (1024, 820)
TILE_BASIS_1X = (64, 32)
SOURCE_BASIS_1X = ((32, -16), (-32, -16))
RUNTIME_BASIS_1X = ((32, 16), (-32, 16))
CANONICAL_ORIGIN_1X = (128.0, 118.637338)
CANONICAL_DEPTH_ANCHOR_1X = (180.8, 131.597327)
ACTOR_ATTACHMENT = {
    "offset1x": [2, 13],
    "displayOrigin1x": [64, 112],
    "direction": "left",
    "state": "work",
    "layerOrder": ["static", "actor", "chair-in"],
}
ORIENTATION_INTENT = {
    "chairAdjacentBoundary": "rear-x",
    "deskToChairWorldDirection": [-1, 0],
    "chairToWorkSurfaceWorldDirection": [1, 0],
}
ORIENTATION_MATRIX = Matrix((
    (0.0, 1.0, 0.0, 0.0),
    (-1.0, 0.0, 0.0, 2.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
))

APPROVED_RESEARCH_SOURCE = (
    DOCS_ROOT
    / "assets"
    / "work"
    / "drafts"
    / "3d"
    / "integrated-research-workstation-tf"
    / "concept-b_bridge-bay-selected_r02.blend"
)
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / PACKAGE_REVISION
BLEND_PATH = SOURCE_ROOT / f"{PACKAGE_REVISION}.blend"
MASTER_ROOT = SOURCE_ROOT / "authoring-masters"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / VISUAL_KEY / "r01"
MANIFEST_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.technical-validation.json"

LEGACY_LOCKS = {
    REPO_ROOT / "public/assets/runtime/furniture/research-seat/bridge-bay-r02p01/furniture_research-seat_o090_bridge-bay-r02p01_1x.png":
        "8FA83711E2466CE36DE2E2607E126FF74EB3BC0E9D428394D813FDE60DF99773",
    REPO_ROOT / "public/assets/runtime/furniture/research-seat-chair-in/bridge-bay-r02p01/furniture_research-seat-chair-in_o090_bridge-bay-r02p01_1x.png":
        "77136E1571B0882CF60AD33C77A2E8F647AEB3521CCD5D92C53533F4BE04E55A",
    REPO_ROOT / "public/assets/runtime/visual-production/r01/equipment/personal-pc-station_1x.png":
        "C692E4402A8D8F2A156A542AADD7723CD11AAF3B72CE611725B8CCCC7C883140",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def srgb_hex_to_linear(value: str) -> tuple[float, float, float, float]:
    channels = [int(value[index:index + 2], 16) / 255.0 for index in (1, 3, 5)]
    linear = [channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4 for channel in channels]
    return (linear[0], linear[1], linear[2], 1.0)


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
    material["source_color_srgb"] = color
    material["personal_pc_desk_r01"] = True
    node = material.node_tree.nodes.get("Principled BSDF")
    if node is None:
        return material
    node.inputs["Base Color"].default_value = srgb_hex_to_linear(color)
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in node.inputs:
        node.inputs["Specular IOR Level"].default_value = 0.25
    if emission_strength > 0:
        emission_input = "Emission Color" if "Emission Color" in node.inputs else "Emission"
        node.inputs[emission_input].default_value = srgb_hex_to_linear(color)
        if "Emission Strength" in node.inputs:
            node.inputs["Emission Strength"].default_value = emission_strength
    return material


def palette() -> dict[str, bpy.types.Material]:
    return {
        "wood": make_material("Home_Honey_Oak", "#9A5E37", 0.72),
        "cream": make_material("Home_Warm_Cream", "#C9B18B", 0.78),
        "sage": make_material("Home_Sage_Panel", "#527360", 0.76),
        "terracotta": make_material("Home_Terracotta_Accent", "#9A5035", 0.72),
        "graphite": make_material("PC_Graphite", "#252B2B", 0.64, 0.08),
        "screen": make_material("PC_Muted_Olive_Screen", "#739483", 0.48, emission_strength=0.65),
        "chair": make_material("Chair_Olive_Upholstery", "#4D6656", 0.82),
        "chair_frame": make_material("Chair_Dark_Frame", "#303B35", 0.68, 0.12),
        "light": make_material("PC_Warm_Status", "#E6A873", 0.44, emission_strength=1.6),
    }


def assign_material(obj: bpy.types.Object, material: bpy.types.Material) -> None:
    if obj.type != "MESH":
        return
    obj.data.materials.clear()
    obj.data.materials.append(material)


def add_bevel(obj: bpy.types.Object, width: float = 0.018) -> None:
    modifier = obj.modifiers.new(name="Personal_PC_Desk_Bevel", type="BEVEL")
    modifier.width = width
    modifier.segments = 3
    modifier.limit_method = "ANGLE"


def add_box(
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    name: str,
    center: Iterable[float],
    size: Iterable[float],
    material: bpy.types.Material,
    bevel: float = 0.018,
) -> bpy.types.Object:
    size_values = tuple(size)
    bpy.ops.mesh.primitive_cube_add(location=tuple(center))
    obj = bpy.context.object
    if obj is None:
        raise RuntimeError(f"Unable to create {name}")
    obj.name = name
    obj.scale = tuple(value / 2 for value in size_values)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)
    obj.parent = root
    obj["validation_group"] = "furniture"
    assign_material(obj, material)
    if bevel > 0:
        add_bevel(obj, min(bevel, min(size_values) * 0.24))
    return obj


def remove_objects(names: Iterable[str]) -> None:
    for name in names:
        obj = bpy.data.objects.get(name)
        if obj is not None:
            bpy.data.objects.remove(obj, do_unlink=True)


def remove_character_objects() -> None:
    for obj in list(bpy.data.objects):
        if obj.get("validation_group") == "character" or obj.type == "ARMATURE":
            bpy.data.objects.remove(obj, do_unlink=True)


def configure_asset_scene() -> tuple[bpy.types.Scene, bpy.types.Object]:
    bpy.ops.wm.open_mainfile(filepath=str(APPROVED_RESEARCH_SOURCE))
    scene = bpy.context.scene
    root = bpy.data.objects.get("TF_B_Selected_System_Root")
    if root is None:
        raise RuntimeError("Approved research-seat source is missing TF_B_Selected_System_Root")
    remove_character_objects()
    remove_objects(("B2_Front", "B2_Side", "B2_Top"))
    remove_objects(("B2_Bridge_Pedestal_1.73", "B2_Bridge_Foot_1.73", "B2_Bridge_Right_Gusset"))
    scene.frame_set(45)
    root.matrix_world = Matrix.Identity(4)

    materials = palette()
    for obj in list(scene.objects):
        if obj.type != "MESH":
            continue
        name = obj.name
        if obj.get("validation_group") == "chair":
            assign_material(obj, materials["chair_frame"] if any(token in name for token in ("Rail", "Post", "Bracket", "Brace", "Spine")) else materials["chair"])
        elif name == "B2_Bridge_Top":
            assign_material(obj, materials["wood"])
        elif name.startswith(("B2_Bridge_", "B2_Bridge_Foot", "B2_Bridge_Pedestal")):
            assign_material(obj, materials["cream"])
        elif name in {"B2_Monitor_Screen"}:
            assign_material(obj, materials["screen"])
        elif name.startswith(("B2_Monitor_", "B2_Keyboard", "B2_Keybar")):
            assign_material(obj, materials["graphite"])

    collection = bpy.data.collections.get("TF_B_SELECTED_R02_SYSTEM")
    if collection is None:
        raise RuntimeError("Approved research-seat source collection is missing")
    add_box(collection, root, "PC_Desktop_Tower", (1.57, 1.70, 0.54), (0.34, 0.48, 1.00), materials["sage"], 0.028)
    add_box(collection, root, "PC_Tower_Front", (1.57, 1.452, 0.55), (0.28, 0.025, 0.82), materials["graphite"], 0.010)
    add_box(collection, root, "PC_Tower_Vent", (1.57, 1.435, 0.69), (0.17, 0.014, 0.34), materials["terracotta"], 0.008)
    add_box(collection, root, "PC_Tower_Power", (1.57, 1.422, 0.91), (0.075, 0.018, 0.075), materials["light"], 0.014)

    root.matrix_world = ORIENTATION_MATRIX
    bpy.context.view_layer.update()
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = MASTER_CANVAS
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene["asset_id"] = STABLE_ASSET_ID
    scene["visual_key"] = VISUAL_KEY
    scene["package_revision"] = PACKAGE_REVISION
    scene["orientation"] = ORIENTATION
    scene["composition_layers"] = ["static", "actor", "chair-in"]
    scene["actor_offset_1x"] = ACTOR_ATTACHMENT["offset1x"]
    scene["actor_display_origin_1x"] = ACTOR_ATTACHMENT["displayOrigin1x"]
    scene["actor_direction"] = ACTOR_ATTACHMENT["direction"]
    scene["actor_state"] = ACTOR_ATTACHMENT["state"]
    scene["body_shadow_baked"] = False
    return scene, root


def set_layer_visibility(scene: bpy.types.Scene, visible_group: str) -> None:
    for obj in scene.objects:
        if obj.type == "MESH" and obj.get("validation_group") in {"furniture", "chair"}:
            obj.hide_render = obj.get("validation_group") != visible_group


def render_layer(scene: bpy.types.Scene, layer: str) -> dict[str, Path]:
    group = "furniture" if layer == "static" else "chair"
    set_layer_visibility(scene, group)
    master = MASTER_ROOT / f"personal-pc-desk_o090_{layer}_master-4x.png"
    scene.render.filepath = str(master)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(master)
    two_x = PUBLIC_ROOT / f"personal-pc-desk_o090_{layer}_2x.png"
    one_x = PUBLIC_ROOT / f"personal-pc-desk_o090_{layer}_1x.png"
    downsample_srgb_rgba(master, two_x, 2)
    downsample_srgb_rgba(two_x, one_x, 2)
    return {"master": master, "2x": two_x, "1x": one_x}


def _png_chunk(chunk_type: bytes, payload: bytes) -> bytes:
    checksum = binascii.crc32(chunk_type)
    checksum = binascii.crc32(payload, checksum) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + chunk_type + payload + struct.pack(">I", checksum)


def read_rgba8_png(path: Path) -> tuple[int, int, bytearray]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise RuntimeError(f"Not a PNG: {path}")
    offset = 8
    width = height = 0
    compressed = bytearray()
    while offset < len(data):
        length = struct.unpack(">I", data[offset:offset + 4])[0]
        chunk_type = data[offset + 4:offset + 8]
        payload = data[offset + 8:offset + 8 + length]
        offset += length + 12
        if chunk_type == b"IHDR":
            width, height, depth, color_type, compression, filtering, interlace = struct.unpack(">IIBBBBB", payload)
            if (depth, color_type, compression, filtering, interlace) != (8, 6, 0, 0, 0):
                raise RuntimeError(f"Unsupported PNG format: {path}")
        elif chunk_type == b"IDAT":
            compressed.extend(payload)
        elif chunk_type == b"IEND":
            break
    raw = zlib.decompress(bytes(compressed))
    stride = width * 4
    rgba = bytearray(width * height * 4)
    previous = bytearray(stride)
    for y in range(height):
        row_start = y * (stride + 1)
        filter_type = raw[row_start]
        source = raw[row_start + 1:row_start + 1 + stride]
        row = bytearray(stride)
        for index, value in enumerate(source):
            left = row[index - 4] if index >= 4 else 0
            above = previous[index]
            upper_left = previous[index - 4] if index >= 4 else 0
            if filter_type == 0:
                decoded = value
            elif filter_type == 1:
                decoded = (value + left) & 255
            elif filter_type == 2:
                decoded = (value + above) & 255
            elif filter_type == 3:
                decoded = (value + ((left + above) // 2)) & 255
            elif filter_type == 4:
                prediction = left + above - upper_left
                distances = (abs(prediction - left), abs(prediction - above), abs(prediction - upper_left))
                predictor = (left, above, upper_left)[distances.index(min(distances))]
                decoded = (value + predictor) & 255
            else:
                raise RuntimeError(f"Unsupported PNG filter {filter_type}: {path}")
            row[index] = decoded
        rgba[y * stride:(y + 1) * stride] = row
        previous = row
    return width, height, rgba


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


def downsample_srgb_rgba(source_path: Path, target_path: Path, factor: int) -> None:
    width, height, source = read_rgba8_png(source_path)
    if width % factor or height % factor:
        raise RuntimeError(f"Non-divisible downsample dimensions: {width}x{height}")
    target_width, target_height = width // factor, height // factor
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
            alpha_byte = (alpha_sum + sample_count // 2) // sample_count
            target[output + 3] = alpha_byte
            if alpha_byte:
                target[output] = round(premultiplied[0] / alpha_sum)
                target[output + 1] = round(premultiplied[1] / alpha_sum)
                target[output + 2] = round(premultiplied[2] / alpha_sum)
    write_rgba8_png(target_path, target_width, target_height, target)


def project_1x(scene: bpy.types.Scene, point: Vector) -> list[float]:
    coordinate = world_to_camera_view(scene, scene.camera, point)
    return [round(coordinate.x * CANVAS_1X[0], 6), round((1.0 - coordinate.y) * CANVAS_1X[1], 6)]


def alpha_summary(path: Path) -> dict[str, Any]:
    width, height, rgba = read_rgba8_png(path)
    visible: list[tuple[int, int]] = []
    transparent_rgb_zero = True
    for y in range(height):
        for x in range(width):
            offset = (y * width + x) * 4
            alpha = rgba[offset + 3]
            if alpha:
                visible.append((x, y))
            elif rgba[offset] or rgba[offset + 1] or rgba[offset + 2]:
                transparent_rgb_zero = False
    if not visible:
        raise RuntimeError(f"Layer has no visible pixels: {path}")
    min_x = min(point[0] for point in visible)
    max_x = max(point[0] for point in visible)
    min_y = min(point[1] for point in visible)
    max_y = max(point[1] for point in visible)
    return {
        "dimensions": [width, height],
        "visiblePixelCount": len(visible),
        "visibleBounds": {"x": min_x, "y": min_y, "width": max_x - min_x + 1, "height": max_y - min_y + 1},
        "transparentRgbZero": transparent_rgb_zero,
        "transparentCorners": all(rgba[(y * width + x) * 4 + 3] == 0 for x, y in ((0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1))),
    }


def representation(layer: str, resolution: str, path: Path) -> dict[str, Any]:
    pixel_scale = 1 if resolution == "1x" else 2
    dimensions = CANVAS_1X if resolution == "1x" else CANVAS_2X
    return {
        "resolution": resolution,
        "pixelScale": pixel_scale,
        "textureKey": f"llm.visual::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{ORIENTATION}::{layer}::{resolution}",
        "publicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r01/{path.name}",
        "sha256": sha256(path),
        "dimensions": list(dimensions),
    }


def group_world_bounds(scene: bpy.types.Scene, validation_group: str) -> dict[str, list[float]]:
    points = [
        obj.matrix_world @ Vector(corner)
        for obj in scene.objects
        if obj.type == "MESH" and obj.get("validation_group") == validation_group
        for corner in obj.bound_box
    ]
    if not points:
        raise RuntimeError(f"No geometry found for validation group {validation_group}")
    minimum = [min(point[index] for point in points) for index in range(3)]
    maximum = [max(point[index] for point in points) for index in range(3)]
    center = [(minimum[index] + maximum[index]) / 2 for index in range(3)]
    return {
        "min": [round(value, 6) for value in minimum],
        "max": [round(value, 6) for value in maximum],
        "center": [round(value, 6) for value in center],
    }


def main() -> None:
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    MASTER_ROOT.mkdir(parents=True, exist_ok=True)

    repackage_existing = "--repackage-existing" in sys.argv
    if repackage_existing:
        if not BLEND_PATH.exists():
            raise RuntimeError("Cannot repackage before the personal PC desk source blend exists")
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
        scene = bpy.context.scene
        root = bpy.data.objects.get("TF_B_Selected_System_Root")
        if root is None:
            raise RuntimeError("Personal PC desk source blend is missing TF_B_Selected_System_Root")
    else:
        scene, root = configure_asset_scene()
    bpy.context.view_layer.update()
    origin_1x = project_1x(scene, Vector((1.5, 1.5, 0.0)))
    depth_anchor_1x = project_1x(scene, root.matrix_world @ Vector((1.73, 1.92, 0.0)))
    work_surface_bounds = group_world_bounds(scene, "furniture")
    chair_bounds = group_world_bounds(scene, "chair")
    orientation_geometry = {
        "chairCenterWorld": chair_bounds["center"][:2],
        "workSurfaceCenterWorld": work_surface_bounds["center"][:2],
        "deskToChairWorldDelta": [
            round(chair_bounds["center"][index] - work_surface_bounds["center"][index], 6)
            for index in range(2)
        ],
        "chairBoundsWorld": chair_bounds,
        "workSurfaceBoundsWorld": work_surface_bounds,
    }
    if any(abs(actual - expected) > 0.001 for actual, expected in zip(origin_1x, CANONICAL_ORIGIN_1X)):
        raise RuntimeError(f"Approved o090 origin drifted: {origin_1x}")
    if any(abs(actual - expected) > 0.001 for actual, expected in zip(depth_anchor_1x, CANONICAL_DEPTH_ANCHOR_1X)):
        raise RuntimeError(f"Approved o090 depth anchor drifted: {depth_anchor_1x}")

    for obj in scene.objects:
        if obj.type == "MESH" and obj.get("validation_group") in {"furniture", "chair"}:
            obj.hide_render = False
    if not repackage_existing:
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    blend_sha = sha256(BLEND_PATH)

    if repackage_existing:
        outputs = {
            layer: {
                "master": MASTER_ROOT / f"personal-pc-desk_o090_{layer}_master-4x.png",
                "2x": PUBLIC_ROOT / f"personal-pc-desk_o090_{layer}_2x.png",
                "1x": PUBLIC_ROOT / f"personal-pc-desk_o090_{layer}_1x.png",
            }
            for layer in ("static", "chair-in")
        }
    else:
        outputs = {layer: render_layer(scene, layer) for layer in ("static", "chair-in")}
    hit_polygon = [
        [origin_1x[0], origin_1x[1] - 16],
        [origin_1x[0] + 64, origin_1x[1] + 16],
        [origin_1x[0], origin_1x[1] + 48],
        [origin_1x[0] - 64, origin_1x[1] + 16],
    ]
    manifest = {
        "schemaVersion": "1.0.0",
        "recordType": "personal-pc-desk-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-ready",
        "visualKey": VISUAL_KEY,
        "stableAssetId": STABLE_ASSET_ID,
        "orientation": ORIENTATION,
        "orientationIntent": ORIENTATION_INTENT,
        "logicalFootprint": [2, 2],
        "projection": {
            "tileBasis1x": list(TILE_BASIS_1X),
            "sourceBasis1x": [list(vector) for vector in SOURCE_BASIS_1X],
            "runtimeBasis1x": [list(vector) for vector in RUNTIME_BASIS_1X],
        },
        "origin1x": origin_1x,
        "hitPolygon1x": hit_polygon,
        "depthAnchor1x": depth_anchor_1x,
        "actorAttachment": ACTOR_ATTACHMENT,
        "shadow": {
            "enabled": True,
            "centerPixels1x": [128, 160],
            "radiusPixels1x": [54, 7],
            "softRadiusPixels1x": 3,
            "alpha": 0.19,
            "color": "#0B1722",
            "ringCount": 8,
            "bakedIntoLayers": False,
        },
        "layers": [
            {
                "layer": layer,
                "representations": [
                    representation(layer, "1x", outputs[layer]["1x"]),
                    representation(layer, "2x", outputs[layer]["2x"]),
                ],
            }
            for layer in ("static", "chair-in")
        ],
        "source": {
            "basedOnStableAssetId": "furniture/research-seat",
            "basedOnPackageRevision": "bridge-bay-r02p01",
            "basedOnOrientation": "o090",
            "blendSha256": blend_sha,
        },
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    layer_records: dict[str, Any] = {}
    for layer in ("static", "chair-in"):
        one_x_summary = alpha_summary(outputs[layer]["1x"])
        two_x_summary = alpha_summary(outputs[layer]["2x"])
        layer_records[layer] = {
            "visiblePixelCount1x": one_x_summary["visiblePixelCount"],
            "visibleBounds1x": one_x_summary["visibleBounds"],
            "oneX": one_x_summary,
            "twoX": two_x_summary,
        }
    object_names = sorted(obj.name for obj in scene.objects if obj.type == "MESH")
    legacy_hashes = {str(path): sha256(path) if path.exists() else None for path in LEGACY_LOCKS}
    checks = {
        "manifestIdentityExact": manifest["visualKey"] == VISUAL_KEY and manifest["stableAssetId"] == STABLE_ASSET_ID,
        "canonicalO090Only": manifest["orientation"] == ORIENTATION,
        "orientationMatchesLeftWallIntent": (
            manifest["orientationIntent"] == ORIENTATION_INTENT
            and orientation_geometry["deskToChairWorldDelta"][0] < -0.5
            and abs(orientation_geometry["deskToChairWorldDelta"][1]) < 0.15
            and chair_bounds["max"][0] < work_surface_bounds["min"][0]
        ),
        "canonicalProjectionPreserved": (
            all(abs(actual - expected) <= 0.001 for actual, expected in zip(origin_1x, CANONICAL_ORIGIN_1X))
            and all(abs(actual - expected) <= 0.001 for actual, expected in zip(depth_anchor_1x, CANONICAL_DEPTH_ANCHOR_1X))
        ),
        "actorAttachmentExplicit": manifest["actorAttachment"] == ACTOR_ATTACHMENT,
        "twoCompositionLayers": [entry["layer"] for entry in manifest["layers"]] == ["static", "chair-in"],
        "allRuntimePairsPresent": all(outputs[layer][resolution].exists() for layer in outputs for resolution in ("1x", "2x")),
        "allDimensionsExact": all(layer_records[layer][resolution]["dimensions"] == list(CANVAS_1X if resolution == "oneX" else CANVAS_2X) for layer in layer_records for resolution in ("oneX", "twoX")),
        "allTransparentRgbZero": all(layer_records[layer][resolution]["transparentRgbZero"] for layer in layer_records for resolution in ("oneX", "twoX")),
        "allCornersTransparent": all(layer_records[layer][resolution]["transparentCorners"] for layer in layer_records for resolution in ("oneX", "twoX")),
        "staticContainsPersonalPcDetails": all(name in object_names for name in ("PC_Desktop_Tower", "B2_Monitor_Body", "B2_Keyboard")),
        "chairSeparatedFromStatic": layer_records["chair-in"]["visiblePixelCount1x"] > 300 and layer_records["static"]["visiblePixelCount1x"] > 1000,
        "bodyShadowNotBaked": manifest["shadow"]["bakedIntoLayers"] is False,
        "legacyOutputsPreserved": all(legacy_hashes[str(path)] == expected for path, expected in LEGACY_LOCKS.items()),
        "sourceBlendPreserved": BLEND_PATH.exists() and manifest["source"]["blendSha256"] == sha256(BLEND_PATH),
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
        "layers": layer_records,
        "orientationGeometry": orientation_geometry,
        "source": {
            "approvedResearchSeatBlend": str(APPROVED_RESEARCH_SOURCE),
            "approvedResearchSeatBlendSha256": sha256(APPROVED_RESEARCH_SOURCE),
            "blendFile": str(BLEND_PATH),
            "blendSha256": blend_sha,
            "scriptFile": str(SCRIPT_PATH),
            "scriptSha256": sha256(SCRIPT_PATH),
            "manifestFile": str(MANIFEST_PATH),
            "manifestSha256": sha256(MANIFEST_PATH),
            "objectNames": object_names,
            "legacyHashes": legacy_hashes,
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "layers": layer_records,
    }, indent=2))
    if validation["status"] != "pass":
        raise SystemExit(1)
    bpy.ops.wm.quit_blender()


if __name__ == "__main__":
    main()
