"""Saved Blender scene tests for C4-P1."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4p1_readiness_spec import CUTAWAY_CANDIDATES, GLOBAL_CONTRACT, ORIENTATION_RULES


class C4P1SceneTests(unittest.TestCase):
    def test_expected_scene_inventory(self) -> None:
        expected = {f"C4P1_CUTAWAY_{orientation}_{candidate}" for orientation in ORIENTATION_RULES for candidate in CUTAWAY_CANDIDATES}
        expected |= {"C4P1_MODULES_GREYBOX", "C4P1_MODULES_R2"}
        self.assertEqual({scene.name for scene in bpy.data.scenes}, expected)

    def test_every_scene_keeps_camera_projection(self) -> None:
        for scene in bpy.data.scenes:
            self.assertEqual(scene.camera.data.type, "ORTHO")
            self.assertEqual(list(scene["tile_pixels_1x"]), [64, 32])
            self.assertEqual(scene["projection"], "orthographic-isometric-2to1")

    def test_every_scene_keeps_scope_boundary(self) -> None:
        for scene in bpy.data.scenes:
            self.assertFalse(scene["runtime_registered"])
            self.assertFalse(scene["catalog_registered"])
            self.assertFalse(scene["production_approved"])
            self.assertEqual(scene["engine_shadow"], "separate-not-rendered")

    def test_cutaway_scene_front_segments_match_policy(self) -> None:
        for orientation, rule in ORIENTATION_RULES.items():
            scene = bpy.data.scenes[f"C4P1_CUTAWAY_{orientation}_F1"]
            for arm in ("horizontal", "vertical"):
                obj = scene.objects[f"C4P1_CUTAWAY_{orientation}_F1_{arm}"]
                expected = CUTAWAY_CANDIDATES["F1"]["front_wall_visible_height_bu"] if arm in rule["front_arms"] else GLOBAL_CONTRACT["wall_height_bu"]
                self.assertTrue(math.isclose(obj.dimensions.z, expected, abs_tol=1e-6))

    def test_f0_control_keeps_full_wall_height(self) -> None:
        for orientation in ORIENTATION_RULES:
            scene = bpy.data.scenes[f"C4P1_CUTAWAY_{orientation}_F0"]
            for arm in ("horizontal", "vertical"):
                self.assertTrue(math.isclose(scene.objects[f"C4P1_CUTAWAY_{orientation}_F0_{arm}"].dimensions.z, 1.62, abs_tol=1e-6))

    def test_mixed_orientation_orders_bracket_probe(self) -> None:
        for orientation in ("O090", "O270"):
            scene = bpy.data.scenes[f"C4P1_CUTAWAY_{orientation}_F1"]
            order = list(scene["deterministic_segment_order"])
            self.assertGreater(order.index("probe"), 0)
            self.assertLess(order.index("probe"), len(order) - 1)

    def test_module_scenes_contain_all_four_minimum_candidates(self) -> None:
        for look in ("GREYBOX", "R2"):
            scene = bpy.data.scenes[f"C4P1_MODULES_{look}"]
            ids = set(scene["candidate_modules"])
            self.assertEqual(ids, {"D1-door", "N1-window", "E1-external-corner", "CAP1-wall-end-cap"})
            self.assertFalse(scene["T_or_cross_junction_created"])

    def test_greybox_and_r2_module_geometry_is_identical(self) -> None:
        def geometry(scene_name: str) -> dict[str, tuple[tuple[float, ...], tuple[tuple[float, ...], ...]]]:
            result = {}
            for obj in bpy.data.scenes[scene_name].objects:
                stable_id = obj.get("stable_instance_id")
                if obj.type == "MESH" and stable_id:
                    dimensions = tuple(round(float(value), 6) for value in obj.dimensions)
                    vertices = tuple(tuple(round(float(axis), 6) for axis in vertex.co) for vertex in obj.data.vertices)
                    result[stable_id] = (dimensions, vertices)
            return result
        self.assertEqual(geometry("C4P1_MODULES_GREYBOX"), geometry("C4P1_MODULES_R2"))

    def test_no_mesh_contains_baked_contact_shadow(self) -> None:
        for scene in bpy.data.scenes:
            for obj in scene.objects:
                if obj.type == "MESH" and "baked_contact_shadow" in obj:
                    self.assertFalse(obj["baked_contact_shadow"])


if __name__ == "__main__":
    unittest.main(argv=[__file__])
