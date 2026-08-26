from __future__ import annotations

import unittest

from c1_sofa_spec import BEVEL, COMPONENTS, FOOTPRINT, MATERIAL_CANDIDATES, NOT_APPROVED, SHADOW_S2


class C1SofaSpecTests(unittest.TestCase):
    def test_square_footprint_and_rigid_rotation_contract(self) -> None:
        self.assertEqual(FOOTPRINT["o000"], [2, 2])
        self.assertEqual(FOOTPRINT["o090"], [2, 2])
        self.assertEqual(FOOTPRINT["pivot_bu"], [1.0, 1.0, 0.0])
        self.assertEqual(FOOTPRINT["rigid_transform_formula"], ["y", "2-x", "z"])
        self.assertEqual(FOOTPRINT["manual_screen_offset"], [0.0, 0.0])

    def test_soft_furniture_uses_b3_and_separate_shell_cushion_parts(self) -> None:
        self.assertEqual(BEVEL["tier"], "B3")
        self.assertLessEqual(BEVEL["approved_range_bu"][0], BEVEL["width_bu"])
        self.assertLessEqual(BEVEL["width_bu"], BEVEL["approved_range_bu"][1])
        roles = {component["role"] for component in COMPONENTS}
        self.assertTrue({"arm-left", "arm-right", "back-shell"}.issubset(roles))
        self.assertTrue({"seat-cushion-left", "seat-cushion-right", "back-cushion-left", "back-cushion-right"}.issubset(roles))

    def test_visual_gate_is_limited_to_two_r2_scoped_candidates(self) -> None:
        self.assertEqual(set(MATERIAL_CANDIDATES), {"A", "B"})
        self.assertEqual(MATERIAL_CANDIDATES["A"]["recommendation"], "recommended")
        for candidate in MATERIAL_CANDIDATES.values():
            self.assertEqual(candidate["cushion"], "concrete_resin")

    def test_engine_s2_shadow_is_never_baked_into_body(self) -> None:
        self.assertFalse(SHADOW_S2["body_png_contains_shadow"])
        self.assertEqual(SHADOW_S2["ring_count"], 8)
        self.assertEqual(SHADOW_S2["color"], "#0B1722")

    def test_user_gate_keeps_production_authority_out_of_scope(self) -> None:
        self.assertIn("stable-catalog-id", NOT_APPROVED)
        self.assertIn("runtime-registration-or-packaging", NOT_APPROVED)
        self.assertIn("mass-production", NOT_APPROVED)


if __name__ == "__main__":
    unittest.main()
