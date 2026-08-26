from __future__ import annotations

import sys
from pathlib import Path

import bpy


def main() -> None:
    args = sys.argv[sys.argv.index("--") + 1 :]
    if len(args) != 2:
        raise SystemExit("usage: blender -b <blend> --python render_actual_1x.py -- <revision> <full-wall|cutaway>")
    revision, variant = args
    if variant not in {"full-wall", "cutaway"}:
        raise SystemExit(f"unknown variant: {variant}")
    scene = bpy.context.scene
    full = bpy.data.collections.get(f"30_FRONT_ORDINARY_W1_FULL_{revision}")
    cut = bpy.data.collections.get("31_FRONT_ORDINARY_W1_CUTAWAY_046")
    if full is None or cut is None:
        raise RuntimeError("variant collections missing")
    full.hide_render = variant != "full-wall"
    cut.hide_render = variant != "cutaway"
    scene.render.resolution_x = 512
    scene.render.resolution_y = 320
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    output = Path(bpy.data.filepath).parent / f"starter-office_{revision}_{variant}_actual-1x.png"
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
