from __future__ import annotations

import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import build_character_appearance_pool_r02 as build  # noqa: E402


PREVIEW_ROOT = build.DOCS_OUTPUT / "preview"


def render(scene: bpy.types.Scene, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = build.CANVAS_2X
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    build.lookdev.normalize_rgba_png(path)


def parse_args() -> argparse.Namespace:
    script_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile-id", default="founder-kang-dohyeon")
    parser.add_argument("--view", choices=("back", "identity-front"), default="back")
    return parser.parse_args(script_args)


def main() -> None:
    args = parse_args()
    profile_id = args.profile_id
    profile = next(row for row in build.profiles_module.PROFILES if row["id"] == profile_id)
    build.validate_source()
    bpy.ops.wm.open_mainfile(filepath=str(build.SOURCE_BLEND), load_ui=False)
    scene = bpy.context.scene
    scene.frame_set(1)
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.camera = bpy.data.objects["TF_Fixed_Orthographic_2to1"]
    root = bpy.data.objects["TF_B_Selected_System_Root"]
    root.matrix_world = Matrix.Identity(4)
    rig = bpy.data.objects["BridgeBay_Selected_Rig"]
    rig.animation_data_clear()
    target = build.collection_for(root)
    build.hide_non_character()
    materials = build.profile_materials(profile)
    build.assign_base_appearance(profile, materials)
    build.add_profile_geometry(profile, target, root, rig, materials)
    skeleton = build.founder_skeleton(0) if profile["role"] == "founder" else build.bridge_skeleton(0)
    build.bridge_builder.apply_skeleton_pose(rig, skeleton)
    if args.view == "identity-front":
        root.matrix_world = build.concept_builder.rotation_about_center(180.0)
    bpy.context.view_layer.update()
    stem = "identity-front" if args.view == "identity-front" else "sit-work-back"
    preview_2x = PREVIEW_ROOT / f"{profile_id}_{stem}_preview-2x.png"
    render(scene, preview_2x)
    build.lookdev.downsample_rgba_box(
        preview_2x, PREVIEW_ROOT / f"{profile_id}_{stem}_preview-1x.png", factor=2,
    )
    print(PREVIEW_ROOT, flush=True)


if __name__ == "__main__":
    main()
