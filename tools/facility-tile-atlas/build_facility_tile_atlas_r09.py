"""Build Facility Tile Atlas R09 with a projection-safe seamless window cap."""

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
R08_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r08.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r09"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r09"
DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR / "facility-tile-atlas-r09.design-anchor.md"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r09.design-anchor.md"
APPROVED_REFERENCE_PATH = SOURCE_ROOT / "approved-home-office-reference.png"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r09.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r09.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r09.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r09"
VARIANT_SEED = "home-seamless-window-cap-r09"

WINDOW_TOP_SASH_CENTER_WORLD = 2.000
WINDOW_OUTER_POST_CENTER_WORLD = 1.300
WINDOW_OUTER_POST_HEIGHT_WORLD = 1.470
WINDOW_WHITE_SASH_MAXIMUM_TOP_WORLD = 2.070
WINDOW_WALL_MOULDING_LOWER_WORLD = 2.240
WINDOW_WHITE_SASH_MINIMUM_CLEARANCE_WORLD = 0.170
WINDOW_TOP_SASH_TANGENT_SIZE_WORLD = 1.080
WINDOW_TOP_SASH_INTERNAL_OVERLAP_WORLD = 0.080
WINDOW_TOP_SASH_PERPENDICULAR_CENTER_WORLD = -0.505
WINDOW_TOP_SASH_PERPENDICULAR_SIZE_WORLD = 0.010
WINDOW_WALL_MOULDING_FRONT_WORLD = -0.450
WINDOW_TOP_SASH_MINIMUM_FRONT_CLEARANCE_WORLD = 0.015
WINDOW_HEADER_TANGENT_SIZE_WORLD = 1.000
WINDOW_HEADER_PERPENDICULAR_CENTER_WORLD = -0.505
WINDOW_HEADER_PERPENDICULAR_SIZE_WORLD = 0.010
WINDOW_TOP_MOULDING_TANGENT_SIZE_WORLD = 1.000
WINDOW_SKY_VERTICAL_COMPENSATION_WORLD = 0.320
WINDOW_TOP_REVEAL_CENTER_WORLD = 1.900
WINDOW_TOP_REVEAL_HEIGHT_WORLD = 0.040


def load_r08_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r08_base", R08_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R08 builder: {R08_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r08 = load_r08_builder()
BASE_ADD_HOME_WINDOW = r08.add_home_window_y
BASE_FINALIZE = r08.finalize_r08_contract


def set_logical_vertical_profile(obj: bpy.types.Object, center_z: float, height: float) -> None:
    logical_center = obj.get("logical_center")
    logical_size = obj.get("logical_size")
    if logical_center is None or logical_size is None:
        raise RuntimeError(f"R09 sash lacks logical geometry: {obj.name}")
    previous_height = float(logical_size[2])
    obj.location.z = center_z
    obj.scale.z *= height / previous_height
    obj["logical_center"] = (float(logical_center[0]), float(logical_center[1]), center_z)
    obj["logical_size"] = (float(logical_size[0]), float(logical_size[1]), height)


def set_logical_tangent_size(obj: bpy.types.Object, tangent_size: float) -> None:
    logical_size = obj.get("logical_size")
    if logical_size is None:
        raise RuntimeError(f"R09 sash lacks logical size: {obj.name}")
    previous_size = float(logical_size[0])
    obj.scale.y *= tangent_size / previous_size
    obj["logical_size"] = (tangent_size, float(logical_size[1]), float(logical_size[2]))


def shift_logical_tangent_center(obj: bpy.types.Object, center_x: float) -> None:
    logical_center = obj.get("logical_center")
    if logical_center is None:
        raise RuntimeError(f"R09 sash lacks logical center: {obj.name}")
    obj.location.y = -center_x
    obj["logical_center"] = (center_x, float(logical_center[1]), float(logical_center[2]))


def set_logical_perpendicular_profile(obj: bpy.types.Object, center: float, size: float) -> None:
    logical_center = obj.get("logical_center")
    logical_size = obj.get("logical_size")
    if logical_center is None or logical_size is None:
        raise RuntimeError(f"R09 sash lacks logical depth geometry: {obj.name}")
    previous_size = float(logical_size[1])
    obj.location.x = -center
    obj.scale.x *= size / previous_size
    obj["logical_center"] = (float(logical_center[0]), center, float(logical_center[2]))
    obj["logical_size"] = (float(logical_size[0]), size, float(logical_size[2]))


def remove_bevel_modifiers(obj: bpy.types.Object) -> None:
    for modifier in tuple(obj.modifiers):
        if modifier.type == "BEVEL":
            obj.modifiers.remove(modifier)


def add_home_window_y(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    BASE_ADD_HOME_WINDOW(collection, prefix, half)
    top_moulding_material = next(
        obj.data.materials[0]
        for obj in collection.objects
        if obj.name.endswith("_Window_Top_Moulding") and obj.data.materials
    )
    for obj in tuple(collection.objects):
        if obj.get("panorama_feature_id") == "continuous-sky":
            logical_center = obj.get("logical_center")
            if logical_center is None:
                raise RuntimeError(f"R09 sky lacks logical center: {obj.name}")
            obj.location.z -= WINDOW_SKY_VERTICAL_COMPENSATION_WORLD
            obj["logical_center"] = (
                float(logical_center[0]),
                float(logical_center[1]),
                float(logical_center[2]) - WINDOW_SKY_VERTICAL_COMPENSATION_WORLD,
            )
            obj["window_sky_vertical_compensation_world"] = WINDOW_SKY_VERTICAL_COMPENSATION_WORLD
        elif obj.name.endswith("_Window_Top_Sash"):
            set_logical_vertical_profile(obj, WINDOW_TOP_SASH_CENTER_WORLD, 0.130)
            set_logical_tangent_size(obj, WINDOW_TOP_SASH_TANGENT_SIZE_WORLD)
            shift_logical_tangent_center(
                obj,
                WINDOW_TOP_SASH_INTERNAL_OVERLAP_WORLD / 2
                if half == "left"
                else -WINDOW_TOP_SASH_INTERNAL_OVERLAP_WORLD / 2,
            )
            set_logical_perpendicular_profile(
                obj,
                WINDOW_TOP_SASH_PERPENDICULAR_CENTER_WORLD,
                WINDOW_TOP_SASH_PERPENDICULAR_SIZE_WORLD,
            )
            remove_bevel_modifiers(obj)
        elif obj.name.endswith("_Window_Outer_Post"):
            set_logical_vertical_profile(obj, WINDOW_OUTER_POST_CENTER_WORLD, WINDOW_OUTER_POST_HEIGHT_WORLD)
            set_logical_perpendicular_profile(
                obj,
                WINDOW_TOP_SASH_PERPENDICULAR_CENTER_WORLD,
                WINDOW_TOP_SASH_PERPENDICULAR_SIZE_WORLD,
            )
            remove_bevel_modifiers(obj)
        elif obj.name.endswith("_Window_Header"):
            set_logical_tangent_size(obj, WINDOW_HEADER_TANGENT_SIZE_WORLD)
            set_logical_perpendicular_profile(
                obj,
                WINDOW_HEADER_PERPENDICULAR_CENTER_WORLD,
                WINDOW_HEADER_PERPENDICULAR_SIZE_WORLD,
            )
            remove_bevel_modifiers(obj)
            r08.replace_material(obj, top_moulding_material)
        elif obj.name.endswith("_Window_Top_Moulding"):
            set_logical_tangent_size(obj, WINDOW_TOP_MOULDING_TANGENT_SIZE_WORLD)
            remove_bevel_modifiers(obj)
        elif obj.get("window_reveal_role") == "top":
            set_logical_vertical_profile(obj, WINDOW_TOP_REVEAL_CENTER_WORLD, WINDOW_TOP_REVEAL_HEIGHT_WORLD)
            remove_bevel_modifiers(obj)


def build_module_r09(*args: Any, **kwargs: Any) -> bpy.types.Collection:
    return r08.r07.build_module_r07(*args, **kwargs)


def configure_r09() -> None:
    r08.SCRIPT_PATH = SCRIPT_PATH
    r08.PUBLIC_ROOT = PUBLIC_ROOT
    r08.SOURCE_ROOT = SOURCE_ROOT
    r08.DESIGN_ANCHOR_SOURCE_PATH = DESIGN_ANCHOR_SOURCE_PATH
    r08.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r08.APPROVED_REFERENCE_PATH = APPROVED_REFERENCE_PATH
    r08.BLEND_PATH = BLEND_PATH
    r08.MANIFEST_PATH = MANIFEST_PATH
    r08.VALIDATION_PATH = VALIDATION_PATH
    r08.PACKAGE_REVISION = PACKAGE_REVISION
    r08.WINDOW_TOP_SASH_CENTER_WORLD = WINDOW_TOP_SASH_CENTER_WORLD
    r08.configure_r08()
    r08.r07.HOME_LAYOUT_STYLE = {**r08.r07.HOME_LAYOUT_STYLE, "variantSeed": VARIANT_SEED}
    r08.r07.add_home_window_y = add_home_window_y
    r08.r07.r02.build_module_r02 = build_module_r09


def upper_logical_edge(obj: bpy.types.Object) -> float:
    center = obj.get("logical_center")
    size = obj.get("logical_size")
    if center is None or size is None:
        return float("inf")
    return float(center[2]) + float(size[2]) / 2


def finalize_r09_contract() -> dict[str, Any]:
    metrics = BASE_FINALIZE()
    white_sashes = [obj for obj in bpy.data.objects if obj.get("window_sash_role")]
    maximum_top = max((upper_logical_edge(obj) for obj in white_sashes), default=float("inf"))
    clearance = WINDOW_WALL_MOULDING_LOWER_WORLD - maximum_top
    top_sashes = [obj for obj in white_sashes if obj.name.endswith("_Window_Top_Sash")]
    outer_posts = [obj for obj in white_sashes if obj.name.endswith("_Window_Outer_Post")]
    window_headers = [obj for obj in bpy.data.objects if obj.name.endswith("_Window_Header")]
    window_top_mouldings = [obj for obj in bpy.data.objects if obj.name.endswith("_Window_Top_Moulding")]
    top_reveals = [obj for obj in bpy.data.objects if obj.get("window_reveal_role") == "top"]
    top_reveal_maximum_top = max((upper_logical_edge(obj) for obj in top_reveals), default=float("inf"))
    internal_overlap = max(
        (max(0.0, float(obj["logical_size"][0]) - 1.0) for obj in top_sashes),
        default=float("inf"),
    )
    tangent_overscan = max(
        (
            max(0.0, -0.5 - (float(obj["logical_center"][0]) - float(obj["logical_size"][0]) / 2))
            if obj.get("window_half") == "left"
            else max(0.0, (float(obj["logical_center"][0]) + float(obj["logical_size"][0]) / 2) - 0.5)
            for obj in top_sashes
        ),
        default=float("inf"),
    )
    sash_front = max(
        (float(obj["logical_center"][1]) + float(obj["logical_size"][1]) / 2 for obj in top_sashes + outer_posts),
        default=float("inf"),
    )
    front_clearance = WINDOW_WALL_MOULDING_FRONT_WORLD - sash_front
    white_upper_bevel_count = sum(
        modifier.type == "BEVEL"
        for obj in top_sashes + outer_posts
        for modifier in obj.modifiers
    )
    white_upper_depth = max(
        (float(obj["logical_size"][1]) for obj in top_sashes + outer_posts),
        default=float("inf"),
    )
    header_overscan = max(
        (max(0.0, float(obj["logical_size"][0]) - WINDOW_HEADER_TANGENT_SIZE_WORLD) for obj in window_headers),
        default=float("inf"),
    )
    header_bevel_count = sum(
        modifier.type == "BEVEL"
        for obj in window_headers
        for modifier in obj.modifiers
    )
    header_depth = max(
        (float(obj["logical_size"][1]) for obj in window_headers),
        default=float("inf"),
    )
    moulding_overscan = max(
        (max(0.0, float(obj["logical_size"][0]) - WINDOW_TOP_MOULDING_TANGENT_SIZE_WORLD) for obj in window_top_mouldings),
        default=float("inf"),
    )
    moulding_bevel_count = sum(
        modifier.type == "BEVEL"
        for obj in window_top_mouldings
        for modifier in obj.modifiers
    )
    header_uses_moulding_material = all(
        obj.data.materials
        and window_top_mouldings
        and obj.data.materials[0] == window_top_mouldings[0].data.materials[0]
        for obj in window_headers
    )
    sky_backdrops = [obj for obj in bpy.data.objects if obj.get("panorama_feature_id") == "continuous-sky"]
    sky_compensation = min(
        (float(obj.get("window_sky_vertical_compensation_world", 0.0)) for obj in sky_backdrops),
        default=0.0,
    )
    sash_is_safe = (
        len(white_sashes) == 6
        and maximum_top <= WINDOW_WHITE_SASH_MAXIMUM_TOP_WORLD + 1e-9
        and clearance >= WINDOW_WHITE_SASH_MINIMUM_CLEARANCE_WORLD - 1e-9
        and len(top_sashes) == 2
        and len(outer_posts) == 2
        and tangent_overscan == 0.0
        and front_clearance >= WINDOW_TOP_SASH_MINIMUM_FRONT_CLEARANCE_WORLD - 1e-9
        and white_upper_bevel_count == 0
        and abs(white_upper_depth - WINDOW_TOP_SASH_PERPENDICULAR_SIZE_WORLD) <= 1e-9
        and len(window_headers) == 2
        and header_overscan == 0.0
        and header_bevel_count == 0
        and abs(header_depth - WINDOW_HEADER_PERPENDICULAR_SIZE_WORLD) <= 1e-9
        and len(window_top_mouldings) == 2
        and moulding_overscan == 0.0
        and moulding_bevel_count == 0
        and header_uses_moulding_material
        and len(sky_backdrops) == 2
        and sky_compensation >= WINDOW_SKY_VERTICAL_COMPENSATION_WORLD
        and len(top_reveals) == 2
        and top_reveal_maximum_top <= 1.920 + 1e-9
    )

    scene = bpy.context.scene
    scene.name = "Facility_Tile_Atlas_R09"
    scene["asset_id"] = "runtime/facility-tile-atlas-r09"
    scene["package_revision"] = PACKAGE_REVISION
    scene["home_window_white_sash_maximum_top_world"] = maximum_top
    scene["home_window_white_sash_top_clearance_world"] = clearance
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    checks = validation["checks"]
    checks["complete_fifteen_frame_r09_atlases"] = all(
        len(representation["frames"]) == len(r08.r07.FRAME_NAMES)
        for atlas in json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))["atlases"]
        for representation in atlas["representations"]
    )
    checks["r09_raw_srgb_downsample_active"] = r08.r07.r01.vp.downsample_rgba is r08.r07.r04.downsample_srgb_rgba
    checks["home_window_white_sash_stays_visually_below_wall_moulding"] = sash_is_safe
    geometry = validation["measured"]["homeSeamlessGeometry"]
    geometry.update({
        "windowWhiteSashMaximumTopWorld": maximum_top,
        "windowWhiteSashTopClearanceWorld": clearance,
        "windowTopSashTangentOverscanWorld": tangent_overscan,
        "windowTopSashInternalOverlapWorld": internal_overlap,
        "windowTopSashFrontPlaneClearanceWorld": front_clearance,
        "windowWhiteUpperBevelModifierCount": white_upper_bevel_count,
        "windowWhiteUpperDepthWorld": white_upper_depth,
        "windowHeaderTangentOverscanWorld": header_overscan,
        "windowHeaderBevelModifierCount": header_bevel_count,
        "windowHeaderDepthWorld": header_depth,
        "windowTopMouldingTangentOverscanWorld": moulding_overscan,
        "windowTopMouldingBevelModifierCount": moulding_bevel_count,
        "windowHeaderUsesTopMouldingMaterial": header_uses_moulding_material,
        "windowSkyVerticalCompensationWorld": sky_compensation,
        "windowSkyBackdropCount": len(sky_backdrops),
        "windowTopRevealMaximumTopWorld": top_reveal_maximum_top,
    })
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r08.r07.r01.sha256(BLEND_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r08.r07.r01.sha256(SCRIPT_PATH),
        "r08BuilderFile": str(R08_SCRIPT_PATH),
        "r08BuilderSha256": r08.r07.r01.sha256(R08_SCRIPT_PATH),
        "designAnchor": str(DESIGN_ANCHOR_PATH),
        "designAnchorSha256": r08.r07.r01.sha256(DESIGN_ANCHOR_PATH),
        "manifestFile": str(MANIFEST_PATH),
        "manifestSha256": r08.r07.r01.sha256(MANIFEST_PATH),
    })
    validation["status"] = "pass" if all(checks.values()) else "fail"
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        failed = [name for name, passed in checks.items() if not passed]
        raise RuntimeError(f"Facility Tile Atlas R09 validation failed: {failed}")
    return metrics


def main() -> None:
    if not DESIGN_ANCHOR_SOURCE_PATH.exists():
        raise RuntimeError(f"Missing R09 design authority: {DESIGN_ANCHOR_SOURCE_PATH}")
    if not r08.r07.r04.APPROVED_REFERENCE_PATH.exists():
        raise RuntimeError(f"Missing approved reference image: {r08.r07.r04.APPROVED_REFERENCE_PATH}")
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)
    shutil.copyfile(r08.r07.r04.APPROVED_REFERENCE_PATH, APPROVED_REFERENCE_PATH)
    configure_r09()
    r08.r07.r02.main()
    metrics = finalize_r09_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": r08.r07.r01.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "windowWhiteSashMaximumTopWorld": bpy.context.scene["home_window_white_sash_maximum_top_world"],
        "windowWhiteSashTopClearanceWorld": bpy.context.scene["home_window_white_sash_top_clearance_world"],
        "homeSeamlessGeometry": metrics["homeSeamlessGeometry"],
    }, indent=2), flush=True)


if __name__ == "__main__":
    main()
