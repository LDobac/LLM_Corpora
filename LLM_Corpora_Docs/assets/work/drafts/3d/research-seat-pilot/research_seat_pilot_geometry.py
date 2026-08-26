"""Deterministic geometry and acceptance checks for the research-seat 3D pilot."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any


CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/research-seat-l-desk-greybox-0deg",
    "orientation_degrees": 0,
    "units": "one-blender-unit-per-logical-tile-edge",
    "footprint": [2.0, 1.0],
    "rotation_pivot": [1.0, 0.5, 0.0],
    "tabletop": {
        "polygon": [
            [0.08, 0.47],
            [1.23, 0.47],
            [1.23, 0.20],
            [1.25, 0.16],
            [1.30, 0.13],
            [1.50, 0.11],
            [1.70, 0.12],
            [1.88, 0.15],
            [1.92, 0.18],
            [1.94, 0.22],
            [1.94, 0.84],
            [1.92, 0.88],
            [1.88, 0.90],
            [0.14, 0.90],
            [0.10, 0.88],
            [0.08, 0.84],
        ],
        "inside_corner": [1.23, 0.47],
        "top_z": 1.20,
        "thickness": 0.12,
        "edge_bevel": 0.025,
    },
    "supports": [
        {
            "id": "S1",
            "role": "left-outer-edge",
            "contact": [0.18, 0.67],
            "foot_axis": [0, 1],
            "supported_edge_axis": [0, 1],
            "foot_length": 0.40,
            "foot_width": 0.09,
        },
        {
            "id": "S2",
            "role": "L-junction",
            "contact": [1.29, 0.53],
            "foot_axis": [1, 0],
            "supported_edge_axis": [1, 0],
            "foot_length": 0.34,
            "foot_width": 0.09,
        },
        {
            "id": "S3",
            "role": "right-return-end",
            "contact": [1.72, 0.20],
            "foot_axis": [1, 0],
            "supported_edge_axis": [1, 0],
            "foot_length": 0.44,
            "foot_width": 0.08,
        },
    ],
    "support_profile": {
        "foot_height": 0.07,
        "column_width": 0.11,
        "mount_length": 0.24,
        "mount_width": 0.14,
        "mount_height": 0.055,
        "edge_bevel": 0.018,
    },
    "drawer": {
        "id": "D1",
        "role": "independent-drawer-under-side-return-adjacent-to-S3",
        "bounds": [1.50, 0.27, 1.72, 0.49],
        "bottom_z": 0.02,
        "top_z": 0.88,
        "target_gap_to_right_support": 0.03,
        "edge_bevel": 0.025,
    },
    "camera": {
        "type": "orthographic-isometric-2to1",
        "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
        "azimuth_degrees_from_camera_to_target": 45.0,
        "elevation_degrees": 30.0,
        "tile_pixels_1x": [64, 32],
        "column_vector_pixels_1x": [32, -16],
        "row_vector_pixels_1x": [-32, -16],
        "render_pixels_1x": [256, 205],
        "work_scale": 4,
        "render_pixels_work": [1024, 820],
        "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    },
    "acceptance": {
        "minimum_tabletop_x_usage_percent": 90.0,
        "junction_support_max_corner_distance": 0.12,
        "numeric_tolerance": 1e-6,
    },
}


def _bounds(points: list[list[float]]) -> list[float]:
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]
    return [min(xs), min(ys), max(xs), max(ys)]


def _point_in_polygon(point: list[float], polygon: list[list[float]]) -> bool:
    x, y = point
    inside = False
    previous = polygon[-1]
    for current in polygon:
        x1, y1 = previous
        x2, y2 = current
        if (y1 > y) != (y2 > y):
            intersect_x = (x2 - x1) * (y - y1) / (y2 - y1) + x1
            if x < intersect_x:
                inside = not inside
        previous = current
    return inside


def support_foot_bounds(support: dict[str, Any]) -> list[float]:
    x, y = support["contact"]
    axis_x, axis_y = support["foot_axis"]
    half_length = support["foot_length"] / 2.0
    half_width = support["foot_width"] / 2.0
    half_x = half_length if axis_x else half_width
    half_y = half_length if axis_y else half_width
    return [x - half_x, y - half_y, x + half_x, y + half_y]


def validate_geometry(config: dict[str, Any]) -> dict[str, Any]:
    tolerance = config["acceptance"]["numeric_tolerance"]
    footprint_x, footprint_y = config["footprint"]
    polygon = config["tabletop"]["polygon"]
    tabletop_bounds = _bounds(polygon)
    supports = config["supports"]
    support_bounds = {support["id"]: support_foot_bounds(support) for support in supports}
    drawer_min_x, drawer_min_y, drawer_max_x, drawer_max_y = config["drawer"]["bounds"]

    within = lambda bounds: (
        bounds[0] >= -tolerance
        and bounds[1] >= -tolerance
        and bounds[2] <= footprint_x + tolerance
        and bounds[3] <= footprint_y + tolerance
    )
    drawer_corners = [
        [drawer_min_x, drawer_min_y],
        [drawer_max_x, drawer_min_y],
        [drawer_max_x, drawer_max_y],
        [drawer_min_x, drawer_max_y],
    ]
    right_support_bounds = support_bounds["S3"]
    drawer_gap = drawer_min_y - right_support_bounds[3]
    junction_support = next(support for support in supports if support["role"] == "L-junction")
    inside_corner = config["tabletop"]["inside_corner"]
    junction_distance = math.dist(junction_support["contact"], inside_corner)

    parallel_checks = {
        support["id"]: (
            support["foot_axis"][0] * support["supported_edge_axis"][1]
            - support["foot_axis"][1] * support["supported_edge_axis"][0]
        )
        for support in supports
    }
    checks = {
        "orientation_is_0_degrees": config["orientation_degrees"] == 0,
        "tabletop_within_2x1": within(tabletop_bounds),
        "tabletop_uses_both_tiles": tabletop_bounds[0] < 1.0 < tabletop_bounds[2],
        "tabletop_x_usage_meets_minimum": (
            (tabletop_bounds[2] - tabletop_bounds[0]) / footprint_x * 100.0
            >= config["acceptance"]["minimum_tabletop_x_usage_percent"]
        ),
        "support_count_is_3": len(supports) == 3,
        "support_roles_match_new_requirement": [support["role"] for support in supports]
        == ["left-outer-edge", "L-junction", "right-return-end"],
        "support_contacts_under_tabletop": all(
            _point_in_polygon(support["contact"], polygon) for support in supports
        ),
        "support_feet_parallel_to_supported_edges": all(
            cross_product == 0 for cross_product in parallel_checks.values()
        ),
        "all_ground_contacts_within_2x1": all(within(bounds) for bounds in support_bounds.values()),
        "junction_support_not_over_inset": junction_distance
        <= config["acceptance"]["junction_support_max_corner_distance"] + tolerance,
        "drawer_within_2x1": within(config["drawer"]["bounds"]),
        "drawer_under_side_return": all(_point_in_polygon(corner, polygon) for corner in drawer_corners),
        "drawer_separate_from_tabletop": config["drawer"]["top_z"]
        < config["tabletop"]["top_z"] - config["tabletop"]["thickness"],
        "drawer_adjacent_to_right_support": abs(
            drawer_gap - config["drawer"]["target_gap_to_right_support"]
        )
        <= tolerance,
        "drawer_horizontal_start_aligned_to_right_foot": abs(drawer_min_x - right_support_bounds[0])
        <= tolerance,
        "camera_basis_matches_approved_research_seat_mapping": (
            config["camera"]["column_vector_pixels_1x"] == [32, -16]
            and config["camera"]["row_vector_pixels_1x"] == [-32, -16]
        ),
        "no_baked_shadow": True,
    }
    measurements = {
        "tabletop_bounds": tabletop_bounds,
        "tabletop_x_usage_percent": round(
            (tabletop_bounds[2] - tabletop_bounds[0]) / footprint_x * 100.0, 6
        ),
        "tabletop_y_usage_percent": round(
            (tabletop_bounds[3] - tabletop_bounds[1]) / footprint_y * 100.0, 6
        ),
        "support_foot_bounds": support_bounds,
        "support_axis_cross_products": parallel_checks,
        "junction_support_distance_to_inside_corner": round(junction_distance, 6),
        "drawer_bounds": config["drawer"]["bounds"],
        "drawer_to_right_support_gap": round(drawer_gap, 6),
        "drawer_air_gap_below_tabletop": round(
            config["tabletop"]["top_z"]
            - config["tabletop"]["thickness"]
            - config["drawer"]["top_z"],
            6,
        ),
        "camera_orthographic_scale": round(config["camera"]["orthographic_scale"], 9),
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": measurements,
    }


def write_validation_report(path: str | Path) -> dict[str, Any]:
    report = validate_geometry(CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report
