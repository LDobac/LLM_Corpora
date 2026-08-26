"""Observable R1 requirements for the common miniature lookdev anchor."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_data import (  # noqa: E402
    AUTHORITY_INPUTS,
    BASELINE_GREYBOX_RIG,
    BEVEL_TIERS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    COUPONS,
    MATERIAL_PRESETS,
    READABILITY_1X,
    REVISION_POLICY,
    SHADOW_POLICY,
)


EXPECTED_MATERIALS = {
    "powder_coated_steel",
    "molded_plastic_graphite",
    "molded_plastic_steel_blue",
    "anodized_aluminum",
    "concrete_resin",
    "frosted_glass",
}


class CommonLookdevDataTests(unittest.TestCase):
    def test_defines_the_complete_r1_material_inventory(self) -> None:
        self.assertEqual(set(MATERIAL_PRESETS), EXPECTED_MATERIALS)
        self.assertEqual(MATERIAL_PRESETS["powder_coated_steel"]["metallic"], 0.0)
        self.assertEqual(MATERIAL_PRESETS["anodized_aluminum"]["metallic"], 1.0)
        self.assertGreater(MATERIAL_PRESETS["frosted_glass"]["transmission_weight"], 0.0)

    def test_material_values_stay_inside_the_approved_r1_candidate_ranges(self) -> None:
        expected_roughness = {
            "powder_coated_steel": (0.54, 0.62),
            "molded_plastic_graphite": (0.36, 0.48),
            "molded_plastic_steel_blue": (0.36, 0.48),
            "anodized_aluminum": (0.32, 0.42),
            "concrete_resin": (0.74, 0.82),
            "frosted_glass": (0.44, 0.56),
        }
        for material_id, (minimum, maximum) in expected_roughness.items():
            with self.subTest(material_id=material_id):
                self.assertGreaterEqual(MATERIAL_PRESETS[material_id]["roughness"], minimum)
                self.assertLessEqual(MATERIAL_PRESETS[material_id]["roughness"], maximum)
        self.assertGreaterEqual(MATERIAL_PRESETS["frosted_glass"]["transmission_weight"], 0.35)
        self.assertLessEqual(MATERIAL_PRESETS["frosted_glass"]["transmission_weight"], 0.55)
        self.assertEqual(MATERIAL_PRESETS["frosted_glass"]["ior"], 1.45)

    def test_bevel_tiers_are_data_and_match_the_r1_ranges(self) -> None:
        self.assertEqual(BEVEL_TIERS["B1"]["range_bu"], [0.008, 0.012])
        self.assertEqual(BEVEL_TIERS["B2"]["range_bu"], [0.018, 0.028])
        self.assertEqual(BEVEL_TIERS["B3"]["range_bu"], [0.040, 0.060])
        for tier in BEVEL_TIERS.values():
            self.assertLessEqual(tier["maximum_fraction_of_local_thickness"], 0.25)

    def test_camera_preserves_the_approved_projection_and_scale(self) -> None:
        self.assertEqual(CAMERA["type"], "orthographic-isometric-2to1")
        self.assertEqual(CAMERA["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA["character_reference_height_pixels_1x"], 80)
        self.assertEqual(CAMERA["column_vector_pixels_1x"], [32, -16])
        self.assertEqual(CAMERA["row_vector_pixels_1x"], [-32, -16])
        self.assertEqual(CAMERA["work_scale"], 4)
        self.assertEqual(CAMERA["render_pixels_1x"], [256, 205])

    def test_r1_rig_is_separate_from_but_directionally_compatible_with_the_baseline(self) -> None:
        self.assertEqual(BASELINE_GREYBOX_RIG["source_status"], "read-only-unapproved-lighting-baseline")
        self.assertEqual(set(BASELINE_GREYBOX_RIG["lights"]), set(COMMON_RIG_R1["lights"]))
        for light_id in BASELINE_GREYBOX_RIG["lights"]:
            self.assertEqual(
                BASELINE_GREYBOX_RIG["lights"][light_id]["location"],
                COMMON_RIG_R1["lights"][light_id]["location"],
            )
        self.assertNotEqual(BASELINE_GREYBOX_RIG["lights"], COMMON_RIG_R1["lights"])
        self.assertEqual(COMMON_RIG_R1["primary_direction"], "screen-upper-left-to-lower-right")

    def test_color_alpha_ao_and_shadow_boundaries_are_explicit(self) -> None:
        self.assertEqual(COLOR_MANAGEMENT["view_transform"], "AgX")
        self.assertEqual(COLOR_MANAGEMENT["look"], "Medium High Contrast")
        self.assertEqual(COLOR_MANAGEMENT["exposure"], 0.0)
        self.assertEqual(COLOR_MANAGEMENT["gamma"], 1.0)
        self.assertTrue(SHADOW_POLICY["self_ao"]["enabled"])
        self.assertFalse(SHADOW_POLICY["body_png"]["baked_floor_shadow"])
        self.assertEqual(SHADOW_POLICY["ground_contact"]["render_layer"], "engine-separate")
        self.assertEqual(SHADOW_POLICY["body_png"]["color_mode"], "RGBA")

    def test_every_coupon_uses_the_same_camera_rig_and_material_inventory(self) -> None:
        expected_coupon_ids = {
            "research-seat-control",
            "sofa-coupon",
            "small-equipment-coupon",
            "server-rack-coupon",
            "facility-wall-window-coupon",
        }
        self.assertEqual(set(COUPONS), expected_coupon_ids)
        used_materials: set[str] = set()
        for coupon_id, coupon in COUPONS.items():
            with self.subTest(coupon_id=coupon_id):
                self.assertEqual(coupon["camera"], "common-camera-r1")
                self.assertEqual(coupon["rig"], "common-rig-r1")
                self.assertTrue(set(coupon["bevel_tiers"]).issubset(BEVEL_TIERS))
                self.assertTrue(set(coupon["materials"]).issubset(MATERIAL_PRESETS))
                if coupon_id != "research-seat-control":
                    self.assertTrue(coupon["non_production_coupon"])
                    self.assertFalse(coupon["stable_asset_id"])
                used_materials.update(coupon["materials"])
        self.assertEqual(used_materials, EXPECTED_MATERIALS)

    def test_readability_rules_measure_the_actual_one_x_outputs(self) -> None:
        self.assertEqual(READABILITY_1X["major_seam_width_pixels"], [1, 2])
        self.assertGreaterEqual(READABILITY_1X["parallel_seam_spacing_pixels"], 3)
        self.assertEqual(READABILITY_1X["indicator_minimum_pixels"], [2, 2])
        self.assertGreaterEqual(READABILITY_1X["glass_outline_minimum_pixels"], 1)
        self.assertEqual(READABILITY_1X["source_scale"], 4)
        self.assertEqual(READABILITY_1X["review_scale"], 1)

    def test_authority_inputs_and_revision_stop_rule_are_recorded(self) -> None:
        self.assertEqual(AUTHORITY_INPUTS["gate_4b"]["role"], "geometry-direction-placement-control")
        self.assertEqual(AUTHORITY_INPUTS["gate_4c"]["status"], "approved-r01t01-16-of-16")
        self.assertEqual(AUTHORITY_INPUTS["projection_visual_style"]["role"], "history-draft-only")
        self.assertEqual(REVISION_POLICY["current"], "R1")
        self.assertEqual(REVISION_POLICY["automatic_next_revision"], None)
        self.assertEqual(REVISION_POLICY["maximum_global_revisions"], 2)
        self.assertEqual(REVISION_POLICY["maximum_targeted_revisions"], 1)


if __name__ == "__main__":
    unittest.main(argv=[__file__], verbosity=2)
