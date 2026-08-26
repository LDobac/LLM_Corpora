"""Render deterministic authoring masters from the approved Bridge Bay blend.

Run with Blender 5.1.  Masters stay under production-package and are never
part of the runtime package or public URL inventory.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "concept-b_bridge-bay-selected_r02.blend"
MASTER_DIR = HERE / "authoring-masters"
GEOMETRY_PATH = HERE / "bridge-bay-r02p01-projected-geometry.json"
ORIENTATIONS = {
    "o000": Matrix.Identity(4),
    "o090": Matrix(((0.0, 1.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 2.0), (0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0))),
}
STATES = {"approach": 10, "pre_sit": 20, "sit_out": 30, "work": 45, "exit_sit": 60, "depart": 75}
CHAIR_FRAMES = {"in": 45, "out": 30}
MASTER_SIZE = (1024, 820)


def set_visible(groups: set[str]) -> None:
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and obj.get("validation_group") in {"furniture", "chair", "character"}:
            obj.hide_render = obj.get("validation_group") not in groups


def render(path: Path) -> None:
    scene = bpy.context.scene
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = MASTER_SIZE
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {path}")


def projected_1x(scene: bpy.types.Scene, point: Vector) -> list[float]:
    coordinate = world_to_camera_view(scene, scene.camera, point)
    return [round(coordinate.x * 256.0, 6), round((1.0 - coordinate.y) * 205.0, 6)]


bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene = bpy.context.scene
system_root = bpy.data.objects["TF_B_Selected_System_Root"]
geometry: dict[str, object] = {
    "schema_version": 1,
    "source_blend": str(SOURCE),
    "master_canvas": list(MASTER_SIZE),
    "canvas_1x": [256, 205],
    "orientations": {},
}

for orientation, matrix in ORIENTATIONS.items():
    system_root.matrix_world = matrix
    scene.frame_set(45)
    bpy.context.view_layer.update()
    transform = system_root.matrix_world
    projected = {
        # Pixel-authoritative placement origin is a fixed world placement point.
        # It must not rotate with the authoring system root.
        "origin_1x": projected_1x(scene, Vector((1.5, 1.5, 0.0))),
        "footprint_center_1x": projected_1x(scene, transform @ Vector((1.0, 1.0, 0.0))),
        "static_depth_anchor_1x": projected_1x(scene, transform @ Vector((1.73, 1.92, 0.0))),
        "chair_depth_anchor_in_1x": projected_1x(scene, transform @ Vector((1.40, 0.90, 0.0))),
        "chair_depth_anchor_out_1x": projected_1x(scene, transform @ Vector((1.40, 0.60, 0.0))),
        "character_depth_anchor_1x": projected_1x(scene, transform @ Vector((1.195, 0.90, 0.0))),
    }
    geometry["orientations"][orientation] = projected

    set_visible({"furniture"})
    scene.frame_set(45)
    render(MASTER_DIR / f"static_{orientation}_master-4x.png")

    for position, frame in CHAIR_FRAMES.items():
        set_visible({"chair"})
        scene.frame_set(frame)
        render(MASTER_DIR / f"chair-{position}_{orientation}_master-4x.png")

    for state, frame in STATES.items():
        set_visible({"character"})
        scene.frame_set(frame)
        render(MASTER_DIR / f"character-{state}_{orientation}_master-4x.png")

        set_visible({"furniture", "chair", "character"})
        render(MASTER_DIR / f"composite-{state}_{orientation}_master-4x.png")

set_visible({"furniture", "chair", "character"})
system_root.matrix_world = Matrix.Identity(4)
scene.frame_set(45)
GEOMETRY_PATH.write_text(json.dumps(geometry, indent=2) + "\n", encoding="utf-8")
print(f"WROTE {GEOMETRY_PATH}")
