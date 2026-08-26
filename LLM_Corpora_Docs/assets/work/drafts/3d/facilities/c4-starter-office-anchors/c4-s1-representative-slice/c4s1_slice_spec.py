"""Deterministic contract for the approved C4-S1 representative facility slice."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[5]
C4_ROOT: Final = HERE.parent
C4A_DIR: Final = C4_ROOT / "c4-a-floor"
C4B_DIR: Final = C4_ROOT / "c4-b-straight-wall"
C4C_DIR: Final = C4_ROOT / "c4-c-inner-corner"
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
APPROVED_ROOT: Final = ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors"
REVIEW_DIR: Final = ASSETS_ROOT / "work" / "review" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-s1-representative-slice"
PROMPT_DIR: Final = ASSETS_ROOT / "work" / "prompts" / "facilities" / "c4-starter-office-anchors"


AUTHORITY_INPUTS: Final = {
    "c4s1_scope_approval": {
        "path": PROMPT_DIR / "c4-s1-representative-facility-slice-scope-proposal_2026-08-15.md",
        "sha256_at_approval": "91D533F9291C691EC78877F383F6CFA91A76834A6C5DBE67EC6A23BDD6B29348",
        "role": "user-approved-single-slice-scope",
    },
    "c4a_floor_B_approval": {
        "path": APPROVED_ROOT / "c4-a-floor" / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml",
        "sha256_at_approval": "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10",
        "role": "locked-floor-geometry-regression-input",
    },
    "c4b_wall_W1_approval": {
        "path": APPROVED_ROOT / "c4-b-straight-wall" / "facility-wall_c4b-r01_W1.scoped-visual-approval.yaml",
        "sha256_at_approval": "757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726",
        "role": "locked-straight-wall-geometry-regression-input",
    },
    "c4c_corner_K2_approval": {
        "path": APPROVED_ROOT / "c4-c-inner-corner" / "facility-corner_c4c-r01_K2.scoped-visual-approval.yaml",
        "sha256_at_approval": "1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9",
        "role": "locked-inner-corner-geometry-regression-input",
    },
    "c4a_floor_spec": {
        "path": C4A_DIR / "c4a_floor_spec.py",
        "sha256_at_audit": "1986E0B575B890FCFA237DE0B6AC175519B55CF10457B8FB2551900D80515625",
        "role": "exact-C4-A-B-floor-contract",
    },
    "c4a_floor_builder": {
        "path": C4A_DIR / "build_c4a_floor_candidates.py",
        "sha256_at_audit": "D551D69F4B50C11DFF99A2C1A83B07AE2B7F2E1739530E68D088602AA4D54594",
        "role": "exact-C4-A-B-floor-geometry-construction",
    },
    "c4b_approved_blend": {
        "path": C4B_DIR / "facility-wall_c4b-r01_candidates.blend",
        "sha256_at_approval": "B0A378C1C80009E9909E2B86E2FB742BEBE6B5196FF9021F9880DC840A321D60",
        "role": "exact-approved-W1-mesh-library-source",
    },
    "c4c_approved_blend": {
        "path": C4C_DIR / "facility-corner_c4c-r01_candidates.blend",
        "sha256_at_approval": "4F3E17C1FD070EA14358B7CBFA25367DD2D50A658A6E203600A7BEC7564E3B03",
        "role": "exact-approved-K2-mesh-library-source",
    },
    "c4c_corner_spec": {
        "path": C4C_DIR / "c4c_corner_spec.py",
        "sha256_at_audit": "FEDCB84408380B4C2205A1D197812F8DB2B822A2E803F91E1F6DD8E728BF87A7",
        "role": "locked-K2-orientation-depth-and-segmentation-contract",
    },
    "common_lookdev_r2_approval": {
        "path": ASSETS_ROOT / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256_at_approval": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        "role": "scoped-look-validation-input-not-production-material-authority",
    },
    "common_lookdev_r2_data": {
        "path": LOOKDEV_DIR / "common_lookdev_r2_data.py",
        "sha256_at_approval": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        "role": "fixed-camera-AgX-three-light-and-color-relation-input",
    },
    "review_font_regular": {
        "path": Path("C:/Windows/Fonts/segoeui.ttf"),
        "sha256_at_audit": "8134DBCD09E7B123C9A7F229D49CFFBCB01352CC72EA5E1076B65D0DCA9F73CD",
        "role": "deterministic-review-sheet-text-rasterization-input",
    },
    "review_font_bold": {
        "path": Path("C:/Windows/Fonts/segoeuib.ttf"),
        "sha256_at_audit": "AEB9E4A6EC5CC59F4D72DF8189032D7DBB28F45161CF1552174818B5465DAC4E",
        "role": "deterministic-review-sheet-heading-rasterization-input",
    },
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
    "canvas_pixels_1x": [256, 192],
    "canvas_pixels_master_4x": [1024, 768],
    "center_world_bu": [1.5, 1.5, 0.0],
    "center_pixels_1x_alignment_target": [128.0, 136.0],
    "character_reference_height_pixels_1x": 80,
}


SLICE_CONTRACT: Final = {
    "slice_id": "C4-S1",
    "revision": "R01-L1",
    "status": "scope-approved-visual-review-pending",
    "scope": "one-nonproduction-representative-facility-slice-not-full-office",
    "floor_candidate": "C4-A-B",
    "floor_layout_tiles": [3, 3],
    "floor_modules": 9,
    "floor_coordinates": [[x, y] for y in range(3) for x in range(3)],
    "wall_candidate": "C4-B-W1",
    "straight_wall_modules": 4,
    "rear_wall_roots_world_bu": [[0.5, 2.5, 0.0], [1.5, 2.5, 0.0]],
    "rear_wall_orientation": "O000",
    "rear_wall_rotation_z_degrees": 0.0,
    "right_wall_roots_world_bu": [[2.5, 0.5, 0.0], [2.5, 1.5, 0.0]],
    "right_wall_orientation": "O090",
    "right_wall_rotation_z_degrees": -90.0,
    "inner_corner_modules": 1,
    "corner_candidate": "C4-C-K2",
    "corner_root_world_bu": [2.5, 2.5, 0.0],
    "corner_orientation": "O000",
    "corner_rotation_z_degrees": 0.0,
    "wall_height_bu": 1.62,
    "wall_thickness_bu": 0.18,
    "corner_post_size_bu": 0.22,
    "visible_wall_roles": ["far-y-wall", "far-x-wall"],
    "front_wall_included": False,
    "cutaway_exercised": False,
    "extension_modules": [],
    "full_office_layout": False,
}


LOOK_CANDIDATE: Final = {
    "candidate_id": "L1",
    "label": "R2 controlled facility color relation",
    "variants": 1,
    "nonproduction": True,
    "material_assignment_authority": False,
    "bevel_or_geometry_change": False,
    "camera": "common-camera-r1",
    "rig": "common-rig-r1",
    "color_management": "AgX-Medium-High-Contrast",
    "assignments": {
        "floor_top": "molded_plastic_steel_blue",
        "floor_reveal_underlay": "powder_coated_steel",
        "W1_and_K2_wall_arms": "concrete_resin",
        "K2_corner_post": "powder_coated_steel",
    },
    "note": "R2 preset identifiers are look stress inputs only; names do not assign production materials.",
}


DEPTH_OCCLUSION_CONTRACT: Final = {
    "pixel_coordinate_space": "C4-S1-canvas-top-left-logical-1x",
    "occludable_sort_scope": "shared-world-depth",
    "world_depth_formula": "P + (A - O)",
    "tie_break": ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
    "tie_break_order": "ascending-ascending-UTF8-lexical-ascending",
    "class_band_policy": "prohibited",
    "corner_segment_requirement": "preserve-two-wall-arm-segments-even-though-O000-single-order-is-sufficient",
    "O090_O270_single_anchor_finding": "insufficient-if-front-arm-visible-retained-from-C4-C",
    "front_wall_policy": "future-user-gate-not-exercised-by-C4-S1",
}


RUNTIME_BOUNDARY: Final = {
    "floor_pass": "base-surface-separate",
    "body_pass": "common-occludable-world-depth",
    "engine_shadow": "separate-pass-not-baked",
    "shadow_rendered_for_C4S1": False,
    "body_png_contains_shadow": False,
    "base_png_contains_shadow": False,
    "S2_shadow_kernel_if_enabled_later": {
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
    "scope_approved": True,
    "scope_user_response": "C4-S1 범위 승인",
    "scope_decision_date": "2026-08-15",
    "current_gate": "C4-S1-representative-slice-visual-review",
    "visual_approved": False,
    "production_authority": False,
    "runtime_registration": False,
    "material_assignment_authority": False,
    "cutaway_approval": False,
    "segmented_runtime_implementation_approval": False,
    "extension_modules_approval": False,
}


OUTPUTS: Final = {
    "blend": HERE / "facility-slice_c4s1-r01_L1.blend",
    "scene_manifest": HERE / "facility-slice_c4s1-r01_L1.scene-manifest.json",
    "metadata": HERE / "facility-slice_c4s1-r01_L1.metadata.json",
    "validation": HERE / "facility-slice_c4s1-r01_L1.validation.json",
    "provenance": HERE / "facility-slice_c4s1-r01_L1.provenance.sha256.json",
    "review_sheet": REVIEW_DIR / "facility-slice_c4s1-r01_L1-visual-gate.png",
    "depth_overlay": REVIEW_DIR / "facility-slice_c4s1-r01_L1-origin-depth-segments-overlay.png",
    "execution_brief": PROMPT_DIR / "c4-s1-representative-facility-slice-execution-brief_r01.md",
}


for pass_id in ("base", "body", "composite"):
    OUTPUTS[f"{pass_id}_full"] = HERE / f"facility-slice_c4s1-r01_L1_{pass_id}_full-frame-4x.png"
    OUTPUTS[f"{pass_id}_master"] = HERE / f"facility-slice_c4s1-r01_L1_{pass_id}_master-4x.png"
    OUTPUTS[f"{pass_id}_one"] = HERE / f"facility-slice_c4s1-r01_L1_{pass_id}_1x.png"
