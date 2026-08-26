"""Saved-scene and rendered-output acceptance tests for Common Lookdev R1."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_data import (  # noqa: E402
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    COUPONS,
    MATERIAL_PRESETS,
    OUTPUTS,
)


class SavedSceneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not OUTPUTS["scene_inspection"].exists():
            raise AssertionError(f"missing saved-scene inspection: {OUTPUTS['scene_inspection']}")
        cls.report = json.loads(OUTPUTS["scene_inspection"].read_text(encoding="utf-8"))

    def test_saved_scene_uses_the_fixed_camera(self) -> None:
        camera = self.report["camera"]
        self.assertEqual(camera["type"], "ORTHO")
        self.assertEqual(camera["tile_pixels_1x"], CAMERA["tile_pixels_1x"])
        self.assertEqual(camera["basis_1x_pixels"]["column"], CAMERA["column_vector_pixels_1x"])
        self.assertEqual(camera["basis_1x_pixels"]["row"], CAMERA["row_vector_pixels_1x"])
        self.assertAlmostEqual(camera["orthographic_scale"], CAMERA["orthographic_scale"], places=6)

    def test_saved_scene_uses_the_explicit_agx_candidate(self) -> None:
        color = self.report["color_management"]
        self.assertEqual(color["view_transform"], COLOR_MANAGEMENT["view_transform"])
        self.assertEqual(color["look"], COLOR_MANAGEMENT["blender_look"])
        self.assertEqual(color["exposure"], COLOR_MANAGEMENT["exposure"])
        self.assertEqual(color["gamma"], COLOR_MANAGEMENT["gamma"])

    def test_saved_scene_contains_only_the_common_r1_rig(self) -> None:
        lights = self.report["lights"]
        self.assertEqual(len(lights), 3)
        expected = {definition["name"]: definition for definition in COMMON_RIG_R1["lights"].values()}
        self.assertEqual(set(lights), set(expected))
        for name, definition in expected.items():
            self.assertEqual(lights[name]["location"], definition["location"])
            self.assertEqual(lights[name]["energy"], definition["energy"])
            self.assertEqual(lights[name]["size"], definition["size"])

    def test_saved_scene_materials_match_the_common_inventory(self) -> None:
        materials = self.report["materials"]
        self.assertEqual(set(materials), set(MATERIAL_PRESETS))
        for material_id, definition in MATERIAL_PRESETS.items():
            self.assertAlmostEqual(materials[material_id]["roughness"], definition["roughness"], places=6)
            self.assertAlmostEqual(materials[material_id]["metallic"], definition["metallic"], places=6)
            self.assertAlmostEqual(
                materials[material_id]["transmission_weight"],
                definition["transmission_weight"],
                places=6,
            )

    def test_all_coupon_roots_share_camera_and_rig_and_are_non_content(self) -> None:
        coupon_roots = self.report["coupon_roots"]
        self.assertEqual(set(coupon_roots), set(COUPONS))
        for coupon_id, saved in coupon_roots.items():
            self.assertEqual(saved["camera"], "common-camera-r1")
            self.assertEqual(saved["rig"], "common-rig-r1")
            self.assertFalse(saved["stable_asset_id"])
            if coupon_id != "research-seat-control":
                self.assertTrue(saved["non_production_coupon"])

    def test_body_outputs_are_rgba_and_exclude_floor_shadows(self) -> None:
        render = self.report["render"]
        self.assertTrue(render["film_transparent"])
        self.assertEqual(render["color_mode"], "RGBA")
        self.assertFalse(render["baked_floor_shadow"])
        self.assertEqual(render["floor_geometry_count"], 0)
        self.assertTrue(render["all_required_outputs_exist"])
        self.assertTrue(render["all_1x_outputs_are_256_by_205"])
        self.assertTrue(render["transparent_corner_check_passed"])
        self.assertTrue(render["transparent_rgb_bleed_check_passed"])
        self.assertTrue(render["partial_alpha_check_passed"])

    def test_scene_inspection_and_render_validation_pass(self) -> None:
        self.assertEqual(self.report["status"], "pass")
        self.assertTrue(all(self.report["checks"].values()))
        self.assertTrue(OUTPUTS["blend"].exists())
        self.assertTrue(OUTPUTS["comparison_sheet"].exists())
        self.assertTrue(OUTPUTS["readability_sheet"].exists())


if __name__ == "__main__":
    unittest.main(argv=[__file__], verbosity=2)
