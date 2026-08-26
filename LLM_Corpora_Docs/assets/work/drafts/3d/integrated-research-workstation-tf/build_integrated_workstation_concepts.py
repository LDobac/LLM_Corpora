"""Build and render the three integrated workstation TF greybox concepts.

Run with Blender 5.1.1:
  blender --background --factory-startup --python build_integrated_workstation_concepts.py

The script creates only isolated experimental files under this TF directory and
its matching review directory.  Approved P1/4B/4C/C0/R2 sources are read-only.
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any, Iterable

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
WORK_DIR = HERE.parents[2]
REVIEW_DIR = WORK_DIR / "review" / "3d" / "integrated-research-workstation-tf"
LOOKDEV_DIR = HERE.parent / "common-lookdev-anchor"
for path in (HERE, LOOKDEV_DIR):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from integrated_workstation_spec import (  # noqa: E402
    CAMERA,
    CONCEPTS,
    FOOTPRINT,
    MATERIAL_ROLES,
    REVISION,
    RIGID_TRANSFORM,
    SCHEMA_VERSION,
    STATUS,
    STANDING_HEIGHT_BU,
    all_contact_points,
    seated_segment_lengths,
    transform_point,
    transform_xy,
    validate_spec,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    configure_main_scene,
    downsample_rgba_box,
    make_material_inventory,
    normalize_rgba_png,
)
from common_lookdev_data import srgb_hex_to_linear_rgba  # noqa: E402
from common_lookdev_r2_data import COMMON_RIG_R2, MATERIAL_PRESETS_R2  # noqa: E402


BLENDER = "5.1.1"
ORIENTATION_MATRIX = Matrix(RIGID_TRANSFORM)
DIRECTIONS = {
    "front": 0.0,
    "right": 90.0,
    "back": 180.0,
    "left": -90.0,
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Integrated_Workstation_TF"
    configure_main_scene(scene, revision="TF_R01", rig=COMMON_RIG_R2)
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = CAMERA["render_4x"]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = True
    scene["schema_version"] = SCHEMA_VERSION
    scene["revision"] = REVISION
    scene["status"] = STATUS
    scene["logical_footprint"] = list(FOOTPRINT)
    scene["production_authority"] = False
    scene["approved_sources_modified"] = False
    scene["floor_geometry"] = False
    scene["baked_floor_shadow"] = False
    add_common_rig(scene, rig=COMMON_RIG_R2)
    return scene


def collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    result = bpy.data.collections.new(name)
    scene.collection.children.link(result)
    return result


def rehome(obj: bpy.types.Object, target: bpy.types.Collection) -> None:
    for current in tuple(obj.users_collection):
        current.objects.unlink(obj)
    target.objects.link(obj)


def parent_local(obj: bpy.types.Object, root: bpy.types.Object) -> None:
    obj.parent = root


def tag(obj: bpy.types.Object, *, concept_id: str, role: str, group: str) -> None:
    obj["tf_concept"] = concept_id
    obj["component_role"] = role
    obj["validation_group"] = group
    obj["experimental_candidate"] = True


def add_root(target: bpy.types.Collection, name: str, concept_id: str) -> bpy.types.Object:
    root = bpy.data.objects.new(name, None)
    target.objects.link(root)
    root["tf_concept"] = concept_id
    root["canonical_orientation"] = "0deg"
    root["rigid_partner"] = "matrix-[y,2-x,z]"
    root["unit_scale"] = True
    return root


def material(
    name: str,
    color_hex: str,
    *,
    roughness: float = 0.68,
    metallic: float = 0.0,
    emission: float = 0.0,
) -> bpy.types.Material:
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    node = result.node_tree.nodes.get("Principled BSDF")
    color = srgb_hex_to_linear_rgba(color_hex)
    node.inputs["Base Color"].default_value = color
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Metallic"].default_value = metallic
    if emission > 0.0:
        if "Emission Color" in node.inputs:
            node.inputs["Emission Color"].default_value = color
        if "Emission Strength" in node.inputs:
            node.inputs["Emission Strength"].default_value = emission
    result["review_only"] = True
    result["color_srgb"] = color_hex
    return result


def make_materials(concept: dict[str, Any]) -> dict[str, bpy.types.Material]:
    result = make_material_inventory(MATERIAL_PRESETS_R2, revision=f"TF_{concept['id']}")
    result.update(
        {
            "skin": material(f"TF_{concept['id']}_Skin", "#B98972", roughness=0.76),
            "hair": material(f"TF_{concept['id']}_Hair", "#101820", roughness=0.74),
            "shoe": material(f"TF_{concept['id']}_Shoe", "#11151B", roughness=0.75),
            "screen-glow": material(f"TF_{concept['id']}_ScreenGlow", concept["accent"], roughness=0.55, emission=0.45),
        }
    )
    for role, preset_id in MATERIAL_ROLES.items():
        if role in result or preset_id.startswith("tf-"):
            continue
        result[role] = result[preset_id]
    # Keep the researcher darker than the chair shell so torso/backrest remain
    # separable at actual 1x.  These are greybox comparison colours only.
    result["character_body"] = material(f"TF_{concept['id']}_Jacket", "#31465A", roughness=0.72)
    result["character_secondary"] = material(f"TF_{concept['id']}_Trousers", "#1B2938", roughness=0.76)
    return result


def add_rounded_box(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    *,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material_value: bpy.types.Material,
    concept_id: str,
    role: str,
    group: str,
    bevel: float = 0.035,
    rotation_z_degrees: float = 0.0,
    rotation_x_degrees: float = 0.0,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(value / 2.0 for value in size)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.x = math.radians(rotation_x_degrees)
    obj.rotation_euler.z = math.radians(rotation_z_degrees)
    rehome(obj, target)
    obj.data.materials.append(material_value)
    width = min(bevel, min(size) * 0.22)
    if width > 0.0:
        modifier = obj.modifiers.new("TF_Rounded_Edge", type="BEVEL")
        modifier.width = width
        modifier.segments = 3
        modifier.limit_method = "ANGLE"
    parent_local(obj, root)
    tag(obj, concept_id=concept_id, role=role, group=group)
    obj["nominal_size_bu"] = list(size)
    return obj


def add_ellipsoid(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    *,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material_value: bpy.types.Material,
    concept_id: str,
    role: str,
    group: str,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = tuple(value / 2.0 for value in size)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    rehome(obj, target)
    obj.data.materials.append(material_value)
    parent_local(obj, root)
    tag(obj, concept_id=concept_id, role=role, group=group)
    obj["nominal_size_bu"] = list(size)
    return obj


def add_cylinder_between(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    *,
    name: str,
    start: tuple[float, float, float],
    end: tuple[float, float, float],
    radius: float,
    material_value: bpy.types.Material,
    concept_id: str,
    role: str,
    group: str,
) -> bpy.types.Object:
    first = Vector(start)
    second = Vector(end)
    delta = second - first
    length = delta.length
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=radius, depth=length, location=(first + second) / 2.0)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    rehome(obj, target)
    obj.data.materials.append(material_value)
    parent_local(obj, root)
    tag(obj, concept_id=concept_id, role=role, group=group)
    obj["segment_length_bu"] = length
    obj["segment_radius_bu"] = radius
    return obj


def add_monitor(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    center: tuple[float, float, float],
    materials: dict[str, bpy.types.Material],
) -> None:
    x, y, z = center
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Monitor_Body",
        center=(x, y, z),
        size=(0.54, 0.10, 0.42),
        material_value=materials["molded_plastic_graphite"],
        concept_id=concept_id,
        role="monitor-body",
        group="furniture",
        bevel=0.025,
    )
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Monitor_Screen",
        center=(x, y - 0.056, z + 0.005),
        size=(0.44, 0.018, 0.31),
        material_value=materials["screen-glow"],
        concept_id=concept_id,
        role="monitor-screen",
        group="furniture",
        bevel=0.012,
    )
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Monitor_Stem",
        center=(x, y, z - 0.30),
        size=(0.09, 0.09, 0.25),
        material_value=materials["powder_coated_steel"],
        concept_id=concept_id,
        role="monitor-stand",
        group="furniture",
        bevel=0.018,
    )


def add_keyboard(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    top: float,
    materials: dict[str, bpy.types.Material],
    center_x: float = 1.0,
    center_y: float = 1.405,
) -> None:
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Keyboard",
        center=(center_x, center_y, top - 0.035),
        size=(0.48, 0.24, 0.07),
        material_value=materials["molded_plastic_graphite"],
        concept_id=concept_id,
        role="keyboard-workpoint",
        group="furniture",
        bevel=0.02,
    )
    for index in range(3):
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Keybar_{index}",
            center=(center_x, center_y - 0.06 + index * 0.055, top + 0.006),
            size=(0.34, 0.018, 0.012),
            material_value=materials["anodized_aluminum"],
            concept_id=concept_id,
            role="keyboard-readability-detail",
            group="furniture",
            bevel=0.004,
        )


def build_desk(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    concept: dict[str, Any],
    materials: dict[str, bpy.types.Material],
) -> None:
    primary = materials["concrete_resin"]
    structure = materials["powder_coated_steel"]
    topology = concept["topology"]
    top = concept["desk"]["work_surface_top"]
    thickness = top - concept["desk"]["work_surface_under"]

    if topology == "halo":
        panels = [
            ((1.00, 1.68, top - thickness / 2.0), (0.78, 0.34, thickness), 0.0),
            ((0.53, 1.54, top - thickness / 2.0), (0.62, 0.31, thickness), -15.0),
            ((1.47, 1.54, top - thickness / 2.0), (0.62, 0.31, thickness), 15.0),
        ]
        for index, (center, size, angle) in enumerate(panels):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Halo_Panel_{index}",
                center=center,
                size=size,
                rotation_z_degrees=angle,
                material_value=primary,
                concept_id=concept_id,
                role="halo-work-surface",
                group="furniture",
                bevel=0.055,
            )
        for x in (0.34, 1.66):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Halo_Support_{x}",
                center=(x, 1.68, 0.59),
                size=(0.18, 0.24, 1.04),
                material_value=structure,
                concept_id=concept_id,
                role="desk-support",
                group="furniture",
                bevel=0.035,
            )
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Halo_Foot_{x}",
                center=(x, 1.68, 0.055),
                size=(0.34, 0.34, 0.11),
                material_value=structure,
                concept_id=concept_id,
                role="ground-support",
                group="furniture",
                bevel=0.035,
            )
        keyboard_center = (1.0, 1.405)
    elif topology == "bridge":
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Bridge_Top",
            center=(1.0, 1.68, top - thickness / 2.0),
            size=(1.58, 0.44, thickness),
            material_value=primary,
            concept_id=concept_id,
            role="bridge-work-surface",
            group="furniture",
            bevel=0.05,
        )
        for x in (0.27, 1.73):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Bridge_Pedestal_{x}",
                center=(x, 1.72, 0.58),
                size=(0.22, 0.34, 1.02),
                material_value=structure,
                concept_id=concept_id,
                role="desk-support",
                group="furniture",
                bevel=0.04,
            )
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Bridge_Foot_{x}",
                center=(x, 1.72, 0.055),
                size=(0.36, 0.40, 0.11),
                material_value=structure,
                concept_id=concept_id,
                role="ground-support",
                group="furniture",
                bevel=0.04,
            )
        keyboard_center = (1.0, 1.43)
    elif topology == "sidecar":
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Sidecar_MainTop",
            center=(0.84, 1.69, top - thickness / 2.0),
            size=(1.22, 0.42, thickness),
            material_value=primary,
            concept_id=concept_id,
            role="sidecar-main-surface",
            group="furniture",
            bevel=0.05,
        )
        lower_top = concept["desk"]["keyboard_top"] - 0.055
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Sidecar_KeyboardWing",
            center=(0.91, 1.39, lower_top),
            size=(0.86, 0.32, 0.11),
            material_value=materials["anodized_aluminum"],
            concept_id=concept_id,
            role="lower-keyboard-wing",
            group="furniture",
            bevel=0.045,
        )
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Sidecar_Tower",
            center=(1.57, 1.70, 0.61),
            size=(0.26, 0.40, 1.08),
            material_value=structure,
            concept_id=concept_id,
            role="sidecar-support-tower",
            group="furniture",
            bevel=0.04,
        )
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Sidecar_LeftLeg",
            center=(0.28, 1.72, 0.58),
            size=(0.19, 0.28, 1.02),
            material_value=structure,
            concept_id=concept_id,
            role="desk-support",
            group="furniture",
            bevel=0.035,
        )
        for x, y in ((0.28, 1.72), (1.57, 1.70)):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Sidecar_Foot_{x}",
                center=(x, y, 0.055),
                size=(0.34, 0.36, 0.11),
                material_value=structure,
                concept_id=concept_id,
                role="ground-support",
                group="furniture",
                bevel=0.035,
            )
        keyboard_center = (0.91, 1.39)
    else:
        raise ValueError(topology)

    add_monitor(target, root, concept_id, concept["desk"]["monitor_center"], materials)
    add_keyboard(
        target,
        root,
        concept_id,
        concept["desk"]["keyboard_top"],
        materials,
        center_x=keyboard_center[0],
        center_y=keyboard_center[1],
    )


def build_chair(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    concept: dict[str, Any],
    materials: dict[str, bpy.types.Material],
) -> None:
    chair = concept["chair"]
    x, y = chair["center"]
    seat = chair["seat_size"]
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Chair_Seat",
        center=(x, y, chair["seat_top"] - seat[2] / 2.0),
        size=seat,
        material_value=materials["molded_plastic_steel_blue"],
        concept_id=concept_id,
        role="seat-contact-surface",
        group="chair",
        bevel=0.065,
    )
    back = chair["back_size"]
    back_center_y = chair["back_front_y"] - back[1] / 2.0
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Chair_Back",
        center=(x, back_center_y, chair["back_center_z"]),
        size=back,
        material_value=materials["molded_plastic_steel_blue"],
        concept_id=concept_id,
        role="back-contact-surface",
        group="chair",
        bevel=0.065,
        rotation_x_degrees=-3.0,
    )

    topology = concept["topology"]
    if topology == "halo":
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Chair_Pedestal",
            start=(x, y, 0.16),
            end=(x, y, chair["seat_top"] - seat[2]),
            radius=0.10,
            material_value=materials["molded_plastic_graphite"],
            concept_id=concept_id,
            role="chair-pedestal",
            group="chair",
        )
        for angle in (45.0, 135.0, 225.0, 315.0):
            radians = math.radians(angle)
            endpoint = (x + math.cos(radians) * 0.28, y + math.sin(radians) * 0.28, 0.07)
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_Chair_Base_{int(angle)}",
                start=(x, y, 0.10),
                end=endpoint,
                radius=0.055,
                material_value=materials["molded_plastic_graphite"],
                concept_id=concept_id,
                role="ground-support",
                group="chair",
            )
    elif topology == "bridge":
        for rail_x in (x - 0.30, x + 0.30):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Chair_Sled_{rail_x}",
                center=(rail_x, y, 0.075),
                size=(0.09, 0.72, 0.15),
                material_value=materials["molded_plastic_graphite"],
                concept_id=concept_id,
                role="ground-support",
                group="chair",
                bevel=0.04,
            )
        for post_x in (x - 0.30, x + 0.30):
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Chair_SledPost_{post_x}",
                center=(post_x, y - 0.20, 0.34),
                size=(0.10, 0.12, 0.52),
                material_value=materials["molded_plastic_graphite"],
                concept_id=concept_id,
                role="chair-frame",
                group="chair",
                bevel=0.035,
            )
    elif topology == "sidecar":
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Chair_SwivelColumn",
            start=(x, y, 0.14),
            end=(x, y, chair["seat_top"] - seat[2]),
            radius=0.095,
            material_value=materials["molded_plastic_graphite"],
            concept_id=concept_id,
            role="chair-swivel",
            group="chair",
        )
        for angle in (0.0, 90.0, 180.0, 270.0):
            radians = math.radians(angle)
            endpoint = (x + math.cos(radians) * 0.27, y + math.sin(radians) * 0.27, 0.07)
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_Chair_Foot_{int(angle)}",
                start=(x, y, 0.10),
                end=endpoint,
                radius=0.052,
                material_value=materials["molded_plastic_graphite"],
                concept_id=concept_id,
                role="ground-support",
                group="chair",
            )


def add_character_face(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    head_center: tuple[float, float, float],
    head_diameter: float,
    materials: dict[str, bpy.types.Material],
    facing: str,
) -> None:
    x, y, z = head_center
    radius = head_diameter / 2.0
    eye_offset = head_diameter * 0.14
    eye_size = head_diameter * 0.055
    if facing == "+y":
        eye_positions = ((x - eye_offset, y + radius * 0.92, z + eye_offset * 0.20), (x + eye_offset, y + radius * 0.92, z + eye_offset * 0.20))
    else:
        eye_positions = ((x - eye_offset, y - radius * 0.92, z + eye_offset * 0.20), (x + eye_offset, y - radius * 0.92, z + eye_offset * 0.20))
    for index, center in enumerate(eye_positions):
        add_ellipsoid(
            target,
            root,
            name=f"{concept_id}_Eye_{facing}_{index}",
            center=center,
            size=(eye_size, eye_size * 0.55, eye_size * 1.25),
            material_value=materials["hair"],
            concept_id=concept_id,
            role="face-eye",
            group="character",
        )


def build_seated_character(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    concept: dict[str, Any],
    materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    char = concept["character"]
    joints = char["seated"]
    created: list[bpy.types.Object] = []

    created.append(
        add_ellipsoid(
            target,
            root,
            name=f"{concept_id}_Pelvis",
            center=joints["pelvis"],
            size=(char["pelvis_width"], char["pelvis_depth"], char["pelvis_height"]),
            material_value=materials["character_body"],
            concept_id=concept_id,
            role="pelvis-seat-contact",
            group="character",
        )
    )
    created.append(
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Torso",
            center=joints["spine"],
            size=(char["shoulder_width"], char["torso_depth"], char["torso_height"]),
            material_value=materials["character_body"],
            concept_id=concept_id,
            role="torso-back-contact",
            group="character",
            bevel=0.12,
        )
    )
    head_diameter = char["head_diameter"]
    created.append(
        add_ellipsoid(
            target,
            root,
            name=f"{concept_id}_Head",
            center=joints["head"],
            size=(head_diameter, head_diameter * 0.94, head_diameter),
            material_value=materials["skin"],
            concept_id=concept_id,
            role="head",
            group="character",
        )
    )
    add_ellipsoid(
        target,
        root,
        name=f"{concept_id}_Hair",
        center=(joints["head"][0], joints["head"][1], joints["head"][2] + head_diameter * 0.22),
        size=(head_diameter * 1.02, head_diameter * 0.98, head_diameter * 0.56),
        material_value=materials["hair"],
        concept_id=concept_id,
        role="hair-silhouette",
        group="character",
    )
    add_character_face(target, root, concept_id, joints["head"], head_diameter, materials, "+y")

    for side in ("L", "R"):
        created.append(
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_UpperArm_{side}",
                start=joints[f"shoulder.{side}"],
                end=joints[f"elbow.{side}"],
                radius=char["upper_arm_radius"],
                material_value=materials["character_body"],
                concept_id=concept_id,
                role="upper-arm",
                group="character",
            )
        )
        created.append(
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_LowerArm_{side}",
                start=joints[f"elbow.{side}"],
                end=joints[f"hand.{side}"],
                radius=char["lower_arm_radius"],
                material_value=materials["character_body"],
                concept_id=concept_id,
                role="lower-arm",
                group="character",
            )
        )
        created.append(
            add_ellipsoid(
                target,
                root,
                name=f"{concept_id}_Hand_{side}",
                center=joints[f"hand.{side}"],
                size=char["hand_size"],
                material_value=materials["skin"],
                concept_id=concept_id,
                role="hand-work-contact",
                group="character",
            )
        )
        created.append(
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_Thigh_{side}",
                start=joints[f"hip.{side}"],
                end=joints[f"knee.{side}"],
                radius=char["thigh_radius"],
                material_value=materials["character_secondary"],
                concept_id=concept_id,
                role="thigh",
                group="character",
            )
        )
        created.append(
            add_cylinder_between(
                target,
                root,
                name=f"{concept_id}_Shin_{side}",
                start=joints[f"knee.{side}"],
                end=joints[f"ankle.{side}"],
                radius=char["shin_radius"],
                material_value=materials["character_secondary"],
                concept_id=concept_id,
                role="shin",
                group="character",
            )
        )
        foot_size = char["foot_size"]
        created.append(
            add_rounded_box(
                target,
                root,
                name=f"{concept_id}_Foot_{side}",
                center=(joints[f"ankle.{side}"][0], joints[f"ankle.{side}"][1] + 0.07, foot_size[2] / 2.0),
                size=foot_size,
                material_value=materials["shoe"],
                concept_id=concept_id,
                role="foot-floor-contact",
                group="character",
                bevel=0.05,
            )
        )
    return created


def standing_joints(concept: dict[str, Any]) -> dict[str, tuple[float, float, float]]:
    char = concept["character"]
    lengths = seated_segment_lengths(concept)
    cx, cy = 1.0, 1.0
    foot_h = char["foot_size"][2]
    ankle_z = foot_h
    knee_z = ankle_z + lengths["shin.L"]
    hip_z = knee_z + lengths["thigh.L"]
    head_r = char["head_diameter"] / 2.0
    head_center_z = STANDING_HEIGHT_BU - head_r
    head_bottom = head_center_z - head_r
    torso_center_z = head_bottom - char["torso_height"] / 2.0 + 0.055
    shoulder_z = torso_center_z + char["torso_height"] * 0.30
    pelvis_center_z = hip_z + 0.045
    hip_spread = abs(char["seated"]["hip.R"][0] - char["seated"]["hip.L"][0]) / 2.0
    shoulder_spread = char["shoulder_width"] / 2.0 - 0.02
    joints: dict[str, tuple[float, float, float]] = {
        "pelvis": (cx, cy, pelvis_center_z),
        "spine": (cx, cy, torso_center_z),
        "head": (cx, cy, head_center_z),
    }
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = (cx + sign * shoulder_spread, cy, shoulder_z)
        elbow = (
            shoulder[0] + sign * lengths[f"upper_arm.{side}"] * 0.18,
            cy,
            shoulder_z - lengths[f"upper_arm.{side}"] * 0.983666,
        )
        lower = lengths[f"lower_arm.{side}"]
        hand = (elbow[0], cy - 0.015, elbow[2] - lower)
        joints[f"shoulder.{side}"] = shoulder
        joints[f"elbow.{side}"] = elbow
        joints[f"hand.{side}"] = hand
        joints[f"hip.{side}"] = (cx + sign * hip_spread, cy, hip_z)
        joints[f"knee.{side}"] = (cx + sign * hip_spread, cy, knee_z)
        joints[f"ankle.{side}"] = (cx + sign * hip_spread, cy, ankle_z)
    return joints


def build_standing_character(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    concept_id: str,
    concept: dict[str, Any],
    materials: dict[str, bpy.types.Material],
) -> dict[str, tuple[float, float, float]]:
    char = concept["character"]
    joints = standing_joints(concept)
    add_ellipsoid(
        target,
        root,
        name=f"{concept_id}_Stand_Pelvis",
        center=joints["pelvis"],
        size=(char["pelvis_width"], char["pelvis_depth"], char["pelvis_height"]),
        material_value=materials["character_body"],
        concept_id=concept_id,
        role="standing-pelvis",
        group="standing-character",
    )
    add_rounded_box(
        target,
        root,
        name=f"{concept_id}_Stand_Torso",
        center=joints["spine"],
        size=(char["shoulder_width"], char["torso_depth"], char["torso_height"]),
        material_value=materials["character_body"],
        concept_id=concept_id,
        role="standing-torso",
        group="standing-character",
        bevel=0.12,
    )
    head_diameter = char["head_diameter"]
    add_ellipsoid(
        target,
        root,
        name=f"{concept_id}_Stand_Head",
        center=joints["head"],
        size=(head_diameter, head_diameter * 0.94, head_diameter),
        material_value=materials["skin"],
        concept_id=concept_id,
        role="standing-head",
        group="standing-character",
    )
    add_ellipsoid(
        target,
        root,
        name=f"{concept_id}_Stand_Hair",
        center=(joints["head"][0], joints["head"][1], joints["head"][2] + head_diameter * 0.22),
        size=(head_diameter * 1.02, head_diameter * 0.98, head_diameter * 0.56),
        material_value=materials["hair"],
        concept_id=concept_id,
        role="standing-hair",
        group="standing-character",
    )
    add_character_face(target, root, concept_id, joints["head"], head_diameter, materials, "-y")
    for side in ("L", "R"):
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Stand_UpperArm_{side}",
            start=joints[f"shoulder.{side}"],
            end=joints[f"elbow.{side}"],
            radius=char["upper_arm_radius"],
            material_value=materials["character_body"],
            concept_id=concept_id,
            role="standing-upper-arm",
            group="standing-character",
        )
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Stand_LowerArm_{side}",
            start=joints[f"elbow.{side}"],
            end=joints[f"hand.{side}"],
            radius=char["lower_arm_radius"],
            material_value=materials["character_body"],
            concept_id=concept_id,
            role="standing-lower-arm",
            group="standing-character",
        )
        add_ellipsoid(
            target,
            root,
            name=f"{concept_id}_Stand_Hand_{side}",
            center=joints[f"hand.{side}"],
            size=char["hand_size"],
            material_value=materials["skin"],
            concept_id=concept_id,
            role="standing-hand",
            group="standing-character",
        )
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Stand_Thigh_{side}",
            start=joints[f"hip.{side}"],
            end=joints[f"knee.{side}"],
            radius=char["thigh_radius"],
            material_value=materials["character_secondary"],
            concept_id=concept_id,
            role="standing-thigh",
            group="standing-character",
        )
        add_cylinder_between(
            target,
            root,
            name=f"{concept_id}_Stand_Shin_{side}",
            start=joints[f"knee.{side}"],
            end=joints[f"ankle.{side}"],
            radius=char["shin_radius"],
            material_value=materials["character_secondary"],
            concept_id=concept_id,
            role="standing-shin",
            group="standing-character",
        )
        foot_size = char["foot_size"]
        add_rounded_box(
            target,
            root,
            name=f"{concept_id}_Stand_Foot_{side}",
            center=(joints[f"ankle.{side}"][0], joints[f"ankle.{side}"][1] - 0.075, foot_size[2] / 2.0),
            size=foot_size,
            material_value=materials["shoe"],
            concept_id=concept_id,
            role="standing-foot",
            group="standing-character",
            bevel=0.05,
        )
    return joints


def add_rig_feasibility_armature(
    target: bpy.types.Collection,
    concept_id: str,
    concept: dict[str, Any],
    joints: dict[str, tuple[float, float, float]],
) -> bpy.types.Object:
    data = bpy.data.armatures.new(f"{concept_id}_Rig_Feasibility_Data")
    rig = bpy.data.objects.new(f"{concept_id}_Rig_Feasibility", data)
    target.objects.link(rig)
    rig.show_in_front = True
    rig.hide_render = True
    rig["status"] = "greybox-feasibility-only-not-final-rig"
    rig["all_pose_scales_expected_unit"] = True
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    bone_defs = {
        "root": ((1.0, 1.0, 0.0), joints["pelvis"]),
        "pelvis": (joints["pelvis"], joints["spine"]),
        "spine": (joints["spine"], (joints["head"][0], joints["head"][1], joints["head"][2] - concept["character"]["head_diameter"] / 2.0)),
        "head": ((joints["head"][0], joints["head"][1], joints["head"][2] - 0.15), joints["head"]),
    }
    for side in ("L", "R"):
        bone_defs[f"upper_arm.{side}"] = (joints[f"shoulder.{side}"], joints[f"elbow.{side}"])
        bone_defs[f"lower_arm.{side}"] = (joints[f"elbow.{side}"], joints[f"hand.{side}"])
        bone_defs[f"thigh.{side}"] = (joints[f"hip.{side}"], joints[f"knee.{side}"])
        bone_defs[f"shin.{side}"] = (joints[f"knee.{side}"], joints[f"ankle.{side}"])
    for name, (head, tail) in bone_defs.items():
        bone = data.edit_bones.new(name)
        bone.head = head
        bone.tail = tail
        if (Vector(tail) - Vector(head)).length < 1e-5:
            bone.tail.z += 0.05
    bpy.ops.object.mode_set(mode="OBJECT")
    for pose_bone in rig.pose.bones:
        pose_bone.scale = (1.0, 1.0, 1.0)
    rig.select_set(False)
    return rig


def add_iso_camera(scene: bpy.types.Scene) -> bpy.types.Object:
    data = bpy.data.cameras.new("TF_Fixed_Orthographic_2to1")
    camera = bpy.data.objects.new("TF_Fixed_Orthographic_2to1", data)
    scene.collection.objects.link(camera)
    target = Vector(CAMERA["target"])
    direction = Vector(CAMERA["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = CAMERA["orthographic_scale"]
    camera["camera_id"] = CAMERA["id"]
    camera["tile_pixels_1x"] = list(CAMERA["render_1x"])
    camera["column_vector_pixels_1x"] = list(CAMERA["column_vector_pixels_1x"])
    camera["row_vector_pixels_1x"] = list(CAMERA["row_vector_pixels_1x"])
    scene.camera = camera
    return camera


def add_aux_camera(
    scene: bpy.types.Scene,
    name: str,
    location: tuple[float, float, float],
    target: tuple[float, float, float],
    ortho_scale: float,
) -> bpy.types.Object:
    data = bpy.data.cameras.new(name)
    camera = bpy.data.objects.new(name, data)
    scene.collection.objects.link(camera)
    camera.location = location
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = ortho_scale
    return camera


def render(scene: bpy.types.Scene, path: Path, *, resolution: tuple[int, int]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    normalize_rgba_png(path)


def set_visible(system: bpy.types.Collection, standing: bpy.types.Collection, *, show_system: bool) -> None:
    system.hide_render = not show_system
    standing.hide_render = show_system


def rotation_about_center(angle_degrees: float, center: Vector = Vector((1.0, 1.0, 0.0))) -> Matrix:
    return Matrix.Translation(center) @ Matrix.Rotation(math.radians(angle_degrees), 4, "Z") @ Matrix.Translation(-center)


def project(scene: bpy.types.Scene, point: tuple[float, float, float], *, divisor: float = 4.0) -> list[float]:
    normalized = world_to_camera_view(scene, scene.camera, Vector(point))
    width, height = CAMERA["render_4x"]
    return [round(float(normalized.x) * width / divisor, 6), round((1.0 - float(normalized.y)) * height / divisor, 6)]


def bounds_for(objects: Iterable[bpy.types.Object]) -> dict[str, list[float]]:
    points: list[Vector] = []
    for obj in objects:
        if obj.type != "MESH":
            continue
        points.extend(obj.matrix_world @ Vector(corner) for corner in obj.bound_box)
    return {
        "min": [round(min(point[index] for point in points), 6) for index in range(3)],
        "max": [round(max(point[index] for point in points), 6) for index in range(3)],
    }


def mesh_transform_report(objects: Iterable[bpy.types.Object]) -> dict[str, Any]:
    rows = []
    for obj in objects:
        if obj.type != "MESH":
            continue
        rows.append(
            {
                "object": obj.name,
                "scale": [round(float(value), 9) for value in obj.scale],
                "rotation": [round(float(value), 9) for value in obj.rotation_euler],
                "unit_scale": all(abs(float(value) - 1.0) <= 1e-7 for value in obj.scale),
            }
        )
    return {
        "mesh_objects": len(rows),
        "unit_scale_objects": sum(1 for row in rows if row["unit_scale"]),
        "all_mesh_object_scales_unit": all(row["unit_scale"] for row in rows),
        "objects": rows,
    }


def ground_supports(concept: dict[str, Any]) -> list[tuple[float, float, float]]:
    result = [(point[0], point[1], 0.0) for point in concept["interaction"]["path"][:1]]
    for side in ("L", "R"):
        ankle = concept["character"]["seated"][f"ankle.{side}"]
        result.append((ankle[0], ankle[1] + 0.07, 0.0))
    center_x, center_y = concept["chair"]["center"]
    radius = 0.28 if concept["topology"] != "bridge" else 0.30
    for angle in (45.0, 135.0, 225.0, 315.0):
        result.append((center_x + math.cos(math.radians(angle)) * radius, center_y + math.sin(math.radians(angle)) * radius, 0.0))
    return result


def build_concept(concept_id: str, concept: dict[str, Any]) -> Path:
    scene = reset_scene()
    scene["concept_id"] = concept_id
    scene["concept_key"] = concept["id"]
    scene["approval_boundary"] = "first-visual-gate-only-no-authority-replacement"
    materials = make_materials(concept)
    iso_camera = add_iso_camera(scene)
    top_camera = add_aux_camera(scene, "TF_Top", (1.0, 1.0, 10.0), (1.0, 1.0, 0.0), 2.35)
    front_camera = add_aux_camera(scene, "TF_Front", (1.0, 7.0, 1.25), (1.0, 1.0, 1.05), 3.10)
    side_camera = add_aux_camera(scene, "TF_Side", (7.0, 1.0, 1.25), (1.0, 1.0, 1.05), 3.10)

    system_collection = collection(scene, f"TF_{concept_id}_SYSTEM")
    standing_collection = collection(scene, f"TF_{concept_id}_STANDING")
    rig_collection = collection(scene, f"TF_{concept_id}_RIG_FEASIBILITY")
    system_root = add_root(system_collection, f"TF_{concept_id}_System_Root", concept_id)
    standing_root = add_root(standing_collection, f"TF_{concept_id}_Standing_Root", concept_id)

    build_desk(system_collection, system_root, concept_id, concept, materials)
    build_chair(system_collection, system_root, concept_id, concept, materials)
    build_seated_character(system_collection, system_root, concept_id, concept, materials)
    standing = build_standing_character(standing_collection, standing_root, concept_id, concept, materials)
    rig = add_rig_feasibility_armature(rig_collection, concept_id, concept, standing)
    rig_collection.hide_render = True
    scene.camera = iso_camera
    bpy.context.view_layer.update()

    render_dir = HERE / "renders" / concept_id.lower()
    outputs: dict[str, str] = {}
    set_visible(system_collection, standing_collection, show_system=True)
    system_root.matrix_world = Matrix.Identity(4)
    scene.camera = iso_camera
    iso_0_4x = render_dir / f"concept-{concept_id.lower()}_{concept['id']}_seated-work_o000_4x_{REVISION}.png"
    render(scene, iso_0_4x, resolution=CAMERA["render_4x"])
    iso_0_1x = iso_0_4x.with_name(iso_0_4x.name.replace("_4x_", "_1x_"))
    downsample_rgba_box(iso_0_4x, iso_0_1x, factor=4)

    system_root.matrix_world = ORIENTATION_MATRIX
    bpy.context.view_layer.update()
    iso_90_4x = render_dir / f"concept-{concept_id.lower()}_{concept['id']}_seated-work_o090_4x_{REVISION}.png"
    render(scene, iso_90_4x, resolution=CAMERA["render_4x"])
    iso_90_1x = iso_90_4x.with_name(iso_90_4x.name.replace("_4x_", "_1x_"))
    downsample_rgba_box(iso_90_4x, iso_90_1x, factor=4)
    system_root.matrix_world = Matrix.Identity(4)

    set_visible(system_collection, standing_collection, show_system=False)
    standing_outputs: dict[str, str] = {}
    for direction_name, angle in DIRECTIONS.items():
        standing_root.matrix_world = rotation_about_center(angle)
        bpy.context.view_layer.update()
        path_4x = render_dir / f"concept-{concept_id.lower()}_{concept['id']}_character-{direction_name}_4x_{REVISION}.png"
        render(scene, path_4x, resolution=CAMERA["render_4x"])
        path_1x = path_4x.with_name(path_4x.name.replace("_4x_", "_1x_"))
        downsample_rgba_box(path_4x, path_1x, factor=4)
        standing_outputs[direction_name] = str(path_1x)
    standing_root.matrix_world = Matrix.Identity(4)

    set_visible(system_collection, standing_collection, show_system=True)
    system_root.matrix_world = Matrix.Identity(4)
    aux_outputs: dict[str, str] = {}
    for view_name, camera in (("top", top_camera), ("front", front_camera), ("side", side_camera)):
        scene.camera = camera
        path = render_dir / f"concept-{concept_id.lower()}_{concept['id']}_structure-{view_name}_{REVISION}.png"
        render(scene, path, resolution=(720, 720))
        aux_outputs[view_name] = str(path)

    scene.camera = iso_camera
    scene.render.resolution_x, scene.render.resolution_y = CAMERA["render_4x"]
    bpy.context.view_layer.update()
    contact_0 = {name: {"world": list(point), "pixel_1x": project(scene, point)} for name, point in all_contact_points(concept).items()}
    contact_90 = {
        name: {"world": list(transform_point(point)), "pixel_1x": project(scene, transform_point(point))}
        for name, point in all_contact_points(concept).items()
    }
    path_0 = [(*point, 0.0) for point in concept["interaction"]["path"]]
    path_90 = [transform_point(point) for point in path_0]

    standing_ground = (1.0, 1.0, 0.0)
    standing_crown = (1.0, 1.0, STANDING_HEIGHT_BU)
    standing_pixels = abs(project(scene, standing_crown)[1] - project(scene, standing_ground)[1])
    system_objects = list(system_collection.all_objects)
    transform_report = mesh_transform_report([*system_collection.all_objects, *standing_collection.all_objects])
    pose_scales = {bone.name: [round(float(value), 9) for value in bone.scale] for bone in rig.pose.bones}
    all_pose_scales_unit = all(all(abs(value - 1.0) <= 1e-7 for value in values) for values in pose_scales.values())

    metadata_path = HERE / f"concept-{concept_id.lower()}_{concept['id']}_{REVISION}.metadata.json"
    blend_path = HERE / f"concept-{concept_id.lower()}_{concept['id']}_{REVISION}.blend"
    scene.camera = iso_camera
    system_root.matrix_world = Matrix.Identity(4)
    standing_root.matrix_world = Matrix.Identity(4)
    system_collection.hide_render = False
    standing_collection.hide_render = True
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), check_existing=False)

    outputs.update(
        {
            "seated_o000_4x": str(iso_0_4x),
            "seated_o000_1x": str(iso_0_1x),
            "seated_o090_4x": str(iso_90_4x),
            "seated_o090_1x": str(iso_90_1x),
            "blend": str(blend_path),
        }
    )
    outputs.update({f"character_{key}_1x": value for key, value in standing_outputs.items()})
    outputs.update({f"structure_{key}": value for key, value in aux_outputs.items()})

    source_files = {
        "spec": HERE / "integrated_workstation_spec.py",
        "builder": HERE / "build_integrated_workstation_concepts.py",
        "tf_brief": HERE / "TF_BRIEF.md",
        "lookdev_data_read_only": LOOKDEV_DIR / "common_lookdev_r2_data.py",
        "lookdev_approval_read_only": WORK_DIR / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
    }
    metadata = {
        "schema_version": SCHEMA_VERSION,
        "asset_id": f"experimental/integrated-research-workstation/{concept['id']}",
        "concept": concept_id,
        "label": concept["label"],
        "revision": REVISION,
        "status": STATUS,
        "authority_boundary": "visual-gate-only-no-P1-4B-4C-C0-R2-catalog-runtime-replacement",
        "logical_footprint": {"o000": [2, 2], "o090": [2, 2]},
        "projection": {
            "type": "orthographic-isometric-2to1",
            "tile_pixels_1x": [64, 32],
            "render_pixels_1x": list(CAMERA["render_1x"]),
            "render_pixels_4x": list(CAMERA["render_4x"]),
            "orthographic_scale": CAMERA["orthographic_scale"],
            "column_vector_pixels_1x": list(CAMERA["column_vector_pixels_1x"]),
            "row_vector_pixels_1x": list(CAMERA["row_vector_pixels_1x"]),
            "camera_matrix": [round(float(value), 9) for row in iso_camera.matrix_world for value in row],
        },
        "rigid_orientation": {
            "formula": ["y", "2-x", "z"],
            "pivot": [1.0, 1.0, 0.0],
            "matrix": [list(row) for row in RIGID_TRANSFORM],
            "manual_screen_offset": [0.0, 0.0],
            "same_system_root": True,
        },
        "design": concept,
        "standing": {
            "height_bu": STANDING_HEIGHT_BU,
            "projected_pixels_1x": standing_pixels,
            "head_count": concept["character"]["head_count"],
            "directions": {name: {"root_rotation_degrees": angle, "render_1x": standing_outputs[name]} for name, angle in DIRECTIONS.items()},
        },
        "contacts": {"o000": contact_0, "o090": contact_90},
        "interaction_envelope": {
            "o000_world": [list(point) for point in path_0],
            "o090_world": [list(point) for point in path_90],
            "o000_pixel_1x": [project(scene, point) for point in path_0],
            "o090_pixel_1x": [project(scene, point) for point in path_90],
            "chair_adjust_o000": [list(point) for point in concept["interaction"]["chair_adjust"]],
            "chair_adjust_o090": [list(transform_xy(point)) for point in concept["interaction"]["chair_adjust"]],
            "clearance_radius_bu": concept["interaction"]["clearance_radius"],
        },
        "ground_supports": {
            "o000": [list(point) for point in ground_supports(concept)],
            "o090": [list(transform_point(point)) for point in ground_supports(concept)],
        },
        "dimensions": {
            "seat_top_bu": concept["chair"]["seat_top"],
            "work_surface_top_bu": concept["desk"]["work_surface_top"],
            "work_surface_under_bu": concept["desk"]["work_surface_under"],
            "keyboard_top_bu": concept["desk"]["keyboard_top"],
            "segment_lengths_bu": seated_segment_lengths(concept),
            "system_world_bounds_o000": bounds_for(system_objects),
        },
        "contact_construction": {
            "pelvis_seat_surface_gap_bu": round(concept["character"]["seated"]["pelvis"][2] - concept["character"]["pelvis_height"] / 2.0 - concept["chair"]["seat_top"], 9),
            "back_backrest_surface_gap_bu": round(concept["character"]["seated"]["spine"][1] - concept["character"]["torso_depth"] / 2.0 - concept["chair"]["back_front_y"], 9),
            "left_foot_floor_gap_bu": 0.0,
            "right_foot_floor_gap_bu": 0.0,
            "left_hand_keyboard_surface_gap_bu": round(concept["desk"]["workpoints"]["L"][2] - concept["character"]["hand_size"][2] / 2.0 - concept["desk"]["keyboard_top"], 9),
            "right_hand_keyboard_surface_gap_bu": round(concept["desk"]["workpoints"]["R"][2] - concept["character"]["hand_size"][2] / 2.0 - concept["desk"]["keyboard_top"], 9),
            "visible_intersection_review": "requires-sheet-inspection; connected limb primitives intentionally meet at joints",
            "triangle_bvh_status": "deferred-supporting-check-after-visual-selection",
        },
        "normalization_feasibility": {
            **transform_report,
            "armature": rig.name,
            "bone_count": len(rig.pose.bones),
            "pose_bone_scales": pose_scales,
            "all_pose_bone_scales_unit": all_pose_scales_unit,
            "mesh_binding_status": "greybox-feasibility-only-final-binding-after-selection",
        },
        "outputs": outputs,
        "source_provenance": {
            key: {"path": str(path), "sha256": sha256(path)} for key, path in source_files.items()
        },
        "output_sha256": {key: sha256(Path(path)) for key, path in outputs.items()},
        "blender_version": bpy.app.version_string,
    }
    metadata_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return metadata_path


def main() -> None:
    failures = validate_spec()
    if failures:
        raise RuntimeError("Spec validation failed:\n" + "\n".join(failures))
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    metadata_paths = [build_concept(concept_id, concept) for concept_id, concept in CONCEPTS.items()]
    print(json.dumps({"status": "generated", "metadata": [str(path) for path in metadata_paths]}, indent=2))


if __name__ == "__main__":
    main()
