"""Build the layered C3-B compact-rack successor and its runtime manifest."""

from __future__ import annotations

import copy
import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parents[3] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c3_compact_rack_layers_spec import (  # noqa: E402
    BASE_SIZE_BU,
    BODY_SIZE_BU,
    CAMERA,
    CANVAS_PIXELS_1X,
    CANVAS_PIXELS_MASTER,
    CAP_SIZE_BU,
    LAYERS,
    MASTER_SCALE,
    MOUNT_BAYS_1X,
    MOUNT_GEOMETRY,
    ORIENTATIONS,
    OUTPUT_ROOT,
    OUTPUTS,
    PACKAGE,
    RACK_CAPACITY_U,
    REPRESENTATION_SCALES,
    TILE_BASIS_1X,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    configure_main_scene,
    make_material_inventory,
    normalize_rgba_png,
    render_scene,
    write_png_rgba8,
)
from common_lookdev_r2_data import COMMON_RIG_R2, MATERIAL_PRESETS_R2  # noqa: E402


PREDECESSOR_ROOT = OUTPUT_ROOT.parent / "c3-b-r01p02"


def downsample_runtime_rgba_box(source_path: Path, target_path: Path, *, factor: int) -> None:
    """Downsample the 4x master to either supported runtime tier."""

    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    target_width, target_height = width // factor, height // factor
    expected = [value * (MASTER_SCALE // factor) for value in CANVAS_PIXELS_1X]
    if [target_width, target_height] != expected:
        raise RuntimeError(
            f"Unexpected runtime size for {source_path}: "
            f"{target_width}x{target_height}, expected {expected[0]}x{expected[1]}"
        )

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
                    source_index = (source_y * width + source_x) * 4
                    alpha = source_pixels[source_index + 3]
                    alpha_sum += alpha
                    premultiplied[0] += source_pixels[source_index] * alpha
                    premultiplied[1] += source_pixels[source_index + 1] * alpha
                    premultiplied[2] += source_pixels[source_index + 2] * alpha
            output_index = (target_y * target_width + target_x) * 4
            if alpha_sum > 1e-8:
                target_pixels[output_index] = premultiplied[0] / alpha_sum
                target_pixels[output_index + 1] = premultiplied[1] / alpha_sum
                target_pixels[output_index + 2] = premultiplied[2] / alpha_sum
            target_pixels[output_index + 3] = alpha_sum / (factor * factor)

    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def box_mesh(name: str, size: tuple[float, float, float]) -> bpy.types.Mesh:
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (-sx, -sy, -sz),
        (sx, -sy, -sz),
        (sx, sy, -sz),
        (-sx, sy, -sz),
        (-sx, -sy, sz),
        (sx, -sy, sz),
        (sx, sy, sz),
        (-sx, sy, sz),
    ]
    faces = [
        (0, 3, 2, 1),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    ]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def add_component(
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    materials: dict[str, bpy.types.Material],
    *,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: str,
    layer: str,
    bevel: float,
) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, box_mesh(name, size))
    collection.objects.link(obj)
    obj.parent = root
    obj.location = center
    obj.data.materials.append(materials[material])
    if bevel > 0.0:
        modifier = obj.modifiers.new("C3_Layered_Bevel", type="BEVEL")
        modifier.width = min(bevel, min(size) * 0.24)
        modifier.segments = 2 if bevel <= 0.010 else 3
        modifier.limit_method = "ANGLE"
    obj["runtime_layer"] = layer
    obj["component_role"] = name
    obj["material_preset_id"] = material
    return obj


def create_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    camera_data = bpy.data.cameras.new("C3_Layered_Common_Camera_Data")
    camera = bpy.data.objects.new("C3_Layered_Common_Camera", camera_data)
    scene.collection.objects.link(camera)
    target = Vector(CAMERA["target"])
    direction = Vector(CAMERA["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = CAMERA["orthographic_scale"]
    camera["camera_id"] = CAMERA["camera_id"]
    scene.camera = camera
    return camera


def build_components(
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    materials: dict[str, bpy.types.Material],
    orientation: str,
) -> list[bpy.types.Object]:
    body_w, body_d, body_h = BODY_SIZE_BU
    base_w, base_d, base_h = BASE_SIZE_BU
    cap_w, cap_d, cap_h = CAP_SIZE_BU
    body_bottom = base_h
    body_top = body_bottom + body_h
    body_center_z = body_bottom + body_h / 2.0
    side_w = 0.11
    front_y = -body_d / 2.0
    opening_w = MOUNT_GEOMETRY["opening_width_bu"]
    opening_h = MOUNT_GEOMETRY["opening_height_bu"]
    opening_bottom = MOUNT_GEOMETRY["opening_bottom_bu"]
    opening_center_z = opening_bottom + opening_h / 2.0
    recess_depth = MOUNT_GEOMETRY["recess_depth_bu"]
    rail_w = MOUNT_GEOMETRY["rail_width_bu"]
    frame_t = MOUNT_GEOMETRY["frame_thickness_bu"]
    components: list[bpy.types.Object] = []

    body_specs = [
        ("base_plinth", (0.0, 0.0, base_h / 2.0), (base_w, base_d, base_h), "powder_coated_steel", 0.022),
        ("carcass_left", (-(body_w - side_w) / 2.0, 0.0, body_center_z), (side_w, body_d, body_h), "powder_coated_steel", 0.022),
        ("carcass_right", ((body_w - side_w) / 2.0, 0.0, body_center_z), (side_w, body_d, body_h), "powder_coated_steel", 0.022),
        ("carcass_rear", (0.0, body_d / 2.0 - 0.045, body_center_z), (body_w - 2.0 * side_w, 0.09, body_h - 0.10), "powder_coated_steel", 0.018),
        ("top_cap", (0.0, 0.015, body_top + cap_h / 2.0), (cap_w, cap_d, cap_h), "powder_coated_steel", 0.022),
        ("bay_backplane", (0.0, front_y + recess_depth, opening_center_z), (opening_w, 0.035, opening_h), "molded_plastic_graphite", 0.008),
        ("bay_reveal_left", (-opening_w / 2.0 - 0.018, front_y + recess_depth / 2.0, opening_center_z), (0.036, recess_depth, opening_h), "molded_plastic_graphite", 0.006),
        ("bay_reveal_right", (opening_w / 2.0 + 0.018, front_y + recess_depth / 2.0, opening_center_z), (0.036, recess_depth, opening_h), "molded_plastic_graphite", 0.006),
        ("bay_reveal_floor", (0.0, front_y + recess_depth / 2.0, opening_bottom - 0.018), (opening_w, recess_depth, 0.036), "molded_plastic_graphite", 0.006),
        ("bay_reveal_ceiling", (0.0, front_y + recess_depth / 2.0, opening_bottom + opening_h + 0.018), (opening_w, recess_depth, 0.036), "molded_plastic_graphite", 0.006),
    ]
    for role, center, size, material, bevel in body_specs:
        components.append(add_component(
            collection,
            root,
            materials,
            name=f"C3_{orientation}_{role}",
            center=center,
            size=size,
            material=material,
            layer="body",
            bevel=bevel,
        ))

    rail_y = front_y - 0.034
    foreground_specs = [
        ("mount_rail_left", (-opening_w / 2.0 - rail_w / 2.0, rail_y, opening_center_z), (rail_w, 0.050, opening_h + 2.0 * frame_t), "anodized_aluminum", 0.010),
        ("mount_rail_right", (opening_w / 2.0 + rail_w / 2.0, rail_y, opening_center_z), (rail_w, 0.050, opening_h + 2.0 * frame_t), "anodized_aluminum", 0.010),
        ("mount_frame_header", (0.0, rail_y, opening_bottom + opening_h + frame_t / 2.0), (opening_w + 2.0 * rail_w, 0.050, frame_t), "anodized_aluminum", 0.010),
        ("mount_frame_sill", (0.0, rail_y, opening_bottom - frame_t / 2.0), (opening_w + 2.0 * rail_w, 0.050, frame_t), "anodized_aluminum", 0.010),
    ]
    for role, center, size, material, bevel in foreground_specs:
        components.append(add_component(
            collection,
            root,
            materials,
            name=f"C3_{orientation}_{role}",
            center=center,
            size=size,
            material=material,
            layer="foreground-frame",
            bevel=bevel,
        ))

    u_height = opening_h / RACK_CAPACITY_U
    marker_h = MOUNT_GEOMETRY["u_marker_height_bu"]
    marker_x = opening_w / 2.0 + rail_w / 2.0
    for u_index in range(RACK_CAPACITY_U):
        marker_z = opening_bottom + (u_index + 0.5) * u_height
        for side, x in (("left", -marker_x), ("right", marker_x)):
            components.append(add_component(
                collection,
                root,
                materials,
                name=f"C3_{orientation}_u{u_index + 1}_{side}_marker",
                center=(x, rail_y - 0.030, marker_z),
                size=(rail_w * 0.58, 0.018, marker_h),
                material="molded_plastic_steel_blue",
                layer="foreground-frame",
                bevel=0.003,
            ))
    return components


def runtime_public_url(path: Path) -> str:
    return "/assets/runtime/equipment/compact-rack/" + PACKAGE["package_revision"] + "/" + path.name


def representation(layer: str, orientation: str, resolution: str) -> dict[str, Any]:
    pixel_scale = REPRESENTATION_SCALES[resolution]
    path = OUTPUTS[f"runtime_{layer}_{orientation}_{resolution}"]
    return {
        "layer": layer,
        "resolution": resolution,
        "pixel_scale": pixel_scale,
        "texture_key": (
            f"llm.asset::{PACKAGE['stable_asset_id']}::{PACKAGE['package_revision']}::"
            f"{orientation}::{layer}::{resolution}"
        ),
        "public_url": runtime_public_url(path),
        "sha256": sha256(path),
        "dimensions": [value * pixel_scale for value in CANVAS_PIXELS_1X],
    }


def predecessor_metadata(orientation: str) -> dict[str, Any]:
    path = PREDECESSOR_ROOT / f"equipment_compact-rack_{orientation}_c3-b-r01p02.metadata.json"
    if not path.is_file():
        raise FileNotFoundError(f"Required predecessor metadata is missing: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def build_runtime_records() -> dict[str, Any]:
    orientations: list[dict[str, Any]] = []
    for orientation in ORIENTATIONS:
        body_representations = [representation("body", orientation, resolution) for resolution in REPRESENTATION_SCALES]
        foreground_representations = [
            representation("foreground-frame", orientation, resolution)
            for resolution in REPRESENTATION_SCALES
        ]
        metadata = copy.deepcopy(predecessor_metadata(orientation))
        metadata.update({
            "stable_asset_id": PACKAGE["stable_asset_id"],
            "visual_key": PACKAGE["visual_key"],
            "package_revision": PACKAGE["package_revision"],
            "candidate_key": PACKAGE["candidate_key"],
            "orientation": orientation,
            "rack_mount": {
                "capacity_u": RACK_CAPACITY_U,
                "coordinate_space": PACKAGE["mount_coordinate_space"],
                "mount_bays_1x": MOUNT_BAYS_1X[orientation],
            },
            "layer_composition": {
                "order": ["body", "mounted-servers", "foreground-frame"],
                "body_representations": body_representations,
                "foreground_representations": foreground_representations,
            },
            "source_metadata": {
                "path": str(OUTPUTS["blend"]),
                "sha256": sha256(OUTPUTS["blend"]),
                "successor_of": "equipment/compact-rack.c3-b-r01p02",
            },
        })
        write_json(OUTPUTS[f"metadata_{orientation}"], metadata)
        orientations.append({
            "orientation": orientation,
            "metadata_public_url": runtime_public_url(OUTPUTS[f"metadata_{orientation}"]),
            "representations": body_representations,
            "foreground_representations": foreground_representations,
        })

    manifest = {
        "schema_version": "1.1.0",
        "record_type": "runtime-package-manifest",
        "stable_asset_id": PACKAGE["stable_asset_id"],
        "visual_key": PACKAGE["visual_key"],
        "package_revision": PACKAGE["package_revision"],
        "candidate_key": PACKAGE["candidate_key"],
        "status": "accepted",
        "logical_pixel_unit": "1x-pixel",
        "tile_basis_1x": TILE_BASIS_1X,
        "logical_footprint": PACKAGE["logical_footprint"],
        "default_resolution": "1x",
        "master_runtime_allowed": False,
        "layer_composition_order": ["body", "mounted-servers", "foreground-frame"],
        "orientations": orientations,
    }
    write_json(OUTPUTS["manifest"], manifest)
    runtime_index = {
        "schema_version": 1,
        "record_type": "runtime-handoff-index",
        "stable_asset_id": PACKAGE["stable_asset_id"],
        "visual_key": PACKAGE["visual_key"],
        "content_kind": "server-rack",
        "package_revision": PACKAGE["package_revision"],
        "candidate_key": PACKAGE["candidate_key"],
        "logical_footprint": PACKAGE["logical_footprint"],
        "default_resolution": "1x",
        "runtime_deployed": True,
        "manifest": {
            "path": str(OUTPUTS["manifest"]),
            "public_url": runtime_public_url(OUTPUTS["manifest"]),
            "sha256": sha256(OUTPUTS["manifest"]),
        },
        "orientations": orientations,
        "depth_order_contract": "shared-world-depth-Y-X-then-stable-ID",
        "shadow_contract": "S2-separate-eight-ring-normal-source-over",
    }
    write_json(OUTPUTS["runtime_index"], runtime_index)
    return manifest


def build() -> None:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.data.scenes.new("C3_CompactRack_Layered_R02P01")
    bpy.context.window.scene = scene
    configure_main_scene(scene, revision="C3-B-R02P01", rig=COMMON_RIG_R2)
    scene.render.resolution_x, scene.render.resolution_y = CANVAS_PIXELS_MASTER
    scene["stable_asset_id"] = PACKAGE["stable_asset_id"]
    scene["visual_key"] = PACKAGE["visual_key"]
    scene["package_revision"] = PACKAGE["package_revision"]
    scene["logical_footprint"] = "1x1"
    scene["rack_capacity_u"] = RACK_CAPACITY_U
    scene["layer_composition_order"] = "body,mounted-servers,foreground-frame"
    scene["floor_geometry"] = False
    scene["baked_floor_shadow"] = False
    create_camera(scene)
    add_common_rig(scene, rig=COMMON_RIG_R2)
    materials = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2-C3-LAYERED")

    orientation_objects: dict[str, list[bpy.types.Object]] = {}
    for orientation, orientation_definition in ORIENTATIONS.items():
        collection = bpy.data.collections.new(f"C3_Layered_{orientation}")
        scene.collection.children.link(collection)
        root = bpy.data.objects.new(f"C3_Layered_{orientation}_Root", None)
        collection.objects.link(root)
        root.location = (0.5, 0.5, 0.0)
        root.rotation_euler[2] = math.radians(orientation_definition["root_rotation_z_degrees"])
        root["orientation"] = orientation
        root["world_origin"] = [0.5, 0.5, 0.0]
        root["mount_bays_1x"] = json.dumps(MOUNT_BAYS_1X[orientation], separators=(",", ":"))
        orientation_objects[orientation] = build_components(collection, root, materials, orientation)

    all_objects = [obj for objects in orientation_objects.values() for obj in objects]
    for orientation in ORIENTATIONS:
        for layer in LAYERS:
            for candidate_orientation, objects in orientation_objects.items():
                for obj in objects:
                    obj.hide_render = candidate_orientation != orientation or obj["runtime_layer"] != layer
            master = OUTPUTS[f"master_{layer}_{orientation}"]
            render_scene(scene, master)
            normalize_rgba_png(master)
            downsample_runtime_rgba_box(
                master,
                OUTPUTS[f"runtime_{layer}_{orientation}_2x"],
                factor=2,
            )
            downsample_runtime_rgba_box(
                master,
                OUTPUTS[f"runtime_{layer}_{orientation}_1x"],
                factor=MASTER_SCALE,
            )

    for obj in all_objects:
        obj.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]))
    manifest = build_runtime_records()
    print(json.dumps({
        "status": "built",
        "package_revision": PACKAGE["package_revision"],
        "runtime_root": str(OUTPUT_ROOT),
        "orientations": len(manifest["orientations"]),
        "runtime_pngs": len(ORIENTATIONS) * len(LAYERS) * len(REPRESENTATION_SCALES),
    }, indent=2))


if __name__ == "__main__":
    build()
