import bpy
import json
import sys
from mathutils import Vector


def collection_bounds(collection):
    corners = []
    for obj in collection.all_objects:
        if obj.type != "MESH":
            continue
        corners.extend(obj.matrix_world @ Vector(corner) for corner in obj.bound_box)
    if not corners:
        return None
    return {
        "min": [round(min(v[i] for v in corners), 4) for i in range(3)],
        "max": [round(max(v[i] for v in corners), 4) for i in range(3)],
    }


def main():
    record = {
        "file": bpy.data.filepath,
        "scenes": [],
        "collections": [],
    }
    for scene in bpy.data.scenes:
        record["scenes"].append({
            "name": scene.name,
            "camera": scene.camera.name if scene.camera else None,
            "objects": [
                {
                    "name": obj.name,
                    "type": obj.type,
                    "parent": obj.parent.name if obj.parent else None,
                    "location": [round(v, 4) for v in obj.location],
                    "hidden_render": obj.hide_render,
                }
                for obj in scene.objects
            ],
        })
    for collection in bpy.data.collections:
        record["collections"].append({
            "name": collection.name,
            "objects": [obj.name for obj in collection.objects],
            "children": [child.name for child in collection.children],
            "hide_render": collection.hide_render,
            "bounds": collection_bounds(collection),
        })
    print("INSPECT_JSON_BEGIN")
    print(json.dumps(record, indent=2))
    print("INSPECT_JSON_END")


if __name__ == "__main__":
    main()
