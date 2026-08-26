from __future__ import annotations

import json
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\D-facility-integration-correction")
MODULES = ("D1", "N1", "E1", "CAP1")


def bounds_for_objects(objects):
    corners = []
    local_records = []
    for obj in objects:
        if obj.type != "MESH":
            continue
        local = [Vector(corner) for corner in obj.bound_box]
        world = [obj.matrix_world @ corner for corner in local]
        corners.extend(world)
        local_records.append({
            "object": obj.name,
            "origin_world": [round(v, 6) for v in obj.matrix_world.translation],
            "local_bbox": {
                "min": [round(min(v[i] for v in local), 6) for i in range(3)],
                "max": [round(max(v[i] for v in local), 6) for i in range(3)],
            },
            "world_bbox": {
                "min": [round(min(v[i] for v in world), 6) for i in range(3)],
                "max": [round(max(v[i] for v in world), 6) for i in range(3)],
            },
        })
    bounds = {
        "min": [round(min(v[i] for v in corners), 6) for i in range(3)],
        "max": [round(max(v[i] for v in corners), 6) for i in range(3)],
    }
    return bounds, local_records


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    result = {"source_blend": bpy.data.filepath, "modules": {}}
    for module in MODULES:
        name = f"C4P2_{module}_O000_BODY"
        collection = bpy.data.collections.get(name)
        if collection is None:
            raise RuntimeError(f"missing collection: {name}")
        bounds, members = bounds_for_objects(collection.all_objects)
        result["modules"][module] = {
            "collection": name,
            "collection_instance_pivot": [0.0, 0.0, 0.0],
            "collection_instance_offset": [round(v, 6) for v in collection.instance_offset],
            "world_bbox_at_source": bounds,
            "min_z_at_source": bounds["min"][2],
            "max_z_at_source": bounds["max"][2],
            "members": members,
            "r1_translation_z": 0.81,
            "predicted_r1_min_z": round(bounds["min"][2] + 0.81, 6),
            "bottom_align_translation_z": round(-bounds["min"][2], 6),
        }
    output = ROOT / "facility-source-measurements.json"
    output.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
