"""Inspect the saved C2 Blender scene; run through Blender background mode."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c2_coffee_machine_spec import CAMERA, CANDIDATES, CONTRACT, ORIENTATIONS, OUTPUTS  # noqa: E402


def flatten(matrix: Any) -> list[float]:
    return [round(float(value), 9) for row in matrix for value in row]


def vectors_close(left: list[float], right: list[float], tolerance: float = 1e-6) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def main() -> None:
    scene = bpy.context.scene
    checks: dict[str, bool] = {}
    checks["status_is_review_candidate"] = scene.get("status") == CONTRACT["status"]
    checks["stable_id_is_proposed_only"] = str(scene.get("stable_asset_id", "")).startswith("PROPOSED-ONLY:")
    checks["logical_footprint_is_one_by_one"] = scene.get("logical_footprint") == "1x1"
    checks["freestanding_mounting"] = scene.get("mounting") == CONTRACT["mounting"]
    checks["no_floor_geometry_flag"] = scene.get("floor_geometry") is False
    checks["no_baked_shadow_flag"] = scene.get("baked_floor_shadow") is False
    checks["production_material_authority_false"] = scene.get("production_material_authority") is False
    checks["film_is_transparent"] = scene.render.film_transparent is True
    checks["master_resolution_locked"] = [scene.render.resolution_x, scene.render.resolution_y] == CAMERA["render_pixels_master_4x"]
    checks["camera_is_orthographic"] = scene.camera is not None and scene.camera.data.type == "ORTHO"
    checks["orthographic_scale_locked"] = scene.camera is not None and abs(scene.camera.data.ortho_scale - CAMERA["orthographic_scale"]) <= 1e-6
    checks["three_area_lights"] = len([obj for obj in scene.objects if obj.type == "LIGHT" and obj.data.type == "AREA"]) == 3

    collection_records: dict[str, Any] = {}
    pair_local_equal: dict[str, bool] = {}
    pair_mesh_equal: dict[str, bool] = {}
    for candidate_key in CANDIDATES:
        by_orientation: dict[str, Any] = {}
        for orientation_key in ORIENTATIONS:
            name = f"C2_{candidate_key}_{orientation_key}"
            collection = bpy.data.collections.get(name)
            roots = [obj for obj in collection.objects if obj.type == "EMPTY"] if collection else []
            meshes = sorted([obj for obj in collection.objects if obj.type == "MESH"], key=lambda obj: obj["component_role"]) if collection else []
            root = roots[0] if len(roots) == 1 else None
            by_orientation[orientation_key] = {
                "collection_exists": collection is not None,
                "root_count": len(roots),
                "component_count": len(meshes),
                "root_rotation_z_degrees": round(math.degrees(root.rotation_euler.z), 6) if root else None,
                "root_world_matrix": flatten(root.matrix_world) if root else None,
                "components": {
                    obj["component_role"]: {
                        "mesh_name": obj.data.name,
                        "local_matrix": flatten(obj.matrix_local),
                        "material_preset_id": obj.get("material_preset_id"),
                        "material_assignment_status": obj.get("material_assignment_status"),
                        "bevel_tier": obj.get("bevel_tier"),
                        "bevel_width_bu": round(float(obj.get("bevel_width_bu", 0.0)), 9),
                        "bounds_in_root_bu": {
                            "min": [round(min(float((obj.matrix_local @ vertex.co)[axis]) for vertex in obj.data.vertices), 9) for axis in range(3)],
                            "max": [round(max(float((obj.matrix_local @ vertex.co)[axis]) for vertex in obj.data.vertices), 9) for axis in range(3)],
                        },
                    }
                    for obj in meshes
                },
            }
        collection_records[candidate_key] = by_orientation
        zero = by_orientation["o000"]["components"]
        ninety = by_orientation["o090"]["components"]
        pair_local_equal[candidate_key] = set(zero) == set(ninety) and all(vectors_close(zero[key]["local_matrix"], ninety[key]["local_matrix"]) for key in zero)
        pair_mesh_equal[candidate_key] = set(zero) == set(ninety) and all(zero[key]["mesh_name"] == ninety[key]["mesh_name"] for key in zero)

    checks["all_four_orientation_collections_exist"] = all(
        collection_records[candidate][orientation]["collection_exists"]
        for candidate in CANDIDATES for orientation in ORIENTATIONS
    )
    checks["one_root_per_collection"] = all(
        collection_records[candidate][orientation]["root_count"] == 1
        for candidate in CANDIDATES for orientation in ORIENTATIONS
    )
    checks["candidate_component_counts_match_between_orientations"] = all(
        collection_records[candidate]["o000"]["component_count"] == collection_records[candidate]["o090"]["component_count"]
        for candidate in CANDIDATES
    )
    checks["orientation_roots_are_zero_and_negative_ninety"] = all(
        abs(collection_records[candidate]["o000"]["root_rotation_z_degrees"] - 0.0) <= 1e-5
        and abs(collection_records[candidate]["o090"]["root_rotation_z_degrees"] + 90.0) <= 1e-5
        for candidate in CANDIDATES
    )
    checks["orientation_pairs_share_mesh_datablocks"] = all(pair_mesh_equal.values())
    checks["orientation_pairs_preserve_child_local_matrices"] = all(pair_local_equal.values())
    checks["all_components_use_b1"] = all(
        component["bevel_tier"] == "B1" and 0.0 < component["bevel_width_bu"] <= 0.012
        for candidate in collection_records.values()
        for orientation in candidate.values()
        for component in orientation["components"].values()
    )
    checks["all_material_assignments_are_candidate_only"] = all(
        component["material_assignment_status"] == "C2-review-candidate-only-not-production-authority"
        for candidate in collection_records.values()
        for orientation in candidate.values()
        for component in orientation["components"].values()
    )
    forbidden = ("cup", "consumable", "character", "wall_mount", "text", "icon")
    checks["excluded_scope_objects_absent"] = not any(any(token in obj.name.lower() for token in forbidden) for obj in scene.objects)

    report = {
        "schema_version": 1,
        "blend_path": str(Path(bpy.data.filepath)),
        "blender_version": bpy.app.version_string,
        "scene": scene.name,
        "checks": checks,
        "check_summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if all(checks.values()) else "fail"},
        "camera_matrix_world": flatten(scene.camera.matrix_world),
        "collections": collection_records,
        "pair_local_equal": pair_local_equal,
        "pair_mesh_equal": pair_mesh_equal,
        "approval_boundary": CONTRACT["approval_boundary"],
    }
    OUTPUTS["saved_scene_inspection"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUTS["saved_scene_inspection"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["check_summary"], indent=2))
    if not all(checks.values()):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
