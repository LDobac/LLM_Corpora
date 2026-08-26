"""Data-only specification for the integrated research workstation TF r01.

The three concepts are experimental replacement candidates.  Nothing in this
module is production, catalog, runtime, P1, 4B, 4C, C0, or R2 authority.
"""

from __future__ import annotations

import math
from copy import deepcopy
from typing import Any


SCHEMA_VERSION = 1
REVISION = "r01"
STATUS = "experimental-replacement-candidate-first-visual-gate-unapproved"

TILE_PIXELS_1X = (64, 32)
FOOTPRINT = (2.0, 2.0)
PIVOT = (1.0, 1.0, 0.0)
RIGID_TRANSFORM = (
    (0.0, 1.0, 0.0, 0.0),
    (-1.0, 0.0, 0.0, 2.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
)

CAMERA = {
    "id": "integrated-tf-fixed-orthographic-2to1",
    "camera_position_direction": (-1.0, -1.0, 0.816496580927726),
    "elevation_degrees": 30.0,
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "target": (1.0, 1.0, 0.82),
    "render_4x": (1024, 820),
    "render_1x": (256, 205),
    "column_vector_pixels_1x": (32, -16),
    "row_vector_pixels_1x": (-32, -16),
}

# The exact vertical world size that projects to 80 pixels under the fixed
# camera is measured again inside Blender and recorded in metadata.  This value
# is the deterministic design target used before that measurement.
STANDING_HEIGHT_BU = 2.0412407980755742

MATERIAL_ROLES = {
    "desk_primary": "concrete_resin",
    "desk_structure": "powder_coated_steel",
    "chair_shell": "molded_plastic_steel_blue",
    "chair_structure": "molded_plastic_graphite",
    "monitor": "molded_plastic_graphite",
    "screen": "frosted_glass",
    "character_body": "molded_plastic_steel_blue",
    "character_secondary": "powder_coated_steel",
    "character_skin": "tf-skin-greybox",
    "contact": "tf-contact-emission",
}


def _character(
    *,
    head_count: float,
    shoulder_width: float,
    torso_depth: float,
    torso_height: float,
    pelvis_width: float,
    pelvis_depth: float,
    thigh_radius: float,
    shin_radius: float,
    foot_size: tuple[float, float, float],
    seated: dict[str, Any],
) -> dict[str, Any]:
    head_diameter = STANDING_HEIGHT_BU / head_count
    return {
        "head_count": head_count,
        "standing_height_bu": STANDING_HEIGHT_BU,
        "head_diameter": head_diameter,
        "shoulder_width": shoulder_width,
        "torso_depth": torso_depth,
        "torso_height": torso_height,
        "pelvis_width": pelvis_width,
        "pelvis_depth": pelvis_depth,
        "pelvis_height": 0.30,
        "thigh_radius": thigh_radius,
        "shin_radius": shin_radius,
        "upper_arm_radius": 0.105,
        "lower_arm_radius": 0.088,
        "hand_size": (0.18, 0.21, 0.13),
        "foot_size": foot_size,
        "seated": seated,
    }


CONCEPTS: dict[str, dict[str, Any]] = {
    "A": {
        "id": "halo-dock",
        "label": "A — HALO DOCK",
        "short": "low open rail / pedestal chair / rear-left exit",
        "recommendation": "TF recommendation: clearest whole-system silhouette at actual 1x",
        "topology": "halo",
        "accent": "#52D8C5",
        "desk": {
            "work_surface_top": 1.245,
            "work_surface_under": 1.105,
            "keyboard_top": 1.270,
            "monitor_center": (1.0, 1.66, 1.66),
            "workpoints": {"L": (0.87, 1.405, 1.335), "R": (1.13, 1.405, 1.335)},
        },
        "chair": {
            "center": (1.0, 0.93),
            "seat_size": (0.72, 0.62, 0.14),
            "seat_top": 0.65,
            "back_front_y": 0.780,
            "back_size": (0.66, 0.16, 0.72),
            "back_center_z": 1.03,
            "movement": "rear slide 0.22 BU, then rear-left egress",
        },
        "character": _character(
            head_count=2.72,
            shoulder_width=0.62,
            torso_depth=0.35,
            torso_height=0.69,
            pelvis_width=0.47,
            pelvis_depth=0.34,
            thigh_radius=0.135,
            shin_radius=0.115,
            foot_size=(0.24, 0.34, 0.14),
            seated={
                "pelvis": (1.0, 0.945, 0.80),
                "spine": (1.0, 0.955, 1.17),
                "head": (1.0, 0.985, 1.69),
                "shoulder.L": (0.70, 0.985, 1.36),
                "shoulder.R": (1.30, 0.985, 1.36),
                "elbow.L": (0.74, 1.205, 1.19),
                "elbow.R": (1.26, 1.205, 1.19),
                "hand.L": (0.87, 1.405, 1.335),
                "hand.R": (1.13, 1.405, 1.335),
                "hip.L": (0.83, 1.00, 0.79),
                "hip.R": (1.17, 1.00, 0.79),
                "knee.L": (0.83, 1.285, 0.49),
                "knee.R": (1.17, 1.285, 0.49),
                "ankle.L": (0.83, 1.385, 0.14),
                "ankle.R": (1.17, 1.385, 0.14),
            },
        ),
        "interaction": {
            "access_side": "rear-left",
            "path": [(0.16, 0.20), (0.45, 0.38), (0.72, 0.58), (0.92, 0.73), (1.0, 0.93)],
            "chair_adjust": [(0.92, 0.73), (1.0, 0.93)],
            "clearance_radius": 0.29,
        },
        "delta_summary": [
            "new open crescent work rail; not the approved L-desk topology",
            "low 0.65 BU seat and 1.245 BU surface designed with the body",
            "wide pelvis + short shins retained; no P1 D/E/F thin-chain solution",
        ],
    },
    "B": {
        "id": "bridge-bay",
        "label": "B — BRIDGE BAY",
        "short": "straight bridge / sled chair / front-center approach",
        "recommendation": "Alternative: broadest, calmest seated body and simplest access logic",
        "topology": "bridge",
        "accent": "#61A8E8",
        "desk": {
            "work_surface_top": 1.285,
            "work_surface_under": 1.135,
            "keyboard_top": 1.300,
            "monitor_center": (1.0, 1.70, 1.70),
            "workpoints": {"L": (0.85, 1.43, 1.365), "R": (1.15, 1.43, 1.365)},
        },
        "chair": {
            "center": (1.0, 0.90),
            "seat_size": (0.82, 0.70, 0.15),
            "seat_top": 0.64,
            "back_front_y": 0.735,
            "back_size": (0.78, 0.18, 0.68),
            "back_center_z": 1.00,
            "movement": "straight sled travel 0.30 BU along the centerline",
        },
        "character": _character(
            head_count=2.58,
            shoulder_width=0.69,
            torso_depth=0.38,
            torso_height=0.66,
            pelvis_width=0.53,
            pelvis_depth=0.37,
            thigh_radius=0.145,
            shin_radius=0.122,
            foot_size=(0.26, 0.35, 0.15),
            seated={
                "pelvis": (1.0, 0.92, 0.79),
                "spine": (1.0, 0.925, 1.15),
                "head": (1.0, 0.965, 1.68),
                "shoulder.L": (0.665, 0.96, 1.34),
                "shoulder.R": (1.335, 0.96, 1.34),
                "elbow.L": (0.71, 1.22, 1.18),
                "elbow.R": (1.29, 1.22, 1.18),
                "hand.L": (0.85, 1.43, 1.365),
                "hand.R": (1.15, 1.43, 1.365),
                "hip.L": (0.805, 0.985, 0.78),
                "hip.R": (1.195, 0.985, 0.78),
                "knee.L": (0.805, 1.285, 0.49),
                "knee.R": (1.195, 1.285, 0.49),
                "ankle.L": (0.805, 1.405, 0.15),
                "ankle.R": (1.195, 1.405, 0.15),
            },
        ),
        "interaction": {
            "access_side": "front-center",
            "path": [(1.0, 0.08), (1.0, 0.30), (1.0, 0.52), (1.0, 0.70), (1.0, 0.90)],
            "chair_adjust": [(1.0, 0.60), (1.0, 0.90)],
            "clearance_radius": 0.32,
        },
        "delta_summary": [
            "new straight bridge with an open knee bay; no L-return or five-caster chair",
            "broad 2.58-head body and deep 0.82×0.70 BU seat read as one scale family",
            "centerline sled movement makes approach and exit explicit",
        ],
    },
    "C": {
        "id": "sidecar-step",
        "label": "C — SIDECAR STEP",
        "short": "split-level wing / swivel seat / right-side access",
        "recommendation": "Alternative: clearest hand reach and most open side-entry envelope",
        "topology": "sidecar",
        "accent": "#9A8FE8",
        "desk": {
            "work_surface_top": 1.31,
            "work_surface_under": 1.16,
            "keyboard_top": 1.190,
            "monitor_center": (0.83, 1.68, 1.70),
            "workpoints": {"L": (0.77, 1.39, 1.255), "R": (1.04, 1.39, 1.255)},
        },
        "chair": {
            "center": (0.91, 0.88),
            "seat_size": (0.72, 0.64, 0.14),
            "seat_top": 0.62,
            "back_front_y": 0.750,
            "back_size": (0.66, 0.17, 0.70),
            "back_center_z": 1.02,
            "movement": "right-side entry, then 18-degree swivel into the workpoint",
        },
        "character": _character(
            head_count=2.86,
            shoulder_width=0.60,
            torso_depth=0.33,
            torso_height=0.72,
            pelvis_width=0.45,
            pelvis_depth=0.33,
            thigh_radius=0.125,
            shin_radius=0.112,
            foot_size=(0.23, 0.33, 0.14),
            seated={
                "pelvis": (0.91, 0.895, 0.77),
                "spine": (0.91, 0.915, 1.17),
                "head": (0.91, 0.97, 1.69),
                "shoulder.L": (0.62, 0.97, 1.36),
                "shoulder.R": (1.20, 0.97, 1.36),
                "elbow.L": (0.65, 1.20, 1.19),
                "elbow.R": (1.18, 1.20, 1.19),
                "hand.L": (0.77, 1.39, 1.255),
                "hand.R": (1.04, 1.39, 1.255),
                "hip.L": (0.75, 0.97, 0.76),
                "hip.R": (1.07, 0.97, 0.76),
                "knee.L": (0.75, 1.27, 0.47),
                "knee.R": (1.07, 1.27, 0.47),
                "ankle.L": (0.75, 1.40, 0.14),
                "ankle.R": (1.07, 1.40, 0.14),
            },
        ),
        "interaction": {
            "access_side": "right-side",
            "path": [(1.86, 0.30), (1.62, 0.43), (1.40, 0.57), (1.18, 0.72), (0.91, 0.88)],
            "chair_adjust": [(1.18, 0.72), (0.91, 0.88)],
            "clearance_radius": 0.30,
        },
        "delta_summary": [
            "new split-level work surface; hands use a lower keyboard wing",
            "right-side approach is structurally different from rear/front access concepts",
            "2.86-head body stays compact and thick instead of using long thin P1 legs",
        ],
    },
}


def transform_point(point: tuple[float, float, float]) -> tuple[float, float, float]:
    """Apply the canonical 0° -> 90° square-footprint rigid transform."""

    x, y, z = point
    return (y, 2.0 - x, z)


def transform_xy(point: tuple[float, float]) -> tuple[float, float]:
    x, y = point
    return (y, 2.0 - x)


def concept_copy(concept_id: str) -> dict[str, Any]:
    return deepcopy(CONCEPTS[concept_id])


def distance(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    return math.sqrt(sum((left - right) ** 2 for left, right in zip(a, b)))


def seated_segment_lengths(concept: dict[str, Any]) -> dict[str, float]:
    joints = concept["character"]["seated"]
    return {
        "upper_arm.L": distance(joints["shoulder.L"], joints["elbow.L"]),
        "upper_arm.R": distance(joints["shoulder.R"], joints["elbow.R"]),
        "lower_arm.L": distance(joints["elbow.L"], joints["hand.L"]),
        "lower_arm.R": distance(joints["elbow.R"], joints["hand.R"]),
        "thigh.L": distance(joints["hip.L"], joints["knee.L"]),
        "thigh.R": distance(joints["hip.R"], joints["knee.R"]),
        "shin.L": distance(joints["knee.L"], joints["ankle.L"]),
        "shin.R": distance(joints["knee.R"], joints["ankle.R"]),
    }


def all_contact_points(concept: dict[str, Any]) -> dict[str, tuple[float, float, float]]:
    joints = concept["character"]["seated"]
    chair = concept["chair"]
    return {
        "pelvis_seat": (joints["pelvis"][0], joints["pelvis"][1], chair["seat_top"]),
        "back_backrest": (joints["spine"][0], chair["back_front_y"], joints["spine"][2]),
        "left_foot_floor": (joints["ankle.L"][0], joints["ankle.L"][1], 0.0),
        "right_foot_floor": (joints["ankle.R"][0], joints["ankle.R"][1], 0.0),
        "left_hand_work": concept["desk"]["workpoints"]["L"],
        "right_hand_work": concept["desk"]["workpoints"]["R"],
    }


def validate_spec() -> list[str]:
    failures: list[str] = []
    for concept_id, concept in CONCEPTS.items():
        head_count = concept["character"]["head_count"]
        if not 2.5 <= head_count <= 3.0:
            failures.append(f"{concept_id}: head count outside 2.5..3.0")
        for name, point in all_contact_points(concept).items():
            if not (0.0 <= point[0] <= 2.0 and 0.0 <= point[1] <= 2.0):
                failures.append(f"{concept_id}: contact {name} outside 2x2")
            rotated = transform_point(point)
            if not (0.0 <= rotated[0] <= 2.0 and 0.0 <= rotated[1] <= 2.0):
                failures.append(f"{concept_id}: rotated contact {name} outside 2x2")
        for point in concept["interaction"]["path"]:
            if not (0.0 <= point[0] <= 2.0 and 0.0 <= point[1] <= 2.0):
                failures.append(f"{concept_id}: interaction path outside 2x2")
        segments = seated_segment_lengths(concept)
        if abs(segments["thigh.L"] - segments["thigh.R"]) > 1e-9:
            failures.append(f"{concept_id}: asymmetric thigh lengths")
        if abs(segments["shin.L"] - segments["shin.R"]) > 1e-9:
            failures.append(f"{concept_id}: asymmetric shin lengths")
        if concept["desk"]["work_surface_under"] - max(
            concept["character"]["seated"]["knee.L"][2],
            concept["character"]["seated"]["knee.R"][2],
        ) < 0.40:
            failures.append(f"{concept_id}: insufficient knee clearance")
    return failures
