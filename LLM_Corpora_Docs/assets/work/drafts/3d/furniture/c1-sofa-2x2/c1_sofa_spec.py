"""Deterministic contract for the unapproved C1 2x2 sofa anchor gate."""

from __future__ import annotations

import math
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[4]
LOOKDEV_DIR = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
REVIEW_DIR = ASSETS_ROOT / "work" / "review" / "3d" / "furniture" / "c1-sofa-2x2"
PROMPT_DIR = ASSETS_ROOT / "work" / "prompts" / "3d" / "furniture" / "c1-sofa-2x2"
VALIDATION_DIR = ASSETS_ROOT / "work" / "validation" / "3d" / "furniture" / "c1-sofa-2x2"

REVISION = "c1-r01"
PROPOSED_CATALOG_ID = "furniture/sofa-2x2-c1"
STATUS = "visual-review-candidate-unapproved"

CAMERA = {
    "id": "common-camera-r1",
    "direction": [-1.0, -1.0, 0.816496580927726],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "pixel_basis_1x": [[32, -16], [-32, -16]],
    "render_pixels_4x": [1024, 820],
    "render_pixels_1x": [256, 205],
    "tile_pixels_1x": [64, 32],
    "character_reference_height_1x": 80,
}

FOOTPRINT = {
    "o000": [2, 2],
    "o090": [2, 2],
    "pivot_bu": [1.0, 1.0, 0.0],
    "bounds_xy_bu": [[0.10, 0.18], [1.90, 1.82]],
    "rigid_transform_formula": ["y", "2-x", "z"],
    "o090_rotation_degrees": -90.0,
    "manual_screen_offset": [0.0, 0.0],
}

BEVEL = {
    "tier": "B3",
    "width_bu": 0.042,
    "approved_range_bu": [0.040, 0.060],
    "segments": 4,
}

# Fabric remains an explicit proxy for this visual gate because R2 has no final
# production fabric preset. The concrete-resin preset is reused read-only for
# its value/roughness hierarchy, not promoted as fabric authority.
MATERIAL_CANDIDATES = {
    "A": {
        "label": "steel-blue shell / pale fabric proxy",
        "recommendation": "recommended",
        "shell": "molded_plastic_steel_blue",
        "cushion": "concrete_resin",
        "frame": "anodized_aluminum",
        "underbody": "powder_coated_steel",
    },
    "B": {
        "label": "graphite shell / pale fabric proxy",
        "recommendation": "alternate",
        "shell": "molded_plastic_graphite",
        "cushion": "concrete_resin",
        "frame": "anodized_aluminum",
        "underbody": "powder_coated_steel",
    },
}

COMPONENTS = [
    {"name": "Underbody", "role": "underbody", "center": [1.00, 1.00, 0.09], "size": [1.80, 1.30, 0.18], "material_role": "underbody", "bevel": "B2"},
    {"name": "Shell_Base", "role": "shell-base", "center": [1.00, 0.99, 0.34], "size": [1.76, 1.54, 0.38], "material_role": "shell", "bevel": "B3"},
    {"name": "Arm_Left", "role": "arm-left", "center": [0.21, 0.94, 0.76], "size": [0.22, 1.34, 0.78], "material_role": "shell", "bevel": "B3"},
    {"name": "Arm_Right", "role": "arm-right", "center": [1.79, 0.94, 0.76], "size": [0.22, 1.34, 0.78], "material_role": "shell", "bevel": "B3"},
    {"name": "Back_Shell", "role": "back-shell", "center": [1.00, 1.69, 1.01], "size": [1.76, 0.22, 1.10], "material_role": "shell", "bevel": "B3"},
    {"name": "Seat_Cushion_Left", "role": "seat-cushion-left", "center": [0.61, 0.81, 0.62], "size": [0.68, 0.94, 0.22], "material_role": "cushion", "bevel": "B3"},
    {"name": "Seat_Cushion_Right", "role": "seat-cushion-right", "center": [1.39, 0.81, 0.62], "size": [0.68, 0.94, 0.22], "material_role": "cushion", "bevel": "B3"},
    {"name": "Back_Cushion_Left", "role": "back-cushion-left", "center": [0.61, 1.50, 1.05], "size": [0.68, 0.24, 0.70], "material_role": "cushion", "bevel": "B3"},
    {"name": "Back_Cushion_Right", "role": "back-cushion-right", "center": [1.39, 1.50, 1.05], "size": [0.68, 0.24, 0.70], "material_role": "cushion", "bevel": "B3"},
    {"name": "Plinth_Front", "role": "metal-plinth-front", "center": [1.00, 0.23, 0.06], "size": [1.52, 0.10, 0.12], "material_role": "frame", "bevel": "B2"},
    {"name": "Plinth_Back", "role": "metal-plinth-back", "center": [1.00, 1.77, 0.06], "size": [1.52, 0.10, 0.12], "material_role": "frame", "bevel": "B2"},
]

GREYBOX_MATERIALS = {
    "shell": "Greybox_Shell",
    "cushion": "Greybox_Cushion",
    "frame": "Greybox_Frame",
    "underbody": "Greybox_Underbody",
}

SHADOW_S2 = {
    "pass": "engine-separate-before-world-body",
    "body_png_contains_shadow": False,
    "ring_count": 8,
    "color": "#0B1722",
    "blend": "NORMAL/source-over",
    "alpha": 0.20,
    "center_offset_1x": [1.0, 2.0],
    "radius_1x": [50.0, 18.0],
    "soft_radius_1x": 4.0,
}

OUTPUTS = {
    "blend": HERE / "sofa_c1-r01_candidates.blend",
    "metadata": HERE / "sofa_c1-r01.metadata.json",
    "manifest": HERE / "sofa_c1-r01.scene-manifest.json",
    "validation": VALIDATION_DIR / "sofa_c1-r01.validation.json",
    "provenance": VALIDATION_DIR / "sofa_c1-r01.provenance.sha256.json",
    "greybox_sheet": REVIEW_DIR / "sofa_c1-r01_greybox-structure-gate.png",
    "visual_gate": REVIEW_DIR / "sofa_c1-r01_A-B-visual-gate.png",
    "technical_sheet": REVIEW_DIR / "sofa_c1-r01_A-recommended_origin-depth-footprint-shadow.png",
}

NOT_APPROVED = [
    "stable-catalog-id",
    "catalog-promotion",
    "runtime-registration-or-packaging",
    "production-material-authority",
    "seat-count-or-character-seating-rules",
    "final-origin-depth-shadow-values",
    "mass-production",
]
