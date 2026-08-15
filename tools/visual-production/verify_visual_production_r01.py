"""Re-verify the generated visual-production R01 package with Blender Python."""

from __future__ import annotations

import hashlib
import json
import re
import struct
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "visual-production" / "r01"
MANIFEST_PATH = PUBLIC_ROOT / "visual-production-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "visual-production-r01.technical-validation.json"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def representation_paths(manifest: dict) -> list[tuple[dict, Path]]:
    assets = manifest["facilityShells"] + manifest["placeables"] + manifest["serverAssets"] + [manifest["character"]]
    return [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in assets
        for representation in asset["representations"]
    ]


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    prior = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    records = representation_paths(manifest)
    errors: list[str] = []
    if manifest["schemaVersion"] != "1.0.0" or manifest["recordType"] != "visual-production-package":
        errors.append("manifest schema identity")
    if manifest["status"] != "first-pass-integrated":
        errors.append("manifest status")
    if manifest["authoritySha256"] != AUTHORITY_SHA256:
        errors.append("canonical authority")
    if len(records) != 40:
        errors.append(f"representation count {len(records)}")
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")
    by_asset: dict[str, list[dict]] = {}
    for representation, path in records:
        if not path.exists():
            errors.append(f"missing {path}")
            continue
        width, height, color_type = png_ihdr(path)
        if color_type != 6:
            errors.append(f"not RGBA {path}")
        if [width, height] != representation["dimensions"]:
            errors.append(f"dimension mismatch {path}")
        if sha256(path) != representation["sha256"] or not sha_pattern.fullmatch(representation["sha256"]):
            errors.append(f"hash mismatch {path}")
        stable_id = representation["textureKey"].split("::")[1]
        by_asset.setdefault(stable_id, []).append(representation)
    for stable_id, representations in by_asset.items():
        if {entry["resolution"] for entry in representations} != {"1x", "2x"}:
            errors.append(f"resolution pair {stable_id}")
            continue
        one_x = next(entry for entry in representations if entry["resolution"] == "1x")
        two_x = next(entry for entry in representations if entry["resolution"] == "2x")
        if two_x["dimensions"] != [one_x["dimensions"][0] * 2, one_x["dimensions"][1] * 2]:
            errors.append(f"2x pair dimensions {stable_id}")
    frames = [frame for animation in manifest["character"]["animations"] for frame in animation["frames"]]
    if sorted(frames) != list(range(96)):
        errors.append("character frame mapping")
    if prior["status"] != "pass" or not all(prior["checks"].values()):
        errors.append("build-time technical validation")
    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "representationCount": len(records),
        "assetPairCount": len(by_asset),
        "characterMappedFrames": len(frames),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
