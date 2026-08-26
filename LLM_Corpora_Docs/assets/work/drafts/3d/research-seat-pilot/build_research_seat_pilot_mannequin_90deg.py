"""Build gate-4C 90-degree scene by one rigid transform of desk, chair, and mannequin."""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_rotation import transform_matrix_rows


SOURCE_BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend"
APPROVED_90DEG_REFERENCE = SCRIPT_DIR / "research-seat-pilot_chair-desk_90deg-greybox_r02.blend"
BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.blend"
RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.png"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def parent_top_level_objects(collection: bpy.types.Collection, root: bpy.types.Object) -> None:
    for obj in collection.all_objects:
        if obj.parent is None and obj != root:
            obj.parent = root


def main() -> None:
    if not SOURCE_BLEND_PATH.exists():
        raise FileNotFoundError(SOURCE_BLEND_PATH)
    if not APPROVED_90DEG_REFERENCE.exists():
        raise FileNotFoundError(APPROVED_90DEG_REFERENCE)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND_PATH))
    scene = bpy.context.scene
    camera_matrix = scene.camera.matrix_world.copy()
    camera_scale = scene.camera.data.ortho_scale

    desk_collection = bpy.data.collections["MODEL_0DEG_GREYBOX"]
    chair_collection = bpy.data.collections["CHAIR_0DEG_GREYBOX"]
    mannequin_collection = bpy.data.collections["MANNEQUIN_SEATED_CONTACT_0DEG"]
    guide_collection = bpy.data.collections["GUIDES_2X1_VALIDATION"]
    chair_root = bpy.data.objects["Chair_0deg_Root"]
    mannequin_root = bpy.data.objects["Mannequin_0deg_SeatedContact_Root"]

    assembly_root = bpy.data.objects.new("Gate4C_Assembly_0deg_to_90deg_RigidRoot", None)
    scene.collection.objects.link(assembly_root)
    assembly_root["members"] = "approved-desk-approved-chair-seated-contact-mannequin"
    assembly_root["source_orientation_degrees"] = 0
    assembly_root["target_orientation_degrees"] = 90
    assembly_root["rigid_transform_formula"] = "x'=y; y'=2-x; z'=z"
    assembly_root["rigid_transform_matrix"] = [
        value for row in transform_matrix_rows() for value in row
    ]
    assembly_root["manual_screen_offset"] = [0.0, 0.0]
    assembly_root["direction_specific_repose"] = False
    assembly_root["direction_specific_mesh_edit"] = False

    parent_top_level_objects(desk_collection, assembly_root)
    chair_root.parent = assembly_root
    mannequin_root.parent = assembly_root
    assembly_root.matrix_world = Matrix(transform_matrix_rows())

    guide_root = bpy.data.objects.new("Gate4C_Guides_0deg_to_90deg_RigidRoot", None)
    scene.collection.objects.link(guide_root)
    parent_top_level_objects(guide_collection, guide_root)
    guide_root.matrix_world = Matrix(transform_matrix_rows())
    guide_collection.hide_render = True

    desk_collection.name = "MODEL_90DEG_GREYBOX_SAME_MESH_GATE4C"
    chair_collection.name = "CHAIR_90DEG_GREYBOX_SAME_MESH_GATE4C"
    mannequin_collection.name = "MANNEQUIN_SEATED_CONTACT_90DEG_SAME_MESH"
    guide_collection.name = "GUIDES_1X2_VALIDATION_GATE4C"
    chair_root.name = "Chair_90deg_RigidRoot_Gate4C"
    mannequin_root.name = "Mannequin_90deg_SeatedContact_RigidRoot"
    mannequin_root["source_root_name"] = "Mannequin_0deg_SeatedContact_Root"
    mannequin_root["orientation_degrees"] = 90
    mannequin_root["facing_grid_direction"] = [1, 0]

    bpy.context.view_layer.update()
    if scene.camera.matrix_world != camera_matrix or scene.camera.data.ortho_scale != camera_scale:
        raise RuntimeError("Gate 4C rigid assembly rotation changed the fixed camera")

    scene["review_gate"] = "4C"
    scene["mannequin_orientation_degrees"] = 90
    scene["logical_footprint"] = [1, 2]
    scene["source_0deg_blend"] = SOURCE_BLEND_PATH.name
    scene["source_0deg_sha256"] = sha256_file(SOURCE_BLEND_PATH)
    scene["approved_90deg_furniture_reference"] = APPROVED_90DEG_REFERENCE.name
    scene["approved_90deg_furniture_reference_sha256"] = sha256_file(APPROVED_90DEG_REFERENCE)
    scene["whole_combination_single_rigid_transform"] = True
    scene["contains_mannequin"] = True
    scene["production_character"] = False
    scene["production_materials_applied"] = False
    scene["sit_idle_approved"] = False
    scene["work_approved"] = False
    scene["canonical_runtime_asset"] = False

    scene.render.filepath = str(RENDER_PATH)
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"MANNEQUIN_4C_90DEG_BLEND={BLEND_PATH}")
    print(f"MANNEQUIN_4C_90DEG_RENDER={RENDER_PATH}")


if __name__ == "__main__":
    main()
