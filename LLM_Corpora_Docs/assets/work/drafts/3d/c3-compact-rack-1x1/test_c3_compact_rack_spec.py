"""Behavior-first contract tests for the C3 compact rack."""

from __future__ import annotations

import hashlib
import unittest

from c3_compact_rack_spec import (
    AUTHORITY_INPUTS,
    BEVEL_TIERS,
    CAMERA,
    CANDIDATES,
    CONTRACT,
    MATERIAL_MAPPING,
    ORIENTATIONS,
    SUPPORT_POINTS_LOCAL,
)


class CompactRackContractTests(unittest.TestCase):
    def test_review_scope_has_only_two_candidates_and_no_stable_id(self) -> None:
        self.assertEqual(set(CANDIDATES), {"A", "B"})
        self.assertEqual(CONTRACT["recommended_candidate"], "A")
        self.assertIsNone(CONTRACT["stable_asset_id"])
        self.assertIn("not-approved", CONTRACT["status"])

    def test_both_orientations_are_one_by_one_rigid_views(self) -> None:
        self.assertEqual(CONTRACT["logical_footprint"], [1, 1])
        self.assertEqual(ORIENTATIONS["o000"]["root_rotation_z_degrees"], 0.0)
        self.assertEqual(ORIENTATIONS["o090"]["root_rotation_z_degrees"], -90.0)
        self.assertEqual(ORIENTATIONS["o090"]["rigid_formula"], ["y", "1-x", "z"])
        self.assertTrue(all(item["same_canonical_mesh"] for item in ORIENTATIONS.values()))

    def test_support_points_remain_inside_one_by_one_footprint(self) -> None:
        for x, y, z in SUPPORT_POINTS_LOCAL:
            self.assertLessEqual(abs(x), 0.5)
            self.assertLessEqual(abs(y), 0.5)
            self.assertEqual(z, 0.0)

    def test_modules_use_structural_gaps_not_micro_texture(self) -> None:
        for candidate in CANDIDATES.values():
            self.assertGreaterEqual(candidate["module_gap_bu"], candidate["minimum_module_gap_bu"])
            self.assertGreaterEqual(candidate["readability_steps"], 3)
        self.assertEqual(CONTRACT["slot_semantics"], "visual-rhythm-only-not-a-U-count-contract")

    def test_required_visual_layers_have_distinct_material_roles(self) -> None:
        required = {"carcass", "rail", "module", "glass"}
        self.assertTrue(required.issubset(MATERIAL_MAPPING))
        self.assertEqual(len({MATERIAL_MAPPING[key] for key in required}), len(required))
        self.assertIn("frosted_glass", MATERIAL_MAPPING.values())

    def test_b1_b2_ranges_and_thickness_caps_match_r2(self) -> None:
        self.assertEqual(BEVEL_TIERS["B1"]["range_bu"], [0.008, 0.012])
        self.assertEqual(BEVEL_TIERS["B2"]["range_bu"], [0.018, 0.028])
        self.assertEqual(BEVEL_TIERS["B1"]["max_thickness_fraction"], 0.25)
        self.assertEqual(BEVEL_TIERS["B2"]["max_thickness_fraction"], 0.25)

    def test_camera_and_downsample_contract_are_fixed(self) -> None:
        self.assertEqual(CAMERA["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA["character_reference_height_pixels_1x"], 80)
        self.assertEqual(CAMERA["render_pixels_master_4x"], [1024, 820])
        self.assertEqual(CAMERA["render_pixels_1x"], [256, 205])
        self.assertFalse(CAMERA["orientation_specific_camera_changes"])
        self.assertEqual(CONTRACT["downsample"], "premultiplied-alpha-4x4-box")

    def test_authority_inputs_exist_and_match_audited_hashes(self) -> None:
        for authority in AUTHORITY_INPUTS.values():
            self.assertTrue(authority["path"].is_file())
            digest = hashlib.sha256(authority["path"].read_bytes()).hexdigest().upper()
            self.assertEqual(digest, authority["sha256_at_audit"])

    def test_floor_and_baked_shadow_are_forbidden(self) -> None:
        self.assertFalse(CONTRACT["floor_geometry"])
        self.assertFalse(CONTRACT["baked_floor_shadow"])


if __name__ == "__main__":
    unittest.main()

