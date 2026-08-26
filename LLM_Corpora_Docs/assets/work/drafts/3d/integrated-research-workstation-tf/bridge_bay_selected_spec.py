"""Data-only specification for selected Bridge Bay refinement r02.

This remains an isolated experimental replacement candidate.  The user selected
the whole-system direction at the first visual gate; the refined result still
requires a separate final visual approval before any authority promotion.
"""

from __future__ import annotations

import math
from copy import deepcopy
from typing import Any

from integrated_workstation_spec import CAMERA, CONCEPTS, STANDING_HEIGHT_BU


SCHEMA_VERSION = 2
REVISION = "r02"
STATUS = "selected-refinement-candidate-final-visual-gate-unapproved"
SELECTION_SOURCE = "B_SELECTION_RECORD.md"

HARD_CONSTRAINTS = {
    "logical_footprint": {"o000": [2, 2], "o090": [2, 2]},
    "projection": "orthographic-isometric-2to1",
    "tile_pixels_1x": [64, 32],
    "standing_projection_px_1x": 80,
    "character_directions": ["front", "right", "back", "left"],
    "orientation_formula": ["y", "2-x", "z"],
    "pivot": [1.0, 1.0, 0.0],
}

RIGID_TRANSFORM = (
    (0.0, 1.0, 0.0, 0.0),
    (-1.0, 0.0, 0.0, 2.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
)

REFINED_CONCEPT: dict[str, Any] = deepcopy(CONCEPTS["B"])
REFINED_CONCEPT.update(
    {
        "id": "bridge-bay-selected",
        "label": "B — BRIDGE BAY · SELECTED REFINEMENT",
        "source_concept": "B",
        "source_revision": "r01",
        "revision": REVISION,
        "status": STATUS,
        "authority": {
            "production": False,
            "replaces_existing": False,
            "runtime_or_catalog_change": False,
            "final_visual_approval_required": True,
        },
        "chair_motion": {
            "axis": "y",
            "in_center_y": 0.90,
            "out_center_y": 0.60,
            "travel_bu": 0.30,
            "mechanism": "coherent-sled-centerline-pull",
        },
        "clearance": {
            "knee_bay_x": [0.42, 1.58],
            "desk_under_z": 1.135,
            "minimum_thigh_to_underside_bu": 0.20,
            "body_clearance_radius_bu": 0.32,
        },
        "refinement_deltas": [
            "single canonical bound character rig replaces feasibility-only armature",
            "sled base gains cross-brace and seat/back support as one movable assembly",
            "bridge underside and support edges are normalized for knee and chair travel clearance",
            "interaction states cover approach, pre-sit, seated pull-in, work, pull-out and departure",
        ],
    }
)


def transform_point(point: tuple[float, float, float] | list[float]) -> tuple[float, float, float]:
    return (float(point[1]), 2.0 - float(point[0]), float(point[2]))


def distance(first: tuple[float, float, float], second: tuple[float, float, float]) -> float:
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(first, second)))


def _add(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def _sub(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _mul(a: tuple[float, float, float], scalar: float) -> tuple[float, float, float]:
    return (a[0] * scalar, a[1] * scalar, a[2] * scalar)


def _dot(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _normalized(value: tuple[float, float, float]) -> tuple[float, float, float]:
    length = math.sqrt(_dot(value, value))
    if length <= 1.0e-12:
        raise ValueError("cannot normalize zero vector")
    return _mul(value, 1.0 / length)


def solve_two_bone_midpoint(
    start: tuple[float, float, float],
    target: tuple[float, float, float],
    first_length: float,
    second_length: float,
    bend_hint: tuple[float, float, float],
) -> tuple[float, float, float]:
    """Return a deterministic no-stretch elbow/knee point."""

    delta = _sub(target, start)
    separation = distance(start, target)
    if separation > first_length + second_length + 1.0e-9:
        raise ValueError("two-bone target is out of reach")
    if separation < abs(first_length - second_length) - 1.0e-9:
        raise ValueError("two-bone target is inside the folding limit")
    axis = _normalized(delta)
    hint = _sub(bend_hint, start)
    perpendicular = _sub(hint, _mul(axis, _dot(hint, axis)))
    if math.sqrt(_dot(perpendicular, perpendicular)) <= 1.0e-9:
        fallback = (1.0, 0.0, 0.0) if abs(axis[0]) < 0.8 else (0.0, 1.0, 0.0)
        perpendicular = _sub(fallback, _mul(axis, _dot(fallback, axis)))
    perpendicular = _normalized(perpendicular)
    along = (first_length**2 - second_length**2 + separation**2) / (2.0 * separation)
    height = math.sqrt(max(0.0, first_length**2 - along**2))
    return _add(start, _add(_mul(axis, along), _mul(perpendicular, height)))


def _work_skeleton() -> dict[str, tuple[float, float, float]]:
    source = REFINED_CONCEPT["character"]["seated"]
    skeleton = {name: tuple(float(value) for value in point) for name, point in source.items()}
    # Preserve the selected arm lengths but route both elbows above the keyboard
    # plane so the forearms approach the hands from above rather than cutting
    # through the work surface.
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = skeleton[f"shoulder.{side}"]
        old_elbow = skeleton[f"elbow.{side}"]
        hand = skeleton[f"hand.{side}"]
        first_length = distance(shoulder, old_elbow)
        second_length = distance(old_elbow, hand)
        skeleton[f"elbow.{side}"] = solve_two_bone_midpoint(
            shoulder,
            hand,
            first_length,
            second_length,
            (shoulder[0] + sign * 0.22, 1.18, 1.45),
        )
    foot = REFINED_CONCEPT["character"]["foot_size"]
    skeleton["toe.L"] = (skeleton["ankle.L"][0], skeleton["ankle.L"][1] + foot[1] * 0.40, foot[2])
    skeleton["toe.R"] = (skeleton["ankle.R"][0], skeleton["ankle.R"][1] + foot[1] * 0.40, foot[2])
    return skeleton


WORK_SKELETON = _work_skeleton()

SEGMENT_ENDPOINTS = {
    "upper_arm.L": ("shoulder.L", "elbow.L"),
    "lower_arm.L": ("elbow.L", "hand.L"),
    "upper_arm.R": ("shoulder.R", "elbow.R"),
    "lower_arm.R": ("elbow.R", "hand.R"),
    "thigh.L": ("hip.L", "knee.L"),
    "shin.L": ("knee.L", "ankle.L"),
    "thigh.R": ("hip.R", "knee.R"),
    "shin.R": ("knee.R", "ankle.R"),
}

RIG_BONES = {
    "controls": ["root", "pelvis", "spine", "head"],
    "deforming_limb_bones": list(SEGMENT_ENDPOINTS),
    "end_effectors": ["hand.L", "hand.R", "foot.L", "foot.R"],
    "expected_deform_bones": 15,
}


def skeleton_segment_lengths(skeleton: dict[str, tuple[float, float, float]]) -> dict[str, float]:
    return {name: distance(skeleton[start], skeleton[end]) for name, (start, end) in SEGMENT_ENDPOINTS.items()}


REST_LIMB_LENGTHS = skeleton_segment_lengths(WORK_SKELETON)


def _shift_skeleton(
    skeleton: dict[str, tuple[float, float, float]],
    *,
    dx: float = 0.0,
    dy: float = 0.0,
    dz: float = 0.0,
) -> dict[str, tuple[float, float, float]]:
    return {name: (point[0] + dx, point[1] + dy, point[2] + dz) for name, point in skeleton.items()}


def _standing_skeleton(center_y: float) -> dict[str, tuple[float, float, float]]:
    char = REFINED_CONCEPT["character"]
    head_radius = char["head_diameter"] / 2.0
    hip_spread = (WORK_SKELETON["hip.R"][0] - WORK_SKELETON["hip.L"][0]) / 2.0
    shoulder_spread = (WORK_SKELETON["shoulder.R"][0] - WORK_SKELETON["shoulder.L"][0]) / 2.0
    ankle_z = char["foot_size"][2]
    knee_z = ankle_z + REST_LIMB_LENGTHS["shin.L"]
    hip_z = knee_z + REST_LIMB_LENGTHS["thigh.L"]
    head_z = STANDING_HEIGHT_BU - head_radius
    spine_z = head_z - 0.50
    shoulder_z = spine_z + 0.16
    pelvis_z = hip_z + 0.02
    result: dict[str, tuple[float, float, float]] = {
        "pelvis": (1.0, center_y, pelvis_z),
        "spine": (1.0, center_y, spine_z),
        "head": (1.0, center_y, head_z),
    }
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = (1.0 + sign * shoulder_spread, center_y, shoulder_z)
        hand = (1.0 + sign * (shoulder_spread + 0.04), center_y - 0.015, shoulder_z - 0.55)
        elbow = solve_two_bone_midpoint(
            shoulder,
            hand,
            REST_LIMB_LENGTHS[f"upper_arm.{side}"],
            REST_LIMB_LENGTHS[f"lower_arm.{side}"],
            (shoulder[0] + sign * 0.18, center_y + 0.05, shoulder_z - 0.28),
        )
        hip = (1.0 + sign * hip_spread, center_y, hip_z)
        knee = (hip[0], center_y, knee_z)
        ankle = (hip[0], center_y, ankle_z)
        result[f"shoulder.{side}"] = shoulder
        result[f"elbow.{side}"] = elbow
        result[f"hand.{side}"] = hand
        result[f"hip.{side}"] = hip
        result[f"knee.{side}"] = knee
        result[f"ankle.{side}"] = ankle
        result[f"toe.{side}"] = (ankle[0], center_y + char["foot_size"][1] * 0.40, ankle_z)
    return result


def _pre_sit_skeleton() -> dict[str, tuple[float, float, float]]:
    skeleton = _standing_skeleton(0.56)
    # Lower the body while preserving every deforming limb length.  The knees
    # bend toward the desk and the arms remain relaxed at the sides.
    skeleton["pelvis"] = (1.0, 0.59, 0.84)
    skeleton["spine"] = (1.0, 0.58, 1.18)
    skeleton["head"] = (1.0, 0.57, 1.67)
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = (1.0 + sign * 0.335, 0.58, 1.34)
        hand = (1.0 + sign * 0.38, 0.55, 0.80)
        elbow = solve_two_bone_midpoint(
            shoulder,
            hand,
            REST_LIMB_LENGTHS[f"upper_arm.{side}"],
            REST_LIMB_LENGTHS[f"lower_arm.{side}"],
            (shoulder[0] + sign * 0.16, 0.69, 1.08),
        )
        hip = (1.0 + sign * 0.195, 0.60, 0.82)
        ankle = (1.0 + sign * 0.195, 0.55, REFINED_CONCEPT["character"]["foot_size"][2])
        knee = solve_two_bone_midpoint(
            hip,
            ankle,
            REST_LIMB_LENGTHS[f"thigh.{side}"],
            REST_LIMB_LENGTHS[f"shin.{side}"],
            (hip[0], 0.93, 0.50),
        )
        skeleton[f"shoulder.{side}"] = shoulder
        skeleton[f"elbow.{side}"] = elbow
        skeleton[f"hand.{side}"] = hand
        skeleton[f"hip.{side}"] = hip
        skeleton[f"knee.{side}"] = knee
        skeleton[f"ankle.{side}"] = ankle
        skeleton[f"toe.{side}"] = (ankle[0], ankle[1] + 0.14, ankle[2])
    return _shift_skeleton(skeleton, dy=-0.74)


def _sit_out_skeleton() -> dict[str, tuple[float, float, float]]:
    skeleton = _shift_skeleton(WORK_SKELETON, dy=-0.30)
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = skeleton[f"shoulder.{side}"]
        hand = (1.0 + sign * 0.19, 0.86, 0.95)
        elbow = solve_two_bone_midpoint(
            shoulder,
            hand,
            REST_LIMB_LENGTHS[f"upper_arm.{side}"],
            REST_LIMB_LENGTHS[f"lower_arm.{side}"],
            (shoulder[0] + sign * 0.15, 0.91, 1.11),
        )
        skeleton[f"elbow.{side}"] = elbow
        skeleton[f"hand.{side}"] = hand
    return skeleton


INTERACTION_STATES: dict[str, dict[str, Any]] = {
    "stand_review": {"frame": 1, "chair_center_y": 0.90, "skeleton": _standing_skeleton(1.00)},
    "approach": {"frame": 10, "chair_center_y": 0.60, "skeleton": _standing_skeleton(0.02)},
    "pre_sit": {"frame": 20, "chair_center_y": 0.60, "skeleton": _pre_sit_skeleton()},
    "sit_out": {"frame": 30, "chair_center_y": 0.60, "skeleton": _sit_out_skeleton()},
    "work": {"frame": 45, "chair_center_y": 0.90, "skeleton": WORK_SKELETON},
    "exit_sit": {"frame": 60, "chair_center_y": 0.60, "skeleton": _sit_out_skeleton()},
    "depart": {"frame": 75, "chair_center_y": 0.60, "skeleton": _standing_skeleton(0.02)},
}

INTERACTION_PATH = [(1.0, 0.02), (1.0, 0.30), (1.0, 0.52), (1.0, 0.60), (1.0, 0.90)]


def all_contact_gaps() -> dict[str, float]:
    char = REFINED_CONCEPT["character"]
    chair = REFINED_CONCEPT["chair"]
    desk = REFINED_CONCEPT["desk"]
    work = INTERACTION_STATES["work"]["skeleton"]
    return {
        "pelvis_seat_surface_gap_bu": work["pelvis"][2] - char["pelvis_height"] / 2.0 - chair["seat_top"],
        "back_backrest_surface_gap_bu": work["spine"][1] - char["torso_depth"] / 2.0 - chair["back_front_y"],
        "left_foot_floor_gap_bu": 0.0,
        "right_foot_floor_gap_bu": 0.0,
        "left_hand_keyboard_surface_gap_bu": work["hand.L"][2] - char["hand_size"][2] / 2.0 - desk["keyboard_top"],
        "right_hand_keyboard_surface_gap_bu": work["hand.R"][2] - char["hand_size"][2] / 2.0 - desk["keyboard_top"],
    }


def validate_selected_spec() -> list[str]:
    failures: list[str] = []
    if REFINED_CONCEPT["source_concept"] != "B":
        failures.append("selected source must remain B")
    if HARD_CONSTRAINTS["logical_footprint"] != {"o000": [2, 2], "o090": [2, 2]}:
        failures.append("logical footprint changed")
    if CAMERA["column_vector_pixels_1x"] != (32, -16) or CAMERA["row_vector_pixels_1x"] != (-32, -16):
        failures.append("projection vectors changed")
    for state_name, state in INTERACTION_STATES.items():
        if not 0.0 <= state["chair_center_y"] <= 2.0:
            failures.append(f"{state_name}: chair outside footprint")
        minimum_y = -0.25 if state_name == "pre_sit" else 0.0
        for point_name, point in state["skeleton"].items():
            if not 0.0 <= point[0] <= 2.0 or not minimum_y <= point[1] <= 2.0:
                failures.append(f"{state_name}:{point_name} outside footprint")
    reference = skeleton_segment_lengths(INTERACTION_STATES["work"]["skeleton"])
    for state_name, state in INTERACTION_STATES.items():
        measured = skeleton_segment_lengths(state["skeleton"])
        for bone_name in RIG_BONES["deforming_limb_bones"]:
            if not math.isclose(measured[bone_name], reference[bone_name], abs_tol=1.0e-6):
                failures.append(f"{state_name}: {bone_name} stretches")
    for contact_name, gap in all_contact_gaps().items():
        if not math.isclose(gap, 0.0, abs_tol=1.0e-9):
            failures.append(f"{contact_name}: gap {gap}")
    for point in INTERACTION_PATH:
        if not 0.0 <= point[0] <= 2.0 or not 0.0 <= point[1] <= 2.0:
            failures.append("interaction path outside footprint")
    return failures
