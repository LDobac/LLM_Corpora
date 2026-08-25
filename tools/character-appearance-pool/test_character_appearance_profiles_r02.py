from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
PROFILE_PATH = HERE / "character_appearance_profiles_r02.py"


def load_profiles_module():
    spec = importlib.util.spec_from_file_location("character_appearance_profiles_r02", PROFILE_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {PROFILE_PATH}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


class CharacterAppearanceProfilesR02Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.module = load_profiles_module()

    def test_identity_authority_is_approved_2d_character_c(self) -> None:
        authority = self.module.IDENTITY_AUTHORITY
        self.assertEqual(authority["stableAssetId"], "character/appearance-thumbnails")
        self.assertEqual(authority["packageRevision"], "character-thumbnails-r01")
        self.assertEqual(authority["sourceFormAuthority"], "approved Character C")
        self.assertRegex(authority["sourceImageSha256"], r"^[A-F0-9]{64}$")
        self.assertEqual(authority["source"], "approved-2d-character-c-thumbnails-and-identity-anchor")

    def test_work_body_authority_is_locked_bridge_bay_r02(self) -> None:
        authority = self.module.WORK_BODY_AUTHORITY
        self.assertEqual(authority["stableAssetId"], "character/bridge-bay-assigned-work-actor")
        self.assertEqual(authority["revision"], "r02")
        self.assertEqual(authority["candidateId"], "B-bridge-bay-selected")
        self.assertEqual(authority["sourceBlendSha256"], "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526")
        self.assertEqual(authority["rigName"], "BridgeBay_Selected_Rig")
        self.assertEqual(authority["headCount"], 2.58)

    def test_eleven_profiles_keep_unique_thumbnail_identity_signatures(self) -> None:
        profiles = self.module.PROFILES
        self.assertEqual(len(profiles), 11)
        self.assertEqual(len({row["id"] for row in profiles}), 11)
        self.assertEqual(len({row["displayName"] for row in profiles}), 11)
        self.assertEqual(len({row["identitySignature"] for row in profiles}), 11)
        self.assertEqual(sum(row["role"] == "founder" for row in profiles), 1)
        researchers = [row for row in profiles if row["role"] == "researcher-appearance"]
        self.assertEqual(len(researchers), 10)
        self.assertEqual(sum(row["gender"] == "female" for row in researchers), 3)
        self.assertEqual(sum(row["gender"] == "male" for row in researchers), 7)
        for row in profiles:
            self.assertTrue(row["hairStyle"])
            self.assertTrue(row["topStyle"])
            self.assertIn("silhouetteFeatures", row)
            self.assertGreaterEqual(len(row["silhouetteFeatures"]), 2)

    def test_every_profile_uses_dark_low_specular_hair_lookdev_from_its_thumbnail_color(self) -> None:
        display_colors: set[str] = set()
        for row in self.module.PROFILES:
            lookdev = row["hairLookdev"]
            self.assertEqual(lookdev["sourceColor"], row["colors"]["hair"])
            self.assertRegex(lookdev["displayColor"], r"^#[A-F0-9]{6}$")
            channels = [int(lookdev["displayColor"][index:index + 2], 16) for index in (1, 3, 5)]
            self.assertLessEqual(max(channels), 12)
            self.assertGreaterEqual(lookdev["roughness"], 0.90)
            self.assertEqual(lookdev["iorLevel"], 0.0)
            self.assertEqual(lookdev["coatWeight"], 0.0)
            self.assertEqual(lookdev["sheenWeight"], 0.0)
            display_colors.add(lookdev["displayColor"])
        self.assertGreaterEqual(len(display_colors), 6)

    def test_textured_hair_uses_tapered_spikes_while_curly_hair_keeps_round_curls(self) -> None:
        profiles = {row["id"]: row for row in self.module.PROFILES}
        textured = profiles["researcher-lim-sion"]["hairGeometryPolicy"]
        curly = profiles["researcher-park-junho"]["hairGeometryPolicy"]
        self.assertEqual(textured["family"], "low-tapered-spiky-tufts")
        self.assertFalse(textured["roundSilhouettePiecesAllowed"])
        self.assertEqual(curly["family"], "round-curled-clusters")
        self.assertTrue(curly["roundSilhouettePiecesAllowed"])


if __name__ == "__main__":
    unittest.main()
