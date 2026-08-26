import hashlib
import json
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class P1ExpandedR03Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.path = HERE / "character-c_p1-pareto-validation_r03.json"
        cls.data = json.loads(cls.path.read_text(encoding="utf-8"))

    def test_all_three_candidates_pass_full_simultaneous_gate(self):
        self.assertEqual(self.data["passing_candidate_ids"], ["D-minimal", "E-balanced", "F-safe"])
        for candidate in self.data["candidates"].values():
            self.assertEqual(candidate["search"]["pose_candidates"], 589)
            self.assertFalse(candidate["search"]["coarse_mode"])
            self.assertEqual(candidate["chair_collision_0deg"]["object_pair_count"], 0)
            self.assertEqual(candidate["chair_collision_0deg"]["triangle_pair_count"], 0)
            self.assertEqual(candidate["chair_collision_canonical_90deg"]["object_pair_count"], 0)
            self.assertEqual(candidate["chair_collision_canonical_90deg"]["triangle_pair_count"], 0)
            self.assertTrue(candidate["hands_reach"]["pass"])
            self.assertTrue(candidate["unit_scale"]["pass"])
            self.assertTrue(candidate["simultaneous_pass"])
            self.assertLessEqual(max(abs(value) for value in candidate["strict_contacts"].values()), 1e-5)

    def test_lifecycle_rigid_and_direction_regressions_pass(self):
        for candidate in self.data["candidates"].values():
            self.assertTrue(candidate["winner_moment_vs_fresh"]["within_1e-6_BU"])
            self.assertTrue(candidate["fresh_vs_serialized_reload"]["within_1e-6_BU"])
            self.assertTrue(candidate["exact_rigid_invariance"]["pass"])
            self.assertTrue(candidate["canonical_90_invariance_pass"])
        for row in self.data["standing_four_direction_regression"].values():
            for direction in row["renders"].values():
                self.assertTrue(direction["mesh_same"])
                self.assertTrue(direction["rig_rest_same"])
                self.assertAlmostEqual(direction["crown_ground_pixels_1x"], 80.0, places=5)

    def test_sources_and_authorities_are_unchanged(self):
        self.assertTrue(self.data["all_sources_unchanged"])
        self.assertIn("unapproved", self.data["status"])
        self.assertIn("no P1/P2", self.data["approval_gate"])

    def test_numeric_determinism_and_sheet_provenance_pass(self):
        determinism = json.loads((HERE / "character-c_p1-pareto-determinism_r03.json").read_text(encoding="utf-8"))
        self.assertTrue(determinism["numeric_signature_identical"])
        self.assertEqual(determinism["numeric_signature_run_2"], self.data["determinism"]["numeric_signature_sha256"])
        sheet_record = json.loads((HERE / "character-c_p1-expanded-visual-selection-sheet_r03.json").read_text(encoding="utf-8"))
        sheet = HERE / sheet_record["sheet"]
        self.assertEqual(hashlib.sha256(sheet.read_bytes()).hexdigest().upper(), sheet_record["sheet_sha256"])
        self.assertEqual(hashlib.sha256(self.path.read_bytes()).hexdigest().upper(), sheet_record["validation_sha256"])


if __name__ == "__main__":
    unittest.main()
