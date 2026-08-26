"""Pure, deterministic contract for the C0 research-seat runtime candidate.

This module deliberately has no Blender dependency.  It is the executable
boundary shared by scene generation, PNG packaging, review-sheet generation,
and validation.
"""

from __future__ import annotations

from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
ASSETS_ROOT: Final = HERE.parents[3]
PILOT_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "research-seat-pilot"
LOOKDEV_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "3d" / "common-lookdev-anchor"
APPROVED_DIR: Final = ASSETS_ROOT / "work" / "approved" / "3d"
PACKAGE_DIR: Final = ASSETS_ROOT / "work" / "drafts" / "runtime" / "furniture" / "research-seat" / "c0-r02t01"
REVIEW_DIR: Final = ASSETS_ROOT / "work" / "review" / "runtime" / "furniture" / "research-seat" / "c0-r02t01"

CANDIDATE: Final = {
    "stable_asset_id": "furniture/research-seat",
    "candidate_key": "furniture/research-seat.c0-r02t01-r2",
    "revision": "c0-r02t01",
    "lookdev_revision": "R2",
    "status": "scoped-visual-approved-package-acceptance-pending",
}

VISUAL_APPROVAL: Final = {
    "path": APPROVED_DIR / "research-seat-runtime-candidate" / "research-seat_c0-r02t01.scoped-visual-approval.yaml",
    "sha256": "F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65",
    "kind": "scoped-C0-runtime-candidate-visual-approval",
    "status": "approved",
    "package_contract_accepted": False,
    "production_authority": False,
}

AUTHORITY: Final = {
    "gate_4b_source_0": PILOT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend",
    "gate_4b_source_0_sha256": "66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE",
    "gate_4b_validation": PILOT_DIR / "research-seat-pilot_chair_0deg-90deg_rigid-validation_r02.json",
    "gate_4c_validation": PILOT_DIR / "research-seat-pilot_mannequin_0deg-90deg_contact-validation_r01t01.json",
    "lookdev_blend": LOOKDEV_DIR / "common-lookdev-anchor_r02.blend",
    "lookdev_blend_sha256": "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
    "lookdev_data": LOOKDEV_DIR / "common_lookdev_r2_data.py",
    "lookdev_data_sha256": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
    "lookdev_approval": APPROVED_DIR / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
    "gate_4b_approval": APPROVED_DIR / "research-seat-pilot" / "research-seat-pilot_chair_0deg-90deg_rigid-pair_r02.approval.yaml",
    "gate_4c_approval": APPROVED_DIR / "research-seat-pilot" / "research-seat-pilot_mannequin-seated-contact_r01t01.approval.yaml",
    "c0_placement_approval": APPROVED_DIR / "c0-research-seat-2x2" / "c0-research-seat_2x2-placement_r01.approval.yaml",
    "c0_placement_approval_sha256": "C77D1CFCB45D6D6497E38D50B1DFA2C1B78CBCC04F5FBA9F5FFFE20667E5BA55",
    "c0_placement_source_0": ASSETS_ROOT / "work" / "drafts" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2_0deg-greybox_r01.blend",
    "c0_placement_source_0_sha256": "F4AB1B744C68278AEB6FD3CF70C960EC9EE2E2C20899BCC16D84950DF2033B6B",
    "c0_placement_validation": ASSETS_ROOT / "work" / "drafts" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2_rigid-layout-validation_r01.json",
    "c0_placement_validation_sha256": "380A3989F0F184638E1B1A3F6792028429D25D6D4692BEAB65D8178B2A59918D",
}

PLACEMENT_AUTHORITY: Final = {
    "logical_footprint": [2, 2],
    "chair_rearward_shift_bu": 0.614,
    "chair_center_o000": [0.960, 0.896],
    "chair_center_o090": [0.896, 1.040],
    "pivot": [1.0, 1.0, 0.0],
    "model_plan_bounds_world": {"minimum": [0.0, 0.0], "maximum": [2.0, 2.0]},
    "derivation": "source coordinate normalization +[0,1,0], then chair rearward -0.614 on source Y",
}

RIGID_TRANSFORM: Final = {
    "formula": "x'=y; y'=2-x; z'=z",
    "matrix_row_major": [
        [0.0, 1.0, 0.0, 0.0],
        [-1.0, 0.0, 0.0, 2.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ],
    "manual_screen_offset_pixels": [0, 0],
}

ORIENTATIONS: Final = {
    "o000": {
        "degrees": 0,
        "logical_footprint": [2, 2],
        "placement_origin_world": [1.5, 1.5, 0.0],
        "ground_plane_world": {"normal": [0.0, 0.0, 1.0], "offset": 0.0},
    },
    "o090": {
        "degrees": 90,
        "logical_footprint": [2, 2],
        "placement_origin_world": [1.5, 1.5, 0.0],
        "ground_plane_world": {"normal": [0.0, 0.0, 1.0], "offset": 0.0},
    },
}

COMMON_CROP: Final = {
    "master_pixels": [1024, 820],
    "outputs": {"2x": [512, 410], "1x": [256, 205]},
    "master_scale": 4,
    "downsample": "premultiplied-alpha-box",
    "direction_specific_crop_scale_or_offset": False,
}

ASSET_AXIS_MAPPING: Final = {
    "source_basis": [[32, -16], [-32, -16]],
    "runtime_basis": [[32, 16], [-32, 16]],
    "matrix": [[1, 0], [0, -1]],
    "source_world_to_runtime_grid": {
        "formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
        "matrix": [[0, -1], [-1, 0]],
        "translation": [1.5, 1.5],
        "derived_from_logical_footprint": [2, 2],
    },
    "source_coordinate_convention": "screen-y-up-about-projected-placement-origin",
    "png_coordinate_convention": "x-right-y-down-top-left",
    "runtime_coordinate_convention": "screen-x-right-y-down",
    "changes_global_projection": False,
}

ALPHA_POLICY: Final = {
    "visible_threshold": 1,
    "opaque_threshold": 128,
    "opaque_bounds": "inclusive-bounds-of-alpha-at-or-above-opaque-threshold",
    "hit_polygon": "monotonic-chain-convex-hull-of-opaque-pixel-centers",
    "transparent_rgb": [0, 0, 0],
}

SHADOW_DERIVATION: Final = {
    "render_layer": "engine-separate",
    "body_png_contains_baked_shadow": False,
    "alpha": 0.19,
    "alpha_source": "midpoint-of-approved-R2-range-[0.16,0.22]",
    "offset_pixels_1x": [1, 2],
    "offset_source": "approved-R2-ground-contact-offset",
    "soft_radius_pixels_1x": 3,
    "soft_radius_source": "midpoint-of-approved-R2-range-[2,4]",
    "ellipse_source": "opaque-alpha-mask-lower-quartile-horizontal-span-and-lowest-opaque-row",
}

MATERIAL_ASSIGNMENTS: Final = {
    "concrete": {"match": ("tabletop", "drawer"), "preset": "concrete_resin", "bevel": "B2"},
    "aluminum": {"match": ("mount", "fork", "wheel"), "preset": "anodized_aluminum", "bevel": "B1"},
    "steel_blue": {"match": ("steelblueinset",), "preset": "molded_plastic_steel_blue", "bevel": "B3"},
    "graphite": {"match": ("outershell", "_pad"), "preset": "molded_plastic_graphite", "bevel": "B3"},
    "steel": {"match": (), "preset": "powder_coated_steel", "bevel": "B2"},
}

CAMERA_CONTRACT: Final = {
    "camera_id": "common-camera-r1",
    "projection": "orthographic-isometric-2to1",
    "orthographic_scale": 5.656854249492381,
    "target": [1.0, 1.0, 0.60],
    "tile_pixels_1x": [64, 32],
    "character_reference_height_pixels_1x": 80,
}

OUTPUTS: Final = {
    "blend_o000": HERE / "research-seat_c0-runtime-candidate_o000_r02t01.blend",
    "blend_o090": HERE / "research-seat_c0-runtime-candidate_o090_r02t01.blend",
    "master_o000": PACKAGE_DIR / "furniture_research-seat_o000_c0-r02t01_master-4x.png",
    "master_o090": PACKAGE_DIR / "furniture_research-seat_o090_c0-r02t01_master-4x.png",
    "png_2x_o000": PACKAGE_DIR / "furniture_research-seat_o000_c0-r02t01_2x.png",
    "png_2x_o090": PACKAGE_DIR / "furniture_research-seat_o090_c0-r02t01_2x.png",
    "png_1x_o000": PACKAGE_DIR / "furniture_research-seat_o000_c0-r02t01_1x.png",
    "png_1x_o090": PACKAGE_DIR / "furniture_research-seat_o090_c0-r02t01_1x.png",
    "scene_manifest": HERE / "research-seat_c0-runtime-candidate_scene-manifest_r02t01.json",
    "package_manifest": PACKAGE_DIR / "manifest.json",
    "metadata_o000": PACKAGE_DIR / "furniture_research-seat_o000_c0-r02t01.metadata.json",
    "metadata_o090": PACKAGE_DIR / "furniture_research-seat_o090_c0-r02t01.metadata.json",
    "validation": PACKAGE_DIR / "validation.json",
    "review_structure": REVIEW_DIR / "research-seat_c0-r02t01_structure-4x.png",
    "review_1x": REVIEW_DIR / "research-seat_c0-r02t01_actual-1x.png",
    "review_overlay": REVIEW_DIR / "research-seat_c0-r02t01_origin-depth-footprint-shadow-overlay.png",
    "review_comparison": REVIEW_DIR / "research-seat_c0-r02t01_o000-o090-comparison.png",
}


def runtime_origin_source_world(footprint: list[int]) -> tuple[float, float, float]:
    """Map runtime tile (0,0) center to the source model's far tile center.

    The Blender raster uses source +X/+Y toward screen-up while Phaser uses
    runtime +X/+Y toward screen-down.  Swapping and reversing the two planar
    axes keeps the unchanged raster aligned with the runtime footprint.
    """

    width, height = footprint
    return (height - 0.5, width - 0.5, 0.0)


def transform_point(point: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = point
    return (round(y, 9), round(2.0 - x, 9), round(z, 9))


def material_assignment_for(object_name: str) -> tuple[str, str]:
    name = object_name.lower()
    for assignment in MATERIAL_ASSIGNMENTS.values():
        if assignment["match"] and any(token in name for token in assignment["match"]):
            return assignment["preset"], assignment["bevel"]
    fallback = MATERIAL_ASSIGNMENTS["steel"]
    return fallback["preset"], fallback["bevel"]
