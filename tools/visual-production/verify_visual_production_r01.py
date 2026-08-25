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
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_visual_production_r01.py"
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
    single_orientation_assets = manifest["facilityShells"] + manifest["serverAssets"] + [manifest["character"]]
    return [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in single_orientation_assets
        for representation in asset["representations"]
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation["representations"]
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
    rack_readability = prior.get("rackFrontReadability", {})
    if set(rack_readability) != {"expansion-rack", "high-density-rack"}:
        errors.append("rack front readability records")
    if prior.get("checks", {}).get("rackFrontFacesUnobstructed") is not True:
        errors.append("rack front readability check")
    for visual_key, by_orientation in rack_readability.items():
        if set(by_orientation) != {"o000", "o090"}:
            errors.append(f"rack front orientation records {visual_key}")
        for orientation, record in by_orientation.items():
            if (
                record.get("projectionMethod") != "evaluated-world-bounds-through-common-camera"
                or
                record.get("frontFaceCount", 0) <= 0
                or record.get("auxiliaryCount", 0) <= 0
                or record.get("blockingAuxiliaryNames") != []
                or record.get("frontFacesUnobstructed") is not True
            ):
                errors.append(f"blocked rack front {visual_key} {orientation}")
    rack_placeables = [entry for entry in manifest["placeables"] if entry["rotationPolicy"] == "furniture-orientations"]
    if {entry["visualKey"] for entry in rack_placeables} != {"basic-rack", "expansion-rack", "high-density-rack"}:
        errors.append("player-managed rack catalog")
    for rack in rack_placeables:
        if [entry["orientation"] for entry in rack["orientations"]] != ["o000", "o090"]:
            errors.append(f"rack orientation pair {rack['visualKey']}")
    validation_source = prior.get("source", {})
    if validation_source.get("manifestSha256") != sha256(MANIFEST_PATH):
        errors.append("validation manifest source hash")
    if validation_source.get("scriptSha256") != sha256(BUILD_SCRIPT_PATH):
        errors.append("validation build-script source hash")
    blend_value = validation_source.get("blendFile")
    blend_path = Path(blend_value) if isinstance(blend_value, str) else None
    if (
        blend_path is None
        or not blend_path.exists()
        or validation_source.get("blendSha256") != sha256(blend_path)
    ):
        errors.append("validation blend source hash")
    if len(records) != 46:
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
        pair_key = "::".join(representation["textureKey"].split("::")[:-1])
        by_asset.setdefault(pair_key, []).append(representation)
    for pair_key, representations in by_asset.items():
        if {entry["resolution"] for entry in representations} != {"1x", "2x"}:
            errors.append(f"resolution pair {pair_key}")
            continue
        one_x = next(entry for entry in representations if entry["resolution"] == "1x")
        two_x = next(entry for entry in representations if entry["resolution"] == "2x")
        if two_x["dimensions"] != [one_x["dimensions"][0] * 2, one_x["dimensions"][1] * 2]:
            errors.append(f"2x pair dimensions {pair_key}")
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
