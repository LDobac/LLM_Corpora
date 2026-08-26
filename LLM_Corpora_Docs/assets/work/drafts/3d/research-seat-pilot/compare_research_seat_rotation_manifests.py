"""Compare independently extracted 0° and 90° manifests."""

from __future__ import annotations

import json
import math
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


def multiply(left: list[list[float]], right: list[list[float]]) -> list[list[float]]:
    return [
        [sum(left[row][k] * right[k][column] for k in range(4)) for column in range(4)]
        for row in range(4)
    ]


def flatten(matrix: list[list[float]]) -> list[float]:
    return [value for row in matrix for value in row]


def vectors_close(left: list[float], right: list[float], tolerance: float = 1e-6) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def planar_bounds(spatial_bounds: list[float]) -> list[float]:
    return [spatial_bounds[0], spatial_bounds[1], spatial_bounds[3], spatial_bounds[4]]


def main() -> None:
    arguments = sys.argv[sys.argv.index("--") + 1 :]
    source_path, target_path, output_path = map(Path, arguments)
    source = json.loads(source_path.read_text(encoding="utf-8"))
    target = json.loads(target_path.read_text(encoding="utf-8"))
    source_objects = source["model_objects"]
    target_objects = target["model_objects"]
    shared_names = sorted(set(source_objects) & set(target_objects))

    mesh_matches = {
        name: source_objects[name]["mesh_sha256"] == target_objects[name]["mesh_sha256"]
        for name in shared_names
    }
    transform_matches = {}
    for name in shared_names:
        expected = flatten(multiply(TRANSFORM, matrix_from_flat(source_objects[name]["matrix_world"])))
        transform_matches[name] = vectors_close(expected, target_objects[name]["matrix_world"])

    target_bounds = {
        name: planar_bounds(target_objects[name]["spatial_bounds"]) for name in target_objects
    }
    ground_names = ["S1_T_Foot", "S2_T_Foot", "S3_T_Foot", "D1_Independent_Drawer"]

    def inside_1x2(bounds: list[float]) -> bool:
        return bounds[0] >= -1e-6 and bounds[1] >= -1e-6 and bounds[2] <= 1.0 + 1e-6 and bounds[3] <= 2.0 + 1e-6

    foot_axis_checks = {
        "S1": (target_bounds["S1_T_Foot"][2] - target_bounds["S1_T_Foot"][0])
        > (target_bounds["S1_T_Foot"][3] - target_bounds["S1_T_Foot"][1]),
        "S2": (target_bounds["S2_T_Foot"][3] - target_bounds["S2_T_Foot"][1])
        > (target_bounds["S2_T_Foot"][2] - target_bounds["S2_T_Foot"][0]),
        "S3": (target_bounds["S3_T_Foot"][3] - target_bounds["S3_T_Foot"][1])
        > (target_bounds["S3_T_Foot"][2] - target_bounds["S3_T_Foot"][0]),
    }
    drawer_gap = target_bounds["D1_Independent_Drawer"][0] - target_bounds["S3_T_Foot"][2]
    evidence = target["rotation_evidence"]
    checks = {
        "source_orientation_is_0": source["orientation_degrees"] == 0,
        "target_orientation_is_90": target["orientation_degrees"] == 90,
        "source_footprint_is_2x1": source["logical_footprint"] == [2.0, 1.0],
        "target_footprint_is_1x2": target["logical_footprint"] == [1, 2],
        "same_component_names": sorted(source_objects) == sorted(target_objects),
        "same_component_count_11": len(source_objects) == len(target_objects) == 11,
        "all_mesh_hashes_identical": all(mesh_matches.values()),
        "all_object_world_matrices_equal_single_rigid_transform": all(transform_matches.values()),
        "rotation_determinant_is_positive_one": math.isclose(
            TRANSFORM[0][0] * TRANSFORM[1][1] - TRANSFORM[0][1] * TRANSFORM[1][0], 1.0
        ),
        "mirror_not_used": evidence["mirror_used"] is False,
        "mesh_edit_not_used": evidence["mesh_edit_after_source_load"] is False,
        "source_blend_hash_matches_embedded_evidence": source["blend_sha256"] == evidence["source_0deg_sha256"],
        "camera_matrix_identical": vectors_close(source["camera"]["matrix_world"], target["camera"]["matrix_world"]),
        "camera_scale_identical": source["camera"]["orthographic_scale"] == target["camera"]["orthographic_scale"],
        "camera_basis_identical": source["camera"]["basis_1x_pixels"] == target["camera"]["basis_1x_pixels"],
        "all_rotated_ground_parts_within_1x2": all(inside_1x2(target_bounds[name]) for name in ground_names),
        "rotated_tabletop_within_1x2": inside_1x2(target_bounds["Tabletop_L_Short_Return_Convex_Front"]),
        "support_foot_axes_rotated": all(foot_axis_checks.values()),
        "drawer_remains_adjacent_to_S3": abs(drawer_gap - 0.03) <= 1e-6,
        "rigid_rotation_root_present": evidence["root_present"] is True,
    }
    report = {
        "schema_version": 1,
        "asset_id": "pilot/research-seat-l-desk-greybox-90deg",
        "status": "pass" if all(checks.values()) else "fail",
        "source_manifest": str(source_path),
        "target_manifest": str(target_path),
        "transform": {
            "formula": ["y", "2-x"],
            "matrix": TRANSFORM,
            "determinant": 1,
            "mirror_used": False,
        },
        "checks": checks,
        "mesh_hash_matches": mesh_matches,
        "object_transform_matches": transform_matches,
        "measurements": {
            "target_planar_bounds": target_bounds,
            "support_foot_axis_checks": foot_axis_checks,
            "drawer_to_S3_gap": round(drawer_gap, 6),
            "camera_basis_1x_pixels": target["camera"]["basis_1x_pixels"],
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"ROTATION_VALIDATION={report['status']}")
    print(f"IDENTICAL_MESH_HASH_COUNT={sum(mesh_matches.values())}/{len(mesh_matches)}")
    print(f"RIGID_TRANSFORM_MATCH_COUNT={sum(transform_matches.values())}/{len(transform_matches)}")
    print(f"ROTATION_REPORT={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
