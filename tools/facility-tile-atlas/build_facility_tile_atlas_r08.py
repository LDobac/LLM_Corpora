"""Build the recessed, atmospheric-depth Facility Tile Atlas R08 package.

R08 preserves R07's beige walls, aligned trim, white perimeter sash, open
two-module glazing, and forest composition. It moves the scenery behind the
wall plane, separates it into four physical depth layers, and adds recessed
window reveals so the exterior reads as space beyond glass rather than a mural.
"""

from __future__ import annotations

import importlib.util
import json
import shutil
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R07_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r07.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r08"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r08"
DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR / "facility-tile-atlas-r08.design-anchor.md"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r08.design-anchor.md"
APPROVED_REFERENCE_PATH = SOURCE_ROOT / "approved-home-office-reference.png"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r08.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r08.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r08.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r08"

WINDOW_FRAME_PLANE_WORLD = -0.452
WINDOW_FOREGROUND_DEPTH_WORLD = -0.580
WINDOW_MIDGROUND_DEPTH_WORLD = -0.690
WINDOW_DISTANT_DEPTH_WORLD = -0.800
WINDOW_SKY_DEPTH_WORLD = -0.910
WINDOW_DEPTH_SPREAD_WORLD = WINDOW_FRAME_PLANE_WORLD - WINDOW_SKY_DEPTH_WORLD
WINDOW_DEPTH_LAYER_COUNT = 4
WINDOW_REVEAL_COMPONENT_COUNT = 6
WINDOW_GROUND_BACKDROP_COUNT = 2
WINDOW_TOP_SASH_CENTER_WORLD = 2.150
WINDOW_TOP_SHADOW_CENTER_WORLD = 2.080
WINDOW_WALL_MOULDING_CENTER_WORLD = 2.280
WINDOW_WALL_MOULDING_HEIGHT_WORLD = 0.080
WINDOW_WALL_MOULDING_LOWER_WORLD = 2.240


def load_r07_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r07_base", R07_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R07 builder: {R07_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r07 = load_r07_builder()
BASE_ADD_HOME_WINDOW = r07.add_home_window_y
BASE_FINALIZE = r07.finalize_r07_contract
HOME_MATERIALS: dict[str, bpy.types.Material] = {}


def home_material(name: str, color: str, roughness: float, specular: float = 0.20) -> bpy.types.Material:
    cached = HOME_MATERIALS.get(name)
    if cached is not None:
        return cached
    material = r07.r01.vp.make_material(f"Home_R08_{name}", color, roughness, specular)
    material["approved_reference"] = str(APPROVED_REFERENCE_PATH)
    HOME_MATERIALS[name] = material
    return material


def replace_material(obj: bpy.types.Object, material: bpy.types.Material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(material)


def feature_number(feature_id: str) -> int:
    try:
        return int(feature_id.rsplit("-", 1)[1])
    except (IndexError, ValueError):
        return 0


def set_scenery_depth(
    obj: bpy.types.Object,
    layer: str,
    logical_depth: float,
    material: bpy.types.Material,
) -> None:
    projection_compensation = WINDOW_FRAME_PLANE_WORLD - logical_depth
    obj.location.x = -logical_depth
    obj.location.y += projection_compensation
    center = obj.get("logical_center")
    if center is not None and len(center) == 3:
        obj["logical_center"] = (
            float(center[0]) - projection_compensation,
            logical_depth,
            float(center[2]),
        )
    start = obj.get("logical_start")
    if start is not None and len(start) == 3:
        obj["logical_start"] = (
            float(start[0]) - projection_compensation,
            logical_depth,
            float(start[2]),
        )
    end = obj.get("logical_end")
    if end is not None and len(end) == 3:
        obj["logical_end"] = (
            float(end[0]) - projection_compensation,
            logical_depth,
            float(end[2]),
        )
    obj["window_scenery_layer"] = layer
    obj["window_scenery_depth_world"] = WINDOW_FRAME_PLANE_WORLD - logical_depth
    obj["window_depth_projection_compensation_world"] = projection_compensation
    replace_material(obj, material)


def add_home_window_y(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    BASE_ADD_HOME_WINDOW(collection, prefix, half)

    for obj in tuple(collection.objects):
        if obj.name.endswith("_Window_Top_Sash"):
            center = obj.get("logical_center")
            if center is None or len(center) != 3:
                raise RuntimeError(f"R08 top sash lacks logical center: {obj.name}")
            obj.location.z = WINDOW_TOP_SASH_CENTER_WORLD
            obj["logical_center"] = (
                float(center[0]),
                float(center[1]),
                WINDOW_TOP_SASH_CENTER_WORLD,
            )

    sky = home_material("Atmospheric_Sky", "#C9DDD7", 0.98, 0.04)
    distant_band = home_material("Atmospheric_Distant_Tree_Line", "#91AA8C", 0.98, 0.04)
    distant_light = home_material("Atmospheric_Distant_Foliage", "#AEC2A4", 0.98, 0.04)
    mid_bark = home_material("Midground_Bark", "#675A43", 0.96, 0.06)
    mid_leaf = home_material("Midground_Foliage", "#78946D", 0.97, 0.05)
    foreground_bark = home_material("Foreground_Bark", "#332419", 0.94, 0.08)
    foreground_leaf = (
        home_material("Foreground_Leaf_Dark", "#2E5937", 0.96, 0.06),
        home_material("Foreground_Leaf_Mid", "#4C774A", 0.96, 0.06),
        home_material("Foreground_Leaf_Light", "#6C8D58", 0.96, 0.06),
    )
    ground_material = home_material("Atmospheric_Forest_Ground", "#7E8D6E", 0.98, 0.04)
    ground = r07.axis_box(
        collection,
        f"{prefix}_Forest_Ground_Backdrop",
        "y",
        WINDOW_FRAME_PLANE_WORLD,
        0,
        0.65,
        0.020,
        r07.HOME_WINDOW_TANGENT_SIZE_WORLD,
        0.90,
        ground_material,
        0.003,
    )
    ground["window_pair_role"] = "forest-ground"
    ground["panorama_feature_id"] = "continuous-ground"
    ground["window_half"] = half
    set_scenery_depth(ground, "distant", WINDOW_DISTANT_DEPTH_WORLD + 0.010, ground_material)

    for obj in tuple(collection.objects):
        role = str(obj.get("window_pair_role", ""))
        feature_id = str(obj.get("panorama_feature_id", ""))
        number = feature_number(feature_id)
        if feature_id == "continuous-sky":
            set_scenery_depth(obj, "sky", WINDOW_SKY_DEPTH_WORLD, sky)
        elif feature_id == "continuous-distant-tree-line":
            set_scenery_depth(obj, "distant", WINDOW_DISTANT_DEPTH_WORLD, distant_band)
        elif role == "forest-distant-canopy":
            set_scenery_depth(obj, "distant", WINDOW_DISTANT_DEPTH_WORLD + 0.018, distant_light)
        elif role == "forest-tree-trunk":
            if number in {2, 4}:
                set_scenery_depth(obj, "midground", WINDOW_MIDGROUND_DEPTH_WORLD, mid_bark)
            else:
                set_scenery_depth(obj, "foreground", WINDOW_FOREGROUND_DEPTH_WORLD, foreground_bark)
        elif role == "forest-branch":
            set_scenery_depth(obj, "foreground", WINDOW_FOREGROUND_DEPTH_WORLD + 0.008, foreground_bark)
        elif role == "forest-canopy":
            if number % 3 == 0:
                set_scenery_depth(obj, "midground", WINDOW_MIDGROUND_DEPTH_WORLD + 0.012, mid_leaf)
            else:
                set_scenery_depth(
                    obj,
                    "foreground",
                    WINDOW_FOREGROUND_DEPTH_WORLD + 0.018,
                    foreground_leaf[number % len(foreground_leaf)],
                )

    reveal = home_material("Recessed_Window_Reveal", "#C8C1B3", 0.88, 0.10)
    reveal_center = (WINDOW_FRAME_PLANE_WORLD + WINDOW_FOREGROUND_DEPTH_WORLD) / 2
    reveal_depth = WINDOW_FRAME_PLANE_WORLD - WINDOW_FOREGROUND_DEPTH_WORLD
    reveal_specs = (
        ("Bottom", 0.0, 0.675, r07.HOME_WINDOW_TANGENT_SIZE_WORLD, 0.040),
        ("Outer", -0.475 if half == "left" else 0.475, 1.400, 0.040, 1.490),
    )
    for edge, along, z, along_size, z_size in reveal_specs:
        obj = r07.axis_box(
            collection,
            f"{prefix}_Window_{edge}_Reveal",
            "y",
            reveal_center,
            along,
            z,
            reveal_depth,
            along_size,
            z_size,
            reveal,
            0.004,
        )
        obj["window_reveal_role"] = edge.lower()
        obj["window_reveal_depth_world"] = reveal_depth
        obj["window_half"] = half

    top_shadow = r07.axis_box(
        collection,
        f"{prefix}_Window_Top_Reveal",
        "y",
        WINDOW_FOREGROUND_DEPTH_WORLD,
        0,
        WINDOW_TOP_SHADOW_CENTER_WORLD,
        0.020,
        r07.HOME_WINDOW_TANGENT_SIZE_WORLD,
        0.050,
        reveal,
        0.004,
    )
    top_shadow["window_reveal_role"] = "top"
    top_shadow["window_reveal_depth_world"] = reveal_depth
    top_shadow["window_half"] = half


def build_module_r08(*args: Any, **kwargs: Any) -> bpy.types.Collection:
    return r07.build_module_r07(*args, **kwargs)


def configure_r08() -> None:
    r07.SCRIPT_PATH = SCRIPT_PATH
    r07.PUBLIC_ROOT = PUBLIC_ROOT
    r07.SOURCE_ROOT = SOURCE_ROOT
    r07.DESIGN_ANCHOR_SOURCE_PATH = DESIGN_ANCHOR_SOURCE_PATH
    r07.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r07.APPROVED_REFERENCE_PATH = APPROVED_REFERENCE_PATH
    r07.BLEND_PATH = BLEND_PATH
    r07.MANIFEST_PATH = MANIFEST_PATH
    r07.VALIDATION_PATH = VALIDATION_PATH
    r07.PACKAGE_REVISION = PACKAGE_REVISION
    r07.HOME_LAYOUT_STYLE = {
        **r07.HOME_LAYOUT_STYLE,
        "variantSeed": "home-depth-forest-r08",
    }
    r07.HOME_WINDOW_TOP_MOULDING_CENTER_WORLD = WINDOW_WALL_MOULDING_CENTER_WORLD
    r07.HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD = WINDOW_WALL_MOULDING_HEIGHT_WORLD
    r07.HOME_MATERIALS = HOME_MATERIALS
    r07.home_material = home_material
    r07.add_home_window_y = add_home_window_y
    r07.configure_r07()
    r07.r02.build_module_r02 = build_module_r08


def finalize_r08_contract() -> dict[str, Any]:
    metrics = BASE_FINALIZE()
    scenery = [obj for obj in bpy.data.objects if obj.get("window_scenery_layer")]
    reveals = [obj for obj in bpy.data.objects if obj.get("window_reveal_role")]
    ground_backdrops = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "forest-ground"]
    layers = {str(obj.get("window_scenery_layer")) for obj in scenery}
    depths = [float(obj.get("window_scenery_depth_world")) for obj in scenery]
    depth_spread = max(depths, default=0.0) - min(depths, default=0.0)
    top_sashes = [obj for obj in bpy.data.objects if obj.name.endswith("_Window_Top_Sash")]
    top_reveals = [obj for obj in reveals if obj.get("window_reveal_role") == "top"]

    def upper_logical_edge(obj: bpy.types.Object) -> float:
        center = obj.get("logical_center")
        size = obj.get("logical_size")
        if center is None or size is None:
            return float("inf")
        return float(center[2]) + float(size[2]) / 2

    top_profile_excess = max(
        (
            max(0.0, upper_logical_edge(obj) - WINDOW_WALL_MOULDING_LOWER_WORLD)
            for obj in top_sashes + top_reveals
        ),
        default=float("inf"),
    )

    scene = bpy.context.scene
    scene.name = "Facility_Tile_Atlas_R08"
    scene["asset_id"] = "runtime/facility-tile-atlas-r08"
    scene["package_revision"] = PACKAGE_REVISION
    scene["home_window_scenery_depth_layer_count"] = len(layers)
    scene["home_window_scenery_depth_spread_world"] = depth_spread
    scene["home_window_reveal_component_count"] = len(reveals)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    validation["checks"].pop("complete_fifteen_frame_r07_atlases", None)
    validation["checks"].pop("r07_raw_srgb_downsample_active", None)
    validation["checks"].update({
        "complete_fifteen_frame_r08_atlases": all(
            len(representation["frames"]) == len(r07.FRAME_NAMES)
            for atlas in json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))["atlases"]
            for representation in atlas["representations"]
        ),
        "r08_raw_srgb_downsample_active": r07.r01.vp.downsample_rgba is r07.r04.downsample_srgb_rgba,
        "home_window_scenery_has_physical_depth": (
            layers == {"sky", "distant", "midground", "foreground"}
            and depth_spread >= 0.30
            and all(depth > 0.0 for depth in depths)
        ),
        "home_window_has_recessed_reveal": (
            len(reveals) == WINDOW_REVEAL_COMPONENT_COUNT
            and {str(obj.get("window_reveal_role")) for obj in reveals} == {"bottom", "top", "outer"}
            and all(float(obj.get("window_reveal_depth_world")) >= 0.12 for obj in reveals)
        ),
        "home_window_exterior_has_ground_fill": len(ground_backdrops) == WINDOW_GROUND_BACKDROP_COUNT,
        "home_window_top_profile_stays_below_wall_moulding": (
            len(top_sashes) == 2
            and len(top_reveals) == 2
            and top_profile_excess == 0.0
        ),
    })
    geometry = validation["measured"]["homeSeamlessGeometry"]
    geometry.update({
        "sceneryDepthLayerCount": len(layers),
        "sceneryDepthSpreadWorld": depth_spread,
        "sceneryBehindWindowPlaneCount": sum(depth > 0.0 for depth in depths),
        "sceneryObjectCount": len(scenery),
        "windowRevealComponentCount": len(reveals),
        "windowRevealDepthWorld": min((float(obj.get("window_reveal_depth_world")) for obj in reveals), default=0.0),
        "windowGroundBackdropCount": len(ground_backdrops),
        "windowTopProfileExcessWorld": top_profile_excess,
    })
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r07.r01.sha256(BLEND_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r07.r01.sha256(SCRIPT_PATH),
        "r07BuilderFile": str(R07_SCRIPT_PATH),
        "r07BuilderSha256": r07.r01.sha256(R07_SCRIPT_PATH),
        "designAnchor": str(DESIGN_ANCHOR_PATH),
        "designAnchorSha256": r07.r01.sha256(DESIGN_ANCHOR_PATH),
        "manifestFile": str(MANIFEST_PATH),
        "manifestSha256": r07.r01.sha256(MANIFEST_PATH),
    })
    validation["status"] = "pass" if all(validation["checks"].values()) else "fail"
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        failed = [name for name, passed in validation["checks"].items() if not passed]
        raise RuntimeError(f"Facility Tile Atlas R08 validation failed: {failed}")
    return metrics


def main() -> None:
    if not DESIGN_ANCHOR_SOURCE_PATH.exists():
        raise RuntimeError(f"Missing R08 design authority: {DESIGN_ANCHOR_SOURCE_PATH}")
    if not r07.r04.APPROVED_REFERENCE_PATH.exists():
        raise RuntimeError(f"Missing approved reference image: {r07.r04.APPROVED_REFERENCE_PATH}")
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)
    shutil.copyfile(r07.r04.APPROVED_REFERENCE_PATH, APPROVED_REFERENCE_PATH)
    configure_r08()
    r07.r02.main()
    metrics = finalize_r08_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r07.r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "depthLayers": WINDOW_DEPTH_LAYER_COUNT,
        "depthSpreadWorld": WINDOW_DEPTH_SPREAD_WORLD,
        "homeSeamlessGeometry": metrics["homeSeamlessGeometry"],
    }, indent=2), flush=True)


if __name__ == "__main__":
    main()
