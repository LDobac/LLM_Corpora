"""Build deterministic C4-B straight wall candidates and review artifacts."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


HERE = Path(__file__).resolve().parent
C4A_DIR = HERE.parent / "c4-a-floor"
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, C4A_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4b_wall_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    ORIENTATIONS,
    OUTPUTS,
    RUNTIME_BOUNDARY,
    WALL_CONTRACT,
)
from c4a_floor_spec import CANDIDATES as FLOOR_CANDIDATES  # noqa: E402
from build_c4a_floor_candidates import (  # noqa: E402
    SEAM_COLOR as FLOOR_SEAM_COLOR,
    TOP_COLOR as FLOOR_TOP_COLOR,
    add_camera,
    add_module as add_floor_module,
    crop_rgba,
    downsample_rgba,
    draw_cross,
    draw_line,
    flatten_matrix,
    make_technical_material,
    mesh_digest,
    project_top_left,
    sheet_image,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    add_text,
    configure_main_scene,
    image_alpha_summary,
    make_checker_material,
    make_collection,
    make_emission_material,
    normalize_rgba_png,
    render_scene,
    set_active_scene,
    srgb_hex_to_linear_rgba,
    write_png_rgba8,
)
from common_lookdev_r2_data import COMMON_RIG_R2  # noqa: E402


WALL_COLOR = "#64717A"
REVIEW_BACKGROUND = "#101923"
FLOOR_APPROVAL_SHA256 = AUTHORITY_INPUTS["c4a_floor_b_scoped_approval"]["sha256_at_approval"]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def box_mesh(name: str, center: tuple[float, float, float], size: tuple[float, float, float]) -> bpy.types.Mesh:
    cx, cy, cz = center
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (cx - sx, cy - sy, cz - sz),
        (cx + sx, cy - sy, cz - sz),
        (cx + sx, cy + sy, cz - sz),
        (cx - sx, cy + sy, cz - sz),
        (cx - sx, cy - sy, cz + sz),
        (cx + sx, cy - sy, cz + sz),
        (cx + sx, cy + sy, cz + sz),
        (cx - sx, cy + sy, cz + sz),
    ]
    faces = [
        (0, 3, 2, 1),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh["canonical_boundary_length_bu"] = WALL_CONTRACT["boundary_length_bu"]
    mesh["wall_thickness_bu"] = WALL_CONTRACT["shared_wall_thickness_bu_proposal"]
    return mesh


def make_wall_meshes() -> dict[str, bpy.types.Mesh]:
    meshes: dict[str, bpy.types.Mesh] = {}
    for candidate_key, candidate in CANDIDATES.items():
        height = float(candidate["wall_height_bu"])
        mesh = box_mesh(
            f"C4B_{candidate_key}_CanonicalWallMesh",
            (0.0, 0.5, height / 2.0),
            (1.0, WALL_CONTRACT["shared_wall_thickness_bu_proposal"], height),
        )
        mesh["candidate_id"] = candidate["candidate_id"]
        mesh["wall_height_bu"] = height
        meshes[candidate_key] = mesh
    return meshes


def module_root_world(orientation_key: str, module_index: int) -> tuple[float, float, float]:
    if orientation_key == "O000":
        return (module_index + 0.5, 0.5, 0.0)
    return (0.5, module_index + 0.5, 0.0)


def add_wall_module(
    collection: bpy.types.Collection,
    candidate_key: str,
    orientation_key: str,
    module_index: int,
    mesh: bpy.types.Mesh,
    material: bpy.types.Material,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    candidate = CANDIDATES[candidate_key]
    orientation = ORIENTATIONS[orientation_key]
    stable_id = f"c4b-{candidate_key.lower()}-{orientation_key.lower()}-m{module_index:02d}"
    root = bpy.data.objects.new(f"C4B_{candidate_key}_{orientation_key}_M{module_index:02d}_Root", None)
    collection.objects.link(root)
    root.location = module_root_world(orientation_key, module_index)
    root.rotation_euler.z = math.radians(orientation["root_rotation_z_degrees"])
    root["component_role"] = "straight-wall-module-root"
    root["candidate_id"] = candidate["candidate_id"]
    root["orientation_id"] = orientation["orientation_id"]
    root["stable_instance_id"] = stable_id
    root["module_kind"] = "straight-wall-boundary"
    root["common_world_depth_participation"] = True
    root["root_is_pixel_authoritative_origin"] = True

    wall = bpy.data.objects.new(f"C4B_{candidate_key}_{orientation_key}_M{module_index:02d}_WallBody", mesh)
    collection.objects.link(wall)
    wall.parent = root
    wall.data.materials.clear()
    wall.data.materials.append(material)
    wall["component_role"] = "straight-wall-body"
    wall["render_pass"] = "common-occludable-world-depth"
    wall["casts_engine_contact_shadow"] = False
    wall["baked_contact_shadow"] = False
    wall["shared_source_geometry"] = True
    return root, wall


def add_floor_reference(
    collection: bpy.types.Collection,
    orientation_key: str,
    repeat: bool,
    top_material: bpy.types.Material,
    seam_material: bpy.types.Material,
) -> None:
    tile_count = 2 if repeat else 1
    for index in range(tile_count):
        tile_x, tile_y = (index, 0) if orientation_key == "O000" else (0, index)
        created = add_floor_module(collection, "B", tile_x, tile_y, top_material, seam_material)
        for obj in created:
            obj["render_pass"] = "base-surface"
            obj["floor_regression_approval_sha256"] = FLOOR_APPROVAL_SHA256


def scene_name(candidate_key: str, orientation_key: str, repeat: bool) -> str:
    return f"C4B_{candidate_key}_{orientation_key}_{'REPEAT_2' if repeat else 'SINGLE'}"


def create_scene(
    candidate_key: str,
    orientation_key: str,
    repeat: bool,
    wall_mesh: bpy.types.Mesh,
) -> tuple[bpy.types.Scene, bpy.types.Collection, bpy.types.Collection]:
    name = scene_name(candidate_key, orientation_key, repeat)
    scene = bpy.data.scenes.new(name)
    configure_main_scene(scene, revision=name, rig=COMMON_RIG_R2)
    scene["asset_id"] = CANDIDATES[candidate_key]["candidate_id"]
    scene["status"] = "review-candidate-not-approved"
    scene["module_kind"] = "straight-wall-boundary"
    scene["wall_body_pass"] = "common-occludable-world-depth"
    scene["floor_reference_pass"] = "base-surface"
    scene["common_world_depth_participation"] = True
    scene["engine_shadow_enabled"] = False
    scene["baked_contact_shadow"] = False
    scene["production_material_authority"] = False
    scene["floor_regression_candidate"] = "C4-A-B"
    scene["floor_regression_approval_sha256"] = FLOOR_APPROVAL_SHA256
    scene.render.resolution_x, scene.render.resolution_y = CAMERA_CONTRACT["full_render_pixels_4x"]

    floor_collection = make_collection(scene, f"{name}_FLOOR_REFERENCE_BASE_SURFACE")
    wall_collection = make_collection(scene, f"{name}_WALL_BODY_COMMON_WORLD_DEPTH")
    floor_top = make_technical_material(f"{name}_FloorTop", FLOOR_TOP_COLOR, 0.86)
    floor_seam = make_technical_material(f"{name}_FloorSeam", FLOOR_SEAM_COLOR, 0.92)
    wall_material = make_technical_material(f"{name}_WallGrey", WALL_COLOR, 0.88)
    add_floor_reference(floor_collection, orientation_key, repeat, floor_top, floor_seam)

    module_count = 2 if repeat else 1
    for module_index in range(module_count):
        add_wall_module(wall_collection, candidate_key, orientation_key, module_index, wall_mesh, wall_material)

    if repeat:
        target = [1.0, 0.5, 0.9] if orientation_key == "O000" else [0.5, 1.0, 0.9]
    else:
        target = [0.5, 0.5, 0.9]
    add_camera(scene, target, f"{name}_Camera")
    add_common_rig(scene, rig=COMMON_RIG_R2)
    for light in (obj for obj in scene.objects if obj.type == "LIGHT"):
        light.data.use_shadow = False
        light["shadow_disabled_for_no-baked-contact-shadow-review"] = True
    return scene, floor_collection, wall_collection


def transform_local(root_world: tuple[float, float, float], rotation_degrees: float, point: list[float]) -> tuple[float, float, float]:
    angle = math.radians(rotation_degrees)
    cosine, sine = math.cos(angle), math.sin(angle)
    x = point[0] * cosine - point[1] * sine + root_world[0]
    y = point[0] * sine + point[1] * cosine + root_world[1]
    return (x, y, point[2] + root_world[2])


def crop_definition(scene: bpy.types.Scene, orientation_key: str, repeat: bool) -> dict[str, Any]:
    set_active_scene(scene)
    bpy.context.view_layer.update()
    if repeat:
        center_world = (1.0, 0.5, 0.0) if orientation_key == "O000" else (0.5, 1.0, 0.0)
        target = WALL_CONTRACT["repeat_center_pixels_1x_alignment_target"]
        master_size = WALL_CONTRACT["repeat_canvas_pixels_master_4x"]
    else:
        center_world = tuple(ORIENTATIONS[orientation_key]["single_root_world_bu"])
        target = WALL_CONTRACT["single_origin_pixels_1x_alignment_target"]
        master_size = WALL_CONTRACT["single_canvas_pixels_master_4x"]
    projected = project_top_left(scene, center_world)
    left = round(projected[0] - target[0] * 4.0)
    top = round(projected[1] - target[1] * 4.0)
    return {
        "center_world_bu": list(center_world),
        "center_full_frame_4x": [round(value, 6) for value in projected],
        "crop_top_left_4x": [left, top],
        "master_pixels_4x": master_size,
        "one_pixels": [master_size[0] // 4, master_size[1] // 4],
        "alignment_target_pixels_1x": target,
        "camera_matrix_world": flatten_matrix(scene.camera.matrix_world),
        "orthographic_scale": round(float(scene.camera.data.ortho_scale), 12),
    }


def local_1x(scene: bpy.types.Scene, crop: dict[str, Any], point: tuple[float, float, float]) -> list[float]:
    full = project_top_left(scene, point)
    left, top = crop["crop_top_left_4x"]
    return [round((full[0] - left) / 4.0, 6), round((full[1] - top) / 4.0, 6)]


def measure_scene(scene: bpy.types.Scene, candidate_key: str, orientation_key: str, repeat: bool) -> dict[str, Any]:
    crop = crop_definition(scene, orientation_key, repeat)
    height = CANDIDATES[candidate_key]["wall_height_bu"]
    if repeat:
        seam_world = (1.0, 1.0)
        crop["repeat_joint_centerline_pixels_1x"] = [
            local_1x(scene, crop, (seam_world[0], seam_world[1], 0.0)),
            local_1x(scene, crop, (seam_world[0], seam_world[1], height)),
        ]
        crop["module_origins_pixels_1x"] = [
            local_1x(scene, crop, module_root_world(orientation_key, index)) for index in range(2)
        ]
        return crop

    orientation = ORIENTATIONS[orientation_key]
    root_world = tuple(orientation["single_root_world_bu"])
    rotation = orientation["root_rotation_z_degrees"]
    endpoints = [
        transform_local(root_world, rotation, point)
        for point in WALL_CONTRACT["canonical_boundary_endpoints_local_bu"]
    ]
    top_endpoints = [(point[0], point[1], height) for point in endpoints]
    endpoint_pixels = [local_1x(scene, crop, point) for point in endpoints]
    top_pixels = [local_1x(scene, crop, point) for point in top_endpoints]
    depth_index = 0 if orientation["pixel_depth_anchor_endpoint"] == "start-near" else 1
    crop.update(
        {
            "pixel_authoritative_origin_1x": local_1x(scene, crop, root_world),
            "boundary_endpoints_world_bu": [list(point) for point in endpoints],
            "boundary_contact_segment_pixels_1x": endpoint_pixels,
            "wall_top_segment_pixels_1x": top_pixels,
            "pixel_depth_anchor_world_bu": list(endpoints[depth_index]),
            "pixel_depth_anchor_1x": endpoint_pixels[depth_index],
            "occlusion_baseline_segment_pixels_1x": endpoint_pixels,
            "occlusion_vertical_interval_pixels_1x": [
                round(min(point[1] for point in top_pixels), 6),
                round(max(point[1] for point in endpoint_pixels), 6),
            ],
            "projected_wall_height_pixels_1x": round(
                sum(endpoint_pixels[index][1] - top_pixels[index][1] for index in range(2)) / 2.0,
                6,
            ),
        }
    )
    return crop


def render_crop_downsample(
    scene: bpy.types.Scene,
    crop: dict[str, Any],
    full_path: Path,
    master_path: Path,
    one_path: Path,
) -> None:
    render_scene(scene, full_path)
    normalize_rgba_png(full_path)
    left, top = crop["crop_top_left_4x"]
    width, height = crop["master_pixels_4x"]
    crop_rgba(full_path, master_path, left, top, width, height)
    downsample_rgba(master_path, one_path)


def render_body_and_composite(
    scene: bpy.types.Scene,
    floor_collection: bpy.types.Collection,
    candidate_key: str,
    orientation_key: str,
    repeat: bool,
) -> dict[str, Any]:
    measurement = measure_scene(scene, candidate_key, orientation_key, repeat)
    suffix = "repeat" if repeat else "single"
    body_prefix = f"{candidate_key}_{orientation_key}"

    floor_collection.hide_render = False
    render_crop_downsample(
        scene,
        measurement,
        OUTPUTS[f"full_composite_{suffix}_{body_prefix}"],
        OUTPUTS[f"master_composite_{suffix}_{body_prefix}"],
        OUTPUTS[f"one_composite_{suffix}_{body_prefix}"],
    )
    floor_collection.hide_render = True
    render_crop_downsample(
        scene,
        measurement,
        OUTPUTS[f"full_{suffix}_{body_prefix}"],
        OUTPUTS[f"master_{suffix}_{body_prefix}"],
        OUTPUTS[f"one_{suffix}_{body_prefix}"],
    )
    floor_collection.hide_render = False
    return measurement


def draw_tick(pixels: array, width: int, height: int, x: int, y: int, color: tuple[float, float, float, float]) -> None:
    draw_line(pixels, width, height, [x - 3, y], [x + 3, y], color)


def make_overlay(source_path: Path, target_path: Path, measurement: dict[str, Any]) -> None:
    image = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    yellow = (1.0, 0.62, 0.02, 1.0)
    cyan = (0.02, 0.82, 1.0, 1.0)
    magenta = (1.0, 0.05, 0.62, 1.0)
    green = (0.25, 1.0, 0.55, 1.0)
    draw_line(pixels, width, height, *measurement["occlusion_baseline_segment_pixels_1x"], yellow)
    draw_line(pixels, width, height, *measurement["wall_top_segment_pixels_1x"], green)
    draw_cross(pixels, width, height, measurement["pixel_authoritative_origin_1x"], cyan)
    draw_cross(pixels, width, height, measurement["pixel_depth_anchor_1x"], magenta)
    ruler_x = 112
    ruler_bottom = 124
    ruler_top = ruler_bottom - CAMERA_CONTRACT["character_reference_height_pixels_1x"]
    draw_line(pixels, width, height, [ruler_x, ruler_top], [ruler_x, ruler_bottom], cyan)
    draw_tick(pixels, width, height, ruler_x, ruler_top, cyan)
    draw_tick(pixels, width, height, ruler_x, ruler_bottom, cyan)
    write_png_rgba8(target_path, width, height, pixels)
    bpy.data.images.remove(image)


def create_review_sheet() -> bpy.types.Scene:
    scene = bpy.data.scenes.new("C4B_WALL_W1_W2_VISUAL_GATE")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2600
    scene.render.resolution_y = 1900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.display_settings.display_device = "sRGB"
    scene.world = bpy.data.worlds.new("C4B_WALL_VISUAL_GATE_World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = srgb_hex_to_linear_rgba(REVIEW_BACKGROUND)
    scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 1.0
    collection = make_collection(scene, "C4B_WALL_VISUAL_GATE_LAYOUT")
    camera_data = bpy.data.cameras.new("C4B_WALL_VISUAL_GATE_CameraData")
    camera = bpy.data.objects.new("C4B_WALL_VISUAL_GATE_Camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 26.0
    scene.camera = camera

    white = make_emission_material("C4B_Sheet_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material("C4B_Sheet_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    yellow = make_emission_material("C4B_Sheet_Yellow", srgb_hex_to_linear_rgba("#FFC75A"))
    checker = make_checker_material("C4B_Sheet_Checker")
    add_text(collection, "C4B_Title", "C4-B STRAIGHT WALL / HEIGHT + SHARED THICKNESS GATE", (-12.2, 8.25, 0.4), 0.40, white)
    add_text(collection, "C4B_Subtitle", "2:1 / 64x32 / BODY + FLOOR-B PASSES SEPARATE / NEUTRAL GREYBOX / NO BAKED SHADOW", (-12.2, 7.73, 0.4), 0.18, cyan)

    for candidate_index, candidate_key in enumerate(("W1", "W2")):
        center_x = -6.2 if candidate_index == 0 else 6.2
        height = CANDIDATES[candidate_key]["wall_height_bu"]
        header = f"{candidate_key}  HEIGHT {height:.2f} BU  /  SHARED THICKNESS 0.18 BU"
        add_text(collection, f"{candidate_key}_Header", header, (center_x, 7.05, 0.4), 0.25, white, align="CENTER")
        for orientation_index, orientation_key in enumerate(("O000", "O090")):
            x = center_x - 2.3 if orientation_index == 0 else center_x + 2.3
            add_text(collection, f"{candidate_key}_{orientation_key}_Label", f"{orientation_key} / ACTUAL 1X", (x, 6.78, 0.4), 0.15, cyan, align="CENTER")
            composite_single = OUTPUTS[f"one_composite_single_{candidate_key}_{orientation_key}"]
            sheet_image(collection, f"{candidate_key}_{orientation_key}_Actual", composite_single, (x, 5.90), 1.0, checker)
            add_text(collection, f"{candidate_key}_{orientation_key}_ZoomLabel", "2.2X NEAREST", (x, 5.02, 0.4), 0.14, cyan, align="CENTER")
            sheet_image(collection, f"{candidate_key}_{orientation_key}_Zoom", composite_single, (x, 3.30), 2.2, checker)
            add_text(collection, f"{candidate_key}_{orientation_key}_RepeatLabel", "2-MODULE REPEAT", (x, 1.56, 0.4), 0.14, cyan, align="CENTER")
            sheet_image(
                collection,
                f"{candidate_key}_{orientation_key}_Repeat",
                OUTPUTS[f"one_composite_repeat_{candidate_key}_{orientation_key}"],
                (x, 0.25),
                1.35,
                checker,
            )
            add_text(collection, f"{candidate_key}_{orientation_key}_OverlayLabel", "O / DEPTH / BASE / TOP / 80PX", (x, -1.05, 0.4), 0.13, yellow, align="CENTER")
            sheet_image(
                collection,
                f"{candidate_key}_{orientation_key}_Overlay",
                OUTPUTS[f"review_overlay_{candidate_key}_{orientation_key}"],
                (x, -2.58),
                1.8,
                checker,
            )

    add_text(collection, "C4B_Footer1", "VISUAL DECISION: W1 or W2; choice also accepts the shared 0.18 BU greybox thickness", (-12.2, -4.68, 0.4), 0.20, white)
    add_text(collection, "C4B_Footer2", "YELLOW=occlusion baseline / MAGENTA=pixel depth anchor / CYAN=origin + 80px character ruler / GREEN=wall top", (-12.2, -5.14, 0.4), 0.16, cyan)
    add_text(collection, "C4B_Footer3", "PENDING C4 ASSEMBLY: single-anchor sufficiency and front-wall cutaway policy", (-12.2, -5.58, 0.4), 0.17, white)
    add_text(collection, "C4B_Footer4", "NOT APPROVED: production material / runtime implementation / C4-C / doors-windows-junctions", (-12.2, -6.00, 0.4), 0.16, cyan)
    render_scene(scene, OUTPUTS["review_sheet"])
    return scene


def write_scene_manifest(scenes: dict[str, bpy.types.Scene], wall_meshes: dict[str, bpy.types.Mesh]) -> None:
    objects: dict[str, Any] = {}
    for key, scene in scenes.items():
        objects[key] = {
            obj.name: {
                "type": obj.type,
                "matrix_world": flatten_matrix(obj.matrix_world),
                "mesh_hash": mesh_digest(obj) if obj.type == "MESH" else None,
                "mesh_data_name": obj.data.name if obj.type == "MESH" else None,
                "component_role": obj.get("component_role"),
                "render_pass": obj.get("render_pass"),
                "stable_instance_id": obj.get("stable_instance_id"),
            }
            for obj in sorted(scene.objects, key=lambda item: item.name)
            if obj.type in {"MESH", "EMPTY"}
        }
    manifest = {
        "schema_version": 1,
        "asset_scope": "C4-B-straight-wall-review-candidates",
        "status": "review-candidate-not-approved",
        "blender_version": bpy.app.version_string,
        "canonical_wall_meshes": {
            key: {"mesh_data_name": mesh.name, "mesh_sha256": mesh_digest(next(obj for obj in bpy.data.objects if obj.data == mesh))}
            for key, mesh in wall_meshes.items()
        },
        "objects": objects,
    }
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


def write_metadata(measurements: dict[str, Any], wall_meshes: dict[str, bpy.types.Mesh]) -> None:
    candidates: dict[str, Any] = {}
    for candidate_key, candidate in CANDIDATES.items():
        orientations: dict[str, Any] = {}
        for orientation_key, orientation in ORIENTATIONS.items():
            single = measurements[candidate_key][orientation_key]["single"]
            repeat = measurements[candidate_key][orientation_key]["repeat"]
            prefix = f"{candidate_key}_{orientation_key}"
            orientations[orientation_key] = {
                **orientation,
                "canvas_pixels_1x": WALL_CONTRACT["single_canvas_pixels_1x"],
                "pixel_authoritative_origin_1x": single["pixel_authoritative_origin_1x"],
                "ground_contact": {
                    "local_rectangle_bu": WALL_CONTRACT["ground_contact_local_rectangle_bu"],
                    "bottom_plane_z_bu": 0.0,
                    "boundary_contact_segment_world_bu": single["boundary_endpoints_world_bu"],
                },
                "pixel_depth_anchor": {
                    "pixels_1x": single["pixel_depth_anchor_1x"],
                    "world_bu": single["pixel_depth_anchor_world_bu"],
                    "role": DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_role"],
                    "sort_participation": True,
                },
                "occlusion": {
                    "baseline_segment_pixels_1x": single["occlusion_baseline_segment_pixels_1x"],
                    "vertical_interval_pixels_1x": single["occlusion_vertical_interval_pixels_1x"],
                    "single_anchor_sufficiency": DEPTH_OCCLUSION_CONTRACT["single_anchor_sufficiency"],
                    "failure_action": DEPTH_OCCLUSION_CONTRACT["single_anchor_failure_action"],
                },
                "repeat_seam": {
                    **WALL_CONTRACT["repeat_connection"],
                    "joint_centerline_pixels_1x": repeat["repeat_joint_centerline_pixels_1x"],
                    "compatible_orientation": orientation_key,
                },
                "alpha": {
                    "format": "RGBA8",
                    "zero_rgb_at_zero_alpha": True,
                    "transparent_corners_required": True,
                    "body_single_summary": image_alpha_summary(OUTPUTS[f"one_single_{prefix}"]),
                    "body_repeat_summary": image_alpha_summary(OUTPUTS[f"one_repeat_{prefix}"]),
                },
                "engine_shadow": {
                    "enabled_in_geometry_review": False,
                    "render_layer": "engine-separate",
                    "baked_into_body_png": False,
                    "required_kernel_if_enabled_later": RUNTIME_BOUNDARY["S2_shadow_kernel"],
                },
                "outputs": {
                    "body_single_master_4x": str(OUTPUTS[f"master_single_{prefix}"]),
                    "body_single_1x": str(OUTPUTS[f"one_single_{prefix}"]),
                    "floor_B_composite_single_1x": str(OUTPUTS[f"one_composite_single_{prefix}"]),
                    "body_repeat_master_4x": str(OUTPUTS[f"master_repeat_{prefix}"]),
                    "body_repeat_1x": str(OUTPUTS[f"one_repeat_{prefix}"]),
                    "floor_B_composite_repeat_1x": str(OUTPUTS[f"one_composite_repeat_{prefix}"]),
                    "overlay": str(OUTPUTS[f"review_overlay_{prefix}"]),
                },
                "measurements": {"single": single, "repeat_2": repeat},
            }
        sample_scene = scenes_global[f"{candidate_key}_O000_single"]
        sample_wall = next(obj for obj in sample_scene.objects if obj.get("component_role") == "straight-wall-body")
        candidates[candidate_key] = {
            **candidate,
            "shared_wall_thickness_bu": WALL_CONTRACT["shared_wall_thickness_bu_proposal"],
            "canonical_mesh_data_name": wall_meshes[candidate_key].name,
            "canonical_mesh_sha256": mesh_digest(sample_wall),
            "same_source_geometry_across_orientations": True,
            "orientations": orientations,
        }
    metadata = {
        "schema_version": 1,
        "calibration_id": WALL_CONTRACT["calibration_id"],
        "status": "review-candidate-not-approved",
        "module_kind": WALL_CONTRACT["module_kind"],
        "stable_production_asset_id": None,
        "stable_production_content_id": None,
        "authority_inputs": {
            key: {field: str(value) if isinstance(value, Path) else value for field, value in definition.items()}
            for key, definition in AUTHORITY_INPUTS.items()
        },
        "camera_contract": CAMERA_CONTRACT,
        "wall_contract": WALL_CONTRACT,
        "depth_occlusion_contract": DEPTH_OCCLUSION_CONTRACT,
        "runtime_boundary": RUNTIME_BOUNDARY,
        "candidates": candidates,
        "approval_boundary": APPROVAL_BOUNDARY,
        "runtime_registered": False,
        "production_approved": False,
    }
    OUTPUTS["metadata"].write_text(json.dumps(metadata, ensure_ascii=False, indent=2, default=str), encoding="utf-8")


scenes_global: dict[str, bpy.types.Scene] = {}


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    OUTPUTS["review_sheet"].parent.mkdir(parents=True, exist_ok=True)
    wall_meshes = make_wall_meshes()
    measurements: dict[str, Any] = {}
    for candidate_key in CANDIDATES:
        measurements[candidate_key] = {}
        for orientation_key in ORIENTATIONS:
            measurements[candidate_key][orientation_key] = {}
            for repeat in (False, True):
                scene, floor_collection, _wall_collection = create_scene(
                    candidate_key,
                    orientation_key,
                    repeat,
                    wall_meshes[candidate_key],
                )
                key = f"{candidate_key}_{orientation_key}_{'repeat' if repeat else 'single'}"
                scenes_global[key] = scene
                measurement = render_body_and_composite(
                    scene,
                    floor_collection,
                    candidate_key,
                    orientation_key,
                    repeat,
                )
                measurements[candidate_key][orientation_key]["repeat" if repeat else "single"] = measurement
                if not repeat:
                    make_overlay(
                        OUTPUTS[f"one_composite_single_{candidate_key}_{orientation_key}"],
                        OUTPUTS[f"review_overlay_{candidate_key}_{orientation_key}"],
                        measurement,
                    )

    review_scene = create_review_sheet()
    scenes_global["review_sheet"] = review_scene
    write_scene_manifest(scenes_global, wall_meshes)
    write_metadata(measurements, wall_meshes)
    set_active_scene(scenes_global["W1_O000_single"])
    OUTPUTS["blend"].parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "review": str(OUTPUTS["review_sheet"])}))


if __name__ == "__main__":
    main()
