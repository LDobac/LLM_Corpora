"""Deterministic specification for C4-B straight wall geometry candidates.

The common R2 facility coupon is only a scale/readability input. This contract
does not promote its material or geometry to production authority.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[5]
C4A_DIR: Final = HERE.parent / "c4-a-floor"
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
REVIEW_DIR: Final = (
    ASSETS_ROOT
    / "work"
    / "review"
    / "3d"
    / "facilities"
    / "c4-starter-office-anchors"
    / "c4-b-straight-wall"
)
PROMPT_DIR: Final = ASSETS_ROOT / "work" / "prompts" / "facilities" / "c4-starter-office-anchors"
APPROVED_C4A: Final = (
    ASSETS_ROOT
    / "work"
    / "approved"
    / "3d"
    / "facilities"
    / "c4-starter-office-anchors"
    / "c4-a-floor"
    / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml"
)
CALIBRATION_DIR: Final = ASSETS_ROOT / "work" / "preproduction-calibration"
RUNTIME_CONTRACT_DRAFT: Final = (
    ASSETS_ROOT
    / "work"
    / "drafts"
    / "runtime-packaging"
    / "c0-runtime-package-contract-decision_draft_2026-08-15.md"
)


AUTHORITY_INPUTS: Final = {
    "asset_technical_spec": {
        "path": ASSETS_ROOT / "에셋_기술_규격.md",
        "sha256_at_audit": "B5E6F2AD2B5A674FEA5F640B60173678AC18BBD8BD7BE76B4B1E20EDCDCEB2BB",
        "role": "confirmed-projection-tile-origin-alpha-and-shadow-boundary",
    },
    "c4_calibration_batch": {
        "path": CALIBRATION_DIR / "calibration-batch.yaml",
        "sha256_at_audit": "2AD5E178FC73883122657912F896A9A3EF9686DF8AA0E7F1294F47FA51B6973A",
        "role": "confirmed-C4-B-one-tile-straight-wall-and-repeat-scope",
    },
    "common_lookdev_r2_approval": {
        "path": ASSETS_ROOT
        / "work"
        / "approved"
        / "3d"
        / "common-lookdev-anchor"
        / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256_at_audit": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        "role": "scoped-validation-input-not-production-material-authority",
    },
    "common_lookdev_r2_data": {
        "path": LOOKDEV_DIR / "common_lookdev_r2_data.py",
        "sha256_at_approval": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        "role": "fixed-camera-color-management-and-three-light-input",
    },
    "common_r2_facility_coupon_source": {
        "path": LOOKDEV_DIR / "build_common_lookdev_anchor.py",
        "sha256_at_audit": "B7D4B4EA5BB3A11D24C54586BBC6C8B033F3405DAF93FF7A03726178C177A1CC",
        "role": "nonproduction-scale-and-thickness-readability-input-only",
    },
    "c4a_floor_b_scoped_approval": {
        "path": APPROVED_C4A,
        "sha256_at_approval": "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10",
        "role": "approved-floor-geometry-and-repeat-seam-regression-input",
    },
    "c4a_floor_spec": {
        "path": C4A_DIR / "c4a_floor_spec.py",
        "sha256_at_audit": "1986E0B575B890FCFA237DE0B6AC175519B55CF10457B8FB2551900D80515625",
        "role": "exact-approved-B-floor-regression-contract",
    },
    "c4a_floor_builder": {
        "path": C4A_DIR / "build_c4a_floor_candidates.py",
        "sha256_at_audit": "D551D69F4B50C11DFF99A2C1A83B07AE2B7F2E1739530E68D088602AA4D54594",
        "role": "exact-approved-B-floor-regression-geometry-and-image-utilities",
    },
    "runtime_depth_shadow_draft": {
        "path": RUNTIME_CONTRACT_DRAFT,
        "sha256_at_audit": "D14F01AB0CBE5CF2AA79B155E15B96D2649D5C4C330714B463158DEFAA44060E",
        "role": "formula-and-S2-kernel-reference-only-D2-class-band-recommendation-superseded",
    },
    "runtime_depth_shadow_user_decision": {
        "path": None,
        "decision_date": "2026-08-15",
        "role": "authoritative-shared-occludable-world-depth-and-separate-shadow-input",
    },
}


CAMERA_CONTRACT: Final = {
    "camera_id": "common-camera-r1",
    "projection": "orthographic-isometric-2to1",
    "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
    "elevation_degrees": 30.0,
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "tile_pixels_1x": [64, 32],
    "source_pixel_basis_1x": [[32, -16], [-32, -16]],
    "runtime_pixel_basis_1x": [[32, 16], [-32, 16]],
    "full_render_pixels_4x": [1024, 820],
    "work_scale": 4,
    "character_reference_height_pixels_1x": 80,
}


WALL_CONTRACT: Final = {
    "calibration_id": "preproduction/C4-B-straight-wall-anchor",
    "module_kind": "straight-wall-boundary",
    "tile_footprint": [1, 1],
    "boundary_length_bu": 1.0,
    "shared_wall_thickness_bu_proposal": 0.18,
    "shared_thickness_status": "common-proposal-pending-this-visual-gate",
    "canonical_root_local_bu": [0.0, 0.0, 0.0],
    "canonical_boundary_endpoints_local_bu": [[-0.5, 0.5, 0.0], [0.5, 0.5, 0.0]],
    "canonical_wall_center_local_bu": [0.0, 0.5],
    "ground_contact_local_rectangle_bu": [[-0.5, 0.41], [0.5, 0.41], [0.5, 0.59], [-0.5, 0.59]],
    "single_canvas_pixels_1x": [128, 144],
    "single_canvas_pixels_master_4x": [512, 576],
    "single_origin_pixels_1x_alignment_target": [64.0, 124.0],
    "repeat_canvas_pixels_1x": [160, 160],
    "repeat_canvas_pixels_master_4x": [640, 640],
    "repeat_center_pixels_1x_alignment_target": [80.0, 128.0],
    "floor_regression_input": {
        "candidate": "B",
        "approval_status": "scoped-visual-approved",
        "panel_inset_bu": 0.018,
        "underlay_drop_bu": 0.012,
        "render_pass": "base-surface",
    },
    "repeat_connection": {
        "canonical_start_face_local_x_bu": -0.5,
        "canonical_end_face_local_x_bu": 0.5,
        "allowed_world_gap_bu": 0.0,
        "allowed_world_overlap_bu": 0.0,
        "allowed_alpha_holes": 0,
    },
}


CANDIDATES: Final = {
    "W1": {
        "candidate_id": "calibration/C4-B-wall-compact-r01",
        "label": "W1 / COMPACT 1.62 BU",
        "status": "review-candidate-not-approved",
        "changed_variable": "wall-height",
        "wall_height_bu": 1.62,
        "height_source": "matches-nonproduction-R2-facility-coupon-readability-input",
        "visual_intent": "compact-cutaway-readable-wall-height",
        "material_scope": "neutral-technical-greybox-only",
    },
    "W2": {
        "candidate_id": "calibration/C4-B-wall-tall-r01",
        "label": "W2 / TALL 1.80 BU",
        "status": "review-candidate-not-approved",
        "changed_variable": "wall-height",
        "wall_height_bu": 1.8,
        "height_source": "C4-B-comparison-proposal-eleven-percent-above-R2-coupon-input",
        "visual_intent": "higher-enclosure-and-occlusion-silhouette",
        "material_scope": "neutral-technical-greybox-only",
    },
}


ORIENTATIONS: Final = {
    "O000": {
        "orientation_id": "boundary-y-positive-x-run",
        "root_rotation_z_degrees": 0.0,
        "same_source_geometry_required": True,
        "single_root_world_bu": [0.5, 0.5, 0.0],
        "single_boundary_endpoints_world_bu": [[0.0, 1.0, 0.0], [1.0, 1.0, 0.0]],
        "pixel_depth_anchor_endpoint": "start-near",
        "repeat_axis": "x",
    },
    "O090": {
        "orientation_id": "boundary-x-positive-y-run",
        "root_rotation_z_degrees": -90.0,
        "same_source_geometry_required": True,
        "single_root_world_bu": [0.5, 0.5, 0.0],
        "single_boundary_endpoints_world_bu": [[1.0, 1.0, 0.0], [1.0, 0.0, 0.0]],
        "pixel_depth_anchor_endpoint": "end-near",
        "repeat_axis": "y",
    },
}


DEPTH_OCCLUSION_CONTRACT: Final = {
    "pixel_coordinate_space": "body-canvas-top-left-logical-1x",
    "origin_world_local_bu": [0.0, 0.0, 0.0],
    "pixel_depth_anchor_role": "nearer-ground-contact-endpoint-of-wall-boundary",
    "occlusion_baseline_role": "projected-wall-ground-boundary-segment",
    "occlusion_vertical_interval_role": "projected-ground-baseline-to-wall-top",
    "occludable_sort_scope": "shared-world-depth",
    "world_depth_formula": "P + (A - O)",
    "tie_break": ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
    "tie_break_order": "ascending-ascending-UTF8-lexical-ascending",
    "class_band_policy": "prohibited",
    "single_anchor_sufficiency": "pending-C4-B-C-assembly-evidence",
    "single_anchor_failure_action": "report-segmented-render-parts-or-multiple-occlusion-anchors-no-runtime-implementation",
    "front_wall_policy": "future-user-gate-after-minimum-C4-evidence",
}


RUNTIME_BOUNDARY: Final = {
    "body_pass": "common-occludable-world-depth",
    "participates_in_common_occludable_world_depth": True,
    "engine_shadow": "separate-pass-not-baked",
    "shadow_enabled_in_geometry_review": False,
    "body_png_contains_shadow": False,
    "S2_shadow_kernel": {
        "shape": "8-ring-ellipse",
        "ring_count": 8,
        "blend_mode": "normal-source-over",
        "color_srgb": "#0B1722",
        "formula": "p=1-(1-alpha)^(1/8); draw outer-to-inner",
    },
    "overlay_and_ui": "separate-pass",
    "runtime_implementation_in_scope": False,
}


APPROVAL_BOUNDARY: Final = {
    "current_gate": "C4-B-straight-wall-geometry-visual-review",
    "decision_includes": ["selected-wall-height", "shared-0.18-BU-thickness-proposal", "straight-repeat-silhouette"],
    "production_authority": False,
    "runtime_registration": False,
    "material_assignment_authority": False,
    "C4_C_approval": False,
    "front_wall_cutaway_approval": False,
    "segmentation_or_multiple_anchor_approval": False,
    "extension_modules_approval": False,
}


OUTPUTS: Final = {
    "blend": HERE / "facility-wall_c4b-r01_candidates.blend",
    "scene_manifest": HERE / "facility-wall_c4b-r01.scene-manifest.json",
    "metadata": HERE / "facility-wall_c4b-r01.metadata.json",
    "validation": HERE / "facility-wall_c4b-r01.validation.json",
    "provenance": HERE / "facility-wall_c4b-r01.provenance.sha256.json",
    "review_sheet": REVIEW_DIR / "facility-wall_c4b-r01_W1-W2-visual-gate.png",
    "execution_brief": PROMPT_DIR / "c4-b-straight-wall-anchor-execution-brief_r01.md",
}


for candidate_id in CANDIDATES:
    for orientation_id in ORIENTATIONS:
        slug = f"{candidate_id.lower()}_{orientation_id.lower()}"
        OUTPUTS[f"full_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_single_full-frame-4x.png"
        OUTPUTS[f"master_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_single_master-4x.png"
        OUTPUTS[f"one_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_single_1x.png"
        OUTPUTS[f"full_composite_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_single_full-frame-4x.png"
        OUTPUTS[f"master_composite_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_single_master-4x.png"
        OUTPUTS[f"one_composite_single_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_single_1x.png"
        OUTPUTS[f"full_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_repeat-2_full-frame-4x.png"
        OUTPUTS[f"master_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_repeat-2_master-4x.png"
        OUTPUTS[f"one_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_repeat-2_1x.png"
        OUTPUTS[f"full_composite_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_repeat-2_full-frame-4x.png"
        OUTPUTS[f"master_composite_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_repeat-2_master-4x.png"
        OUTPUTS[f"one_composite_repeat_{candidate_id}_{orientation_id}"] = HERE / f"facility-wall_c4b-r01_{slug}_floor-B-composite_repeat-2_1x.png"
        OUTPUTS[f"review_overlay_{candidate_id}_{orientation_id}"] = REVIEW_DIR / f"facility-wall_c4b-r01_{slug}_origin-depth-occlusion-overlay.png"
