from __future__ import annotations

import unittest

from c1_sofa_spec_r02 import CHANGE_DECISION, COMPONENTS, MATERIAL_CANDIDATES, REVISION


class C1SofaR02SpecTests(unittest.TestCase):
    def test_A_is_the_only_selected_material_direction(self) -> None:
        self.assertEqual(REVISION, "c1-r02")
        self.assertEqual(set(MATERIAL_CANDIDATES), {"A"})
        self.assertEqual(MATERIAL_CANDIDATES["A"]["shell"], "molded_plastic_steel_blue")

    def test_seat_and_back_are_each_one_continuous_cushion(self) -> None:
        roles = [component["role"] for component in COMPONENTS]
        self.assertEqual(roles.count("continuous-seat-cushion"), 1)
        self.assertEqual(roles.count("continuous-back-cushion"), 1)
        self.assertFalse(any("left" in role or "right" in role for role in roles if "cushion" in role))

    def test_requested_change_does_not_claim_full_visual_approval(self) -> None:
        self.assertEqual(CHANGE_DECISION["full_visual_approval"], "pending-r02-geometry-review")


if __name__ == "__main__":
    unittest.main()
