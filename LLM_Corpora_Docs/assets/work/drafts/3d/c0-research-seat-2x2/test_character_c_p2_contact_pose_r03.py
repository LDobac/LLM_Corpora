import json
import unittest
from pathlib import Path

REPORT = Path(__file__).with_name("c0-research-seat_2x2-character-contact-pose-combined_r03.json")

class ContactPoseR03Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(REPORT.read_text(encoding="utf-8"))

    def test_result_remains_blocked_and_unapproved(self):
        self.assertEqual(self.data["status"], "strict-infeasible-within-search-bounds-blocked-unapproved")
        self.assertTrue(self.data["no_option_applied_to_approved_sources"])

    def test_search_bounds_and_candidate_counts_are_pinned(self):
        search = self.data["search_scope"]
        self.assertEqual(search["pose_candidates_evaluated"], 589)
        self.assertEqual(search["workpoint_candidates_evaluated"], 14773)
        self.assertEqual(search["leg_candidates_evaluated_per_side"], 13741)
        self.assertEqual(search["workpoint_tabletop_XY_step_BU"], 0.01)

    def test_unit_scale_and_both_hand_reach_pass(self):
        gates = self.data["simultaneous_blocker_pass"]
        self.assertTrue(gates["unit_scale"])
        self.assertTrue(gates["both_hand_reach"])
        self.assertGreaterEqual(self.data["best_workpoint"]["reach_margin_BU"]["L"], 0)
        self.assertGreaterEqual(self.data["best_workpoint"]["reach_margin_BU"]["R"], 0)

    def test_strict_foot_floor_contact_is_kinematically_infeasible(self):
        contacts = self.data["strict_required_contacts"]
        self.assertFalse(contacts["pass"])
        for side in ("L", "R"):
            leg = contacts["leg_unit_scale_feasibility"][side]
            self.assertEqual(leg["analytic_minimum_floor_gap_BU"], 0.144607455)
            self.assertEqual(leg["grid_best_floor_gap_BU"], 0.144607455)

    def test_chair_collisions_do_not_reach_zero_in_either_review_direction(self):
        direction = self.data["direction_validation"]
        self.assertEqual(direction["actual_0deg_unexpected_pair_count"], 4)
        self.assertEqual(direction["actual_90deg_unexpected_pair_count"], 15)
        self.assertFalse(self.data["simultaneous_blocker_pass"]["chair_intersections_zero"])

    def test_direction_uses_only_the_approved_rigid_transform(self):
        direction = self.data["direction_validation"]
        self.assertFalse(direction["direction_specific_repose"])
        self.assertEqual(direction["0deg_to_90deg_transform"], ["y", "2-x", "z"])
        self.assertTrue(direction["reach_invariant_within_tolerance"])

    def test_foot_floor_relaxation_is_not_promoted(self):
        comparison = self.data["nonapproved_contact_rule_comparison"]
        self.assertTrue(comparison["not_applied"])
        self.assertIn("not a physical solution", comparison["classification"])

    def test_sources_remain_unchanged(self):
        self.assertTrue(all(row["unchanged"] for row in self.data["source_hashes"].values()))
        self.assertFalse(self.data["simultaneous_blocker_pass"]["all"])

if __name__ == "__main__":
    unittest.main()
