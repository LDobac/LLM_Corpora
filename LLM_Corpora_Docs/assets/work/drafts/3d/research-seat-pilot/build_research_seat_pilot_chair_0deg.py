"""Build and render the gate-4A 0-degree chair greybox with the approved desk."""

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

from build_research_seat_pilot_0deg import add_box, apply_bevel, make_material, move_to_collection
from research_seat_pilot_chair import CHAIR_CONFIG, validate_chair_design


SOURCE_BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_0deg-greybox_r02.blend"
BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
CHAIR_RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_chair_0deg-greybox_r02t01.png"
COMBINED_RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.png"
REVIEW_RENDER_PATH = REVIEW_DIR / "research-seat-pilot_chair-desk_0deg-greybox-review_r02t01.png"


def make_parented_box(
    name: str,
    world_center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    bevel: float,
) -> bpy.types.Object:
    base_x, base_y = CHAIR_CONFIG["base_center"]
    obj = add_box(
        name,
        (world_center[0] - base_x, world_center[1] - base_y, world_center[2]),
        size,
        material,
        collection,
        bevel,
    )
    obj.parent = root
    return obj


def make_parented_cylinder(
    name: str,
    world_center: tuple[float, float, float],
    radius: float,
    depth: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    bevel: float,
    axis: Vector | None = None,
) -> bpy.types.Object:
    base_x, base_y = CHAIR_CONFIG["base_center"]
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32,
        radius=radius,
        depth=depth,
        location=(world_center[0] - base_x, world_center[1] - base_y, world_center[2]),
    )
    obj = bpy.context.object
    obj.name = name
    if axis is not None:
        obj.rotation_euler = Vector((0.0, 0.0, 1.0)).rotation_difference(axis.normalized()).to_euler()
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0.0:
        apply_bevel(obj, bevel, segments=3)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.parent = root
    return obj


def tag(obj: bpy.types.Object, component_role: str, component_id: str) -> bpy.types.Object:
    obj["component_role"] = component_role
    obj["component_id"] = component_id
    obj["gate"] = "4A"
    return obj


def build_chair(collection: bpy.types.Collection) -> bpy.types.Object:
    config = CHAIR_CONFIG
    base_x, base_y = config["base_center"]
    bevel = config["assembly"]["common_edge_bevel"]
    materials = config["materials"]
    shell_material = make_material("Chair_Greybox_WhiteShell", tuple(materials["outer_shell_rgba"]))
    inset_material = make_material("Chair_Greybox_SteelBlueInset", tuple(materials["steel_blue_inset_rgba"]))
    base_material = make_material("Chair_Greybox_GraphiteBase", tuple(materials["graphite_base_rgba"]))
    for material in (shell_material, inset_material, base_material):
        material["gate"] = "4A"
        material["identifier_color_only"] = True
        material["production_material"] = False

    root = bpy.data.objects.new(config["assembly"]["root_name"], None)
    collection.objects.link(root)
    root.location = (base_x, base_y, 0.0)
    root["asset_id"] = config["asset_id"]
    root["orientation_degrees"] = 0
    root["facing_grid_direction"] = config["facing_grid_direction"]
    root["single_connected_assembly"] = True
    root["source_2d_usage"] = "identity-reference-only"

    seat = config["seat"]
    tag(
        make_parented_box(
            "Chair_Seat_OuterShell",
            tuple(seat["center"]),
            tuple(seat["outer_size"]),
            shell_material,
            collection,
            root,
            seat["front_rounding"],
        ),
        "seat",
        "Chair_Seat",
    )
    tag(
        make_parented_box(
            "Chair_Seat_SteelBlueInset",
            (seat["center"][0], seat["center"][1] + 0.012, seat["inset_center_z"]),
            tuple(seat["inset_size"]),
            inset_material,
            collection,
            root,
            0.035,
        ),
        "seat",
        "Chair_Seat",
    )

    backrest = config["backrest"]
    tag(
        make_parented_box(
            "Chair_Backrest_OuterShell",
            tuple(backrest["center"]),
            tuple(backrest["outer_size"]),
            shell_material,
            collection,
            root,
            backrest["edge_bevel"],
        ),
        "backrest",
        "Chair_Backrest",
    )
    tag(
        make_parented_box(
            "Chair_Backrest_SteelBlueInset",
            tuple(backrest["inset_center"]),
            tuple(backrest["inset_size"]),
            inset_material,
            collection,
            root,
            0.04,
        ),
        "backrest",
        "Chair_Backrest",
    )

    arms = config["armrests"]
    for side, x in zip(("Left", "Right"), arms["centers_x"]):
        component_id = f"Chair_Armrest_{side}"
        tag(
            make_parented_box(
                f"{component_id}_Post",
                (x, arms["post_center_y"], arms["post_center_z"]),
                tuple(arms["post_size"]),
                shell_material,
                collection,
                root,
                bevel,
            ),
            "armrest",
            component_id,
        )
        tag(
            make_parented_box(
                f"{component_id}_Pad",
                (x, arms["pad_center_y"], arms["pad_center_z"]),
                tuple(arms["pad_size"]),
                shell_material,
                collection,
                root,
                0.035,
            ),
            "armrest",
            component_id,
        )

    base = config["base"]
    column_height = base["column_top_z"] - base["column_bottom_z"]
    tag(
        make_parented_cylinder(
            "Chair_CenterColumn",
            (base_x, base_y, base["column_bottom_z"] + column_height / 2.0),
            base["column_radius"],
            column_height,
            base_material,
            collection,
            root,
            0.015,
        ),
        "center_column",
        "Chair_CenterColumn",
    )
    tag(
        make_parented_cylinder(
            "Chair_BaseHub",
            (base_x, base_y, base["hub_center_z"]),
            base["hub_radius"],
            base["hub_height"],
            base_material,
            collection,
            root,
            0.018,
        ),
        "center_column",
        "Chair_CenterColumn",
    )

    for index in range(base["spoke_count"]):
        angle_degrees = base["spoke_angle_offset_degrees"] + index * 360.0 / base["spoke_count"]
        angle = math.radians(angle_degrees)
        radial_center = (base["spoke_inner_radius"] + base["spoke_outer_radius"]) / 2.0
        spoke_length = base["spoke_outer_radius"] - base["spoke_inner_radius"]
        spoke_center = (
            base_x + radial_center * math.cos(angle),
            base_y + radial_center * math.sin(angle),
            base["spoke_center_z"],
        )
        spoke_id = f"Chair_Spoke_{index + 1}"
        spoke = make_parented_box(
            spoke_id,
            spoke_center,
            (spoke_length, base["spoke_width"], base["spoke_height"]),
            base_material,
            collection,
            root,
            0.025,
        )
        spoke.rotation_euler.z = angle
        tag(spoke, "spoke", spoke_id)

        caster_x = base_x + base["caster_center_radius"] * math.cos(angle)
        caster_y = base_y + base["caster_center_radius"] * math.sin(angle)
        caster_id = f"Chair_Caster_{index + 1}"
        fork_height = base["caster_fork_top_z"] - base["caster_wheel_center_z"]
        tag(
            make_parented_cylinder(
                f"{caster_id}_Fork",
                (caster_x, caster_y, base["caster_wheel_center_z"] + fork_height / 2.0),
                0.024,
                fork_height,
                base_material,
                collection,
                root,
                0.009,
            ),
            "caster",
            caster_id,
        )
        tangent = Vector((-math.sin(angle), math.cos(angle), 0.0))
        wheel = make_parented_cylinder(
            f"{caster_id}_Wheel",
            (caster_x, caster_y, base["caster_wheel_center_z"]),
            base["caster_wheel_radius"],
            base["caster_wheel_width"],
            base_material,
            collection,
            root,
            0.008,
            axis=tangent,
        )
        wheel["floor_contact_part"] = True
        tag(wheel, "caster", caster_id)
        bpy.context.view_layer.update()
        actual_minimum_z = min((wheel.matrix_world @ vertex.co).z for vertex in wheel.data.vertices)
        wheel.location.z -= actual_minimum_z

    return root


def render_to(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main() -> None:
    report = validate_chair_design(CHAIR_CONFIG)
    if report["status"] != "pass":
        raise RuntimeError(f"Chair design validation failed: {report}")
    if not SOURCE_BLEND_PATH.exists():
        raise FileNotFoundError(SOURCE_BLEND_PATH)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND_PATH))
    scene = bpy.context.scene
    if "CHAIR_0DEG_GREYBOX" in bpy.data.collections:
        raise RuntimeError("Source desk unexpectedly already contains a 4A chair collection")
    chair_collection = bpy.data.collections.new("CHAIR_0DEG_GREYBOX")
    scene.collection.children.link(chair_collection)
    build_chair(chair_collection)

    scene["review_gate"] = "4A"
    scene["chair_asset_id"] = CHAIR_CONFIG["asset_id"]
    scene["chair_base_center"] = CHAIR_CONFIG["base_center"]
    scene["chair_facing_grid_direction"] = CHAIR_CONFIG["facing_grid_direction"]
    scene["contains_mannequin"] = False
    scene["production_materials_applied"] = False
    scene["canonical_runtime_asset"] = False

    desk_collection = bpy.data.collections["MODEL_0DEG_GREYBOX"]
    guide_collection = bpy.data.collections["GUIDES_2X1_VALIDATION"]
    desk_collection.hide_render = True
    guide_collection.hide_render = True
    render_to(CHAIR_RENDER_PATH)

    desk_collection.hide_render = False
    render_to(COMBINED_RENDER_PATH)

    guide_collection.hide_render = False
    render_to(REVIEW_RENDER_PATH)
    guide_collection.hide_render = True

    scene.render.filepath = str(COMBINED_RENDER_PATH)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"CHAIR_4A_BLEND={BLEND_PATH}")
    print(f"CHAIR_4A_ISOLATED_RENDER={CHAIR_RENDER_PATH}")
    print(f"CHAIR_4A_COMBINED_RENDER={COMBINED_RENDER_PATH}")
    print(f"CHAIR_4A_REVIEW_RENDER={REVIEW_RENDER_PATH}")


if __name__ == "__main__":
    main()
