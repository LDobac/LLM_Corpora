"""Build the trimmed lossless WebP tutorial-logo atlas r02.

The r01 PNG canvases are immutable authoring exports.  Pass a historical
``public`` tree through ``--source-root`` when regenerating after those
predecessor payloads have been pruned from the shipping tree.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
PUBLIC_ROOT = REPO_ROOT / "public"
OUTPUT_ROOT = PUBLIC_ROOT / "assets/runtime/ui/tutorial-ai-tutor/r02"
REPORT_PATH = Path(__file__).with_name("tutorial-logo-r02.report.json")
FRAME_NAME = "tutorial-ai-tutor-logo"
SOURCE_SHA256 = {
    "1x": "44610D88F02CF07E2EA34328A281BD61775100EB1C5B8A3F287DC03EFEF802EE",
    "2x": "5A0E4694D39123567839C9966376CD6C789CB7BA76DB00297E280989C3DB5800",
}
PIXEL_SCALE = {"1x": 1, "2x": 2}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def write_compact_json(path: Path, value: object) -> None:
    path.write_text(
        json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
        newline="\n",
    )


def extrude(trimmed: Image.Image, padding: int) -> Image.Image:
    width, height = trimmed.size
    page = Image.new("RGBA", (width + padding * 2, height + padding * 2))
    page.paste(trimmed, (padding, padding))
    page.paste(trimmed.crop((0, 0, width, 1)).resize((width, padding)), (padding, 0))
    page.paste(
        trimmed.crop((0, height - 1, width, height)).resize((width, padding)),
        (padding, padding + height),
    )
    page.paste(trimmed.crop((0, 0, 1, height)).resize((padding, height)), (0, padding))
    page.paste(
        trimmed.crop((width - 1, 0, width, height)).resize((padding, height)),
        (padding + width, padding),
    )
    for source_x, source_y, target_x, target_y in (
        (0, 0, 0, 0),
        (width - 1, 0, padding + width, 0),
        (0, height - 1, 0, padding + height),
        (width - 1, height - 1, padding + width, padding + height),
    ):
        corner = trimmed.crop((source_x, source_y, source_x + 1, source_y + 1))
        page.paste(corner.resize((padding, padding)), (target_x, target_y))
    return page


def build_representation(source_public_root: Path, resolution: str) -> dict[str, object]:
    scale = PIXEL_SCALE[resolution]
    source = (
        source_public_root
        / "assets/runtime/ui/tutorial-ai-tutor/r01"
        / f"tutorial-ai-tutor-logo_{resolution}.png"
    )
    actual_source_sha = sha256(source)
    if actual_source_sha != SOURCE_SHA256[resolution]:
        raise RuntimeError(
            f"Unexpected {resolution} tutorial-logo source SHA: {actual_source_sha}"
        )

    with Image.open(source) as opened:
        rgba = opened.convert("RGBA")
    alpha_bounds = rgba.getchannel("A").getbbox()
    if alpha_bounds is None:
        raise RuntimeError(f"Tutorial-logo source has no visible pixels: {source}")
    left, top, right, bottom = alpha_bounds
    trimmed = rgba.crop(alpha_bounds)
    padding = 2 * scale
    page = extrude(trimmed, padding)

    image_name = f"tutorial-ai-tutor-logo_{resolution}.webp"
    image_path = OUTPUT_ROOT / image_name
    image_path.parent.mkdir(parents=True, exist_ok=True)
    page.save(
        image_path,
        format="WEBP",
        lossless=True,
        method=6,
        exact=True,
        exif=b"",
        icc_profile=None,
    )
    atlas = {
        "frames": {
            FRAME_NAME: {
                "frame": {
                    "x": padding,
                    "y": padding,
                    "w": trimmed.width,
                    "h": trimmed.height,
                },
                "rotated": False,
                "trimmed": True,
                "spriteSourceSize": {
                    "x": left,
                    "y": top,
                    "w": trimmed.width,
                    "h": trimmed.height,
                },
                "sourceSize": {"w": rgba.width, "h": rgba.height},
            }
        },
        "meta": {
            "app": "LLM_Corpora deterministic tutorial-logo atlas builder",
            "version": "3.0",
            "image": image_name,
            "format": "RGBA8888",
            "size": {"w": page.width, "h": page.height},
            "scale": "1",
        },
    }
    return {
        "resolution": resolution,
        "source": (
            Path("public")
            / source.relative_to(source_public_root)
        ).as_posix(),
        "target": image_path.relative_to(REPO_ROOT).as_posix(),
        "sourceSize": [rgba.width, rgba.height],
        "trim": [left, top, trimmed.width, trimmed.height],
        "pageSize": [page.width, page.height],
        "sourceBytes": source.stat().st_size,
        "imageBytes": image_path.stat().st_size,
        "imageSha256": sha256(image_path),
        "atlasData": atlas,
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-root",
        type=Path,
        required=True,
        help="Historical public root containing the immutable r01 PNG exports.",
    )
    return parser.parse_args()


def main() -> None:
    source_public_root = parse_args().source_root.resolve()
    records = [build_representation(source_public_root, resolution) for resolution in ("1x", "2x")]
    write_compact_json(REPORT_PATH, {
        "schemaVersion": 1,
        "revision": "tutorial-ai-tutor-r02",
        "codec": {"format": "webp", "lossless": True, "method": 6},
        "files": records,
    })
    print(json.dumps(records, indent=2))


if __name__ == "__main__":
    main()
