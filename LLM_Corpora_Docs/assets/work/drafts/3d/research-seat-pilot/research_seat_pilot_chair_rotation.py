"""Gate-4B rigid rotation rules for the approved gate-4A chair assembly."""

from __future__ import annotations

from typing import Any

from research_seat_pilot_rotation import (
    ROTATION_CONFIG,
    inverse_rotate_point,
    rotate_axis,
    rotate_point,
    transform_bounds,
    transform_matrix_rows,
)


SOURCE_ACTUAL_PLANAR_BOUNDS = [0.565, 0.129798, 1.289531, 0.890202]

CHAIR_ROTATION_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "gate": "4B",
    "asset_id": "pilot/research-seat-chair-greybox-90deg",
    "source_asset_id": "pilot/research-seat-chair-greybox-0deg",
    "source_orientation_degrees": 0,
    "target_orientation_degrees": 90,
    "source_footprint": ROTATION_CONFIG["source_footprint"],
    "target_footprint": ROTATION_CONFIG["target_footprint"],
    "formula": ROTATION_CONFIG["formula"],
    "inverse_formula": ROTATION_CONFIG["inverse_formula"],
    "matrix": transform_matrix_rows(),
    "determinant": ROTATION_CONFIG["determinant"],
    "mirror_used": ROTATION_CONFIG["mirror_used"],
    "camera_change": ROTATION_CONFIG["camera_change"],
    "mesh_policy": "reuse-source-meshes-without-edit",
    "source_actual_planar_bounds": SOURCE_ACTUAL_PLANAR_BOUNDS,
    "target_expected_planar_bounds": transform_bounds(SOURCE_ACTUAL_PLANAR_BOUNDS),
}


def rotate_chair_point(point: list[float]) -> list[float]:
    return rotate_point(point)


def inverse_rotate_chair_point(point: list[float]) -> list[float]:
    return inverse_rotate_point(point)


def rotate_chair_axis(axis: list[int]) -> list[int]:
    return rotate_axis(axis)


def rotate_chair_bounds(bounds: list[float]) -> list[float]:
    return transform_bounds(bounds)


def source_root_matrix_rows() -> list[list[float]]:
    center_x, center_y = [float(value) for value in [0.96, 0.51]]
    return [
        [1.0, 0.0, 0.0, center_x],
        [0.0, 1.0, 0.0, center_y],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ]


def _multiply(left: list[list[float]], right: list[list[float]]) -> list[list[float]]:
    return [
        [sum(left[row][index] * right[index][column] for index in range(4)) for column in range(4)]
        for row in range(4)
    ]


def target_root_matrix_rows() -> list[list[float]]:
    return _multiply(transform_matrix_rows(), source_root_matrix_rows())
