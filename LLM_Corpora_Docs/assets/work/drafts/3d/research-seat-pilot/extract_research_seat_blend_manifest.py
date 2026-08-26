"""Extract a deterministic mesh, transform, bounds, and camera manifest from a pilot blend."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def mesh_sha256(mesh: bpy.types.Mesh) -> str:
    payload = {
        "vertices": [[round(value, 9) for value in vertex.co] for vertex in mesh.vertices],
        "edges": [list(edge.vertices) for edge in mesh.edges],
        "polygons": [list(polygon.vertices) for polygon in mesh.polygons],
    }
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest().upper()


def flattened_matrix(matrix) -> list[float]:
    return [round(matrix[row][column], 9) for row in range(4) for column in range(4)]


def spatial_bounds(obj: bpy.types.Object) -> list[float]:
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return [
        round(min(corner.x for corner in corners), 9),
        round(min(corner.y for corner in corners), 9),
        round(min(corner.z for corner in corners), 9),
        round(max(corner.x for corner in corners), 9),
        round(max(corner.y for corner in corners), 9),
        round(max(corner.z for corner in corners), 9),
    ]


def projected_delta(scene, camera, point: Vector, work_scale: float = 4.0) -> list[float]:
    origin = world_to_camera_view(scene, camera, Vector((0.0, 0.0, 0.0)))
    projected = world_to_camera_view(scene, camera, point)
    return [
        round((projected.x - origin.x) * scene.render.resolution_x / work_scale, 6),
        round(-(projected.y - origin.y) * scene.render.resolution_y / work_scale, 6),
    ]


def main() -> None:
    output_path = Path(sys.argv[sys.argv.index("--") + 1])
    scene = bpy.context.scene
    collection = next(
        collection
        for collection in bpy.data.collections
        if collection.name in {"MODEL_0DEG_GREYBOX", "MODEL_90DEG_GREYBOX_SAME_MESH"}
    )
    objects = {}
    for obj in sorted(collection.objects, key=lambda item: item.name):
        if obj.type != "MESH":
            continue
        objects[obj.name] = {
            "mesh_sha256": mesh_sha256(obj.data),
            "mesh_vertex_count": len(obj.data.vertices),
            "mesh_polygon_count": len(obj.data.polygons),
            "matrix_world": flattened_matrix(obj.matrix_world),
            "spatial_bounds": spatial_bounds(obj),
            "component_id": obj.get("component_id"),
        }

    camera = scene.camera
    blend_path = Path(bpy.data.filepath)
    report = {
        "schema_version": 1,
        "blend_path": str(blend_path),
        "blend_sha256": sha256_file(blend_path),
        "asset_id": scene.get("asset_id"),
        "orientation_degrees": scene.get("orientation_degrees"),
        "logical_footprint": list(scene.get("logical_footprint")),
        "model_collection": collection.name,
        "model_objects": objects,
        "camera": {
            "matrix_world": flattened_matrix(camera.matrix_world),
            "orthographic_scale": round(camera.data.ortho_scale, 9),
            "projection_type": camera.data.type,
            "basis_1x_pixels": {
                "column": projected_delta(scene, camera, Vector((1.0, 0.0, 0.0))),
                "row": projected_delta(scene, camera, Vector((0.0, 1.0, 0.0))),
            },
        },
        "rotation_evidence": {
            "root_present": "RigidRotationRoot_0deg_to_90deg" in bpy.data.objects,
            "source_0deg_blend": scene.get("source_0deg_blend"),
            "source_0deg_sha256": scene.get("source_0deg_sha256"),
            "rotation_formula": scene.get("rotation_formula"),
            "inverse_rotation_formula": scene.get("inverse_rotation_formula"),
            "mirror_used": scene.get("mirror_used"),
            "mesh_edit_after_source_load": scene.get("mesh_edit_after_source_load"),
            "camera_matrix_unchanged": scene.get("camera_matrix_unchanged"),
            "camera_scale_unchanged": scene.get("camera_scale_unchanged"),
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"BLEND_MANIFEST={output_path}")
    print(f"MODEL_OBJECT_COUNT={len(objects)}")
    print(f"ORIENTATION={report['orientation_degrees']}")


if __name__ == "__main__":
    main()
