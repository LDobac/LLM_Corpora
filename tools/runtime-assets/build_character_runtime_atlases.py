"""Build the immutable r03 character atlases and r02 thumbnail WebP atlas.

The runtime atlases are derived exclusively from the accepted public r02/r01
packages. Character frames are alpha-trimmed but retain their original canvas
through Phaser JSON ``sourceSize`` and ``spriteSourceSize`` metadata. Identical
source PNGs share one packed rectangle while keeping distinct semantic frame
names. Thumbnail sources are LANCZOS-downsampled to 256 px before packing.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any, Iterable

from PIL import Image


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
RUNTIME_ROOT = REPOSITORY_ROOT / "public" / "assets" / "runtime" / "character" / "appearance-pool"
SOURCE_R01 = RUNTIME_ROOT / "r01"
SOURCE_R02 = RUNTIME_ROOT / "r02"
OUTPUT_ROOT = RUNTIME_ROOT / "r03"

CHARACTER_MANIFEST_SOURCE = SOURCE_R02 / "character-appearance-pool-r02.manifest.json"
RESEARCH_MANIFEST_SOURCE = SOURCE_R02 / "character-appearance-pool-r02.research-seat-clips.json"
THUMBNAIL_MANIFEST_SOURCE = SOURCE_R01 / "character-thumbnails-r01.manifest.json"

CHARACTER_MANIFEST_OUTPUT = OUTPUT_ROOT / "character-appearance-pool-r03.manifest.json"
RESEARCH_MANIFEST_OUTPUT = OUTPUT_ROOT / "character-appearance-pool-r03.research-seat-clips.json"
THUMBNAIL_MANIFEST_OUTPUT = OUTPUT_ROOT / "character-thumbnails-r02.manifest.json"

RUNTIME_PUBLIC_BASE = "/assets/runtime/character/appearance-pool/r03"
CHARACTER_ATLAS_REVISION = "character-runtime-atlas-r03"
THUMBNAIL_ATLAS_REVISION = "character-thumbnail-atlas-r02"
FRAME_CANVAS_1X = (256, 205)
THUMBNAIL_SIZE = 256
SHA256_PATTERN_LENGTH = 64


@dataclass(frozen=True)
class SourceFrame:
    name: str
    resolution: str
    source_path: Path
    expected_sha256: str


@dataclass(frozen=True)
class PackedSource:
    digest: str
    source_path: Path
    source_size: tuple[int, int]
    trim_box: tuple[int, int, int, int]
    frame_rect: tuple[int, int, int, int]


@dataclass(frozen=True)
class AtlasArtifact:
    resolution: str
    pixel_scale: int
    texture_key: str
    image_path: Path
    atlas_path: Path
    image_sha256: str
    atlas_sha256: str
    dimensions: tuple[int, int]
    frame_names: frozenset[str]

    def manifest_row(self) -> dict[str, Any]:
        return {
            "resolution": self.resolution,
            "pixelScale": self.pixel_scale,
            "textureKey": self.texture_key,
            "imageUrl": public_url(self.image_path),
            "imageSha256": self.image_sha256,
            "atlasUrl": public_url(self.atlas_path),
            "atlasSha256": self.atlas_sha256,
            "dimensions": list(self.dimensions),
            "format": "phaser-json-hash",
            "alphaTrimmed": True,
            "edgeExtrusionPixels": self.pixel_scale,
            "paddingPixels": 2 * self.pixel_scale,
        }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--compact-existing",
        action="store_true",
        help="Canonicalize the existing shipping JSON and refresh its embedded atlas hashes without rebuilding images.",
    )
    parser.add_argument(
        "--source-root",
        type=Path,
        help="Directory containing the retired r01/r02 source packages from the pinned Git snapshot.",
    )
    args = parser.parse_args()
    if args.compact_existing:
        compact_existing_outputs()
        return
    if args.source_root is None:
        parser.error("--source-root is required when rebuilding atlas images")

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    source_root = args.source_root.resolve()
    appearance_source = read_json(source_root / "r02" / CHARACTER_MANIFEST_SOURCE.name)
    research_source = read_json(source_root / "r02" / RESEARCH_MANIFEST_SOURCE.name)
    thumbnail_source = read_json(source_root / "r01" / THUMBNAIL_MANIFEST_SOURCE.name)

    source_frames = collect_character_frames(appearance_source, research_source, source_root)
    character_atlases = [
        build_character_atlas(source_frames, "1x", 1),
        build_character_atlas(source_frames, "2x", 2),
    ]
    thumbnail_atlas, thumbnail_rows = build_thumbnail_atlas(thumbnail_source, source_root)

    appearance_manifest = transform_appearance_manifest(appearance_source, character_atlases)
    research_manifest = transform_research_manifest(research_source, character_atlases)
    thumbnail_manifest = transform_thumbnail_manifest(thumbnail_source, thumbnail_atlas, thumbnail_rows)
    write_json(CHARACTER_MANIFEST_OUTPUT, appearance_manifest)
    write_json(RESEARCH_MANIFEST_OUTPUT, research_manifest)
    write_json(THUMBNAIL_MANIFEST_OUTPUT, thumbnail_manifest)

    verify_manifest_frame_contract(appearance_manifest, research_manifest, character_atlases)
    verify_thumbnail_contract(thumbnail_manifest, thumbnail_atlas)
    print(json.dumps({
        "characterAtlases": [artifact.manifest_row() for artifact in character_atlases],
        "characterLogicalFramesPerResolution": len(source_frames) // 2,
        "thumbnailAtlas": thumbnail_atlas.manifest_row(),
        "thumbnailFrames": len(thumbnail_rows),
    }, ensure_ascii=False, indent=2))


def compact_existing_outputs() -> None:
    """Compact already-built shipping JSON after its retired source revisions are removed."""
    atlas_paths = {
        "1x": OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_1x.atlas.json",
        "2x": OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_2x.atlas.json",
    }
    thumbnail_atlas_path = OUTPUT_ROOT / f"{THUMBNAIL_ATLAS_REVISION}.atlas.json"
    character_images: dict[str, tuple[Path, bytes]] = {}
    for resolution, atlas_path in atlas_paths.items():
        png_path = OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_{resolution}.png"
        webp_path = OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_{resolution}.webp"
        source_path = png_path if png_path.is_file() else webp_path
        if not source_path.is_file():
            raise RuntimeError(f"Missing existing character atlas image for {resolution}")
        atlas_image = Image.open(source_path).convert("RGBA")
        image_path, image_bytes, image_format = write_character_atlas_image(atlas_image, resolution)
        atlas_document = read_json(atlas_path)
        atlas_meta = require_dict(atlas_document, "meta")
        atlas_meta["image"] = image_path.name
        atlas_meta["format"] = image_format
        write_json(atlas_path, atlas_document)
        character_images[resolution] = (image_path, image_bytes)
    write_json(thumbnail_atlas_path, read_json(thumbnail_atlas_path))

    atlas_hashes = {resolution: sha256_file(path) for resolution, path in atlas_paths.items()}
    for manifest_path in [CHARACTER_MANIFEST_OUTPUT, RESEARCH_MANIFEST_OUTPUT]:
        manifest = read_json(manifest_path)
        strip_review_only_fields(manifest)
        rows = require_list(manifest, "atlases")
        for row in rows:
            resolution = require_string(row, "resolution")
            if resolution not in atlas_hashes:
                raise RuntimeError(f"Unexpected atlas resolution in {manifest_path}: {resolution}")
            image_path, image_bytes = character_images[resolution]
            row["imageUrl"] = public_url(image_path)
            row["imageSha256"] = sha256_bytes(image_bytes)
            row["atlasSha256"] = atlas_hashes[resolution]
        write_json(manifest_path, manifest)

    thumbnail_manifest = read_json(THUMBNAIL_MANIFEST_OUTPUT)
    thumbnail_atlas = require_dict(thumbnail_manifest, "atlas")
    thumbnail_atlas["atlasSha256"] = sha256_file(thumbnail_atlas_path)
    write_json(THUMBNAIL_MANIFEST_OUTPUT, thumbnail_manifest)

    print(json.dumps({
        "mode": "compact-existing",
        "jsonFiles": 6,
        "characterAtlasSha256": atlas_hashes,
        "characterImageSha256": {
            resolution: sha256_bytes(image_bytes)
            for resolution, (_, image_bytes) in character_images.items()
        },
        "thumbnailAtlasSha256": thumbnail_atlas["atlasSha256"],
    }, ensure_ascii=False, indent=2))


def collect_character_frames(
    appearance_manifest: dict[str, Any],
    research_manifest: dict[str, Any],
    source_root: Path,
) -> list[SourceFrame]:
    frames: list[SourceFrame] = []
    for profile in require_list(appearance_manifest, "profiles"):
        profile_id = require_string(profile, "id")
        for frame in require_list(profile, "frames"):
            frame_index = require_int(frame, "frameIndex")
            frame_name = character_frame_name(profile_id, "back", None, frame_index)
            frames.extend(source_frames_from_representations(frame, frame_name, source_root))

    for profile in require_list(research_manifest, "profiles"):
        profile_id = require_string(profile, "profileId")
        for clip in require_list(profile, "clips"):
            orientation = require_string(clip, "orientation")
            direction = require_string(clip, "direction")
            for frame in require_list(clip, "frames"):
                frame_index = require_int(frame, "frameIndex")
                frame_name = character_frame_name(profile_id, orientation, direction, frame_index)
                frames.extend(source_frames_from_representations(frame, frame_name, source_root))

    by_resolution = {resolution: [frame for frame in frames if frame.resolution == resolution] for resolution in ("1x", "2x")}
    for resolution, rows in by_resolution.items():
        if len(rows) != 248:
            raise RuntimeError(f"Expected 248 logical {resolution} character frames, found {len(rows)}")
        if len({row.name for row in rows}) != len(rows):
            raise RuntimeError(f"Character {resolution} frame names are not unique")
    return frames


def source_frames_from_representations(
    frame: dict[str, Any],
    frame_name: str,
    source_root: Path,
) -> list[SourceFrame]:
    result: list[SourceFrame] = []
    for representation in require_list(frame, "representations"):
        resolution = require_string(representation, "resolution")
        public_path = require_string(representation, "publicUrl")
        expected_sha256 = require_sha256(representation, "sha256")
        source_path = resolve_source_public_path(public_path, source_root)
        if not source_path.is_file():
            raise RuntimeError(f"Missing character source frame: {source_path}")
        actual_sha256 = sha256_file(source_path)
        if actual_sha256 != expected_sha256:
            raise RuntimeError(f"Source hash mismatch for {public_path}: {actual_sha256} != {expected_sha256}")
        result.append(SourceFrame(frame_name, resolution, source_path, expected_sha256))
    return result


def build_character_atlas(source_frames: list[SourceFrame], resolution: str, pixel_scale: int) -> AtlasArtifact:
    rows = sorted((frame for frame in source_frames if frame.resolution == resolution), key=lambda frame: frame.name)
    expected_canvas = tuple(value * pixel_scale for value in FRAME_CANVAS_1X)
    unique_by_digest: dict[str, tuple[Path, Image.Image, tuple[int, int, int, int]]] = {}
    digest_by_name: dict[str, str] = {}
    for row in rows:
        digest = row.expected_sha256
        image = Image.open(row.source_path).convert("RGBA")
        if image.size != expected_canvas:
            raise RuntimeError(f"Unexpected {resolution} source dimensions for {row.source_path}: {image.size}")
        trim_box = image.getchannel("A").getbbox()
        if trim_box is None:
            raise RuntimeError(f"Character source frame is fully transparent: {row.source_path}")
        if digest in unique_by_digest:
            prior_path, prior_image, prior_trim = unique_by_digest[digest]
            if image.tobytes() != prior_image.tobytes() or trim_box != prior_trim:
                raise RuntimeError(f"SHA alias pixels disagree: {prior_path} and {row.source_path}")
        else:
            unique_by_digest[digest] = (row.source_path, image, trim_box)
        digest_by_name[row.name] = digest

    if len(unique_by_digest) != 168:
        raise RuntimeError(f"Expected 168 unique {resolution} character frames, found {len(unique_by_digest)}")
    if len(rows) - len(unique_by_digest) != 80:
        raise RuntimeError(f"Expected 80 {resolution} rectangle aliases, found {len(rows) - len(unique_by_digest)}")

    extrusion = pixel_scale
    padding = 2 * pixel_scale
    maximum_width = 2048 * pixel_scale
    packed_rects, atlas_dimensions = pack_shelves(unique_by_digest, maximum_width, extrusion, padding)
    atlas_image = Image.new("RGBA", atlas_dimensions, (0, 0, 0, 0))
    packed_sources: dict[str, PackedSource] = {}
    for digest, (source_path, image, trim_box) in unique_by_digest.items():
        frame_rect = packed_rects[digest]
        cropped = image.crop(trim_box)
        paste_with_extrusion(atlas_image, cropped, frame_rect[0], frame_rect[1], extrusion)
        packed_sources[digest] = PackedSource(digest, source_path, image.size, trim_box, frame_rect)

    image_path, image_bytes, image_format = write_character_atlas_image(atlas_image, resolution)
    atlas_path = OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_{resolution}.atlas.json"

    frame_document: dict[str, Any] = {}
    for frame_name in sorted(digest_by_name):
        source = packed_sources[digest_by_name[frame_name]]
        left, top, right, bottom = source.trim_box
        x, y, width, height = source.frame_rect
        frame_document[frame_name] = {
            "frame": {"x": x, "y": y, "w": width, "h": height},
            "rotated": False,
            "trimmed": left != 0 or top != 0 or right != source.source_size[0] or bottom != source.source_size[1],
            "spriteSourceSize": {"x": left, "y": top, "w": width, "h": height},
            "sourceSize": {"w": source.source_size[0], "h": source.source_size[1]},
        }
    atlas_document = {
        "frames": frame_document,
        "meta": {
            "app": "tools/runtime-assets/build_character_runtime_atlases.py",
            "version": "1.0.0",
            "image": image_path.name,
            "format": image_format,
            "size": {"w": atlas_dimensions[0], "h": atlas_dimensions[1]},
            "scale": "1",
        },
    }
    atlas_bytes = json_bytes(atlas_document)
    atlas_path.write_bytes(atlas_bytes)
    verify_character_atlas(atlas_image, frame_document, rows, digest_by_name, packed_sources, extrusion)
    texture_key = f"llm.visual::character/appearance-pool::{CHARACTER_ATLAS_REVISION}::{resolution}"
    return AtlasArtifact(
        resolution=resolution,
        pixel_scale=pixel_scale,
        texture_key=texture_key,
        image_path=image_path,
        atlas_path=atlas_path,
        image_sha256=sha256_bytes(image_bytes),
        atlas_sha256=sha256_bytes(atlas_bytes),
        dimensions=atlas_dimensions,
        frame_names=frozenset(frame_document),
    )


def pack_shelves(
    sources: dict[str, tuple[Path, Image.Image, tuple[int, int, int, int]]],
    maximum_width: int,
    extrusion: int,
    padding: int,
) -> tuple[dict[str, tuple[int, int, int, int]], tuple[int, int]]:
    ordered = sorted(sources.items(), key=lambda item: (
        -(item[1][2][3] - item[1][2][1]),
        -(item[1][2][2] - item[1][2][0]),
        item[0],
    ))
    cursor_x = padding
    cursor_y = padding
    shelf_height = 0
    used_width = 0
    rects: dict[str, tuple[int, int, int, int]] = {}
    for digest, (_, _, trim_box) in ordered:
        width = trim_box[2] - trim_box[0]
        height = trim_box[3] - trim_box[1]
        allocation_width = width + extrusion * 2 + padding
        allocation_height = height + extrusion * 2 + padding
        if allocation_width + padding > maximum_width:
            raise RuntimeError(f"Packed frame exceeds maximum atlas width: {width} px")
        if cursor_x + allocation_width > maximum_width and cursor_x > padding:
            cursor_x = padding
            cursor_y += shelf_height
            shelf_height = 0
        frame_x = cursor_x + extrusion
        frame_y = cursor_y + extrusion
        rects[digest] = (frame_x, frame_y, width, height)
        cursor_x += allocation_width
        shelf_height = max(shelf_height, allocation_height)
        used_width = max(used_width, cursor_x)
    used_height = cursor_y + shelf_height + padding
    return rects, (round_up(used_width, 4), round_up(used_height, 4))


def paste_with_extrusion(atlas: Image.Image, image: Image.Image, x: int, y: int, extrusion: int) -> None:
    width, height = image.size
    atlas.paste(image, (x, y))
    atlas.paste(image.crop((0, 0, width, 1)).resize((width, extrusion)), (x, y - extrusion))
    atlas.paste(image.crop((0, height - 1, width, height)).resize((width, extrusion)), (x, y + height))
    atlas.paste(image.crop((0, 0, 1, height)).resize((extrusion, height)), (x - extrusion, y))
    atlas.paste(image.crop((width - 1, 0, width, height)).resize((extrusion, height)), (x + width, y))
    corners = (
        (image.getpixel((0, 0)), (x - extrusion, y - extrusion)),
        (image.getpixel((width - 1, 0)), (x + width, y - extrusion)),
        (image.getpixel((0, height - 1)), (x - extrusion, y + height)),
        (image.getpixel((width - 1, height - 1)), (x + width, y + height)),
    )
    for color, position in corners:
        corner = Image.new("RGBA", (extrusion, extrusion), color)
        atlas.paste(corner, position)


def verify_character_atlas(
    atlas_image: Image.Image,
    frame_document: dict[str, Any],
    source_frames: list[SourceFrame],
    digest_by_name: dict[str, str],
    packed_sources: dict[str, PackedSource],
    extrusion: int,
) -> None:
    rect_by_digest: dict[str, tuple[int, int, int, int]] = {}
    for source_frame in source_frames:
        frame = frame_document[source_frame.name]
        rect = frame["frame"]
        source_size = frame["sourceSize"]
        sprite = frame["spriteSourceSize"]
        actual_rect = (rect["x"], rect["y"], rect["w"], rect["h"])
        digest = digest_by_name[source_frame.name]
        if digest in rect_by_digest and rect_by_digest[digest] != actual_rect:
            raise RuntimeError(f"Duplicate frame does not alias its packed rectangle: {source_frame.name}")
        rect_by_digest[digest] = actual_rect
        reconstructed = Image.new("RGBA", (source_size["w"], source_size["h"]), (0, 0, 0, 0))
        crop = atlas_image.crop((rect["x"], rect["y"], rect["x"] + rect["w"], rect["y"] + rect["h"]))
        reconstructed.paste(crop, (sprite["x"], sprite["y"]))
        source = Image.open(source_frame.source_path).convert("RGBA")
        if reconstructed.tobytes() != source.tobytes():
            raise RuntimeError(f"Atlas trim metadata does not reconstruct {source_frame.source_path}")

    for source in packed_sources.values():
        x, y, width, height = source.frame_rect
        center_top = atlas_image.getpixel((x + width // 2, y))
        extruded_top = atlas_image.getpixel((x + width // 2, y - extrusion))
        if center_top != extruded_top:
            raise RuntimeError(f"Atlas edge extrusion mismatch for {source.source_path}")


def transform_appearance_manifest(source: dict[str, Any], atlases: list[AtlasArtifact]) -> dict[str, Any]:
    result = deep_copy(source)
    result["schemaVersion"] = 3
    result["packageRevision"] = "character-appearance-pool-r03"
    result["sourcePackageRevision"] = "character-appearance-pool-r02"
    result["identityAuthority"]["packageRevision"] = "character-thumbnails-r02"
    result["atlases"] = [atlas.manifest_row() for atlas in atlases]
    result.pop("sourceProfiles", None)
    result.pop("review", None)
    strip_review_only_fields(result)
    for profile in result["profiles"]:
        for frame in profile["frames"]:
            frame_name = character_frame_name(profile["id"], "back", None, frame["frameIndex"])
            frame["representations"] = [frame_representation(atlas, frame_name) for atlas in atlases]
    return result


def strip_review_only_fields(manifest: dict[str, Any]) -> None:
    """Keep shipping manifests independent from workstation-only review renders."""
    profiles = manifest.get("profiles")
    if not isinstance(profiles, list):
        return
    for profile in profiles:
        if isinstance(profile, dict):
            profile.pop("identityReviewRender", None)


def transform_research_manifest(source: dict[str, Any], atlases: list[AtlasArtifact]) -> dict[str, Any]:
    result = deep_copy(source)
    result["schemaVersion"] = 3
    result["packageRevision"] = "character-appearance-pool-r03"
    result["sourcePackageRevision"] = "character-appearance-pool-r02"
    result["atlases"] = [atlas.manifest_row() for atlas in atlases]
    for profile in result["profiles"]:
        for clip in profile["clips"]:
            for frame in clip["frames"]:
                frame_name = character_frame_name(
                    profile["profileId"], clip["orientation"], clip["direction"], frame["frameIndex"],
                )
                frame["representations"] = [frame_representation(atlas, frame_name) for atlas in atlases]
    return result


def frame_representation(atlas: AtlasArtifact, frame_name: str) -> dict[str, Any]:
    if frame_name not in atlas.frame_names:
        raise RuntimeError(f"Atlas {atlas.resolution} is missing semantic frame '{frame_name}'")
    return {
        "resolution": atlas.resolution,
        "pixelScale": atlas.pixel_scale,
        "textureKey": atlas.texture_key,
        "frameName": frame_name,
        "dimensions": [FRAME_CANVAS_1X[0] * atlas.pixel_scale, FRAME_CANVAS_1X[1] * atlas.pixel_scale],
    }


def build_thumbnail_atlas(
    source: dict[str, Any],
    source_root: Path,
) -> tuple[AtlasArtifact, list[dict[str, Any]]]:
    thumbnails = require_list(source, "thumbnails")
    if len(thumbnails) != 11:
        raise RuntimeError(f"Expected 11 thumbnail sources, found {len(thumbnails)}")
    extrusion = 1
    padding = 2
    sources: dict[str, tuple[Path, Image.Image, tuple[int, int, int, int]]] = {}
    rows: list[dict[str, Any]] = []
    for thumbnail in thumbnails:
        profile_id = require_string(thumbnail, "profileId")
        source_url = require_string(thumbnail, "publicUrl")
        source_sha256 = require_sha256(thumbnail, "sha256")
        source_path = resolve_source_public_path(source_url, source_root)
        if sha256_file(source_path) != source_sha256:
            raise RuntimeError(f"Thumbnail source hash mismatch: {source_url}")
        source_image = Image.open(source_path).convert("RGBA")
        resized = source_image.resize((THUMBNAIL_SIZE, THUMBNAIL_SIZE), Image.Resampling.LANCZOS)
        digest = sha256_bytes(resized.tobytes())
        sources[digest] = (source_path, resized, (0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE))
        rows.append({
            "profileId": profile_id,
            "displayName": require_string(thumbnail, "displayName"),
            "role": require_string(thumbnail, "role"),
            "frameName": f"profile/{profile_id}",
            "sourceImageSha256": source_sha256,
            "digest": digest,
        })
    if len(sources) != 11:
        raise RuntimeError("Thumbnail sources must remain visually distinct after downsampling")

    rects, atlas_dimensions = pack_shelves(sources, 1048, extrusion, padding)
    atlas_image = Image.new("RGBA", atlas_dimensions, (0, 0, 0, 0))
    frame_document: dict[str, Any] = {}
    for row in rows:
        _, image, _ = sources[row["digest"]]
        x, y, width, height = rects[row["digest"]]
        paste_with_extrusion(atlas_image, image, x, y, extrusion)
        frame_document[row["frameName"]] = {
            "frame": {"x": x, "y": y, "w": width, "h": height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": width, "h": height},
            "sourceSize": {"w": width, "h": height},
        }
        row.pop("digest")

    image_path = OUTPUT_ROOT / f"{THUMBNAIL_ATLAS_REVISION}.webp"
    atlas_path = OUTPUT_ROOT / f"{THUMBNAIL_ATLAS_REVISION}.atlas.json"
    image_bytes = encode_webp(atlas_image)
    image_path.write_bytes(image_bytes)
    atlas_document = {
        "frames": frame_document,
        "meta": {
            "app": "tools/runtime-assets/build_character_runtime_atlases.py",
            "version": "1.0.0",
            "image": image_path.name,
            "format": "WEBP",
            "size": {"w": atlas_dimensions[0], "h": atlas_dimensions[1]},
            "scale": "1",
        },
    }
    atlas_bytes = json_bytes(atlas_document)
    atlas_path.write_bytes(atlas_bytes)
    artifact = AtlasArtifact(
        resolution="1x",
        pixel_scale=1,
        texture_key=f"llm.character-thumbnail::{THUMBNAIL_ATLAS_REVISION}",
        image_path=image_path,
        atlas_path=atlas_path,
        image_sha256=sha256_bytes(image_bytes),
        atlas_sha256=sha256_bytes(atlas_bytes),
        dimensions=atlas_dimensions,
        frame_names=frozenset(frame_document),
    )
    return artifact, rows


def transform_thumbnail_manifest(
    source: dict[str, Any],
    atlas: AtlasArtifact,
    thumbnail_rows: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "schemaVersion": "2.0.0",
        "recordType": "character-thumbnail-runtime-atlas-package",
        "packageRevision": "character-thumbnails-r02",
        "sourcePackageRevision": "character-thumbnails-r01",
        "status": "runtime-ready",
        "runtimeAccepted": True,
        "stableAssetId": source["stableAssetId"],
        "sourceAppearancePackageRevision": source["sourceAppearancePackageRevision"],
        "runtimeAppearancePackageRevision": "character-appearance-pool-r03",
        "framing": source["framing"],
        "background": source["background"],
        "resampling": "Pillow-LANCZOS-256x256",
        "atlas": {
            **atlas.manifest_row(),
            "imageFormat": "webp",
            "frameDimensions": [THUMBNAIL_SIZE, THUMBNAIL_SIZE],
        },
        "thumbnails": [{
            "profileId": row["profileId"],
            "displayName": row["displayName"],
            "role": row["role"],
            "textureKey": atlas.texture_key,
            "frameName": row["frameName"],
            "sourceImageSha256": row["sourceImageSha256"],
            "dimensions": [THUMBNAIL_SIZE, THUMBNAIL_SIZE],
        } for row in thumbnail_rows],
    }


def verify_manifest_frame_contract(
    appearance: dict[str, Any],
    research: dict[str, Any],
    atlases: list[AtlasArtifact],
) -> None:
    expected_by_resolution = {atlas.resolution: atlas for atlas in atlases}
    representations: list[dict[str, Any]] = []
    for profile in appearance["profiles"]:
        for frame in profile["frames"]:
            representations.extend(frame["representations"])
    for profile in research["profiles"]:
        for clip in profile["clips"]:
            for frame in clip["frames"]:
                representations.extend(frame["representations"])
    if len(representations) != 496:
        raise RuntimeError(f"Expected 496 manifest frame representations, found {len(representations)}")
    for representation in representations:
        atlas = expected_by_resolution[representation["resolution"]]
        if representation["textureKey"] != atlas.texture_key or representation["frameName"] not in atlas.frame_names:
            raise RuntimeError(f"Manifest frame is not owned by its atlas: {representation}")


def verify_thumbnail_contract(manifest: dict[str, Any], atlas: AtlasArtifact) -> None:
    thumbnails = manifest["thumbnails"]
    if len(thumbnails) != 11 or len({row["frameName"] for row in thumbnails}) != 11:
        raise RuntimeError("Thumbnail manifest must contain eleven unique atlas frames")
    if any(row["textureKey"] != atlas.texture_key or row["frameName"] not in atlas.frame_names for row in thumbnails):
        raise RuntimeError("Thumbnail manifest contains a frame outside its atlas")


def character_frame_name(
    profile_id: str,
    orientation: str,
    direction: str | None,
    frame_index: int,
) -> str:
    semantic_direction = orientation if direction is None else f"{orientation}/{direction}"
    return f"{profile_id}/sit-work/{semantic_direction}/{frame_index:02d}"


def encode_png(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format="PNG", compress_level=9, optimize=False)
    return buffer.getvalue()


def write_character_atlas_image(image: Image.Image, resolution: str) -> tuple[Path, bytes, str]:
    png_path = OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_{resolution}.png"
    webp_path = OUTPUT_ROOT / f"{CHARACTER_ATLAS_REVISION}_{resolution}.webp"
    png_bytes = encode_png(image)
    webp_bytes = encode_lossless_webp(image)
    if len(webp_bytes) < len(png_bytes):
        webp_path.write_bytes(webp_bytes)
        png_path.unlink(missing_ok=True)
        return webp_path, webp_bytes, "WEBP"
    png_path.write_bytes(png_bytes)
    webp_path.unlink(missing_ok=True)
    return png_path, png_bytes, "RGBA8888"


def encode_lossless_webp(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    encoded = buffer.getvalue()
    decoded = Image.open(BytesIO(encoded)).convert("RGBA")
    if decoded.size != image.size or decoded.tobytes() != image.convert("RGBA").tobytes():
        raise RuntimeError("Lossless WebP character atlas did not decode to the exact source RGBA bytes")
    return encoded


def encode_webp(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format="WEBP", quality=90, method=6, exact=True)
    return buffer.getvalue()


def public_url(path: Path) -> str:
    if path.parent != OUTPUT_ROOT:
        raise RuntimeError(f"Output is outside the immutable r03 directory: {path}")
    return f"{RUNTIME_PUBLIC_BASE}/{path.name}"


def resolve_source_public_path(public_path: str, source_root: Path) -> Path:
    prefix = "/assets/runtime/character/appearance-pool/"
    if not public_path.startswith(prefix):
        raise RuntimeError(f"Character source URL is outside the appearance pool: {public_path}")
    candidate = (source_root / public_path.removeprefix(prefix)).resolve()
    resolved_root = source_root.resolve()
    if not candidate.is_relative_to(resolved_root):
        raise RuntimeError(f"Character source URL escapes its source root: {public_path}")
    return candidate


def round_up(value: int, multiple: int) -> int:
    return ((value + multiple - 1) // multiple) * multiple


def read_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise RuntimeError(f"Expected JSON object: {path}")
    return value


def write_json(path: Path, value: dict[str, Any]) -> None:
    assert_shipping_json_portability(value, path)
    path.write_bytes(json_bytes(value))


def assert_shipping_json_portability(value: Any, output_path: Path, field_path: tuple[str, ...] = ()) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            assert_shipping_json_portability(child, output_path, (*field_path, str(key)))
        return
    if isinstance(value, list):
        for index, child in enumerate(value):
            assert_shipping_json_portability(child, output_path, (*field_path, str(index)))
        return
    if not isinstance(value, str):
        return
    if re.match(r"^[A-Za-z]:[\\/]", value) or value.startswith("../LLM_Corpora_Docs"):
        location = ".".join(field_path) or "<root>"
        raise RuntimeError(f"Machine-local path in shipping JSON {output_path} at {location}: {value}")


def json_bytes(value: Any) -> bytes:
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")


def deep_copy(value: Any) -> Any:
    return json.loads(json.dumps(value, ensure_ascii=False))


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def sha256_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest().upper()


def require_list(value: dict[str, Any], name: str) -> list[dict[str, Any]]:
    result = value.get(name)
    if not isinstance(result, list) or any(not isinstance(row, dict) for row in result):
        raise RuntimeError(f"Expected object list '{name}'")
    return result


def require_dict(value: dict[str, Any], name: str) -> dict[str, Any]:
    result = value.get(name)
    if not isinstance(result, dict):
        raise RuntimeError(f"Expected object field '{name}'")
    return result


def require_string(value: dict[str, Any], name: str) -> str:
    result = value.get(name)
    if not isinstance(result, str) or not result:
        raise RuntimeError(f"Expected non-empty string '{name}'")
    return result


def require_int(value: dict[str, Any], name: str) -> int:
    result = value.get(name)
    if not isinstance(result, int):
        raise RuntimeError(f"Expected integer '{name}'")
    return result


def require_sha256(value: dict[str, Any], name: str) -> str:
    result = require_string(value, name)
    if len(result) != SHA256_PATTERN_LENGTH or any(character not in "0123456789ABCDEF" for character in result):
        raise RuntimeError(f"Expected uppercase SHA-256 '{name}'")
    return result


if __name__ == "__main__":
    main()
