"""Contract tests for the C3 p02 authority sync."""

from __future__ import annotations

import hashlib
import unittest

from c3_authority_sync_spec import AUTHORITY, LOCKS, NEW_REV, OLD_REV, ORIENTATIONS, RESOLUTIONS, STABLE_ID, texture_key


class AuthoritySyncTests(unittest.TestCase):
    def test_revision_supersedes_without_reusing_p01(self) -> None:
        self.assertEqual(OLD_REV, "c3-b-r01p01")
        self.assertEqual(NEW_REV, "c3-b-r01p02")
        self.assertEqual(STABLE_ID, "equipment/compact-rack")

    def test_authority_hashes_are_exact(self) -> None:
        self.assertEqual(hashlib.sha256(AUTHORITY["path"].read_bytes()).hexdigest().upper(), AUTHORITY["sha256"])
        self.assertEqual(hashlib.sha256(AUTHORITY["canonical_data"].read_bytes()).hexdigest().upper(), AUTHORITY["canonical_data_sha256"])

    def test_C3_allowlist_role_mapping_is_exact(self) -> None:
        self.assertEqual(AUTHORITY["consumer_key"], "c3_framed_stack_B")
        self.assertEqual(AUTHORITY["approved_consumer"], "C3-B-framed-stack-r01")
        self.assertEqual(set(AUTHORITY["roles"]), {"carcass", "rail", "module", "module_accent", "glass"})

    def test_old_acceptance_is_immutable_history(self) -> None:
        old = LOCKS["old_acceptance"]
        self.assertEqual(hashlib.sha256(old["path"].read_bytes()).hexdigest().upper(), old["sha256"])

    def test_runtime_key_grammar_is_revisioned(self) -> None:
        for orientation in ORIENTATIONS:
            for resolution in RESOLUTIONS:
                self.assertEqual(texture_key(orientation, resolution), f"llm.asset::{STABLE_ID}::{NEW_REV}::{orientation}::{resolution}")

    def test_source_blend_is_unchanged(self) -> None:
        self.assertEqual(hashlib.sha256(LOCKS["source_blend"].read_bytes()).hexdigest().upper(), LOCKS["source_blend_sha256"])


if __name__ == "__main__":
    unittest.main()
