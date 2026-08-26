import hashlib
import json
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class P1ReopenR02Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((HERE / "character-c_p1-pareto-validation_r02.json").read_text(encoding="utf-8"))

    def test_sources_are_unchanged_and_authority_is_not_promoted(self):
        self.assertTrue(self.data["all_sources_unchanged"])
        self.assertIn("unapproved", self.data["status"])
        self.assertIn("no P1/P2", self.data["approval_gate"])

    def test_full_fresh_clone_grid_and_lifecycle_are_recorded(self):
        for candidate in self.data["candidates"].values():
            self.assertEqual(candidate["search"]["pose_candidates"], 589)
            self.assertFalse(candidate["search"]["coarse_mode"])
            self.assertTrue(candidate["winner_moment_vs_fresh"]["within_1e-6_BU"])
            self.assertTrue(candidate["fresh_vs_serialized_reload"]["within_1e-6_BU"])

    def test_strict_non_collision_gate_correctly_fails(self):
        self.assertFalse(self.data["all_candidates_technical_pass"])
        for candidate in self.data["candidates"].values():
            self.assertGreater(candidate["chair_collision_0deg"]["object_pair_count"], 0)
            self.assertFalse(candidate["simultaneous_pass"])
            self.assertTrue(candidate["hands_reach"]["pass"])
            self.assertTrue(candidate["unit_scale"]["pass"])
            self.assertTrue(candidate["exact_rigid_invariance"]["pass"])
            self.assertTrue(candidate["canonical_90_invariance_pass"])
            self.assertLessEqual(max(abs(v) for v in candidate["strict_contacts"].values()), 1e-5)

    def test_review_sheet_provenance_matches(self):
        record = json.loads((HERE / "character-c_p1-reopen-bounded-review-sheet_r02.json").read_text(encoding="utf-8"))
        sheet = HERE / record["sheet"]
        self.assertTrue(sheet.exists())
        self.assertEqual(hashlib.sha256(sheet.read_bytes()).hexdigest().upper(), record["sheet_sha256"])
        self.assertEqual(hashlib.sha256((HERE / record["validation"]).read_bytes()).hexdigest().upper(), record["validation_sha256"])

    def test_independent_numeric_determinism_passes(self):
        record = json.loads((HERE / "character-c_p1-pareto-determinism_r02.json").read_text(encoding="utf-8"))
        self.assertEqual(record["independent_full_runs"], 2)
        self.assertTrue(record["numeric_signature_identical"])
        self.assertEqual(record["numeric_signature_run_1"], record["numeric_signature_run_2"])
        self.assertEqual(record["numeric_signature_run_2"], self.data["determinism"]["numeric_signature_sha256"])


if __name__ == "__main__":
    unittest.main()
