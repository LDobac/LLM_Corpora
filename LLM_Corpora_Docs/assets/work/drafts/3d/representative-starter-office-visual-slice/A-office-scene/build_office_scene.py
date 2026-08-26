from __future__ import annotations

import json
import math
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene")
MASTER_W = 2048
MASTER_H = 1280
ONE_X_W = 512
ONE_X_H = 320
OFFICE_W = 7
OFFICE_H = 6
REVISION = "R1"
CANONICAL_DIRECTION = Vector((-1.0, -1.0, 0.816496580927726)).normalized()
CANONICAL_ORTHO_PER_256 = 256.0 / (32.0 * math.sqrt(2.0))
SCENE_ORTHO_SCALE = CANONICAL_ORTHO_PER_256 * (ONE_X_W / 256.0)

SOURCE = {
    "bridge": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\integrated-research-workstation-tf\concept-b_bridge-bay-selected_r02.blend"),
    "c1": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\furniture\c1-sofa-2x2\sofa_c1-r02_candidates.blend"),
    "c2": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c2-standalone-coffee-machine-1x1\coffee-machine_c2-r01_candidates.blend"),
    "c3": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\c3-compact-rack-1x1\compact-rack_c3-r01_candidates.blend"),
    "floor": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-a-floor\facility-floor_c4a-r01_candidates.blend"),
    "wall": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_candidates.blend"),
    "corner": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_candidates.blend"),
    "facility": Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\facility-package_c4p2-r01_projection.blend"),
}


def clean_file() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = f"REPRESENTATIVE_STARTER_OFFICE_{REVISION}"
    return scene


def load_collections(path: Path, names: list[str]) -> dict[str, bpy.types.Collection]:
    with bpy.data.libraries.load(str(path), link=False) as (data_from, data_to):
        missing = sorted(set(names) - set(data_from.collections))
        if missing:
            raise RuntimeError(f"Missing collection(s) in {path}: {missing}")
        data_to.collections = names
    return {collection.name: collection for collection in data_to.collections}


def new_group(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def instance(
    group: bpy.types.Collection,
    source_collection: bpy.types.Collection,
    name: str,
    location=(0.0, 0.0, 0.0),
    rotation_z=0.0,
    scale=(1.0, 1.0, 1.0),
) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, None)
    obj.instance_type = "COLLECTION"
    obj.instance_collection = source_collection
    obj.location = location
    obj.rotation_euler[2] = rotation_z
    obj.scale = scale
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.18
    group.objects.link(obj)
    return obj


def srgb_hex(hex_value: str) -> tuple[float, float, float]:
    value = hex_value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) / 255.0 for i in (0, 2, 4))


def setup_world_camera_rig(scene: bpy.types.Scene) -> bpy.types.Object:
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = MASTER_W
    scene.render.resolution_y = MASTER_H
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.use_file_extension = True
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("Common_R2_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (*srgb_hex("#101621"), 1.0)
    background.inputs["Strength"].default_value = 0.18
    scene.world = world

    target = Vector((OFFICE_W / 2.0, OFFICE_H / 2.0, 0.68))
    camera_data = bpy.data.cameras.new("Common_Orthographic_2to1_ExtendedCanvas")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = SCENE_ORTHO_SCALE
    camera = bpy.data.objects.new("Common_Camera_R2_64x32_ExtendedCanvas", camera_data)
    scene.collection.objects.link(camera)
    camera.location = target + CANONICAL_DIRECTION * 18.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera["camera_id"] = "common-camera-r1"
    camera["tile_pixels_1x"] = [64, 32]
    camera["column_vector_pixels_1x"] = [32, -16]
    camera["row_vector_pixels_1x"] = [-32, -16]
    camera["canonical_orthographic_scale_256"] = CANONICAL_ORTHO_PER_256
    camera["extended_canvas_orthographic_scale"] = SCENE_ORTHO_SCALE
    scene.camera = camera

    base_target = Vector((1.0, 0.5, 0.5))
    delta = target - base_target
    light_defs = [
        ("Common_Key_Area", (-3.5, -4.0, 7.0), 850.0, 4.0, "#EAF2FF", "key"),
        ("Common_Fill_Area", (5.0, -1.0, 4.0), 360.0, 3.0, "#D4DFED", "fill"),
        ("Common_Rim_Area", (2.0, 5.0, 5.0), 500.0, 3.0, "#BDD7FF", "rim"),
    ]
    for name, loc, energy, size, color, role in light_defs:
        data = bpy.data.lights.new(name, type="AREA")
        data.energy = energy
        data.shape = "DISK"
        data.size = size
        data.color = srgb_hex(color)
        data.use_shadow = False
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = Vector(loc) + delta
        light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
        light["rig_id"] = "common-rig-r1"
        light["light_role"] = role

    scene["design_anchor_gate"] = "GO"
    scene["production_runtime_gate"] = "NO-GO"
    scene["projection"] = "orthographic-isometric-2to1"
    scene["tile_pixels_1x"] = [64, 32]
    scene["body_alpha"] = "transparent-RGBA"
    scene["architectural_baked_shadow"] = False
    scene["movable_contact_shadow"] = "S2-separate-pass"
    return camera


def project_1x(scene: bpy.types.Scene, world: tuple[float, float, float]) -> list[float]:
    co = world_to_camera_view(scene, scene.camera, Vector(world))
    return [round(co.x * ONE_X_W, 3), round((1.0 - co.y) * ONE_X_H, 3)]


def placement_record(
    scene: bpy.types.Scene,
    instance_id: str,
    kind: str,
    source_path: Path,
    source_collection: str,
    tile_origin: tuple[float, float],
    footprint: tuple[int, int],
    orientation: str,
    notes: str,
) -> dict:
    x, y = tile_origin
    width, height = footprint
    polygon_world = [(x, y, 0.0), (x + width, y, 0.0), (x + width, y + height, 0.0), (x, y + height, 0.0)]
    origin_world = (x + width / 2.0, y + height / 2.0, 0.0)
    depth_world = (x + width, y, 0.0)
    return {
        "instance_id": instance_id,
        "kind": kind,
        "source_blend": str(source_path),
        "source_collection": source_collection,
        "tile_origin": [x, y],
        "footprint_tiles": [width, height],
        "orientation": orientation,
        "footprint_polygon_world": polygon_world,
        "footprint_polygon_px_1x": [project_1x(scene, point) for point in polygon_world],
        "origin_world": list(origin_world),
        "origin_px_1x": project_1x(scene, origin_world),
        "depth_anchor_world": list(depth_world),
        "depth_anchor_px_1x": project_1x(scene, depth_world),
        "notes": notes,
    }


def build() -> tuple[bpy.types.Scene, dict[str, bpy.types.Collection]]:
    ROOT.mkdir(parents=True, exist_ok=True)
    scene = clean_file()
    camera = setup_world_camera_rig(scene)

    loaded = {}
    loaded.update(load_collections(SOURCE["bridge"], ["TF_B_SELECTED_R02_SYSTEM"]))
    loaded.update(load_collections(SOURCE["c1"], ["C1_SOFA_CANONICAL"]))
    loaded.update(load_collections(SOURCE["c2"], ["C2_B_o000"]))
    loaded.update(load_collections(SOURCE["c3"], ["C3_B_o000"]))
    loaded.update(load_collections(SOURCE["floor"], ["C4A_B_SINGLE_GEOMETRY"]))
    loaded.update(load_collections(SOURCE["wall"], ["C4B_W1_O000_SINGLE_WALL_BODY_COMMON_WORLD_DEPTH"]))
    loaded.update(load_collections(SOURCE["corner"], ["C4C_K2_O000_SINGLE_BODY_COMMON_WORLD_DEPTH"]))
    loaded.update(
        load_collections(
            SOURCE["facility"],
            ["C4P2_D1_O000_BODY", "C4P2_N1_O000_BODY", "C4P2_E1_O000_BODY", "C4P2_CAP1_O000_BODY"],
        )
    )

    groups = {
        "floor": new_group(scene, "00_BASE_FLOOR_B"),
        "far": new_group(scene, "10_FAR_FULL_HEIGHT_BOUNDARY"),
        "functional": new_group(scene, "20_FUNCTIONAL_FULL_HEIGHT_MODULES"),
        "front_full": new_group(scene, f"30_FRONT_ORDINARY_W1_FULL_{REVISION}"),
        "front_cut": new_group(scene, "31_FRONT_ORDINARY_W1_CUTAWAY_046"),
        "assets": new_group(scene, "40_INTERIOR_ASSETS"),
        "guides": new_group(scene, "90_GUIDES_NON_RENDER"),
    }
    groups["guides"].hide_render = True

    for y in range(OFFICE_H):
        for x in range(OFFICE_W):
            instance(groups["floor"], loaded["C4A_B_SINGLE_GEOMETRY"], f"Floor_B_{x:02d}_{y:02d}", (x, y, 0))

    wall = loaded["C4B_W1_O000_SINGLE_WALL_BODY_COMMON_WORLD_DEPTH"]
    # Far y boundary, with a one-module gap for N1 window at x=3.
    for x in [0, 1, 2, 4, 5, 6]:
        instance(groups["far"], wall, f"FarY_W1_{x:02d}", (x, OFFICE_H - 1, 0))
    # Far/right x boundary; source wall is rotated around its collection origin.
    for y in range(OFFICE_H):
        instance(groups["far"], wall, f"FarX_W1_{y:02d}", (OFFICE_W + 1, y, 0), math.radians(90))

    # Screen-front ordinary walls: y=0 and x=0. Door occupies y=0 x=[3,4].
    front_horizontal_x = [0, 1, 2, 3, 4, 6]
    for x in front_horizontal_x:
        instance(groups["front_full"], wall, f"FrontY_W1_Full_{x:02d}", (x, -1, 0))
        instance(
            groups["front_cut"],
            wall,
            f"FrontY_W1_Cut_{x:02d}",
            (x, -1, 0),
            scale=(1.0, 1.0, 0.46 / 1.62),
        )
    for y in range(OFFICE_H):
        instance(groups["front_full"], wall, f"FrontX_W1_Full_{y:02d}", (1, y, 0), math.radians(90))
        instance(
            groups["front_cut"],
            wall,
            f"FrontX_W1_Cut_{y:02d}",
            (1, y, 0),
            math.radians(90),
            scale=(1.0, 1.0, 0.46 / 1.62),
        )

    instance(groups["functional"], loaded["C4P2_D1_O000_BODY"], "Door_D1_Fixed", (5.5, 0.0, 0.81))
    instance(groups["functional"], loaded["C4P2_N1_O000_BODY"], "Window_N1", (3.5, OFFICE_H, 0.81))
    instance(groups["functional"], loaded["C4P2_E1_O000_BODY"], "ExternalCorner_E1", (OFFICE_W, 0.0, 0.81))
    instance(groups["functional"], loaded["C4P2_CAP1_O000_BODY"], "EndCap_CAP1", (0.0, OFFICE_H, 0.81))
    instance(
        groups["functional"],
        loaded["C4C_K2_O000_SINGLE_BODY_COMMON_WORLD_DEPTH"],
        "InteriorCorner_K2",
        (OFFICE_W, OFFICE_H, 0.0),
        math.radians(180),
    )

    instance(groups["assets"], loaded["C1_SOFA_CANONICAL"], "C1_Sofa_A_2x2", (0, 3, 0))
    instance(groups["assets"], loaded["TF_B_SELECTED_R02_SYSTEM"], "BridgeBay_Selected_R02_Researcher", (4, 3, 0))
    instance(groups["assets"], loaded["C2_B_o000"], "C2_B_CoffeeMachine_1x1", (1, 1, 0))
    instance(groups["assets"], loaded["C3_B_o000"], "C3_B_CompactRack_1x1", (5, 1, 0))

    # Preserve actual asset footprint and diagnostic origin/depth data as scene custom props.
    bpy.context.view_layer.update()
    placements = [
        placement_record(scene, "furniture/sofa::starter-office::01", "C1 sofa A", SOURCE["c1"], "C1_SOFA_CANONICAL", (0, 3), (2, 2), "o000", "Approved C1 continuous seat/back A; lounge remains unoccupied."),
        placement_record(scene, "furniture/research-seat::starter-office::01", "Bridge Bay + researcher", SOURCE["bridge"], "TF_B_SELECTED_R02_SYSTEM", (4, 3), (2, 2), "o000", "Approved Bridge Bay selected r02 with integrated seated researcher."),
        placement_record(scene, "furniture/coffee-machine::starter-office::01", "C2-B coffee machine", SOURCE["c2"], "C2_B_o000", (1, 1), (1, 1), "o000", "Approved C2-B portal frame."),
        placement_record(scene, "equipment/compact-rack::starter-office::01", "C3-B compact rack", SOURCE["c3"], "C3_B_o000", (5, 1), (1, 1), "o000", "Approved C3-B framed stack; gameplay orientation remains o000."),
    ]
    layout = {
        "schema_version": 1,
        "revision": REVISION,
        "status": "first-pass-design-anchor-visual-slice-not-production-topology-authority",
        "office_tiles": [OFFICE_W, OFFICE_H],
        "canvas_1x": [ONE_X_W, ONE_X_H],
        "canvas_4x_master": [MASTER_W, MASTER_H],
        "projection": {
            "camera_id": "common-camera-r1",
            "direction": list(CANONICAL_DIRECTION),
            "tile_pixels_1x": [64, 32],
            "canonical_reference_ortho_scale_256": CANONICAL_ORTHO_PER_256,
            "extended_canvas_ortho_scale": SCENE_ORTHO_SCALE,
            "note": "The approved camera direction and 64x32 pixel density are unchanged; the orthographic frustum is extended in direct proportion to the 512px gameplay-review canvas.",
        },
        "cutaway": {
            "front_ordinary_wall_visible_height_bu": 0.46,
            "door_window_corner_endcap_height_policy": "retain-original-height",
            "derivation_status": "representative-slice-visual-only-not-pixel-authority",
        },
        "placements": placements,
        "empty_space": {
            "kind": "unoccupied-lounge-and-circulation",
            "tile_region": [[2, 1], [4, 3]],
        },
    }
    (ROOT / f"starter-office_{REVISION}.layout.json").write_text(json.dumps(layout, indent=2), encoding="utf-8")

    scene["layout_json"] = str(ROOT / f"starter-office_{REVISION}.layout.json")
    groups["front_cut"].hide_render = True
    groups["front_full"].hide_render = False
    scene.render.filepath = str(ROOT / f"starter-office_{REVISION}_full-wall_master-4x.png")
    bpy.ops.render.render(write_still=True)

    groups["front_cut"].hide_render = False
    groups["front_full"].hide_render = True
    scene.render.filepath = str(ROOT / f"starter-office_{REVISION}_cutaway_master-4x.png")
    bpy.ops.render.render(write_still=True)

    # Save the review-ready default with cutaway active and both variant collections preserved.
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / f"starter-office_{REVISION}.blend"))
    return scene, groups


if __name__ == "__main__":
    build()
