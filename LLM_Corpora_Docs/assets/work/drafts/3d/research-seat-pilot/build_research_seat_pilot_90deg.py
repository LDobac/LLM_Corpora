"""Rotate the approved stage-2 mesh as one rigid assembly and render stage 3."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


SCRIPT_DIR = Path(__file__).resolve().parent
REVIEW_DIR = SCRIPT_DIR.parents[2] / "review" / "3d" / "research-seat-pilot"
SOURCE_BLEND = SCRIPT_DIR / "research-seat-pilot_0deg-greybox_r02.blend"
OUTPUT_BLEND = SCRIPT_DIR / "research-seat-pilot_90deg-greybox_r01.blend"
CLEAN_RENDER = SCRIPT_DIR / "research-seat-pilot_90deg-greybox_r01.png"
REVIEW_RENDER = REVIEW_DIR / "research-seat-pilot_90deg-greybox-footprint-review_r01.png"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_rotation import ROTATION_CONFIG, transform_matrix_rows


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def flattened_matrix(matrix: Matrix) -> list[float]:
    return [round(matrix[row][column], 9) for row in range(4) for column in range(4)]


def render_to(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main() -> None:
    if not SOURCE_BLEND.exists():
        raise FileNotFoundError(SOURCE_BLEND)
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    source_hash = sha256(SOURCE_BLEND)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND))

    scene = bpy.context.scene
    camera = scene.camera
    camera_matrix_before = flattened_matrix(camera.matrix_world)
    camera_scale_before = camera.data.ortho_scale
    model_collection = bpy.data.collections["MODEL_0DEG_GREYBOX"]
    guide_collection = bpy.data.collections["GUIDES_2X1_VALIDATION"]

    root = bpy.data.objects.new("RigidRotationRoot_0deg_to_90deg", None)
    scene.collection.objects.link(root)
    root.empty_display_type = "ARROWS"
    root.empty_display_size = 0.25
    root["operation"] = "single-rigid-transform-no-mesh-edit"
    root["formula"] = "x'=y; y'=2-x"
    root["source_center"] = ROTATION_CONFIG["source_center"]
    root["target_center"] = ROTATION_CONFIG["target_center"]
    root["mirror_used"] = False

    source_world_matrices: dict[str, list[float]] = {}
    for obj in list(model_collection.objects) + list(guide_collection.objects):
        source_world = obj.matrix_world.copy()
        source_world_matrices[obj.name] = flattened_matrix(source_world)
        obj.parent = root
        obj.matrix_parent_inverse = Matrix.Identity(4)
        obj.matrix_basis = source_world

    rigid_transform = Matrix(transform_matrix_rows())
    root.matrix_world = rigid_transform
    root["matrix_rows"] = json.dumps(transform_matrix_rows(), separators=(",", ":"))
    root["source_object_world_matrices"] = json.dumps(source_world_matrices, sort_keys=True, separators=(",", ":"))

    model_collection.name = "MODEL_90DEG_GREYBOX_SAME_MESH"
    guide_collection.name = "GUIDES_1X2_VALIDATION"
    scene["asset_id"] = "pilot/research-seat-l-desk-greybox-90deg"
    scene["orientation_degrees"] = 90
    scene["logical_footprint"] = [1, 2]
    scene["source_0deg_blend"] = str(SOURCE_BLEND)
    scene["source_0deg_sha256"] = source_hash
    scene["rotation_formula"] = "[y, 2-x]"
    scene["inverse_rotation_formula"] = "[2-y, x]"
    scene["mirror_used"] = False
    scene["mesh_edit_after_source_load"] = False
    scene["camera_matrix_unchanged"] = flattened_matrix(camera.matrix_world) == camera_matrix_before
    scene["camera_scale_unchanged"] = camera.data.ortho_scale == camera_scale_before

    guide_collection.hide_render = True
    render_to(CLEAN_RENDER)
    guide_collection.hide_render = False
    render_to(REVIEW_RENDER)

    scene.render.filepath = str(CLEAN_RENDER)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND), check_existing=False)
    print(f"SOURCE_0DEG_SHA256={source_hash}")
    print(f"CAMERA_MATRIX_UNCHANGED={scene['camera_matrix_unchanged']}")
    print(f"CAMERA_SCALE_UNCHANGED={scene['camera_scale_unchanged']}")
    print(f"PILOT_90_BLEND={OUTPUT_BLEND}")
    print(f"PILOT_90_CLEAN_RENDER={CLEAN_RENDER}")
    print(f"PILOT_90_REVIEW_RENDER={REVIEW_RENDER}")


if __name__ == "__main__":
    main()
