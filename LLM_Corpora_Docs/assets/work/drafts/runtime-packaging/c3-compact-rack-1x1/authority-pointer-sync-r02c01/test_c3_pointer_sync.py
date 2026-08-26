import hashlib
import unittest

from c3_pointer_sync_spec import BASE, BASE_ACCEPTANCE, CHAIN, PACKAGE_REVISION


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


class PointerSyncTests(unittest.TestCase):
    def test_package_revision_stays_p02(self):
        self.assertEqual(PACKAGE_REVISION, "c3-b-r01p02")

    def test_old_invalid_authority_is_preserved(self):
        self.assertEqual(sha(CHAIN["historical_invalid"]["path"]), CHAIN["historical_invalid"]["sha256"])

    def test_canonical_chain_hashes_are_exact(self):
        for key in ("canonical", "correction_approval", "yaml_validation"):
            self.assertEqual(sha(CHAIN[key]["path"]), CHAIN[key]["sha256"])

    def test_base_acceptance_is_preserved(self):
        self.assertEqual(sha(BASE_ACCEPTANCE["path"]), BASE_ACCEPTANCE["sha256"])

    def test_payload_manifest_index_and_provenance_are_unchanged(self):
        for record in BASE.values():
            self.assertEqual(sha(record["path"]), record["sha256"])


if __name__ == "__main__":
    unittest.main()
