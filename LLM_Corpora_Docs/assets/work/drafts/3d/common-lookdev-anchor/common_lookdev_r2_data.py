"""Deterministic data for the limited R2 Common Lookdev correction.

R2 preserves the R1 camera, color management, shadow boundary, light rig,
coupon geometry, and bevel ranges. Only common material value/roughness/specular
hierarchy and the within-range B3 default are adjusted.
"""

from __future__ import annotations

from copy import deepcopy
from pathlib import Path
from typing import Any

from common_lookdev_data import (
    BEVEL_TIERS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    MATERIAL_PRESETS,
    OUTPUTS,
    REVIEW_DIR,
    SHADOW_POLICY,
)


HERE = Path(__file__).resolve().parent

CAMERA_R2: dict[str, Any] = deepcopy(CAMERA)
COLOR_MANAGEMENT_R2: dict[str, Any] = deepcopy(COLOR_MANAGEMENT)
COMMON_RIG_R2: dict[str, Any] = deepcopy(COMMON_RIG_R1)
SHADOW_POLICY_R2: dict[str, Any] = deepcopy(SHADOW_POLICY)

BEVEL_TIERS_R2: dict[str, dict[str, Any]] = deepcopy(BEVEL_TIERS)
BEVEL_TIERS_R2["B3"]["default_bu"] = 0.042

MATERIAL_PRESETS_R2: dict[str, dict[str, Any]] = deepcopy(MATERIAL_PRESETS)
MATERIAL_PRESETS_R2["powder_coated_steel"].update(
    base_color_srgb="#111A23", roughness=0.72, specular_ior_level=0.25
)
MATERIAL_PRESETS_R2["molded_plastic_graphite"].update(
    base_color_srgb="#0D141C", roughness=0.62, specular_ior_level=0.22
)
MATERIAL_PRESETS_R2["molded_plastic_steel_blue"].update(
    base_color_srgb="#28465D", roughness=0.62, specular_ior_level=0.24
)
MATERIAL_PRESETS_R2["anodized_aluminum"].update(
    base_color_srgb="#6C8290", roughness=0.50, specular_ior_level=0.34
)
MATERIAL_PRESETS_R2["concrete_resin"].update(
    base_color_srgb="#69757D", roughness=0.88, specular_ior_level=0.18
)
MATERIAL_PRESETS_R2["frosted_glass"].update(
    base_color_srgb="#2E4858", roughness=0.68, specular_ior_level=0.20
)

REVISION_POLICY_R2: dict[str, Any] = {
    "current": "R2",
    "source_revision": "R1",
    "automatic_next_revision": None,
    "maximum_global_revisions": 2,
    "maximum_targeted_revisions": 1,
    "next_gate": "explicit-user-visual-review-before-T1",
    "approval_boundary": "common-look-candidate-only-not-production-material-authority",
}

OUTPUTS_R2: dict[str, Path] = {
    "blend": HERE / "common-lookdev-anchor_r02.blend",
    "validation": HERE / "common-lookdev-anchor_r02.validation.json",
    "scene_inspection": HERE / "common-lookdev-anchor_r02.scene-inspection.json",
    "metadata": HERE / "common-lookdev-anchor_r02.metadata.yaml",
    "comparison_sheet": REVIEW_DIR / "common-lookdev-anchor_r02-comparison.png",
    "readability_sheet": REVIEW_DIR / "common-lookdev-anchor_r02-readability-1x.png",
    "direct_comparison_sheet": REVIEW_DIR / "common-lookdev-anchor_r01-r02-direct-comparison.png",
}

R1_SOURCE_OUTPUTS: dict[str, Path] = deepcopy(OUTPUTS)
