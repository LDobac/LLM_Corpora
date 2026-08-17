"""Independently verify the generated Facility Tile Atlas R01 package."""

from __future__ import annotations

import hashlib
import json
import re
import struct
from array import array
from pathlib import Path

import bpy


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r01"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r01"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r01.technical-validation.json"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r01.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r01.blend"
FRAME_NAMES = (
    "floor-a", "floor-b", "floor-cable",
    "rear-wall-x", "rear-wall-y", "rear-corner",
    "front-plinth-x", "front-plinth-y", "front-corner",
)
VISUAL_KEYS = (
    "home", "starter-office", "expansion-office",
    "data-center", "ocean-facility", "space-facility",
)
EXPOSED_BASE_MATERIAL_ROLE = {
    "id": "exposed-base",
    "paletteKey": "near-black-graphite",
    "paletteHex": "#030405",
    "targetParts": ["floor-base", "front-plinth-body"],
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, depth, color_type


def alpha_checks(path: Path, frames: dict[str, dict[str, int]]) -> tuple[bool, bool]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    nonempty = True
    transparent_corners = True
    for frame in frames.values():
        left = frame["x"]
        bottom = height - frame["y"] - frame["height"]
        right = left + frame["width"] - 1
        top = bottom + frame["height"] - 1
        alpha_max = 0.0
        for y in range(bottom, top + 1):
            for x in range(left, right + 1):
                alpha_max = max(alpha_max, pixels[(y * width + x) * 4 + 3])
        if alpha_max <= 0.01:
            nonempty = False
        for x, y in ((left, bottom), (right, bottom), (left, top), (right, top)):
            if pixels[(y * width + x) * 4 + 3] > 0.001:
                transparent_corners = False
    return nonempty, transparent_corners


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    prior = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")
    if manifest.get("schemaVersion") != "1.0.0" or manifest.get("recordType") != "facility-tile-atlas-runtime-package":
        errors.append("manifest schema identity")
    if manifest.get("packageRevision") != "facility-tile-atlas-r01" or manifest.get("status") != "first-pass-integrated":
        errors.append("manifest package identity")
    if manifest.get("authoritySha256") != sha256(DESIGN_ANCHOR_PATH):
        errors.append("design anchor authority")
    projection = manifest.get("projection", {})
    if projection.get("tileBasis1x") != [64, 32] or projection.get("sourceBasis1x") != [[32, -16], [-32, -16]] or projection.get("runtimeBasis1x") != [[32, 16], [-32, 16]]:
        errors.append("projection basis")
    if projection.get("framePixels1x") != [160, 160] or projection.get("bodyShadowBaked") is not False:
        errors.append("frame/body shadow contract")
    material_roles = projection.get("materialRoles", {})
    if material_roles != {"exposedBase": EXPOSED_BASE_MATERIAL_ROLE}:
        errors.append("exposed base material role")
    atlases = manifest.get("atlases", [])
    if [entry.get("visualKey") for entry in atlases] != list(VISUAL_KEYS):
        errors.append("facility visual key order")

    representation_count = 0
    frame_representation_count = 0
    every_frame_nonempty = True
    every_frame_corner_transparent = True
    for atlas in atlases:
        visual_key = atlas.get("visualKey", "unknown")
        if atlas.get("stableAssetId") != f"facility-atlas/{visual_key}":
            errors.append(f"stable id {visual_key}")
        representations = atlas.get("representations", [])
        if {entry.get("resolution") for entry in representations} != {"1x", "2x"}:
            errors.append(f"resolution pair {visual_key}")
            continue
        by_resolution = {entry["resolution"]: entry for entry in representations}
        for resolution, representation in by_resolution.items():
            representation_count += 1
            scale = 1 if resolution == "1x" else 2
            expected_dimension = 480 * scale
            frames = representation.get("frames", {})
            frame_representation_count += len(frames)
            if list(frames.keys()) != list(FRAME_NAMES):
                errors.append(f"frame names {visual_key} {resolution}")
            image_path = REPO_ROOT / "public" / representation["imageUrl"].lstrip("/")
            atlas_path = REPO_ROOT / "public" / representation["atlasUrl"].lstrip("/")
            if not image_path.exists() or not atlas_path.exists():
                errors.append(f"missing files {visual_key} {resolution}")
                continue
            width, height, depth, color_type = png_ihdr(image_path)
            if (width, height, depth, color_type) != (expected_dimension, expected_dimension, 8, 6):
                errors.append(f"PNG dimensions/RGBA {visual_key} {resolution}")
            if representation.get("dimensions") != [width, height]:
                errors.append(f"manifest dimensions {visual_key} {resolution}")
            if not sha_pattern.fullmatch(representation.get("imageSha256", "")) or representation["imageSha256"] != sha256(image_path):
                errors.append(f"image hash {visual_key} {resolution}")
            if not sha_pattern.fullmatch(representation.get("atlasSha256", "")) or representation["atlasSha256"] != sha256(atlas_path):
                errors.append(f"atlas hash {visual_key} {resolution}")
            atlas_json = json.loads(atlas_path.read_text(encoding="utf-8"))
            if atlas_json.get("meta", {}).get("image") != image_path.name or atlas_json.get("meta", {}).get("size") != {"w": width, "h": height}:
                errors.append(f"atlas meta {visual_key} {resolution}")
            for frame_name, frame in frames.items():
                expected = {"x": frame["x"], "y": frame["y"], "w": frame["width"], "h": frame["height"]}
                if atlas_json.get("frames", {}).get(frame_name, {}).get("frame") != expected:
                    errors.append(f"atlas frame sync {visual_key} {resolution} {frame_name}")
                if frame["width"] != 160 * scale or frame["height"] != 160 * scale:
                    errors.append(f"frame size {visual_key} {resolution} {frame_name}")
                if frame["x"] + frame["width"] > width or frame["y"] + frame["height"] > height:
                    errors.append(f"frame bounds {visual_key} {resolution} {frame_name}")
            nonempty, transparent = alpha_checks(image_path, frames)
            every_frame_nonempty = every_frame_nonempty and nonempty
            every_frame_corner_transparent = every_frame_corner_transparent and transparent
        one_x = by_resolution.get("1x")
        two_x = by_resolution.get("2x")
        if one_x is not None and two_x is not None:
            for frame_name in FRAME_NAMES:
                first = one_x["frames"][frame_name]
                second = two_x["frames"][frame_name]
                if any(second[key] != first[key] * 2 for key in ("x", "y", "width", "height")):
                    errors.append(f"1x/2x frame scale {visual_key} {frame_name}")

    if not every_frame_nonempty:
        errors.append("empty module frame")
    if not every_frame_corner_transparent:
        errors.append("non-transparent module corner")
    if prior.get("status") != "pass" or not all(prior.get("checks", {}).values()):
        errors.append("build-time validation")
    if prior.get("materialRoles") != {"exposedBase": EXPOSED_BASE_MATERIAL_ROLE}:
        errors.append("build-time material role")
    if not BLEND_PATH.exists() or prior.get("source", {}).get("blendSha256") != sha256(BLEND_PATH):
        errors.append("source blend lock")
    else:
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
        role_objects = [obj for obj in bpy.data.objects if obj.get("material_role") == EXPOSED_BASE_MATERIAL_ROLE["id"]]
        expected_role_objects = [
            obj for obj in bpy.data.objects
            if obj.name.split(".", 1)[0].endswith(("_Floor_Base", "_Front_X", "_Front_Y"))
        ]
        preserved_objects = [
            obj for obj in bpy.data.objects
            if "_Floor_Inset" in obj.name or "_Wall_X" in obj.name or "_Wall_Y" in obj.name
        ]
        if len(role_objects) != 42 or {obj.name for obj in role_objects} != {obj.name for obj in expected_role_objects}:
            errors.append("blend exposed base role assignment")
        if any(obj.get("material_part") not in EXPOSED_BASE_MATERIAL_ROLE["targetParts"] for obj in role_objects):
            errors.append("blend exposed base target part")
        if any(
            obj.active_material is None
            or obj.active_material.get("source_color_srgb") != EXPOSED_BASE_MATERIAL_ROLE["paletteHex"]
            for obj in role_objects
        ):
            errors.append("blend exposed base graphite palette")
        if any(obj.get("material_role") == EXPOSED_BASE_MATERIAL_ROLE["id"] for obj in preserved_objects):
            errors.append("blend walking floor/wall role preservation")
    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "representationCount": representation_count,
        "frameRepresentationCount": frame_representation_count,
        "everyFrameNonempty": every_frame_nonempty,
        "everyFrameCornerTransparent": every_frame_corner_transparent,
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
