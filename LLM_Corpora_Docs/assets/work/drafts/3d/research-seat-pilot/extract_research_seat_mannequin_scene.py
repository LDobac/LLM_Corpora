"""Extract gate-4C geometry, contact, collision, joint, and projection evidence."""

from __future__ import annotations

import json
import math
import sys
from collections import Counter
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from extract_research_seat_blend_manifest import flattened_matrix, mesh_sha256, sha256_file
from extract_research_seat_chair_scene_manifest import minimum_surface_distance
from inspect_research_seat_pilot_chair_0deg import (
    bvh_for_object,
    colliding_pairs,
    combined_bounds,
    mesh_objects,
    projected_basis_1x,
    projected_bbox,
    rectangle_intersection,
    sample_first_hits,
    spatial_bounds,
)
from research_seat_pilot_chair import CHAIR_CONFIG
from research_seat_pilot_geometry import CONFIG as DESK_CONFIG
from research_seat_pilot_mannequin import MANNEQUIN_CONFIG, validate_mannequin_contact


def object_manifest(obj: bpy.types.Object) -> dict:
    return {
        "mesh_sha256": mesh_sha256(obj.data),
        "mesh_vertex_count": len(obj.data.vertices),
        "mesh_polygon_count": len(obj.data.polygons),
        "matrix_local": flattened_matrix(obj.matrix_local),
        "matrix_world": flattened_matrix(obj.matrix_world),
        "parent": obj.parent.name if obj.parent else None,
        "component_role": obj.get("component_role"),
        "component_id": obj.get("component_id"),
        "side": obj.get("side"),
        "start_joint": obj.get("start_joint"),
        "end_joint": obj.get("end_joint"),
        "spatial_bounds": [round(value, 9) for value in spatial_bounds(obj)],
    }


def point_surface_distance(point: Vector, objects: list[bpy.types.Object]) -> float:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    minimum = math.inf
    for obj in objects:
        nearest = bvh_for_object(obj, depsgraph).find_nearest(point)
        if nearest[0] is not None:
            minimum = min(minimum, (point - nearest[0]).length)
    return minimum


def projected_height_pixels_1x(
    scene: bpy.types.Scene, camera: bpy.types.Object, objects: list[bpy.types.Object]
) -> float:
    bounds = projected_bbox(scene, camera, objects)
    return (bounds[3] - bounds[1]) * scene.render.resolution_y / DESK_CONFIG["camera"]["work_scale"]


def projected_segment_height_pixels_1x(
    scene: bpy.types.Scene, camera: bpy.types.Object, bottom: Vector, top: Vector
) -> float:
    first = world_to_camera_view(scene, camera, bottom)
    second = world_to_camera_view(scene, camera, top)
    return (
        abs(second.y - first.y)
        * scene.render.resolution_y
        / DESK_CONFIG["camera"]["work_scale"]
    )


def main() -> None:
    output_path = Path(sys.argv[sys.argv.index("--") + 1])
    scene = bpy.context.scene
    camera = scene.camera
    is_target = "MANNEQUIN_SEATED_CONTACT_90DEG_SAME_MESH" in bpy.data.collections
    orientation = 90 if is_target else 0
    names = {
        "desk_collection": "MODEL_90DEG_GREYBOX_SAME_MESH_GATE4C" if is_target else "MODEL_0DEG_GREYBOX",
        "chair_collection": "CHAIR_90DEG_GREYBOX_SAME_MESH_GATE4C" if is_target else "CHAIR_0DEG_GREYBOX",
        "mannequin_collection": "MANNEQUIN_SEATED_CONTACT_90DEG_SAME_MESH" if is_target else "MANNEQUIN_SEATED_CONTACT_0DEG",
        "guide_collection": "GUIDES_1X2_VALIDATION_GATE4C" if is_target else "GUIDES_2X1_VALIDATION",
        "chair_root": "Chair_90deg_RigidRoot_Gate4C" if is_target else "Chair_0deg_Root",
        "mannequin_root": "Mannequin_90deg_SeatedContact_RigidRoot" if is_target else "Mannequin_0deg_SeatedContact_Root",
    }
    desk_collection = bpy.data.collections[names["desk_collection"]]
    chair_collection = bpy.data.collections[names["chair_collection"]]
    mannequin_collection = bpy.data.collections[names["mannequin_collection"]]
    bpy.data.collections[names["guide_collection"]].hide_viewport = True
    chair_root = bpy.data.objects[names["chair_root"]]
    mannequin_root = bpy.data.objects[names["mannequin_root"]]
    assembly_root = (
        bpy.data.objects["Gate4C_Assembly_0deg_to_90deg_RigidRoot"] if is_target else None
    )
    assembly_matrix = assembly_root.matrix_world.copy() if assembly_root else Matrix.Identity(4)
    bpy.context.view_layer.update()

    desk_objects = sorted(mesh_objects(desk_collection), key=lambda obj: obj.name)
    chair_objects = sorted(mesh_objects(chair_collection), key=lambda obj: obj.name)
    mannequin_objects = sorted(mesh_objects(mannequin_collection), key=lambda obj: obj.name)
    chair_roles = {
        role: [obj for obj in chair_objects if obj.get("component_role") == role]
        for role in ("seat", "backrest", "armrest", "center_column", "spoke", "caster")
    }
    mannequin_roles = {
        role: [obj for obj in mannequin_objects if obj.get("component_role") == role]
        for role in MANNEQUIN_CONFIG["parts"]
    }
    component_counts = {
        role: len({str(obj.get("component_id")) for obj in objects})
        for role, objects in mannequin_roles.items()
    }

    tabletop = bpy.data.objects["Tabletop_L_Short_Return_Convex_Front"]
    drawer = bpy.data.objects["D1_Independent_Drawer"]
    furniture_bounds = combined_bounds([*desk_objects, *chair_objects])
    combined_scene_bounds = combined_bounds([*desk_objects, *chair_objects, *mannequin_objects])
    mannequin_bounds = combined_bounds(mannequin_objects)
    tabletop_bounds = spatial_bounds(tabletop)
    backrest_bounds = combined_bounds(chair_roles["backrest"])
    pelvis_bounds = combined_bounds(mannequin_roles["pelvis"])
    foot_bounds = {
        obj.get("side"): spatial_bounds(obj) for obj in mannequin_roles["foot"]
    }

    base_x, base_y = MANNEQUIN_CONFIG["root_center"]

    def joint_world(name: str) -> Vector:
        source = MANNEQUIN_CONFIG["joints"][name]
        return mannequin_root.matrix_world @ Vector((source[0] - base_x, source[1] - base_y, source[2]))

    knee_radius = max(
        MANNEQUIN_CONFIG["limbs"]["thigh_radius"], MANNEQUIN_CONFIG["limbs"]["shin_radius"]
    )
    knee_clearances = {
        side: tabletop_bounds[2] - (joint_world(f"{side}_knee").z + knee_radius)
        for side in ("left", "right")
    }
    drawer_clearances = {
        side: point_surface_distance(joint_world(f"{side}_knee"), [drawer]) - knee_radius
        for side in ("left", "right")
    }
    arm_objects = [*mannequin_roles["upper_arm"], *mannequin_roles["lower_arm"]]
    elbow_armrest_collisions = colliding_pairs(arm_objects, chair_roles["armrest"])
    elbow_armrest_distance = minimum_surface_distance(arm_objects, chair_roles["armrest"])

    workpoint = assembly_matrix @ Vector(MANNEQUIN_CONFIG["workpoint"]["position"])
    reach_margins: dict[str, float] = {}
    for side in ("left", "right"):
        shoulder = joint_world(f"{side}_shoulder")
        elbow = joint_world(f"{side}_elbow")
        wrist = joint_world(f"{side}_wrist")
        maximum_reach = (
            (shoulder - elbow).length
            + (elbow - wrist).length
            + MANNEQUIN_CONFIG["workpoint"]["hand_extension_allowance"]
        )
        reach_margins[side] = maximum_reach - (shoulder - workpoint).length

    pelvis_seat_distance = minimum_surface_distance(mannequin_roles["pelvis"], chair_roles["seat"])
    back_backrest_distance = minimum_surface_distance(mannequin_roles["torso"], chair_roles["backrest"])
    mannequin_desk_collisions = colliding_pairs(mannequin_objects, desk_objects)
    foot_floor_gaps = {side: bounds[2] for side, bounds in foot_bounds.items()}
    backrest_height_above_tabletop = backrest_bounds[5] - tabletop_bounds[5]

    head_projected = projected_bbox(scene, camera, mannequin_roles["head"])
    torso_projected = projected_bbox(scene, camera, mannequin_roles["torso"])
    backrest_projected = projected_bbox(scene, camera, chair_roles["backrest"])
    tabletop_projected = projected_bbox(scene, camera, [tabletop])
    back_torso_overlap = rectangle_intersection(backrest_projected, torso_projected)
    head_tabletop_overlap = rectangle_intersection(head_projected, tabletop_projected)
    back_torso_first_hits: Counter[str] = (
        sample_first_hits(scene, camera, back_torso_overlap) if back_torso_overlap else Counter()
    )
    head_tabletop_first_hits: Counter[str] = (
        sample_first_hits(scene, camera, head_tabletop_overlap) if head_tabletop_overlap else Counter()
    )

    standing_origin_local = Vector((0.0, 0.0, 0.0))
    standing_top_local = Vector((0.0, 0.0, MANNEQUIN_CONFIG["scale_reference"]["standing_height_world"]))
    standing_origin_world = mannequin_root.matrix_world @ standing_origin_local
    standing_top_world = mannequin_root.matrix_world @ standing_top_local
    standing_projection = projected_segment_height_pixels_1x(
        scene, camera, standing_origin_world, standing_top_world
    )
    seated_projection = projected_height_pixels_1x(scene, camera, mannequin_objects)
    footprint = [1.0, 2.0] if is_target else [2.0, 1.0]
    basis = projected_basis_1x(scene, camera)
    tolerance = 1e-4

    physical_checks = {
        "analytic_pose_spec_passes": validate_mannequin_contact(MANNEQUIN_CONFIG)["status"] == "pass",
        "required_part_counts_match": component_counts == MANNEQUIN_CONFIG["parts"],
        "combined_scene_within_logical_footprint": combined_scene_bounds[0] >= -tolerance
        and combined_scene_bounds[1] >= -tolerance
        and combined_scene_bounds[3] <= footprint[0] + tolerance
        and combined_scene_bounds[4] <= footprint[1] + tolerance,
        "pelvis_contacts_seat": pelvis_seat_distance <= tolerance,
        "both_feet_contact_floor_without_float": all(abs(gap) <= tolerance for gap in foot_floor_gaps.values()),
        "back_contacts_backrest": back_backrest_distance <= tolerance,
        "knees_clear_tabletop_underside": min(knee_clearances.values())
        >= MANNEQUIN_CONFIG["acceptance"]["minimum_knee_clearance_below_tabletop"] - tolerance,
        "knees_clear_drawer": min(drawer_clearances.values()) > tolerance,
        "elbows_do_not_intersect_armrests": len(elbow_armrest_collisions) == 0,
        "hands_have_future_workpoint_reach": min(reach_margins.values()) >= -tolerance,
        "no_mannequin_desk_penetration": len(mannequin_desk_collisions) == 0,
        "backrest_remains_above_tabletop": backrest_height_above_tabletop > tolerance,
        "actual_3d_depth_occlusion_is_present": back_torso_overlap is not None
        and sum(back_torso_first_hits.values()) > 0
        and scene.render.engine in {"BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"},
        "standing_reference_projects_to_80px": abs(standing_projection - 80.0) <= 0.01,
        "fixed_2to1_camera_basis": all(
            abs(actual - expected) <= 0.001
            for actual, expected in zip(basis["column"], [32.0, -16.0])
        )
        and all(
            abs(actual - expected) <= 0.001
            for actual, expected in zip(basis["row"], [-32.0, -16.0])
        ),
        "production_states_remain_out_of_scope": scene.get("production_character") is False
        and scene.get("production_materials_applied") is False
        and scene.get("sit_idle_approved") is False
        and scene.get("work_approved") is False
        and scene.get("canonical_runtime_asset") is False,
    }

    report = {
        "schema_version": 1,
        "asset_id": MANNEQUIN_CONFIG["asset_id"],
        "gate": "4C",
        "orientation_degrees": orientation,
        "status": "pass" if all(physical_checks.values()) else "fail",
        "blend": {"path": bpy.data.filepath, "sha256": sha256_file(Path(bpy.data.filepath))},
        "logical_footprint": footprint,
        "assembly_root": {
            "name": assembly_root.name if assembly_root else "Identity_0deg",
            "matrix_world": flattened_matrix(assembly_matrix),
            "whole_combination_single_rigid_transform": bool(
                scene.get("whole_combination_single_rigid_transform", False)
            ),
        },
        "chair_root": {
            "name": chair_root.name,
            "matrix_world": flattened_matrix(chair_root.matrix_world),
            "matrix_relative_to_assembly": flattened_matrix(assembly_matrix.inverted() @ chair_root.matrix_world),
        },
        "mannequin_root": {
            "name": mannequin_root.name,
            "matrix_world": flattened_matrix(mannequin_root.matrix_world),
            "matrix_relative_to_assembly": flattened_matrix(
                assembly_matrix.inverted() @ mannequin_root.matrix_world
            ),
            "pose_id": mannequin_root.get("pose_id"),
            "joint_positions_json": mannequin_root.get("joint_positions_json"),
        },
        "desk_objects": {obj.name: object_manifest(obj) for obj in desk_objects},
        "chair_objects": {obj.name: object_manifest(obj) for obj in chair_objects},
        "mannequin_objects": {obj.name: object_manifest(obj) for obj in mannequin_objects},
        "physical_checks": physical_checks,
        "measurements": {
            "component_counts": component_counts,
            "furniture_bounds": [round(value, 9) for value in furniture_bounds],
            "mannequin_bounds": [round(value, 9) for value in mannequin_bounds],
            "combined_scene_bounds": [round(value, 9) for value in combined_scene_bounds],
            "pelvis_bounds": [round(value, 9) for value in pelvis_bounds],
            "pelvis_seat_surface_distance": round(pelvis_seat_distance, 9),
            "foot_floor_gaps": {side: round(value, 9) for side, value in foot_floor_gaps.items()},
            "back_backrest_surface_distance": round(back_backrest_distance, 9),
            "knee_tabletop_clearances": {side: round(value, 9) for side, value in knee_clearances.items()},
            "knee_drawer_clearances": {side: round(value, 9) for side, value in drawer_clearances.items()},
            "elbow_armrest_collisions": elbow_armrest_collisions,
            "elbow_armrest_minimum_surface_distance": round(elbow_armrest_distance, 9),
            "hand_reach_margin": {side: round(value, 9) for side, value in reach_margins.items()},
            "workpoint_world": [round(value, 9) for value in workpoint],
            "mannequin_desk_collision_pairs": mannequin_desk_collisions,
            "backrest_height_above_tabletop": round(backrest_height_above_tabletop, 9),
            "standing_reference_height_world": round(
                MANNEQUIN_CONFIG["scale_reference"]["standing_height_world"], 9
            ),
            "standing_projection_height_pixels_1x": round(standing_projection, 9),
            "seated_projection_height_pixels_1x": round(seated_projection, 9),
        },
        "camera": {
            "matrix_world": flattened_matrix(camera.matrix_world),
            "orthographic_scale": round(camera.data.ortho_scale, 12),
            "basis_1x_pixels": basis,
            "render_engine": scene.render.engine,
        },
        "observational_depth": {
            "acceptance_role": "actual-depth-presence-pass; exact-hit-counts-observational",
            "backrest_torso_projected_overlap": back_torso_overlap,
            "backrest_torso_first_hits": dict(back_torso_first_hits),
            "head_tabletop_projected_overlap": head_tabletop_overlap,
            "head_tabletop_first_hits": dict(head_tabletop_first_hits),
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"MANNEQUIN_SCENE_ORIENTATION={orientation}")
    print(f"MANNEQUIN_SCENE_STATUS={report['status']}")
    print(f"MANNEQUIN_SCENE_MANIFEST={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
