from __future__ import annotations

import unittest
from pathlib import Path

from common_lookdev_production_authority import DOCS_ROOT, sha256


ORIGINAL = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
CORRECTED = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"


class CommonLookdevAuthorityR02C01Tests(unittest.TestCase):
    def test_original_locked_record_is_preserved_byte_for_byte(self) -> None:
        self.assertEqual(sha256(ORIGINAL), "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115")

    def test_corrected_revision_declares_its_yaml_1_2_correction_scope(self) -> None:
        text = CORRECTED.read_text(encoding="utf-8")
        self.assertIn("authority_revision: r02c01", text)
        self.assertIn("status: active-production-authority", text)
        self.assertIn("scope: yaml-syntax-only", text)
        self.assertIn(f"superseded_record_sha256: {sha256(ORIGINAL)}", text)

    def test_corrected_revision_keeps_the_r2_contract_and_allowlists(self) -> None:
        text = CORRECTED.read_text(encoding="utf-8")
        self.assertIn("sha256: 2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD", text)
        self.assertIn("B3_default_bu: 0.042", text)
        self.assertIn("display: frosted_glass", text)
        self.assertIn("consumer_reference_input: prior-scoped-R2-input", text)
        self.assertIn("canonical_contract_changed: false", text)
        self.assertIn("consumer_package_bytes_changed: false", text)

    def test_corrected_revision_is_detached_and_does_not_self_hash(self) -> None:
        text = CORRECTED.read_text(encoding="utf-8")
        self.assertNotIn(sha256(CORRECTED), text)
        self.assertIn("consumer_records_modified_by_this_correction: false", text)
        self.assertIn("activation_rule: this-corrected-detached-record", text)


if __name__ == "__main__":
    unittest.main()
