"""Re-verify the immutable personal-pc-desk R02 o000 runtime package."""

from __future__ import annotations

import hashlib
import json
import struct
import sys
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
TOOLS_ROOT = SCRIPT_DIR.parent
if str(TOOLS_ROOT) not in sys.path:
    sys.path.insert(0, str(TOOLS_ROOT))

from provenance_relocation import provenance_file_matches  # noqa: E402

PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / "personal-pc-desk" / "r02"
MANIFEST_PATH = PUBLIC_ROOT / "personal-pc-desk-r02.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "personal-pc-desk-r02.technical-validation.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_header(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    return struct.unpack(">IIBB", data[16:26])


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    if (
        manifest.get("recordType") != "personal-pc-desk-package"
        or manifest.get("packageRevision") != "personal-pc-desk-r02"
        or manifest.get("visualKey") != "personal-pc-desk"
        or manifest.get("stableAssetId") != "equipment/personal-pc-desk"
    ):
        errors.append("manifest identity")
    if manifest.get("orientation") != "o000":
        errors.append("canonical o000 orientation")
    expected_intent = {
        "chairAdjacentBoundary": "rear-y",
        "deskToChairWorldDirection": [0, -1],
        "chairToWorkSurfaceWorldDirection": [0, 1],
    }
    if manifest.get("orientationIntent") != expected_intent:
        errors.append("explicit o000 orientation intent")
    expected_attachment = {
        "offset1x": [-2, 13],
        "displayOrigin1x": [64, 112],
        "direction": "right",
        "state": "work",
        "layerOrder": ["static", "actor", "chair-in"],
    }
    if manifest.get("actorAttachment") != expected_attachment:
        errors.append("o000 actor attachment")
    if [entry.get("layer") for entry in manifest.get("layers", [])] != ["static", "chair-in"]:
        errors.append("composition layers")

    representations = [
        representation
        for layer in manifest.get("layers", [])
        for representation in layer.get("representations", [])
    ]
    if len(representations) != 4:
        errors.append(f"representation count {len(representations)}")
    for representation in representations:
        path = REPO_ROOT / "public" / representation["publicUrl"].lstrip("/")
        if not path.exists():
            errors.append(f"missing {path}")
            continue
        width, height, bit_depth, color_type = png_header(path)
        if [width, height] != representation["dimensions"]:
            errors.append(f"dimension mismatch {path}")
        if (bit_depth, color_type) != (8, 6):
            errors.append(f"not RGBA8 {path}")
        if sha256(path) != representation["sha256"]:
            errors.append(f"hash mismatch {path}")

    checks = validation.get("checks", {})
    if validation.get("status") != "pass" or not all(checks.values()):
        errors.append("build-time technical validation")
    geometry = validation.get("orientationGeometry", {})
    chair_center = geometry.get("chairCenterWorld", [])
    surface_center = geometry.get("workSurfaceCenterWorld", [])
    delta = geometry.get("deskToChairWorldDelta", [])
    if (
        checks.get("orientationMatchesExplicitO000Intent") is not True
        or len(chair_center) != 2
        or len(surface_center) != 2
        or len(delta) != 2
        or chair_center[1] >= surface_center[1]
        or delta[1] >= -0.5
    ):
        errors.append("o000 orientation geometry")
    source = validation.get("source", {})
    for label, path_key, hash_key in (
        ("blend", "blendFile", "blendSha256"),
        ("builder", "scriptFile", "scriptSha256"),
        ("base builder", "baseBuilderFile", "baseBuilderSha256"),
        ("manifest", "manifestFile", "manifestSha256"),
    ):
        if not provenance_file_matches(source.get(path_key), source.get(hash_key), REPO_ROOT):
            errors.append(f"{label} provenance hash")

    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "orientation": manifest.get("orientation"),
        "representationCount": len(representations),
        "actorAttachment": manifest.get("actorAttachment"),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
