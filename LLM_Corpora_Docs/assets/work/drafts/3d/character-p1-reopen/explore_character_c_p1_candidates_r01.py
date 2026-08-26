"""Bounded P1 structure/envelope exploration against fixed C0 furniture."""
from __future__ import annotations

import importlib.util
import json
import math
import os
import tempfile
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
C0_DIR = HERE.parent / "c0-research-seat-2x2"
BASE_SCRIPT = HERE.parent / "character-pilot" / "diagnose_character_seated_contact_blender.py"
OUTPUT = HERE / "character-c_p1-bounded-exploration_r01.json"
CONTACT_TOL = 1e-5
SCALE_TOL = 1e-5

CANDIDATE_FAMILIES = [
    {"id": "A-chain", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.58, 0.78], "torso_xy": [0.72, 0.88], "thigh_cross": 0.62},
    {"id": "B-hip", "hip_z_delta": -0.10, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.64, 0.82], "torso_xy": [0.78, 0.90], "thigh_cross": 0.68},
    {"id": "C-balanced", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.57, 0.80], "torso_xy": [0.75, 0.89], "thigh_cross": 0.65},
    {"id": "D-clearance", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.54, 0.72], "torso_xy": [0.68, 0.84], "thigh_cross": 0.55},
    {"id": "E-chain-soft", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.64, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "F-balanced-soft", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.62, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "G-clearance-soft", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.62, 0.84], "torso_xy": [0.82, 0.92], "thigh_cross": 0.75},
    {"id": "H-chain-opt59", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.59, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "H-chain-opt58", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.58, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "I-balanced-opt59", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.59, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "I-balanced-opt58", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.58, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "J-clearance-opt59", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.59, 0.84], "torso_xy": [0.82, 0.92], "thigh_cross": 0.75},
    {"id": "J-clearance-opt58", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.58, 0.84], "torso_xy": [0.82, 0.92], "thigh_cross": 0.75},
    {"id": "K-chain-opt61", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.61, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "K-chain-opt60", "hip_z_delta": 0.0, "foot_forward_BU": 0.0, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.60, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "L-balanced-opt61", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.61, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "L-balanced-opt60", "hip_z_delta": -0.05, "foot_forward_BU": 0.10, "chain_margin_BU": 0.025,
     "thigh_ratio": 0.47, "pelvis_xy": [0.60, 0.86], "torso_xy": [0.84, 0.94], "thigh_cross": 0.80},
    {"id": "M-clearance-opt61", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.61, 0.84], "torso_xy": [0.82, 0.92], "thigh_cross": 0.75},
    {"id": "M-clearance-opt60", "hip_z_delta": -0.08, "foot_forward_BU": 0.05, "chain_margin_BU": 0.04,
     "thigh_ratio": 0.48, "pelvis_xy": [0.60, 0.84], "torso_xy": [0.82, 0.92], "thigh_cross": 0.75},
]
ROOT_VALUES = [-0.15, -0.10, -0.05, 0.0, 0.05, 0.10, 0.15]
YAW_VALUES = [-15, 0, 15]


def rounded(value):
    return round(float(value), 12)


def v3(value):
    return [rounded(axis) for axis in value]


def vertex_group_indices(mesh):
    names = {group.index: group.name for group in mesh.vertex_groups}
    result = {name: set() for name in names.values()}
    for vertex in mesh.data.vertices:
        for member in vertex.groups:
            if member.weight > 0.5 and member.group in names:
                result[names[member.group]].add(vertex.index)
    return result


def capture_snapshot(mesh, memberships):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coords = [(evaluated.matrix_world @ vertex.co).copy() for vertex in evaluated_mesh.vertices]
        groups = {group: [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles
                          if all(index in indices for index in triangle.vertices)]
                  for group, indices in memberships.items()}
        return {"coords": coords, "group_polys": groups}
    finally:
        evaluated.to_mesh_clear()


def group_bounds(snapshot, memberships, group):
    points = [snapshot["coords"][index] for index in memberships[group]]
    return {"min": Vector(tuple(min(point[axis] for point in points) for axis in range(3))),
            "max": Vector(tuple(max(point[axis] for point in points) for axis in range(3)))}


def capture_chairs(base):
    names = sorted(obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH")
    result = {}
    for name in names:
        obj = bpy.data.objects[name]
        depsgraph = bpy.context.evaluated_depsgraph_get()
        evaluated = obj.evaluated_get(depsgraph)
        evaluated_mesh = evaluated.to_mesh()
        try:
            evaluated_mesh.calc_loop_triangles()
            result[name] = {
                "coords": [(evaluated.matrix_world @ vertex.co).copy() for vertex in evaluated_mesh.vertices],
                "polys": [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles],
                "component": base.classify_furniture(obj, set(names), set())["component"],
            }
        finally:
            evaluated.to_mesh_clear()
    return result


def collision_rows(snapshot, chairs):
    chair_trees = {name: BVHTree.FromPolygons(row["coords"], row["polys"], all_triangles=True)
                   for name, row in chairs.items()}
    rows = []
    for group, polys in sorted(snapshot["group_polys"].items()):
        if not polys:
            continue
        tree = BVHTree.FromPolygons(snapshot["coords"], polys, all_triangles=True)
        for name, chair in sorted(chairs.items()):
            overlap = tree.overlap(chair_trees[name])
            if not overlap:
                continue
            allowed = ((group == "pelvis" and chair["component"] == "seat") or
                       (group == "spine" and chair["component"] == "backrest"))
            if not allowed:
                rows.append({"pair": f"{group}|{name}", "triangle_pairs": len(overlap)})
    return rows


def solve_knee(hip, ankle, thigh_length, shin_length, bend_sign=1.0):
    axis = ankle - hip
    distance = axis.length
    if distance > thigh_length + shin_length + 1e-8 or distance < abs(thigh_length - shin_length) - 1e-8:
        return None
    direction = axis / distance
    along = (thigh_length * thigh_length - shin_length * shin_length + distance * distance) / (2.0 * distance)
    height = math.sqrt(max(0.0, thigh_length * thigh_length - along * along))
    perpendicular = Vector((0.0, -direction.z, direction.y)).normalized()
    return hip + direction * along + perpendicular * height * bend_sign


def clone_objects(rig_source, mesh_source, tag):
    rig = rig_source.copy()
    rig.data = rig_source.data.copy()
    rig.name = f"P1Explore_Rig_{tag}"
    rig.animation_data_clear()
    mesh = mesh_source.copy()
    mesh.data = mesh_source.data.copy()
    mesh.name = f"P1Explore_Mesh_{tag}"
    mesh.animation_data_clear()
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.scene.collection.objects.link(mesh)
    for modifier in mesh.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    if mesh_source.parent == rig_source:
        mesh.parent = rig
        mesh.matrix_parent_inverse = mesh_source.matrix_parent_inverse.copy()
    mesh.matrix_world = mesh_source.matrix_world.copy()
    rig.matrix_world = rig_source.matrix_world.copy()
    bpy.context.view_layer.update()
    return rig, mesh


def remove_objects(rig, mesh):
    mesh_data, rig_data = mesh.data, rig.data
    bpy.data.objects.remove(mesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    if mesh_data.users == 0:
        bpy.data.meshes.remove(mesh_data)
    if rig_data.users == 0:
        bpy.data.armatures.remove(rig_data)


def scale_group_local(mesh, memberships, group, scale_x, scale_y, scale_z=1.0):
    indices = memberships[group]
    center = sum((mesh.data.vertices[index].co for index in indices), Vector()) / len(indices)
    for index in indices:
        delta = mesh.data.vertices[index].co - center
        mesh.data.vertices[index].co = center + Vector((delta.x * scale_x, delta.y * scale_y, delta.z * scale_z))


def mutate_structure(rig, mesh, memberships, config):
    old_matrices = {name: rig.data.bones[name].matrix_local.copy()
                    for name in ("thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R")}
    old_lengths = {name: rig.data.bones[name].length for name in old_matrices}
    hip_z = 0.82 + config["hip_z_delta"]
    ankle_z = 0.14
    seated_vertical = (0.9725 + config["hip_z_delta"]) - ankle_z
    seated_distance = math.sqrt(seated_vertical * seated_vertical + config["foot_forward_BU"] ** 2)
    chain_total = seated_distance + config["chain_margin_BU"]
    thigh_length = chain_total * config["thigh_ratio"]
    shin_length = chain_total - thigh_length

    targets = {}
    for side, suffix, x in (("L", "L", -0.17), ("R", "R", 0.17)):
        hip = Vector((x, 0.01, hip_z))
        ankle = Vector((x, -0.01, ankle_z))
        knee = solve_knee(hip, ankle, thigh_length, shin_length, bend_sign=-1.0)
        if knee is None:
            raise RuntimeError(f"Standing rest chain infeasible: {config['id']}")
        old_foot = rig.data.bones[f"foot.{suffix}"]
        foot_direction = (old_foot.tail_local - old_foot.head_local).normalized()
        targets[f"thigh.{suffix}"] = (hip, knee)
        targets[f"shin.{suffix}"] = (knee, ankle)
        targets[f"foot.{suffix}"] = (ankle, ankle + foot_direction * old_foot.length)

    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, tail) in targets.items():
        bone = rig.data.edit_bones[name]
        bone.head = head
        bone.tail = tail
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()

    for name in old_matrices:
        new_matrix = rig.data.bones[name].matrix_local.copy()
        cross = config["thigh_cross"] if name.startswith("thigh.") else 1.0
        length_scale = rig.data.bones[name].length / old_lengths[name]
        transform = new_matrix @ Matrix.Diagonal((cross, length_scale, cross, 1.0)) @ old_matrices[name].inverted()
        for index in memberships[name]:
            mesh.data.vertices[index].co = transform @ mesh.data.vertices[index].co

    scale_group_local(mesh, memberships, "pelvis", config["pelvis_xy"][0], config["pelvis_xy"][1])
    scale_group_local(mesh, memberships, "spine", config["torso_xy"][0], config["torso_xy"][1])
    mesh.data.update()
    bpy.context.view_layer.update()
    return {"thigh_length_BU": rounded(thigh_length), "shin_length_BU": rounded(shin_length),
            "chain_total_BU": rounded(chain_total), "standing_hip_z_BU": rounded(hip_z),
            "seated_target_distance_BU": rounded(seated_distance)}


def apply_pose(base, rig, mesh, memberships, root_x, yaw_deg, config, structure):
    initial = rig.matrix_world.copy()
    rig.matrix_world = Matrix.Translation((root_x, 0.0, 0.0)) @ initial
    bpy.context.view_layer.update()
    pelvis_bounds = base.group_bounds(mesh, "pelvis", memberships)
    center = Vector(tuple((pelvis_bounds["min"][axis] + pelvis_bounds["max"][axis]) / 2 for axis in range(3)))
    pelvis = rig.pose.bones["pelvis"]
    world = rig.matrix_world @ pelvis.matrix
    rotation = Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
    pelvis.matrix = rig.matrix_world.inverted() @ Matrix.Translation(center) @ rotation @ Matrix.Translation(-center) @ world
    bpy.context.view_layer.update()
    pelvis_gap = base.group_bounds(mesh, "pelvis", memberships)["min"][2] - base.SEAT_SURFACE_Z
    base.translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, -pelvis_gap)))
    bpy.context.view_layer.update()
    back_gap = base.group_bounds(mesh, "spine", memberships)["min"][1] - base.BACKREST_CONTACT_Y
    base.translate_bone_world(rig, "spine", Vector((0.0, -back_gap, 0.0)))
    bpy.context.view_layer.update()

    leg_targets = {}
    for suffix in ("L", "R"):
        hip = rig.matrix_world @ rig.pose.bones[f"thigh.{suffix}"].head
        ankle = Vector((hip.x, hip.y + config["foot_forward_BU"], 0.14))
        knee = solve_knee(hip, ankle, structure["thigh_length_BU"], structure["shin_length_BU"], bend_sign=1.0)
        if knee is None:
            return None
        thigh_scale = base.set_bone_segment(rig, f"thigh.{suffix}", hip, knee)
        shin_scale = base.set_bone_segment(rig, f"shin.{suffix}", knee, ankle)
        foot_length = rig.data.bones[f"foot.{suffix}"].length
        toe = ankle + Vector((0.0, foot_length, 0.0))
        foot_scale = base.set_bone_segment(rig, f"foot.{suffix}", ankle, toe)
        bpy.context.view_layer.update()
        bounds = base.group_bounds(mesh, f"foot.{suffix}", memberships)
        base.translate_bone_world(rig, f"foot.{suffix}", Vector((0.0, 0.0, -bounds["min"][2])))
        leg_targets[suffix] = {"hip": v3(hip), "knee": v3(knee), "ankle": v3(ankle),
                               "scales": [rounded(thigh_scale), rounded(shin_scale), rounded(foot_scale)]}
    bpy.context.view_layer.update()
    return leg_targets


os.environ["C0_2X2_DIAGNOSTIC"] = "1"
spec = importlib.util.spec_from_file_location("p1_explore_base", BASE_SCRIPT)
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
temp = Path(tempfile.gettempdir()) / "llm-corpora-p1-explore"
temp.mkdir(exist_ok=True)
base.OUTPUT_JSON = temp / "baseline.json"
base.OUTPUT_RENDER = temp / "baseline.png"
base.main()
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")

source_mesh = bpy.data.objects["Character_C_Structure_Mesh"]
source_rig = bpy.data.objects["Character_C_Structure_Rig"]
for bone in source_rig.pose.bones:
    bone.scale = Vector((1.0, 1.0, 1.0))
bpy.context.view_layer.update()
source_memberships = vertex_group_indices(source_mesh)
chairs = capture_chairs(base)

results = []
for config in CANDIDATE_FAMILIES:
    template_rig, template_mesh = clone_objects(source_rig, source_mesh, f"{config['id']}_template")
    memberships = vertex_group_indices(template_mesh)
    structure = mutate_structure(template_rig, template_mesh, memberships, config)
    best = None
    for root_x in ROOT_VALUES:
        for yaw_deg in YAW_VALUES:
            rig, mesh = clone_objects(template_rig, template_mesh, f"{config['id']}_{root_x}_{yaw_deg}")
            candidate_memberships = vertex_group_indices(mesh)
            leg_targets = apply_pose(base, rig, mesh, candidate_memberships, root_x, yaw_deg, config, structure)
            if leg_targets is None:
                remove_objects(rig, mesh)
                continue
            snapshot = capture_snapshot(mesh, candidate_memberships)
            rows = collision_rows(snapshot, chairs)
            pelvis = group_bounds(snapshot, candidate_memberships, "pelvis")
            spine = group_bounds(snapshot, candidate_memberships, "spine")
            left_foot = group_bounds(snapshot, candidate_memberships, "foot.L")
            right_foot = group_bounds(snapshot, candidate_memberships, "foot.R")
            contacts = {"pelvis_seat": rounded(pelvis["min"].z - base.SEAT_SURFACE_Z),
                        "back_backrest": rounded(spine["min"].y - base.BACKREST_CONTACT_Y),
                        "left_foot_floor": rounded(left_foot["min"].z),
                        "right_foot_floor": rounded(right_foot["min"].z)}
            scales = {bone.name: v3(bone.scale) for bone in rig.pose.bones}
            scale_pass = all(all(abs(axis - 1.0) <= SCALE_TOL for axis in value) for value in scales.values())
            score = (len(rows), sum(row["triangle_pairs"] for row in rows),
                     abs(contacts["left_foot_floor"]) + abs(contacts["right_foot_floor"]), abs(root_x), abs(yaw_deg))
            record = {"root_X_BU": root_x, "yaw_deg": yaw_deg, "collision_pairs": len(rows),
                      "triangle_pairs": sum(row["triangle_pairs"] for row in rows),
                      "pairs": rows, "contacts": contacts, "scale_pass": scale_pass,
                      "leg_targets": leg_targets}
            if best is None or score < best[0]:
                best = (score, record)
            remove_objects(rig, mesh)
    results.append({"config": config, "structure": structure, "best": best[1] if best else None})
    remove_objects(template_rig, template_mesh)

report = {"schema_version": 1, "status": "bounded-coarse-exploration-complete",
          "pose_grid": {"root_X_BU": ROOT_VALUES, "yaw_deg": YAW_VALUES},
          "candidate_families": results,
          "approval_boundary": "diagnostic-only-no-P1-P2-approval-or-fixed-input-change"}
OUTPUT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P1_EXPLORE_OUTPUT={OUTPUT}")
for row in results:
    print(f"P1_EXPLORE_{row['config']['id']}={row['best']['collision_pairs'] if row['best'] else 'none'}")
