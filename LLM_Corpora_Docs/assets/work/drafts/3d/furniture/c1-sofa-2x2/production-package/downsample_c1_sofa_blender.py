"""Blender-exact premultiplied-alpha box downsample for C1 package tiers."""

from __future__ import annotations

import sys
from array import array
from pathlib import Path

import bpy


DOCS = Path(__file__).resolve().parents[7]
LOOKDEV = DOCS / "assets/work/drafts/3d/common-lookdev-anchor"
sys.path.insert(0, str(LOOKDEV))
from common_lookdev_blender import write_png_rgba8  # noqa: E402


def downsample(source_path: Path, target_path: Path, factor: int) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    if width % factor or height % factor:
        raise RuntimeError(f"non-integral downsample: {width}x{height} / {factor}")
    target_width, target_height = width // factor, height // factor
    source_pixels = array("f", [0.0]) * (width * height * 4)
    source.pixels.foreach_get(source_pixels)
    target_pixels = array("f", [0.0]) * (target_width * target_height * 4)

    for ty in range(target_height):
        for tx in range(target_width):
            alpha_sum = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            for oy in range(factor):
                sy = ty * factor + oy
                for ox in range(factor):
                    sx = tx * factor + ox
                    index = (sy * width + sx) * 4
                    alpha = source_pixels[index + 3]
                    alpha_sum += alpha
                    premultiplied[0] += source_pixels[index] * alpha
                    premultiplied[1] += source_pixels[index + 1] * alpha
                    premultiplied[2] += source_pixels[index + 2] * alpha
            output_index = (ty * target_width + tx) * 4
            if alpha_sum > 1e-8:
                target_pixels[output_index] = premultiplied[0] / alpha_sum
                target_pixels[output_index + 1] = premultiplied[1] / alpha_sum
                target_pixels[output_index + 2] = premultiplied[2] / alpha_sum
            target_pixels[output_index + 3] = alpha_sum / (factor * factor)

    target_path.parent.mkdir(parents=True, exist_ok=True)
    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def main() -> None:
    args = sys.argv[sys.argv.index("--") + 1 :]
    if len(args) != 3:
        raise SystemExit("usage: -- SOURCE TARGET FACTOR")
    downsample(Path(args[0]), Path(args[1]), int(args[2]))


if __name__ == "__main__":
    main()
