"""Build the immutable personal-pc-desk R02 canonical o000 runtime package."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
from typing import Any

import bpy
from mathutils import Matrix, Vector


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_PATH.parents[2]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"


def load_r01_builder():
    path = SCRIPT_DIR / "build_personal_pc_desk_r01.py"
    spec = importlib.util.spec_from_file_location("personal_pc_desk_r01_builder", path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load R01 builder: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


base = load_r01_builder()

PACKAGE_REVISION = "personal-pc-desk-r02"
VISUAL_KEY = "personal-pc-desk"
STABLE_ASSET_ID = "equipment/personal-pc-desk"
ORIENTATION = "o000"
CANVAS_1X = (256, 205)
CANVAS_2X = (512, 410)
MASTER_CANVAS = (1024, 820)
CANONICAL_ORIGIN_1X = (128.000046, 118.637338)
CANONICAL_DEPTH_ANCHOR_1X = (121.920044, 108.237336)
ACTOR_ATTACHMENT = {
    "offset1x": [-2, 13],
    "displayOrigin1x": [64, 112],
    "direction": "right",
    "state": "work",
    "layerOrder": ["static", "actor", "chair-in"],
}
ORIENTATION_INTENT = {
    "chairAdjacentBoundary": "rear-y",
    "deskToChairWorldDirection": [0, -1],
    "chairToWorkSurfaceWorldDirection": [0, 1],
}

SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / PACKAGE_REVISION
BLEND_PATH = SOURCE_ROOT / f"{PACKAGE_REVISION}.blend"
MASTER_ROOT = SOURCE_ROOT / "authoring-masters"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / VISUAL_KEY / "r02"
MANIFEST_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / f"{PACKAGE_REVISION}.technical-validation.json"

R01_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "equipment" / VISUAL_KEY / "r01"
R01_LOCKS = {
    R01_ROOT / "personal-pc-desk-r01.manifest.json":
        "457FA01943B174BA7D11B758C71CEEC8F39D0ADBA8832DB3D3FA6FCE84181D96",
    R01_ROOT / "personal-pc-desk_o090_static_1x.png":
        "57A61BE1BB9B5F10F772EB75237AC94244D56D95FC9BC71FB7FE91C869FDCC3A",
    R01_ROOT / "personal-pc-desk_o090_static_2x.png":
        "2BCD0F63953051C85ED73FB24BF7D2474E4E2D8D326FE3D7A5ECA8A811210B76",
    R01_ROOT / "personal-pc-desk_o090_chair-in_1x.png":
        "783693D4B6582BAAAF2316B296A040FE773F6A942900E9169410DFA4560FEECC",
    R01_ROOT / "personal-pc-desk_o090_chair-in_2x.png":
        "23FAC837179027351A2AE607A9F582808C6D828A6447E93315C4A1CFF9838A91",
}


def configure_o000_scene() -> tuple[bpy.types.Scene, bpy.types.Object]:
    base.PACKAGE_REVISION = PACKAGE_REVISION
    base.VISUAL_KEY = VISUAL_KEY
    base.STABLE_ASSET_ID = STABLE_ASSET_ID
    base.ORIENTATION = ORIENTATION
    base.ORIENTATION_MATRIX = Matrix.Identity(4)
    base.ACTOR_ATTACHMENT = ACTOR_ATTACHMENT
    base.SOURCE_ROOT = SOURCE_ROOT
    base.BLEND_PATH = BLEND_PATH
    base.MASTER_ROOT = MASTER_ROOT
    base.PUBLIC_ROOT = PUBLIC_ROOT
    scene, root = base.configure_asset_scene()
    for material in bpy.data.materials:
        if "personal_pc_desk_r01" in material:
            del material["personal_pc_desk_r01"]
        material["personal_pc_desk_r02"] = True
    scene["orientation_intent"] = json.dumps(ORIENTATION_INTENT, separators=(",", ":"))
    return scene, root


def render_layer(scene: bpy.types.Scene, layer: str) -> dict[str, Path]:
    group = "furniture" if layer == "static" else "chair"
    base.set_layer_visibility(scene, group)
    master = MASTER_ROOT / f"personal-pc-desk_{ORIENTATION}_{layer}_master-4x.png"
    scene.render.filepath = str(master)
    bpy.ops.render.render(write_still=True)
    base.normalize_rgba_png(master)
    two_x = PUBLIC_ROOT / f"personal-pc-desk_{ORIENTATION}_{layer}_2x.png"
    one_x = PUBLIC_ROOT / f"personal-pc-desk_{ORIENTATION}_{layer}_1x.png"
    base.downsample_srgb_rgba(master, two_x, 2)
    base.downsample_srgb_rgba(two_x, one_x, 2)
    return {"master": master, "2x": two_x, "1x": one_x}


def representation(layer: str, resolution: str, path: Path) -> dict[str, Any]:
    pixel_scale = 1 if resolution == "1x" else 2
    dimensions = CANVAS_1X if resolution == "1x" else CANVAS_2X
    return {
        "resolution": resolution,
        "pixelScale": pixel_scale,
        "textureKey": f"llm.visual::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{ORIENTATION}::{layer}::{resolution}",
        "publicUrl": f"/assets/runtime/equipment/{VISUAL_KEY}/r02/{path.name}",
        "sha256": base.sha256(path),
        "dimensions": list(dimensions),
    }


def orientation_geometry(scene: bpy.types.Scene) -> dict[str, Any]:
    work_surface = base.group_world_bounds(scene, "furniture")
    chair = base.group_world_bounds(scene, "chair")
    return {
        "chairCenterWorld": chair["center"][:2],
        "workSurfaceCenterWorld": work_surface["center"][:2],
        "deskToChairWorldDelta": [
            round(chair["center"][index] - work_surface["center"][index], 6)
            for index in range(2)
        ],
        "chairBoundsWorld": chair,
        "workSurfaceBoundsWorld": work_surface,
    }


def main() -> None:
    PUBLIC_ROOT.mkdir(parents=True, exist_ok=True)
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    MASTER_ROOT.mkdir(parents=True, exist_ok=True)

    scene, root = configure_o000_scene()
    bpy.context.view_layer.update()
    origin_1x = base.project_1x(scene, Vector((1.5, 1.5, 0.0)))
    depth_anchor_1x = base.project_1x(scene, root.matrix_world @ Vector((1.73, 1.92, 0.0)))
    if any(abs(actual - expected) > 0.001 for actual, expected in zip(origin_1x, CANONICAL_ORIGIN_1X)):
        raise RuntimeError(f"Approved o000 origin drifted: {origin_1x}")
    if any(abs(actual - expected) > 0.001 for actual, expected in zip(depth_anchor_1x, CANONICAL_DEPTH_ANCHOR_1X)):
        raise RuntimeError(f"Approved o000 depth anchor drifted: {depth_anchor_1x}")

    geometry = orientation_geometry(scene)
    for obj in scene.objects:
        if obj.type == "MESH" and obj.get("validation_group") in {"furniture", "chair"}:
            obj.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    blend_sha = base.sha256(BLEND_PATH)
    outputs = {layer: render_layer(scene, layer) for layer in ("static", "chair-in")}

    hit_polygon = [
        [origin_1x[0], origin_1x[1] - 16],
        [origin_1x[0] + 64, origin_1x[1] + 16],
        [origin_1x[0], origin_1x[1] + 48],
        [origin_1x[0] - 64, origin_1x[1] + 16],
    ]
    manifest = {
        "schemaVersion": "1.0.0",
        "recordType": "personal-pc-desk-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-ready",
        "visualKey": VISUAL_KEY,
        "stableAssetId": STABLE_ASSET_ID,
        "orientation": ORIENTATION,
        "orientationIntent": ORIENTATION_INTENT,
        "logicalFootprint": [2, 2],
        "projection": {
            "tileBasis1x": list(base.TILE_BASIS_1X),
            "sourceBasis1x": [list(vector) for vector in base.SOURCE_BASIS_1X],
            "runtimeBasis1x": [list(vector) for vector in base.RUNTIME_BASIS_1X],
        },
        "origin1x": origin_1x,
        "hitPolygon1x": hit_polygon,
        "depthAnchor1x": depth_anchor_1x,
        "actorAttachment": ACTOR_ATTACHMENT,
        "shadow": {
            "enabled": True,
            "centerPixels1x": [128, 160],
            "radiusPixels1x": [54, 7],
            "softRadiusPixels1x": 3,
            "alpha": 0.19,
            "color": "#0B1722",
            "ringCount": 8,
            "bakedIntoLayers": False,
        },
        "layers": [
            {
                "layer": layer,
                "representations": [
                    representation(layer, "1x", outputs[layer]["1x"]),
                    representation(layer, "2x", outputs[layer]["2x"]),
                ],
            }
            for layer in ("static", "chair-in")
        ],
        "source": {
            "basedOnStableAssetId": "furniture/research-seat",
            "basedOnPackageRevision": "bridge-bay-r02p01",
            "basedOnOrientation": ORIENTATION,
            "blendSha256": blend_sha,
        },
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    layer_records: dict[str, Any] = {}
    for layer in ("static", "chair-in"):
        one_x = base.alpha_summary(outputs[layer]["1x"])
        two_x = base.alpha_summary(outputs[layer]["2x"])
        layer_records[layer] = {
            "visiblePixelCount1x": one_x["visiblePixelCount"],
            "visibleBounds1x": one_x["visibleBounds"],
            "oneX": one_x,
            "twoX": two_x,
        }
    object_names = sorted(obj.name for obj in scene.objects if obj.type == "MESH")
    r01_hashes = {str(path): base.sha256(path) if path.exists() else None for path in R01_LOCKS}
    chair_bounds = geometry["chairBoundsWorld"]
    surface_bounds = geometry["workSurfaceBoundsWorld"]
    delta = geometry["deskToChairWorldDelta"]
    checks = {
        "manifestIdentityExact": manifest["visualKey"] == VISUAL_KEY and manifest["stableAssetId"] == STABLE_ASSET_ID,
        "canonicalO000Only": manifest["orientation"] == ORIENTATION,
        "canonicalProjectionPreserved": (
            all(abs(actual - expected) <= 0.001 for actual, expected in zip(origin_1x, CANONICAL_ORIGIN_1X))
            and all(abs(actual - expected) <= 0.001 for actual, expected in zip(depth_anchor_1x, CANONICAL_DEPTH_ANCHOR_1X))
        ),
        "orientationMatchesExplicitO000Intent": (
            manifest["orientationIntent"] == ORIENTATION_INTENT
            and delta[1] < -0.5
            and abs(delta[0]) < 0.15
            and chair_bounds["max"][1] < surface_bounds["min"][1]
        ),
        "actorAttachmentExplicit": manifest["actorAttachment"] == ACTOR_ATTACHMENT,
        "twoCompositionLayers": [entry["layer"] for entry in manifest["layers"]] == ["static", "chair-in"],
        "allRuntimePairsPresent": all(outputs[layer][resolution].exists() for layer in outputs for resolution in ("1x", "2x")),
        "allDimensionsExact": all(
            layer_records[layer][resolution]["dimensions"] == list(CANVAS_1X if resolution == "oneX" else CANVAS_2X)
            for layer in layer_records for resolution in ("oneX", "twoX")
        ),
        "allTransparentRgbZero": all(layer_records[layer][resolution]["transparentRgbZero"] for layer in layer_records for resolution in ("oneX", "twoX")),
        "allCornersTransparent": all(layer_records[layer][resolution]["transparentCorners"] for layer in layer_records for resolution in ("oneX", "twoX")),
        "staticContainsPersonalPcDetails": all(name in object_names for name in ("PC_Desktop_Tower", "B2_Monitor_Body", "B2_Keyboard")),
        "chairSeparatedFromStatic": layer_records["chair-in"]["visiblePixelCount1x"] > 300 and layer_records["static"]["visiblePixelCount1x"] > 1000,
        "visuallyRotatedFromR01": all(
            manifest_layer["representations"][index]["sha256"] != R01_LOCKS[
                R01_ROOT / f"personal-pc-desk_o090_{manifest_layer['layer']}_{resolution}.png"
            ]
            for manifest_layer in manifest["layers"]
            for index, resolution in enumerate(("1x", "2x"))
        ),
        "bodyShadowNotBaked": manifest["shadow"]["bakedIntoLayers"] is False,
        "r01OutputsPreserved": all(r01_hashes[str(path)] == expected for path, expected in R01_LOCKS.items()),
        "sourceBlendPreserved": BLEND_PATH.exists() and manifest["source"]["blendSha256"] == base.sha256(BLEND_PATH),
    }
    validation = {
        "schemaVersion": 1,
        "packageRevision": PACKAGE_REVISION,
        "status": "pass" if all(checks.values()) else "fail",
        "blenderVersion": bpy.app.version_string,
        "checks": checks,
        "summary": {
            "passed": sum(1 for value in checks.values() if value),
            "failed": sum(1 for value in checks.values() if not value),
            "total": len(checks),
        },
        "layers": layer_records,
        "orientationGeometry": geometry,
        "source": {
            "approvedResearchSeatBlend": str(base.APPROVED_RESEARCH_SOURCE),
            "approvedResearchSeatBlendSha256": base.sha256(base.APPROVED_RESEARCH_SOURCE),
            "blendFile": str(BLEND_PATH),
            "blendSha256": blend_sha,
            "scriptFile": str(SCRIPT_PATH),
            "scriptSha256": base.sha256(SCRIPT_PATH),
            "baseBuilderFile": str(SCRIPT_DIR / "build_personal_pc_desk_r01.py"),
            "baseBuilderSha256": base.sha256(SCRIPT_DIR / "build_personal_pc_desk_r01.py"),
            "manifestFile": str(MANIFEST_PATH),
            "manifestSha256": base.sha256(MANIFEST_PATH),
            "objectNames": object_names,
            "r01Hashes": r01_hashes,
        },
    }
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": validation["status"],
        "manifest": str(MANIFEST_PATH),
        "manifestSha256": base.sha256(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        "orientationGeometry": geometry,
        "layers": layer_records,
    }, indent=2))
    if validation["status"] != "pass":
        raise RuntimeError(f"R02 validation failed: {[name for name, passed in checks.items() if not passed]}")


if __name__ == "__main__":
    main()
