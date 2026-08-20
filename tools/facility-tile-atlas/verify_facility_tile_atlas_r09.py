"""Independently verify the projection-safe seamless R09 window cap."""

from __future__ import annotations

import importlib.util
import json
import os
import sys
from pathlib import Path

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R08_VERIFIER_PATH = SCRIPT_DIR / "verify_facility_tile_atlas_r08.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r09"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r09"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r09.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r09.technical-validation.json"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r09.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r09.blend"
MAXIMUM_SASH_TOP_WORLD = 2.070
MINIMUM_SASH_CLEARANCE_WORLD = 0.170
MOULDING_LOWER_WORLD = 2.240


def load_r08_verifier():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r08_verifier", R08_VERIFIER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R08 verifier: {R08_VERIFIER_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r08 = load_r08_verifier()


def configure_r09() -> None:
    r08.configure_r08()
    r08.PUBLIC_ROOT = PUBLIC_ROOT
    r08.SOURCE_ROOT = SOURCE_ROOT
    r08.MANIFEST_PATH = MANIFEST_PATH
    r08.VALIDATION_PATH = VALIDATION_PATH
    r08.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r08.BLEND_PATH = BLEND_PATH
    r08.r07.verifier.SCRIPT_PATH = SCRIPT_PATH
    r08.r07.verifier.PACKAGE_REVISION = "facility-tile-atlas-r09"
    r08.r07.verifier.PUBLIC_REVISION = "r09"
    r08.r07.verifier.BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r09.py"
    r08.r07.verifier.PUBLIC_ROOT = PUBLIC_ROOT
    r08.r07.verifier.SOURCE_ROOT = SOURCE_ROOT
    r08.r07.verifier.MANIFEST_PATH = MANIFEST_PATH
    r08.r07.verifier.VALIDATION_PATH = VALIDATION_PATH
    r08.r07.verifier.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r08.r07.verifier.BLEND_PATH = BLEND_PATH


def upper_logical_edge(obj: bpy.types.Object) -> float:
    center = obj.get("logical_center")
    size = obj.get("logical_size")
    if center is None or size is None:
        return float("inf")
    return float(center[2]) + float(size[2]) / 2


def verify_r09_geometry() -> dict[str, object]:
    base = r08.verify_r08_geometry()
    errors = [error for error in base["errors"] if error != "blend package revision"]
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    geometry = validation["measured"]["homeSeamlessGeometry"]
    white_sashes = [obj for obj in bpy.data.objects if obj.get("window_sash_role")]
    maximum_top = max((upper_logical_edge(obj) for obj in white_sashes), default=float("inf"))
    clearance = MOULDING_LOWER_WORLD - maximum_top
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
    front_clearance = -0.450 - sash_front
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
        (max(0.0, float(obj["logical_size"][0]) - 1.0) for obj in window_headers),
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
        (max(0.0, float(obj["logical_size"][0]) - 1.0) for obj in window_top_mouldings),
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
    if len(white_sashes) != 6:
        errors.append(f"white sash component count {len(white_sashes)}")
    if maximum_top > MAXIMUM_SASH_TOP_WORLD + 1e-9:
        errors.append(f"white sash top {maximum_top}")
    if clearance < MINIMUM_SASH_CLEARANCE_WORLD - 1e-9:
        errors.append(f"white sash clearance {clearance}")
    if len(top_sashes) != 2 or tangent_overscan != 0.0:
        errors.append(f"top sash tangent overscan {tangent_overscan}")
    if abs(internal_overlap - 0.080) > 1e-9:
        errors.append(f"top sash internal overlap {internal_overlap}")
    if len(outer_posts) != 2:
        errors.append(f"outer post count {len(outer_posts)}")
    if front_clearance < 0.015 - 1e-9:
        errors.append(f"top sash front plane clearance {front_clearance}")
    if white_upper_bevel_count != 0:
        errors.append(f"white upper sash bevel modifiers {white_upper_bevel_count}")
    if abs(white_upper_depth - 0.010) > 1e-9:
        errors.append(f"white upper sash depth {white_upper_depth}")
    if len(window_headers) != 2 or header_overscan != 0.0:
        errors.append(f"window header tangent overscan {header_overscan}")
    if header_bevel_count != 0:
        errors.append(f"window header bevel modifiers {header_bevel_count}")
    if abs(header_depth - 0.010) > 1e-9:
        errors.append(f"window header depth {header_depth}")
    if len(window_top_mouldings) != 2 or moulding_overscan != 0.0:
        errors.append(f"window top moulding tangent overscan {moulding_overscan}")
    if moulding_bevel_count != 0:
        errors.append(f"window top moulding bevel modifiers {moulding_bevel_count}")
    if not header_uses_moulding_material:
        errors.append("window header material")
    if len(sky_backdrops) != 2 or sky_compensation < 0.300:
        errors.append(f"window sky vertical compensation {sky_compensation}")
    if len(top_reveals) != 2 or top_reveal_maximum_top > 1.920 + 1e-9:
        errors.append(f"window top reveal maximum top {top_reveal_maximum_top}")
    if abs(float(geometry.get("windowWhiteSashMaximumTopWorld", -1.0)) - maximum_top) > 1e-9:
        errors.append("measured white sash maximum top")
    if abs(float(geometry.get("windowWhiteSashTopClearanceWorld", -1.0)) - clearance) > 1e-9:
        errors.append("measured white sash clearance")
    if float(geometry.get("windowTopSashTangentOverscanWorld", -1.0)) != tangent_overscan:
        errors.append("measured top sash tangent overscan")
    if abs(float(geometry.get("windowTopSashInternalOverlapWorld", -1.0)) - internal_overlap) > 1e-9:
        errors.append("measured top sash internal overlap")
    if abs(float(geometry.get("windowTopSashFrontPlaneClearanceWorld", -1.0)) - front_clearance) > 1e-9:
        errors.append("measured top sash front plane clearance")
    if int(geometry.get("windowWhiteUpperBevelModifierCount", -1)) != white_upper_bevel_count:
        errors.append("measured white upper sash bevel modifier count")
    if abs(float(geometry.get("windowWhiteUpperDepthWorld", -1.0)) - white_upper_depth) > 1e-9:
        errors.append("measured white upper sash depth")
    if float(geometry.get("windowHeaderTangentOverscanWorld", -1.0)) != header_overscan:
        errors.append("measured window header tangent overscan")
    if int(geometry.get("windowHeaderBevelModifierCount", -1)) != header_bevel_count:
        errors.append("measured window header bevel modifier count")
    if abs(float(geometry.get("windowHeaderDepthWorld", -1.0)) - header_depth) > 1e-9:
        errors.append("measured window header depth")
    if float(geometry.get("windowTopMouldingTangentOverscanWorld", -1.0)) != moulding_overscan:
        errors.append("measured window top moulding tangent overscan")
    if int(geometry.get("windowTopMouldingBevelModifierCount", -1)) != moulding_bevel_count:
        errors.append("measured window top moulding bevel modifier count")
    if geometry.get("windowHeaderUsesTopMouldingMaterial") is not header_uses_moulding_material:
        errors.append("measured window header material")
    if abs(float(geometry.get("windowSkyVerticalCompensationWorld", -1.0)) - sky_compensation) > 1e-9:
        errors.append("measured window sky compensation")
    if int(geometry.get("windowSkyBackdropCount", -1)) != len(sky_backdrops):
        errors.append("measured window sky backdrop count")
    if abs(float(geometry.get("windowTopRevealMaximumTopWorld", -1.0)) - top_reveal_maximum_top) > 1e-9:
        errors.append("measured window top reveal maximum top")
    if validation.get("checks", {}).get("home_window_white_sash_stays_visually_below_wall_moulding") is not True:
        errors.append("technical validation white sash clearance")
    if bpy.context.scene.get("package_revision") != "facility-tile-atlas-r09":
        errors.append("blend package revision")
    return {
        **base,
        "status": "pass" if not errors else "fail",
        "windowWhiteSashComponents": len(white_sashes),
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
        "errors": errors,
    }


if __name__ == "__main__":
    configure_r09()
    current_blend = Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    if current_blend != BLEND_PATH.resolve():
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
    result = verify_r09_geometry()
    print(json.dumps(result, indent=2), flush=True)
    sys.stdout.flush()
    os._exit(0 if result["status"] == "pass" else 1)
