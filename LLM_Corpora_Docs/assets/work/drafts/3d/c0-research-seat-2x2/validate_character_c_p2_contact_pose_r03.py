"""Combined temporary contact/pose-only validation for C0/P2.

No approved source is saved. The search enforces unit local pose scale and may
change only pose transforms plus a tabletop-plane workpoint in a temp scene.
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import math
import os
import tempfile
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
BASE_SCRIPT = HERE.parent / "character-pilot" / "diagnose_character_seated_contact_blender.py"
OUTPUT = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r03.json"
RENDER_0 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_0deg_r03.png"
RENDER_90 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_90deg_r03.png"
CHAR_ONLY_0 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_0deg-character-only_r03.png"
CHAR_ONLY_90 = HERE / "c0-research-seat_2x2-character-contact-pose-combined_90deg-character-only_r03.png"
P1 = HERE.parent / "character-pilot" / "character-c_structure-pilot_r01.blend"
SOURCE_4B = HERE.parent / "research-seat-pilot" / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
C0_0 = HERE / "c0-research-seat_2x2_0deg-greybox_r01.blend"
C0_90 = HERE / "c0-research-seat_2x2_90deg-greybox_r01.blend"
C0_APPROVAL = HERE.parents[2] / "approved" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2-placement_r01.approval.yaml"
SOURCE_PATHS = (P1, SOURCE_4B, C0_0, C0_90, C0_APPROVAL)
CONTACT_TOL = 1e-5
SCALE_TOL = 1e-5
ROOT_X_MIN, ROOT_X_MAX, ROOT_X_STEP = -0.150, 0.150, 0.010
PELVIS_YAW_MIN, PELVIS_YAW_MAX, PELVIS_YAW_STEP = -45, 45, 5
WORKPOINT_STEP = 0.010
LEG_ANGLE_STEP_DEG = 1


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rounded(value: float) -> float:
    return round(float(value), 9)


def v3(value) -> list[float]:
    return [rounded(x) for x in value]


source_before = {str(path): digest(path) for path in SOURCE_PATHS}
os.environ["C0_2X2_DIAGNOSTIC"] = "1"
spec = importlib.util.spec_from_file_location("p2_base_for_r03", BASE_SCRIPT)
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
temp = Path(tempfile.gettempdir()) / "llm-corpora-p2-r03"
temp.mkdir(exist_ok=True)
base.OUTPUT_JSON = temp / "baseline.json"
base.OUTPUT_RENDER = temp / "baseline.png"
base.main()

mesh = bpy.data.objects["Character_C_Structure_Mesh"]
rig = bpy.data.objects["Character_C_Structure_Rig"]
memberships = base.vertex_group_indices(mesh)
chair_names = sorted(obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH")
chair_objects = [bpy.data.objects[name] for name in chair_names]
chair_trees = {obj.name: base.make_object_bvh(obj) for obj in chair_objects}

# Enforce the approved experimental rule in the temporary duplicate.
for pose_bone in rig.pose.bones:
    pose_bone.scale = Vector((1.0, 1.0, 1.0))
bpy.context.view_layer.update()
unit_pose_matrices = {bone.name: bone.matrix.copy() for bone in rig.pose.bones}
unit_rig_matrix = rig.matrix_world.copy()


def restore_unit_pose() -> None:
    rig.matrix_world = unit_rig_matrix.copy()
    for bone in rig.pose.bones:
        bone.matrix = unit_pose_matrices[bone.name].copy()
    bpy.context.view_layer.update()


def bounds(group: str):
    return base.group_bounds(mesh, group, memberships)


def contacts():
    pelvis, spine, left, right = bounds("pelvis"), bounds("spine"), bounds("foot.L"), bounds("foot.R")
    return {
        "pelvis_seat_gap_BU": rounded(pelvis["min"][2] - base.SEAT_SURFACE_Z),
        "back_backrest_gap_BU": rounded(spine["min"][1] - base.BACKREST_CONTACT_Y),
        "left_foot_floor_gap_BU": rounded(left["min"][2]),
        "right_foot_floor_gap_BU": rounded(right["min"][2]),
    }


def unit_scale_pass() -> bool:
    return all(all(abs(axis - 1.0) <= SCALE_TOL for axis in bone.scale) for bone in rig.pose.bones)


def unexpected_chair_rows():
    rows = []
    group_trees = base.make_group_bvhs(mesh, memberships)
    for group, tree in sorted(group_trees.items()):
        for obj in chair_objects:
            count = len(tree.overlap(chair_trees[obj.name]))
            if not count:
                continue
            classification = base.classify_furniture(obj, set(chair_names), set())
            allowed = ((group == "pelvis" and classification["component"] == "seat") or
                       (group == "spine" and classification["component"] == "backrest"))
            if not allowed:
                rows.append({"character_group": group, "furniture_object": obj.name,
                             "component": classification["component"], "triangle_overlap_pairs": count})
    return rows


def align_strict_pelvis_back() -> None:
    pelvis_gap = bounds("pelvis")["min"][2] - base.SEAT_SURFACE_Z
    base.translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, -pelvis_gap)))
    bpy.context.view_layer.update()
    back_gap = bounds("spine")["min"][1] - base.BACKREST_CONTACT_Y
    base.translate_bone_world(rig, "spine", Vector((0.0, -back_gap, 0.0)))
    bpy.context.view_layer.update()


# Search pose translations/rotation while retaining pelvis-seat and back-backrest.
pose_candidates = []
best = None
root_steps = int(round((ROOT_X_MAX - ROOT_X_MIN) / ROOT_X_STEP)) + 1
yaw_values = list(range(PELVIS_YAW_MIN, PELVIS_YAW_MAX + 1, PELVIS_YAW_STEP))
for xi in range(root_steps):
    root_x = ROOT_X_MIN + xi * ROOT_X_STEP
    for yaw_deg in yaw_values:
        restore_unit_pose()
        rig.matrix_world = Matrix.Translation((root_x, 0.0, 0.0)) @ unit_rig_matrix
        bpy.context.view_layer.update()
        pelvis_bounds = bounds("pelvis")
        center = Vector(tuple((pelvis_bounds["min"][axis] + pelvis_bounds["max"][axis]) / 2 for axis in range(3)))
        pb = rig.pose.bones["pelvis"]
        world = rig.matrix_world @ pb.matrix
        rotation = Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
        pb.matrix = rig.matrix_world.inverted() @ Matrix.Translation(center) @ rotation @ Matrix.Translation(-center) @ world
        bpy.context.view_layer.update()
        align_strict_pelvis_back()
        c = contacts()
        rows = unexpected_chair_rows()
        score = (len(rows), sum(row["triangle_overlap_pairs"] for row in rows), abs(root_x), abs(yaw_deg))
        record = {"root_X_delta_BU": rounded(root_x), "pelvis_yaw_deg": yaw_deg,
                  "unexpected_pair_count": len(rows), "triangle_overlap_pairs": score[1],
                  "pelvis_seat_gap_BU": c["pelvis_seat_gap_BU"], "back_backrest_gap_BU": c["back_backrest_gap_BU"]}
        pose_candidates.append(record)
        if best is None or score < best[0]:
            best = (score, record, {bone.name: bone.matrix.copy() for bone in rig.pose.bones}, rig.matrix_world.copy(), rows, c)

best_score, best_record, best_pose_matrices, best_rig_matrix, best_rows, best_contacts = best
rig.matrix_world = best_rig_matrix.copy()
for bone in rig.pose.bones:
    bone.matrix = best_pose_matrices[bone.name].copy()
bpy.context.view_layer.update()

# Strict foot feasibility: exhaustive sagittal two-link angle grid and analytic bound.
leg_results = {}
for side in ("L", "R"):
    thigh = rig.data.bones[f"thigh.{side}"].length
    shin = rig.data.bones[f"shin.{side}"].length
    hip = rig.matrix_world @ rig.pose.bones[f"thigh.{side}"].head
    ankle = rig.matrix_world @ rig.pose.bones[f"foot.{side}"].head
    foot_min = bounds(f"foot.{side}")["min"][2]
    sole_offset_from_ankle = foot_min - ankle.z
    target_ankle_z = -sole_offset_from_ankle
    required_vertical_drop = hip.z - target_ankle_z
    maximum_chain_drop = thigh + shin
    analytic_gap = max(0.0, required_vertical_drop - maximum_chain_drop)
    best_grid_gap = float("inf")
    evaluated = 0
    for hip_angle in range(0, 91, LEG_ANGLE_STEP_DEG):
        for knee_angle in range(0, 151, LEG_ANGLE_STEP_DEG):
            drop = thigh * math.cos(math.radians(hip_angle)) + shin * math.cos(math.radians(hip_angle + knee_angle))
            gap = max(0.0, required_vertical_drop - drop)
            best_grid_gap = min(best_grid_gap, gap)
            evaluated += 1
    leg_results[side] = {
        "rest_thigh_length_BU": rounded(thigh), "rest_shin_length_BU": rounded(shin),
        "hip_height_BU": rounded(hip.z), "target_flat_foot_ankle_height_BU": rounded(target_ankle_z),
        "required_vertical_drop_BU": rounded(required_vertical_drop),
        "maximum_unit_scale_chain_drop_BU": rounded(maximum_chain_drop),
        "analytic_minimum_floor_gap_BU": rounded(analytic_gap),
        "grid_best_floor_gap_BU": rounded(best_grid_gap), "grid_candidates": evaluated,
        "angle_resolution_deg": LEG_ANGLE_STEP_DEG,
    }

# Search one common tabletop-plane workpoint for both hands at the best pose.
tabletops = [obj for obj in bpy.data.objects if obj.type == "MESH" and obj.name.startswith("Tabletop_")]
table_bounds = []
for obj in tabletops:
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    table_bounds.append((min(p.x for p in corners), max(p.x for p in corners), min(p.y for p in corners), max(p.y for p in corners)))
x_min, x_max = min(b[0] for b in table_bounds), max(b[1] for b in table_bounds)
y_min, y_max = min(b[2] for b in table_bounds), max(b[3] for b in table_bounds)
work_z = base.WORKPOINT.z
shoulders = {side: rig.matrix_world @ rig.pose.bones[f"upper_arm.{side}"].head for side in ("L", "R")}
reaches = {side: rig.data.bones[f"upper_arm.{side}"].length + rig.data.bones[f"lower_arm.{side}"].length + 0.09 for side in ("L", "R")}
work_count = 0
best_work = None
x_steps = int(math.floor((x_max - x_min) / WORKPOINT_STEP)) + 1
y_steps = int(math.floor((y_max - y_min) / WORKPOINT_STEP)) + 1
for xi in range(x_steps):
    x = x_min + xi * WORKPOINT_STEP
    for yi in range(y_steps):
        y = y_min + yi * WORKPOINT_STEP
        if not any(b[0] - 1e-9 <= x <= b[1] + 1e-9 and b[2] - 1e-9 <= y <= b[3] + 1e-9 for b in table_bounds):
            continue
        point = Vector((x, y, work_z))
        margins = {side: reaches[side] - (point - shoulders[side]).length for side in ("L", "R")}
        score = (min(margins.values()), sum(margins.values()))
        work_count += 1
        if best_work is None or score > best_work[0]:
            best_work = (score, point, margins)
_, chosen_workpoint, chosen_margins = best_work

strict_contacts_pass = all(abs(best_contacts[key]) <= CONTACT_TOL for key in ("pelvis_seat_gap_BU", "back_backrest_gap_BU")) and all(
    leg_results[side]["analytic_minimum_floor_gap_BU"] <= CONTACT_TOL for side in ("L", "R")
)
chair_pass = len(best_rows) == 0
reach_pass = all(value >= -CONTACT_TOL for value in chosen_margins.values())
scale_pass = unit_scale_pass()
overall_pass = strict_contacts_pass and chair_pass and reach_pass and scale_pass

# Render the best-residual 0-degree diagnostic state; it is not a candidate.
scene = bpy.context.scene
scene["diagnostic_only"] = True
scene["strict_combined_pass"] = overall_pass
scene.render.filepath = str(RENDER_0)
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
hidden_0 = {obj.name: obj.hide_render for obj in bpy.data.objects if obj.type == "MESH" and obj != mesh}
for name in hidden_0:
    bpy.data.objects[name].hide_render = True
scene.render.filepath = str(CHAR_ONLY_0)
bpy.ops.render.render(write_still=True)
for name, value in hidden_0.items():
    bpy.data.objects[name].hide_render = value

# Bake the evaluated unit-scale diagnostic pose in memory, then apply only the
# approved world rigid transform. This prevents direction-specific re-posing.
depsgraph = bpy.context.evaluated_depsgraph_get()
evaluated0 = mesh.evaluated_get(depsgraph)
evaluated_mesh0 = evaluated0.to_mesh()
evaluated_mesh0.calc_loop_triangles()
coords0_world = [evaluated0.matrix_world @ vertex.co for vertex in evaluated_mesh0.vertices]
faces0 = [list(poly.vertices) for poly in evaluated_mesh0.polygons]
group_polys0 = {
    group: [list(tri.vertices) for tri in evaluated_mesh0.loop_triangles if all(i in indices for i in tri.vertices)]
    for group, indices in memberships.items()
}
evaluated0.to_mesh_clear()
rigid = Matrix(((0.0, 1.0, 0.0, 0.0), (-1.0, 0.0, 0.0, 2.0),
                (0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0)))
bpy.ops.wm.open_mainfile(filepath=str(C0_90))
base.remove_collection("MANNEQUIN_SEATED_CONTACT_0DEG")
coords90_world = [rigid @ point for point in coords0_world]
mesh90_data = bpy.data.meshes.new("Character_C_Rigid90_Diagnostic_MeshData")
mesh90_data.from_pydata([tuple(point) for point in coords90_world], [], faces0)
mesh90_data.update()
mesh90 = bpy.data.objects.new("Character_C_Rigid90_Diagnostic_Mesh", mesh90_data)
bpy.context.scene.collection.objects.link(mesh90)
material90 = bpy.data.materials.new("Character_C_Rigid90_Diagnostic_Material")
material90.diffuse_color = (0.42, 0.48, 0.52, 1.0)
mesh90.data.materials.append(material90)
bpy.context.view_layer.update()
chair_names90 = sorted(obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH")
chair_objects90 = [bpy.data.objects[name] for name in chair_names90]
chair_trees90 = {obj.name: base.make_object_bvh(obj) for obj in chair_objects90}
group_trees90 = {
    group: base.BVHTree.FromPolygons(coords90_world, polys, all_triangles=True)
    for group, polys in group_polys0.items() if polys
}
unexpected90 = []
for group, tree in sorted(group_trees90.items()):
    for obj in chair_objects90:
        count = len(tree.overlap(chair_trees90[obj.name]))
        if not count:
            continue
        classification = base.classify_furniture(obj, set(chair_names90), set())
        allowed = ((group == "pelvis" and classification["component"] == "seat") or
                   (group == "spine" and classification["component"] == "backrest"))
        if not allowed:
            unexpected90.append({"character_group": group, "furniture_object": obj.name,
                                 "component": classification["component"], "triangle_overlap_pairs": count})
workpoint90 = rigid @ chosen_workpoint
shoulders90 = {side: rigid @ shoulders[side] for side in ("L", "R")}
reach90 = {side: rounded(reaches[side] - (workpoint90 - shoulders90[side]).length) for side in ("L", "R")}
scene90 = bpy.context.scene
scene90["diagnostic_only"] = True
scene90["direction_specific_repose"] = False
scene90.render.filepath = str(RENDER_90)
scene90.render.image_settings.file_format = "PNG"
scene90.render.image_settings.color_mode = "RGBA"
bpy.ops.render.render(write_still=True)
hidden_90 = {obj.name: obj.hide_render for obj in bpy.data.objects if obj.type == "MESH" and obj != mesh90}
for name in hidden_90:
    bpy.data.objects[name].hide_render = True
scene90.render.filepath = str(CHAR_ONLY_90)
bpy.ops.render.render(write_still=True)
for name, value in hidden_90.items():
    bpy.data.objects[name].hide_render = value

result = {
    "schema_version": 1,
    "asset_id": "pilot/c0-research-seat-2x2-character-contact-pose-combined-r03",
    "status": "strict-infeasible-within-search-bounds-blocked-unapproved" if not overall_pass else "temporary-combined-pass-awaiting-user-approval",
    "no_option_applied_to_approved_sources": True,
    "search_scope": {
        "domain": "contact-pose-only-no-stretch",
        "root_X_BU": {"min": ROOT_X_MIN, "max": ROOT_X_MAX, "step": ROOT_X_STEP},
        "pelvis_yaw_deg": {"min": PELVIS_YAW_MIN, "max": PELVIS_YAW_MAX, "step": PELVIS_YAW_STEP},
        "workpoint_tabletop_XY_step_BU": WORKPOINT_STEP,
        "leg_sagittal_angle_step_deg": LEG_ANGLE_STEP_DEG,
        "pose_candidates_evaluated": len(pose_candidates),
        "workpoint_candidates_evaluated": work_count,
        "leg_candidates_evaluated_per_side": leg_results["L"]["grid_candidates"],
    },
    "canonical_C0": {"footprint": {"0deg": [2, 2], "90deg": [2, 2]},
                     "centers": {"0deg": [0.960, 0.896], "90deg": [0.896, 1.040]},
                     "rigid_transform": ["y", "2-x", "z"], "rearward_offset_BU": 0.614},
    "strict_required_contacts": {"tolerance_BU": CONTACT_TOL, "best_pose_contacts": best_contacts,
                                  "leg_unit_scale_feasibility": leg_results, "pass": strict_contacts_pass},
    "best_pose_delta": {"root_X_BU": best_record["root_X_delta_BU"], "pelvis_yaw_deg": best_record["pelvis_yaw_deg"],
                        "other_pose_translation_or_rotation": "none"},
    "best_workpoint": {"position_0deg": v3(chosen_workpoint),
                       "delta_from_r02_workpoint_0deg": v3(chosen_workpoint - base.WORKPOINT),
                       "reach_margin_BU": {side: rounded(value) for side, value in chosen_margins.items()},
                       "pass": reach_pass},
    "best_collision_residual": {"unexpected_pair_count": len(best_rows),
                                "triangle_overlap_pairs": sum(row["triangle_overlap_pairs"] for row in best_rows),
                                "pairs": best_rows, "pass": chair_pass},
    "unit_scale": {"required": [1.0, 1.0, 1.0], "tolerance": SCALE_TOL, "pass": scale_pass},
    "simultaneous_blocker_pass": {"chair_intersections_zero": chair_pass, "both_hand_reach": reach_pass,
                                  "unit_scale": scale_pass, "strict_contacts": strict_contacts_pass,
                                  "all": overall_pass},
    "direction_validation": {"method": "evaluated-unit-scale-pose-baked-then-approved-rigid-world-transform",
                             "direction_specific_repose": False, "0deg_to_90deg_transform": ["y", "2-x", "z"],
                             "invariant_metrics": ["mesh intersections", "contact distances", "reach distances", "local scale"],
                             "actual_0deg_unexpected_pair_count": len(best_rows),
                             "actual_90deg_unexpected_pair_count": len(unexpected90),
                             "0deg_reach_margin_BU": {side: rounded(value) for side, value in chosen_margins.items()},
                             "90deg_reach_margin_BU": reach90,
                             "actual_pair_count_invariant": len(best_rows) == len(unexpected90),
                             "reach_invariant_within_tolerance": all(abs(chosen_margins[side] - reach90[side]) <= CONTACT_TOL for side in ("L", "R")),
                             "status": "rigid-transform-only-applied-actual-collision-result-not-invariant"},
    "nonapproved_contact_rule_comparison": {
        "unit-normalized_current-pose-foot-gap_BU": 0.528460503,
        "classification": "foot-floor relaxation is a policy change, not a physical solution or approval candidate",
        "not_applied": True,
    },
    "approval_impact": {"P1_character_structure_direction": "preserved", "4B_furniture_mesh_direction": "preserved",
                        "4C_historical_mannequin_contact": "preserved-history; strict production contact not proven",
                        "C0_2x2_exact_placement_r01": "preserved", "contact_pose_rule": "temporarily-reopened-diagnostic-only",
                        "no_stretch_unit_scale_rule": "preserved", "R2_material_look": "preserved",
                        "runtime_package": "unchanged-not-validated"},
    "source_hashes": {str(path): {"before": source_before[str(path)], "after": digest(path),
                                  "unchanged": source_before[str(path)] == digest(path)} for path in SOURCE_PATHS},
    "outputs": {"render_0deg": RENDER_0.name, "render_90deg": RENDER_90.name,
                "character_only_0deg": CHAR_ONLY_0.name, "character_only_90deg": CHAR_ONLY_90.name},
    "next_user_decision": {
        "decision": "accept strict contact-pose-only infeasibility and choose whether to close P2 or reopen a different approval domain",
        "choices_not_executed": ["close-or-defer-P2", "reopen-P1-character-structure-envelope", "reopen-4B-furniture-mesh-derived-C0"],
    },
    "approval_boundary": "temporary-diagnostic-only-no-P2-pose-contact-authority-promotion",
}
OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P2_R03_STATUS={result['status']}")
print(f"P2_R03_POSE_CANDIDATES={len(pose_candidates)}")
print(f"P2_R03_WORKPOINT_CANDIDATES={work_count}")
print(f"P2_R03_BEST_CHAIR_PAIRS={len(best_rows)}")
print(f"P2_R03_OUTPUT={OUTPUT}")
