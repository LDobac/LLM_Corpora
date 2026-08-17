from __future__ import annotations

import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R03_PATH = REPO_ROOT / "tools/personal-pc-desk/build_personal_pc_desk_r03.py"
PROFILE_PATH = HERE / "character_appearance_profiles_r01.py"
SOURCE_ROOT = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r01/sources"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
OUTPUT_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.research-seat-clips.json"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


r03 = load_module("appearance_research_seat_r03", R03_PATH)
profiles = load_module("appearance_research_seat_profiles", PROFILE_PATH)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def append_profile(profile_id: str) -> tuple[bpy.types.Object, bpy.types.Object]:
    source_path = SOURCE_ROOT / f"{profile_id}_sit-work-r01.blend"
    object_names = (f"{profile_id}__Mesh", f"{profile_id}__Rig")
    with bpy.data.libraries.load(str(source_path), link=False) as (source, target):
        missing = [name for name in object_names if name not in source.objects]
        if missing:
            raise RuntimeError(f"{profile_id} source is missing {missing}")
        target.objects = list(object_names)
    loaded = {obj.name: obj for obj in target.objects if obj is not None}
    for obj in loaded.values():
        if not obj.users_collection:
            bpy.context.scene.collection.objects.link(obj)
    mesh = loaded[object_names[0]]
    rig = loaded[object_names[1]]
    for modifier in mesh.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    return mesh, rig


def rotate_actor(mesh: bpy.types.Object, rig: bpy.types.Object, pivot: Vector, degrees: float) -> None:
    rotation = Matrix.Translation(pivot) @ Matrix.Rotation(degrees * 3.141592653589793 / 180.0, 4, "Z") @ Matrix.Translation(-pivot)
    mesh.matrix_world = rotation @ mesh.matrix_world
    rig.matrix_world = rotation @ rig.matrix_world
    bpy.context.view_layer.update()


def representation(profile_id: str, orientation: str, direction: str, frame_index: int, resolution: str, path: Path) -> dict:
    scale = 1 if resolution == "1x" else 2
    return {
        "resolution": resolution,
        "pixelScale": scale,
        "textureKey": f"llm.visual::character/appearance-pool::character-appearance-pool-r01::{profile_id}::sit-work::{orientation}::{direction}::{frame_index:02d}::{resolution}",
        "publicUrl": f"/assets/runtime/character/appearance-pool/r01/{path.name}",
        "sha256": sha256(path),
        "dimensions": [256 * scale, 205 * scale],
    }


def build_clip(profile: dict, orientation: str, direction: str, rotation_degrees: float) -> dict:
    scene, _root = r03.r02.configure_o000_scene()
    for name in r03.APPROVED_G_OBJECTS:
        stale = bpy.data.objects.get(name)
        if stale is not None:
            bpy.data.objects.remove(stale, do_unlink=True)
    mesh, rig = append_profile(profile["id"])
    memberships = r03.vertex_group_indices(mesh)
    station = r03.station_geometry()
    r03.PUBLIC_ROOT = PUBLIC_ROOT
    r03.MASTER_ROOT = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r01/renders/research-seat-master-4x" / profile["id"] / orientation
    frames = []
    for frame_index in range(8):
        scene.frame_set(frame_index + 1)
        r03.apply_work_pose(mesh, rig, memberships, station, frame_index)
        rotate_actor(mesh, rig, Vector(station["fixedSocketsWorldBU"]["seat-surface"]["position"]), rotation_degrees)
        stem = f"{profile['id']}_sit-work-{orientation}-{direction}_{frame_index:02d}"
        output = r03.render_pair(scene, "actor", mesh, stem)
        frames.append({
            "frameIndex": frame_index,
            "representations": [
                representation(profile["id"], orientation, direction, frame_index, "1x", output["1x"]),
                representation(profile["id"], orientation, direction, frame_index, "2x", output["2x"]),
            ],
        })
        rotate_actor(mesh, rig, Vector(station["fixedSocketsWorldBU"]["seat-surface"]["position"]), -rotation_degrees)
    return {"orientation": orientation, "direction": direction, "frames": frames}


def main() -> None:
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    rows = []
    for profile in [row for row in profiles.PROFILES if row["role"] == "researcher-appearance"]:
        print(f"RESEARCH_SEAT_PROFILE {profile['id']}", flush=True)
        rows.append({
            "profileId": profile["id"],
            "clips": [
                build_clip(profile, "o000", "right", -90.0),
                build_clip(profile, "o090", "left", 90.0),
            ],
        })
    OUTPUT_PATH.write_text(json.dumps({
        "schemaVersion": 1,
        "packageRevision": "character-appearance-pool-r01",
        "state": "work",
        "semanticName": "sit-work",
        "actorOnly": True,
        "furnitureMutationAllowed": False,
        "profiles": rows,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"WROTE {OUTPUT_PATH}", flush=True)


if __name__ == "__main__":
    main()
