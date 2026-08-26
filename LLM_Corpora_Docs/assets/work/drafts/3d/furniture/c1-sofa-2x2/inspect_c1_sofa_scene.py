"""Inspect the saved C1 sofa Blender scene in a clean Blender process."""

from __future__ import annotations

import hashlib
import json
import struct
import sys
from pathlib import Path

import bpy

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec import BEVEL, CAMERA, COMPONENTS, FOOTPRINT, OUTPUTS, STATUS


def mesh_hash(mesh: bpy.types.Mesh) -> str:
    digest = hashlib.sha256()
    for vertex in mesh.vertices:
        digest.update(struct.pack("<3d", *vertex.co))
    for polygon in mesh.polygons:
        digest.update(struct.pack("<I", len(polygon.vertices)))
        for index in polygon.vertices:
            digest.update(struct.pack("<I", index))
    return digest.hexdigest().upper()


def record(checks: list[dict], name: str, passed: bool, measured) -> None:
    checks.append({"name": name, "passed": bool(passed), "measured": measured})


def main() -> None:
    scene = bpy.context.scene
    checks: list[dict] = []
    root = bpy.data.objects.get("Root_C1_Sofa_2x2")
    meshes = sorted((obj for obj in bpy.data.objects if obj.type == "MESH"), key=lambda obj: obj.name)
    record(checks, "scene-name", scene.name == "C1_SOFA_2X2_VISUAL_GATE", scene.name)
    record(checks, "status-unapproved", scene.get("status") == STATUS, scene.get("status"))
    record(checks, "stable-id-false", scene.get("stable_asset_id") is False, scene.get("stable_asset_id"))
    record(checks, "root-present", root is not None, root.name if root else None)
    record(checks, "root-pivot", root is not None and list(root.location) == FOOTPRINT["pivot_bu"], list(root.location) if root else None)
    record(checks, "root-saved-o000", root is not None and abs(root.rotation_euler.z) < 1e-9, root.rotation_euler.z if root else None)
    record(checks, "component-count", len(meshes) == len(COMPONENTS), len(meshes))
    record(checks, "component-names", {obj.name for obj in meshes} == {item["name"] for item in COMPONENTS}, [obj.name for obj in meshes])
    record(checks, "camera-ortho", scene.camera is not None and scene.camera.data.type == "ORTHO", scene.camera.data.type if scene.camera else None)
    record(checks, "camera-scale", scene.camera is not None and abs(scene.camera.data.ortho_scale - CAMERA["orthographic_scale"]) <= 1e-6, scene.camera.data.ortho_scale if scene.camera else None)
    record(checks, "render-4x", [scene.render.resolution_x, scene.render.resolution_y] == CAMERA["render_pixels_4x"], [scene.render.resolution_x, scene.render.resolution_y])
    record(checks, "transparent-film", scene.render.film_transparent is True, scene.render.film_transparent)
    record(checks, "no-floor-geometry", not any("floor" in obj.name.lower() for obj in bpy.data.objects), [obj.name for obj in bpy.data.objects if "floor" in obj.name.lower()])
    record(checks, "body-no-shadow", scene.get("body_png_contains_shadow") is False, scene.get("body_png_contains_shadow"))
    record(checks, "three-light-rig", len([obj for obj in bpy.data.objects if obj.type == "LIGHT"]) == 3, [obj.name for obj in bpy.data.objects if obj.type == "LIGHT"])
    record(checks, "all-meshes-parented", all(obj.parent == root for obj in meshes), {obj.name: obj.parent.name if obj.parent else None for obj in meshes})
    record(checks, "b3-width", all(abs(obj.get("bevel_width_bu") - BEVEL["width_bu"]) < 1e-9 for obj in meshes if obj.get("bevel_tier") == "B3"), {obj.name: obj.get("bevel_width_bu") for obj in meshes})
    report = {
        "schema_version": 1,
        "status": "pass" if all(check["passed"] for check in checks) else "fail",
        "passed": sum(check["passed"] for check in checks),
        "total": len(checks),
        "checks": checks,
        "mesh_hashes": {obj.name: mesh_hash(obj.data) for obj in meshes},
        "blend": str(Path(bpy.data.filepath)),
    }
    target = OUTPUTS["validation"].parent / "sofa_c1-r01.scene-inspection.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"C1_SCENE_INSPECTION={report['status']} {report['passed']}/{report['total']}")
    if report["status"] != "pass":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
