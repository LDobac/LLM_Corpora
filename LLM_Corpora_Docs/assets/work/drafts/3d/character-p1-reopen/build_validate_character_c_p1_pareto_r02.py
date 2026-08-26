"""Build and validate three unapproved P1 structure/envelope Pareto candidates.

Approved sources are opened read-only and never overwritten. Candidate blends,
renders, and diagnostics stay inside the P1 reopen draft directory.
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import math
import os
import struct
import tempfile
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
EXPANDED = os.environ.get("P1_EXPANDED_R03") == "1"
CONNECTED = os.environ.get("P1_CONNECTED_R04") == "1"
REVISION = "r04" if CONNECTED else "r03" if EXPANDED else "r02"
P1_DIR = HERE.parent / "character-pilot"
C0_DIR = HERE.parent / "c0-research-seat-2x2"
P1 = P1_DIR / "character-c_structure-pilot_r01.blend"
C0_0 = C0_DIR / "c0-research-seat_2x2_0deg-greybox_r01.blend"
C0_90 = C0_DIR / "c0-research-seat_2x2_90deg-greybox_r01.blend"
BASE_SCRIPT = P1_DIR / "diagnose_character_seated_contact_blender.py"
BUILDER_SCRIPT = P1_DIR / "build_character_pilot_structure.py"
OUTPUT = HERE / f"character-c_p1-pareto-validation_{REVISION}.json"
METADATA = HERE / f"character-c_p1-pareto-validation_{REVISION}.metadata.json"
TEMP = Path(tempfile.gettempdir()) / f"llm-corpora-p1-pareto-{REVISION}"
TEMP.mkdir(exist_ok=True)

CONTACT_TOL = 1e-5
SCALE_TOL = 1e-5
GEOMETRY_TOL = 1e-6
JOINT_SEAM_TOL = 0.002
COARSE = os.environ.get("P1_R02_COARSE") == "1"
ROOT_VALUES = ([-0.15, -0.10, -0.05, 0.0, 0.05, 0.10, 0.15] if COARSE else
               [round(-0.15 + index * 0.01, 2) for index in range(31)])
YAW_VALUES = ([-30, -15, 0, 15, 30] if COARSE else list(range(-45, 46, 5)))
WORKPOINT_STEP = 0.01
RIGID = Matrix(((0.0, 1.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 2.0),
                (0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0)))
RIGID_INV = RIGID.inverted()

CANDIDATES = [
    {"id": "A-chain", "label": "moderate lowered seated hip", "hip_z_delta": 0.0,
     "standing_hip_z_BU": 0.820, "pelvis_envelope_z_shift_BU": 0.150,
     "foot_forward_BU": 0.15, "chain_total_BU": 0.740, "thigh_ratio": 0.48,
     "pelvis_xy": [0.60, 0.86], "torso_xy": [0.84, 0.94],
     "thigh_cross": 0.80, "shin_cross": 0.85, "foot_xyz": [0.85, 0.85, 0.85]},
    {"id": "B-balanced", "label": "balanced lowered seated hip", "hip_z_delta": 0.0,
     "standing_hip_z_BU": 0.820, "pelvis_envelope_z_shift_BU": 0.200,
     "foot_forward_BU": 0.20, "chain_total_BU": 0.720, "thigh_ratio": 0.48,
     "pelvis_xy": [0.60, 0.84], "torso_xy": [0.82, 0.92],
     "thigh_cross": 0.75, "shin_cross": 0.75, "foot_xyz": [0.75, 0.80, 0.75]},
    {"id": "C-clearance", "label": "compact lowered seated hip", "hip_z_delta": 0.0,
     "standing_hip_z_BU": 0.820, "pelvis_envelope_z_shift_BU": 0.250,
     "foot_forward_BU": 0.25, "chain_total_BU": 0.700, "thigh_ratio": 0.49,
     "pelvis_xy": [0.58, 0.82], "torso_xy": [0.80, 0.90],
     "thigh_cross": 0.70, "shin_cross": 0.65, "foot_xyz": [0.65, 0.75, 0.65]},
]
if EXPANDED:
    CANDIDATES = [
        {"id": "D-minimal", "label": "minimal envelope return", "hip_z_delta": 0.0,
         "standing_hip_z_BU": 0.900, "standing_hip_y_delta_BU": 0.05,
         "pelvis_envelope_z_shift_BU": 0.08, "pelvis_envelope_y_shift_BU": 0.05,
         "foot_forward_BU": 0.42, "chain_total_BU": 0.93, "thigh_ratio": 0.45,
         "pelvis_xy": [0.52, 0.48], "torso_xyz": [0.42, 0.68, 0.75], "torso_z_shift_BU": 0.08,
         "spine_pose_z_BU": 0.08, "hip_pose_forward_BU": 0.27, "hip_pose_down_BU": 0.05,
         "thigh_cross": 0.42, "shin_cross": 0.55, "foot_xyz": [0.65, 0.70, 0.65]},
        {"id": "E-balanced", "label": "balanced envelope return", "hip_z_delta": 0.0,
         "standing_hip_z_BU": 0.900, "standing_hip_y_delta_BU": 0.05,
         "pelvis_envelope_z_shift_BU": 0.08, "pelvis_envelope_y_shift_BU": 0.05,
         "foot_forward_BU": 0.42, "chain_total_BU": 0.94, "thigh_ratio": 0.45,
         "pelvis_xy": [0.50, 0.46], "torso_xyz": [0.40, 0.66, 0.73], "torso_z_shift_BU": 0.08,
         "spine_pose_z_BU": 0.08, "hip_pose_forward_BU": 0.27, "hip_pose_down_BU": 0.05,
         "thigh_cross": 0.38, "shin_cross": 0.50, "foot_xyz": [0.625, 0.675, 0.625]},
        {"id": "F-safe", "label": "clearance envelope", "hip_z_delta": 0.0,
         "standing_hip_z_BU": 0.900, "standing_hip_y_delta_BU": 0.05,
         "pelvis_envelope_z_shift_BU": 0.08, "pelvis_envelope_y_shift_BU": 0.05,
         "foot_forward_BU": 0.42, "chain_total_BU": 0.95, "thigh_ratio": 0.45,
         "pelvis_xy": [0.48, 0.45], "torso_xyz": [0.38, 0.65, 0.72], "torso_z_shift_BU": 0.08,
         "spine_pose_z_BU": 0.08, "hip_pose_forward_BU": 0.27, "hip_pose_down_BU": 0.05,
         "thigh_cross": 0.35, "shin_cross": 0.45, "foot_xyz": [0.60, 0.65, 0.60]},
    ]
if CONNECTED:
    CANDIDATES = [
        {
            "id": "G-connected-human",
            "label": "coherent connected human silhouette",
            "hip_z_delta": 0.0,
            "standing_hip_z_BU": 1.070,
            "standing_hip_y_delta_BU": 0.0,
            "pelvis_envelope_z_shift_BU": 0.300,
            "pelvis_envelope_y_shift_BU": -0.010,
            "foot_forward_BU": 0.420,
            "chain_total_BU": 0.932,
            "thigh_ratio": 0.45,
            "pelvis_xy": [0.52, 0.48],
            "torso_xyz": [0.90, 1.35, 0.78],
            "torso_z_shift_BU": 0.080,
            "seated_pelvis_forward_BU": 0.240,
            "spine_pose_z_BU": 0.218,
            "hip_pose_forward_BU": 0.0,
            "hip_pose_down_BU": 0.0,
            "thigh_cross": 0.42,
            "shin_cross": 0.55,
            "thigh_lateral_profile": [[0.0, 1.30], [0.35, 1.36], [0.80, 1.28], [1.0, 1.18]],
            "shin_lateral_profile": [[0.0, 1.00], [0.35, 1.16], [0.75, 1.02], [1.0, 0.88]],
            "leg_joint_head_overlap_BU": 0.002,
            "leg_joint_tail_overlap_BU": 0.050,
            "seated_thigh_knee_inset_BU": 0.020,
            "seated_shin_knee_inset_BU": 0.080,
            "foot_xyz": [0.65, 0.70, 0.65],
            "design_intent": {
                "standing_rest": "straight connected leg chain instead of crouched elongated legs",
                "body": "preserve broad rounded adult C silhouette and overlap every visible joint",
                "seated": "pelvis-seat, back-backrest, bilateral foot-floor, and bilateral work reach",
            },
        }
    ]


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rounded(value):
    return round(float(value), 12)


def v3(value):
    return [rounded(axis) for axis in value]


def stable_hash(value) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest().upper()


def geometry_hash(coords, polys, decimals=9):
    result = hashlib.sha256()
    for point in coords:
        for value in point:
            result.update(struct.pack("<d", round(float(value), decimals)))
    for poly in polys:
        result.update(struct.pack("<I", len(poly)))
        for index in poly:
            result.update(struct.pack("<I", int(index)))
    return result.hexdigest().upper()


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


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
    data = evaluated.to_mesh()
    try:
        data.calc_loop_triangles()
        coords = [(evaluated.matrix_world @ vertex.co).copy() for vertex in data.vertices]
        faces = [list(triangle.vertices) for triangle in data.loop_triangles]
        groups = {group: [list(triangle.vertices) for triangle in data.loop_triangles
                          if all(index in indices for index in triangle.vertices)]
                  for group, indices in memberships.items()}
        return {"coords": coords, "faces": faces, "group_polys": groups,
                "vertex_count": len(coords), "triangle_count": len(faces)}
    finally:
        evaluated.to_mesh_clear()


def transformed_snapshot(snapshot, matrix):
    return {**snapshot, "coords": [(matrix @ point).copy() for point in snapshot["coords"]]}


def group_bounds(snapshot, memberships, group):
    points = [snapshot["coords"][index] for index in memberships[group]]
    return {"min": Vector(tuple(min(point[axis] for point in points) for axis in range(3))),
            "max": Vector(tuple(max(point[axis] for point in points) for axis in range(3)))}


def capture_chairs(base, collection_name):
    names = sorted(obj.name for obj in bpy.data.collections[collection_name].objects if obj.type == "MESH")
    result = {}
    for name in names:
        obj = bpy.data.objects[name]
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        data = evaluated.to_mesh()
        try:
            data.calc_loop_triangles()
            coords = [(evaluated.matrix_world @ vertex.co).copy() for vertex in data.vertices]
            polys = [list(triangle.vertices) for triangle in data.loop_triangles]
            result[name] = {"coords": coords, "polys": polys,
                            "component": base.classify_furniture(obj, set(names), set()),
                            "hash": geometry_hash(coords, polys)}
            result[name]["component"] = result[name]["component"]["component"]
        finally:
            evaluated.to_mesh_clear()
    return result


def transformed_chairs(chairs, matrix):
    return {name: {**row, "coords": [(matrix @ point).copy() for point in row["coords"]]}
            for name, row in chairs.items()}


def collision_rows(snapshot, chairs, epsilon=0.0):
    chair_trees = {name: BVHTree.FromPolygons(row["coords"], row["polys"], all_triangles=True, epsilon=epsilon)
                   for name, row in chairs.items()}
    rows = []
    for group, polys in sorted(snapshot["group_polys"].items()):
        if not polys:
            continue
        tree = BVHTree.FromPolygons(snapshot["coords"], polys, all_triangles=True, epsilon=epsilon)
        for name, chair in sorted(chairs.items()):
            overlaps = tree.overlap(chair_trees[name])
            if not overlaps:
                continue
            allowed = ((group == "pelvis" and chair["component"] == "seat") or
                       (group == "spine" and chair["component"] == "backrest"))
            if not allowed:
                rows.append({"pair": f"{group}|{name}", "triangle_pairs": len(overlaps)})
    return rows


def rows_summary(rows):
    return {"object_pair_count": len(rows),
            "triangle_pair_count": sum(row["triangle_pairs"] for row in rows),
            "pair_set": sorted(row["pair"] for row in rows), "pairs": rows}


SEMANTIC_JOINT_PAIRS = (
    ("head", "spine"),
    ("spine", "pelvis"),
    ("spine", "upper_arm.L"),
    ("spine", "upper_arm.R"),
    ("upper_arm.L", "lower_arm.L"),
    ("upper_arm.R", "lower_arm.R"),
    ("lower_arm.L", "hand.L"),
    ("lower_arm.R", "hand.R"),
    ("pelvis", "thigh.L"),
    ("pelvis", "thigh.R"),
    ("thigh.L", "shin.L"),
    ("thigh.R", "shin.R"),
    ("shin.L", "foot.L"),
    ("shin.R", "foot.R"),
)


def semantic_joint_overlaps(snapshot):
    trees = {
        group: BVHTree.FromPolygons(snapshot["coords"], polys, all_triangles=True)
        for group, polys in snapshot["group_polys"].items()
        if polys
    }
    joints = {}
    for left, right in SEMANTIC_JOINT_PAIRS:
        count = len(trees[left].overlap(trees[right])) if left in trees and right in trees else 0
        distance = 0.0
        if count == 0 and left in trees and right in trees:
            left_indices = {index for polygon in snapshot["group_polys"][left] for index in polygon}
            right_indices = {index for polygon in snapshot["group_polys"][right] for index in polygon}
            distances = []
            for index in left_indices:
                nearest = trees[right].find_nearest(snapshot["coords"][index])
                if nearest is not None:
                    distances.append(nearest[3])
            for index in right_indices:
                nearest = trees[left].find_nearest(snapshot["coords"][index])
                if nearest is not None:
                    distances.append(nearest[3])
            distance = min(distances) if distances else float("inf")
        connected = count > 0 if CONNECTED else count > 0 or distance <= JOINT_SEAM_TOL
        joints[f"{left}|{right}"] = {"triangle_pairs": count, "minimum_surface_distance_BU": rounded(distance),
                                      "seam_tolerance_BU": JOINT_SEAM_TOL, "overlaps": count > 0,
                                      "connected": connected}
    failed = [name for name, row in joints.items() if not row["connected"]]
    return {"pass": not failed, "failed_semantic_joints": failed, "joints": joints}


def solve_knee(hip, ankle, thigh_length, shin_length, bend_sign=1.0):
    axis = ankle - hip
    distance = axis.length
    if distance > thigh_length + shin_length + 1e-8 or distance < abs(thigh_length - shin_length) - 1e-8:
        return None
    direction = axis / distance
    along = (thigh_length ** 2 - shin_length ** 2 + distance ** 2) / (2.0 * distance)
    height = math.sqrt(max(0.0, thigh_length ** 2 - along ** 2))
    perpendicular = Vector((0.0, -direction.z, direction.y)).normalized()
    return hip + direction * along + perpendicular * height * bend_sign


def clone_objects(rig_source, mesh_source, tag):
    rig = rig_source.copy()
    rig.data = rig_source.data.copy()
    rig.name = f"P1R02_Rig_{tag}"
    rig.animation_data_clear()
    mesh = mesh_source.copy()
    mesh.data = mesh_source.data.copy()
    mesh.name = f"P1R02_Mesh_{tag}"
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
    for bone in rig.pose.bones:
        bone.scale = Vector((1.0, 1.0, 1.0))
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


def scale_group_local(mesh, memberships, group, sx, sy, sz=1.0):
    indices = memberships[group]
    center = sum((mesh.data.vertices[index].co for index in indices), Vector()) / len(indices)
    for index in indices:
        delta = mesh.data.vertices[index].co - center
        mesh.data.vertices[index].co = center + Vector((delta.x * sx, delta.y * sy, delta.z * sz))


def profile_value(points, value):
    if value <= points[0][0]:
        return points[0][1]
    for left, right in zip(points, points[1:]):
        if value <= right[0]:
            span = right[0] - left[0]
            amount = 0.0 if span == 0 else (value - left[0]) / span
            return left[1] + (right[1] - left[1]) * amount
    return points[-1][1]


def shape_group_lateral_by_bone_profile(mesh, rig, memberships, group, profile):
    bone = rig.data.bones[group]
    head = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.head_local
    tail = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.tail_local
    axis = tail - head
    length = axis.length
    direction = axis.normalized()
    for index in memberships[group]:
        point = mesh.data.vertices[index].co
        amount = max(0.0, min(1.0, (point - head).dot(direction) / length))
        center = head + direction * (amount * length)
        factor = profile_value(profile, amount)
        point.x = center.x + (point.x - center.x) * factor


def taper_group_x_by_z(mesh, memberships, group, profile):
    indices = memberships[group]
    points = [mesh.data.vertices[index].co for index in indices]
    center_x = sum(point.x for point in points) / len(points)
    minimum = min(point.z for point in points)
    maximum = max(point.z for point in points)
    height = maximum - minimum
    for index in indices:
        point = mesh.data.vertices[index].co
        normalized = 0.0 if height <= 1e-9 else (point.z - minimum) / height
        factor = profile_value(profile, normalized)
        point.x = center_x + (point.x - center_x) * factor


def flare_group_x_by_y(mesh, memberships, group, front_factor):
    indices = memberships[group]
    points = [mesh.data.vertices[index].co for index in indices]
    center_x = sum(point.x for point in points) / len(points)
    center_y = sum(point.y for point in points) / len(points)
    maximum_y = max(point.y for point in points)
    span = maximum_y - center_y
    for index in indices:
        point = mesh.data.vertices[index].co
        amount = 0.0 if span <= 1e-9 else max(0.0, min(1.0, (point.y - center_y) / span))
        factor = 1.0 + (front_factor - 1.0) * amount
        point.x = center_x + (point.x - center_x) * factor


def extend_group_at_bone_tail(mesh, rig, memberships, group, extension):
    bone = rig.data.bones[group]
    head = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.head_local
    tail = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.tail_local
    axis = tail - head
    length = axis.length
    direction = axis.normalized()
    for index in memberships[group]:
        point = mesh.data.vertices[index].co
        amount = max(0.0, min(1.0, (point - head).dot(direction) / length))
        mesh.data.vertices[index].co = point + direction * extension * amount


def extend_group_at_bone_head(mesh, rig, memberships, group, extension):
    bone = rig.data.bones[group]
    head = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.head_local
    tail = mesh.matrix_world.inverted() @ rig.matrix_world @ bone.tail_local
    axis = tail - head
    length = axis.length
    direction = axis.normalized()
    for index in memberships[group]:
        point = mesh.data.vertices[index].co
        amount = 1.0 - max(0.0, min(1.0, (point - head).dot(direction) / length))
        mesh.data.vertices[index].co = point - direction * extension * amount


def mutate_structure(rig, mesh, memberships, config):
    leg_names = ("thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R")
    arm_names = ("upper_arm.L", "lower_arm.L", "hand.L", "upper_arm.R", "lower_arm.R", "hand.R")
    remap_names = leg_names + (arm_names if config.get("arm_inset_BU") else ())
    old_matrices = {name: rig.data.bones[name].matrix_local.copy() for name in remap_names}
    old_lengths = {name: rig.data.bones[name].length for name in leg_names}
    hip_z = config["standing_hip_z_BU"]
    seated_vertical = (0.9725 + config["hip_z_delta"] - config["pelvis_envelope_z_shift_BU"]) - 0.14
    seated_distance = math.sqrt(seated_vertical ** 2 + config["foot_forward_BU"] ** 2)
    chain_total = config["chain_total_BU"]
    thigh_length = chain_total * config["thigh_ratio"]
    shin_length = chain_total - thigh_length
    targets = {}
    hip_y = 0.01 + config.get("standing_hip_y_delta_BU", 0.0)
    for suffix, x in (("L", -0.17), ("R", 0.17)):
        hip, ankle = Vector((x, hip_y, hip_z)), Vector((x, -0.01, 0.14))
        knee = solve_knee(hip, ankle, thigh_length, shin_length, -1.0)
        if knee is None:
            raise RuntimeError(f"standing rest chain infeasible: {config['id']}")
        old_foot = rig.data.bones[f"foot.{suffix}"]
        foot_direction = (old_foot.tail_local - old_foot.head_local).normalized()
        targets[f"thigh.{suffix}"] = (hip, knee)
        targets[f"shin.{suffix}"] = (knee, ankle)
        targets[f"foot.{suffix}"] = (ankle, ankle + foot_direction * old_foot.length)
    if config.get("arm_inset_BU"):
        for suffix, sign in (("L", -1.0), ("R", 1.0)):
            delta = Vector((-sign * config["arm_inset_BU"], 0.0, 0.0))
            for name in (f"upper_arm.{suffix}", f"lower_arm.{suffix}", f"hand.{suffix}"):
                bone = rig.data.bones[name]
                targets[name] = (bone.head_local + delta, bone.tail_local + delta)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, tail) in targets.items():
        rig.data.edit_bones[name].head = head
        rig.data.edit_bones[name].tail = tail
    bpy.ops.object.mode_set(mode="OBJECT")
    # Editing rest bones can leave the loaded pose channel compensating for the
    # previous rest matrices. Candidates must use one true neutral pose in all
    # four directions, so clear every basis explicitly after the rest edit.
    for pose_bone in rig.pose.bones:
        pose_bone.matrix_basis.identity()
    for name in remap_names:
        new_matrix = rig.data.bones[name].matrix_local.copy()
        cross = config["thigh_cross"] if name.startswith("thigh.") else config["shin_cross"] if name.startswith("shin.") else 1.0
        length_scale = rig.data.bones[name].length / old_lengths[name] if name in old_lengths else 1.0
        # Bone rest matrices are in armature space, while this joined mesh has
        # a non-identity parent/world offset. Convert each vertex into armature
        # space for the segment remap, then return it to mesh-local space.
        transform = (mesh.matrix_world.inverted() @ rig.matrix_world @ new_matrix @
                     Matrix.Diagonal((cross, length_scale, cross, 1.0)) @
                     old_matrices[name].inverted() @ rig.matrix_world.inverted() @ mesh.matrix_world)
        for index in memberships[name]:
            mesh.data.vertices[index].co = transform @ mesh.data.vertices[index].co
    scale_group_local(mesh, memberships, "pelvis", *config["pelvis_xy"])
    if config.get("pelvis_front_x_flare"):
        flare_group_x_by_y(mesh, memberships, "pelvis", config["pelvis_front_x_flare"])
    for index in memberships["pelvis"]:
        mesh.data.vertices[index].co.z += config["pelvis_envelope_z_shift_BU"]
        mesh.data.vertices[index].co.y += config.get("pelvis_envelope_y_shift_BU", 0.0)
    torso_xyz = config["torso_xyz"] if "torso_xyz" in config else [*config["torso_xy"], 1.0]
    scale_group_local(mesh, memberships, "spine", *torso_xyz)
    for index in memberships["spine"]:
        mesh.data.vertices[index].co.z += config.get("torso_z_shift_BU", 0.0)
    if config.get("torso_x_profile"):
        taper_group_x_by_z(mesh, memberships, "spine", config["torso_x_profile"])
    for suffix in ("L", "R"):
        scale_group_local(mesh, memberships, f"foot.{suffix}", *config["foot_xyz"])
        if config.get("leg_joint_head_overlap_BU"):
            extend_group_at_bone_head(mesh, rig, memberships, f"thigh.{suffix}", config["leg_joint_head_overlap_BU"])
        if config.get("leg_joint_tail_overlap_BU"):
            extend_group_at_bone_tail(mesh, rig, memberships, f"thigh.{suffix}", config["leg_joint_tail_overlap_BU"])
            extend_group_at_bone_tail(mesh, rig, memberships, f"shin.{suffix}", config["leg_joint_tail_overlap_BU"])
        if config.get("thigh_lateral_profile"):
            shape_group_lateral_by_bone_profile(mesh, rig, memberships, f"thigh.{suffix}", config["thigh_lateral_profile"])
        if config.get("shin_lateral_profile"):
            shape_group_lateral_by_bone_profile(mesh, rig, memberships, f"shin.{suffix}", config["shin_lateral_profile"])
    mesh.data.update()
    bpy.context.view_layer.update()
    if CONNECTED:
        thigh_length = sum(rig.data.bones[f"thigh.{suffix}"].length for suffix in ("L", "R")) / 2.0
        shin_length = sum(rig.data.bones[f"shin.{suffix}"].length for suffix in ("L", "R")) / 2.0
        chain_total = thigh_length + shin_length
    return {"thigh_length_BU": rounded(thigh_length), "shin_length_BU": rounded(shin_length),
            "chain_total_BU": rounded(chain_total), "standing_hip_z_BU": rounded(hip_z),
            "seated_target_distance_BU": rounded(seated_distance)}


def apply_seated_pose(base, rig, mesh, memberships, root_x, yaw_deg, config, structure):
    rig.matrix_world = Matrix.Translation((root_x, 0.0, 0.0)) @ rig.matrix_world
    bpy.context.view_layer.update()
    pelvis_bounds = base.group_bounds(mesh, "pelvis", memberships)
    center = Vector(tuple((pelvis_bounds["min"][axis] + pelvis_bounds["max"][axis]) / 2 for axis in range(3)))
    pelvis = rig.pose.bones["pelvis"]
    world = rig.matrix_world @ pelvis.matrix
    rotation = Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
    pelvis.matrix = rig.matrix_world.inverted() @ Matrix.Translation(center) @ rotation @ Matrix.Translation(-center) @ world
    bpy.context.view_layer.update()
    if config.get("seated_pelvis_forward_BU", 0.0):
        base.translate_bone_world(rig, "pelvis", Vector((0.0, config["seated_pelvis_forward_BU"], 0.0)))
        bpy.context.view_layer.update()
    gap = base.group_bounds(mesh, "pelvis", memberships)["min"][2] - base.SEAT_SURFACE_Z
    base.translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, -gap)))
    bpy.context.view_layer.update()
    gap = base.group_bounds(mesh, "spine", memberships)["min"][1] - base.BACKREST_CONTACT_Y
    base.translate_bone_world(rig, "spine", Vector((0.0, -gap, 0.0)))
    if config.get("spine_pose_z_BU", 0.0):
        base.translate_bone_world(rig, "spine", Vector((0.0, 0.0, config["spine_pose_z_BU"])))
        bpy.context.view_layer.update()
        gap = base.group_bounds(mesh, "spine", memberships)["min"][1] - base.BACKREST_CONTACT_Y
        base.translate_bone_world(rig, "spine", Vector((0.0, -gap, 0.0)))
    bpy.context.view_layer.update()
    targets = {}
    for suffix in ("L", "R"):
        hip = rig.matrix_world @ rig.pose.bones[f"thigh.{suffix}"].head
        hip += Vector((0.0, config.get("hip_pose_forward_BU", 0.0), -config.get("hip_pose_down_BU", 0.0)))
        ankle = Vector((hip.x, hip.y + config["foot_forward_BU"], 0.14))
        knee = solve_knee(hip, ankle, structure["thigh_length_BU"], structure["shin_length_BU"], 1.0)
        if knee is None:
            return None
        scales = [base.set_bone_segment(rig, f"thigh.{suffix}", hip, knee),
                  base.set_bone_segment(rig, f"shin.{suffix}", knee, ankle)]
        foot_length = rig.data.bones[f"foot.{suffix}"].length
        scales.append(base.set_bone_segment(rig, f"foot.{suffix}", ankle, ankle + Vector((0.0, foot_length, 0.0))))
        if CONNECTED:
            for name in (f"thigh.{suffix}", f"shin.{suffix}", f"foot.{suffix}"):
                rig.pose.bones[name].scale = Vector((1.0, 1.0, 1.0))
            bpy.context.view_layer.update()
            thigh_connector = config.get("seated_thigh_knee_inset_BU", config.get("seated_knee_connector_inset_BU", 0.0))
            shin_connector = config.get("seated_shin_knee_inset_BU", config.get("seated_knee_connector_inset_BU", 0.0))
            thigh_center = (hip + knee) / 2.0 + (knee - hip).normalized() * thigh_connector
            shin_center = (knee + ankle) / 2.0 + (knee - ankle).normalized() * shin_connector
            base.align_group_center(mesh, rig, f"thigh.{suffix}", f"thigh.{suffix}", memberships, thigh_center)
            bpy.context.view_layer.update()
            base.align_group_center(mesh, rig, f"shin.{suffix}", f"shin.{suffix}", memberships, shin_center)
        bpy.context.view_layer.update()
        bounds = base.group_bounds(mesh, f"foot.{suffix}", memberships)
        if CONNECTED:
            size = Vector(tuple(bounds["max"][axis] - bounds["min"][axis] for axis in range(3)))
            center = Vector(tuple((bounds["min"][axis] + bounds["max"][axis]) / 2.0 for axis in range(3)))
            target = Vector((ankle.x, ankle.y + size.y / 2.0, size.z / 2.0))
            base.translate_bone_world(rig, f"foot.{suffix}", target - center)
            bpy.context.view_layer.update()
            bounds = base.group_bounds(mesh, f"foot.{suffix}", memberships)
        foot_floor_translation = -bounds["min"][2]
        base.translate_bone_world(rig, f"foot.{suffix}", Vector((0.0, 0.0, foot_floor_translation)))
        targets[suffix] = {"hip": v3(hip), "knee": v3(knee), "ankle": v3(ankle),
                           "foot_bounds_before_floor_snap": {axis: v3(bounds[axis]) for axis in ("min", "max")},
                           "foot_floor_translation_BU": rounded(foot_floor_translation),
                           "segment_scales": [rounded(x) for x in scales]}
    bpy.context.view_layer.update()
    return targets


def contacts(snapshot, memberships, base):
    return {"pelvis_seat_gap_BU": rounded(group_bounds(snapshot, memberships, "pelvis")["min"].z - base.SEAT_SURFACE_Z),
            "back_backrest_gap_BU": rounded(group_bounds(snapshot, memberships, "spine")["min"].y - base.BACKREST_CONTACT_Y),
            "left_foot_floor_gap_BU": rounded(group_bounds(snapshot, memberships, "foot.L")["min"].z),
            "right_foot_floor_gap_BU": rounded(group_bounds(snapshot, memberships, "foot.R")["min"].z)}


def snapshot_delta(a, b):
    errors = [(x - y).length for x, y in zip(a["coords"], b["coords"])]
    return {"vertex_count_equal": a["vertex_count"] == b["vertex_count"],
            "topology_equal": a["faces"] == b["faces"],
            "vertex_max_error_BU": rounded(max(errors)),
            "hash_a": geometry_hash(a["coords"], a["faces"]),
            "hash_b": geometry_hash(b["coords"], b["faces"]),
            "within_1e-6_BU": max(errors) <= GEOMETRY_TOL}


def render_character_only(character, path):
    hidden = {}
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or obj == character:
            continue
        hidden[obj.name] = obj.hide_render
        obj.hide_render = True
    previous = character.hide_render
    character.hide_render = False
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    character.hide_render = previous
    for name, value in hidden.items():
        if name in bpy.data.objects:
            bpy.data.objects[name].hide_render = value


def render_standing_candidates(builder):
    result = {}
    for config in CANDIDATES:
        bpy.ops.wm.open_mainfile(filepath=str(P1))
        mesh = bpy.data.objects["Character_C_Structure_Mesh"]
        rig = bpy.data.objects["Character_C_Structure_Rig"]
        memberships = vertex_group_indices(mesh)
        structure = mutate_structure(rig, mesh, memberships, config)
        rig["candidate_id"] = config["id"]
        rig["approval_status"] = "draft-unapproved"
        mesh["candidate_id"] = config["id"]
        mesh["approval_status"] = "draft-unapproved"
        bpy.context.scene["approval_status"] = "draft-unapproved"
        bpy.context.scene["replaces_p1"] = False
        camera = bpy.context.scene.camera
        renders = {}
        base_rest = builder.rig_signature(rig)["rest_sha256"]
        base_mesh = builder.mesh_signature(mesh)["sha256"]
        for direction, row in builder.CHARACTER_PILOT_CONFIG["directions"].items():
            rig.rotation_euler = (0.0, 0.0, math.radians(row["root_rotation_degrees"]))
            bpy.context.view_layer.update()
            path = HERE / f"character-c_p1-{config['id']}_stand-{direction}_{REVISION}.png"
            bpy.context.scene.render.filepath = str(path)
            bpy.ops.render.render(write_still=True)
            span = builder.projected_vertical_span(bpy.context.scene, camera, rig) / 4.0
            renders[direction] = {"path": path.name, "sha256": digest(path),
                                  "alpha_bounds_4x": builder.alpha_bounds(path),
                                  "crown_ground_pixels_1x": rounded(span),
                                  "mesh_same": builder.mesh_signature(mesh)["sha256"] == base_mesh,
                                  "rig_rest_same": builder.rig_signature(rig)["rest_sha256"] == base_rest,
                                  "root_rotation_deg": row["root_rotation_degrees"]}
        rig.rotation_euler = (0.0, 0.0, 0.0)
        bpy.context.view_layer.update()
        blend = HERE / f"character-c_p1-{config['id']}_draft-unapproved_{REVISION}.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), copy=True)
        result[config["id"]] = {"structure": structure, "renders": renders,
                                 "blend": blend.name, "blend_sha256": digest(blend),
                                 "mesh_signature": builder.mesh_signature(mesh),
                                 "rig_signature": builder.rig_signature(rig)}
    return result


source_paths = [P1, C0_0, C0_90, C0_DIR / "c0-research-seat_2x2-character-contact-pose-combined_r05.json",
                C0_DIR / "c0-research-seat_2x2-character-contact-rigid-invariance-audit_r04.json"]
source_before = {str(path): digest(path) for path in source_paths}
builder = load_module(f"p1_builder_{REVISION}", BUILDER_SCRIPT)
standing = render_standing_candidates(builder)
if os.environ.get("P1_R02_STANDING_ONLY") == "1":
    print("P1_R02_STANDING_ONLY=complete")
    raise SystemExit(0)

os.environ["C0_2X2_DIAGNOSTIC"] = "1"
base = load_module("p1_pareto_base", BASE_SCRIPT)
base.OUTPUT_JSON = TEMP / "baseline.json"
base.OUTPUT_RENDER = TEMP / "baseline.png"
base.main()
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")
source_rig = bpy.data.objects["Character_C_Structure_Rig"]
source_mesh = bpy.data.objects["Character_C_Structure_Mesh"]
for bone in source_rig.pose.bones:
    bone.scale = Vector((1.0, 1.0, 1.0))
source_mesh.hide_render = True
bpy.context.view_layer.update()
chairs0 = capture_chairs(base, "CHAIR_0DEG_GREYBOX")

technical = {}
baked_objects = {}
for config in CANDIDATES:
    template_rig, template_mesh = clone_objects(source_rig, source_mesh, f"{config['id']}_template")
    template_memberships = vertex_group_indices(template_mesh)
    structure = mutate_structure(template_rig, template_mesh, template_memberships, config)
    template_snapshot = capture_snapshot(template_mesh, template_memberships)
    standing_joint_continuity = semantic_joint_overlaps(template_snapshot)
    standing_lower_body_envelope = {}
    if CONNECTED:
        for group in ("pelvis", "thigh.L", "thigh.R", "shin.L", "shin.R"):
            bounds = group_bounds(template_snapshot, template_memberships, group)
            standing_lower_body_envelope[group] = {
                "lateral_width_BU": rounded(bounds["max"].x - bounds["min"].x),
                "front_back_depth_BU": rounded(bounds["max"].y - bounds["min"].y),
                "vertical_span_BU": rounded(bounds["max"].z - bounds["min"].z),
            }
    winner = None
    evaluated = 0
    for root_x in ROOT_VALUES:
        for yaw in YAW_VALUES:
            evaluated += 1
            rig, mesh = clone_objects(template_rig, template_mesh, f"{config['id']}_{evaluated:03d}")
            memberships = vertex_group_indices(mesh)
            leg_targets = apply_seated_pose(base, rig, mesh, memberships, root_x, yaw, config, structure)
            if leg_targets is not None:
                snapshot = capture_snapshot(mesh, memberships)
                rows = collision_rows(snapshot, chairs0)
                contact = contacts(snapshot, memberships, base)
                score = (len(rows), sum(row["triangle_pairs"] for row in rows), abs(root_x), abs(yaw))
                if winner is None or score < winner["score"]:
                    winner = {"score": score, "parameters": {"root_X_BU": root_x, "pelvis_yaw_deg": yaw},
                              "snapshot": snapshot, "rows": rows, "contacts": contact, "leg_targets": leg_targets}
            remove_objects(rig, mesh)
    rig, mesh = clone_objects(template_rig, template_mesh, f"{config['id']}_fresh_winner")
    memberships = vertex_group_indices(mesh)
    fresh_targets = apply_seated_pose(base, rig, mesh, memberships, winner["parameters"]["root_X_BU"],
                                      winner["parameters"]["pelvis_yaw_deg"], config, structure)
    fresh = capture_snapshot(mesh, memberships)
    fresh_rows = collision_rows(fresh, chairs0)
    fresh_contacts = contacts(fresh, memberships, base)
    scales = {bone.name: v3(bone.scale) for bone in rig.pose.bones}
    scale_pass = all(all(abs(axis - 1.0) <= SCALE_TOL for axis in scale) for scale in scales.values())

    tabletops = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj.name.startswith("Tabletop_")]
    bounds = []
    for obj in tabletops:
        corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        bounds.append((min(p.x for p in corners), max(p.x for p in corners), min(p.y for p in corners), max(p.y for p in corners)))
    x_min, x_max = min(x[0] for x in bounds), max(x[1] for x in bounds)
    y_min, y_max = min(x[2] for x in bounds), max(x[3] for x in bounds)
    shoulders = {side: rig.matrix_world @ rig.pose.bones[f"upper_arm.{side}"].head for side in ("L", "R")}
    reaches = {side: rig.data.bones[f"upper_arm.{side}"].length + rig.data.bones[f"lower_arm.{side}"].length + 0.09 for side in ("L", "R")}
    work_best, work_count = None, 0
    for xi in range(int(math.floor((x_max - x_min) / WORKPOINT_STEP)) + 1):
        x = x_min + xi * WORKPOINT_STEP
        for yi in range(int(math.floor((y_max - y_min) / WORKPOINT_STEP)) + 1):
            y = y_min + yi * WORKPOINT_STEP
            if not any(row[0] - 1e-9 <= x <= row[1] + 1e-9 and row[2] - 1e-9 <= y <= row[3] + 1e-9 for row in bounds):
                continue
            point = Vector((x, y, base.WORKPOINT.z))
            margins = {side: reaches[side] - (point - shoulders[side]).length for side in ("L", "R")}
            score = (min(margins.values()), sum(margins.values()))
            work_count += 1
            if work_best is None or score > work_best[0]:
                work_best = (score, point, margins)

    mesh.hide_render = False
    render0 = HERE / f"character-c_p1-{config['id']}_seated-c0-0deg_{REVISION}.png"
    bpy.context.scene.render.filepath = str(render0)
    bpy.ops.render.render(write_still=True)
    character_only0 = HERE / f"character-c_p1-{config['id']}_seated-character-only-0deg_{REVISION}.png"
    render_character_only(mesh, character_only0)
    mesh.hide_render = True
    exact90 = transformed_snapshot(fresh, RIGID)
    clone90_rows = collision_rows(exact90, transformed_chairs(chairs0, RIGID))

    baked_data = bpy.data.meshes.new(f"P1R02_{config['id']}_Immutable_Data")
    baked_data.from_pydata([tuple(point) for point in fresh["coords"]], [], fresh["faces"])
    baked_data.update()
    baked = bpy.data.objects.new(f"P1R02_{config['id']}_Immutable", baked_data)
    bpy.context.scene.collection.objects.link(baked)
    for group, indices in memberships.items():
        vertex_group = baked.vertex_groups.new(name=group)
        vertex_group.add(sorted(indices), 1.0, "REPLACE")
    baked.hide_render = True
    baked["diagnostic_only"] = True
    baked_objects[config["id"]] = baked.name

    contact_pass = all(abs(value) <= CONTACT_TOL for value in fresh_contacts.values())
    reach_pass = all(value >= -CONTACT_TOL for value in work_best[2].values())
    collision_pass = len(fresh_rows) == 0
    continuity = {
        "standing": standing_joint_continuity,
        "seated_0deg": semantic_joint_overlaps(fresh),
        "seated_exact_rigid_90deg": semantic_joint_overlaps(exact90),
    }
    continuity_pass = all(row["pass"] for row in continuity.values())
    technical[config["id"]] = {
        "config": config, "structure": structure,
        "deltas_from_current_P1": {
            "standing_hip_z_BU": rounded(config["standing_hip_z_BU"] - 0.82),
            "pelvis_envelope_z_shift_BU": config["pelvis_envelope_z_shift_BU"],
            "seated_hip_family_delta_BU": config["hip_z_delta"],
            "foot_forward_seated_BU": config["foot_forward_BU"],
            "chain_total_BU": rounded(structure["chain_total_BU"] - (0.380295932 + 0.300041646)),
            "thigh_length_BU": rounded(structure["thigh_length_BU"] - 0.380295932),
            "shin_length_BU": rounded(structure["shin_length_BU"] - 0.300041646),
            "pelvis_size_BU": [rounded(0.52 * config["pelvis_xy"][0]), rounded(0.34 * config["pelvis_xy"][1]), 0.25],
            "pelvis_size_delta_BU": [rounded(0.52 * (config["pelvis_xy"][0] - 1)), rounded(0.34 * (config["pelvis_xy"][1] - 1)), 0.0],
            "torso_size_BU": [rounded(a * b) for a, b in zip((0.72, 0.40, 0.60), config.get("torso_xyz", [*config.get("torso_xy", [1.0, 1.0]), 1.0]))],
            "torso_size_delta_BU": [rounded(a * (b - 1)) for a, b in zip((0.72, 0.40, 0.60), config.get("torso_xyz", [*config.get("torso_xy", [1.0, 1.0]), 1.0]))],
            "thigh_radius_BU": rounded(0.14 * config["thigh_cross"]),
            "thigh_radius_delta_BU": rounded(0.14 * (config["thigh_cross"] - 1)),
            "shin_radius_BU": rounded(0.125 * config["shin_cross"]),
            "shin_radius_delta_BU": rounded(0.125 * (config["shin_cross"] - 1)),
            **({
                "thigh_profiled_lateral_radius_BU": rounded(max(
                    standing_lower_body_envelope[group]["lateral_width_BU"] for group in ("thigh.L", "thigh.R")) / 2.0),
                "shin_profiled_lateral_radius_BU": rounded(max(
                    standing_lower_body_envelope[group]["lateral_width_BU"] for group in ("shin.L", "shin.R")) / 2.0),
            } if CONNECTED else {}),
            "foot_size_BU": [rounded(a * b) for a, b in zip((0.24, 0.38, 0.14), config["foot_xyz"])],
            "foot_size_delta_BU": [rounded(a * (b - 1)) for a, b in zip((0.24, 0.38, 0.14), config["foot_xyz"])],
        },
        "search": {"root_X_BU_values": ROOT_VALUES, "pelvis_yaw_deg_values": YAW_VALUES,
                   "pose_candidates": evaluated, "coarse_mode": COARSE},
        "winner": winner["parameters"], "winner_moment_vs_fresh": snapshot_delta(winner["snapshot"], fresh),
        "chair_collision_0deg": rows_summary(fresh_rows),
        "chair_collision_exact_rigid_90deg": rows_summary(clone90_rows),
        "strict_contacts": fresh_contacts, "leg_targets": fresh_targets,
        "semantic_joint_continuity": continuity,
        **({"standing_lower_body_envelope": standing_lower_body_envelope} if CONNECTED else {}),
        "world_bounds": {group: {axis: v3(bounds[axis]) for axis in ("min", "max")}
                         for group in ("pelvis", "spine", "thigh.L", "thigh.R")
                         for bounds in [group_bounds(fresh, memberships, group)]},
        "unit_scale": {"pass": scale_pass, "tolerance": SCALE_TOL, "bones": scales},
        "hands_reach": {"workpoint": v3(work_best[1]), "margins_BU": {k: rounded(v) for k, v in work_best[2].items()},
                        "candidates": work_count, "pass": reach_pass},
        "exact_rigid_invariance": {"pass": rows_summary(fresh_rows)["pair_set"] == rows_summary(clone90_rows)["pair_set"] and
                                            rows_summary(fresh_rows)["triangle_pair_count"] == rows_summary(clone90_rows)["triangle_pair_count"]},
        "simultaneous_pass": collision_pass and contact_pass and scale_pass and reach_pass and
                             (continuity_pass if CONNECTED else True),
        "render_0deg": render0.name, "render_character_only_0deg": character_only0.name,
        "_snapshot": fresh, "_memberships": memberships,
    }
    remove_objects(rig, mesh)
    remove_objects(template_rig, template_mesh)

serialized = TEMP / f"p1-{REVISION}-immutable-winners.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(serialized), copy=True)
bpy.ops.wm.open_mainfile(filepath=str(serialized))
for config in CANDIDATES:
    cid = config["id"]
    obj = bpy.data.objects[baked_objects[cid]]
    memberships = vertex_group_indices(obj)
    reloaded = capture_snapshot(obj, memberships)
    technical[cid]["fresh_vs_serialized_reload"] = snapshot_delta(technical[cid]["_snapshot"], reloaded)

bpy.ops.wm.open_mainfile(filepath=str(C0_90))
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")
# The approved 90-degree file intentionally retains the canonical collection
# name; orientation lives in the object transforms, not in a renamed branch.
chairs90 = capture_chairs(base, "CHAIR_0DEG_GREYBOX")
chair_contract = {}
for name, zero in chairs0.items():
    ninety = chairs90[name]
    expected = [RIGID @ point for point in zero["coords"]]
    errors = [(a - b).length for a, b in zip(expected, ninety["coords"])]
    chair_contract[name] = {"max_vertex_error_BU": rounded(max(errors)),
                            "topology_equal": zero["polys"] == ninety["polys"],
                            "pass": max(errors) <= GEOMETRY_TOL and zero["polys"] == ninety["polys"]}

for config in CANDIDATES:
    cid = config["id"]
    snapshot90 = transformed_snapshot(technical[cid]["_snapshot"], RIGID)
    rows90 = collision_rows(snapshot90, chairs90)
    technical[cid]["chair_collision_canonical_90deg"] = rows_summary(rows90)
    technical[cid]["canonical_90_invariance_pass"] = rows_summary(rows90)["pair_set"] == technical[cid]["chair_collision_0deg"]["pair_set"] and rows_summary(rows90)["triangle_pair_count"] == technical[cid]["chair_collision_0deg"]["triangle_pair_count"]
    data = bpy.data.meshes.new(f"P1R02_{cid}_Rigid90_Data")
    data.from_pydata([tuple(point) for point in snapshot90["coords"]], [], snapshot90["faces"])
    data.update()
    obj = bpy.data.objects.new(f"P1R02_{cid}_Rigid90", data)
    bpy.context.scene.collection.objects.link(obj)
    material = bpy.data.materials.new(f"P1R02_{cid}_Review")
    material.diffuse_color = (0.30, 0.42, 0.52, 1.0)
    obj.data.materials.append(material)
    render90 = HERE / f"character-c_p1-{cid}_seated-c0-90deg_{REVISION}.png"
    bpy.context.scene.render.filepath = str(render90)
    bpy.ops.render.render(write_still=True)
    character_only90 = HERE / f"character-c_p1-{cid}_seated-character-only-90deg_{REVISION}.png"
    render_character_only(obj, character_only90)
    technical[cid]["render_90deg"] = render90.name
    technical[cid]["render_character_only_90deg"] = character_only90.name
    bpy.data.objects.remove(obj, do_unlink=True)

for value in technical.values():
    del value["_snapshot"]
    del value["_memberships"]

all_sources_unchanged = all(source_before[str(path)] == digest(path) for path in source_paths)
all_technical_pass = all(row["simultaneous_pass"] and row["exact_rigid_invariance"]["pass"] and
                         row["canonical_90_invariance_pass"] and row["winner_moment_vs_fresh"]["within_1e-6_BU"] and
                         row["fresh_vs_serialized_reload"]["within_1e-6_BU"] for row in technical.values())
passing_candidate_ids = [cid for cid, row in technical.items() if row["simultaneous_pass"] and
                         row["exact_rigid_invariance"]["pass"] and row["canonical_90_invariance_pass"] and
                         row["winner_moment_vs_fresh"]["within_1e-6_BU"] and row["fresh_vs_serialized_reload"]["within_1e-6_BU"]]
has_passing_candidate = bool(passing_candidate_ids)

baseline = {"torso_size_BU": [0.72, 0.40, 0.60], "pelvis_size_BU": [0.52, 0.34, 0.25],
            "thigh_radius_BU": 0.14, "thigh_length_BU": 0.380295932, "shin_length_BU": 0.300041646,
            "chain_total_BU": 0.680337578, "standing_hip_z_BU": 0.82,
            "r05_blockers": {"foot_floor_residual_BU": 0.144607454942,
                             "chair_object_pairs": 5, "chair_triangle_pairs": 246}}
result = {
    "schema_version": 1,
    "asset_id": ("pilot/character-c-p1-G-connected-human-r04" if CONNECTED else
                 f"pilot/character-c-p1-reopen-pareto-{REVISION}"),
    "status": "technical-pass-awaiting-user-visual-selection-unapproved" if has_passing_candidate else "technical-fail-unapproved",
    "authority_boundary": {"current_P1": "historical/current regression authority preserved",
                           "candidates": "draft-unapproved; not replacement authority",
                           "r04_r05": "only authoritative diagnostic inputs", "r03": "forbidden-not-reused"},
    "fixed_inputs": {"furniture_4B_4C": True, "C0_2x2": True, "R2": True,
                     "catalog_runtime": True, "no_stretch_unit_scale": True},
    "baseline": baseline, "standing_four_direction_regression": standing,
    "candidates": technical,
    "bounded_structure_scope": {"revision": REVISION, "expanded_once": EXPANDED,
                                "user_authorized_connected_successor": CONNECTED,
                                "candidate_exact_inputs": {row["id"]: row for row in CANDIDATES},
                                "scope_note": ("isolated user-requested connected-human r04 successor; no automatic promotion"
                                               if CONNECTED else
                                               "one collision-first P1-only expansion; no automatic further expansion")},
    "canonical_furniture_contract": {"tolerance_BU": GEOMETRY_TOL,
                                     "all_objects_pass": all(row["pass"] for row in chair_contract.values()),
                                     "objects": chair_contract},
    "approval_impact": {"P1_character_structure_direction": "reapproval-required-if-selected",
                        "4B_furniture_mesh_direction": "preserved", "4C_historical_contact": "preserved-history",
                        "C0_2x2_exact_placement": "preserved", "contact_pose_rule": "preserved",
                        "no_stretch_unit_scale_rule": "preserved", "R2_material_look": "preserved-not-revalidated",
                        "catalog_runtime": "unchanged-not-applied"},
    "recommendation": ({"candidate": passing_candidate_ids[0], "reason": "first passing candidate in ascending expanded-change order"}
                       if has_passing_candidate else
                       {"candidate": None, "reason": "no candidate passes chair collision; visual approval is not requested",
                        "next_decision": "approve or reject expansion of P1 leg-chain/hip-envelope bounds"}),
    "source_hashes": {str(path): {"before": source_before[str(path)], "after": digest(path),
                                  "unchanged": source_before[str(path)] == digest(path)} for path in source_paths},
    "all_sources_unchanged": all_sources_unchanged,
    "all_candidates_technical_pass": all_technical_pass,
    "passing_candidate_ids": passing_candidate_ids,
    "has_passing_candidate": has_passing_candidate,
    "approval_gate": "user visual selection required; no P1/P2/catalog/runtime promotion performed",
}
signature_payload = {"status": result["status"], "baseline": baseline, "candidates": technical,
                     "chair_contract": chair_contract, "source_hashes": result["source_hashes"]}
result["determinism"] = {"numeric_signature_sha256": stable_hash(signature_payload),
                         "repeat_method": "rerun and compare numeric signature; PNG/blend hashes are provenance, not byte-determinism claims"}
OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
metadata = {"schema_version": 1, "status": result["status"], "validation_json": OUTPUT.name,
            "validation_sha256": digest(OUTPUT), "generated_outputs": sorted(path.name for path in HERE.glob(f"*{REVISION}*")),
            "approval_boundary": result["approval_gate"]}
METADATA.write_text(json.dumps(metadata, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P1_R02_STATUS={result['status']}")
print(f"P1_R02_SIGNATURE={result['determinism']['numeric_signature_sha256']}")
for cid, row in technical.items():
    print(f"P1_R02_{cid}=pairs:{row['chair_collision_0deg']['object_pair_count']},reach:{row['hands_reach']['pass']},contacts:{row['strict_contacts']}")
print(f"P1_R02_OUTPUT={OUTPUT}")
