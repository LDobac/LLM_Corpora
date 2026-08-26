"""Independently verify Facility Tile Atlas R10 runtime and Blender outputs."""

from __future__ import annotations

import hashlib
import json
import os
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
TOOLS_ROOT = SCRIPT_DIR.parent
if str(TOOLS_ROOT) not in sys.path:
    sys.path.insert(0, str(TOOLS_ROOT))

from provenance_relocation import provenance_file_matches  # noqa: E402

DOCS_ROOT = REPO_ROOT / "LLM_Corpora_Docs"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r10"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r10"
R09_SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r09"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r10.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r10.technical-validation.json"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.blend"
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r10.py"
PACKAGE_REVISION = "facility-tile-atlas-r10"

FRAME_NAMES = (
    "floor-a", "floor-b", "floor-cable",
    "rear-wall-x", "rear-wall-x-accent", "rear-wall-x-terracotta",
    "rear-wall-y", "rear-wall-y-accent", "rear-wall-y-terracotta",
    "rear-corner", "rear-window-y-left", "rear-window-y-right",
    "rear-window-y-ocean-porthole-left", "rear-window-y-ocean-porthole-right",
    "rear-window-y-ocean-oval-left", "rear-window-y-ocean-oval-right",
    "rear-window-y-ocean-observation-left", "rear-window-y-ocean-observation-right",
    "rear-window-y-space-angular-left", "rear-window-y-space-angular-right",
    "rear-window-y-space-round-left", "rear-window-y-space-round-right",
    "rear-window-y-space-panoramic-left", "rear-window-y-space-panoramic-right",
    "front-plinth-x", "front-plinth-y", "front-corner",
)
LEGACY_FRAME_NAMES = FRAME_NAMES[:12] + FRAME_NAMES[-3:]
VISUAL_KEYS = (
    "home", "starter-office", "expansion-office", "data-center", "ocean-facility", "space-facility",
)
REAR_FRAMES = FRAME_NAMES[3:24]
FRONT_FRAMES = FRAME_NAMES[-3:]
OCEAN_PAIRS = (
    ("rear-window-y-ocean-porthole-left", "rear-window-y-ocean-porthole-right"),
    ("rear-window-y-ocean-oval-left", "rear-window-y-ocean-oval-right"),
    ("rear-window-y-ocean-observation-left", "rear-window-y-ocean-observation-right"),
)
SPACE_PAIRS = (
    ("rear-window-y-space-angular-left", "rear-window-y-space-angular-right"),
    ("rear-window-y-space-round-left", "rear-window-y-space-round-right"),
    ("rear-window-y-space-panoramic-left", "rear-window-y-space-panoramic-right"),
)
EXPECTED_PAIR_COUNTS = {
    "home": 1,
    "starter-office": 2,
    "expansion-office": 4,
    "data-center": 0,
    "ocean-facility": 3,
    "space-facility": 3,
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def image_metrics(path: Path) -> tuple[tuple[int, int], int]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = (int(value) for value in image.size)
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    opaque = sum(pixels[index] > 0.01 for index in range(3, len(pixels), 4))
    return (width, height), opaque


def expected_style_pairs() -> dict[str, list[list[str]]]:
    base = ["rear-window-y-left", "rear-window-y-right"]
    return {
        "home": [base],
        "starter-office": [base, base],
        "expansion-office": [base, base, base, base],
        "data-center": [],
        "ocean-facility": [list(pair) for pair in OCEAN_PAIRS],
        "space-facility": [list(pair) for pair in SPACE_PAIRS],
    }


def verify_files(manifest: dict[str, Any], errors: list[str]) -> dict[str, Any]:
    source_frame_count = 0
    minimum_opaque = sys.maxsize
    for atlas in manifest.get("atlases", []):
        visual_key = atlas.get("visualKey")
        for representation in atlas.get("representations", []):
            scale = int(representation.get("pixelScale", 0))
            image_path = PUBLIC_ROOT / Path(str(representation.get("imageUrl", ""))).name
            atlas_path = PUBLIC_ROOT / Path(str(representation.get("atlasUrl", ""))).name
            if not image_path.exists() or not atlas_path.exists():
                errors.append(f"missing runtime representation {visual_key} {scale}x")
                continue
            if sha256(image_path) != representation.get("imageSha256"):
                errors.append(f"image sha {visual_key} {scale}x")
            if sha256(atlas_path) != representation.get("atlasSha256"):
                errors.append(f"atlas sha {visual_key} {scale}x")
            dimensions, opaque = image_metrics(image_path)
            if list(dimensions) != representation.get("dimensions"):
                errors.append(f"image dimensions {visual_key} {scale}x")
            if dimensions != (960 * scale, 800 * scale):
                errors.append(f"fixed atlas grid {visual_key} {scale}x")
            atlas_json = json.loads(atlas_path.read_text(encoding="utf-8"))
            atlas_frames = atlas_json.get("frames", {})
            normalized_atlas_frames = {
                frame_name: {
                    "x": atlas_frames[frame_name]["frame"]["x"],
                    "y": atlas_frames[frame_name]["frame"]["y"],
                    "width": atlas_frames[frame_name]["frame"]["w"],
                    "height": atlas_frames[frame_name]["frame"]["h"],
                }
                for frame_name in FRAME_NAMES
            } if tuple(atlas_frames) == FRAME_NAMES else {}
            if tuple(atlas_frames) != FRAME_NAMES or representation.get("frames") != normalized_atlas_frames:
                errors.append(f"atlas frame contract {visual_key} {scale}x")
            for frame_name in FRAME_NAMES:
                source_path = SOURCE_ROOT / f"frames-{scale}x" / f"{visual_key}__{frame_name}_{scale}x.png"
                if not source_path.exists():
                    errors.append(f"missing source frame {visual_key} {frame_name} {scale}x")
                    continue
                source_frame_count += 1
                source_dimensions, source_opaque = image_metrics(source_path)
                if source_dimensions != (160 * scale, 160 * scale):
                    errors.append(f"source dimensions {visual_key} {frame_name} {scale}x")
                minimum_opaque = min(minimum_opaque, source_opaque)
                if source_opaque == 0:
                    errors.append(f"transparent source frame {visual_key} {frame_name} {scale}x")
    return {
        "runtimeRepresentations": sum(len(atlas.get("representations", [])) for atlas in manifest.get("atlases", [])),
        "sourceFrameRepresentations": source_frame_count,
        "minimumSourceOpaquePixels": 0 if minimum_opaque == sys.maxsize else minimum_opaque,
    }


def verify_pixel_contract(errors: list[str]) -> dict[str, Any]:
    home_matches = 0
    for scale in (1, 2):
        for frame_name in LEGACY_FRAME_NAMES:
            current = SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png"
            predecessor = R09_SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png"
            if current.exists() and predecessor.exists() and sha256(current) == sha256(predecessor):
                home_matches += 1
            else:
                errors.append(f"R09 home pixel drift {frame_name} {scale}x")

    modern_matches = 0
    for scale in (1, 2):
        for frame_name in FRAME_NAMES:
            starter = SOURCE_ROOT / f"frames-{scale}x" / f"starter-office__{frame_name}_{scale}x.png"
            expansion = SOURCE_ROOT / f"frames-{scale}x" / f"expansion-office__{frame_name}_{scale}x.png"
            if starter.exists() and expansion.exists() and sha256(starter) == sha256(expansion):
                modern_matches += 1
            else:
                errors.append(f"starter/expansion material drift {frame_name} {scale}x")

    specialized: dict[str, str] = {}
    for pair in (*OCEAN_PAIRS, *SPACE_PAIRS):
        for frame_name in pair:
            visual_key = "ocean-facility" if "-ocean-" in frame_name else "space-facility"
            path = SOURCE_ROOT / "frames-1x" / f"{visual_key}__{frame_name}_1x.png"
            specialized[frame_name] = sha256(path)
    plain = {
        "ocean-facility": sha256(SOURCE_ROOT / "frames-1x" / "ocean-facility__rear-wall-y_1x.png"),
        "space-facility": sha256(SOURCE_ROOT / "frames-1x" / "space-facility__rear-wall-y_1x.png"),
    }
    for frame_name, digest in specialized.items():
        visual_key = "ocean-facility" if "-ocean-" in frame_name else "space-facility"
        if digest == plain[visual_key]:
            errors.append(f"specialized window equals plain wall {frame_name}")
    signatures = {
        name: tuple(specialized[frame_name] for frame_name in pair)
        for name, pair in (
            ("ocean-porthole", OCEAN_PAIRS[0]),
            ("ocean-oval", OCEAN_PAIRS[1]),
            ("ocean-observation", OCEAN_PAIRS[2]),
            ("space-angular", SPACE_PAIRS[0]),
            ("space-round", SPACE_PAIRS[1]),
            ("space-panoramic", SPACE_PAIRS[2]),
        )
    }
    if len(set(signatures.values())) != 6:
        errors.append("specialized window pair pixel signatures")
    floor_hashes = {
        visual_key: {
            frame_name: sha256(SOURCE_ROOT / "frames-1x" / f"{visual_key}__{frame_name}_1x.png")
            for frame_name in FRAME_NAMES[:3]
        }
        for visual_key in ("starter-office", "expansion-office", "data-center", "ocean-facility", "space-facility")
    }
    floor_signatures = {
        visual_key: tuple(frames[frame_name] for frame_name in FRAME_NAMES[:3])
        for visual_key, frames in floor_hashes.items()
    }
    if not all(len(set(signature)) == 3 for signature in floor_signatures.values()):
        errors.append("three floor variants pixel distinction")
    if floor_signatures["starter-office"] != floor_signatures["expansion-office"]:
        errors.append("starter/expansion floor profile")
    if len({
        floor_signatures["starter-office"],
        floor_signatures["data-center"],
        floor_signatures["ocean-facility"],
        floor_signatures["space-facility"],
    }) != 4:
        errors.append("themed floor pixel profiles")
    return {
        "r09HomeFrameRepresentationsMatched": home_matches,
        "starterExpansionFrameRepresentationsMatched": modern_matches,
        "specializedWindowPixelSha256": specialized,
        "specializedWindowPairSignatures": {key: list(value) for key, value in signatures.items()},
        "facilityFloorPixelSha256": floor_hashes,
        "facilityFloorSignatures": {key: list(value) for key, value in floor_signatures.items()},
    }


def verify_manifest(manifest: dict[str, Any], validation: dict[str, Any], errors: list[str]) -> None:
    if manifest.get("packageRevision") != PACKAGE_REVISION:
        errors.append("manifest package revision")
    if manifest.get("authoritySha256") != sha256(DESIGN_ANCHOR_PATH):
        errors.append("design authority sha")
    projection = manifest.get("projection", {})
    if projection.get("framePixels1x") != [160, 160]:
        errors.append("frame pixels")
    if projection.get("origin1x") != [80.000057, 115.272689]:
        errors.append("projection origin")
    expected_ownership = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(FRONT_FRAMES)},
    }
    if projection.get("surfaceOwnership") != expected_ownership:
        errors.append("surface ownership")
    atlases = manifest.get("atlases", [])
    if tuple(atlas.get("visualKey") for atlas in atlases) != VISUAL_KEYS:
        errors.append("visual keys")
    pairs = expected_style_pairs()
    for atlas in atlases:
        visual_key = atlas.get("visualKey")
        style = atlas.get("layoutStyle", {})
        if style.get("rightWallWindowPairs") != pairs.get(visual_key):
            errors.append(f"layout window pairs {visual_key}")
        if len(style.get("rightWallWindowPairs", [])) != EXPECTED_PAIR_COUNTS.get(visual_key):
            errors.append(f"layout window count {visual_key}")
    if validation.get("status") != "pass" or not all(validation.get("checks", {}).values()):
        errors.append("technical validation status")
    source = validation.get("source", {})
    for key, path in (
        ("blendSha256", BLEND_PATH),
        ("scriptSha256", BUILD_SCRIPT_PATH),
        ("designAnchorSha256", DESIGN_ANCHOR_PATH),
        ("manifestSha256", MANIFEST_PATH),
    ):
        matches = (
            provenance_file_matches(
                source.get("scriptFile", str(path)),
                source.get(key),
                REPO_ROOT,
            )
            if key == "scriptSha256"
            else source.get(key) == sha256(path)
        )
        if not matches:
            errors.append(f"validation source {key}")


def verify_blend(errors: list[str]) -> dict[str, Any]:
    if bpy.context.scene.get("package_revision") != PACKAGE_REVISION:
        errors.append("blend package revision")
    expected_collections = {
        f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_")
        for visual_key in VISUAL_KEYS
        for frame_name in FRAME_NAMES
    }
    actual_collections = {collection.name for collection in bpy.data.collections if collection.name.startswith("ATLAS_")}
    if actual_collections != expected_collections:
        errors.append("blend collection frame contract")
    ocean_variants = {
        str(obj.get("window_variant"))
        for obj in bpy.data.objects
        if obj.get("visual_key") == "ocean-facility" and obj.get("window_variant")
    }
    space_variants = {
        str(obj.get("window_variant"))
        for obj in bpy.data.objects
        if obj.get("visual_key") == "space-facility" and obj.get("window_variant")
    }
    if ocean_variants != {"ocean-porthole", "ocean-oval", "ocean-observation"}:
        errors.append("blend ocean variants")
    if space_variants != {"space-angular", "space-round", "space-panoramic"}:
        errors.append("blend space variants")
    data_window_objects = [
        obj for obj in bpy.data.objects
        if obj.get("visual_key") == "data-center" and obj.get("frame_name") in FRAME_NAMES[10:24]
    ]
    if not data_window_objects or not all(obj.get("facility_sealed_panel") for obj in data_window_objects):
        errors.append("blend sealed data window slots")
    white_sashes = [obj for obj in bpy.data.objects if obj.get("window_sash_role")]
    if len(white_sashes) != 6:
        errors.append("R09 home white sash components")
    return {
        "atlasCollections": len(actual_collections),
        "blendObjects": len(bpy.data.objects),
        "homeWhiteSashComponents": len(white_sashes),
        "oceanWindowVariants": sorted(ocean_variants),
        "spaceWindowVariants": sorted(space_variants),
        "dataSealedWindowSlotObjects": len(data_window_objects),
    }


def main() -> dict[str, Any]:
    required = (MANIFEST_PATH, VALIDATION_PATH, DESIGN_ANCHOR_PATH, BLEND_PATH, BUILD_SCRIPT_PATH)
    missing = [str(path) for path in required if not path.exists()]
    if missing:
        return {"status": "fail", "errors": [f"missing file {path}" for path in missing]}
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    verify_manifest(manifest, validation, errors)
    file_metrics = verify_files(manifest, errors)
    pixel_metrics = verify_pixel_contract(errors)
    current_blend = Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    if current_blend != BLEND_PATH.resolve():
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
    blend_metrics = verify_blend(errors)
    return {
        "status": "pass" if not errors else "fail",
        "packageRevision": PACKAGE_REVISION,
        "manifestSha256": sha256(MANIFEST_PATH),
        "technicalCheckCount": len(validation.get("checks", {})),
        **file_metrics,
        **pixel_metrics,
        **blend_metrics,
        "errors": errors,
    }


if __name__ == "__main__":
    result = main()
    print(json.dumps(result, indent=2), flush=True)
    sys.stdout.flush()
    os._exit(0 if result["status"] == "pass" else 1)
