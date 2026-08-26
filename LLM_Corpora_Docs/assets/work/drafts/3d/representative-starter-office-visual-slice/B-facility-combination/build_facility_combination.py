"""Build the C4 facility-combination design-slice validation scene.

The output is review evidence only. It links/copies approved source geometry into
new scenes and never writes to the authority/source files. The 0.46 BU front W1
segment comes from the approved C4-P1 F1 visual candidate and does not promote a
new production pixel/runtime contract.
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
FACILITY_ROOT = HERE.parents[1] / "facilities" / "c4-starter-office-anchors"
P1_DIR = FACILITY_ROOT / "c4-p1-production-readiness-gate"
C4A_DIR = FACILITY_ROOT / "c4-a-floor"
C4B_DIR = FACILITY_ROOT / "c4-b-straight-wall"
C4C_DIR = FACILITY_ROOT / "c4-c-inner-corner"
LOOKDEV_DIR = HERE.parents[1] / "common-lookdev-anchor"
APPROVED_ROOT = HERE.parents[3] / "approved" / "3d" / "facilities" / "c4-starter-office-anchors"

for module_dir in (P1_DIR, C4A_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from build_c4a_floor_candidates import downsample_rgba  # noqa: E402
from build_c4p1_readiness import add_camera, add_shadowless_rig, configure_scene  # noqa: E402
from common_lookdev_blender import make_emission_material, normalize_rgba_png  # noqa: E402


REVISION = "facility-combination_c4-design-slice_R1"
OUTPUT_BLEND = HERE / f"{REVISION}.blend"
RENDER_DIR = HERE / "renders"
DATA_DIR = HERE / "data"

P1_BLEND = P1_DIR / "facility-readiness_c4p1-r01.blend"
W1_BLEND = C4B_DIR / "facility-wall_c4b-r01_candidates.blend"
K2_BLEND = C4C_DIR / "facility-corner_c4c-r01_candidates.blend"

AUTHORITY_FILES = {
    "common_r2_canonical": HERE.parents[3]
    / "approved"
    / "3d"
    / "common-lookdev-anchor"
    / "common-lookdev-anchor_r02c01.production-material-authority.yaml",
    "floor_B": APPROVED_ROOT
    / "c4-a-floor"
    / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml",
    "wall_W1": APPROVED_ROOT
    / "c4-b-straight-wall"
    / "facility-wall_c4b-r01_W1.scoped-visual-approval.yaml",
    "inner_corner_K2": APPROVED_ROOT
    / "c4-c-inner-corner"
    / "facility-corner_c4c-r01_K2.scoped-visual-approval.yaml",
    "recommended_set": APPROVED_ROOT
    / "c4-p1-production-readiness-gate"
    / "facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml",
}

SOURCE_SCENE_FLOOR = "C4P1_CUTAWAY_O090_F1"
SOURCE_SCENE_FRONT_FULL = "C4P1_CUTAWAY_O090_F0"
SOURCE_SCENE_FRONT_CUT = "C4P1_CUTAWAY_O090_F1"
SOURCE_SCENE_MODULES = "C4P1_MODULES_R2"

TILE_COUNT = 4
RENDER_4X = (1536, 820)
RENDER_1X = (384, 205)
CAMERA_TARGET = (2.0, 2.0, 0.65)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def find_material(prefix: str) -> bpy.types.Material:
    matches = sorted((material for material in bpy.data.materials if material.name.startswith(prefix)), key=lambda item: item.name)
    if not matches:
        raise RuntimeError(f"Missing material prefix: {prefix}")
    return matches[0]


def load_source_objects(path: Path, names: list[str]) -> dict[str, bpy.types.Object]:
    with bpy.data.libraries.load(str(path), link=False) as (source, target):
        missing = sorted(set(names) - set(source.objects))
        if missing:
            raise RuntimeError(f"Missing source objects in {path}: {missing}")
        target.objects = names
    return {obj.name: obj for obj in target.objects if obj is not None}


def copy_object(
    source: bpy.types.Object,
    collection: bpy.types.Collection,
    name: str,
    matrix: Matrix | None = None,
) -> bpy.types.Object:
    result = source.copy()
    result.data = source.data
    result.animation_data_clear()
    result.name = name
    collection.objects.link(result)
    result.matrix_world = matrix if matrix is not None else source.matrix_world.copy()
    result["facility_validation_copy"] = True
    result["source_object"] = source.name
    return result


def pivot_transform(source_pivot: tuple[float, float, float], target_pivot: tuple[float, float, float], degrees: int) -> Matrix:
    return (
        Matrix.Translation(target_pivot)
        @ Matrix.Rotation(math.radians(degrees), 4, "Z")
        @ Matrix.Translation(tuple(-value for value in source_pivot))
    )


def copy_rigid_module(
    sources: list[bpy.types.Object],
    collection: bpy.types.Collection,
    module_id: str,
    source_pivot: tuple[float, float, float],
    target_pivot: tuple[float, float, float],
    degrees: int = 0,
) -> list[bpy.types.Object]:
    transform = pivot_transform(source_pivot, target_pivot, degrees)
    results = []
    for index, source in enumerate(sorted(sources, key=lambda item: item.name)):
        result = copy_object(source, collection, f"{module_id}_{index:02d}_{source.name.split('.')[0]}", transform @ source.matrix_world)
        result["module_id"] = module_id
        result["rigid_rotation_degrees"] = degrees
        result["geometry_modified"] = False
        results.append(result)
    return results


def copy_floor(scene: bpy.types.Scene, collection: bpy.types.Collection) -> None:
    source_scene = bpy.data.scenes[SOURCE_SCENE_FLOOR]
    underlay = next(obj for obj in source_scene.objects if obj.name.startswith("C4A_B_tile-00-00_OpaqueUnderlay"))
    top = next(obj for obj in source_scene.objects if obj.name.startswith("C4A_B_tile-00-00_TopSurface"))
    for y in range(TILE_COUNT):
        for x in range(TILE_COUNT):
            translation = Matrix.Translation((float(x), float(y), 0.0))
            for source, suffix in ((underlay, "Underlay"), (top, "Top")):
                result = copy_object(source, collection, f"Floor_B_{x:02d}_{y:02d}_{suffix}", translation @ source.matrix_world)
                result["module_id"] = "floor-b"
                result["tile_coordinate"] = [x, y]
                result["render_pass"] = "base-surface"
                result["geometry_modified"] = False


def module_members(module_id: str) -> list[bpy.types.Object]:
    source_scene = bpy.data.scenes[SOURCE_SCENE_MODULES]
    if module_id in {"D1", "N1"}:
        return [obj for obj in source_scene.objects if obj.type == "MESH" and obj.get("module_candidate") == module_id]
    return [obj for obj in source_scene.objects if obj.type == "MESH" and obj.name.startswith(f"C4P1_{module_id}_")]


def copy_w1(
    template: bpy.types.Object,
    collection: bpy.types.Collection,
    instance_id: str,
    target_pivot: tuple[float, float, float],
    degrees: int,
    wall_material: bpy.types.Material,
) -> bpy.types.Object:
    local_corners = [vertex.co.copy() for vertex in template.data.vertices]
    local_center = Vector(
        tuple((min(point[axis] for point in local_corners) + max(point[axis] for point in local_corners)) / 2.0 for axis in range(3))
    )
    target_center = Vector((target_pivot[0], target_pivot[1], local_center.z))
    transform = Matrix.Translation(target_center) @ Matrix.Rotation(math.radians(degrees), 4, "Z") @ Matrix.Translation(-local_center)
    result = copy_object(template, collection, instance_id, transform)
    result.data.materials.clear()
    result.data.materials.append(wall_material)
    result["module_id"] = "wall-w1"
    result["geometry_modified"] = False
    result["rigid_rotation_degrees"] = degrees
    result["ordinary_front_wall"] = False
    return result


def copy_k2(
    templates: dict[str, bpy.types.Object],
    collection: bpy.types.Collection,
    wall_material: bpy.types.Material,
    frame_material: bpy.types.Material,
) -> list[bpy.types.Object]:
    transform = pivot_transform((0.5, 0.5, 0.0), (4.0, 4.0, 0.0), 0)
    results = []
    for source in templates.values():
        role = str(source.get("component_role", ""))
        result = copy_object(source, collection, f"K2_{role}", transform @ source.matrix_world)
        result.data.materials.clear()
        result.data.materials.append(frame_material if role == "corner-post" else wall_material)
        result["module_id"] = "inner-corner-k2"
        result["geometry_modified"] = False
        results.append(result)
    return results


def copy_front_w1_segment(collection: bpy.types.Collection, cutaway: bool) -> bpy.types.Object:
    source_scene = bpy.data.scenes[f"C4P1_CUTAWAY_O180_{'F1' if cutaway else 'F0'}"]
    source = source_scene.objects[f"C4P1_CUTAWAY_O180_{'F1' if cutaway else 'F0'}_horizontal"]
    center_z = 0.23 if cutaway else 0.81
    result = copy_object(
        source,
        collection,
        "Front_W1_ordinary_3-tile_segment",
        Matrix.Translation((1.5, 0.0, center_z)),
    )
    result["module_id"] = "wall-w1"
    result["ordinary_front_wall"] = True
    result["visible_height_bu"] = 0.46 if cutaway else 1.62
    result["geometry_modified"] = False
    result["source_is_approved_F1_visual_candidate"] = cutaway
    result["authority_promotion"] = False
    return result


def copy_probe(collection: bpy.types.Collection) -> bpy.types.Object:
    source = bpy.data.scenes[SOURCE_SCENE_FRONT_CUT].objects["C4P1_CUTAWAY_O090_F1_InteriorProbe"]
    result = copy_object(source, collection, "Interior_order_probe")
    result.location = (1.45, 2.15, 0.46)
    result["review_probe_only"] = True
    result["render_pass"] = "interior-object"
    return result


def add_polyline(
    collection: bpy.types.Collection,
    name: str,
    points: list[tuple[float, float, float]],
    material: bpy.types.Material,
    width: float = 0.012,
    cyclic: bool = False,
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 1
    curve.bevel_depth = width
    curve.bevel_resolution = 0
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for item, point in zip(spline.points, points):
        item.co = (*point, 1.0)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    curve.materials.append(material)
    obj["review_overlay_only"] = True
    return obj


def add_marker(
    collection: bpy.types.Collection,
    name: str,
    point: tuple[float, float, float],
    material: bpy.types.Material,
    radius: float = 0.045,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    vertices = []
    faces = []
    segments = 16
    for z in (0.0, 0.035):
        for index in range(segments):
            angle = 2.0 * math.pi * index / segments
            vertices.append((radius * math.cos(angle), radius * math.sin(angle), z))
    for index in range(segments):
        next_index = (index + 1) % segments
        faces.append((index, next_index, segments + next_index, segments + index))
    faces.append(tuple(range(segments - 1, -1, -1)))
    faces.append(tuple(range(segments, segments * 2)))
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = point
    mesh.materials.append(material)
    obj["review_overlay_only"] = True
    return obj


def add_billboard_text(
    scene: bpy.types.Scene,
    collection: bpy.types.Collection,
    name: str,
    body: str,
    point: tuple[float, float, float],
    material: bpy.types.Material,
    size: float = 0.16,
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}_Curve", type="FONT")
    curve.body = body
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = 0.002
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    obj.location = point
    obj.rotation_euler = (scene.camera.location - Vector(point)).to_track_quat("Z", "Y").to_euler()
    curve.materials.append(material)
    obj["review_overlay_only"] = True
    return obj


def add_footprint_overlay(scene: bpy.types.Scene, collection: bpy.types.Collection) -> None:
    cyan = make_emission_material(f"{scene.name}_Footprint_Cyan", (0.02, 0.85, 1.0, 1.0))
    orange = make_emission_material(f"{scene.name}_Module_Orange", (1.0, 0.34, 0.04, 1.0))
    magenta = make_emission_material(f"{scene.name}_Corner_Magenta", (1.0, 0.05, 0.72, 1.0))
    z = 0.035
    for index in range(TILE_COUNT + 1):
        add_polyline(collection, f"Grid_X_{index}", [(index, 0.0, z), (index, 4.0, z)], cyan, 0.009)
        add_polyline(collection, f"Grid_Y_{index}", [(0.0, index, z), (4.0, index, z)], cyan, 0.009)
    for name, corners in {
        "D1_footprint": [(0.0, 3.86, z), (1.0, 3.86, z), (1.0, 4.14, z), (0.0, 4.14, z)],
        "N1_footprint": [(1.0, 3.86, z), (2.0, 3.86, z), (2.0, 4.14, z), (1.0, 4.14, z)],
        "Far_W1_footprint": [(2.0, 3.86, z), (3.0, 3.86, z), (3.0, 4.14, z), (2.0, 4.14, z)],
        "Front_W1_footprint": [(0.0, -0.14, z), (3.0, -0.14, z), (3.0, 0.14, z), (0.0, 0.14, z)],
    }.items():
        add_polyline(collection, name, corners, orange, 0.016, True)
    add_marker(collection, "K2_origin", (4.0, 4.0, z), magenta, 0.08)
    add_billboard_text(scene, collection, "Footprint_label", "64x32 FOOTPRINT GRID", (2.0, 1.65, 1.9), cyan, 0.14)


def add_order_overlay(scene: bpy.types.Scene, collection: bpy.types.Collection) -> None:
    far_material = make_emission_material(f"{scene.name}_Far", (1.0, 0.18, 0.05, 1.0))
    interior_material = make_emission_material(f"{scene.name}_Interior", (1.0, 0.85, 0.05, 1.0))
    front_material = make_emission_material(f"{scene.name}_Front", (0.02, 0.82, 1.0, 1.0))
    origin_material = make_emission_material(f"{scene.name}_Origin", (1.0, 0.05, 0.72, 1.0))
    for index, point in enumerate(((0.5, 4.0, 0.04), (1.5, 4.0, 0.04), (2.5, 4.0, 0.04), (4.0, 3.5, 0.04))):
        add_marker(collection, f"Far_depth_anchor_{index}", point, far_material)
    add_marker(collection, "Interior_origin", (1.45, 2.15, 0.04), interior_material, 0.065)
    for index, point in enumerate(((0.5, 0.0, 0.04), (1.5, 0.0, 0.04), (2.5, 0.0, 0.04))):
        add_marker(collection, f"Front_depth_anchor_{index}", point, front_material)
    add_marker(collection, "Tile_origin_0_0", (0.0, 0.0, 0.04), origin_material, 0.075)
    add_marker(collection, "K2_origin_4_4", (4.0, 4.0, 0.04), origin_material, 0.075)
    add_polyline(collection, "Order_path", [(2.5, 4.0, 1.78), (1.45, 2.15, 1.78), (1.5, 0.0, 1.78)], interior_material, 0.018)
    add_billboard_text(scene, collection, "Far_label", "1 FAR WALL", (2.2, 4.0, 1.96), far_material)
    add_billboard_text(scene, collection, "Interior_label", "2 INTERIOR", (1.45, 2.15, 1.96), interior_material)
    add_billboard_text(scene, collection, "Front_label", "3 FRONT WALL", (1.5, 0.0, 1.96), front_material)


def build_scene(
    name: str,
    cutaway: bool,
    w1_template: bpy.types.Object,
    k2_templates: dict[str, bpy.types.Object],
    overlay: str | None,
) -> bpy.types.Scene:
    scene = configure_scene(name, "facility-combination-design-slice-validation")
    scene.render.resolution_x, scene.render.resolution_y = RENDER_4X
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene["design_anchor_gate"] = "GO"
    scene["production_runtime_gate"] = "NO-GO"
    scene["cutaway_is_design_slice_validation_only"] = True
    scene["ordinary_front_w1_visible_height_bu"] = 0.46 if cutaway else 1.62
    scene["full_height_exception_modules"] = "D1,N1,K2,E1,CAP1"
    scene["render_order"] = "far-wall -> interior-object -> front-wall"
    scene["runtime_registered"] = False
    scene["catalog_registered"] = False

    geometry = bpy.data.collections.new(f"{name}_GEOMETRY")
    scene.collection.children.link(geometry)
    copy_floor(scene, geometry)

    wall_material = find_material("C4P1_r2_concrete_resin")
    frame_material = find_material("C4P1_r2_powder_coated_steel")

    copy_rigid_module(module_members("D1"), geometry, "D1_fixed", (0.5, 2.0, 0.0), (0.5, 4.0, 0.0), 0)
    copy_rigid_module(module_members("N1"), geometry, "N1_fixed", (2.0, 2.0, 0.0), (1.5, 4.0, 0.0), 0)
    copy_w1(w1_template, geometry, "Far_W1_x2", (2.5, 4.0, 0.0), 0, wall_material)
    copy_k2(k2_templates, geometry, wall_material, frame_material)

    for index, y in enumerate((0.5, 1.5, 2.5)):
        copy_w1(w1_template, geometry, f"Right_W1_y{index}", (4.0, y, 0.0), 90, wall_material)

    copy_front_w1_segment(geometry, cutaway)
    copy_rigid_module(module_members("E1"), geometry, "E1_external_corner", (0.5, 0.5, 0.0), (0.5, 0.0, 0.0), 0)
    copy_rigid_module(module_members("CAP1"), geometry, "CAP1_endcap", (2.0, 0.5, 0.0), (3.5, 0.0, 0.0), 0)
    copy_probe(geometry)

    add_camera(scene, target=CAMERA_TARGET)
    add_shadowless_rig(scene, target=(2.0, 2.0, 0.6))

    if overlay:
        overlay_collection = bpy.data.collections.new(f"{name}_OVERLAY")
        scene.collection.children.link(overlay_collection)
        if overlay == "footprint":
            add_footprint_overlay(scene, overlay_collection)
        elif overlay == "order":
            add_order_overlay(scene, overlay_collection)
        else:
            raise RuntimeError(f"Unknown overlay: {overlay}")
    return scene


def render_scene_outputs(scene: bpy.types.Scene, stem: str) -> dict[str, object]:
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    path_4x = RENDER_DIR / f"{stem}_4x.png"
    path_1x = RENDER_DIR / f"{stem}_actual-1x.png"
    bpy.context.window.scene = scene
    scene.render.filepath = str(path_4x)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(path_4x)
    downsample_rgba(path_4x, path_1x, 4)
    return {
        "four_x": {"path": str(path_4x), "pixels": list(RENDER_4X), "sha256": sha256(path_4x)},
        "actual_one_x": {"path": str(path_1x), "pixels": list(RENDER_1X), "sha256": sha256(path_1x)},
    }


def image_diff_metrics(first_path: Path, second_path: Path) -> dict[str, object]:
    first = bpy.data.images.load(str(first_path), check_existing=False)
    second = bpy.data.images.load(str(second_path), check_existing=False)
    if tuple(first.size) != tuple(second.size):
        raise RuntimeError(f"Image size mismatch: {first_path} {second_path}")
    width, height = first.size
    first_pixels = array("f", [0.0]) * (width * height * 4)
    second_pixels = array("f", [0.0]) * (width * height * 4)
    first.pixels.foreach_get(first_pixels)
    second.pixels.foreach_get(second_pixels)
    changed = 0
    squared_sum = 0.0
    min_x, min_y, max_x, max_y = width, height, -1, -1
    for y in range(height):
        for x in range(width):
            offset = (y * width + x) * 4
            delta = max(abs(first_pixels[offset + channel] - second_pixels[offset + channel]) for channel in range(4))
            squared_sum += delta * delta
            if delta > 0.01:
                changed += 1
                min_x, min_y = min(min_x, x), min(min_y, y)
                max_x, max_y = max(max_x, x), max(max_y, y)
    bpy.data.images.remove(first)
    bpy.data.images.remove(second)
    return {
        "pixels": [width, height],
        "changed_pixels_threshold_0_01": changed,
        "changed_fraction": round(changed / (width * height), 6),
        "max_channel_rms": round(math.sqrt(squared_sum / (width * height)), 6),
        "changed_bbox_bottom_left": None if changed == 0 else [min_x, min_y, max_x, max_y],
    }


def main() -> None:
    if Path(bpy.data.filepath).resolve() != P1_BLEND.resolve():
        raise RuntimeError(f"Open immutable C4-P1 blend first: {P1_BLEND}")
    source_hashes_before = {str(path): sha256(path) for path in (P1_BLEND, W1_BLEND, K2_BLEND, *AUTHORITY_FILES.values())}

    w1_name = "C4B_W1_O000_M00_WallBody"
    k2_names = [
        "c4c-k2-o000-m00_00_corner-arm-horizontal",
        "c4c-k2-o000-m00_01_corner-arm-vertical",
        "c4c-k2-o000-m00_02_corner-post",
    ]
    w1_template = load_source_objects(W1_BLEND, [w1_name])[w1_name]
    k2_templates = load_source_objects(K2_BLEND, k2_names)

    scenes = {
        "full_wall": build_scene("B_R1_FULL_WALL", False, w1_template, k2_templates, None),
        "cutaway": build_scene("B_R1_CUTAWAY", True, w1_template, k2_templates, None),
        "footprint_overlay": build_scene("B_R1_FOOTPRINT_OVERLAY", True, w1_template, k2_templates, "footprint"),
        "origin_depth_order_overlay": build_scene("B_R1_ORIGIN_DEPTH_ORDER_OVERLAY", True, w1_template, k2_templates, "order"),
    }

    for scene in list(bpy.data.scenes):
        if scene not in scenes.values():
            bpy.data.scenes.remove(scene)
    bpy.context.window.scene = scenes["cutaway"]
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND))

    renders = {
        "full_wall": render_scene_outputs(scenes["full_wall"], f"{REVISION}_full-wall"),
        "cutaway": render_scene_outputs(scenes["cutaway"], f"{REVISION}_cutaway"),
        "footprint_overlay": render_scene_outputs(scenes["footprint_overlay"], f"{REVISION}_footprint-overlay"),
        "origin_depth_order_overlay": render_scene_outputs(
            scenes["origin_depth_order_overlay"], f"{REVISION}_origin-depth-order-overlay"
        ),
    }

    source_hashes_after = {str(path): sha256(path) for path in (P1_BLEND, W1_BLEND, K2_BLEND, *AUTHORITY_FILES.values())}
    if source_hashes_before != source_hashes_after:
        raise RuntimeError("Immutable source/authority hash changed during build")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    layout = {
        "revision": REVISION,
        "status": "R1-design-slice-visual-gate-candidate",
        "tile_basis_1x": [64, 32],
        "tile_grid": [4, 4],
        "camera": {
            "projection": "orthographic-isometric-2to1",
            "orthographic_scale": float(scenes["cutaway"].camera.data.ortho_scale),
            "target": list(CAMERA_TARGET),
            "render_1x": list(RENDER_1X),
            "render_4x": list(RENDER_4X),
        },
        "instances": [
            {"id": "far-door-D1", "module": "D1", "pivot": [0.5, 4.0], "height_bu": 1.62, "fixed_visual_module": True},
            {"id": "far-window-N1", "module": "N1", "pivot": [1.5, 4.0], "height_bu": 1.62},
            {"id": "far-wall-W1", "module": "W1", "pivot": [2.5, 4.0], "height_bu": 1.62},
            {"id": "far-inner-corner-K2", "module": "K2", "pivot": [4.0, 4.0], "height_bu": 1.62},
            {"id": "right-wall-W1-0..2", "module": "W1", "pivots": [[4.0, 0.5], [4.0, 1.5], [4.0, 2.5]], "height_bu": 1.62},
            {"id": "front-ordinary-W1-0..2", "module": "W1", "pivots": [[0.5, 0.0], [1.5, 0.0], [2.5, 0.0]], "full_height_bu": 1.62, "cutaway_height_bu": 0.46},
            {"id": "front-external-corner-E1", "module": "E1", "pivot": [0.5, 0.0], "height_bu": 1.62},
            {"id": "front-endcap-CAP1", "module": "CAP1", "pivot": [3.5, 0.0], "height_bu": 1.62},
            {"id": "interior-order-probe", "module": "review-probe", "pivot": [1.45, 2.15], "review_only": True},
        ],
        "render_order": ["far-wall", "interior-object", "front-wall"],
        "cutaway_policy": {
            "ordinary_front_W1_only": 0.46,
            "full_height_modules": ["D1", "N1", "K2", "E1", "CAP1"],
            "design_slice_validation_only": True,
            "canonical_production_pixel_or_runtime_contract_created": False,
        },
        "excluded": ["T-junction", "cross-junction", "door-state", "runtime-registration", "catalog-registration"],
    }
    (DATA_DIR / f"{REVISION}.layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=2), encoding="utf-8")

    r0_render_dir = HERE / "renders"
    r0_prefix = "facility-combination_c4-design-slice_R0"
    full_cut_diff = image_diff_metrics(
        Path(renders["full_wall"]["actual_one_x"]["path"]),
        Path(renders["cutaway"]["actual_one_x"]["path"]),
    )
    r0_to_r1 = {}
    for kind, r0_suffix in (("full_wall", "full-wall"), ("cutaway", "cutaway")):
        r0_path = r0_render_dir / f"{r0_prefix}_{r0_suffix}_actual-1x.png"
        if r0_path.exists():
            r0_to_r1[kind] = image_diff_metrics(r0_path, Path(renders[kind]["actual_one_x"]["path"]))

    manifest = {
        "revision": REVISION,
        "blender": {"path": str(OUTPUT_BLEND), "sha256": sha256(OUTPUT_BLEND)},
        "sources_and_authorities_unchanged": True,
        "source_hashes": source_hashes_after,
        "renders": renders,
        "actual_1x_full_vs_cutaway_diff": full_cut_diff,
        "r0_to_r1_diff": r0_to_r1,
        "r0_to_r1_change": "layout-and-framing-only: ordinary front W1 moved from near vertical edge to near horizontal edge; E1/CAP1 rigidly repositioned to its ends; W1/K2/D1/N1/E1/CAP1 geometry and materials unchanged",
    }
    (DATA_DIR / f"{REVISION}.manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"status": "built", "blend": str(OUTPUT_BLEND), "renders": 8, "sources_unchanged": True}))


if __name__ == "__main__":
    main()
