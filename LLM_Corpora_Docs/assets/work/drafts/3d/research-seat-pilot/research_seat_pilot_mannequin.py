"""Deterministic gate-4C seated-contact mannequin specification and analytic checks."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

from research_seat_pilot_chair import CHAIR_CONFIG
from research_seat_pilot_geometry import CONFIG as DESK_CONFIG
from research_seat_pilot_rotation import ROTATION_CONFIG, rotate_point, transform_matrix_rows


CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X = (
    DESK_CONFIG["camera"]["render_pixels_1x"][0]
    / DESK_CONFIG["camera"]["orthographic_scale"]
    * math.cos(math.radians(DESK_CONFIG["camera"]["elevation_degrees"]))
)
STANDING_HEIGHT_WORLD = 80.0 / CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X


MANNEQUIN_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/research-seat-mannequin-seated-contact",
    "gate": "4C",
    "anchor_reference": {
        "id": "anchor/character",
        "revision": "c-r01",
        "approved_proportion": "2.5-to-3-head",
        "approved_standing_height_pixels_1x": 80,
    },
    "orientation_degrees": 0,
    "facing_grid_direction": [0, 1],
    "root_center": CHAIR_CONFIG["base_center"],
    "parts": {
        "head": 1,
        "torso": 1,
        "pelvis": 1,
        "upper_arm": 2,
        "lower_arm": 2,
        "hand": 2,
        "thigh": 2,
        "shin": 2,
        "foot": 2,
    },
    "pose": {
        "id": "seated-contact",
        "source_pose_count": 1,
        "contacts": ["pelvis-seat", "left-foot-floor", "right-foot-floor", "back-backrest"],
        "neutral_hands": True,
        "keyboard_contact": False,
        "sit_idle_approved": False,
        "work_approved": False,
    },
    "materials": {
        "production_materials": False,
        "purpose": "single-neutral-grey-contact-mannequin-only",
        "neutral_grey_rgba": [0.50, 0.55, 0.59, 1.0],
    },
    "scale_reference": {
        "standing_height_world": STANDING_HEIGHT_WORLD,
        "camera_vertical_pixels_per_world_unit_1x": CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X,
        "standing_projection_pixels_1x": 80.0,
        "standing_origin": [0.0, 0.0, 0.0],
    },
    "head": {
        "center": [0.96, 0.54, 1.57],
        "size": [0.58, 0.36, 0.70],
    },
    "torso": {
        "center": [0.96, 0.405, 1.08],
        "size": [0.32, 0.10, 0.38],
        "edge_bevel": 0.04,
    },
    "pelvis": {
        "center": [0.96, 0.52, 0.895],
        "size": [0.30, 0.22, 0.125],
        "edge_bevel": 0.035,
    },
    "limbs": {
        "upper_arm_radius": 0.05,
        "lower_arm_radius": 0.045,
        "thigh_radius": 0.055,
        "shin_radius": 0.05,
        "joint_bevel": 0.012,
    },
    "hands": {
        "size": [0.14, 0.16, 0.18],
    },
    "feet": {
        "size": [0.13, 0.20, 0.11],
        "edge_bevel": 0.025,
    },
    "joints": {
        "spine_base": [0.96, 0.430, 0.94],
        "neck": [0.96, 0.405, 1.27],
        "left_shoulder": [0.80, 0.375, 1.20],
        "right_shoulder": [1.12, 0.375, 1.20],
        "left_elbow": [0.86, 0.41, 1.00],
        "right_elbow": [1.06, 0.41, 1.00],
        "left_wrist": [0.88, 0.62, 0.93],
        "right_wrist": [1.04, 0.62, 0.93],
        "left_hand": [0.88, 0.65, 0.93],
        "right_hand": [1.04, 0.65, 0.93],
        "left_hip": [0.875, 0.55, 0.90],
        "right_hip": [1.045, 0.55, 0.90],
        "left_knee": [0.875, 0.84, 0.90],
        "right_knee": [1.045, 0.84, 0.90],
        "left_ankle": [0.875, 0.85, 0.12],
        "right_ankle": [1.045, 0.85, 0.12],
        "left_foot": [0.875, 0.895, 0.055],
        "right_foot": [1.045, 0.895, 0.055],
    },
    "workpoint": {
        "role": "approved-desk-inside-corner-reference-not-keyboard-contact",
        "position": [
            DESK_CONFIG["tabletop"]["inside_corner"][0],
            DESK_CONFIG["tabletop"]["inside_corner"][1],
            DESK_CONFIG["tabletop"]["top_z"],
        ],
        "hand_extension_allowance": 0.09,
    },
    "rotation": {
        "formula": ROTATION_CONFIG["formula"],
        "matrix": transform_matrix_rows(),
        "determinant": ROTATION_CONFIG["determinant"],
        "manual_screen_offset": [0.0, 0.0],
        "direction_specific_repose": False,
        "direction_specific_mesh_edit": False,
    },
    "acceptance": {
        "numeric_tolerance": 1e-6,
        "minimum_knee_clearance_below_tabletop": 0.10,
        "minimum_elbow_armrest_plan_clearance": 0.01,
        "minimum_head_tabletop_vertical_clearance": 0.01,
        "spine_angle_from_vertical_degrees": [3.0, 12.0],
    },
}


def rotate_pose_point(point: list[float]) -> list[float]:
    """Apply the approved furniture transform to a 3D pose point without screen correction."""

    return rotate_point(point[:2]) + [point[2]]


def _box_bounds(center: list[float], size: list[float]) -> list[float]:
    return [
        center[0] - size[0] / 2.0,
        center[1] - size[1] / 2.0,
        center[2] - size[2] / 2.0,
        center[0] + size[0] / 2.0,
        center[1] + size[1] / 2.0,
        center[2] + size[2] / 2.0,
    ]


def _point_to_rectangle_distance(point: list[float], rectangle: list[float]) -> float:
    x, y = point[:2]
    min_x, min_y, max_x, max_y = rectangle
    return math.hypot(max(min_x - x, 0.0, x - max_x), max(min_y - y, 0.0, y - max_y))


def _distance(first: list[float], second: list[float]) -> float:
    return math.dist(first, second)


def validate_mannequin_contact(config: dict[str, Any]) -> dict[str, Any]:
    tolerance = config["acceptance"]["numeric_tolerance"]
    seat = CHAIR_CONFIG["seat"]
    seat_surface = max(
        seat["center"][2] + seat["outer_size"][2] / 2.0,
        seat["inset_center_z"] + seat["inset_size"][2] / 2.0,
    )
    pelvis_bounds = _box_bounds(config["pelvis"]["center"], config["pelvis"]["size"])
    foot_bounds = {
        side: _box_bounds(config["joints"][f"{side}_foot"], config["feet"]["size"])
        for side in ("left", "right")
    }
    torso_bounds = _box_bounds(config["torso"]["center"], config["torso"]["size"])
    head_bounds = _box_bounds(config["head"]["center"], config["head"]["size"])
    backrest_surface = CHAIR_CONFIG["backrest"]["center"][1] + CHAIR_CONFIG["backrest"]["outer_size"][1] / 2.0
    tabletop_bottom = DESK_CONFIG["tabletop"]["top_z"] - DESK_CONFIG["tabletop"]["thickness"]
    tabletop_top = DESK_CONFIG["tabletop"]["top_z"]
    knee_top = max(config["joints"][f"{side}_knee"][2] for side in ("left", "right")) + max(
        config["limbs"]["thigh_radius"], config["limbs"]["shin_radius"]
    )
    knee_clearance = tabletop_bottom - knee_top

    arms = CHAIR_CONFIG["armrests"]
    pad_half_x = arms["pad_size"][0] / 2.0
    pad_half_y = arms["pad_size"][1] / 2.0
    pad_rectangles = {
        side: [x - pad_half_x, arms["pad_center_y"] - pad_half_y, x + pad_half_x, arms["pad_center_y"] + pad_half_y]
        for side, x in zip(("left", "right"), arms["centers_x"])
    }
    elbow_clearances = {
        side: _point_to_rectangle_distance(config["joints"][f"{side}_elbow"], pad_rectangles[side])
        - config["limbs"]["lower_arm_radius"]
        for side in ("left", "right")
    }

    workpoint = config["workpoint"]["position"]
    reach_margins: dict[str, float] = {}
    for side in ("left", "right"):
        shoulder = config["joints"][f"{side}_shoulder"]
        elbow = config["joints"][f"{side}_elbow"]
        wrist = config["joints"][f"{side}_wrist"]
        maximum_reach = (
            _distance(shoulder, elbow)
            + _distance(elbow, wrist)
            + config["workpoint"]["hand_extension_allowance"]
        )
        reach_margins[side] = maximum_reach - _distance(shoulder, workpoint)

    spine_base = config["joints"]["spine_base"]
    neck = config["joints"]["neck"]
    spine_angle = math.degrees(
        math.atan2(
            math.hypot(neck[0] - spine_base[0], neck[1] - spine_base[1]),
            neck[2] - spine_base[2],
        )
    )
    standing_projected_height = (
        config["scale_reference"]["standing_height_world"]
        * config["scale_reference"]["camera_vertical_pixels_per_world_unit_1x"]
    )
    head_ratio = config["scale_reference"]["standing_height_world"] / config["head"]["size"][2]

    pelvis_gap = pelvis_bounds[2] - seat_surface
    foot_floor_gaps = {side: bounds[2] for side, bounds in foot_bounds.items()}
    back_gap = torso_bounds[1] - backrest_surface
    armrest_plan_clearance = min(elbow_clearances.values())
    head_tabletop_clearance = head_bounds[2] - tabletop_top
    tabletop_front_y = DESK_CONFIG["tabletop"]["inside_corner"][1]
    torso_tabletop_plan_gap = tabletop_front_y - torso_bounds[4]

    checks = {
        "approved_2_5_to_3_head_proportion": 2.5 - tolerance <= head_ratio <= 3.0 + tolerance,
        "standing_reference_projects_to_80px": abs(standing_projected_height - 80.0) <= tolerance,
        "single_seated_contact_source_pose": config["pose"]["id"] == "seated-contact"
        and config["pose"]["source_pose_count"] == 1,
        "pelvis_contacts_seat_without_vertical_penetration": abs(pelvis_gap) <= tolerance,
        "both_feet_contact_floor": all(abs(gap) <= tolerance for gap in foot_floor_gaps.values()),
        "back_contacts_backrest": abs(back_gap) <= tolerance,
        "neutral_spine_angle": config["acceptance"]["spine_angle_from_vertical_degrees"][0]
        <= spine_angle
        <= config["acceptance"]["spine_angle_from_vertical_degrees"][1],
        "knees_clear_tabletop_underside": knee_clearance
        >= config["acceptance"]["minimum_knee_clearance_below_tabletop"] - tolerance,
        "knees_clear_drawer_in_plan": max(
            config["joints"]["left_knee"][0], config["joints"]["right_knee"][0]
        )
        + config["limbs"]["thigh_radius"]
        < DESK_CONFIG["drawer"]["bounds"][0] - tolerance,
        "elbows_clear_armrests": armrest_plan_clearance
        >= config["acceptance"]["minimum_elbow_armrest_plan_clearance"] - tolerance,
        "hands_can_reach_approved_desk_reference": all(margin >= -tolerance for margin in reach_margins.values()),
        "head_clears_tabletop_vertically": head_tabletop_clearance
        >= config["acceptance"]["minimum_head_tabletop_vertical_clearance"] - tolerance,
        "torso_stays_behind_tabletop_edge": torso_tabletop_plan_gap >= -tolerance,
        "rigid_target_has_no_screen_offset_or_repose": config["rotation"]["manual_screen_offset"] == [0.0, 0.0]
        and config["rotation"]["direction_specific_repose"] is False
        and config["rotation"]["direction_specific_mesh_edit"] is False,
        "production_character_states_remain_out_of_scope": config["pose"]["sit_idle_approved"] is False
        and config["pose"]["work_approved"] is False
        and config["materials"]["production_materials"] is False,
    }
    measurements = {
        "head_count_ratio": round(head_ratio, 9),
        "standing_height_world": round(config["scale_reference"]["standing_height_world"], 9),
        "standing_projection_pixels_1x": round(standing_projected_height, 9),
        "pelvis_to_seat_surface_gap": round(pelvis_gap, 9),
        "foot_floor_gaps": {side: round(gap, 9) for side, gap in foot_floor_gaps.items()},
        "back_to_backrest_surface_gap": round(back_gap, 9),
        "spine_angle_from_vertical_degrees": round(spine_angle, 9),
        "knee_clearance_below_tabletop": round(knee_clearance, 9),
        "knee_clearance_from_drawer_x": round(
            DESK_CONFIG["drawer"]["bounds"][0]
            - max(config["joints"]["left_knee"][0], config["joints"]["right_knee"][0])
            - config["limbs"]["thigh_radius"],
            9,
        ),
        "elbow_clearance_from_armrest_plan": round(armrest_plan_clearance, 9),
        "elbow_clearances": {side: round(value, 9) for side, value in elbow_clearances.items()},
        "hand_reach_margin": {side: round(value, 9) for side, value in reach_margins.items()},
        "head_clearance_above_tabletop": round(head_tabletop_clearance, 9),
        "torso_gap_behind_tabletop_edge": round(torso_tabletop_plan_gap, 9),
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "gate": config["gate"],
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": measurements,
    }


def write_mannequin_contact_report(path: str | Path) -> dict[str, Any]:
    report = validate_mannequin_contact(MANNEQUIN_CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report
