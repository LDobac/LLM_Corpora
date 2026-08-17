from __future__ import annotations

import hashlib
import importlib.util
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R03_PATH = REPO_ROOT / "tools/personal-pc-desk/build_personal_pc_desk_r03.py"
PROFILE_PATH = HERE / "character_appearance_profiles_r01.py"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
SOURCE_ROOT = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r01/sources"
MASTER_ROOT = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r01/renders/master-4x"
MANIFEST_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.technical-validation.json"
PACKAGE_REVISION = "character-appearance-pool-r01"
STATUS = "candidate-awaiting-user-sit-work-appearance-review"
CORE_VERTEX_COUNT = 5742


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


r03 = load_module("character_pool_personal_pc_r03", R03_PATH)
profiles_module = load_module("character_appearance_profiles_r01", PROFILE_PATH)
PROFILES = profiles_module.PROFILES
BASE_STRUCTURE = profiles_module.BASE_STRUCTURE
CLIP_CONTRACT = profiles_module.CLIP_CONTRACT


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def stable_hash(value: Any) -> str:
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest().upper()


def rounded_vector(value: Vector) -> list[float]:
    return [round(float(axis), 6) for axis in value]


def srgb_channel(value: int) -> float:
    channel = value / 255.0
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def rgba(hex_color: str) -> tuple[float, float, float, float]:
    value = hex_color.lstrip("#")
    if len(value) != 6:
        raise ValueError(hex_color)
    return tuple(srgb_channel(int(value[index:index + 2], 16)) for index in (0, 2, 4)) + (1.0,)


def solid_material(name: str, hex_color: str, roughness: float = 0.72, metallic: float = 0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = rgba(hex_color)
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = rgba(hex_color)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    material.node_tree.links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    return material


def plaid_material(name: str, base_hex: str, accent_hex: str):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Roughness"].default_value = 0.78
    texcoord = nodes.new("ShaderNodeTexCoord")
    separate = nodes.new("ShaderNodeSeparateXYZ")
    links.new(texcoord.outputs["Generated"], separate.inputs["Vector"])
    waves = []
    for axis, scale in (("X", 7.0), ("Z", 8.5)):
        wave = nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = axis
        wave.inputs["Scale"].default_value = scale
        wave.inputs["Distortion"].default_value = 0.0
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[0].position = 0.39
        ramp.color_ramp.elements[1].position = 0.50
        links.new(texcoord.outputs["Generated"], wave.inputs["Vector"])
        links.new(wave.outputs["Color"], ramp.inputs["Fac"])
        waves.append(ramp)
    maximum = nodes.new("ShaderNodeMath")
    maximum.operation = "MAXIMUM"
    links.new(waves[0].outputs["Color"], maximum.inputs[0])
    links.new(waves[1].outputs["Color"], maximum.inputs[1])
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MIX"
    mix.inputs[1].default_value = rgba(base_hex)
    mix.inputs[2].default_value = rgba(accent_hex)
    links.new(maximum.outputs[0], mix.inputs[0])
    links.new(mix.outputs["Color"], shader.inputs["Base Color"])
    links.new(shader.outputs["BSDF"], output.inputs["Surface"])
    material.diffuse_color = rgba(base_hex)
    return material


def add_ico(name: str, location: Vector, scale: tuple[float, float, float], material, bone: str):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    group = obj.vertex_groups.new(name=bone)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    obj["validation_group"] = "character"
    return obj


def add_cube(
    name: str,
    location: Vector,
    scale: tuple[float, float, float],
    material,
    bone: str,
    bevel: float = 0.0,
):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        modifier = obj.modifiers.new("SoftEdge", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.data.materials.append(material)
    group = obj.vertex_groups.new(name=bone)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    obj["validation_group"] = "character"
    return obj


def add_torus(name: str, location: Vector, major: float, minor: float, material, bone: str):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        major_segments=12,
        minor_segments=6,
        location=location,
        rotation=(math.pi / 2.0, 0.0, 0.0),
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    group = obj.vertex_groups.new(name=bone)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    obj["validation_group"] = "character"
    return obj


def add_cone(name: str, location: Vector, radius: float, depth: float, material, bone: str):
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=radius, radius2=0.0, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    group = obj.vertex_groups.new(name=bone)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    obj["validation_group"] = "character"
    return obj


def core_signature(mesh: bpy.types.Object, core_vertex_count: int) -> str:
    rows = []
    group_names = {group.index: group.name for group in mesh.vertex_groups}
    for vertex in list(mesh.data.vertices)[:core_vertex_count]:
        rows.append({
            "co": [round(float(axis), 8) for axis in vertex.co],
            "groups": sorted(
                (group_names[item.group], round(float(item.weight), 8))
                for item in vertex.groups
                if item.group in group_names
            ),
        })
    return stable_hash(rows)


def core_memberships(mesh: bpy.types.Object, core_vertex_count: int) -> dict[str, set[int]]:
    groups = r03.vertex_group_indices(mesh)
    return {name: {index for index in indices if index < core_vertex_count} for name, indices in groups.items()}


def join_accessories(mesh: bpy.types.Object, rig: bpy.types.Object, accessories: list[bpy.types.Object]) -> None:
    if not accessories:
        return
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    for obj in accessories:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.join()
    for modifier in mesh.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    bpy.context.view_layer.update()


def add_hair(mesh, memberships, style: str, material) -> list[bpy.types.Object]:
    bounds = r03.group_bounds(mesh, memberships, "head")
    center = bounds["center"]
    width = bounds["max"].x - bounds["min"].x
    height = bounds["max"].z - bounds["min"].z
    front_y = bounds["min"].y
    back_y = bounds["max"].y
    top_z = bounds["max"].z
    side = width * 0.43
    objects: list[bpy.types.Object] = []

    def tuft(index: int, x: float, y: float, z: float, sx: float, sy: float, sz: float):
        objects.append(add_ico(f"Hair_{style}_{index:02d}", Vector((x, y, z)), (sx, sy, sz), material, "head"))

    if style == "buzz":
        return objects
    if style == "shaggy":
        points = [
            (-0.75, -0.20, 0.90), (-0.35, -0.38, 1.02), (0.0, -0.42, 1.08),
            (0.38, -0.34, 1.03), (0.76, -0.15, 0.90), (-0.82, 0.25, 0.67),
            (0.82, 0.24, 0.68), (-0.58, 0.48, 0.88), (0.0, 0.55, 0.98), (0.58, 0.48, 0.88),
        ]
        for index, (px, py, pz) in enumerate(points):
            tuft(index, center.x + side * px, center.y + (back_y - front_y) * 0.45 * py, center.z + height * 0.52 * pz, width * 0.19, width * 0.16, height * 0.15)
    elif style == "bob":
        for index, (x, y) in enumerate(((-0.80, 0.05), (0.80, 0.05), (-0.72, 0.45), (0.72, 0.45), (0.0, 0.70))):
            tuft(index, center.x + side * x, center.y + (back_y - front_y) * y * 0.46, center.z - height * 0.05, width * 0.18, width * 0.16, height * 0.28)
    elif style == "low-ponytail":
        tuft(0, center.x, back_y + width * 0.10, center.z + height * 0.20, width * 0.22, width * 0.20, height * 0.22)
        tuft(1, center.x, back_y + width * 0.18, center.z - height * 0.18, width * 0.17, width * 0.16, height * 0.30)
    elif style in {"short-wavy", "medium-wavy", "curly"}:
        count = 11 if style == "curly" else (8 if style == "medium-wavy" else 6)
        for index in range(count):
            angle = math.pi * (index + 0.5) / count
            x = math.cos(angle) * side * 0.88
            z = center.z + height * (0.30 + 0.35 * math.sin(angle))
            y = center.y - width * 0.08 + width * 0.09 * math.cos(index * 1.7)
            size = width * (0.15 if style == "curly" else 0.18)
            tuft(index, center.x + x, y, z, size, size * 0.88, height * (0.13 if style == "curly" else 0.17))
        if style == "medium-wavy":
            tuft(count, center.x - side * 0.82, center.y, center.z - height * 0.05, width * 0.17, width * 0.14, height * 0.25)
            tuft(count + 1, center.x + side * 0.82, center.y, center.z - height * 0.05, width * 0.17, width * 0.14, height * 0.25)
    elif style in {"side-part", "center-part", "undercut"}:
        offset = width * (0.12 if style == "side-part" else 0.05)
        tuft(0, center.x - offset, center.y - width * 0.04, top_z - height * 0.03, width * 0.36, width * 0.28, height * 0.16)
        if style != "undercut":
            tuft(1, center.x + width * 0.20, center.y - width * 0.03, top_z - height * 0.05, width * 0.26, width * 0.24, height * 0.14)
    elif style == "textured":
        for index, x in enumerate((-0.28, -0.08, 0.12, 0.32)):
            objects.append(add_cone(
                f"Hair_{style}_{index:02d}",
                Vector((center.x + width * x, center.y - width * 0.03, top_z + height * (0.05 + 0.03 * (index % 2)))),
                width * 0.09, height * 0.22, material, "head",
            ))
    return objects


def add_face_accessories(mesh, memberships, profile, hair_material, metal_material) -> list[bpy.types.Object]:
    bounds = r03.group_bounds(mesh, memberships, "head")
    center = bounds["center"]
    width = bounds["max"].x - bounds["min"].x
    height = bounds["max"].z - bounds["min"].z
    front_y = bounds["min"].y
    objects: list[bpy.types.Object] = []
    if profile["facialHair"] == "bushy-beard":
        for index, (x, z, sx, sz) in enumerate((
            (-0.23, -0.18, 0.20, 0.20), (0.0, -0.25, 0.24, 0.25), (0.23, -0.18, 0.20, 0.20),
            (-0.14, 0.02, 0.15, 0.10), (0.14, 0.02, 0.15, 0.10),
        )):
            objects.append(add_ico(
                f"Beard_{index:02d}",
                Vector((center.x + width * x, front_y - width * 0.035, center.z + height * z)),
                (width * sx, width * 0.12, height * sz), hair_material, "head",
            ))
    if profile["eyewear"] != "none":
        major = width * (0.18 if profile["eyewear"] == "round" else 0.17)
        for index, x in enumerate((-width * 0.22, width * 0.22)):
            objects.append(add_torus(
                f"Glasses_{index}", Vector((center.x + x, front_y - width * 0.045, center.z + height * 0.10)),
                major, width * 0.018, metal_material, "head",
            ))
        objects.append(add_cube(
            "Glasses_Bridge", Vector((center.x, front_y - width * 0.045, center.z + height * 0.10)),
            (width * 0.075, width * 0.012, width * 0.018), metal_material, "head", width * 0.006,
        ))
    return objects


def add_clothing_accessories(mesh, memberships, profile, accent_material, top_material) -> list[bpy.types.Object]:
    spine = r03.group_bounds(mesh, memberships, "spine")
    center = spine["center"]
    width = spine["max"].x - spine["min"].x
    height = spine["max"].z - spine["min"].z
    front_y = spine["min"].y
    style = profile["topStyle"]
    objects: list[bpy.types.Object] = []
    if style in {"cardigan", "cropped-jacket", "overshirt", "field-overshirt", "hoodie-blazer", "work-shirt", "flannel"}:
        panel_height = height * (0.46 if style == "cropped-jacket" else 0.72)
        objects.append(add_cube(
            f"{style}_undershirt_panel",
            Vector((center.x, front_y - 0.018, center.z + (height * 0.08 if style == "cropped-jacket" else 0.0))),
            (width * 0.20, 0.018, panel_height * 0.50), accent_material, "spine", min(width, height) * 0.025,
        ))
    if style == "sweater-vest":
        objects.append(add_cube(
            "sweater_vest_front", Vector((center.x, front_y - 0.020, center.z)),
            (width * 0.43, 0.020, height * 0.42), top_material, "spine", min(width, height) * 0.035,
        ))
    if style == "hoodie-blazer":
        objects.append(add_ico(
            "hood", Vector((center.x, spine["max"].y + width * 0.05, spine["max"].z - height * 0.08)),
            (width * 0.34, width * 0.18, height * 0.18), accent_material, "spine",
        ))
    if style == "turtleneck":
        objects.append(add_cube(
            "turtleneck", Vector((center.x, center.y, spine["max"].z + height * 0.02)),
            (width * 0.25, width * 0.20, height * 0.10), top_material, "spine", min(width, height) * 0.04,
        ))
    return objects


def build_appearance(mesh: bpy.types.Object, rig: bpy.types.Object, profile: dict[str, Any]) -> dict[str, Any]:
    if len(mesh.data.vertices) != CORE_VERTEX_COUNT:
        raise RuntimeError(f"Unexpected G core vertex count: {len(mesh.data.vertices)}")
    memberships = core_memberships(mesh, CORE_VERTEX_COUNT)
    before_core_hash = core_signature(mesh, CORE_VERTEX_COUNT)
    colors = profile["colors"]
    prefix = profile["id"]
    skin = solid_material(f"{prefix}__skin", colors["skin"])
    hair = solid_material(f"{prefix}__hair", colors["hair"], roughness=0.82)
    top = (
        plaid_material(f"{prefix}__top_plaid", colors["top"], colors["topAccent"])
        if profile["topPattern"] == "plaid"
        else solid_material(f"{prefix}__top", colors["top"])
    )
    accent = solid_material(f"{prefix}__accent", colors["undershirt"])
    trouser = solid_material(f"{prefix}__trouser", colors["trouser"], roughness=0.80)
    shoe = solid_material(f"{prefix}__shoe", colors["shoe"], roughness=0.76)
    metal = solid_material(f"{prefix}__metal", colors["metal"], roughness=0.38, metallic=0.15)
    replacements = [skin, hair, top, trouser, shoe]
    if len(mesh.material_slots) != 5:
        raise RuntimeError(f"Unexpected G material slot count: {len(mesh.material_slots)}")
    for index, material in enumerate(replacements):
        mesh.material_slots[index].material = material

    accessories = []
    accessories.extend(add_hair(mesh, memberships, profile["hairStyle"], hair))
    accessories.extend(add_face_accessories(mesh, memberships, profile, hair, metal))
    accessories.extend(add_clothing_accessories(mesh, memberships, profile, accent, top))
    join_accessories(mesh, rig, accessories)
    mesh.name = f"{profile['id']}__Mesh"
    rig.name = f"{profile['id']}__Rig"
    mesh["appearance_profile_id"] = profile["id"]
    mesh["base_structure_mesh_sha256"] = BASE_STRUCTURE["meshSha256"]
    mesh["core_vertex_count"] = CORE_VERTEX_COUNT
    mesh["core_vertex_mask_sha256"] = before_core_hash
    mesh["actor_only"] = True
    rig["appearance_profile_id"] = profile["id"]
    after_core_hash = core_signature(mesh, CORE_VERTEX_COUNT)
    if after_core_hash != before_core_hash:
        raise RuntimeError(f"Core vertex mask drifted for {profile['id']}")
    bpy.context.view_layer.update()
    return {
        "coreVertexCount": CORE_VERTEX_COUNT,
        "coreVertexMaskSha256": before_core_hash,
        "coreVertexMaskPreserved": True,
        "appearanceMeshSha256": r03.p1_builder.mesh_signature(mesh)["sha256"],
        "materialProfileSha256": stable_hash({
            "paletteId": profile["paletteId"], "colors": colors,
            "hairStyle": profile["hairStyle"], "facialHair": profile["facialHair"],
            "eyewear": profile["eyewear"], "topStyle": profile["topStyle"],
            "topPattern": profile["topPattern"],
        }),
        "accessoryObjectCountBeforeJoin": len(accessories),
    }


def representation(profile_id: str, frame_index: int, resolution: str, path: Path) -> dict[str, Any]:
    dimensions = list(r03.CANVAS_1X if resolution == "1x" else r03.CANVAS_2X)
    return {
        "resolution": resolution,
        "pixelScale": 1 if resolution == "1x" else 2,
        "textureKey": (
            f"llm.visual::character/appearance-pool::{PACKAGE_REVISION}::{profile_id}::"
            f"sit-work::back::{frame_index:02d}::{resolution}"
        ),
        "publicUrl": f"/assets/runtime/character/appearance-pool/r01/{path.name}",
        "sha256": sha256(path),
        "dimensions": dimensions,
    }


def selected_frame_checks(evidence: dict[str, Any]) -> dict[str, bool]:
    return {
        "contacts": max(abs(value) for value in evidence["contactResidualsBU"].values()) <= r03.CONTACT_TOLERANCE_BU,
        "regions": all(evidence["contactRegions"].values()),
        "gaze": (
            evidence["gaze"]["dot"] >= r03.GAZE_MIN_DOT
            and evidence["gaze"]["screenNormalDot"]
            <= -math.cos(math.radians(r03.GAZE_SCREEN_INCIDENCE_MAX_DEGREES))
            and evidence["gaze"]["rayHitsEvaluatedMonitorRegion"]
        ),
        "scale": evidence["allPoseBoneScalesUnit"],
        "joints": evidence["semanticJointContinuity"]["pass"],
        "collision": evidence["nonAllowedCollision"]["objectPairCount"] == 0,
        "alpha": (
            evidence["rasterContinuityActual1x"]["componentCount8"] == 1
            and evidence["rasterContinuityActual1x"]["largestComponentFraction8"] == 1.0
            and evidence["rasterContinuityActual1x"]["eroded1pxLargestComponentFraction8"] >= 0.65
        ),
    }


def build_profile(profile: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    scene, _root, mesh, rig = r03.configure_scene()
    scene["appearance_pool_revision"] = PACKAGE_REVISION
    scene["appearance_profile_id"] = profile["id"]
    scene["clip_semantic_name"] = "sit-work"
    scene["actor_only_output"] = True
    scene["furniture_mutation_allowed"] = False
    initial_mesh = r03.p1_builder.mesh_signature(mesh)
    initial_rig = r03.p1_builder.rig_signature(rig)
    if initial_mesh["sha256"] != BASE_STRUCTURE["meshSha256"]:
        raise RuntimeError(f"Base mesh authority mismatch for {profile['id']}")
    if initial_rig["rest_sha256"] != BASE_STRUCTURE["rigRestSha256"]:
        raise RuntimeError(f"Base rig authority mismatch for {profile['id']}")

    appearance = build_appearance(mesh, rig, profile)
    source_path = SOURCE_ROOT / f"{profile['id']}_sit-work-r01.blend"
    r03.clear_pose(rig)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(source_path), copy=True)
    source_sha = sha256(source_path)
    rig_after_appearance = r03.p1_builder.rig_signature(rig)
    if rig_after_appearance["rest_sha256"] != BASE_STRUCTURE["rigRestSha256"]:
        raise RuntimeError(f"Rig rest drifted while building {profile['id']}")

    memberships = core_memberships(mesh, CORE_VERTEX_COUNT)
    station = r03.station_geometry()
    profile_master = MASTER_ROOT / profile["id"]
    profile_master.mkdir(parents=True, exist_ok=True)
    r03.PUBLIC_ROOT = PUBLIC_ROOT
    r03.MASTER_ROOT = profile_master
    frame_rows: list[dict[str, Any]] = []
    frame_evidence: list[dict[str, Any]] = []
    outputs: list[dict[str, Path]] = []
    for frame_index in range(CLIP_CONTRACT["frameCount"]):
        scene.frame_set(frame_index + 1)
        evidence = r03.apply_work_pose(mesh, rig, memberships, station, frame_index)
        stem = f"{profile['id']}_sit-work-back_{frame_index:02d}"
        frame_output = r03.render_pair(scene, "actor", mesh, stem)
        evidence["rasterContinuityActual1x"] = r03.actor_alpha_continuity(frame_output["1x"])
        actor_world = evidence["actorSocketsWorldBU"]
        gaze_origin = Vector(actor_world["gaze-origin"]["position"])
        actor_sockets_1x = r03.sockets_1x(scene, actor_world, gaze_origin)
        frame_rows.append({
            "frameIndex": frame_index,
            "actorSockets1x": actor_sockets_1x,
            "representations": [
                representation(profile["id"], frame_index, "1x", frame_output["1x"]),
                representation(profile["id"], frame_index, "2x", frame_output["2x"]),
            ],
        })
        frame_evidence.append(evidence)
        outputs.append(frame_output)

    all_checks = [selected_frame_checks(row) for row in frame_evidence]
    png_paths = [path for output in outputs for path in (output["1x"], output["2x"])]
    profile_checks = {
        "baseStructureExact": initial_mesh["sha256"] == BASE_STRUCTURE["meshSha256"],
        "rigRestExact": rig_after_appearance["rest_sha256"] == BASE_STRUCTURE["rigRestSha256"],
        "coreVertexMaskPreserved": appearance["coreVertexMaskPreserved"],
        "eightFrames": len(frame_rows) == 8,
        "framesAnimate": len({sha256(output["1x"]) for output in outputs}) > 1,
        "allContacts": all(row["contacts"] for row in all_checks),
        "allRegions": all(row["regions"] for row in all_checks),
        "allGaze": all(row["gaze"] for row in all_checks),
        "allScale": all(row["scale"] for row in all_checks),
        "allJoints": all(row["joints"] for row in all_checks),
        "allCollision": all(row["collision"] for row in all_checks),
        "allAlpha": all(row["alpha"] for row in all_checks),
        "allPngDimensions": all(
            r03.r02.base.alpha_summary(path)["dimensions"]
            == list(r03.CANVAS_1X if path.name.endswith("_1x.png") else r03.CANVAS_2X)
            for path in png_paths
        ),
        "allTransparentRgbZero": all(r03.r02.base.alpha_summary(path)["transparentRgbZero"] for path in png_paths),
    }
    profile_manifest = {
        **profile,
        **appearance,
        "rigRestSha256": rig_after_appearance["rest_sha256"],
        "sourceBlend": str(source_path),
        "sourceBlendSha256": source_sha,
        "direction": "back",
        "rootYawDegrees": 180,
        "frames": frame_rows,
    }
    profile_validation = {
        "id": profile["id"],
        "displayName": profile["displayName"],
        "checks": profile_checks,
        "frames": frame_evidence,
        "source": {
            "blend": str(source_path), "blendSha256": source_sha,
            "appearanceMeshSha256": appearance["appearanceMeshSha256"],
            "materialProfileSha256": appearance["materialProfileSha256"],
        },
    }
    failed = [name for name, passed in profile_checks.items() if not passed]
    if failed:
        raise RuntimeError(f"Profile {profile['id']} failed: {failed}")
    return profile_manifest, profile_validation


def main() -> None:
    for path in (PUBLIC_ROOT, SOURCE_ROOT, MASTER_ROOT):
        path.mkdir(parents=True, exist_ok=True)
    if sha256(r03.G_BLEND) != BASE_STRUCTURE["sourceBlendSha256"]:
        raise RuntimeError("G source blend hash drifted")

    manifest_profiles: list[dict[str, Any]] = []
    validation_profiles: list[dict[str, Any]] = []
    for index, profile in enumerate(PROFILES, start=1):
        print(f"BUILD_PROFILE {index}/{len(PROFILES)} {profile['id']}", flush=True)
        manifest_profile, validation_profile = build_profile(profile)
        manifest_profiles.append(manifest_profile)
        validation_profiles.append(validation_profile)

    researcher_profiles = [row for row in manifest_profiles if row["role"] == "researcher-appearance"]
    batch_checks = {
        "actorOnlyNoFurnitureLayers": CLIP_CONTRACT["actorOnly"] and not CLIP_CONTRACT["furnitureMutationAllowed"],
        "elevenProfiles": len(manifest_profiles) == 11,
        "tenResearchers": len(researcher_profiles) == 10,
        "researcherGenderThreeFemaleSevenMale": (
            sum(row["gender"] == "female" for row in researcher_profiles) == 3
            and sum(row["gender"] == "male" for row in researcher_profiles) == 7
        ),
        "uniqueIds": len({row["id"] for row in manifest_profiles}) == 11,
        "uniqueNames": len({row["displayName"] for row in manifest_profiles}) == 11,
        "uniqueAppearanceMeshes": len({row["appearanceMeshSha256"] for row in manifest_profiles}) == 11,
        "uniqueMaterialProfiles": len({row["materialProfileSha256"] for row in manifest_profiles}) == 11,
        "allProfilesTechnicalPass": all(all(row["checks"].values()) for row in validation_profiles),
    }
    technical_ok = all(batch_checks.values())
    validation = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": "technical-pass-awaiting-user-sit-work-appearance-review" if technical_ok else "technical-fail",
        "runtimeAccepted": False,
        "blenderVersion": bpy.app.version_string,
        "checks": batch_checks,
        "summary": {
            "passed": sum(batch_checks.values()),
            "failed": len(batch_checks) - sum(batch_checks.values()),
            "total": len(batch_checks),
        },
        "tolerances": {
            "contactBU": r03.CONTACT_TOLERANCE_BU,
            "gazeMinimumDot": r03.GAZE_MIN_DOT,
            "gazeScreenIncidenceMaxDegrees": r03.GAZE_SCREEN_INCIDENCE_MAX_DEGREES,
            "erodedAlphaLargestMinimum": 0.65,
        },
        "profiles": validation_profiles,
        "source": {
            "builder": str(Path(__file__).resolve()),
            "builderSha256": sha256(Path(__file__).resolve()),
            "profileData": str(PROFILE_PATH),
            "profileDataSha256": sha256(PROFILE_PATH),
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    manifest = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": STATUS,
        "runtimeAccepted": False,
        "stableAssetId": "character/appearance-pool",
        "poolSemantics": {
            "fixedGameplayRoster": False,
            "namesAreAssetIdentityLabelsOnly": True,
            "genderHasGameplayEffect": False,
        },
        "baseStructure": BASE_STRUCTURE,
        "clipContract": CLIP_CONTRACT,
        "profiles": manifest_profiles,
        "technicalAcceptance": {
            "status": "pass" if technical_ok else "fail",
            "validationPublicUrl": f"/assets/runtime/character/appearance-pool/r01/{VALIDATION_PATH.name}",
            "validationSha256": sha256(VALIDATION_PATH),
            "runtimePromotionGate": "user-sit-work-appearance-review-required",
        },
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "profiles": len(manifest_profiles),
        "failedChecks": [name for name, passed in batch_checks.items() if not passed],
    }, indent=2, ensure_ascii=False))
    if not technical_ok:
        raise RuntimeError(f"Batch failed: {[name for name, passed in batch_checks.items() if not passed]}")


if __name__ == "__main__":
    main()
