"""Build deterministic C4-A floor geometry candidates and review images."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4a_floor_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    FLOOR_CONTRACT,
    OUTPUTS,
    RUNTIME_BOUNDARY,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    add_flat_plane,
    add_text,
    configure_main_scene,
    image_alpha_summary,
    make_checker_material,
    make_collection,
    make_emission_material,
    make_image_material,
    normalize_rgba_png,
    render_scene,
    set_active_scene,
    srgb_hex_to_linear_rgba,
    write_png_rgba8,
)
from common_lookdev_r2_data import COMMON_RIG_R2  # noqa: E402


TOP_COLOR = "#33434F"
SEAM_COLOR = "#101820"
REVIEW_BACKGROUND = "#101923"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def flatten_matrix(matrix: Any) -> list[float]:
    return [round(float(value), 9) for row in matrix for value in row]


def make_technical_material(name: str, color_hex: str, roughness: float) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_only"] = True
    material["production_material_authority"] = False
    material["color_srgb"] = color_hex
    nodes = material.node_tree.nodes
    principled = nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = srgb_hex_to_linear_rgba(color_hex)
    principled.inputs["Roughness"].default_value = roughness
    principled.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in principled.inputs:
        principled.inputs["Specular IOR Level"].default_value = 0.22
    return material


def plane_mesh(name: str, x0: float, y0: float, x1: float, y1: float, z: float) -> bpy.types.Mesh:
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(
        [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)],
        [],
        [(0, 1, 2, 3)],
    )
    mesh.update()
    return mesh


def add_module(
    collection: bpy.types.Collection,
    candidate_key: str,
    tile_x: int,
    tile_y: int,
    top_material: bpy.types.Material,
    seam_material: bpy.types.Material,
) -> list[bpy.types.Object]:
    candidate = CANDIDATES[candidate_key]
    module_id = f"tile-{tile_x:02d}-{tile_y:02d}"
    root = bpy.data.objects.new(f"C4A_{candidate_key}_{module_id}_Root", None)
    collection.objects.link(root)
    root.location = (0.0, 0.0, 0.0)
    root["candidate_id"] = candidate["candidate_id"]
    root["stable_instance_id"] = module_id
    root["module_kind"] = "floor"
    root["base_surface_pass"] = True
    root["common_world_depth_participation"] = False

    created: list[bpy.types.Object] = []
    inset = float(candidate["panel_inset_bu"])
    drop = float(candidate["seam_drop_bu"])
    x0, y0 = float(tile_x), float(tile_y)
    x1, y1 = x0 + 1.0, y0 + 1.0

    if inset > 0.0:
        underlay = bpy.data.objects.new(
            f"C4A_{candidate_key}_{module_id}_OpaqueUnderlay",
            plane_mesh(f"C4A_{candidate_key}_{module_id}_OpaqueUnderlay", x0, y0, x1, y1, -drop),
        )
        collection.objects.link(underlay)
        underlay.data.materials.append(seam_material)
        underlay.parent = root
        underlay["component_role"] = "opaque-repeat-seam-underlay"
        underlay["casts_engine_contact_shadow"] = False
        created.append(underlay)

    panel = bpy.data.objects.new(
        f"C4A_{candidate_key}_{module_id}_TopSurface",
        plane_mesh(
            f"C4A_{candidate_key}_{module_id}_TopSurface",
            x0 + inset,
            y0 + inset,
            x1 - inset,
            y1 - inset,
            0.0,
        ),
    )
    collection.objects.link(panel)
    panel.data.materials.append(top_material)
    panel.parent = root
    panel["component_role"] = "walkable-top-surface"
    panel["ground_contact_plane_z"] = 0.0
    panel["casts_engine_contact_shadow"] = False
    created.append(panel)
    return created


def add_camera(scene: bpy.types.Scene, target_value: list[float], name: str) -> bpy.types.Object:
    data = bpy.data.cameras.new(f"{name}_Data")
    camera = bpy.data.objects.new(name, data)
    scene.collection.objects.link(camera)
    target = Vector(target_value)
    direction = Vector(CAMERA_CONTRACT["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = CAMERA_CONTRACT["orthographic_scale"]
    camera["camera_id"] = CAMERA_CONTRACT["camera_id"]
    camera["tile_pixels_1x"] = CAMERA_CONTRACT["tile_pixels_1x"]
    camera["source_pixel_basis_1x"] = CAMERA_CONTRACT["source_pixel_basis_1x"]
    scene.camera = camera
    return camera


def create_candidate_scene(candidate_key: str, repeat: bool) -> tuple[bpy.types.Scene, bpy.types.Collection]:
    suffix = "REPEAT_2X2" if repeat else "SINGLE"
    scene = bpy.data.scenes.new(f"C4A_{candidate_key}_{suffix}")
    configure_main_scene(scene, revision=f"C4A_{candidate_key}_{suffix}", rig=COMMON_RIG_R2)
    scene["asset_id"] = CANDIDATES[candidate_key]["candidate_id"]
    scene["status"] = "review-candidate-not-approved"
    scene["module_kind"] = "floor"
    scene["base_surface_pass"] = True
    scene["common_world_depth_participation"] = False
    scene["engine_shadow_enabled"] = False
    scene["baked_floor_shadow"] = False
    scene["production_material_authority"] = False
    scene.render.resolution_x, scene.render.resolution_y = CAMERA_CONTRACT["full_render_pixels_4x"]
    collection = make_collection(scene, f"C4A_{candidate_key}_{suffix}_GEOMETRY")
    top = make_technical_material(f"C4A_{candidate_key}_{suffix}_TopGrey", TOP_COLOR, 0.86)
    seam = make_technical_material(f"C4A_{candidate_key}_{suffix}_SeamGrey", SEAM_COLOR, 0.92)
    extent = 2 if repeat else 1
    for tile_y in range(extent):
        for tile_x in range(extent):
            add_module(collection, candidate_key, tile_x, tile_y, top, seam)
    target = CAMERA_CONTRACT["repeat_2x2_target"] if repeat else CAMERA_CONTRACT["single_tile_target"]
    add_camera(scene, target, f"C4A_{candidate_key}_{suffix}_Camera")
    add_common_rig(scene, rig=COMMON_RIG_R2)
    return scene, collection


def project_top_left(scene: bpy.types.Scene, point: tuple[float, float, float]) -> list[float]:
    normalized = world_to_camera_view(scene, scene.camera, Vector(point))
    width, height = CAMERA_CONTRACT["full_render_pixels_4x"]
    return [float(normalized.x) * width, (1.0 - float(normalized.y)) * height]


def crop_rgba(source_path: Path, target_path: Path, left: int, top: int, width: int, height: int) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    source_width, source_height = source.size
    if left < 0 or top < 0 or left + width > source_width or top + height > source_height:
        raise RuntimeError(f"Crop outside source: {source_path} {(left, top, width, height)}")
    source_pixels = array("f", [0.0]) * (source_width * source_height * 4)
    source.pixels.foreach_get(source_pixels)
    target_pixels = array("f", [0.0]) * (width * height * 4)
    source_bottom = source_height - top - height
    for target_y in range(height):
        source_y = source_bottom + target_y
        for target_x in range(width):
            source_x = left + target_x
            source_index = (source_y * source_width + source_x) * 4
            target_index = (target_y * width + target_x) * 4
            target_pixels[target_index : target_index + 4] = source_pixels[source_index : source_index + 4]
    write_png_rgba8(target_path, width, height, target_pixels)
    bpy.data.images.remove(source)


def downsample_rgba(source_path: Path, target_path: Path, factor: int = 4) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    target_width, target_height = width // factor, height // factor
    source_pixels = array("f", [0.0]) * (width * height * 4)
    source.pixels.foreach_get(source_pixels)
    target_pixels = array("f", [0.0]) * (target_width * target_height * 4)
    for target_y in range(target_height):
        for target_x in range(target_width):
            alpha_sum = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            for oy in range(factor):
                source_y = target_y * factor + oy
                for ox in range(factor):
                    source_x = target_x * factor + ox
                    source_index = (source_y * width + source_x) * 4
                    alpha = source_pixels[source_index + 3]
                    alpha_sum += alpha
                    for channel in range(3):
                        premultiplied[channel] += source_pixels[source_index + channel] * alpha
            output_index = (target_y * target_width + target_x) * 4
            if alpha_sum > 1e-8:
                for channel in range(3):
                    target_pixels[output_index + channel] = premultiplied[channel] / alpha_sum
            target_pixels[output_index + 3] = alpha_sum / (factor * factor)
    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def render_and_crop(scene: bpy.types.Scene, full_path: Path, master_path: Path, one_path: Path, repeat: bool) -> dict[str, Any]:
    render_scene(scene, full_path)
    normalize_rgba_png(full_path)
    center_world = (1.0, 1.0, 0.0) if repeat else (0.5, 0.5, 0.0)
    center = project_top_left(scene, center_world)
    master_size = (
        FLOOR_CONTRACT["repeat_2x2_canvas_pixels_master_4x"]
        if repeat
        else FLOOR_CONTRACT["canvas_pixels_master_4x"]
    )
    left = round(center[0] - master_size[0] / 2.0)
    top = round(center[1] - master_size[1] / 2.0)
    crop_rgba(full_path, master_path, left, top, master_size[0], master_size[1])
    downsample_rgba(master_path, one_path)

    def local_1x(point: tuple[float, float, float]) -> list[float]:
        full = project_top_left(scene, point)
        return [round((full[0] - left) / 4.0, 6), round((full[1] - top) / 4.0, 6)]

    measurement = {
        "center_full_frame_4x": [round(value, 6) for value in center],
        "crop_top_left_4x": [left, top],
        "master_pixels_4x": master_size,
        "one_pixels": [master_size[0] // 4, master_size[1] // 4],
        "camera_matrix_world": flatten_matrix(scene.camera.matrix_world),
        "orthographic_scale": round(float(scene.camera.data.ortho_scale), 12),
    }
    if not repeat:
        measurement["pixel_authoritative_origin_1x"] = local_1x((0.5, 0.5, 0.0))
        measurement["projected_tile_vertices_1x"] = [
            local_1x(point)
            for point in ((1.0, 1.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 1.0, 0.0))
        ]
        measurement["pixel_depth_anchor_1x"] = local_1x((0.0, 0.0, 0.0))
        measurement["near_occlusion_baseline_segments_1x"] = [
            [local_1x((0.0, 1.0, 0.0)), local_1x((0.0, 0.0, 0.0))],
            [local_1x((0.0, 0.0, 0.0)), local_1x((1.0, 0.0, 0.0))],
        ]
    return measurement


def draw_pixel(pixels: array, width: int, height: int, x: int, y_top: int, color: tuple[float, float, float, float]) -> None:
    if x < 0 or x >= width or y_top < 0 or y_top >= height:
        return
    y = height - 1 - y_top
    index = (y * width + x) * 4
    pixels[index : index + 4] = array("f", color)


def draw_line(pixels: array, width: int, height: int, start: list[float], end: list[float], color: tuple[float, float, float, float]) -> None:
    x0, y0 = round(start[0]), round(start[1])
    x1, y1 = round(end[0]), round(end[1])
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    error = dx + dy
    while True:
        draw_pixel(pixels, width, height, x0, y0, color)
        if x0 == x1 and y0 == y1:
            break
        twice = 2 * error
        if twice >= dy:
            error += dy
            x0 += sx
        if twice <= dx:
            error += dx
            y0 += sy


def draw_cross(pixels: array, width: int, height: int, point: list[float], color: tuple[float, float, float, float]) -> None:
    x, y = round(point[0]), round(point[1])
    for delta in range(-3, 4):
        draw_pixel(pixels, width, height, x + delta, y, color)
        draw_pixel(pixels, width, height, x, y + delta, color)


def make_overlay(source_path: Path, target_path: Path) -> None:
    image = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    yellow = (1.0, 0.62, 0.02, 1.0)
    cyan = (0.02, 0.82, 1.0, 1.0)
    magenta = (1.0, 0.05, 0.62, 1.0)
    for segment in DEPTH_OCCLUSION_CONTRACT["near_occlusion_baseline_segments_1x"]:
        draw_line(pixels, width, height, segment[0], segment[1], yellow)
    draw_cross(pixels, width, height, FLOOR_CONTRACT["origin_pixels_1x"], cyan)
    draw_cross(pixels, width, height, DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_1x"], magenta)
    write_png_rgba8(target_path, width, height, pixels)
    bpy.data.images.remove(image)


def sheet_image(
    collection: bpy.types.Collection,
    name: str,
    path: Path,
    center: tuple[float, float],
    display_scale: float,
    checker: bpy.types.Material,
) -> None:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels_per_world_unit = 100.0
    size = (width * display_scale / pixels_per_world_unit, height * display_scale / pixels_per_world_unit)
    add_flat_plane(collection, f"{name}_Checker", (center[0], center[1], 0.0), (size[0] + 0.18, size[1] + 0.18), checker)
    material = make_image_material(f"{name}_Material", image, "Closest")
    add_flat_plane(collection, name, (center[0], center[1], 0.1), size, material)


def create_review_sheet() -> bpy.types.Scene:
    scene = bpy.data.scenes.new("C4A_FLOOR_A_B_VISUAL_GATE")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2400
    scene.render.resolution_y = 1500
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.display_settings.display_device = "sRGB"
    scene.world = bpy.data.worlds.new("C4A_FLOOR_A_B_VISUAL_GATE_World")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear_rgba(REVIEW_BACKGROUND)
    background.inputs["Strength"].default_value = 1.0
    collection = make_collection(scene, "C4A_FLOOR_A_B_VISUAL_GATE_LAYOUT")
    camera_data = bpy.data.cameras.new("C4A_FLOOR_A_B_VISUAL_GATE_CameraData")
    camera = bpy.data.objects.new("C4A_FLOOR_A_B_VISUAL_GATE_Camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera_data.type = "ORTHO"
    # Blender's orthographic scale is the horizontal span for this landscape
    # aspect. 24 BU gives 100 review pixels per layout BU in both axes.
    camera_data.ortho_scale = 24.0
    scene.camera = camera
    white = make_emission_material("C4A_Sheet_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material("C4A_Sheet_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    yellow = make_emission_material("C4A_Sheet_Yellow", srgb_hex_to_linear_rgba("#FFC75A"))
    checker = make_checker_material("C4A_Sheet_Checker")
    add_text(collection, "C4A_Title", "C4-A FLOOR ANCHOR / SEAM VISUAL GATE", (-11.2, 6.75, 0.4), 0.42, white)
    add_text(collection, "C4A_Subtitle", "2:1 / 64x32 / BASE-SURFACE PASS / REVIEW ONLY / NO BAKED SHADOW", (-11.2, 6.22, 0.4), 0.19, cyan)
    add_text(collection, "C4A_A_Header", "A  CLEAN BUTT JOINT", (-5.2, 5.58, 0.4), 0.28, white, align="CENTER")
    add_text(collection, "C4A_B_Header", "B  MICRO REVEAL  0.018 BU INSET", (5.2, 5.58, 0.4), 0.28, white, align="CENTER")

    for index, candidate_key in enumerate(("A", "B")):
        x = -5.2 if index == 0 else 5.2
        one = OUTPUTS[f"one_single_{candidate_key}"]
        repeat = OUTPUTS[f"one_repeat_{candidate_key}"]
        overlay = OUTPUTS[f"review_overlay_{candidate_key}"]
        add_text(collection, f"C4A_{candidate_key}_ActualLabel", "ACTUAL 1X", (x - 2.1, 4.72, 0.4), 0.17, cyan, align="CENTER")
        add_text(collection, f"C4A_{candidate_key}_ZoomLabel", "4X NEAREST", (x + 1.05, 4.72, 0.4), 0.17, cyan, align="CENTER")
        sheet_image(collection, f"C4A_{candidate_key}_Actual", one, (x - 2.1, 4.05), 1.0, checker)
        sheet_image(collection, f"C4A_{candidate_key}_Zoom", one, (x + 1.05, 4.05), 4.0, checker)
        add_text(collection, f"C4A_{candidate_key}_RepeatLabel", "2X2 REPEAT / 3X NEAREST", (x, 2.65, 0.4), 0.17, cyan, align="CENTER")
        sheet_image(collection, f"C4A_{candidate_key}_Repeat", repeat, (x, 1.35), 3.0, checker)
        add_text(collection, f"C4A_{candidate_key}_OverlayLabel", "O CYAN / DEPTH MAGENTA / NEAR BASELINE YELLOW", (x, -0.05, 0.4), 0.15, yellow, align="CENTER")
        sheet_image(collection, f"C4A_{candidate_key}_Overlay", overlay, (x, -1.15), 6.0, checker)

    add_text(collection, "C4A_Footer1", "VISUAL DECISION: choose A or B for C4-B/C regression floor", (-11.2, -3.25, 0.4), 0.21, white)
    add_text(collection, "C4A_Footer2", "NOT APPROVED: production material / runtime package / catalog ID / Phaser registration", (-11.2, -3.72, 0.4), 0.18, cyan)
    add_text(collection, "C4A_Footer3", "Floor depth anchor is diagnostic only; floor remains separate from common occludable body sort.", (-11.2, -4.15, 0.4), 0.17, white)
    render_scene(scene, OUTPUTS["review_sheet"])
    return scene


def mesh_digest(obj: bpy.types.Object) -> str:
    payload = {
        "vertices": [[round(value, 9) for value in vertex.co] for vertex in obj.data.vertices],
        "polygons": [list(polygon.vertices) for polygon in obj.data.polygons],
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest().upper()


def write_scene_manifest(scenes: dict[str, bpy.types.Scene]) -> None:
    objects: dict[str, Any] = {}
    for scene_name, scene in scenes.items():
        objects[scene_name] = {
            obj.name: {
                "type": obj.type,
                "matrix_world": flatten_matrix(obj.matrix_world),
                "mesh_hash": mesh_digest(obj) if obj.type == "MESH" else None,
                "component_role": obj.get("component_role"),
                "stable_instance_id": obj.get("stable_instance_id"),
            }
            for obj in sorted(scene.objects, key=lambda item: item.name)
            if obj.type in {"MESH", "EMPTY"}
        }
    manifest = {
        "schema_version": 1,
        "asset_scope": "C4-A-floor-review-candidates",
        "status": "review-candidate-not-approved",
        "blender_version": bpy.app.version_string,
        "objects": objects,
    }
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


def write_metadata(measurements: dict[str, Any]) -> None:
    candidates: dict[str, Any] = {}
    for candidate_key, candidate in CANDIDATES.items():
        single_measurement = measurements[candidate_key]["single"]
        candidates[candidate_key] = {
            **candidate,
            "canvas_pixels_1x": FLOOR_CONTRACT["canvas_pixels_1x"],
            "tile_footprint": FLOOR_CONTRACT["tile_footprint"],
            "origin_pixels_1x_alignment_target": FLOOR_CONTRACT["origin_pixels_1x"],
            "pixel_authoritative_origin_1x": single_measurement["pixel_authoritative_origin_1x"],
            "ground_contact": FLOOR_CONTRACT["ground_contact"],
            "pixel_depth_anchor": {
                "pixels_1x_alignment_target": DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_1x"],
                "pixels_1x": single_measurement["pixel_depth_anchor_1x"],
                "role": DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_role"],
                "sort_participation": False,
            },
            "occlusion_baseline_segments_1x_alignment_target": DEPTH_OCCLUSION_CONTRACT["near_occlusion_baseline_segments_1x"],
            "occlusion_baseline_segments_1x": single_measurement["near_occlusion_baseline_segments_1x"],
            "repeat_seam": {
                "repeatable": True,
                "panel_inset_bu": candidate["panel_inset_bu"],
                "total_width_bu_on_repeat": candidate["seam_total_width_bu_on_repeat"],
                "alpha_holes_allowed": 0,
            },
            "alpha": {
                "format": "RGBA8",
                "zero_rgb_at_zero_alpha": True,
                "transparent_corners_required": True,
            },
            "engine_shadow": {
                "enabled": False,
                "render_layer": "engine-separate",
                "baked_into_body_png": False,
                "future_occludable_module_kernel": RUNTIME_BOUNDARY["S2_shadow_kernel_for_future_occludable_modules"],
            },
            "outputs": {
                "single_master_4x": str(OUTPUTS[f"master_single_{candidate_key}"]),
                "single_1x": str(OUTPUTS[f"one_single_{candidate_key}"]),
                "repeat_2x2_master_4x": str(OUTPUTS[f"master_repeat_{candidate_key}"]),
                "repeat_2x2_1x": str(OUTPUTS[f"one_repeat_{candidate_key}"]),
                "overlay": str(OUTPUTS[f"review_overlay_{candidate_key}"]),
            },
            "alpha_summary": {
                "single_1x": image_alpha_summary(OUTPUTS[f"one_single_{candidate_key}"]),
                "repeat_2x2_1x": image_alpha_summary(OUTPUTS[f"one_repeat_{candidate_key}"]),
            },
            "measurements": measurements[candidate_key],
        }
    metadata = {
        "schema_version": 1,
        "calibration_id": FLOOR_CONTRACT["calibration_id"],
        "status": "review-candidate-not-approved",
        "module_kind": "floor",
        "stable_production_asset_id": None,
        "stable_production_content_id": None,
        "authority_inputs": {
            key: {field: str(value) if isinstance(value, Path) else value for field, value in definition.items()}
            for key, definition in AUTHORITY_INPUTS.items()
        },
        "camera_contract": CAMERA_CONTRACT,
        "floor_contract": FLOOR_CONTRACT,
        "depth_occlusion_contract": DEPTH_OCCLUSION_CONTRACT,
        "runtime_boundary": RUNTIME_BOUNDARY,
        "candidates": candidates,
        "approval_boundary": APPROVAL_BOUNDARY,
        "runtime_registered": False,
        "production_approved": False,
    }
    OUTPUTS["metadata"].write_text(json.dumps(metadata, ensure_ascii=False, indent=2, default=str), encoding="utf-8")


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scenes: dict[str, bpy.types.Scene] = {}
    measurements: dict[str, Any] = {}
    for candidate_key in CANDIDATES:
        single_scene, _single_collection = create_candidate_scene(candidate_key, repeat=False)
        repeat_scene, _repeat_collection = create_candidate_scene(candidate_key, repeat=True)
        scenes[f"{candidate_key}_single"] = single_scene
        scenes[f"{candidate_key}_repeat"] = repeat_scene
        single_measurement = render_and_crop(
            single_scene,
            OUTPUTS[f"full_single_{candidate_key}"],
            OUTPUTS[f"master_single_{candidate_key}"],
            OUTPUTS[f"one_single_{candidate_key}"],
            repeat=False,
        )
        repeat_measurement = render_and_crop(
            repeat_scene,
            OUTPUTS[f"full_repeat_{candidate_key}"],
            OUTPUTS[f"master_repeat_{candidate_key}"],
            OUTPUTS[f"one_repeat_{candidate_key}"],
            repeat=True,
        )
        measurements[candidate_key] = {"single": single_measurement, "repeat_2x2": repeat_measurement}
        overlay_path = OUTPUTS[f"review_overlay_{candidate_key}"]
        overlay_path.parent.mkdir(parents=True, exist_ok=True)
        make_overlay(OUTPUTS[f"one_single_{candidate_key}"], overlay_path)

    review_scene = create_review_sheet()
    scenes["review_sheet"] = review_scene
    write_scene_manifest(scenes)
    write_metadata(measurements)
    set_active_scene(scenes["A_single"])
    OUTPUTS["blend"].parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "review": str(OUTPUTS["review_sheet"])}))


if __name__ == "__main__":
    main()
