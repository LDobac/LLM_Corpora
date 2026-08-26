from __future__ import annotations

import hashlib
import json
import struct
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
MANIFEST = PUBLIC_ROOT / "character-appearance-pool-r01.manifest.json"
VALIDATION = PUBLIC_ROOT / "character-appearance-pool-r01.technical-validation.json"
CURRENT_MANIFEST = (
    REPO_ROOT
    / "public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json"
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


class CharacterAppearancePoolR01Tests(unittest.TestCase):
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
        cls.validation = json.loads(VALIDATION.read_text(encoding="utf-8"))

    def test_package_is_actor_only_eleven_profile_sit_work_batch(self) -> None:
        self.assertEqual(self.manifest["status"], "candidate-awaiting-user-sit-work-appearance-review")
        self.assertFalse(self.manifest["runtimeAccepted"])
        self.assertEqual(self.manifest["clipContract"], {
            "state": "work", "semanticName": "sit-work", "frameCount": 8,
            "fps": 8, "repeat": -1, "actorOnly": True,
            "furnitureMutationAllowed": False,
        })
        self.assertEqual(len(self.manifest["profiles"]), 11)
        self.assertNotIn("layers", self.manifest)
        self.assertNotIn("furniture", self.manifest)

    def test_researcher_gender_count_and_identity_are_exact(self) -> None:
        researchers = [row for row in self.manifest["profiles"] if row["role"] == "researcher-appearance"]
        self.assertEqual(len(researchers), 10)
        self.assertEqual(sum(row["gender"] == "female" for row in researchers), 3)
        self.assertEqual(sum(row["gender"] == "male" for row in researchers), 7)
        self.assertEqual(len({row["id"] for row in self.manifest["profiles"]}), 11)
        self.assertEqual(len({row["displayName"] for row in self.manifest["profiles"]}), 11)

    def test_every_profile_preserves_g_core_and_rig_rest_but_has_unique_appearance(self) -> None:
        base = self.manifest["baseStructure"]
        self.assertEqual(base["candidateId"], "G-connected-human")
        self.assertEqual(base["revision"], "r04")
        self.assertEqual(base["meshSha256"], "50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F")
        self.assertEqual(base["rigRestSha256"], "E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F")
        self.assertEqual(len({row["appearanceMeshSha256"] for row in self.manifest["profiles"]}), 11)
        self.assertEqual(len({row["materialProfileSha256"] for row in self.manifest["profiles"]}), 11)
        for row in self.manifest["profiles"]:
            self.assertEqual(row["rigRestSha256"], base["rigRestSha256"])
            self.assertTrue(row["coreVertexMaskPreserved"])
            self.assertEqual(row["coreVertexCount"], 5742)

    def test_all_176_actor_pngs_are_hash_locked_rgba_and_exact_scale(self) -> None:
        representations = [
            rep
            for profile in self.manifest["profiles"]
            for frame in profile["frames"]
            for rep in frame["representations"]
        ]
        self.assertEqual(len(representations), 11 * 8 * 2)
        for row in representations:
            path = REPO_ROOT / "public" / row["publicUrl"].lstrip("/")
            width, height, bit_depth, color_type = png_header(path)
            self.assertEqual([width, height], row["dimensions"])
            self.assertEqual((bit_depth, color_type), (8, 6))
            self.assertEqual(sha256(path), row["sha256"])

    def test_every_frame_passes_contacts_gaze_scale_collision_and_alpha_continuity(self) -> None:
        self.assertEqual(self.validation["status"], "technical-pass-awaiting-user-sit-work-appearance-review")
        self.assertTrue(all(self.validation["checks"].values()))
        self.assertEqual(len(self.validation["profiles"]), 11)
        for profile in self.validation["profiles"]:
            self.assertEqual(len(profile["frames"]), 8)
            for frame in profile["frames"]:
                self.assertLessEqual(max(abs(v) for v in frame["contactResidualsBU"].values()), 0.005)
                self.assertLessEqual(frame["gaze"]["angleDegrees"], 5.75)
                self.assertTrue(frame["gaze"]["rayHitsEvaluatedMonitorRegion"])
                self.assertEqual(frame["nonAllowedCollision"]["objectPairCount"], 0)
                self.assertTrue(frame["allPoseBoneScalesUnit"])
                self.assertTrue(frame["semanticJointContinuity"]["pass"])
                self.assertEqual(frame["rasterContinuityActual1x"]["componentCount8"], 1)
                self.assertEqual(frame["rasterContinuityActual1x"]["largestComponentFraction8"], 1.0)

    def test_review_sheet_and_validation_are_hash_locked(self) -> None:
        review = self.manifest["review"]
        review_path = REPO_ROOT / "public" / review["publicUrl"].lstrip("/")
        self.assertEqual(sha256(review_path), review["sha256"])
        self.assertEqual(list(png_header(review_path)[:2]), review["dimensions"])
        self.assertEqual(self.manifest["technicalAcceptance"]["validationSha256"], sha256(VALIDATION))


if __name__ == "__main__":
    unittest.main()
