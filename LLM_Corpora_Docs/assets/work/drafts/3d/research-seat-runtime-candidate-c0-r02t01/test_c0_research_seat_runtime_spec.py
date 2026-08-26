from __future__ import annotations

import unittest

import numpy as np

from c0_research_seat_runtime_spec import (
    ALPHA_POLICY,
    ASSET_AXIS_MAPPING,
    CANDIDATE,
    COMMON_CROP,
    MATERIAL_ASSIGNMENTS,
    ORIENTATIONS,
    PLACEMENT_AUTHORITY,
    RIGID_TRANSFORM,
    VISUAL_APPROVAL,
    material_assignment_for,
    runtime_origin_source_world,
    transform_point,
)
from package_c0_research_seat_runtime_candidate import (
    alpha_geometry,
    derive_contact_shadow,
    premultiplied_downsample,
    runtime_footprint_polygon,
)


class C0ResearchSeatRuntimeSpecTests(unittest.TestCase):
    def test_uses_existing_stable_asset_id_and_revisioned_candidate_key(self) -> None:
        self.assertEqual(CANDIDATE["stable_asset_id"], "furniture/research-seat")
        self.assertEqual(CANDIDATE["candidate_key"], "furniture/research-seat.c0-r02t01-r2")
        self.assertEqual(CANDIDATE["status"], "scoped-visual-approved-package-acceptance-pending")
        self.assertEqual(VISUAL_APPROVAL["kind"], "scoped-C0-runtime-candidate-visual-approval")
        self.assertEqual(VISUAL_APPROVAL["sha256"], "F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65")

    def test_fixed_pair_uses_one_shared_rigid_transform(self) -> None:
        self.assertEqual(RIGID_TRANSFORM["formula"], "x'=y; y'=2-x; z'=z")
        self.assertEqual(transform_point((0.96, 0.51, 0.0)), (0.51, 1.04, 0.0))
        self.assertEqual(ORIENTATIONS["o000"]["logical_footprint"], [2, 2])
        self.assertEqual(ORIENTATIONS["o090"]["logical_footprint"], [2, 2])
        self.assertEqual(PLACEMENT_AUTHORITY["chair_rearward_shift_bu"], 0.614)
        self.assertEqual(transform_point((0.960, 0.896, 0.0)), (0.896, 1.04, 0.0))

    def test_common_crop_and_downsample_contract_are_direction_independent(self) -> None:
        self.assertEqual(COMMON_CROP["master_pixels"], [1024, 820])
        self.assertEqual(COMMON_CROP["outputs"], {"2x": [512, 410], "1x": [256, 205]})
        self.assertEqual(COMMON_CROP["downsample"], "premultiplied-alpha-box")
        self.assertFalse(COMMON_CROP["direction_specific_crop_scale_or_offset"])

    def test_axis_mapping_is_asset_local_y_flip(self) -> None:
        self.assertEqual(ASSET_AXIS_MAPPING["source_basis"], [[32, -16], [-32, -16]])
        self.assertEqual(ASSET_AXIS_MAPPING["runtime_basis"], [[32, 16], [-32, 16]])
        self.assertEqual(ASSET_AXIS_MAPPING["matrix"], [[1, 0], [0, -1]])
        self.assertFalse(ASSET_AXIS_MAPPING["changes_global_projection"])

    def test_r2_research_seat_coupon_mapping_is_reused_exactly(self) -> None:
        self.assertEqual(material_assignment_for("Tabletop_L_Short_Return_Convex_Front"), ("concrete_resin", "B2"))
        self.assertEqual(material_assignment_for("D1_Independent_Drawer"), ("concrete_resin", "B2"))
        self.assertEqual(material_assignment_for("Chair_Caster_1_Wheel"), ("anodized_aluminum", "B1"))
        self.assertEqual(material_assignment_for("Chair_Seat_SteelBlueInset"), ("molded_plastic_steel_blue", "B3"))
        self.assertEqual(material_assignment_for("Chair_Backrest_OuterShell"), ("molded_plastic_graphite", "B3"))
        self.assertEqual(material_assignment_for("Chair_CenterColumn"), ("powder_coated_steel", "B2"))
        self.assertEqual(set(MATERIAL_ASSIGNMENTS), {"concrete", "aluminum", "steel_blue", "graphite", "steel"})

    def test_image_measurements_publish_their_threshold(self) -> None:
        self.assertEqual(ALPHA_POLICY["opaque_threshold"], 128)
        self.assertEqual(ALPHA_POLICY["visible_threshold"], 1)
        self.assertEqual(ALPHA_POLICY["hit_polygon"], "monotonic-chain-convex-hull-of-opaque-pixel-centers")

    def test_premultiplied_downsample_preserves_edge_color_without_zero_alpha_rgb(self) -> None:
        source = np.zeros((2, 2, 4), dtype=np.uint8)
        source[0, 0] = [200, 100, 50, 255]
        result = premultiplied_downsample(source, factor=2)
        self.assertEqual(result.shape, (1, 1, 4))
        self.assertEqual(result[0, 0].tolist(), [200, 100, 50, 64])
        faint = np.zeros((2, 2, 4), dtype=np.uint8)
        faint[0, 0] = [255, 0, 0, 1]
        self.assertEqual(premultiplied_downsample(faint, factor=2)[0, 0].tolist(), [0, 0, 0, 0])

    def test_alpha_geometry_uses_published_threshold_and_convex_hull(self) -> None:
        rgba = np.zeros((5, 6, 4), dtype=np.uint8)
        rgba[1:4, 2:5, 3] = 255
        geometry = alpha_geometry(rgba)
        self.assertEqual(geometry["opaque_bounds"], {"x": 2, "y": 1, "width": 3, "height": 3})
        self.assertEqual(geometry["hit_polygon_pixels"], [[2.5, 1.5], [4.5, 1.5], [4.5, 3.5], [2.5, 3.5]])

    def test_shadow_is_derived_from_lower_opaque_quartile_and_r2_policy(self) -> None:
        rgba = np.zeros((8, 10, 4), dtype=np.uint8)
        rgba[2:7, 1:9, 3] = 255
        shadow = derive_contact_shadow(rgba)
        self.assertEqual(shadow["center_pixels_1x"], [6.0, 8.0])
        self.assertEqual(shadow["radius_pixels_1x"], [4.0, 3])
        self.assertEqual(shadow["alpha"], 0.19)
        self.assertFalse(shadow["baked_into_body_png"])

    def test_runtime_footprint_overlay_uses_64x32_handoff_polygon(self) -> None:
        self.assertEqual(
            runtime_footprint_polygon([0.0, 0.0], [2, 2]),
            [[0.0, -16.0], [64.0, 16.0], [0.0, 48.0], [-64.0, 16.0]],
        )

    def test_runtime_origin_is_derived_from_the_far_tile_center_in_source_space(self) -> None:
        self.assertEqual(runtime_origin_source_world([2, 2]), (1.5, 1.5, 0.0))
        self.assertEqual(ORIENTATIONS["o000"]["placement_origin_world"], [1.5, 1.5, 0.0])
        self.assertEqual(ORIENTATIONS["o090"]["placement_origin_world"], [1.5, 1.5, 0.0])
        self.assertEqual(
            runtime_footprint_polygon([128.0, 110.0], [2, 2]),
            [[128.0, 94.0], [192.0, 126.0], [128.0, 158.0], [64.0, 126.0]],
        )


if __name__ == "__main__":
    unittest.main()
