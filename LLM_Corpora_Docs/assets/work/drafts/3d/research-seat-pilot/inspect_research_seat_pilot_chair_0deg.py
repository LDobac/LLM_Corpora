"""Inspect the saved gate-4A blend using actual meshes, camera rays, and bounds."""

from __future__ import annotations

import json
import math
import sys
from collections import Counter, deque
from pathlib import Path
from typing import Iterable

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from mathutils.bvhtree import BVHTree


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_chair import CHAIR_CONFIG, validate_chair_design
from research_seat_pilot_geometry import CONFIG as DESK_CONFIG


def mesh_objects(collection: bpy.types.Collection) -> list[bpy.types.Object]:
    return [obj for obj in collection.all_objects if obj.type == "MESH"]


def spatial_bounds(obj: bpy.types.Object) -> list[float]:
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    return [
        min(point.x for point in points),
        min(point.y for point in points),
        min(point.z for point in points),
        max(point.x for point in points),
        max(point.y for point in points),
        max(point.z for point in points),
    ]


def combined_bounds(objects: Iterable[bpy.types.Object]) -> list[float]:
    bounds = [spatial_bounds(obj) for obj in objects]
    return [
        min(value[0] for value in bounds),
        min(value[1] for value in bounds),
        min(value[2] for value in bounds),
        max(value[3] for value in bounds),
        max(value[4] for value in bounds),
        max(value[5] for value in bounds),
    ]


def projected_bbox(
    scene: bpy.types.Scene, camera: bpy.types.Object, objects: Iterable[bpy.types.Object]
) -> list[float]:
    projected = [
        world_to_camera_view(scene, camera, obj.matrix_world @ vertex.co)
        for obj in objects
        for vertex in obj.data.vertices
    ]
    return [
        min(point.x for point in projected),
        min(point.y for point in projected),
        max(point.x for point in projected),
        max(point.y for point in projected),
    ]


def rectangle_intersection(first: list[float], second: list[float]) -> list[float] | None:
    intersection = [
        max(first[0], second[0]),
        max(first[1], second[1]),
        min(first[2], second[2]),
        min(first[3], second[3]),
    ]
    return intersection if intersection[0] < intersection[2] and intersection[1] < intersection[3] else None


def sample_first_hits(
    scene: bpy.types.Scene,
    camera: bpy.types.Object,
    normalized_rectangle: list[float],
    sample_count: int = 31,
) -> Counter[str]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    aspect = (
        scene.render.resolution_x
        * scene.render.pixel_aspect_x
        / (scene.render.resolution_y * scene.render.pixel_aspect_y)
    )
    height = camera.data.ortho_scale
    width = height * aspect
    camera_rotation = camera.matrix_world.to_quaternion()
    right = camera_rotation @ Vector((1.0, 0.0, 0.0))
    up = camera_rotation @ Vector((0.0, 1.0, 0.0))
    forward = camera_rotation @ Vector((0.0, 0.0, -1.0))
    counts: Counter[str] = Counter()

    min_x, min_y, max_x, max_y = normalized_rectangle
    for row in range(sample_count):
        v = min_y + (row + 0.5) / sample_count * (max_y - min_y)
        for column in range(sample_count):
            u = min_x + (column + 0.5) / sample_count * (max_x - min_x)
            origin = camera.location + right * ((u - 0.5) * width) + up * ((v - 0.5) * height)
            hit, _location, _normal, _face, obj, _matrix = scene.ray_cast(
                depsgraph, origin, forward, distance=100.0
            )
            if not hit or obj is None:
                counts["miss"] += 1
            elif obj.get("component_role"):
                counts[str(obj.get("component_role"))] += 1
            elif obj.name.startswith("Tabletop_"):
                counts["tabletop"] += 1
            elif obj.name.startswith("S") and "_T_" in obj.name:
                counts["desk_support"] += 1
            elif obj.name.startswith("D1_"):
                counts["drawer"] += 1
            else:
                counts[f"other:{obj.name}"] += 1
    return counts


def bvh_for_object(obj: bpy.types.Object, depsgraph: bpy.types.Depsgraph) -> BVHTree:
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    vertices = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
    polygons = [tuple(triangle.vertices) for triangle in mesh.loop_triangles]
    tree = BVHTree.FromPolygons(vertices, polygons, all_triangles=True, epsilon=1e-7)
    evaluated.to_mesh_clear()
    return tree


def colliding_pairs(
    first_objects: Iterable[bpy.types.Object], second_objects: Iterable[bpy.types.Object]
) -> list[list[str]]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    first_trees = {obj.name: bvh_for_object(obj, depsgraph) for obj in first_objects}
    second_trees = {obj.name: bvh_for_object(obj, depsgraph) for obj in second_objects}
    return [
        [first_name, second_name]
        for first_name, first_tree in first_trees.items()
        for second_name, second_tree in second_trees.items()
        if first_tree.overlap(second_tree)
    ]


def aabb_gap(first: list[float], second: list[float]) -> float:
    squared_gap = 0.0
    for axis in range(3):
        first_min = first[axis]
        first_max = first[axis + 3]
        second_min = second[axis]
        second_max = second[axis + 3]
        gap = max(second_min - first_max, first_min - second_max, 0.0)
        squared_gap += gap * gap
    return math.sqrt(squared_gap)


def is_single_connected_mesh_group(objects: list[bpy.types.Object], tolerance: float = 0.012) -> bool:
    bounds = {obj.name: spatial_bounds(obj) for obj in objects}
    adjacency: dict[str, set[str]] = {obj.name: set() for obj in objects}
    for index, first in enumerate(objects):
        for second in objects[index + 1 :]:
            if aabb_gap(bounds[first.name], bounds[second.name]) <= tolerance:
                adjacency[first.name].add(second.name)
                adjacency[second.name].add(first.name)
    visited: set[str] = set()
    queue = deque([objects[0].name])
    while queue:
        name = queue.popleft()
        if name in visited:
            continue
        visited.add(name)
        queue.extend(adjacency[name] - visited)
    return len(visited) == len(objects)


def projected_basis_1x(
    scene: bpy.types.Scene, camera: bpy.types.Object
) -> dict[str, list[float]]:
    scale = DESK_CONFIG["camera"]["work_scale"]

    def pixel(point: Vector) -> Vector:
        projected = world_to_camera_view(scene, camera, point)
        return Vector(
            (
                projected.x * scene.render.resolution_x,
                (1.0 - projected.y) * scene.render.resolution_y,
            )
        )

    origin = pixel(Vector((0.0, 0.0, 0.0)))
    return {
        "column": [round(value / scale, 6) for value in pixel(Vector((1.0, 0.0, 0.0))) - origin],
        "row": [round(value / scale, 6) for value in pixel(Vector((0.0, 1.0, 0.0))) - origin],
    }


def main() -> None:
    output_path = Path(sys.argv[sys.argv.index("--") + 1])
    scene = bpy.context.scene
    camera = scene.camera
    chair_collection = bpy.data.collections["CHAIR_0DEG_GREYBOX"]
    desk_collection = bpy.data.collections["MODEL_0DEG_GREYBOX"]
    guide_collection = bpy.data.collections["GUIDES_2X1_VALIDATION"]
    guide_collection.hide_viewport = True
    bpy.context.view_layer.update()

    chair_objects = mesh_objects(chair_collection)
    desk_objects = mesh_objects(desk_collection)
    tabletop = bpy.data.objects["Tabletop_L_Short_Return_Convex_Front"]
    tabletop_bounds = spatial_bounds(tabletop)
    by_role = {
        role: [obj for obj in chair_objects if obj.get("component_role") == role]
        for role in ("seat", "backrest", "armrest", "center_column", "spoke", "caster")
    }
    unique_component_counts = {
        role: len({str(obj.get("component_id")) for obj in objects})
        for role, objects in by_role.items()
    }
    seat_bounds = combined_bounds(by_role["seat"])
    backrest_bounds = combined_bounds(by_role["backrest"])
    armrest_bounds = combined_bounds(by_role["armrest"])
    wheel_objects = [obj for obj in by_role["caster"] if obj.get("floor_contact_part") is True]
    wheel_bounds = [spatial_bounds(obj) for obj in wheel_objects]
    chair_bounds = combined_bounds(chair_objects)
    desk_collisions = colliding_pairs(chair_objects, desk_objects)

    backrest_projected = projected_bbox(scene, camera, by_role["backrest"])
    seat_projected = projected_bbox(scene, camera, by_role["seat"])
    tabletop_projected = projected_bbox(scene, camera, [tabletop])
    backrest_tabletop_overlap = rectangle_intersection(backrest_projected, tabletop_projected)
    seat_tabletop_overlap = rectangle_intersection(seat_projected, tabletop_projected)
    backrest_hits = (
        sample_first_hits(scene, camera, backrest_tabletop_overlap)
        if backrest_tabletop_overlap
        else Counter()
    )
    seat_hits = (
        sample_first_hits(scene, camera, seat_tabletop_overlap) if seat_tabletop_overlap else Counter()
    )
    basis = projected_basis_1x(scene, camera)

    tolerance = 1e-5
    expected_counts = CHAIR_CONFIG["components"]
    checks = {
        "actual_required_component_counts_match": unique_component_counts == expected_counts,
        "actual_all_chair_meshes_parented_to_one_root": all(
            obj.parent is not None and obj.parent.name == CHAIR_CONFIG["assembly"]["root_name"]
            for obj in chair_objects
        ),
        "actual_chair_mesh_group_is_structurally_connected": is_single_connected_mesh_group(
            chair_objects
        ),
        "actual_five_casters_touch_floor": len(wheel_bounds) == 5
        and all(abs(bounds[2]) <= tolerance for bounds in wheel_bounds),
        "actual_no_part_below_floor": chair_bounds[2] >= -tolerance,
        "actual_chair_ground_footprint_within_2x1": chair_bounds[0] >= -tolerance
        and chair_bounds[1] >= -tolerance
        and chair_bounds[3] <= 2.0 + tolerance
        and chair_bounds[4] <= 1.0 + tolerance,
        "actual_seat_below_tabletop_with_clearance": seat_bounds[5] < tabletop_bounds[2] - tolerance,
        "actual_armrests_below_tabletop_with_clearance": armrest_bounds[5]
        < tabletop_bounds[2] - tolerance,
        "actual_backrest_above_tabletop": backrest_bounds[5] > tabletop_bounds[5] + tolerance,
        "actual_seat_plan_enters_under_tabletop": seat_bounds[0] < tabletop_bounds[3]
        and seat_bounds[3] > tabletop_bounds[0]
        and seat_bounds[1] < tabletop_bounds[4]
        and seat_bounds[4] > tabletop_bounds[1],
        "actual_no_chair_desk_mesh_collision": len(desk_collisions) == 0,
        "actual_backrest_and_tabletop_share_projected_pixels": backrest_tabletop_overlap is not None,
        "actual_backrest_is_frontmost_in_shared_projection": backrest_hits["backrest"] > 0
        and backrest_hits["backrest"] > backrest_hits["tabletop"],
        "actual_tabletop_occludes_inserted_seat_in_shared_projection": seat_hits["tabletop"] > 0,
        "actual_camera_basis_remains_fixed_2to1": all(
            abs(actual - expected) <= 0.001
            for actual, expected in zip(basis["column"], [32.0, -16.0])
        )
        and all(
            abs(actual - expected) <= 0.001
            for actual, expected in zip(basis["row"], [-32.0, -16.0])
        ),
        "actual_no_mannequin": scene.get("contains_mannequin") is False
        and all("mannequin" not in obj.name.lower() for obj in bpy.data.objects),
        "actual_no_production_materials": scene.get("production_materials_applied") is False
        and all(material.get("production_material") is not True for material in bpy.data.materials),
    }
    analytic = validate_chair_design(CHAIR_CONFIG)
    report = {
        "schema_version": 1,
        "asset_id": CHAIR_CONFIG["asset_id"],
        "gate": "4A",
        "status": "pass" if analytic["status"] == "pass" and all(checks.values()) else "fail",
        "saved_blend": bpy.data.filepath,
        "analytic_validation": analytic,
        "scene_checks": checks,
        "scene_measurements": {
            "unique_component_counts": unique_component_counts,
            "chair_object_count": len(chair_objects),
            "chair_bounds": [round(value, 6) for value in chair_bounds],
            "seat_bounds": [round(value, 6) for value in seat_bounds],
            "seat_clearance_below_tabletop": round(tabletop_bounds[2] - seat_bounds[5], 6),
            "armrest_bounds": [round(value, 6) for value in armrest_bounds],
            "armrest_clearance_below_tabletop": round(
                tabletop_bounds[2] - armrest_bounds[5], 6
            ),
            "backrest_bounds": [round(value, 6) for value in backrest_bounds],
            "backrest_height_above_tabletop": round(
                backrest_bounds[5] - tabletop_bounds[5], 6
            ),
            "wheel_minimum_z_values": [round(bounds[2], 6) for bounds in wheel_bounds],
            "chair_desk_collision_pairs": desk_collisions,
            "camera_basis_1x_pixels": basis,
            "projected_normalized_bounds": {
                "backrest": [round(value, 6) for value in backrest_projected],
                "seat": [round(value, 6) for value in seat_projected],
                "tabletop": [round(value, 6) for value in tabletop_projected],
                "backrest_tabletop_overlap": [
                    round(value, 6) for value in backrest_tabletop_overlap
                ]
                if backrest_tabletop_overlap
                else None,
                "seat_tabletop_overlap": [round(value, 6) for value in seat_tabletop_overlap]
                if seat_tabletop_overlap
                else None,
            },
            "shared_projection_first_hit_samples": {
                "backrest_vs_tabletop": dict(backrest_hits),
                "seat_vs_tabletop": dict(seat_hits),
            },
        },
        "scope_boundary": {
            "materials": "flat identifier colors only; production materials are not approved",
            "origin": "not final",
            "runtime": "not updated",
            "mannequin": "not included; deferred to gate 4C",
            "catalog_and_specifications": "not updated",
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"CHAIR_4A_ACTUAL_SCENE_VALIDATION={report['status']}")
    print(f"CHAIR_4A_COLLISION_PAIRS={desk_collisions}")
    print(f"CHAIR_4A_BACKREST_HITS={dict(backrest_hits)}")
    print(f"CHAIR_4A_SEAT_HITS={dict(seat_hits)}")
    print(f"CHAIR_4A_SCENE_REPORT={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
