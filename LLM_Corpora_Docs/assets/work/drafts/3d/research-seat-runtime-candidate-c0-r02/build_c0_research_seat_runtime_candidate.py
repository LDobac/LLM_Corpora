from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parent / "common-lookdev-anchor"
PILOT_DIR = HERE.parent / "research-seat-pilot"
for path in (HERE, LOOKDEV_DIR, PILOT_DIR):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from c0_research_seat_runtime_spec import (  # noqa: E402
    AUTHORITY,
    CANDIDATE,
    CAMERA_CONTRACT,
    COMMON_CROP,
    MATERIAL_ASSIGNMENTS,
    ORIENTATIONS,
    OUTPUTS,
    PLACEMENT_AUTHORITY,
    RIGID_TRANSFORM,
    material_assignment_for,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    configure_main_scene,
    make_material_inventory,
    normalize_rgba_png,
)
from common_lookdev_r2_data import (  # noqa: E402
    BEVEL_TIERS_R2,
    COMMON_RIG_R2,
    MATERIAL_PRESETS_R2,
)
from extract_research_seat_blend_manifest import (  # noqa: E402
    flattened_matrix,
    mesh_sha256,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def furniture_collections() -> list[bpy.types.Collection]:
    return [
        bpy.data.collections[name]
        for name in ("MODEL_0DEG_GREYBOX", "CHAIR_0DEG_GREYBOX")
        if name in bpy.data.collections
    ]


def furniture_objects() -> list[bpy.types.Object]:
    unique = {obj for collection in furniture_collections() for obj in collection.all_objects}
    return sorted(unique, key=lambda obj: obj.name)


def mesh_objects() -> list[bpy.types.Object]:
    return [obj for obj in furniture_objects() if obj.type == "MESH"]


def remove_non_body_objects(scene: bpy.types.Scene) -> None:
    for collection_name in ("GUIDES_2X1_VALIDATION", "GUIDES_1X2_VALIDATION"):
        collection = bpy.data.collections.get(collection_name)
        if collection is not None:
            bpy.data.collections.remove(collection, do_unlink=True)
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)
    scene["contains_mannequin"] = False
    scene["floor_geometry"] = False
    scene["baked_floor_shadow"] = False


def configure_candidate_scene(scene: bpy.types.Scene) -> None:
    source_camera = scene.camera
    if source_camera is None:
        raise RuntimeError("Approved 4B source camera is missing")
    camera_matrix = source_camera.matrix_world.copy()
    camera_scale = float(source_camera.data.ortho_scale)
    configure_main_scene(scene, revision="C0_R01", rig=COMMON_RIG_R2)
    scene.camera = source_camera
    source_camera.matrix_world = camera_matrix
    source_camera.data.type = "ORTHO"
    source_camera.data.ortho_scale = camera_scale
    source_camera["camera_id"] = CAMERA_CONTRACT["camera_id"]
    source_camera["tile_pixels_1x"] = CAMERA_CONTRACT["tile_pixels_1x"]
    scene.render.resolution_x, scene.render.resolution_y = COMMON_CROP["master_pixels"]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = True
    scene["asset_id"] = CANDIDATE["stable_asset_id"]
    scene["candidate_key"] = CANDIDATE["candidate_key"]
    scene["revision"] = CANDIDATE["revision"]
    scene["status"] = CANDIDATE["status"]
    scene["geometry_authority"] = "4B-r02-meshes-with-approved-C0-2x2-placement-r01"
    scene["lookdev_authority"] = "common-lookdev-R2-scoped-candidate"
    scene["runtime_registration"] = False
    add_common_rig(scene, rig=COMMON_RIG_R2)


def assign_r2_candidate_materials() -> dict[str, dict[str, Any]]:
    materials = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2")
    report: dict[str, dict[str, Any]] = {}
    for obj in mesh_objects():
        preset, bevel_tier = material_assignment_for(obj.name)
        obj.data.materials.clear()
        obj.data.materials.append(materials[preset])
        obj["material_preset_id"] = preset
        obj["bevel_tier"] = bevel_tier
        obj["assignment_status"] = "C0-candidate-pending-approval"
        applied_widths: list[float] = []
        for modifier in obj.modifiers:
            if modifier.type != "BEVEL":
                continue
            if bevel_tier == "B3":
                modifier.width = min(float(modifier.width), BEVEL_TIERS_R2["B3"]["default_bu"])
            applied_widths.append(round(float(modifier.width), 9))
        report[obj.name] = {
            "preset": preset,
            "bevel_tier": bevel_tier,
            "bevel_widths_bu": applied_widths,
            "assignment_status": "C0-candidate-pending-approval",
        }
    return report


def object_state() -> dict[str, dict[str, Any]]:
    return {
        obj.name: {
            "mesh_sha256": mesh_sha256(obj.data),
            "matrix_local": flattened_matrix(obj.matrix_local),
            "matrix_world": flattened_matrix(obj.matrix_world),
            "parent": obj.parent.name if obj.parent else None,
        }
        for obj in mesh_objects()
    }


def project_world(scene: bpy.types.Scene, point: Vector) -> dict[str, Any]:
    normalized = world_to_camera_view(scene, scene.camera, point)
    width, height = COMMON_CROP["master_pixels"]
    master = [float(normalized.x) * width, (1.0 - float(normalized.y)) * height]
    return {
        "world": [round(float(value), 9) for value in point],
        "master_4x_pixels": [round(value, 6) for value in master],
        "2x_pixels": [round(value / 2.0, 6) for value in master],
        "1x_pixels": [round(value / 4.0, 6) for value in master],
    }


def world_bounds(obj: bpy.types.Object) -> tuple[float, float, float, float, float, float]:
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (
        min(point.x for point in points),
        min(point.y for point in points),
        min(point.z for point in points),
        max(point.x for point in points),
        max(point.y for point in points),
        max(point.z for point in points),
    )


def ground_support_points(scene: bpy.types.Scene) -> list[dict[str, Any]]:
    supports: list[dict[str, Any]] = []
    for obj in mesh_objects():
        name = obj.name.lower()
        is_support = name.endswith("_t_foot") or bool(obj.get("floor_contact_part"))
        if not is_support:
            continue
        bounds = world_bounds(obj)
        point = Vector(((bounds[0] + bounds[3]) / 2.0, (bounds[1] + bounds[4]) / 2.0, 0.0))
        supports.append({"object": obj.name, **project_world(scene, point)})
    return supports


def orientation_measurements(scene: bpy.types.Scene, orientation: str) -> dict[str, Any]:
    footprint = ORIENTATIONS[orientation]["logical_footprint"]
    placement = Vector(ORIENTATIONS[orientation]["placement_origin_world"])
    supports = ground_support_points(scene)
    if not supports:
        raise RuntimeError("No physical ground supports found")
    depth = max(supports, key=lambda item: item["world"][0] + item["world"][1])
    center = Vector((footprint[0] / 2.0, footprint[1] / 2.0, 0.0))
    chair_center = bpy.data.objects["Chair_0deg_Root"].matrix_world.translation.copy()
    return {
        "orientation": orientation,
        "logical_footprint": footprint,
        "chair_center_world": [round(float(value), 9) for value in chair_center],
        "pixel_authoritative_origin": project_world(scene, placement),
        "ground_contact": {
            "plane": ORIENTATIONS[orientation]["ground_plane_world"],
            "footprint_center": project_world(scene, center),
            "physical_support_points": supports,
        },
        "depth_ordering": {
            "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
            "anchor": depth,
            "grid_x_plus_y": round(depth["world"][0] + depth["world"][1], 9),
        },
    }


def render_master(scene: bpy.types.Scene, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(path)


def apply_shared_rigid_transform() -> None:
    transform = Matrix(RIGID_TRANSFORM["matrix_row_major"])
    for obj in furniture_objects():
        if obj.parent is None or obj.parent not in furniture_objects():
            obj.matrix_world = transform @ obj.matrix_world
    bpy.context.view_layer.update()


def main() -> None:
    for key in ("gate_4b_source_0", "lookdev_blend", "lookdev_data", "lookdev_approval", "c0_placement_approval", "c0_placement_source_0", "c0_placement_validation"):
        if not Path(AUTHORITY[key]).exists():
            raise RuntimeError(f"Missing authority input: {AUTHORITY[key]}")
    if sha256(Path(AUTHORITY["gate_4b_source_0"])) != AUTHORITY["gate_4b_source_0_sha256"]:
        raise RuntimeError("4B source hash mismatch")
    if sha256(Path(AUTHORITY["lookdev_blend"])) != AUTHORITY["lookdev_blend_sha256"]:
        raise RuntimeError("R2 blend hash mismatch")
    if sha256(Path(AUTHORITY["lookdev_data"])) != AUTHORITY["lookdev_data_sha256"]:
        raise RuntimeError("R2 data hash mismatch")
    if sha256(Path(AUTHORITY["c0_placement_approval"])) != AUTHORITY["c0_placement_approval_sha256"]:
        raise RuntimeError("C0 placement approval hash mismatch")
    if sha256(Path(AUTHORITY["c0_placement_source_0"])) != AUTHORITY["c0_placement_source_0_sha256"]:
        raise RuntimeError("C0 placement source hash mismatch")
    if sha256(Path(AUTHORITY["c0_placement_validation"])) != AUTHORITY["c0_placement_validation_sha256"]:
        raise RuntimeError("C0 placement validation hash mismatch")

    bpy.ops.wm.open_mainfile(filepath=str(AUTHORITY["c0_placement_source_0"]))
    scene = bpy.context.scene
    remove_non_body_objects(scene)
    configure_candidate_scene(scene)
    material_report = assign_r2_candidate_materials()
    source_state = object_state()
    camera_matrix = flattened_matrix(scene.camera.matrix_world)
    camera_scale = float(scene.camera.data.ortho_scale)

    measurement_o000 = orientation_measurements(scene, "o000")
    render_master(scene, OUTPUTS["master_o000"])
    OUTPUTS["blend_o000"].parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend_o000"]), check_existing=False)

    apply_shared_rigid_transform()
    target_state = object_state()
    measurement_o090 = orientation_measurements(scene, "o090")
    render_master(scene, OUTPUTS["master_o090"])
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend_o090"]), check_existing=False)

    manifest = {
        "schema_version": 1,
        **CANDIDATE,
        "authority": {
            key: {"path": str(value), "sha256": sha256(Path(value))}
            if isinstance(value, Path) and Path(value).is_file()
            else value
            for key, value in AUTHORITY.items()
        },
        "material_assignments": material_report,
        "material_rule_groups": MATERIAL_ASSIGNMENTS,
        "rigid_transform": RIGID_TRANSFORM,
        "placement_authority": PLACEMENT_AUTHORITY,
        "camera": {
            **CAMERA_CONTRACT,
            "matrix_world": camera_matrix,
            "orthographic_scale_actual": camera_scale,
        },
        "common_crop": COMMON_CROP,
        "orientations": {
            "o000": {
                "measurements": measurement_o000,
                "objects": source_state,
                "blend": {"path": str(OUTPUTS["blend_o000"]), "sha256": sha256(OUTPUTS["blend_o000"])},
                "master": {"path": str(OUTPUTS["master_o000"]), "sha256": sha256(OUTPUTS["master_o000"])},
            },
            "o090": {
                "measurements": measurement_o090,
                "objects": target_state,
                "blend": {"path": str(OUTPUTS["blend_o090"]), "sha256": sha256(OUTPUTS["blend_o090"])},
                "master": {"path": str(OUTPUTS["master_o090"]), "sha256": sha256(OUTPUTS["master_o090"])},
            },
        },
        "mannequin_in_render": False,
        "floor_geometry": False,
        "baked_floor_shadow": False,
        "runtime_registration": False,
        "production_approval": False,
    }
    OUTPUTS["scene_manifest"].write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"C0_SCENE_MANIFEST={OUTPUTS['scene_manifest']}")
    print(f"C0_MASTER_O000={OUTPUTS['master_o000']}")
    print(f"C0_MASTER_O090={OUTPUTS['master_o090']}")


if __name__ == "__main__":
    main()
