"""Inspect the saved Common Lookdev R1 Blender scene and rendered outputs."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_blender import image_alpha_summary  # noqa: E402
from common_lookdev_data import CAMERA, COMMON_RIG_R1, COUPONS, MATERIAL_PRESETS, OUTPUTS  # noqa: E402


def rounded(values: Any, digits: int = 9) -> list[float]:
    return [round(float(value), digits) for value in values]


def main() -> None:
    scene = bpy.data.scenes.get("COMMON_LOOKDEV_R1")
    if scene is None:
        raise RuntimeError("COMMON_LOOKDEV_R1 scene missing from saved blend")
    camera = scene.camera
    if camera is None:
        raise RuntimeError("Common camera missing from saved blend")

    materials: dict[str, dict[str, Any]] = {}
    for material in bpy.data.materials:
        material_id = material.get("preset_id")
        if material_id is None:
            continue
        materials[str(material_id)] = {
            "name": material.name,
            "base_color_srgb": material.get("base_color_srgb"),
            "metallic": float(material.get("metallic")),
            "roughness": float(material.get("roughness")),
            "ior": float(material.get("ior")),
            "transmission_weight": float(material.get("transmission_weight")),
            "anisotropic": float(material.get("anisotropic")),
            "self_ao": bool(material.get("self_ao")),
            "default_bevel_tier": material.get("default_bevel_tier"),
            "node_names": sorted(node.name for node in material.node_tree.nodes),
        }

    lights: dict[str, dict[str, Any]] = {}
    for obj in scene.objects:
        if obj.type != "LIGHT" or obj.get("rig_id") != COMMON_RIG_R1["id"]:
            continue
        lights[obj.name] = {
            "role": obj.get("light_role"),
            "location": rounded(obj.location, 6),
            "energy": float(obj.data.energy),
            "size": float(obj.data.size),
            "shape": obj.data.shape,
            "color_srgb": obj.get("color_srgb"),
        }

    coupon_roots: dict[str, dict[str, Any]] = {}
    for obj in scene.objects:
        coupon_id = obj.get("coupon_id")
        if obj.type != "EMPTY" or coupon_id not in COUPONS:
            continue
        coupon_roots[str(coupon_id)] = {
            "name": obj.name,
            "camera": obj.get("camera"),
            "rig": obj.get("rig"),
            "non_production_coupon": bool(obj.get("non_production_coupon")),
            "stable_asset_id": bool(obj.get("stable_asset_id")),
            "bevel_tiers": str(obj.get("bevel_tiers")).split(","),
            "materials": str(obj.get("materials")).split(","),
            "source_sha256": obj.get("source_sha256"),
        }

    validation = json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))
    individual_paths: list[Path] = []
    one_x_paths: list[Path] = []
    for coupon in validation["outputs"]["individual_renders"].values():
        for orientation in coupon.values():
            for scale, output in orientation.items():
                path = Path(output["path"])
                individual_paths.append(path)
                if scale == "1x":
                    one_x_paths.append(path)
    alpha_reports = {str(path): image_alpha_summary(path) for path in one_x_paths}
    required_outputs = individual_paths + [
        OUTPUTS["blend"],
        OUTPUTS["comparison_sheet"],
        OUTPUTS["readability_sheet"],
        OUTPUTS["validation"],
        OUTPUTS["metadata"],
    ]

    floor_geometry = [
        obj.name
        for obj in scene.objects
        if obj.type == "MESH"
        and (obj.name.lower().startswith("floor") or obj.get("component_role") == "floor")
    ]
    camera_report = {
        "name": camera.name,
        "type": camera.data.type,
        "matrix_world": rounded([value for row in camera.matrix_world for value in row]),
        "orthographic_scale": round(float(camera.data.ortho_scale), 9),
        "tile_pixels_1x": list(camera.get("tile_pixels_1x")),
        "character_reference_height_pixels_1x": int(camera.get("character_reference_height_pixels_1x")),
        "basis_1x_pixels": {
            "column": list(camera.get("column_vector_pixels_1x")),
            "row": list(camera.get("row_vector_pixels_1x")),
        },
    }
    render_report = {
        "engine": scene.render.engine,
        "work_pixels": [scene.render.resolution_x, scene.render.resolution_y],
        "film_transparent": bool(scene.render.film_transparent),
        "color_mode": scene.render.image_settings.color_mode,
        "color_depth": scene.render.image_settings.color_depth,
        "baked_floor_shadow": bool(scene.get("baked_floor_shadow")),
        "floor_geometry_count": len(floor_geometry),
        "floor_geometry": floor_geometry,
        "all_required_outputs_exist": all(path.exists() for path in required_outputs),
        "all_1x_outputs_are_256_by_205": all(
            report["pixels"] == CAMERA["render_pixels_1x"] for report in alpha_reports.values()
        ),
        "transparent_corner_check_passed": all(
            report["transparent_corners"] for report in alpha_reports.values()
        ),
        "transparent_rgb_bleed_check_passed": all(
            report["transparent_rgb_is_zero"] for report in alpha_reports.values()
        ),
        "partial_alpha_check_passed": all(
            report["semi_transparent_pixel_count"] > 0 for report in alpha_reports.values()
        ),
        "one_x_alpha_reports": alpha_reports,
    }
    color_report = {
        "display_device": scene.display_settings.display_device,
        "view_transform": scene.view_settings.view_transform,
        "look": scene.view_settings.look,
        "exposure": float(scene.view_settings.exposure),
        "gamma": float(scene.view_settings.gamma),
        "sequencer_colorspace": scene.sequencer_colorspace_settings.name,
    }
    checks = {
        "camera_type_is_orthographic": camera_report["type"] == "ORTHO",
        "camera_scale_is_fixed": abs(camera_report["orthographic_scale"] - CAMERA["orthographic_scale"]) <= 1e-6,
        "camera_basis_is_fixed": camera_report["basis_1x_pixels"]["column"] == CAMERA["column_vector_pixels_1x"]
        and camera_report["basis_1x_pixels"]["row"] == CAMERA["row_vector_pixels_1x"],
        "agx_candidate_is_explicit": color_report["view_transform"] == "AgX"
        and color_report["look"] == "AgX - Medium High Contrast",
        "common_light_inventory_is_exact": set(lights)
        == {definition["name"] for definition in COMMON_RIG_R1["lights"].values()},
        "material_inventory_is_exact": set(materials) == set(MATERIAL_PRESETS),
        "coupon_inventory_is_exact": set(coupon_roots) == set(COUPONS),
        "coupon_roots_share_camera_and_rig": all(
            root["camera"] == "common-camera-r1" and root["rig"] == "common-rig-r1"
            for root in coupon_roots.values()
        ),
        "no_stable_coupon_asset_ids": all(not root["stable_asset_id"] for root in coupon_roots.values()),
        "rgba_body_render": render_report["film_transparent"] and render_report["color_mode"] == "RGBA",
        "no_baked_floor_shadow": not render_report["baked_floor_shadow"] and render_report["floor_geometry_count"] == 0,
        "render_outputs_exist": render_report["all_required_outputs_exist"],
        "one_x_dimensions_pass": render_report["all_1x_outputs_are_256_by_205"],
        "transparent_corners_pass": render_report["transparent_corner_check_passed"],
        "transparent_rgb_bleed_pass": render_report["transparent_rgb_bleed_check_passed"],
        "partial_alpha_pass": render_report["partial_alpha_check_passed"],
    }
    report = {
        "schema_version": 1,
        "asset_id": "reference/common-lookdev-anchor-r01-review-candidate",
        "revision": "R1",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "camera": camera_report,
        "color_management": color_report,
        "lights": lights,
        "materials": materials,
        "coupon_roots": coupon_roots,
        "render": render_report,
        "approval_boundary": "saved-scene-and-render-technical-inspection-only-awaiting-user-visual-review",
    }
    OUTPUTS["scene_inspection"].write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"COMMON_LOOKDEV_SCENE_INSPECTION={OUTPUTS['scene_inspection']}")
    print(f"COMMON_LOOKDEV_SCENE_STATUS={report['status']}")


if __name__ == "__main__":
    main()
