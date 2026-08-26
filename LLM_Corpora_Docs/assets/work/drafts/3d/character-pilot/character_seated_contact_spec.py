"""P2 seated-contact feasibility check for the approved formal C structure.

This gate intentionally uses the same conservative plan-clearance rule as the
approved 4C mannequin: the torso must contact the backrest and remain wholly
behind the tabletop edge. It does not alter either approved input.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


CHARACTER_SEATED_CONTACT_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/character-c-3d-seated-contact",
    "gate": "character-P2-seated-contact",
    "approved_inputs": {
        "character_structure": {
            "id": "pilot/character-c-3d-structure",
            "revision": "r01",
            "approval_record": "../../../approved/3d/character-pilot/character-c_structure-pilot_r01.approval.yaml",
        },
        "seated_contact_reference": {
            "id": "reference/research-seat-mannequin-seated-contact",
            "revision": "r01t01",
            "approval_record": "../../../approved/3d/research-seat-pilot/research-seat-pilot_mannequin-seated-contact_r01t01.approval.yaml",
        },
    },
    "immutable_character": {
        "mesh_revision": "character-c_structure-pilot_r01",
        "mesh_count": 1,
        "rig_count": 1,
        "same_mesh_and_rig_required": True,
        "mesh_edit_allowed": False,
        "bone_stretch_allowed": False,
        "torso_size": [0.72, 0.40, 0.60],
    },
    "immutable_seat_layout": {
        "seat_surface_z": 0.8325,
        "backrest_contact_surface_y": 0.355,
        "tabletop_occupant_edge_y": 0.470,
        "tabletop_bottom_z": 1.080,
        "tabletop_top_z": 1.200,
    },
    "pose_policy": {
        "pose_id": "seated-contact",
        "source_pose_count": 1,
        "required_contacts": ["pelvis-seat", "left-foot-floor", "right-foot-floor", "back-backrest"],
        "neutral_hands": True,
        "keyboard_contact": False,
        "direction_operation": "root-rotation-only",
        "direction_specific_repose": False,
        "direction_specific_mesh_edit": False,
    },
    "acceptance": {
        "rule_source": "approved-4C-conservative-torso-plan-clearance",
        "numeric_tolerance": 1e-6,
        "require_whole_torso_behind_tabletop_edge_while_back-contacting": True,
    },
}


def validate_character_seated_contact(config: dict[str, Any]) -> dict[str, Any]:
    character = config["immutable_character"]
    seat = config["immutable_seat_layout"]
    policy = config["pose_policy"]
    tolerance = config["acceptance"]["numeric_tolerance"]

    torso_depth = character["torso_size"][1]
    available_gap = seat["tabletop_occupant_edge_y"] - seat["backrest_contact_surface_y"]
    additional_clearance = max(0.0, torso_depth - available_gap)
    back_contact_center_y = seat["backrest_contact_surface_y"] + torso_depth / 2.0
    torso_front_y = back_contact_center_y + torso_depth / 2.0
    tabletop_penetration_depth = max(0.0, torso_front_y - seat["tabletop_occupant_edge_y"])
    torso_fits = torso_depth <= available_gap + tolerance

    checks = {
        "approved_P1_structure_is_pinned": config["approved_inputs"]["character_structure"]["revision"] == "r01",
        "approved_4C_contact_reference_is_pinned": config["approved_inputs"]["seated_contact_reference"]["revision"] == "r01t01",
        "same_mesh_and_rig_required": character["same_mesh_and_rig_required"]
        and character["mesh_count"] == 1
        and character["rig_count"] == 1
        and character["mesh_edit_allowed"] is False,
        "no_direction_specific_repose": policy["direction_operation"] == "root-rotation-only"
        and policy["direction_specific_repose"] is False
        and policy["direction_specific_mesh_edit"] is False,
        "single_contact_pose": policy["pose_id"] == "seated-contact" and policy["source_pose_count"] == 1,
        "required_contact_set_is_preserved": policy["required_contacts"]
        == ["pelvis-seat", "left-foot-floor", "right-foot-floor", "back-backrest"],
        "torso_fits_between_backrest_contact_and_tabletop": torso_fits,
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "gate": config["gate"],
        "status": "pass" if all(checks.values()) else "proxy-fail-actual-Blender-mesh-diagnostic-required",
        "checks": checks,
        "measurements": {
            "available_backrest_to_tabletop_plan_gap": round(available_gap, 9),
            "canonical_torso_depth": round(torso_depth, 9),
            "required_additional_plan_clearance": round(additional_clearance, 9),
            "back_contact_torso_center_y": round(back_contact_center_y, 9),
            "back_contact_torso_front_y": round(torso_front_y, 9),
            "tabletop_plan_penetration_depth": round(tabletop_penetration_depth, 9),
        },
        "conflict": {
            "existing_rule": "P1 r01 canonical mesh is immutable after structure approval",
            "required_rule": "4C pelvis/feet/back contacts plus whole torso behind the tabletop edge",
            "finding": "The 0.400 BU canonical torso depth exceeds the 0.115 BU approved backrest-to-tabletop plan gap by 0.285 BU.",
            "affected_systems": [
                "character standing side silhouette and mesh hash",
                "research-seat chair-to-desk placement",
                "seated-contact anchor",
                "sit-idle and work animation",
                "direction-pair rigid validation",
            ],
        },
        "decision_boundary": "proxy-result-only-do-not-change-approved-inputs-before-actual-Blender-mesh-diagnostic",
    }


def write_character_seated_contact_report(path: str | Path) -> dict[str, Any]:
    report = validate_character_seated_contact(CHARACTER_SEATED_CONTACT_CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    output = Path(__file__).with_name("character-c_seated-contact-feasibility_r01.json")
    result = write_character_seated_contact_report(output)
    print(f"CHARACTER_SEATED_CONTACT_STATUS={result['status']}")
