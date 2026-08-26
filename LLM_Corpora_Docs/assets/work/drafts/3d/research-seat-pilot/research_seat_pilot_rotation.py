"""Rigid 0-to-90-degree transform for the research-seat pilot."""

from __future__ import annotations

from typing import Any

from research_seat_pilot_geometry import support_foot_bounds


ROTATION_CONFIG: dict[str, Any] = {
    "source_orientation_degrees": 0,
    "target_orientation_degrees": 90,
    "source_footprint": [2, 1],
    "target_footprint": [1, 2],
    "source_center": [1.0, 0.5],
    "target_center": [0.5, 1.0],
    "formula": ["y", "2-x"],
    "inverse_formula": ["2-y", "x"],
    "linear_matrix": [[0, 1], [-1, 0]],
    "translation": [0, 2],
    "determinant": 1,
    "mirror_used": False,
    "camera_change": "none",
}


def rotate_point(point: list[float]) -> list[float]:
    x, y = point
    return [round(y, 12), round(2.0 - x, 12)]


def inverse_rotate_point(point: list[float]) -> list[float]:
    x, y = point
    return [round(2.0 - y, 12), round(x, 12)]


def rotate_axis(axis: list[int]) -> list[int]:
    x, y = axis
    return [y, -x]


def transform_bounds(bounds: list[float]) -> list[float]:
    min_x, min_y, max_x, max_y = bounds
    transformed = [
        rotate_point([min_x, min_y]),
        rotate_point([max_x, min_y]),
        rotate_point([max_x, max_y]),
        rotate_point([min_x, max_y]),
    ]
    xs = [point[0] for point in transformed]
    ys = [point[1] for point in transformed]
    return [min(xs), min(ys), max(xs), max(ys)]


def transformed_planar_bounds(config: dict[str, Any]) -> dict[str, list[float]]:
    polygon = [rotate_point(point) for point in config["tabletop"]["polygon"]]
    xs = [point[0] for point in polygon]
    ys = [point[1] for point in polygon]
    result = {"tabletop": [min(xs), min(ys), max(xs), max(ys)]}
    for support in config["supports"]:
        result[support["id"]] = transform_bounds(support_foot_bounds(support))
    result[config["drawer"]["id"]] = transform_bounds(config["drawer"]["bounds"])
    return result


def transform_matrix_rows() -> list[list[float]]:
    return [
        [0.0, 1.0, 0.0, 0.0],
        [-1.0, 0.0, 0.0, 2.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ]

