"""Re-verify the generated visual-production R01 package with Blender Python."""

from __future__ import annotations

import hashlib
import json
import math
import re
import struct
from array import array
from pathlib import Path

import bpy


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "visual-production" / "r01"
MANIFEST_PATH = PUBLIC_ROOT / "visual-production-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "visual-production-r01.technical-validation.json"
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_visual_production_r01.py"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
RACK_BAY_COUNTS = {"basic-rack": 1, "expansion-rack": 1, "high-density-rack": 2}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def transparent_corners(path: Path) -> bool:
    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        width, height = image.size
        pixels = array("f", [0.0]) * (width * height * 4)
        image.pixels.foreach_get(pixels)
    finally:
        bpy.data.images.remove(image)
    corner_indices = (
        3,
        (width - 1) * 4 + 3,
        ((height - 1) * width) * 4 + 3,
        ((height * width) - 1) * 4 + 3,
    )
    return all(pixels[index] <= 0.001 for index in corner_indices)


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
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["placeables"]
        for orientation in asset["orientations"]
        for representation in orientation.get("foregroundRepresentations", [])
    ] + [
        (representation, REPO_ROOT / "public" / representation["publicUrl"].lstrip("/"))
        for asset in manifest["serverAssets"]
        for faceplate in asset.get("rackFaceplates", [])
        for representation in faceplate["representations"]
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
    required_layer_checks = (
        "rackLayerAssetsComplete",
        "rackMountBayMetadataExact",
        "rackForegroundLayersHaveTransparentCorners",
        "serverRackFaceplatesComplete",
        "serverRackFaceplatesHaveTransparentCorners",
        "serverRackFaceplatesRemainPerforated",
        "noCommonRackBackplateConcept",
    )
    for check_name in required_layer_checks:
        if prior.get("checks", {}).get(check_name) is not True:
            errors.append(f"technical validation {check_name}")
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
        expected_bay_count = RACK_BAY_COUNTS.get(rack["visualKey"])
        for orientation in rack["orientations"]:
            foreground = orientation.get("foregroundRepresentations", [])
            if (
                [entry.get("resolution") for entry in foreground] != ["1x", "2x"]
                or [entry.get("dimensions") for entry in foreground] != [[256, 205], [512, 410]]
            ):
                errors.append(f"rack foreground pair {rack['visualKey']} {orientation['orientation']}")
            bays = orientation.get("mountBays1x", [])
            if expected_bay_count is None or len(bays) != expected_bay_count:
                errors.append(f"rack bay count {rack['visualKey']} {orientation['orientation']}")
                continue
            if [bay.get("bayIndex") for bay in bays] != list(range(expected_bay_count)):
                errors.append(f"rack bay indexes {rack['visualKey']} {orientation['orientation']}")
            for bay in bays:
                values = [bay.get(key) for key in ("x", "y", "width", "height")]
                if (
                    not all(isinstance(value, (int, float)) and math.isfinite(value) for value in values)
                    or bay["width"] <= 0
                    or bay["height"] <= 0
                    or [round(bay["width"]), round(bay["height"])] == [34, 72]
                ):
                    errors.append(f"rack bay rectangle {rack['visualKey']} {orientation['orientation']}")
    for server in manifest["serverAssets"]:
        faceplates = server.get("rackFaceplates", [])
        if [entry.get("orientation") for entry in faceplates] != ["o000", "o090"]:
            errors.append(f"server faceplate orientations {server['visualKey']}")
            continue
        for faceplate in faceplates:
            if (
                [entry.get("resolution") for entry in faceplate["representations"]] != ["1x", "2x"]
                or [entry.get("dimensions") for entry in faceplate["representations"]] != [[128, 64], [256, 128]]
            ):
                errors.append(f"server faceplate pair {server['visualKey']} {faceplate['orientation']}")
    if "backplate" in json.dumps(manifest, sort_keys=True).lower():
        errors.append("common rack backplate concept")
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
    if len(records) != 94:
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
        if (
            ("_foreground" in path.name or "_faceplate" in path.name)
            and not transparent_corners(path)
        ):
            errors.append(f"opaque layer corners {path}")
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
