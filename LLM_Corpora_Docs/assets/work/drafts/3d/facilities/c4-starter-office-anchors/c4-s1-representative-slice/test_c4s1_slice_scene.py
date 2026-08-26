"""Saved-scene tests for the C4-S1 representative facility slice."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4s1_slice_spec import CAMERA_CONTRACT, OUTPUTS, SLICE_CONTRACT  # noqa: E402


class C4S1SliceSceneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.scene = bpy.data.scenes.get("C4S1_L1_ASSEMBLY")

    def test_saved_blend_and_assembly_scene_are_present(self) -> None:
        self.assertEqual(Path(bpy.data.filepath).resolve(), OUTPUTS["blend"].resolve())
        self.assertIsNotNone(self.scene)

    def test_scene_contains_exact_approved_module_counts(self) -> None:
        floor_roots = [obj for obj in self.scene.objects if obj.get("module_kind") == "floor"]
        wall_roots = [obj for obj in self.scene.objects if obj.get("component_role") == "straight-wall-module-root"]
        corner_roots = [obj for obj in self.scene.objects if obj.get("component_role") == "inner-corner-module-root"]
        self.assertEqual(len(floor_roots), SLICE_CONTRACT["floor_modules"])
        self.assertEqual(len(wall_roots), SLICE_CONTRACT["straight_wall_modules"])
        self.assertEqual(len(corner_roots), SLICE_CONTRACT["inner_corner_modules"])

    def test_geometry_uses_only_B_W1_and_K2_approved_candidates(self) -> None:
        floor_roots = [obj for obj in self.scene.objects if obj.get("module_kind") == "floor"]
        wall_roots = [obj for obj in self.scene.objects if obj.get("component_role") == "straight-wall-module-root"]
        corner_root = next(obj for obj in self.scene.objects if obj.get("component_role") == "inner-corner-module-root")
        self.assertTrue(all(obj.get("candidate_id") == "calibration/C4-A-floor-micro-reveal-r01" for obj in floor_roots))
        self.assertTrue(all(obj.get("approved_candidate") == "C4-B-W1" for obj in wall_roots))
        self.assertEqual(corner_root.get("candidate_id"), "calibration/C4-C-square-post-r01")
        self.assertEqual(corner_root.get("orientation_id"), "O000")

    def test_pass_collections_are_separate(self) -> None:
        base = bpy.data.collections.get("C4S1_L1_FLOOR_BASE_SURFACE")
        body = bpy.data.collections.get("C4S1_L1_BODY_COMMON_WORLD_DEPTH")
        self.assertIsNotNone(base)
        self.assertIsNotNone(body)
        self.assertTrue(all(obj.get("module_kind") == "floor" or obj.get("render_pass") == "base-surface" for obj in base.objects))
        self.assertTrue(all(obj.get("module_kind") != "floor" for obj in body.objects))

    def test_camera_is_fixed_two_to_one_projection(self) -> None:
        self.assertEqual(self.scene.camera.data.type, "ORTHO")
        self.assertTrue(math.isclose(self.scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-5))
        self.assertEqual(list(self.scene.camera["tile_pixels_1x"]), [64, 32])

    def test_shadow_and_runtime_boundaries_remain_disabled(self) -> None:
        self.assertFalse(bool(self.scene["engine_shadow_enabled"])); self.assertFalse(bool(self.scene["baked_contact_shadow"])); self.assertFalse(bool(self.scene["runtime_registered"])); self.assertFalse(bool(self.scene["production_approved"]))
        self.assertTrue(all(not light.data.use_shadow for light in self.scene.objects if light.type == "LIGHT"))

    def test_body_instances_have_unique_stable_ids(self) -> None:
        roots = [obj for obj in self.scene.objects if obj.get("component_role") in {"straight-wall-module-root", "inner-corner-module-root"}]
        stable_ids = [obj.get("stable_instance_id") for obj in roots]
        self.assertTrue(all(stable_ids))
        self.assertEqual(len(stable_ids), len(set(stable_ids)))


if __name__ == "__main__":
    unittest.main(argv=[__file__])
