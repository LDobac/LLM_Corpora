"""Independent saved-scene inspection for C1 R2."""

from __future__ import annotations

import hashlib
import json
import struct
import sys
from pathlib import Path

import bpy

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec_r02 import BEVEL, CAMERA, COMPONENTS, FOOTPRINT, OUTPUTS, STATUS


def mesh_hash(mesh: bpy.types.Mesh) -> str:
    digest = hashlib.sha256()
    for vertex in mesh.vertices:
        digest.update(struct.pack("<3d", *vertex.co))
    for polygon in mesh.polygons:
        digest.update(struct.pack("<I", len(polygon.vertices)))
        for index in polygon.vertices:
            digest.update(struct.pack("<I", index))
    return digest.hexdigest().upper()


def main() -> None:
    scene = bpy.context.scene
    root = bpy.data.objects.get("Root_C1_Sofa_2x2")
    meshes = sorted((obj for obj in bpy.data.objects if obj.type == "MESH"), key=lambda obj: obj.name)
    checks = []
    def check(name, passed, measured): checks.append({"name": name, "passed": bool(passed), "measured": measured})
    check("status-r02-pending", scene.get("status") == STATUS, scene.get("status"))
    check("stable-id-false", scene.get("stable_asset_id") is False, scene.get("stable_asset_id"))
    check("root-pivot", root is not None and list(root.location) == FOOTPRINT["pivot_bu"], list(root.location) if root else None)
    check("root-saved-o000", root is not None and abs(root.rotation_euler.z) < 1e-9, root.rotation_euler.z if root else None)
    check("component-count-9", len(meshes) == 9 == len(COMPONENTS), len(meshes))
    check("component-names", {obj.name for obj in meshes} == {item["name"] for item in COMPONENTS}, [obj.name for obj in meshes])
    check("one-seat-cushion", [obj.name for obj in meshes].count("Seat_Cushion") == 1, [obj.name for obj in meshes if "Seat_Cushion" in obj.name])
    check("one-back-cushion", [obj.name for obj in meshes].count("Back_Cushion") == 1, [obj.name for obj in meshes if "Back_Cushion" in obj.name])
    check("no-split-cushion-names", not any(("Cushion_Left" in obj.name or "Cushion_Right" in obj.name) for obj in meshes), [obj.name for obj in meshes])
    check("camera-ortho", scene.camera is not None and scene.camera.data.type == "ORTHO", scene.camera.data.type if scene.camera else None)
    check("camera-scale", scene.camera is not None and abs(scene.camera.data.ortho_scale - CAMERA["orthographic_scale"]) <= 1e-6, scene.camera.data.ortho_scale if scene.camera else None)
    check("render-4x", [scene.render.resolution_x, scene.render.resolution_y] == CAMERA["render_pixels_4x"], [scene.render.resolution_x, scene.render.resolution_y])
    check("transparent-film", scene.render.film_transparent is True, scene.render.film_transparent)
    check("no-floor", not any("floor" in obj.name.lower() for obj in bpy.data.objects), [])
    check("body-no-shadow", scene.get("body_png_contains_shadow") is False, scene.get("body_png_contains_shadow"))
    check("three-lights", len([obj for obj in bpy.data.objects if obj.type == "LIGHT"]) == 3, [obj.name for obj in bpy.data.objects if obj.type == "LIGHT"])
    check("all-parented", all(obj.parent == root for obj in meshes), {obj.name: obj.parent.name if obj.parent else None for obj in meshes})
    check("b3-width", all(abs(obj.get("bevel_width_bu") - BEVEL["width_bu"]) < 1e-9 for obj in meshes if obj.get("bevel_tier") == "B3"), {obj.name: obj.get("bevel_width_bu") for obj in meshes})
    report = {
        "schema_version": 1,
        "status": "pass" if all(item["passed"] for item in checks) else "fail",
        "passed": sum(item["passed"] for item in checks),
        "total": len(checks),
        "checks": checks,
        "mesh_hashes": {obj.name: mesh_hash(obj.data) for obj in meshes},
        "blend": str(Path(bpy.data.filepath)),
    }
    target = OUTPUTS["validation"].parent / "sofa_c1-r02.scene-inspection.json"
    target.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"C1_R02_SCENE_INSPECTION={report['status']} {report['passed']}/{report['total']}")
    if report["status"] != "pass": raise SystemExit(1)


if __name__ == "__main__":
    main()
