"""Build the shared, trimmed Facility Tile Atlas R11 runtime package.

R11 is a byte-preserving runtime derivative of the accepted R10 package.  It
does not re-render art.  Instead, it validates every R10 image and atlas against
the accepted manifest, extracts each logical 160/320 pixel frame, trims it to
its non-zero alpha bounds, and packs the unique results into one atlas per
runtime resolution.

The generated Phaser JSON Hash atlas retains the original logical canvas via
``sourceSize`` and ``spriteSourceSize``.  A two-logical-pixel gutter is edge
extruded around every unique packed rectangle (four physical pixels at 2x).
Frames with identical trimmed RGBA bytes *and* identical trim offsets share a
packed rectangle while keeping distinct namespaced frame names.

Shipping manifest/atlas JSON is deterministic compact UTF-8 with one trailing
newline.  Each atlas is encoded both as deterministic PNG and lossless WebP
(``method=6``, ``exact=True``); WebP is selected only when it is smaller and
its decoded RGBA bytes exactly match the packed image.

Regeneration order matters: restore/retain ``public/.../facility-tile-atlas/r10``
first (or pass an extracted immutable copy through ``--source-root``), run this
script, and only then prune public R01-R10 packages.  The script also writes a
source-frame hash fixture under ``src/`` so normal tests remain self-contained
after the public predecessor is removed.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any

from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SOURCE_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r10"
DEFAULT_OUTPUT_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r11"
DEFAULT_SOURCE_CONTRACT_FIXTURE_PATH = (
    REPO_ROOT / "src" / "game" / "assets" / "fixtures"
    / "facility-tile-atlas-r10-frame-contract.json"
)

SOURCE_MANIFEST_SHA256 = "0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E"
PACKAGE_REVISION = "facility-tile-atlas-r11"
LOGICAL_PADDING_1X = 2
ATLAS_SIZE_BY_RESOLUTION = {"1x": 512, "2x": 1024}
PIXEL_SCALE_BY_RESOLUTION = {"1x": 1, "2x": 2}


@dataclass(frozen=True)
class SourceFrame:
    visual_key: str
    logical_frame: str
    namespaced_frame: str
    trim_box: tuple[int, int, int, int]
    source_size: tuple[int, int]
    source_rgba: bytes
    rgba: bytes
    image: Image.Image
    pivot: tuple[float, float]

    @property
    def dedupe_key(self) -> tuple[tuple[int, int, int, int], bytes]:
        return self.trim_box, self.rgba


@dataclass(frozen=True)
class Placement:
    x: int
    y: int
    width: int
    height: int


def sha256_bytes(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest().upper()


def sha256_path(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def read_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def source_artifact_path(source_root: Path, public_url: str) -> Path:
    prefix = "/assets/runtime/facility-tile-atlas/r10/"
    if not public_url.startswith(prefix):
        raise ValueError(f"R10 artifact URL escaped the accepted source package: {public_url}")
    filename = public_url.removeprefix(prefix)
    if not filename or "/" in filename or "\\" in filename:
        raise ValueError(f"R10 artifact URL must name one direct package file: {public_url}")
    return source_root / filename


def write_pretty_json(path: Path, value: dict[str, Any]) -> None:
    path.write_bytes((json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))


def write_compact_json(path: Path, value: dict[str, Any]) -> None:
    path.write_bytes((json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))


def validate_source_manifest(manifest: dict[str, Any], source_manifest_path: Path) -> None:
    if sha256_path(source_manifest_path) != SOURCE_MANIFEST_SHA256:
        raise ValueError("The accepted R10 manifest bytes drifted; refusing to derive R11")
    if manifest.get("schemaVersion") != "1.0.0":
        raise ValueError("R10 source schemaVersion must be 1.0.0")
    if manifest.get("recordType") != "facility-tile-atlas-runtime-package":
        raise ValueError("R10 source recordType is invalid")
    if manifest.get("packageRevision") != "facility-tile-atlas-r10":
        raise ValueError("R11 must be derived only from facility-tile-atlas-r10")
    atlases = manifest.get("atlases")
    if not isinstance(atlases, list) or len(atlases) != 6:
        raise ValueError("R10 source must contain exactly six facility atlases")


def source_frames_for_resolution(
    manifest: dict[str, Any],
    resolution: str,
    source_root: Path,
) -> list[SourceFrame]:
    scale = PIXEL_SCALE_BY_RESOLUTION[resolution]
    expected_source_size = (160 * scale, 160 * scale)
    result: list[SourceFrame] = []

    for atlas in manifest["atlases"]:
        visual_key = atlas["visualKey"]
        representation = next(
            candidate
            for candidate in atlas["representations"]
            if candidate["resolution"] == resolution
        )
        image_path = source_artifact_path(source_root, representation["imageUrl"])
        atlas_path = source_artifact_path(source_root, representation["atlasUrl"])
        if sha256_path(image_path) != representation["imageSha256"]:
            raise ValueError(f"R10 image digest drifted: {image_path}")
        if sha256_path(atlas_path) != representation["atlasSha256"]:
            raise ValueError(f"R10 atlas digest drifted: {atlas_path}")

        source_atlas = read_json(atlas_path)
        source_image = Image.open(image_path).convert("RGBA")
        if source_image.size != tuple(representation["dimensions"]):
            raise ValueError(f"R10 image dimensions drifted: {image_path}")

        source_json_frames = source_atlas.get("frames")
        if not isinstance(source_json_frames, dict):
            raise ValueError(f"R10 atlas frames are invalid: {atlas_path}")
        if list(source_json_frames) != list(representation["frames"]):
            raise ValueError(f"R10 manifest/atlas frame order drifted: {atlas_path}")

        for logical_frame, manifest_frame in representation["frames"].items():
            source_json_frame = source_json_frames[logical_frame]
            packed = source_json_frame["frame"]
            expected_packed = {
                "x": manifest_frame["x"],
                "y": manifest_frame["y"],
                "w": manifest_frame["width"],
                "h": manifest_frame["height"],
            }
            if packed != expected_packed:
                raise ValueError(f"R10 manifest/atlas frame drift: {visual_key}/{logical_frame}")
            if source_json_frame.get("trimmed") is not False:
                raise ValueError(f"R10 source frame must be untrimmed: {visual_key}/{logical_frame}")
            if source_json_frame.get("sourceSize") != {
                "w": expected_source_size[0],
                "h": expected_source_size[1],
            }:
                raise ValueError(f"R10 sourceSize drift: {visual_key}/{logical_frame}")

            x = manifest_frame["x"]
            y = manifest_frame["y"]
            width = manifest_frame["width"]
            height = manifest_frame["height"]
            if (width, height) != expected_source_size:
                raise ValueError(f"R10 logical canvas drift: {visual_key}/{logical_frame}")
            logical_image = source_image.crop((x, y, x + width, y + height))
            alpha_box = logical_image.getchannel("A").getbbox()
            if alpha_box is None:
                raise ValueError(f"R10 frame is fully transparent: {visual_key}/{logical_frame}")
            trimmed = logical_image.crop(alpha_box)
            pivot_value = source_json_frame.get("pivot")
            if not isinstance(pivot_value, dict):
                raise ValueError(f"R10 pivot is missing: {visual_key}/{logical_frame}")
            result.append(SourceFrame(
                visual_key=visual_key,
                logical_frame=logical_frame,
                namespaced_frame=f"{visual_key}/{logical_frame}",
                trim_box=alpha_box,
                source_size=expected_source_size,
                source_rgba=logical_image.tobytes(),
                rgba=trimmed.tobytes(),
                image=trimmed,
                pivot=(float(pivot_value["x"]), float(pivot_value["y"])),
            ))

    return result


def unique_frames(frames: list[SourceFrame]) -> list[SourceFrame]:
    unique: dict[tuple[tuple[int, int, int, int], bytes], SourceFrame] = {}
    for frame in frames:
        unique.setdefault(frame.dedupe_key, frame)
    return sorted(
        unique.values(),
        key=lambda frame: (
            -frame.image.height,
            -frame.image.width,
            sha256_bytes(frame.rgba),
            frame.trim_box,
            frame.namespaced_frame,
        ),
    )


def pack_shelves(
    frames: list[SourceFrame],
    atlas_size: int,
    padding: int,
) -> dict[tuple[tuple[int, int, int, int], bytes], Placement]:
    x = 0
    y = 0
    row_height = 0
    placements: dict[tuple[tuple[int, int, int, int], bytes], Placement] = {}
    for frame in frames:
        outer_width = frame.image.width + padding * 2
        outer_height = frame.image.height + padding * 2
        if x + outer_width > atlas_size:
            x = 0
            y += row_height
            row_height = 0
        if y + outer_height > atlas_size:
            raise ValueError(
                f"Trimmed frames exceed the deterministic {atlas_size}x{atlas_size} atlas budget",
            )
        placements[frame.dedupe_key] = Placement(
            x=x + padding,
            y=y + padding,
            width=frame.image.width,
            height=frame.image.height,
        )
        x += outer_width
        row_height = max(row_height, outer_height)
    return placements


def extruded_image(image: Image.Image, padding: int) -> Image.Image:
    width, height = image.size
    result = Image.new("RGBA", (width + padding * 2, height + padding * 2), (0, 0, 0, 0))
    result.paste(image, (padding, padding))
    result.paste(
        image.crop((0, 0, width, 1)).resize((width, padding), Image.Resampling.NEAREST),
        (padding, 0),
    )
    result.paste(
        image.crop((0, height - 1, width, height)).resize((width, padding), Image.Resampling.NEAREST),
        (padding, padding + height),
    )
    result.paste(
        image.crop((0, 0, 1, height)).resize((padding, height), Image.Resampling.NEAREST),
        (0, padding),
    )
    result.paste(
        image.crop((width - 1, 0, width, height)).resize((padding, height), Image.Resampling.NEAREST),
        (padding + width, padding),
    )
    result.paste(image.getpixel((0, 0)), (0, 0, padding, padding))
    result.paste(image.getpixel((width - 1, 0)), (padding + width, 0, padding * 2 + width, padding))
    result.paste(image.getpixel((0, height - 1)), (0, padding + height, padding, padding * 2 + height))
    result.paste(
        image.getpixel((width - 1, height - 1)),
        (padding + width, padding + height, padding * 2 + width, padding * 2 + height),
    )
    return result


def build_representation(
    manifest: dict[str, Any],
    resolution: str,
    source_root: Path,
    output_root: Path,
) -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    scale = PIXEL_SCALE_BY_RESOLUTION[resolution]
    atlas_size = ATLAS_SIZE_BY_RESOLUTION[resolution]
    padding = LOGICAL_PADDING_1X * scale
    frames = source_frames_for_resolution(manifest, resolution, source_root)
    unique = unique_frames(frames)
    placements = pack_shelves(unique, atlas_size, padding)
    output_image = Image.new("RGBA", (atlas_size, atlas_size), (0, 0, 0, 0))
    for frame in unique:
        placement = placements[frame.dedupe_key]
        output_image.paste(
            extruded_image(frame.image, padding),
            (placement.x - padding, placement.y - padding),
        )

    atlas_name = f"facility-tiles_{resolution}.atlas.json"
    png_name = f"facility-tiles_{resolution}.png"
    webp_name = f"facility-tiles_{resolution}.webp"
    png_path = output_root / png_name
    webp_path = output_root / webp_name
    atlas_path = output_root / atlas_name
    png_bytes = encode_png(output_image)
    webp_bytes = encode_lossless_webp(output_image)
    if len(webp_bytes) < len(png_bytes):
        image_name = webp_name
        image_path = webp_path
        image_bytes = webp_bytes
        image_format = "lossless-webp"
        image_path.write_bytes(image_bytes)
        png_path.unlink(missing_ok=True)
    else:
        image_name = png_name
        image_path = png_path
        image_bytes = png_bytes
        image_format = "png"
        image_path.write_bytes(image_bytes)
        webp_path.unlink(missing_ok=True)

    atlas_frames: dict[str, dict[str, Any]] = {}
    manifest_frames_by_visual: dict[str, dict[str, Any]] = {
        atlas["visualKey"]: {} for atlas in manifest["atlases"]
    }
    for source_frame in frames:
        placement = placements[source_frame.dedupe_key]
        left, top, right, bottom = source_frame.trim_box
        frame_record = {
            "frame": {
                "x": placement.x,
                "y": placement.y,
                "w": placement.width,
                "h": placement.height,
            },
            "rotated": False,
            "trimmed": True,
            "spriteSourceSize": {
                "x": left,
                "y": top,
                "w": right - left,
                "h": bottom - top,
            },
            "sourceSize": {
                "w": source_frame.source_size[0],
                "h": source_frame.source_size[1],
            },
            "pivot": {
                "x": source_frame.pivot[0],
                "y": source_frame.pivot[1],
            },
        }
        atlas_frames[source_frame.namespaced_frame] = frame_record
        manifest_frames_by_visual[source_frame.visual_key][source_frame.logical_frame] = {
            "frameName": source_frame.namespaced_frame,
            "frame": {
                "x": placement.x,
                "y": placement.y,
                "width": placement.width,
                "height": placement.height,
            },
            "trimmed": True,
            "spriteSourceSize": {
                "x": left,
                "y": top,
                "width": right - left,
                "height": bottom - top,
            },
            "sourceSize": [source_frame.source_size[0], source_frame.source_size[1]],
        }

    atlas_document = {
        "frames": atlas_frames,
        "meta": {
            "app": "LLM Corpora deterministic shared facility runtime atlas",
            "version": "1.0.0",
            "image": image_name,
            "format": "RGBA8888",
            "size": {"w": atlas_size, "h": atlas_size},
            "scale": str(scale),
            "logicalPadding1x": LOGICAL_PADDING_1X,
            "sourcePackageRevision": "facility-tile-atlas-r10",
        },
    }
    write_compact_json(atlas_path, atlas_document)

    representation = {
        "resolution": resolution,
        "pixelScale": scale,
        "textureKey": f"llm.visual::facility-atlas/shared::{PACKAGE_REVISION}::{resolution}",
        "imageUrl": f"/assets/runtime/facility-tile-atlas/r11/{image_name}",
        "imageFormat": image_format,
        "atlasUrl": f"/assets/runtime/facility-tile-atlas/r11/{atlas_name}",
        "imageSha256": sha256_bytes(image_bytes),
        "imageRgbaSha256": sha256_bytes(output_image.tobytes()),
        "atlasSha256": sha256_path(atlas_path),
        "dimensions": [atlas_size, atlas_size],
        "paddingPixels": padding,
    }
    return manifest_frames_by_visual, representation


def build(
    source_root: Path = DEFAULT_SOURCE_ROOT,
    output_root: Path = DEFAULT_OUTPUT_ROOT,
    source_contract_fixture_path: Path = DEFAULT_SOURCE_CONTRACT_FIXTURE_PATH,
) -> None:
    source_manifest_path = source_root / "facility-tile-atlas-r10.manifest.json"
    source_manifest = read_json(source_manifest_path)
    validate_source_manifest(source_manifest, source_manifest_path)
    output_root.mkdir(parents=True, exist_ok=True)

    frame_maps: dict[str, dict[str, dict[str, Any]]] = {}
    representations: dict[str, dict[str, Any]] = {}
    for resolution in ("1x", "2x"):
        frame_maps[resolution], representations[resolution] = build_representation(
            source_manifest,
            resolution,
            source_root,
            output_root,
        )

    atlas_entries = []
    for source_atlas in source_manifest["atlases"]:
        visual_key = source_atlas["visualKey"]
        atlas_entries.append({
            "visualKey": visual_key,
            "stableAssetId": source_atlas["stableAssetId"],
            "layoutStyle": source_atlas["layoutStyle"],
            "representations": [
                {**representations[resolution], "frames": frame_maps[resolution][visual_key]}
                for resolution in ("1x", "2x")
            ],
        })

    source_frame_count = sum(
        len(atlas["representations"][0]["frames"])
        for atlas in source_manifest["atlases"]
    )
    one_x_frames = source_frames_for_resolution(source_manifest, "1x", source_root)
    unique_trimmed_count = len(unique_frames(one_x_frames))
    output_manifest = {
        "schemaVersion": "1.1.0",
        "recordType": "facility-tile-atlas-runtime-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-optimized",
        "authoritySha256": source_manifest["authoritySha256"],
        "sourcePackage": {
            "packageRevision": "facility-tile-atlas-r10",
            "manifestSha256": SOURCE_MANIFEST_SHA256,
        },
        "optimization": {
            "sharedAtlasCountPerResolution": 1,
            "sourceFrameCount": source_frame_count,
            "uniqueTrimmedRectCount": unique_trimmed_count,
            "logicalPadding1x": LOGICAL_PADDING_1X,
        },
        "projection": source_manifest["projection"],
        "atlases": atlas_entries,
    }
    write_compact_json(output_root / "facility-tile-atlas-r11.manifest.json", output_manifest)

    source_contract_frames: dict[str, dict[str, Any]] = {}
    source_totals: dict[str, dict[str, int]] = {}
    for resolution in ("1x", "2x"):
        source_frames = source_frames_for_resolution(source_manifest, resolution, source_root)
        source_contract_frames[resolution] = {}
        for frame in source_frames:
            left, top, right, bottom = frame.trim_box
            source_contract_frames[resolution][frame.namespaced_frame] = {
                "sourceSize": [frame.source_size[0], frame.source_size[1]],
                "alphaBounds": {
                    "x": left,
                    "y": top,
                    "width": right - left,
                    "height": bottom - top,
                },
                "sourceRgbaSha256": sha256_bytes(frame.source_rgba),
                "trimmedRgbaSha256": sha256_bytes(frame.rgba),
            }
        source_image_paths = []
        for atlas in source_manifest["atlases"]:
            representation = next(
                entry for entry in atlas["representations"]
                if entry["resolution"] == resolution
            )
            source_image_paths.append(
                source_artifact_path(source_root, representation["imageUrl"]),
            )
        source_totals[resolution] = {
            "compressedImageBytes": sum(path.stat().st_size for path in source_image_paths),
            "decodedPixelArea": sum(
                representation["dimensions"][0] * representation["dimensions"][1]
                for atlas in source_manifest["atlases"]
                for representation in atlas["representations"]
                if representation["resolution"] == resolution
            ),
        }
    source_contract_fixture_path.parent.mkdir(parents=True, exist_ok=True)
    write_pretty_json(source_contract_fixture_path, {
        "schemaVersion": "1.0.0",
        "recordType": "facility-tile-atlas-source-frame-contract",
        "sourcePackageRevision": "facility-tile-atlas-r10",
        "sourceManifestSha256": SOURCE_MANIFEST_SHA256,
        "sourceTotalsByResolution": source_totals,
        "framesByResolution": source_contract_frames,
    })

    print(
        f"Built {PACKAGE_REVISION}: {source_frame_count} logical frames, "
        f"{unique_trimmed_count} unique trimmed rectangles, one atlas per resolution.",
    )


def encode_png(image: Image.Image) -> bytes:
    output = BytesIO()
    image.save(output, format="PNG", compress_level=9, optimize=False)
    return output.getvalue()


def encode_lossless_webp(image: Image.Image) -> bytes:
    output = BytesIO()
    image.save(output, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    encoded = output.getvalue()
    decoded = Image.open(BytesIO(encoded)).convert("RGBA")
    if decoded.size != image.size or decoded.tobytes() != image.convert("RGBA").tobytes():
        raise RuntimeError("Lossless WebP facility atlas did not decode to the exact source RGBA bytes")
    return encoded


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-root",
        type=Path,
        required=True,
        help="Directory containing the immutable facility-tile-atlas-r10 manifest and artifacts.",
    )
    return parser.parse_args()


if __name__ == "__main__":
    arguments = parse_args()
    build(source_root=arguments.source_root.resolve())
