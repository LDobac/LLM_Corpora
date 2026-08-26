"""Build gate-4C 0-degree seated-contact mannequin on the approved desk-chair pair."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_research_seat_pilot_0deg import add_box, apply_bevel, make_material, move_to_collection
from research_seat_pilot_mannequin import MANNEQUIN_CONFIG, validate_mannequin_contact


SOURCE_BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
BLEND_PATH = SCRIPT_DIR / "research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend"
RENDER_PATH = SCRIPT_DIR / "research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.png"


def local_point(world_point: list[float]) -> Vector:
    base_x, base_y = MANNEQUIN_CONFIG["root_center"]
    return Vector((world_point[0] - base_x, world_point[1] - base_y, world_point[2]))


def tag(
    obj: bpy.types.Object,
    role: str,
    component_id: str,
    side: str = "center",
    start_joint: str | None = None,
    end_joint: str | None = None,
) -> bpy.types.Object:
    obj["component_role"] = role
    obj["component_id"] = component_id
    obj["side"] = side
    obj["gate"] = "4C"
    obj["pose_id"] = MANNEQUIN_CONFIG["pose"]["id"]
    if start_joint:
        obj["start_joint"] = start_joint
    if end_joint:
        obj["end_joint"] = end_joint
    return obj


def parent_object(obj: bpy.types.Object, root: bpy.types.Object) -> bpy.types.Object:
    obj.parent = root
    return obj


def add_parented_box(
    name: str,
    world_center: list[float],
    size: list[float],
    bevel: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    root: bpy.types.Object,
) -> bpy.types.Object:
    obj = add_box(name, tuple(local_point(world_center)), tuple(size), material, collection, bevel)
    return parent_object(obj, root)


def add_parented_ellipsoid(
    name: str,
    world_center: list[float],
    size: list[float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    root: bpy.types.Object,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=32,
        ring_count=16,
        location=local_point(world_center),
    )
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0] / 2.0, size[1] / 2.0, size[2] / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return parent_object(obj, root)


def add_parented_segment(
    name: str,
    start_world: list[float],
    end_world: list[float],
    radius: float,
    bevel: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    root: bpy.types.Object,
) -> bpy.types.Object:
    start = local_point(start_world)
    end = local_point(end_world)
    axis = end - start
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32,
        radius=radius,
        depth=axis.length,
        location=(start + end) / 2.0,
    )
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = Vector((0.0, 0.0, 1.0)).rotation_difference(axis.normalized()).to_euler()
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    if bevel > 0.0:
        apply_bevel(obj, bevel, segments=3)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return parent_object(obj, root)


def build_mannequin(collection: bpy.types.Collection) -> bpy.types.Object:
    config = MANNEQUIN_CONFIG
    material = make_material(
        "Mannequin_Contact_NeutralGrey",
        tuple(config["materials"]["neutral_grey_rgba"]),
    )
    material["gate"] = "4C"
    material["production_material"] = False
    material["purpose"] = config["materials"]["purpose"]

    root = bpy.data.objects.new("Mannequin_0deg_SeatedContact_Root", None)
    collection.objects.link(root)
    root.location = (*config["root_center"], 0.0)
    root["asset_id"] = config["asset_id"]
    root["orientation_degrees"] = 0
    root["facing_grid_direction"] = config["facing_grid_direction"]
    root["pose_id"] = config["pose"]["id"]
    root["source_pose_count"] = config["pose"]["source_pose_count"]
    root["joint_positions_json"] = json.dumps(config["joints"], sort_keys=True)
    root["standing_height_world"] = config["scale_reference"]["standing_height_world"]
    root["standing_projection_pixels_1x"] = 80.0
    root["direction_specific_repose"] = False
    root["direction_specific_mesh_edit"] = False
    root["production_character"] = False

    tag(
        add_parented_ellipsoid(
            "Mannequin_Head",
            config["head"]["center"],
            config["head"]["size"],
            material,
            collection,
            root,
        ),
        "head",
        "Mannequin_Head",
    )
    tag(
        add_parented_box(
            "Mannequin_Torso",
            config["torso"]["center"],
            config["torso"]["size"],
            config["torso"]["edge_bevel"],
            material,
            collection,
            root,
        ),
        "torso",
        "Mannequin_Torso",
    )
    tag(
        add_parented_box(
            "Mannequin_Pelvis",
            config["pelvis"]["center"],
            config["pelvis"]["size"],
            config["pelvis"]["edge_bevel"],
            material,
            collection,
            root,
        ),
        "pelvis",
        "Mannequin_Pelvis",
    )

    limbs = config["limbs"]
    joints = config["joints"]
    limb_specs = (
        ("upper_arm", "shoulder", "elbow", limbs["upper_arm_radius"]),
        ("lower_arm", "elbow", "wrist", limbs["lower_arm_radius"]),
        ("thigh", "hip", "knee", limbs["thigh_radius"]),
        ("shin", "knee", "ankle", limbs["shin_radius"]),
    )
    for side in ("left", "right"):
        title_side = side.capitalize()
        for role, start_name, end_name, radius in limb_specs:
            start_key = f"{side}_{start_name}"
            end_key = f"{side}_{end_name}"
            component_id = f"Mannequin_{role.title().replace('_', '')}_{title_side}"
            tag(
                add_parented_segment(
                    component_id,
                    joints[start_key],
                    joints[end_key],
                    radius,
                    limbs["joint_bevel"],
                    material,
                    collection,
                    root,
                ),
                role,
                component_id,
                side,
                start_key,
                end_key,
            )

        hand_id = f"Mannequin_Hand_{title_side}"
        tag(
            add_parented_ellipsoid(
                hand_id,
                joints[f"{side}_hand"],
                config["hands"]["size"],
                material,
                collection,
                root,
            ),
            "hand",
            hand_id,
            side,
            f"{side}_wrist",
            f"{side}_hand",
        )
        foot_id = f"Mannequin_Foot_{title_side}"
        tag(
            add_parented_box(
                foot_id,
                joints[f"{side}_foot"],
                config["feet"]["size"],
                config["feet"]["edge_bevel"],
                material,
                collection,
                root,
            ),
            "foot",
            foot_id,
            side,
            f"{side}_ankle",
            f"{side}_foot",
        )

    return root


def main() -> None:
    report = validate_mannequin_contact(MANNEQUIN_CONFIG)
    if report["status"] != "pass":
        raise RuntimeError(f"Analytic gate-4C validation failed: {report}")
    if not SOURCE_BLEND_PATH.exists():
        raise FileNotFoundError(SOURCE_BLEND_PATH)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND_PATH))
    scene = bpy.context.scene
    if "MANNEQUIN_SEATED_CONTACT_0DEG" in bpy.data.collections:
        raise RuntimeError("Approved furniture source unexpectedly contains a 4C mannequin")
    collection = bpy.data.collections.new("MANNEQUIN_SEATED_CONTACT_0DEG")
    scene.collection.children.link(collection)
    build_mannequin(collection)
    bpy.context.view_layer.update()

    scene["review_gate"] = "4C"
    scene["mannequin_asset_id"] = MANNEQUIN_CONFIG["asset_id"]
    scene["mannequin_pose_id"] = MANNEQUIN_CONFIG["pose"]["id"]
    scene["mannequin_orientation_degrees"] = 0
    scene["contains_mannequin"] = True
    scene["production_character"] = False
    scene["production_materials_applied"] = False
    scene["sit_idle_approved"] = False
    scene["work_approved"] = False
    scene["canonical_runtime_asset"] = False

    bpy.data.collections["GUIDES_2X1_VALIDATION"].hide_render = True
    scene.render.filepath = str(RENDER_PATH)
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"MANNEQUIN_4C_0DEG_BLEND={BLEND_PATH}")
    print(f"MANNEQUIN_4C_0DEG_RENDER={RENDER_PATH}")


if __name__ == "__main__":
    main()
