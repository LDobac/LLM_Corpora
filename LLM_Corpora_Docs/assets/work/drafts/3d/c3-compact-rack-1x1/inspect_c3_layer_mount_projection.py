"""Print the authored mount-plane projection for metadata calibration."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c3_compact_rack_layers_spec import CANVAS_PIXELS_1X, MOUNT_GEOMETRY, OUTPUTS  # noqa: E402


bpy.ops.wm.open_mainfile(filepath=str(OUTPUTS["blend"]))
scene = bpy.context.scene
camera = scene.camera
opening_width = MOUNT_GEOMETRY["opening_width_bu"]
opening_bottom = MOUNT_GEOMETRY["opening_bottom_bu"]
opening_top = opening_bottom + MOUNT_GEOMETRY["opening_height_bu"]
front_y = -0.70 / 2.0 - 0.036
payload = {}
for orientation in ("o000", "o090"):
    root = bpy.data.objects[f"C3_Layered_{orientation}_Root"]
    pixels = []
    for x, z in (
        (-opening_width / 2.0, opening_bottom),
        (opening_width / 2.0, opening_bottom),
        (opening_width / 2.0, opening_top),
        (-opening_width / 2.0, opening_top),
    ):
        world = root.matrix_world @ Vector((x, front_y, z))
        view = world_to_camera_view(scene, camera, world)
        pixels.append([
            round(view.x * CANVAS_PIXELS_1X[0], 6),
            round((1.0 - view.y) * CANVAS_PIXELS_1X[1], 6),
        ])
    payload[orientation] = pixels
print(json.dumps(payload, indent=2))
