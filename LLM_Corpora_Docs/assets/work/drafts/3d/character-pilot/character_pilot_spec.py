"""Deterministic specification for the formal C-character P1 structure pilot."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any


ORTHOGRAPHIC_SCALE = 256.0 / (32.0 * math.sqrt(2.0))
CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X = 256.0 / ORTHOGRAPHIC_SCALE * math.cos(math.radians(30.0))
STANDING_HEIGHT_WORLD = 80.0 / CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X
HEAD_HEIGHT_WORLD = 0.70


CHARACTER_PILOT_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/character-c-3d-structure",
    "gate": "character-P1-structure",
    "approved_inputs": {
        "character_form": {
            "id": "anchor/character",
            "revision": "c-r01",
            "role": "approved-proportion-and-form-identity-reference",
        },
        "character_direction": {
            "id": "reference/character-direction",
            "revision": "r01",
            "role": "approved-standing-direction-and-identity-review-reference",
        },
        "seated_contact": {
            "id": "reference/research-seat-mannequin-seated-contact",
            "revision": "r01t01",
            "role": "contact-feasibility-reference-only",
        },
        "projection": {"id": "anchor/projection", "revision": "r03"},
        "scale": {"id": "anchor/scale", "revision": "r01"},
    },
    "canonical_model": {
        "mesh_count": 1,
        "armature_count": 1,
        "mesh_name": "Character_C_Structure_Mesh",
        "armature_name": "Character_C_Structure_Rig",
        "pose_id": "stand-neutral",
    },
    "scale": {
        "standing_height_world": STANDING_HEIGHT_WORLD,
        "head_height_world": HEAD_HEIGHT_WORLD,
        "standing_projection_pixels_1x": STANDING_HEIGHT_WORLD * CAMERA_VERTICAL_PIXELS_PER_WORLD_UNIT_1X,
        "tile_pixels_1x": [64, 32],
        "work_scale": 4,
    },
    "camera": {
        "type": "orthographic-isometric-2to1",
        "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
        "elevation_degrees": 30.0,
        "orthographic_scale": ORTHOGRAPHIC_SCALE,
        "column_vector_pixels_1x": [32, -16],
        "row_vector_pixels_1x": [-32, -16],
        "render_pixels_1x": [256, 205],
        "render_pixels_work": [1024, 820],
    },
    "lighting": {
        "policy": "fixed-screen-upper-left-to-lower-right",
        "baked_shadow": False,
    },
    "runtime_anchor": {
        "phaser_origin": [0.5, 1.0],
        "ground_contact": "bilateral-sole-midpoint",
        "ground_anchor_world": [0.0, 0.0, 0.0],
        "seat_contact_anchor_required_after_structure_gate": True,
    },
    "direction_policy": {
        "direction_naming": "character-facing-direction",
        "root_rotation_only": True,
        "direction_specific_mesh_edit": False,
        "direction_specific_repose": False,
        "direction_specific_scale": False,
        "direction_specific_material": False,
    },
    "directions": {
        "front": {"facing": [0, -1], "root_rotation_degrees": 0},
        "right": {"facing": [1, 0], "root_rotation_degrees": 90},
        "back": {"facing": [0, 1], "root_rotation_degrees": 180},
        "left": {"facing": [-1, 0], "root_rotation_degrees": 270},
    },
    "appearance": {
        "production_materials": False,
        "face_identity_approved": False,
        "clothing_identity_approved": False,
        "review_materials": ["skin-grey", "hair-grey", "jacket-grey", "trouser-grey", "shoe-grey"],
        "imagegen_used": False,
    },
    "skeleton": {
        "required_bones": [
            "root",
            "pelvis",
            "spine",
            "neck",
            "head",
            "upper_arm.L",
            "lower_arm.L",
            "hand.L",
            "upper_arm.R",
            "lower_arm.R",
            "hand.R",
            "thigh.L",
            "shin.L",
            "foot.L",
            "thigh.R",
            "shin.R",
            "foot.R",
        ],
    },
    "geometry": {
        "head": {"center": [0.0, 0.0, STANDING_HEIGHT_WORLD - HEAD_HEIGHT_WORLD / 2.0], "size": [0.66, 0.58, HEAD_HEIGHT_WORLD]},
        "hair": {"center": [0.0, 0.035, STANDING_HEIGHT_WORLD - 0.20], "size": [0.69, 0.60, 0.42]},
        "torso": {"center": [0.0, 0.01, 1.12], "size": [0.72, 0.40, 0.60]},
        "pelvis": {"center": [0.0, 0.015, 0.78], "size": [0.52, 0.34, 0.25]},
        "hands": {"size": [0.17, 0.14, 0.20]},
        "feet": {"size": [0.24, 0.38, 0.14]},
        "limb_radii": {"upper_arm": 0.105, "lower_arm": 0.095, "thigh": 0.14, "shin": 0.125},
        "joints": {
            "left_shoulder": [-0.38, 0.0, 1.30],
            "left_elbow": [-0.43, -0.015, 1.02],
            "left_wrist": [-0.41, -0.035, 0.79],
            "left_hand": [-0.41, -0.055, 0.70],
            "right_shoulder": [0.38, 0.0, 1.30],
            "right_elbow": [0.43, -0.015, 1.02],
            "right_wrist": [0.41, -0.035, 0.79],
            "right_hand": [0.41, -0.055, 0.70],
            "left_hip": [-0.17, 0.01, 0.82],
            "left_knee": [-0.17, -0.005, 0.44],
            "left_ankle": [-0.17, -0.01, 0.14],
            "left_foot": [-0.17, -0.105, 0.07],
            "right_hip": [0.17, 0.01, 0.82],
            "right_knee": [0.17, -0.005, 0.44],
            "right_ankle": [0.17, -0.01, 0.14],
            "right_foot": [0.17, -0.105, 0.07],
        },
    },
    "scope_boundary": {
        "approved_by_this_gate": ["single-mesh-rig-structure-candidate", "standing-four-direction-root-rotation-evidence"],
        "not_approved": [
            "production-face-identity",
            "production-clothing-materials",
            "seated-contact-on-production-mesh",
            "sit-idle",
            "work",
            "idle",
            "walk",
            "final-runtime-canvas",
            "runtime-registration",
        ],
    },
}


def validate_character_pilot_spec(config: dict[str, Any]) -> dict[str, Any]:
    ratio = config["scale"]["standing_height_world"] / config["scale"]["head_height_world"]
    directions = config["directions"]
    policy = config["direction_policy"]
    checks = {
        "approved_c_form_reference_is_fixed": config["approved_inputs"]["character_form"]["revision"] == "c-r01",
        "approved_direction_reference_is_fixed": config["approved_inputs"]["character_direction"]["revision"] == "r01",
        "approved_4c_is_reference_only": config["approved_inputs"]["seated_contact"] == {
            "id": "reference/research-seat-mannequin-seated-contact",
            "revision": "r01t01",
            "role": "contact-feasibility-reference-only",
        },
        "single_mesh_and_single_armature": config["canonical_model"]["mesh_count"] == 1
        and config["canonical_model"]["armature_count"] == 1,
        "approved_head_count_range": 2.5 <= ratio <= 3.0,
        "approved_standing_projection": abs(config["scale"]["standing_projection_pixels_1x"] - 80.0) <= 1e-6,
        "approved_camera_basis": config["camera"]["column_vector_pixels_1x"] == [32, -16]
        and config["camera"]["row_vector_pixels_1x"] == [-32, -16],
        "four_named_directions": list(directions) == ["front", "right", "back", "left"],
        "quarter_turn_root_rotations": [value["root_rotation_degrees"] for value in directions.values()] == [0, 90, 180, 270],
        "no_direction_specific_edits": policy["root_rotation_only"]
        and not policy["direction_specific_mesh_edit"]
        and not policy["direction_specific_repose"]
        and not policy["direction_specific_scale"]
        and not policy["direction_specific_material"],
        "existing_character_origin_is_preserved": config["runtime_anchor"]["phaser_origin"] == [0.5, 1.0],
        "no_baked_shadow": config["lighting"]["baked_shadow"] is False,
        "structure_gate_does_not_approve_identity": config["appearance"]["production_materials"] is False
        and config["appearance"]["face_identity_approved"] is False
        and config["appearance"]["clothing_identity_approved"] is False,
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "gate": config["gate"],
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": {
            "head_count_ratio": round(ratio, 9),
            "standing_height_world": round(config["scale"]["standing_height_world"], 9),
            "standing_projection_pixels_1x": round(config["scale"]["standing_projection_pixels_1x"], 9),
        },
    }


def write_spec_validation(path: str | Path) -> dict[str, Any]:
    report = validate_character_pilot_spec(CHARACTER_PILOT_CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report
