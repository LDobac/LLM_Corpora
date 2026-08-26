"""Build, validate, save, and render the stage-2 research-seat desk greybox."""

from __future__ import annotations

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


SCRIPT_DIR = Path(__file__).resolve().parent
REVIEW_DIR = SCRIPT_DIR.parents[2] / "review" / "3d" / "research-seat-pilot"
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_geometry import CONFIG, validate_geometry, write_validation_report


BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_0deg-greybox_r02.blend"
CLEAN_RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_0deg-greybox_r02.png"
REVIEW_RENDER_PATH = REVIEW_DIR / "research-seat-pilot_0deg-greybox-footprint-review_r02.png"
VALIDATION_PATH = SCRIPT_DIR / "research-seat-pilot_0deg-greybox_r02.validation.json"


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def make_collection(name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    return collection


def move_to_collection(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for existing in list(obj.users_collection):
        existing.objects.unlink(obj)
    collection.objects.link(obj)


def make_material(name: str, color: tuple[float, float, float, float], metallic: float = 0.0) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.diffuse_color = color
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = color
    principled.inputs["Roughness"].default_value = 0.78
    principled.inputs["Metallic"].default_value = metallic
    return material


def apply_bevel(obj: bpy.types.Object, width: float, segments: int = 3) -> None:
    modifier = obj.modifiers.new(name="Greybox edge radius", type="BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.select_set(False)


def add_box(
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    bevel: float = 0.0,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0:
        apply_bevel(obj, bevel)
    return obj


def add_extruded_polygon(
    name: str,
    polygon: list[list[float]],
    bottom_z: float,
    top_z: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    bevel: float,
) -> bpy.types.Object:
    count = len(polygon)
    vertices = [(x, y, bottom_z) for x, y in polygon] + [(x, y, top_z) for x, y in polygon]
    faces: list[tuple[int, ...]] = []
    faces.append(tuple(reversed(range(count))))
    faces.append(tuple(range(count, count * 2)))
    for index in range(count):
        next_index = (index + 1) % count
        faces.append((index, next_index, count + next_index, count + index))

    mesh = bpy.data.meshes.new(f"{name}_mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    apply_bevel(obj, bevel, segments=4)
    return obj


def add_support(
    support: dict,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
) -> list[bpy.types.Object]:
    profile = CONFIG["support_profile"]
    tabletop_bottom = CONFIG["tabletop"]["top_z"] - CONFIG["tabletop"]["thickness"]
    x, y = support["contact"]
    along_x = support["foot_axis"] == [1, 0]
    foot_size = (
        support["foot_length"] if along_x else support["foot_width"],
        support["foot_width"] if along_x else support["foot_length"],
        profile["foot_height"],
    )
    mount_size = (
        profile["mount_length"] if along_x else profile["mount_width"],
        profile["mount_width"] if along_x else profile["mount_length"],
        profile["mount_height"],
    )
    column_bottom = profile["foot_height"]
    column_top = tabletop_bottom - profile["mount_height"]
    column_height = column_top - column_bottom
    objects = [
        add_box(
            f"{support['id']}_T_Foot",
            (x, y, profile["foot_height"] / 2.0),
            foot_size,
            material,
            collection,
            profile["edge_bevel"],
        ),
        add_box(
            f"{support['id']}_T_Column",
            (x, y, column_bottom + column_height / 2.0),
            (profile["column_width"], profile["column_width"], column_height),
            material,
            collection,
            profile["edge_bevel"],
        ),
        add_box(
            f"{support['id']}_T_Mount",
            (x, y, tabletop_bottom - profile["mount_height"] / 2.0),
            mount_size,
            material,
            collection,
            profile["edge_bevel"],
        ),
    ]
    for obj in objects:
        obj["component_id"] = support["id"]
        obj["support_role"] = support["role"]
        obj["contact_xy"] = support["contact"]
        obj["foot_axis"] = support["foot_axis"]
    return objects


def add_drawer(material: bpy.types.Material, collection: bpy.types.Collection) -> bpy.types.Object:
    drawer = CONFIG["drawer"]
    min_x, min_y, max_x, max_y = drawer["bounds"]
    bottom_z = drawer["bottom_z"]
    top_z = drawer["top_z"]
    obj = add_box(
        "D1_Independent_Drawer",
        ((min_x + max_x) / 2.0, (min_y + max_y) / 2.0, (bottom_z + top_z) / 2.0),
        (max_x - min_x, max_y - min_y, top_z - bottom_z),
        material,
        collection,
        drawer["edge_bevel"],
    )
    obj["component_id"] = drawer["id"]
    obj["role"] = drawer["role"]
    obj["independent_from_tabletop"] = True
    obj["footprint_bounds"] = drawer["bounds"]
    return obj


def add_guide_box(
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    return add_box(name, center, size, material, collection, bevel=0.003)


def add_footprint_guides(
    guide_material: bpy.types.Material,
    support_material: bpy.types.Material,
    drawer_material: bpy.types.Material,
    collection: bpy.types.Collection,
) -> None:
    z = 0.006
    width = 0.014
    height = 0.012
    for y in (0.0, 1.0):
        add_guide_box(f"Guide_X_{y}", (1.0, y, z), (2.0, width, height), guide_material, collection)
    for x in (0.0, 1.0, 2.0):
        add_guide_box(f"Guide_Y_{x}", (x, 0.5, z), (width, 1.0, height), guide_material, collection)

    for support in CONFIG["supports"]:
        x, y = support["contact"]
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.035, depth=0.018, location=(x, y, 0.016))
        marker = bpy.context.object
        marker.name = f"Guide_{support['id']}_Contact"
        move_to_collection(marker, collection)
        marker.data.materials.append(support_material)

    min_x, min_y, max_x, max_y = CONFIG["drawer"]["bounds"]
    drawer_width = 0.01
    for x in (min_x, max_x):
        add_guide_box(
            f"Guide_Drawer_Y_{x}",
            (x, (min_y + max_y) / 2.0, 0.017),
            (drawer_width, max_y - min_y, 0.02),
            drawer_material,
            collection,
        )
    for y in (min_y, max_y):
        add_guide_box(
            f"Guide_Drawer_X_{y}",
            ((min_x + max_x) / 2.0, y, 0.017),
            (max_x - min_x, drawer_width, 0.02),
            drawer_material,
            collection,
        )


def add_camera() -> bpy.types.Object:
    camera_data = bpy.data.cameras.new("ResearchSeat_Orthographic_2to1")
    camera = bpy.data.objects.new("Camera", camera_data)
    bpy.context.scene.collection.objects.link(camera)
    target = Vector((1.0, 0.5, 0.60))
    position_direction = Vector(CONFIG["camera"]["camera_position_direction"]).normalized()
    camera.location = target + position_direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = CONFIG["camera"]["orthographic_scale"]
    camera_data.lens = 50
    bpy.context.scene.camera = camera
    camera["column_vector_pixels_1x"] = CONFIG["camera"]["column_vector_pixels_1x"]
    camera["row_vector_pixels_1x"] = CONFIG["camera"]["row_vector_pixels_1x"]
    return camera


def add_area_light(
    name: str,
    location: tuple[float, float, float],
    energy: float,
    size: float,
) -> bpy.types.Object:
    light_data = bpy.data.lights.new(name=name, type="AREA")
    light_data.energy = energy
    light_data.shape = "DISK"
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    target = Vector((1.0, 0.5, 0.5))
    light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
    return light


def configure_scene() -> None:
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = CONFIG["camera"]["render_pixels_work"][0]
    scene.render.resolution_y = CONFIG["camera"]["render_pixels_work"][1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_percentage = 100
    scene.world.color = (0.04, 0.05, 0.07)
    scene["asset_id"] = CONFIG["asset_id"]
    scene["orientation_degrees"] = 0
    scene["logical_footprint"] = CONFIG["footprint"]
    scene["rotation_pivot"] = CONFIG["rotation_pivot"]
    scene["baked_shadow"] = False


def render_to(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main() -> None:
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    report = validate_geometry(CONFIG)
    if report["status"] != "pass":
        raise RuntimeError(f"Geometry validation failed: {report}")

    clear_scene()
    configure_scene()
    model_collection = make_collection("MODEL_0DEG_GREYBOX")
    guide_collection = make_collection("GUIDES_2X1_VALIDATION")

    tabletop_material = make_material("Greybox_Tabletop", (0.62, 0.64, 0.67, 1.0))
    support_material = make_material("Greybox_Support", (0.24, 0.27, 0.31, 1.0))
    drawer_material = make_material("Greybox_Drawer", (0.48, 0.51, 0.55, 1.0))
    grid_material = make_material("Guide_2x1_Cyan", (0.02, 0.55, 0.82, 1.0))
    contact_material = make_material("Guide_Support_Orange", (1.0, 0.30, 0.04, 1.0))
    drawer_guide_material = make_material("Guide_Drawer_Yellow", (1.0, 0.68, 0.03, 1.0))

    tabletop = CONFIG["tabletop"]
    tabletop_obj = add_extruded_polygon(
        "Tabletop_L_Short_Return_Convex_Front",
        tabletop["polygon"],
        tabletop["top_z"] - tabletop["thickness"],
        tabletop["top_z"],
        tabletop_material,
        model_collection,
        tabletop["edge_bevel"],
    )
    tabletop_obj["component_id"] = "tabletop"
    tabletop_obj["planar_polygon"] = [value for point in tabletop["polygon"] for value in point]
    tabletop_obj["short_return_front"] = "slightly-convex"

    for support in CONFIG["supports"]:
        add_support(support, support_material, model_collection)
    add_drawer(drawer_material, model_collection)
    add_footprint_guides(grid_material, contact_material, drawer_guide_material, guide_collection)

    add_camera()
    add_area_light("Key_Area", (-3.5, -4.0, 7.0), 850.0, 4.0)
    add_area_light("Fill_Area", (5.0, -1.0, 4.0), 450.0, 3.0)
    add_area_light("Rim_Area", (2.0, 5.0, 5.0), 600.0, 3.0)

    guide_collection.hide_render = True
    render_to(CLEAN_RENDER_PATH)
    guide_collection.hide_render = False
    render_to(REVIEW_RENDER_PATH)

    write_validation_report(VALIDATION_PATH)
    bpy.context.scene.render.filepath = str(CLEAN_RENDER_PATH)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"PILOT_BLEND={BLEND_PATH}")
    print(f"PILOT_CLEAN_RENDER={CLEAN_RENDER_PATH}")
    print(f"PILOT_REVIEW_RENDER={REVIEW_RENDER_PATH}")
    print(f"PILOT_VALIDATION={VALIDATION_PATH}")


if __name__ == "__main__":
    main()
