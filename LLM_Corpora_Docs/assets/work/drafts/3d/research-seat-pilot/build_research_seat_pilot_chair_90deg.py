"""Build gate 4B by rigidly rotating the approved 4A chair without mesh edits."""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


SCRIPT_DIR = Path(__file__).resolve().parent
REVIEW_DIR = SCRIPT_DIR.parents[2] / "review" / "3d" / "research-seat-pilot"
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_chair import CHAIR_CONFIG
from research_seat_pilot_chair_rotation import (
    CHAIR_ROTATION_CONFIG,
    source_root_matrix_rows,
    target_root_matrix_rows,
)


SOURCE_CHAIR_BLEND = SCRIPT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
SOURCE_DESK_BLEND = SCRIPT_DIR / "research-seat-pilot_90deg-greybox_r01.blend"
BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_chair-desk_90deg-greybox_r02.blend"
CHAIR_RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_chair_90deg-greybox_r02.png"
COMBINED_RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_chair-desk_90deg-greybox_r02.png"
REVIEW_RENDER_PATH = REVIEW_DIR / "research-seat-pilot_chair-desk_90deg-greybox-review_r02.png"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def render_to(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def append_approved_chair_collection() -> bpy.types.Collection:
    with bpy.data.libraries.load(str(SOURCE_CHAIR_BLEND), link=False) as (source, target):
        if "CHAIR_0DEG_GREYBOX" not in source.collections:
            raise RuntimeError("Approved 4A source blend has no chair collection")
        target.collections = ["CHAIR_0DEG_GREYBOX"]
    collection = target.collections[0]
    bpy.context.scene.collection.children.link(collection)
    collection.name = "CHAIR_90DEG_GREYBOX_SAME_MESH"
    return collection


def main() -> None:
    if not SOURCE_CHAIR_BLEND.exists():
        raise FileNotFoundError(SOURCE_CHAIR_BLEND)
    if not SOURCE_DESK_BLEND.exists():
        raise FileNotFoundError(SOURCE_DESK_BLEND)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_DESK_BLEND))
    scene = bpy.context.scene
    source_camera_matrix = scene.camera.matrix_world.copy()
    source_camera_scale = scene.camera.data.ortho_scale
    chair_collection = append_approved_chair_collection()
    source_root = next(
        obj for obj in chair_collection.objects if obj.type == "EMPTY" and obj.name == "Chair_0deg_Root"
    )
    bpy.context.view_layer.update()
    source_root_matrix = source_root.matrix_world.copy()
    expected_source_root_matrix = Matrix(source_root_matrix_rows())
    if any(
        abs(source_root_matrix[row][column] - expected_source_root_matrix[row][column]) > 1e-6
        for row in range(4)
        for column in range(4)
    ):
        raise RuntimeError(f"Appended 4A root matrix mismatch: {source_root_matrix}")
    source_root.matrix_world = Matrix(target_root_matrix_rows())
    source_root.name = "Chair_90deg_RigidRoot"
    source_root["source_root_name"] = "Chair_0deg_Root"
    source_root["source_orientation_degrees"] = 0
    source_root["orientation_degrees"] = 90
    source_root["source_base_center"] = CHAIR_CONFIG["base_center"]
    source_root["target_base_center"] = [0.51, 1.04]
    source_root["source_facing_grid_direction"] = CHAIR_CONFIG["facing_grid_direction"]
    source_root["target_facing_grid_direction"] = [1, 0]
    source_root["rigid_transform_formula"] = CHAIR_ROTATION_CONFIG["formula"]
    source_root["rigid_transform_matrix"] = [value for row in CHAIR_ROTATION_CONFIG["matrix"] for value in row]
    source_root["mirror_used"] = False
    source_root["mesh_edit_after_source_load"] = False
    bpy.context.view_layer.update()

    scene["review_gate"] = "4B"
    scene["chair_asset_id"] = CHAIR_ROTATION_CONFIG["asset_id"]
    scene["chair_orientation_degrees"] = 90
    scene["chair_logical_footprint"] = [1, 2]
    scene["chair_source_0deg_blend"] = SOURCE_CHAIR_BLEND.name
    scene["chair_source_0deg_sha256"] = sha256_file(SOURCE_CHAIR_BLEND)
    scene["desk_source_90deg_blend"] = SOURCE_DESK_BLEND.name
    scene["desk_source_90deg_sha256"] = sha256_file(SOURCE_DESK_BLEND)
    scene["chair_rotation_formula"] = CHAIR_ROTATION_CONFIG["formula"]
    scene["chair_rotation_matrix"] = [value for row in CHAIR_ROTATION_CONFIG["matrix"] for value in row]
    scene["chair_mirror_used"] = False
    scene["chair_mesh_edit_after_source_load"] = False
    scene["chair_camera_matrix_unchanged"] = scene.camera.matrix_world == source_camera_matrix
    scene["chair_camera_scale_unchanged"] = scene.camera.data.ortho_scale == source_camera_scale
    scene["contains_mannequin"] = False
    scene["production_materials_applied"] = False
    scene["canonical_runtime_asset"] = False

    desk_collection = bpy.data.collections["MODEL_90DEG_GREYBOX_SAME_MESH"]
    guide_collection = bpy.data.collections["GUIDES_1X2_VALIDATION"]
    desk_collection.hide_render = True
    guide_collection.hide_render = True
    render_to(CHAIR_RENDER_PATH)

    desk_collection.hide_render = False
    render_to(COMBINED_RENDER_PATH)

    guide_collection.hide_render = False
    render_to(REVIEW_RENDER_PATH)
    guide_collection.hide_render = True

    scene.render.filepath = str(COMBINED_RENDER_PATH)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"CHAIR_4B_BLEND={BLEND_PATH}")
    print(f"CHAIR_4B_ISOLATED_RENDER={CHAIR_RENDER_PATH}")
    print(f"CHAIR_4B_COMBINED_RENDER={COMBINED_RENDER_PATH}")
    print(f"CHAIR_4B_REVIEW_RENDER={REVIEW_RENDER_PATH}")


if __name__ == "__main__":
    main()
