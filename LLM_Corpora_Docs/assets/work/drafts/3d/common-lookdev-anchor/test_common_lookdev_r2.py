"""Observable constraints for the limited Common Lookdev R2 correction."""

from __future__ import annotations

import unittest
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_data import (
    BEVEL_TIERS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    MATERIAL_PRESETS,
    OUTPUTS,
    SHADOW_POLICY,
)
from common_lookdev_r2_data import (
    BEVEL_TIERS_R2,
    CAMERA_R2,
    COLOR_MANAGEMENT_R2,
    COMMON_RIG_R2,
    MATERIAL_PRESETS_R2,
    OUTPUTS_R2,
    REVISION_POLICY_R2,
    SHADOW_POLICY_R2,
)


class CommonLookdevR2DataTests(unittest.TestCase):
    def test_r2_preserves_camera_color_shadow_and_three_light_rig(self) -> None:
        self.assertEqual(CAMERA_R2, CAMERA)
        self.assertEqual(COLOR_MANAGEMENT_R2, COLOR_MANAGEMENT)
        self.assertEqual(SHADOW_POLICY_R2, SHADOW_POLICY)
        self.assertEqual(COMMON_RIG_R2, COMMON_RIG_R1)
        self.assertEqual(len(COMMON_RIG_R2["lights"]), 3)

    def test_r2_preserves_inventory_and_only_changes_authorized_material_fields(self) -> None:
        self.assertEqual(set(MATERIAL_PRESETS_R2), set(MATERIAL_PRESETS))
        allowed = {"base_color_srgb", "roughness", "specular_ior_level"}
        for material_id, r2 in MATERIAL_PRESETS_R2.items():
            r1 = MATERIAL_PRESETS[material_id]
            changed = {
                key
                for key in set(r1) | set(r2)
                if r1.get(key, 0.5 if key == "specular_ior_level" else None)
                != r2.get(key, 0.5 if key == "specular_ior_level" else None)
            }
            self.assertTrue(changed, material_id)
            self.assertTrue(changed.issubset(allowed), (material_id, changed))

    def test_r2_expands_value_and_roughness_hierarchy(self) -> None:
        self.assertLess(
            int(MATERIAL_PRESETS_R2["powder_coated_steel"]["base_color_srgb"][1:3], 16),
            int(MATERIAL_PRESETS["powder_coated_steel"]["base_color_srgb"][1:3], 16),
        )
        self.assertLess(
            int(MATERIAL_PRESETS_R2["concrete_resin"]["base_color_srgb"][1:3], 16),
            int(MATERIAL_PRESETS["concrete_resin"]["base_color_srgb"][1:3], 16),
        )
        self.assertGreater(
            MATERIAL_PRESETS_R2["concrete_resin"]["roughness"],
            MATERIAL_PRESETS["concrete_resin"]["roughness"],
        )
        self.assertGreater(
            MATERIAL_PRESETS_R2["molded_plastic_steel_blue"]["roughness"],
            MATERIAL_PRESETS["molded_plastic_steel_blue"]["roughness"],
        )
        self.assertNotEqual(
            MATERIAL_PRESETS_R2["frosted_glass"]["base_color_srgb"],
            MATERIAL_PRESETS_R2["anodized_aluminum"]["base_color_srgb"],
        )

    def test_r2_keeps_bevel_ranges_and_uses_low_b3_default(self) -> None:
        for tier_id in ("B1", "B2", "B3"):
            self.assertEqual(BEVEL_TIERS_R2[tier_id]["range_bu"], BEVEL_TIERS[tier_id]["range_bu"])
        self.assertEqual(BEVEL_TIERS_R2["B1"]["default_bu"], BEVEL_TIERS["B1"]["default_bu"])
        self.assertEqual(BEVEL_TIERS_R2["B2"]["default_bu"], BEVEL_TIERS["B2"]["default_bu"])
        self.assertGreaterEqual(BEVEL_TIERS_R2["B3"]["default_bu"], 0.040)
        self.assertLessEqual(BEVEL_TIERS_R2["B3"]["default_bu"], 0.045)

    def test_r2_outputs_are_distinct_and_revision_stops_before_t1(self) -> None:
        self.assertEqual(REVISION_POLICY_R2["current"], "R2")
        self.assertIsNone(REVISION_POLICY_R2["automatic_next_revision"])
        self.assertIn("T1", REVISION_POLICY_R2["next_gate"])
        self.assertTrue(set(OUTPUTS_R2.values()).isdisjoint(set(OUTPUTS.values())))
        self.assertIn("r02", OUTPUTS_R2["blend"].name)
        self.assertIn("r01-r02", OUTPUTS_R2["direct_comparison_sheet"].name)


if __name__ == "__main__":
    unittest.main(argv=[__file__], verbosity=2)
