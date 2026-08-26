"""Build and render the unapproved C1 2x2 sofa visual-gate package."""

from __future__ import annotations

import hashlib
import json
import math
import struct
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from c1_sofa_spec import (
    ASSETS_ROOT,
    BEVEL,
    CAMERA,
    COMPONENTS,
    FOOTPRINT,
    GREYBOX_MATERIALS,
    LOOKDEV_DIR,
    MATERIAL_CANDIDATES,
    NOT_APPROVED,
    OUTPUTS,
    PROPOSED_CATALOG_ID,
    REVISION,
    SHADOW_S2,
    STATUS,
)

sys.path.insert(0, str(LOOKDEV_DIR))
from common_lookdev_blender import (  # noqa: E402
    add_camera,
    add_common_rig,
    configure_main_scene,
    downsample_rgba_box,
    make_collection,
    make_material_inventory,
    normalize_rgba_png,
    render_scene,
    srgb_hex_to_linear_rgba,
)
from common_lookdev_r2_data import (  # noqa: E402
    COMMON_RIG_R2,
    MATERIAL_PRESETS_R2,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def clear_data() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_greybox_material(name: str, color: str, roughness: float) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_only"] = True
    material["material_role"] = "geometry-greybox"
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = srgb_hex_to_linear_rgba(color)
    principled.inputs["Roughness"].default_value = roughness
    return material


def box_mesh(name: str, size: list[float]) -> bpy.types.Mesh:
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    ]
    faces = [
        (0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
        (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7),
    ]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def mesh_hash(mesh: bpy.types.Mesh) -> str:
    digest = hashlib.sha256()
    for vertex in mesh.vertices:
        digest.update(struct.pack("<3d", *vertex.co))
    for polygon in mesh.polygons:
        digest.update(struct.pack("<I", len(polygon.vertices)))
        for index in polygon.vertices:
            digest.update(struct.pack("<I", index))
    return digest.hexdigest().upper()


def add_component(
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    definition: dict,
    material: bpy.types.Material,
) -> bpy.types.Object:
    obj = bpy.data.objects.new(definition["name"], box_mesh(definition["name"], definition["size"]))
    collection.objects.link(obj)
    obj.location = Vector(definition["center"]) - Vector(FOOTPRINT["pivot_bu"])
    obj.data.materials.append(material)
    obj["component_role"] = definition["role"]
    obj["material_role"] = definition["material_role"]
    obj["bevel_tier"] = definition["bevel"]
    default = BEVEL["width_bu"] if definition["bevel"] == "B3" else 0.022
    width = min(default, min(definition["size"]) * 0.25)
    bevel = obj.modifiers.new(f"{definition['bevel']}_Bevel", "BEVEL")
    bevel.width = width
    bevel.segments = BEVEL["segments"] if definition["bevel"] == "B3" else 3
    bevel.limit_method = "ANGLE"
    obj["bevel_width_bu"] = width
    obj.parent = root
    obj.matrix_parent_inverse.identity()
    return obj


def assign_materials(
    objects: list[bpy.types.Object],
    inventory: dict[str, bpy.types.Material],
    assignment: dict[str, str],
) -> None:
    for obj in objects:
        material_id = assignment[obj["material_role"]]
        obj.data.materials.clear()
        obj.data.materials.append(inventory[material_id])
        obj["material_preset_id"] = material_id


def local_matrix_rows(obj: bpy.types.Object) -> list[list[float]]:
    return [[round(value, 9) for value in row] for row in obj.matrix_local]


def projected_pixel(scene: bpy.types.Scene, world: Vector, scale: int = 1) -> list[float]:
    ndc = world_to_camera_view(scene, scene.camera, world)
    width, height = CAMERA[f"render_pixels_{scale}x"]
    return [round(ndc.x * width, 6), round((1.0 - ndc.y) * height, 6)]


def rotate_xy(point: tuple[float, float, float], orientation: str) -> Vector:
    vector = Vector(point)
    if orientation == "o000":
        return vector
    pivot = Vector(FOOTPRINT["pivot_bu"])
    rotation = Matrix.Rotation(math.radians(FOOTPRINT["o090_rotation_degrees"]), 4, "Z")
    return pivot + rotation @ (vector - pivot)


def render_variant(
    scene: bpy.types.Scene,
    root: bpy.types.Object,
    variant: str,
    orientation: str,
) -> dict[str, str]:
    root.rotation_euler[2] = 0.0 if orientation == "o000" else math.radians(FOOTPRINT["o090_rotation_degrees"])
    bpy.context.view_layer.update()
    master = OUTPUTS["blend"].parent / f"sofa_{REVISION}_{variant}_{orientation}_master-4x.png"
    one_x = OUTPUTS["blend"].parent / f"sofa_{REVISION}_{variant}_{orientation}_1x.png"
    render_scene(scene, master)
    normalize_rgba_png(master)
    downsample_rgba_box(master, one_x, factor=4)
    return {
        "master_4x": str(master),
        "master_4x_sha256": sha256(master),
        "one_x": str(one_x),
        "one_x_sha256": sha256(one_x),
    }


def main() -> None:
    clear_data()
    scene = bpy.context.scene
    scene.name = "C1_SOFA_2X2_VISUAL_GATE"
    configure_main_scene(scene, revision="C1-R01", rig=COMMON_RIG_R2)
    scene["asset_id_proposal"] = PROPOSED_CATALOG_ID
    scene["stable_asset_id"] = False
    scene["status"] = STATUS
    scene["logical_footprint_o000"] = "2,2"
    scene["logical_footprint_o090"] = "2,2"
    scene["rigid_transform_formula"] = "y,2-x,z"
    scene["rotation_pivot_bu"] = "1,1,0"
    scene["manual_screen_offset"] = "0,0"
    scene["common_lookdev_R2_authority"] = "scoped-input-only-not-production-authority"
    scene["body_png_contains_shadow"] = False
    scene["engine_shadow_contract"] = "S2-8-ring-separate-pass"
    scene["seat_count_or_character_rules"] = "out-of-scope"

    camera = add_camera(scene, revision="C1-R01")
    lights = add_common_rig(scene, rig=COMMON_RIG_R2)
    collection = make_collection(scene, "C1_SOFA_CANONICAL")
    root = bpy.data.objects.new("Root_C1_Sofa_2x2", None)
    collection.objects.link(root)
    root.location = FOOTPRINT["pivot_bu"]
    root["orientation_contract"] = "o000=0deg;o090=-90deg"
    root["non_production_candidate"] = True

    inventory = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2-C1")
    greybox_inventory = {
        "Greybox_Shell": make_greybox_material("Greybox_Shell", "#6B7580", 0.78),
        "Greybox_Cushion": make_greybox_material("Greybox_Cushion", "#B8C0C7", 0.90),
        "Greybox_Frame": make_greybox_material("Greybox_Frame", "#87919A", 0.60),
        "Greybox_Underbody": make_greybox_material("Greybox_Underbody", "#3B444D", 0.82),
    }
    objects = [
        add_component(collection, root, component, greybox_inventory[GREYBOX_MATERIALS[component["material_role"]]])
        for component in COMPONENTS
    ]

    mesh_hashes = {obj.name: mesh_hash(obj.data) for obj in objects}
    local_matrices = {obj.name: local_matrix_rows(obj) for obj in objects}
    greybox_outputs = {
        orientation: render_variant(scene, root, "greybox", orientation)
        for orientation in ("o000", "o090")
    }

    candidate_outputs: dict[str, dict[str, dict[str, str]]] = {}
    for candidate_id, candidate in MATERIAL_CANDIDATES.items():
        assign_materials(objects, inventory, candidate)
        candidate_outputs[candidate_id] = {
            orientation: render_variant(scene, root, candidate_id, orientation)
            for orientation in ("o000", "o090")
        }

    assign_materials(objects, inventory, MATERIAL_CANDIDATES["A"])
    root.rotation_euler[2] = 0.0
    bpy.context.view_layer.update()
    OUTPUTS["blend"].parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)

    orientation_metadata = {}
    canonical_depth_point = (1.0, 0.18, 0.0)
    footprint_corners = [(0.0, 0.0, 0.0), (2.0, 0.0, 0.0), (2.0, 2.0, 0.0), (0.0, 2.0, 0.0)]
    for orientation in ("o000", "o090"):
        orientation_metadata[orientation] = {
            "root_rotation_degrees": 0.0 if orientation == "o000" else FOOTPRINT["o090_rotation_degrees"],
            "origin_pixel_1x": projected_pixel(scene, Vector(FOOTPRINT["pivot_bu"])),
            "depth_anchor_pixel_1x": projected_pixel(scene, rotate_xy(canonical_depth_point, orientation)),
            "footprint_polygon_pixels_1x": [projected_pixel(scene, rotate_xy(point, orientation)) for point in footprint_corners],
            "shadow": SHADOW_S2,
        }

    authority_inputs = {
        "technical_spec": ASSETS_ROOT / "에셋_기술_규격.md",
        "production_rules": ASSETS_ROOT / "에셋_제작_규칙.md",
        "projection_approval": ASSETS_ROOT / "work" / "approved" / "reference" / "projection-technical-anchor_r03.approval.md",
        "scale_approval": ASSETS_ROOT / "work" / "approved" / "reference" / "scale-anchor_r01.approval.md",
        "common_r2_approval": ASSETS_ROOT / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "common_r2_data": LOOKDEV_DIR / "common_lookdev_r2_data.py",
        "runtime_contract": ASSETS_ROOT / "work" / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.md",
    }

    manifest = {
        "schema_version": 1,
        "revision": REVISION,
        "status": STATUS,
        "blend": str(OUTPUTS["blend"]),
        "scene": scene.name,
        "camera": {
            "name": camera.name,
            "type": camera.data.type,
            "orthographic_scale": camera.data.ortho_scale,
            "matrix_world": [[round(value, 9) for value in row] for row in camera.matrix_world],
        },
        "lights": sorted(light.name for light in lights.values()),
        "root": {
            "name": root.name,
            "location": list(root.location),
            "rotation_saved_degrees": [0.0, 0.0, 0.0],
        },
        "objects": [
            {
                "name": obj.name,
                "role": obj["component_role"],
                "mesh_sha256": mesh_hashes[obj.name],
                "local_matrix": local_matrices[obj.name],
                "material_saved": obj.data.materials[0].get("preset_id", obj.data.materials[0].name),
                "bevel_tier": obj["bevel_tier"],
                "bevel_width_bu": obj["bevel_width_bu"],
            }
            for obj in objects
        ],
        "floor_objects": [],
        "body_png_contains_shadow": False,
    }
    OUTPUTS["manifest"].write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    metadata = {
        "schema_version": 1,
        "asset_id_proposal": PROPOSED_CATALOG_ID,
        "stable_asset_id": False,
        "revision": REVISION,
        "status": STATUS,
        "recommended_candidate": "A",
        "candidate_count": len(MATERIAL_CANDIDATES),
        "candidate_definitions": MATERIAL_CANDIDATES,
        "logical_footprint": {"o000": [2, 2], "o090": [2, 2]},
        "physical_bounds_xy_bu": FOOTPRINT["bounds_xy_bu"],
        "rigid_transform": {
            "formula": FOOTPRINT["rigid_transform_formula"],
            "pivot_bu": FOOTPRINT["pivot_bu"],
            "manual_screen_offset": FOOTPRINT["manual_screen_offset"],
        },
        "camera": CAMERA,
        "bevel": BEVEL,
        "material_authority_boundary": "common-lookdev-R2-scoped-input-only-not-final-production-authority",
        "fabric_proxy": "R2 concrete_resin value/roughness reused as visual proxy; not production fabric authority",
        "self_ao": "R2 material-node AO",
        "engine_shadow": SHADOW_S2,
        "orientation_metadata": orientation_metadata,
        "mesh_hashes": mesh_hashes,
        "child_local_matrices": local_matrices,
        "greybox_outputs": greybox_outputs,
        "candidate_outputs": candidate_outputs,
        "source_scene": str(OUTPUTS["blend"]),
        "source_script": str(Path(__file__).resolve()),
        "authority_inputs": {
            key: {"path": str(path), "sha256": sha256(path)} for key, path in authority_inputs.items()
        },
        "approval_boundary": "visual-gate-only-stop-for-explicit-user-approval",
        "not_approved": NOT_APPROVED,
    }
    OUTPUTS["metadata"].write_text(json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"C1_SOFA_BLEND={OUTPUTS['blend']}")
    print(f"C1_SOFA_METADATA={OUTPUTS['metadata']}")
    print("C1_SOFA_BUILD=PASS")


if __name__ == "__main__":
    main()
