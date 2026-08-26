"""Create the A3 2x tier through the canonical Blender color-managed helper."""

from __future__ import annotations

import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
COMMON = HERE.parents[1] / "3d" / "common-lookdev-anchor"
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(COMMON))

import common_lookdev_blender  # noqa: E402
from c3_compact_rack_package_spec import CONTRACT, OUTPUTS, SOURCE_RENDERS  # noqa: E402


def main() -> None:
    # The canonical helper validates against this target before writing.
    common_lookdev_blender.CAMERA["render_pixels_1x"] = CONTRACT["canvas_2x"]
    for orientation in CONTRACT["orientations"]:
        common_lookdev_blender.downsample_rgba_box(
            SOURCE_RENDERS[orientation]["master"],
            OUTPUTS[f"png_2x_{orientation}"],
            factor=2,
        )


if __name__ == "__main__":
    main()
