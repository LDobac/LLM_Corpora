import json
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
AUDIT = HERE / "c0-research-seat_2x2-character-contact-rigid-invariance-audit_r04.json"


class RigidInvarianceAuditR04Test(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(AUDIT.read_text(encoding="utf-8"))

    def test_sources_are_unchanged(self):
        self.assertTrue(all(row["unchanged"] for row in self.data["source_integrity"].values()))

    def test_exact_clone_preserves_pair_set_at_every_epsilon(self):
        checks = self.data["epsilon_and_transform_crosscheck"]["exact_clone_and_roundtrip"]
        for row in checks.values():
            zero = row["0deg_original"]
            clone = row["90deg_exact_clone_both_sides"]
            roundtrip = row["0deg_roundtrip_from_clone"]
            self.assertEqual(4, zero["object_pair_count"])
            self.assertEqual(zero["pair_set"], clone["pair_set"])
            self.assertEqual(zero["pair_set"], roundtrip["pair_set"])
            self.assertEqual(zero["triangle_pair_count"], clone["triangle_pair_count"])

    def test_canonical_90_chair_preserves_corrected_pair_set(self):
        corrected = self.data["epsilon_and_transform_crosscheck"]["exact_clone_and_roundtrip"]
        canonical = self.data["epsilon_and_transform_crosscheck"]["canonical_90_chair_with_exact_character_clone"]
        for epsilon, row in corrected.items():
            self.assertEqual(row["0deg_original"]["pair_set"], canonical[epsilon]["pair_set"])
            self.assertEqual(4, canonical[epsilon]["object_pair_count"])

    def test_r03_lifecycle_bug_is_reproduced(self):
        lifecycle = self.data["r03_pose_state_lifecycle"]
        self.assertEqual(589, lifecycle["search_candidates"])
        self.assertEqual(4, lifecycle["winning_search_instant_0deg"]["object_pair_count"])
        self.assertEqual(15, lifecycle["post_search_hierarchical_matrix_restore_0deg"]["object_pair_count"])
        self.assertEqual(15, lifecycle["post_restore_baked_character_vs_canonical_90_chair"]["object_pair_count"])
        self.assertGreater(lifecycle["winning_vs_post_restore_character_vertex_max_error_BU"], 0.78)
        self.assertFalse(lifecycle["all_group_hashes_equal"])

    def test_character_roundtrip_is_within_contract_tolerance(self):
        comparison = self.data["character_input_comparison"]
        self.assertTrue(comparison["same_geometry_proven_within_1e-6_BU"])
        self.assertLessEqual(comparison["roundtrip_vertex_max_error_BU"], 1e-6)

    def test_all_canonical_chair_submeshes_match_rigid_contract(self):
        contract = self.data["chair_geometry_contract"]
        self.assertTrue(contract["all_25_present"])
        self.assertTrue(contract["exact_rigid_equivalent_within_1e-6_BU"])
        self.assertLessEqual(contract["maximum_vertex_error_BU"], 1e-6)
        self.assertLessEqual(contract["maximum_matrix_error"], 1e-6)
        self.assertEqual(25, len(self.data["chair_submesh_comparison"]))

    def test_foot_floor_infeasibility_is_independent(self):
        foot = self.data["foot_floor_independent_audit"]
        self.assertTrue(foot["independent_of_chair-direction-collision-count"])
        self.assertTrue(foot["strict_pose_only_infeasibility_preserved_if_each_minimum_floor_residual_exceeds_tolerance"])
        for side in ("L", "R"):
            self.assertAlmostEqual(0.144607454942, foot["leg_results"][side]["minimum_floor_residual_BU"], places=12)

    def test_r03_direction_statement_is_superseded(self):
        findings = self.data["audit_findings"]
        self.assertTrue(findings["mathematical_clone_pair_set_invariant_at_epsilon_0"])
        self.assertIn("superseded-by-r04", findings["r03_direction_collision_statement_disposition"])


if __name__ == "__main__":
    unittest.main()
