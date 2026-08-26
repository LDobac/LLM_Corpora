"""Build and render the formal C-character P1 single-mesh/single-rig structure pilot."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from character_pilot_spec import CHARACTER_PILOT_CONFIG, validate_character_pilot_spec, write_spec_validation


BLEND_PATH = SCRIPT_DIR / "character-c_structure-pilot_r01.blend"
MANIFEST_PATH = SCRIPT_DIR / "character-c_structure-pilot_r01.manifest.json"
SPEC_VALIDATION_PATH = SCRIPT_DIR / "character-c_structure-pilot_r01.spec-validation.json"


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


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (
        bpy.data.meshes,
        bpy.data.armatures,
        bpy.data.materials,
        bpy.data.cameras,
        bpy.data.lights,
    ):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def make_collection(name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    return collection


def move_to_collection(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)


def make_material(name: str, rgba: tuple[float, float, float, float]) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = rgba
    material["review_only"] = True
    material["production_material"] = False
    material["gate"] = CHARACTER_PILOT_CONFIG["gate"]
    node = material.node_tree.nodes.get("Principled BSDF")
    if node is not None:
        node.inputs["Base Color"].default_value = rgba
        node.inputs["Roughness"].default_value = 0.82
        node.inputs["Metallic"].default_value = 0.0
    return material


def assign_all_vertices_to_bone(obj: bpy.types.Object, bone_name: str) -> None:
    group = obj.vertex_groups.new(name=bone_name)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    obj["deform_bone"] = bone_name


def tag_part(obj: bpy.types.Object, role: str, bone_name: str) -> bpy.types.Object:
    obj["component_role"] = role
    obj["deform_bone"] = bone_name
    obj["gate"] = CHARACTER_PILOT_CONFIG["gate"]
    obj["production_character"] = False
    assign_all_vertices_to_bone(obj, bone_name)
    return obj


def add_uv_part(
    name: str,
    role: str,
    bone_name: str,
    center: list[float] | tuple[float, float, float],
    size: list[float] | tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    segments: int = 32,
    rings: int = 16,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0] / 2.0, size[1] / 2.0, size[2] / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return tag_part(obj, role, bone_name)


def add_box_part(
    name: str,
    role: str,
    bone_name: str,
    center: list[float] | tuple[float, float, float],
    size: list[float] | tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    bevel: float,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0] / 2.0, size[1] / 2.0, size[2] / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    modifier = obj.modifiers.new(name="Structure_Round", type="BEVEL")
    modifier.width = bevel
    modifier.segments = 3
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return tag_part(obj, role, bone_name)


def add_segment_part(
    name: str,
    role: str,
    bone_name: str,
    start: list[float],
    end: list[float],
    radius: float,
    material: bpy.types.Material,
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    start_vector = Vector(start)
    end_vector = Vector(end)
    axis = end_vector - start_vector
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=(start_vector + end_vector) / 2.0)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (radius, radius, axis.length / 2.0 + radius * 0.32)
    obj.rotation_euler = Vector((0.0, 0.0, 1.0)).rotation_difference(axis.normalized()).to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to_collection(obj, collection)
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return tag_part(obj, role, bone_name)


def join_character_parts(parts: list[bpy.types.Object]) -> bpy.types.Object:
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    mesh = bpy.context.object
    mesh.name = CHARACTER_PILOT_CONFIG["canonical_model"]["mesh_name"]
    mesh.data.name = f"{mesh.name}_Data"
    mesh["asset_id"] = CHARACTER_PILOT_CONFIG["asset_id"]
    mesh["gate"] = CHARACTER_PILOT_CONFIG["gate"]
    mesh["canonical_mesh_count"] = 1
    mesh["direction_specific_mesh_edit"] = False
    mesh["production_character"] = False
    return mesh


def add_bone(
    armature: bpy.types.Armature,
    name: str,
    head: tuple[float, float, float] | list[float],
    tail: tuple[float, float, float] | list[float],
    parent: str | None,
    deform: bool = True,
) -> None:
    bone = armature.edit_bones.new(name)
    bone.head = head
    bone.tail = tail
    bone.use_deform = deform
    if parent is not None:
        bone.parent = armature.edit_bones[parent]


def build_rig(collection: bpy.types.Collection) -> bpy.types.Object:
    config = CHARACTER_PILOT_CONFIG
    joints = config["geometry"]["joints"]
    armature_data = bpy.data.armatures.new(f"{config['canonical_model']['armature_name']}_Data")
    rig = bpy.data.objects.new(config["canonical_model"]["armature_name"], armature_data)
    collection.objects.link(rig)
    rig.show_in_front = True
    rig["asset_id"] = config["asset_id"]
    rig["gate"] = config["gate"]
    rig["pose_id"] = config["canonical_model"]["pose_id"]
    rig["direction_specific_repose"] = False
    rig["direction_specific_scale"] = False
    rig["production_character"] = False

    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    height = config["scale"]["standing_height_world"]
    add_bone(armature_data, "root", (0.0, 0.0, 0.0), (0.0, 0.0, 0.20), None, deform=False)
    add_bone(armature_data, "pelvis", (0.0, 0.0, 0.48), (0.0, 0.0, 0.86), "root")
    add_bone(armature_data, "spine", (0.0, 0.0, 0.86), (0.0, 0.0, 1.40), "pelvis")
    add_bone(armature_data, "neck", (0.0, 0.0, 1.38), (0.0, 0.0, 1.49), "spine")
    add_bone(armature_data, "head", (0.0, 0.0, 1.49), (0.0, 0.0, height), "neck")

    for side, suffix in (("left", "L"), ("right", "R")):
        shoulder = joints[f"{side}_shoulder"]
        elbow = joints[f"{side}_elbow"]
        wrist = joints[f"{side}_wrist"]
        hand = joints[f"{side}_hand"]
        hip = joints[f"{side}_hip"]
        knee = joints[f"{side}_knee"]
        ankle = joints[f"{side}_ankle"]
        foot = joints[f"{side}_foot"]
        add_bone(armature_data, f"upper_arm.{suffix}", shoulder, elbow, "spine")
        add_bone(armature_data, f"lower_arm.{suffix}", elbow, wrist, f"upper_arm.{suffix}")
        add_bone(armature_data, f"hand.{suffix}", wrist, (hand[0], hand[1], hand[2] - 0.11), f"lower_arm.{suffix}")
        add_bone(armature_data, f"thigh.{suffix}", hip, knee, "pelvis")
        add_bone(armature_data, f"shin.{suffix}", knee, ankle, f"thigh.{suffix}")
        add_bone(armature_data, f"foot.{suffix}", ankle, (foot[0], foot[1] - 0.20, foot[2]), f"shin.{suffix}")

    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def build_character(collection: bpy.types.Collection) -> tuple[bpy.types.Object, bpy.types.Object]:
    config = CHARACTER_PILOT_CONFIG
    geometry = config["geometry"]
    joints = geometry["joints"]
    height = config["scale"]["standing_height_world"]
    materials = {
        "skin": make_material("Structure_Skin_Grey", (0.56, 0.58, 0.60, 1.0)),
        "hair": make_material("Structure_Hair_Grey", (0.12, 0.14, 0.17, 1.0)),
        "jacket": make_material("Structure_Jacket_Grey", (0.24, 0.30, 0.35, 1.0)),
        "trouser": make_material("Structure_Trouser_Grey", (0.16, 0.22, 0.29, 1.0)),
        "shoe": make_material("Structure_Shoe_Grey", (0.08, 0.09, 0.11, 1.0)),
    }
    parts: list[bpy.types.Object] = []
    parts.append(add_uv_part("Head", "head", "head", geometry["head"]["center"], geometry["head"]["size"], materials["skin"], collection))
    parts.append(add_uv_part("Hair_Cap", "hair", "head", geometry["hair"]["center"], geometry["hair"]["size"], materials["hair"], collection))
    parts.append(add_uv_part("Hair_Bang_Left", "hair", "head", (-0.16, -0.275, height - 0.24), (0.25, 0.10, 0.24), materials["hair"], collection, 24, 12))
    parts.append(add_uv_part("Hair_Bang_Right", "hair", "head", (0.11, -0.285, height - 0.26), (0.30, 0.10, 0.22), materials["hair"], collection, 24, 12))
    parts.append(add_uv_part("Ear_Left", "ear", "head", (-0.335, -0.005, height - 0.37), (0.10, 0.075, 0.15), materials["skin"], collection, 20, 10))
    parts.append(add_uv_part("Ear_Right", "ear", "head", (0.335, -0.005, height - 0.37), (0.10, 0.075, 0.15), materials["skin"], collection, 20, 10))
    parts.append(add_uv_part("Nose_Proxy", "face-orientation-proxy", "head", (0.0, -0.305, height - 0.39), (0.075, 0.075, 0.085), materials["skin"], collection, 20, 10))
    parts.append(add_uv_part("Jacket_Torso", "torso", "spine", geometry["torso"]["center"], geometry["torso"]["size"], materials["jacket"], collection))
    parts.append(add_uv_part("Pelvis", "pelvis", "pelvis", geometry["pelvis"]["center"], geometry["pelvis"]["size"], materials["trouser"], collection, 28, 14))

    radii = geometry["limb_radii"]
    for side, suffix in (("left", "L"), ("right", "R")):
        parts.append(add_segment_part(f"UpperArm_{suffix}", "upper-arm", f"upper_arm.{suffix}", joints[f"{side}_shoulder"], joints[f"{side}_elbow"], radii["upper_arm"], materials["jacket"], collection))
        parts.append(add_segment_part(f"LowerArm_{suffix}", "lower-arm", f"lower_arm.{suffix}", joints[f"{side}_elbow"], joints[f"{side}_wrist"], radii["lower_arm"], materials["jacket"], collection))
        parts.append(add_uv_part(f"Hand_{suffix}", "hand", f"hand.{suffix}", joints[f"{side}_hand"], geometry["hands"]["size"], materials["skin"], collection, 24, 12))
        parts.append(add_segment_part(f"Thigh_{suffix}", "thigh", f"thigh.{suffix}", joints[f"{side}_hip"], joints[f"{side}_knee"], radii["thigh"], materials["trouser"], collection))
        parts.append(add_segment_part(f"Shin_{suffix}", "shin", f"shin.{suffix}", joints[f"{side}_knee"], joints[f"{side}_ankle"], radii["shin"], materials["trouser"], collection))
        parts.append(add_box_part(f"Foot_{suffix}", "foot", f"foot.{suffix}", joints[f"{side}_foot"], geometry["feet"]["size"], materials["shoe"], collection, 0.045))

    mesh = join_character_parts(parts)
    rig = build_rig(collection)
    mesh.parent = rig
    modifier = mesh.modifiers.new(name="Character_C_Structure_Armature", type="ARMATURE")
    modifier.object = rig
    modifier.use_vertex_groups = True
    modifier.use_bone_envelopes = False
    mesh["rig_object"] = rig.name
    return mesh, rig


def add_camera() -> bpy.types.Object:
    config = CHARACTER_PILOT_CONFIG
    camera_data = bpy.data.cameras.new("Character_Orthographic_2to1")
    camera = bpy.data.objects.new("Camera", camera_data)
    bpy.context.scene.collection.objects.link(camera)
    target = Vector((0.0, 0.0, config["scale"]["standing_height_world"] / 2.0))
    direction = Vector(config["camera"]["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = config["camera"]["orthographic_scale"]
    camera_data.lens = 50
    camera["projection_anchor"] = "anchor/projection@r03"
    camera["column_vector_pixels_1x"] = config["camera"]["column_vector_pixels_1x"]
    camera["row_vector_pixels_1x"] = config["camera"]["row_vector_pixels_1x"]
    bpy.context.scene.camera = camera
    return camera


def add_area_light(name: str, location: tuple[float, float, float], energy: float, size: float) -> bpy.types.Object:
    light_data = bpy.data.lights.new(name, type="AREA")
    light_data.energy = energy
    light_data.shape = "DISK"
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    target = Vector((0.0, 0.0, 0.95))
    light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
    light["fixed_across_directions"] = True
    return light


def configure_scene() -> None:
    config = CHARACTER_PILOT_CONFIG
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = config["camera"]["render_pixels_work"][0]
    scene.render.resolution_y = config["camera"]["render_pixels_work"][1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.world.color = (0.025, 0.03, 0.04)
    scene["asset_id"] = config["asset_id"]
    scene["review_gate"] = config["gate"]
    scene["production_character"] = False
    scene["production_materials_applied"] = False
    scene["imagegen_used"] = False
    scene["canonical_mesh_count"] = 1
    scene["canonical_armature_count"] = 1
    scene["direction_policy"] = "root-rotation-only"
    scene["phaser_origin"] = config["runtime_anchor"]["phaser_origin"]
    scene["baked_shadow"] = False


def rounded_matrix(matrix: object) -> list[list[float]]:
    return [[round(value, 9) for value in row] for row in matrix]


def mesh_signature(mesh: bpy.types.Object) -> dict[str, object]:
    vertices = [[round(value, 7) for value in vertex.co] for vertex in mesh.data.vertices]
    polygons = [list(polygon.vertices) for polygon in mesh.data.polygons]
    weights = {
        group.name: sorted(
            (vertex.index, round(next(item.weight for item in vertex.groups if item.group == group.index), 7))
            for vertex in mesh.data.vertices
            if any(item.group == group.index for item in vertex.groups)
        )
        for group in mesh.vertex_groups
    }
    payload = {"vertices": vertices, "polygons": polygons, "weights": weights}
    return {
        "vertex_count": len(vertices),
        "polygon_count": len(polygons),
        "material_slots": [slot.material.name for slot in mesh.material_slots],
        "vertex_groups": sorted(mesh.vertex_groups.keys()),
        "sha256": stable_hash(payload),
    }


def rig_signature(rig: bpy.types.Object) -> dict[str, object]:
    bones = {
        bone.name: {
            "head_local": [round(value, 7) for value in bone.head_local],
            "tail_local": [round(value, 7) for value in bone.tail_local],
            "parent": bone.parent.name if bone.parent else None,
            "use_deform": bone.use_deform,
            "matrix_local": rounded_matrix(bone.matrix_local),
        }
        for bone in rig.data.bones
    }
    pose = {bone.name: rounded_matrix(bone.matrix_basis) for bone in rig.pose.bones}
    return {
        "bone_count": len(bones),
        "bone_names": sorted(bones),
        "rest_sha256": stable_hash(bones),
        "pose_sha256": stable_hash(pose),
    }


def alpha_bounds(path: Path) -> dict[str, int | None]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = image.pixels[:]
    min_x = width
    min_y = height
    max_x = -1
    max_y = -1
    for index in range(width * height):
        if pixels[index * 4 + 3] <= 0.01:
            continue
        x = index % width
        y = index // width
        min_x = min(min_x, x)
        min_y = min(min_y, y)
        max_x = max(max_x, x)
        max_y = max(max_y, y)
    bpy.data.images.remove(image)
    if max_x < 0:
        return {"min_x": None, "min_y": None, "max_x": None, "max_y": None, "width": 0, "height": 0}
    return {
        "min_x": min_x,
        "min_y": min_y,
        "max_x": max_x,
        "max_y": max_y,
        "width": max_x - min_x + 1,
        "height": max_y - min_y + 1,
    }


def projected_vertical_span(scene: bpy.types.Scene, camera: bpy.types.Object, rig: bpy.types.Object) -> float:
    height_pixels = scene.render.resolution_y * scene.render.resolution_percentage / 100.0
    ground = rig.matrix_world @ Vector(CHARACTER_PILOT_CONFIG["runtime_anchor"]["ground_anchor_world"])
    crown = rig.matrix_world @ Vector((0.0, 0.0, CHARACTER_PILOT_CONFIG["scale"]["standing_height_world"]))
    ground_ndc = world_to_camera_view(scene, camera, ground)
    crown_ndc = world_to_camera_view(scene, camera, crown)
    return abs(crown_ndc.y - ground_ndc.y) * height_pixels


def render_directions(mesh: bpy.types.Object, rig: bpy.types.Object, camera: bpy.types.Object) -> dict[str, object]:
    scene = bpy.context.scene
    directions: dict[str, object] = {}
    mesh_hash = mesh_signature(mesh)["sha256"]
    rig_hash = rig_signature(rig)
    for name, direction in CHARACTER_PILOT_CONFIG["directions"].items():
        rig.rotation_euler = (0.0, 0.0, math.radians(direction["root_rotation_degrees"]))
        bpy.context.view_layer.update()
        output = SCRIPT_DIR / f"character-c_structure-pilot_{name}_r01.png"
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
        current_mesh = mesh_signature(mesh)
        current_rig = rig_signature(rig)
        directions[name] = {
            "facing": direction["facing"],
            "root_rotation_degrees": direction["root_rotation_degrees"],
            "root_world_matrix": rounded_matrix(rig.matrix_world),
            "mesh_sha256": current_mesh["sha256"],
            "mesh_matches_canonical": current_mesh["sha256"] == mesh_hash,
            "rig_rest_sha256": current_rig["rest_sha256"],
            "rig_rest_matches_canonical": current_rig["rest_sha256"] == rig_hash["rest_sha256"],
            "pose_sha256": current_rig["pose_sha256"],
            "pose_matches_canonical": current_rig["pose_sha256"] == rig_hash["pose_sha256"],
            "direction_specific_scale": [round(value, 9) for value in rig.scale],
            "crown_to_ground_projection_pixels_4x": round(projected_vertical_span(scene, camera, rig), 6),
            "crown_to_ground_projection_pixels_1x": round(projected_vertical_span(scene, camera, rig) / 4.0, 6),
            "alpha_bounds_4x": alpha_bounds(output),
            "render": {"path": output.name, "sha256": sha256(output)},
        }
    rig.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()
    return directions


def main() -> None:
    report = validate_character_pilot_spec(CHARACTER_PILOT_CONFIG)
    if report["status"] != "pass":
        raise RuntimeError(f"Character pilot specification failed: {report}")
    write_spec_validation(SPEC_VALIDATION_PATH)
    clear_scene()
    configure_scene()
    collection = make_collection("CHARACTER_C_STRUCTURE_PILOT")
    mesh, rig = build_character(collection)
    camera = add_camera()
    lights = [
        add_area_light("Key_Area", (-3.5, -4.0, 7.0), 850.0, 4.0),
        add_area_light("Fill_Area", (5.0, -1.0, 4.0), 400.0, 3.0),
        add_area_light("Rim_Area", (2.0, 5.0, 5.0), 500.0, 3.0),
    ]
    bpy.context.view_layer.update()

    mesh_info = mesh_signature(mesh)
    rig_info = rig_signature(rig)
    directions = render_directions(mesh, rig, camera)
    required_bones = set(CHARACTER_PILOT_CONFIG["skeleton"]["required_bones"])
    actual_bones = set(rig_info["bone_names"])
    checks = {
        "exactly_one_character_mesh": len([obj for obj in collection.objects if obj.type == "MESH"]) == 1,
        "exactly_one_character_armature": len([obj for obj in collection.objects if obj.type == "ARMATURE"]) == 1,
        "armature_modifier_targets_canonical_rig": len(mesh.modifiers) == 1
        and mesh.modifiers[0].type == "ARMATURE"
        and mesh.modifiers[0].object == rig,
        "all_required_bones_present": required_bones == actual_bones,
        "all_mesh_groups_map_to_existing_bones": set(mesh_info["vertex_groups"]).issubset(actual_bones),
        "all_directions_reuse_mesh": all(value["mesh_matches_canonical"] for value in directions.values()),
        "all_directions_reuse_rig_rest": all(value["rig_rest_matches_canonical"] for value in directions.values()),
        "all_directions_reuse_neutral_pose": all(value["pose_matches_canonical"] for value in directions.values()),
        "all_directions_use_unit_scale": all(value["direction_specific_scale"] == [1.0, 1.0, 1.0] for value in directions.values()),
        "all_directions_project_crown_to_ground_at_80px": all(
            abs(value["crown_to_ground_projection_pixels_1x"] - 80.0) <= 1e-5 for value in directions.values()
        ),
        "camera_is_fixed_orthographic": camera.data.type == "ORTHO"
        and abs(camera.data.ortho_scale - CHARACTER_PILOT_CONFIG["camera"]["orthographic_scale"]) <= 1e-6,
        "lights_are_fixed": all(light["fixed_across_directions"] is True for light in lights),
        "no_baked_shadow": bpy.context.scene["baked_shadow"] is False,
        "not_a_production_character": bpy.context.scene["production_character"] is False,
    }
    manifest = {
        "schema_version": 1,
        "asset_id": CHARACTER_PILOT_CONFIG["asset_id"],
        "gate": CHARACTER_PILOT_CONFIG["gate"],
        "candidate": "r01",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "mesh": mesh_info,
        "rig": rig_info,
        "camera": {
            "type": camera.data.type,
            "orthographic_scale": round(camera.data.ortho_scale, 9),
            "matrix_world": rounded_matrix(camera.matrix_world),
            "column_vector_pixels_1x": camera["column_vector_pixels_1x"].to_list(),
            "row_vector_pixels_1x": camera["row_vector_pixels_1x"].to_list(),
        },
        "lights": {light.name: rounded_matrix(light.matrix_world) for light in lights},
        "directions": directions,
        "scope_boundary": CHARACTER_PILOT_CONFIG["scope_boundary"],
        "source_references": CHARACTER_PILOT_CONFIG["approved_inputs"],
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    print(f"CHARACTER_PILOT_STATUS={manifest['status']}")
    print(f"CHARACTER_PILOT_BLEND={BLEND_PATH}")
    print(f"CHARACTER_PILOT_MANIFEST={MANIFEST_PATH}")


if __name__ == "__main__":
    main()
