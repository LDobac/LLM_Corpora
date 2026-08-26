from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4a_floor_spec import CAMERA_CONTRACT, CANDIDATES, OUTPUTS  # noqa: E402


class C4AFloorSceneTests(unittest.TestCase):
    def test_expected_candidate_scenes_exist(self) -> None:
        for candidate_key in CANDIDATES:
            self.assertIn(f"C4A_{candidate_key}_SINGLE", bpy.data.scenes)
            self.assertIn(f"C4A_{candidate_key}_REPEAT_2X2", bpy.data.scenes)

    def test_candidate_geometry_inventory_is_deterministic(self) -> None:
        expected = {
            "C4A_A_SINGLE": 1,
            "C4A_A_REPEAT_2X2": 4,
            "C4A_B_SINGLE": 2,
            "C4A_B_REPEAT_2X2": 8,
        }
        for scene_name, expected_meshes in expected.items():
            meshes = [obj for obj in bpy.data.scenes[scene_name].objects if obj.type == "MESH"]
            self.assertEqual(len(meshes), expected_meshes, scene_name)

    def test_candidate_pairs_keep_camera_rotation_and_scale(self) -> None:
        for suffix in ("SINGLE", "REPEAT_2X2"):
            camera_a = bpy.data.scenes[f"C4A_A_{suffix}"].camera
            camera_b = bpy.data.scenes[f"C4A_B_{suffix}"].camera
            self.assertAlmostEqual(camera_a.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], places=5)
            self.assertAlmostEqual(camera_b.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], places=5)
            for left, right in zip(camera_a.rotation_euler, camera_b.rotation_euler):
                self.assertTrue(math.isclose(left, right, abs_tol=1e-7))

    def test_floor_is_base_pass_without_baked_or_engine_shadow(self) -> None:
        for candidate_key in CANDIDATES:
            for suffix in ("SINGLE", "REPEAT_2X2"):
                scene = bpy.data.scenes[f"C4A_{candidate_key}_{suffix}"]
                self.assertTrue(scene["base_surface_pass"])
                self.assertFalse(scene["common_world_depth_participation"])
                self.assertFalse(scene["engine_shadow_enabled"])
                self.assertFalse(scene["baked_floor_shadow"])
                self.assertFalse(scene["production_material_authority"])

    def test_loaded_file_is_the_draft_blend(self) -> None:
        self.assertEqual(Path(bpy.data.filepath).resolve(), OUTPUTS["blend"].resolve())


if __name__ == "__main__":
    unittest.main(argv=[__file__])

