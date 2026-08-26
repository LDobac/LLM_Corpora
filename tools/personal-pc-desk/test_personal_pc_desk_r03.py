from __future__ import annotations

import hashlib
import json
import math
import struct
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03"
MANIFEST = PUBLIC_ROOT / "personal-pc-desk-r03.manifest.json"
VALIDATION = PUBLIC_ROOT / "personal-pc-desk-r03.technical-validation.json"
CURRENT_ITEM_ATLAS = REPO_ROOT / "public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json"
APPROVED_G_SHA256 = "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D"
APPROVED_G_MESH_SHA256 = "50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F"
APPROVED_G_RIG_REST_SHA256 = "E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


def vector_subtract(left: list[float], right: list[float]) -> list[float]:
    return [a - b for a, b in zip(left, right)]


def dot(left: list[float], right: list[float]) -> float:
    return sum(a * b for a, b in zip(left, right))


def magnitude(vector: list[float]) -> float:
    return math.sqrt(dot(vector, vector))


def normalize(vector: list[float]) -> list[float]:
    length = magnitude(vector)
    return [value / length for value in vector]


class PersonalPcDeskR03Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not MANIFEST.is_file():
            if not CURRENT_ITEM_ATLAS.is_file():
                raise FileNotFoundError(CURRENT_ITEM_ATLAS)
            raise unittest.SkipTest(
                "personal-PC authoring export was intentionally pruned after item-atlas derivation; "
                "regenerate it before running its deep authoring validation"
            )
        cls.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        cls.validation = json.loads(VALIDATION.read_text(encoding="utf-8"))

    def test_candidate_gate_and_back_facing_are_explicit(self) -> None:
        self.assertEqual(self.manifest["status"], "candidate-awaiting-user-work-pose-visual-review")
        self.assertFalse(self.manifest["runtimeAccepted"])
        facing = self.manifest["actorAttachment"]["facing"]
        self.assertEqual(facing["derivedDirection"], "back")
        self.assertEqual(facing["worldVector"], [0, 1])
        self.assertEqual(facing["rootYawDegrees"], 180)

    def test_exact_approved_g_authority_is_cross_locked(self) -> None:
        station = self.manifest["actorAttachment"]["characterAuthority"]
        clip = self.manifest["actorWorkClip"]["characterAuthority"]
        self.assertEqual(station, clip)
        self.assertEqual(station["stableAssetId"], "pilot/character-c-3d-structure")
        self.assertEqual(station["candidateId"], "G-connected-human")
        self.assertEqual(station["sourceBlendSha256"], APPROVED_G_SHA256)
        self.assertEqual(station["meshSha256"], APPROVED_G_MESH_SHA256)
        self.assertEqual(station["rigRestSha256"], APPROVED_G_RIG_REST_SHA256)

    def test_semantic_binding_has_no_magic_screen_offset(self) -> None:
        attachment = self.manifest["actorAttachment"]
        self.assertEqual(attachment["bindingMode"], "paired-semantic-sockets")
        self.assertNotIn("offset1x", attachment)
        self.assertNotIn("displayOrigin1x", attachment)
        self.assertEqual(
            set(attachment["stationSockets1x"]),
            {
                "seat-surface", "backrest-contact", "floor.L", "floor.R",
                "keyboard.L", "keyboard.R", "monitor-target",
                "monitor-screen-normal", "composition-depth",
            },
        )
        self.assertEqual(
            set(self.manifest["actorWorkClip"]["frames"][0]["actorSockets1x"]),
            {
                "root", "pelvis-seat", "back-contact", "sole.L", "sole.R",
                "palm.L", "palm.R", "gaze-origin", "gaze-forward", "actor-depth",
            },
        )

    def test_work_clip_is_eight_frame_shared_canvas_animation(self) -> None:
        clip = self.manifest["actorWorkClip"]
        self.assertEqual(clip["poseProfileId"], self.manifest["actorAttachment"]["poseProfileId"])
        self.assertEqual(clip["poseProfileRevision"], self.manifest["actorAttachment"]["poseProfileRevision"])
        self.assertEqual(clip["poseProfileSha256"], self.manifest["actorAttachment"]["poseProfileSha256"])
        self.assertEqual(len(clip["frames"]), 8)
        self.assertEqual([frame["frameIndex"] for frame in clip["frames"]], list(range(8)))
        self.assertEqual(self.manifest["semanticComposition"]["layerOrder"], ["static", "actor", "chair-in"])
        for frame in clip["frames"]:
            self.assertEqual([row["resolution"] for row in frame["representations"]], ["1x", "2x"])

    def test_every_runtime_png_is_rgba8_hash_locked_and_exact_scale(self) -> None:
        rows = [
            representation
            for layer in self.manifest["layers"]
            for representation in layer["representations"]
        ] + [
            representation
            for frame in self.manifest["actorWorkClip"]["frames"]
            for representation in frame["representations"]
        ]
        self.assertEqual(len(rows), 20)
        for row in rows:
            path = REPO_ROOT / "public" / row["publicUrl"].lstrip("/")
            width, height, bit_depth, color_type = png_header(path)
            self.assertEqual([width, height], row["dimensions"])
            self.assertEqual((bit_depth, color_type), (8, 6))
            self.assertEqual(sha256(path), row["sha256"])

    def test_all_frames_pass_actual_contacts_gaze_scale_and_collision(self) -> None:
        self.assertEqual(self.validation["status"], "technical-pass-awaiting-user-work-pose-visual-review")
        self.assertTrue(all(self.validation["checks"].values()))
        self.assertEqual(len(self.validation["frames"]), 8)
        for frame in self.validation["frames"]:
            self.assertLessEqual(max(abs(value) for value in frame["contactResidualsBU"].values()), 0.005)
            self.assertGreaterEqual(frame["gaze"]["dot"], 0.995)
            self.assertLessEqual(frame["gaze"]["angleDegrees"], 5.75)
            incidence = math.degrees(math.acos(-frame["gaze"]["screenNormalDot"]))
            self.assertLessEqual(incidence, 15.0)
            self.assertTrue(frame["gaze"]["rayHitsEvaluatedMonitorRegion"])
            self.assertEqual(frame["nonAllowedCollision"]["objectPairCount"], 0)
            self.assertTrue(frame["allPoseBoneScalesUnit"])
            self.assertTrue(frame["semanticJointContinuity"]["pass"])
            self.assertEqual(frame["rasterContinuityActual1x"]["componentCount8"], 1)
            self.assertEqual(frame["rasterContinuityActual1x"]["largestComponentFraction8"], 1.0)
            self.assertGreaterEqual(frame["rasterContinuityActual1x"]["eroded1pxLargestComponentFraction8"], 0.65)

    def test_world_socket_evidence_independently_recomputes_contacts_and_gaze(self) -> None:
        world = self.manifest["semanticSocketsWorldBU"]
        fixed_station = self.manifest["workstationAttachmentProfile"]["payload"]["fixedStationSocketsWorldBU"]
        self.assertEqual(world["station"], fixed_station)
        self.assertEqual(len(world["actorFrames"]), 8)

        contact_pairs = {
            "pelvis-seat": "seat-surface",
            "back-contact": "backrest-contact",
            "sole.L": "floor.L",
            "sole.R": "floor.R",
            "palm.L": "keyboard.L",
            "palm.R": "keyboard.R",
        }
        monitor_target = fixed_station["monitor-target"]["position"]
        screen_normal = normalize(fixed_station["monitor-screen-normal"]["vector"])
        monitor_region = self.manifest["workstationAttachmentProfile"]["payload"]["socketRegionsWorldBU"]["monitor-target"]

        for actor_record, evidence in zip(world["actorFrames"], self.validation["frames"]):
            self.assertEqual(actor_record["frameIndex"], evidence["frameIndex"])
            actor = actor_record["actor"]
            self.assertEqual(evidence["actorSocketsWorldBU"], actor)
            self.assertEqual(evidence["stationSocketsWorldBU"], fixed_station)

            for actor_id, station_id in contact_pairs.items():
                residual = magnitude(vector_subtract(actor[actor_id]["position"], fixed_station[station_id]["position"]))
                self.assertLessEqual(residual, 0.005)
                self.assertAlmostEqual(residual, evidence["contactResidualsBU"][actor_id], places=6)

            gaze_origin = actor["gaze-origin"]["position"]
            gaze_forward = normalize(actor["gaze-forward"]["vector"])
            target_direction = normalize(vector_subtract(monitor_target, gaze_origin))
            gaze_dot = max(-1.0, min(1.0, dot(gaze_forward, target_direction)))
            self.assertLessEqual(math.degrees(math.acos(gaze_dot)), 5.75)
            self.assertLessEqual(math.degrees(math.acos(max(-1.0, min(1.0, -dot(gaze_forward, screen_normal))))), 15.0)

            denominator = dot(gaze_forward, screen_normal)
            self.assertNotAlmostEqual(denominator, 0.0)
            distance = dot(vector_subtract(monitor_target, gaze_origin), screen_normal) / denominator
            self.assertGreater(distance, 0.0)
            intersection = [gaze_origin[index] + distance * gaze_forward[index] for index in range(3)]
            self.assertGreaterEqual(intersection[0], monitor_region["min"][0])
            self.assertLessEqual(intersection[0], monitor_region["max"][0])
            self.assertGreaterEqual(intersection[2], monitor_region["min"][1])
            self.assertLessEqual(intersection[2], monitor_region["max"][1])

    def test_actual_1x_visual_review_and_anchor_overlay_are_provenanced(self) -> None:
        review = self.manifest["review"]
        for key in ("actual1xComposite", "actual1xAnchorOverlay"):
            row = review[key]
            path = REPO_ROOT / "public" / row["publicUrl"].lstrip("/")
            self.assertEqual(png_header(path)[:2], (256, 205))
            self.assertEqual(sha256(path), row["sha256"])
        sheet = review["reviewSheet"]
        sheet_path = REPO_ROOT / "public" / sheet["publicUrl"].lstrip("/")
        self.assertEqual(png_header(sheet_path)[:2], tuple(sheet["dimensions"]))
        self.assertEqual(sha256(sheet_path), sheet["sha256"])
        self.assertTrue(sheet["actual1xPanelsUnscaled"])
        self.assertEqual(sheet["nearestEnlargementScale"], 4)

    def test_validation_integrity_chain_and_profile_hashes_are_closed(self) -> None:
        acceptance = self.manifest["technicalAcceptance"]
        self.assertEqual(acceptance["status"], "pass")
        self.assertEqual(acceptance["validationSha256"], sha256(VALIDATION))
        self.assertEqual(
            self.manifest["poseProfile"]["sha256"],
            hashlib.sha256(json.dumps(
                self.manifest["poseProfile"]["payload"], sort_keys=True, separators=(",", ":")
            ).encode("utf-8")).hexdigest().upper(),
        )
        self.assertEqual(
            self.manifest["workstationAttachmentProfile"]["sha256"],
            hashlib.sha256(json.dumps(
                self.manifest["workstationAttachmentProfile"]["payload"], sort_keys=True, separators=(",", ":")
            ).encode("utf-8")).hexdigest().upper(),
        )


if __name__ == "__main__":
    unittest.main()
