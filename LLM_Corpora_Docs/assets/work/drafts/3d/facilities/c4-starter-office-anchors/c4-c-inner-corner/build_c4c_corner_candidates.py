"""Build C4-C inner-corner candidates, assemblies, and occlusion proof."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
C4A_DIR = HERE.parent / "c4-a-floor"
C4B_DIR = HERE.parent / "c4-b-straight-wall"
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, C4A_DIR, C4B_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4c_corner_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    CORNER_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    MINIMUM_OFFICE_ASSEMBLY,
    OCCLUSION_PROOF,
    ORIENTATIONS,
    OUTPUTS,
    RUNTIME_BOUNDARY,
)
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
from build_c4b_wall_candidates import box_mesh  # noqa: E402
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
PROBE_COLOR = "#C43C76"
PROOF_FAR_COLOR = "#526A7A"
PROOF_FRONT_COLOR = "#91A6B4"
REVIEW_BACKGROUND = "#101923"
WALL_HEIGHT = CORNER_CONTRACT["wall_regression_input"]["height_bu"]
WALL_THICKNESS = CORNER_CONTRACT["wall_regression_input"]["thickness_bu"]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def prism_mesh(name: str, polygon: list[list[float]], height: float) -> bpy.types.Mesh:
    count = len(polygon)
    vertices = [(x, y, 0.0) for x, y in polygon] + [(x, y, height) for x, y in polygon]
    faces: list[tuple[int, ...]] = [tuple(reversed(range(count))), tuple(range(count, count * 2))]
    for index in range(count):
        next_index = (index + 1) % count
        faces.append((index, next_index, next_index + count, index + count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def make_corner_meshes() -> dict[str, list[tuple[str, bpy.types.Mesh]]]:
    meshes: dict[str, list[tuple[str, bpy.types.Mesh]]] = {}
    meshes["K1"] = [
        (
            "clean-L-corner-body",
            prism_mesh("C4C_K1_CleanLUnionMesh", CORNER_CONTRACT["canonical_L_polygon_local_bu"], WALL_HEIGHT),
        )
    ]
    post = CANDIDATES["K2"]["corner_post_size_bu"]
    arm_length = 1.0 - post / 2.0
    arm_center = -0.5 + arm_length / 2.0
    meshes["K2"] = [
        ("corner-arm-horizontal", box_mesh("C4C_K2_HorizontalArmMesh", (arm_center, 0.5, WALL_HEIGHT / 2.0), (arm_length, WALL_THICKNESS, WALL_HEIGHT))),
        ("corner-arm-vertical", box_mesh("C4C_K2_VerticalArmMesh", (0.5, arm_center, WALL_HEIGHT / 2.0), (WALL_THICKNESS, arm_length, WALL_HEIGHT))),
        ("corner-post", box_mesh("C4C_K2_CornerPostMesh", (0.5, 0.5, WALL_HEIGHT / 2.0), (post, post, WALL_HEIGHT))),
    ]
    for candidate, parts in meshes.items():
        for role, mesh in parts:
            mesh["candidate_id"] = CANDIDATES[candidate]["candidate_id"]
            mesh["component_role"] = role
            mesh["wall_height_bu"] = WALL_HEIGHT
            mesh["wall_thickness_bu"] = WALL_THICKNESS
    return meshes


def append_approved_W1_mesh() -> bpy.types.Mesh:
    source = Path(AUTHORITY_INPUTS["c4b_approved_blend"]["path"])
    with bpy.data.libraries.load(str(source), link=False) as (data_from, data_to):
        if "C4B_W1_CanonicalWallMesh" not in data_from.meshes:
            raise RuntimeError("Approved C4-B W1 mesh is missing")
        data_to.meshes = ["C4B_W1_CanonicalWallMesh"]
    mesh = bpy.data.meshes.get("C4B_W1_CanonicalWallMesh")
    if mesh is None:
        raise RuntimeError("Failed to append approved C4-B W1 mesh")
    mesh["C4B_W1_approval_sha256"] = AUTHORITY_INPUTS["c4b_wall_W1_approval"]["sha256_at_approval"]
    return mesh


def add_floor_tiles(
    collection: bpy.types.Collection,
    coordinates: list[tuple[int, int]],
    top_material: bpy.types.Material,
    seam_material: bpy.types.Material,
) -> None:
    for tile_x, tile_y in coordinates:
        created = add_floor_module(collection, "B", tile_x, tile_y, top_material, seam_material)
        for obj in created:
            obj["render_pass"] = "base-surface"
            obj["C4A_B_approval_sha256"] = AUTHORITY_INPUTS["c4a_floor_B_approval"]["sha256_at_approval"]


def add_straight_wall(
    collection: bpy.types.Collection,
    mesh: bpy.types.Mesh,
    material: bpy.types.Material,
    root_world: tuple[float, float, float],
    rotation_degrees: float,
    stable_id: str,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    root = bpy.data.objects.new(f"{stable_id}_Root", None)
    collection.objects.link(root)
    root.location = root_world
    root.rotation_euler.z = math.radians(rotation_degrees)
    root["component_role"] = "straight-wall-module-root"
    root["module_kind"] = "straight-wall-boundary"
    root["stable_instance_id"] = stable_id
    root["approved_candidate"] = "C4-B-W1"
    wall = bpy.data.objects.new(f"{stable_id}_Body", mesh)
    collection.objects.link(wall)
    wall.parent = root
    mesh.materials.clear()
    mesh.materials.append(material)
    wall["component_role"] = "straight-wall-body"
    wall["render_pass"] = "common-occludable-world-depth"
    wall["C4B_W1_approval_sha256"] = AUTHORITY_INPUTS["c4b_wall_W1_approval"]["sha256_at_approval"]
    return root, wall


def add_corner(
    collection: bpy.types.Collection,
    candidate: str,
    orientation: str,
    root_world: tuple[float, float, float],
    parts: list[tuple[str, bpy.types.Mesh]],
    material: bpy.types.Material,
    stable_id: str,
) -> tuple[bpy.types.Object, list[bpy.types.Object]]:
    root = bpy.data.objects.new(f"{stable_id}_Root", None)
    collection.objects.link(root)
    root.location = root_world
    root.rotation_euler.z = math.radians(ORIENTATIONS[orientation]["root_rotation_z_degrees"])
    root["component_role"] = "inner-corner-module-root"
    root["module_kind"] = "inner-corner-boundary"
    root["candidate_id"] = CANDIDATES[candidate]["candidate_id"]
    root["orientation_id"] = orientation
    root["stable_instance_id"] = stable_id
    root["pixel_authoritative_origin"] = True
    objects: list[bpy.types.Object] = []
    for index, (role, mesh) in enumerate(parts):
        obj = bpy.data.objects.new(f"{stable_id}_{index:02d}_{role}", mesh)
        collection.objects.link(obj)
        obj.parent = root
        mesh.materials.clear()
        mesh.materials.append(material)
        obj["component_role"] = role
        obj["corner_source_component"] = True
        obj["render_pass"] = "common-occludable-world-depth"
        obj["baked_contact_shadow"] = False
        objects.append(obj)
    return root, objects


def add_shadowless_rig(scene: bpy.types.Scene) -> None:
    add_common_rig(scene, rig=COMMON_RIG_R2)
    for light in (obj for obj in scene.objects if obj.type == "LIGHT"):
        light.data.use_shadow = False
        light["shadow_disabled_for_no-baked-contact-shadow-review"] = True


def setup_scene(name: str) -> tuple[bpy.types.Scene, bpy.types.Collection, bpy.types.Collection, bpy.types.Material, bpy.types.Material, bpy.types.Material]:
    scene = bpy.data.scenes.new(name)
    configure_main_scene(scene, revision=name, rig=COMMON_RIG_R2)
    scene["status"] = "review-candidate-not-approved"
    scene["body_pass"] = "common-occludable-world-depth"
    scene["floor_pass"] = "base-surface"
    scene["engine_shadow_enabled"] = False
    scene["baked_contact_shadow"] = False
    scene["runtime_registered"] = False
    scene.render.resolution_x, scene.render.resolution_y = CAMERA_CONTRACT["full_render_pixels_4x"]
    floor_collection = make_collection(scene, f"{name}_FLOOR_BASE_SURFACE")
    body_collection = make_collection(scene, f"{name}_BODY_COMMON_WORLD_DEPTH")
    floor_top = make_technical_material(f"{name}_FloorTop", FLOOR_TOP_COLOR, 0.86)
    floor_seam = make_technical_material(f"{name}_FloorSeam", FLOOR_SEAM_COLOR, 0.92)
    wall_material = make_technical_material(f"{name}_WallGrey", WALL_COLOR, 0.88)
    return scene, floor_collection, body_collection, floor_top, floor_seam, wall_material


def create_single_scene(candidate: str, orientation: str, parts: list[tuple[str, bpy.types.Mesh]]) -> tuple[bpy.types.Scene, bpy.types.Collection]:
    name = f"C4C_{candidate}_{orientation}_SINGLE"
    scene, floor, body, floor_top, floor_seam, wall_material = setup_scene(name)
    scene["candidate_id"] = CANDIDATES[candidate]["candidate_id"]
    scene["orientation_id"] = orientation
    add_floor_tiles(floor, [(0, 0)], floor_top, floor_seam)
    add_corner(body, candidate, orientation, (0.5, 0.5, 0.0), parts, wall_material, f"c4c-{candidate.lower()}-{orientation.lower()}-m00")
    add_camera(scene, [0.5, 0.5, 0.9], f"{name}_Camera")
    add_shadowless_rig(scene)
    return scene, floor


def create_connection_scene(candidate: str, parts: list[tuple[str, bpy.types.Mesh]], W1_mesh: bpy.types.Mesh) -> tuple[bpy.types.Scene, bpy.types.Collection]:
    name = f"C4C_{candidate}_CONNECTION"
    scene, floor, body, floor_top, floor_seam, wall_material = setup_scene(name)
    scene["assembly_kind"] = "straight-wall-W1-to-inner-corner"
    add_floor_tiles(floor, [(0, 0), (1, 0)], floor_top, floor_seam)
    add_straight_wall(body, W1_mesh, wall_material, (0.5, 0.5, 0.0), 0.0, f"c4b-w1-o000-connection-{candidate.lower()}")
    add_corner(body, candidate, "O000", (1.5, 0.5, 0.0), parts, wall_material, f"c4c-{candidate.lower()}-connection")
    add_camera(scene, [1.0, 0.5, 0.9], f"{name}_Camera")
    add_shadowless_rig(scene)
    return scene, floor


def create_office_scene(candidate: str, parts: list[tuple[str, bpy.types.Mesh]], W1_mesh: bpy.types.Mesh) -> tuple[bpy.types.Scene, bpy.types.Collection]:
    name = f"C4C_{candidate}_OFFICE"
    scene, floor, body, floor_top, floor_seam, wall_material = setup_scene(name)
    scene["assembly_kind"] = MINIMUM_OFFICE_ASSEMBLY["assembly_id"]
    scene["full_office_layout"] = False
    add_floor_tiles(floor, [(0, 0), (1, 0), (0, 1), (1, 1)], floor_top, floor_seam)
    add_straight_wall(body, W1_mesh, wall_material, (0.5, 1.5, 0.0), 0.0, f"c4b-w1-office-{candidate.lower()}-rear")
    add_straight_wall(body, W1_mesh, wall_material, (1.5, 0.5, 0.0), -90.0, f"c4b-w1-office-{candidate.lower()}-right")
    add_corner(body, candidate, "O000", (1.5, 1.5, 0.0), parts, wall_material, f"c4c-{candidate.lower()}-office-corner")
    add_camera(scene, [1.0, 1.0, 0.9], f"{name}_Camera")
    add_shadowless_rig(scene)
    return scene, floor


def crop_definition(scene: bpy.types.Scene, center_world: tuple[float, float, float], target: list[float], master_size: list[int]) -> dict[str, Any]:
    set_active_scene(scene)
    bpy.context.view_layer.update()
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


def transform_path(root: tuple[float, float, float], rotation_degrees: float) -> list[tuple[float, float, float]]:
    angle = math.radians(rotation_degrees)
    cosine, sine = math.cos(angle), math.sin(angle)
    result = []
    for x, y, z in CORNER_CONTRACT["canonical_path_local_bu"]:
        result.append((x * cosine - y * sine + root[0], x * sine + y * cosine + root[1], z + root[2]))
    return result


def nearest_point_index(points: list[list[float]]) -> int:
    maximum_y = max(point[1] for point in points)
    candidates = [index for index, point in enumerate(points) if math.isclose(point[1], maximum_y, abs_tol=0.05)]
    return min(candidates, key=lambda index: points[index][0])


def measure_single(scene: bpy.types.Scene, orientation: str) -> dict[str, Any]:
    crop = crop_definition(scene, (0.5, 0.5, 0.0), CORNER_CONTRACT["single_origin_pixels_1x_alignment_target"], CORNER_CONTRACT["single_canvas_pixels_master_4x"])
    path_world = transform_path((0.5, 0.5, 0.0), ORIENTATIONS[orientation]["root_rotation_z_degrees"])
    path_pixels = [local_1x(scene, crop, point) for point in path_world]
    top_pixels = [local_1x(scene, crop, (point[0], point[1], WALL_HEIGHT)) for point in path_world]
    single_index = nearest_point_index(path_pixels)
    segments = [[path_pixels[0], path_pixels[1]], [path_pixels[1], path_pixels[2]]]
    segment_anchors = [segment[nearest_point_index(segment)] for segment in segments]
    crop.update(
        {
            "pixel_authoritative_origin_1x": local_1x(scene, crop, (0.5, 0.5, 0.0)),
            "path_world_bu": [list(point) for point in path_world],
            "path_pixels_1x": path_pixels,
            "top_path_pixels_1x": top_pixels,
            "single_pixel_depth_anchor_1x": path_pixels[single_index],
            "single_pixel_depth_anchor_world_bu": list(path_world[single_index]),
            "occlusion_baseline_segments_1x": segments,
            "segment_depth_anchors_1x": segment_anchors,
            "occlusion_vertical_interval_pixels_1x": [round(min(point[1] for point in top_pixels), 6), round(max(point[1] for point in path_pixels), 6)],
        }
    )
    return crop


def measure_connection(scene: bpy.types.Scene) -> dict[str, Any]:
    crop = crop_definition(scene, (1.0, 0.5, 0.0), CORNER_CONTRACT["connection_center_pixels_1x_alignment_target"], CORNER_CONTRACT["connection_canvas_pixels_master_4x"])
    crop["connection_vertical_seam_pixels_1x"] = [local_1x(scene, crop, (1.0, 1.0, 0.0)), local_1x(scene, crop, (1.0, 1.0, WALL_HEIGHT))]
    crop["module_origins_pixels_1x"] = [local_1x(scene, crop, (0.5, 0.5, 0.0)), local_1x(scene, crop, (1.5, 0.5, 0.0))]
    return crop


def measure_office(scene: bpy.types.Scene) -> dict[str, Any]:
    crop = crop_definition(scene, (1.0, 1.0, 0.0), MINIMUM_OFFICE_ASSEMBLY["center_pixels_1x_alignment_target"], MINIMUM_OFFICE_ASSEMBLY["canvas_pixels_master_4x"])
    crop["connection_seams_pixels_1x"] = [
        [local_1x(scene, crop, (1.0, 2.0, 0.0)), local_1x(scene, crop, (1.0, 2.0, WALL_HEIGHT))],
        [local_1x(scene, crop, (2.0, 1.0, 0.0)), local_1x(scene, crop, (2.0, 1.0, WALL_HEIGHT))],
    ]
    return crop


def render_crop(scene: bpy.types.Scene, crop: dict[str, Any], full: Path, master: Path, one: Path) -> None:
    render_scene(scene, full)
    normalize_rgba_png(full)
    left, top = crop["crop_top_left_4x"]
    width, height = crop["master_pixels_4x"]
    crop_rgba(full, master, left, top, width, height)
    downsample_rgba(master, one)


def render_body_composite(scene: bpy.types.Scene, floor: bpy.types.Collection, crop: dict[str, Any], keys: dict[str, tuple[Path, Path, Path]]) -> None:
    floor.hide_render = False
    render_crop(scene, crop, *keys["composite"])
    floor.hide_render = True
    render_crop(scene, crop, *keys["body"])
    floor.hide_render = False


def make_overlay(source: Path, target: Path, measurement: dict[str, Any]) -> None:
    image = bpy.data.images.load(str(source), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    yellow = (1.0, 0.62, 0.02, 1.0)
    orange = (1.0, 0.31, 0.04, 1.0)
    cyan = (0.02, 0.82, 1.0, 1.0)
    magenta = (1.0, 0.05, 0.62, 1.0)
    green = (0.25, 1.0, 0.55, 1.0)
    for index, segment in enumerate(measurement["occlusion_baseline_segments_1x"]):
        draw_line(pixels, width, height, segment[0], segment[1], yellow if index == 0 else orange)
    draw_line(pixels, width, height, measurement["top_path_pixels_1x"][0], measurement["top_path_pixels_1x"][1], green)
    draw_line(pixels, width, height, measurement["top_path_pixels_1x"][1], measurement["top_path_pixels_1x"][2], green)
    draw_cross(pixels, width, height, measurement["pixel_authoritative_origin_1x"], cyan)
    draw_cross(pixels, width, height, measurement["single_pixel_depth_anchor_1x"], magenta)
    for anchor in measurement["segment_depth_anchors_1x"]:
        draw_cross(pixels, width, height, anchor, yellow)
    ruler_x, ruler_bottom = 146, 136
    ruler_top = ruler_bottom - CAMERA_CONTRACT["character_reference_height_pixels_1x"]
    draw_line(pixels, width, height, [ruler_x, ruler_top], [ruler_x, ruler_bottom], cyan)
    draw_line(pixels, width, height, [ruler_x - 3, ruler_top], [ruler_x + 3, ruler_top], cyan)
    draw_line(pixels, width, height, [ruler_x - 3, ruler_bottom], [ruler_x + 3, ruler_bottom], cyan)
    write_png_rgba8(target, width, height, pixels)
    bpy.data.images.remove(image)


def create_proof_scene(part: str, W1_mesh: bpy.types.Mesh) -> tuple[bpy.types.Scene, dict[str, Any]]:
    name = f"C4C_PROOF_{part.upper()}"
    scene, floor, body, floor_top, floor_seam, wall_material = setup_scene(name)
    if part == "floor":
        add_floor_tiles(floor, [(0, 0)], floor_top, floor_seam)
    else:
        floor.hide_render = True
        if part == "far_arm":
            material = make_technical_material(f"{name}_Far", PROOF_FAR_COLOR, 0.88)
            add_straight_wall(body, W1_mesh, material, (0.5, 0.5, 0.0), -90.0, "proof-far-side-wall-arm")
        elif part == "front_arm":
            material = make_technical_material(f"{name}_Front", PROOF_FRONT_COLOR, 0.88)
            add_straight_wall(body, W1_mesh, material, (0.5, 0.5, 0.0), -180.0, "proof-front-wall-arm")
        elif part == "probe":
            material = make_technical_material(f"{name}_Probe", PROBE_COLOR, 0.76)
            center = tuple(OCCLUSION_PROOF["probe_center_world_bu"])
            size = tuple(OCCLUSION_PROOF["probe_size_bu"])
            mesh = box_mesh("C4C_Proof_OccluderProbeMesh", center, size)
            obj = bpy.data.objects.new("C4C_Proof_OccluderProbe", mesh)
            body.objects.link(obj)
            mesh.materials.append(material)
            obj["component_role"] = "technical-interior-occluder-probe"
            obj["not_production_asset"] = True
    add_camera(scene, [0.5, 0.5, 0.9], f"{name}_Camera")
    add_shadowless_rig(scene)
    crop = crop_definition(scene, (0.5, 0.5, 0.0), CORNER_CONTRACT["single_origin_pixels_1x_alignment_target"], CORNER_CONTRACT["single_canvas_pixels_master_4x"])
    return scene, crop


def compose_rgba(layers: list[Path], target: Path) -> None:
    loaded = [bpy.data.images.load(str(path), check_existing=False) for path in layers]
    width, height = loaded[0].size
    destination = array("f", [0.0]) * (width * height * 4)
    for image in loaded:
        if list(image.size) != [width, height]:
            raise RuntimeError("Proof layers must have identical size")
        source = array("f", [0.0]) * (width * height * 4)
        image.pixels.foreach_get(source)
        for index in range(0, len(destination), 4):
            source_alpha = source[index + 3]
            destination_alpha = destination[index + 3]
            output_alpha = source_alpha + destination_alpha * (1.0 - source_alpha)
            if output_alpha > 1e-8:
                for channel in range(3):
                    destination[index + channel] = (
                        source[index + channel] * source_alpha
                        + destination[index + channel] * destination_alpha * (1.0 - source_alpha)
                    ) / output_alpha
            else:
                destination[index] = destination[index + 1] = destination[index + 2] = 0.0
            destination[index + 3] = output_alpha
    write_png_rgba8(target, width, height, destination)
    for image in loaded:
        bpy.data.images.remove(image)


def alpha_overlap(path_a: Path, path_b: Path) -> int:
    image_a = bpy.data.images.load(str(path_a), check_existing=False)
    image_b = bpy.data.images.load(str(path_b), check_existing=False)
    width, height = image_a.size
    pixels_a = array("f", [0.0]) * (width * height * 4)
    pixels_b = array("f", [0.0]) * (width * height * 4)
    image_a.pixels.foreach_get(pixels_a)
    image_b.pixels.foreach_get(pixels_b)
    overlap = sum(pixels_a[index + 3] > 0.1 and pixels_b[index + 3] > 0.1 for index in range(0, len(pixels_a), 4))
    bpy.data.images.remove(image_a)
    bpy.data.images.remove(image_b)
    return overlap


def create_proof_sheet() -> bpy.types.Scene:
    scene = bpy.data.scenes.new("C4C_SINGLE_ANCHOR_COUNTEREXAMPLE_SHEET")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2400
    scene.render.resolution_y = 950
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.world = bpy.data.worlds.new("C4C_ProofSheet_World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = srgb_hex_to_linear_rgba(REVIEW_BACKGROUND)
    collection = make_collection(scene, "C4C_ProofSheet_Layout")
    data = bpy.data.cameras.new("C4C_ProofSheet_CameraData")
    camera = bpy.data.objects.new("C4C_ProofSheet_Camera", data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    data.type = "ORTHO"
    data.ortho_scale = 24.0
    scene.camera = camera
    white = make_emission_material("C4C_Proof_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material("C4C_Proof_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    red = make_emission_material("C4C_Proof_Red", srgb_hex_to_linear_rgba("#FF6B7A"))
    green = make_emission_material("C4C_Proof_Green", srgb_hex_to_linear_rgba("#6FE39B"))
    checker = make_checker_material("C4C_Proof_Checker")
    add_text(collection, "Proof_Title", "C4-C O090 SINGLE-CORNER-SPRITE DEPTH COUNTEREXAMPLE", (-11.3, 4.0, 0.4), 0.34, white)
    add_text(collection, "Proof_Sub", "FAR/RIGHT ARM must be BEFORE probe; FRONT ARM must be AFTER the same overlapping probe", (-11.3, 3.5, 0.4), 0.18, cyan)
    panels = [
        ("corner_before_probe", -7.2, "SINGLE SPRITE BEFORE PROBE", "FRONT ARM WRONG", red),
        ("corner_after_probe", 0.0, "SINGLE SPRITE AFTER PROBE", "FAR ARM WRONG", red),
        ("segmented_reference", 7.2, "SEGMENTED REFERENCE", "BOTH RELATIONS CORRECT", green),
    ]
    for key, x, title, result, material in panels:
        add_text(collection, f"{key}_Title", title, (x, 2.88, 0.4), 0.20, white, align="CENTER")
        sheet_image(collection, f"{key}_Image", OUTPUTS[f"proof_composite_{key}"], (x, 0.25), 3.0, checker)
        add_text(collection, f"{key}_Result", result, (x, -2.45, 0.4), 0.20, material, align="CENTER")
    add_text(collection, "Proof_Footer", "REQUIREMENT REPORT ONLY: two arm segments/anchors, or future user-approved front-wall cutaway. No runtime implementation.", (-11.3, -3.35, 0.4), 0.17, cyan)
    render_scene(scene, OUTPUTS["occlusion_proof_sheet"])
    return scene


def create_review_sheet() -> bpy.types.Scene:
    scene = bpy.data.scenes.new("C4C_CORNER_K1_K2_VISUAL_GATE")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2800
    scene.render.resolution_y = 1900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.world = bpy.data.worlds.new("C4C_Review_World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value = srgb_hex_to_linear_rgba(REVIEW_BACKGROUND)
    collection = make_collection(scene, "C4C_Review_Layout")
    data = bpy.data.cameras.new("C4C_Review_CameraData")
    camera = bpy.data.objects.new("C4C_Review_Camera", data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    data.type = "ORTHO"
    data.ortho_scale = 28.0
    scene.camera = camera
    white = make_emission_material("C4C_Sheet_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material("C4C_Sheet_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    yellow = make_emission_material("C4C_Sheet_Yellow", srgb_hex_to_linear_rgba("#FFC75A"))
    checker = make_checker_material("C4C_Sheet_Checker")
    add_text(collection, "C4C_Title", "C4-C INNER CORNER / JOIN-TREATMENT VISUAL GATE", (-13.0, 8.2, 0.4), 0.39, white)
    add_text(collection, "C4C_Sub", "C4-A B FLOOR + C4-B W1 WALL LOCKED / 4 RIGID ORIENTATIONS / REVIEW ONLY / NO BAKED SHADOW", (-13.0, 7.68, 0.4), 0.17, cyan)
    for candidate_index, candidate in enumerate(("K1", "K2")):
        center = -6.5 if candidate_index == 0 else 6.5
        header = "K1  CLEAN L-UNION" if candidate == "K1" else "K2  0.22 BU SQUARE CORNER POST"
        add_text(collection, f"{candidate}_Header", header, (center, 7.0, 0.4), 0.27, white, align="CENTER")
        for index, orientation in enumerate(("O000", "O090")):
            x = center - 2.3 if index == 0 else center + 2.3
            add_text(collection, f"{candidate}_{orientation}_ActualLabel", f"{orientation} ACTUAL 1X", (x, 6.42, 0.4), 0.14, cyan, align="CENTER")
            source = OUTPUTS[f"one_composite_single_{candidate}_{orientation}"]
            sheet_image(collection, f"{candidate}_{orientation}_Actual", source, (x, 5.55), 1.0, checker)
            add_text(collection, f"{candidate}_{orientation}_ZoomLabel", "2X NEAREST", (x, 4.64, 0.4), 0.13, cyan, align="CENTER")
            sheet_image(collection, f"{candidate}_{orientation}_Zoom", source, (x, 3.00), 2.0, checker)
        add_text(collection, f"{candidate}_ConnectionLabel", "W1 -> CORNER CONNECTION", (center - 2.4, 1.20, 0.4), 0.13, cyan, align="CENTER")
        sheet_image(collection, f"{candidate}_Connection", OUTPUTS[f"connection_composite_one_{candidate}"], (center - 2.4, 0.0), 1.25, checker)
        add_text(collection, f"{candidate}_OfficeLabel", "MINIMUM 2X2 OFFICE", (center + 2.4, 1.20, 0.4), 0.13, cyan, align="CENTER")
        sheet_image(collection, f"{candidate}_Office", OUTPUTS[f"office_composite_one_{candidate}"], (center + 2.4, 0.0), 1.15, checker)
        add_text(collection, f"{candidate}_OverlayLabel", "O090: ORIGIN / SINGLE DEPTH / 2 SEGMENTS / 80PX", (center, -1.38, 0.4), 0.13, yellow, align="CENTER")
        sheet_image(collection, f"{candidate}_Overlay", OUTPUTS[f"review_overlay_{candidate}_O090"], (center, -2.75), 1.7, checker)
    add_text(collection, "C4C_Footer1", "VISUAL DECISION: K1 or K2 for the minimum C4 inner-corner geometry baseline", (-13.0, -4.45, 0.4), 0.20, white)
    add_text(collection, "C4C_Footer2", "TECHNICAL FINDING: O090/O270 mixed front/rear arms require 2 occlusion segments/anchors unless front wall is cut away", (-13.0, -4.90, 0.4), 0.16, cyan)
    add_text(collection, "C4C_Footer3", "NOT APPROVED: production material/runtime/catalog/cutaway/outer corner/doors/windows/T-cross/full layout", (-13.0, -5.34, 0.4), 0.16, cyan)
    render_scene(scene, OUTPUTS["review_sheet"])
    return scene


def write_scene_manifest(scenes: dict[str, bpy.types.Scene], corner_meshes: dict[str, list[tuple[str, bpy.types.Mesh]]], W1_mesh: bpy.types.Mesh) -> None:
    manifest = {
        "schema_version": 1,
        "asset_scope": "C4-C-inner-corner-and-minimum-C4-assembly",
        "status": "review-candidate-not-approved",
        "blender_version": bpy.app.version_string,
        "approved_W1_mesh": {"name": W1_mesh.name, "source_blend_sha256": AUTHORITY_INPUTS["c4b_approved_blend"]["sha256_at_approval"]},
        "corner_source_meshes": {candidate: [{"role": role, "mesh": mesh.name} for role, mesh in parts] for candidate, parts in corner_meshes.items()},
        "objects": {
            key: {
                obj.name: {
                    "type": obj.type,
                    "matrix_world": flatten_matrix(obj.matrix_world),
                    "mesh_hash": mesh_digest(obj) if obj.type == "MESH" else None,
                    "mesh_data_name": obj.data.name if obj.type == "MESH" else None,
                    "component_role": obj.get("component_role"),
                    "stable_instance_id": obj.get("stable_instance_id"),
                }
                for obj in sorted(scene.objects, key=lambda item: item.name)
                if obj.type in {"MESH", "EMPTY"}
            }
            for key, scene in scenes.items()
        },
    }
    OUTPUTS["scene_manifest"].write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


def write_metadata(measurements: dict[str, Any], proof_report: dict[str, Any]) -> None:
    metadata = {
        "schema_version": 1,
        "calibration_id": CORNER_CONTRACT["calibration_id"],
        "status": "review-candidate-not-approved",
        "module_kind": CORNER_CONTRACT["module_kind"],
        "stable_production_asset_id": None,
        "stable_production_content_id": None,
        "authority_inputs": {key: {field: str(value) if isinstance(value, Path) else value for field, value in definition.items()} for key, definition in AUTHORITY_INPUTS.items()},
        "camera_contract": CAMERA_CONTRACT,
        "corner_contract": CORNER_CONTRACT,
        "depth_occlusion_contract": DEPTH_OCCLUSION_CONTRACT,
        "runtime_boundary": RUNTIME_BOUNDARY,
        "minimum_office_assembly": MINIMUM_OFFICE_ASSEMBLY,
        "occlusion_proof_contract": OCCLUSION_PROOF,
        "occlusion_proof_result": proof_report,
        "candidates": {},
        "approval_boundary": APPROVAL_BOUNDARY,
        "runtime_registered": False,
        "production_approved": False,
    }
    for candidate, definition in CANDIDATES.items():
        orientations = {}
        for orientation, orientation_definition in ORIENTATIONS.items():
            measured = measurements[candidate][orientation]
            orientations[orientation] = {
                **orientation_definition,
                "canvas_pixels_1x": CORNER_CONTRACT["single_canvas_pixels_1x"],
                "pixel_authoritative_origin_1x": measured["pixel_authoritative_origin_1x"],
                "ground_contact": {"bottom_plane_z_bu": 0.0, "path_world_bu": measured["path_world_bu"], "wall_thickness_bu": WALL_THICKNESS},
                "single_pixel_depth_anchor": {"pixels_1x": measured["single_pixel_depth_anchor_1x"], "world_bu": measured["single_pixel_depth_anchor_world_bu"], "role": DEPTH_OCCLUSION_CONTRACT["single_sprite_anchor_role"]},
                "occlusion": {
                    "baseline_segments_pixels_1x": measured["occlusion_baseline_segments_1x"],
                    "segment_depth_anchors_pixels_1x": measured["segment_depth_anchors_1x"],
                    "vertical_interval_pixels_1x": measured["occlusion_vertical_interval_pixels_1x"],
                    "single_anchor_sufficiency": orientation_definition["single_anchor_sufficiency_if_front_walls_visible"],
                    "minimum_requirement_if_insufficient": OCCLUSION_PROOF["minimum_metadata_requirement"],
                },
                "alpha": {"format": "RGBA8", "zero_rgb_at_zero_alpha": True, "transparent_corners_required": True, "body_summary": image_alpha_summary(OUTPUTS[f"one_single_{candidate}_{orientation}"])},
                "engine_shadow": {"enabled": False, "separate_pass": True, "baked_into_body_png": False, "kernel_if_enabled_later": RUNTIME_BOUNDARY["S2_shadow_kernel"]},
                "outputs": {"body_1x": str(OUTPUTS[f"one_single_{candidate}_{orientation}"]), "floor_B_composite_1x": str(OUTPUTS[f"one_composite_single_{candidate}_{orientation}"]), "overlay": str(OUTPUTS[f"review_overlay_{candidate}_{orientation}"])},
                "measurements": measured,
            }
        metadata["candidates"][candidate] = {
            **definition,
            "wall_height_bu": WALL_HEIGHT,
            "wall_thickness_bu": WALL_THICKNESS,
            "same_source_geometry_across_orientations": True,
            "orientations": orientations,
            "connection_assembly": measurements[candidate]["connection"],
            "minimum_office_assembly": measurements[candidate]["office"],
            "assembly_outputs": {
                "connection_body_1x": str(OUTPUTS[f"connection_body_one_{candidate}"]),
                "connection_floor_B_composite_1x": str(OUTPUTS[f"connection_composite_one_{candidate}"]),
                "office_body_1x": str(OUTPUTS[f"office_body_one_{candidate}"]),
                "office_floor_B_composite_1x": str(OUTPUTS[f"office_composite_one_{candidate}"]),
            },
        }
    OUTPUTS["metadata"].write_text(json.dumps(metadata, ensure_ascii=False, indent=2, default=str), encoding="utf-8")


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    OUTPUTS["review_sheet"].parent.mkdir(parents=True, exist_ok=True)
    W1_mesh = append_approved_W1_mesh()
    corner_meshes = make_corner_meshes()
    scenes: dict[str, bpy.types.Scene] = {}
    measurements: dict[str, Any] = {}

    for candidate in CANDIDATES:
        measurements[candidate] = {}
        for orientation in ORIENTATIONS:
            scene, floor = create_single_scene(candidate, orientation, corner_meshes[candidate])
            scenes[f"{candidate}_{orientation}_single"] = scene
            measured = measure_single(scene, orientation)
            measurements[candidate][orientation] = measured
            render_body_composite(
                scene,
                floor,
                measured,
                {
                    "body": (OUTPUTS[f"full_single_{candidate}_{orientation}"], OUTPUTS[f"master_single_{candidate}_{orientation}"], OUTPUTS[f"one_single_{candidate}_{orientation}"]),
                    "composite": (OUTPUTS[f"full_composite_single_{candidate}_{orientation}"], OUTPUTS[f"master_composite_single_{candidate}_{orientation}"], OUTPUTS[f"one_composite_single_{candidate}_{orientation}"]),
                },
            )
            make_overlay(OUTPUTS[f"one_composite_single_{candidate}_{orientation}"], OUTPUTS[f"review_overlay_{candidate}_{orientation}"], measured)

        connection, connection_floor = create_connection_scene(candidate, corner_meshes[candidate], W1_mesh)
        scenes[f"{candidate}_connection"] = connection
        connection_measurement = measure_connection(connection)
        measurements[candidate]["connection"] = connection_measurement
        render_body_composite(
            connection,
            connection_floor,
            connection_measurement,
            {
                "body": (OUTPUTS[f"connection_body_full_{candidate}"], OUTPUTS[f"connection_body_master_{candidate}"], OUTPUTS[f"connection_body_one_{candidate}"]),
                "composite": (OUTPUTS[f"connection_composite_full_{candidate}"], OUTPUTS[f"connection_composite_master_{candidate}"], OUTPUTS[f"connection_composite_one_{candidate}"]),
            },
        )

        office, office_floor = create_office_scene(candidate, corner_meshes[candidate], W1_mesh)
        scenes[f"{candidate}_office"] = office
        office_measurement = measure_office(office)
        measurements[candidate]["office"] = office_measurement
        render_body_composite(
            office,
            office_floor,
            office_measurement,
            {
                "body": (OUTPUTS[f"office_body_full_{candidate}"], OUTPUTS[f"office_body_master_{candidate}"], OUTPUTS[f"office_body_one_{candidate}"]),
                "composite": (OUTPUTS[f"office_composite_full_{candidate}"], OUTPUTS[f"office_composite_master_{candidate}"], OUTPUTS[f"office_composite_one_{candidate}"]),
            },
        )

    for part in ("floor", "far_arm", "front_arm", "probe"):
        scene, crop = create_proof_scene(part, W1_mesh)
        scenes[f"proof_{part}"] = scene
        render_crop(scene, crop, OUTPUTS[f"proof_{part}_full"], OUTPUTS[f"proof_{part}_master"], OUTPUTS[f"proof_{part}_one"])

    floor = OUTPUTS["proof_floor_one"]
    far_arm = OUTPUTS["proof_far_arm_one"]
    front_arm = OUTPUTS["proof_front_arm_one"]
    probe = OUTPUTS["proof_probe_one"]
    compose_rgba([floor, far_arm, front_arm, probe], OUTPUTS["proof_composite_corner_before_probe"])
    compose_rgba([floor, probe, far_arm, front_arm], OUTPUTS["proof_composite_corner_after_probe"])
    compose_rgba([floor, far_arm, probe, front_arm], OUTPUTS["proof_composite_segmented_reference"])
    proof_report = {
        "far_arm_probe_overlap_pixels": alpha_overlap(far_arm, probe),
        "front_arm_probe_overlap_pixels": alpha_overlap(front_arm, probe),
        "single_corner_before_probe": {"far_relation": "correct", "front_relation": "wrong"},
        "single_corner_after_probe": {"far_relation": "wrong", "front_relation": "correct"},
        "segmented_reference": {"far_relation": "correct", "front_relation": "correct"},
        "conclusion": "single-corner-sprite-depth-anchor-insufficient-for-O090-O270-when-front-arm-visible",
        "runtime_implemented": False,
    }

    proof_sheet = create_proof_sheet()
    review_sheet = create_review_sheet()
    scenes["proof_sheet"] = proof_sheet
    scenes["review_sheet"] = review_sheet
    write_scene_manifest(scenes, corner_meshes, W1_mesh)
    write_metadata(measurements, proof_report)
    set_active_scene(scenes["K1_O000_single"])
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)
    print(json.dumps({"status": "built", "blend": str(OUTPUTS["blend"]), "review": str(OUTPUTS["review_sheet"]), "proof": proof_report}))


if __name__ == "__main__":
    main()
