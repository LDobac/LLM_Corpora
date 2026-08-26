"""Build the C0 2x2 placement-only candidate from the approved 4B source."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


SCRIPT_DIR = Path(__file__).resolve().parent
RESEARCH_DIR = SCRIPT_DIR.parent / "research-seat-pilot"
SOURCE_BLEND = RESEARCH_DIR / "research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend"
OUTPUT_0_BLEND = SCRIPT_DIR / "c0-research-seat_2x2_0deg-greybox_r01.blend"
OUTPUT_90_BLEND = SCRIPT_DIR / "c0-research-seat_2x2_90deg-greybox_r01.blend"
OUTPUT_0_RENDER = SCRIPT_DIR / "c0-research-seat_2x2_0deg-greybox_r01.png"
OUTPUT_90_RENDER = SCRIPT_DIR / "c0-research-seat_2x2_90deg-greybox_r01.png"
OUTPUT_VALIDATION = SCRIPT_DIR / "c0-research-seat_2x2_rigid-layout-validation_r01.json"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from c0_research_seat_2x2_layout import C0_LAYOUT_CONFIG, validate_c0_layout, write_layout_report


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def stable_hash(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    ).hexdigest().upper()


def rounded_matrix(matrix: Matrix) -> list[list[float]]:
    return [[round(float(value), 9) for value in row] for row in matrix]


def mesh_data_signature(obj: bpy.types.Object) -> str:
    payload = {
        "vertices": [[round(float(value), 7) for value in vertex.co] for vertex in obj.data.vertices],
        "polygons": [list(polygon.vertices) for polygon in obj.data.polygons],
        "materials": [slot.material.name if slot.material else None for slot in obj.material_slots],
    }
    return stable_hash(payload)


def collection_meshes(name: str) -> list[bpy.types.Object]:
    return [obj for obj in bpy.data.collections[name].objects if obj.type == "MESH"]


def mesh_world_bounds(objects: list[bpy.types.Object]) -> dict[str, list[float]]:
    points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    return {
        "min": [round(min(point[axis] for point in points), 9) for axis in range(3)],
        "max": [round(max(point[axis] for point in points), 9) for axis in range(3)],
    }


def object_bvh(obj: bpy.types.Object) -> BVHTree:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        coordinates = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
        triangles = [list(triangle.vertices) for triangle in mesh.loop_triangles]
        return BVHTree.FromPolygons(coordinates, triangles, all_triangles=True)
    finally:
        evaluated.to_mesh_clear()


def collision_pairs(first: list[bpy.types.Object], second: list[bpy.types.Object]) -> list[dict[str, object]]:
    first_trees = {obj.name: object_bvh(obj) for obj in first}
    second_trees = {obj.name: object_bvh(obj) for obj in second}
    collisions: list[dict[str, object]] = []
    for left in first:
        for right in second:
            count = len(first_trees[left.name].overlap(second_trees[right.name]))
            if count:
                collisions.append({"first": left.name, "second": right.name, "triangle_overlap_pairs": count})
    return collisions


def footprint_contains(bounds: dict[str, list[float]], tolerance: float = 1e-6) -> bool:
    return (
        bounds["min"][0] >= -tolerance
        and bounds["min"][1] >= -tolerance
        and bounds["max"][0] <= 2.0 + tolerance
        and bounds["max"][1] <= 2.0 + tolerance
    )


def configure_review_scene() -> None:
    scene = bpy.context.scene
    scene["asset_id"] = C0_LAYOUT_CONFIG["asset_id"]
    scene["review_gate"] = C0_LAYOUT_CONFIG["gate"]
    scene["candidate_approved"] = False
    scene["logical_footprint"] = [2, 2]
    scene["mesh_exterior_changed"] = False
    scene["chair_rearward_offset"] = C0_LAYOUT_CONFIG["placement"]["chair_rearward_offset"]
    scene["source_4B_revision"] = "r02"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    guides = bpy.data.collections.get("GUIDES_2X1_VALIDATION")
    if guides is not None:
        guides.hide_render = True
    for obj in bpy.data.objects:
        if obj.type in {"CAMERA", "LIGHT"}:
            obj.location.y += 0.5


def place_zero_degree(desk: list[bpy.types.Object], chair_root: bpy.types.Object) -> None:
    for obj in desk:
        obj.location.y += 1.0
    chair_root.location = Vector((*C0_LAYOUT_CONFIG["placement"]["orientation_0_chair_center"], 0.0))


def rotate_to_ninety(top_level_objects: list[bpy.types.Object]) -> Matrix:
    transform = Matrix(
        (
            (0.0, 1.0, 0.0, 0.0),
            (-1.0, 0.0, 0.0, 2.0),
            (0.0, 0.0, 1.0, 0.0),
            (0.0, 0.0, 0.0, 1.0),
        )
    )
    for obj in top_level_objects:
        obj.matrix_world = transform @ obj.matrix_world
    return transform


def render_and_save(path_png: Path, path_blend: Path) -> None:
    scene = bpy.context.scene
    scene.render.filepath = str(path_png)
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(path_blend), check_existing=False)


def main() -> None:
    spec = validate_c0_layout(C0_LAYOUT_CONFIG)
    if not spec["status"].startswith("pass"):
        raise RuntimeError(spec)
    write_layout_report(SCRIPT_DIR / "c0-research-seat_2x2-layout-spec_r01.json")
    source_hash = sha256(SOURCE_BLEND)
    expected_hash = C0_LAYOUT_CONFIG["approved_source"]["source_0deg_sha256"]
    if source_hash != expected_hash:
        raise RuntimeError(f"Approved 4B source hash mismatch: {source_hash}")

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND))
    configure_review_scene()
    desk = collection_meshes("MODEL_0DEG_GREYBOX")
    chair = collection_meshes("CHAIR_0DEG_GREYBOX")
    chair_root = bpy.data.objects["Chair_0deg_Root"]
    if len(desk) != 11 or len(chair) != 25:
        raise RuntimeError("Approved source mesh counts changed")
    source_signatures = {obj.name: mesh_data_signature(obj) for obj in desk + chair}
    source_bounds = mesh_world_bounds(desk + chair)
    place_zero_degree(desk, chair_root)
    bpy.context.view_layer.update()

    zero_matrices = {obj.name: obj.matrix_world.copy() for obj in desk + [chair_root]}
    zero_bounds = mesh_world_bounds(desk + chair)
    zero_collisions = collision_pairs(desk, chair)
    zero_signatures = {obj.name: mesh_data_signature(obj) for obj in desk + chair}
    bpy.context.scene["orientation_degrees"] = 0
    bpy.context.scene["chair_center"] = C0_LAYOUT_CONFIG["placement"]["orientation_0_chair_center"]
    render_and_save(OUTPUT_0_RENDER, OUTPUT_0_BLEND)

    transform = rotate_to_ninety(desk + [chair_root])
    bpy.context.view_layer.update()
    ninety_bounds = mesh_world_bounds(desk + chair)
    ninety_collisions = collision_pairs(desk, chair)
    ninety_signatures = {obj.name: mesh_data_signature(obj) for obj in desk + chair}
    rigid_checks = {
        name: all(
            abs(first - second) <= 1e-6
            for first_row, second_row in zip(obj.matrix_world, transform @ zero_matrices[name])
            for first, second in zip(first_row, second_row)
        )
        for name, obj in {obj.name: obj for obj in desk + [chair_root]}.items()
    }
    bpy.context.scene["orientation_degrees"] = 90
    bpy.context.scene["chair_center"] = C0_LAYOUT_CONFIG["placement"]["orientation_90_chair_center"]
    render_and_save(OUTPUT_90_RENDER, OUTPUT_90_BLEND)

    checks = {
        "approved_source_hash_matches": source_hash == expected_hash,
        "source_mesh_counts_match": len(desk) == 11 and len(chair) == 25,
        "zero_degree_mesh_data_unchanged": source_signatures == zero_signatures,
        "ninety_degree_mesh_data_unchanged": source_signatures == ninety_signatures,
        "zero_degree_inside_2x2_footprint": footprint_contains(zero_bounds),
        "ninety_degree_inside_2x2_footprint": footprint_contains(ninety_bounds),
        "zero_degree_preserves_source_vertical_bounds": abs(zero_bounds["min"][2] - source_bounds["min"][2]) <= 1e-6
        and abs(zero_bounds["max"][2] - source_bounds["max"][2]) <= 1e-6,
        "ninety_degree_preserves_source_vertical_bounds": abs(ninety_bounds["min"][2] - source_bounds["min"][2]) <= 1e-6
        and abs(ninety_bounds["max"][2] - source_bounds["max"][2]) <= 1e-6,
        "zero_degree_desk_chair_collision_free": zero_collisions == [],
        "ninety_degree_desk_chair_collision_free": ninety_collisions == [],
        "all_top_level_objects_use_rigid_square_rotation": all(rigid_checks.values()),
        "no_manual_screen_offset": C0_LAYOUT_CONFIG["placement"]["manual_screen_offset"] == [0.0, 0.0],
        "candidate_not_approved": bpy.context.scene["candidate_approved"] is False,
    }
    validation = {
        "schema_version": 1,
        "asset_id": C0_LAYOUT_CONFIG["asset_id"],
        "gate": C0_LAYOUT_CONFIG["gate"],
        "candidate": "r01",
        "status": "pass-candidate-awaiting-user-approval" if all(checks.values()) else "fail",
        "checks": checks,
        "measurements": spec["measurements"],
        "source": {"path": str(SOURCE_BLEND), "sha256": source_hash, "bounds": source_bounds},
        "mesh_counts": {"desk": len(desk), "chair": len(chair)},
        "mesh_data_hashes": source_signatures,
        "zero_degree": {
            "chair_center": C0_LAYOUT_CONFIG["placement"]["orientation_0_chair_center"],
            "bounds": zero_bounds,
            "desk_chair_collisions": zero_collisions,
        },
        "ninety_degree": {
            "chair_center": C0_LAYOUT_CONFIG["placement"]["orientation_90_chair_center"],
            "bounds": ninety_bounds,
            "desk_chair_collisions": ninety_collisions,
        },
        "rigid_transform": rounded_matrix(transform),
        "rigid_object_checks": rigid_checks,
        "outputs": {
            "zero_blend": OUTPUT_0_BLEND.name,
            "ninety_blend": OUTPUT_90_BLEND.name,
            "zero_render": OUTPUT_0_RENDER.name,
            "ninety_render": OUTPUT_90_RENDER.name,
        },
        "approval_boundary": "C0-2x2-placement-candidate-only-no-mesh-contact-or-runtime-approval",
    }
    OUTPUT_VALIDATION.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"C0_2X2_LAYOUT_STATUS={validation['status']}")
    print(f"C0_2X2_VALIDATION={OUTPUT_VALIDATION}")


if __name__ == "__main__":
    main()
