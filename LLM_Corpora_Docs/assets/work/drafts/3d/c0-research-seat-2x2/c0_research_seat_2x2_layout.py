"""Deterministic specification for the C0 research-seat 2x2 layout revision."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


PROXY_DEFICIT = 0.400 - 0.115
MINIMUM_PLAN_CLEARANCE = 0.010
PLANAR_PROXY_OFFSET_WITH_CLEARANCE = PROXY_DEFICIT + MINIMUM_PLAN_CLEARANCE
ACTUAL_MESH_FIRST_CLEAR_OFFSET = 0.604
SELECTED_REARWARD_OFFSET = ACTUAL_MESH_FIRST_CLEAR_OFFSET + MINIMUM_PLAN_CLEARANCE


C0_LAYOUT_CONFIG: dict[str, Any] = {
    "schema_version": 1,
    "asset_id": "pilot/c0-research-seat-2x2-layout",
    "gate": "C0-2x2-placement-revision",
    "approved_source": {
        "asset_id": "pilot/research-seat-chair-rigid-pair",
        "revision": "r02",
        "source_0deg_blend": "../research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend",
        "source_0deg_sha256": "66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE",
        "source_desk_meshes": 11,
        "source_chair_meshes": 25,
    },
    "source_footprint": {"orientation_0": [2, 1], "orientation_90": [1, 2]},
    "target_footprint": {"orientation_0": [2, 2], "orientation_90": [2, 2]},
    "change_boundary": {
        "mesh_edit_allowed": False,
        "material_edit_allowed": False,
        "object_scale_allowed": False,
        "desk_chair_relative_translation_allowed": True,
        "logical_footprint_change_allowed": True,
        "camera_orientation_change_allowed": False,
    },
    "placement": {
        "source_0deg_chair_center": [0.960, 0.510],
        "coordinate_normalization_translation": [0.0, 1.0, 0.0],
        "chair_rearward_direction_0deg": [0.0, -1.0, 0.0],
        "chair_rearward_offset": SELECTED_REARWARD_OFFSET,
        "orientation_0_chair_center": [0.960, 0.896],
        "orientation_90_chair_center": [0.896, 1.040],
        "square_rotation_pivot": [1.0, 1.0, 0.0],
        "rigid_transform_formula": ["x'=y", "y'=2-x", "z'=z"],
        "manual_screen_offset": [0.0, 0.0],
    },
    "proxy_inputs": {
        "P1_torso_depth": 0.400,
        "approved_backrest_to_tabletop_gap": 0.115,
        "minimum_plan_clearance": MINIMUM_PLAN_CLEARANCE,
        "actual_mesh_first_clear_offset": ACTUAL_MESH_FIRST_CLEAR_OFFSET,
        "actual_mesh_sweep_source": "../c0-research-seat-2x2/c0-research-seat_2x2-character-contact-diagnostic_r01.json",
    },
    "scope_boundary": {
        "candidate_only": True,
        "approved_by_this_spec": [],
        "not_approved": [
            "C0-2x2-exact-placement",
            "replacement-4B-rigid-pair",
            "replacement-4C-seated-contact",
            "P2-character-seated-contact",
            "production-materials",
            "final-origin-canvas",
            "runtime-packaging",
        ],
    },
}


def rotate_square(point: list[float]) -> list[float]:
    return [point[1], 2.0 - point[0], point[2] if len(point) > 2 else 0.0]


def validate_c0_layout(config: dict[str, Any]) -> dict[str, Any]:
    proxy = config["proxy_inputs"]
    placement = config["placement"]
    deficit = proxy["P1_torso_depth"] - proxy["approved_backrest_to_tabletop_gap"]
    planar_offset = deficit + proxy["minimum_plan_clearance"]
    selected_offset = placement["chair_rearward_offset"]
    resulting_gap = proxy["approved_backrest_to_tabletop_gap"] + placement["chair_rearward_offset"]
    resulting_clearance = resulting_gap - proxy["P1_torso_depth"]
    rotated = rotate_square(placement["orientation_0_chair_center"])
    boundary = config["scope_boundary"]
    checks = {
        "approved_4B_source_is_pinned": config["approved_source"]["revision"] == "r02"
        and config["approved_source"]["source_0deg_sha256"]
        == "66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE",
        "target_footprint_is_2x2": config["target_footprint"]["orientation_0"] == [2, 2]
        and config["target_footprint"]["orientation_90"] == [2, 2],
        "mesh_exterior_change_is_prohibited": config["change_boundary"]["mesh_edit_allowed"] is False
        and config["change_boundary"]["object_scale_allowed"] is False,
        "rearward_offset_covers_proxy_deficit_and_clearance": selected_offset >= planar_offset - 1e-9,
        "rearward_offset_covers_actual_mesh_sweep_and_clearance": abs(
            selected_offset - proxy["actual_mesh_first_clear_offset"] - proxy["minimum_plan_clearance"]
        ) <= 1e-9,
        "direction_pair_uses_one_rigid_transform": all(
            abs(first - second) <= 1e-9
            for first, second in zip(rotated, placement["orientation_90_chair_center"])
        )
        and placement["manual_screen_offset"] == [0.0, 0.0],
        "scope_stays_placement_only": boundary["candidate_only"]
        and boundary["approved_by_this_spec"] == []
        and "replacement-4B-rigid-pair" in boundary["not_approved"]
        and "replacement-4C-seated-contact" in boundary["not_approved"],
    }
    return {
        "schema_version": 1,
        "asset_id": config["asset_id"],
        "gate": config["gate"],
        "status": "pass-layout-spec-candidate-not-approved" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": {
            "proxy_deficit": round(deficit, 9),
            "minimum_plan_clearance": round(proxy["minimum_plan_clearance"], 9),
            "planar_proxy_offset_with_clearance": round(planar_offset, 9),
            "actual_mesh_first_clear_offset": round(proxy["actual_mesh_first_clear_offset"], 9),
            "selected_rearward_offset": round(selected_offset, 9),
            "resulting_plan_gap": round(resulting_gap, 9),
            "resulting_proxy_clearance": round(resulting_clearance, 9),
            "orientation_0_chair_center": placement["orientation_0_chair_center"],
            "orientation_90_chair_center": placement["orientation_90_chair_center"],
        },
        "scope_boundary": boundary,
    }


def write_layout_report(path: str | Path) -> dict[str, Any]:
    report = validate_c0_layout(C0_LAYOUT_CONFIG)
    Path(path).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    output = Path(__file__).with_name("c0-research-seat_2x2-layout-spec_r01.json")
    report = write_layout_report(output)
    print(f"C0_2X2_LAYOUT_SPEC_STATUS={report['status']}")
