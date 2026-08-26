"""Inspect the saved Common Lookdev R2 scene and rendered outputs."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_blender import image_alpha_summary  # noqa: E402
from common_lookdev_data import CAMERA, COLOR_MANAGEMENT, COMMON_RIG_R1, COUPONS  # noqa: E402
from common_lookdev_r2_data import (  # noqa: E402
    BEVEL_TIERS_R2,
    MATERIAL_PRESETS_R2,
    OUTPUTS_R2,
    REVISION_POLICY_R2,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def rounded(values: Any, digits: int = 9) -> list[float]:
    return [round(float(value), digits) for value in values]


def main() -> None:
    scene = bpy.data.scenes.get("COMMON_LOOKDEV_R2")
    if scene is None or scene.camera is None:
        raise RuntimeError("COMMON_LOOKDEV_R2 scene or fixed camera missing")
    camera = scene.camera
    validation = json.loads(OUTPUTS_R2["validation"].read_text(encoding="utf-8"))

    materials: dict[str, dict[str, Any]] = {}
    for material in bpy.data.materials:
        material_id = material.get("preset_id")
        if material_id not in MATERIAL_PRESETS_R2 or not material.name.startswith("R2_"):
            continue
        materials[str(material_id)] = {
            "name": material.name,
            "base_color_srgb": material.get("base_color_srgb"),
            "metallic": float(material.get("metallic")),
            "roughness": float(material.get("roughness")),
            "specular_ior_level": float(material.get("specular_ior_level")),
            "ior": float(material.get("ior")),
            "transmission_weight": float(material.get("transmission_weight")),
            "anisotropic": float(material.get("anisotropic")),
            "self_ao": bool(material.get("self_ao")),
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
    bevel_entries: list[dict[str, Any]] = []
    floor_geometry: list[str] = []
    for obj in scene.objects:
        coupon_id = obj.get("coupon_id")
        if obj.type == "EMPTY" and coupon_id in COUPONS:
            coupon_roots[str(coupon_id)] = {
                "name": obj.name,
                "camera": obj.get("camera"),
                "rig": obj.get("rig"),
                "source_revision": obj.get("source_revision"),
                "r1_source_blend_sha256": obj.get("r1_source_blend_sha256"),
                "non_production_coupon": bool(obj.get("non_production_coupon")),
                "stable_asset_id": bool(obj.get("stable_asset_id")),
            }
        if obj.type == "MESH" and (obj.name.lower().startswith("floor") or obj.get("component_role") == "floor"):
            floor_geometry.append(obj.name)
        if obj.type == "MESH" and obj.get("bevel_tier"):
            for modifier in obj.modifiers:
                if modifier.type == "BEVEL":
                    bevel_entries.append(
                        {
                            "object": obj.name,
                            "tier": obj.get("bevel_tier"),
                            "width_bu": float(modifier.width),
                        }
                    )

    one_x_paths: list[Path] = []
    all_render_paths: list[Path] = []
    for coupon in validation["individual_renders"].values():
        for orientation in coupon.values():
            for scale, output in orientation.items():
                path = Path(output["path"])
                all_render_paths.append(path)
                if scale == "1x":
                    one_x_paths.append(path)
    alpha_reports = {str(path): image_alpha_summary(path) for path in one_x_paths}
    required_outputs = all_render_paths + [
        path for key, path in OUTPUTS_R2.items() if key != "scene_inspection"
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
    color_report = {
        "display_device": scene.display_settings.display_device,
        "view_transform": scene.view_settings.view_transform,
        "look": scene.view_settings.look,
        "exposure": float(scene.view_settings.exposure),
        "gamma": float(scene.view_settings.gamma),
        "sequencer_colorspace": scene.sequencer_colorspace_settings.name,
    }
    b3_widths = [entry["width_bu"] for entry in bevel_entries if entry["tier"] == "B3"]
    bevel_report = {
        "entries": bevel_entries,
        "b3_default_bu": BEVEL_TIERS_R2["B3"]["default_bu"],
        "maximum_b3_width_bu": max(b3_widths, default=0.0),
        "b3_within_range": (
            BEVEL_TIERS_R2["B3"]["range_bu"][0]
            <= BEVEL_TIERS_R2["B3"]["default_bu"]
            <= BEVEL_TIERS_R2["B3"]["range_bu"][1]
            and all(width <= BEVEL_TIERS_R2["B3"]["default_bu"] for width in b3_widths)
        ),
    }
    r1_preserved = all(
        Path(path).exists() and sha256(Path(path)) == expected
        for path, expected in validation["r1_source_hashes_before"].items()
    )
    r1_report = {
        "source_count": len(validation["r1_source_hashes_before"]),
        "all_source_hashes_preserved": r1_preserved,
        "source_hashes": validation["r1_source_hashes_before"],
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
        "one_x_count": len(one_x_paths),
        "all_required_outputs_exist": all(path.exists() for path in required_outputs),
        "all_1x_outputs_are_256_by_205": all(report["pixels"] == CAMERA["render_pixels_1x"] for report in alpha_reports.values()),
        "transparent_corner_check_passed": all(report["transparent_corners"] for report in alpha_reports.values()),
        "partial_alpha_check_passed": all(report["semi_transparent_pixel_count"] > 0 for report in alpha_reports.values()),
        "transparent_rgb_bleed_check_passed": all(report["transparent_rgb_is_zero"] for report in alpha_reports.values()),
        "one_x_alpha_reports": alpha_reports,
    }
    checks = {
        "camera_is_fixed": camera_report["type"] == "ORTHO"
        and abs(camera_report["orthographic_scale"] - CAMERA["orthographic_scale"]) <= 1e-6
        and camera_report["basis_1x_pixels"]["column"] == CAMERA["column_vector_pixels_1x"]
        and camera_report["basis_1x_pixels"]["row"] == CAMERA["row_vector_pixels_1x"],
        "agx_is_fixed": color_report["view_transform"] == COLOR_MANAGEMENT["view_transform"]
        and color_report["look"] == COLOR_MANAGEMENT["blender_look"]
        and color_report["exposure"] == COLOR_MANAGEMENT["exposure"],
        "common_three_light_rig_is_exact": set(lights) == {definition["name"] for definition in COMMON_RIG_R1["lights"].values()},
        "r2_material_inventory_is_exact": set(materials) == set(MATERIAL_PRESETS_R2),
        "coupon_inventory_is_exact": set(coupon_roots) == set(COUPONS),
        "coupon_geometry_comes_from_r1": all(root["source_revision"] == "R1" for root in coupon_roots.values()),
        "no_stable_coupon_asset_ids": all(not root["stable_asset_id"] for root in coupon_roots.values()),
        "b3_low_default_is_within_existing_range": bevel_report["b3_within_range"],
        "rgba_body_render": render_report["film_transparent"] and render_report["color_mode"] == "RGBA",
        "no_baked_floor_shadow": not render_report["baked_floor_shadow"] and render_report["floor_geometry_count"] == 0,
        "r1_hashes_are_preserved": r1_report["all_source_hashes_preserved"],
        "render_outputs_exist": render_report["all_required_outputs_exist"],
        "one_x_dimensions_pass": render_report["all_1x_outputs_are_256_by_205"],
        "transparent_corners_pass": render_report["transparent_corner_check_passed"],
        "partial_alpha_pass": render_report["partial_alpha_check_passed"],
        "transparent_rgb_bleed_pass": render_report["transparent_rgb_bleed_check_passed"],
        "r2_stops_before_t1": REVISION_POLICY_R2["automatic_next_revision"] is None,
    }
    report = {
        "schema_version": 1,
        "asset_id": "reference/common-lookdev-anchor-r02-review-candidate",
        "revision": "R2",
        "source_revision": "R1",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "camera": camera_report,
        "color_management": color_report,
        "lights": lights,
        "materials": materials,
        "coupon_roots": coupon_roots,
        "bevels": bevel_report,
        "r1_regression": r1_report,
        "render": render_report,
        "next_gate": REVISION_POLICY_R2["next_gate"],
        "approval_boundary": REVISION_POLICY_R2["approval_boundary"],
    }
    OUTPUTS_R2["scene_inspection"].write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"COMMON_LOOKDEV_R2_SCENE_INSPECTION={OUTPUTS_R2['scene_inspection']}")
    print(f"COMMON_LOOKDEV_R2_SCENE_STATUS={report['status']}")


if __name__ == "__main__":
    main()
