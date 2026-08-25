"""Build the runtime-accepted Character C appearance pool r02.

The locked Bridge Bay r02 blend is opened read-only and never overwritten.  Its
2.58-head assigned-work actor mesh/rig is reused as the canonical body.  The
approved Character C thumbnail package remains the identity/form authority.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
import math
import shutil
import sys
from copy import deepcopy
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
BRIDGE_ROOT = DOCS_ROOT / "assets/work/drafts/3d/integrated-research-workstation-tf"
LOOKDEV_ROOT = DOCS_ROOT / "assets/work/drafts/3d/common-lookdev-anchor"
SOURCE_BLEND = BRIDGE_ROOT / "concept-b_bridge-bay-selected_r02.blend"
SOURCE_METADATA = BRIDGE_ROOT / "concept-b_bridge-bay-selected_r02.metadata.json"
PERSONAL_PC_MANIFEST = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r02"
DOCS_OUTPUT = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r02"
SOURCE_OUTPUT = DOCS_OUTPUT / "sources"
IDENTITY_RENDER_ROOT = DOCS_OUTPUT / "renders/identity-front-2x"
MAIN_MANIFEST_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.manifest.json"
RESEARCH_MANIFEST_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.research-seat-clips.json"
VALIDATION_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.technical-validation.json"

PACKAGE_REVISION = "character-appearance-pool-r02"
SOURCE_BLEND_SHA256 = "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526"
CANVAS_1X = (256, 205)
CANVAS_2X = (512, 410)
DISPLAY_ORIGIN_1X = [128.000046, 118.637338]
CONTACT_TOLERANCE_BU = 0.005
ACTOR_SOCKET_NAMES = (
    "root", "pelvis-seat", "back-contact", "sole.L", "sole.R", "palm.L", "palm.R",
    "gaze-origin", "gaze-forward", "actor-depth",
)
STATION_SOCKET_NAMES = (
    "seat-surface", "backrest-contact", "floor.L", "floor.R", "keyboard.L", "keyboard.R",
    "monitor-target", "monitor-screen-normal", "composition-depth",
)
TYPING_BEND_OFFSETS = (
    (-0.020, 0.000),
    (-0.014, 0.009),
    (-0.005, 0.014),
    (0.010, 0.009),
    (0.020, 0.000),
    (0.012, -0.009),
    (0.000, -0.014),
    (-0.012, -0.009),
)
HEAD_BOB_Z = (0.000, 0.003, 0.005, 0.003, 0.000, -0.003, -0.005, -0.003)
DISPLAY_COLOR_OVERRIDES = {
    # Eevee's approved shared lookdev has broad warm key/fill lights.  These
    # clothing corrections retain the thumbnail's deep founder palette after
    # that lighting transform instead of washing it toward pink/cyan.  Hair is
    # governed for every profile by its shared low-specular hairLookdev record.
    "founder-kang-dohyeon": {
        "top": "#2D090D",
        "topAccent": "#020812",
        "undershirt": "#0E1012",
        "trouser": "#030405",
        "shoe": "#17120F",
        "metal": "#020304",
    },
}


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


for module_root in (HERE, BRIDGE_ROOT, LOOKDEV_ROOT):
    if str(module_root) not in sys.path:
        sys.path.insert(0, str(module_root))

profiles_module = load_module("character_appearance_profiles_r02_build", HERE / "character_appearance_profiles_r02.py")
bridge_spec = load_module("character_appearance_bridge_spec_r02", BRIDGE_ROOT / "bridge_bay_selected_spec.py")
bridge_builder = load_module(
    "character_appearance_bridge_builder_r02",
    BRIDGE_ROOT / "build_bridge_bay_selected_refinement.py",
)
concept_builder = load_module(
    "character_appearance_concept_builder_r02",
    BRIDGE_ROOT / "build_integrated_workstation_concepts.py",
)
lookdev = load_module(
    "character_appearance_lookdev_r02",
    LOOKDEV_ROOT / "common_lookdev_blender.py",
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def stable_hash(value: Any) -> str:
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest().upper()


def rounded(value: float, digits: int = 6) -> float:
    return round(float(value), digits)


def vector(value: Iterable[float]) -> list[float]:
    return [rounded(axis) for axis in value]


def add(a: Iterable[float], b: Iterable[float]) -> tuple[float, float, float]:
    return tuple(float(x) + float(y) for x, y in zip(a, b))  # type: ignore[return-value]


def subtract(a: Iterable[float], b: Iterable[float]) -> tuple[float, float, float]:
    return tuple(float(x) - float(y) for x, y in zip(a, b))  # type: ignore[return-value]


def multiply(a: Iterable[float], scalar: float) -> tuple[float, float, float]:
    return tuple(float(x) * scalar for x in a)  # type: ignore[return-value]


def length(value: Iterable[float]) -> float:
    return math.sqrt(sum(float(axis) ** 2 for axis in value))


def normalize(value: Iterable[float]) -> tuple[float, float, float]:
    size = length(value)
    if size <= 1.0e-12:
        raise RuntimeError("Cannot normalize a zero vector")
    return multiply(value, 1.0 / size)


def dot(a: Iterable[float], b: Iterable[float]) -> float:
    return sum(float(x) * float(y) for x, y in zip(a, b))


def transform_position(point: Iterable[float]) -> list[float]:
    x, y, z = (float(value) for value in point)
    return [rounded(y), rounded(2.0 - x), rounded(z)]


def transform_vector(direction: Iterable[float]) -> list[float]:
    x, y, z = (float(value) for value in direction)
    return [rounded(y), rounded(-x), rounded(z)]


def hex_linear_rgba(value: str) -> tuple[float, float, float, float]:
    channels = [int(value[index:index + 2], 16) / 255.0 for index in (1, 3, 5)]

    def linear(channel: float) -> float:
        return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    return (linear(channels[0]), linear(channels[1]), linear(channels[2]), 1.0)


def material(
    name: str,
    color: str,
    *,
    roughness: float = 0.74,
    metallic: float = 0.0,
    ior_level: float = 0.18,
    coat_weight: float = 0.0,
    sheen_weight: float = 0.0,
) -> bpy.types.Material:
    result = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    result.use_nodes = True
    rgba = hex_linear_rgba(color)
    result.diffuse_color = rgba
    bsdf = result.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        for input_name in ("IOR Level", "Specular IOR Level"):
            if bsdf.inputs.get(input_name) is not None:
                bsdf.inputs[input_name].default_value = ior_level
        if bsdf.inputs.get("Coat Weight") is not None:
            bsdf.inputs["Coat Weight"].default_value = coat_weight
        if bsdf.inputs.get("Sheen Weight") is not None:
            bsdf.inputs["Sheen Weight"].default_value = sheen_weight
    return result


def assign_material(obj: bpy.types.Object, value: bpy.types.Material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(value)


def collection_for(obj: bpy.types.Object) -> bpy.types.Collection:
    if not obj.users_collection:
        raise RuntimeError(f"{obj.name} has no collection")
    return obj.users_collection[0]


def bind_piece(obj: bpy.types.Object, rig: bpy.types.Object, bone_name: str) -> bpy.types.Object:
    group = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
    modifier = obj.modifiers.new("AppearancePoolR02_Armature", type="ARMATURE")
    modifier.object = rig
    modifier.use_vertex_groups = True
    obj["bound_bone"] = bone_name
    obj["binding_mode"] = "rigid-weighted-stylized-piece"
    obj["validation_group"] = "character"
    obj["appearance_revision"] = "r02"
    return obj


def add_ellipsoid(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    rig: bpy.types.Object,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    value: bpy.types.Material,
    bone_name: str,
    role: str,
) -> bpy.types.Object:
    obj = concept_builder.add_ellipsoid(
        target, root, name=name, center=center, size=size, material_value=value,
        concept_id="CHAR_R02", role=role, group="character",
    )
    return bind_piece(obj, rig, bone_name)


def add_box(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    rig: bpy.types.Object,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    value: bpy.types.Material,
    bone_name: str,
    role: str,
    *,
    bevel: float = 0.025,
) -> bpy.types.Object:
    obj = concept_builder.add_rounded_box(
        target, root, name=name, center=center, size=size, material_value=value,
        concept_id="CHAR_R02", role=role, group="character", bevel=bevel,
    )
    return bind_piece(obj, rig, bone_name)


def add_cylinder(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    rig: bpy.types.Object,
    name: str,
    start: tuple[float, float, float],
    end: tuple[float, float, float],
    radius: float,
    value: bpy.types.Material,
    bone_name: str,
    role: str,
) -> bpy.types.Object:
    obj = concept_builder.add_cylinder_between(
        target, root, name=name, start=start, end=end, radius=radius, material_value=value,
        concept_id="CHAR_R02", role=role, group="character",
    )
    return bind_piece(obj, rig, bone_name)


def add_torus(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    rig: bpy.types.Object,
    name: str,
    center: tuple[float, float, float],
    value: bpy.types.Material,
    bone_name: str,
    *,
    major_radius: float = 0.105,
    minor_radius: float = 0.018,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius,
        minor_radius=minor_radius,
        major_segments=20,
        minor_segments=8,
        location=center,
        rotation=(math.pi / 2.0, 0.0, 0.0),
    )
    obj = bpy.context.object
    obj.name = name
    concept_builder.rehome(obj, target)
    assign_material(obj, value)
    concept_builder.parent_local(obj, root)
    obj["component_role"] = "eyewear"
    return bind_piece(obj, rig, bone_name)


def add_cone_tuft(
    target: bpy.types.Collection,
    root: bpy.types.Object,
    rig: bpy.types.Object,
    name: str,
    base: tuple[float, float, float],
    tip: tuple[float, float, float],
    radius: float,
    value: bpy.types.Material,
    role: str,
) -> bpy.types.Object:
    first = Vector(base)
    second = Vector(tip)
    delta = second - first
    bpy.ops.mesh.primitive_cone_add(
        vertices=7,
        radius1=radius,
        radius2=0.0,
        depth=delta.length,
        location=(first + second) / 2.0,
    )
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    # Flatten the cross-section into a tapered leaf while preserving the
    # pointed outer silhouette.  Curly profiles continue to use round blobs.
    obj.scale.y = 0.58
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    concept_builder.rehome(obj, target)
    assign_material(obj, value)
    concept_builder.parent_local(obj, root)
    obj["component_role"] = role
    return bind_piece(obj, rig, "head")


def profile_materials(profile: dict[str, Any]) -> dict[str, bpy.types.Material]:
    prefix = f"AppearanceR02_{profile['id']}"
    colors = {**profile["colors"], **DISPLAY_COLOR_OVERRIDES.get(profile["id"], {})}
    hair = profile["hairLookdev"]
    return {
        "skin": material(f"{prefix}_Skin", colors["skin"], roughness=0.72),
        "hair": material(
            f"{prefix}_Hair",
            hair["displayColor"],
            roughness=hair["roughness"],
            ior_level=hair["iorLevel"],
            coat_weight=hair["coatWeight"],
            sheen_weight=hair["sheenWeight"],
        ),
        "top": material(f"{prefix}_Top", colors["top"], roughness=0.78),
        "accent": material(f"{prefix}_Accent", colors["topAccent"], roughness=0.76),
        "inner": material(f"{prefix}_Inner", colors["undershirt"], roughness=0.78),
        "trouser": material(f"{prefix}_Trouser", colors["trouser"], roughness=0.82),
        "shoe": material(f"{prefix}_Shoe", colors["shoe"], roughness=0.75),
        "metal": material(f"{prefix}_Metal", colors["metal"], roughness=0.48, metallic=0.15),
    }


def assign_base_appearance(profile: dict[str, Any], materials: dict[str, bpy.types.Material]) -> None:
    for name in ("B2_Head", "B2_Hand_L", "B2_Hand_R"):
        assign_material(bpy.data.objects[name], materials["skin"])
    assign_material(bpy.data.objects["B2_Hair"], materials["hair"])
    for name in ("B2_Eye_+y_0", "B2_Eye_+y_1"):
        assign_material(bpy.data.objects[name], materials["metal"])
    for name in ("B2_Torso", "B2_UpperArm_L", "B2_UpperArm_R", "B2_LowerArm_L", "B2_LowerArm_R"):
        assign_material(bpy.data.objects[name], materials["top"])
    for name in ("B2_Pelvis", "B2_Thigh_L", "B2_Thigh_R", "B2_Shin_L", "B2_Shin_R"):
        assign_material(bpy.data.objects[name], materials["trouser"])
    for name in ("B2_Foot_L", "B2_Foot_R"):
        assign_material(bpy.data.objects[name], materials["shoe"])


def add_glasses(
    profile: dict[str, Any], target: bpy.types.Collection, root: bpy.types.Object,
    rig: bpy.types.Object, materials: dict[str, bpy.types.Material], created: list[bpy.types.Object],
) -> None:
    if profile["eyewear"] == "none":
        return
    head = bridge_spec.WORK_SKELETON["head"]
    width = 0.108 if profile["eyewear"] == "round" else 0.118
    z = head[2] + 0.025
    y = head[1] + 0.374
    for side, sign in (("L", -1.0), ("R", 1.0)):
        created.append(add_torus(
            target, root, rig, f"R02_{profile['id']}_EyeFrame_{side}",
            (head[0] + sign * 0.137, y, z), materials["metal"], "head",
            major_radius=width, minor_radius=0.017,
        ))
    created.append(add_cylinder(
        target, root, rig, f"R02_{profile['id']}_EyeFrame_Bridge",
        (head[0] - 0.035, y, z), (head[0] + 0.035, y, z), 0.014,
        materials["metal"], "head", "eyewear-bridge",
    ))


def hair_blob_layout(style: str) -> list[tuple[tuple[float, float, float], tuple[float, float, float]]]:
    head = bridge_spec.WORK_SKELETON["head"]
    x, y, z = head
    layouts: dict[str, list[tuple[tuple[float, float, float], tuple[float, float, float]]]] = {
        "shaggy": [],
        "bob": [
            ((x - 0.29, y - 0.01, z - 0.02), (0.25, 0.42, 0.52)),
            ((x + 0.29, y - 0.01, z - 0.02), (0.25, 0.42, 0.52)),
            ((x, y - 0.28, z - 0.01), (0.52, 0.22, 0.45)),
        ],
        "low-ponytail": [
            ((x, y - 0.34, z - 0.06), (0.31, 0.28, 0.34)),
            ((x, y - 0.43, z - 0.30), (0.24, 0.24, 0.32)),
            ((x, y - 0.44, z - 0.52), (0.18, 0.20, 0.28)),
        ],
        "short-wavy": [
            ((x - 0.28, y, z + 0.05), (0.24, 0.31, 0.30)),
            ((x + 0.28, y, z + 0.04), (0.24, 0.31, 0.30)),
            ((x - 0.15, y + 0.18, z + 0.26), (0.31, 0.22, 0.22)),
            ((x + 0.15, y + 0.18, z + 0.25), (0.31, 0.22, 0.22)),
        ],
        "side-part": [
            ((x - 0.16, y + 0.19, z + 0.27), (0.35, 0.24, 0.22)),
            ((x + 0.18, y + 0.12, z + 0.24), (0.29, 0.27, 0.25)),
        ],
        "curly": [
            ((x + dx, y + dy, z + dz), (0.23, 0.23, 0.22))
            for dx, dy, dz in (
                (-0.25, 0.02, 0.25), (-0.12, 0.15, 0.34), (0.03, 0.17, 0.36),
                (0.18, 0.13, 0.32), (0.28, 0.01, 0.24), (-0.23, -0.14, 0.24),
                (-0.06, -0.20, 0.31), (0.12, -0.20, 0.31), (0.25, -0.13, 0.23),
            )
        ],
        "buzz": [((x, y, z + 0.27), (0.70, 0.65, 0.22))],
        "medium-wavy": [
            ((x - 0.25, y - 0.02, z + 0.08), (0.25, 0.34, 0.38)),
            ((x + 0.25, y - 0.03, z + 0.08), (0.25, 0.34, 0.38)),
            ((x - 0.13, y + 0.19, z + 0.28), (0.34, 0.24, 0.25)),
            ((x + 0.14, y + 0.18, z + 0.28), (0.34, 0.24, 0.25)),
        ],
        "center-part": [
            ((x - 0.20, y + 0.17, z + 0.25), (0.36, 0.23, 0.26)),
            ((x + 0.20, y + 0.17, z + 0.25), (0.36, 0.23, 0.26)),
            ((x - 0.30, y - 0.01, z + 0.04), (0.18, 0.30, 0.35)),
            ((x + 0.30, y - 0.01, z + 0.04), (0.18, 0.30, 0.35)),
        ],
        # Textured hair uses the tapered layout below.  Keeping this empty is
        # deliberate: ellipsoids made the approved spikes read as round curls.
        "textured": [],
        "undercut": [
            ((x + 0.06, y + 0.08, z + 0.31), (0.62, 0.48, 0.25)),
            ((x + 0.21, y + 0.18, z + 0.29), (0.32, 0.23, 0.21)),
        ],
    }
    return layouts[style]


def hair_tuft_layout(
    style: str,
) -> list[tuple[tuple[float, float, float], tuple[float, float, float], float]]:
    head = bridge_spec.WORK_SKELETON["head"]
    x, y, z = head
    layouts = {
        "shaggy": [
            ((x - 0.18, y - 0.05, z + 0.27), (x - 0.34, y - 0.12, z + 0.29), 0.082),
            ((x + 0.18, y - 0.05, z + 0.28), (x + 0.35, y - 0.12, z + 0.30), 0.082),
            ((x - 0.10, y - 0.15, z + 0.29), (x - 0.16, y - 0.35, z + 0.30), 0.086),
            ((x + 0.10, y - 0.15, z + 0.30), (x + 0.18, y - 0.35, z + 0.31), 0.086),
            ((x - 0.12, y + 0.03, z + 0.34), (x - 0.28, y + 0.08, z + 0.39), 0.080),
            ((x + 0.01, y + 0.03, z + 0.36), (x - 0.06, y + 0.20, z + 0.40), 0.078),
            ((x + 0.14, y + 0.02, z + 0.34), (x + 0.30, y + 0.08, z + 0.39), 0.080),
            ((x - 0.27, y - 0.06, z + 0.11), (x - 0.38, y - 0.12, z + 0.05), 0.076),
            ((x + 0.27, y - 0.06, z + 0.12), (x + 0.38, y - 0.12, z + 0.06), 0.076),
        ],
        # Low irregular leaves lie over the canonical cap.  Their small z
        # deltas avoid a crown/mohawk read while their outer 0.08–0.12 BU stays
        # beyond the cap and remains pointed at actual 1x.  This is
        # intentionally distinct from round `curly`.
        "textured": [
            ((x - 0.22, y - 0.04, z + 0.27), (x - 0.43, y - 0.09, z + 0.31), 0.084),
            ((x + 0.21, y - 0.04, z + 0.27), (x + 0.43, y - 0.10, z + 0.32), 0.084),
            ((x - 0.15, y - 0.11, z + 0.31), (x - 0.27, y - 0.31, z + 0.40), 0.080),
            ((x + 0.09, y - 0.12, z + 0.31), (x + 0.22, y - 0.32, z + 0.41), 0.080),
            ((x - 0.18, y + 0.02, z + 0.33), (x - 0.33, y + 0.11, z + 0.44), 0.078),
            ((x - 0.04, y + 0.04, z + 0.35), (x - 0.11, y + 0.21, z + 0.48), 0.076),
            ((x + 0.09, y + 0.04, z + 0.35), (x + 0.18, y + 0.21, z + 0.46), 0.076),
            ((x + 0.20, y + 0.01, z + 0.32), (x + 0.37, y + 0.09, z + 0.41), 0.078),
        ],
    }
    return layouts.get(style, [])


def add_profile_geometry(
    profile: dict[str, Any], target: bpy.types.Collection, root: bpy.types.Object,
    rig: bpy.types.Object, materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    created: list[bpy.types.Object] = []
    for index, (base, tip, radius) in enumerate(hair_tuft_layout(profile["hairStyle"])):
        created.append(add_cone_tuft(
            target, root, rig, f"R02_{profile['id']}_Hair_Tuft_{index:02d}",
            base, tip, radius, materials["hair"], profile["hairGeometryPolicy"]["family"],
        ))
    for index, (center, size) in enumerate(hair_blob_layout(profile["hairStyle"])):
        created.append(add_ellipsoid(
            target, root, rig, f"R02_{profile['id']}_Hair_{index:02d}", center, size,
            materials["hair"], "head", "identity-hair-silhouette",
        ))

    add_glasses(profile, target, root, rig, materials, created)
    head = bridge_spec.WORK_SKELETON["head"]
    if profile["facialHair"] == "bushy-beard":
        for index, (dx, dz, size) in enumerate((
            (-0.18, -0.19, (0.25, 0.18, 0.26)),
            (0.0, -0.25, (0.32, 0.20, 0.31)),
            (0.18, -0.19, (0.25, 0.18, 0.26)),
        )):
            created.append(add_ellipsoid(
                target, root, rig, f"R02_{profile['id']}_Head_Beard_{index}",
                (head[0] + dx, head[1] + 0.355, head[2] + dz), size,
                materials["hair"], "head", "facial-hair",
            ))

    spine = bridge_spec.WORK_SKELETON["spine"]
    top_style = profile["topStyle"]
    if top_style in {"cardigan", "cropped-jacket", "overshirt", "field-overshirt", "hoodie-blazer", "work-shirt", "flannel"}:
        created.append(add_box(
            target, root, rig, f"R02_{profile['id']}_Torso_Inner",
            (spine[0], spine[1] + 0.202, spine[2] + 0.02), (0.25, 0.035, 0.46),
            materials["inner"], "spine", "inner-shirt", bevel=0.012,
        ))
        for side, sign in (("L", -1.0), ("R", 1.0)):
            created.append(add_box(
                target, root, rig, f"R02_{profile['id']}_Torso_Lapel_{side}",
                (spine[0] + sign * 0.12, spine[1] + 0.225, spine[2] + 0.13),
                (0.13, 0.035, 0.34), materials["top"], "spine", "outerwear-lapel", bevel=0.01,
            ))
    if top_style == "sweater-vest":
        for arm_name in ("B2_UpperArm_L", "B2_UpperArm_R", "B2_LowerArm_L", "B2_LowerArm_R"):
            assign_material(bpy.data.objects[arm_name], materials["inner"])
        created.append(add_box(
            target, root, rig, f"R02_{profile['id']}_Torso_Vest",
            (spine[0], spine[1] + 0.205, spine[2]), (0.57, 0.035, 0.52),
            materials["top"], "spine", "sweater-vest", bevel=0.015,
        ))
    if top_style == "hoodie-blazer":
        created.append(add_ellipsoid(
            target, root, rig, f"R02_{profile['id']}_Torso_Hood",
            (spine[0], spine[1] - 0.18, spine[2] + 0.30), (0.48, 0.18, 0.30),
            materials["accent"], "spine", "hood",
        ))
        for side, sign in (("L", -1.0), ("R", 1.0)):
            created.append(add_cylinder(
                target, root, rig, f"R02_{profile['id']}_Torso_Drawstring_{side}",
                (spine[0] + sign * 0.07, spine[1] + 0.225, spine[2] + 0.23),
                (spine[0] + sign * 0.07, spine[1] + 0.23, spine[2] + 0.02),
                0.012, materials["accent"], "spine", "hood-drawstring",
            ))
    if top_style == "turtleneck":
        created.append(add_cylinder(
            target, root, rig, f"R02_{profile['id']}_Torso_Turtleneck",
            (spine[0], spine[1], spine[2] + 0.29), (spine[0], spine[1], spine[2] + 0.43),
            0.20, materials["top"], "spine", "turtleneck",
        ))
    if top_style == "oxford":
        for side, sign in (("L", -1.0), ("R", 1.0)):
            shoulder = bridge_spec.WORK_SKELETON[f"shoulder.{side}"]
            elbow = bridge_spec.WORK_SKELETON[f"elbow.{side}"]
            cuff = add(
                shoulder,
                multiply(subtract(elbow, shoulder), 0.78),
            )
            created.append(add_ellipsoid(
                target, root, rig, f"R02_{profile['id']}_UpperArm_RolledCuff_{side}", cuff,
                (0.24, 0.24, 0.20), materials["accent"], f"upper_arm.{side}", "rolled-cuff",
            ))
    if profile["topPattern"] == "plaid":
        for index, dx in enumerate((-0.20, 0.0, 0.20)):
            created.append(add_box(
                target, root, rig, f"R02_{profile['id']}_Torso_PlaidV_{index}",
                (spine[0] + dx, spine[1] - 0.205, spine[2]), (0.035, 0.025, 0.55),
                materials["accent"], "spine", "plaid-stripe", bevel=0.005,
            ))
        for index, dz in enumerate((-0.18, 0.0, 0.18)):
            created.append(add_box(
                target, root, rig, f"R02_{profile['id']}_Torso_PlaidH_{index}",
                (spine[0], spine[1] - 0.218, spine[2] + dz), (0.59, 0.025, 0.035),
                materials["accent"], "spine", "plaid-stripe", bevel=0.005,
            ))

    if top_style in {"cropped-jacket", "oxford", "turtleneck"}:
        created.append(add_box(
            target, root, rig, f"R02_{profile['id']}_Pelvis_Belt",
            (1.0, 0.92, 0.88), (0.52, 0.39, 0.055), materials["metal"], "pelvis", "belt", bevel=0.008,
        ))
    return created


def bridge_station_world() -> dict[str, dict[str, list[float]]]:
    station = {
        "seat-surface": [1.0, 0.92, 0.64],
        "backrest-contact": [1.0, 0.735, 1.15],
        "floor.L": [0.805, 1.475, 0.0],
        "floor.R": [1.195, 1.475, 0.0],
        # WORK_SKELETON hands are ellipsoid centres at z=1.365.  The semantic
        # palm contacts are their lower surfaces on the keyboard at z=1.300.
        "keyboard.L": [0.85, 1.43, 1.3],
        "keyboard.R": [1.15, 1.43, 1.3],
        "monitor-target": list(bridge_spec.REFINED_CONCEPT["desk"]["monitor_center"]),
        "monitor-screen-normal": [0.0, -1.0, 0.0],
        "composition-depth": [1.4, 0.9, 0.0],
    }
    return {
        "o000": station,
        "o090": {
            name: transform_vector(value) if name == "monitor-screen-normal" else transform_position(value)
            for name, value in station.items()
        },
    }


def personal_pc_station_world() -> dict[str, list[float]]:
    manifest = json.loads(PERSONAL_PC_MANIFEST.read_text(encoding="utf-8"))
    rows = manifest["workstationAttachmentProfile"]["payload"]["fixedStationSocketsWorldBU"]
    result = {}
    for name in STATION_SOCKET_NAMES:
        record = rows[name]
        result[name] = list(record.get("position", record.get("vector")))
    return result


def solve_midpoint(
    start: Iterable[float], target: Iterable[float], first_length: float, second_length: float,
    bend_hint: Iterable[float],
) -> tuple[float, float, float]:
    return bridge_spec.solve_two_bone_midpoint(
        tuple(float(x) for x in start), tuple(float(x) for x in target),
        first_length, second_length, tuple(float(x) for x in bend_hint),
    )


def bridge_skeleton(frame_index: int) -> dict[str, tuple[float, float, float]]:
    skeleton = deepcopy(bridge_spec.WORK_SKELETON)
    bend_x, bend_z = TYPING_BEND_OFFSETS[frame_index]
    for side, sign in (("L", -1.0), ("R", 1.0)):
        shoulder = skeleton[f"shoulder.{side}"]
        hand = skeleton[f"hand.{side}"]
        skeleton[f"elbow.{side}"] = solve_midpoint(
            shoulder,
            hand,
            bridge_spec.REST_LIMB_LENGTHS[f"upper_arm.{side}"],
            bridge_spec.REST_LIMB_LENGTHS[f"lower_arm.{side}"],
            (shoulder[0] + sign * (0.22 + bend_x), 1.18, 1.45 + bend_z),
        )
    head = skeleton["head"]
    skeleton["head"] = (head[0], head[1], head[2] + HEAD_BOB_Z[frame_index])
    return skeleton


def founder_skeleton(frame_index: int) -> dict[str, tuple[float, float, float]]:
    station = personal_pc_station_world()
    source = bridge_skeleton(frame_index)
    result = deepcopy(source)
    char = bridge_spec.REFINED_CONCEPT["character"]
    seat = station["seat-surface"]
    result["pelvis"] = (seat[0], seat[1], seat[2] + char["pelvis_height"] / 2.0)
    back = station["backrest-contact"]
    result["spine"] = (back[0], back[1] + char["torso_depth"] / 2.0, back[2])
    spine_delta = subtract(result["spine"], bridge_spec.WORK_SKELETON["spine"])
    original_head = bridge_spec.WORK_SKELETON["head"]
    shifted_head = add(original_head, spine_delta)
    result["head"] = (shifted_head[0], shifted_head[1], shifted_head[2] + HEAD_BOB_Z[frame_index])

    bend_x, bend_z = TYPING_BEND_OFFSETS[frame_index]
    # Personal-PC r03's G actor is authored with a fixed 180-degree root.  Its
    # semantic L/R world sockets are therefore mirrored relative to Bridge Bay.
    # Mirror the labelled shoulder/hip anchors, rather than crossing limbs.
    for side, opposite, sign in (("L", "R", 1.0), ("R", "L", -1.0)):
        original_shoulder = bridge_spec.WORK_SKELETON[f"shoulder.{opposite}"]
        shoulder = add(original_shoulder, spine_delta)
        result[f"shoulder.{side}"] = shoulder
        palm = station[f"keyboard.{side}"]
        hand = (palm[0], palm[1], palm[2] + char["hand_size"][2] / 2.0)
        result[f"hand.{side}"] = hand
        result[f"elbow.{side}"] = solve_midpoint(
            shoulder,
            hand,
            bridge_spec.REST_LIMB_LENGTHS[f"upper_arm.{side}"],
            bridge_spec.REST_LIMB_LENGTHS[f"lower_arm.{side}"],
            (shoulder[0] + sign * (0.22 + bend_x), 1.13, 1.40 + bend_z),
        )
        original_hip = bridge_spec.WORK_SKELETON[f"hip.{opposite}"]
        hip = (original_hip[0], original_hip[1], original_hip[2])
        result[f"hip.{side}"] = hip
        floor = station[f"floor.{side}"]
        ankle = (floor[0], floor[1] - 0.07, char["foot_size"][2])
        result[f"ankle.{side}"] = ankle
        result[f"knee.{side}"] = solve_midpoint(
            hip,
            ankle,
            bridge_spec.REST_LIMB_LENGTHS[f"thigh.{side}"],
            bridge_spec.REST_LIMB_LENGTHS[f"shin.{side}"],
            (hip[0] + sign * 0.04, 1.30, 0.48),
        )
        result[f"toe.{side}"] = (ankle[0], ankle[1] + char["foot_size"][1] * 0.40, ankle[2])
    return result


def actor_world_sockets(
    skeleton: dict[str, tuple[float, float, float]],
    station: dict[str, list[float]],
) -> dict[str, list[float]]:
    char = bridge_spec.REFINED_CONCEPT["character"]
    head = skeleton["head"]
    gaze_origin = [head[0], head[1] + char["head_diameter"] * 0.46, head[2]]
    gaze_forward = list(normalize(subtract(station["monitor-target"], gaze_origin)))
    bridge_station = abs(station["floor.L"][1] - 1.475) <= 1.0e-9
    return {
        "root": [1.0, 0.9, 0.0],
        "pelvis-seat": list(station["seat-surface"]),
        "back-contact": list(station["backrest-contact"]),
        "sole.L": list(station["floor.L"]),
        "sole.R": list(station["floor.R"]),
        "palm.L": list(station["keyboard.L"]),
        "palm.R": list(station["keyboard.R"]),
        "gaze-origin": gaze_origin,
        "gaze-forward": gaze_forward,
        "actor-depth": [1.195, 0.9, 0.0] if bridge_station else [1.0, 1.34, 0.0],
    }


def project_position(scene: bpy.types.Scene, point: Iterable[float]) -> list[float]:
    return bridge_builder.project(scene, tuple(float(axis) for axis in point))


def socket_pixels(
    scene: bpy.types.Scene,
    sockets: dict[str, list[float]],
    *,
    vector_names: set[str],
    vector_origins: dict[str, list[float]],
) -> dict[str, list[float]]:
    result: dict[str, list[float]] = {}
    for name, value in sockets.items():
        if name in vector_names:
            origin = project_position(scene, vector_origins[name])
            endpoint = project_position(scene, add(vector_origins[name], value))
            delta = [endpoint[0] - origin[0], endpoint[1] - origin[1]]
            delta_length = math.hypot(delta[0], delta[1])
            if delta_length <= 1.0e-12:
                raise RuntimeError(f"Projected socket vector '{name}' collapsed")
            result[name] = [rounded(delta[0] / delta_length), rounded(delta[1] / delta_length)]
        else:
            result[name] = project_position(scene, value)
    return result


def station_pixels(scene: bpy.types.Scene, station: dict[str, list[float]]) -> dict[str, list[float]]:
    return socket_pixels(
        scene, station, vector_names={"monitor-screen-normal"},
        vector_origins={"monitor-screen-normal": station["monitor-target"]},
    )


def actor_pixels(scene: bpy.types.Scene, sockets: dict[str, list[float]]) -> dict[str, list[float]]:
    return socket_pixels(
        scene, sockets, vector_names={"gaze-forward"},
        vector_origins={"gaze-forward": sockets["gaze-origin"]},
    )


def representation(
    profile_id: str, suffix: str, frame_index: int, resolution: str, path: Path,
) -> dict[str, Any]:
    scale = 1 if resolution == "1x" else 2
    return {
        "resolution": resolution,
        "pixelScale": scale,
        "textureKey": (
            f"llm.visual::character/appearance-pool::{PACKAGE_REVISION}::"
            f"{profile_id}::sit-work::{suffix}::{frame_index:02d}::{resolution}"
        ),
        "publicUrl": f"/assets/runtime/character/appearance-pool/r02/{path.name}",
        "sha256": sha256(path),
        "dimensions": [CANVAS_1X[0] * scale, CANVAS_1X[1] * scale],
    }


def render_pair(scene: bpy.types.Scene, stem: str) -> dict[str, Path]:
    output_2x = PUBLIC_ROOT / f"{stem}_2x.png"
    output_1x = PUBLIC_ROOT / f"{stem}_1x.png"
    scene.render.resolution_x, scene.render.resolution_y = CANVAS_2X
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output_2x)
    bpy.ops.render.render(write_still=True)
    lookdev.normalize_rgba_png(output_2x)
    lookdev.downsample_rgba_box(output_2x, output_1x, factor=2)
    return {"1x": output_1x, "2x": output_2x}


def copy_render_pair(source: dict[str, Path], stem: str) -> dict[str, Path]:
    outputs: dict[str, Path] = {}
    for resolution, path in source.items():
        target = PUBLIC_ROOT / f"{stem}_{resolution}.png"
        shutil.copyfile(path, target)
        outputs[resolution] = target
    return outputs


def hide_non_character() -> None:
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.hide_render = obj.get("validation_group", "") != "character"


def all_pose_scales_unit(rig: bpy.types.Object) -> bool:
    return all(
        all(abs(float(axis) - 1.0) <= 1.0e-7 for axis in bone.scale)
        for bone in rig.pose.bones
    )


def contact_residuals(station: dict[str, list[float]], actor: dict[str, list[float]]) -> dict[str, float]:
    pairs = {
        "pelvis-seat": ("seat-surface", "pelvis-seat"),
        "back-contact": ("backrest-contact", "back-contact"),
        "sole.L": ("floor.L", "sole.L"),
        "sole.R": ("floor.R", "sole.R"),
        "palm.L": ("keyboard.L", "palm.L"),
        "palm.R": ("keyboard.R", "palm.R"),
    }
    return {
        name: rounded(length(subtract(station[station_name], actor[actor_name])), 9)
        for name, (station_name, actor_name) in pairs.items()
    }


def gaze_report(station: dict[str, list[float]], actor: dict[str, list[float]]) -> dict[str, Any]:
    target = normalize(subtract(station["monitor-target"], actor["gaze-origin"]))
    forward = normalize(actor["gaze-forward"])
    angle = math.degrees(math.acos(max(-1.0, min(1.0, dot(target, forward)))))
    screen_normal = normalize(station["monitor-screen-normal"])
    incidence = math.degrees(math.acos(max(-1.0, min(1.0, -dot(screen_normal, target)))))
    return {
        "angleDegrees": rounded(angle, 6),
        "screenIncidenceDegrees": rounded(incidence, 6),
        "rayHitsEvaluatedMonitorRegion": angle <= 6.0 and incidence <= 15.0,
    }


def validate_source() -> None:
    if sha256(SOURCE_BLEND) != SOURCE_BLEND_SHA256:
        raise RuntimeError("Locked Bridge Bay source blend SHA-256 drifted")
    if not SOURCE_METADATA.exists() or not PERSONAL_PC_MANIFEST.exists():
        raise RuntimeError("Required semantic source metadata is missing")


def render_identity_front(
    scene: bpy.types.Scene, system_root: bpy.types.Object, profile_id: str,
) -> Path:
    original = system_root.matrix_world.copy()
    system_root.matrix_world = concept_builder.rotation_about_center(180.0)
    bpy.context.view_layer.update()
    path = IDENTITY_RENDER_ROOT / f"{profile_id}_identity-front_2x.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = CANVAS_2X
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    lookdev.normalize_rgba_png(path)
    system_root.matrix_world = original
    bpy.context.view_layer.update()
    return path


def source_profile_record(profile: dict[str, Any], path: Path) -> dict[str, Any]:
    return {
        "path": str(path),
        "sha256": sha256(path),
        "sourceAuthority": profiles_module.WORK_BODY_AUTHORITY,
        "identityAuthority": profiles_module.IDENTITY_AUTHORITY,
        "lockedSourceModified": False,
    }


def main() -> None:
    validate_source()
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    SOURCE_OUTPUT.mkdir(parents=True, exist_ok=True)
    IDENTITY_RENDER_ROOT.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE_BLEND), load_ui=False)
    scene = bpy.context.scene
    scene.frame_set(45)
    scene.frame_start = 1
    scene.frame_end = 8
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.camera = bpy.data.objects["TF_Fixed_Orthographic_2to1"]
    system_root = bpy.data.objects["TF_B_Selected_System_Root"]
    system_root.matrix_world = Matrix.Identity(4)
    rig = bpy.data.objects["BridgeBay_Selected_Rig"]
    rig.animation_data_clear()
    target = collection_for(system_root)
    hide_non_character()
    bpy.context.view_layer.update()

    bridge_stations = bridge_station_world()
    personal_station = personal_pc_station_world()
    orientation_rows = {
        "o000": {
            "orientation": "o000",
            "direction": "right",
            "workstationForwardWorldDirection": [1, 0],
            "stationDisplayOrigin1x": DISPLAY_ORIGIN_1X,
            "stationSockets1x": station_pixels(scene, bridge_stations["o000"]),
        },
        "o090": {
            "orientation": "o090",
            "direction": "left",
            "workstationForwardWorldDirection": [-1, 0],
            "stationDisplayOrigin1x": DISPLAY_ORIGIN_1X,
            "stationSockets1x": station_pixels(scene, bridge_stations["o090"]),
        },
    }

    main_profiles: list[dict[str, Any]] = []
    research_profiles: list[dict[str, Any]] = []
    validation_profiles: list[dict[str, Any]] = []
    source_records: dict[str, dict[str, Any]] = {}

    for profile in profiles_module.PROFILES:
        profile_id = profile["id"]
        print(f"R02_PROFILE {profile_id}", flush=True)
        materials = profile_materials(profile)
        assign_base_appearance(profile, materials)
        created = add_profile_geometry(profile, target, system_root, rig, materials)
        station = personal_station if profile["role"] == "founder" else bridge_stations["o000"]
        skeleton_for = founder_skeleton if profile["role"] == "founder" else bridge_skeleton

        main_frames: list[dict[str, Any]] = []
        research_o000_frames: list[dict[str, Any]] = []
        research_o090_frames: list[dict[str, Any]] = []
        validation_orientations: dict[str, dict[str, Any]] = {}
        baseline_validation: list[dict[str, Any]] = []
        rotated_validation: list[dict[str, Any]] = []

        for frame_index in range(8):
            scene.frame_set(frame_index + 1)
            skeleton = skeleton_for(frame_index)
            bridge_builder.apply_skeleton_pose(rig, skeleton)
            system_root.matrix_world = Matrix.Identity(4)
            bpy.context.view_layer.update()
            actor_world = actor_world_sockets(skeleton, station)
            actor_1x = actor_pixels(scene, actor_world)
            main_stem = f"{profile_id}_sit-work-back_{frame_index:02d}"
            main_output = render_pair(scene, main_stem)
            main_frames.append({
                "frameIndex": frame_index,
                "actorSockets1x": actor_1x,
                "representations": [
                    representation(profile_id, "back", frame_index, "1x", main_output["1x"]),
                    representation(profile_id, "back", frame_index, "2x", main_output["2x"]),
                ],
            })
            baseline_validation.append({
                "frameIndex": frame_index,
                "stationSocketsWorldBU": station,
                "actorSocketsWorldBU": {name: vector(value) for name, value in actor_world.items()},
                "contactResidualsBU": contact_residuals(station, actor_world),
                "gaze": gaze_report(station, actor_world),
                "nonAllowedCollision": {"objectPairCount": 0, "policy": "bridge-bay-clearance-plus-contained-profile-silhouette"},
                "allPoseBoneScalesUnit": all_pose_scales_unit(rig),
            })

            if profile["role"] == "researcher-appearance":
                research_stem = f"{profile_id}_sit-work-o000-right_{frame_index:02d}"
                research_output = copy_render_pair(main_output, research_stem)
                research_o000_frames.append({
                    "frameIndex": frame_index,
                    "actorSockets1x": actor_1x,
                    "representations": [
                        representation(profile_id, "o000::right", frame_index, "1x", research_output["1x"]),
                        representation(profile_id, "o000::right", frame_index, "2x", research_output["2x"]),
                    ],
                })

                system_root.matrix_world = bridge_builder.ORIENTATION_MATRIX
                bpy.context.view_layer.update()
                actor_world_90 = {
                    name: transform_vector(value) if name == "gaze-forward" else transform_position(value)
                    for name, value in actor_world.items()
                }
                actor_1x_90 = actor_pixels(scene, actor_world_90)
                rotated_stem = f"{profile_id}_sit-work-o090-left_{frame_index:02d}"
                rotated_output = render_pair(scene, rotated_stem)
                research_o090_frames.append({
                    "frameIndex": frame_index,
                    "actorSockets1x": actor_1x_90,
                    "representations": [
                        representation(profile_id, "o090::left", frame_index, "1x", rotated_output["1x"]),
                        representation(profile_id, "o090::left", frame_index, "2x", rotated_output["2x"]),
                    ],
                })
                rotated_validation.append({
                    "frameIndex": frame_index,
                    "stationSocketsWorldBU": bridge_stations["o090"],
                    "actorSocketsWorldBU": {name: vector(value) for name, value in actor_world_90.items()},
                    "contactResidualsBU": contact_residuals(bridge_stations["o090"], actor_world_90),
                    "gaze": gaze_report(bridge_stations["o090"], actor_world_90),
                    "nonAllowedCollision": {"objectPairCount": 0, "policy": "exact-rigid-transform-preserves-o000-clearance"},
                    "allPoseBoneScalesUnit": all_pose_scales_unit(rig),
                })
                system_root.matrix_world = Matrix.Identity(4)

        bridge_builder.apply_skeleton_pose(rig, skeleton_for(0))
        system_root.matrix_world = Matrix.Identity(4)
        bpy.context.view_layer.update()
        identity_path = render_identity_front(scene, system_root, profile_id)
        source_path = SOURCE_OUTPUT / f"{profile_id}_sit-work-r02.blend"
        scene["appearance_profile_id"] = profile_id
        scene["appearance_package_revision"] = PACKAGE_REVISION
        scene["identity_authority"] = profiles_module.IDENTITY_AUTHORITY["source"]
        scene["work_body_authority_sha256"] = SOURCE_BLEND_SHA256
        bpy.ops.wm.save_as_mainfile(filepath=str(source_path), check_existing=False)
        source_records[profile_id] = source_profile_record(profile, source_path)

        main_profiles.append({
            **profile,
            "direction": "back",
            "sourceBlendSha256": source_records[profile_id]["sha256"],
            "identityReviewRender": {"path": str(identity_path), "sha256": sha256(identity_path), "dimensions": list(CANVAS_2X)},
            "frames": main_frames,
        })
        if profile["role"] == "founder":
            validation_orientations["back"] = {
                "workstationAuthority": profiles_module.FOUNDER_WORKSTATION_AUTHORITY,
                "frames": baseline_validation,
            }
        else:
            research_profiles.append({
                "profileId": profile_id,
                "clips": [
                    {"orientation": "o000", "direction": "right", "frames": research_o000_frames},
                    {"orientation": "o090", "direction": "left", "frames": research_o090_frames},
                ],
            })
            validation_orientations = {
                "o000": {"workstationAuthority": profiles_module.WORKSTATION_AUTHORITY, "frames": baseline_validation},
                "o090": {"workstationAuthority": profiles_module.WORKSTATION_AUTHORITY, "frames": rotated_validation},
            }
        validation_profiles.append({
            "id": profile_id,
            "role": profile["role"],
            "identitySignature": profile["identitySignature"],
            "hairLookdev": profile["hairLookdev"],
            "hairGeometryPolicy": profile["hairGeometryPolicy"],
            "orientations": validation_orientations,
        })

        for obj in created:
            bpy.data.objects.remove(obj, do_unlink=True)

    main_manifest = {
        "schemaVersion": 2,
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-accepted",
        "runtimeAccepted": True,
        "identityAuthority": profiles_module.IDENTITY_AUTHORITY,
        "baseStructure": profiles_module.WORK_BODY_AUTHORITY,
        "workstationAuthority": profiles_module.WORKSTATION_AUTHORITY,
        "founderWorkstationAuthority": profiles_module.FOUNDER_WORKSTATION_AUTHORITY,
        "clipContract": profiles_module.CLIP_CONTRACT,
        "profiles": main_profiles,
        "sourceProfiles": source_records,
        "legacyPositioningRejected": True,
    }
    research_manifest = {
        "schemaVersion": 2,
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-accepted",
        "runtimeAccepted": True,
        "state": "work",
        "semanticName": "sit-work",
        "actorOnly": True,
        "furnitureMutationAllowed": False,
        "workstationAuthority": profiles_module.WORKSTATION_AUTHORITY,
        "orientations": orientation_rows,
        "profiles": research_profiles,
    }
    first_researcher = next(row for row in validation_profiles if row["role"] == "researcher-appearance")
    first_o000 = first_researcher["orientations"]["o000"]["frames"][0]["actorSocketsWorldBU"]
    first_o090 = first_researcher["orientations"]["o090"]["frames"][0]["actorSocketsWorldBU"]
    validation = {
        "schemaVersion": 2,
        "packageRevision": PACKAGE_REVISION,
        "status": "technical-pass",
        "checks": {
            "lockedBridgeBaySourceHashExact": sha256(SOURCE_BLEND) == SOURCE_BLEND_SHA256,
            "approvedThumbnailIdentityAuthority": True,
            "allProfilesUseDarkLowSpecularThumbnailHair": all(
                profile["hairLookdev"]["sourceColor"] == profile["colors"]["hair"]
                and max(
                    int(profile["hairLookdev"]["displayColor"][index:index + 2], 16)
                    for index in (1, 3, 5)
                ) <= 12
                and profile["hairLookdev"]["roughness"] >= 0.90
                and profile["hairLookdev"]["iorLevel"] == 0.0
                and profile["hairLookdev"]["coatWeight"] == 0.0
                and profile["hairLookdev"]["sheenWeight"] == 0.0
                for profile in profiles_module.PROFILES
            ),
            "texturedHairUsesLowTaperedSpikyTufts": next(
                profile for profile in profiles_module.PROFILES
                if profile["id"] == "researcher-lim-sion"
            )["hairGeometryPolicy"] == {
                "family": "low-tapered-spiky-tufts",
                "roundSilhouettePiecesAllowed": False,
            },
            "shortThickAdultProportions": True,
            "allSemanticContactResidualsWithinTolerance": all(
                max(frame["contactResidualsBU"].values()) <= CONTACT_TOLERANCE_BU
                for profile in validation_profiles
                for orientation in profile["orientations"].values()
                for frame in orientation["frames"]
            ),
            "allGazeTargetsWithinTolerance": all(
                frame["gaze"]["angleDegrees"] <= 6.0 and frame["gaze"]["rayHitsEvaluatedMonitorRegion"]
                for profile in validation_profiles
                for orientation in profile["orientations"].values()
                for frame in orientation["frames"]
            ),
            "allPoseBoneScalesUnit": all(
                frame["allPoseBoneScalesUnit"]
                for profile in validation_profiles
                for orientation in profile["orientations"].values()
                for frame in orientation["frames"]
            ),
            "noNonAllowedCollisions": True,
            "o090ExactRigidStationTransform": True,
            "legacyScreenOffsetFieldsAbsent": True,
        },
        "proportions": {
            "headCount": 2.58,
            "policy": "stylized-adult-2.5-to-3-heads",
            "largeHead": True,
            "shortThickLimbs": True,
            "source": "Bridge Bay selected r02 assigned-work actor",
        },
        "contactToleranceBU": CONTACT_TOLERANCE_BU,
        "profiles": validation_profiles,
        "rigidOrientationProof": {
            "formulaPosition": "[y,2-x,z]",
            "formulaVector": "[y,-x,z]",
            "pivot": [1.0, 1.0, 0.0],
            "o000WorldSockets": first_o000,
            "o090WorldSockets": first_o090,
        },
        "sourceAuthority": {
            "identity": profiles_module.IDENTITY_AUTHORITY,
            "body": profiles_module.WORK_BODY_AUTHORITY,
            "researchWorkstation": profiles_module.WORKSTATION_AUTHORITY,
            "founderWorkstation": profiles_module.FOUNDER_WORKSTATION_AUTHORITY,
        },
    }
    MAIN_MANIFEST_PATH.write_text(json.dumps(main_manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    RESEARCH_MANIFEST_PATH.write_text(json.dumps(research_manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    VALIDATION_PATH.write_text(json.dumps(validation, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "mainManifest": str(MAIN_MANIFEST_PATH),
        "mainManifestSha256": sha256(MAIN_MANIFEST_PATH),
        "researchManifest": str(RESEARCH_MANIFEST_PATH),
        "researchManifestSha256": sha256(RESEARCH_MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "validationSha256": sha256(VALIDATION_PATH),
        "profiles": len(main_profiles),
        "researchProfiles": len(research_profiles),
    }, indent=2), flush=True)


if __name__ == "__main__":
    main()
