"""Compare gate-4C 0/90 manifests and prove same meshes, pose, relative transforms, and camera."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Any

from research_seat_pilot_rotation import transform_matrix_rows


def matrix_from_flat(values: list[float]) -> list[list[float]]:
    return [values[index : index + 4] for index in range(0, 16, 4)]


def flatten(matrix: list[list[float]]) -> list[float]:
    return [value for row in matrix for value in row]


def multiply(left: list[list[float]], right: list[list[float]]) -> list[list[float]]:
    return [
        [sum(left[row][index] * right[index][column] for index in range(4)) for column in range(4)]
        for row in range(4)
    ]


def close_values(left: list[float], right: list[float], tolerance: float = 1e-5) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def transformed_world_matches(source: dict[str, Any], target: dict[str, Any]) -> bool:
    transform = transform_matrix_rows()
    expected = flatten(multiply(transform, matrix_from_flat(source["matrix_world"])))
    return close_values(expected, target["matrix_world"])


def compare_object_groups(
    source_group: dict[str, dict[str, Any]], target_group: dict[str, dict[str, Any]]
) -> dict[str, Any]:
    names_match = set(source_group) == set(target_group)
    common_names = sorted(set(source_group) & set(target_group))
    mesh_hash_matches = [
        name for name in common_names if source_group[name]["mesh_sha256"] == target_group[name]["mesh_sha256"]
    ]
    local_matrix_matches = [
        name for name in common_names if close_values(source_group[name]["matrix_local"], target_group[name]["matrix_local"])
    ]
    rigid_world_matches = [
        name for name in common_names if transformed_world_matches(source_group[name], target_group[name])
    ]
    return {
        "names_match": names_match,
        "count": len(common_names),
        "mesh_hash_matches": len(mesh_hash_matches),
        "local_matrix_matches": len(local_matrix_matches),
        "rigid_world_matches": len(rigid_world_matches),
        "all_mesh_hashes_match": names_match and len(mesh_hash_matches) == len(common_names),
        "all_local_matrices_match": names_match and len(local_matrix_matches) == len(common_names),
        "all_world_matrices_use_common_transform": names_match and len(rigid_world_matches) == len(common_names),
    }


def matches_approved_target(
    target_group: dict[str, dict[str, Any]], approved_group: dict[str, dict[str, Any]]
) -> dict[str, Any]:
    names_match = set(target_group) == set(approved_group)
    common_names = sorted(set(target_group) & set(approved_group))
    mesh_matches = sum(
        target_group[name]["mesh_sha256"] == approved_group[name]["mesh_sha256"]
        for name in common_names
    )
    world_matches = sum(
        close_values(target_group[name]["matrix_world"], approved_group[name]["matrix_world"])
        for name in common_names
    )
    return {
        "names_match": names_match,
        "count": len(common_names),
        "mesh_hash_matches": mesh_matches,
        "world_matrix_matches": world_matches,
        "all_match": names_match
        and mesh_matches == len(common_names)
        and world_matches == len(common_names),
    }


def compare(
    source: dict[str, Any], target: dict[str, Any], approved_90deg: dict[str, Any]
) -> dict[str, Any]:
    desk = compare_object_groups(source["desk_objects"], target["desk_objects"])
    chair = compare_object_groups(source["chair_objects"], target["chair_objects"])
    mannequin = compare_object_groups(source["mannequin_objects"], target["mannequin_objects"])
    approved_target_desk = matches_approved_target(
        target["desk_objects"], approved_90deg["desk_objects"]
    )
    approved_target_chair = matches_approved_target(
        target["chair_objects"], approved_90deg["chair_objects"]
    )
    transform_flat = flatten(transform_matrix_rows())

    preserved_measurements = {}
    for key in (
        "pelvis_seat_surface_distance",
        "back_backrest_surface_distance",
        "backrest_height_above_tabletop",
        "standing_projection_height_pixels_1x",
    ):
        preserved_measurements[key] = {
            "source": source["measurements"][key],
            "target": target["measurements"][key],
            "delta": target["measurements"][key] - source["measurements"][key],
        }
    for side in ("left", "right"):
        for group_key in ("foot_floor_gaps", "knee_tabletop_clearances", "knee_drawer_clearances", "hand_reach_margin"):
            key = f"{group_key}.{side}"
            source_value = source["measurements"][group_key][side]
            target_value = target["measurements"][group_key][side]
            preserved_measurements[key] = {
                "source": source_value,
                "target": target_value,
                "delta": target_value - source_value,
            }

    checks = {
        "source_scene_passes": source["status"] == "pass",
        "target_scene_passes": target["status"] == "pass",
        "same_mannequin_meshes": mannequin["all_mesh_hashes_match"],
        "same_mannequin_child_local_matrices": mannequin["all_local_matrices_match"],
        "same_mannequin_joint_pose": source["mannequin_root"]["joint_positions_json"]
        == target["mannequin_root"]["joint_positions_json"]
        and source["mannequin_root"]["pose_id"] == target["mannequin_root"]["pose_id"] == "seated-contact",
        "same_desk_meshes_and_common_rigid_transform": desk["all_mesh_hashes_match"]
        and desk["all_world_matrices_use_common_transform"],
        "same_chair_meshes_and_common_rigid_transform": chair["all_mesh_hashes_match"]
        and chair["all_world_matrices_use_common_transform"],
        "mannequin_uses_same_common_rigid_transform": mannequin[
            "all_world_matrices_use_common_transform"
        ],
        "whole_target_assembly_declares_one_transform": target["assembly_root"][
            "whole_combination_single_rigid_transform"
        ]
        and close_values(target["assembly_root"]["matrix_world"], transform_flat),
        "target_furniture_matches_approved_4b_r02": approved_target_desk["all_match"]
        and approved_target_chair["all_match"],
        "desk_inverse_chair_relative_transform_preserved": close_values(
            source["chair_root"]["matrix_relative_to_assembly"],
            target["chair_root"]["matrix_relative_to_assembly"],
        ),
        "desk_inverse_mannequin_relative_transform_preserved": close_values(
            source["mannequin_root"]["matrix_relative_to_assembly"],
            target["mannequin_root"]["matrix_relative_to_assembly"],
        ),
        "contact_clearance_and_reach_distances_preserved": all(
            abs(item["delta"]) <= 1e-5 for item in preserved_measurements.values()
        ),
        "footprints_pass_0deg_2x1_and_90deg_1x2": source["logical_footprint"] == [2.0, 1.0]
        and target["logical_footprint"] == [1.0, 2.0]
        and source["physical_checks"]["combined_scene_within_logical_footprint"]
        and target["physical_checks"]["combined_scene_within_logical_footprint"],
        "camera_matrix_and_scale_unchanged": close_values(
            source["camera"]["matrix_world"], target["camera"]["matrix_world"]
        )
        and math.isclose(
            source["camera"]["orthographic_scale"],
            target["camera"]["orthographic_scale"],
            abs_tol=1e-12,
        ),
        "production_states_remain_unapproved": source["physical_checks"][
            "production_states_remain_out_of_scope"
        ]
        and target["physical_checks"]["production_states_remain_out_of_scope"],
    }
    return {
        "schema_version": 1,
        "asset_id": "pilot/research-seat-mannequin-seated-contact-rigid-pair",
        "gate": "4C",
        "revision": "r01",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "rigid_transform": {
            "formula": ["x'=y", "y'=2-x", "z'=z"],
            "matrix": transform_matrix_rows(),
            "manual_screen_offset": [0.0, 0.0],
        },
        "object_evidence": {
            "desk": desk,
            "chair": chair,
            "mannequin": mannequin,
            "target_against_approved_4b_r02": {
                "desk": approved_target_desk,
                "chair": approved_target_chair,
                "approved_manifest_blend": approved_90deg["blend"],
            },
        },
        "preserved_measurements": preserved_measurements,
        "projection": {
            "standing_reference_pixels_1x": source["measurements"][
                "standing_projection_height_pixels_1x"
            ],
            "seated_pixels_1x": {
                "0deg": source["measurements"]["seated_projection_height_pixels_1x"],
                "90deg": target["measurements"]["seated_projection_height_pixels_1x"],
            },
        },
        "observational_depth_not_forced_equal": {
            "0deg": source["observational_depth"],
            "90deg": target["observational_depth"],
            "interpretation": "both views use the same 3D scene depth and fixed camera; direction-specific hit counts may differ",
        },
        "scope_boundary": {
            "approved_by_this_report": "review-candidate-only-awaiting-user-approval",
            "not_included": [
                "sit-idle-expression",
                "typing-work-pose",
                "keyboard-contact",
                "production-character-materials",
                "final-origin",
                "runtime-registration",
            ],
        },
    }


def main() -> None:
    if len(sys.argv) != 5:
        raise SystemExit(
            "usage: compare_research_seat_mannequin_manifests.py SOURCE TARGET APPROVED_4B_90 OUTPUT"
        )
    source_path, target_path, approved_path, output_path = map(Path, sys.argv[1:])
    source = json.loads(source_path.read_text(encoding="utf-8"))
    target = json.loads(target_path.read_text(encoding="utf-8"))
    approved = json.loads(approved_path.read_text(encoding="utf-8"))
    report = compare(source, target, approved)
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"MANNEQUIN_PAIR_STATUS={report['status']}")
    print(f"MANNEQUIN_PAIR_VALIDATION={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
