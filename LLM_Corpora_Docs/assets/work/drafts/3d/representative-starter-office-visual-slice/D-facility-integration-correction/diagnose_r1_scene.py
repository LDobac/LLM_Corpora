from __future__ import annotations

import json
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\D-facility-integration-correction")
TARGETS = ("Door_D1_Fixed", "Window_N1", "ExternalCorner_E1", "EndCap_CAP1")


def instance_bounds(instance):
    corners = []
    collection = instance.instance_collection
    offset = Matrix.Translation(-collection.instance_offset)
    for obj in collection.all_objects:
        if obj.type != "MESH":
            continue
        corners.extend(instance.matrix_world @ offset @ obj.matrix_world @ Vector(corner) for corner in obj.bound_box)
    return {
        "min": [round(min(v[i] for v in corners), 6) for i in range(3)],
        "max": [round(max(v[i] for v in corners), 6) for i in range(3)],
    }


def interval_gap(a_min, a_max, b_min, b_max):
    if a_max < b_min:
        return b_min - a_max
    if b_max < a_min:
        return a_min - b_max
    return 0.0


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    records = {}
    instances = [obj for obj in bpy.context.scene.objects if obj.instance_type == "COLLECTION"]
    for obj in instances:
        if obj.name in TARGETS or obj.name.startswith(("FarY_W1", "FarX_W1", "FrontY_W1", "FrontX_W1")):
            records[obj.name] = {
                "collection": obj.instance_collection.name,
                "collection_instance_offset": [round(v, 6) for v in obj.instance_collection.instance_offset],
                "location": [round(v, 6) for v in obj.location],
                "rotation_z_degrees": round(obj.rotation_euler.z * 180.0 / 3.141592653589793, 6),
                "scale": [round(v, 6) for v in obj.scale],
                "bbox": instance_bounds(obj),
            }
    for target in TARGETS:
        tb = records[target]["bbox"]
        neighbours = []
        for name, record in records.items():
            if name in TARGETS or not name.endswith(tuple(f"{i:02d}" for i in range(10))):
                continue
            wb = record["bbox"]
            xy_gap = (interval_gap(tb["min"][0], tb["max"][0], wb["min"][0], wb["max"][0]) ** 2 + interval_gap(tb["min"][1], tb["max"][1], wb["min"][1], wb["max"][1]) ** 2) ** 0.5
            neighbours.append({"object": name, "xy_bbox_gap": round(xy_gap, 6), "bbox": wb})
        records[target]["nearest_w1"] = sorted(neighbours, key=lambda x: x["xy_bbox_gap"])[:4]
        records[target]["bottom_to_floor_gap"] = round(max(0.0, tb["min"][2]), 6)
    out = {"source_scene": bpy.data.filepath, "records": records}
    (ROOT / "starter-office_R1_facility-diagnosis.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
