"""Deterministic contract for the C4-P1 production-readiness visual gate.

This is a preproduction candidate package.  It deliberately does not create
catalog/runtime registrations or an approval record.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[5]
C4_ROOT: Final = HERE.parent
APPROVED_C4_ROOT: Final = ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors"
LOOKDEV_ROOT: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
REVIEW_ROOT: Final = ASSETS_ROOT / "work" / "review" / "3d" / "facilities" / "c4-starter-office-anchors" / HERE.name
PROMPT_ROOT: Final = ASSETS_ROOT / "work" / "prompts" / "facilities" / "c4-starter-office-anchors" / HERE.name


REVISION_STEM: Final = "facility-readiness_c4p1-r01"

AUTHORITY_INPUTS: Final = {
    "C4-A-B": {
        "path": APPROVED_C4_ROOT / "c4-a-floor" / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml",
        "sha256": "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10",
        "role": "immutable-floor-B-regression-authority",
    },
    "C4-B-W1": {
        "path": APPROVED_C4_ROOT / "c4-b-straight-wall" / "facility-wall_c4b-r01_W1.scoped-visual-approval.yaml",
        "sha256": "757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726",
        "role": "immutable-wall-W1-regression-authority",
    },
    "C4-C-K2": {
        "path": APPROVED_C4_ROOT / "c4-c-inner-corner" / "facility-corner_c4c-r01_K2.scoped-visual-approval.yaml",
        "sha256": "1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9",
        "role": "immutable-inner-corner-K2-regression-authority",
    },
    "C4-S1-L1": {
        "path": APPROVED_C4_ROOT / "c4-s1-representative-slice" / "facility-slice_c4s1-r01_L1.scoped-visual-approval.yaml",
        "sha256": "AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F",
        "role": "immutable-nonproduction-L1-visual-regression-authority",
    },
    "common-R2": {
        "path": ASSETS_ROOT / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        "role": "scoped-common-look-input-not-production-material-authority",
    },
    "common-R2-data": {
        "path": LOOKDEV_ROOT / "common_lookdev_r2_data.py",
        "sha256": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        "role": "fixed-R2-material-camera-light-data",
    },
}


GLOBAL_CONTRACT: Final = {
    "projection": "orthographic-isometric-2to1",
    "tile_pixels_1x": [64, 32],
    "pixel_basis_1x": [[32, -16], [-32, -16]],
    "bu_per_tile_edge": 1.0,
    "wall_height_bu": 1.62,
    "wall_thickness_bu": 0.18,
    "k2_post_size_bu": 0.22,
    "floor_candidate": "C4-A-B",
    "wall_candidate": "C4-B-W1",
    "inner_corner_candidate": "C4-C-K2",
    "look_input": "common-R2-scoped",
    "engine_shadow": "separate-not-rendered",
    "body_baked_contact_shadow": False,
    "floor_pass": "base-surface",
    "body_pass": "common-occludable-world-depth",
}


CAMERA_CONTRACT: Final = {
    "camera_id": "common-camera-r1",
    "position_direction": [-1.0, -1.0, 0.816496580927726],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "full_pixels_4x": [1024, 820],
    "crop_pixels_4x": [1024, 768],
    "review_pixels_1x": [256, 192],
    "crop_top_4x": 7,
}


CUTAWAY_CANDIDATES: Final = {
    "F0": {
        "label": "full-height control",
        "front_wall_visible_height_bu": 1.62,
        "intent": "regression counterexample; O180 hides the floor and mixed arms cannot bracket the probe",
        "recommended": False,
    },
    "F1": {
        "label": "segmented low-front cutaway",
        "front_wall_visible_height_bu": 0.46,
        "intent": "retain a readable base curb while exposing interior and preserving far-probe-front ordering",
        "recommended": True,
    },
}


ORIENTATION_RULES: Final = {
    "O000": {"front_arms": [], "far_arms": ["horizontal", "vertical"], "segment_order": ["far-horizontal", "far-vertical", "probe"]},
    "O090": {"front_arms": ["vertical"], "far_arms": ["horizontal"], "segment_order": ["far-horizontal", "probe", "front-vertical", "joint-post-front"]},
    "O180": {"front_arms": ["horizontal", "vertical"], "far_arms": [], "segment_order": ["probe", "front-horizontal", "front-vertical", "joint-post-front"]},
    "O270": {"front_arms": ["horizontal"], "far_arms": ["vertical"], "segment_order": ["far-vertical", "probe", "front-horizontal", "joint-post-front"]},
}


FUNCTIONAL_MODULES: Final = {
    "D1": {
        "kind": "door",
        "label": "single centered technical door",
        "boundary_length_bu": 1.0,
        "wall_thickness_bu": 0.18,
        "wall_height_bu": 1.62,
        "clear_opening_width_bu": 0.72,
        "clear_opening_height_bu": 1.42,
        "frame_face_width_bu": 0.06,
        "leaf_thickness_bu": 0.055,
        "state": "closed-static-greybox-and-R2-look-candidate",
        "production_decision": False,
    },
    "N1": {
        "kind": "window",
        "label": "single centered frosted window",
        "boundary_length_bu": 1.0,
        "wall_thickness_bu": 0.18,
        "wall_height_bu": 1.62,
        "clear_opening_width_bu": 0.62,
        "sill_height_bu": 0.62,
        "head_height_bu": 1.42,
        "frame_face_width_bu": 0.05,
        "glass_thickness_bu": 0.025,
        "state": "fixed-frosted-greybox-and-R2-look-candidate",
        "production_decision": False,
    },
}


CONNECTION_MODULES: Final = {
    "E1": {
        "kind": "external-corner",
        "wall_height_bu": 1.62,
        "wall_thickness_bu": 0.18,
        "post_size_bu": 0.22,
        "relationship": "K2-compatible two-arm plus square-post rhythm",
    },
    "CAP1": {
        "kind": "wall-end-cap",
        "wall_height_bu": 1.62,
        "wall_thickness_bu": 0.18,
        "cap_length_bu": 0.22,
        "relationship": "W1-compatible terminal post/cap; candidate dimensions not approved production values",
    },
}


DEPTH_CONTRACT: Final = {
    "sort_scope": "shared-world-depth",
    "world_depth_formula": "P + (A - O)",
    "tie_break": ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
    "front_wall_rule": "F1 lowers only screen-front occlusion segments; source boundary footprint remains W1 1.0x0.18 BU",
    "joint_post_rule": "K2 post follows the front segment when either arm is front; otherwise it remains with far body",
    "composite_is_runtime_sprite": False,
    "segmented_runtime_implemented": False,
}


SCOPE_BOUNDARY: Final = {
    "status": "visual-gate-pending",
    "technical_pass_is_approval": False,
    "candidate_visual_approved": False,
    "production_material_authority": False,
    "runtime_or_catalog_registration": False,
    "engine_shadow_implementation": False,
    "full_office_production": False,
    "T_junction_created": False,
    "cross_junction_created": False,
}


OUTPUTS: Final = {
    "blend": HERE / f"{REVISION_STEM}.blend",
    "metadata": HERE / f"{REVISION_STEM}.metadata.json",
    "scene_manifest": HERE / f"{REVISION_STEM}.scene-manifest.json",
    "validation": HERE / f"{REVISION_STEM}.validation.json",
    "provenance": HERE / f"{REVISION_STEM}.provenance.sha256.json",
    "determinism": HERE / f"{REVISION_STEM}.determinism.json",
    "review_sheet": REVIEW_ROOT / f"{REVISION_STEM}_single-visual-gate.png",
    "review_sheet_1x": REVIEW_ROOT / f"{REVISION_STEM}_actual-1x-comparison.png",
    "approval_draft": PROMPT_ROOT / f"{REVISION_STEM}_visual-approval-draft.md",
    "execution_brief": PROMPT_ROOT / f"{REVISION_STEM}_execution-brief.md",
}

for orientation in ORIENTATION_RULES:
    for candidate in CUTAWAY_CANDIDATES:
        OUTPUTS[f"cutaway_{orientation}_{candidate}_4x"] = HERE / f"{REVISION_STEM}_cutaway_{orientation.lower()}_{candidate.lower()}_4x.png"
        OUTPUTS[f"cutaway_{orientation}_{candidate}_1x"] = HERE / f"{REVISION_STEM}_cutaway_{orientation.lower()}_{candidate.lower()}_1x.png"

for look in ("greybox", "r2"):
    OUTPUTS[f"modules_{look}_4x"] = HERE / f"{REVISION_STEM}_modules_{look}_4x.png"
    OUTPUTS[f"modules_{look}_1x"] = HERE / f"{REVISION_STEM}_modules_{look}_1x.png"


def validate_static_contract() -> list[str]:
    """Return contract errors without importing Blender."""
    errors: list[str] = []
    if GLOBAL_CONTRACT["tile_pixels_1x"] != [64, 32]:
        errors.append("tile contract changed")
    if GLOBAL_CONTRACT["wall_height_bu"] != 1.62 or GLOBAL_CONTRACT["wall_thickness_bu"] != 0.18:
        errors.append("W1 dimensions changed")
    if GLOBAL_CONTRACT["k2_post_size_bu"] != 0.22:
        errors.append("K2 post changed")
    if CUTAWAY_CANDIDATES["F1"]["front_wall_visible_height_bu"] >= GLOBAL_CONTRACT["wall_height_bu"]:
        errors.append("F1 is not a cutaway")
    for orientation, rule in ORIENTATION_RULES.items():
        if set(rule["front_arms"]) & set(rule["far_arms"]):
            errors.append(f"{orientation} arm classified twice")
        if set(rule["front_arms"]) | set(rule["far_arms"]) != {"horizontal", "vertical"}:
            errors.append(f"{orientation} arm classification incomplete")
    door = FUNCTIONAL_MODULES["D1"]
    if not (0 < door["clear_opening_width_bu"] < door["boundary_length_bu"]):
        errors.append("D1 width invalid")
    window = FUNCTIONAL_MODULES["N1"]
    if not (0 < window["sill_height_bu"] < window["head_height_bu"] < window["wall_height_bu"]):
        errors.append("N1 heights invalid")
    if SCOPE_BOUNDARY["T_junction_created"] or SCOPE_BOUNDARY["cross_junction_created"]:
        errors.append("unproven junction created")
    return errors
