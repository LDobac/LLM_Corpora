"""Print compact Blender scene/object metadata for facility source inspection."""

from __future__ import annotations

import json
import sys

import bpy


def rounded(values):
    return [round(float(value), 4) for value in values]


payload = {
    "file": bpy.data.filepath,
    "scenes": [],
}

requested_scene = None
requested_object_substring = None
if "--" in sys.argv:
    extra = sys.argv[sys.argv.index("--") + 1 :]
    if extra:
        requested_scene = extra[0]
    if len(extra) > 1:
        requested_object_substring = extra[1]

for scene in bpy.data.scenes:
    if requested_scene and scene.name != requested_scene:
        continue
    objects = []
    for obj in sorted(scene.objects, key=lambda item: item.name):
        if obj.type not in {"MESH", "CAMERA", "LIGHT"}:
            continue
        if requested_object_substring and requested_object_substring not in obj.name:
            continue
        record = {
            "name": obj.name,
            "type": obj.type,
            "location": rounded(obj.location),
            "rotation": rounded(obj.rotation_euler),
            "scale": rounded(obj.scale),
        }
        if obj.type == "MESH":
            corners = [obj.matrix_world @ obj.data.vertices[index].co for index in range(len(obj.data.vertices))]
            record.update(
                {
                    "dimensions": rounded(obj.dimensions),
                    "bounds_min": rounded([min(point[axis] for point in corners) for axis in range(3)]),
                    "bounds_max": rounded([max(point[axis] for point in corners) for axis in range(3)]),
                    "materials": [slot.material.name if slot.material else None for slot in obj.material_slots],
                    "props": {key: obj[key] for key in obj.keys() if key != "_RNA_UI"},
                }
            )
        elif obj.type == "CAMERA":
            record["ortho_scale"] = float(obj.data.ortho_scale)
        objects.append(record)
    payload["scenes"].append({"name": scene.name, "objects": objects})

print("FACILITY_INSPECT_BEGIN")
print(json.dumps(payload, indent=2, default=str))
print("FACILITY_INSPECT_END")
