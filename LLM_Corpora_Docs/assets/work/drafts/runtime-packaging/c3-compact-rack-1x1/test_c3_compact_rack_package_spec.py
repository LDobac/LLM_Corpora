"""Behavior-first tests for the C3 B production-package contract."""

from __future__ import annotations

import hashlib
import re
import unittest

from c3_compact_rack_package_spec import AUTHORITY, CONTRACT, IDENTITY, OUTPUTS, R2_DEPENDENCY, SOURCE_RENDERS, public_url, texture_key


class CompactRackPackageSpecTests(unittest.TestCase):
    def test_existing_game_content_identity_is_preserved(self) -> None:
        self.assertEqual(IDENTITY["stable_asset_id"], "equipment/compact-rack")
        self.assertEqual(IDENTITY["content_definition_id"], "compact-rack")
        self.assertEqual(IDENTITY["content_kind"], "server-rack")
        self.assertEqual(IDENTITY["visual_key"], "compact-rack")
        self.assertEqual(IDENTITY["content_footprint"], [1, 1])
        self.assertEqual(IDENTITY["identity_resolution"], "exact-existing-game-content-match-no-catalog-write")

    def test_package_is_A3_one_x_default_with_explicit_two_x(self) -> None:
        self.assertEqual(CONTRACT["canvas_1x"], [256, 205])
        self.assertEqual(CONTRACT["canvas_2x"], [512, 410])
        self.assertEqual(CONTRACT["default_resolution"], "1x")
        self.assertFalse(CONTRACT["master_runtime_allowed"])
        self.assertEqual(CONTRACT["orientations"], ["o000", "o090"])

    def test_keys_and_public_urls_follow_contract_grammar(self) -> None:
        key_pattern = re.compile(r"^llm\.asset::equipment/compact-rack::c3-b-r01p01::o(?:000|090)::(?:1x|2x)$")
        for orientation in CONTRACT["orientations"]:
            for resolution in ("1x", "2x"):
                self.assertRegex(texture_key(orientation, resolution), key_pattern)
                self.assertTrue(public_url(OUTPUTS[f"png_{resolution}_{orientation}"]).startswith("/assets/runtime/equipment/compact-rack/c3-b-r01p01/"))

    def test_approved_one_x_sources_are_hash_locked(self) -> None:
        for source in SOURCE_RENDERS.values():
            self.assertEqual(hashlib.sha256(source["approved_1x"].read_bytes()).hexdigest().upper(), source["approved_1x_sha256"])
            self.assertEqual(hashlib.sha256(source["master"].read_bytes()).hexdigest().upper(), source["master_sha256"])

    def test_authority_inputs_exist_and_match_hashes(self) -> None:
        for record in AUTHORITY.values():
            self.assertTrue(record["path"].is_file())
            self.assertEqual(hashlib.sha256(record["path"].read_bytes()).hexdigest().upper(), record["sha256"])

    def test_R2_is_pinned_as_dependency_not_final_authority(self) -> None:
        self.assertIn("pending", R2_DEPENDENCY["status"])
        self.assertIn("not-global", R2_DEPENDENCY["boundary"])
        for key in ("approval", "blend", "data"):
            record = R2_DEPENDENCY[key]
            self.assertTrue(record["path"].is_file())
            self.assertEqual(hashlib.sha256(record["path"].read_bytes()).hexdigest().upper(), record["sha256"])

    def test_scope_excludes_public_runtime_deployment(self) -> None:
        self.assertIn("drafts", OUTPUTS["manifest"].parts)
        self.assertIn("approved", OUTPUTS["acceptance"].parts)
        self.assertNotIn("assets/runtime", OUTPUTS["acceptance"].as_posix())


if __name__ == "__main__":
    unittest.main()
