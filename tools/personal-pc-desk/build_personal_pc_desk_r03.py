"""Build the review-gated personal-PC desk R03 with approved Character G.

R03 deliberately remains a candidate until the user reviews the generated
actual-1x work composite.  Character geometry and armature rest data are
appended from the exact approved G blend and are never edited by this script;
only pose channels are changed.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
import math
import sys
from pathlib import Path
from collections import deque
from typing import Any, Iterable

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_PATH.parents[2]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load module: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r02 = load_module("personal_pc_desk_r02_base_for_r03", SCRIPT_DIR / "build_personal_pc_desk_r02.py")
p1_builder = load_module(
    "character_c_structure_signature_for_r03",
    DOCS_ROOT / "assets/work/drafts/3d/character-pilot/build_character_pilot_structure.py",
)

PACKAGE_REVISION = "personal-pc-desk-r03"
VISUAL_KEY = "personal-pc-desk"
STABLE_ASSET_ID = "equipment/personal-pc-desk"
ORIENTATION = "o000"
CANVAS_1X = (256, 205)
CANVAS_2X = (512, 410)
MASTER_CANVAS = (1024, 820)
FRAME_COUNT = 8
FRAME_RATE = 8
POSE_PROFILE_ID = "character-c/G-connected-human/work-seated-personal-pc-r03"
POSE_PROFILE_REVISION = "r03"
STATUS = "candidate-awaiting-user-work-pose-visual-review"

G_ROOT = DOCS_ROOT / "assets/work/drafts/3d/character-p1-reopen"
G_BLEND = G_ROOT / "character-c_p1-G-connected-human_draft-unapproved_r04.blend"
G_BLEND_SHA256 = "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D"
G_MESH_SHA256 = "50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F"
G_RIG_REST_SHA256 = "E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F"
G_STABLE_ASSET_ID = "pilot/character-c-3d-structure"
G_CANDIDATE_ID = "G-connected-human"

SOURCE_ROOT = DOCS_ROOT / "assets/work/drafts/3d/personal-pc-desk-r03"
BLEND_PATH = SOURCE_ROOT / "personal-pc-desk-r03-candidate.blend"
MASTER_ROOT = SOURCE_ROOT / "authoring-masters"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03"
MANIFEST_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.technical-validation.json"

CONTACT_TOLERANCE_BU = 0.005
GAZE_MIN_DOT = 0.995
GAZE_SCREEN_INCIDENCE_MAX_DEGREES = 15.0
UNIT_SCALE_TOLERANCE = 1.0e-5
FOOT_CONTACT_HALF_DEPTH_BU = 0.133159
APPROVED_G_OBJECTS = ("Character_C_Structure_Mesh", "Character_C_Structure_Rig")
STATIC_CHAIR_ROLES = {"back-contact-surface", "chair-back-support", "chair-frame"}
ALLOWED_CONTACT_ROLES = {"seat-contact-surface", "back-contact-surface"}

# A tiny cyclic typing shift gives eight distinct work frames without changing
# the character's approved mesh/rest structure or breaking keyboard contact.
HAND_FRAME_OFFSETS = (
    (-0.012, 0.000),
    (-0.008, 0.004),
    (-0.003, 0.006),
    (0.004, 0.004),
    (0.012, 0.000),
    (0.006, -0.004),
    (0.000, -0.006),
    (-0.006, -0.004),
)

CHARACTER_AUTHORITY = {
    "stableAssetId": G_STABLE_ASSET_ID,
    "revision": "r04",
    "candidateId": G_CANDIDATE_ID,
    "sourceBlendSha256": G_BLEND_SHA256,
    "meshSha256": G_MESH_SHA256,
    "rigRestSha256": G_RIG_REST_SHA256,
}


def stable_hash(value: Any) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest().upper()


POSE_PROFILE_SHA256 = stable_hash({
    "poseProfileId": POSE_PROFILE_ID,
    "poseProfileRevision": POSE_PROFILE_REVISION,
    "characterAuthority": CHARACTER_AUTHORITY,
    "direction": "back",
    "worldVector": [0, 1],
    "rootYawDegrees": 180,
    "frameRate": FRAME_RATE,
    "frameCount": FRAME_COUNT,
    "contactActorSockets": ["pelvis-seat", "back-contact", "sole.L", "sole.R", "palm.L", "palm.R"],
    "gazeActorSockets": ["gaze-origin", "gaze-forward"],
})
WORKSTATION_AUTHORITY_BASE = {
    "stableAssetId": STABLE_ASSET_ID,
    "packageRevision": PACKAGE_REVISION,
    "attachmentSchemaRevision": "r01",
}
WORKSTATION_AUTHORITY = {
    **WORKSTATION_AUTHORITY_BASE,
    "attachmentProfileSha256": stable_hash({
        **WORKSTATION_AUTHORITY_BASE,
        "orientation": ORIENTATION,
        "worldFacingVector": [0, 1],
        "stationSocketIds": [
            "seat-surface", "backrest-contact", "floor.L", "floor.R",
            "keyboard.L", "keyboard.R", "monitor-target",
            "monitor-screen-normal", "composition-depth",
        ],
        "compositionOrder": ["static", "actor", "chair-in"],
    }),
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rounded(value: float, digits: int = 6) -> float:
    return round(float(value), digits)


def vector3(value: Vector) -> list[float]:
    return [rounded(axis) for axis in value]


def append_approved_g() -> tuple[bpy.types.Object, bpy.types.Object]:
    if sha256(G_BLEND) != G_BLEND_SHA256:
        raise RuntimeError("Approved G source blend hash drifted")
    with bpy.data.libraries.load(str(G_BLEND), link=False) as (source, target):
        missing = [name for name in APPROVED_G_OBJECTS if name not in source.objects]
        if missing:
            raise RuntimeError(f"Approved G source is missing objects: {missing}")
        target.objects = list(APPROVED_G_OBJECTS)
    loaded = {obj.name: obj for obj in target.objects if obj is not None}
    for obj in loaded.values():
        if not obj.users_collection:
            bpy.context.scene.collection.objects.link(obj)
    mesh = loaded[APPROVED_G_OBJECTS[0]]
    rig = loaded[APPROVED_G_OBJECTS[1]]
    rig.animation_data_clear()
    mesh.animation_data_clear()
    mesh.hide_render = False
    mesh["validation_group"] = "character"
    mesh["character_authority"] = G_STABLE_ASSET_ID
    rig["character_authority"] = G_STABLE_ASSET_ID
    for modifier in mesh.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    for pose_bone in rig.pose.bones:
        pose_bone.matrix_basis.identity()
        pose_bone.scale = Vector((1.0, 1.0, 1.0))
    bpy.context.view_layer.update()
    return mesh, rig


def vertex_group_indices(mesh: bpy.types.Object) -> dict[str, set[int]]:
    names = {group.index: group.name for group in mesh.vertex_groups}
    result = {name: set() for name in names.values()}
    for vertex in mesh.data.vertices:
        for member in vertex.groups:
            if member.weight > 0.5 and member.group in names:
                result[names[member.group]].add(vertex.index)
    return result


def evaluated_world_vertices(mesh: bpy.types.Object) -> list[Vector]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    data = evaluated.to_mesh()
    try:
        return [evaluated.matrix_world @ vertex.co for vertex in data.vertices]
    finally:
        evaluated.to_mesh_clear()


def group_bounds(
    mesh: bpy.types.Object,
    memberships: dict[str, set[int]],
    group: str,
) -> dict[str, Vector]:
    vertices = evaluated_world_vertices(mesh)
    selected = [vertices[index] for index in memberships[group]]
    minimum = Vector(tuple(min(point[axis] for point in selected) for axis in range(3)))
    maximum = Vector(tuple(max(point[axis] for point in selected) for axis in range(3)))
    return {"min": minimum, "max": maximum, "center": (minimum + maximum) / 2.0}


def object_world_points(obj: bpy.types.Object) -> list[Vector]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    data = evaluated.to_mesh()
    try:
        return [evaluated.matrix_world @ vertex.co for vertex in data.vertices]
    finally:
        evaluated.to_mesh_clear()


def object_bounds(obj: bpy.types.Object) -> dict[str, Vector]:
    points = object_world_points(obj)
    minimum = Vector(tuple(min(point[axis] for point in points) for axis in range(3)))
    maximum = Vector(tuple(max(point[axis] for point in points) for axis in range(3)))
    return {"min": minimum, "max": maximum, "center": (minimum + maximum) / 2.0}


def translate_bone_world(rig: bpy.types.Object, name: str, delta: Vector) -> None:
    pose_bone = rig.pose.bones[name]
    world = rig.matrix_world @ pose_bone.matrix
    pose_bone.matrix = rig.matrix_world.inverted() @ Matrix.Translation(delta) @ world


def align_group_center(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    memberships: dict[str, set[int]],
    bone_name: str,
    group_name: str,
    target: Vector,
) -> None:
    bpy.context.view_layer.update()
    translate_bone_world(rig, bone_name, target - group_bounds(mesh, memberships, group_name)["center"])


def set_bone_segment(
    rig: bpy.types.Object,
    name: str,
    head_world: Vector,
    tail_world: Vector,
) -> float:
    bone = rig.data.bones[name]
    pose_bone = rig.pose.bones[name]
    head = rig.matrix_world.inverted() @ head_world
    tail = rig.matrix_world.inverted() @ tail_world
    target_axis = tail - head
    rest_axis = bone.tail_local - bone.head_local
    if target_axis.length <= 1.0e-9 or rest_axis.length <= 1.0e-9:
        raise RuntimeError(f"Degenerate segment: {name}")
    rotation_delta = rest_axis.normalized().rotation_difference(target_axis.normalized())
    rotation = rotation_delta.to_matrix() @ bone.matrix_local.to_3x3().normalized()
    scale_y = target_axis.length / rest_axis.length
    pose_bone.matrix = (
        Matrix.Translation(head)
        @ rotation.to_4x4()
        @ Matrix.Diagonal((1.0, scale_y, 1.0, 1.0))
    )
    return scale_y


def solve_joint(
    start: Vector,
    end: Vector,
    first_length: float,
    second_length: float,
    bend_hint: Vector,
) -> Vector:
    axis = end - start
    distance = axis.length
    if distance > first_length + second_length + 1.0e-8:
        raise RuntimeError(
            f"Target out of reach: {distance} > {first_length + second_length}; "
            f"start={vector3(start)} end={vector3(end)}"
        )
    if distance < abs(first_length - second_length) - 1.0e-8:
        raise RuntimeError("Target inside two-bone folding limit")
    direction = axis.normalized()
    hint = bend_hint - start
    perpendicular = hint - direction * hint.dot(direction)
    if perpendicular.length <= 1.0e-8:
        perpendicular = Vector((1.0, 0.0, 0.0))
    perpendicular.normalize()
    along = (first_length**2 - second_length**2 + distance**2) / (2.0 * distance)
    height = math.sqrt(max(0.0, first_length**2 - along**2))
    return start + direction * along + perpendicular * height


def find_single(role: str) -> bpy.types.Object:
    rows = [
        obj
        for obj in bpy.context.scene.objects
        if obj.type == "MESH" and obj.get("component_role") == role
    ]
    if len(rows) != 1:
        raise RuntimeError(f"Expected one {role}, found {[obj.name for obj in rows]}")
    return rows[0]


def find_mesh(name: str) -> bpy.types.Object:
    obj = bpy.data.objects.get(name)
    if obj is None or obj.type != "MESH":
        raise RuntimeError(f"Missing mesh {name}")
    return obj


def station_geometry() -> dict[str, Any]:
    seat = find_single("seat-contact-surface")
    backrest = find_single("back-contact-surface")
    keyboard = find_mesh("B2_Keyboard")
    keyboard_details = [
        obj for obj in bpy.context.scene.objects
        if obj.type == "MESH" and obj.get("component_role") == "keyboard-readability-detail"
    ]
    monitor = find_mesh("B2_Monitor_Screen")
    seat_bounds = object_bounds(seat)
    back_bounds = object_bounds(backrest)
    keyboard_parts = [keyboard, *keyboard_details]
    keyboard_points = [point for obj in keyboard_parts for point in object_world_points(obj)]
    keyboard_min = Vector(tuple(min(point[axis] for point in keyboard_points) for axis in range(3)))
    keyboard_max = Vector(tuple(max(point[axis] for point in keyboard_points) for axis in range(3)))
    keyboard_bounds = {"min": keyboard_min, "max": keyboard_max, "center": (keyboard_min + keyboard_max) / 2.0}
    monitor_bounds = object_bounds(monitor)
    seat_position = Vector((seat_bounds["center"].x, seat_bounds["center"].y + 0.12, seat_bounds["max"].z))
    fixed_sockets = {
        "seat-surface": {"position": vector3(seat_position)},
        "backrest-contact": {
            "position": vector3(Vector((back_bounds["center"].x, back_bounds["max"].y, back_bounds["center"].z + 0.10)))
        },
        # The L/R labels follow the approved rig's anatomical suffixes after
        # the fixed 180-degree back-facing root rotation.
        "floor.L": {"position": vector3(Vector((seat_position.x + 0.17, seat_position.y + 0.42, 0.0)))},
        "floor.R": {"position": vector3(Vector((seat_position.x - 0.17, seat_position.y + 0.42, 0.0)))},
        "keyboard.L": {
            "position": vector3(Vector((keyboard_bounds["center"].x + 0.15, keyboard_bounds["min"].y + 0.015, keyboard_bounds["max"].z)))
        },
        "keyboard.R": {
            "position": vector3(Vector((keyboard_bounds["center"].x - 0.15, keyboard_bounds["min"].y + 0.015, keyboard_bounds["max"].z)))
        },
        "monitor-target": {"position": vector3(monitor_bounds["center"])},
        "monitor-screen-normal": {"vector": [0.0, -1.0, 0.0]},
        "composition-depth": {
            "position": vector3(Vector((seat_bounds["center"].x, seat_bounds["max"].y, 0.0)))
        },
    }
    socket_regions = {
        "seat-surface": {
            "axes": "xy",
            "min": [rounded(seat_bounds["min"].x), rounded(seat_bounds["min"].y)],
            "max": [rounded(seat_bounds["max"].x), rounded(seat_bounds["max"].y)],
            "normal": [0.0, 0.0, 1.0],
        },
        "backrest-contact": {
            "axes": "xz",
            "min": [rounded(back_bounds["min"].x), rounded(back_bounds["min"].z)],
            "max": [rounded(back_bounds["max"].x), rounded(back_bounds["max"].z)],
            "normal": [0.0, 1.0, 0.0],
        },
        "floor.L": {"axes": "xy", "halfExtents": [0.12, 0.18], "normal": [0.0, 0.0, 1.0]},
        "floor.R": {"axes": "xy", "halfExtents": [0.12, 0.18], "normal": [0.0, 0.0, 1.0]},
        "keyboard.L": {
            "axes": "xy",
            "min": [rounded(keyboard_bounds["min"].x), rounded(keyboard_bounds["min"].y)],
            "max": [rounded(keyboard_bounds["max"].x), rounded(keyboard_bounds["max"].y)],
            "normal": [0.0, 0.0, 1.0],
        },
        "keyboard.R": {
            "axes": "xy",
            "min": [rounded(keyboard_bounds["min"].x), rounded(keyboard_bounds["min"].y)],
            "max": [rounded(keyboard_bounds["max"].x), rounded(keyboard_bounds["max"].y)],
            "normal": [0.0, 0.0, 1.0],
        },
        "monitor-target": {
            "axes": "xz",
            "min": [rounded(monitor_bounds["min"].x), rounded(monitor_bounds["min"].z)],
            "max": [rounded(monitor_bounds["max"].x), rounded(monitor_bounds["max"].z)],
            "normal": [0.0, -1.0, 0.0],
        },
    }
    return {
        "seatObject": seat,
        "backrestObject": backrest,
        "keyboardObject": keyboard,
        "keyboardDetailObjects": keyboard_details,
        "monitorObject": monitor,
        "seatTopZ": seat_bounds["max"].z,
        "seatCenter": Vector((seat_bounds["center"].x, seat_bounds["center"].y, seat_bounds["max"].z)),
        "backrestFrontY": back_bounds["max"].y,
        "backrestCenter": back_bounds["center"],
        "keyboardTopZ": keyboard_bounds["max"].z,
        "keyboardCenter": keyboard_bounds["center"],
        "monitorTarget": monitor_bounds["center"],
        "monitorScreenNormal": Vector((0.0, -1.0, 0.0)),
        "fixedSocketsWorldBU": fixed_sockets,
        "socketRegionsWorldBU": socket_regions,
        "evaluatedBounds": {
            "seat": {key: vector3(value) for key, value in seat_bounds.items()},
            "backrest": {key: vector3(value) for key, value in back_bounds.items()},
            "keyboard": {key: vector3(value) for key, value in keyboard_bounds.items()},
            "monitor": {key: vector3(value) for key, value in monitor_bounds.items()},
        },
    }


def clear_pose(rig: bpy.types.Object) -> None:
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
        bone.scale = Vector((1.0, 1.0, 1.0))
    rig.matrix_world = Matrix.Translation((1.0, 0.90, 0.0)) @ Matrix.Rotation(math.pi, 4, "Z")
    bpy.context.view_layer.update()


def contact_point(bounds: dict[str, Vector], axis: int, side: str) -> Vector:
    result = bounds["center"].copy()
    result[axis] = bounds["min" if side == "min" else "max"][axis]
    return result


def apply_work_pose(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    memberships: dict[str, set[int]],
    station: dict[str, Any],
    frame_index: int,
) -> dict[str, Any]:
    clear_pose(rig)

    # Pelvis drives the seat binding.  X/Y are centered over the evaluated
    # seat, and the evaluated skin shell is then snapped to the seat top.
    pelvis_bounds = group_bounds(mesh, memberships, "pelvis")
    fixed = station["fixedSocketsWorldBU"]
    seat_socket = Vector(fixed["seat-surface"]["position"])
    pelvis_target = pelvis_bounds["center"].copy()
    pelvis_target.x = seat_socket.x
    pelvis_target.y = seat_socket.y
    align_group_center(mesh, rig, memberships, "pelvis", "pelvis", pelvis_target)
    bpy.context.view_layer.update()
    pelvis_bounds = group_bounds(mesh, memberships, "pelvis")
    translate_bone_world(rig, "pelvis", Vector((0.0, 0.0, seat_socket.z - pelvis_bounds["min"].z)))

    # Bind the evaluated back-shell point to one fixed workstation anchor;
    # the station point never follows an actor result.
    spine_bounds = group_bounds(mesh, memberships, "spine")
    spine_contact = contact_point(spine_bounds, 1, "min")
    translate_bone_world(rig, "spine", Vector(fixed["backrest-contact"]["position"]) - spine_contact)
    bpy.context.view_layer.update()

    # Use approved G rest lengths exactly; the solver therefore never needs
    # scale deformation.  Feet land in front of the chair on z=0.
    for suffix in ("L", "R"):
        hip = rig.matrix_world @ rig.pose.bones[f"thigh.{suffix}"].head
        thigh_length = rig.data.bones[f"thigh.{suffix}"].length
        shin_length = rig.data.bones[f"shin.{suffix}"].length
        floor_socket = Vector(fixed[f"floor.{suffix}"]["position"])
        ankle = floor_socket + Vector((0.0, -FOOT_CONTACT_HALF_DEPTH_BU, 0.14))
        knee = solve_joint(
            hip,
            ankle,
            thigh_length,
            shin_length,
            Vector((hip.x, hip.y + 0.54, hip.z + 0.12)),
        )
        set_bone_segment(rig, f"thigh.{suffix}", hip, knee)
        rig.pose.bones[f"thigh.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        align_group_center(mesh, rig, memberships, f"thigh.{suffix}", f"thigh.{suffix}", (hip + knee) / 2.0)
        set_bone_segment(rig, f"shin.{suffix}", knee, ankle)
        rig.pose.bones[f"shin.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        align_group_center(mesh, rig, memberships, f"shin.{suffix}", f"shin.{suffix}", (knee + ankle) / 2.0)
        foot_length = rig.data.bones[f"foot.{suffix}"].length
        toe = ankle + Vector((0.0, foot_length, 0.0))
        set_bone_segment(rig, f"foot.{suffix}", ankle, toe)
        rig.pose.bones[f"foot.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        bpy.context.view_layer.update()
        foot_bounds = group_bounds(mesh, memberships, f"foot.{suffix}")
        foot_target = Vector((floor_socket.x, floor_socket.y, (foot_bounds["max"].z - foot_bounds["min"].z) / 2.0))
        align_group_center(mesh, rig, memberships, f"foot.{suffix}", f"foot.{suffix}", foot_target)
        bpy.context.view_layer.update()
        foot_bounds = group_bounds(mesh, memberships, f"foot.{suffix}")
        translate_bone_world(rig, f"foot.{suffix}", Vector((0.0, 0.0, -foot_bounds["min"].z)))

    # Both palms stay on the evaluated keyboard top while a tiny cyclic shift
    # makes the eight rendered frames visibly animate as typing.
    hand_targets = {
        "L": Vector(fixed["keyboard.L"]["position"]),
        "R": Vector(fixed["keyboard.R"]["position"]),
    }
    for suffix, palm_floor_target in hand_targets.items():
        shoulder = rig.matrix_world @ rig.pose.bones[f"upper_arm.{suffix}"].head
        upper_length = rig.data.bones[f"upper_arm.{suffix}"].length
        lower_length = rig.data.bones[f"lower_arm.{suffix}"].length
        # Aim the wrist just behind the palm center, leaving the hand segment
        # itself parallel to the keyboard travel direction.
        hand_length = rig.data.bones[f"hand.{suffix}"].length
        wrist = Vector((palm_floor_target.x, palm_floor_target.y - hand_length * 1.05, palm_floor_target.z + 0.12))
        bend_x, bend_y = HAND_FRAME_OFFSETS[frame_index]
        elbow = solve_joint(
            shoulder,
            wrist,
            upper_length,
            lower_length,
            Vector((
                shoulder.x + (-0.18 if suffix == "L" else 0.18) + bend_x,
                shoulder.y + 0.20 + bend_y,
                shoulder.z + 0.18,
            )),
        )
        set_bone_segment(rig, f"upper_arm.{suffix}", shoulder, elbow)
        rig.pose.bones[f"upper_arm.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        align_group_center(mesh, rig, memberships, f"upper_arm.{suffix}", f"upper_arm.{suffix}", (shoulder + elbow) / 2.0)
        set_bone_segment(rig, f"lower_arm.{suffix}", elbow, wrist)
        rig.pose.bones[f"lower_arm.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        align_group_center(mesh, rig, memberships, f"lower_arm.{suffix}", f"lower_arm.{suffix}", (elbow + wrist) / 2.0)
        hand_end = wrist + Vector((0.0, hand_length, 0.0))
        set_bone_segment(rig, f"hand.{suffix}", wrist, hand_end)
        rig.pose.bones[f"hand.{suffix}"].scale = Vector((1.0, 1.0, 1.0))
        bpy.context.view_layer.update()
        palm_bounds = group_bounds(mesh, memberships, f"hand.{suffix}")
        target_center = palm_bounds["center"].copy()
        target_center.x = palm_floor_target.x
        target_center.y = palm_floor_target.y
        align_group_center(mesh, rig, memberships, f"hand.{suffix}", f"hand.{suffix}", target_center)
        bpy.context.view_layer.update()
        palm_bounds = group_bounds(mesh, memberships, f"hand.{suffix}")
        translate_bone_world(
            rig,
            f"hand.{suffix}",
            Vector((0.0, 0.0, palm_floor_target.z - palm_bounds["min"].z)),
        )

    bpy.context.view_layer.update()
    aim_head_at_monitor(mesh, rig, memberships, station["monitorTarget"])
    bpy.context.view_layer.update()
    return capture_frame_evidence(mesh, rig, memberships, station, frame_index)


def normalize(value: Vector) -> Vector:
    if value.length <= 1.0e-9:
        raise RuntimeError("Cannot normalize zero vector")
    return value.normalized()


def head_forward_world(rig: bpy.types.Object) -> Vector:
    rest = rig.data.bones["head"].matrix_local.to_3x3().normalized()
    posed = rig.pose.bones["head"].matrix.to_3x3().normalized()
    pose_delta = posed @ rest.inverted()
    return normalize(rig.matrix_world.to_3x3().normalized() @ pose_delta @ Vector((0.0, -1.0, 0.0)))


def gaze_origin_world(
    mesh: bpy.types.Object,
    memberships: dict[str, set[int]],
) -> Vector:
    head = group_bounds(mesh, memberships, "head")
    return Vector((head["center"].x, head["max"].y, head["center"].z + 0.04))


def aim_head_at_monitor(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    memberships: dict[str, set[int]],
    monitor_target: Vector,
) -> None:
    # Rotate the actual head pose around the head bone origin. Re-evaluate the
    # eye proxy after each rotation because its world position moves with the
    # head shell; this makes gaze-forward genuinely head-derived.
    pose_bone = rig.pose.bones["head"]
    for _ in range(3):
        bpy.context.view_layer.update()
        origin = gaze_origin_world(mesh, memberships)
        desired = normalize(monitor_target - origin)
        current = head_forward_world(rig)
        delta = current.rotation_difference(desired).to_matrix().to_4x4()
        pivot = rig.matrix_world @ pose_bone.head
        world = rig.matrix_world @ pose_bone.matrix
        pose_bone.matrix = (
            rig.matrix_world.inverted()
            @ Matrix.Translation(pivot)
            @ delta
            @ Matrix.Translation(-pivot)
            @ world
        )


def actor_sockets_world(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    memberships: dict[str, set[int]],
    station: dict[str, Any],
) -> dict[str, dict[str, Any]]:
    pelvis = group_bounds(mesh, memberships, "pelvis")
    spine = group_bounds(mesh, memberships, "spine")
    left_foot = group_bounds(mesh, memberships, "foot.L")
    right_foot = group_bounds(mesh, memberships, "foot.R")
    left_hand = group_bounds(mesh, memberships, "hand.L")
    right_hand = group_bounds(mesh, memberships, "hand.R")
    gaze_origin = gaze_origin_world(mesh, memberships)
    canonical_forward = head_forward_world(rig)
    root = rig.matrix_world.translation.copy()
    sole_midpoint = (
        contact_point(left_foot, 2, "min") + contact_point(right_foot, 2, "min")
    ) / 2.0
    return {
        "root": {"position": vector3(root)},
        "pelvis-seat": {"position": vector3(contact_point(pelvis, 2, "min"))},
        "back-contact": {"position": vector3(contact_point(spine, 1, "min"))},
        "sole.L": {"position": vector3(contact_point(left_foot, 2, "min"))},
        "sole.R": {"position": vector3(contact_point(right_foot, 2, "min"))},
        "palm.L": {"position": vector3(contact_point(left_hand, 2, "min"))},
        "palm.R": {"position": vector3(contact_point(right_hand, 2, "min"))},
        "gaze-origin": {"position": vector3(gaze_origin)},
        "gaze-forward": {"vector": vector3(canonical_forward)},
        "actor-depth": {"position": vector3(sole_midpoint)},
    }


def station_sockets_world(station: dict[str, Any]) -> dict[str, dict[str, Any]]:
    # Copy the fixture-defined authority. No value in this map is derived from
    # an actor pose, so a bad pose cannot manufacture a zero residual.
    return json.loads(json.dumps(station["fixedSocketsWorldBU"]))


def project_vector_1x(scene: bpy.types.Scene, origin: Vector, direction: Vector) -> list[float]:
    start = Vector(r02.base.project_1x(scene, origin))
    end = Vector(r02.base.project_1x(scene, origin + direction))
    delta = end - start
    delta.normalize()
    return [rounded(delta.x), rounded(delta.y)]


def sockets_1x(
    scene: bpy.types.Scene,
    sockets: dict[str, dict[str, Any]],
    vector_origin: Vector,
) -> dict[str, list[float]]:
    result: dict[str, list[float]] = {}
    for name, row in sockets.items():
        if "position" in row:
            result[name] = r02.base.project_1x(scene, Vector(row["position"]))
        else:
            result[name] = project_vector_1x(scene, vector_origin, Vector(row["vector"]))
    return result


def make_object_bvh(obj: bpy.types.Object) -> BVHTree:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    data = evaluated.to_mesh()
    try:
        data.calc_loop_triangles()
        points = [evaluated.matrix_world @ vertex.co for vertex in data.vertices]
        polygons = [list(triangle.vertices) for triangle in data.loop_triangles]
        return BVHTree.FromPolygons(points, polygons, all_triangles=True)
    finally:
        evaluated.to_mesh_clear()


def make_group_bvh(
    mesh: bpy.types.Object,
    memberships: dict[str, set[int]],
    group: str,
) -> BVHTree | None:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = mesh.evaluated_get(depsgraph)
    data = evaluated.to_mesh()
    try:
        data.calc_loop_triangles()
        points = [evaluated.matrix_world @ vertex.co for vertex in data.vertices]
        indices = memberships[group]
        polygons = [
            list(triangle.vertices)
            for triangle in data.loop_triangles
            if all(index in indices for index in triangle.vertices)
        ]
        return BVHTree.FromPolygons(points, polygons, all_triangles=True) if polygons else None
    finally:
        evaluated.to_mesh_clear()


def non_allowed_collisions(
    mesh: bpy.types.Object,
    memberships: dict[str, set[int]],
    station: dict[str, Any],
) -> dict[str, Any]:
    actor_tree = make_object_bvh(mesh)
    rows = []
    contact_allowlist = {
        station["seatObject"].name: {"pelvis"},
        station["backrestObject"].name: {"spine"},
        station["keyboardObject"].name: {"hand.L", "hand.R"},
        **{
            obj.name: {"hand.L", "hand.R"}
            for obj in station["keyboardDetailObjects"]
        },
    }
    group_trees = {
        group: tree
        for group in memberships
        for tree in [make_group_bvh(mesh, memberships, group)]
        if tree is not None
    }
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or obj == mesh or obj.get("validation_group") not in {"chair", "furniture"}:
            continue
        obj_tree = make_object_bvh(obj)
        overlaps = actor_tree.overlap(obj_tree)
        if not overlaps:
            continue
        allowed_groups = contact_allowlist.get(obj.name)
        if allowed_groups is None:
            rows.append({"object": obj.name, "group": "full-character", "role": obj.get("component_role", ""), "trianglePairs": len(overlaps)})
            continue
        for group, tree in group_trees.items():
            if group in allowed_groups:
                continue
            group_overlaps = tree.overlap(obj_tree)
            if group_overlaps:
                rows.append({"object": obj.name, "group": group, "role": obj.get("component_role", ""), "trianglePairs": len(group_overlaps)})
    return {
        "objectPairCount": len(rows),
        "trianglePairCount": sum(row["trianglePairs"] for row in rows),
        "pairs": rows,
        "allowedContactPairs": [
            {"object": name, "groups": sorted(groups)}
            for name, groups in contact_allowlist.items()
        ],
    }


def in_range(value: float, minimum: float, maximum: float, tolerance: float = CONTACT_TOLERANCE_BU) -> bool:
    return minimum - tolerance <= value <= maximum + tolerance


def contact_region_checks(
    actor: dict[str, dict[str, Any]],
    station: dict[str, Any],
) -> dict[str, bool]:
    regions = station["socketRegionsWorldBU"]
    seat = Vector(actor["pelvis-seat"]["position"])
    back = Vector(actor["back-contact"]["position"])
    left_palm = Vector(actor["palm.L"]["position"])
    right_palm = Vector(actor["palm.R"]["position"])
    return {
        "pelvisWithinSeatRegion": (
            in_range(seat.x, regions["seat-surface"]["min"][0], regions["seat-surface"]["max"][0])
            and in_range(seat.y, regions["seat-surface"]["min"][1], regions["seat-surface"]["max"][1])
        ),
        "backWithinBackrestRegion": (
            in_range(back.x, regions["backrest-contact"]["min"][0], regions["backrest-contact"]["max"][0])
            and in_range(back.z, regions["backrest-contact"]["min"][1], regions["backrest-contact"]["max"][1])
        ),
        "leftPalmWithinKeyboardRegion": (
            in_range(left_palm.x, regions["keyboard.L"]["min"][0], regions["keyboard.L"]["max"][0])
            and in_range(left_palm.y, regions["keyboard.L"]["min"][1], regions["keyboard.L"]["max"][1])
        ),
        "rightPalmWithinKeyboardRegion": (
            in_range(right_palm.x, regions["keyboard.R"]["min"][0], regions["keyboard.R"]["max"][0])
            and in_range(right_palm.y, regions["keyboard.R"]["min"][1], regions["keyboard.R"]["max"][1])
        ),
    }


SEMANTIC_JOINT_PAIRS = (
    ("head", "spine"),
    ("spine", "pelvis"),
    ("spine", "upper_arm.L"),
    ("spine", "upper_arm.R"),
    ("upper_arm.L", "lower_arm.L"),
    ("upper_arm.R", "lower_arm.R"),
    ("lower_arm.L", "hand.L"),
    ("lower_arm.R", "hand.R"),
    ("pelvis", "thigh.L"),
    ("pelvis", "thigh.R"),
    ("thigh.L", "shin.L"),
    ("thigh.R", "shin.R"),
    ("shin.L", "foot.L"),
    ("shin.R", "foot.R"),
)


def semantic_joint_continuity(
    mesh: bpy.types.Object,
    memberships: dict[str, set[int]],
) -> dict[str, Any]:
    trees = {
        group: tree
        for group in memberships
        for tree in [make_group_bvh(mesh, memberships, group)]
        if tree is not None
    }
    joints = {}
    for first, second in SEMANTIC_JOINT_PAIRS:
        count = len(trees[first].overlap(trees[second]))
        joints[f"{first}|{second}"] = {"trianglePairs": count, "overlaps": count > 0}
    return {
        "pass": all(row["overlaps"] for row in joints.values()),
        "failed": [name for name, row in joints.items() if not row["overlaps"]],
        "joints": joints,
    }


def capture_frame_evidence(
    mesh: bpy.types.Object,
    rig: bpy.types.Object,
    memberships: dict[str, set[int]],
    station: dict[str, Any],
    frame_index: int,
) -> dict[str, Any]:
    actor = actor_sockets_world(mesh, rig, memberships, station)
    station_world = station_sockets_world(station)
    pairs = (
        ("pelvis-seat", "seat-surface"),
        ("back-contact", "backrest-contact"),
        ("sole.L", "floor.L"),
        ("sole.R", "floor.R"),
        ("palm.L", "keyboard.L"),
        ("palm.R", "keyboard.R"),
    )
    residuals = {
        actor_name: rounded((Vector(actor[actor_name]["position"]) - Vector(station_world[station_name]["position"])).length)
        for actor_name, station_name in pairs
    }
    gaze_origin = Vector(actor["gaze-origin"]["position"])
    gaze_forward = normalize(Vector(actor["gaze-forward"]["vector"]))
    target_direction = normalize(station["monitorTarget"] - gaze_origin)
    dot = max(-1.0, min(1.0, gaze_forward.dot(target_direction)))
    screen_normal_dot = gaze_forward.dot(normalize(station["monitorScreenNormal"]))
    screen_normal = normalize(station["monitorScreenNormal"])
    ray_denominator = gaze_forward.dot(screen_normal)
    ray_distance = (station["monitorTarget"] - gaze_origin).dot(screen_normal) / ray_denominator
    ray_hit = gaze_origin + gaze_forward * ray_distance
    monitor_region = station["socketRegionsWorldBU"]["monitor-target"]
    ray_hits_screen = (
        ray_distance > 0.0
        and in_range(ray_hit.x, monitor_region["min"][0], monitor_region["max"][0])
        and in_range(ray_hit.z, monitor_region["min"][1], monitor_region["max"][1])
    )
    scales = {bone.name: vector3(bone.scale) for bone in rig.pose.bones}
    pose_matrices = {
        bone.name: [rounded(value, 9) for row in bone.matrix for value in row]
        for bone in rig.pose.bones
    }
    diagnostic_bounds = {
        group: {key: vector3(value) for key, value in group_bounds(mesh, memberships, group).items()}
        for group in ("lower_arm.L", "lower_arm.R", "hand.L", "hand.R")
    }
    return {
        "frameIndex": frame_index,
        "actorSocketsWorldBU": actor,
        "stationSocketsWorldBU": station_world,
        "contactResidualsBU": residuals,
        "gaze": {
            "forward": vector3(gaze_forward),
            "targetDirection": vector3(target_direction),
            "dot": rounded(dot),
            "angleDegrees": rounded(math.degrees(math.acos(dot))),
            "screenNormalDot": rounded(screen_normal_dot),
            "rayScreenIntersectionWorldBU": vector3(ray_hit),
            "rayHitsEvaluatedMonitorRegion": ray_hits_screen,
        },
        "contactRegions": contact_region_checks(actor, station),
        "semanticJointContinuity": semantic_joint_continuity(mesh, memberships),
        "poseBoneScales": scales,
        "poseBoneMatricesRigSpace": pose_matrices,
        "poseBoneTransformSha256": stable_hash(pose_matrices),
        "diagnosticArmHandBoundsWorldBU": diagnostic_bounds,
        "allPoseBoneScalesUnit": all(
            all(abs(axis - 1.0) <= UNIT_SCALE_TOLERANCE for axis in values)
            for values in scales.values()
        ),
        "nonAllowedCollision": non_allowed_collisions(mesh, memberships, station),
    }


def set_render_visibility(mode: str, character: bpy.types.Object) -> None:
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        group = obj.get("validation_group")
        role = obj.get("component_role", "")
        if mode == "actor":
            obj.hide_render = obj != character
        elif mode == "static":
            obj.hide_render = not (group == "furniture" or (group == "chair" and role in STATIC_CHAIR_ROLES))
        elif mode == "chair-in":
            obj.hide_render = not (group == "chair" and role not in STATIC_CHAIR_ROLES)
        elif mode == "composite":
            obj.hide_render = False
        else:
            raise ValueError(mode)


def render_master(scene: bpy.types.Scene, mode: str, character: bpy.types.Object, path: Path) -> None:
    set_render_visibility(mode, character)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    r02.base.normalize_rgba_png(path)


def render_pair(scene: bpy.types.Scene, mode: str, character: bpy.types.Object, stem: str) -> dict[str, Path]:
    master = MASTER_ROOT / f"{stem}_master-4x.png"
    one_x = PUBLIC_ROOT / f"{stem}_1x.png"
    two_x = PUBLIC_ROOT / f"{stem}_2x.png"
    render_master(scene, mode, character, master)
    r02.base.downsample_srgb_rgba(master, two_x, 2)
    r02.base.downsample_srgb_rgba(two_x, one_x, 2)
    return {"master": master, "1x": one_x, "2x": two_x}


def representation(kind: str, resolution: str, path: Path, frame_index: int | None = None) -> dict[str, Any]:
    dimensions = CANVAS_1X if resolution == "1x" else CANVAS_2X
    suffix = f"::{frame_index:02d}" if frame_index is not None else ""
    return {
        "resolution": resolution,
        "pixelScale": 1 if resolution == "1x" else 2,
        "textureKey": f"llm.visual::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{ORIENTATION}::{kind}{suffix}::{resolution}",
        "publicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r03/{path.name}",
        "sha256": sha256(path),
        "dimensions": list(dimensions),
    }


def component_sizes(mask: list[list[bool]]) -> list[int]:
    if not mask or not mask[0]:
        return []
    height, width = len(mask), len(mask[0])
    visited = [[False] * width for _ in range(height)]
    sizes: list[int] = []
    for y in range(height):
        for x in range(width):
            if not mask[y][x] or visited[y][x]:
                continue
            queue = deque([(x, y)])
            visited[y][x] = True
            size = 0
            while queue:
                px, py = queue.popleft()
                size += 1
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        nx, ny = px + dx, py + dy
                        if 0 <= nx < width and 0 <= ny < height and mask[ny][nx] and not visited[ny][nx]:
                            visited[ny][nx] = True
                            queue.append((nx, ny))
            sizes.append(size)
    return sorted(sizes, reverse=True)


def actor_alpha_continuity(path: Path) -> dict[str, Any]:
    width, height, rgba = r02.base.read_rgba8_png(path)
    mask = [
        [rgba[(y * width + x) * 4 + 3] >= 32 for x in range(width)]
        for y in range(height)
    ]
    foreground = sum(sum(row) for row in mask)
    sizes = component_sizes(mask)
    eroded = [[False] * width for _ in range(height)]
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            eroded[y][x] = all(mask[ny][nx] for ny in range(y - 1, y + 2) for nx in range(x - 1, x + 2))
    eroded_sizes = component_sizes(eroded)
    eroded_foreground = sum(eroded_sizes)
    return {
        "alphaThreshold": 32,
        "componentCount8": len(sizes),
        "largestComponentFraction8": rounded(sizes[0] / foreground if foreground else 0.0),
        "eroded1pxComponentCount8": len(eroded_sizes),
        "eroded1pxLargestComponentFraction8": rounded(
            eroded_sizes[0] / eroded_foreground if eroded_foreground else 0.0
        ),
        "eroded1pxRetentionFraction": rounded(eroded_foreground / foreground if foreground else 0.0),
    }


def alpha_over(bottom: bytearray, top: bytearray) -> bytearray:
    result = bytearray(len(bottom))
    for offset in range(0, len(bottom), 4):
        ba = bottom[offset + 3] / 255.0
        ta = top[offset + 3] / 255.0
        out_a = ta + ba * (1.0 - ta)
        if out_a <= 0.0:
            continue
        for channel in range(3):
            value = (top[offset + channel] * ta + bottom[offset + channel] * ba * (1.0 - ta)) / out_a
            result[offset + channel] = max(0, min(255, round(value)))
        result[offset + 3] = max(0, min(255, round(out_a * 255.0)))
    return result


def draw_cross(rgba: bytearray, width: int, height: int, point: Iterable[float], color: tuple[int, int, int, int]) -> None:
    x, y = (round(value) for value in point)
    for delta in range(-3, 4):
        for px, py in ((x + delta, y), (x, y + delta)):
            if 0 <= px < width and 0 <= py < height:
                offset = (py * width + px) * 4
                rgba[offset:offset + 4] = bytes(color)


def make_review(
    static_1x: Path,
    actor_1x: Path,
    chair_1x: Path,
    station_1x: dict[str, list[float]],
    actor_1x_sockets: dict[str, list[float]],
) -> dict[str, Path]:
    width, height, static = r02.base.read_rgba8_png(static_1x)
    _, _, actor = r02.base.read_rgba8_png(actor_1x)
    _, _, chair = r02.base.read_rgba8_png(chair_1x)
    composite = alpha_over(alpha_over(static, actor), chair)
    composite_path = PUBLIC_ROOT / "personal-pc-desk-r03_actual-1x-review.png"
    overlay_path = PUBLIC_ROOT / "personal-pc-desk-r03_actual-1x-anchor-overlay.png"
    r02.base.write_rgba8_png(composite_path, width, height, composite)
    overlay = bytearray(composite)
    for name, point in station_1x.items():
        if "normal" not in name:
            draw_cross(overlay, width, height, point, (255, 202, 56, 255))
    for name, point in actor_1x_sockets.items():
        if name != "gaze-forward":
            draw_cross(overlay, width, height, point, (64, 224, 255, 255))
    r02.base.write_rgba8_png(overlay_path, width, height, overlay)
    return {"composite": composite_path, "overlay": overlay_path}


def configure_scene() -> tuple[bpy.types.Scene, bpy.types.Object, bpy.types.Object, bpy.types.Object]:
    r02.PACKAGE_REVISION = PACKAGE_REVISION
    r02.SOURCE_ROOT = SOURCE_ROOT
    r02.BLEND_PATH = BLEND_PATH
    r02.MASTER_ROOT = MASTER_ROOT
    r02.PUBLIC_ROOT = PUBLIC_ROOT
    scene, root = r02.configure_o000_scene()
    mesh, rig = append_approved_g()
    scene.frame_start = 1
    scene.frame_end = FRAME_COUNT
    scene["status"] = STATUS
    scene["runtime_accepted"] = False
    scene["pose_profile_id"] = POSE_PROFILE_ID
    scene["actor_direction"] = "back"
    scene["actor_root_yaw_degrees"] = 180
    scene["actor_binding_mode"] = "paired-semantic-sockets"
    scene["magic_alpha_bottom_offset_forbidden"] = True
    scene["composition_layers"] = ["static", "actor", "chair-in"]
    return scene, root, mesh, rig


def main() -> None:
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    MASTER_ROOT.mkdir(parents=True, exist_ok=True)

    scene, root, mesh, rig = configure_scene()
    memberships = vertex_group_indices(mesh)
    initial_mesh = p1_builder.mesh_signature(mesh)
    initial_rig = p1_builder.rig_signature(rig)
    if initial_mesh["sha256"] != G_MESH_SHA256 or initial_rig["rest_sha256"] != G_RIG_REST_SHA256:
        raise RuntimeError(f"Appended G authority mismatch: {initial_mesh}, {initial_rig}")

    station = station_geometry()
    static_outputs = render_pair(scene, "static", mesh, "personal-pc-desk_o000_static")
    chair_outputs = render_pair(scene, "chair-in", mesh, "personal-pc-desk_o000_chair-in")

    frame_rows: list[dict[str, Any]] = []
    frame_evidence: list[dict[str, Any]] = []
    actor_outputs: list[dict[str, Path]] = []
    station_sockets_1x: dict[str, list[float]] | None = None
    for frame_index in range(FRAME_COUNT):
        scene.frame_set(frame_index + 1)
        evidence = apply_work_pose(mesh, rig, memberships, station, frame_index)
        actor_outputs.append(
            render_pair(scene, "actor", mesh, f"personal-pc-desk_o000_actor-work-{frame_index:02d}")
        )
        evidence["rasterContinuityActual1x"] = actor_alpha_continuity(actor_outputs[-1]["1x"])
        actor_world = evidence["actorSocketsWorldBU"]
        station_world = evidence["stationSocketsWorldBU"]
        gaze_origin = Vector(actor_world["gaze-origin"]["position"])
        actor_1x = sockets_1x(scene, actor_world, gaze_origin)
        current_station_1x = sockets_1x(scene, station_world, station["monitorTarget"])
        if station_sockets_1x is None:
            station_sockets_1x = current_station_1x
        frame_rows.append(
            {
                "frameIndex": frame_index,
                "representations": [
                    representation("actor-work", resolution, actor_outputs[-1][resolution], frame_index)
                    for resolution in ("1x", "2x")
                ],
                "actorSockets1x": actor_1x,
            }
        )
        frame_evidence.append(evidence)

    if station_sockets_1x is None:
        raise RuntimeError("No station sockets generated")
    review_outputs = make_review(
        static_outputs["1x"],
        actor_outputs[0]["1x"],
        chair_outputs["1x"],
        station_sockets_1x,
        frame_rows[0]["actorSockets1x"],
    )

    # Save the authored candidate at frame 1.  The work clip itself is the
    # immutable rendered frame sequence and its per-frame semantic sockets.
    scene.frame_set(1)
    apply_work_pose(mesh, rig, memberships, station, 0)
    set_render_visibility("composite", mesh)
    # The draft folder is an authored deliverable, not a Blender backup area.
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)

    final_mesh = p1_builder.mesh_signature(mesh)
    final_rig = p1_builder.rig_signature(rig)
    workstation_profile_payload = {
        **WORKSTATION_AUTHORITY_BASE,
        "orientation": ORIENTATION,
        "worldFacingVector": [0, 1],
        "fixedStationSocketsWorldBU": station["fixedSocketsWorldBU"],
        "socketRegionsWorldBU": station["socketRegionsWorldBU"],
        "compositionOrder": ["static", "actor", "chair-in"],
    }
    workstation_authority = {
        **WORKSTATION_AUTHORITY_BASE,
        "attachmentProfileSha256": stable_hash(workstation_profile_payload),
    }
    pose_profile_payload = {
        "poseProfileId": POSE_PROFILE_ID,
        "poseProfileRevision": POSE_PROFILE_REVISION,
        "characterAuthority": CHARACTER_AUTHORITY,
        "workstationAuthority": workstation_authority,
        "solver": {
            "facing": {"derivedDirection": "back", "worldVector": [0, 1], "rootYawDegrees": 180},
            "rootWorldBU": [1.0, 0.90, 0.0],
            "ankleHeightBU": 0.14,
            "approvedGFootContactHalfDepthBU": FOOT_CONTACT_HALF_DEPTH_BU,
            "handBoneTargetHeightAboveKeyboardBU": 0.12,
            "wristRearwardHandLengthFactor": 1.05,
            "frameElbowBendHintOffsetsBU": [list(row) for row in HAND_FRAME_OFFSETS],
            "contactToleranceBU": CONTACT_TOLERANCE_BU,
            "gazeMinimumDot": GAZE_MIN_DOT,
            "gazeScreenIncidenceMaxDegrees": GAZE_SCREEN_INCIDENCE_MAX_DEGREES,
            "poseScaleTolerance": UNIT_SCALE_TOLERANCE,
            "fixtureTargets": station["fixedSocketsWorldBU"],
            "fixtureRegions": station["socketRegionsWorldBU"],
        },
        "frames": [
            {
                "frameIndex": row["frameIndex"],
                "actorSocketsWorldBU": row["actorSocketsWorldBU"],
                "poseBoneTransformSha256": row["poseBoneTransformSha256"],
            }
            for row in frame_evidence
        ],
    }
    pose_profile_sha256 = stable_hash(pose_profile_payload)
    pair_contract = [
        {"id": "pelvis-seat", "actorSocket": "pelvis-seat", "stationSocket": "seat-surface", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
        {"id": "back-contact", "actorSocket": "back-contact", "stationSocket": "backrest-contact", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
        {"id": "sole.L", "actorSocket": "sole.L", "stationSocket": "floor.L", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
        {"id": "sole.R", "actorSocket": "sole.R", "stationSocket": "floor.R", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
        {"id": "palm.L", "actorSocket": "palm.L", "stationSocket": "keyboard.L", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
        {"id": "palm.R", "actorSocket": "palm.R", "stationSocket": "keyboard.R", "metric": "position-residual", "toleranceBU": CONTACT_TOLERANCE_BU},
    ]
    manifest = {
        "schemaVersion": "2.0.0",
        "recordType": "personal-pc-desk-semantic-character-package",
        "packageRevision": PACKAGE_REVISION,
        "status": STATUS,
        "runtimeAccepted": False,
        "visualKey": VISUAL_KEY,
        "stableAssetId": STABLE_ASSET_ID,
        "orientation": ORIENTATION,
        "orientationIntent": {
            "chairAdjacentBoundary": "rear-y",
            "deskToChairWorldDirection": [0, -1],
            "chairToWorkSurfaceWorldDirection": [0, 1],
        },
        "logicalFootprint": [2, 2],
        "projection": {
            "tileBasis1x": list(r02.base.TILE_BASIS_1X),
            "sourceBasis1x": [list(value) for value in r02.base.SOURCE_BASIS_1X],
            "runtimeBasis1x": [list(value) for value in r02.base.RUNTIME_BASIS_1X],
            "canvas1x": list(CANVAS_1X),
            "canvas2x": list(CANVAS_2X),
        },
        "origin1x": r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0))),
        "hitPolygon1x": [
            [r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[0], r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[1] - 16],
            [r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[0] + 64, r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[1] + 16],
            [r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[0], r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[1] + 48],
            [r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[0] - 64, r02.base.project_1x(scene, Vector((1.5, 1.5, 0.0)))[1] + 16],
        ],
        "depthAnchor1x": r02.base.project_1x(scene, root.matrix_world @ Vector((1.73, 1.92, 0.0))),
        "depthAnchorRole": "historical-furniture-selection-sort-only; semantic actor depth is separate",
        "shadow": {
            "enabled": True,
            "centerPixels1x": [128, 160],
            "radiusPixels1x": [54, 7],
            "softRadiusPixels1x": 3,
            "alpha": 0.19,
            "color": "#0B1722",
            "ringCount": 8,
            "bakedIntoLayers": False,
        },
        "workstationAuthority": workstation_authority,
        "workstationAttachmentProfile": {
            "payload": workstation_profile_payload,
            "sha256": workstation_authority["attachmentProfileSha256"],
        },
        "poseProfile": {"payload": pose_profile_payload, "sha256": pose_profile_sha256},
        "actorAttachment": {
            "poseProfileId": POSE_PROFILE_ID,
            "poseProfileRevision": POSE_PROFILE_REVISION,
            "poseProfileSha256": pose_profile_sha256,
            "facing": {"derivedDirection": "back", "worldVector": [0, 1], "rootYawDegrees": 180},
            "bindingMode": "paired-semantic-sockets",
            "characterAuthority": CHARACTER_AUTHORITY,
            "workstationAuthority": workstation_authority,
            "stationSockets1x": station_sockets_1x,
            "stationSocketRegionsWorldBU": station["socketRegionsWorldBU"],
            "pairedSockets": pair_contract,
            "gazeBinding": {
                "stationTargetSocket": "monitor-target",
                "stationScreenNormalSocket": "monitor-screen-normal",
                "actorOriginSocket": "gaze-origin",
                "actorForwardSocket": "gaze-forward",
                "maxAngleDegrees": 5.75,
                "maxScreenIncidenceDegrees": GAZE_SCREEN_INCIDENCE_MAX_DEGREES,
            },
            "rootBinding": {"actorSocket": "root", "mode": "world-transform-authority", "positionResidual": False},
            "depthBinding": {"actorSocket": "actor-depth", "stationSocket": "composition-depth", "metric": "sort-projection", "positionResidual": False},
        },
        "semanticComposition": {
            "layerOrder": ["static", "actor", "chair-in"],
            "sharedCanvas": True,
            "alphaBottomPlacement": "forbidden",
            "magicScreenOffset": "forbidden",
            "chairFragments": {
                "staticBehindActorRoles": sorted(STATIC_CHAIR_ROLES),
                "chairInFrontOfActor": "all remaining chair roles",
            },
        },
        "layers": [
            {
                "layer": layer,
                "representations": [
                    representation(layer, resolution, outputs[resolution])
                    for resolution in ("1x", "2x")
                ],
            }
            for layer, outputs in (("static", static_outputs), ("chair-in", chair_outputs))
        ],
        "actorWorkClip": {
            "state": "work",
            "poseProfileId": POSE_PROFILE_ID,
            "poseProfileRevision": POSE_PROFILE_REVISION,
            "poseProfileSha256": pose_profile_sha256,
            "characterAuthority": CHARACTER_AUTHORITY,
            "frameRate": FRAME_RATE,
            "repeat": -1,
            "frames": frame_rows,
        },
        "semanticSocketsWorldBU": {
            "station": frame_evidence[0]["stationSocketsWorldBU"],
            "actorFrames": [
                {"frameIndex": row["frameIndex"], "actor": row["actorSocketsWorldBU"]}
                for row in frame_evidence
            ],
        },
        "source": {
            "deskStableAssetId": "furniture/research-seat",
            "deskPackageRevision": "bridge-bay-r02p01",
            "deskBlend": str(r02.base.APPROVED_RESEARCH_SOURCE),
            "deskBlendSha256": sha256(r02.base.APPROVED_RESEARCH_SOURCE),
            "characterBlend": str(G_BLEND),
            "characterBlendSha256": sha256(G_BLEND),
            "candidateBlend": str(BLEND_PATH),
            "candidateBlendSha256": sha256(BLEND_PATH),
        },
        "review": {
            "gate": "user-work-pose-visual-review-required",
            "actual1xComposite": {
                "publicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r03/{review_outputs['composite'].name}",
                "sha256": sha256(review_outputs["composite"]),
            },
            "actual1xAnchorOverlay": {
                "publicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r03/{review_outputs['overlay'].name}",
                "sha256": sha256(review_outputs["overlay"]),
            },
        },
    }
    checks = {
        "statusRemainsReviewCandidate": manifest["status"] == STATUS and manifest["runtimeAccepted"] is False,
        "exactApprovedGBlend": sha256(G_BLEND) == G_BLEND_SHA256,
        "approvedGMeshUnchanged": initial_mesh["sha256"] == final_mesh["sha256"] == G_MESH_SHA256,
        "approvedGRigRestUnchanged": initial_rig["rest_sha256"] == final_rig["rest_sha256"] == G_RIG_REST_SHA256,
        "derivedFacingBackPlusY": manifest["actorAttachment"]["facing"] == {"derivedDirection": "back", "worldVector": [0, 1], "rootYawDegrees": 180},
        "pelvisSeatSemanticBindingNoMagicOffset": "offset1x" not in manifest["actorAttachment"] and "displayOrigin1x" not in manifest["actorAttachment"],
        "eightFrameWorkClip": len(frame_rows) == FRAME_COUNT,
        "allFrameContactsWithinTolerance": all(max(row["contactResidualsBU"].values()) <= CONTACT_TOLERANCE_BU for row in frame_evidence),
        "allFrameContactPointsWithinFixtureRegions": all(all(row["contactRegions"].values()) for row in frame_evidence),
        "allFrameGazeAtMonitor": all(
            row["gaze"]["dot"] >= GAZE_MIN_DOT
            and row["gaze"]["screenNormalDot"] <= -math.cos(math.radians(GAZE_SCREEN_INCIDENCE_MAX_DEGREES))
            and row["gaze"]["rayHitsEvaluatedMonitorRegion"]
            for row in frame_evidence
        ),
        "allFramePoseScalesUnit": all(row["allPoseBoneScalesUnit"] for row in frame_evidence),
        "allFrameSemanticJointsConnected": all(row["semanticJointContinuity"]["pass"] for row in frame_evidence),
        "allFrameRasterConnectedAtActual1x": all(
            row["rasterContinuityActual1x"]["componentCount8"] == 1
            and row["rasterContinuityActual1x"]["largestComponentFraction8"] == 1.0
            and row["rasterContinuityActual1x"]["eroded1pxLargestComponentFraction8"] >= 0.65
            for row in frame_evidence
        ),
        "allFrameNonAllowedCollisionZero": all(row["nonAllowedCollision"]["objectPairCount"] == 0 for row in frame_evidence),
        "stationSocketsFixtureFixedAcrossFrames": all(
            row["stationSocketsWorldBU"] == station["fixedSocketsWorldBU"] for row in frame_evidence
        ),
        "rootAndActorDepthStableAcrossFrames": len({
            stable_hash({
                "root": row["actorSocketsWorldBU"]["root"],
                "actor-depth": row["actorSocketsWorldBU"]["actor-depth"],
            })
            for row in frame_evidence
        }) == 1,
        "poseProfileHashCoversSolverAndFrames": (
            manifest["poseProfile"]["sha256"] == stable_hash(manifest["poseProfile"]["payload"])
            and manifest["actorAttachment"]["poseProfileSha256"] == manifest["actorWorkClip"]["poseProfileSha256"]
        ),
        "workstationProfileHashCoversFixedSocketsAndRegions": (
            manifest["workstationAttachmentProfile"]["sha256"]
            == stable_hash(manifest["workstationAttachmentProfile"]["payload"])
        ),
        "workFramesAreNotAllByteIdentical": len({sha256(outputs["1x"]) for outputs in actor_outputs}) > 1,
        "semanticLayerOrder": manifest["semanticComposition"]["layerOrder"] == ["static", "actor", "chair-in"],
        "allRuntimePngDimensionsExact": all(
            r02.base.alpha_summary(path)["dimensions"] == list(CANVAS_1X if resolution == "1x" else CANVAS_2X)
            for outputs in [static_outputs, chair_outputs, *actor_outputs]
            for resolution, path in (("1x", outputs["1x"]), ("2x", outputs["2x"]))
        ),
        "allRuntimePngTransparentRgbZero": all(
            r02.base.alpha_summary(path)["transparentRgbZero"]
            for outputs in [static_outputs, chair_outputs, *actor_outputs]
            for path in (outputs["1x"], outputs["2x"])
        ),
        "actual1xReviewExists": all(path.exists() for path in review_outputs.values()),
    }
    technical_ok = all(checks.values())
    validation = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": "technical-pass-awaiting-user-work-pose-visual-review" if technical_ok else "technical-fail",
        "runtimeAccepted": False,
        "blenderVersion": bpy.app.version_string,
        "checks": checks,
        "summary": {"passed": sum(checks.values()), "failed": len(checks) - sum(checks.values()), "total": len(checks)},
        "tolerances": {
            "contactBU": CONTACT_TOLERANCE_BU,
            "gazeMinimumDot": GAZE_MIN_DOT,
            "gazeScreenIncidenceMaxDegrees": GAZE_SCREEN_INCIDENCE_MAX_DEGREES,
            "unitPoseScale": UNIT_SCALE_TOLERANCE,
        },
        "stationEvaluatedGeometry": station["evaluatedBounds"],
        "frames": frame_evidence,
        "authority": {
            "sourceBlendSha256": sha256(G_BLEND),
            "meshInitial": initial_mesh,
            "meshFinal": final_mesh,
            "rigInitial": initial_rig,
            "rigFinal": final_rig,
        },
        "source": {
            "builder": str(SCRIPT_PATH),
            "builderSha256": sha256(SCRIPT_PATH),
            "manifest": str(MANIFEST_PATH),
            "candidateBlend": str(BLEND_PATH),
            "candidateBlendSha256": sha256(BLEND_PATH),
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    manifest["technicalAcceptance"] = {
        "status": "pass" if technical_ok else "fail",
        "validationPublicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r03/{VALIDATION_PATH.name}",
        "validationSha256": sha256(VALIDATION_PATH),
        "runtimePromotionGate": "status-runtime-ready-and-runtimeAccepted-true-required",
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "review": {key: str(value) for key, value in review_outputs.items()},
        "failedChecks": [name for name, passed in checks.items() if not passed],
        "frameCollisionPairs": [row["nonAllowedCollision"] for row in frame_evidence],
        "frameGaze": [row["gaze"] for row in frame_evidence],
    }, indent=2))
    if not technical_ok:
        raise RuntimeError(f"R03 technical validation failed: {[name for name, passed in checks.items() if not passed]}")


if __name__ == "__main__":
    main()
