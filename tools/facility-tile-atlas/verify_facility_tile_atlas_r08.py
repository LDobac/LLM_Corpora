"""Independently verify the recessed atmospheric-depth R08 atlas package."""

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
R07_VERIFIER_PATH = SCRIPT_DIR / "verify_facility_tile_atlas_r07.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r08"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r08"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r08.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r08.technical-validation.json"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r08.design-anchor.md"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r08.blend"
MINIMUM_DEPTH_SPREAD_WORLD = 0.30
MINIMUM_REVEAL_DEPTH_WORLD = 0.12


def load_r07_verifier():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r07_verifier", R07_VERIFIER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R07 verifier: {R07_VERIFIER_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r07 = load_r07_verifier()


def configure_r08() -> None:
    r07.configure_r07()
    r07.HOME_WINDOW_TOP_MOULDING_CENTER_WORLD = 2.280
    r07.HOME_WINDOW_TOP_MOULDING_HEIGHT_WORLD = 0.080
    r07.verifier.SCRIPT_PATH = SCRIPT_PATH
    r07.verifier.PACKAGE_REVISION = "facility-tile-atlas-r08"
    r07.verifier.PUBLIC_REVISION = "r08"
    r07.verifier.BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r08.py"
    r07.verifier.PUBLIC_ROOT = PUBLIC_ROOT
    r07.verifier.SOURCE_ROOT = SOURCE_ROOT
    r07.verifier.MANIFEST_PATH = MANIFEST_PATH
    r07.verifier.VALIDATION_PATH = VALIDATION_PATH
    r07.verifier.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r07.verifier.BLEND_PATH = BLEND_PATH


def verify_r08_geometry() -> dict[str, object]:
    base = r07.verify_r07_geometry()
    errors = list(base["errors"])
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    geometry = validation.get("measured", {}).get("homeSeamlessGeometry", {})
    for check in (
        "home_window_scenery_has_physical_depth",
        "home_window_has_recessed_reveal",
        "home_window_exterior_has_ground_fill",
        "home_window_top_profile_stays_below_wall_moulding",
    ):
        if validation.get("checks", {}).get(check) is not True:
            errors.append(f"technical validation check {check}")

    scenery = [obj for obj in bpy.data.objects if obj.get("window_scenery_layer")]
    layers = {str(obj.get("window_scenery_layer")) for obj in scenery}
    depths = [float(obj.get("window_scenery_depth_world")) for obj in scenery]
    spread = max(depths, default=0.0) - min(depths, default=0.0)
    if layers != {"sky", "distant", "midground", "foreground"}:
        errors.append(f"scenery depth layers {sorted(layers)}")
    if not depths or any(depth <= 0.0 for depth in depths):
        errors.append("scenery not fully behind window plane")
    if spread < MINIMUM_DEPTH_SPREAD_WORLD:
        errors.append(f"scenery depth spread {spread}")
    if geometry.get("sceneryDepthLayerCount") != len(layers):
        errors.append("measured scenery depth layer count")
    if abs(float(geometry.get("sceneryDepthSpreadWorld", -1.0)) - spread) > 1e-9:
        errors.append("measured scenery depth spread")
    if geometry.get("sceneryBehindWindowPlaneCount") != len(scenery):
        errors.append("measured scenery behind window count")

    reveals = [obj for obj in bpy.data.objects if obj.get("window_reveal_role")]
    if len(reveals) != 6:
        errors.append(f"window reveal component count {len(reveals)}")
    if {str(obj.get("window_reveal_role")) for obj in reveals} != {"top", "bottom", "outer"}:
        errors.append("window reveal roles")
    if any(float(obj.get("window_reveal_depth_world", 0.0)) < MINIMUM_REVEAL_DEPTH_WORLD for obj in reveals):
        errors.append("window reveal depth")
    if {str(obj.get("window_half")) for obj in reveals} != {"left", "right"}:
        errors.append("window reveal halves")

    ground_backdrops = [obj for obj in bpy.data.objects if obj.get("window_pair_role") == "forest-ground"]
    if len(ground_backdrops) != 2 or {str(obj.get("window_half")) for obj in ground_backdrops} != {"left", "right"}:
        errors.append(f"window ground backdrop {len(ground_backdrops)}")
    if geometry.get("windowGroundBackdropCount") != len(ground_backdrops):
        errors.append("measured window ground backdrop count")
    if geometry.get("windowTopProfileExcessWorld") != 0.0:
        errors.append("window top profile exceeds wall moulding")

    top_sashes = [obj for obj in bpy.data.objects if obj.name.endswith("_Window_Top_Sash")]
    top_reveals = [obj for obj in reveals if obj.get("window_reveal_role") == "top"]
    for obj in top_sashes + top_reveals:
        center = obj.get("logical_center")
        size = obj.get("logical_size")
        if center is None or size is None or float(center[2]) + float(size[2]) / 2 > 2.240:
            errors.append(f"window top profile geometry {obj.name}")

    scene = bpy.context.scene
    if scene.get("package_revision") != "facility-tile-atlas-r08":
        errors.append("blend package revision")
    if scene.get("home_window_scenery_depth_layer_count") != 4:
        errors.append("blend scenery depth metadata")
    return {
        **base,
        "status": "pass" if not errors else "fail",
        "sceneryDepthLayers": sorted(layers),
        "sceneryDepthSpreadWorld": spread,
        "sceneryObjectsBehindWindow": sum(depth > 0.0 for depth in depths),
        "windowRevealComponents": len(reveals),
        "windowGroundBackdrops": len(ground_backdrops),
        "windowTopProfileExcessWorld": geometry.get("windowTopProfileExcessWorld"),
        "errors": errors,
    }


if __name__ == "__main__":
    configure_r08()
    current_blend = Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    if current_blend != BLEND_PATH.resolve():
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH))
    result = verify_r08_geometry()
    print(json.dumps(result, indent=2), flush=True)
    sys.stdout.flush()
    os._exit(0 if result["status"] == "pass" else 1)
