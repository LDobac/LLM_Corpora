from __future__ import annotations

import hashlib
import tempfile
import unittest
from pathlib import Path

from extract_runtime_asset_sources import SOURCE_COMMIT, extract_snapshot


class RuntimeAssetSourceSnapshotTest(unittest.TestCase):
    def test_extracts_the_hash_locked_pre_optimization_source_without_machine_paths(self) -> None:
        relative = (
            "public/assets/runtime/ui/tutorial-ai-tutor/r01/"
            "tutorial-ai-tutor-logo_1x.png"
        )
        with tempfile.TemporaryDirectory() as temporary:
            output_root = Path(temporary) / "source"
            extract_snapshot(output_root, (relative,))
            extracted = output_root / relative

            self.assertEqual(SOURCE_COMMIT, "cabc0d00eff37770cb5759d36795c33a53ffbdb2")
            self.assertEqual(
                hashlib.sha256(extracted.read_bytes()).hexdigest().upper(),
                "44610D88F02CF07E2EA34328A281BD61775100EB1C5B8A3F287DC03EFEF802EE",
            )

    def test_refuses_to_mix_a_snapshot_into_a_nonempty_directory(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            output_root = Path(temporary) / "source"
            output_root.mkdir()
            (output_root / "keep.txt").write_text("keep", encoding="utf-8")

            with self.assertRaisesRegex(RuntimeError, "must be empty"):
                extract_snapshot(output_root)


if __name__ == "__main__":
    unittest.main()
