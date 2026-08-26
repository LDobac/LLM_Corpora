from __future__ import annotations

import hashlib
import json
import struct
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
MANIFEST = PUBLIC_ROOT / "character-appearance-pool-r01.research-seat-clips.json"
CURRENT_MANIFEST = (
    REPO_ROOT
    / "public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json"
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


class ResearchSeatAppearanceClipTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not MANIFEST.is_file():
            if not CURRENT_MANIFEST.is_file():
                raise FileNotFoundError(CURRENT_MANIFEST)
            raise unittest.SkipTest(
                "r01 authoring export was intentionally pruned after the r03 atlas derivation; "
                "regenerate it before running its deep authoring validation"
            )
        cls.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    def test_contract_is_actor_only_and_never_mutates_furniture(self) -> None:
        self.assertEqual(self.manifest["semanticName"], "sit-work")
        self.assertTrue(self.manifest["actorOnly"])
        self.assertFalse(self.manifest["furnitureMutationAllowed"])
        self.assertNotIn("layers", self.manifest)
        self.assertNotIn("furniture", self.manifest)

    def test_ten_profiles_cover_right_and_left_with_eight_frames(self) -> None:
        self.assertEqual(len(self.manifest["profiles"]), 10)
        for profile in self.manifest["profiles"]:
            self.assertEqual([(clip["orientation"], clip["direction"]) for clip in profile["clips"]], [("o000", "right"), ("o090", "left")])
            self.assertTrue(all(len(clip["frames"]) == 8 for clip in profile["clips"]))

    def test_all_320_actor_pngs_are_hash_locked_rgba_and_exact_scale(self) -> None:
        representations = [rep for profile in self.manifest["profiles"] for clip in profile["clips"] for frame in clip["frames"] for rep in frame["representations"]]
        self.assertEqual(len(representations), 10 * 2 * 8 * 2)
        for row in representations:
            path = REPO_ROOT / "public" / row["publicUrl"].lstrip("/")
            width, height, bit_depth, color_type = png_header(path)
            self.assertEqual([width, height], row["dimensions"])
            self.assertEqual((bit_depth, color_type), (8, 6))
            self.assertEqual(sha256(path), row["sha256"])


if __name__ == "__main__":
    unittest.main()
