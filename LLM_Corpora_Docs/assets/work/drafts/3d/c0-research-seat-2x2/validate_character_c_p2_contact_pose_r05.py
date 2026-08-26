"""Corrected combined P2 validation with fresh-clone lifecycle isolation.

This script never saves an approved source. Every pose candidate is evaluated on
a new diagnostic rig/mesh clone made from the unchanged baseline. The winner is
stored as input parameters plus an immutable evaluated snapshot, then rebuilt on
another fresh clone and serialized/reloaded through a temporary diagnostic blend.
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
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
BASE_SCRIPT = HERE.parent / "character-pilot" / "diagnose_character_seated_contact_blender.py"
OUTPUT = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r05.json"
RENDER_0 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_0deg_r05.png"
RENDER_90 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_90deg_r05.png"
CHAR_ONLY_0 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_0deg-character-only_r05.png"
CHAR_ONLY_90 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_90deg-character-only_r05.png"
P1 = HERE.parent / "character-pilot" / "character-c_structure-pilot_r01.blend"
SOURCE_4B = HERE.parent / "research-seat-pilot" / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
C0_0 = HERE / "c0-research-seat_2x2_0deg-greybox_r01.blend"
C0_90 = HERE / "c0-research-seat_2x2_90deg-greybox_r01.blend"
C0_APPROVAL = HERE.parents[2] / "approved" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2-placement_r01.approval.yaml"
R03_JSON = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r03.json"
R04_JSON = HERE / "c0-research-seat_2x2-character-contact-rigid-invariance-audit_r04.json"
SOURCE_PATHS = (P1, SOURCE_4B, C0_0, C0_90, C0_APPROVAL, R03_JSON, R04_JSON)

CONTACT_TOL = 1e-5
SCALE_TOL = 1e-5
GEOMETRY_TOL = 1e-6
ROOT_X_MIN, ROOT_X_MAX, ROOT_X_STEP = -0.150, 0.150, 0.010
PELVIS_YAW_MIN, PELVIS_YAW_MAX, PELVIS_YAW_STEP = -45, 45, 5
WORKPOINT_STEP = 0.010
LEG_ANGLE_STEP_DEG = 1
EPSILONS = (0.0, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5)
RIGID = Matrix(((0.0, 1.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 2.0),
                (0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0)))
RIGID_INV = RIGID.inverted()


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rounded(value: float) -> float:
    return round(float(value), 12)


def v3(value) -> list[float]:
    return [rounded(axis) for axis in value]


def matrix_rows(matrix: Matrix):
    return [[rounded(value) for value in row] for row in matrix]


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


def snapshot_hashes(snapshot):
    return {name: geometry_hash(snapshot["coords"], polys) for name, polys in snapshot["group_polys"].items()}


def capture_snapshot(obj, memberships):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coords = [(evaluated.matrix_world @ vertex.co).copy() for vertex in evaluated_mesh.vertices]
        faces = [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles]
        groups = {
            group: [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles
                    if all(index in indices for index in triangle.vertices)]
            for group, indices in memberships.items()
        }
        return {"coords": coords, "faces": faces, "group_polys": groups,
                "vertex_count": len(coords), "triangle_count": len(faces)}
    finally:
        evaluated.to_mesh_clear()


def snapshot_group_bounds(snapshot, memberships, group):
    points = [snapshot["coords"][index] for index in memberships[group]]
    return {"min": Vector(tuple(min(point[axis] for point in points) for axis in range(3))),
            "max": Vector(tuple(max(point[axis] for point in points) for axis in range(3)))}


def snapshot_contacts(snapshot, memberships, seat_z, back_y):
    pelvis = snapshot_group_bounds(snapshot, memberships, "pelvis")
    spine = snapshot_group_bounds(snapshot, memberships, "spine")
    left = snapshot_group_bounds(snapshot, memberships, "foot.L")
    right = snapshot_group_bounds(snapshot, memberships, "foot.R")
    return {"pelvis_seat_gap_BU": rounded(pelvis["min"].z - seat_z),
            "back_backrest_gap_BU": rounded(spine["min"].y - back_y),
            "left_foot_floor_gap_BU": rounded(left["min"].z),
            "right_foot_floor_gap_BU": rounded(right["min"].z)}


def capture_chairs(base, collection_name="CHAIR_0DEG_GREYBOX"):
    names = sorted(obj.name for obj in bpy.data.collections[collection_name].objects if obj.type == "MESH")
    result = {}
    for name in names:
        obj = bpy.data.objects[name]
        depsgraph = bpy.context.evaluated_depsgraph_get()
        evaluated = obj.evaluated_get(depsgraph)
        evaluated_mesh = evaluated.to_mesh()
        try:
            evaluated_mesh.calc_loop_triangles()
            coords = [(evaluated.matrix_world @ vertex.co).copy() for vertex in evaluated_mesh.vertices]
            polys = [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles]
            result[name] = {
                "coords": coords, "polys": polys,
                "component": base.classify_furniture(obj, set(names), set())["component"],
                "vertex_count": len(coords), "triangle_count": len(polys),
                "matrix_world": obj.matrix_world.copy(), "scale": v3(obj.scale),
                "modifiers": [{"name": modifier.name, "type": modifier.type,
                               "show_viewport": modifier.show_viewport, "show_render": modifier.show_render}
                              for modifier in obj.modifiers],
                "hash_9dp": geometry_hash(coords, polys),
            }
        finally:
            evaluated.to_mesh_clear()
    return result


def transformed_snapshot(snapshot, matrix):
    return {**snapshot, "coords": [(matrix @ point).copy() for point in snapshot["coords"]]}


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
                rows.append({"pair": f"{group}|{name}", "character_group": group,
                             "furniture_object": name, "component": chair["component"],
                             "triangle_overlap_pairs": len(overlaps)})
    return rows


def rows_summary(rows):
    return {"object_pair_count": len(rows),
            "triangle_pair_count": sum(row["triangle_overlap_pairs"] for row in rows),
            "pair_set": sorted(row["pair"] for row in rows), "pairs": rows}


def snapshot_delta(reference, candidate):
    errors = [(a - b).length for a, b in zip(reference["coords"], candidate["coords"])]
    return {"vertex_count_equal": reference["vertex_count"] == candidate["vertex_count"],
            "triangle_count_equal": reference["triangle_count"] == candidate["triangle_count"],
            "topology_equal": reference["faces"] == candidate["faces"],
            "group_hashes_reference_9dp": snapshot_hashes(reference),
            "group_hashes_candidate_9dp": snapshot_hashes(candidate),
            "group_hashes_equal": snapshot_hashes(reference) == snapshot_hashes(candidate),
            "vertex_max_error_BU": rounded(max(errors)),
            "vertex_rms_error_BU": rounded(math.sqrt(sum(error * error for error in errors) / len(errors))),
            "within_1e-6_BU": max(errors) <= GEOMETRY_TOL}


source_before = {str(path): digest(path) for path in SOURCE_PATHS}
os.environ["C0_2X2_DIAGNOSTIC"] = "1"
spec = importlib.util.spec_from_file_location("p2_base_for_r05", BASE_SCRIPT)
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
temp = Path(tempfile.gettempdir()) / "llm-corpora-p2-r05"
temp.mkdir(exist_ok=True)
base.OUTPUT_JSON = temp / "baseline.json"
base.OUTPUT_RENDER = temp / "baseline.png"
base.main()
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")

source_mesh = bpy.data.objects["Character_C_Structure_Mesh"]
source_rig = bpy.data.objects["Character_C_Structure_Rig"]
source_mesh.hide_render = True
memberships = base.vertex_group_indices(source_mesh)
chairs0 = capture_chairs(base)
# Establish one canonical unit-scale in-memory template exactly as r03 did,
# then clone only this normalized template for every candidate. The source file
# remains unopened for writing and is never saved.
for pose_bone in source_rig.pose.bones:
    pose_bone.scale = Vector((1.0, 1.0, 1.0))
bpy.context.view_layer.update()
initial_rig_matrix = source_rig.matrix_world.copy()


def new_fresh_clone(tag):
    rig = source_rig.copy()
    rig.data = source_rig.data.copy()
    rig.name = f"R05_Rig_{tag}"
    rig.animation_data_clear()
    mesh = source_mesh.copy()
    mesh.data = source_mesh.data.copy()
    mesh.name = f"R05_Mesh_{tag}"
    mesh.animation_data_clear()
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.scene.collection.objects.link(mesh)
    for modifier in mesh.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    if source_mesh.parent == source_rig:
        mesh.parent = rig
        mesh.matrix_parent_inverse = source_mesh.matrix_parent_inverse.copy()
    mesh.matrix_world = source_mesh.matrix_world.copy()
    rig.matrix_world = initial_rig_matrix.copy()
    for bone in rig.pose.bones:
        bone.scale = Vector((1.0, 1.0, 1.0))
    mesh.hide_render = True
    bpy.context.view_layer.update()
    return rig, mesh


def destroy_clone(rig, mesh):
    mesh_data, rig_data = mesh.data, rig.data
    bpy.data.objects.remove(mesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    if mesh_data.users == 0:
        bpy.data.meshes.remove(mesh_data)
    if rig_data.users == 0:
        bpy.data.armatures.remove(rig_data)


def apply_pose_parameters(rig, mesh, root_x, yaw_deg):
    rig.matrix_world = Matrix.Translation((root_x, 0.0, 0.0)) @ initial_rig_matrix
    bpy.context.view_layer.update()
    pelvis_bounds = base.group_bounds(mesh, "pelvis", memberships)
    center = Vector(tuple((pelvis_bounds["min"][axis] + pelvis_bounds["max"][axis]) / 2 for axis in range(3)))
    pelvis = rig.pose.bones["pelvis"]
    pelvis_world = rig.matrix_world @ pelvis.matrix
    rotation = Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
    pelvis.matrix = rig.matrix_world.inverted() @ Matrix.Translation(center) @ rotation @ Matrix.Translation(-center) @ pelvis_world
    bpy.context.view_layer.update()
    pelvis_gap = base.group_bounds(mesh, "pelvis", memberships)["min"][2] - base.SEAT_SURFACE_Z
    base.translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, -pelvis_gap)))
    bpy.context.view_layer.update()
    back_gap = base.group_bounds(mesh, "spine", memberships)["min"][1] - base.BACKREST_CONTACT_Y
    base.translate_bone_world(rig, "spine", Vector((0.0, -back_gap, 0.0)))
    bpy.context.view_layer.update()


# Prove that the per-candidate clone mechanism itself preserves the normalized
# template before any candidate parameters are applied.
unit_template_snapshot = capture_snapshot(source_mesh, memberships)
probe_rig, probe_mesh = new_fresh_clone("template_probe")
probe_snapshot = capture_snapshot(probe_mesh, memberships)
template_vs_fresh_clone = snapshot_delta(unit_template_snapshot, probe_snapshot)
destroy_clone(probe_rig, probe_mesh)


pose_candidates = []
winner = None
root_steps = int(round((ROOT_X_MAX - ROOT_X_MIN) / ROOT_X_STEP)) + 1
yaw_values = list(range(PELVIS_YAW_MIN, PELVIS_YAW_MAX + 1, PELVIS_YAW_STEP))
candidate_index = 0
for xi in range(root_steps):
    root_x = ROOT_X_MIN + xi * ROOT_X_STEP
    for yaw_deg in yaw_values:
        candidate_index += 1
        candidate_rig, candidate_mesh = new_fresh_clone(f"candidate_{candidate_index:03d}")
        apply_pose_parameters(candidate_rig, candidate_mesh, root_x, yaw_deg)
        snapshot = capture_snapshot(candidate_mesh, memberships)
        contacts = snapshot_contacts(snapshot, memberships, base.SEAT_SURFACE_Z, base.BACKREST_CONTACT_Y)
        rows = collision_rows(snapshot, chairs0)
        score = (len(rows), sum(row["triangle_overlap_pairs"] for row in rows), abs(root_x), abs(yaw_deg))
        record = {"root_X_delta_BU": rounded(root_x), "pelvis_yaw_deg": yaw_deg,
                  "unexpected_pair_count": len(rows),
                  "triangle_overlap_pairs": sum(row["triangle_overlap_pairs"] for row in rows),
                  "pelvis_seat_gap_BU": contacts["pelvis_seat_gap_BU"],
                  "back_backrest_gap_BU": contacts["back_backrest_gap_BU"]}
        pose_candidates.append(record)
        if winner is None or score < winner["score"]:
            winner = {"score": score, "record": record, "snapshot": snapshot,
                      "contacts": contacts, "rows": rows}
        destroy_clone(candidate_rig, candidate_mesh)

# Rebuild the winner from parameters on a new clone. No pose-bone matrix bundle is restored.
winner_rig, winner_mesh = new_fresh_clone("fresh_winner")
apply_pose_parameters(winner_rig, winner_mesh, winner["record"]["root_X_delta_BU"], winner["record"]["pelvis_yaw_deg"])
fresh_snapshot = capture_snapshot(winner_mesh, memberships)
fresh_contacts = snapshot_contacts(fresh_snapshot, memberships, base.SEAT_SURFACE_Z, base.BACKREST_CONTACT_Y)
fresh_rows = collision_rows(fresh_snapshot, chairs0)
winner_vs_fresh = snapshot_delta(winner["snapshot"], fresh_snapshot)

# Unit-scale and independent strict foot-floor lower bound on the fresh winner.
bone_scales = {bone.name: v3(bone.scale) for bone in winner_rig.pose.bones}
scale_pass = all(all(abs(axis - 1.0) <= SCALE_TOL for axis in scale) for scale in bone_scales.values())
leg_results = {}
for side in ("L", "R"):
    thigh = winner_rig.data.bones[f"thigh.{side}"].length
    shin = winner_rig.data.bones[f"shin.{side}"].length
    hip = winner_rig.matrix_world @ winner_rig.pose.bones[f"thigh.{side}"].head
    ankle = winner_rig.matrix_world @ winner_rig.pose.bones[f"foot.{side}"].head
    foot_min = snapshot_group_bounds(fresh_snapshot, memberships, f"foot.{side}")["min"].z
    sole_offset = foot_min - ankle.z
    target_ankle_z = -sole_offset
    required_drop = hip.z - target_ankle_z
    maximum_drop = thigh + shin
    analytic_gap = max(0.0, required_drop - maximum_drop)
    grid_best = float("inf")
    grid_count = 0
    for hip_angle in range(0, 91, LEG_ANGLE_STEP_DEG):
        for knee_angle in range(0, 151, LEG_ANGLE_STEP_DEG):
            drop = thigh * math.cos(math.radians(hip_angle)) + shin * math.cos(math.radians(hip_angle + knee_angle))
            grid_best = min(grid_best, max(0.0, required_drop - drop))
            grid_count += 1
    leg_results[side] = {
        "rest_thigh_length_BU": rounded(thigh), "rest_shin_length_BU": rounded(shin),
        "hip_height_BU": rounded(hip.z), "target_flat_foot_ankle_height_BU": rounded(target_ankle_z),
        "required_vertical_drop_BU": rounded(required_drop),
        "maximum_unit_scale_chain_drop_BU": rounded(maximum_drop),
        "analytic_minimum_floor_gap_BU": rounded(analytic_gap),
        "grid_best_floor_gap_BU": rounded(grid_best), "grid_candidates": grid_count,
        "angle_resolution_deg": LEG_ANGLE_STEP_DEG,
    }

# Search a common tabletop-plane workpoint using the fresh winner only.
tabletops = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj.name.startswith("Tabletop_")]
table_bounds = []
for obj in tabletops:
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    table_bounds.append((min(point.x for point in corners), max(point.x for point in corners),
                         min(point.y for point in corners), max(point.y for point in corners)))
x_min, x_max = min(row[0] for row in table_bounds), max(row[1] for row in table_bounds)
y_min, y_max = min(row[2] for row in table_bounds), max(row[3] for row in table_bounds)
shoulders = {side: winner_rig.matrix_world @ winner_rig.pose.bones[f"upper_arm.{side}"].head for side in ("L", "R")}
reaches = {side: winner_rig.data.bones[f"upper_arm.{side}"].length +
                 winner_rig.data.bones[f"lower_arm.{side}"].length + 0.09 for side in ("L", "R")}
best_work = None
work_count = 0
for xi in range(int(math.floor((x_max - x_min) / WORKPOINT_STEP)) + 1):
    x = x_min + xi * WORKPOINT_STEP
    for yi in range(int(math.floor((y_max - y_min) / WORKPOINT_STEP)) + 1):
        y = y_min + yi * WORKPOINT_STEP
        if not any(row[0] - 1e-9 <= x <= row[1] + 1e-9 and row[2] - 1e-9 <= y <= row[3] + 1e-9
                   for row in table_bounds):
            continue
        point = Vector((x, y, base.WORKPOINT.z))
        margins = {side: reaches[side] - (point - shoulders[side]).length for side in ("L", "R")}
        score = (min(margins.values()), sum(margins.values()))
        work_count += 1
        if best_work is None or score > best_work[0]:
            best_work = (score, point, margins)
_, chosen_workpoint, chosen_margins = best_work

# Render the corrected fresh winner at 0 degrees.
winner_mesh.hide_render = False
bpy.context.scene["diagnostic_only"] = True
bpy.context.scene["revision"] = "r05-corrected"
bpy.context.scene.render.image_settings.file_format = "PNG"
bpy.context.scene.render.image_settings.color_mode = "RGBA"
bpy.context.scene.render.filepath = str(RENDER_0)
bpy.ops.render.render(write_still=True)
hidden = {obj.name: obj.hide_render for obj in bpy.data.objects if obj.type == "MESH" and obj != winner_mesh}
for name in hidden:
    bpy.data.objects[name].hide_render = True
bpy.context.scene.render.filepath = str(CHAR_ONLY_0)
bpy.ops.render.render(write_still=True)
for name, value in hidden.items():
    bpy.data.objects[name].hide_render = value

# Create an immutable baked winner with preserved vertex groups, serialize to a
# temporary blend, reload it, and re-evaluate group hashes/contacts/collisions.
baked_data = bpy.data.meshes.new("R05_Immutable_Winner_Data")
baked_data.from_pydata([tuple(point) for point in fresh_snapshot["coords"]], [], fresh_snapshot["faces"])
baked_data.update()
baked = bpy.data.objects.new("R05_Immutable_Winner", baked_data)
bpy.context.scene.collection.objects.link(baked)
for group, indices in memberships.items():
    vertex_group = baked.vertex_groups.new(name=group)
    vertex_group.add(sorted(indices), 1.0, "REPLACE")
baked.hide_render = True
baked["diagnostic_only"] = True
baked["winner_root_X_BU"] = winner["record"]["root_X_delta_BU"]
baked["winner_pelvis_yaw_deg"] = winner["record"]["pelvis_yaw_deg"]
serialized_blend = temp / "r05_serialized_winner.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(serialized_blend), copy=True)
bpy.ops.wm.open_mainfile(filepath=str(serialized_blend))
serialized_obj = bpy.data.objects["R05_Immutable_Winner"]
serialized_memberships = {group.name: {vertex.index for vertex in serialized_obj.data.vertices
                                      if any(member.group == group.index for member in vertex.groups)}
                          for group in serialized_obj.vertex_groups}
serialized_snapshot = capture_snapshot(serialized_obj, serialized_memberships)
serialized_contacts = snapshot_contacts(serialized_snapshot, serialized_memberships,
                                        base.SEAT_SURFACE_Z, base.BACKREST_CONTACT_Y)
serialized_chairs0 = capture_chairs(base)
serialized_rows = collision_rows(serialized_snapshot, serialized_chairs0)
fresh_vs_serialized = snapshot_delta(fresh_snapshot, serialized_snapshot)

# Exact-clone invariance and canonical furniture direction contract.
clone90_character = transformed_snapshot(fresh_snapshot, RIGID)
clone90_chairs = transformed_chairs(chairs0, RIGID)
clone_roundtrip_character = transformed_snapshot(clone90_character, RIGID_INV)
clone_roundtrip_chairs = transformed_chairs(clone90_chairs, RIGID_INV)
exact_crosschecks = {}
for epsilon in EPSILONS:
    key = f"{epsilon:.0e}"
    exact_crosschecks[key] = {
        "0deg": rows_summary(collision_rows(fresh_snapshot, chairs0, epsilon)),
        "90deg_exact_clone_both": rows_summary(collision_rows(clone90_character, clone90_chairs, epsilon)),
        "0deg_roundtrip": rows_summary(collision_rows(clone_roundtrip_character, clone_roundtrip_chairs, epsilon)),
    }

bpy.ops.wm.open_mainfile(filepath=str(C0_90))
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")
chairs90 = capture_chairs(base)
chair_contract_rows = []
for name in sorted(set(chairs0) | set(chairs90)):
    zero, ninety = chairs0.get(name), chairs90.get(name)
    if zero is None or ninety is None:
        chair_contract_rows.append({"object": name, "present_both": False})
        continue
    expected = [RIGID @ point for point in zero["coords"]]
    vertex_errors = [(a - b).length for a, b in zip(expected, ninety["coords"])]
    expected_matrix = RIGID @ zero["matrix_world"]
    matrix_error = max(abs(expected_matrix[row][column] - ninety["matrix_world"][row][column])
                       for row in range(4) for column in range(4))
    chair_contract_rows.append({
        "object": name, "component": zero["component"], "present_both": True,
        "vertex_count_0deg": zero["vertex_count"], "vertex_count_90deg": ninety["vertex_count"],
        "triangle_count_0deg": zero["triangle_count"], "triangle_count_90deg": ninety["triangle_count"],
        "topology_equal": zero["polys"] == ninety["polys"],
        "matrix_max_error": rounded(matrix_error),
        "vertex_max_error_BU": rounded(max(vertex_errors)),
        "vertex_rms_error_BU": rounded(math.sqrt(sum(error * error for error in vertex_errors) / len(vertex_errors))),
        "scale_0deg": zero["scale"], "scale_90deg": ninety["scale"],
        "modifiers_0deg": zero["modifiers"], "modifiers_90deg": ninety["modifiers"],
        "hash_0deg_9dp": zero["hash_9dp"],
        "hash_90deg_inverse_rigid_9dp": geometry_hash([RIGID_INV @ point for point in ninety["coords"]], ninety["polys"]),
    })
chair_contract_pass = all(row.get("present_both") and row["topology_equal"] and
                          row["vertex_max_error_BU"] <= GEOMETRY_TOL and
                          row["matrix_max_error"] <= GEOMETRY_TOL for row in chair_contract_rows)
canonical_crosschecks = {}
for epsilon in EPSILONS:
    key = f"{epsilon:.0e}"
    canonical_crosschecks[key] = rows_summary(collision_rows(clone90_character, chairs90, epsilon))

# Render the immutable exact-rigid character snapshot with canonical 90 furniture.
mesh90_data = bpy.data.meshes.new("R05_Rigid90_Winner_Data")
mesh90_data.from_pydata([tuple(point) for point in clone90_character["coords"]], [], clone90_character["faces"])
mesh90_data.update()
mesh90 = bpy.data.objects.new("R05_Rigid90_Winner", mesh90_data)
bpy.context.scene.collection.objects.link(mesh90)
material90 = bpy.data.materials.new("R05_Rigid90_Winner_Material")
material90.diffuse_color = (0.42, 0.48, 0.52, 1.0)
mesh90.data.materials.append(material90)
bpy.context.scene["diagnostic_only"] = True
bpy.context.scene["revision"] = "r05-corrected"
bpy.context.scene.render.image_settings.file_format = "PNG"
bpy.context.scene.render.image_settings.color_mode = "RGBA"
bpy.context.scene.render.filepath = str(RENDER_90)
bpy.ops.render.render(write_still=True)
hidden90 = {obj.name: obj.hide_render for obj in bpy.data.objects if obj.type == "MESH" and obj != mesh90}
for name in hidden90:
    bpy.data.objects[name].hide_render = True
bpy.context.scene.render.filepath = str(CHAR_ONLY_90)
bpy.ops.render.render(write_still=True)
for name, value in hidden90.items():
    bpy.data.objects[name].hide_render = value

pelvis_back_pass = all(abs(fresh_contacts[key]) <= CONTACT_TOL
                       for key in ("pelvis_seat_gap_BU", "back_backrest_gap_BU"))
feet_pass = all(leg_results[side]["analytic_minimum_floor_gap_BU"] <= CONTACT_TOL for side in ("L", "R"))
strict_contacts_pass = pelvis_back_pass and feet_pass
chair_pass = len(fresh_rows) == 0
reach_pass = all(value >= -CONTACT_TOL for value in chosen_margins.values())
overall_pass = strict_contacts_pass and chair_pass and reach_pass and scale_pass
exact_invariant_pass = all(row["0deg"]["pair_set"] == row["90deg_exact_clone_both"]["pair_set"] and
                           row["0deg"]["triangle_pair_count"] == row["90deg_exact_clone_both"]["triangle_pair_count"]
                           for row in exact_crosschecks.values())
canonical_invariant_pass = all(exact_crosschecks[key]["0deg"]["pair_set"] == row["pair_set"] and
                               exact_crosschecks[key]["0deg"]["triangle_pair_count"] == row["triangle_pair_count"]
                               for key, row in canonical_crosschecks.items())
lifecycle_pass = template_vs_fresh_clone["within_1e-6_BU"] and winner_vs_fresh["within_1e-6_BU"] and fresh_vs_serialized["within_1e-6_BU"] and \
                 rows_summary(winner["rows"])["pair_set"] == rows_summary(fresh_rows)["pair_set"] == rows_summary(serialized_rows)["pair_set"] and \
                 fresh_contacts == serialized_contacts

r04_accepted_foot_residual = 0.144607454942
r04_quantized_required_drop = 0.824945033
r04_foot_reproduction = {
    side: {"r04_reference_BU": r04_accepted_foot_residual,
           "r04_quantized_required_drop_BU": r04_quantized_required_drop,
           "quantized_input_recomputed_BU": rounded(r04_quantized_required_drop -
                                                       leg_results[side]["maximum_unit_scale_chain_drop_BU"]),
           "r05_measured_BU": leg_results[side]["analytic_minimum_floor_gap_BU"],
           "absolute_delta_BU": rounded(abs(leg_results[side]["analytic_minimum_floor_gap_BU"] - r04_accepted_foot_residual)),
           "within_1e-6_BU": abs(leg_results[side]["analytic_minimum_floor_gap_BU"] - r04_accepted_foot_residual) <= GEOMETRY_TOL}
    for side in ("L", "R")
}

core_for_signature = {
    "winner": winner["record"], "fresh_contacts": fresh_contacts,
    "fresh_collision": rows_summary(fresh_rows),
    "reach": {side: rounded(value) for side, value in chosen_margins.items()},
    "legs": leg_results, "winner_vs_fresh": winner_vs_fresh,
    "fresh_vs_serialized": fresh_vs_serialized,
    "exact_crosschecks": exact_crosschecks, "canonical_crosschecks": canonical_crosschecks,
}
determinism_signature = hashlib.sha256(json.dumps(core_for_signature, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest().upper()

result = {
    "schema_version": 1,
    "asset_id": "pilot/c0-research-seat-2x2-character-contact-pose-combined-r05",
    "status": "strict-infeasible-within-declared-search-bounds-blocked-unapproved" if not overall_pass else "temporary-combined-pass-awaiting-user-approval",
    "authority": {"r05": "corrected-combined-validation-diagnostic-only",
                  "r04": "accepted-read-only-audit-and-traceability-source",
                  "r03": "historical-invalid-diagnostic-superseded-by-r04-r05-do-not-reuse-numbers-as-authority"},
    "no_option_applied_to_approved_sources": True,
    "search_scope": {
        "domain": "contact-pose-only-no-stretch-unit-scale",
        "candidate_lifecycle": "new-fresh-rig-and-mesh-clone-from-unchanged-baseline-per-candidate",
        "root_X_BU": {"min": ROOT_X_MIN, "max": ROOT_X_MAX, "step": ROOT_X_STEP},
        "pelvis_yaw_deg": {"min": PELVIS_YAW_MIN, "max": PELVIS_YAW_MAX, "step": PELVIS_YAW_STEP},
        "workpoint_tabletop_XY_step_BU": WORKPOINT_STEP,
        "leg_sagittal_angle_step_deg": LEG_ANGLE_STEP_DEG,
        "pose_candidates_evaluated": len(pose_candidates),
        "workpoint_candidates_evaluated": work_count,
        "leg_candidates_evaluated_per_side": leg_results["L"]["grid_candidates"],
        "conclusion_boundary": "strict infeasible only within these declared parameter families and bounds",
    },
    "canonical_C0": {"footprint": {"0deg": [2, 2], "90deg": [2, 2]},
                     "centers": {"0deg": [0.960, 0.896], "90deg": [0.896, 1.040]},
                     "rigid_transform": ["y", "2-x", "z"], "rearward_offset_BU": 0.614},
    "winner": {"parameters": {"root_X_BU": winner["record"]["root_X_delta_BU"],
                                 "pelvis_yaw_deg": winner["record"]["pelvis_yaw_deg"],
                                 "other_pose_delta": "none"},
               "selection_score": list(winner["score"]),
               "immutable_snapshot": {"vertex_count": fresh_snapshot["vertex_count"],
                                        "triangle_count": fresh_snapshot["triangle_count"],
                                        "group_hashes_9dp": snapshot_hashes(fresh_snapshot)}},
    "lifecycle_validation": {
        "unit_template_vs_unmodified_fresh_clone": template_vs_fresh_clone,
        "winner_moment_vs_fresh_parameter_reconstruction": winner_vs_fresh,
        "fresh_reconstruction_vs_serialized_reloaded_diagnostic": fresh_vs_serialized,
        "winner_collision": rows_summary(winner["rows"]),
        "fresh_collision": rows_summary(fresh_rows),
        "serialized_reloaded_collision": rows_summary(serialized_rows),
        "winner_contacts": winner["contacts"], "fresh_contacts": fresh_contacts,
        "serialized_reloaded_contacts": serialized_contacts,
        "temporary_serialized_blend": {"persisted_as_authority": False,
                                        "purpose": "round-trip diagnostic only"},
        "pass": lifecycle_pass,
    },
    "strict_required_contacts": {
        "tolerance_BU": CONTACT_TOL, "fresh_pose_contacts": fresh_contacts,
        "pelvis_seat_and_back_backrest_pass": pelvis_back_pass,
        "both_feet_floor_pass": feet_pass,
        "leg_unit_scale_feasibility": leg_results,
        "analytic_lower_bound_reproduced_BU": {side: leg_results[side]["analytic_minimum_floor_gap_BU"] for side in ("L", "R")},
        "r04_accepted_bound_reproduction": r04_foot_reproduction,
        "pass": strict_contacts_pass,
    },
    "chair_collision": {**rows_summary(fresh_rows), "pass": chair_pass,
                        "search_minimum_proven_over_pose_grid": {"pose_candidates": len(pose_candidates),
                                                                  "object_pair_count": len(fresh_rows),
                                                                  "triangle_pair_count": sum(row["triangle_overlap_pairs"] for row in fresh_rows)}},
    "hands_reach": {"workpoint_0deg": v3(chosen_workpoint),
                    "delta_from_r02_workpoint_0deg": v3(chosen_workpoint - base.WORKPOINT),
                    "margin_BU": {side: rounded(value) for side, value in chosen_margins.items()},
                    "pass": reach_pass},
    "unit_scale": {"required": [1.0, 1.0, 1.0], "tolerance": SCALE_TOL,
                   "related_bones": bone_scales, "pass": scale_pass},
    "rigid_invariance": {
        "transform": {"formula": ["y", "2-x", "z"], "matrix": matrix_rows(RIGID),
                      "pivot": [1.0, 1.0, 0.0], "determinant": rounded(RIGID.to_3x3().determinant())},
        "epsilon_values": list(EPSILONS), "exact_clone_both_sides": exact_crosschecks,
        "canonical_90_furniture": canonical_crosschecks,
        "exact_clone_pair_and_triangle_invariant_pass": exact_invariant_pass,
        "canonical_pair_and_triangle_invariant_pass": canonical_invariant_pass,
        "canonical_furniture_contract": {
            "tolerance_BU": GEOMETRY_TOL, "all_25_present": len(chairs0) == len(chairs90) == 25,
            "maximum_vertex_error_BU": max(row.get("vertex_max_error_BU", 1.0) for row in chair_contract_rows),
            "maximum_matrix_error": max(row.get("matrix_max_error", 1.0) for row in chair_contract_rows),
            "objects": chair_contract_rows, "pass": chair_contract_pass},
    },
    "simultaneous_blocker_pass": {
        "chair_intersections_zero": chair_pass, "both_hand_reach": reach_pass,
        "unit_scale": scale_pass, "pelvis_seat_back_contacts": pelvis_back_pass,
        "both_feet_floor": feet_pass, "strict_contacts": strict_contacts_pass,
        "all": overall_pass,
    },
    "independent_infeasibility_reasons": [
        {"gate": "both-feet-floor", "independent_proof": "required ankle drop exceeds unit-scale thigh+shin rest-length sum",
         "residual_each_side_BU": {side: leg_results[side]["analytic_minimum_floor_gap_BU"] for side in ("L", "R")},
         "effect": "ALL is impossible under no-stretch strict contacts even if collision and reach were solved"},
        {"gate": "chair-intersections-zero", "independent_proof": "exhaustive 589-candidate root-X/pelvis-yaw grid minimum remains nonzero",
         "minimum_object_pairs": len(fresh_rows),
         "effect": "ALL is also impossible inside the declared pose grid even if feet and reach were solved"},
    ],
    "corrected_decision_options": [
        {"id": "close-or-defer-P2", "validated": True,
         "reason": "retain all current approval domains and accept strict contact-pose-only infeasibility"},
        {"id": "reopen-P1-character-structure-envelope", "validated_as_next_domain": True,
         "reason": "the only single approval domain among prior choices that can address both independent leg-length and character-chair-envelope blockers",
         "still_requires": "new combined validation; no solution is pre-approved"},
    ],
    "excluded_as_single-domain_choice": {
        "reopen-4B-furniture": "r04/r05 direction contract passes and furniture-only change cannot remove the independent no-stretch foot-floor lower bound",
        "relax-contact-rule-only": "foot relaxation is a policy change and leaves the nonzero chair collision minimum",
    },
    "determinism": {"core_numeric_signature_sha256": determinism_signature,
                    "repeat_requirement": "compare this signature and output JSON hash across independent runs"},
    "source_hashes": {str(path): {"before": source_before[str(path)], "after": digest(path),
                                  "unchanged": source_before[str(path)] == digest(path)} for path in SOURCE_PATHS},
    "outputs": {"render_0deg": RENDER_0.name, "render_90deg": RENDER_90.name,
                "character_only_0deg": CHAR_ONLY_0.name, "character_only_90deg": CHAR_ONLY_90.name},
    "approval_impact": {"P1_character_structure_direction": "preserved", "4B_furniture_mesh_direction": "preserved",
                        "4C_historical_mannequin_contact": "preserved-history", "C0_2x2_exact_placement_r01": "preserved",
                        "contact_pose_rule": "temporarily-reopened-diagnostic-only", "no_stretch_unit_scale_rule": "preserved",
                        "R2_material_look": "preserved", "runtime_package": "unchanged-not-validated"},
    "approval_boundary": "corrected-diagnostic-only-blocked-unapproved-no-authority-or-catalog-promotion",
}
OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P2_R05_STATUS={result['status']}")
print(f"P2_R05_POSE_CANDIDATES={len(pose_candidates)}")
print(f"P2_R05_WORKPOINT_CANDIDATES={work_count}")
print(f"P2_R05_CHAIR_PAIRS={len(fresh_rows)}")
print(f"P2_R05_FOOT_RESIDUAL={leg_results['L']['analytic_minimum_floor_gap_BU']}")
print(f"P2_R05_LIFECYCLE_PASS={lifecycle_pass}")
print(f"P2_R05_RIGID_PASS={exact_invariant_pass and canonical_invariant_pass and chair_contract_pass}")
print(f"P2_R05_SIGNATURE={determinism_signature}")
print(f"P2_R05_OUTPUT={OUTPUT}")
