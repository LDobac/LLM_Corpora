"""Build, render, and record the deterministic C2 coffee-machine review candidates."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parents[3] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c2_coffee_machine_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    B1,
    CAMERA,
    CANDIDATES,
    CONTRACT,
    MATERIAL_MAPPING,
    ORIENTATIONS,
    OUTPUTS,
    SHADOW,
    SUPPORT_POINTS_LOCAL,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    configure_main_scene,
    downsample_rgba_box,
    make_material_inventory,
    normalize_rgba_png,
    render_scene,
    srgb_hex_to_linear_rgba,
)
from common_lookdev_r2_data import COMMON_RIG_R2, MATERIAL_PRESETS_R2  # noqa: E402


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def flatten_matrix(matrix: Any) -> list[float]:
    return [round(float(value), 9) for row in matrix for value in row]


def box_mesh(name: str, size: tuple[float, float, float]) -> bpy.types.Mesh:
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    ]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def mesh_fingerprint(mesh: bpy.types.Mesh) -> str:
    payload = {
        "vertices": [[round(float(v.co.x), 9), round(float(v.co.y), 9), round(float(v.co.z), 9)] for v in mesh.vertices],
        "polygons": [list(poly.vertices) for poly in mesh.polygons],
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest().upper()


def make_grey_material(name: str, color: str, roughness: float) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_mode"] = "greybox"
    material["production_material_authority"] = False
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = srgb_hex_to_linear_rgba(color)
    principled.inputs["Roughness"].default_value = roughness
    return material


def component_specs(candidate_key: str) -> list[dict[str, Any]]:
    c = CANDIDATES[candidate_key]
    body_w, body_d, body_h = c["body_size_bu"]
    base_w, base_d, base_h = c["base_size_bu"]
    top_w, top_d, top_h = c["top_size_bu"]
    panel_w, panel_d, panel_h = c["panel_size_bu"]
    display_w, display_d, display_h = c["display_size_bu"]
    bay_w, bay_d, bay_h = c["bay_size_bu"]
    tray_w, tray_d, tray_h = c["tray_size_bu"]
    body_bottom = base_h
    body_top = body_bottom + body_h
    front_y = -body_d / 2.0
    specs = [
        {"name": "base_plinth", "center": (0.0, 0.0, base_h / 2.0), "size": (base_w, base_d, base_h), "role": "dark_structure", "readability": "silhouette-base"},
        {"name": "outer_body", "center": (0.0, 0.0, body_bottom + body_h / 2.0), "size": (body_w, body_d, body_h), "role": "outer_body", "readability": "primary-mass"},
        {"name": "top_cap", "center": (0.0, 0.015, body_top + top_h / 2.0), "size": (top_w, top_d, top_h), "role": "dark_structure", "readability": "silhouette-crown"},
        {"name": "front_panel", "center": (0.0, front_y - panel_d / 2.0 - 0.003, body_top - 0.25), "size": (panel_w, panel_d, panel_h), "role": "dark_structure", "readability": "front-panel"},
        {"name": "display", "center": (0.0, front_y - panel_d - display_d / 2.0 - 0.006, body_top - 0.19), "size": (display_w, display_d, display_h), "role": "display", "readability": "display-step"},
        {"name": "dispense_bay", "center": (0.0, front_y - bay_d / 2.0 - 0.004, body_bottom + 0.50), "size": (bay_w, bay_d, bay_h), "role": "inner_bay", "readability": "dispense-step"},
        {"name": "spout", "center": (0.0, front_y - bay_d - 0.035, body_bottom + 0.61), "size": (0.13, 0.070, 0.075), "role": "metal_trim", "readability": "dispense-function"},
        {"name": "tray", "center": (0.0, front_y - tray_d / 2.0 + 0.005, body_bottom + tray_h / 2.0), "size": (tray_w, tray_d, tray_h), "role": "metal_trim", "readability": "grounded-output-platform"},
        {"name": "tray_inset", "center": (0.0, front_y - tray_d / 2.0 - 0.020, body_bottom + tray_h + 0.006), "size": (tray_w - 0.08, tray_d - 0.055, 0.018), "role": "inner_bay", "readability": "tray-separation"},
    ]
    if candidate_key == "A":
        specs.extend([
            {"name": "shoulder_left", "center": (-body_w / 2.0 + 0.050, 0.0, body_top - 0.13), "size": (0.10, body_d + 0.025, 0.20), "role": "outer_body", "readability": "stepped-silhouette"},
            {"name": "shoulder_right", "center": (body_w / 2.0 - 0.050, 0.0, body_top - 0.13), "size": (0.10, body_d + 0.025, 0.20), "role": "outer_body", "readability": "stepped-silhouette"},
            {"name": "panel_divider", "center": (0.0, front_y - panel_d - 0.024, body_top - 0.325), "size": (panel_w - 0.06, 0.026, 0.024), "role": "metal_trim", "readability": "panel-bay-break"},
        ])
    else:
        rail_x = bay_w / 2.0 + 0.045
        specs.extend([
            {"name": "portal_left", "center": (-rail_x, front_y - bay_d - 0.018, body_bottom + 0.50), "size": (0.055, 0.034, bay_h + 0.13), "role": "metal_trim", "readability": "portal-frame"},
            {"name": "portal_right", "center": (rail_x, front_y - bay_d - 0.018, body_bottom + 0.50), "size": (0.055, 0.034, bay_h + 0.13), "role": "metal_trim", "readability": "portal-frame"},
            {"name": "portal_header", "center": (0.0, front_y - bay_d - 0.018, body_bottom + 0.50 + bay_h / 2.0 + 0.045), "size": (bay_w + 0.145, 0.034, 0.060), "role": "metal_trim", "readability": "portal-frame"},
        ])
    return specs


def create_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("C2_Common_Camera_Data")
    camera = bpy.data.objects.new("C2_Common_Camera", data)
    scene.collection.objects.link(camera)
    target = Vector(CAMERA["target"])
    direction = Vector(CAMERA["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = CAMERA["orthographic_scale"]
    camera["camera_id"] = CAMERA["camera_id"]
    camera["tile_pixels_1x"] = CAMERA["tile_pixels_1x"]
    camera["character_reference_height_pixels_1x"] = CAMERA["character_reference_height_pixels_1x"]
    scene.camera = camera
    return camera


def project_1x(scene: bpy.types.Scene, point: Vector) -> list[float]:
    normalized = world_to_camera_view(scene, scene.camera, point)
    return [round(float(normalized.x) * CAMERA["render_pixels_1x"][0], 6), round((1.0 - float(normalized.y)) * CAMERA["render_pixels_1x"][1], 6)]


def build() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.data.scenes.new("C2_CoffeeMachine_R01")
    bpy.context.window.scene = scene
    configure_main_scene(scene, revision="C2-R01", rig=COMMON_RIG_R2)
    scene.render.resolution_x, scene.render.resolution_y = CAMERA["render_pixels_master_4x"]
    scene["calibration_id"] = CONTRACT["calibration_id"]
    scene["status"] = CONTRACT["status"]
    scene["stable_asset_id"] = "PROPOSED-ONLY:equipment/standalone-coffee-machine"
    scene["logical_footprint"] = "1x1"
    scene["mounting"] = CONTRACT["mounting"]
    scene["floor_geometry"] = False
    scene["baked_floor_shadow"] = False
    scene["engine_shadow_kernel"] = SHADOW["kernel"]
    scene["production_material_authority"] = False
    create_camera(scene)
    add_common_rig(scene, rig=COMMON_RIG_R2)

    r2_materials = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2-C2-CANDIDATE")
    grey_materials = {
        "outer_body": make_grey_material("C2_Grey_Primary", "#75838C", 0.78),
        "dark_structure": make_grey_material("C2_Grey_Dark", "#26343D", 0.84),
        "inner_bay": make_grey_material("C2_Grey_Recess", "#111A21", 0.88),
        "metal_trim": make_grey_material("C2_Grey_Trim", "#A7B4BB", 0.56),
        "display": make_grey_material("C2_Grey_Display", "#496577", 0.68),
    }
    role_to_r2 = {role: r2_materials[preset] for role, preset in MATERIAL_MAPPING.items() if role in grey_materials}

    collections: dict[tuple[str, str], bpy.types.Collection] = {}
    objects: dict[tuple[str, str], list[bpy.types.Object]] = {}
    shared_meshes: dict[tuple[str, str], bpy.types.Mesh] = {}
    for candidate_key in CANDIDATES:
        specs = component_specs(candidate_key)
        for spec in specs:
            shared_meshes[(candidate_key, spec["name"])] = box_mesh(f"C2_{candidate_key}_{spec['name']}", tuple(spec["size"]))
        for orientation_key, orientation in ORIENTATIONS.items():
            collection = bpy.data.collections.new(f"C2_{candidate_key}_{orientation_key}")
            scene.collection.children.link(collection)
            collections[(candidate_key, orientation_key)] = collection
            root = bpy.data.objects.new(f"C2_{candidate_key}_{orientation_key}_Root", None)
            collection.objects.link(root)
            root.location = orientation["pivot_bu"]
            root.rotation_euler[2] = math.radians(orientation["root_rotation_z_degrees"])
            root["candidate_key"] = candidate_key
            root["orientation"] = orientation_key
            root["rigid_formula"] = ",".join(orientation["rigid_formula"])
            root["stable_asset_id"] = False
            created: list[bpy.types.Object] = []
            for spec in specs:
                obj = bpy.data.objects.new(f"C2_{candidate_key}_{orientation_key}_{spec['name']}", shared_meshes[(candidate_key, spec["name"])] )
                collection.objects.link(obj)
                obj.parent = root
                obj.location = spec["center"]
                obj.data.materials.append(role_to_r2[spec["role"]])
                modifier = obj.modifiers.new("B1_C2_Bevel", type="BEVEL")
                modifier.width = min(B1["default_bu"], min(spec["size"]) * B1["maximum_fraction_of_local_thickness"])
                modifier.segments = B1["segments"]
                modifier.limit_method = "ANGLE"
                obj["component_role"] = spec["name"]
                obj["readability_role"] = spec["readability"]
                obj["material_role"] = spec["role"]
                obj["material_preset_id"] = MATERIAL_MAPPING[spec["role"]]
                obj["material_assignment_status"] = MATERIAL_MAPPING["assignment_status"]
                obj["bevel_tier"] = "B1"
                obj["bevel_width_bu"] = modifier.width
                created.append(obj)
            objects[(candidate_key, orientation_key)] = created

    all_collections = list(collections.values())

    def select_collection(selected: bpy.types.Collection) -> None:
        for collection in all_collections:
            collection.hide_render = collection != selected

    def assign_mode(selected_objects: list[bpy.types.Object], mode: str) -> None:
        for obj in selected_objects:
            obj.data.materials.clear()
            role = obj["material_role"]
            obj.data.materials.append(grey_materials[role] if mode == "greybox" else role_to_r2[role])

    for candidate_key in CANDIDATES:
        for orientation_key in ORIENTATIONS:
            collection = collections[(candidate_key, orientation_key)]
            selected_objects = objects[(candidate_key, orientation_key)]
            select_collection(collection)
            assign_mode(selected_objects, "greybox")
            render_scene(scene, OUTPUTS[f"greybox_master_{candidate_key}_{orientation_key}"])
            normalize_rgba_png(OUTPUTS[f"greybox_master_{candidate_key}_{orientation_key}"])
            downsample_rgba_box(OUTPUTS[f"greybox_master_{candidate_key}_{orientation_key}"], OUTPUTS[f"greybox_1x_{candidate_key}_{orientation_key}"], factor=4)
            assign_mode(selected_objects, "r2")
            render_scene(scene, OUTPUTS[f"r2_master_{candidate_key}_{orientation_key}"])
            normalize_rgba_png(OUTPUTS[f"r2_master_{candidate_key}_{orientation_key}"])
            downsample_rgba_box(OUTPUTS[f"r2_master_{candidate_key}_{orientation_key}"], OUTPUTS[f"r2_1x_{candidate_key}_{orientation_key}"], factor=4)

    for collection in all_collections:
        collection.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]))

    camera_matrix = flatten_matrix(scene.camera.matrix_world)
    manifest: dict[str, Any] = {
        "schema_version": 1,
        "calibration_id": CONTRACT["calibration_id"],
        "revision": CONTRACT["candidate_revision"],
        "status": CONTRACT["status"],
        "stable_asset_id": None,
        "stable_asset_id_proposal": CONTRACT["stable_asset_id_proposal"],
        "recommended_candidate": CONTRACT["recommended_candidate"],
        "approval_boundary": CONTRACT["approval_boundary"],
        "authority_inputs": {key: {**value, "path": str(value["path"]), "sha256_current": sha256(value["path"])} for key, value in AUTHORITY_INPUTS.items()},
        "camera": {**CAMERA, "matrix_world": camera_matrix},
        "lookdev": {
            "revision": "R2",
            "scope": "scoped-common-candidate-not-production-authority",
            "material_mapping": MATERIAL_MAPPING,
            "self_ao": CONTRACT["self_ao"],
        },
        "shadow": SHADOW,
        "candidates": {},
        "outputs": {},
        "blend": {"path": str(OUTPUTS["blend"]), "sha256": sha256(OUTPUTS["blend"])},
        "not_approved": ["approved-record", "stable-asset-or-content-id", "catalog-promotion", "runtime-copy", "Phaser-registration", "production-material-authority", "mass-production"],
    }
    for candidate_key in CANDIDATES:
        candidate_record: dict[str, Any] = {"definition": CANDIDATES[candidate_key], "orientations": {}}
        for orientation_key, orientation in ORIENTATIONS.items():
            collection = collections[(candidate_key, orientation_key)]
            root = next(obj for obj in collection.objects if obj.type == "EMPTY")
            component_records = []
            for obj in sorted(objects[(candidate_key, orientation_key)], key=lambda item: item["component_role"]):
                component_records.append({
                    "component_role": obj["component_role"],
                    "mesh_name": obj.data.name,
                    "mesh_fingerprint": mesh_fingerprint(obj.data),
                    "local_matrix": flatten_matrix(obj.matrix_local),
                    "material_role": obj["material_role"],
                    "material_preset_id": obj["material_preset_id"],
                    "bevel_tier": obj["bevel_tier"],
                    "bevel_width_bu": round(float(obj["bevel_width_bu"]), 9),
                })
            support_world = [root.matrix_world @ Vector(point) for point in SUPPORT_POINTS_LOCAL]
            support_pixels = [project_1x(scene, point) for point in support_world]
            depth_index = max(range(len(support_world)), key=lambda index: support_world[index].x + support_world[index].y)
            origin_pixels = project_1x(scene, root.matrix_world @ Vector((0.0, 0.0, 0.0)))
            xs = [point[0] for point in support_pixels]
            ys = [point[1] for point in support_pixels]
            shadow_center = [round((min(xs) + max(xs)) / 2.0 + 1.0, 6), round(max(ys) + 2.0, 6)]
            candidate_record["orientations"][orientation_key] = {
                "root_rotation_z_degrees": orientation["root_rotation_z_degrees"],
                "root_world_matrix": flatten_matrix(root.matrix_world),
                "root_pivot_bu": orientation["pivot_bu"],
                "rigid_formula": orientation["rigid_formula"],
                "logical_footprint": CONTRACT["logical_footprint"],
                "components": component_records,
                "ground_support_points_world_bu": [[round(float(v), 9) for v in point] for point in support_world],
                "ground_support_points_pixels_1x": support_pixels,
                "origin_pixels_1x": origin_pixels,
                "footprint_polygon_pixels_1x": [[origin_pixels[0], origin_pixels[1] - 16.0], [origin_pixels[0] + 32.0, origin_pixels[1]], [origin_pixels[0], origin_pixels[1] + 16.0], [origin_pixels[0] - 32.0, origin_pixels[1]]],
                "depth_anchor": {"support_index": depth_index, "world_bu": [round(float(v), 9) for v in support_world[depth_index]], "pixels_1x": support_pixels[depth_index]},
                "engine_shadow": {**SHADOW, "center_pixels_1x": shadow_center, "radius_pixels_1x": [round((max(xs) - min(xs)) / 2.0, 6), 3.0]},
                "camera_matrix_world": camera_matrix,
            }
        manifest["candidates"][candidate_key] = candidate_record
    for candidate_key in CANDIDATES:
        for orientation_key in ORIENTATIONS:
            for mode in ("greybox", "r2"):
                for scale in ("master", "1x"):
                    key = f"{mode}_{scale}_{candidate_key}_{orientation_key}" if scale == "1x" else f"{mode}_master_{candidate_key}_{orientation_key}"
                    path = OUTPUTS[key]
                    manifest["outputs"][key] = {"path": str(path), "sha256": sha256(path)}
    OUTPUTS["scene_manifest"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "outputs": len(manifest["outputs"])}, indent=2))


if __name__ == "__main__":
    build()
