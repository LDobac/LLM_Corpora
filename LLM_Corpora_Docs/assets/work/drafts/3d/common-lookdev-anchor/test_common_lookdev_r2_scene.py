"""Saved-scene and output acceptance tests for Common Lookdev R2."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_data import CAMERA, COLOR_MANAGEMENT, COMMON_RIG_R1, OUTPUTS  # noqa: E402
from common_lookdev_r2_data import (  # noqa: E402
    BEVEL_TIERS_R2,
    MATERIAL_PRESETS_R2,
    OUTPUTS_R2,
)


class CommonLookdevR2SceneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not OUTPUTS_R2["scene_inspection"].exists():
            raise AssertionError(f"missing R2 scene inspection: {OUTPUTS_R2['scene_inspection']}")
        cls.report = json.loads(OUTPUTS_R2["scene_inspection"].read_text(encoding="utf-8"))

    def test_r2_preserves_r1_camera_agx_and_rig(self) -> None:
        self.assertEqual(self.report["camera"]["type"], "ORTHO")
        self.assertEqual(self.report["camera"]["tile_pixels_1x"], CAMERA["tile_pixels_1x"])
        self.assertAlmostEqual(
            self.report["camera"]["orthographic_scale"], CAMERA["orthographic_scale"], places=6
        )
        self.assertEqual(self.report["color_management"]["view_transform"], COLOR_MANAGEMENT["view_transform"])
        self.assertEqual(self.report["color_management"]["look"], COLOR_MANAGEMENT["blender_look"])
        self.assertEqual(
            set(self.report["lights"]),
            {definition["name"] for definition in COMMON_RIG_R1["lights"].values()},
        )

    def test_r2_materials_and_b3_width_match_limited_correction_data(self) -> None:
        self.assertEqual(set(self.report["materials"]), set(MATERIAL_PRESETS_R2))
        for material_id, definition in MATERIAL_PRESETS_R2.items():
            saved = self.report["materials"][material_id]
            self.assertEqual(saved["base_color_srgb"], definition["base_color_srgb"])
            self.assertAlmostEqual(saved["roughness"], definition["roughness"], places=6)
            self.assertAlmostEqual(
                saved["specular_ior_level"], definition["specular_ior_level"], places=6
            )
        self.assertTrue(self.report["bevels"]["b3_within_range"])
        self.assertLessEqual(
            self.report["bevels"]["maximum_b3_width_bu"],
            BEVEL_TIERS_R2["B3"]["default_bu"],
        )

    def test_r1_files_are_preserved_and_r2_outputs_are_complete(self) -> None:
        self.assertTrue(self.report["r1_regression"]["all_source_hashes_preserved"])
        self.assertTrue(OUTPUTS["blend"].exists())
        for path in OUTPUTS_R2.values():
            self.assertTrue(path.exists(), path)
        self.assertEqual(self.report["render"]["one_x_count"], 10)
        self.assertTrue(self.report["render"]["all_1x_outputs_are_256_by_205"])
        self.assertTrue(self.report["render"]["transparent_corner_check_passed"])
        self.assertTrue(self.report["render"]["partial_alpha_check_passed"])
        self.assertTrue(self.report["render"]["transparent_rgb_bleed_check_passed"])

    def test_r2_stops_at_visual_gate_without_t1(self) -> None:
        self.assertEqual(self.report["revision"], "R2")
        self.assertEqual(self.report["next_gate"], "explicit-user-visual-review-before-T1")
        self.assertEqual(self.report["status"], "pass")
        self.assertTrue(all(self.report["checks"].values()))


if __name__ == "__main__":
    unittest.main(argv=[__file__], verbosity=2)
