"""Build, render, and record the deterministic C3 compact-rack candidates."""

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

from c3_compact_rack_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    BEVEL_TIERS,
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


def make_grey_material(name: str, color: str, roughness: float, alpha: float = 1.0) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_mode"] = "greybox"
    material["production_material_authority"] = False
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = srgb_hex_to_linear_rgba(color)
    principled.inputs["Roughness"].default_value = roughness
    principled.inputs["Alpha"].default_value = alpha
    if alpha < 1.0:
        material.surface_render_method = "DITHERED"
    return material


def component_specs(candidate_key: str) -> list[dict[str, Any]]:
    candidate = CANDIDATES[candidate_key]
    body_w, body_d, body_h = candidate["body_size_bu"]
    base_w, base_d, base_h = candidate["base_size_bu"]
    cap_w, cap_d, cap_h = candidate["cap_size_bu"]
    body_bottom = base_h
    body_center_z = body_bottom + body_h / 2.0
    body_top = body_bottom + body_h
    front_y = -body_d / 2.0
    side_w = 0.10 if candidate_key == "A" else 0.11
    specs: list[dict[str, Any]] = [
        {"name": "base_plinth", "center": (0.0, 0.0, base_h / 2.0), "size": (base_w, base_d, base_h), "role": "carcass", "tier": "B2", "layer": "carcass", "readability": "grounded-silhouette"},
        {"name": "carcass_left", "center": (-(body_w - side_w) / 2.0, 0.0, body_center_z), "size": (side_w, body_d, body_h), "role": "carcass", "tier": "B2", "layer": "carcass", "readability": "left-shell"},
        {"name": "carcass_right", "center": ((body_w - side_w) / 2.0, 0.0, body_center_z), "size": (side_w, body_d, body_h), "role": "carcass", "tier": "B2", "layer": "carcass", "readability": "right-shell"},
        {"name": "carcass_rear", "center": (0.0, body_d / 2.0 - 0.045, body_center_z), "size": (body_w - 2.0 * side_w, 0.09, body_h - 0.10), "role": "carcass", "tier": "B2", "layer": "carcass", "readability": "rear-depth-mass"},
        {"name": "top_cap", "center": (0.0, 0.015, body_top + cap_h / 2.0), "size": (cap_w, cap_d, cap_h), "role": "carcass", "tier": "B2", "layer": "carcass", "readability": "crown-silhouette"},
    ]

    rail_x = body_w / 2.0 - side_w - 0.005
    rail_z = body_bottom + body_h / 2.0
    rail_height = body_h - 0.16
    specs.extend([
        {"name": "rail_left", "center": (-rail_x, front_y - 0.032, rail_z), "size": (0.055, 0.055, rail_height), "role": "rail", "tier": "B1", "layer": "rail", "readability": "front-rail"},
        {"name": "rail_right", "center": (rail_x, front_y - 0.032, rail_z), "size": (0.055, 0.055, rail_height), "role": "rail", "tier": "B1", "layer": "rail", "readability": "front-rail"},
        {"name": "frame_top", "center": (0.0, front_y - 0.034, body_top - 0.07), "size": (body_w - 0.18, 0.050, 0.065), "role": "rail", "tier": "B1", "layer": "rail", "readability": "door-frame"},
        {"name": "frame_bottom", "center": (0.0, front_y - 0.034, body_bottom + 0.09), "size": (body_w - 0.18, 0.050, 0.065), "role": "rail", "tier": "B1", "layer": "rail", "readability": "door-frame"},
    ])

    module_count = candidate["module_count_visual"]
    available_h = body_h - 0.38
    gap = candidate["module_gap_bu"]
    module_h = (available_h - gap * (module_count - 1)) / module_count
    module_w = body_w - (0.29 if candidate_key == "A" else 0.25)
    module_d = body_d - 0.22
    first_z = body_bottom + 0.19 + module_h / 2.0
    for index in range(module_count):
        z = first_z + index * (module_h + gap)
        specs.append({
            "name": f"module_{index + 1}",
            "center": (0.0, -0.015, z),
            "size": (module_w, module_d, module_h),
            "role": "module" if index % 2 == 0 else "module_accent",
            "tier": "B1",
            "layer": "module",
            "readability": "structural-module-mass",
        })
        specs.append({
            "name": f"module_lip_{index + 1}",
            "center": (0.0, front_y - 0.082 if candidate_key == "A" else front_y + 0.048, z),
            "size": (module_w - 0.045, 0.055, min(0.065, module_h * 0.32)),
            "role": "module_accent",
            "tier": "B1",
            "layer": "module",
            "readability": "structural-module-fascia-in-front-of-glass" if candidate_key == "A" else "module-depth-step-behind-glass",
        })

    glass_height = body_h - 0.34
    glass_z = body_bottom + 0.17 + glass_height / 2.0
    if candidate_key == "A":
        spine_x = 0.0
        specs.append({"name": "center_spine", "center": (spine_x, front_y - 0.040, rail_z), "size": (0.050, 0.050, rail_height), "role": "rail", "tier": "B1", "layer": "rail", "readability": "split-spine"})
        pane_w = (body_w - 0.29) / 2.0
        pane_x = pane_w / 2.0 + 0.035
        for side, x in (("left", -pane_x), ("right", pane_x)):
            specs.append({"name": f"glass_{side}", "center": (x, front_y - 0.064, glass_z), "size": (pane_w, 0.025, glass_height), "role": "glass", "tier": "B1", "layer": "glass", "readability": "split-frosted-door"})
    else:
        specs.append({"name": "glass_full", "center": (0.0, front_y - 0.064, glass_z), "size": (body_w - 0.24, 0.025, glass_height), "role": "glass", "tier": "B1", "layer": "glass", "readability": "full-frosted-door"})
        specs.extend([
            {"name": "frame_header", "center": (0.0, front_y - 0.072, body_top - 0.18), "size": (body_w - 0.18, 0.040, 0.070), "role": "rail", "tier": "B1", "layer": "rail", "readability": "continuous-frame"},
            {"name": "frame_sill", "center": (0.0, front_y - 0.072, body_bottom + 0.20), "size": (body_w - 0.18, 0.040, 0.070), "role": "rail", "tier": "B1", "layer": "rail", "readability": "continuous-frame"},
        ])
    return specs


def create_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("C3_Common_Camera_Data")
    camera = bpy.data.objects.new("C3_Common_Camera", data)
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
    scene = bpy.data.scenes.new("C3_CompactRack_R01")
    bpy.context.window.scene = scene
    configure_main_scene(scene, revision="C3-R01", rig=COMMON_RIG_R2)
    scene.render.resolution_x, scene.render.resolution_y = CAMERA["render_pixels_master_4x"]
    scene["calibration_id"] = CONTRACT["calibration_id"]
    scene["status"] = CONTRACT["status"]
    scene["stable_asset_id"] = "PROPOSED-ONLY:equipment/compact-rack"
    scene["logical_footprint"] = "1x1"
    scene["floor_geometry"] = False
    scene["baked_floor_shadow"] = False
    scene["engine_shadow_kernel"] = SHADOW["kernel"]
    scene["production_material_authority"] = False
    scene["slot_semantics"] = CONTRACT["slot_semantics"]
    create_camera(scene)
    add_common_rig(scene, rig=COMMON_RIG_R2)

    r2_materials = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2-C3-CANDIDATE")
    grey_materials = {
        "carcass": make_grey_material("C3_Grey_Carcass", "#4D5A63", 0.82),
        "rail": make_grey_material("C3_Grey_Rail", "#ABB8BF", 0.58),
        "module": make_grey_material("C3_Grey_Module", "#151E25", 0.86),
        "module_accent": make_grey_material("C3_Grey_ModuleAccent", "#334B5B", 0.76),
        "glass": make_grey_material("C3_Grey_Glass", "#5B7E8F", 0.70, alpha=0.58),
    }
    role_to_r2 = {role: r2_materials[preset] for role, preset in MATERIAL_MAPPING.items() if role != "assignment_status"}

    collections: dict[tuple[str, str], bpy.types.Collection] = {}
    objects: dict[tuple[str, str], list[bpy.types.Object]] = {}
    shared_meshes: dict[tuple[str, str], bpy.types.Mesh] = {}
    specs_by_candidate = {key: component_specs(key) for key in CANDIDATES}
    for candidate_key, specs in specs_by_candidate.items():
        for spec in specs:
            shared_meshes[(candidate_key, spec["name"])] = box_mesh(f"C3_{candidate_key}_{spec['name']}", tuple(spec["size"]))
        for orientation_key, orientation in ORIENTATIONS.items():
            collection = bpy.data.collections.new(f"C3_{candidate_key}_{orientation_key}")
            scene.collection.children.link(collection)
            collections[(candidate_key, orientation_key)] = collection
            root = bpy.data.objects.new(f"C3_{candidate_key}_{orientation_key}_Root", None)
            collection.objects.link(root)
            root.location = orientation["pivot_bu"]
            root.rotation_euler[2] = math.radians(orientation["root_rotation_z_degrees"])
            root["candidate_key"] = candidate_key
            root["orientation"] = orientation_key
            root["rigid_formula"] = ",".join(orientation["rigid_formula"])
            root["stable_asset_id"] = False
            created: list[bpy.types.Object] = []
            for spec in specs:
                obj = bpy.data.objects.new(f"C3_{candidate_key}_{orientation_key}_{spec['name']}", shared_meshes[(candidate_key, spec["name"])])
                collection.objects.link(obj)
                obj.parent = root
                obj.location = spec["center"]
                obj.data.materials.append(role_to_r2[spec["role"]])
                tier = BEVEL_TIERS[spec["tier"]]
                modifier = obj.modifiers.new(f"{spec['tier']}_C3_Bevel", type="BEVEL")
                modifier.width = min(tier["default_bu"], min(spec["size"]) * tier["max_thickness_fraction"])
                modifier.segments = tier["segments"]
                modifier.limit_method = "ANGLE"
                obj["component_role"] = spec["name"]
                obj["structural_layer"] = spec["layer"]
                obj["readability_role"] = spec["readability"]
                obj["material_role"] = spec["role"]
                obj["material_preset_id"] = MATERIAL_MAPPING[spec["role"]]
                obj["material_assignment_status"] = MATERIAL_MAPPING["assignment_status"]
                obj["bevel_tier"] = spec["tier"]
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
        "lookdev": {"revision": "R2", "scope": "scoped-common-candidate-not-production-authority", "material_mapping": MATERIAL_MAPPING, "self_ao": CONTRACT["self_ao"]},
        "shadow": SHADOW,
        "slot_semantics": CONTRACT["slot_semantics"],
        "candidates": {},
        "outputs": {},
        "blend": {"path": str(OUTPUTS["blend"]), "sha256": sha256(OUTPUTS["blend"])},
        "not_approved": ["approved-record", "stable-asset-or-content-id", "catalog-promotion", "runtime-copy", "Phaser-registration", "production-material-authority", "mass-production"],
    }
    for candidate_key in CANDIDATES:
        candidate_record: dict[str, Any] = {"definition": CANDIDATES[candidate_key], "component_specs": specs_by_candidate[candidate_key], "orientations": {}}
        for orientation_key, orientation in ORIENTATIONS.items():
            collection = collections[(candidate_key, orientation_key)]
            root = next(obj for obj in collection.objects if obj.type == "EMPTY")
            component_records = []
            for obj in sorted(objects[(candidate_key, orientation_key)], key=lambda item: item["component_role"]):
                component_records.append({
                    "component_role": obj["component_role"],
                    "structural_layer": obj["structural_layer"],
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
                    key = f"{mode}_{scale}_{candidate_key}_{orientation_key}"
                    path = OUTPUTS[key]
                    manifest["outputs"][key] = {"path": str(path), "sha256": sha256(path)}
    OUTPUTS["scene_manifest"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "outputs": len(manifest["outputs"])}, indent=2))


if __name__ == "__main__":
    build()
