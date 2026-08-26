"""Deterministically inspect the approved Bridge Bay source blend."""

from __future__ import annotations

import json
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "concept-b_bridge-bay-selected_r02.blend"
OUTPUT = HERE / "bridge-bay-r02p01-source-inspection.json"


def parent_chain(obj: bpy.types.Object) -> list[str]:
    names: list[str] = []
    current = obj.parent
    while current is not None:
        names.append(current.name)
        current = current.parent
    return names


bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene = bpy.context.scene
records = []
for obj in sorted(scene.objects, key=lambda item: item.name):
    if obj.type not in {"MESH", "ARMATURE", "EMPTY", "CAMERA", "LIGHT"}:
        continue
    records.append(
        {
            "name": obj.name,
            "type": obj.type,
            "validation_group": obj.get("validation_group"),
            "component_role": obj.get("component_role"),
            "parent_chain": parent_chain(obj),
            "hide_render": bool(obj.hide_render),
        }
    )

payload = {
    "schema_version": 1,
    "source_blend": str(SOURCE),
    "scene": scene.name,
    "frame_range": [scene.frame_start, scene.frame_end],
    "render_engine": scene.render.engine,
    "render_resolution": [scene.render.resolution_x, scene.render.resolution_y],
    "camera": scene.camera.name if scene.camera else None,
    "objects": records,
}
OUTPUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"WROTE {OUTPUT}")
