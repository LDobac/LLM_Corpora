"""Extract physical, transform, mesh, and observational depth evidence for gates 4A/4B."""

from __future__ import annotations

import json
import math
import sys
from collections import Counter
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from extract_research_seat_blend_manifest import flattened_matrix, mesh_sha256, sha256_file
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


def vectors_close(left: list[float], right: list[float], tolerance: float = 0.001) -> bool:
    return len(left) == len(right) and all(abs(a - b) <= tolerance for a, b in zip(left, right))


def minimum_surface_distance(
    first_objects: list[bpy.types.Object], second_objects: list[bpy.types.Object]
) -> float:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    first_trees = [bvh_for_object(obj, depsgraph) for obj in first_objects]
    second_trees = [bvh_for_object(obj, depsgraph) for obj in second_objects]
    minimum = math.inf

    for obj in first_objects:
        for vertex in obj.data.vertices:
            point = obj.matrix_world @ vertex.co
            for tree in second_trees:
                nearest = tree.find_nearest(point)
                if nearest[0] is not None:
                    minimum = min(minimum, (point - nearest[0]).length)
    for obj in second_objects:
        for vertex in obj.data.vertices:
            point = obj.matrix_world @ vertex.co
            for tree in first_trees:
                nearest = tree.find_nearest(point)
                if nearest[0] is not None:
                    minimum = min(minimum, (point - nearest[0]).length)
    return minimum


def normalized_overlap_area(rectangle: list[float] | None) -> float:
    if rectangle is None:
        return 0.0
    return (rectangle[2] - rectangle[0]) * (rectangle[3] - rectangle[1])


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
        "spatial_bounds": [round(value, 9) for value in spatial_bounds(obj)],
    }


def main() -> None:
    output_path = Path(sys.argv[sys.argv.index("--") + 1])
    scene = bpy.context.scene
    camera = scene.camera
    is_target = "CHAIR_90DEG_GREYBOX_SAME_MESH" in bpy.data.collections
    orientation = 90 if is_target else 0
    chair_collection = bpy.data.collections[
        "CHAIR_90DEG_GREYBOX_SAME_MESH" if is_target else "CHAIR_0DEG_GREYBOX"
    ]
    desk_collection = bpy.data.collections[
        "MODEL_90DEG_GREYBOX_SAME_MESH" if is_target else "MODEL_0DEG_GREYBOX"
    ]
    guide_collection = bpy.data.collections[
        "GUIDES_1X2_VALIDATION" if is_target else "GUIDES_2X1_VALIDATION"
    ]
    chair_root = bpy.data.objects[
        "Chair_90deg_RigidRoot" if is_target else CHAIR_CONFIG["assembly"]["root_name"]
    ]
    desk_root_matrix = (
        bpy.data.objects["RigidRotationRoot_0deg_to_90deg"].matrix_world.copy()
        if is_target
        else Matrix.Identity(4)
    )
    guide_collection.hide_viewport = True
    bpy.context.view_layer.update()

    chair_objects = sorted(mesh_objects(chair_collection), key=lambda obj: obj.name)
    desk_objects = sorted(mesh_objects(desk_collection), key=lambda obj: obj.name)
    tabletop = bpy.data.objects["Tabletop_L_Short_Return_Convex_Front"]
    by_role = {
        role: [obj for obj in chair_objects if obj.get("component_role") == role]
        for role in ("seat", "backrest", "armrest", "center_column", "spoke", "caster")
    }
    wheel_objects = [obj for obj in by_role["caster"] if obj.get("floor_contact_part") is True]
    unique_component_counts = {
        role: len({str(obj.get("component_id")) for obj in objects})
        for role, objects in by_role.items()
    }
    chair_bounds = combined_bounds(chair_objects)
    desk_bounds = combined_bounds(desk_objects)
    combined_furniture_bounds = combined_bounds([*chair_objects, *desk_objects])
    seat_bounds = combined_bounds(by_role["seat"])
    backrest_bounds = combined_bounds(by_role["backrest"])
    armrest_bounds = combined_bounds(by_role["armrest"])
    tabletop_bounds = spatial_bounds(tabletop)
    wheel_bounds = [spatial_bounds(obj) for obj in wheel_objects]
    collision_pairs = colliding_pairs(chair_objects, desk_objects)

    workpoint_source = Vector(
        (
            DESK_CONFIG["tabletop"]["inside_corner"][0],
            DESK_CONFIG["tabletop"]["inside_corner"][1],
            DESK_CONFIG["tabletop"]["top_z"],
        )
    )
    workpoint_world = desk_root_matrix @ workpoint_source
    chair_center_world = chair_root.matrix_world @ Vector((0.0, 0.0, 0.0))
    center_to_workpoint = chair_center_world - workpoint_world
    seat_tabletop_distance = minimum_surface_distance(by_role["seat"], [tabletop])
    backrest_tabletop_distance = minimum_surface_distance(by_role["backrest"], [tabletop])

    backrest_projected = projected_bbox(scene, camera, by_role["backrest"])
    seat_projected = projected_bbox(scene, camera, by_role["seat"])
    tabletop_projected = projected_bbox(scene, camera, [tabletop])
    backrest_overlap = rectangle_intersection(backrest_projected, tabletop_projected)
    seat_overlap = rectangle_intersection(seat_projected, tabletop_projected)
    backrest_hits: Counter[str] = (
        sample_first_hits(scene, camera, backrest_overlap) if backrest_overlap else Counter()
    )
    seat_hits: Counter[str] = sample_first_hits(scene, camera, seat_overlap) if seat_overlap else Counter()

    footprint = [1.0, 2.0] if is_target else [2.0, 1.0]
    tolerance = 1e-5
    basis = projected_basis_1x(scene, camera)
    physical_checks = {
        "required_component_counts_match": unique_component_counts == CHAIR_CONFIG["components"],
        "five_casters_touch_floor": len(wheel_bounds) == 5
        and all(abs(bounds[2]) <= tolerance for bounds in wheel_bounds),
        "no_chair_part_below_floor": chair_bounds[2] >= -tolerance,
        "combined_furniture_within_logical_footprint": combined_furniture_bounds[0] >= -tolerance
        and combined_furniture_bounds[1] >= -tolerance
        and combined_furniture_bounds[3] <= footprint[0] + tolerance
        and combined_furniture_bounds[4] <= footprint[1] + tolerance,
        "seat_enters_below_tabletop": seat_bounds[5] < tabletop_bounds[2] - tolerance,
        "armrests_enter_below_tabletop": armrest_bounds[5] < tabletop_bounds[2] - tolerance,
        "backrest_rises_above_tabletop": backrest_bounds[5] > tabletop_bounds[5] + tolerance,
        "no_chair_desk_mesh_collision": len(collision_pairs) == 0,
        "camera_basis_is_fixed_2to1": vectors_close(basis["column"], [32.0, -16.0])
        and vectors_close(basis["row"], [-32.0, -16.0]),
        "no_mannequin": scene.get("contains_mannequin") is False,
        "no_production_materials": scene.get("production_materials_applied") is False,
    }
    report = {
        "schema_version": 1,
        "asset_id": CHAIR_CONFIG["asset_id"] if not is_target else "pilot/research-seat-chair-greybox-90deg",
        "orientation_degrees": orientation,
        "status": "pass" if all(physical_checks.values()) else "fail",
        "blend": {
            "path": bpy.data.filepath,
            "sha256": sha256_file(Path(bpy.data.filepath)),
        },
        "logical_footprint": footprint,
        "chair_root": {
            "name": chair_root.name,
            "matrix_world": flattened_matrix(chair_root.matrix_world),
            "center_world": [round(value, 9) for value in chair_center_world],
            "facing_grid_direction": [1, 0] if is_target else [0, 1],
        },
        "desk_root": {
            "name": "RigidRotationRoot_0deg_to_90deg" if is_target else "Identity_0deg",
            "matrix_world": flattened_matrix(desk_root_matrix),
        },
        "chair_objects": {obj.name: object_manifest(obj) for obj in chair_objects},
        "desk_objects": {obj.name: object_manifest(obj) for obj in desk_objects},
        "physical_checks": physical_checks,
        "measurements": {
            "unique_component_counts": unique_component_counts,
            "chair_bounds": [round(value, 9) for value in chair_bounds],
            "desk_bounds": [round(value, 9) for value in desk_bounds],
            "combined_furniture_bounds": [round(value, 9) for value in combined_furniture_bounds],
            "seat_bounds": [round(value, 9) for value in seat_bounds],
            "backrest_bounds": [round(value, 9) for value in backrest_bounds],
            "armrest_bounds": [round(value, 9) for value in armrest_bounds],
            "tabletop_bounds": [round(value, 9) for value in tabletop_bounds],
            "wheel_minimum_z_values": [round(bounds[2], 9) for bounds in wheel_bounds],
            "collision_pairs": collision_pairs,
            "tabletop_inside_corner_workpoint_world": [round(value, 9) for value in workpoint_world],
            "chair_center_to_workpoint_distance_3d": round(center_to_workpoint.length, 9),
            "chair_center_to_workpoint_distance_planar": round(
                math.hypot(center_to_workpoint.x, center_to_workpoint.y), 9
            ),
            "seat_to_tabletop_minimum_surface_distance": round(seat_tabletop_distance, 9),
            "backrest_to_tabletop_minimum_surface_distance": round(
                backrest_tabletop_distance, 9
            ),
            "seat_clearance_below_tabletop": round(tabletop_bounds[2] - seat_bounds[5], 9),
            "armrest_clearance_below_tabletop": round(
                tabletop_bounds[2] - armrest_bounds[5], 9
            ),
            "backrest_height_above_tabletop": round(
                backrest_bounds[5] - tabletop_bounds[5], 9
            ),
        },
        "camera": {
            "matrix_world": flattened_matrix(camera.matrix_world),
            "orthographic_scale": round(camera.data.ortho_scale, 12),
            "basis_1x_pixels": basis,
        },
        "observational_screen_occlusion_not_acceptance": {
            "backrest_tabletop_projected_overlap_normalized_area": round(
                normalized_overlap_area(backrest_overlap), 12
            ),
            "seat_tabletop_projected_overlap_normalized_area": round(
                normalized_overlap_area(seat_overlap), 12
            ),
            "backrest_shared_projection_first_hits": dict(backrest_hits),
            "seat_shared_projection_first_hits": dict(seat_hits),
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"CHAIR_SCENE_MANIFEST_ORIENTATION={orientation}")
    print(f"CHAIR_SCENE_MANIFEST_STATUS={report['status']}")
    print(f"CHAIR_SCENE_MANIFEST={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
