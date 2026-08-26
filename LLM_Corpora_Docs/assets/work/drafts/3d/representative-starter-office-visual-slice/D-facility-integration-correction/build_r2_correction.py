from __future__ import annotations

import hashlib
import json
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\D-facility-integration-correction")
R1_BLEND = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene\starter-office_R1.blend")
SOURCE_PROJECTION = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\facility-package_c4p2-r01_projection.blend")
AUTHORITY = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml")
MASTER_HANDOFF = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def instance_bounds(instance):
    corners = []
    offset = Matrix.Translation(-instance.instance_collection.instance_offset)
    for obj in instance.instance_collection.all_objects:
        if obj.type != "MESH":
            continue
        corners.extend(instance.matrix_world @ offset @ obj.matrix_world @ Vector(corner) for corner in obj.bound_box)
    return {
        "min": [round(min(v[i] for v in corners), 6) for i in range(3)],
        "max": [round(max(v[i] for v in corners), 6) for i in range(3)],
    }


def axis_gap(a, b, axis):
    if a["max"][axis] < b["min"][axis]:
        return b["min"][axis] - a["max"][axis]
    if b["max"][axis] < a["min"][axis]:
        return a["min"][axis] - b["max"][axis]
    return 0.0


def xy_gap(a, b):
    return round((axis_gap(a, b, 0) ** 2 + axis_gap(a, b, 1) ** 2) ** 0.5, 6)


def render(scene, full, cut, variant, width, height, suffix):
    full.hide_render = variant != "full-wall"
    cut.hide_render = variant != "cutaway"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(ROOT / f"starter-office_R2_{variant}_{suffix}.png")
    bpy.ops.render.render(write_still=True)


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    if Path(bpy.data.filepath).resolve() != R1_BLEND.resolve():
        raise RuntimeError(f"Open R1 diagnostic input first: {R1_BLEND}")

    input_hashes = {
        "r1_blend": sha256(R1_BLEND),
        "facility_projection": sha256(SOURCE_PROJECTION),
        "canonical_authority": sha256(AUTHORITY),
        "master_handoff": sha256(MASTER_HANDOFF),
    }

    scene = bpy.context.scene
    scene.name = "REPRESENTATIVE_STARTER_OFFICE_R2_FACILITY_CORRECTION"
    scene["revision"] = "R2"
    scene["correction_scope"] = "facility-integration-blocking-only"
    scene["geometry_modified"] = False
    scene["material_modified"] = False
    scene["production_runtime_gate"] = "NO-GO"
    scene["user_visual_approval"] = "pending"

    full = bpy.data.collections.get("30_FRONT_ORDINARY_W1_FULL_R1")
    cut = bpy.data.collections.get("31_FRONT_ORDINARY_W1_CUTAWAY_046")
    if full is None or cut is None:
        raise RuntimeError("R1 variant collections missing")
    full.name = "30_FRONT_ORDINARY_W1_FULL_R2"

    # CAP1 becomes the first rigid segment of the far horizontal run. Remove the
    # overlapping W1 so its cap is an actual run termination, not a floating duplicate.
    far_first = bpy.data.objects.get("FarY_W1_00")
    if far_first is None:
        raise RuntimeError("FarY_W1_00 missing")
    bpy.data.objects.remove(far_first, do_unlink=True)

    transforms = {
        # Appended R1 collection bounds are already bottom-based (z 0..1.62), so z=0.
        # x/y subtract the package projection's baked 0.5-tile presentation center.
        "Door_D1_Fixed": {"module": "D1", "before": [5.5, 0.0, 0.81], "after": [5.0, -0.5, 0.0], "rotation_z_degrees": 0},
        "Window_N1": {"module": "N1", "before": [3.5, 6.0, 0.81], "after": [3.0, 5.5, 0.0], "rotation_z_degrees": 0},
        "ExternalCorner_E1": {"module": "E1", "before": [7.0, 0.0, 0.81], "after": [7.0, 0.0, 0.0], "rotation_z_degrees": 0},
        "EndCap_CAP1": {"module": "CAP1", "before": [0.0, 6.0, 0.81], "after": [0.0, 5.5, 0.0], "rotation_z_degrees": 0},
    }
    for name, record in transforms.items():
        obj = bpy.data.objects.get(name)
        if obj is None:
            raise RuntimeError(f"missing module instance: {name}")
        obj.location = record["after"]
        obj.rotation_euler[2] = 0.0
        obj["r2_transform_reason"] = "bottom-align-and-wall-run-connection"

    bpy.context.view_layer.update()
    pairs = {
        "D1": ["FrontY_W1_Full_04", "FrontY_W1_Full_06"],
        "N1": ["FarY_W1_02", "FarY_W1_04"],
        "E1": ["FrontY_W1_Full_06", "FarX_W1_00"],
        "CAP1": ["FarY_W1_01", "FrontX_W1_Full_05"],
    }
    validation = {"schema_version": 1, "revision": "R2", "inputs": input_hashes, "modules": {}, "checks": []}
    for name, record in transforms.items():
        module = record["module"]
        obj = bpy.data.objects[name]
        bounds = instance_bounds(obj)
        adjacent = []
        for neighbour_name in pairs[module]:
            neighbour = bpy.data.objects[neighbour_name]
            neighbour_bounds = instance_bounds(neighbour)
            adjacent.append({
                "object": neighbour_name,
                "xy_bbox_gap_bu": xy_gap(bounds, neighbour_bounds),
                "seam_gap_bu": xy_gap(bounds, neighbour_bounds),
            })
        bottom_gap = round(max(0.0, bounds["min"][2]), 6)
        validation["modules"][module] = {
            "object": name,
            "source_collection": obj.instance_collection.name,
            "before_transform": {"translation": record["before"], "rotation_z_degrees": 0},
            "after_transform": {"translation": record["after"], "rotation_z_degrees": 0},
            "world_bbox_after": bounds,
            "bottom_to_floor_gap_bu": bottom_gap,
            "adjacent_wall_connections": adjacent,
            "geometry_changed": False,
            "material_changed": False,
        }
        validation["checks"].append({"id": f"{module}-bottom-gap-zero", "pass": bottom_gap <= 0.000001, "value": bottom_gap})
        for adjacent_record in adjacent:
            validation["checks"].append({"id": f"{module}-connects-{adjacent_record['object']}", "pass": adjacent_record["xy_bbox_gap_bu"] <= 0.000001, "value": adjacent_record["xy_bbox_gap_bu"]})

    validation["passed"] = sum(1 for check in validation["checks"] if check["pass"])
    validation["failed"] = sum(1 for check in validation["checks"] if not check["pass"])
    validation["status"] = "PASS" if validation["failed"] == 0 else "FAIL"

    facility_layout = {
        "schema_version": 1,
        "revision": "R2",
        "status": "representative-slice-correction-not-production-FacilityVisualTopology",
        "ordinary_front_w1_cutaway_height_bu": 0.46,
        "full_height_policy": ["D1", "N1", "K2", "E1", "CAP1"],
        "removed_overlap": "FarY_W1_00 replaced by CAP1 as first far-run segment",
        "transforms": transforms,
        "runtime_topology_created": False,
    }
    (ROOT / "starter-office_R2.facility-layout.json").write_text(json.dumps(facility_layout, indent=2), encoding="utf-8")
    (ROOT / "starter-office_R2.validation.json").write_text(json.dumps(validation, indent=2), encoding="utf-8")

    # Render authoritative review outputs before saving cutaway-active default.
    render(scene, full, cut, "full-wall", 2048, 1280, "master-4x")
    render(scene, full, cut, "cutaway", 2048, 1280, "master-4x")
    render(scene, full, cut, "full-wall", 512, 320, "actual-1x")
    render(scene, full, cut, "cutaway", 512, 320, "actual-1x")
    full.hide_render = True
    cut.hide_render = False
    scene.render.resolution_x = 512
    scene.render.resolution_y = 320
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "starter-office_R2.blend"))

    after_hashes = {
        "facility_projection": sha256(SOURCE_PROJECTION),
        "canonical_authority": sha256(AUTHORITY),
        "master_handoff": sha256(MASTER_HANDOFF),
    }
    if after_hashes != {k: input_hashes[k] for k in after_hashes}:
        raise RuntimeError("immutable source hash changed")
    print(json.dumps({"status": validation["status"], "passed": validation["passed"], "failed": validation["failed"], "output": str(ROOT / "starter-office_R2.blend")}, indent=2))


if __name__ == "__main__":
    main()
