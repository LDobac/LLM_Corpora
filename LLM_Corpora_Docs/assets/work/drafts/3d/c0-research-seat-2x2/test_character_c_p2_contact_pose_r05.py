import json
import unittest
from pathlib import Path


REPORT = Path(__file__).with_name("c0-research-seat_2x2-character-contact-pose-combined_r05.json")


class ContactPoseR05Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(REPORT.read_text(encoding="utf-8"))

    def test_result_is_blocked_unapproved_and_r03_is_forbidden(self):
        self.assertEqual("strict-infeasible-within-declared-search-bounds-blocked-unapproved", self.data["status"])
        self.assertTrue(self.data["no_option_applied_to_approved_sources"])
        self.assertIn("historical-invalid", self.data["authority"]["r03"])
        self.assertIn("do-not-reuse", self.data["authority"]["r03"])

    def test_search_counts_and_bounds_are_pinned(self):
        search = self.data["search_scope"]
        self.assertEqual(589, search["pose_candidates_evaluated"])
        self.assertEqual(14773, search["workpoint_candidates_evaluated"])
        self.assertEqual(13741, search["leg_candidates_evaluated_per_side"])
        self.assertEqual("new-fresh-rig-and-mesh-clone-from-unchanged-baseline-per-candidate", search["candidate_lifecycle"])

    def test_template_winner_and_serialized_lifecycle_is_identical(self):
        lifecycle = self.data["lifecycle_validation"]
        self.assertTrue(lifecycle["pass"])
        for key in ("unit_template_vs_unmodified_fresh_clone",
                    "winner_moment_vs_fresh_parameter_reconstruction",
                    "fresh_reconstruction_vs_serialized_reloaded_diagnostic"):
            row = lifecycle[key]
            self.assertTrue(row["within_1e-6_BU"])
            self.assertTrue(row["group_hashes_equal"])
            self.assertEqual(0.0, row["vertex_max_error_BU"])
        self.assertEqual(lifecycle["winner_collision"]["pair_set"], lifecycle["fresh_collision"]["pair_set"])
        self.assertEqual(lifecycle["fresh_collision"]["pair_set"], lifecycle["serialized_reloaded_collision"]["pair_set"])

    def test_corrected_winner_collision_minimum_is_nonzero(self):
        collision = self.data["chair_collision"]
        self.assertEqual(5, collision["object_pair_count"])
        self.assertEqual(246, collision["triangle_pair_count"])
        self.assertFalse(collision["pass"])
        self.assertEqual(589, collision["search_minimum_proven_over_pose_grid"]["pose_candidates"])

    def test_reach_scale_and_pelvis_back_contacts_pass(self):
        gates = self.data["simultaneous_blocker_pass"]
        self.assertTrue(gates["both_hand_reach"])
        self.assertTrue(gates["unit_scale"])
        self.assertTrue(gates["pelvis_seat_back_contacts"])
        self.assertGreaterEqual(self.data["hands_reach"]["margin_BU"]["L"], 0.0)
        self.assertGreaterEqual(self.data["hands_reach"]["margin_BU"]["R"], 0.0)

    def test_all_related_bones_are_unit_scale(self):
        unit = self.data["unit_scale"]
        self.assertTrue(unit["pass"])
        for scale in unit["related_bones"].values():
            self.assertTrue(all(abs(axis - 1.0) <= unit["tolerance"] for axis in scale))

    def test_r04_foot_bound_is_reproduced_and_raw_bound_still_fails(self):
        contacts = self.data["strict_required_contacts"]
        self.assertFalse(contacts["both_feet_floor_pass"])
        for side in ("L", "R"):
            reproduction = contacts["r04_accepted_bound_reproduction"][side]
            self.assertEqual(0.144607454942, reproduction["quantized_input_recomputed_BU"])
            self.assertTrue(reproduction["within_1e-6_BU"])
            self.assertGreater(contacts["leg_unit_scale_feasibility"][side]["analytic_minimum_floor_gap_BU"], contacts["tolerance_BU"])

    def test_exact_clone_preserves_pairs_and_triangle_counts_at_every_epsilon(self):
        for row in self.data["rigid_invariance"]["exact_clone_both_sides"].values():
            self.assertEqual(row["0deg"]["pair_set"], row["90deg_exact_clone_both"]["pair_set"])
            self.assertEqual(row["0deg"]["triangle_pair_count"], row["90deg_exact_clone_both"]["triangle_pair_count"])
            self.assertEqual(row["0deg"]["pair_set"], row["0deg_roundtrip"]["pair_set"])

    def test_canonical_furniture_contract_and_direction_invariance_pass(self):
        rigid = self.data["rigid_invariance"]
        self.assertTrue(rigid["exact_clone_pair_and_triangle_invariant_pass"])
        self.assertTrue(rigid["canonical_pair_and_triangle_invariant_pass"])
        self.assertTrue(rigid["canonical_furniture_contract"]["pass"])
        self.assertTrue(rigid["canonical_furniture_contract"]["all_25_present"])
        self.assertEqual(25, len(rigid["canonical_furniture_contract"]["objects"]))

    def test_two_independent_blockers_make_all_impossible_in_bounds(self):
        gates = self.data["simultaneous_blocker_pass"]
        self.assertFalse(gates["chair_intersections_zero"])
        self.assertFalse(gates["both_feet_floor"])
        self.assertFalse(gates["all"])
        self.assertEqual({"both-feet-floor", "chair-intersections-zero"},
                         {row["gate"] for row in self.data["independent_infeasibility_reasons"]})

    def test_options_are_narrowed_and_4b_is_not_reopened(self):
        self.assertEqual(["close-or-defer-P2", "reopen-P1-character-structure-envelope"],
                         [row["id"] for row in self.data["corrected_decision_options"]])
        self.assertIn("cannot remove", self.data["excluded_as_single-domain_choice"]["reopen-4B-furniture"])

    def test_sources_and_approval_boundaries_remain_unchanged(self):
        self.assertTrue(all(row["unchanged"] for row in self.data["source_hashes"].values()))
        self.assertIn("blocked-unapproved", self.data["approval_boundary"])
        self.assertEqual("preserved", self.data["approval_impact"]["4B_furniture_mesh_direction"])


if __name__ == "__main__":
    unittest.main()
