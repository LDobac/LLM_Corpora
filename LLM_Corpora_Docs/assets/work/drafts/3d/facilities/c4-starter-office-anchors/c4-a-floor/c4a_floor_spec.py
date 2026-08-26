"""Deterministic specification for C4-A floor geometry review candidates.

This module intentionally has no Blender imports so the contract can be tested
before any scene or image is generated.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[5]
REVIEW_DIR: Final = (
    ASSETS_ROOT
    / "work"
    / "review"
    / "3d"
    / "facilities"
    / "c4-starter-office-anchors"
    / "c4-a-floor"
)
PROMPT_DIR: Final = (
    ASSETS_ROOT
    / "work"
    / "prompts"
    / "facilities"
    / "c4-starter-office-anchors"
)
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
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
        "role": "confirmed-C4-minimum-scope-and-neighbor-tests",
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
    "runtime_depth_shadow_draft": {
        "path": RUNTIME_CONTRACT_DRAFT,
        "sha256_at_audit": "D14F01AB0CBE5CF2AA79B155E15B96D2649D5C4C330714B463158DEFAA44060E",
        "role": "formula-and-S2-kernel-reference-only-D2-class-band-recommendation-superseded-by-user-decision",
    },
    "runtime_depth_shadow_user_decision": {
        "path": None,
        "decision_date": "2026-08-15",
        "role": "authoritative-task-input-shared-occludable-world-depth-and-S2-shadow-boundary",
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
    "single_tile_target": [0.5, 0.5, 0.6],
    "repeat_2x2_target": [1.0, 1.0, 0.6],
}


FLOOR_CONTRACT: Final = {
    "calibration_id": "preproduction/C4-A-floor-anchor",
    "module_kind": "floor",
    "tile_footprint": [1, 1],
    "blender_units_per_tile_edge": 1.0,
    "surface_plane_world_z": 0.0,
    "canvas_pixels_1x": [72, 40],
    "canvas_pixels_master_4x": [288, 160],
    "origin_normalized": [0.5, 0.5],
    "origin_pixels_1x": [36.0, 20.0],
    "projected_tile_extent_pixels_1x": [64.0, 32.0],
    "projected_tile_vertices_pixels_1x": [
        [36.0, 4.0],
        [68.0, 20.0],
        [36.0, 36.0],
        [4.0, 20.0],
    ],
    "repeat_2x2_canvas_pixels_1x": [136, 72],
    "repeat_2x2_canvas_pixels_master_4x": [544, 288],
    "repeatable": True,
    "orientation": "axis-invariant-floor-surface",
    "ground_contact": {
        "plane": {"normal": [0.0, 0.0, 1.0], "offset": 0.0},
        "role": "walkable-and-placement-surface",
    },
}


CANDIDATES: Final = {
    "A": {
        "candidate_id": "calibration/C4-A-floor-clean-butt-r01",
        "label": "A / CLEAN BUTT JOINT",
        "status": "review-candidate-not-approved",
        "stable_asset_id": None,
        "content_id": None,
        "changed_variable": "repeat-seam-treatment",
        "panel_inset_bu": 0.0,
        "seam_drop_bu": 0.0,
        "seam_total_width_bu_on_repeat": 0.0,
        "material_scope": "neutral-technical-greybox-only",
        "visual_intent": "continuous-base-surface-with-no-authored-internal-reveal",
    },
    "B": {
        "candidate_id": "calibration/C4-A-floor-micro-reveal-r01",
        "label": "B / MICRO REVEAL",
        "status": "review-candidate-not-approved",
        "stable_asset_id": None,
        "content_id": None,
        "changed_variable": "repeat-seam-treatment",
        "panel_inset_bu": 0.018,
        "seam_drop_bu": 0.012,
        "seam_total_width_bu_on_repeat": 0.036,
        "material_scope": "neutral-technical-greybox-only",
        "visual_intent": "one-pixel-class-repeat-readable-recess-with-opaque-underlay",
    },
}


DEPTH_OCCLUSION_CONTRACT: Final = {
    "pixel_coordinate_space": "body-canvas-top-left-logical-1x",
    "pixel_depth_anchor_1x": [36.0, 36.0],
    "pixel_depth_anchor_world_local": [0.0, 0.0, 0.0],
    "pixel_depth_anchor_role": "diagnostic-near-vertex-only",
    "near_occlusion_baseline_segments_1x": [
        [[4.0, 20.0], [36.0, 36.0]],
        [[36.0, 36.0], [68.0, 20.0]],
    ],
    "floor_occlusion_segments": "diagnostic-only-base-surface-does-not-occlude-bodies",
    "occludable_sort_scope": "shared-world-depth",
    "world_depth_formula": "P + (A - O)",
    "tie_break": ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
    "tie_break_order": "ascending-ascending-UTF8-lexical-ascending",
    "class_band_policy": "prohibited-for-facility-furniture-equipment-character-body-order",
    "single_anchor_failure_action": "prove-segmented-parts-or-multiple-anchors-in-assembly-review",
    "front_wall_policy": "future-user-gate-after-c4-evidence",
}


RUNTIME_BOUNDARY: Final = {
    "body_pass": "base-surface-separate",
    "participates_in_common_occludable_world_depth": False,
    "engine_shadow": "separate-pass-not-baked",
    "shadow_enabled_for_floor_anchor": False,
    "body_png_contains_shadow": False,
    "S2_shadow_kernel_for_future_occludable_modules": {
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
    "current_gate": "C4-A-floor-geometry-and-repeat-seam-visual-review",
    "production_authority": False,
    "runtime_registration": False,
    "material_assignment_authority": False,
    "common_lookdev_anchor_promotion": False,
    "C4_B_or_C_approval": False,
    "extension_modules_approval": False,
}


OUTPUTS: Final = {
    "blend": HERE / "facility-floor_c4a-r01_candidates.blend",
    "scene_manifest": HERE / "facility-floor_c4a-r01.scene-manifest.json",
    "metadata": HERE / "facility-floor_c4a-r01.metadata.json",
    "validation": HERE / "facility-floor_c4a-r01.validation.json",
    "provenance": HERE / "facility-floor_c4a-r01.provenance.sha256.json",
    "review_sheet": REVIEW_DIR / "facility-floor_c4a-r01_A-B-visual-gate.png",
    "review_overlay_A": REVIEW_DIR / "facility-floor_c4a-r01_A-origin-depth-seam-overlay.png",
    "review_overlay_B": REVIEW_DIR / "facility-floor_c4a-r01_B-origin-depth-seam-overlay.png",
    "execution_brief": PROMPT_DIR / "c4-a-floor-anchor-execution-brief_r01.md",
    "handoff": HERE.parent / "C4_FACILITY_ANCHOR_HANDOFF_2026-08-15.md",
}


for candidate_id in CANDIDATES:
    slug = candidate_id.lower()
    OUTPUTS[f"full_single_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_single_full-frame-4x.png"
    OUTPUTS[f"master_single_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_single_master-4x.png"
    OUTPUTS[f"one_single_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_single_1x.png"
    OUTPUTS[f"full_repeat_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_repeat-2x2_full-frame-4x.png"
    OUTPUTS[f"master_repeat_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_repeat-2x2_master-4x.png"
    OUTPUTS[f"one_repeat_{candidate_id}"] = HERE / f"facility-floor_c4a-r01_{slug}_repeat-2x2_1x.png"

