"""Deterministic gate-4A chair design and analytic acceptance checks."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

from research_seat_pilot_geometry import CONFIG as DESK_CONFIG, support_foot_bounds


CHAIR_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/research-seat-chair-greybox-0deg",
    "gate": "4A",
    "orientation_degrees": 0,
    "facing_grid_direction": [0, 1],
    "base_center": [0.96, 0.51],
    "logical_footprint": [2.0, 1.0],
    "identity": {
        "outer_shell": "rounded-white-shell",
        "inset": "steel-blue-inset",
        "proportion_language": "chunky-premium-miniature",
        "structural_source": "deterministic-3d-not-copied-from-2d-reference",
    },
    "components": {
        "seat": 1,
        "backrest": 1,
        "armrest": 2,
        "center_column": 1,
        "spoke": 5,
        "caster": 5,
    },
    "assembly": {
        "single_connected_assembly": True,
        "root_name": "Chair_0deg_Root",
        "common_edge_bevel": 0.022,
    },
    "seat": {
        "center": [0.96, 0.55, 0.725],
        "outer_size": [0.50, 0.48, 0.13],
        "inset_center_z": 0.805,
        "inset_size": [0.42, 0.39, 0.055],
        "front_rounding": 0.045,
    },
    "backrest": {
        "center": [0.96, 0.295, 1.105],
        "outer_size": [0.52, 0.12, 0.65],
        "inset_center": [0.96, 0.226, 1.115],
        "inset_size": [0.40, 0.035, 0.46],
        "edge_bevel": 0.055,
    },
    "armrests": {
        "centers_x": [0.755, 1.165],
        "pad_center_y": 0.535,
        "pad_center_z": 0.975,
        "pad_size": [0.10, 0.30, 0.09],
        "post_center_y": 0.390,
        "post_size": [0.085, 0.09, 0.235],
        "post_center_z": 0.855,
    },
    "base": {
        "column_radius": 0.075,
        "column_bottom_z": 0.16,
        "column_top_z": 0.68,
        "hub_radius": 0.115,
        "hub_center_z": 0.135,
        "hub_height": 0.11,
        "spoke_count": 5,
        "spoke_angle_offset_degrees": 36.0,
        "spoke_inner_radius": 0.07,
        "spoke_outer_radius": 0.315,
        "spoke_width": 0.075,
        "spoke_height": 0.07,
        "spoke_center_z": 0.125,
        "caster_center_radius": 0.34,
        "caster_wheel_radius": 0.055,
        "caster_wheel_width": 0.045,
        "caster_wheel_center_z": 0.055,
        "caster_fork_top_z": 0.155,
    },
    "materials": {
        "production_materials": False,
        "purpose": "flat-greybox-part-identification-only",
        "outer_shell_rgba": [0.78, 0.81, 0.84, 1.0],
        "steel_blue_inset_rgba": [0.16, 0.38, 0.54, 1.0],
        "graphite_base_rgba": [0.13, 0.15, 0.18, 1.0],
    },
    "contains_mannequin": False,
    "acceptance": {
        "numeric_tolerance": 1e-6,
        "minimum_ground_clearance_from_desk": 0.01,
    },
}


def _point_to_rectangle_distance(point: list[float], rectangle: list[float]) -> float:
    x, y = point
    min_x, min_y, max_x, max_y = rectangle
    dx = max(min_x - x, 0.0, x - max_x)
    dy = max(min_y - y, 0.0, y - max_y)
    return math.hypot(dx, dy)


def caster_centers(config: dict[str, Any]) -> list[list[float]]:
    center_x, center_y = config["base_center"]
    base = config["base"]
    return [
        [
            center_x + base["caster_center_radius"] * math.cos(math.radians(angle)),
            center_y + base["caster_center_radius"] * math.sin(math.radians(angle)),
        ]
        for angle in (
            base["spoke_angle_offset_degrees"] + index * 360.0 / base["spoke_count"]
            for index in range(base["spoke_count"])
        )
    ]


def validate_chair_design(config: dict[str, Any]) -> dict[str, Any]:
    tolerance = config["acceptance"]["numeric_tolerance"]
    desk_tabletop = DESK_CONFIG["tabletop"]
    tabletop_bottom = desk_tabletop["top_z"] - desk_tabletop["thickness"]
    tabletop_top = desk_tabletop["top_z"]

    seat = config["seat"]
    seat_outer_top = seat["center"][2] + seat["outer_size"][2] / 2.0
    seat_inset_top = seat["inset_center_z"] + seat["inset_size"][2] / 2.0
    seat_top = max(seat_outer_top, seat_inset_top)
    armrests = config["armrests"]
    armrest_top = armrests["pad_center_z"] + armrests["pad_size"][2] / 2.0
    backrest = config["backrest"]
    backrest_top = backrest["center"][2] + backrest["outer_size"][2] / 2.0

    centers = caster_centers(config)
    wheel_radius = config["base"]["caster_wheel_radius"]
    footprint_bounds = [
        min(point[0] for point in centers) - wheel_radius,
        min(point[1] for point in centers) - wheel_radius,
        max(point[0] for point in centers) + wheel_radius,
        max(point[1] for point in centers) + wheel_radius,
    ]
    desk_ground_rectangles = {
        support["id"]: support_foot_bounds(support) for support in DESK_CONFIG["supports"]
    }
    desk_ground_rectangles["D1"] = DESK_CONFIG["drawer"]["bounds"]
    clearances = {
        f"caster_{caster_index + 1}_to_{desk_id}": _point_to_rectangle_distance(center, bounds)
        - wheel_radius
        for caster_index, center in enumerate(centers)
        for desk_id, bounds in desk_ground_rectangles.items()
    }
    minimum_ground_clearance = min(clearances.values())
    footprint_x, footprint_y = config["logical_footprint"]
    required_counts = {
        "seat": 1,
        "backrest": 1,
        "armrest": 2,
        "center_column": 1,
        "spoke": 5,
        "caster": 5,
    }

    checks = {
        "approved_identity_is_preserved": config["identity"]
        == {
            "outer_shell": "rounded-white-shell",
            "inset": "steel-blue-inset",
            "proportion_language": "chunky-premium-miniature",
            "structural_source": "deterministic-3d-not-copied-from-2d-reference",
        },
        "approved_0deg_direction_and_position_are_preserved": config["orientation_degrees"] == 0
        and config["facing_grid_direction"] == [0, 1]
        and config["base_center"] == [0.96, 0.51],
        "required_component_counts_match": config["components"] == required_counts,
        "single_connected_assembly_declared": config["assembly"]["single_connected_assembly"] is True,
        "seat_can_pass_below_tabletop": seat_top < tabletop_bottom - tolerance,
        "armrests_can_pass_below_tabletop": armrest_top < tabletop_bottom - tolerance,
        "backrest_rises_above_tabletop": backrest_top > tabletop_top + tolerance,
        "five_casters_contact_floor": len(centers) == 5
        and abs(config["base"]["caster_wheel_center_z"] - wheel_radius) <= tolerance,
        "chair_ground_footprint_within_2x1": footprint_bounds[0] >= -tolerance
        and footprint_bounds[1] >= -tolerance
        and footprint_bounds[2] <= footprint_x + tolerance
        and footprint_bounds[3] <= footprint_y + tolerance,
        "analytic_ground_clearance_from_desk": minimum_ground_clearance
        >= config["acceptance"]["minimum_ground_clearance_from_desk"] - tolerance,
        "identifier_colors_are_not_production_materials": config["materials"]["production_materials"]
        is False
        and config["materials"]["purpose"] == "flat-greybox-part-identification-only",
        "mannequin_is_out_of_scope": config["contains_mannequin"] is False,
    }
    measurements = {
        "required_component_counts": required_counts,
        "seat_top_z": round(seat_top, 6),
        "seat_clearance_below_tabletop": round(tabletop_bottom - seat_top, 6),
        "armrest_top_z": round(armrest_top, 6),
        "armrest_clearance_below_tabletop": round(tabletop_bottom - armrest_top, 6),
        "backrest_top_z": round(backrest_top, 6),
        "backrest_height_above_tabletop": round(backrest_top - tabletop_top, 6),
        "caster_centers": [[round(value, 6) for value in center] for center in centers],
        "chair_ground_footprint_bounds": [round(value, 6) for value in footprint_bounds],
        "minimum_ground_clearance_from_desk": round(minimum_ground_clearance, 6),
        "ground_clearances": {key: round(value, 6) for key, value in clearances.items()},
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "gate": config["gate"],
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": measurements,
    }


def write_chair_design_report(path: str | Path) -> dict[str, Any]:
    report = validate_chair_design(CHAIR_CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report
