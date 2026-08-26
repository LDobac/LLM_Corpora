"""Run the P2 diagnostic against actual evaluated Blender meshes.

The script opens copies of approved inputs in memory, appends the approved P1
character mesh/rig, creates a diagnostic contact pose, records actual triangle
intersections, renders evidence, and exits without saving a .blend file.
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


SCRIPT_DIR = Path(__file__).resolve().parent
RESEARCH_DIR = SCRIPT_DIR.parent / "research-seat-pilot"
P1_BLEND = SCRIPT_DIR / "character-c_structure-pilot_r01.blend"
P1_MANIFEST = SCRIPT_DIR / "character-c_structure-pilot_r01.manifest.json"
C0_2X2_MODE = os.environ.get("C0_2X2_DIAGNOSTIC") == "1"
C0_2X2_DIR = SCRIPT_DIR.parent / "c0-research-seat-2x2"
C0_2X2_SPEC_REPORT = C0_2X2_DIR / "c0-research-seat_2x2-layout-spec_r01.json"
C0_BASE_REARWARD_OFFSET = (
    json.loads(C0_2X2_SPEC_REPORT.read_text(encoding="utf-8"))["measurements"]["selected_rearward_offset"]
    if C0_2X2_MODE
    else 0.0
)
SEAT_BLEND = (
    C0_2X2_DIR / "c0-research-seat_2x2_0deg-greybox_r01.blend"
    if C0_2X2_MODE
    else RESEARCH_DIR / "research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend"
)
OUTPUT_JSON = (
    C0_2X2_DIR / "c0-research-seat_2x2-character-contact-diagnostic_r01.json"
    if C0_2X2_MODE
    else SCRIPT_DIR / "character-c_seated-contact-blender-diagnostic_r01.json"
)
OUTPUT_RENDER = (
    C0_2X2_DIR / "c0-research-seat_2x2-character-contact-diagnostic_r01.png"
    if C0_2X2_MODE
    else SCRIPT_DIR / "character-c_seated-contact-blender-diagnostic_r01.png"
)

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_character_pilot_structure import mesh_signature, rig_signature


DESK_SHIFT_Y = 1.0 if C0_2X2_MODE else 0.0
CHAIR_SHIFT_Y = DESK_SHIFT_Y - C0_BASE_REARWARD_OFFSET if C0_2X2_MODE else 0.0
SEAT_SURFACE_Z = 0.8325
BACKREST_CONTACT_Y = 0.355 + CHAIR_SHIFT_Y
TABLETOP_EDGE_Y = 0.470 + DESK_SHIFT_Y
TABLETOP_BOTTOM_Z = 1.080
WORKPOINT = Vector((1.23, 0.47 + DESK_SHIFT_Y, 1.20))


def chair_y(value: float) -> float:
    return value + CHAIR_SHIFT_Y


def remove_collection(name: str) -> None:
    collection = bpy.data.collections.get(name)
    if collection is None:
        return
    for obj in list(collection.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(collection)


def append_character() -> tuple[bpy.types.Object, bpy.types.Object]:
    wanted = ["Character_C_Structure_Mesh", "Character_C_Structure_Rig"]
    with bpy.data.libraries.load(str(P1_BLEND), link=False) as (source, target):
        missing = [name for name in wanted if name not in source.objects]
        if missing:
            raise RuntimeError(f"P1 source is missing objects: {missing}")
        target.objects = wanted
    loaded = {obj.name: obj for obj in target.objects if obj is not None}
    for obj in loaded.values():
        if not obj.users_collection:
            bpy.context.scene.collection.objects.link(obj)
    return loaded["Character_C_Structure_Mesh"], loaded["Character_C_Structure_Rig"]


def world_to_rig(rig: bpy.types.Object, point: Vector) -> Vector:
    return rig.matrix_world.inverted() @ point


def set_bone_segment(
    rig: bpy.types.Object,
    name: str,
    head_world: Vector,
    tail_world: Vector,
) -> float:
    bone = rig.data.bones[name]
    pose_bone = rig.pose.bones[name]
    head = world_to_rig(rig, head_world)
    tail = world_to_rig(rig, tail_world)
    target_axis = tail - head
    rest_axis = bone.tail_local - bone.head_local
    if target_axis.length <= 1e-9 or rest_axis.length <= 1e-9:
        raise RuntimeError(f"Degenerate bone segment: {name}")
    rotation_delta = rest_axis.normalized().rotation_difference(target_axis.normalized())
    rotation = rotation_delta.to_matrix() @ bone.matrix_local.to_3x3().normalized()
    scale_y = target_axis.length / rest_axis.length
    pose_matrix = Matrix.Translation(head) @ rotation.to_4x4() @ Matrix.Diagonal((1.0, scale_y, 1.0, 1.0))
    pose_bone.matrix = pose_matrix
    return scale_y


def vertex_group_indices(mesh: bpy.types.Object) -> dict[str, set[int]]:
    result: dict[str, set[int]] = {group.name: set() for group in mesh.vertex_groups}
    names = {group.index: group.name for group in mesh.vertex_groups}
    for vertex in mesh.data.vertices:
        for membership in vertex.groups:
            if membership.weight > 0.5 and membership.group in names:
                result[names[membership.group]].add(vertex.index)
    return result


def evaluated_world_vertices(mesh: bpy.types.Object) -> list[Vector]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        return [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
    finally:
        evaluated.to_mesh_clear()


def group_bounds(mesh: bpy.types.Object, group: str, memberships: dict[str, set[int]]) -> dict[str, list[float]]:
    vertices = evaluated_world_vertices(mesh)
    selected = [vertices[index] for index in memberships[group]]
    return {
        "min": [min(point[axis] for point in selected) for axis in range(3)],
        "max": [max(point[axis] for point in selected) for axis in range(3)],
    }


def translate_bone_world(rig: bpy.types.Object, name: str, delta: Vector) -> None:
    pose_bone = rig.pose.bones[name]
    world_matrix = rig.matrix_world @ pose_bone.matrix
    pose_bone.matrix = rig.matrix_world.inverted() @ Matrix.Translation(delta) @ world_matrix


def align_group_center(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    bone_name: str,
    group_name: str,
    memberships: dict[str, set[int]],
    target_center: Vector,
) -> None:
    bpy.context.view_layer.update()
    bounds = group_bounds(mesh, group_name, memberships)
    center = Vector(tuple((bounds["min"][axis] + bounds["max"][axis]) / 2.0 for axis in range(3)))
    translate_bone_world(rig, bone_name, target_center - center)


def make_group_bvhs(mesh: bpy.types.Object, memberships: dict[str, set[int]]) -> dict[str, BVHTree]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coordinates = [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
        result: dict[str, BVHTree] = {}
        for group, indices in memberships.items():
            polygons = [
                list(triangle.vertices)
                for triangle in evaluated_mesh.loop_triangles
                if all(index in indices for index in triangle.vertices)
            ]
            if polygons:
                result[group] = BVHTree.FromPolygons(coordinates, polygons, all_triangles=True)
        return result
    finally:
        evaluated.to_mesh_clear()


def make_object_bvh(obj: bpy.types.Object) -> BVHTree:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coordinates = [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
        polygons = [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles]
        return BVHTree.FromPolygons(coordinates, polygons, all_triangles=True)
    finally:
        evaluated.to_mesh_clear()


def classify_furniture(obj: bpy.types.Object, chair_names: set[str], desk_names: set[str]) -> dict[str, str]:
    if obj.name.startswith("Tabletop_"):
        return {"system": "desk", "component": "tabletop"}
    if obj.name in chair_names:
        return {"system": "chair", "component": str(obj.get("component_role", "unknown"))}
    if obj.name in desk_names:
        if obj.name.startswith("D1_"):
            component = "drawer"
        elif "Column" in obj.name or "Foot" in obj.name or "Mount" in obj.name:
            component = "support"
        else:
            component = "desk-other"
        return {"system": "desk", "component": component}
    return {"system": "other", "component": "unknown"}


def rounded(value: float) -> float:
    return round(float(value), 9)


def sweep_additional_rearward_clearance(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    desk_objects: list[bpy.types.Object],
) -> dict[str, object] | None:
    if not C0_2X2_MODE:
        return None
    chair_root = bpy.data.objects["Chair_0deg_Root"]
    base_chair_matrix = chair_root.matrix_world.copy()
    base_rig_matrix = rig.matrix_world.copy()
    desk_trees = {obj.name: make_object_bvh(obj) for obj in desk_objects}

    def intersection_count(additional_offset: float) -> int:
        translation = Matrix.Translation((0.0, -additional_offset, 0.0))
        chair_root.matrix_world = translation @ base_chair_matrix
        rig.matrix_world = translation @ base_rig_matrix
        bpy.context.view_layer.update()
        character_tree = make_object_bvh(mesh)
        return sum(len(character_tree.overlap(tree)) for tree in desk_trees.values())

    samples: list[dict[str, float | int]] = []
    first_clear: float | None = None
    previous = 0.0
    for index in range(0, 81):
        additional = index * 0.01
        count = intersection_count(additional)
        if index % 5 == 0 or count == 0:
            samples.append({"additional_rearward_offset": rounded(additional), "triangle_overlap_pairs": count})
        if count == 0:
            first_clear = additional
            break
        previous = additional

    if first_clear is not None and first_clear > 0.0:
        refined_clear = first_clear
        start_milli = int(round(previous * 1000.0))
        end_milli = int(round(first_clear * 1000.0))
        for milli in range(start_milli, end_milli + 1):
            additional = milli / 1000.0
            count = intersection_count(additional)
            if count == 0:
                refined_clear = additional
                break
        first_clear = refined_clear

    chair_root.matrix_world = base_chair_matrix
    rig.matrix_world = base_rig_matrix
    bpy.context.view_layer.update()
    return {
        "method": "actual-evaluated-full-character-mesh-versus-all-desk-meshes",
        "base_rearward_offset": rounded(C0_BASE_REARWARD_OFFSET),
        "first_clear_additional_offset": rounded(first_clear) if first_clear is not None else None,
        "first_clear_total_rearward_offset": (
            rounded(C0_BASE_REARWARD_OFFSET + first_clear) if first_clear is not None else None
        ),
        "search_step_coarse": 0.01,
        "search_step_refined": 0.001,
        "search_limit_additional": 0.80,
        "samples": samples,
    }


def main() -> None:
    if not P1_BLEND.exists() or not SEAT_BLEND.exists():
        raise FileNotFoundError("Required approved source blend is missing")
    bpy.ops.wm.open_mainfile(filepath=str(SEAT_BLEND))
    chair_names = {obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH"}
    desk_names = {obj.name for obj in bpy.data.collections["MODEL_0DEG_GREYBOX"].objects if obj.type == "MESH"}
    remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")
    guides = bpy.data.collections.get("GUIDES_2X1_VALIDATION")
    if guides is not None:
        guides.hide_render = True

    mesh, rig = append_character()
    rig.matrix_world = Matrix.Translation((0.96, chair_y(0.51), 0.0)) @ Matrix.Rotation(math.pi, 4, "Z")
    mesh["diagnostic_only"] = True
    rig["diagnostic_only"] = True
    rig["pose_id"] = "seated-contact-diagnostic-not-approved"
    memberships = vertex_group_indices(mesh)

    scales: dict[str, float] = {}
    scales["pelvis"] = set_bone_segment(rig, "pelvis", Vector((0.96, chair_y(0.52), 0.6575)), Vector((0.96, chair_y(0.52), 1.0375)))
    align_group_center(mesh, rig, "pelvis", "pelvis", memberships, Vector((0.96, chair_y(0.52), 0.9575)))
    bpy.context.view_layer.update()
    pelvis_before = group_bounds(mesh, "pelvis", memberships)
    pelvis_delta_z = SEAT_SURFACE_Z - pelvis_before["min"][2]
    translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, pelvis_delta_z)))
    bpy.context.view_layer.update()

    spine_head = Vector((0.96, chair_y(0.52), 1.0375 + pelvis_delta_z))
    spine_tail = Vector((0.96, chair_y(0.50), 1.577129 + pelvis_delta_z))
    scales["spine"] = set_bone_segment(rig, "spine", spine_head, spine_tail)
    bpy.context.view_layer.update()
    torso_before = group_bounds(mesh, "spine", memberships)
    torso_center = Vector(tuple((torso_before["min"][axis] + torso_before["max"][axis]) / 2.0 for axis in range(3)))
    torso_target_center = Vector((0.96, torso_center.y, 1.2975 + pelvis_delta_z))
    translate_bone_world(rig, "spine", torso_target_center - torso_center)
    bpy.context.view_layer.update()
    torso_before = group_bounds(mesh, "spine", memberships)
    spine_delta_y = BACKREST_CONTACT_Y - torso_before["min"][1]
    translate_bone_world(rig, "spine", Vector((0.0, spine_delta_y, 0.0)))
    spine_head.y += spine_delta_y
    spine_tail.y += spine_delta_y
    bpy.context.view_layer.update()

    neck_tail = spine_tail + Vector((0.0, -0.004, 0.109927))
    scales["neck"] = set_bone_segment(rig, "neck", spine_tail, neck_tail)
    head_tail = neck_tail + Vector((0.0, 0.0, rig.data.bones["head"].length))
    scales["head"] = set_bone_segment(rig, "head", neck_tail, head_tail)
    align_group_center(mesh, rig, "head", "head", memberships, Vector((0.96, chair_y(0.50), 1.8685 + pelvis_delta_z)))

    leg_targets = {
        "L": {
            "hip": Vector((0.79, chair_y(0.54), 0.9725)),
            "knee": Vector((0.79, chair_y(0.84), 0.9725)),
            "ankle": Vector((0.79, chair_y(0.87), 0.14)),
            "toe": Vector((0.79, chair_y(1.07), 0.14)),
        },
        "R": {
            "hip": Vector((1.13, chair_y(0.54), 0.9725)),
            "knee": Vector((1.13, chair_y(0.84), 0.9725)),
            "ankle": Vector((1.13, chair_y(0.87), 0.14)),
            "toe": Vector((1.13, chair_y(1.07), 0.14)),
        },
    }
    foot_contact_deltas: dict[str, float] = {}
    for suffix, target in leg_targets.items():
        scales[f"thigh.{suffix}"] = set_bone_segment(rig, f"thigh.{suffix}", target["hip"], target["knee"])
        align_group_center(
            mesh,
            rig,
            f"thigh.{suffix}",
            f"thigh.{suffix}",
            memberships,
            (target["hip"] + target["knee"]) / 2.0,
        )
        scales[f"shin.{suffix}"] = set_bone_segment(rig, f"shin.{suffix}", target["knee"], target["ankle"])
        align_group_center(
            mesh,
            rig,
            f"shin.{suffix}",
            f"shin.{suffix}",
            memberships,
            (target["knee"] + target["ankle"]) / 2.0,
        )
        scales[f"foot.{suffix}"] = set_bone_segment(rig, f"foot.{suffix}", target["ankle"], target["toe"])
        align_group_center(
            mesh,
            rig,
            f"foot.{suffix}",
            f"foot.{suffix}",
            memberships,
            Vector((target["ankle"].x, (target["ankle"].y + target["toe"].y) / 2.0, 0.07)),
        )
        bpy.context.view_layer.update()
        foot_bounds = group_bounds(mesh, f"foot.{suffix}", memberships)
        delta_z = -foot_bounds["min"][2]
        foot_contact_deltas[suffix] = delta_z
        translate_bone_world(rig, f"foot.{suffix}", Vector((0.0, 0.0, delta_z)))

    shoulder_y = chair_y(0.51) + spine_delta_y
    arm_targets = {
        "L": {
            "shoulder": Vector((0.58, shoulder_y, 1.46 + pelvis_delta_z)),
            "elbow": Vector((0.70, chair_y(0.57), 1.27)),
            "wrist": Vector((0.84, chair_y(0.68), 1.20)),
            "hand_end": Vector((0.90, chair_y(0.75), 1.16)),
        },
        "R": {
            "shoulder": Vector((1.34, shoulder_y, 1.46 + pelvis_delta_z)),
            "elbow": Vector((1.22, chair_y(0.57), 1.27)),
            "wrist": Vector((1.08, chair_y(0.68), 1.20)),
            "hand_end": Vector((1.02, chair_y(0.75), 1.16)),
        },
    }
    for suffix, target in arm_targets.items():
        scales[f"upper_arm.{suffix}"] = set_bone_segment(rig, f"upper_arm.{suffix}", target["shoulder"], target["elbow"])
        align_group_center(
            mesh,
            rig,
            f"upper_arm.{suffix}",
            f"upper_arm.{suffix}",
            memberships,
            (target["shoulder"] + target["elbow"]) / 2.0,
        )
        scales[f"lower_arm.{suffix}"] = set_bone_segment(rig, f"lower_arm.{suffix}", target["elbow"], target["wrist"])
        align_group_center(
            mesh,
            rig,
            f"lower_arm.{suffix}",
            f"lower_arm.{suffix}",
            memberships,
            (target["elbow"] + target["wrist"]) / 2.0,
        )
        scales[f"hand.{suffix}"] = set_bone_segment(rig, f"hand.{suffix}", target["wrist"], target["hand_end"])
        align_group_center(
            mesh,
            rig,
            f"hand.{suffix}",
            f"hand.{suffix}",
            memberships,
            (target["wrist"] + target["hand_end"]) / 2.0,
        )
    bpy.context.view_layer.update()

    p1_manifest = json.loads(P1_MANIFEST.read_text(encoding="utf-8"))
    mesh_info = mesh_signature(mesh)
    rig_info = rig_signature(rig)

    bounds = {group: group_bounds(mesh, group, memberships) for group in memberships}
    contacts = {
        "pelvis_to_seat_surface_gap": rounded(bounds["pelvis"]["min"][2] - SEAT_SURFACE_Z),
        "back_to_backrest_surface_gap": rounded(bounds["spine"]["min"][1] - BACKREST_CONTACT_Y),
        "left_foot_floor_gap": rounded(bounds["foot.L"]["min"][2]),
        "right_foot_floor_gap": rounded(bounds["foot.R"]["min"][2]),
    }

    group_bvhs = make_group_bvhs(mesh, memberships)
    furniture = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj.name in chair_names | desk_names]
    furniture_bvhs = {obj.name: make_object_bvh(obj) for obj in furniture}
    collisions: list[dict[str, object]] = []
    for group, character_bvh in group_bvhs.items():
        for obj in furniture:
            overlap_count = len(character_bvh.overlap(furniture_bvhs[obj.name]))
            if overlap_count == 0:
                continue
            classification = classify_furniture(obj, chair_names, desk_names)
            allowed_contact = (
                (group == "pelvis" and classification == {"system": "chair", "component": "seat"})
                or (group == "spine" and classification == {"system": "chair", "component": "backrest"})
            )
            collisions.append(
                {
                    "character_group": group,
                    "character_material_role": (
                        "skin" if group in {"head", "hand.L", "hand.R"}
                        else "shoe" if group.startswith("foot.")
                        else "clothing"
                    ),
                    "furniture_object": obj.name,
                    **classification,
                    "triangle_overlap_pairs": overlap_count,
                    "allowed_contact_pair": allowed_contact,
                }
            )

    tabletop_collisions = [row for row in collisions if row["component"] == "tabletop"]
    other_desk_collisions = [row for row in collisions if row["system"] == "desk" and row["component"] != "tabletop"]
    unexpected_chair_collisions = [row for row in collisions if row["system"] == "chair" and not row["allowed_contact_pair"]]
    clothing_collisions = [row for row in collisions if row["character_material_role"] in {"clothing", "shoe"}]
    knee_actual_tabletop_intersection = any(
        row["character_group"].startswith(("thigh.", "shin.")) for row in tabletop_collisions
    )
    rearward_sweep = sweep_additional_rearward_clearance(
        mesh,
        rig,
        [obj for obj in furniture if obj.name in desk_names],
    )

    knee_top = max(leg_targets[side]["knee"].z for side in ("L", "R")) + 0.14
    knee_clearance = TABLETOP_BOTTOM_Z - knee_top
    arm_metrics: dict[str, dict[str, float | bool]] = {}
    for suffix in ("L", "R"):
        shoulder = arm_targets[suffix]["shoulder"]
        rest_reach = (
            rig.data.bones[f"upper_arm.{suffix}"].length
            + rig.data.bones[f"lower_arm.{suffix}"].length
            + 0.09
        )
        required = (WORKPOINT - shoulder).length
        hand_center = Vector(
            (
                (bounds[f"hand.{suffix}"]["min"][0] + bounds[f"hand.{suffix}"]["max"][0]) / 2.0,
                (bounds[f"hand.{suffix}"]["min"][1] + bounds[f"hand.{suffix}"]["max"][1]) / 2.0,
                (bounds[f"hand.{suffix}"]["min"][2] + bounds[f"hand.{suffix}"]["max"][2]) / 2.0,
            )
        )
        arm_metrics[suffix] = {
            "unscaled_maximum_reach": rounded(rest_reach),
            "shoulder_to_workpoint_distance": rounded(required),
            "unscaled_reach_margin": rounded(rest_reach - required),
            "current_hand_center_to_workpoint": rounded((WORKPOINT - hand_center).length),
            "unscaled_reach_pass": rest_reach >= required - 1e-6,
        }

    scene = bpy.context.scene
    scene["review_gate"] = "character-P2-diagnostic"
    scene["candidate_approved"] = False
    scene["source_files_modified"] = False
    scene.render.filepath = str(OUTPUT_RENDER)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)

    proxy_gap = TABLETOP_EDGE_Y - BACKREST_CONTACT_Y
    proxy_penetration = max(0.0, 0.400 - proxy_gap)
    proxy_clearance = max(0.0, proxy_gap - 0.400)
    result = {
        "schema_version": 1,
        "asset_id": (
            "pilot/c0-research-seat-2x2-character-contact-diagnostic"
            if C0_2X2_MODE
            else "pilot/character-c-3d-seated-contact-diagnostic"
        ),
        "gate": "C0-2x2-P2-regression-diagnostic" if C0_2X2_MODE else "character-P2-diagnostic",
        "status": "diagnostic-complete-user-decision-required",
        "source_integrity": {
            "P1_mesh_hash_matches_approved_manifest": mesh_info["sha256"] == p1_manifest["mesh"]["sha256"],
            "P1_rig_rest_hash_matches_approved_manifest": rig_info["rest_sha256"] == p1_manifest["rig"]["rest_sha256"],
            "source_blends_saved": False,
            "diagnostic_blend_saved": False,
            "seat_source": str(SEAT_BLEND),
        },
        "proxy_test": {
            "method": "approved-4C-planar-AABB-clearance-proxy",
            "P1_torso_depth": 0.400,
            "backrest_contact_surface_to_tabletop_edge_gap": rounded(proxy_gap),
            "proxy_penetration": rounded(proxy_penetration),
            "proxy_clearance": rounded(proxy_clearance),
            "result": "pass-proxy-clearance" if proxy_penetration <= 1e-6 else "fail-proxy-overlap",
            "is_actual_mesh_collision_result": False,
        },
        "diagnostic_pose": {
            "purpose": "contact-constrained-collision-diagnostic-not-an-approved-animation-pose",
            "contacts": contacts,
            "bone_length_scale": {name: rounded(value) for name, value in sorted(scales.items())},
            "foot_contact_translation": {name: rounded(value) for name, value in foot_contact_deltas.items()},
            "non_unit_bone_scale_count": sum(abs(value - 1.0) > 1e-5 for value in scales.values()),
        },
        "actual_mesh_test": {
            "method": "evaluated-Blender-mesh-BVH-triangle-intersection",
            "is_proxy_result": False,
            "triangle_overlap_pairs_measure_surface_intersection_not_penetration_volume": True,
            "all_intersections": collisions,
            "tabletop": tabletop_collisions,
            "other_desk": other_desk_collisions,
            "unexpected_chair": unexpected_chair_collisions,
            "clothing_and_shoe": clothing_collisions,
            "component_summary": {
                "torso_or_pelvis_intersects_tabletop": any(
                    row["character_group"] in {"spine", "pelvis"} for row in tabletop_collisions
                ),
                "knee_limb_groups_intersect_tabletop": any(
                    row["character_group"].startswith(("thigh.", "shin.")) for row in tabletop_collisions
                ),
                "lower_arms_intersect_tabletop": any(
                    row["character_group"].startswith("lower_arm.") for row in tabletop_collisions
                ),
                "hands_intersect_tabletop": any(
                    row["character_group"].startswith("hand.") for row in tabletop_collisions
                ),
                "upper_or_lower_arms_intersect_armrests": any(
                    row["component"] == "armrest"
                    and row["character_group"].startswith(("upper_arm.", "lower_arm."))
                    for row in unexpected_chair_collisions
                ),
                "pelvis_or_thighs_intersect_armrests": any(
                    row["component"] == "armrest"
                    and row["character_group"].startswith(("pelvis", "thigh."))
                    for row in unexpected_chair_collisions
                ),
                "clothing_or_shoes_have_unwanted_intersection": any(
                    not row["allowed_contact_pair"] for row in clothing_collisions
                ),
            },
            "actual_unwanted_collision": bool(tabletop_collisions or other_desk_collisions or unexpected_chair_collisions),
            "actual_desk_collision": bool(tabletop_collisions or other_desk_collisions),
            "actual_unexpected_chair_collision": bool(unexpected_chair_collisions),
        },
        "clearance_and_reach": {
            "knee_top_z": rounded(knee_top),
            "tabletop_bottom_z": TABLETOP_BOTTOM_Z,
            "knee_vertical_envelope_clearance": rounded(knee_clearance),
            "knee_vertical_envelope_pass": knee_clearance >= 0.10 - 1e-6,
            "knee_actual_mesh_tabletop_intersection": knee_actual_tabletop_intersection,
            "knee_tabletop_clearance": rounded(knee_clearance),
            "knee_clearance_pass": knee_clearance >= 0.10 - 1e-6,
            "arms": arm_metrics,
            "arm_mesh_intersections": [
                row for row in collisions
                if row["character_group"].startswith(("upper_arm.", "lower_arm.", "hand."))
            ],
        },
        "C0_2x2_additional_rearward_sweep": rearward_sweep,
        "diagnostic_limitations": [
            "This is an actual-mesh test of one contact-constrained diagnostic pose, not proof that every possible pose collides.",
            "The diagnostic pose requires non-unit bone-length scale and is not an approvable animation pose.",
            "Clothing means the P1 jacket, trouser and shoe geometry groups; formal clothing materials remain unapproved.",
            "BVH triangle-pair counts show intersecting surfaces and are not penetration-volume measurements.",
        ],
        "minimum_change_options": [
            {
                "id": "revise-P1-character-structure",
                "minimum_scope": "rework torso depth, pelvis/seat width fit, lower-limb reach and arm envelope while preserving 80px and the single-mesh/rig architecture",
                "invalidates": [
                    "P1 r01 structure approval",
                    "P1 mesh hash and standing four-direction evidence",
                    "all P2 diagnostics derived from P1 r01",
                ],
                "preserves": ["approved 4B furniture geometry", "approved 4C mannequin reference"],
            },
            {
                "id": "revise-C0-furniture-and-layout",
                "minimum_scope": "increase chair-to-desk clearance and revise seat height/width, armrests or desk supports for the approved P1 body envelope",
                "invalidates": [
                    "C0 research-seat furniture/layout boundary",
                    "4B approved research-seat pair evidence",
                    "4C mannequin contact and reach evidence",
                ],
                "preserves": ["P1 r01 character mesh, rig and standing directions"],
            },
            {
                "id": "revise-contact-or-pose-rules",
                "minimum_scope": "relax back contact, bilateral foot-floor contact or no-stretch pose rules, or introduce an explicit footrest/contact exception",
                "invalidates": [
                    "4C seated-contact approved scope",
                    "P2 contact-anchor assumptions",
                    "sit-idle/work animation contact validation",
                ],
                "preserves": ["P1 r01 standing structure", "C0 furniture geometry"],
            },
            {
                "id": "revise-proxy-definition-only",
                "minimum_scope": "replace the planar/AABB proxy with an actual-mesh narrow-phase rule",
                "valid_only_if": "actual Blender mesh intersections are absent",
                "current_disposition": "not-sufficient-because-this-diagnostic-pose-has-actual-mesh-intersections",
                "invalidates": ["4C conservative torso-plan proxy definition only"],
            },
        ],
        "outputs": {"render": OUTPUT_RENDER.name},
        "approval_boundary": (
            "C0-2x2-layout-regression-diagnosis-only-candidate-not-approved"
            if C0_2X2_MODE
            else "diagnosis-only-no-P1-4B-4C-or-P2-approval-change"
        ),
    }
    OUTPUT_JSON.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"P2_DIAGNOSTIC_STATUS={result['status']}")
    print(f"P2_ACTUAL_UNWANTED_COLLISION={result['actual_mesh_test']['actual_unwanted_collision']}")
    print(f"P2_DIAGNOSTIC_JSON={OUTPUT_JSON}")
    print(f"P2_DIAGNOSTIC_RENDER={OUTPUT_RENDER}")


if __name__ == "__main__":
    main()
