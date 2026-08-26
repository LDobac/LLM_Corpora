import hashlib
import json
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent


class P1ConnectedR04Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.path = HERE / "character-c_p1-pareto-validation_r04.json"
        cls.data = json.loads(cls.path.read_text(encoding="utf-8"))
        cls.candidate = cls.data["candidates"]["G-connected-human"]

    def test_new_candidate_is_isolated_and_unapproved(self):
        self.assertEqual(list(self.data["candidates"]), ["G-connected-human"])
        self.assertEqual(self.data["bounded_structure_scope"]["revision"], "r04")
        self.assertIn("unapproved", self.data["status"])
        self.assertIn("no P1/P2", self.data["approval_gate"])
        self.assertTrue(self.data["all_sources_unchanged"])

    def test_full_contact_collision_and_lifecycle_gate_passes(self):
        candidate = self.candidate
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
        self.assertTrue(candidate["winner_moment_vs_fresh"]["within_1e-6_BU"])
        self.assertTrue(candidate["fresh_vs_serialized_reload"]["within_1e-6_BU"])
        self.assertTrue(candidate["exact_rigid_invariance"]["pass"])
        self.assertTrue(candidate["canonical_90_invariance_pass"])

    def test_four_direction_identity_and_80px_scale_pass(self):
        for direction in self.data["standing_four_direction_regression"]["G-connected-human"]["renders"].values():
            self.assertTrue(direction["mesh_same"])
            self.assertTrue(direction["rig_rest_same"])
            self.assertAlmostEqual(direction["crown_ground_pixels_1x"], 80.0, places=5)

    def test_connected_human_silhouette_gate_passes(self):
        continuity = self.candidate["semantic_joint_continuity"]
        for pose in ("standing", "seated_0deg", "seated_exact_rigid_90deg"):
            self.assertTrue(continuity[pose]["pass"])
            self.assertEqual(continuity[pose]["failed_semantic_joints"], [])
            for joint, result in continuity[pose]["joints"].items():
                with self.subTest(pose=pose, joint=joint):
                    self.assertTrue(result["overlaps"])
                    self.assertGreater(result["triangle_pairs"], 0)
        review = json.loads((HERE / "character-c_p1-G-connected-human-visual-review_r04.json").read_text(encoding="utf-8"))
        for direction in ("front", "right", "back", "left"):
            metrics = review["candidates"]["G-connected-human"]["standing"][direction]["metrics"]
            self.assertEqual(metrics["component_count_8"], 1)
            self.assertEqual(metrics["largest_component_fraction_8"], 1.0)
        for angle in ("0deg", "90deg"):
            metrics = review["candidates"]["G-connected-human"]["seated_character_only"][angle]["metrics"]
            self.assertEqual(metrics["component_count_8"], 1)

    def test_profiled_lower_body_shell_is_not_stick_thin(self):
        envelope = self.candidate["standing_lower_body_envelope"]
        for group in ("thigh.L", "thigh.R"):
            self.assertGreaterEqual(envelope[group]["lateral_width_BU"], 0.15)
        for group in ("shin.L", "shin.R"):
            self.assertGreaterEqual(envelope[group]["lateral_width_BU"], 0.15)

    def test_determinism_and_review_provenance_pass(self):
        determinism = json.loads((HERE / "character-c_p1-connected-determinism_r04.json").read_text(encoding="utf-8"))
        self.assertTrue(determinism["numeric_signature_identical"])
        self.assertEqual(determinism["numeric_signature_run_2"], self.data["determinism"]["numeric_signature_sha256"])
        record = json.loads((HERE / "character-c_p1-G-connected-human-visual-review_r04.json").read_text(encoding="utf-8"))
        sheet = HERE / record["sheet"]
        self.assertEqual(hashlib.sha256(sheet.read_bytes()).hexdigest().upper(), record["sheet_sha256"])
        self.assertEqual(hashlib.sha256(self.path.read_bytes()).hexdigest().upper(), record["validation_sha256"])


if __name__ == "__main__":
    unittest.main()
