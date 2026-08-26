"""Build a direct R1 actual-1x full/cutaway comparison sheet.

The two source images are shown at exact 2x nearest-neighbor display size. The
orange boxes use the measured full-vs-cutaway diff bbox and are submission
annotation only; the source renders remain unchanged.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parents[1] / "common-lookdev-anchor"
if str(LOOKDEV_DIR) not in sys.path:
    sys.path.insert(0, str(LOOKDEV_DIR))

from common_lookdev_blender import (  # noqa: E402
    add_flat_plane,
    add_text,
    make_emission_material,
    make_image_material,
    normalize_rgba_png,
)


RENDER_DIR = HERE / "renders"
STEM = "facility-combination_c4-design-slice_R1"
FULL_PATH = RENDER_DIR / f"{STEM}_full-wall_actual-1x.png"
CUT_PATH = RENDER_DIR / f"{STEM}_cutaway_actual-1x.png"
MANIFEST_PATH = HERE / "data" / f"{STEM}.manifest.json"
OUTPUT_PATH = RENDER_DIR / f"{STEM}_direct-comparison-sheet.png"

CANVAS = (1800, 650)
PANEL_SIZE = (7.68, 4.10)  # 384x205 at exact 2x display in a 650 px / 6.5 BU view.
PANEL_CENTERS = (-4.2, 4.2)
PANEL_Y = 0.2


def add_rectangle(collection, name, center_x, center_y, box, material):
    width, height = PANEL_SIZE
    left = center_x - width / 2.0 + width * box[0] / 384.0
    right = center_x - width / 2.0 + width * box[2] / 384.0
    top = center_y + height / 2.0 - height * box[1] / 205.0
    bottom = center_y + height / 2.0 - height * box[3] / 205.0
    curve = bpy.data.curves.new(f"{name}_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = 0.028
    curve.bevel_resolution = 0
    spline = curve.splines.new("POLY")
    spline.points.add(3)
    for point, coordinate in zip(
        spline.points,
        ((left, top, 0.06, 1.0), (right, top, 0.06, 1.0), (right, bottom, 0.06, 1.0), (left, bottom, 0.06, 1.0)),
    ):
        point.co = coordinate
    spline.use_cyclic_u = True
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    curve.materials.append(material)
    return obj


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    measured = manifest["actual_1x_full_vs_cutaway_diff"]
    bottom_left = measured["changed_bbox_bottom_left"]
    # Convert the measurement's bottom-left coordinates to top-left image coordinates.
    box = [bottom_left[0], 204 - bottom_left[3], bottom_left[2], 204 - bottom_left[1]]

    scene = bpy.data.scenes.new("B_R1_DIRECT_COMPARISON_SHEET")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = CANVAS
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Comparison_World")
    scene.world.color = (0.012, 0.017, 0.024)

    collection = bpy.data.collections.new("B_R1_DIRECT_COMPARISON_CONTENT")
    scene.collection.children.link(collection)

    full_image = bpy.data.images.load(str(FULL_PATH), check_existing=False)
    cut_image = bpy.data.images.load(str(CUT_PATH), check_existing=False)
    full_material = make_image_material("R1_Full_actual1x_nearest", full_image, "Closest")
    cut_material = make_image_material("R1_Cut_actual1x_nearest", cut_image, "Closest")
    add_flat_plane(collection, "R1_FULL_actual1x", (PANEL_CENTERS[0], PANEL_Y, 0.0), PANEL_SIZE, full_material)
    add_flat_plane(collection, "R1_CUT_actual1x", (PANEL_CENTERS[1], PANEL_Y, 0.0), PANEL_SIZE, cut_material)

    orange = make_emission_material("Diff_bbox_orange", (1.0, 0.24, 0.02, 1.0))
    white = make_emission_material("Sheet_text_white", (0.94, 0.97, 1.0, 1.0))
    cyan = make_emission_material("Sheet_text_cyan", (0.04, 0.86, 1.0, 1.0))
    add_rectangle(collection, "Full_changed_W1_bbox", PANEL_CENTERS[0], PANEL_Y, box, orange)
    add_rectangle(collection, "Cut_changed_W1_bbox", PANEL_CENTERS[1], PANEL_Y, box, orange)

    add_text(collection, "Full_title", "FULL WALL  |  ordinary front W1 = 1.62 BU", (PANEL_CENTERS[0], 2.60, 0.07), 0.28, white, "CENTER")
    add_text(collection, "Cut_title", "CUTAWAY  |  ordinary front W1 = 0.46 BU", (PANEL_CENTERS[1], 2.60, 0.07), 0.28, white, "CENTER")
    add_text(collection, "Rule_line", "ORANGE BOX: ONLY ORDINARY FRONT W1 CHANGES", (0.0, -2.38, 0.07), 0.30, orange, "CENTER")
    add_text(collection, "Exception_line", "D1 / N1 / K2 / E1 / CAP1 STAY AT ORIGINAL FULL HEIGHT", (0.0, -2.78, 0.07), 0.23, cyan, "CENTER")
    add_text(
        collection,
        "Diff_line",
        f"actual 1x diff: {measured['changed_pixels_threshold_0_01']} px ({measured['changed_fraction'] * 100:.2f}%)",
        (0.0, -3.08, 0.07),
        0.18,
        white,
        "CENTER",
    )

    camera_data = bpy.data.cameras.new("Comparison_CameraData")
    camera = bpy.data.objects.new("Comparison_Camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera.rotation_euler = (0.0, 0.0, 0.0)
    # Camera looks down -Z; the default rotation already does so.
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 18.0
    scene.camera = camera

    bpy.context.window.scene = scene
    scene.render.filepath = str(OUTPUT_PATH)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(OUTPUT_PATH)
    print(json.dumps({"status": "built", "path": str(OUTPUT_PATH), "diff_bbox_top_left": box}))


if __name__ == "__main__":
    main()
