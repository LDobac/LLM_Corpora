from __future__ import annotations

import hashlib
import json
import math
import struct
import unittest
from pathlib import Path
from typing import Any


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r02"
MAIN_MANIFEST = PUBLIC_ROOT / "character-appearance-pool-r02.manifest.json"
RESEARCH_MANIFEST = PUBLIC_ROOT / "character-appearance-pool-r02.research-seat-clips.json"
VALIDATION = PUBLIC_ROOT / "character-appearance-pool-r02.technical-validation.json"
CURRENT_MANIFEST = (
    REPO_ROOT
    / "public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json"
)

STATION_SOCKET_NAMES = {
    "seat-surface", "backrest-contact", "floor.L", "floor.R", "keyboard.L",
    "keyboard.R", "monitor-target", "monitor-screen-normal", "composition-depth",
}
ACTOR_SOCKET_NAMES = {
    "root", "pelvis-seat", "back-contact", "sole.L", "sole.R", "palm.L", "palm.R",
    "gaze-origin", "gaze-forward", "actor-depth",
}
FORBIDDEN_POSITIONING_FIELDS = {"offset1x", "displayOrigin1x", "frameGroundLineRatio"}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


def recursively_assert_no_forbidden_fields(test: unittest.TestCase, value: Any) -> None:
    if isinstance(value, dict):
        test.assertTrue(FORBIDDEN_POSITIONING_FIELDS.isdisjoint(value), value)
        for child in value.values():
            recursively_assert_no_forbidden_fields(test, child)
    elif isinstance(value, list):
        for child in value:
            recursively_assert_no_forbidden_fields(test, child)


def rigid_o090(point: list[float]) -> list[float]:
    return [point[1], 2.0 - point[0], point[2]]


class CharacterAppearancePoolR02Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not MAIN_MANIFEST.is_file():
            if not CURRENT_MANIFEST.is_file():
                raise FileNotFoundError(CURRENT_MANIFEST)
            raise unittest.SkipTest(
                "r02 authoring export was intentionally pruned after the r03 atlas derivation; "
                "regenerate it before running its deep authoring validation"
            )
        cls.main = json.loads(MAIN_MANIFEST.read_text(encoding="utf-8"))
        cls.research = json.loads(RESEARCH_MANIFEST.read_text(encoding="utf-8"))
        cls.validation = json.loads(VALIDATION.read_text(encoding="utf-8"))

    def test_main_manifest_is_runtime_accepted_and_uses_approved_authorities(self) -> None:
        self.assertEqual(self.main["schemaVersion"], 2)
        self.assertEqual(self.main["packageRevision"], "character-appearance-pool-r02")
        self.assertEqual(self.main["status"], "runtime-accepted")
        self.assertTrue(self.main["runtimeAccepted"])
        self.assertEqual(self.main["identityAuthority"]["stableAssetId"], "character/appearance-thumbnails")
        self.assertEqual(self.main["identityAuthority"]["packageRevision"], "character-thumbnails-r01")
        self.assertEqual(self.main["identityAuthority"]["sourceFormAuthority"], "approved Character C")
        self.assertEqual(self.main["baseStructure"]["candidateId"], "B-bridge-bay-selected")
        self.assertEqual(self.main["baseStructure"]["headCount"], 2.58)
        self.assertEqual(self.main["workstationAuthority"], {
            "stableAssetId": "furniture/research-seat",
            "packageRevision": "bridge-bay-r02p01",
            "candidateKey": "furniture/research-seat.bridge-bay-r02p01",
            "sourceBlendSha256": "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526",
        })
        self.assertEqual(self.main["founderWorkstationAuthority"], {
            "stableAssetId": "equipment/personal-pc-desk",
            "packageRevision": "personal-pc-desk-r03",
            "sourceBlendSha256": "B9F5D672C2F51D0F272713FD533E6CA6D2AC0F872C643A4DB55C7B26BAEA1337",
            "stationSocketSource": "personal-pc-desk-r03.manifest.json#workstationAttachmentProfile.payload.fixedStationSocketsWorldBU",
        })
        self.assertEqual(self.main["clipContract"], {
            "state": "work", "semanticName": "sit-work", "frameCount": 8,
            "fps": 8, "repeat": -1, "actorOnly": True,
            "furnitureMutationAllowed": False,
        })

    def test_all_eleven_profiles_have_socketed_eight_frame_back_clips(self) -> None:
        self.assertEqual(len(self.main["profiles"]), 11)
        for profile in self.main["profiles"]:
            self.assertEqual(len(profile["frames"]), 8)
            for index, frame in enumerate(profile["frames"]):
                self.assertEqual(frame["frameIndex"], index)
                self.assertEqual(set(frame["actorSockets1x"]), ACTOR_SOCKET_NAMES)
                self.assertEqual({rep["resolution"] for rep in frame["representations"]}, {"1x", "2x"})

    def test_profile_identity_is_visible_in_unique_frame_zero_renders(self) -> None:
        back_hashes = {
            next(rep for rep in profile["frames"][0]["representations"] if rep["resolution"] == "2x")["sha256"]
            for profile in self.main["profiles"]
        }
        self.assertEqual(len(back_hashes), 11)
        for orientation in ("o000", "o090"):
            hashes = {
                next(
                    rep for rep in next(clip for clip in profile["clips"] if clip["orientation"] == orientation)["frames"][0]["representations"]
                    if rep["resolution"] == "2x"
                )["sha256"]
                for profile in self.research["profiles"]
            }
            self.assertEqual(len(hashes), 10, orientation)

    def test_runtime_records_dark_thumbnail_colored_hair_and_distinct_textured_geometry(self) -> None:
        profiles = {profile["id"]: profile for profile in self.main["profiles"]}
        for profile in profiles.values():
            lookdev = profile["hairLookdev"]
            self.assertEqual(lookdev["sourceColor"], profile["colors"]["hair"])
            self.assertGreaterEqual(lookdev["roughness"], 0.90)
            self.assertEqual(lookdev["iorLevel"], 0.0)
            self.assertEqual(lookdev["coatWeight"], 0.0)
            self.assertEqual(lookdev["sheenWeight"], 0.0)
        self.assertEqual(
            profiles["researcher-lim-sion"]["hairGeometryPolicy"]["family"],
            "low-tapered-spiky-tufts",
        )
        self.assertFalse(
            profiles["researcher-lim-sion"]["hairGeometryPolicy"]["roundSilhouettePiecesAllowed"]
        )
        self.assertEqual(
            profiles["researcher-park-junho"]["hairGeometryPolicy"]["family"],
            "round-curled-clusters",
        )
        self.assertTrue(self.validation["checks"]["allProfilesUseDarkLowSpecularThumbnailHair"])
        self.assertTrue(self.validation["checks"]["texturedHairUsesLowTaperedSpikyTufts"])

    def test_research_manifest_exposes_exact_semantic_station_contract(self) -> None:
        self.assertEqual(self.research["schemaVersion"], 2)
        self.assertEqual(self.research["packageRevision"], "character-appearance-pool-r02")
        self.assertEqual(self.research["status"], "runtime-accepted")
        self.assertTrue(self.research["runtimeAccepted"])
        self.assertTrue(self.research["actorOnly"])
        self.assertFalse(self.research["furnitureMutationAllowed"])
        authority = self.research["workstationAuthority"]
        self.assertEqual(authority["stableAssetId"], "furniture/research-seat")
        self.assertEqual(authority["packageRevision"], "bridge-bay-r02p01")
        self.assertEqual(authority["candidateKey"], "furniture/research-seat.bridge-bay-r02p01")
        self.assertEqual(authority["sourceBlendSha256"], "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526")
        self.assertEqual(set(self.research["orientations"]), {"o000", "o090"})
        for orientation, row in self.research["orientations"].items():
            self.assertIn(row["direction"], {"right", "left"})
            self.assertEqual(len(row["workstationForwardWorldDirection"]), 2)
            self.assertEqual(len(row["stationDisplayOrigin1x"]), 2)
            self.assertEqual(set(row["stationSockets1x"]), STATION_SOCKET_NAMES, orientation)
        recursively_assert_no_forbidden_fields(self, self.research)

    def test_ten_researchers_have_both_socketed_orientation_clips(self) -> None:
        self.assertEqual(len(self.research["profiles"]), 10)
        for profile in self.research["profiles"]:
            self.assertEqual({clip["orientation"] for clip in profile["clips"]}, {"o000", "o090"})
            for clip in profile["clips"]:
                self.assertEqual(len(clip["frames"]), 8)
                for index, frame in enumerate(clip["frames"]):
                    self.assertEqual(frame["frameIndex"], index)
                    self.assertEqual(set(frame["actorSockets1x"]), ACTOR_SOCKET_NAMES)
                    self.assertEqual(len(frame["representations"]), 2)

    def test_every_clip_has_observable_animation_while_contacts_stay_bound(self) -> None:
        clips = [
            profile["frames"] for profile in self.main["profiles"]
        ] + [
            clip["frames"] for profile in self.research["profiles"] for clip in profile["clips"]
        ]
        for frames in clips:
            two_x_hashes = {
                next(rep for rep in frame["representations"] if rep["resolution"] == "2x")["sha256"]
                for frame in frames
            }
            self.assertGreaterEqual(len(two_x_hashes), 4)
            for socket_name in ("pelvis-seat", "back-contact", "sole.L", "sole.R", "palm.L", "palm.R"):
                points = {tuple(frame["actorSockets1x"][socket_name]) for frame in frames}
                self.assertEqual(len(points), 1, socket_name)

    def test_all_496_runtime_pngs_are_hash_locked_rgba_and_exact_scale(self) -> None:
        main_representations = [
            rep
            for profile in self.main["profiles"]
            for frame in profile["frames"]
            for rep in frame["representations"]
        ]
        research_representations = [
            rep
            for profile in self.research["profiles"]
            for clip in profile["clips"]
            for frame in clip["frames"]
            for rep in frame["representations"]
        ]
        representations = main_representations + research_representations
        self.assertEqual(len(representations), 11 * 8 * 2 + 10 * 2 * 8 * 2)
        for row in representations:
            path = REPO_ROOT / "public" / row["publicUrl"].lstrip("/")
            width, height, bit_depth, color_type = png_header(path)
            self.assertEqual([width, height], row["dimensions"])
            self.assertEqual((bit_depth, color_type), (8, 6))
            self.assertEqual(sha256(path), row["sha256"])

    def test_validation_proves_rigid_orientation_contacts_and_natural_scale(self) -> None:
        self.assertEqual(self.validation["status"], "technical-pass")
        self.assertTrue(all(self.validation["checks"].values()))
        self.assertEqual(self.validation["proportions"]["headCount"], 2.58)
        self.assertEqual(self.validation["proportions"]["policy"], "stylized-adult-2.5-to-3-heads")
        self.assertEqual(len(self.validation["profiles"]), 11)
        for profile in self.validation["profiles"]:
            expected_orientations = {"back"} if profile["role"] == "founder" else {"o000", "o090"}
            self.assertEqual(set(profile["orientations"]), expected_orientations)
            for orientation in profile["orientations"].values():
                self.assertEqual(len(orientation["frames"]), 8)
                for frame in orientation["frames"]:
                    self.assertLessEqual(max(frame["contactResidualsBU"].values()), 0.005)
                    self.assertLessEqual(frame["gaze"]["angleDegrees"], 6.0)
                    self.assertEqual(frame["nonAllowedCollision"]["objectPairCount"], 0)
                    self.assertTrue(frame["allPoseBoneScalesUnit"])
                motion_signals = {
                    tuple(frame["actorSocketsWorldBU"]["gaze-origin"])
                    for frame in orientation["frames"]
                }
                self.assertGreaterEqual(len(motion_signals), 4)
            if profile["role"] == "researcher-appearance":
                source_frames = profile["orientations"]["o000"]["frames"]
                target_frames = profile["orientations"]["o090"]["frames"]
                for source_frame, target_frame in zip(source_frames, target_frames):
                    self.assertEqual(source_frame["frameIndex"], target_frame["frameIndex"])
                    for name, source_socket in source_frame["actorSocketsWorldBU"].items():
                        target_socket = target_frame["actorSocketsWorldBU"][name]
                        if name in {"gaze-forward"}:
                            expected = [source_socket[1], -source_socket[0], source_socket[2]]
                        else:
                            expected = rigid_o090(source_socket)
                        self.assertLessEqual(math.dist(expected, target_socket), 1e-8, f"{profile['id']} {name}")
        rigid = self.validation["rigidOrientationProof"]
        for name, source in rigid["o000WorldSockets"].items():
            target = rigid["o090WorldSockets"][name]
            expected = [source[1], -source[0], source[2]] if name == "gaze-forward" else rigid_o090(source)
            self.assertLessEqual(math.dist(expected, target), 1e-8, name)

    def test_review_pairs_every_thumbnail_with_r02_identity_and_work_composite(self) -> None:
        review = self.main["review"]
        review_path = REPO_ROOT / "public" / review["publicUrl"].lstrip("/")
        self.assertEqual(sha256(review_path), review["sha256"])
        self.assertEqual(list(png_header(review_path)[:2]), review["dimensions"])
        self.assertEqual(len(review["profilePairs"]), 11)
        for pair in review["profilePairs"]:
            self.assertIn("thumbnailSha256", pair)
            self.assertIn("identityRenderSha256", pair)
            self.assertIn("workCompositeSha256", pair)


if __name__ == "__main__":
    unittest.main()
