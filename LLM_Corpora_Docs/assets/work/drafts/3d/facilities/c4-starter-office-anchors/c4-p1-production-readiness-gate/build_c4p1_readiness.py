"""Build and render the C4-P1 production-readiness candidate package in Blender."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy
from mathutils import Vector


HERE = Path(__file__).resolve().parent
C4A_DIR = HERE.parent / "c4-a-floor"
LOOKDEV_DIR = HERE.parents[5] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, C4A_DIR, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4p1_readiness_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CONNECTION_MODULES,
    CUTAWAY_CANDIDATES,
    DEPTH_CONTRACT,
    FUNCTIONAL_MODULES,
    GLOBAL_CONTRACT,
    ORIENTATION_RULES,
    OUTPUTS,
    REVISION_STEM,
    SCOPE_BOUNDARY,
    validate_static_contract,
)
from build_c4a_floor_candidates import (  # noqa: E402
    add_module as add_floor_module,
    crop_rgba,
    downsample_rgba,
    flatten_matrix,
    mesh_digest,
)
from common_lookdev_blender import (  # noqa: E402
    add_common_rig,
    configure_main_scene,
    make_collection,
    make_preset_material,
    normalize_rgba_png,
    render_scene,
    srgb_hex_to_linear_rgba,
)
from common_lookdev_r2_data import COMMON_RIG_R2, MATERIAL_PRESETS_R2  # noqa: E402


WALL_H = float(GLOBAL_CONTRACT["wall_height_bu"])
WALL_T = float(GLOBAL_CONTRACT["wall_thickness_bu"])
POST = float(GLOBAL_CONTRACT["k2_post_size_bu"])


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def clear_file() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def box_mesh(name: str, size: tuple[float, float, float]) -> bpy.types.Mesh:
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    ]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def add_box(
    collection: bpy.types.Collection,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    role: str,
    stable_id: str,
    bevel: float = 0.012,
) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, box_mesh(name, size))
    collection.objects.link(obj)
    obj.location = center
    obj.data.materials.append(material)
    if bevel > 0:
        modifier = obj.modifiers.new("C4P1_ControlledBevel", "BEVEL")
        modifier.width = min(bevel, min(size) * 0.2)
        modifier.segments = 2
        modifier.limit_method = "ANGLE"
    obj["component_role"] = role
    obj["stable_instance_id"] = stable_id
    obj["render_pass"] = "common-occludable-world-depth"
    obj["baked_contact_shadow"] = False
    obj["production_approved"] = False
    return obj


def make_grey_material(name: str, srgb: str, roughness: float = 0.82) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = srgb_hex_to_linear_rgba(srgb)
    node = material.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value = srgb_hex_to_linear_rgba(srgb)
    node.inputs["Roughness"].default_value = roughness
    material["candidate_scope"] = "neutral-greybox"
    material["production_material_authority"] = False
    return material


def material_set(look: str) -> dict[str, bpy.types.Material]:
    if look == "greybox":
        return {
            "floor": make_grey_material("C4P1_Grey_Floor", "#67717A", 0.9),
            "seam": make_grey_material("C4P1_Grey_Seam", "#202A33", 0.92),
            "wall": make_grey_material("C4P1_Grey_Wall", "#89939A", 0.9),
            "frame": make_grey_material("C4P1_Grey_Frame", "#323B44", 0.78),
            "infill": make_grey_material("C4P1_Grey_Infill", "#52616B", 0.76),
            "accent": make_grey_material("C4P1_Grey_Accent", "#87A1AF", 0.7),
        }
    assignments = {
        "floor": "molded_plastic_steel_blue",
        "seam": "powder_coated_steel",
        "wall": "concrete_resin",
        "frame": "powder_coated_steel",
        "infill": "molded_plastic_graphite",
        "accent": "anodized_aluminum",
        "glass": "frosted_glass",
    }
    result = {key: make_preset_material(preset, MATERIAL_PRESETS_R2[preset], revision=f"C4P1_{look}") for key, preset in assignments.items()}
    for material in result.values():
        material["candidate_scope"] = "common-R2-scoped-look-candidate"
        material["production_material_authority"] = False
    return result


def add_camera(scene: bpy.types.Scene, target=(1.5, 1.5, 0.65)) -> bpy.types.Object:
    data = bpy.data.cameras.new(f"{scene.name}_CameraData")
    camera = bpy.data.objects.new(f"{scene.name}_Camera", data)
    scene.collection.objects.link(camera)
    target_vector = Vector(target)
    direction = Vector(CAMERA_CONTRACT["position_direction"]).normalized()
    camera.location = target_vector + direction * 8.0
    camera.rotation_euler = (target_vector - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = CAMERA_CONTRACT["orthographic_scale"]
    camera["camera_id"] = CAMERA_CONTRACT["camera_id"]
    camera["tile_pixels_1x"] = GLOBAL_CONTRACT["tile_pixels_1x"]
    scene.camera = camera
    return camera


def add_shadowless_rig(scene: bpy.types.Scene, target=(1.5, 1.5, 0.6)) -> None:
    lights = add_common_rig(scene, rig=COMMON_RIG_R2)
    focus = Vector(target)
    translation = Vector((0.5, 1.0, 0.0))
    for light in lights.values():
        light.location += translation
        light.rotation_euler = (focus - light.location).to_track_quat("-Z", "Y").to_euler()
        light.data.use_shadow = False
        light["engine_shadow_boundary"] = "separate-not-rendered"


def configure_scene(name: str, kind: str) -> bpy.types.Scene:
    scene = bpy.data.scenes.new(name)
    configure_main_scene(scene, revision="C4P1_R01", rig=COMMON_RIG_R2)
    scene.render.resolution_x, scene.render.resolution_y = CAMERA_CONTRACT["full_pixels_4x"]
    scene.render.resolution_percentage = 100
    scene["revision_stem"] = REVISION_STEM
    scene["scene_kind"] = kind
    scene["status"] = "visual-gate-candidate-not-approved"
    scene["projection"] = GLOBAL_CONTRACT["projection"]
    scene["tile_pixels_1x"] = GLOBAL_CONTRACT["tile_pixels_1x"]
    scene["wall_height_bu"] = WALL_H
    scene["wall_thickness_bu"] = WALL_T
    scene["floor_authority"] = "C4-A-B"
    scene["wall_authority"] = "C4-B-W1"
    scene["corner_authority"] = "C4-C-K2"
    scene["look_input"] = "common-R2-scoped-not-production"
    scene["engine_shadow"] = "separate-not-rendered"
    scene["runtime_registered"] = False
    scene["catalog_registered"] = False
    scene["production_approved"] = False
    return scene


def add_floor_grid(collection: bpy.types.Collection, materials: dict[str, bpy.types.Material], size=3, offset=(0.0, 0.0)) -> None:
    for y in range(size):
        for x in range(size):
            created = add_floor_module(collection, "B", x, y, materials["floor"], materials["seam"])
            for obj in created:
                obj.location.x += offset[0]
                obj.location.y += offset[1]
                obj["render_pass"] = "base-surface"
                obj["C4A_B_authority_sha256"] = AUTHORITY_INPUTS["C4-A-B"]["sha256"]


def corner_layout(orientation: str) -> dict[str, Any]:
    return {
        "O000": {"post": (3.0, 3.0), "horizontal": ((1.5, 3.0), (3.0, WALL_T, WALL_H)), "vertical": ((3.0, 1.5), (WALL_T, 3.0, WALL_H))},
        "O090": {"post": (0.0, 3.0), "horizontal": ((1.5, 3.0), (3.0, WALL_T, WALL_H)), "vertical": ((0.0, 1.5), (WALL_T, 3.0, WALL_H))},
        "O180": {"post": (0.0, 0.0), "horizontal": ((1.5, 0.0), (3.0, WALL_T, WALL_H)), "vertical": ((0.0, 1.5), (WALL_T, 3.0, WALL_H))},
        "O270": {"post": (3.0, 0.0), "horizontal": ((1.5, 0.0), (3.0, WALL_T, WALL_H)), "vertical": ((3.0, 1.5), (WALL_T, 3.0, WALL_H))},
    }[orientation]


def probe_position(orientation: str) -> tuple[float, float, float]:
    x, y = {
        "O000": (2.15, 2.15),
        "O090": (0.85, 2.15),
        "O180": (0.85, 0.85),
        "O270": (2.15, 0.85),
    }[orientation]
    return (x, y, 0.46)


def create_cutaway_scene(orientation: str, candidate: str) -> bpy.types.Scene:
    name = f"C4P1_CUTAWAY_{orientation}_{candidate}"
    scene = configure_scene(name, "L1-family-front-wall-cutaway-and-segmented-occlusion")
    floor_collection = make_collection(scene, f"{name}_BASE")
    body_collection = make_collection(scene, f"{name}_BODY_SEGMENTS")
    materials = material_set("r2")
    add_floor_grid(floor_collection, materials)
    rule = ORIENTATION_RULES[orientation]
    layout = corner_layout(orientation)
    cut_height = float(CUTAWAY_CANDIDATES[candidate]["front_wall_visible_height_bu"])
    for arm in ("horizontal", "vertical"):
        center_xy, full_size = layout[arm]
        is_front = arm in rule["front_arms"]
        height = cut_height if is_front else WALL_H
        size = (full_size[0], full_size[1], height)
        center = (center_xy[0], center_xy[1], height / 2.0)
        role = f"{'front' if is_front else 'far'}-{arm}-occlusion-segment"
        obj = add_box(body_collection, f"{name}_{arm}", center, size, materials["wall"], role, f"{orientation}-{candidate}-{arm}", 0.018)
        obj["source_boundary"] = "C4-B-W1-1.0x0.18x1.62-BU"
        obj["visible_height_policy_bu"] = height
        obj["depth_anchor_role"] = f"{arm}-segment-anchor"
    post_x, post_y = layout["post"]
    post_front = bool(rule["front_arms"])
    post_height = cut_height if post_front else WALL_H
    post_obj = add_box(
        body_collection,
        f"{name}_K2_Post",
        (post_x, post_y, post_height / 2.0),
        (POST, POST, post_height),
        materials["frame"],
        "joint-post-front" if post_front else "joint-post-far",
        f"{orientation}-{candidate}-k2-post",
        0.018,
    )
    post_obj["source_corner"] = "C4-C-K2-0.22-BU-post"
    probe = add_box(body_collection, f"{name}_InteriorProbe", probe_position(orientation), (0.54, 0.54, 0.92), materials["infill"], "interior-probe", f"{orientation}-{candidate}-probe", 0.04)
    probe["probe_between_segments"] = orientation in ("O090", "O270")
    scene["orientation"] = orientation
    scene["cutaway_candidate"] = candidate
    scene["front_arms"] = rule["front_arms"]
    scene["far_arms"] = rule["far_arms"]
    scene["deterministic_segment_order"] = rule["segment_order"]
    scene["front_visible_height_bu"] = cut_height
    scene["single_anchor_sufficient"] = orientation in ("O000", "O180") and candidate == "F0"
    scene["segmented_runtime_implemented"] = False
    add_camera(scene)
    add_shadowless_rig(scene)
    return scene


def add_wall_opening_module(
    collection: bpy.types.Collection,
    origin: tuple[float, float],
    module_id: str,
    kind: str,
    materials: dict[str, bpy.types.Material],
) -> list[bpy.types.Object]:
    x0, y0 = origin
    made: list[bpy.types.Object] = []
    if kind == "door":
        spec = FUNCTIONAL_MODULES["D1"]
        opening = float(spec["clear_opening_width_bu"])
        opening_h = float(spec["clear_opening_height_bu"])
        pier = (1.0 - opening) / 2.0
        parts = [
            ((x0 + pier / 2, y0 + 0.5, WALL_H / 2), (pier, WALL_T, WALL_H), "left-pier"),
            ((x0 + 1.0 - pier / 2, y0 + 0.5, WALL_H / 2), (pier, WALL_T, WALL_H), "right-pier"),
            ((x0 + 0.5, y0 + 0.5, opening_h + (WALL_H - opening_h) / 2), (opening, WALL_T, WALL_H - opening_h), "header"),
        ]
        for index, (center, size, role) in enumerate(parts):
            made.append(add_box(collection, f"{module_id}_{role}", center, size, materials["wall"], f"door-{role}", f"{module_id}-{index}", 0.015))
        frame = float(spec["frame_face_width_bu"])
        for index, center in enumerate(((x0 + pier, y0 + 0.39, opening_h / 2), (x0 + 1 - pier, y0 + 0.39, opening_h / 2))):
            made.append(add_box(collection, f"{module_id}_frame_{index}", center, (frame, 0.05, opening_h), materials["frame"], "door-frame", f"{module_id}-frame-{index}", 0.008))
        made.append(add_box(collection, f"{module_id}_frame_header", (x0 + 0.5, y0 + 0.39, opening_h - frame / 2), (opening, 0.05, frame), materials["frame"], "door-frame-header", f"{module_id}-frame-header", 0.008))
        made.append(add_box(collection, f"{module_id}_leaf", (x0 + 0.5, y0 + 0.47, opening_h / 2), (opening - 0.05, float(spec["leaf_thickness_bu"]), opening_h - 0.06), materials["infill"], "door-leaf", f"{module_id}-leaf", 0.018))
        made.append(add_box(collection, f"{module_id}_handle", (x0 + 0.74, y0 + 0.42, 0.79), (0.055, 0.045, 0.055), materials["accent"], "door-handle", f"{module_id}-handle", 0.012))
    else:
        spec = FUNCTIONAL_MODULES["N1"]
        opening = float(spec["clear_opening_width_bu"])
        sill = float(spec["sill_height_bu"])
        head = float(spec["head_height_bu"])
        pier = (1.0 - opening) / 2.0
        parts = [
            ((x0 + pier / 2, y0 + 0.5, WALL_H / 2), (pier, WALL_T, WALL_H), "left-pier"),
            ((x0 + 1.0 - pier / 2, y0 + 0.5, WALL_H / 2), (pier, WALL_T, WALL_H), "right-pier"),
            ((x0 + 0.5, y0 + 0.5, sill / 2), (opening, WALL_T, sill), "sill-wall"),
            ((x0 + 0.5, y0 + 0.5, head + (WALL_H - head) / 2), (opening, WALL_T, WALL_H - head), "header"),
        ]
        for index, (center, size, role) in enumerate(parts):
            made.append(add_box(collection, f"{module_id}_{role}", center, size, materials["wall"], f"window-{role}", f"{module_id}-{index}", 0.015))
        frame = float(spec["frame_face_width_bu"])
        glass_h = head - sill
        for index, center in enumerate(((x0 + pier, y0 + 0.39, sill + glass_h / 2), (x0 + 1 - pier, y0 + 0.39, sill + glass_h / 2))):
            made.append(add_box(collection, f"{module_id}_frame_{index}", center, (frame, 0.05, glass_h), materials["frame"], "window-frame", f"{module_id}-frame-{index}", 0.008))
        for role, z in (("sill", sill), ("head", head)):
            made.append(add_box(collection, f"{module_id}_frame_{role}", (x0 + 0.5, y0 + 0.39, z), (opening, 0.05, frame), materials["frame"], f"window-frame-{role}", f"{module_id}-frame-{role}", 0.008))
        glass_material = materials.get("glass", materials["accent"])
        made.append(add_box(collection, f"{module_id}_glass", (x0 + 0.5, y0 + 0.47, sill + glass_h / 2), (opening - 0.05, float(spec["glass_thickness_bu"]), glass_h - 0.05), glass_material, "frosted-window-infill", f"{module_id}-glass", 0.006))
    for obj in made:
        obj["module_candidate"] = module_id
        obj["module_kind"] = kind
    return made


def add_external_corner(collection: bpy.types.Collection, origin: tuple[float, float], materials: dict[str, bpy.types.Material]) -> None:
    x0, y0 = origin
    add_box(collection, "C4P1_E1_Horizontal", (x0 + 0.39, y0 + 0.5, WALL_H / 2), (0.78, WALL_T, WALL_H), materials["wall"], "external-corner-horizontal-arm", "E1-arm-h", 0.018)
    add_box(collection, "C4P1_E1_Vertical", (x0, y0 + 0.11, WALL_H / 2), (WALL_T, 0.78, WALL_H), materials["wall"], "external-corner-vertical-arm", "E1-arm-v", 0.018)
    add_box(collection, "C4P1_E1_Post", (x0, y0 + 0.5, WALL_H / 2), (POST, POST, WALL_H), materials["frame"], "external-corner-post", "E1-post", 0.018)


def add_end_cap(collection: bpy.types.Collection, origin: tuple[float, float], materials: dict[str, bpy.types.Material]) -> None:
    x0, y0 = origin
    add_box(collection, "C4P1_CAP1_Wall", (x0 + 0.39, y0 + 0.5, WALL_H / 2), (0.78, WALL_T, WALL_H), materials["wall"], "wall-end-straight-body", "CAP1-wall", 0.018)
    add_box(collection, "C4P1_CAP1_Cap", (x0 + 0.89, y0 + 0.5, WALL_H / 2), (0.22, WALL_T + 0.04, WALL_H), materials["frame"], "wall-end-cap", "CAP1-cap", 0.018)


def create_modules_scene(look: str) -> bpy.types.Scene:
    name = f"C4P1_MODULES_{look.upper()}"
    scene = configure_scene(name, "functional-and-connection-module-candidates")
    floor_collection = make_collection(scene, f"{name}_BASE")
    body_collection = make_collection(scene, f"{name}_BODY")
    materials = material_set(look)
    positions = {"D1": (0.0, 1.5), "N1": (1.5, 1.5), "E1": (0.0, 0.0), "CAP1": (1.5, 0.0)}
    for module_id, (x, y) in positions.items():
        created = add_floor_module(floor_collection, "B", 0, 0, materials["floor"], materials["seam"])
        for obj in created:
            obj.location.x += x
            obj.location.y += y
            obj["render_pass"] = "base-surface"
            obj["module_reference"] = module_id
        if module_id == "D1":
            add_wall_opening_module(body_collection, (x, y), module_id, "door", materials)
        elif module_id == "N1":
            add_wall_opening_module(body_collection, (x, y), module_id, "window", materials)
        elif module_id == "E1":
            add_external_corner(body_collection, (x, y), materials)
        else:
            add_end_cap(body_collection, (x, y), materials)
    scene["look_variant"] = look
    scene["candidate_modules"] = ["D1-door", "N1-window", "E1-external-corner", "CAP1-wall-end-cap"]
    scene["T_or_cross_junction_created"] = False
    add_camera(scene, target=(1.25, 1.25, 0.65))
    add_shadowless_rig(scene, target=(1.25, 1.25, 0.65))
    return scene


def render_cropped(scene: bpy.types.Scene, output_4x: Path, output_1x: Path) -> dict[str, Any]:
    full = output_4x.with_name(output_4x.stem + "_full-frame" + output_4x.suffix)
    render_scene(scene, full)
    normalize_rgba_png(full)
    crop_rgba(full, output_4x, 0, CAMERA_CONTRACT["crop_top_4x"], *CAMERA_CONTRACT["crop_pixels_4x"])
    downsample_rgba(output_4x, output_1x, 4)
    full.unlink(missing_ok=True)
    return {
        "scene": scene.name,
        "master_4x": str(output_4x),
        "actual_1x": str(output_1x),
        "master_pixels": CAMERA_CONTRACT["crop_pixels_4x"],
        "actual_pixels": CAMERA_CONTRACT["review_pixels_1x"],
        "camera_matrix": flatten_matrix(scene.camera.matrix_world),
        "camera_orthographic_scale": float(scene.camera.data.ortho_scale),
    }


def semantic_scene_manifest() -> dict[str, Any]:
    scenes: dict[str, Any] = {}
    for scene in sorted(bpy.data.scenes, key=lambda item: item.name):
        if scene.camera is None:
            continue
        mesh_objects = []
        for obj in sorted((item for item in scene.objects if item.type == "MESH"), key=lambda item: item.name):
            mesh_objects.append({
                "name": obj.name,
                "role": obj.get("component_role"),
                "stable_instance_id": obj.get("stable_instance_id"),
                "matrix_world": flatten_matrix(obj.matrix_world),
                "dimensions": [round(float(value), 9) for value in obj.dimensions],
                "mesh_digest": mesh_digest(obj),
                "material": obj.data.materials[0].name if obj.data.materials else None,
            })
        scenes[scene.name] = {
            "kind": scene.get("scene_kind"),
            "camera_matrix": flatten_matrix(scene.camera.matrix_world),
            "camera_orthographic_scale": float(scene.camera.data.ortho_scale),
            "mesh_objects": mesh_objects,
        }
    return {"schema_version": 1, "revision": REVISION_STEM, "scenes": scenes}


def main() -> None:
    errors = validate_static_contract()
    if errors:
        raise RuntimeError(f"Static contract errors: {errors}")
    authority_audit = {}
    for authority_id, authority in AUTHORITY_INPUTS.items():
        path = Path(authority["path"])
        actual = sha256(path)
        authority_audit[authority_id] = {"path": str(path), "expected": authority["sha256"], "actual": actual, "unchanged": actual == authority["sha256"]}
    if not all(item["unchanged"] for item in authority_audit.values()):
        raise RuntimeError(f"Authority hash mismatch: {authority_audit}")

    clear_file()
    render_records = {}
    for orientation in ORIENTATION_RULES:
        for candidate in CUTAWAY_CANDIDATES:
            scene = create_cutaway_scene(orientation, candidate)
            render_records[f"cutaway-{orientation}-{candidate}"] = render_cropped(
                scene,
                Path(OUTPUTS[f"cutaway_{orientation}_{candidate}_4x"]),
                Path(OUTPUTS[f"cutaway_{orientation}_{candidate}_1x"]),
            )
    for look in ("greybox", "r2"):
        scene = create_modules_scene(look)
        render_records[f"modules-{look}"] = render_cropped(scene, Path(OUTPUTS[f"modules_{look}_4x"]), Path(OUTPUTS[f"modules_{look}_1x"]))

    for scene in list(bpy.data.scenes):
        if scene.camera is None and len(bpy.data.scenes) > 1:
            bpy.data.scenes.remove(scene)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]))
    bpy.context.view_layer.update()
    manifest = semantic_scene_manifest()
    Path(OUTPUTS["scene_manifest"]).write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    metadata = {
        "schema_version": 1,
        "revision": REVISION_STEM,
        "status": "technical-candidate-visual-gate-pending-not-approved",
        "authority_hash_audit": authority_audit,
        "global_contract": GLOBAL_CONTRACT,
        "camera_contract": CAMERA_CONTRACT,
        "cutaway_candidates": CUTAWAY_CANDIDATES,
        "orientation_rules": ORIENTATION_RULES,
        "depth_contract": DEPTH_CONTRACT,
        "functional_modules": FUNCTIONAL_MODULES,
        "connection_modules": CONNECTION_MODULES,
        "scope_boundary": SCOPE_BOUNDARY,
        "render_records": render_records,
        "recommendation": {
            "cutaway": "F1 segmented low-front cutaway",
            "door": "D1 centered 0.72 BU clear opening candidate",
            "window": "N1 centered 0.62 BU frosted opening candidate",
            "connections": ["E1 external corner", "CAP1 wall end/cap"],
            "junctions": "do not create T/cross; current representative scenes do not prove necessity",
            "approval_required": True,
        },
        "forbidden_outputs_created": {"runtime": False, "catalog": False, "Phaser": False, "full_office": False},
    }
    Path(OUTPUTS["metadata"]).write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"status": "built", "scenes": len(bpy.data.scenes), "renders": len(render_records), "blend": str(OUTPUTS["blend"])}))


if __name__ == "__main__":
    main()
