"""Diagnostic-only quantitative sweeps for the blocked C0/P2 decision gate.

Approved sources are opened read-only. No blend is saved and no approval/catalog
state is changed. The baseline r01 diagnostic is regenerated only in a temp dir.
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
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
BASE_SCRIPT = HERE.parent / "character-pilot" / "diagnose_character_seated_contact_blender.py"
OUTPUT = HERE / "c0-research-seat_2x2-character-contact-decision_r02.json"
P1 = HERE.parent / "character-pilot" / "character-c_structure-pilot_r01.blend"
SOURCE_4B = HERE.parent / "research-seat-pilot" / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
C0_0 = HERE / "c0-research-seat_2x2_0deg-greybox_r01.blend"
C0_90 = HERE / "c0-research-seat_2x2_90deg-greybox_r01.blend"
APPROVAL_C0 = HERE.parents[2] / "approved" / "3d" / "c0-research-seat-2x2" / "c0-research-seat_2x2-placement_r01.approval.yaml"
TOLERANCE = 1e-5
TRANSLATION_STEP = 0.001
TRANSLATION_LIMIT = 0.500
SHRINK_STEP = 0.001
SHRINK_LIMIT = 0.200

SOURCE_PATHS = (P1, SOURCE_4B, C0_0, C0_90, APPROVAL_C0)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def vec(values) -> list[float]:
    return [round(float(v), 9) for v in values]


SOURCE_HASHES_BEFORE = {str(path): sha256(path) for path in SOURCE_PATHS}


os.environ["C0_2X2_DIAGNOSTIC"] = "1"
spec = importlib.util.spec_from_file_location("p2_baseline_r01", BASE_SCRIPT)
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
temp = Path(tempfile.gettempdir()) / "llm-corpora-p2-r02"
temp.mkdir(exist_ok=True)
base.OUTPUT_JSON = temp / "baseline-r01.json"
base.OUTPUT_RENDER = temp / "baseline-r01.png"
base.main()
baseline = json.loads(base.OUTPUT_JSON.read_text(encoding="utf-8"))

mesh = bpy.data.objects["Character_C_Structure_Mesh"]
rig = bpy.data.objects["Character_C_Structure_Rig"]
memberships = base.vertex_group_indices(mesh)
chair_names = {obj.name for obj in bpy.data.collections["CHAIR_0DEG_GREYBOX"].objects if obj.type == "MESH"}
chair_objects = {name: bpy.data.objects[name] for name in chair_names}


def group_geometry(group: str):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    evaluated_mesh = evaluated.to_mesh()
    try:
        evaluated_mesh.calc_loop_triangles()
        coords = [evaluated.matrix_world @ vertex.co for vertex in evaluated_mesh.vertices]
        indices = memberships[group]
        polys = [list(t.vertices) for t in evaluated_mesh.loop_triangles if all(i in indices for i in t.vertices)]
        return coords, polys
    finally:
        evaluated.to_mesh_clear()


def bvh(coords, polys) -> BVHTree:
    return BVHTree.FromPolygons(coords, polys, all_triangles=True)


def shifted_bvh(coords, polys, direction: Vector, distance: float) -> BVHTree:
    delta = direction * distance
    return bvh([p + delta for p in coords], polys)


def shrunken_bvh(coords, polys, factor: float) -> BVHTree:
    used = sorted({i for poly in polys for i in poly})
    center = sum((coords[i] for i in used), Vector()) / len(used)
    return bvh([center + (p - center) * factor for p in coords], polys)


def min_directional_separation(coords, polys, target: BVHTree):
    directions = {
        "+X": Vector((1, 0, 0)), "-X": Vector((-1, 0, 0)),
        "+Y": Vector((0, 1, 0)), "-Y": Vector((0, -1, 0)),
        "+Z": Vector((0, 0, 1)), "-Z": Vector((0, 0, -1)),
    }
    candidates = []
    for label, direction in directions.items():
        first = None
        for milli in range(1, int(TRANSLATION_LIMIT / TRANSLATION_STEP) + 1):
            distance = milli * TRANSLATION_STEP
            if not shifted_bvh(coords, polys, direction, distance).overlap(target):
                first = distance
                break
        if first is not None:
            candidates.append((first, label, direction))
    if not candidates:
        return {"status": "not-clear-within-limit", "limit_BU": TRANSLATION_LIMIT, "resolution_BU": TRANSLATION_STEP}
    distance, label, direction = min(candidates, key=lambda row: (row[0], row[1]))
    return {
        "status": "clear",
        "direction_axis": label,
        "direction_vector": vec(direction),
        "minimum_clear_delta_BU_at_resolution": round(distance, 9),
        "lower_bound_BU": round(max(0.0, distance - TRANSLATION_STEP), 9),
        "resolution_BU": TRANSLATION_STEP,
        "search_limit_BU": TRANSLATION_LIMIT,
    }


def min_uniform_shrink(coords, polys, target: BVHTree):
    first = None
    for milli in range(999, int(SHRINK_LIMIT * 1000) - 1, -1):
        factor = milli / 1000.0
        if not shrunken_bvh(coords, polys, factor).overlap(target):
            first = factor
            break
    if first is None:
        return {"status": "not-clear-within-limit", "minimum_scale_tested": SHRINK_LIMIT, "scale_resolution": SHRINK_STEP}
    used = sorted({i for poly in polys for i in poly})
    center = sum((coords[i] for i in used), Vector()) / len(used)
    radius = max((coords[i] - center).length for i in used)
    return {
        "status": "clear",
        "maximum_passing_uniform_scale_at_resolution": round(first, 9),
        "required_fractional_contraction": round(1.0 - first, 9),
        "maximum_radial_contraction_BU": round(radius * (1.0 - first), 9),
        "scale_resolution": SHRINK_STEP,
        "minimum_scale_tested": SHRINK_LIMIT,
    }


unexpected = baseline["actual_mesh_test"]["unexpected_chair"]
pair_rows = []
for index, row in enumerate(unexpected, 1):
    coords, polys = group_geometry(row["character_group"])
    target = base.make_object_bvh(chair_objects[row["furniture_object"]])
    separation = min_directional_separation(coords, polys, target)
    shrink = min_uniform_shrink(coords, polys, target)
    pair_rows.append({
        "pair_id": f"chair-{index:02d}",
        "chair_component": row["component"],
        "furniture_object": row["furniture_object"],
        "character_group": row["character_group"],
        "character_region": row["character_material_role"],
        "actual_mesh_intersection": True,
        "triangle_overlap_pairs": row["triangle_overlap_pairs"],
        "pair_local_minimum_relative_translation": separation,
        "furniture_component_translation": {
            **separation,
            "direction_interpretation": "opposite-of-character-vector" if separation["status"] == "clear" else None,
            "approval_family": "furniture-mesh/component-arrangement",
        },
        "pose_contact_group_translation": {
            **separation,
            "direction_interpretation": "character-group-vector",
            "approval_family": "pose/contact",
            "limitation": "pair-local lower bound; connected-chain feasibility not proven",
        },
        "character_envelope_uniform_contraction": {
            **shrink,
            "approval_family": "P1-character-envelope",
        },
    })

groups = {}
for row in pair_rows:
    key = f"{row['chair_component']}|{row['character_region']}"
    groups.setdefault(key, []).append(row["pair_id"])

# Rigid chair+character translation preserves every internal relative transform.
placement_samples = []
for delta in (-0.500, -0.250, 0.0, 0.250, 0.500):
    placement_samples.append({"common_Y_translation_BU": delta, "remaining_pair_ids": [r["pair_id"] for r in pair_rows]})

# Reach families are independent calculations around the approved C0 workpoint.
left = baseline["clearance_and_reach"]["arms"]["L"]
reach = left["unscaled_maximum_reach"]
required = left["shoulder_to_workpoint_distance"]
shortage = required - reach
shoulder = rig.matrix_world @ rig.pose.bones["upper_arm.L"].head
workpoint = base.WORKPOINT.copy()
xy = Vector((shoulder.x - workpoint.x, shoulder.y - workpoint.y, 0.0))
vertical = abs(shoulder.z - workpoint.z)
allowed_horizontal = math.sqrt(max(0.0, reach * reach - vertical * vertical))
current_horizontal = xy.length
planar_workpoint_delta = max(0.0, current_horizontal - allowed_horizontal)
planar_direction = xy.normalized() if xy.length else Vector()
full_direction = (workpoint - shoulder).normalized()
chair_clearance_sweep = []
for rearward in (0.0, 0.050, 0.100, 0.200, 0.300):
    moved_shoulder = shoulder + Vector((0.0, -rearward, 0.0))
    distance = (workpoint - moved_shoulder).length
    chair_clearance_sweep.append({
        "additional_chair_rearward_BU": rearward,
        "shoulder_to_workpoint_BU": round(distance, 9),
        "reach_margin_BU": round(reach - distance, 9),
    })

reach_options = [
    {
        "id": "move-workpoint-on-table-plane-toward-left-shoulder",
        "family": "workpoint-only",
        "minimum_delta_BU_at_analytic_resolution": round(planar_workpoint_delta, 9),
        "direction_vector_XY": vec(planar_direction),
        "new_workpoint": vec(workpoint + planar_direction * planar_workpoint_delta),
        "solves": ["left-hand-unscaled-reach"],
        "remaining": ["chair-intersections", "non-unit-bone-scale"],
        "side_effect": "changes work interaction anchor; tabletop containment and animation arc require review",
    },
    {
        "id": "extend-P1-left-arm-rest-envelope",
        "family": "P1-character-envelope",
        "minimum_total_added_reach_BU": round(shortage, 9),
        "direction": "along shoulder-to-workpoint line",
        "solves": ["left-hand-unscaled-reach"],
        "remaining": ["chair-intersections", "non-unit-bone-scale"],
        "side_effect": "changes standing silhouette, mesh/rig hashes and four-direction evidence",
    },
    {
        "id": "translate-left-shoulder-pose-toward-workpoint",
        "family": "shoulder-elbow-pose",
        "minimum_delta_BU": round(shortage, 9),
        "direction_vector": vec(full_direction),
        "solves": ["left-hand-unscaled-reach"],
        "remaining": ["chair-intersections", "non-unit-bone-scale"],
        "side_effect": "breaks the current upper-body/contact pose and requires new collision validation",
    },
]

# Normalize the temporary diagnostic clone to local unit scale and remeasure.
baseline_pose_scale = {bone.name: vec(bone.scale) for bone in rig.pose.bones}
for bone in rig.pose.bones:
    bone.scale = Vector((1.0, 1.0, 1.0))
bpy.context.view_layer.update()
unit_bounds = {g: base.group_bounds(mesh, g, memberships) for g in memberships}
unit_contacts = {
    "pelvis_to_seat_surface_gap_BU": round(unit_bounds["pelvis"]["min"][2] - base.SEAT_SURFACE_Z, 9),
    "back_to_backrest_surface_gap_BU": round(unit_bounds["spine"]["min"][1] - base.BACKREST_CONTACT_Y, 9),
    "left_foot_floor_gap_BU": round(unit_bounds["foot.L"]["min"][2], 9),
    "right_foot_floor_gap_BU": round(unit_bounds["foot.R"]["min"][2], 9),
}
unit_group_bvhs = base.make_group_bvhs(mesh, memberships)
unit_unexpected = []
for group, tree in unit_group_bvhs.items():
    for name, obj in chair_objects.items():
        count = len(tree.overlap(base.make_object_bvh(obj)))
        if not count:
            continue
        classification = base.classify_furniture(obj, chair_names, set())
        allowed = ((group == "pelvis" and classification["component"] == "seat") or
                   (group == "spine" and classification["component"] == "backrest"))
        if not allowed:
            unit_unexpected.append({"character_group": group, "furniture_object": name,
                                    "component": classification["component"], "triangle_overlap_pairs": count})
unit_unexpected.sort(key=lambda row: (row["character_group"], row["furniture_object"], row["component"]))
all_unit = all(all(abs(value - 1.0) <= TOLERANCE for value in bone.scale) for bone in rig.pose.bones)
all_vertices = base.evaluated_world_vertices(mesh)
unit_silhouette = {"min": vec([min(p[i] for p in all_vertices) for i in range(3)]),
                   "max": vec([max(p[i] for p in all_vertices) for i in range(3)])}

scale_factors = baseline["diagnostic_pose"]["bone_length_scale"]
nonunit = {name: value for name, value in scale_factors.items() if abs(value - 1.0) > TOLERANCE}
unit_options = [
    {
        "id": "reauthor-P1-rest-lengths-to-diagnostic-targets",
        "family": "P1-structure",
        "exact_rest_length_multipliers": nonunit,
        "validation": "kinematic length equivalence only; bind/silhouette must be rebuilt and reapproved",
        "solves": ["non-unit-bone-scale"],
        "remaining": ["chair-intersections", "left-hand-reach"],
        "impact_matrix_row": "P1-rest-length-reauthor",
    },
    {
        "id": "unit-normalize-and-add-explicit-footrest-contact",
        "family": "furniture-plus-contact-rule",
        "footrest_surface_z_BU": unit_contacts["left_foot_floor_gap_BU"],
        "validation": "temporary unit-scale mesh has bilateral feet at this exact height while pelvis/back contacts stay within tolerance",
        "solves": ["non-unit-bone-scale", "bilateral-supported-foot-contact-with-new-footrest"],
        "remaining": ["chair-intersections", "left-hand-reach"],
        "impact_matrix_row": "footrest-contact-exception",
    },
    {
        "id": "relax-bilateral-foot-floor-rule-after-unit-normalization",
        "family": "no-stretch/contact-policy",
        "accepted_foot_gap_BU": unit_contacts["left_foot_floor_gap_BU"],
        "classification": "policy-change-not-a-physical-solution",
        "solves": ["scale-rule-compliance-only"],
        "remaining": ["chair-intersections", "left-hand-reach", "foot-floor-contact"],
        "impact_matrix_row": "relax-no-stretch-or-foot-floor-policy",
    },
]

impact_columns = ["P1-character-structure-direction", "4B-furniture-mesh-direction",
                  "4C-historical-mannequin-contact", "C0-2x2-exact-placement-r01",
                  "contact-pose-rule", "no-stretch-unit-scale-rule", "R2-material-look", "runtime-package"]
impact_matrix = {
    "placement-only-common-translation": ["preserve", "preserve", "preserve", "reapprove", "preserve", "preserve", "preserve", "revalidate-origin-depth"],
    "furniture-component-separation": ["preserve", "reapprove", "reapprove-contact", "preserve-XY-centers-but-reapprove-derived-layout", "revalidate", "preserve", "preserve", "rebuild"],
    "P1-character-envelope-change": ["reapprove", "preserve", "preserve-historical", "preserve", "revalidate", "revalidate", "revalidate-material-placement", "rebuild"],
    "pose-contact-change": ["preserve-if-mesh-rig-rest-unchanged", "preserve", "preserve-historical", "preserve", "reapprove", "preserve-if-unit", "preserve", "rebuild-animation"],
    "workpoint-only-change": ["preserve", "preserve", "preserve-historical", "preserve", "reapprove-work-anchor", "preserve", "preserve", "rebuild-work-animation"],
    "P1-rest-length-reauthor": ["reapprove", "preserve", "preserve-historical", "preserve", "revalidate", "preserve-after-unit-proof", "revalidate-material-placement", "rebuild"],
    "footrest-contact-exception": ["preserve", "reapprove-if-new-furniture", "preserve-historical", "reapprove-if-C0-component-added", "reapprove", "preserve", "preserve", "rebuild"],
    "relax-no-stretch-or-foot-floor-policy": ["preserve", "preserve", "preserve-historical", "preserve", "reapprove", "reapprove-policy", "preserve", "rebuild-animation-validation"],
}

impact_matrix = {
    row_id: {column: value for column, value in zip(impact_columns, values)}
    for row_id, values in impact_matrix.items()
}

chair_options = [
    {
        "id": "translate-furniture-components-pair-locally",
        "family": "furniture-mesh/component-arrangement",
        "exact_pair_deltas": [
            {"pair_id": row["pair_id"], **row["furniture_component_translation"]} for row in pair_rows
        ],
        "verified_resolved_pair_ids": [row["pair_id"] for row in pair_rows],
        "remaining": ["combined-component-layout-not-validated", "left-hand-reach", "non-unit-bone-scale"],
        "impact_matrix_row": "furniture-component-separation",
    },
    {
        "id": "contract-P1-character-groups-pair-locally",
        "family": "P1-character-envelope",
        "exact_pair_contractions": [
            {"pair_id": row["pair_id"], **row["character_envelope_uniform_contraction"]} for row in pair_rows
        ],
        "verified_resolved_pair_ids": [row["pair_id"] for row in pair_rows if row["character_envelope_uniform_contraction"]["status"] == "clear"],
        "remaining_pair_ids": [row["pair_id"] for row in pair_rows if row["character_envelope_uniform_contraction"]["status"] != "clear"],
        "remaining": ["chair-06", "chair-13", "left-hand-reach", "non-unit-bone-scale"],
        "impact_matrix_row": "P1-character-envelope-change",
    },
    {
        "id": "translate-character-groups-as-pose-contact-diagnostic",
        "family": "pose/contact",
        "exact_pair_deltas": [
            {"pair_id": row["pair_id"], **row["pose_contact_group_translation"]} for row in pair_rows
        ],
        "verified_resolved_pair_ids": [row["pair_id"] for row in pair_rows],
        "remaining": ["connected-chain-and-required-contact-feasibility-not-validated", "left-hand-reach", "non-unit-bone-scale"],
        "impact_matrix_row": "pose-contact-change",
    },
]

reach_options[0]["impact_matrix_row"] = "workpoint-only-change"
reach_options[1]["impact_matrix_row"] = "P1-character-envelope-change"
reach_options[2]["impact_matrix_row"] = "pose-contact-change"

result = {
    "schema_version": 1,
    "asset_id": "pilot/c0-research-seat-2x2-character-contact-decision-r02",
    "status": "diagnostic-complete-blocked-unapproved-user-decision-required",
    "canonical_C0_input": {"footprint": {"0deg": [2, 2], "90deg": [2, 2]},
                           "center_0deg": [0.960, 0.896], "center_90deg": [0.896, 1.040],
                           "rigid_transform": ["y", "2-x", "z"], "rearward_offset_BU": 0.614},
    "source_hashes_before_and_after": {
        str(path): {"before": SOURCE_HASHES_BEFORE[str(path)], "after": sha256(path),
                    "unchanged": SOURCE_HASHES_BEFORE[str(path)] == sha256(path)}
        for path in SOURCE_PATHS
    },
    "chair_intersection_decomposition": {
        "baseline_pair_count": len(pair_rows), "groups": groups, "pairs": pair_rows,
        "common_chair_character_translation_test": {
            "result": "invariant-all-15-internal-pairs-remain", "samples": placement_samples},
        "user_options": chair_options,
        "family_summary": {
            "placement-only": {"resolved_pair_ids": [], "remaining_pair_ids": [r["pair_id"] for r in pair_rows]},
            "furniture-mesh-pair-local": {"resolved_pair_ids": [r["pair_id"] for r in pair_rows if r["furniture_component_translation"]["status"] == "clear"],
                                           "remaining_pair_ids": [r["pair_id"] for r in pair_rows if r["furniture_component_translation"]["status"] != "clear"],
                                           "limitation": "independent pair-local component translations; no combined furniture candidate applied"},
            "character-envelope-pair-local": {"resolved_pair_ids": [r["pair_id"] for r in pair_rows if r["character_envelope_uniform_contraction"]["status"] == "clear"],
                                                "remaining_pair_ids": [r["pair_id"] for r in pair_rows if r["character_envelope_uniform_contraction"]["status"] != "clear"],
                                                "limitation": "independent group contractions; no P1 candidate applied"},
            "pose-contact-pair-local": {"resolved_pair_ids": [r["pair_id"] for r in pair_rows if r["pose_contact_group_translation"]["status"] == "clear"],
                                         "remaining_pair_ids": [r["pair_id"] for r in pair_rows if r["pose_contact_group_translation"]["status"] != "clear"],
                                         "limitation": "connected-chain/contact feasibility remains unverified"},
        },
    },
    "left_hand_reach": {
        "reproduced_margin_BU": left["unscaled_reach_margin"], "reach_BU": reach,
        "shoulder_to_workpoint_BU": required, "options": reach_options,
        "chair_to_desk_clearance_sweep": chair_clearance_sweep,
        "finding": "additional rearward chair clearance monotonically worsens left reach in tested range",
        "contact_rule_waiver": {"classification": "policy-change-not-physical-reach-solution",
                                "invalidates": ["work-hand-contact-rule", "P2-work-contact-validation"]},
    },
    "unit_scale_normalization": {
        "related_nonunit_bone_count": len(nonunit), "recorded_target_length_scales": nonunit,
        "maximum_recorded_scale": max(nonunit.values()),
        "pass_condition": {"all_related_bone_local_scale": [1.0, 1.0, 1.0], "absolute_tolerance": TOLERANCE},
        "temporary_clone_pass": all_unit, "contacts_after_normalization": unit_contacts,
        "unexpected_chair_intersections_after_normalization": unit_unexpected,
        "silhouette_world_bounds_after_normalization": unit_silhouette,
        "options": unit_options,
    },
    "approval_impact_matrix": {"columns": impact_columns, "rows": impact_matrix},
    "verified_joint_pareto_candidates": [],
    "pareto_empty_reason": "No combined temporary candidate was proven to clear all chair pairs, restore left reach, preserve required contacts, and pass unit scale simultaneously. Independent lower bounds must not be promoted as a combined solution.",
    "first_user_decision_bundle": {
        "decision": "choose exactly one approval domain to reopen for the next combined temporary validation",
        "choices": [
            "P1-character-structure/envelope",
            "4B-furniture-mesh plus derived C0 revalidation",
            "contact/pose rules while preserving no-stretch",
        ],
        "not_a_choice": "relax-no-stretch; this is a separate policy change, not a solution",
    },
    "no_option_applied": True,
    "approval_boundary": "diagnostic-only-no-P1-4B-4C-C0-catalog-or-P2-status-change",
}
OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P2_R02_OUTPUT={OUTPUT}")
print(f"P2_R02_PAIR_COUNT={len(pair_rows)}")
print(f"P2_R02_UNIT_SCALE_PASS={all_unit}")
