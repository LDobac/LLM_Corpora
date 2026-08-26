import json
import unittest
from pathlib import Path

REPORT = Path(__file__).with_name("c0-research-seat_2x2-character-contact-decision_r02.json")

class P2DecisionR02Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(REPORT.read_text(encoding="utf-8"))

    def test_gate_remains_blocked_and_unapproved(self):
        self.assertEqual(self.data["status"], "diagnostic-complete-blocked-unapproved-user-decision-required")
        self.assertTrue(self.data["no_option_applied"])

    def test_canonical_c0_input_is_pinned(self):
        c0 = self.data["canonical_C0_input"]
        self.assertEqual(c0["footprint"], {"0deg": [2, 2], "90deg": [2, 2]})
        self.assertEqual(c0["center_0deg"], [0.96, 0.896])
        self.assertEqual(c0["center_90deg"], [0.896, 1.04])
        self.assertEqual(c0["rearward_offset_BU"], 0.614)

    def test_all_15_actual_chair_pairs_are_decomposed(self):
        chair = self.data["chair_intersection_decomposition"]
        self.assertEqual(chair["baseline_pair_count"], 15)
        self.assertEqual(len(chair["pairs"]), 15)
        self.assertTrue(all(row["actual_mesh_intersection"] for row in chair["pairs"]))

    def test_common_translation_resolves_no_internal_pair(self):
        rows = self.data["chair_intersection_decomposition"]["common_chair_character_translation_test"]["samples"]
        self.assertTrue(all(len(row["remaining_pair_ids"]) == 15 for row in rows))

    def test_left_reach_margin_and_opposite_clearance_effect_are_reproduced(self):
        reach = self.data["left_hand_reach"]
        self.assertEqual(reach["reproduced_margin_BU"], -0.265219934)
        margins = [row["reach_margin_BU"] for row in reach["chair_to_desk_clearance_sweep"]]
        self.assertTrue(all(next_value < value for value, next_value in zip(margins, margins[1:])))

    def test_unit_scale_pass_exposes_contact_and_collision_side_effects(self):
        unit = self.data["unit_scale_normalization"]
        self.assertEqual(unit["related_nonunit_bone_count"], 12)
        self.assertTrue(unit["temporary_clone_pass"])
        self.assertEqual(unit["contacts_after_normalization"]["left_foot_floor_gap_BU"], 0.528460503)
        self.assertEqual(len(unit["unexpected_chair_intersections_after_normalization"]), 7)

    def test_approval_matrix_has_every_required_column(self):
        matrix = self.data["approval_impact_matrix"]
        self.assertTrue(matrix["rows"])
        for row in matrix["rows"].values():
            self.assertEqual(set(row), set(matrix["columns"]))

    def test_no_unverified_joint_candidate_is_promoted(self):
        self.assertEqual(self.data["verified_joint_pareto_candidates"], [])
        self.assertIn("choose exactly one approval domain", self.data["first_user_decision_bundle"]["decision"])

if __name__ == "__main__":
    unittest.main()
