"""Deterministic specification for C4-C inner-corner candidates and assemblies."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[5]
C4_ROOT: Final = HERE.parent
C4A_DIR: Final = C4_ROOT / "c4-a-floor"
C4B_DIR: Final = C4_ROOT / "c4-b-straight-wall"
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
REVIEW_DIR: Final = ASSETS_ROOT / "work" / "review" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-c-inner-corner"
PROMPT_DIR: Final = ASSETS_ROOT / "work" / "prompts" / "facilities" / "c4-starter-office-anchors"
APPROVED_C4A: Final = ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-a-floor" / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml"
APPROVED_C4B: Final = ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-b-straight-wall" / "facility-wall_c4b-r01_W1.scoped-visual-approval.yaml"
CALIBRATION_DIR: Final = ASSETS_ROOT / "work" / "preproduction-calibration"
RUNTIME_CONTRACT_DRAFT: Final = ASSETS_ROOT / "work" / "drafts" / "runtime-packaging" / "c0-runtime-package-contract-decision_draft_2026-08-15.md"


AUTHORITY_INPUTS: Final = {
    "asset_technical_spec": {"path": ASSETS_ROOT / "에셋_기술_규격.md", "sha256_at_audit": "B5E6F2AD2B5A674FEA5F640B60173678AC18BBD8BD7BE76B4B1E20EDCDCEB2BB", "role": "confirmed-projection-origin-alpha-shadow-boundary"},
    "c4_calibration_batch": {"path": CALIBRATION_DIR / "calibration-batch.yaml", "sha256_at_audit": "2AD5E178FC73883122657912F896A9A3EF9686DF8AA0E7F1294F47FA51B6973A", "role": "confirmed-inner-corner-neighbor-and-minimum-C4-scope"},
    "common_lookdev_r2_approval": {"path": ASSETS_ROOT / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml", "sha256_at_audit": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93", "role": "scoped-validation-input-not-production-authority"},
    "common_lookdev_r2_data": {"path": LOOKDEV_DIR / "common_lookdev_r2_data.py", "sha256_at_approval": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD", "role": "fixed-camera-color-management-and-light-input"},
    "c4a_floor_B_approval": {"path": APPROVED_C4A, "sha256_at_approval": "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10", "role": "locked-floor-regression-input"},
    "c4b_wall_W1_approval": {"path": APPROVED_C4B, "sha256_at_approval": "757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726", "role": "locked-straight-wall-regression-input"},
    "c4b_approved_blend": {"path": C4B_DIR / "facility-wall_c4b-r01_candidates.blend", "sha256_at_approval": "B0A378C1C80009E9909E2B86E2FB742BEBE6B5196FF9021F9880DC840A321D60", "role": "exact-W1-canonical-wall-mesh-library-source"},
    "c4a_floor_spec": {"path": C4A_DIR / "c4a_floor_spec.py", "sha256_at_audit": "1986E0B575B890FCFA237DE0B6AC175519B55CF10457B8FB2551900D80515625", "role": "exact-floor-B-contract"},
    "c4a_floor_builder": {"path": C4A_DIR / "build_c4a_floor_candidates.py", "sha256_at_audit": "D551D69F4B50C11DFF99A2C1A83B07AE2B7F2E1739530E68D088602AA4D54594", "role": "exact-floor-B-regression-geometry-and-image-utilities"},
    "c4b_wall_spec": {"path": C4B_DIR / "c4b_wall_spec.py", "sha256_at_audit": "182919A1DAA09BB9BBDD0A8F7D4BF34BF05F805FF1449CBAE567513BDE2BFA64", "role": "locked-W1-wall-height-thickness-depth-contract"},
    "c4b_wall_builder": {"path": C4B_DIR / "build_c4b_wall_candidates.py", "sha256_at_audit": "16A5B226B05A605342E266BACB8092B0AC7E0A2601B4AECC44122F4F42A2502A", "role": "approved-W1-source-construction-reference"},
    "runtime_depth_shadow_draft": {"path": RUNTIME_CONTRACT_DRAFT, "sha256_at_audit": "D14F01AB0CBE5CF2AA79B155E15B96D2649D5C4C330714B463158DEFAA44060E", "role": "formula-and-S2-reference-D2-class-band-superseded"},
    "runtime_depth_shadow_user_decision": {"path": None, "decision_date": "2026-08-15", "role": "authoritative-shared-world-depth-separate-shadow-and-segmentation-report-input"},
}


CAMERA_CONTRACT: Final = {
    "camera_id": "common-camera-r1",
    "projection": "orthographic-isometric-2to1",
    "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "tile_pixels_1x": [64, 32],
    "source_pixel_basis_1x": [[32, -16], [-32, -16]],
    "runtime_pixel_basis_1x": [[32, 16], [-32, 16]],
    "full_render_pixels_4x": [1024, 820],
    "work_scale": 4,
    "character_reference_height_pixels_1x": 80,
}


CORNER_CONTRACT: Final = {
    "calibration_id": "preproduction/C4-C-inner-corner-anchor",
    "module_kind": "inner-corner-boundary",
    "tile_footprint": [1, 1],
    "floor_regression_input": {"candidate": "C4-A-B", "status": "scoped-visual-approved"},
    "wall_regression_input": {"candidate": "C4-B-W1", "status": "scoped-visual-approved", "height_bu": 1.62, "thickness_bu": 0.18, "boundary_length_bu": 1.0},
    "canonical_root_world_for_single_bu": [0.5, 0.5, 0.0],
    "canonical_path_local_bu": [[-0.5, 0.5, 0.0], [0.5, 0.5, 0.0], [0.5, -0.5, 0.0]],
    "canonical_L_polygon_local_bu": [[-0.5, 0.41], [0.41, 0.41], [0.41, -0.5], [0.59, -0.5], [0.59, 0.59], [-0.5, 0.59]],
    "connection_faces": {"horizontal_start_local_x_bu": -0.5, "vertical_start_local_y_bu": -0.5, "gap_bu": 0.0, "overlap_bu": 0.0},
    "single_canvas_pixels_1x": [160, 160],
    "single_canvas_pixels_master_4x": [640, 640],
    "single_origin_pixels_1x_alignment_target": [80.0, 136.0],
    "connection_canvas_pixels_1x": [208, 176],
    "connection_canvas_pixels_master_4x": [832, 704],
    "connection_center_pixels_1x_alignment_target": [104.0, 136.0],
    "required_neighbor_test": "straight-wall-W1-to-inner-corner",
}


CANDIDATES: Final = {
    "K1": {"candidate_id": "calibration/C4-C-clean-L-union-r01", "label": "K1 / CLEAN L-UNION", "status": "review-candidate-not-approved", "changed_variable": "inner-corner-join-treatment", "join_kind": "clean-L-union", "corner_post_size_bu": 0.0, "component_count": 1, "visual_intent": "continuous-two-arm-wall-with-no-emphasized-corner-post", "material_scope": "neutral-technical-greybox-only"},
    "K2": {"candidate_id": "calibration/C4-C-square-post-r01", "label": "K2 / 0.22 BU CORNER POST", "status": "review-candidate-not-approved", "changed_variable": "inner-corner-join-treatment", "join_kind": "0.22-BU-square-corner-post", "corner_post_size_bu": 0.22, "component_count": 3, "visual_intent": "explicit-corner-rhythm-with-square-structural-post", "material_scope": "neutral-technical-greybox-only"},
}


ORIENTATIONS: Final = {
    "O000": {"root_rotation_z_degrees": 0.0, "same_source_geometry_required": True, "wall_roles": ["far-y-arm", "far-x-arm"], "single_anchor_sufficiency_if_front_walls_visible": "sufficient-for-valid-interior-probes-both-arms-behind"},
    "O090": {"root_rotation_z_degrees": -90.0, "same_source_geometry_required": True, "wall_roles": ["far-x-arm", "front-y-arm"], "single_anchor_sufficiency_if_front_walls_visible": "insufficient-mixed-order"},
    "O180": {"root_rotation_z_degrees": -180.0, "same_source_geometry_required": True, "wall_roles": ["front-y-arm", "front-x-arm"], "single_anchor_sufficiency_if_front_walls_visible": "sufficient-single-order-both-arms-ahead-cutaway-still-pending"},
    "O270": {"root_rotation_z_degrees": -270.0, "same_source_geometry_required": True, "wall_roles": ["front-x-arm", "far-y-arm"], "single_anchor_sufficiency_if_front_walls_visible": "insufficient-mixed-order"},
}


MINIMUM_OFFICE_ASSEMBLY: Final = {
    "assembly_id": "C4-minimum-office-rear-right-L",
    "floor_layout_tiles": [2, 2],
    "floor_modules": 4,
    "straight_wall_modules": 2,
    "inner_corner_modules": 1,
    "straight_wall_roots_world_bu": [[0.5, 1.5, 0.0], [1.5, 0.5, 0.0]],
    "straight_wall_orientations": ["O000", "O090"],
    "corner_root_world_bu": [1.5, 1.5, 0.0],
    "corner_orientation": "O000",
    "canvas_pixels_1x": [224, 192],
    "canvas_pixels_master_4x": [896, 768],
    "center_pixels_1x_alignment_target": [112.0, 136.0],
    "scope": "minimum-C4-assembly-not-full-office-layout",
}


DEPTH_OCCLUSION_CONTRACT: Final = {
    "pixel_coordinate_space": "body-canvas-top-left-logical-1x",
    "occludable_sort_scope": "shared-world-depth",
    "world_depth_formula": "P + (A - O)",
    "tie_break": ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
    "tie_break_order": "ascending-ascending-UTF8-lexical-ascending",
    "class_band_policy": "prohibited",
    "single_sprite_anchor_role": "screen-nearest-path-endpoint-deterministic-min-X-on-tie",
    "occlusion_baselines": "two-projected-wall-ground-segments",
    "segment_anchor_role": "screen-nearest-endpoint-of-each-wall-arm",
    "front_wall_policy": "future-user-gate-after-minimum-C4-visual-approval",
}


OCCLUSION_PROOF: Final = {
    "proof_id": "C4-C-mixed-front-rear-corner-single-anchor-counterexample",
    "counterexample_orientations": ["O090", "O270"],
    "probe_kind": "technical-interior-occluder-not-production-character-or-equipment",
    "probe_center_world_bu": [0.70, 0.28, 0.76],
    "probe_size_bu": [0.44, 0.44, 1.52],
    "required_relations": ["far-side-wall-arm-behind-probe", "front-wall-arm-ahead-of-probe"],
    "correct_segment_order": ["far-side-wall-arm", "interior-occluder-probe", "front-wall-arm"],
    "single_sprite_failure": "one-corner-sprite-cannot-be-both-before-and-after-the-same-overlapping-probe",
    "minimum_metadata_requirement": "two-wall-arm-occlusion-segments-and-anchors",
    "K2_post_requirement": "assign-post-pixels-to-nearer-arm-or-third-corner-joint-part-during-future-runtime-package-design",
    "alternative": "user-approved-front-wall-cutaway-or-hidden-front-arm",
    "runtime_implementation_in_scope": False,
}


RUNTIME_BOUNDARY: Final = {
    "body_pass": "common-occludable-world-depth",
    "floor_pass": "base-surface-separate",
    "engine_shadow": "separate-pass-not-baked",
    "shadow_enabled_in_geometry_review": False,
    "body_png_contains_shadow": False,
    "S2_shadow_kernel": {"shape": "8-ring-ellipse", "ring_count": 8, "blend_mode": "normal-source-over", "color_srgb": "#0B1722", "formula": "p=1-(1-alpha)^(1/8); draw outer-to-inner"},
    "overlay_and_ui": "separate-pass",
    "runtime_implementation_in_scope": False,
}


APPROVAL_BOUNDARY: Final = {
    "current_gate": "C4-C-inner-corner-geometry-visual-review",
    "decision_includes": ["selected-inner-corner-join-treatment", "straight-to-corner-seam-silhouette", "minimum-office-greybox-readability"],
    "production_authority": False,
    "runtime_registration": False,
    "material_assignment_authority": False,
    "front_wall_cutaway_approval": False,
    "segmented_parts_runtime_implementation_approval": False,
    "extension_modules_approval": False,
    "representative_facility_slice_approval": False,
}


OUTPUTS: Final = {
    "blend": HERE / "facility-corner_c4c-r01_candidates.blend",
    "scene_manifest": HERE / "facility-corner_c4c-r01.scene-manifest.json",
    "metadata": HERE / "facility-corner_c4c-r01.metadata.json",
    "validation": HERE / "facility-corner_c4c-r01.validation.json",
    "provenance": HERE / "facility-corner_c4c-r01.provenance.sha256.json",
    "review_sheet": REVIEW_DIR / "facility-corner_c4c-r01_K1-K2-visual-gate.png",
    "occlusion_proof_sheet": REVIEW_DIR / "facility-corner_c4c-r01_single-anchor-counterexample.png",
    "execution_brief": PROMPT_DIR / "c4-c-inner-corner-anchor-execution-brief_r01.md",
}


for candidate_id in CANDIDATES:
    for orientation_id in ORIENTATIONS:
        slug = f"{candidate_id.lower()}_{orientation_id.lower()}"
        for prefix, filename in (
            ("full_single", f"{slug}_single_full-frame-4x.png"),
            ("master_single", f"{slug}_single_master-4x.png"),
            ("one_single", f"{slug}_single_1x.png"),
            ("full_composite_single", f"{slug}_floor-B-composite_single_full-frame-4x.png"),
            ("master_composite_single", f"{slug}_floor-B-composite_single_master-4x.png"),
            ("one_composite_single", f"{slug}_floor-B-composite_single_1x.png"),
        ):
            OUTPUTS[f"{prefix}_{candidate_id}_{orientation_id}"] = HERE / f"facility-corner_c4c-r01_{filename}"
        OUTPUTS[f"review_overlay_{candidate_id}_{orientation_id}"] = REVIEW_DIR / f"facility-corner_c4c-r01_{slug}_origin-depth-segments-overlay.png"
    for assembly_id in ("connection", "office"):
        for pass_id in ("body", "composite"):
            for scale_id in ("full", "master", "one"):
                suffix = "full-frame-4x" if scale_id == "full" else ("master-4x" if scale_id == "master" else "1x")
                OUTPUTS[f"{assembly_id}_{pass_id}_{scale_id}_{candidate_id}"] = HERE / f"facility-corner_c4c-r01_{candidate_id.lower()}_{assembly_id}_{pass_id}_{suffix}.png"


for part_id in ("floor", "far_arm", "front_arm", "probe"):
    for scale_id in ("full", "master", "one"):
        suffix = "full-frame-4x" if scale_id == "full" else ("master-4x" if scale_id == "master" else "1x")
        OUTPUTS[f"proof_{part_id}_{scale_id}"] = HERE / f"facility-corner_c4c-r01_proof_{part_id}_{suffix}.png"
for order_id in ("corner_before_probe", "corner_after_probe", "segmented_reference"):
    OUTPUTS[f"proof_composite_{order_id}"] = REVIEW_DIR / f"facility-corner_c4c-r01_proof_{order_id}_1x.png"
