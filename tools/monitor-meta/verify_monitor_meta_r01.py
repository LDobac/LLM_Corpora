"""Independently verify the generated monitor-meta R01 runtime package."""

from __future__ import annotations

import hashlib
import json
import re
import struct
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "monitor-meta" / "r01"
MANIFEST_PATH = PUBLIC_ROOT / "monitor-meta-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "monitor-meta-r01.technical-validation.json"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
EXPECTED_APERTURE = {"x": 190, "y": 107, "width": 900, "height": 506}
EXPECTED_QUAD = [[190, 107], [1090, 107], [1090, 613], [190, 613]]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def rect_inside(inner: dict, outer: dict) -> bool:
    return (
        inner["x"] >= outer["x"]
        and inner["y"] >= outer["y"]
        and inner["x"] + inner["width"] <= outer["x"] + outer["width"] + 0.001
        and inner["y"] + inner["height"] <= outer["y"] + outer["height"] + 0.001
    )


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    prior = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    if manifest.get("schemaVersion") != "1.0.0" or manifest.get("recordType") != "monitor-meta-package":
        errors.append("manifest identity")
    if manifest.get("packageRevision") != "monitor-meta-r01" or manifest.get("status") != "first-pass-integrated":
        errors.append("revision/status")
    if manifest.get("authoritySha256") != AUTHORITY_SHA256:
        errors.append("authority")
    if manifest.get("logicalCanvas1x") != [1280, 720]:
        errors.append("logical canvas")
    if manifest.get("proceduralOverlay", {}).get("staticNoiseBaked") is not False:
        errors.append("static baked")
    if manifest.get("proceduralOverlay", {}).get("screenUiBaked") is not False:
        errors.append("ui baked")

    views = manifest.get("views", [])
    expected_views = ["monitor-close", "monitor-mid", "room-wide"]
    if [view.get("viewId") for view in views] != expected_views:
        errors.append("view order")
    distances: list[float] = []
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")
    representation_count = 0
    for view in views:
        view_id = view.get("viewId")
        camera = view.get("camera", {})
        if camera.get("lensMm") != manifest.get("cameraPath", {}).get("sharedLensMm"):
            errors.append(f"shared lens {view_id}")
        distances.append(camera.get("distanceFromScreen", 0.0))
        screen = view.get("screenRect1x", {})
        safe = view.get("safeAreaRect1x", {})
        if not rect_inside(safe, screen):
            errors.append(f"safe area {view_id}")
        if view_id == "monitor-close":
            if screen != EXPECTED_APERTURE or view.get("screenQuad1x") != EXPECTED_QUAD:
                errors.append("title aperture")
        representations = view.get("representations", [])
        representation_count += len(representations)
        pairs = {(record.get("state"), record.get("resolution")) for record in representations}
        if pairs != {(state, resolution) for state in ("live", "black") for resolution in ("1x", "2x")}:
            errors.append(f"representation pair {view_id}")
        live_hashes: dict[str, str] = {}
        black_hashes: dict[str, str] = {}
        for record in representations:
            path = REPO_ROOT / "public" / record["publicUrl"].lstrip("/")
            if not path.exists():
                errors.append(f"missing {path}")
                continue
            width, height, color_type = png_ihdr(path)
            expected_dimensions = [1280, 720] if record["resolution"] == "1x" else [2560, 1440]
            if [width, height] != expected_dimensions or record.get("dimensions") != expected_dimensions:
                errors.append(f"dimensions {path.name}")
            if color_type != 6:
                errors.append(f"rgba {path.name}")
            digest = sha256(path)
            if digest != record.get("sha256") or not sha_pattern.fullmatch(record.get("sha256", "")):
                errors.append(f"hash {path.name}")
            expected_scale = 1.0 if record["resolution"] == "1x" else 0.5
            if record.get("displayScale") != expected_scale:
                errors.append(f"display scale {path.name}")
            if record["state"] == "live":
                live_hashes[record["resolution"]] = digest
            else:
                black_hashes[record["resolution"]] = digest
        if any(live_hashes.get(resolution) == black_hashes.get(resolution) for resolution in ("1x", "2x")):
            errors.append(f"live black byte equality {view_id}")

    if representation_count != 12:
        errors.append(f"representation count {representation_count}")
    if len(distances) != 3 or not distances[0] < distances[1] < distances[2]:
        errors.append("dolly order")
    close_live = next(
        record
        for view in views if view["viewId"] == "monitor-close"
        for record in view["representations"]
        if record["state"] == "live" and record["resolution"] == "1x"
    )
    if close_live.get("publicUrl") != "/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png":
        errors.append("title 1x URL")
    if close_live.get("textureKey") != "llm.presentation::monitor-meta/room::monitor-meta-r01::1x":
        errors.append("title 1x key")
    if prior.get("status") != "pass" or not all(prior.get("checks", {}).values()):
        errors.append("build-time validation")
    if prior.get("titleApertureCalibration", {}).get("maxErrorPixels1x", 999.0) > 0.01:
        errors.append("measured title aperture")

    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "representationCount": representation_count,
        "viewCount": len(views),
        "titleAperture1x": EXPECTED_APERTURE,
        "titleApertureMaxErrorPixels1x": prior.get("titleApertureCalibration", {}).get("maxErrorPixels1x"),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
