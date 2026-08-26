"""Deterministic R1 data for the common miniature lookdev anchor.

This module is intentionally free of Blender imports so its production values can
be unit-tested before a scene is built.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[3]
REVIEW_DIR = ASSETS_ROOT / "work" / "review" / "3d" / "common-lookdev-anchor"
PILOT_DIR = ASSETS_ROOT / "work" / "drafts" / "3d" / "research-seat-pilot"


def srgb_hex_to_linear_rgba(value: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    """Convert an #RRGGBB review chip into Blender scene-linear RGBA."""

    channels = [int(value[index : index + 2], 16) / 255.0 for index in (1, 3, 5)]

    def convert(channel: float) -> float:
        if channel <= 0.04045:
            return channel / 12.92
        return ((channel + 0.055) / 1.055) ** 2.4

    return tuple(convert(channel) for channel in channels) + (alpha,)


AUTHORITY_INPUTS: dict[str, dict[str, Any]] = {
    "gate_4b": {
        "role": "geometry-direction-placement-control",
        "status": "approved-r02-read-only",
        "source": str(PILOT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"),
        "source_sha256": "66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE",
        "approval": str(
            ASSETS_ROOT
            / "work"
            / "approved"
            / "3d"
            / "research-seat-pilot"
            / "research-seat-pilot_chair_0deg-90deg_rigid-pair_r02.approval.yaml"
        ),
    },
    "gate_4c": {
        "role": "start-gate-evidence-only-no-production-character-material",
        "status": "approved-r01t01-16-of-16",
        "approval": str(
            ASSETS_ROOT
            / "work"
            / "approved"
            / "3d"
            / "research-seat-pilot"
            / "research-seat-pilot_mannequin-seated-contact_r01t01.approval.yaml"
        ),
        "validation_sha256": "4942695734856996D8A53689044D0D49888EE306B675E1EF83C9F628DE910BBC",
    },
    "main_visual": {
        "role": "mood-and-palette-only",
        "status": "approved-r01",
        "source": str(ASSETS_ROOT / "references" / "main_visual_concept.png"),
    },
    "material_detail_0deg": {
        "role": "research-seat-specific-visual-regression-reference",
        "status": "approved-r01-not-common-production-authority",
        "source": str(
            ASSETS_ROOT
            / "work"
            / "approved"
            / "reference"
            / "research-seat-angular-l-desk_0deg_material-detail_r01.png"
        ),
    },
    "material_detail_90deg": {
        "role": "research-seat-specific-visual-regression-reference",
        "status": "approved-r01-not-common-production-authority",
        "source": str(
            ASSETS_ROOT
            / "work"
            / "approved"
            / "reference"
            / "research-seat-angular-l-desk_90deg_material-detail_r01.png"
        ),
    },
    "projection_visual_style": {
        "role": "history-draft-only",
        "status": "draft-r01-not-geometry-authority",
        "source": str(ASSETS_ROOT / "work" / "drafts" / "reference" / "projection-anchor_r01.png"),
    },
}


CAMERA: dict[str, Any] = {
    "id": "common-camera-r1",
    "type": "orthographic-isometric-2to1",
    "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
    "azimuth_degrees_from_camera_to_target": 45.0,
    "elevation_degrees": 30.0,
    "tile_pixels_1x": [64, 32],
    "character_reference_height_pixels_1x": 80,
    "column_vector_pixels_1x": [32, -16],
    "row_vector_pixels_1x": [-32, -16],
    "render_pixels_1x": [256, 205],
    "work_scale": 4,
    "render_pixels_work": [1024, 820],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "target": [1.0, 0.5, 0.60],
    "matrix_authority": "gate-4b-fixed-camera-read-only-control",
}


BASELINE_GREYBOX_RIG: dict[str, Any] = {
    "id": "greybox-rig-baseline",
    "source_status": "read-only-unapproved-lighting-baseline",
    "source_script": str(PILOT_DIR / "build_research_seat_pilot_0deg.py"),
    "world_color_linear": [0.04, 0.05, 0.07],
    "lights": {
        "key": {
            "name": "Key_Area",
            "location": [-3.5, -4.0, 7.0],
            "energy": 850.0,
            "size": 4.0,
            "shape": "DISK",
            "color_srgb": "#FFFFFF",
        },
        "fill": {
            "name": "Fill_Area",
            "location": [5.0, -1.0, 4.0],
            "energy": 450.0,
            "size": 3.0,
            "shape": "DISK",
            "color_srgb": "#FFFFFF",
        },
        "rim": {
            "name": "Rim_Area",
            "location": [2.0, 5.0, 5.0],
            "energy": 600.0,
            "size": 3.0,
            "shape": "DISK",
            "color_srgb": "#FFFFFF",
        },
    },
}


COMMON_RIG_R1: dict[str, Any] = {
    "id": "common-rig-r1",
    "status": "review-candidate-not-approved",
    "primary_direction": "screen-upper-left-to-lower-right",
    "root_policy": "translate-to-footprint-center-only-no-rotation-or-scale",
    "world_color_srgb": "#101621",
    "world_strength": 0.18,
    "lights": {
        "key": {
            "name": "Common_Key_Area",
            "location": [-3.5, -4.0, 7.0],
            "energy": 850.0,
            "size": 4.0,
            "shape": "DISK",
            "color_srgb": "#EAF2FF",
        },
        "fill": {
            "name": "Common_Fill_Area",
            "location": [5.0, -1.0, 4.0],
            "energy": 360.0,
            "size": 3.0,
            "shape": "DISK",
            "color_srgb": "#D4DFED",
        },
        "rim": {
            "name": "Common_Rim_Area",
            "location": [2.0, 5.0, 5.0],
            "energy": 500.0,
            "size": 3.0,
            "shape": "DISK",
            "color_srgb": "#BDD7FF",
        },
    },
}


COLOR_MANAGEMENT: dict[str, Any] = {
    "view_transform": "AgX",
    "look": "Medium High Contrast",
    "blender_look": "AgX - Medium High Contrast",
    "display_device": "sRGB",
    "view_settings": "sRGB",
    "exposure": 0.0,
    "gamma": 1.0,
    "sequencer_colorspace": "sRGB",
    "output_color_depth": "8",
}


SHADOW_POLICY: dict[str, Any] = {
    "self_ao": {
        "enabled": True,
        "method": "material-ambient-occlusion-node-on-opaque-presets",
        "distance_bu": 0.12,
        "strength": 0.12,
        "target_luminance_drop_percent": [6, 12],
        "maximum_luminance_drop_percent": 15,
    },
    "body_png": {
        "color_mode": "RGBA",
        "film_transparent": True,
        "baked_floor_shadow": False,
        "floor_geometry_in_render": False,
    },
    "ground_contact": {
        "render_layer": "engine-separate",
        "alpha_range": [0.16, 0.22],
        "offset_pixels_1x": [1, 2],
        "soft_radius_pixels_1x": [2, 4],
        "included_in_r1_body_render": False,
    },
}


BEVEL_TIERS: dict[str, dict[str, Any]] = {
    "B1": {
        "range_bu": [0.008, 0.012],
        "default_bu": 0.010,
        "segments": 2,
        "shape_groups": ["panel-lip", "equipment-rail", "small-fastener", "indicator-frame"],
        "maximum_fraction_of_local_thickness": 0.25,
    },
    "B2": {
        "range_bu": [0.018, 0.028],
        "default_bu": 0.022,
        "segments": 3,
        "shape_groups": ["metal-frame", "cabinet", "tabletop", "facility-panel", "glass-frame"],
        "maximum_fraction_of_local_thickness": 0.25,
    },
    "B3": {
        "range_bu": [0.040, 0.060],
        "default_bu": 0.050,
        "segments": 4,
        "shape_groups": ["sofa-shell", "seat-cushion", "molded-plastic-shell", "large-friendly-corner"],
        "maximum_fraction_of_local_thickness": 0.25,
    },
}


MATERIAL_PRESETS: dict[str, dict[str, Any]] = {
    "powder_coated_steel": {
        "label": "Powder-coated steel",
        "base_color_srgb": "#252D36",
        "metallic": 0.0,
        "roughness": 0.58,
        "ior": 1.50,
        "transmission_weight": 0.0,
        "anisotropic": 0.0,
        "self_ao": True,
        "default_bevel_tier": "B2",
    },
    "molded_plastic_graphite": {
        "label": "Molded plastic — graphite",
        "base_color_srgb": "#303B47",
        "metallic": 0.0,
        "roughness": 0.42,
        "ior": 1.46,
        "transmission_weight": 0.0,
        "anisotropic": 0.0,
        "self_ao": True,
        "default_bevel_tier": "B3",
    },
    "molded_plastic_steel_blue": {
        "label": "Molded plastic — steel blue",
        "base_color_srgb": "#4B6277",
        "metallic": 0.0,
        "roughness": 0.42,
        "ior": 1.46,
        "transmission_weight": 0.0,
        "anisotropic": 0.0,
        "self_ao": True,
        "default_bevel_tier": "B3",
    },
    "anodized_aluminum": {
        "label": "Anodized aluminum",
        "base_color_srgb": "#73818C",
        "metallic": 1.0,
        "roughness": 0.36,
        "ior": 1.50,
        "transmission_weight": 0.0,
        "anisotropic": 0.12,
        "self_ao": True,
        "default_bevel_tier": "B1",
    },
    "concrete_resin": {
        "label": "Concrete resin",
        "base_color_srgb": "#AEB4B9",
        "metallic": 0.0,
        "roughness": 0.78,
        "ior": 1.47,
        "transmission_weight": 0.0,
        "anisotropic": 0.0,
        "low_frequency_value_variation_percent": 4,
        "self_ao": True,
        "default_bevel_tier": "B2",
    },
    "frosted_glass": {
        "label": "Frosted glass",
        "base_color_srgb": "#B9CDD5",
        "metallic": 0.0,
        "roughness": 0.50,
        "ior": 1.45,
        "transmission_weight": 0.45,
        "anisotropic": 0.0,
        "minimum_thickness_bu": 0.025,
        "maximum_thickness_bu": 0.040,
        "self_ao": False,
        "alpha_review": "mandatory-light-and-dark-checkerboard-comparison",
        "default_bevel_tier": "B2",
    },
}


COUPONS: dict[str, dict[str, Any]] = {
    "research-seat-control": {
        "label": "READ-ONLY 4B RESEARCH-SEAT CONTROL",
        "camera": "common-camera-r1",
        "rig": "common-rig-r1",
        "materials": [
            "powder_coated_steel",
            "molded_plastic_graphite",
            "molded_plastic_steel_blue",
            "anodized_aluminum",
            "concrete_resin",
        ],
        "bevel_tiers": ["B1", "B2", "B3"],
        "non_production_coupon": False,
        "stable_asset_id": False,
        "orientation_pair": [0, 90],
        "role": "geometry-and-camera-regression-control-not-material-approval",
    },
    "sofa-coupon": {
        "label": "SOFA COUPON · B2 FRAME / B3 SHELL+CUSHION",
        "camera": "common-camera-r1",
        "rig": "common-rig-r1",
        "materials": ["powder_coated_steel", "molded_plastic_steel_blue", "concrete_resin"],
        "bevel_tiers": ["B2", "B3"],
        "non_production_coupon": True,
        "stable_asset_id": False,
        "orientation_pair": [0, 90],
        "role": "broad-highlight-large-radius-and-cushion-seam-stress",
    },
    "small-equipment-coupon": {
        "label": "SMALL EQUIPMENT COUPON · B1 DETAILS / B2 BODY",
        "camera": "common-camera-r1",
        "rig": "common-rig-r1",
        "materials": [
            "powder_coated_steel",
            "molded_plastic_graphite",
            "molded_plastic_steel_blue",
            "anodized_aluminum",
        ],
        "bevel_tiers": ["B1", "B2"],
        "non_production_coupon": True,
        "stable_asset_id": False,
        "orientation_pair": [0, 90],
        "role": "compact-material-boundary-panel-line-and-two-pixel-indicator-stress",
    },
    "server-rack-coupon": {
        "label": "SERVER RACK COUPON · B1 RAILS / B2 FRAME+GLASS",
        "camera": "common-camera-r1",
        "rig": "common-rig-r1",
        "materials": [
            "powder_coated_steel",
            "molded_plastic_graphite",
            "anodized_aluminum",
            "frosted_glass",
        ],
        "bevel_tiers": ["B1", "B2"],
        "non_production_coupon": True,
        "stable_asset_id": False,
        "orientation_pair": [0, 90],
        "role": "dark-mass-repeated-panel-led-and-frosted-door-stress",
    },
    "facility-wall-window-coupon": {
        "label": "FACILITY WALL/WINDOW · B1 TRIM / B2 PANEL+FRAME",
        "camera": "common-camera-r1",
        "rig": "common-rig-r1",
        "materials": ["powder_coated_steel", "anodized_aluminum", "concrete_resin", "frosted_glass"],
        "bevel_tiers": ["B1", "B2"],
        "non_production_coupon": True,
        "stable_asset_id": False,
        "orientation_pair": [0, 90],
        "role": "repeat-seam-frame-thickness-and-transparent-window-stress",
    },
}


READABILITY_1X: dict[str, Any] = {
    "source_scale": 4,
    "review_scale": 1,
    "downsample_filter": "premultiplied-alpha-4x4-box",
    "major_seam_width_pixels": [1, 2],
    "parallel_seam_spacing_pixels": 3,
    "indicator_minimum_pixels": [2, 2],
    "glass_outline_minimum_pixels": 1,
    "required_backgrounds": ["dark", "light-checkerboard"],
    "manual_checks": [
        "material-family-separation",
        "edge-highlight-continuity",
        "assembly-seam-and-panel-readability",
        "frosted-glass-translucency-and-frame-survival",
        "no-over-realism",
        "no-toy-like-simplification",
    ],
}


REVISION_POLICY: dict[str, Any] = {
    "current": "R1",
    "automatic_next_revision": None,
    "maximum_global_revisions": 2,
    "maximum_targeted_revisions": 1,
    "next_gate": "explicit-user-review-before-R2-or-T1",
}


OUTPUTS: dict[str, Path] = {
    "blend": HERE / "common-lookdev-anchor_r01.blend",
    "validation": HERE / "common-lookdev-anchor_r01.validation.json",
    "scene_inspection": HERE / "common-lookdev-anchor_r01.scene-inspection.json",
    "metadata": HERE / "common-lookdev-anchor_r01.metadata.yaml",
    "comparison_sheet": REVIEW_DIR / "common-lookdev-anchor_r01-comparison.png",
    "readability_sheet": REVIEW_DIR / "common-lookdev-anchor_r01-readability-1x.png",
}
