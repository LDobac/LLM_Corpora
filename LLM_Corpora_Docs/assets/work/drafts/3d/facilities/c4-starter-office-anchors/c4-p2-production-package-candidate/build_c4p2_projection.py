"""Create C4-P2 isolated packaging projections from immutable C4-P1 geometry.

This script must be run by Blender with the approved C4-P1 blend already open.
It never edits source meshes, materials, camera parameters, or the source blend.
New orientation views are linked-mesh copies transformed only by rigid Z rotation.
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


HERE = Path(__file__).resolve().parent
P1_DIR = HERE.parent / "c4-p1-production-readiness-gate"
C4A_DIR = HERE.parent / "c4-a-floor"
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (P1_DIR, C4A_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from build_c4a_floor_candidates import crop_rgba, downsample_rgba, mesh_digest  # noqa: E402
from build_c4p1_readiness import add_camera, add_shadowless_rig, configure_scene  # noqa: E402


REVISION = "facility-package_c4p2-r01"
ASSET_DIR = HERE / "package-candidate" / "assets"
SOURCE_BLEND = P1_DIR / "facility-readiness_c4p1-r01.blend"
OUTPUT_BLEND = HERE / f"{REVISION}_projection.blend"
ORIENTATIONS = {"o000": 0, "o090": 90, "o180": 180, "o270": 270}
MODULE_SOURCE_ORIGINS = {
    "D1": (0.5, 2.0, 0.0),
    "N1": (2.0, 2.0, 0.0),
    "E1": (0.5, 0.5, 0.0),
    "CAP1": (2.0, 0.5, 0.0),
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def module_members(scene: bpy.types.Scene, module_id: str) -> list[bpy.types.Object]:
    if module_id in {"D1", "N1"}:
        return sorted(
            (obj for obj in scene.objects if obj.type == "MESH" and obj.get("module_candidate") == module_id),
            key=lambda item: item.name,
        )
    prefix = f"C4P1_{module_id}_"
    return sorted(
        (obj for obj in scene.objects if obj.type == "MESH" and obj.name.startswith(prefix)),
        key=lambda item: item.name,
    )


def link_rigid_copy(
    source: bpy.types.Object,
    target_collection: bpy.types.Collection,
    source_pivot: tuple[float, float, float],
    degrees: int,
) -> bpy.types.Object:
    linked = source.copy()
    linked.data = source.data
    linked.animation_data_clear()
    linked.name = f"{source.name.split('.')[0]}_{degrees:03d}_PACKAGE_COPY"
    target_collection.objects.link(linked)
    translate_to_origin = Matrix.Translation((-source_pivot[0], -source_pivot[1], -source_pivot[2]))
    rotate = Matrix.Rotation(math.radians(degrees), 4, "Z")
    translate_to_target = Matrix.Translation((0.5, 0.5, 0.0))
    linked.matrix_world = translate_to_target @ rotate @ translate_to_origin @ source.matrix_world
    linked["p2_projection_only"] = True
    linked["source_object"] = source.name
    linked["rigid_rotation_degrees"] = degrees
    return linked


def make_module_scene(module_id: str, orientation: str, degrees: int) -> tuple[bpy.types.Scene, list[dict]]:
    source_scene = bpy.data.scenes["C4P1_MODULES_R2"]
    scene = configure_scene(f"C4P2_{module_id}_{orientation.upper()}", "isolated-package-projection")
    collection = bpy.data.collections.new(f"{scene.name}_BODY")
    scene.collection.children.link(collection)
    records = []
    members = module_members(source_scene, module_id)
    if not members:
        raise RuntimeError(f"No P1 source geometry for {module_id}")
    for source in members:
        source_digest = mesh_digest(source)
        linked = link_rigid_copy(source, collection, MODULE_SOURCE_ORIGINS[module_id], degrees)
        copy_digest = mesh_digest(linked)
        if source_digest != copy_digest:
            raise RuntimeError(f"Geometry digest changed for {source.name}")
        records.append({
            "source_object": source.name,
            "source_mesh_digest": source_digest,
            "copy_mesh_digest": copy_digest,
            "same_mesh_datablock": linked.data == source.data,
            "rigid_rotation_degrees": degrees,
        })
    add_camera(scene, target=(0.5, 0.5, 0.65))
    add_shadowless_rig(scene, target=(0.5, 0.5, 0.6))
    scene["candidate_status"] = "nonproduction-package-projection"
    scene["source_visual_authority"] = "C4-P1-scoped-visual-approval"
    scene["geometry_modified"] = False
    scene["material_modified"] = False
    scene["rigid_rotation_only"] = True
    return scene, records


def make_f1_scene(orientation: str) -> tuple[bpy.types.Scene, list[dict]]:
    source_scene = bpy.data.scenes[f"C4P1_CUTAWAY_{orientation.upper()}_F1"]
    scene = configure_scene(f"C4P2_F1_{orientation.upper()}", "isolated-segmented-cutaway-package-projection")
    collection = bpy.data.collections.new(f"{scene.name}_SEGMENTS")
    scene.collection.children.link(collection)
    records = []
    for source in sorted((obj for obj in source_scene.objects if obj.type == "MESH" and ("F1_" in obj.name) and "InteriorProbe" not in obj.name), key=lambda item: item.name):
        linked = source.copy()
        linked.data = source.data
        linked.animation_data_clear()
        linked.name = f"{source.name}_PACKAGE_COPY"
        collection.objects.link(linked)
        source_digest = mesh_digest(source)
        copy_digest = mesh_digest(linked)
        if source_digest != copy_digest:
            raise RuntimeError(f"Geometry digest changed for {source.name}")
        records.append({
            "source_object": source.name,
            "component_role": source.get("component_role"),
            "source_mesh_digest": source_digest,
            "copy_mesh_digest": copy_digest,
            "same_mesh_datablock": linked.data == source.data,
            "rigid_rotation_degrees": 0,
        })
    if len(records) != 3:
        raise RuntimeError(f"Expected 3 F1 segments for {orientation}, got {len(records)}")
    add_camera(scene, target=(1.5, 1.5, 0.65))
    add_shadowless_rig(scene, target=(1.5, 1.5, 0.6))
    scene["candidate_status"] = "nonproduction-segment-binding-blocked"
    scene["source_visual_authority"] = "C4-P1-scoped-visual-approval"
    scene["front_visible_height_bu"] = 0.46
    scene["geometry_modified"] = False
    scene["material_modified"] = False
    scene["rigid_rotation_only"] = True
    return scene, records


def render_and_scale(scene: bpy.types.Scene, module_id: str, orientation: str, large_canvas: bool) -> dict:
    temp_full = ASSET_DIR / f".{REVISION}_{module_id.lower()}_{orientation}_full-4x.png"
    temp_crop = ASSET_DIR / f".{REVISION}_{module_id.lower()}_{orientation}_crop-4x.png"
    out_2x = ASSET_DIR / f"{REVISION}_{module_id.lower()}_{orientation}_2x.png"
    out_1x = ASSET_DIR / f"{REVISION}_{module_id.lower()}_{orientation}_1x.png"
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(temp_full)
    bpy.context.window.scene = scene
    bpy.ops.render.render(write_still=True)
    if large_canvas:
        crop_rgba(temp_full, temp_crop, 0, 7, 1024, 768)
    else:
        # Same common camera, fixed 128x144 1x package canvas and [64,124] ground origin.
        crop_rgba(temp_full, temp_crop, 256, 237, 512, 576)
    downsample_rgba(temp_crop, out_2x, 2)
    downsample_rgba(temp_crop, out_1x, 4)
    temp_full.unlink(missing_ok=True)
    temp_crop.unlink(missing_ok=True)
    return {
        "one_x": {"file": out_1x.name, "sha256": sha256(out_1x)},
        "two_x": {"file": out_2x.name, "sha256": sha256(out_2x)},
        "canvas_1x": [256, 192] if large_canvas else [128, 144],
        "origin_1x": [128, 160] if large_canvas else [64, 124],
    }


def main() -> None:
    if Path(bpy.data.filepath).resolve() != SOURCE_BLEND.resolve():
        raise RuntimeError(f"Open immutable P1 blend first: {SOURCE_BLEND}")
    source_blend_hash_before = sha256(SOURCE_BLEND)
    records = {"source_blend": str(SOURCE_BLEND), "source_blend_sha256": source_blend_hash_before, "modules": {}}

    output_scenes = []
    for module_id in ("D1", "N1", "E1", "CAP1"):
        records["modules"][module_id] = {}
        for orientation, degrees in ORIENTATIONS.items():
            scene, geometry = make_module_scene(module_id, orientation, degrees)
            output_scenes.append(scene)
            records["modules"][module_id][orientation] = {
                "geometry": geometry,
                "render": render_and_scale(scene, module_id, orientation, False),
            }

    records["modules"]["F1"] = {}
    for orientation in ORIENTATIONS:
        scene, geometry = make_f1_scene(orientation)
        output_scenes.append(scene)
        records["modules"]["F1"][orientation] = {
            "geometry": geometry,
            "render": render_and_scale(scene, "F1", orientation, True),
        }

    for scene in list(bpy.data.scenes):
        if scene not in output_scenes:
            bpy.data.scenes.remove(scene)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND))
    if sha256(SOURCE_BLEND) != source_blend_hash_before:
        raise RuntimeError("Immutable P1 source blend changed")
    records["projection_blend"] = str(OUTPUT_BLEND)
    records["projection_blend_sha256"] = sha256(OUTPUT_BLEND)
    records["source_blend_unchanged"] = True
    (HERE / f"{REVISION}.geometry-lock.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
    print(json.dumps({"status": "built", "scenes": len(output_scenes), "renders": 20, "source_blend_unchanged": True}))


if __name__ == "__main__":
    main()
