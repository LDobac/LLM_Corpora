"""Deterministic C3 compact-rack calibration specification."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[3]
REVIEW_DIR: Final = ASSETS_ROOT / "work" / "review" / "3d" / "c3-compact-rack-1x1"
PROMPT_DIR: Final = ASSETS_ROOT / "work" / "prompts" / "3d" / "c3-compact-rack-1x1"
VALIDATION_DIR: Final = ASSETS_ROOT / "work" / "validation" / "3d" / "c3-compact-rack-1x1"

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
    "bridge_bay_r02p01_acceptance": {
        "path": ASSETS_ROOT / "work" / "approved" / "runtime-packaging" / "research-seat_bridge-bay-r02p01.runtime-package-acceptance.json",
        "sha256_at_audit": "BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED",
        "role": "completed-prerequisite-and-64x32-package-evidence-only-no-C3-geometry-source",
    },
    "projection_r03": {
        "path": ASSETS_ROOT / "work" / "approved" / "reference" / "projection-technical-anchor_r03.metadata.yaml",
        "sha256_at_audit": "13FB59F2C00B9FBBF52F5294AC39FC86E154F1CEB0FFF35201A2BD517F8812BB",
        "role": "approved-projection-read-only",
    },
    "scale_r01": {
        "path": ASSETS_ROOT / "work" / "approved" / "reference" / "scale-anchor_r01.metadata.yaml",
        "sha256_at_audit": "6D7F6157CADEBAD2D69F31B5D758384ED0F5DD18F92CD466A9ACCEC1AEBAF702",
        "role": "approved-80px-scale-reference-read-only",
    },
}

CONTRACT: Final = {
    "calibration_id": "preproduction/C3-compact-rack-1x1",
    "candidate_revision": "c3-r01",
    "status": "visual-review-candidate-not-approved",
    "stable_asset_id": None,
    "stable_asset_id_proposal": "equipment/compact-rack",
    "logical_footprint": [1, 1],
    "recommended_candidate": "A",
    "recommendation_reason": "strongest-actual-1x-carcass-rail-module-glass-and-depth-separation",
    "slot_semantics": "visual-rhythm-only-not-a-U-count-contract",
    "excluded_scope": ["cables", "emissive-animation", "maintenance-character", "text", "logo", "micro-icons"],
    "floor_geometry": False,
    "baked_floor_shadow": False,
    "self_ao": "R2-material-node-only",
    "downsample": "premultiplied-alpha-4x4-box",
    "approval_boundary": "stop-at-user-visual-gate-no-approved-record-stable-id-catalog-runtime-production-authority-or-mass-production",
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
    "target": [0.5, 0.5, 0.90],
    "orientation_specific_camera_changes": False,
}

BEVEL_TIERS: Final = {
    "B1": {"range_bu": [0.008, 0.012], "default_bu": 0.010, "segments": 2, "max_thickness_fraction": 0.25},
    "B2": {"range_bu": [0.018, 0.028], "default_bu": 0.022, "segments": 3, "max_thickness_fraction": 0.25},
}

MATERIAL_MAPPING: Final = {
    "carcass": "powder_coated_steel",
    "rail": "anodized_aluminum",
    "module": "molded_plastic_graphite",
    "module_accent": "molded_plastic_steel_blue",
    "glass": "frosted_glass",
    "assignment_status": "C3-review-candidate-only-not-production-authority",
}

CANDIDATES: Final = {
    "A": {
        "candidate_id": "C3-A-split-spine",
        "label": "Split Spine",
        "body_size_bu": [0.76, 0.68, 1.78],
        "base_size_bu": [0.80, 0.72, 0.12],
        "cap_size_bu": [0.72, 0.64, 0.11],
        "module_count_visual": 4,
        "module_gap_bu": 0.085,
        "minimum_module_gap_bu": 0.075,
        "readability_steps": 4,
        "silhouette": "split-side-carcass-raised-crown-central-spine",
    },
    "B": {
        "candidate_id": "C3-B-framed-stack",
        "label": "Framed Stack",
        "body_size_bu": [0.80, 0.70, 1.70],
        "base_size_bu": [0.82, 0.74, 0.12],
        "cap_size_bu": [0.80, 0.70, 0.10],
        "module_count_visual": 3,
        "module_gap_bu": 0.080,
        "minimum_module_gap_bu": 0.075,
        "readability_steps": 3,
        "silhouette": "continuous-outer-frame-broad-glass-front",
    },
}

ORIENTATIONS: Final = {
    "o000": {"root_rotation_z_degrees": 0.0, "pivot_bu": [0.5, 0.5, 0.0], "rigid_formula": ["x", "y", "z"], "same_canonical_mesh": True},
    "o090": {"root_rotation_z_degrees": -90.0, "pivot_bu": [0.5, 0.5, 0.0], "rigid_formula": ["y", "1-x", "z"], "same_canonical_mesh": True},
}

SUPPORT_POINTS_LOCAL: Final = [[-0.36, -0.32, 0.0], [0.36, -0.32, 0.0], [0.36, 0.32, 0.0], [-0.36, 0.32, 0.0]]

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
    "blend": HERE / "compact-rack_c3-r01_candidates.blend",
    "scene_manifest": VALIDATION_DIR / "compact-rack_c3-r01.scene-manifest.json",
    "saved_scene_inspection": VALIDATION_DIR / "compact-rack_c3-r01.saved-scene-inspection.json",
    "validation": VALIDATION_DIR / "compact-rack_c3-r01.validation.json",
    "provenance": VALIDATION_DIR / "compact-rack_c3-r01.provenance.sha256.json",
    "review_greybox": REVIEW_DIR / "compact-rack_c3-r01_greybox-comparison.png",
    "review_actual_1x": REVIEW_DIR / "compact-rack_c3-r01_r2-o000-o090-actual-1x-comparison.png",
    "review_overlay": REVIEW_DIR / "compact-rack_c3-r01_origin-depth-footprint-shadow-overlay.png",
    "review_visual_gate": REVIEW_DIR / "compact-rack_c3-r01_visual-gate.png",
    "execution_brief": PROMPT_DIR / "c3-compact-rack-execution-brief_r01.md",
}

for candidate in CANDIDATES:
    for orientation in ORIENTATIONS:
        prefix = f"compact-rack_c3-r01_{candidate}_{orientation}"
        OUTPUTS[f"greybox_master_{candidate}_{orientation}"] = HERE / f"{prefix}_greybox_master-4x.png"
        OUTPUTS[f"greybox_1x_{candidate}_{orientation}"] = HERE / f"{prefix}_greybox_1x.png"
        OUTPUTS[f"r2_master_{candidate}_{orientation}"] = HERE / f"{prefix}_r2_master-4x.png"
        OUTPUTS[f"r2_1x_{candidate}_{orientation}"] = HERE / f"{prefix}_r2_1x.png"

