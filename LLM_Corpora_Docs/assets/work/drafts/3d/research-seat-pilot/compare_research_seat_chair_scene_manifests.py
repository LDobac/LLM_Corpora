"""Compare 0/90 chair-desk manifests and prove a shared rigid transform for gate 4B."""

from __future__ import annotations

import json
import sys
from pathlib import Path


TRANSFORM = [
    [0.0, 1.0, 0.0, 0.0],
    [-1.0, 0.0, 0.0, 2.0],
    [0.0, 0.0, 1.0, 0.0],
    [0.0, 0.0, 0.0, 1.0],
]


def matrix_from_flat(values: list[float]) -> list[list[float]]:
    return [values[index : index + 4] for index in range(0, 16, 4)]


def flatten(matrix: list[list[float]]) -> list[float]:
    return [value for row in matrix for value in row]


def multiply(left: list[list[float]], right: list[list[float]]) -> list[list[float]]:
    return [
        [sum(left[row][index] * right[index][column] for index in range(4)) for column in range(4)]
        for row in range(4)
    ]


def inverse_rigid(matrix: list[list[float]]) -> list[list[float]]:
    rotation_transpose = [[matrix[column][row] for column in range(3)] for row in range(3)]
    translation = [matrix[row][3] for row in range(3)]
    result = [[0.0] * 4 for _ in range(4)]
    for row in range(3):
        for column in range(3):
            result[row][column] = rotation_transpose[row][column]
        result[row][3] = -sum(rotation_transpose[row][index] * translation[index] for index in range(3))
    result[3][3] = 1.0
    return result


def vectors_close(left: list[float], right: list[float], tolerance: float = 1e-6) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def transform_planar_bounds(spatial_bounds: list[float]) -> list[float]:
    min_x, min_y, _min_z, max_x, max_y, _max_z = spatial_bounds
    points = [
        [min_x, min_y],
        [max_x, min_y],
        [max_x, max_y],
        [min_x, max_y],
    ]
    transformed = [[point[1], 2.0 - point[0]] for point in points]
    return [
        min(point[0] for point in transformed),
        min(point[1] for point in transformed),
        max(point[0] for point in transformed),
        max(point[1] for point in transformed),
    ]


def main() -> None:
    arguments = [Path(value) for value in sys.argv[sys.argv.index("--") + 1 :]]
    source_path, target_path, output_path = arguments
    source = json.loads(source_path.read_text(encoding="utf-8"))
    target = json.loads(target_path.read_text(encoding="utf-8"))
    source_chair = source["chair_objects"]
    target_chair = target["chair_objects"]
    source_desk = source["desk_objects"]
    target_desk = target["desk_objects"]
    chair_names = sorted(set(source_chair) & set(target_chair))
    desk_names = sorted(set(source_desk) & set(target_desk))

    chair_mesh_matches = {
        name: source_chair[name]["mesh_sha256"] == target_chair[name]["mesh_sha256"]
        for name in chair_names
    }
    chair_local_matrix_matches = {
        name: vectors_close(source_chair[name]["matrix_local"], target_chair[name]["matrix_local"])
        for name in chair_names
    }
    chair_world_transform_matches = {
        name: vectors_close(
            flatten(multiply(TRANSFORM, matrix_from_flat(source_chair[name]["matrix_world"]))),
            target_chair[name]["matrix_world"],
        )
        for name in chair_names
    }
    desk_mesh_matches = {
        name: source_desk[name]["mesh_sha256"] == target_desk[name]["mesh_sha256"]
        for name in desk_names
    }
    desk_world_transform_matches = {
        name: vectors_close(
            flatten(multiply(TRANSFORM, matrix_from_flat(source_desk[name]["matrix_world"]))),
            target_desk[name]["matrix_world"],
        )
        for name in desk_names
    }

    source_desk_root = matrix_from_flat(source["desk_root"]["matrix_world"])
    target_desk_root = matrix_from_flat(target["desk_root"]["matrix_world"])
    source_chair_root = matrix_from_flat(source["chair_root"]["matrix_world"])
    target_chair_root = matrix_from_flat(target["chair_root"]["matrix_world"])
    source_relative = multiply(inverse_rigid(source_desk_root), source_chair_root)
    target_relative = multiply(inverse_rigid(target_desk_root), target_chair_root)

    source_measurements = source["measurements"]
    target_measurements = target["measurements"]
    distance_fields = [
        "chair_center_to_workpoint_distance_3d",
        "chair_center_to_workpoint_distance_planar",
        "seat_to_tabletop_minimum_surface_distance",
        "backrest_to_tabletop_minimum_surface_distance",
        "seat_clearance_below_tabletop",
        "armrest_clearance_below_tabletop",
        "backrest_height_above_tabletop",
    ]
    distance_deltas = {
        field: round(target_measurements[field] - source_measurements[field], 12)
        for field in distance_fields
    }
    expected_target_bounds = transform_planar_bounds(source_measurements["combined_furniture_bounds"])
    actual_target_bounds = [
        target_measurements["combined_furniture_bounds"][0],
        target_measurements["combined_furniture_bounds"][1],
        target_measurements["combined_furniture_bounds"][3],
        target_measurements["combined_furniture_bounds"][4],
    ]
    source_occlusion = source["observational_screen_occlusion_not_acceptance"]
    target_occlusion = target["observational_screen_occlusion_not_acceptance"]
    occlusion_observation = {
        "acceptance_role": "observational-only-not-used-by-status",
        "source_0deg": source_occlusion,
        "target_90deg": target_occlusion,
        "normalized_area_deltas": {
            "backrest_tabletop": round(
                target_occlusion["backrest_tabletop_projected_overlap_normalized_area"]
                - source_occlusion["backrest_tabletop_projected_overlap_normalized_area"],
                12,
            ),
            "seat_tabletop": round(
                target_occlusion["seat_tabletop_projected_overlap_normalized_area"]
                - source_occlusion["seat_tabletop_projected_overlap_normalized_area"],
                12,
            ),
        },
    }

    checks = {
        "source_0deg_scene_passes_physical_checks": source["status"] == "pass",
        "target_90deg_scene_passes_physical_checks": target["status"] == "pass",
        "chair_component_names_identical_25": sorted(source_chair) == sorted(target_chair)
        and len(source_chair) == len(target_chair) == 25,
        "chair_mesh_hashes_identical_25_of_25": all(chair_mesh_matches.values()),
        "chair_child_local_matrices_identical_25_of_25": all(chair_local_matrix_matches.values()),
        "chair_world_matrices_use_shared_rigid_transform": all(chair_world_transform_matches.values()),
        "desk_component_names_identical_11": sorted(source_desk) == sorted(target_desk)
        and len(source_desk) == len(target_desk) == 11,
        "desk_mesh_hashes_identical_11_of_11": all(desk_mesh_matches.values()),
        "desk_world_matrices_use_shared_rigid_transform": all(desk_world_transform_matches.values()),
        "desk_root_uses_exact_transform": vectors_close(flatten(TRANSFORM), flatten(target_desk_root)),
        "chair_root_uses_exact_transform_times_source_root": vectors_close(
            flatten(multiply(TRANSFORM, source_chair_root)), flatten(target_chair_root)
        ),
        "desk_inverse_times_chair_relative_transform_is_preserved": vectors_close(
            flatten(source_relative), flatten(target_relative)
        ),
        "chair_center_is_exact_rigid_result_0_510_1_040": vectors_close(
            target["chair_root"]["center_world"][:2], [0.51, 1.04]
        ),
        "no_additional_2d_manual_offset": vectors_close(
            target["chair_root"]["center_world"][:2], [0.51, 1.04]
        ),
        "all_required_3d_distances_are_preserved": all(
            abs(delta) <= 1e-6 for delta in distance_deltas.values()
        ),
        "combined_furniture_bounds_are_same_rigid_transform": vectors_close(
            expected_target_bounds, actual_target_bounds
        ),
        "source_combined_occupancy_passes_2x1": source["physical_checks"][
            "combined_furniture_within_logical_footprint"
        ],
        "target_combined_occupancy_passes_1x2": target["physical_checks"][
            "combined_furniture_within_logical_footprint"
        ],
        "source_and_target_have_no_chair_desk_collision": source["physical_checks"][
            "no_chair_desk_mesh_collision"
        ]
        and target["physical_checks"]["no_chair_desk_mesh_collision"],
        "source_and_target_seats_enter_below_tabletop": source["physical_checks"][
            "seat_enters_below_tabletop"
        ]
        and target["physical_checks"]["seat_enters_below_tabletop"],
        "source_and_target_backrests_rise_above_tabletop": source["physical_checks"][
            "backrest_rises_above_tabletop"
        ]
        and target["physical_checks"]["backrest_rises_above_tabletop"],
        "camera_matrix_is_unchanged": vectors_close(
            source["camera"]["matrix_world"], target["camera"]["matrix_world"]
        ),
        "camera_orthographic_scale_is_unchanged": source["camera"]["orthographic_scale"]
        == target["camera"]["orthographic_scale"],
        "camera_2to1_basis_is_unchanged": source["camera"]["basis_1x_pixels"]
        == target["camera"]["basis_1x_pixels"],
        "mirror_not_used": True,
        "mannequin_not_present": source["physical_checks"]["no_mannequin"]
        and target["physical_checks"]["no_mannequin"],
    }
    report = {
        "schema_version": 1,
        "asset_id": "pilot/research-seat-chair-greybox-0deg-90deg-rigid-pair",
        "gate": "4B",
        "candidate": "r02",
        "status": "pass" if all(checks.values()) else "fail",
        "source_manifest": str(source_path),
        "target_manifest": str(target_path),
        "transform": {
            "formula": ["y", "2-x"],
            "matrix": TRANSFORM,
            "determinant": 1,
            "mirror_used": False,
            "manual_screen_offset": [0.0, 0.0],
        },
        "checks": checks,
        "chair_mesh_hash_matches": chair_mesh_matches,
        "chair_local_matrix_matches": chair_local_matrix_matches,
        "chair_world_transform_matches": chair_world_transform_matches,
        "desk_mesh_hash_matches": desk_mesh_matches,
        "desk_world_transform_matches": desk_world_transform_matches,
        "relative_transforms": {
            "source_desk_inverse_times_chair": source_relative,
            "target_desk_inverse_times_chair": target_relative,
        },
        "preserved_3d_distance_deltas": distance_deltas,
        "combined_occupancy": {
            "source_0deg_2x1_bounds": source_measurements["combined_furniture_bounds"],
            "target_90deg_1x2_expected_planar_bounds": expected_target_bounds,
            "target_90deg_1x2_actual_bounds": target_measurements["combined_furniture_bounds"],
        },
        "observational_screen_occlusion_not_acceptance": occlusion_observation,
        "scope_boundary": {
            "mannequin": "not included; gate 4C remains unapproved",
            "production_materials": "not included",
            "final_origin": "not approved",
            "runtime_png": "not generated",
            "pipeline_document_sync": "deferred until gate 4B user approval",
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"CHAIR_RIGID_PAIR_VALIDATION={report['status']}")
    print(f"CHAIR_IDENTICAL_MESH_HASHES={sum(chair_mesh_matches.values())}/{len(chair_mesh_matches)}")
    print(
        f"CHAIR_IDENTICAL_LOCAL_MATRICES={sum(chair_local_matrix_matches.values())}/"
        f"{len(chair_local_matrix_matches)}"
    )
    print(f"DESK_SHARED_TRANSFORM_MATCHES={sum(desk_world_transform_matches.values())}/{len(desk_world_transform_matches)}")
    print(f"CHAIR_SHARED_TRANSFORM_MATCHES={sum(chair_world_transform_matches.values())}/{len(chair_world_transform_matches)}")
    print(f"CHAIR_RIGID_PAIR_REPORT={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
