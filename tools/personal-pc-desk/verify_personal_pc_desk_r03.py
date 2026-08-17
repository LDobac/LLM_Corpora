"""Re-verify the review-gated personal-PC desk R03 package."""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03"
MANIFEST_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.technical-validation.json"
G_BLEND = DOCS_ROOT / "assets/work/drafts/3d/character-p1-reopen/character-c_p1-G-connected-human_draft-unapproved_r04.blend"
G_BLEND_SHA256 = "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D"
G_MESH_SHA256 = "50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F"
G_RIG_REST_SHA256 = "E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F"

R02_LOCKS = {
    "personal-pc-desk_o000_chair-in_1x.png": "B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A",
    "personal-pc-desk_o000_chair-in_2x.png": "7CD3E25CF62D0873E34E7B23A22D13E4B635A828E684FC4FF3CD00A602C01531",
    "personal-pc-desk_o000_static_1x.png": "62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53",
    "personal-pc-desk_o000_static_2x.png": "67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74",
    "personal-pc-desk-r02.manifest.json": "DFE325F60E3C69A713F8039E7A9791AE17493BAA552AD97B328DBDE20F7FDAD7",
    "personal-pc-desk-r02.technical-validation.json": "40F831C03D718C78731C03827030665D74B0D4F6323F82D9637812824336E699",
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def stable_hash(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


def public_path(url: str) -> Path:
    return REPO_ROOT / "public" / url.lstrip("/")


def vector_subtract(left: list[float], right: list[float]) -> list[float]:
    return [a - b for a, b in zip(left, right)]


def dot(left: list[float], right: list[float]) -> float:
    return sum(a * b for a, b in zip(left, right))


def magnitude(vector: list[float]) -> float:
    return math.sqrt(dot(vector, vector))


def normalize(vector: list[float]) -> list[float]:
    length = magnitude(vector)
    if length <= 1e-12:
        raise ValueError("cannot normalize a zero-length vector")
    return [value / length for value in vector]


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []

    if not (
        manifest.get("recordType") == "personal-pc-desk-semantic-character-package"
        and manifest.get("packageRevision") == "personal-pc-desk-r03"
        and manifest.get("stableAssetId") == "equipment/personal-pc-desk"
        and manifest.get("orientation") == "o000"
    ):
        errors.append("manifest identity")
    if manifest.get("status") != "candidate-awaiting-user-work-pose-visual-review" or manifest.get("runtimeAccepted") is not False:
        errors.append("candidate visual gate")
    if sha256(G_BLEND) != G_BLEND_SHA256:
        errors.append("approved G source hash")

    attachment = manifest.get("actorAttachment", {})
    clip = manifest.get("actorWorkClip", {})
    authority = attachment.get("characterAuthority", {})
    if authority != clip.get("characterAuthority") or not (
        authority.get("stableAssetId") == "pilot/character-c-3d-structure"
        and authority.get("revision") == "r04"
        and authority.get("candidateId") == "G-connected-human"
        and authority.get("sourceBlendSha256") == G_BLEND_SHA256
        and authority.get("meshSha256") == G_MESH_SHA256
        and authority.get("rigRestSha256") == G_RIG_REST_SHA256
    ):
        errors.append("cross-locked G authority")
    for key in ("poseProfileId", "poseProfileRevision", "poseProfileSha256"):
        if attachment.get(key) != clip.get(key):
            errors.append(f"pose profile cross-lock {key}")
    profile = manifest.get("poseProfile", {})
    if profile.get("sha256") != stable_hash(profile.get("payload")) or profile.get("sha256") != attachment.get("poseProfileSha256"):
        errors.append("canonical pose-profile hash")
    workstation = manifest.get("workstationAttachmentProfile", {})
    if workstation.get("sha256") != stable_hash(workstation.get("payload")):
        errors.append("canonical workstation-profile hash")
    if manifest.get("workstationAuthority") != attachment.get("workstationAuthority"):
        errors.append("workstation authority cross-lock")

    if attachment.get("bindingMode") != "paired-semantic-sockets" or "offset1x" in attachment or "displayOrigin1x" in attachment:
        errors.append("semantic binding without magic offset")
    if attachment.get("facing") != {"derivedDirection": "back", "worldVector": [0, 1], "rootYawDegrees": 180}:
        errors.append("derived +Y back facing")
    if manifest.get("semanticComposition", {}).get("layerOrder") != ["static", "actor", "chair-in"]:
        errors.append("semantic layer order")
    if len(manifest.get("hitPolygon1x", [])) != 4 or len(manifest.get("depthAnchor1x", [])) != 2:
        errors.append("selection/depth anchors")
    if manifest.get("shadow", {}).get("bakedIntoLayers") is not False:
        errors.append("shadow contract")

    station_ids = {
        "seat-surface", "backrest-contact", "floor.L", "floor.R", "keyboard.L", "keyboard.R",
        "monitor-target", "monitor-screen-normal", "composition-depth",
    }
    actor_ids = {
        "root", "pelvis-seat", "back-contact", "sole.L", "sole.R", "palm.L", "palm.R",
        "gaze-origin", "gaze-forward", "actor-depth",
    }
    if set(attachment.get("stationSockets1x", {})) != station_ids:
        errors.append("station socket exact set")
    frames = clip.get("frames", [])
    if len(frames) != 8 or [row.get("frameIndex") for row in frames] != list(range(8)):
        errors.append("eight-frame clip")
    if any(set(row.get("actorSockets1x", {})) != actor_ids for row in frames):
        errors.append("actor socket exact set")

    # Recompute semantic contacts and gaze from the serialized world sockets. This
    # deliberately does not import the builder, so builder-side pass flags cannot
    # substitute for fixed-station evidence in the published package.
    semantic_world = manifest.get("semanticSocketsWorldBU", {})
    station_world = semantic_world.get("station", {})
    fixed_station = workstation.get("payload", {}).get("fixedStationSocketsWorldBU", {})
    actor_world_frames = semantic_world.get("actorFrames", [])
    validation_frames = validation.get("frames", [])
    if station_world != fixed_station:
        errors.append("fixed station world socket cross-lock")
    if len(actor_world_frames) != 8 or len(validation_frames) != 8:
        errors.append("world socket evidence frame count")
    else:
        contact_pairs = {
            "pelvis-seat": "seat-surface",
            "back-contact": "backrest-contact",
            "sole.L": "floor.L",
            "sole.R": "floor.R",
            "palm.L": "keyboard.L",
            "palm.R": "keyboard.R",
        }
        monitor_region = workstation.get("payload", {}).get("socketRegionsWorldBU", {}).get("monitor-target", {})
        try:
            monitor_target = fixed_station["monitor-target"]["position"]
            screen_normal = normalize(fixed_station["monitor-screen-normal"]["vector"])
            for actor_record, evidence in zip(actor_world_frames, validation_frames):
                frame_index = evidence.get("frameIndex")
                if actor_record.get("frameIndex") != frame_index:
                    errors.append(f"frame {frame_index} world socket index")
                    continue
                actor_world = actor_record.get("actor", {})
                if evidence.get("actorSocketsWorldBU") != actor_world:
                    errors.append(f"frame {frame_index} actor world socket cross-lock")
                if evidence.get("stationSocketsWorldBU") != fixed_station:
                    errors.append(f"frame {frame_index} moving station socket")
                for actor_id, station_id in contact_pairs.items():
                    residual = magnitude(vector_subtract(
                        actor_world[actor_id]["position"], fixed_station[station_id]["position"]
                    ))
                    reported = evidence.get("contactResidualsBU", {}).get(actor_id)
                    if residual > 0.005 or reported is None or abs(residual - reported) > 1e-6:
                        errors.append(f"frame {frame_index} recomputed {actor_id} contact")

                gaze_origin = actor_world["gaze-origin"]["position"]
                gaze_forward = normalize(actor_world["gaze-forward"]["vector"])
                target_direction = normalize(vector_subtract(monitor_target, gaze_origin))
                gaze_angle = math.degrees(math.acos(max(-1.0, min(1.0, dot(gaze_forward, target_direction)))))
                incidence = math.degrees(math.acos(max(-1.0, min(1.0, -dot(gaze_forward, screen_normal)))))
                denominator = dot(gaze_forward, screen_normal)
                if abs(denominator) <= 1e-12:
                    errors.append(f"frame {frame_index} gaze parallel to monitor")
                    continue
                ray_distance = dot(vector_subtract(monitor_target, gaze_origin), screen_normal) / denominator
                intersection = [gaze_origin[index] + ray_distance * gaze_forward[index] for index in range(3)]
                ray_hits_region = (
                    ray_distance > 0.0
                    and monitor_region["min"][0] <= intersection[0] <= monitor_region["max"][0]
                    and monitor_region["min"][1] <= intersection[2] <= monitor_region["max"][1]
                )
                if gaze_angle > 5.75 or incidence > 15.0 or not ray_hits_region:
                    errors.append(f"frame {frame_index} recomputed gaze")
        except (KeyError, TypeError, ValueError, ZeroDivisionError) as error:
            errors.append(f"world socket evidence malformed: {error}")

    representations = [
        representation
        for layer in manifest.get("layers", [])
        for representation in layer.get("representations", [])
    ] + [
        representation
        for frame in frames
        for representation in frame.get("representations", [])
    ]
    if len(representations) != 20:
        errors.append(f"runtime representation count {len(representations)}")
    for row in representations:
        path = public_path(row["publicUrl"])
        if not path.exists():
            errors.append(f"missing representation {path}")
            continue
        width, height, bit_depth, color_type = png_header(path)
        if [width, height] != row["dimensions"] or (bit_depth, color_type) != (8, 6):
            errors.append(f"PNG contract {path.name}")
        if sha256(path) != row["sha256"]:
            errors.append(f"PNG hash {path.name}")

    acceptance = manifest.get("technicalAcceptance", {})
    if not (
        acceptance.get("status") == "pass"
        and public_path(acceptance.get("validationPublicUrl", "")) == VALIDATION_PATH
        and acceptance.get("validationSha256") == sha256(VALIDATION_PATH)
    ):
        errors.append("technical acceptance integrity chain")
    if validation.get("status") != "technical-pass-awaiting-user-work-pose-visual-review" or validation.get("runtimeAccepted") is not False:
        errors.append("validation status boundary")
    if not all(validation.get("checks", {}).values()):
        errors.append("build-time checks")
    if len(validation.get("frames", [])) != 8:
        errors.append("validation frame count")
    for row in validation.get("frames", []):
        if max(abs(value) for value in row["contactResidualsBU"].values()) > 0.005:
            errors.append(f"frame {row['frameIndex']} contact residual")
        gaze = row["gaze"]
        incidence = math.degrees(math.acos(max(-1.0, min(1.0, -gaze["screenNormalDot"]))))
        if gaze["angleDegrees"] > 5.75 or incidence > 15.0 or not gaze["rayHitsEvaluatedMonitorRegion"]:
            errors.append(f"frame {row['frameIndex']} gaze")
        if row["nonAllowedCollision"]["objectPairCount"] != 0:
            errors.append(f"frame {row['frameIndex']} collision")
        if not row["allPoseBoneScalesUnit"] or not row["semanticJointContinuity"]["pass"]:
            errors.append(f"frame {row['frameIndex']} rig continuity")
        raster = row["rasterContinuityActual1x"]
        if raster["componentCount8"] != 1 or raster["largestComponentFraction8"] != 1.0 or raster["eroded1pxLargestComponentFraction8"] < 0.65:
            errors.append(f"frame {row['frameIndex']} raster continuity")

    review = manifest.get("review", {})
    for key in ("actual1xComposite", "actual1xAnchorOverlay", "reviewSheet"):
        row = review.get(key, {})
        path = public_path(row.get("publicUrl", ""))
        if not path.exists() or sha256(path) != row.get("sha256"):
            errors.append(f"review artifact {key}")
    sheet = review.get("reviewSheet", {})
    if sheet.get("actual1xPanelsUnscaled") is not True or sheet.get("nearestEnlargementScale") != 4:
        errors.append("review sheet scaling disclosure")

    r02_root = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r02"
    for name, expected in R02_LOCKS.items():
        path = r02_root / name
        if not path.exists() or sha256(path) != expected:
            errors.append(f"immutable r02 drift {name}")

    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "validationSha256": sha256(VALIDATION_PATH),
        "poseProfileSha256": attachment.get("poseProfileSha256"),
        "workstationAttachmentProfileSha256": manifest.get("workstationAuthority", {}).get("attachmentProfileSha256"),
        "frameCount": len(frames),
        "nonAllowedCollisionPairs": sum(row["nonAllowedCollision"]["objectPairCount"] for row in validation.get("frames", [])),
        "runtimeAccepted": manifest.get("runtimeAccepted"),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
