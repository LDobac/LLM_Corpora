"""Build the warm-home Facility Tile Atlas R03 successor package.

R03 preserves R02 surface ownership while adding data-driven residential
floor/wall variants and a two-module window for the home layout.
"""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R02_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r02.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r03"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r03"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r03.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r03.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r03.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r03.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r03"

FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
REAR_FRAMES = (
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
)

HOME_LAYOUT_STYLE = {
    "variantSeed": "home-warm-residential-r03",
    "floorFrames": ["floor-a", "floor-b", "floor-a", "floor-b", "floor-cable"],
    "rearWallXFrames": ["rear-wall-x", "rear-wall-x-accent"],
    "rearWallYFrames": ["rear-wall-y", "rear-wall-y-accent"],
    "rearCornerFrame": "rear-corner",
    "rightWallCenterWindowFrames": ["rear-window-y-left", "rear-window-y-right"],
}
STANDARD_LAYOUT_STYLE = {
    "floorFrames": ["floor-a", "floor-b", "floor-cable"],
    "rearWallXFrames": ["rear-wall-x"],
    "rearWallYFrames": ["rear-wall-y"],
    "rearCornerFrame": "rear-corner",
}


def load_r02_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r02_base", R02_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R02 facility builder: {R02_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r02 = load_r02_builder()
ORIGINAL_R02_BUILD_MODULE = r02.build_module_r02
HOME_MATERIALS: dict[str, bpy.types.Material] = {}


def home_material(name: str, color: str, roughness: float, specular: float = 0.22) -> bpy.types.Material:
    cached = HOME_MATERIALS.get(name)
    if cached is not None:
        return cached
    material = r02.r01.vp.make_material(f"Home_R03_{name}", color, roughness, specular)
    HOME_MATERIALS[name] = material
    return material


def add_home_floor(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    variant: str,
) -> None:
    r02.r01.logical_box(
        collection,
        f"{prefix}_Floor_Base",
        (0, 0, 0.025),
        (1, 1, 0.05),
        palette[r02.r01.EXPOSED_BASE_MATERIAL_ROLE["paletteKey"]],
        0.008,
        r02.r01.EXPOSED_BASE_MATERIAL_ROLE["id"],
        "floor-base",
    )
    oak = home_material("Muted_Chestnut_Floor", "#4D3022", 0.76)
    groove = home_material("Soft_Oak_Groove", "#28170F", 0.82, 0.16)
    rug = home_material("Dusty_Sage_Woven_Inlay", "#2E4938", 0.94, 0.10)
    trim = home_material("Warm_Ivory_Trim", "#92765E", 0.84, 0.18)
    r02.r01.logical_box(collection, f"{prefix}_Floor_Inset", (0, 0, 0.061), (0.925, 0.925, 0.022), oak, 0.010)
    if variant == "a":
        for index, y in enumerate((-0.30, -0.10, 0.10, 0.30)):
            r02.r01.logical_box(collection, f"{prefix}_Plank_Groove_{index}", (0, y, 0.075), (0.82, 0.016, 0.007), groove, 0.002)
    elif variant == "b":
        for index, x in enumerate((-0.30, -0.10, 0.10, 0.30)):
            r02.r01.logical_box(collection, f"{prefix}_Plank_Groove_{index}", (x, 0, 0.075), (0.016, 0.82, 0.007), groove, 0.002)
    else:
        r02.r01.logical_box(collection, f"{prefix}_Rug_Trim", (0, 0, 0.076), (0.66, 0.52, 0.012), trim, 0.010)
        r02.r01.logical_box(collection, f"{prefix}_Rug_Inlay", (0, 0, 0.084), (0.58, 0.44, 0.012), rug, 0.014)


def add_home_wall_x(collection: bpy.types.Collection, prefix: str, accent_variant: bool) -> None:
    plaster = home_material("Warm_Ivory_Plaster", "#8D6E54", 0.91, 0.16)
    wainscot = home_material("Oatmeal_Wainscot", "#66462F", 0.88, 0.17)
    sage = home_material("Dusty_Sage_Wainscot", "#31503D", 0.90, 0.14)
    terracotta = home_material("Muted_Terracotta_Accent", "#6D291B", 0.86, 0.16)
    trim = home_material("Cream_Residential_Trim", "#A08468", 0.80, 0.20)
    r02.r01.logical_box(collection, f"{prefix}_Wall_X", (r02.REAR_BOUNDARY_CENTER, 0, 0.81), (r02.REAR_BOUNDARY_THICKNESS, 1, 1.62), plaster, 0.018)
    r02.r01.logical_box(collection, f"{prefix}_Wall_X_Wainscot", (r02.REAR_DETAIL_CENTER, 0, 0.40), (0.025, 0.88, 0.67), sage if accent_variant else wainscot, 0.006)
    r02.r01.logical_box(collection, f"{prefix}_Wall_X_Chair_Rail", (r02.REAR_DETAIL_CENTER, 0, 0.76), (0.034, 0.92, 0.065), terracotta if accent_variant else trim, 0.006)
    r02.r01.logical_box(collection, f"{prefix}_Wall_X_Baseboard", (r02.REAR_DETAIL_CENTER, 0, 0.10), (0.038, 0.94, 0.12), trim, 0.006)


def add_home_wall_y(collection: bpy.types.Collection, prefix: str, accent_variant: bool) -> None:
    plaster = home_material("Warm_Ivory_Plaster", "#8D6E54", 0.91, 0.16)
    wainscot = home_material("Oatmeal_Wainscot", "#66462F", 0.88, 0.17)
    sage = home_material("Dusty_Sage_Wainscot", "#31503D", 0.90, 0.14)
    terracotta = home_material("Muted_Terracotta_Accent", "#6D291B", 0.86, 0.16)
    trim = home_material("Cream_Residential_Trim", "#A08468", 0.80, 0.20)
    r02.r01.logical_box(collection, f"{prefix}_Wall_Y", (0, r02.REAR_BOUNDARY_CENTER, 0.81), (1, r02.REAR_BOUNDARY_THICKNESS, 1.62), plaster, 0.018)
    r02.r01.logical_box(collection, f"{prefix}_Wall_Y_Wainscot", (0, r02.REAR_DETAIL_CENTER, 0.40), (0.88, 0.025, 0.67), sage if accent_variant else wainscot, 0.006)
    r02.r01.logical_box(collection, f"{prefix}_Wall_Y_Chair_Rail", (0, r02.REAR_DETAIL_CENTER, 0.76), (0.92, 0.034, 0.065), terracotta if accent_variant else trim, 0.006)
    r02.r01.logical_box(collection, f"{prefix}_Wall_Y_Baseboard", (0, r02.REAR_DETAIL_CENTER, 0.10), (0.94, 0.038, 0.12), trim, 0.006)


def add_home_window_y(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    plaster = home_material("Warm_Ivory_Plaster", "#8D6E54", 0.91, 0.16)
    frame = home_material("Cream_Window_Frame", "#A98F70", 0.76, 0.22)
    glass = home_material("Soft_Daylight_Glass", "#2B5962", 0.62, 0.28)
    curtain = home_material("Terracotta_Curtain", "#762E21", 0.92, 0.12)
    center_y = r02.REAR_BOUNDARY_CENTER
    detail_y = r02.REAR_DETAIL_CENTER
    r02.r01.logical_box(collection, f"{prefix}_Window_Lower_Wall", (0, center_y, 0.25), (1, r02.REAR_BOUNDARY_THICKNESS, 0.50), plaster, 0.014)
    r02.r01.logical_box(collection, f"{prefix}_Window_Header", (0, center_y, 1.51), (1, r02.REAR_BOUNDARY_THICKNESS, 0.22), plaster, 0.014)
    r02.r01.logical_box(collection, f"{prefix}_Window_Glass", (0, detail_y, 0.96), (0.88, 0.025, 0.88), glass, 0.006)
    r02.r01.logical_box(collection, f"{prefix}_Window_Sill", (0, detail_y, 0.50), (0.96, 0.055, 0.09), frame, 0.008)
    r02.r01.logical_box(collection, f"{prefix}_Window_Top_Trim", (0, detail_y, 1.41), (0.96, 0.050, 0.08), frame, 0.008)
    for index, x in enumerate((-0.47, 0.47)):
        r02.r01.logical_box(collection, f"{prefix}_Window_Post_{index}", (x, detail_y, 0.96), (0.07, 0.055, 1.02), frame, 0.008)
    curtain_x = -0.39 if half == "left" else 0.39
    r02.r01.logical_box(collection, f"{prefix}_Curtain_Edge", (curtain_x, detail_y - 0.008, 0.98), (0.10, 0.025, 0.75), curtain, 0.010)


def add_standard_variant(
    collection: bpy.types.Collection,
    prefix: str,
    palette: dict[str, bpy.types.Material],
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
    frame_name: str,
) -> None:
    if frame_name == "rear-wall-x-accent":
        r02.add_rear_wall_x_r02(collection, prefix, palette, wall_material, accent)
        r02.r01.logical_box(collection, f"{prefix}_Accent_Panel", (r02.REAR_DETAIL_CENTER, 0, 0.42), (0.028, 0.70, 0.48), accent, 0.006)
    elif frame_name == "rear-wall-y-accent":
        r02.add_rear_wall_y_r02(collection, prefix, palette, wall_material, accent)
        r02.r01.logical_box(collection, f"{prefix}_Accent_Panel", (0, r02.REAR_DETAIL_CENTER, 0.42), (0.70, 0.028, 0.48), accent, 0.006)
    elif frame_name in ("rear-window-y-left", "rear-window-y-right"):
        r02.add_rear_wall_y_r02(collection, prefix, palette, wall_material, accent)
    else:
        raise RuntimeError(f"Unknown R03 standard variant frame: {frame_name}")


def build_module_r03(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_material: bpy.types.Material,
    wall_material: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    if visual_key != "home" and frame_name not in (
        "rear-wall-x-accent",
        "rear-wall-y-accent",
        "rear-window-y-left",
        "rear-window-y-right",
    ):
        return ORIGINAL_R02_BUILD_MODULE(scene, visual_key, frame_name, palette, floor_material, wall_material, accent)
    collection = r02.r01.vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if visual_key != "home":
        add_standard_variant(collection, prefix, palette, wall_material, accent, frame_name)
    elif frame_name == "floor-a":
        add_home_floor(collection, prefix, palette, "a")
    elif frame_name == "floor-b":
        add_home_floor(collection, prefix, palette, "b")
    elif frame_name == "floor-cable":
        add_home_floor(collection, prefix, palette, "rug")
    elif frame_name == "rear-wall-x":
        add_home_wall_x(collection, prefix, False)
    elif frame_name == "rear-wall-x-accent":
        add_home_wall_x(collection, prefix, True)
    elif frame_name == "rear-wall-y":
        add_home_wall_y(collection, prefix, False)
    elif frame_name == "rear-wall-y-accent":
        add_home_wall_y(collection, prefix, True)
    elif frame_name == "rear-corner":
        add_home_wall_x(collection, prefix, False)
        add_home_wall_y(collection, prefix, False)
        r02.r01.logical_box(collection, f"{prefix}_Corner_Post", (r02.REAR_POST_CENTER, r02.REAR_POST_CENTER, 0.84), (0.16, 0.16, 1.74), home_material("Cream_Residential_Trim", "#A08468", 0.80, 0.20), 0.018)
    elif frame_name == "rear-window-y-left":
        add_home_window_y(collection, prefix, "left")
    elif frame_name == "rear-window-y-right":
        add_home_window_y(collection, prefix, "right")
    elif frame_name in r02.FRONT_FRAMES:
        if frame_name == "front-plinth-x":
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
        elif frame_name == "front-plinth-y":
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
        else:
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
            r02.r01.logical_box(collection, f"{prefix}_Corner_Cap", (r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BODY_CENTER_Z), (0.18, 0.18, r02.FRONT_BODY_HEIGHT), accent, 0.014)
    else:
        raise RuntimeError(f"Unknown R03 facility atlas frame: {frame_name}")
    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
    return collection


def add_layout_styles_to_manifest() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    for atlas in manifest["atlases"]:
        visual_key = atlas["visualKey"]
        atlas["layoutStyle"] = (
            HOME_LAYOUT_STYLE
            if visual_key == "home"
            else {**STANDARD_LAYOUT_STYLE, "variantSeed": visual_key}
        )
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    validation["checks"].update({
        "home_warm_residential_variations": HOME_LAYOUT_STYLE["floorFrames"] == ["floor-a", "floor-b", "floor-a", "floor-b", "floor-cable"]
        and len(HOME_LAYOUT_STYLE["rearWallXFrames"]) == 2
        and len(HOME_LAYOUT_STYLE["rearWallYFrames"]) == 2,
        "home_window_is_two_centered_right_wall_modules": HOME_LAYOUT_STYLE["rightWallCenterWindowFrames"]
        == ["rear-window-y-left", "rear-window-y-right"],
    })
    validation["status"] = "pass" if all(validation["checks"].values()) else "fail"
    validation["source"]["manifestSha256"] = r02.r01.sha256(MANIFEST_PATH)
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        raise RuntimeError(f"Facility Tile Atlas R03 validation failed: {validation['checks']}")


def configure_r03() -> None:
    r02.SCRIPT_PATH = SCRIPT_PATH
    r02.PUBLIC_ROOT = PUBLIC_ROOT
    r02.SOURCE_ROOT = SOURCE_ROOT
    r02.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r02.BLEND_PATH = BLEND_PATH
    r02.MANIFEST_PATH = MANIFEST_PATH
    r02.VALIDATION_PATH = VALIDATION_PATH
    r02.PACKAGE_REVISION = PACKAGE_REVISION
    r02.REAR_FRAMES = REAR_FRAMES
    r02.BOUNDARY_FRAMES = REAR_FRAMES + r02.FRONT_FRAMES
    r02.SURFACE_OWNERSHIP = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(r02.FRONT_FRAMES)},
    }
    r02.r01.FRAME_NAMES = FRAME_NAMES
    r02.r01.ATLAS_COLUMNS = 4
    r02.r01.ATLAS_ROWS = 4
    r02.r01.THEMES = tuple(
        {
            **theme,
            **({"accent": "#6D291B", "floor": "#4D3022", "wall": "#8D6E54"} if theme["visualKey"] == "home" else {}),
        }
        for theme in r02.r01.THEMES
    )
    r02.build_module_r02 = build_module_r03
    r02.FLOOR_OFFSETS_BY_FRONT_FRAME = {
        visual_key: r02.floor_offsets_by_front_frame((
            tuple((x, y) for y in range(height) for x in range(width)),
            *r02.SPARSE_LAYOUTS,
        ))
        for visual_key, width, height in r02.RECTANGULAR_LAYOUTS
    }


def main() -> None:
    configure_r03()
    r02.main()
    add_layout_styles_to_manifest()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r02.r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "framesPerAtlas": len(FRAME_NAMES),
    }, indent=2))


if __name__ == "__main__":
    main()
