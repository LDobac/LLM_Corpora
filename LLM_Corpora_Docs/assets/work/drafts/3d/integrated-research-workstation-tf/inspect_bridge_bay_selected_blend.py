"""Independent saved-scene inspection for Bridge Bay selected r02."""

from __future__ import annotations

import json
from pathlib import Path

import bpy
from mathutils import Vector


HERE = Path(__file__).resolve().parent
BLEND_PATH = HERE / "concept-b_bridge-bay-selected_r02.blend"
OUTPUT_PATH = HERE / "concept-b_bridge-bay-selected_r02.blend-inspection.json"
STATE_FRAMES = {
    "stand_review": 1,
    "approach": 10,
    "pre_sit": 20,
    "sit_out": 30,
    "work": 45,
    "exit_sit": 60,
    "depart": 75,
}


def unit(values: tuple[float, float, float] | Vector) -> bool:
    return all(abs(float(value) - 1.0) <= 1.0e-7 for value in values)


def main() -> None:
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
    scene = bpy.context.scene
    rig = bpy.data.objects["BridgeBay_Selected_Rig"]
    chair_root = bpy.data.objects["TF_B_Selected_Chair_Travel_Root"]
    system_root = bpy.data.objects["TF_B_Selected_System_Root"]
    camera = bpy.data.objects["TF_Fixed_Orthographic_2to1"]

    character_objects = sorted(
        [
            obj
            for obj in bpy.data.objects
            if obj.type == "MESH" and obj.get("validation_group") == "character"
        ],
        key=lambda obj: obj.name,
    )
    binding_rows = []
    all_bound = True
    all_weighted = True
    for obj in character_objects:
        bound_bone = obj.get("bound_bone", "")
        armatures = [modifier for modifier in obj.modifiers if modifier.type == "ARMATURE" and modifier.object == rig]
        group = obj.vertex_groups.get(bound_bone) if bound_bone else None
        weighted_vertices = 0
        if group is not None:
            for vertex in obj.data.vertices:
                if any(item.group == group.index and item.weight >= 0.999999 for item in vertex.groups):
                    weighted_vertices += 1
        row = {
            "object": obj.name,
            "bound_bone": bound_bone,
            "vertices": len(obj.data.vertices),
            "weighted_vertices": weighted_vertices,
            "armature_modifier_count": len(armatures),
            "object_scale": [round(float(value), 9) for value in obj.scale],
        }
        binding_rows.append(row)
        all_bound = all_bound and bool(bound_bone) and len(armatures) == 1
        all_weighted = all_weighted and weighted_vertices == len(obj.data.vertices)

    pose_states = {}
    all_pose_scales_unit = True
    for name, frame in STATE_FRAMES.items():
        scene.frame_set(frame)
        scales = {bone.name: [round(float(value), 9) for value in bone.scale] for bone in rig.pose.bones}
        state_unit = all(unit(tuple(values)) for values in scales.values())
        all_pose_scales_unit = all_pose_scales_unit and state_unit
        pose_states[name] = {"frame": frame, "all_pose_bone_scales_unit": state_unit, "scales": scales}

    scene.frame_set(STATE_FRAMES["work"])
    mesh_objects = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ Vector(corner) for obj in mesh_objects for corner in obj.bound_box]
    bounds = {
        "min": [round(min(point[index] for point in points), 6) for index in range(3)],
        "max": [round(max(point[index] for point in points), 6) for index in range(3)],
    }

    rig_action = rig.animation_data.action if rig.animation_data else None
    chair_action = chair_root.animation_data.action if chair_root.animation_data else None
    report = {
        "schema_version": 1,
        "asset_id": "experimental/integrated-research-workstation/bridge-bay-selected",
        "revision": "r02",
        "source_blend": str(BLEND_PATH),
        "blender_version": bpy.app.version_string,
        "scene": {
            "name": scene.name,
            "status": scene.get("status"),
            "selected_source_concept": scene.get("selected_source_concept"),
            "production_authority": scene.get("production_authority"),
            "runtime_or_catalog_change": scene.get("runtime_or_catalog_change"),
            "frame_range": [scene.frame_start, scene.frame_end],
        },
        "projection": {
            "camera": camera.name,
            "type": camera.data.type,
            "orthographic_scale": camera.data.ortho_scale,
            "camera_matrix": [round(float(value), 9) for row in camera.matrix_world for value in row],
            "render_resolution": [scene.render.resolution_x, scene.render.resolution_y],
            "film_transparent": scene.render.film_transparent,
        },
        "system_root": {
            "object": system_root.name,
            "location": [round(float(value), 9) for value in system_root.location],
            "rotation": [round(float(value), 9) for value in system_root.rotation_euler],
            "scale": [round(float(value), 9) for value in system_root.scale],
            "matrix": [round(float(value), 9) for row in system_root.matrix_world for value in row],
        },
        "rig": {
            "object": rig.name,
            "total_bones": len(rig.data.bones),
            "deform_bones": len([bone for bone in rig.data.bones if bone.use_deform]),
            "action": rig_action.name if rig_action else None,
            "pose_markers": {marker.name: marker.frame for marker in rig_action.pose_markers} if rig_action else {},
            "all_pose_scales_unit": all_pose_scales_unit,
            "pose_states": pose_states,
        },
        "chair": {
            "root": chair_root.name,
            "action": chair_action.name if chair_action else None,
            "saved_location": [round(float(value), 9) for value in chair_root.location],
        },
        "binding": {
            "character_mesh_objects": len(character_objects),
            "all_bound_to_canonical_rig": all_bound,
            "all_vertices_weighted": all_weighted,
            "objects": binding_rows,
        },
        "normalization": {
            "mesh_objects": len(mesh_objects),
            "all_mesh_object_scales_unit": all(unit(obj.scale) for obj in mesh_objects),
            "system_root_scale_unit": unit(system_root.scale),
            "rig_object_scale_unit": unit(rig.scale),
        },
        "work_bounds_o000": bounds,
        "result": "PASS" if all_bound and all_weighted and all_pose_scales_unit and all(unit(obj.scale) for obj in mesh_objects) else "FAIL",
    }
    OUTPUT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"inspection": str(OUTPUT_PATH), "result": report["result"]}, indent=2))


if __name__ == "__main__":
    main()
