from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_production_authority import CONSUMER_CONTRACTS, DOCS_ROOT, sha256  # noqa: E402
from common_lookdev_r2_data import (  # noqa: E402
    BEVEL_TIERS_R2,
    CAMERA_R2,
    COLOR_MANAGEMENT_R2,
    COMMON_RIG_R2,
    MATERIAL_PRESETS_R2,
)


OUTPUT = HERE / "common-lookdev-anchor_r02.production-authority-scene-audit.json"


def close(a: float, b: float, tolerance: float = 1e-5) -> bool:
    return math.isclose(float(a), float(b), abs_tol=tolerance, rel_tol=tolerance)


def scene_objects(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return list(scene.objects)


def common_materials() -> list[bpy.types.Material]:
    return [material for material in bpy.data.materials if material.get("preset_id") in MATERIAL_PRESETS_R2]


def material_matches(material: bpy.types.Material) -> bool:
    preset_id = material.get("preset_id")
    if preset_id not in MATERIAL_PRESETS_R2:
        return False
    expected = MATERIAL_PRESETS_R2[preset_id]
    scalar_keys = ["metallic", "roughness", "ior", "transmission_weight", "anisotropic", "specular_ior_level"]
    return (
        material.get("base_color_srgb") == expected["base_color_srgb"]
        and material.get("self_ao") == expected["self_ao"]
        and material.get("default_bevel_tier") == expected["default_bevel_tier"]
        and all(close(material.get(key), expected[key]) for key in scalar_keys)
    )


def scene_has_common_camera(scene: bpy.types.Scene) -> bool:
    return bool(
        scene.camera
        and scene.camera.type == "CAMERA"
        and scene.camera.data.type == "ORTHO"
        and close(scene.camera.data.ortho_scale, CAMERA_R2["orthographic_scale"])
    )


def scene_has_common_color_management(scene: bpy.types.Scene) -> bool:
    return (
        scene.view_settings.view_transform == COLOR_MANAGEMENT_R2["view_transform"]
        and scene.view_settings.look == COLOR_MANAGEMENT_R2["blender_look"]
        and close(scene.view_settings.exposure, COLOR_MANAGEMENT_R2["exposure"])
        and close(scene.view_settings.gamma, COLOR_MANAGEMENT_R2["gamma"])
    )


def scene_has_common_rig(scene: bpy.types.Scene) -> bool:
    lights = [obj for obj in scene_objects(scene) if obj.type == "LIGHT" and obj.get("rig_id") == COMMON_RIG_R2["id"]]
    if len(lights) != len(COMMON_RIG_R2["lights"]):
        return False
    by_role = {obj.get("light_role"): obj for obj in lights}
    for role, expected in COMMON_RIG_R2["lights"].items():
        obj = by_role.get(role)
        if obj is None:
            return False
        if not (close(obj.data.energy, expected["energy"]) and close(obj.data.size, expected["size"])):
            return False
        if obj.data.shape != expected["shape"]:
            return False
        if obj.get("color_srgb") != expected["color_srgb"]:
            return False
    return True


def bevel_is_compatible(obj: bpy.types.Object, width: float) -> bool:
    for tier in BEVEL_TIERS_R2.values():
        if tier["range_bu"][0] - 1e-6 <= width <= tier["range_bu"][1] + 1e-6:
            return True
    nonzero_dimensions = [abs(float(value)) for value in obj.dimensions if abs(float(value)) > 1e-6]
    return bool(nonzero_dimensions and width <= min(nonzero_dimensions) * 0.25 + 1e-6)


def inspect_consumer(consumer_id: str, contract: dict[str, Any]) -> dict[str, Any]:
    blend_relative, expected_hash = contract["evidence"]["blend"]
    blend_path = DOCS_ROOT / blend_relative
    bpy.ops.wm.open_mainfile(filepath=str(blend_path))

    materials = common_materials()
    render_scenes = [scene for scene in bpy.data.scenes if scene.camera is not None]
    bevels: list[dict[str, Any]] = []
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        for modifier in obj.modifiers:
            if modifier.type == "BEVEL":
                width = float(modifier.width)
                bevels.append({"object": obj.name, "width_bu": width, "compatible": bevel_is_compatible(obj, width)})

    checks = {
        "blend_hash_locked": sha256(blend_path) == expected_hash,
        "common_material_inventory_present": bool(materials),
        "common_material_values_exact": bool(materials) and all(material_matches(material) for material in materials),
        "orthographic_camera_basis_exact": bool(render_scenes) and all(scene_has_common_camera(scene) for scene in render_scenes),
        "AgX_contract_exact": bool(render_scenes) and all(scene_has_common_color_management(scene) for scene in render_scenes),
        "transparent_body_enabled": bool(render_scenes) and all(scene.render.film_transparent for scene in render_scenes),
        "three_area_rig_exact": bool(render_scenes) and all(scene_has_common_rig(scene) for scene in render_scenes),
        "no_baked_shadow_flag_true": not any(scene.get("baked_floor_shadow") is True for scene in render_scenes),
        "bevel_ranges_or_local_thickness_cap": bool(bevels) and all(item["compatible"] for item in bevels),
    }
    return {
        "consumer_id": consumer_id,
        "blend_path": str(blend_path),
        "blend_sha256": sha256(blend_path),
        "render_scene_count": len(render_scenes),
        "common_material_count": len(materials),
        "common_material_preset_ids": sorted({material.get("preset_id") for material in materials}),
        "bevel_modifier_count": len(bevels),
        "bevel_widths_bu": sorted({round(item["width_bu"], 6) for item in bevels}),
        "checks": checks,
        "passed": sum(checks.values()),
        "failed": sum(not value for value in checks.values()),
    }


def main() -> None:
    consumers = [inspect_consumer(consumer_id, contract) for consumer_id, contract in CONSUMER_CONTRACTS.items()]
    passed = sum(item["passed"] for item in consumers)
    failed = sum(item["failed"] for item in consumers)
    result = {
        "schema_version": 1,
        "audit_id": "common-lookdev-anchor-r02-saved-consumer-scene-cross-audit",
        "status": "PASS" if failed == 0 else "FAIL",
        "passed": passed,
        "failed": failed,
        "total": passed + failed,
        "contract_boundary": {
            "material_values": "exact R2 preset custom properties",
            "bevel": "R2 tier range or unchanged local-thickness cap at or below 25 percent",
            "camera": "orthographic scale and projection basis; downstream review crop is not authority",
            "shadow": "no baked-floor-shadow true flag; engine S2 remains separate",
            "facility_floor": "C4 base-surface content is not a shadow catcher and is outside no-floor coupon geometry rule",
        },
        "consumers": consumers,
    }
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(OUTPUT), "status": result["status"], "passed": passed, "failed": failed}, indent=2))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
