"""Read-only r04 audit of r03 0/90 rigid-transform collision invariance."""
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
OUTPUT = HERE / "c0-research-seat_2x2-character-contact-rigid-invariance-audit_r04.json"
P1 = HERE.parent / "character-pilot" / "character-c_structure-pilot_r01.blend"
SOURCE_4B = HERE.parent / "research-seat-pilot" / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
C0_0 = HERE / "c0-research-seat_2x2_0deg-greybox_r01.blend"
C0_90 = HERE / "c0-research-seat_2x2_90deg-greybox_r01.blend"
C0_APPROVAL = HERE.parents[2] / "approved" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2-placement_r01.approval.yaml"
R03_JSON = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r03.json"
SOURCE_PATHS = (P1, SOURCE_4B, C0_0, C0_90, C0_APPROVAL, R03_JSON)
RIGID = Matrix(((0.0, 1.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 2.0),
                (0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0)))
RIGID_INV = RIGID.inverted()
EPSILONS = (0.0, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5)
POSE_ROOT_X = -0.140
POSE_PELVIS_YAW_DEG = -15
CONTACT_TOL = 1e-5
ROOT_X_MIN, ROOT_X_MAX, ROOT_X_STEP = -0.150, 0.150, 0.010
PELVIS_YAW_MIN, PELVIS_YAW_MAX, PELVIS_YAW_STEP = -45, 45, 5


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rounded(value: float) -> float:
    return round(float(value), 12)


def matrix_rows(matrix: Matrix):
    return [[rounded(value) for value in row] for row in matrix]


def geometry_hash(coords, polys, decimals=9):
    h = hashlib.sha256()
    for point in coords:
        for value in point:
            h.update(struct.pack("<d", round(float(value), decimals)))
    for poly in polys:
        h.update(struct.pack("<I", len(poly)))
        for index in poly:
            h.update(struct.pack("<I", int(index)))
    return h.hexdigest().upper()


def transformed(snapshot, matrix: Matrix):
    return {**snapshot, "coords": [matrix @ point for point in snapshot["coords"]]}


def capture_object(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coords = [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
        polys = [list(triangle.vertices) for triangle in evaluated_mesh.loop_triangles]
        return {
            "name": obj.name,
            "coords": coords,
            "polys": polys,
            "vertex_count": len(coords),
            "triangle_count": len(polys),
            "object_matrix_world": obj.matrix_world.copy(),
            "object_scale": [float(value) for value in obj.scale],
            "parent": obj.parent.name if obj.parent else None,
            "modifiers": [{"name": modifier.name, "type": modifier.type, "show_viewport": modifier.show_viewport,
                           "show_render": modifier.show_render} for modifier in obj.modifiers],
            "component": str(obj.get("component_role", "unknown")),
            "evaluated_world_hash_9dp": geometry_hash(coords, polys),
        }
    finally:
        evaluated.to_mesh_clear()


def capture_groups(mesh, memberships):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coords = [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
        result = {}
        for group, indices in memberships.items():
            polys = [list(tri.vertices) for tri in evaluated_mesh.loop_triangles if all(i in indices for i in tri.vertices)]
            if polys:
                result[group] = {"name": group, "coords": coords, "polys": polys,
                                 "vertex_count": len(coords), "triangle_count": len(polys),
                                 "evaluated_world_hash_9dp": geometry_hash(coords, polys)}
        return result, len(coords), len(evaluated_mesh.loop_triangles)
    finally:
        evaluated.to_mesh_clear()


def collision_rows(groups, chairs, epsilon):
    chair_trees = {name: BVHTree.FromPolygons(row["coords"], row["polys"], all_triangles=True, epsilon=epsilon)
                   for name, row in chairs.items()}
    rows = []
    for group, geometry in sorted(groups.items()):
        tree = BVHTree.FromPolygons(geometry["coords"], geometry["polys"], all_triangles=True, epsilon=epsilon)
        for name, chair in sorted(chairs.items()):
            overlap = tree.overlap(chair_trees[name])
            if not overlap:
                continue
            allowed = ((group == "pelvis" and chair["component"] == "seat") or
                       (group == "spine" and chair["component"] == "backrest"))
            if not allowed:
                rows.append({"pair": f"{group}|{name}", "character_group": group, "chair_object": name,
                             "component": chair["component"], "triangle_pair_count": len(overlap)})
    return rows


def rows_summary(rows):
    return {"object_pair_count": len(rows), "triangle_pair_count": sum(row["triangle_pair_count"] for row in rows),
            "pair_set": sorted(row["pair"] for row in rows), "rows": rows}


source_before = {str(path): digest(path) for path in SOURCE_PATHS}
os.environ["C0_2X2_DIAGNOSTIC"] = "1"
spec = importlib.util.spec_from_file_location("p2_base_for_r04", BASE_SCRIPT)
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
temp = Path(tempfile.gettempdir()) / "llm-corpora-p2-r04"
temp.mkdir(exist_ok=True)
base.OUTPUT_JSON = temp / "baseline.json"
base.OUTPUT_RENDER = temp / "baseline.png"
base.main()

mesh = bpy.data.objects["Character_C_Structure_Mesh"]
rig = bpy.data.objects["Character_C_Structure_Rig"]
memberships = base.vertex_group_indices(mesh)
for bone in rig.pose.bones:
    bone.scale = Vector((1.0, 1.0, 1.0))
bpy.context.view_layer.update()
unit_pose_matrices = {bone.name: bone.matrix.copy() for bone in rig.pose.bones}
unit_rig_matrix = rig.matrix_world.copy()
chair_names0 = sorted(obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH")
chair_objects0 = [bpy.data.objects[name] for name in chair_names0]
chair_trees0 = {obj.name: base.make_object_bvh(obj) for obj in chair_objects0}


def restore_unit_pose():
    rig.matrix_world = unit_rig_matrix.copy()
    for bone in rig.pose.bones:
        bone.matrix = unit_pose_matrices[bone.name].copy()
    bpy.context.view_layer.update()


def align_strict_pelvis_back():
    pelvis_gap = base.group_bounds(mesh, "pelvis", memberships)["min"][2] - base.SEAT_SURFACE_Z
    base.translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, -pelvis_gap)))
    bpy.context.view_layer.update()
    back_gap = base.group_bounds(mesh, "spine", memberships)["min"][1] - base.BACKREST_CONTACT_Y
    base.translate_bone_world(rig, "spine", Vector((0.0, -back_gap, 0.0)))
    bpy.context.view_layer.update()


def r03_unexpected_rows():
    rows = []
    group_trees = base.make_group_bvhs(mesh, memberships)
    for group, tree in sorted(group_trees.items()):
        for obj in chair_objects0:
            count = len(tree.overlap(chair_trees0[obj.name]))
            if not count:
                continue
            component = base.classify_furniture(obj, set(chair_names0), set())["component"]
            allowed = ((group == "pelvis" and component == "seat") or
                       (group == "spine" and component == "backrest"))
            if not allowed:
                rows.append({"pair": f"{group}|{obj.name}", "character_group": group,
                             "chair_object": obj.name, "component": component,
                             "triangle_pair_count": count})
    return rows


# Reproduce the exact r03 search lifecycle. In addition to the matrices r03
# stored, retain evaluated geometry at the instant the winning score is seen.
best = None
root_steps = int(round((ROOT_X_MAX - ROOT_X_MIN) / ROOT_X_STEP)) + 1
for xi in range(root_steps):
    root_x = ROOT_X_MIN + xi * ROOT_X_STEP
    for yaw_deg in range(PELVIS_YAW_MIN, PELVIS_YAW_MAX + 1, PELVIS_YAW_STEP):
        restore_unit_pose()
        rig.matrix_world = Matrix.Translation((root_x, 0.0, 0.0)) @ unit_rig_matrix
        bpy.context.view_layer.update()
        pelvis_bounds = base.group_bounds(mesh, "pelvis", memberships)
        center = Vector(tuple((pelvis_bounds["min"][axis] + pelvis_bounds["max"][axis]) / 2 for axis in range(3)))
        pelvis_bone = rig.pose.bones["pelvis"]
        pelvis_world = rig.matrix_world @ pelvis_bone.matrix
        rotation = Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
        pelvis_bone.matrix = rig.matrix_world.inverted() @ Matrix.Translation(center) @ rotation @ Matrix.Translation(-center) @ pelvis_world
        bpy.context.view_layer.update()
        align_strict_pelvis_back()
        rows = r03_unexpected_rows()
        score = (len(rows), sum(row["triangle_pair_count"] for row in rows), abs(root_x), abs(yaw_deg))
        if best is None or score < best[0]:
            groups_at_win, vc_at_win, tc_at_win = capture_groups(mesh, memberships)
            best = (score, root_x, yaw_deg, rows,
                    {bone.name: bone.matrix.copy() for bone in rig.pose.bones}, rig.matrix_world.copy(),
                    groups_at_win, vc_at_win, tc_at_win)

(best_score, best_root_x, best_yaw_deg, best_rows_at_win, best_pose_matrices,
 best_rig_matrix, groups_at_win, character_vertex_count, character_triangle_count) = best

# Reproduce r03's post-search restoration/bake path separately. Assigning every
# hierarchical pose-bone matrix is not assumed to recreate the winning evaluated mesh.
rig.matrix_world = best_rig_matrix.copy()
for bone in rig.pose.bones:
    bone.matrix = best_pose_matrices[bone.name].copy()
bpy.context.view_layer.update()
groups_after_restore, _, _ = capture_groups(mesh, memberships)
rows_after_restore = r03_unexpected_rows()
restore_vertex_errors = []
for group in sorted(groups_at_win):
    restore_vertex_errors.extend((a - b).length for a, b in zip(groups_at_win[group]["coords"],
                                                                groups_after_restore[group]["coords"]))

# The corrected invariant authority uses the evaluated mesh from the winning
# search instant, because that is the geometry to which r03's reported 4 pairs refer.
groups0 = groups_at_win
leg_rest_lengths = {
    side: (rig.data.bones[f"thigh.{side}"].length, rig.data.bones[f"shin.{side}"].length)
    for side in ("L", "R")
}
character0_info = {
    "source": "P1 evaluated armature mesh at exact r03 winning search instant",
    "object_matrix_world": matrix_rows(mesh.matrix_world), "object_scale": [float(v) for v in mesh.scale],
    "object_origin_world": [rounded(value) for value in mesh.matrix_world.translation],
    "rig_matrix_world_at_win": matrix_rows(best_rig_matrix),
    "vertex_count": character_vertex_count, "triangle_count": character_triangle_count,
    "modifiers": [{"name": m.name, "type": m.type, "show_viewport": m.show_viewport, "show_render": m.show_render}
                  for m in mesh.modifiers],
    "group_hashes_9dp": {group: row["evaluated_world_hash_9dp"] for group, row in groups0.items()},
}
chairs0 = {name: capture_object(bpy.data.objects[name]) for name in chair_names0}

groups_clone90 = {name: transformed(row, RIGID) for name, row in groups0.items()}
chairs_clone90 = {name: transformed(row, RIGID) for name, row in chairs0.items()}
groups_roundtrip = {name: transformed(row, RIGID_INV) for name, row in groups_clone90.items()}
chairs_roundtrip = {name: transformed(row, RIGID_INV) for name, row in chairs_clone90.items()}
character_roundtrip_errors = []
for group in sorted(groups0):
    character_roundtrip_errors.extend((a - b).length for a, b in zip(groups0[group]["coords"],
                                                                     groups_roundtrip[group]["coords"]))

epsilon_crosschecks = {}
for epsilon in EPSILONS:
    key = f"{epsilon:.0e}"
    epsilon_crosschecks[key] = {
        "0deg_original": rows_summary(collision_rows(groups0, chairs0, epsilon)),
        "90deg_exact_clone_both_sides": rows_summary(collision_rows(groups_clone90, chairs_clone90, epsilon)),
        "0deg_roundtrip_from_clone": rows_summary(collision_rows(groups_roundtrip, chairs_roundtrip, epsilon)),
    }

bpy.ops.wm.open_mainfile(filepath=str(C0_90))
chair_names90 = sorted(obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH")
chairs90 = {name: capture_object(bpy.data.objects[name]) for name in chair_names90}

chair_comparison = []
for name in sorted(set(chairs0) | set(chairs90)):
    zero = chairs0.get(name)
    ninety = chairs90.get(name)
    if zero is None or ninety is None:
        chair_comparison.append({"object": name, "present_0deg": zero is not None, "present_90deg": ninety is not None})
        continue
    expected = RIGID @ zero["object_matrix_world"]
    matrix_error = max(abs(expected[row][col] - ninety["object_matrix_world"][row][col]) for row in range(4) for col in range(4))
    expected_coords = [RIGID @ point for point in zero["coords"]]
    vertex_errors = [(a - b).length for a, b in zip(expected_coords, ninety["coords"])]
    inverse_coords = [RIGID_INV @ point for point in ninety["coords"]]
    chair_comparison.append({
        "object": name, "component": zero["component"],
        "vertex_count_0deg": zero["vertex_count"], "vertex_count_90deg": ninety["vertex_count"],
        "triangle_count_0deg": zero["triangle_count"], "triangle_count_90deg": ninety["triangle_count"],
        "modifiers_0deg": zero["modifiers"], "modifiers_90deg": ninety["modifiers"],
        "evaluation_state_0deg": "evaluated depsgraph mesh", "evaluation_state_90deg": "evaluated depsgraph mesh",
        "parent_0deg": zero["parent"], "parent_90deg": ninety["parent"],
        "scale_0deg": zero["object_scale"], "scale_90deg": ninety["object_scale"],
        "pivot_world_0deg": [rounded(value) for value in zero["object_matrix_world"].translation],
        "pivot_world_90deg": [rounded(value) for value in ninety["object_matrix_world"].translation],
        "matrix_expected_rigid_times_0deg": matrix_rows(expected), "matrix_actual_90deg": matrix_rows(ninety["object_matrix_world"]),
        "matrix_max_abs_error": rounded(matrix_error),
        "vertex_max_error_BU": rounded(max(vertex_errors) if vertex_errors else 0.0),
        "vertex_rms_error_BU": rounded(math.sqrt(sum(value * value for value in vertex_errors) / len(vertex_errors)) if vertex_errors else 0.0),
        "0deg_world_hash_9dp": zero["evaluated_world_hash_9dp"],
        "90deg_inverse_rigid_world_hash_9dp": geometry_hash(inverse_coords, ninety["polys"]),
        "topology_equal": zero["polys"] == ninety["polys"],
    })

canonical90_crosschecks = {}
r03_baked_groups90 = {name: transformed(row, RIGID) for name, row in groups_after_restore.items()}
for epsilon in EPSILONS:
    key = f"{epsilon:.0e}"
    canonical90_crosschecks[key] = rows_summary(collision_rows(groups_clone90, chairs90, epsilon))

r03_lifecycle_crosscheck = {
    "winning_search_instant_0deg": rows_summary(best_rows_at_win),
    "post_search_hierarchical_matrix_restore_0deg": rows_summary(rows_after_restore),
    "post_restore_baked_character_vs_canonical_90_chair": rows_summary(
        collision_rows(r03_baked_groups90, chairs90, 0.0)
    ),
    "winning_vs_post_restore_character_vertex_max_error_BU": rounded(max(restore_vertex_errors)),
    "winning_vs_post_restore_character_vertex_rms_error_BU": rounded(
        math.sqrt(sum(value * value for value in restore_vertex_errors) / len(restore_vertex_errors))
    ),
    "winning_group_hashes_9dp": {name: row["evaluated_world_hash_9dp"] for name, row in groups_at_win.items()},
    "post_restore_group_hashes_9dp": {name: row["evaluated_world_hash_9dp"] for name, row in groups_after_restore.items()},
    "all_group_hashes_equal": all(groups_at_win[name]["evaluated_world_hash_9dp"] ==
                                   groups_after_restore[name]["evaluated_world_hash_9dp"]
                                   for name in groups_at_win),
}

# Direction-independent strict foot-floor feasibility from P1 rest lengths.
leg_audit = {}
for side in ("L", "R"):
    thigh, shin = leg_rest_lengths[side]
    required_drop = 0.824945033
    maximum_drop = thigh + shin
    leg_audit[side] = {"required_ankle_drop_BU": rounded(required_drop), "maximum_unit_scale_chain_drop_BU": rounded(maximum_drop),
                       "minimum_floor_residual_BU": rounded(required_drop - maximum_drop)}

zero_eps = epsilon_crosschecks["0e+00"]
clone_invariant = (zero_eps["0deg_original"]["pair_set"] == zero_eps["90deg_exact_clone_both_sides"]["pair_set"] and
                   zero_eps["0deg_original"]["object_pair_count"] == zero_eps["90deg_exact_clone_both_sides"]["object_pair_count"])
geometry_contract_pass = all(row.get("topology_equal", False) and row.get("vertex_max_error_BU", 1.0) <= 1e-6 and
                             row.get("matrix_max_abs_error", 1.0) <= 1e-6 for row in chair_comparison)

result = {
    "schema_version": 1,
    "asset_id": "pilot/c0-research-seat-2x2-character-contact-rigid-invariance-audit-r04",
    "status": "read-only-audit-complete-r03-direction-collision-count-not-valid-for-user-gate",
    "source_integrity": {str(path): {"before": source_before[str(path)], "after": digest(path),
                                     "unchanged": source_before[str(path)] == digest(path)} for path in SOURCE_PATHS},
    "rigid_transform": {"formula": ["y", "2-x", "z"], "matrix": matrix_rows(RIGID), "pivot": [1.0, 1.0, 0.0],
                        "orthonormal": True, "determinant_3x3": rounded(RIGID.to_3x3().determinant())},
    "character_input_comparison": {
        "0deg": character0_info,
        "90deg_exact_clone": {"source": "same evaluated 0deg vertices transformed by rigid matrix",
                              "vertex_count": character_vertex_count, "triangle_count": character_triangle_count,
                              "modifier_state": "baked evaluated diagnostic mesh; no second armature evaluation",
                              "object_world_operation": "RIGID @ every evaluated world vertex",
                              "rigid_matrix": matrix_rows(RIGID), "pivot": [1.0, 1.0, 0.0],
                              "group_hashes_9dp": {name: geometry_hash(row["coords"], row["polys"])
                                                   for name, row in groups_clone90.items()},
                              "inverse_rigid_roundtrip_group_hashes_9dp": {
                                  name: geometry_hash(groups_roundtrip[name]["coords"], groups_roundtrip[name]["polys"])
                                  for name in groups_roundtrip}},
        "exact_hash_roundtrip_equal": all(geometry_hash(groups_roundtrip[name]["coords"], groups_roundtrip[name]["polys"]) ==
                                          groups0[name]["evaluated_world_hash_9dp"] for name in groups0),
        "roundtrip_vertex_max_error_BU": rounded(max(character_roundtrip_errors)),
        "roundtrip_vertex_rms_error_BU": rounded(math.sqrt(sum(value * value for value in character_roundtrip_errors) /
                                                             len(character_roundtrip_errors))),
        "same_geometry_proven_within_1e-6_BU": max(character_roundtrip_errors) <= 1e-6,
    },
    "r03_pose_state_lifecycle": {
        "search_candidates": root_steps * len(range(PELVIS_YAW_MIN, PELVIS_YAW_MAX + 1, PELVIS_YAW_STEP)),
        "winning_root_X_BU": rounded(best_root_x), "winning_pelvis_yaw_deg": best_yaw_deg,
        "winning_score": list(best_score),
        **r03_lifecycle_crosscheck,
    },
    "chair_submesh_comparison": chair_comparison,
    "chair_geometry_contract": {"all_25_present": len(chairs0) == len(chairs90) == 25,
                                "exact_rigid_equivalent_within_1e-6_BU": geometry_contract_pass,
                                "maximum_vertex_error_BU": max(row.get("vertex_max_error_BU", 0.0) for row in chair_comparison),
                                "maximum_matrix_error": max(row.get("matrix_max_abs_error", 0.0) for row in chair_comparison)},
    "pair_filter_contract": {"pair_key": "character vertex-group | chair object name", "deduplication": "one row per unique group/object",
                             "triangle_pair_count": "len(BVHTree.overlap)",
                             "allowed_exclusions": ["pelvis|seat", "spine|backrest"], "name_sets_equal": chair_names0 == chair_names90},
    "epsilon_and_transform_crosscheck": {"BVHTree_FromPolygons_epsilon_values": list(EPSILONS),
                                         "exact_clone_and_roundtrip": epsilon_crosschecks,
                                         "canonical_90_chair_with_exact_character_clone": canonical90_crosschecks},
    "audit_findings": {
        "mathematical_clone_pair_set_invariant_at_epsilon_0": clone_invariant,
        "r03_reported_0deg_pair_count": 4,
        "r03_reported_90deg_pair_count": 15,
        "diagnostic_issue": "r03 reported the collision rows captured at the winning search instant, then baked its 90deg character after hierarchical pose-matrix reassignment without proving the evaluated mesh was identical",
        "r03_direction_collision_statement_disposition": "superseded-by-r04; do-not-use-4-to-15-as-a-physical-direction-result",
    },
    "foot_floor_independent_audit": {"leg_results": leg_audit,
                                     "independent_of_chair-direction-collision-count": True,
                                     "strict_pose_only_infeasibility_preserved_if_each_minimum_floor_residual_exceeds_tolerance": all(row["minimum_floor_residual_BU"] > CONTACT_TOL for row in leg_audit.values()),
                                     "tolerance_BU": CONTACT_TOL},
    "approval_boundary": "read-only-diagnostic-audit-no-P1-4B-4C-C0-R2-catalog-or-P2-authority-change",
}
OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"R04_OUTPUT={OUTPUT}")
print(f"R04_CLONE_INVARIANT={clone_invariant}")
print(f"R04_CHAIR_GEOMETRY_CONTRACT_PASS={geometry_contract_pass}")
print(f"R04_EPS0_0={zero_eps['0deg_original']['object_pair_count']}")
print(f"R04_EPS0_CLONE90={zero_eps['90deg_exact_clone_both_sides']['object_pair_count']}")
print(f"R04_EPS0_CANON90={canonical90_crosschecks['0e+00']['object_pair_count']}")
