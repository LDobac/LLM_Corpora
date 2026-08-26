"""Deterministic C2 freestanding coffee-machine calibration specification."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[3]
REVIEW_DIR: Final = ASSETS_ROOT / "work" / "review" / "3d" / "c2-standalone-coffee-machine-1x1"
PROMPT_DIR: Final = ASSETS_ROOT / "work" / "prompts" / "3d" / "c2-standalone-coffee-machine-1x1"
VALIDATION_DIR: Final = HERE / "validation"
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"

AUTHORITY_INPUTS: Final = {
    "common_lookdev_r2_approval": {
        "path": ASSETS_ROOT / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256_at_audit": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        "role": "scoped-common-candidate-only-not-final-production-material-authority",
    },
    "runtime_contract": {
        "path": ASSETS_ROOT / "work" / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.md",
        "sha256_at_audit": "56B37E6423FB1882CE2EA26B5D3743CAECD2A2A01FE309D85F5224449546BDE6",
        "role": "approved-coordinate-depth-shadow-and-packaging-boundary-read-only",
    },
    "runtime_contract_schema": {
        "path": ASSETS_ROOT / "work" / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.schema.json",
        "sha256_at_audit": "CFC12FB413FB6DB9E39A01FA9459FF58E3DB640DF7D5E6C0EEE26CE346F75738",
        "role": "approved-runtime-schema-read-only",
    },
    "c0_package_acceptance": {
        "path": ASSETS_ROOT / "work" / "approved" / "runtime-packaging" / "c0-research-seat_c0-r02t01.runtime-package-acceptance.json",
        "sha256_at_audit": "6A019404C9F0D8315679C52578F6ABC809928A66224CFB6A0606FDD60C154679",
        "role": "C0-gate-completion-evidence-only-no-C2-geometry-source",
    },
}

CONTRACT: Final = {
    "calibration_id": "preproduction/C2-freestanding-coffee-machine-1x1",
    "candidate_revision": "c2-r01",
    "status": "visual-review-candidate-not-approved",
    "stable_asset_id": None,
    "stable_asset_id_proposal": "equipment/standalone-coffee-machine",
    "logical_footprint": [1, 1],
    "mounting": "freestanding-floor-equipment",
    "recommended_candidate": "A",
    "recommendation_reason": "stronger-1x-panel-display-dispense-bay-separation-with-cleaner-footprint",
    "excluded_scope": ["text", "micro-icons", "cup", "consumables", "character-interaction", "wall-mounting"],
    "floor_geometry": False,
    "baked_floor_shadow": False,
    "self_ao": "R2-material-node-only",
    "downsample": "premultiplied-alpha-4x4-box",
    "approval_boundary": "stop-at-user-visual-gate-no-approved-record-catalog-runtime-or-production-promotion",
}

CAMERA: Final = {
    "camera_id": "common-camera-r1",
    "projection": "orthographic-isometric-2to1",
    "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "tile_pixels_1x": [64, 32],
    "source_pixel_basis_1x": [[32, -16], [-32, -16]],
    "character_reference_height_pixels_1x": 80,
    "render_pixels_1x": [256, 205],
    "render_pixels_master_4x": [1024, 820],
    "target": [0.5, 0.5, 0.72],
    "orientation_specific_camera_changes": False,
}

B1: Final = {
    "range_bu": [0.008, 0.012],
    "default_bu": 0.010,
    "segments": 2,
    "maximum_fraction_of_local_thickness": 0.25,
}

MATERIAL_MAPPING: Final = {
    "outer_body": "molded_plastic_steel_blue",
    "dark_structure": "powder_coated_steel",
    "inner_bay": "molded_plastic_graphite",
    "metal_trim": "anodized_aluminum",
    "display": "frosted_glass",
    "assignment_status": "C2-review-candidate-only-not-production-authority",
}

CANDIDATES: Final = {
    "A": {
        "candidate_id": "C2-A-stepped-bay",
        "label": "Stepped Bay",
        "body_size_bu": [0.68, 0.60, 1.34],
        "base_size_bu": [0.74, 0.68, 0.12],
        "top_size_bu": [0.62, 0.54, 0.12],
        "panel_size_bu": [0.50, 0.050, 0.30],
        "display_size_bu": [0.30, 0.032, 0.11],
        "bay_size_bu": [0.42, 0.055, 0.36],
        "tray_size_bu": [0.46, 0.20, 0.060],
        "minimum_local_thickness_bu": 0.050,
        "readability_steps": 3,
        "silhouette": "narrow-crown-stepped-body-open-dispense-bay",
    },
    "B": {
        "candidate_id": "C2-B-portal-frame",
        "label": "Portal Frame",
        "body_size_bu": [0.72, 0.58, 1.28],
        "base_size_bu": [0.76, 0.66, 0.12],
        "top_size_bu": [0.72, 0.58, 0.10],
        "panel_size_bu": [0.54, 0.050, 0.26],
        "display_size_bu": [0.32, 0.032, 0.10],
        "bay_size_bu": [0.40, 0.055, 0.34],
        "tray_size_bu": [0.48, 0.19, 0.060],
        "minimum_local_thickness_bu": 0.050,
        "readability_steps": 2,
        "silhouette": "broad-flat-cap-aluminum-portal-open-dispense-bay",
    },
}

ORIENTATIONS: Final = {
    "o000": {
        "root_rotation_z_degrees": 0.0,
        "pivot_bu": [0.5, 0.5, 0.0],
        "rigid_formula": ["x", "y", "z"],
        "same_canonical_mesh": True,
    },
    "o090": {
        "root_rotation_z_degrees": -90.0,
        "pivot_bu": [0.5, 0.5, 0.0],
        "rigid_formula": ["y", "1-x", "z"],
        "same_canonical_mesh": True,
    },
}

SUPPORT_POINTS_LOCAL: Final = [[-0.30, -0.27, 0.0], [0.30, -0.27, 0.0], [0.30, 0.27, 0.0], [-0.30, 0.27, 0.0]]

SHADOW: Final = {
    "render_layer": "engine-separate",
    "kernel": "S2-8-ring-ellipse",
    "ring_count": 8,
    "color": "#0B1722",
    "alpha": 0.19,
    "soft_radius_pixels_1x": 3.0,
    "baked_into_body_png": False,
}

OUTPUTS: Final = {
    "blend": HERE / "coffee-machine_c2-r01_candidates.blend",
    "scene_manifest": VALIDATION_DIR / "coffee-machine_c2-r01.scene-manifest.json",
    "saved_scene_inspection": VALIDATION_DIR / "coffee-machine_c2-r01.saved-scene-inspection.json",
    "validation": VALIDATION_DIR / "coffee-machine_c2-r01.validation.json",
    "provenance": VALIDATION_DIR / "coffee-machine_c2-r01.provenance.sha256.json",
    "review_greybox": REVIEW_DIR / "coffee-machine_c2-r01_greybox-comparison.png",
    "review_actual_1x": REVIEW_DIR / "coffee-machine_c2-r01_r2-o000-o090-actual-1x-comparison.png",
    "review_overlay": REVIEW_DIR / "coffee-machine_c2-r01_origin-depth-footprint-shadow-overlay.png",
    "review_visual_gate": REVIEW_DIR / "coffee-machine_c2-r01_visual-gate.png",
    "execution_brief": PROMPT_DIR / "c2-standalone-coffee-machine-execution-brief_r01.md",
}

for candidate in CANDIDATES:
    for orientation in ORIENTATIONS:
        prefix = f"coffee-machine_c2-r01_{candidate}_{orientation}"
        OUTPUTS[f"greybox_master_{candidate}_{orientation}"] = HERE / f"{prefix}_greybox_master-4x.png"
        OUTPUTS[f"greybox_1x_{candidate}_{orientation}"] = HERE / f"{prefix}_greybox_1x.png"
        OUTPUTS[f"r2_master_{candidate}_{orientation}"] = HERE / f"{prefix}_r2_master-4x.png"
        OUTPUTS[f"r2_1x_{candidate}_{orientation}"] = HERE / f"{prefix}_r2_1x.png"

