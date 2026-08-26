"""Build the user-selected Bridge Bay r02 refinement in Blender 5.1.1.

Outputs remain isolated experimental candidates.  This script never writes to
approved, runtime, catalog, or game-code paths.
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from copy import deepcopy
from pathlib import Path
from typing import Any

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


HERE = Path(__file__).resolve().parent
WORK_DIR = HERE.parents[2]
REVIEW_DIR = WORK_DIR / "review" / "3d" / "integrated-research-workstation-tf"
LOOKDEV_DIR = HERE.parent / "common-lookdev-anchor"
for path in (HERE, LOOKDEV_DIR):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from bridge_bay_selected_spec import (  # noqa: E402
    HARD_CONSTRAINTS,
    INTERACTION_PATH,
    INTERACTION_STATES,
    REFINED_CONCEPT,
    REVISION,
    RIG_BONES,
    RIGID_TRANSFORM,
    SCHEMA_VERSION,
    SELECTION_SOURCE,
    STATUS,
    all_contact_gaps,
    transform_point,
    validate_selected_spec,
)
from build_integrated_workstation_concepts import (  # noqa: E402
    DIRECTIONS,
    ORIENTATION_MATRIX,
    add_aux_camera,
    add_cylinder_between,
    add_iso_camera,
    add_root,
    add_rounded_box,
    bounds_for,
    build_desk,
    build_seated_character,
    collection,
    make_materials,
    mesh_transform_report,
    project,
    render,
    reset_scene,
    rotation_about_center,
    sha256,
)
from common_lookdev_blender import downsample_rgba_box  # noqa: E402
from integrated_workstation_spec import CAMERA, STANDING_HEIGHT_BU  # noqa: E402


CONCEPT_ID = "B2"
RENDER_DIR = HERE / "renders" / "b-selected-r02"
BLEND_PATH = HERE / "concept-b_bridge-bay-selected_r02.blend"
METADATA_PATH = HERE / "concept-b_bridge-bay-selected_r02.metadata.json"

POSE_ORDER = ["stand_review", "approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"]
BODY_BONE_ORDER = [
    "pelvis",
    "spine",
    "head",
    "upper_arm.L",
    "lower_arm.L",
    "hand.L",
    "upper_arm.R",
    "lower_arm.R",
    "hand.R",
    "thigh.L",
    "shin.L",
    "foot.L",
    "thigh.R",
    "shin.R",
    "foot.R",
]


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def create_scene() -> bpy.types.Scene:
    scene = reset_scene()
    scene.name = "Bridge_Bay_Selected_Refinement"
    scene["schema_version"] = SCHEMA_VERSION
    scene["revision"] = REVISION
    scene["status"] = STATUS
    scene["selected_source_concept"] = "B"
    scene["selection_record"] = SELECTION_SOURCE
    scene["approval_boundary"] = "final-visual-gate-unapproved-no-authority-replacement"
    scene["production_authority"] = False
    scene["runtime_or_catalog_change"] = False
    scene.frame_start = 1
    scene.frame_end = 75
    return scene


def add_refined_chair(
    target: bpy.types.Collection,
    chair_root: bpy.types.Object,
    materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    concept = REFINED_CONCEPT
    chair = concept["chair"]
    x, y = chair["center"]
    seat = chair["seat_size"]
    back = chair["back_size"]
    created: list[bpy.types.Object] = []

    def box(**kwargs: Any) -> bpy.types.Object:
        obj = add_rounded_box(target, chair_root, concept_id=CONCEPT_ID, **kwargs)
        created.append(obj)
        return obj

    # A shallow rear pan plus two side wings preserves B's broad seat outline
    # while leaving clean channels for the descending thighs.
    box(
        name=f"{CONCEPT_ID}_Chair_Seat",
        center=(x, 0.80, chair["seat_top"] - seat[2] / 2.0),
        size=(seat[0], 0.34, seat[2]),
        material_value=materials["molded_plastic_steel_blue"],
        role="seat-contact-surface",
        group="chair",
        bevel=0.065,
    )
    for wing_x in (x - 0.46, x + 0.46):
        box(
            name=f"{CONCEPT_ID}_Chair_SeatWing_{wing_x:.2f}",
            center=(wing_x, 1.03, chair["seat_top"] - seat[2] / 2.0),
            size=(0.10, 0.46, seat[2]),
            material_value=materials["molded_plastic_steel_blue"],
            role="seat-side-wing",
            group="chair",
            bevel=0.055,
        )
    back_center_y = chair["back_front_y"] - back[1] / 2.0
    box(
        name=f"{CONCEPT_ID}_Chair_Back",
        center=(x, back_center_y, chair["back_center_z"]),
        size=back,
        material_value=materials["molded_plastic_steel_blue"],
        role="back-contact-surface",
        group="chair",
        bevel=0.065,
        rotation_x_degrees=-3.0,
    )
    for rail_x in (x - 0.40, x + 0.40):
        box(
            name=f"{CONCEPT_ID}_Chair_SledRail_{rail_x:.2f}",
            center=(rail_x, y, 0.075),
            size=(0.09, 0.72, 0.15),
            material_value=materials["molded_plastic_graphite"],
            role="ground-support",
            group="chair",
            bevel=0.04,
        )
        box(
            name=f"{CONCEPT_ID}_Chair_RearPost_{rail_x:.2f}",
            center=(rail_x, y - 0.20, 0.34),
            size=(0.10, 0.12, 0.52),
            material_value=materials["molded_plastic_graphite"],
            role="chair-frame",
            group="chair",
            bevel=0.035,
        )
        box(
            name=f"{CONCEPT_ID}_Chair_SeatBracket_{rail_x:.2f}",
            center=(rail_x, y - 0.08, 0.46),
            size=(0.11, 0.42, 0.10),
            material_value=materials["molded_plastic_graphite"],
            role="chair-seat-support",
            group="chair",
            bevel=0.03,
        )
    box(
        name=f"{CONCEPT_ID}_Chair_UnderseatCrossBrace",
        center=(x, y + 0.18, 0.18),
        size=(0.89, 0.10, 0.11),
        material_value=materials["molded_plastic_graphite"],
        role="chair-underseat-cross-brace",
        group="chair",
        bevel=0.035,
    )
    box(
        name=f"{CONCEPT_ID}_Chair_BackSpine",
        center=(x, back_center_y + 0.01, 0.76),
        size=(0.12, 0.13, 0.50),
        material_value=materials["molded_plastic_graphite"],
        role="chair-back-support",
        group="chair",
        bevel=0.035,
        rotation_x_degrees=-3.0,
    )
    return created


def add_refined_desk_details(
    target: bpy.types.Collection,
    system_root: bpy.types.Object,
    materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    created: list[bpy.types.Object] = []
    for name, center, size, role in (
        ("Bridge_Underside_Rail", (1.0, 1.855, 1.075), (1.30, 0.10, 0.10), "desk-underbrace"),
        ("Bridge_Left_Gusset", (0.32, 1.72, 1.03), (0.12, 0.22, 0.22), "desk-gusset"),
        ("Bridge_Right_Gusset", (1.68, 1.72, 1.03), (0.12, 0.22, 0.22), "desk-gusset"),
    ):
        created.append(
            add_rounded_box(
                target,
                system_root,
                name=f"{CONCEPT_ID}_{name}",
                center=center,
                size=size,
                material_value=materials["powder_coated_steel"],
                concept_id=CONCEPT_ID,
                role=role,
                group="furniture",
                bevel=0.03,
            )
        )
    return created


def bone_definitions(skeleton: dict[str, tuple[float, float, float]]) -> dict[str, tuple[Vector, Vector]]:
    definitions: dict[str, tuple[Vector, Vector]] = {
        "root": (Vector((1.0, 0.90, 0.0)), Vector((1.0, 0.90, 0.20))),
        "pelvis": (Vector(skeleton["pelvis"]), Vector(skeleton["pelvis"]) + Vector((0.0, 0.0, 0.20))),
        "spine": (Vector(skeleton["spine"]), Vector(skeleton["spine"]) + Vector((0.0, 0.0, 0.30))),
        "head": (Vector(skeleton["head"]), Vector(skeleton["head"]) + Vector((0.0, 0.0, 0.24))),
    }
    for side in ("L", "R"):
        definitions[f"upper_arm.{side}"] = (Vector(skeleton[f"shoulder.{side}"]), Vector(skeleton[f"elbow.{side}"]))
        definitions[f"lower_arm.{side}"] = (Vector(skeleton[f"elbow.{side}"]), Vector(skeleton[f"hand.{side}"]))
        definitions[f"hand.{side}"] = (
            Vector(skeleton[f"hand.{side}"]),
            Vector(skeleton[f"hand.{side}"]) + Vector((0.0, 0.12, 0.0)),
        )
        definitions[f"thigh.{side}"] = (Vector(skeleton[f"hip.{side}"]), Vector(skeleton[f"knee.{side}"]))
        definitions[f"shin.{side}"] = (Vector(skeleton[f"knee.{side}"]), Vector(skeleton[f"ankle.{side}"]))
        definitions[f"foot.{side}"] = (Vector(skeleton[f"ankle.{side}"]), Vector(skeleton[f"toe.{side}"]))
    return definitions


def create_bound_rig(
    target: bpy.types.Collection,
    system_root: bpy.types.Object,
) -> bpy.types.Object:
    rest = INTERACTION_STATES["work"]["skeleton"]
    definitions = bone_definitions(rest)
    armature_data = bpy.data.armatures.new("BridgeBay_Selected_Rig_Data")
    rig = bpy.data.objects.new("BridgeBay_Selected_Rig", armature_data)
    target.objects.link(rig)
    rig.parent = system_root
    rig.show_in_front = True
    rig.display_type = "WIRE"
    rig["canonical_mesh_and_rig"] = True
    rig["pose_scale_policy"] = "unit-only"
    rig["selection_source"] = "B"

    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones: dict[str, bpy.types.EditBone] = {}
    for name, (head, tail) in definitions.items():
        bone = armature_data.edit_bones.new(name)
        bone.head = head
        bone.tail = tail
        bone.use_deform = name != "root"
        edit_bones[name] = bone
    edit_bones["pelvis"].parent = edit_bones["root"]
    edit_bones["spine"].parent = edit_bones["pelvis"]
    edit_bones["head"].parent = edit_bones["spine"]
    for side in ("L", "R"):
        edit_bones[f"upper_arm.{side}"].parent = edit_bones["spine"]
        edit_bones[f"lower_arm.{side}"].parent = edit_bones[f"upper_arm.{side}"]
        edit_bones[f"hand.{side}"].parent = edit_bones[f"lower_arm.{side}"]
        edit_bones[f"thigh.{side}"].parent = edit_bones["pelvis"]
        edit_bones[f"shin.{side}"].parent = edit_bones[f"thigh.{side}"]
        edit_bones[f"foot.{side}"].parent = edit_bones[f"shin.{side}"]
    bpy.ops.object.mode_set(mode="POSE")
    for pose_bone in rig.pose.bones:
        pose_bone.rotation_mode = "QUATERNION"
        pose_bone["normalized_pose_scale"] = True
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.select_set(False)
    return rig


def bone_for_character_object(obj: bpy.types.Object) -> str:
    name = obj.name
    if "UpperArm_L" in name:
        return "upper_arm.L"
    if "UpperArm_R" in name:
        return "upper_arm.R"
    if "LowerArm_L" in name:
        return "lower_arm.L"
    if "LowerArm_R" in name:
        return "lower_arm.R"
    if "Hand_L" in name:
        return "hand.L"
    if "Hand_R" in name:
        return "hand.R"
    if "Thigh_L" in name:
        return "thigh.L"
    if "Thigh_R" in name:
        return "thigh.R"
    if "Shin_L" in name:
        return "shin.L"
    if "Shin_R" in name:
        return "shin.R"
    if "Foot_L" in name:
        return "foot.L"
    if "Foot_R" in name:
        return "foot.R"
    if "Pelvis" in name:
        return "pelvis"
    if "Torso" in name:
        return "spine"
    if any(token in name for token in ("Head", "Hair", "Eye")):
        return "head"
    raise ValueError(f"no deform bone mapping for {name}")


def bind_character_meshes(
    character_objects: list[bpy.types.Object],
    rig: bpy.types.Object,
) -> dict[str, Any]:
    bindings: list[dict[str, Any]] = []
    for obj in character_objects:
        bone_name = bone_for_character_object(obj)
        group = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
        group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        modifier = obj.modifiers.new("BridgeBay_Canonical_Armature", type="ARMATURE")
        modifier.object = rig
        modifier.use_vertex_groups = True
        obj["bound_bone"] = bone_name
        obj["binding_mode"] = "rigid-weighted-stylized-piece"
        bindings.append(
            {
                "object": obj.name,
                "bone": bone_name,
                "vertices": len(obj.data.vertices),
                "weighted_vertices": len(obj.data.vertices),
                "armature_modifier": modifier.name,
            }
        )
    return {
        "mesh_objects": len(character_objects),
        "bound_mesh_objects": len(bindings),
        "all_vertices_weighted": all(item["vertices"] == item["weighted_vertices"] for item in bindings),
        "bindings": bindings,
    }


def replace_clearance_segments(
    target: bpy.types.Collection,
    system_root: bpy.types.Object,
    character_objects: list[bpy.types.Object],
    materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    """Shorten hidden joint ends without changing rig/contact endpoints."""

    work = INTERACTION_STATES["work"]["skeleton"]
    by_name = {obj.name: obj for obj in character_objects}
    replacements: list[bpy.types.Object] = []
    replacement_names = {
        f"{CONCEPT_ID}_LowerArm_L",
        f"{CONCEPT_ID}_LowerArm_R",
        f"{CONCEPT_ID}_Thigh_L",
        f"{CONCEPT_ID}_Thigh_R",
    }
    kept = [obj for obj in character_objects if obj.name not in replacement_names]
    for side in ("L", "R"):
        lower_name = f"{CONCEPT_ID}_LowerArm_{side}"
        thigh_name = f"{CONCEPT_ID}_Thigh_{side}"
        for object_name in (lower_name, thigh_name):
            obj = by_name[object_name]
            bpy.data.objects.remove(obj, do_unlink=True)

        elbow = Vector(work[f"elbow.{side}"])
        hand = Vector(work[f"hand.{side}"])
        lower_end = hand + (elbow - hand).normalized() * 0.12
        replacements.append(
            add_cylinder_between(
                target,
                system_root,
                name=lower_name,
                start=tuple(elbow),
                end=tuple(lower_end),
                radius=REFINED_CONCEPT["character"]["lower_arm_radius"] * 0.88,
                material_value=materials["character_body"],
                concept_id=CONCEPT_ID,
                role="lower-arm",
                group="character",
            )
        )

        hip = Vector(work[f"hip.{side}"])
        knee = Vector(work[f"knee.{side}"])
        thigh_start = hip + (knee - hip).normalized() * 0.12
        replacements.append(
            add_cylinder_between(
                target,
                system_root,
                name=thigh_name,
                start=tuple(thigh_start),
                end=tuple(knee),
                radius=REFINED_CONCEPT["character"]["thigh_radius"],
                material_value=materials["character_secondary"],
                concept_id=CONCEPT_ID,
                role="thigh",
                group="character",
            )
        )
    return kept + replacements


def desired_bone_matrix(
    rig: bpy.types.Object,
    bone_name: str,
    target_head: Vector,
    target_tail: Vector,
) -> Matrix:
    rest_bone = rig.data.bones[bone_name]
    rest_head = rest_bone.head_local.copy()
    rest_direction = (rest_bone.tail_local - rest_bone.head_local).normalized()
    target_direction = (target_tail - target_head).normalized()
    rotation = rest_direction.rotation_difference(target_direction).to_matrix().to_4x4()
    return Matrix.Translation(target_head) @ rotation @ Matrix.Translation(-rest_head) @ rest_bone.matrix_local


def apply_skeleton_pose(
    rig: bpy.types.Object,
    skeleton: dict[str, tuple[float, float, float]],
) -> None:
    definitions = bone_definitions(skeleton)
    for pose_bone in rig.pose.bones:
        pose_bone.matrix_basis = Matrix.Identity(4)
        pose_bone.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()
    for bone_name in BODY_BONE_ORDER:
        head, tail = definitions[bone_name]
        rig.pose.bones[bone_name].matrix = desired_bone_matrix(rig, bone_name, head, tail)
        rig.pose.bones[bone_name].scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()


def build_interaction_actions(
    scene: bpy.types.Scene,
    rig: bpy.types.Object,
    chair_root: bpy.types.Object,
) -> dict[str, Any]:
    rig.animation_data_create()
    rig_action = bpy.data.actions.new("BridgeBay_Interaction_Sequence_r02")
    rig.animation_data.action = rig_action
    chair_root.animation_data_create()
    chair_action = bpy.data.actions.new("BridgeBay_Chair_Travel_r02")
    chair_root.animation_data.action = chair_action

    in_y = REFINED_CONCEPT["chair_motion"]["in_center_y"]
    state_report: dict[str, Any] = {}
    for state_name in POSE_ORDER:
        state = INTERACTION_STATES[state_name]
        frame = state["frame"]
        scene.frame_set(frame)
        apply_skeleton_pose(rig, state["skeleton"])
        for pose_bone in rig.pose.bones:
            pose_bone.keyframe_insert(data_path="location", frame=frame, group=pose_bone.name)
            pose_bone.keyframe_insert(data_path="rotation_quaternion", frame=frame, group=pose_bone.name)
            pose_bone.keyframe_insert(data_path="scale", frame=frame, group=pose_bone.name)
        chair_root.location = (0.0, state["chair_center_y"] - in_y, 0.0)
        chair_root.keyframe_insert(data_path="location", frame=frame)
        if scene.timeline_markers.get(state_name) is None:
            scene.timeline_markers.new(state_name, frame=frame)
        marker = rig_action.pose_markers.new(state_name)
        marker.frame = frame
        state_report[state_name] = {
            "frame": frame,
            "chair_center_y": state["chair_center_y"],
            "pose_scale_unit": all(
                all(abs(float(value) - 1.0) <= 1.0e-7 for value in pose_bone.scale)
                for pose_bone in rig.pose.bones
            ),
        }

    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    return {
        "rig_action": rig_action.name,
        "chair_action": chair_action.name,
        "frame_range": [1, 75],
        "states": state_report,
    }


def set_group_visibility(system_collection: bpy.types.Collection, *, character_only: bool = False) -> None:
    for obj in system_collection.all_objects:
        if obj.type != "MESH":
            continue
        group = obj.get("validation_group", "")
        obj.hide_render = character_only and group != "character"


def work_contact_points() -> dict[str, tuple[float, float, float]]:
    work = INTERACTION_STATES["work"]["skeleton"]
    chair = REFINED_CONCEPT["chair"]
    return {
        "pelvis_seat": (work["pelvis"][0], work["pelvis"][1], chair["seat_top"]),
        "back_backrest": (work["spine"][0], chair["back_front_y"], work["spine"][2]),
        "left_foot_floor": (work["ankle.L"][0], work["ankle.L"][1] + 0.07, 0.0),
        "right_foot_floor": (work["ankle.R"][0], work["ankle.R"][1] + 0.07, 0.0),
        "left_hand_work": work["hand.L"],
        "right_hand_work": work["hand.R"],
    }


def bvh_tree(obj: bpy.types.Object, depsgraph: bpy.types.Depsgraph) -> BVHTree:
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    try:
        vertices = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
        polygons = [tuple(polygon.vertices) for polygon in mesh.polygons]
        return BVHTree.FromPolygons(vertices, polygons, all_triangles=False, epsilon=1.0e-7)
    finally:
        evaluated.to_mesh_clear()


def cross_system_bvh_report(
    system_collection: bpy.types.Collection,
) -> dict[str, Any]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    meshes = [obj for obj in system_collection.all_objects if obj.type == "MESH" and not obj.hide_render]
    characters = [obj for obj in meshes if obj.get("validation_group") == "character"]
    others = [obj for obj in meshes if obj.get("validation_group") in {"chair", "furniture"}]
    allowed_roles = {
        ("pelvis-seat-contact", "seat-contact-surface"),
        ("torso-back-contact", "back-contact-surface"),
        ("hand-work-contact", "keyboard-workpoint"),
        ("hand-work-contact", "keyboard-readability-detail"),
    }
    blockers: list[dict[str, Any]] = []
    intended_contacts: list[dict[str, Any]] = []
    tree_cache: dict[str, BVHTree] = {}
    for character in characters:
        tree_cache[character.name] = bvh_tree(character, depsgraph)
    for other in others:
        tree_cache[other.name] = bvh_tree(other, depsgraph)
    for character in characters:
        for other in others:
            overlaps = tree_cache[character.name].overlap(tree_cache[other.name])
            if not overlaps:
                continue
            record = {
                "character": character.name,
                "character_role": character.get("component_role", ""),
                "other": other.name,
                "other_role": other.get("component_role", ""),
                "triangle_pairs": len(overlaps),
            }
            role_pair = (record["character_role"], record["other_role"])
            if role_pair in allowed_roles:
                intended_contacts.append(record)
            else:
                blockers.append(record)
    return {
        "checked_character_objects": len(characters),
        "checked_furniture_chair_objects": len(others),
        "blocking_pair_count": len(blockers),
        "blocking_pairs": blockers,
        "intended_contact_triangle_pairs": intended_contacts,
        "policy": "adjacent character-piece overlaps excluded; inappropriate character/furniture/chair overlap must be zero",
    }


def interaction_bvh_report(
    scene: bpy.types.Scene,
    system_collection: bpy.types.Collection,
) -> dict[str, Any]:
    states: dict[str, Any] = {}
    blocking_states: list[str] = []
    for state_name in [name for name in POSE_ORDER if name != "stand_review"]:
        scene.frame_set(INTERACTION_STATES[state_name]["frame"])
        bpy.context.view_layer.update()
        report = cross_system_bvh_report(system_collection)
        states[state_name] = report
        if report["blocking_pair_count"]:
            blocking_states.append(state_name)
    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    return {
        "states": states,
        "blocking_state_count": len(blocking_states),
        "blocking_states": blocking_states,
        "all_interaction_states_clear": not blocking_states,
    }


def render_outputs(
    scene: bpy.types.Scene,
    system_collection: bpy.types.Collection,
    system_root: bpy.types.Object,
    chair_root: bpy.types.Object,
    cameras: dict[str, bpy.types.Object],
) -> dict[str, str]:
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    outputs: dict[str, str] = {}
    work_frame = INTERACTION_STATES["work"]["frame"]
    scene.frame_set(work_frame)
    set_group_visibility(system_collection, character_only=False)
    scene.camera = cameras["iso"]

    for orientation, matrix in (("o000", Matrix.Identity(4)), ("o090", ORIENTATION_MATRIX)):
        system_root.matrix_world = matrix
        bpy.context.view_layer.update()
        path_4x = RENDER_DIR / f"bridge-bay-selected_work-{orientation}_4x_{REVISION}.png"
        render(scene, path_4x, resolution=CAMERA["render_4x"])
        path_1x = path_4x.with_name(path_4x.name.replace("_4x_", "_1x_"))
        downsample_rgba_box(path_4x, path_1x, factor=4)
        outputs[f"work_{orientation}_4x"] = str(path_4x)
        outputs[f"work_{orientation}_1x"] = str(path_1x)
    system_root.matrix_world = Matrix.Identity(4)

    set_group_visibility(system_collection, character_only=True)
    scene.frame_set(INTERACTION_STATES["stand_review"]["frame"])
    for direction_name, angle in DIRECTIONS.items():
        system_root.matrix_world = rotation_about_center(angle)
        bpy.context.view_layer.update()
        path_4x = RENDER_DIR / f"bridge-bay-selected_character-{direction_name}_4x_{REVISION}.png"
        render(scene, path_4x, resolution=CAMERA["render_4x"])
        path_1x = path_4x.with_name(path_4x.name.replace("_4x_", "_1x_"))
        downsample_rgba_box(path_4x, path_1x, factor=4)
        outputs[f"character_{direction_name}_4x"] = str(path_4x)
        outputs[f"character_{direction_name}_1x"] = str(path_1x)
    system_root.matrix_world = Matrix.Identity(4)

    set_group_visibility(system_collection, character_only=False)
    scene.camera = cameras["iso"]
    for state_name in ("approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"):
        scene.frame_set(INTERACTION_STATES[state_name]["frame"])
        bpy.context.view_layer.update()
        path = RENDER_DIR / f"bridge-bay-selected_state-{state_name}_{REVISION}.png"
        render(scene, path, resolution=(720, 576))
        outputs[f"state_{state_name}"] = str(path)

    scene.frame_set(work_frame)
    for view_name in ("top", "front", "side"):
        scene.camera = cameras[view_name]
        path = RENDER_DIR / f"bridge-bay-selected_structure-{view_name}_{REVISION}.png"
        render(scene, path, resolution=(720, 720))
        outputs[f"structure_{view_name}"] = str(path)

    scene.camera = cameras["iso"]
    system_root.matrix_world = Matrix.Identity(4)
    chair_root.location.y = 0.0
    scene.frame_set(work_frame)
    bpy.context.view_layer.update()
    return outputs


def pose_scale_report(rig: bpy.types.Object, scene: bpy.types.Scene) -> dict[str, Any]:
    states: dict[str, Any] = {}
    all_unit = True
    for state_name in POSE_ORDER:
        scene.frame_set(INTERACTION_STATES[state_name]["frame"])
        scales = {
            bone.name: [round(float(value), 9) for value in bone.scale]
            for bone in rig.pose.bones
        }
        unit = all(all(abs(value - 1.0) <= 1.0e-7 for value in values) for values in scales.values())
        all_unit = all_unit and unit
        states[state_name] = {"all_unit": unit, "scales": scales}
    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    return {"all_states_unit": all_unit, "states": states}


def main() -> None:
    failures = validate_selected_spec()
    if failures:
        raise RuntimeError("Selected spec validation failed:\n" + "\n".join(failures))

    scene = create_scene()
    materials = make_materials(REFINED_CONCEPT)
    iso_camera = add_iso_camera(scene)
    cameras = {
        "iso": iso_camera,
        "top": add_aux_camera(scene, "B2_Top", (1.0, 1.0, 10.0), (1.0, 1.0, 0.0), 2.35),
        "front": add_aux_camera(scene, "B2_Front", (1.0, 7.0, 1.25), (1.0, 1.0, 1.05), 3.10),
        "side": add_aux_camera(scene, "B2_Side", (7.0, 1.0, 1.25), (1.0, 1.0, 1.05), 3.10),
    }
    system_collection = collection(scene, "TF_B_SELECTED_R02_SYSTEM")
    system_root = add_root(system_collection, "TF_B_Selected_System_Root", CONCEPT_ID)
    chair_root = add_root(system_collection, "TF_B_Selected_Chair_Travel_Root", CONCEPT_ID)
    chair_root.parent = system_root
    chair_root["travel_axis"] = "y"
    chair_root["travel_bu"] = REFINED_CONCEPT["chair_motion"]["travel_bu"]

    build_desk(system_collection, system_root, CONCEPT_ID, REFINED_CONCEPT, materials)
    add_refined_desk_details(system_collection, system_root, materials)
    add_refined_chair(system_collection, chair_root, materials)
    before_character = set(system_collection.all_objects)
    mesh_concept = deepcopy(REFINED_CONCEPT)
    mesh_concept["character"]["seated"].update(INTERACTION_STATES["work"]["skeleton"])
    build_seated_character(system_collection, system_root, CONCEPT_ID, mesh_concept, materials)
    character_objects = [
        obj
        for obj in system_collection.all_objects
        if obj not in before_character and obj.type == "MESH" and obj.get("validation_group") == "character"
    ]
    character_objects = replace_clearance_segments(system_collection, system_root, character_objects, materials)
    rig = create_bound_rig(system_collection, system_root)
    binding_report = bind_character_meshes(character_objects, rig)
    action_report = build_interaction_actions(scene, rig, chair_root)

    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    scene.camera = iso_camera
    set_group_visibility(system_collection, character_only=False)
    bpy.context.view_layer.update()
    bvh_report = interaction_bvh_report(scene, system_collection)
    outputs = render_outputs(scene, system_collection, system_root, chair_root, cameras)

    scene.render.resolution_x, scene.render.resolution_y = CAMERA["render_4x"]
    scene.render.resolution_percentage = 100
    scene.camera = iso_camera
    scene.frame_set(INTERACTION_STATES["stand_review"]["frame"])
    standing_ground = (1.0, 1.0, 0.0)
    standing_crown = (1.0, 1.0, STANDING_HEIGHT_BU)
    standing_pixels = abs(project(scene, standing_crown)[1] - project(scene, standing_ground)[1])
    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    contact_0 = {
        name: {"world": list(point), "pixel_1x": project(scene, point)}
        for name, point in work_contact_points().items()
    }
    contact_90 = {
        name: {"world": list(transform_point(point)), "pixel_1x": project(scene, transform_point(point))}
        for name, point in work_contact_points().items()
    }
    pose_scales = pose_scale_report(rig, scene)
    transform_report = mesh_transform_report(system_collection.all_objects)
    system_bounds = bounds_for([obj for obj in system_collection.all_objects if obj.type == "MESH"])

    scene.camera = iso_camera
    system_root.matrix_world = Matrix.Identity(4)
    chair_root.location.y = 0.0
    scene.frame_set(INTERACTION_STATES["work"]["frame"])
    set_group_visibility(system_collection, character_only=False)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    outputs["blend"] = str(BLEND_PATH)

    source_files = {
        "selected_spec": HERE / "bridge_bay_selected_spec.py",
        "selected_spec_tests": HERE / "test_bridge_bay_selected_spec.py",
        "builder": HERE / "build_bridge_bay_selected_refinement.py",
        "selection_record": HERE / "B_SELECTION_RECORD.md",
        "refinement_prompt": WORK_DIR / "prompts/3d/integrated-research-workstation-tf/bridge-bay-selected-refinement_r02.md",
        "source_r01_metadata": HERE / "concept-b_bridge-bay_r01.metadata.json",
        "source_r01_blend": HERE / "concept-b_bridge-bay_r01.blend",
        "lookdev_data_read_only": LOOKDEV_DIR / "common_lookdev_r2_data.py",
        "lookdev_approval_read_only": WORK_DIR / "approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml",
    }
    metadata = {
        "schema_version": SCHEMA_VERSION,
        "asset_id": "experimental/integrated-research-workstation/bridge-bay-selected",
        "revision": REVISION,
        "status": STATUS,
        "selection": {
            "source_concept": "B",
            "gate": "first-visual-choice",
            "record": str(HERE / SELECTION_SOURCE),
            "final_refined_visual_approval": "pending",
        },
        "authority_boundary": "no-P1-4B-4C-C0-R2-catalog-runtime-replacement",
        "hard_constraints": HARD_CONSTRAINTS,
        "projection": {
            "type": "orthographic-isometric-2to1",
            "tile_pixels_1x": [64, 32],
            "render_pixels_1x": list(CAMERA["render_1x"]),
            "render_pixels_4x": list(CAMERA["render_4x"]),
            "orthographic_scale": CAMERA["orthographic_scale"],
            "column_vector_pixels_1x": list(CAMERA["column_vector_pixels_1x"]),
            "row_vector_pixels_1x": list(CAMERA["row_vector_pixels_1x"]),
            "standing_anchor_projected_pixels_1x": standing_pixels,
            "camera_matrix": [round(float(value), 9) for row in iso_camera.matrix_world for value in row],
        },
        "rigid_orientation": {
            "formula": ["y", "2-x", "z"],
            "pivot": [1.0, 1.0, 0.0],
            "matrix": [list(row) for row in RIGID_TRANSFORM],
            "same_system_root": True,
            "manual_screen_offset": [0.0, 0.0],
        },
        "design": REFINED_CONCEPT,
        "interaction": {
            "path_o000": [[x, y, 0.0] for x, y in INTERACTION_PATH],
            "path_o090": [list(transform_point((x, y, 0.0))) for x, y in INTERACTION_PATH],
            "actions": action_report,
            "chair_travel": REFINED_CONCEPT["chair_motion"],
        },
        "contacts": {"o000": contact_0, "o090": contact_90},
        "contact_gaps_bu": all_contact_gaps(),
        "rig_and_binding": {
            "armature": rig.name,
            "total_bones": len(rig.data.bones),
            "deform_bones": len([bone for bone in rig.data.bones if bone.use_deform]),
            "expected_deform_bones": RIG_BONES["expected_deform_bones"],
            "binding": binding_report,
            "pose_scale": pose_scales,
            "normalized_transform_report": transform_report,
            "mesh_binding_status": "canonical-rig-bound-rigid-weighted-refined-candidate",
        },
        "collision_validation": bvh_report,
        "dimensions": {
            "system_world_bounds_work_o000": system_bounds,
            "seat_top_bu": REFINED_CONCEPT["chair"]["seat_top"],
            "desk_top_bu": REFINED_CONCEPT["desk"]["work_surface_top"],
            "desk_under_bu": REFINED_CONCEPT["desk"]["work_surface_under"],
            "keyboard_top_bu": REFINED_CONCEPT["desk"]["keyboard_top"],
            "chair_travel_bu": REFINED_CONCEPT["chair_motion"]["travel_bu"],
            "head_count": REFINED_CONCEPT["character"]["head_count"],
        },
        "outputs": outputs,
        "source_provenance": {
            key: {"path": str(path), "sha256": file_sha256(path)}
            for key, path in source_files.items()
        },
        "output_sha256": {key: file_sha256(Path(path)) for key, path in outputs.items()},
        "blender_version": bpy.app.version_string,
        "visual_vs_technical_approval": {
            "concept_visual_selection": "B selected",
            "refined_final_visual_approval": "pending",
            "technical_approval": "pending external validation script",
        },
    }
    METADATA_PATH.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": "generated", "blend": str(BLEND_PATH), "metadata": str(METADATA_PATH), "bvh_blocking_states": bvh_report["blocking_state_count"]}, indent=2))


if __name__ == "__main__":
    main()
