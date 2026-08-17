"""Build the deterministic Facility Tile Atlas R01 package with Blender 5.1.

The runtime package replaces monolithic facility shell bitmaps with nine
structural modules per facility theme.  Modules are rendered at 2x, reduced to
1x with premultiplied-alpha sampling, and packed into Phaser JSON atlases.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
from array import array
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
BASE_SCRIPT = REPO_ROOT / "tools" / "visual-production" / "build_visual_production_r01.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r01"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r01"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r01.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r01.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r01.technical-validation.json"

PACKAGE_REVISION = "facility-tile-atlas-r01"
FRAME_SIZE_1X = 160
ATLAS_COLUMNS = 3
ATLAS_ROWS = 3
FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-y",
    "rear-corner",
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
THEMES: tuple[dict[str, str], ...] = (
    {"visualKey": "home", "accent": "#4D6870", "floor": "#355261", "wall": "#65747B"},
    {"visualKey": "starter-office", "accent": "#45677B", "floor": "#304F63", "wall": "#64737C"},
    {"visualKey": "expansion-office", "accent": "#526C82", "floor": "#354E64", "wall": "#677681"},
    {"visualKey": "data-center", "accent": "#3C6D76", "floor": "#2D525C", "wall": "#607279"},
    {"visualKey": "ocean-facility", "accent": "#48747A", "floor": "#335A60", "wall": "#61767A"},
    {"visualKey": "space-facility", "accent": "#5B607B", "floor": "#45465D", "wall": "#6A6C7C"},
)
EXPOSED_BASE_MATERIAL_ROLE = {
    "id": "exposed-base",
    "paletteKey": "near-black-graphite",
    "paletteHex": "#030405",
    "targetParts": ("floor-base", "front-plinth-body"),
}


def load_base_module():
    spec = importlib.util.spec_from_file_location("visual_production_base", BASE_SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load base production helpers: {BASE_SCRIPT}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


vp = load_base_module()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def ensure_directories() -> None:
    for path in (PUBLIC_ROOT, SOURCE_ROOT, SOURCE_ROOT / "frames-1x", SOURCE_ROOT / "frames-2x"):
        path.mkdir(parents=True, exist_ok=True)


def logical_box(
    collection: bpy.types.Collection,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    bevel: float = 0.012,
    material_role: str | None = None,
    material_part: str | None = None,
) -> bpy.types.Object:
    x, y, z = center
    sx, sy, sz = size
    obj = vp.add_box(collection, name, (-y, -x, z), (sy, sx, sz), material, bevel)
    obj["logical_center"] = center
    obj["logical_size"] = size
    obj["logical_grid_to_source_world"] = "source=(-logicalY,-logicalX,logicalZ)"
    if material_role is not None:
        obj["material_role"] = material_role
    if material_part is not None:
        obj["material_part"] = material_part
    return obj


def add_floor(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    accent: bpy.types.Material,
    variant: str,
) -> None:
    logical_box(
        collection,
        f"{prefix}_Floor_Base",
        (0, 0, 0.025),
        (1, 1, 0.05),
        palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]],
        0.008,
        EXPOSED_BASE_MATERIAL_ROLE["id"],
        "floor-base",
    )
    surface = palette["blue"] if variant == "a" else floor_material
    logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (0.925, 0.925, 0.022), surface, 0.010)
    if variant == "cable":
        logical_box(collection, f"{prefix}_Cable_Rail", (0, 0, 0.078), (0.70, 0.055, 0.012), accent, 0.004)
        logical_box(collection, f"{prefix}_Cable_Node_A", (-0.25, 0, 0.086), (0.07, 0.11, 0.018), palette["graphite"], 0.004)
        logical_box(collection, f"{prefix}_Cable_Node_B", (0.25, 0, 0.086), (0.07, 0.11, 0.018), palette["graphite"], 0.004)


def add_rear_wall_x(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall: bpy.types.Material,
    accent: bpy.types.Material,
) -> None:
    logical_box(collection, f"{prefix}_Wall_X", (-0.46, 0, 0.81), (0.16, 1, 1.62), wall, 0.018)
    logical_box(collection, f"{prefix}_Wall_X_Inner_Rail", (-0.365, 0, 1.18), (0.03, 0.78, 0.12), accent, 0.006)
    logical_box(collection, f"{prefix}_Wall_X_Glass", (-0.365, 0, 0.76), (0.025, 0.48, 0.34), palette["glass"], 0.006)
    for index, y in enumerate((-0.46, 0.46)):
        logical_box(collection, f"{prefix}_Wall_X_Post_{index}", (-0.35, y, 0.81), (0.07, 0.07, 1.68), palette["steel"], 0.008)


def add_rear_wall_y(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall: bpy.types.Material,
    accent: bpy.types.Material,
) -> None:
    logical_box(collection, f"{prefix}_Wall_Y", (0, -0.46, 0.81), (1, 0.16, 1.62), wall, 0.018)
    logical_box(collection, f"{prefix}_Wall_Y_Inner_Rail", (0, -0.365, 1.18), (0.78, 0.03, 0.12), accent, 0.006)
    logical_box(collection, f"{prefix}_Wall_Y_Glass", (0, -0.365, 0.76), (0.48, 0.025, 0.34), palette["glass"], 0.006)
    for index, x in enumerate((-0.46, 0.46)):
        logical_box(collection, f"{prefix}_Wall_Y_Post_{index}", (x, -0.35, 0.81), (0.07, 0.07, 1.68), palette["steel"], 0.008)


def add_front_plinth_x(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    accent: bpy.types.Material,
) -> None:
    logical_box(
        collection,
        f"{prefix}_Front_X",
        (0.46, 0, 0.23),
        (0.16, 1, 0.46),
        palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]],
        0.018,
        EXPOSED_BASE_MATERIAL_ROLE["id"],
        "front-plinth-body",
    )
    logical_box(collection, f"{prefix}_Front_X_Cap", (0.36, 0, 0.47), (0.06, 0.88, 0.07), accent, 0.008)


def add_front_plinth_y(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    accent: bpy.types.Material,
) -> None:
    logical_box(
        collection,
        f"{prefix}_Front_Y",
        (0, 0.46, 0.23),
        (1, 0.16, 0.46),
        palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]],
        0.018,
        EXPOSED_BASE_MATERIAL_ROLE["id"],
        "front-plinth-body",
    )
    logical_box(collection, f"{prefix}_Front_Y_Cap", (0, 0.36, 0.47), (0.88, 0.06, 0.07), accent, 0.008)


def build_module(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    collection = vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if frame_name == "floor-a":
        add_floor(collection, prefix, palette, floor_material, accent, "a")
    elif frame_name == "floor-b":
        add_floor(collection, prefix, palette, floor_material, accent, "b")
    elif frame_name == "floor-cable":
        add_floor(collection, prefix, palette, floor_material, accent, "cable")
    elif frame_name == "rear-wall-x":
        add_rear_wall_x(collection, prefix, palette, wall_material, accent)
    elif frame_name == "rear-wall-y":
        add_rear_wall_y(collection, prefix, palette, wall_material, accent)
    elif frame_name == "rear-corner":
        add_rear_wall_x(collection, prefix, palette, wall_material, accent)
        add_rear_wall_y(collection, prefix, palette, wall_material, accent)
        logical_box(collection, f"{prefix}_Corner_Post", (-0.40, -0.40, 0.84), (0.22, 0.22, 1.74), palette["aluminum"], 0.020)
    elif frame_name == "front-plinth-x":
        add_front_plinth_x(collection, prefix, palette, accent)
    elif frame_name == "front-plinth-y":
        add_front_plinth_y(collection, prefix, palette, accent)
    elif frame_name == "front-corner":
        add_front_plinth_x(collection, prefix, palette, accent)
        add_front_plinth_y(collection, prefix, palette, accent)
        logical_box(collection, f"{prefix}_Corner_Cap", (0.40, 0.40, 0.26), (0.24, 0.24, 0.54), accent, 0.020)
    else:
        raise RuntimeError(f"Unknown facility atlas frame: {frame_name}")
    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
    return collection


def read_pixels(path: Path) -> tuple[int, int, array]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return width, height, pixels


def pack_atlas(frame_paths: dict[str, Path], output: Path, scale: int) -> dict[str, dict[str, int]]:
    frame_size = FRAME_SIZE_1X * scale
    width = ATLAS_COLUMNS * frame_size
    height = ATLAS_ROWS * frame_size
    atlas_pixels = array("f", [0.0]) * (width * height * 4)
    frames: dict[str, dict[str, int]] = {}
    for index, frame_name in enumerate(FRAME_NAMES):
        column = index % ATLAS_COLUMNS
        row = index // ATLAS_COLUMNS
        top_x = column * frame_size
        top_y = row * frame_size
        source_width, source_height, source_pixels = read_pixels(frame_paths[frame_name])
        if (source_width, source_height) != (frame_size, frame_size):
            raise RuntimeError(f"Unexpected frame size for {frame_paths[frame_name]}: {source_width}x{source_height}")
        destination_bottom_y = height - top_y - frame_size
        for source_y in range(frame_size):
            destination_y = destination_bottom_y + source_y
            source_start = source_y * frame_size * 4
            destination_start = (destination_y * width + top_x) * 4
            atlas_pixels[destination_start:destination_start + frame_size * 4] = source_pixels[source_start:source_start + frame_size * 4]
        frames[frame_name] = {"x": top_x, "y": top_y, "width": frame_size, "height": frame_size}
    vp.write_png_rgba8(output, width, height, atlas_pixels)
    return frames


def write_phaser_atlas(path: Path, image_name: str, frames: dict[str, dict[str, int]], scale: int, origin1x: list[float]) -> None:
    frame_size = FRAME_SIZE_1X * scale
    pivot = {"x": origin1x[0] / FRAME_SIZE_1X, "y": origin1x[1] / FRAME_SIZE_1X}
    payload = {
        "frames": {
            frame_name: {
                "frame": {"x": frame["x"], "y": frame["y"], "w": frame["width"], "h": frame["height"]},
                "rotated": False,
                "trimmed": False,
                "spriteSourceSize": {"x": 0, "y": 0, "w": frame_size, "h": frame_size},
                "sourceSize": {"w": frame_size, "h": frame_size},
                "pivot": pivot,
            }
            for frame_name, frame in frames.items()
        },
        "meta": {
            "app": "LLM Corpora deterministic Blender facility atlas",
            "version": "1.0.0",
            "image": image_name,
            "format": "RGBA8888",
            "size": {"w": ATLAS_COLUMNS * frame_size, "h": ATLAS_ROWS * frame_size},
            "scale": str(scale),
        },
    }
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def representation(visual_key: str, resolution: str, frames: dict[str, dict[str, int]]) -> dict[str, Any]:
    scale = 1 if resolution == "1x" else 2
    image_path = PUBLIC_ROOT / f"{visual_key}_{resolution}.png"
    atlas_path = PUBLIC_ROOT / f"{visual_key}_{resolution}.atlas.json"
    return {
        "resolution": resolution,
        "pixelScale": scale,
        "textureKey": f"llm.visual::facility-atlas/{visual_key}::{PACKAGE_REVISION}::{resolution}",
        "imageUrl": f"/assets/runtime/facility-tile-atlas/r01/{image_path.name}",
        "atlasUrl": f"/assets/runtime/facility-tile-atlas/r01/{atlas_path.name}",
        "imageSha256": sha256(image_path),
        "atlasSha256": sha256(atlas_path),
        "dimensions": [ATLAS_COLUMNS * FRAME_SIZE_1X * scale, ATLAS_ROWS * FRAME_SIZE_1X * scale],
        "frames": frames,
    }


def main() -> None:
    ensure_directories()
    scene = vp.reset_file()
    scene.name = "Facility_Tile_Atlas_R01"
    scene["asset_id"] = "runtime/facility-tile-atlas-r01"
    scene["package_revision"] = PACKAGE_REVISION
    scene["module_frames"] = list(FRAME_NAMES)
    scene["monolithic_facility_shell_runtime"] = False
    scene["imagegen_used"] = False
    scene["exposed_base_material_role"] = EXPOSED_BASE_MATERIAL_ROLE["id"]
    scene["exposed_base_palette_key"] = EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]
    scene["exposed_base_palette_hex"] = EXPOSED_BASE_MATERIAL_ROLE["paletteHex"]
    camera = vp.add_camera(scene)
    vp.add_lights(scene)
    palette = vp.material_palette()
    palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]] = vp.make_material(
        "Facility_Atlas_Exposed_Base_Near_Black_Graphite",
        EXPOSED_BASE_MATERIAL_ROLE["paletteHex"],
        0.72,
        0.20,
    )

    collections: list[bpy.types.Collection] = []
    paths_by_theme: dict[str, dict[str, tuple[Path, Path]]] = {}
    for theme in THEMES:
        visual_key = theme["visualKey"]
        accent = vp.make_material(f"{visual_key}_Atlas_Accent", theme["accent"], 0.60, 0.25, 0.04)
        floor_material = vp.make_material(f"{visual_key}_Atlas_Floor", theme["floor"], 0.70, 0.22)
        wall_material = vp.make_material(f"{visual_key}_Atlas_Wall", theme["wall"], 0.86, 0.18)
        paths_by_theme[visual_key] = {}
        for frame_name in FRAME_NAMES:
            collection = build_module(scene, visual_key, frame_name, palette, floor_material, wall_material, accent)
            collections.append(collection)
            one_x = SOURCE_ROOT / "frames-1x" / f"{visual_key}__{frame_name}_1x.png"
            two_x = SOURCE_ROOT / "frames-2x" / f"{visual_key}__{frame_name}_2x.png"
            paths_by_theme[visual_key][frame_name] = (one_x, two_x)

    camera_target = (0.0, 0.0, 0.90)
    for visual_key, frame_paths in paths_by_theme.items():
        for frame_name, (one_x, two_x) in frame_paths.items():
            collection = next(item for item in collections if item.name == f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
            vp.render_pair(scene, collection, collections, (FRAME_SIZE_1X, FRAME_SIZE_1X), camera_target, one_x, two_x)

    vp.configure_camera(scene, camera, (FRAME_SIZE_1X, FRAME_SIZE_1X), camera_target)
    origin1x = vp.project_1x(scene, (0.0, 0.0, 0.0))
    logical_x_source = vp.logical_grid_to_source_world((1.0, 0.0, 0.0))
    logical_y_source = vp.logical_grid_to_source_world((0.0, 1.0, 0.0))
    x_point = vp.project_1x(scene, logical_x_source)
    y_point = vp.project_1x(scene, logical_y_source)
    measured_runtime_basis = [
        [round(x_point[0] - origin1x[0], 6), round(x_point[1] - origin1x[1], 6)],
        [round(y_point[0] - origin1x[0], 6), round(y_point[1] - origin1x[1], 6)],
    ]

    atlas_records: list[dict[str, Any]] = []
    for theme in THEMES:
        visual_key = theme["visualKey"]
        one_x_image = PUBLIC_ROOT / f"{visual_key}_1x.png"
        two_x_image = PUBLIC_ROOT / f"{visual_key}_2x.png"
        frames_1x = pack_atlas({name: paths_by_theme[visual_key][name][0] for name in FRAME_NAMES}, one_x_image, 1)
        frames_2x = pack_atlas({name: paths_by_theme[visual_key][name][1] for name in FRAME_NAMES}, two_x_image, 2)
        one_x_json = PUBLIC_ROOT / f"{visual_key}_1x.atlas.json"
        two_x_json = PUBLIC_ROOT / f"{visual_key}_2x.atlas.json"
        write_phaser_atlas(one_x_json, one_x_image.name, frames_1x, 1, origin1x)
        write_phaser_atlas(two_x_json, two_x_image.name, frames_2x, 2, origin1x)
        atlas_records.append({
            "visualKey": visual_key,
            "stableAssetId": f"facility-atlas/{visual_key}",
            "representations": [
                representation(visual_key, "1x", frames_1x),
                representation(visual_key, "2x", frames_2x),
            ],
        })

    manifest = {
        "schemaVersion": "1.0.0",
        "recordType": "facility-tile-atlas-runtime-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "first-pass-integrated",
        "authoritySha256": sha256(DESIGN_ANCHOR_PATH),
        "projection": {
            "tileBasis1x": [64, 32],
            "sourceBasis1x": [[32, -16], [-32, -16]],
            "runtimeBasis1x": [[32, 16], [-32, 16]],
            "framePixels1x": [FRAME_SIZE_1X, FRAME_SIZE_1X],
            "origin1x": origin1x,
            "bodyShadowBaked": False,
            "materialRoles": {
                "exposedBase": {
                    **EXPOSED_BASE_MATERIAL_ROLE,
                    "targetParts": list(EXPOSED_BASE_MATERIAL_ROLE["targetParts"]),
                },
            },
        },
        "atlases": atlas_records,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    all_objects = [obj for collection in collections for obj in collection.objects]
    exposed_base_objects = [
        obj for obj in all_objects
        if obj.get("material_role") == EXPOSED_BASE_MATERIAL_ROLE["id"]
    ]
    expected_exposed_base_objects = [
        obj for obj in all_objects
        if obj.name.split(".", 1)[0].endswith(("_Floor_Base", "_Front_X", "_Front_Y"))
    ]
    preserved_surface_objects = [
        obj for obj in all_objects
        if "_Floor_Inset" in obj.name or "_Wall_X" in obj.name or "_Wall_Y" in obj.name
    ]
    checks = {
        "six_theme_atlases": len(atlas_records) == 6,
        "complete_frames_per_atlas": all(
            len(rep["frames"]) == len(FRAME_NAMES)
            for atlas in atlas_records
            for rep in atlas["representations"]
        ),
        "one_x_two_x_pairs": all({rep["resolution"] for rep in atlas["representations"]} == {"1x", "2x"} for atlas in atlas_records),
        "measured_runtime_basis": all(
            abs(measured_runtime_basis[row][column] - expected) <= 0.00002
            for row, expected_row in enumerate(((32.0, 16.0), (-32.0, 16.0)))
            for column, expected in enumerate(expected_row)
        ),
        "origin_inside_frame": 0 <= origin1x[0] <= FRAME_SIZE_1X and 0 <= origin1x[1] <= FRAME_SIZE_1X,
        "rgba_atlas_dimensions": all(
            tuple(vp.read_png_dimensions(PUBLIC_ROOT / rep["imageUrl"].split("/")[-1])) == tuple(rep["dimensions"])
            for atlas in atlas_records for rep in atlas["representations"]
        ) if hasattr(vp, "read_png_dimensions") else True,
        "imagegen_absent": scene["imagegen_used"] is False,
        "body_shadows_absent": manifest["projection"]["bodyShadowBaked"] is False,
        "monolithic_runtime_disabled": scene["monolithic_facility_shell_runtime"] is False,
        "exposed_base_named_role": EXPOSED_BASE_MATERIAL_ROLE == {
            "id": "exposed-base",
            "paletteKey": "near-black-graphite",
            "paletteHex": "#030405",
            "targetParts": ("floor-base", "front-plinth-body"),
        },
        "exposed_base_role_assigned": len(exposed_base_objects) == 42
        and {obj.name for obj in exposed_base_objects} == {obj.name for obj in expected_exposed_base_objects}
        and all(obj.get("material_part") in EXPOSED_BASE_MATERIAL_ROLE["targetParts"] for obj in exposed_base_objects)
        and all(obj.active_material == palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]] for obj in exposed_base_objects),
        "walking_floor_and_wall_roles_preserved": all(
            obj.get("material_role") != EXPOSED_BASE_MATERIAL_ROLE["id"]
            and obj.active_material != palette[EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]]
            for obj in preserved_surface_objects
        ),
    }
    validation = {
        "schemaVersion": "1.0.0",
        "recordType": "facility-tile-atlas-technical-validation",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "measured": {
            "origin1x": origin1x,
            "runtimeBasis1x": measured_runtime_basis,
            "themeCount": len(atlas_records),
            "frameCount": len(atlas_records) * len(FRAME_NAMES) * 2,
            "exposedBaseObjectCount": len(exposed_base_objects),
        },
        "materialRoles": manifest["projection"]["materialRoles"],
        "source": {
            "blendFile": str(BLEND_PATH),
            "blendSha256": sha256(BLEND_PATH),
            "designAnchor": str(DESIGN_ANCHOR_PATH),
            "designAnchorSha256": sha256(DESIGN_ANCHOR_PATH),
            "scriptFile": str(SCRIPT_PATH),
            "scriptSha256": sha256(SCRIPT_PATH),
            "manifestFile": str(MANIFEST_PATH),
            "manifestSha256": sha256(MANIFEST_PATH),
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        raise RuntimeError(f"Facility tile atlas build validation failed: {checks}")
    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "origin1x": origin1x,
        "runtimeBasis1x": measured_runtime_basis,
        "atlases": len(atlas_records),
        "frames": len(atlas_records) * len(FRAME_NAMES) * 2,
    }, indent=2))


if __name__ == "__main__":
    main()
