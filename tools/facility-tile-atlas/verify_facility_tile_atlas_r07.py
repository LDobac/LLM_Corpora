"""Independently verify the trim-aligned beige Facility Tile Atlas R07 package."""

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
R02_VERIFIER_PATH = SCRIPT_DIR / "verify_facility_tile_atlas_r02.py"


def load_r02_verifier():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r02_verifier", R02_VERIFIER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R02 verifier: {R02_VERIFIER_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


verifier = load_r02_verifier()

FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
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
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
)
HOME_FLOOR_INSET_MINIMUM_WORLD = 0.975
HOME_FLOOR_EXPOSED_SEAM_MAXIMUM_WORLD = 0.025
HOME_WALL_TANGENT_MINIMUM_WORLD = 1.0
HOME_WALL_TANGENT_OVERSCAN_WORLD = 0.040
HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM = 0.03
HOME_WINDOW_SASH_WHITE_HEX = "#F4EFE5"
HOME_WINDOW_TOP_MOULDING_CENTER_WORLD = 2.32
HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD = 0.14
HOME_WINDOW_BASEBOARD_CENTER_WORLD = 0.14
HOME_WINDOW_BASEBOARD_HEIGHT_WORLD = 0.20


def configure_r07() -> None:
    package_revision = "facility-tile-atlas-r07"
    public_revision = "r07"
    public_root = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / public_revision
    source_root = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / package_revision
    verifier.SCRIPT_PATH = SCRIPT_PATH
    verifier.PACKAGE_REVISION = package_revision
    verifier.PUBLIC_REVISION = public_revision
    verifier.ATLAS_COLUMNS = 4
    verifier.ATLAS_ROWS = 4
    verifier.BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r07.py"
    verifier.PUBLIC_ROOT = public_root
    verifier.SOURCE_ROOT = source_root
    verifier.MANIFEST_PATH = public_root / "facility-tile-atlas-r07.manifest.json"
    verifier.VALIDATION_PATH = public_root / "facility-tile-atlas-r07.technical-validation.json"
    verifier.DESIGN_ANCHOR_PATH = source_root / "facility-tile-atlas-r07.design-anchor.md"
    verifier.BLEND_PATH = source_root / "facility-tile-atlas-r07.blend"
    verifier.FRAME_NAMES = FRAME_NAMES
    verifier.FLOOR_FRAMES = FRAME_NAMES[:3]
    verifier.REAR_FRAMES = REAR_FRAMES
    verifier.BOUNDARY_FRAMES = REAR_FRAMES + verifier.FRONT_FRAMES
    verifier.SURFACE_OWNERSHIP = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(verifier.FRONT_FRAMES)},
    }


def logical_size(obj: bpy.types.Object) -> tuple[float, float, float] | None:
    value = obj.get("logical_size")
    if value is None or len(value) != 3:
        return None
    return float(value[0]), float(value[1]), float(value[2])


def unique_feature_ids(role: str) -> set[str]:
    return {
        str(obj.get("panorama_feature_id"))
        for obj in bpy.data.objects
        if obj.get("window_pair_role") == role
    }


def trim_delta(obj: bpy.types.Object, center_z: float, height: float) -> float:
    center = obj.get("logical_center")
    size = logical_size(obj)
    if center is None or size is None:
        return float("inf")
    return max(abs(float(center[2]) - center_z), abs(size[2] - height))


def verify_r07_geometry() -> dict[str, object]:
    errors: list[str] = []
    validation = json.loads(verifier.VALIDATION_PATH.read_text(encoding="utf-8"))
    measured = validation.get("measured", {}).get("homeSeamlessGeometry", {})
    required_checks = (
        "home_floor_seam_reduced",
        "home_straight_walls_join_without_gaps",
        "home_window_pair_is_one_continuous_opening",
        "home_window_has_perimeter_sash_only",
        "home_walls_are_beige_only",
        "home_window_has_white_perimeter_sash",
        "home_window_wall_trims_align",
        "home_window_scenery_is_clipped_to_glazing",
        "home_window_exterior_is_tree_forest_scenery",
        "home_window_exterior_is_irregular_layered_forest",
    )
    for check in required_checks:
        if validation.get("checks", {}).get(check) is not True:
            errors.append(f"technical validation check {check}")

    if measured.get("floorExposedSeamWorld", 1.0) > HOME_FLOOR_EXPOSED_SEAM_MAXIMUM_WORLD:
        errors.append("measured home floor exposed seam")
    if measured.get("maximumFloorExposedSeamWorld") != HOME_FLOOR_EXPOSED_SEAM_MAXIMUM_WORLD:
        errors.append("measured home floor seam limit")
    measured_wall_overscan = measured.get("wallTangentOverscanWorld")
    if (measured.get("wallJoinGapWorld") != 0.0
        or not isinstance(measured_wall_overscan, (int, float))
        or abs(measured_wall_overscan - HOME_WALL_TANGENT_OVERSCAN_WORLD) > 1e-9
    ):
        errors.append("measured seamless wall geometry")
    if measured.get("windowApertureJoinGapWorld") != 0.0 or measured.get("windowInternalSupportCount") != 0:
        errors.append("measured continuous window aperture")
    if measured.get("windowHorizontalSupportCount") != 0 or measured.get("windowVerticalSupportCount") != 0:
        errors.append("measured internal window supports")
    if measured.get("sceneryOutsideApertureCount") != 0:
        errors.append("measured scenery outside glazing")
    if measured.get("homeActiveWallVariantCount") != 1:
        errors.append("measured active beige wall variant count")
    if measured.get("beigeWallCompatibilitySurfaceCount") != 6 or measured.get("coloredWallCompatibilitySurfaceCount") != 0:
        errors.append("measured beige wall compatibility surfaces")
    if measured.get("windowWhiteSashComponentCount") != 6 or measured.get("windowSashColorHex") != HOME_WINDOW_SASH_WHITE_HEX:
        errors.append("measured white perimeter sash")
    if measured.get("windowTopMouldingAlignmentDeltaWorld") != 0.0 or measured.get("windowBaseboardAlignmentDeltaWorld") != 0.0:
        errors.append("measured window wall trim alignment")

    floor_insets = [
        obj for obj in bpy.data.objects
        if obj.get("visual_key") == "home" and "_Floor_Inset" in obj.name
    ]
    if len(floor_insets) != 3:
        errors.append(f"home floor inset count {len(floor_insets)}")
    for obj in floor_insets:
        size = logical_size(obj)
        if size is None or min(size[0], size[1]) < HOME_FLOOR_INSET_MINIMUM_WORLD:
            errors.append(f"home floor inset size {obj.name}")

    straight_walls = [
        obj for obj in bpy.data.objects
        if obj.get("visual_key") == "home"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
        and (obj.name.endswith("_Wall_X") or obj.name.endswith("_Wall_Y"))
    ]
    if len(straight_walls) != 6:
        errors.append(f"home straight wall body count {len(straight_walls)}")
    for obj in straight_walls:
        size = logical_size(obj)
        if size is None or max(size[0], size[1]) <= HOME_WALL_TANGENT_MINIMUM_WORLD:
            errors.append(f"home wall lacks tangent overscan {obj.name}")
    side_trims = [
        obj.name for obj in bpy.data.objects
        if obj.get("visual_key") == "home"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
        and "Side_Trim" in obj.name
    ]
    if side_trims:
        errors.append(f"per-module wall side trim {side_trims}")

    beige_wall_surfaces = [
        obj for obj in bpy.data.objects
        if str(obj.get("frame_name", "")).startswith("rear-wall-")
        and obj.name.endswith("_Ivory_Continuous_Surface")
    ]
    colored_wall_surfaces = [
        obj for obj in bpy.data.objects
        if str(obj.get("frame_name", "")).startswith("rear-wall-")
        and ("_Sage_" in obj.name or "_Terracotta_" in obj.name)
    ]
    if len(beige_wall_surfaces) != 6 or colored_wall_surfaces:
        errors.append(f"beige-only wall surfaces {len(beige_wall_surfaces)}/{[obj.name for obj in colored_wall_surfaces]}")

    internal_horizontal_supports = [obj for obj in bpy.data.objects if "Window_Mid_Rail" in obj.name]
    internal_vertical_supports = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "center-mullion-half"]
    outer_posts = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "outer-post"]
    backdrops = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "forest-backdrop"]
    if internal_horizontal_supports or internal_vertical_supports:
        errors.append("window internal supports")
    if len(outer_posts) != 2 or {str(obj.get("window_half")) for obj in outer_posts} != {"left", "right"}:
        errors.append("window outer posts")
    if len(backdrops) != 4 or {str(obj.get("window_half")) for obj in backdrops} != {"left", "right"}:
        errors.append("window continuous forest backdrops")

    white_sash = [obj for obj in bpy.data.objects if obj.get("window_sash_role") == "white-perimeter-sash"]
    if (
        len(white_sash) != 6
        or {str(obj.get("window_sash_edge")) for obj in white_sash} != {"top", "bottom", "left", "right"}
        or any(obj.get("window_sash_color_hex") != HOME_WINDOW_SASH_WHITE_HEX for obj in white_sash)
    ):
        errors.append("white window perimeter sash")

    window_top_mouldings = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "top-moulding"
        and str(obj.get("frame_name", "")).startswith("rear-window-")
    ]
    window_baseboards = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "baseboard"
        and str(obj.get("frame_name", "")).startswith("rear-window-")
    ]
    wall_top_mouldings = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "top-moulding"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
    ]
    wall_baseboards = [
        obj for obj in bpy.data.objects
        if obj.get("wall_trim_role") == "baseboard"
        and str(obj.get("frame_name", "")).startswith("rear-wall-")
    ]
    if (
        len(window_top_mouldings) != 2
        or len(window_baseboards) != 2
        or len(wall_top_mouldings) != 6
        or len(wall_baseboards) != 6
        or any(trim_delta(obj, HOME_WINDOW_TOP_MOULDING_CENTER_WORLD, HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD) != 0.0 for obj in window_top_mouldings + wall_top_mouldings)
        or any(trim_delta(obj, HOME_WINDOW_BASEBOARD_CENTER_WORLD, HOME_WINDOW_BASEBOARD_HEIGHT_WORLD) != 0.0 for obj in window_baseboards + wall_baseboards)
    ):
        errors.append("window and straight-wall trim geometry")

    trees = unique_feature_ids("forest-tree-trunk")
    branches = unique_feature_ids("forest-branch")
    canopies = unique_feature_ids("forest-canopy")
    distant_canopies = unique_feature_ids("forest-distant-canopy")
    if len(trees) < 6 or measured.get("forestTreeCount") != len(trees):
        errors.append(f"forest tree geometry {len(trees)}")
    if len(branches) < 8 or measured.get("forestBranchCount") != len(branches):
        errors.append(f"forest branch geometry {len(branches)}")
    if len(canopies) < 36 or measured.get("forestCanopyCount") != len(canopies):
        errors.append(f"forest canopy geometry {len(canopies)}")
    if len(distant_canopies) < 8 or measured.get("forestDistantCanopyCount") != len(distant_canopies):
        errors.append(f"distant forest canopy geometry {len(distant_canopies)}")

    scenery_outside = []
    for obj in bpy.data.objects:
        bounds = obj.get("window_aperture_pair_bounds")
        half = str(obj.get("window_half", ""))
        if bounds is None or half not in {"left", "right"}:
            continue
        pair_min, pair_max, z_min, z_max = (float(value) for value in bounds)
        half_min, half_max = (-0.935, -0.020) if half == "left" else (0.020, 0.935)
        if pair_min < half_min - 1e-9 or pair_max > half_max + 1e-9 or z_min < 0.675 - 1e-9 or z_max > 2.125 + 1e-9:
            scenery_outside.append(obj.name)
    if scenery_outside:
        errors.append(f"scenery outside glazing {scenery_outside}")

    scene = bpy.context.scene
    if scene.get("home_floor_exposed_seam_world") != measured.get("floorExposedSeamWorld"):
        errors.append("blend floor seam metadata")
    if scene.get("home_wall_join_gap_world") != 0.0 or scene.get("home_window_aperture_join_gap_world") != 0.0:
        errors.append("blend seamless join metadata")

    return {
        "status": "pass" if not errors else "fail",
        "floorInsetObjects": len(floor_insets),
        "straightWallBodies": len(straight_walls),
        "internalHorizontalSupports": len(internal_horizontal_supports),
        "internalVerticalSupports": len(internal_vertical_supports),
        "outerWindowPosts": len(outer_posts),
        "sceneryOutsideAperture": len(scenery_outside),
        "forestTrees": len(trees),
        "forestBranches": len(branches),
        "forestCanopies": len(canopies),
        "forestDistantCanopies": len(distant_canopies),
        "beigeWallCompatibilitySurfaces": len(beige_wall_surfaces),
        "coloredWallCompatibilitySurfaces": len(colored_wall_surfaces),
        "whiteWindowSashComponents": len(white_sash),
        "windowTopMouldings": len(window_top_mouldings),
        "windowBaseboards": len(window_baseboards),
        "errors": errors,
    }


if __name__ == "__main__":
    configure_r07()
    current_blend = Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    if current_blend != verifier.BLEND_PATH.resolve():
        bpy.ops.wm.open_mainfile(filepath=str(verifier.BLEND_PATH))
    current_blend = Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    if current_blend != verifier.BLEND_PATH.resolve():
        raise SystemExit("Could not load the hash-locked R07 Blend for geometry verification.")
    result = verify_r07_geometry()
    print(json.dumps(result, indent=2), flush=True)
    sys.stdout.flush()
    os._exit(0 if result["status"] == "pass" else 1)
