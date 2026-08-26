"""Build the approved-scope C4-S1 representative facility slice."""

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
C4B_DIR = HERE.parent / "c4-b-straight-wall"
C4C_DIR = HERE.parent / "c4-c-inner-corner"
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, C4A_DIR, C4B_DIR, C4C_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4s1_slice_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    LOOK_CANDIDATE,
    OUTPUTS,
    RUNTIME_BOUNDARY,
    SLICE_CONTRACT,
)
from c4c_corner_spec import CANDIDATES as CORNER_CANDIDATES, CORNER_CONTRACT  # noqa: E402
from build_c4a_floor_candidates import (  # noqa: E402
    add_camera,
    add_module as add_floor_module,
    crop_rgba,
    downsample_rgba,
    draw_cross,
    draw_line,
    flatten_matrix,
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
    make_preset_material,
    normalize_rgba_png,
    render_scene,
    set_active_scene,
    srgb_hex_to_linear_rgba,
    write_png_rgba8,
)
from common_lookdev_r2_data import COMMON_RIG_R2, MATERIAL_PRESETS_R2  # noqa: E402


REVIEW_BACKGROUND = "#101923"
WALL_HEIGHT = float(SLICE_CONTRACT["wall_height_bu"])
K2_MESH_NAMES = ["C4C_K2_HorizontalArmMesh", "C4C_K2_VerticalArmMesh", "C4C_K2_CornerPostMesh"]
K2_ROLES = ["corner-arm-horizontal", "corner-arm-vertical", "corner-post"]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def append_exact_mesh(source: Path, mesh_name: str) -> bpy.types.Mesh:
    with bpy.data.libraries.load(str(source), link=False) as (data_from, data_to):
        if mesh_name not in data_from.meshes:
            raise RuntimeError(f"Required approved mesh is missing: {mesh_name}")
        data_to.meshes = [mesh_name]
    mesh = bpy.data.meshes.get(mesh_name)
    if mesh is None:
        raise RuntimeError(f"Failed to append approved mesh: {mesh_name}")
    return mesh


def append_approved_meshes() -> tuple[bpy.types.Mesh, list[tuple[str, bpy.types.Mesh]]]:
    W1 = append_exact_mesh(Path(AUTHORITY_INPUTS["c4b_approved_blend"]["path"]), "C4B_W1_CanonicalWallMesh")
    W1["source_approval_sha256"] = AUTHORITY_INPUTS["c4b_wall_W1_approval"]["sha256_at_approval"]
    K2_parts: list[tuple[str, bpy.types.Mesh]] = []
    for role, mesh_name in zip(K2_ROLES, K2_MESH_NAMES):
        mesh = append_exact_mesh(Path(AUTHORITY_INPUTS["c4c_approved_blend"]["path"]), mesh_name)
        mesh["source_approval_sha256"] = AUTHORITY_INPUTS["c4c_corner_K2_approval"]["sha256_at_approval"]
        mesh["component_role"] = role
        K2_parts.append((role, mesh))
    return W1, K2_parts


def make_materials() -> dict[str, bpy.types.Material]:
    floor = make_preset_material("molded_plastic_steel_blue", MATERIAL_PRESETS_R2["molded_plastic_steel_blue"], revision="C4S1_L1")
    dark = make_preset_material("powder_coated_steel", MATERIAL_PRESETS_R2["powder_coated_steel"], revision="C4S1_L1")
    wall = make_preset_material("concrete_resin", MATERIAL_PRESETS_R2["concrete_resin"], revision="C4S1_L1")
    result = {"floor_top": floor, "floor_reveal": dark, "wall": wall, "corner_post": dark}
    for role, material in result.items():
        material["C4S1_role"] = role
        material["nonproduction_look_candidate"] = True
        material["production_material_authority"] = False
        material["look_candidate_id"] = LOOK_CANDIDATE["candidate_id"]
    return result


def add_floor_tiles(collection: bpy.types.Collection, materials: dict[str, bpy.types.Material]) -> list[bpy.types.Object]:
    roots: list[bpy.types.Object] = []
    for tile_x, tile_y in SLICE_CONTRACT["floor_coordinates"]:
        created = add_floor_module(collection, "B", tile_x, tile_y, materials["floor_top"], materials["floor_reveal"])
        root = created[0].parent
        root["stable_instance_id"] = f"c4s1-floor-{tile_x:02d}-{tile_y:02d}"
        root["C4A_B_approval_sha256"] = AUTHORITY_INPUTS["c4a_floor_B_approval"]["sha256_at_approval"]
        roots.append(root)
        for obj in created:
            obj["render_pass"] = "base-surface"
            obj["baked_contact_shadow"] = False
            obj["C4A_B_approval_sha256"] = AUTHORITY_INPUTS["c4a_floor_B_approval"]["sha256_at_approval"]
    return roots


def add_W1(
    collection: bpy.types.Collection,
    mesh: bpy.types.Mesh,
    material: bpy.types.Material,
    root_world: list[float],
    rotation_degrees: float,
    orientation: str,
    stable_id: str,
) -> bpy.types.Object:
    root = bpy.data.objects.new(f"{stable_id}_Root", None)
    collection.objects.link(root)
    root.location = root_world
    root.rotation_euler.z = math.radians(rotation_degrees)
    root["component_role"] = "straight-wall-module-root"
    root["module_kind"] = "straight-wall-boundary"
    root["candidate_id"] = "calibration/C4-B-straight-wall-W1-r01"
    root["approved_candidate"] = "C4-B-W1"
    root["orientation_id"] = orientation
    root["stable_instance_id"] = stable_id
    root["pixel_authoritative_origin"] = True
    body = bpy.data.objects.new(f"{stable_id}_Body", mesh)
    collection.objects.link(body)
    body.parent = root
    mesh.materials.clear()
    mesh.materials.append(material)
    body["component_role"] = "straight-wall-body"
    body["render_pass"] = "common-occludable-world-depth"
    body["baked_contact_shadow"] = False
    body["C4B_W1_approval_sha256"] = AUTHORITY_INPUTS["c4b_wall_W1_approval"]["sha256_at_approval"]
    return root


def add_K2(
    collection: bpy.types.Collection,
    parts: list[tuple[str, bpy.types.Mesh]],
    materials: dict[str, bpy.types.Material],
) -> bpy.types.Object:
    stable_id = "c4s1-corner-k2-o000"
    root = bpy.data.objects.new(f"{stable_id}_Root", None)
    collection.objects.link(root)
    root.location = SLICE_CONTRACT["corner_root_world_bu"]
    root.rotation_euler.z = math.radians(SLICE_CONTRACT["corner_rotation_z_degrees"])
    root["component_role"] = "inner-corner-module-root"
    root["module_kind"] = "inner-corner-boundary"
    root["candidate_id"] = CORNER_CANDIDATES["K2"]["candidate_id"]
    root["approved_candidate"] = "C4-C-K2"
    root["orientation_id"] = "O000"
    root["stable_instance_id"] = stable_id
    root["pixel_authoritative_origin"] = True
    for index, (role, mesh) in enumerate(parts):
        obj = bpy.data.objects.new(f"{stable_id}_{index:02d}_{role}", mesh)
        collection.objects.link(obj)
        obj.parent = root
        mesh.materials.clear()
        mesh.materials.append(materials["corner_post"] if role == "corner-post" else materials["wall"])
        obj["component_role"] = role
        obj["render_pass"] = "common-occludable-world-depth"
        obj["baked_contact_shadow"] = False
        obj["C4C_K2_approval_sha256"] = AUTHORITY_INPUTS["c4c_corner_K2_approval"]["sha256_at_approval"]
    return root


def add_translated_shadowless_rig(scene: bpy.types.Scene) -> None:
    lights = add_common_rig(scene, rig=COMMON_RIG_R2)
    translation = Vector((0.5, 1.0, 0.0))
    target = Vector((1.5, 1.5, 0.5))
    for light in lights.values():
        light.location += translation
        light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
        light.data.use_shadow = False
        light["rig_translation_world_bu"] = list(translation)
        light["shadow_disabled_for_no_baked_contact_shadow_review"] = True


def create_assembly_scene(
    W1_mesh: bpy.types.Mesh,
    K2_parts: list[tuple[str, bpy.types.Mesh]],
) -> tuple[bpy.types.Scene, bpy.types.Collection, bpy.types.Collection, dict[str, bpy.types.Object]]:
    scene = bpy.data.scenes.new("C4S1_L1_ASSEMBLY")
    configure_main_scene(scene, revision="C4S1_L1", rig=COMMON_RIG_R2)
    scene["slice_id"] = SLICE_CONTRACT["slice_id"]
    scene["status"] = SLICE_CONTRACT["status"]
    scene["scope_approved"] = True
    scene["visual_approved"] = False
    scene["floor_pass"] = "base-surface-separate"
    scene["body_pass"] = "common-occludable-world-depth"
    scene["engine_shadow_enabled"] = False
    scene["baked_contact_shadow"] = False
    scene["runtime_registered"] = False
    scene["production_approved"] = False
    scene["front_wall_included"] = False
    scene["full_office_layout"] = False
    scene.render.resolution_x, scene.render.resolution_y = CAMERA_CONTRACT["full_render_pixels_4x"]
    floor_collection = make_collection(scene, "C4S1_L1_FLOOR_BASE_SURFACE")
    body_collection = make_collection(scene, "C4S1_L1_BODY_COMMON_WORLD_DEPTH")
    materials = make_materials()
    add_floor_tiles(floor_collection, materials)

    roots: dict[str, bpy.types.Object] = {}
    for index, root_world in enumerate(SLICE_CONTRACT["rear_wall_roots_world_bu"]):
        stable_id = f"c4s1-wall-rear-{index:02d}"
        roots[stable_id] = add_W1(body_collection, W1_mesh, materials["wall"], root_world, 0.0, "O000", stable_id)
    for index, root_world in enumerate(SLICE_CONTRACT["right_wall_roots_world_bu"]):
        stable_id = f"c4s1-wall-right-{index:02d}"
        roots[stable_id] = add_W1(body_collection, W1_mesh, materials["wall"], root_world, -90.0, "O090", stable_id)
    corner = add_K2(body_collection, K2_parts, materials)
    roots[corner["stable_instance_id"]] = corner

    add_camera(scene, [1.5, 1.5, 0.9], "C4S1_L1_Camera")
    add_translated_shadowless_rig(scene)
    return scene, floor_collection, body_collection, roots


def crop_definition(scene: bpy.types.Scene) -> dict[str, Any]:
    set_active_scene(scene)
    bpy.context.view_layer.update()
    center = tuple(CAMERA_CONTRACT["center_world_bu"])
    projected = project_top_left(scene, center)
    target = CAMERA_CONTRACT["center_pixels_1x_alignment_target"]
    master = CAMERA_CONTRACT["canvas_pixels_master_4x"]
    left = round(projected[0] - target[0] * 4.0)
    top = round(projected[1] - target[1] * 4.0)
    return {
        "center_world_bu": list(center),
        "center_full_frame_4x": [round(value, 6) for value in projected],
        "crop_top_left_4x": [left, top],
        "master_pixels_4x": master,
        "one_pixels": CAMERA_CONTRACT["canvas_pixels_1x"],
        "alignment_target_pixels_1x": target,
        "camera_matrix_world": flatten_matrix(scene.camera.matrix_world),
        "orthographic_scale": round(float(scene.camera.data.ortho_scale), 12),
    }


def local_1x(scene: bpy.types.Scene, crop: dict[str, Any], point: tuple[float, float, float]) -> list[float]:
    full = project_top_left(scene, point)
    left, top = crop["crop_top_left_4x"]
    return [round((full[0] - left) / 4.0, 6), round((full[1] - top) / 4.0, 6)]


def nearest_pixel_point(points: list[list[float]]) -> list[float]:
    maximum_y = max(point[1] for point in points)
    candidates = [point for point in points if math.isclose(point[1], maximum_y, abs_tol=0.05)]
    return min(candidates, key=lambda point: point[0])


def transform_local_path(root: list[float], rotation_degrees: float, local_path: list[list[float]]) -> list[tuple[float, float, float]]:
    angle = math.radians(rotation_degrees)
    cosine, sine = math.cos(angle), math.sin(angle)
    return [
        (x * cosine - y * sine + root[0], x * sine + y * cosine + root[1], z + root[2])
        for x, y, z in local_path
    ]


def measure_scene(scene: bpy.types.Scene, roots: dict[str, bpy.types.Object]) -> dict[str, Any]:
    crop = crop_definition(scene)
    floor_modules = []
    for tile_x, tile_y in SLICE_CONTRACT["floor_coordinates"]:
        vertices_world = [(tile_x + 1.0, tile_y + 1.0, 0.0), (tile_x + 1.0, tile_y, 0.0), (tile_x, tile_y, 0.0), (tile_x, tile_y + 1.0, 0.0)]
        vertices_pixels = [local_1x(scene, crop, point) for point in vertices_world]
        floor_modules.append(
            {
                "stable_instance_id": f"c4s1-floor-{tile_x:02d}-{tile_y:02d}",
                "tile_coordinate": [tile_x, tile_y],
                "origin_world_bu": [tile_x + 0.5, tile_y + 0.5, 0.0],
                "origin_pixels_1x": local_1x(scene, crop, (tile_x + 0.5, tile_y + 0.5, 0.0)),
                "diagnostic_depth_anchor_pixels_1x": nearest_pixel_point(vertices_pixels),
                "projected_vertices_pixels_1x": vertices_pixels,
            }
        )

    body_modules: list[dict[str, Any]] = []
    W1_local_path = [[-0.5, 0.5, 0.0], [0.5, 0.5, 0.0]]
    for stable_id, root in sorted(roots.items()):
        if root.get("component_role") != "straight-wall-module-root":
            continue
        root_world = list(root.location)
        rotation_degrees = math.degrees(root.rotation_euler.z)
        path_world = transform_local_path(root_world, rotation_degrees, W1_local_path)
        path_pixels = [local_1x(scene, crop, point) for point in path_world]
        top_pixels = [local_1x(scene, crop, (point[0], point[1], WALL_HEIGHT)) for point in path_world]
        body_modules.append(
            {
                "stable_instance_id": stable_id,
                "kind": "C4-B-W1",
                "orientation": root["orientation_id"],
                "origin_world_bu": root_world,
                "origin_pixels_1x": local_1x(scene, crop, tuple(root_world)),
                "ground_contact_path_world_bu": [list(point) for point in path_world],
                "occlusion_baseline_pixels_1x": path_pixels,
                "pixel_depth_anchor_1x": nearest_pixel_point(path_pixels),
                "vertical_interval_pixels_1x": [round(min(point[1] for point in top_pixels), 6), round(max(point[1] for point in path_pixels), 6)],
            }
        )

    corner_root = roots["c4s1-corner-k2-o000"]
    corner_world = list(corner_root.location)
    corner_path_world = transform_local_path(corner_world, 0.0, CORNER_CONTRACT["canonical_path_local_bu"])
    corner_path_pixels = [local_1x(scene, crop, point) for point in corner_path_world]
    corner_top_pixels = [local_1x(scene, crop, (point[0], point[1], WALL_HEIGHT)) for point in corner_path_world]
    segments = [[corner_path_pixels[0], corner_path_pixels[1]], [corner_path_pixels[1], corner_path_pixels[2]]]
    body_modules.append(
        {
            "stable_instance_id": "c4s1-corner-k2-o000",
            "kind": "C4-C-K2",
            "orientation": "O000",
            "origin_world_bu": corner_world,
            "origin_pixels_1x": local_1x(scene, crop, tuple(corner_world)),
            "ground_contact_path_world_bu": [list(point) for point in corner_path_world],
            "occlusion_baseline_segments_pixels_1x": segments,
            "segment_depth_anchors_pixels_1x": [nearest_pixel_point(segment) for segment in segments],
            "single_pixel_depth_anchor_1x": nearest_pixel_point(corner_path_pixels),
            "vertical_interval_pixels_1x": [round(min(point[1] for point in corner_top_pixels), 6), round(max(point[1] for point in corner_path_pixels), 6)],
            "single_anchor_sufficiency": "sufficient-for-C4S1-O000-both-arms-behind-interior",
            "retained_future_requirement": DEPTH_OCCLUSION_CONTRACT["corner_segment_requirement"],
        }
    )
    seams_world = {
        "floor_internal_x": [[[x, 0.0, 0.0], [x, 3.0, 0.0]] for x in (1.0, 2.0)],
        "floor_internal_y": [[[0.0, y, 0.0], [3.0, y, 0.0]] for y in (1.0, 2.0)],
        "W1_repeat": [[[1.0, 3.0, 0.0], [1.0, 3.0, WALL_HEIGHT]], [[3.0, 1.0, 0.0], [3.0, 1.0, WALL_HEIGHT]]],
        "W1_to_K2": [[[2.0, 3.0, 0.0], [2.0, 3.0, WALL_HEIGHT]], [[3.0, 2.0, 0.0], [3.0, 2.0, WALL_HEIGHT]]],
    }
    crop.update(
        {
            "floor_modules": floor_modules,
            "body_modules": body_modules,
            "seams_world_bu": seams_world,
            "seams_pixels_1x": {key: [[local_1x(scene, crop, tuple(line[0])), local_1x(scene, crop, tuple(line[1]))] for line in lines] for key, lines in seams_world.items()},
        }
    )
    return crop


def render_crop(scene: bpy.types.Scene, measurement: dict[str, Any], full: Path, master: Path, one: Path) -> None:
    render_scene(scene, full)
    normalize_rgba_png(full)
    left, top = measurement["crop_top_left_4x"]
    width, height = measurement["master_pixels_4x"]
    crop_rgba(full, master, left, top, width, height)
    downsample_rgba(master, one)


def render_passes(scene: bpy.types.Scene, floor: bpy.types.Collection, body: bpy.types.Collection, measurement: dict[str, Any]) -> None:
    states = {
        "base": (False, True),
        "body": (True, False),
        "composite": (False, False),
    }
    for pass_id, (floor_hidden, body_hidden) in states.items():
        floor.hide_render = floor_hidden
        body.hide_render = body_hidden
        render_crop(scene, measurement, OUTPUTS[f"{pass_id}_full"], OUTPUTS[f"{pass_id}_master"], OUTPUTS[f"{pass_id}_one"])
    floor.hide_render = False
    body.hide_render = False


def make_depth_overlay(source: Path, target: Path, measurement: dict[str, Any]) -> None:
    image = bpy.data.images.load(str(source), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    cyan = (0.02, 0.82, 1.0, 1.0)
    magenta = (1.0, 0.05, 0.62, 1.0)
    yellow = (1.0, 0.62, 0.02, 1.0)
    orange = (1.0, 0.31, 0.04, 1.0)
    green = (0.25, 1.0, 0.55, 1.0)
    for floor in measurement["floor_modules"]:
        draw_cross(pixels, width, height, floor["origin_pixels_1x"], cyan)
    for module in measurement["body_modules"]:
        draw_cross(pixels, width, height, module["origin_pixels_1x"], cyan)
        if module["kind"] == "C4-B-W1":
            draw_line(pixels, width, height, module["occlusion_baseline_pixels_1x"][0], module["occlusion_baseline_pixels_1x"][1], yellow)
            draw_cross(pixels, width, height, module["pixel_depth_anchor_1x"], magenta)
        else:
            for index, segment in enumerate(module["occlusion_baseline_segments_pixels_1x"]):
                draw_line(pixels, width, height, segment[0], segment[1], yellow if index == 0 else orange)
            draw_cross(pixels, width, height, module["single_pixel_depth_anchor_1x"], magenta)
            for anchor in module["segment_depth_anchors_pixels_1x"]:
                draw_cross(pixels, width, height, anchor, green)
    ruler_x, ruler_bottom = 240, 180
    ruler_top = ruler_bottom - CAMERA_CONTRACT["character_reference_height_pixels_1x"]
    draw_line(pixels, width, height, [ruler_x, ruler_top], [ruler_x, ruler_bottom], cyan)
    draw_line(pixels, width, height, [ruler_x - 3, ruler_top], [ruler_x + 3, ruler_top], cyan)
    draw_line(pixels, width, height, [ruler_x - 3, ruler_bottom], [ruler_x + 3, ruler_bottom], cyan)
    write_png_rgba8(target, width, height, pixels)
    bpy.data.images.remove(image)


def create_review_sheet() -> bpy.types.Scene:
    scene = bpy.data.scenes.new("C4S1_L1_VISUAL_GATE")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2800
    scene.render.resolution_y = 1800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.dither_intensity = 0.0
    scene.eevee.taa_render_samples = 1
    scene.eevee.use_taa_reprojection = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.world = bpy.data.worlds.new("C4S1_Review_World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = srgb_hex_to_linear_rgba(REVIEW_BACKGROUND)
    collection = make_collection(scene, "C4S1_Review_Layout")
    data = bpy.data.cameras.new("C4S1_Review_CameraData")
    camera = bpy.data.objects.new("C4S1_Review_Camera", data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    data.type = "ORTHO"
    data.ortho_scale = 28.0
    scene.camera = camera
    white = make_emission_material("C4S1_Sheet_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material("C4S1_Sheet_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    yellow = make_emission_material("C4S1_Sheet_Yellow", srgb_hex_to_linear_rgba("#FFC75A"))
    green = make_emission_material("C4S1_Sheet_Green", srgb_hex_to_linear_rgba("#6FE39B"))
    checker = make_checker_material("C4S1_Sheet_Checker")
    add_text(collection, "C4S1_Title", "C4-S1 REPRESENTATIVE FACILITY SLICE / L1 VISUAL GATE", (-13.0, 8.1, 0.4), 0.38, white)
    add_text(collection, "C4S1_Sub", "3X3 C4-A B FLOOR + 4X C4-B W1 + C4-C K2 O000 / SEPARATE BASE + BODY / REVIEW ONLY", (-13.0, 7.56, 0.4), 0.17, cyan)
    add_text(collection, "Actual_Label", "ACTUAL 1X COMPOSITE", (-10.2, 6.74, 0.4), 0.16, cyan, align="CENTER")
    sheet_image(collection, "Actual_1X", OUTPUTS["composite_one"], (-10.2, 5.55), 1.0, checker)
    add_text(collection, "Zoom_Label", "3X NEAREST / ASSEMBLY FEEL", (-3.15, 6.74, 0.4), 0.16, cyan, align="CENTER")
    sheet_image(collection, "Zoom_3X", OUTPUTS["composite_one"], (-3.15, 3.85), 3.0, checker)
    add_text(collection, "Overlay_Label", "ORIGIN CYAN / DEPTH MAGENTA / WALL BASELINES YELLOW+ORANGE / K2 SEGMENTS GREEN", (7.3, 6.74, 0.4), 0.13, yellow, align="CENTER")
    sheet_image(collection, "Depth_Overlay", OUTPUTS["depth_overlay"], (7.3, 3.85), 3.0, checker)
    pass_panels = [("base", -8.6, "BASE-SURFACE ONLY"), ("body", -3.0, "BODY ONLY"), ("composite", 2.6, "REVIEW COMPOSITE")]
    for pass_id, x, label in pass_panels:
        add_text(collection, f"{pass_id}_Label", label, (x, -0.52, 0.4), 0.15, cyan, align="CENTER")
        sheet_image(collection, f"{pass_id}_Panel", OUTPUTS[f"{pass_id}_one"], (x, -2.05), 1.7, checker)
    add_text(collection, "Pass_Statement", "RUNTIME INTENT: tileable floor/base + individually instanced wall/corner body; composite above is review-only", (-13.0, -4.15, 0.4), 0.18, green)
    add_text(collection, "Finding_1", "CHECK: overall value hierarchy / K2 post rhythm / 3x3 floor seams / W1 repeat + W1-to-K2 connections", (-13.0, -4.68, 0.4), 0.16, white)
    add_text(collection, "Finding_2", "O000 avoids front walls. O090/O270 still require segmented occlusion metadata if front arms become visible.", (-13.0, -5.13, 0.4), 0.15, cyan)
    add_text(collection, "Boundary", "NOT APPROVED: production materials / runtime / catalog / cutaway / doors-windows / outer-end-T-cross / full office", (-13.0, -5.58, 0.4), 0.15, cyan)
    # Review image planes contain antialiased alpha. Use deterministic alpha
    # blending rather than temporal screen-door dithering in Eevee.
    for material in bpy.data.materials:
        if material.use_nodes and any(node.bl_idname == "ShaderNodeTexImage" for node in material.node_tree.nodes):
            material.surface_render_method = "BLENDED"
    render_scene(scene, OUTPUTS["review_sheet"])
    return scene


def write_scene_manifest(scene: bpy.types.Scene, W1_mesh: bpy.types.Mesh, K2_parts: list[tuple[str, bpy.types.Mesh]]) -> None:
    manifest = {
        "schema_version": 1,
        "asset_scope": "C4-S1-one-representative-facility-slice",
        "status": SLICE_CONTRACT["status"],
        "blender_version": bpy.app.version_string,
        "source_meshes": {
            "W1": {"name": W1_mesh.name, "source_blend_sha256": AUTHORITY_INPUTS["c4b_approved_blend"]["sha256_at_approval"]},
            "K2": [{"role": role, "name": mesh.name, "source_blend_sha256": AUTHORITY_INPUTS["c4c_approved_blend"]["sha256_at_approval"]} for role, mesh in K2_parts],
        },
        "objects": {
            obj.name: {
                "type": obj.type,
                "matrix_world": flatten_matrix(obj.matrix_world),
                "mesh_hash": mesh_digest(obj) if obj.type == "MESH" else None,
                "mesh_data_name": obj.data.name if obj.type == "MESH" else None,
                "component_role": obj.get("component_role"),
                "module_kind": obj.get("module_kind"),
                "stable_instance_id": obj.get("stable_instance_id"),
                "render_pass": obj.get("render_pass"),
            }
            for obj in sorted(scene.objects, key=lambda item: item.name)
            if obj.type in {"MESH", "EMPTY"}
        },
    }
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


def write_metadata(measurement: dict[str, Any]) -> None:
    metadata = {
        "schema_version": 1,
        "slice_id": SLICE_CONTRACT["slice_id"],
        "revision": SLICE_CONTRACT["revision"],
        "status": SLICE_CONTRACT["status"],
        "stable_production_asset_id": None,
        "stable_production_content_id": None,
        "authority_inputs": {key: {field: str(value) if isinstance(value, Path) else value for field, value in definition.items()} for key, definition in AUTHORITY_INPUTS.items()},
        "camera_contract": CAMERA_CONTRACT,
        "slice_contract": SLICE_CONTRACT,
        "look_candidate": LOOK_CANDIDATE,
        "depth_occlusion_contract": DEPTH_OCCLUSION_CONTRACT,
        "runtime_boundary": RUNTIME_BOUNDARY,
        "measurements": measurement,
        "passes": {
            pass_id: {
                "role": "review-composite-not-runtime-asset" if pass_id == "composite" else ("base-surface-separate" if pass_id == "base" else "common-occludable-world-depth"),
                "one_x": str(OUTPUTS[f"{pass_id}_one"]),
                "master_4x": str(OUTPUTS[f"{pass_id}_master"]),
                "alpha_summary_1x": image_alpha_summary(OUTPUTS[f"{pass_id}_one"]),
                "contains_engine_shadow": False,
            }
            for pass_id in ("base", "body", "composite")
        },
        "review": {"sheet": str(OUTPUTS["review_sheet"]), "depth_overlay": str(OUTPUTS["depth_overlay"])},
        "approval_boundary": APPROVAL_BOUNDARY,
        "runtime_registered": False,
        "production_approved": False,
    }
    OUTPUTS["metadata"].write_text(json.dumps(metadata, ensure_ascii=False, indent=2, default=str), encoding="utf-8")


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for output in OUTPUTS.values():
        Path(output).parent.mkdir(parents=True, exist_ok=True)
    W1_mesh, K2_parts = append_approved_meshes()
    scene, floor, body, roots = create_assembly_scene(W1_mesh, K2_parts)
    measurement = measure_scene(scene, roots)
    render_passes(scene, floor, body, measurement)
    make_depth_overlay(OUTPUTS["composite_one"], OUTPUTS["depth_overlay"], measurement)
    write_scene_manifest(scene, W1_mesh, K2_parts)
    write_metadata(measurement)
    set_active_scene(scene)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "review_sheet_next": "run-build_c4s1_review_sheet.py", "crop": measurement["crop_top_left_4x"]}))


if __name__ == "__main__":
    main()
