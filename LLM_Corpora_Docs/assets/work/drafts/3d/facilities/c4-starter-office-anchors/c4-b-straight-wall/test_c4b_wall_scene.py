"""Saved-scene tests for the generated C4-B Blender source."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4b_wall_spec import CAMERA_CONTRACT, CANDIDATES, ORIENTATIONS, OUTPUTS, WALL_CONTRACT


def scene_name(candidate: str, orientation: str, repeat: bool) -> str:
    return f"C4B_{candidate}_{orientation}_{'REPEAT_2' if repeat else 'SINGLE'}"


class C4BStraightWallSavedSceneTests(unittest.TestCase):
    def test_expected_scenes_and_saved_path_exist(self) -> None:
        self.assertEqual(Path(bpy.data.filepath).resolve(), OUTPUTS["blend"].resolve())
        for candidate in CANDIDATES:
            for orientation in ORIENTATIONS:
                self.assertIsNotNone(bpy.data.scenes.get(scene_name(candidate, orientation, False)))
                self.assertIsNotNone(bpy.data.scenes.get(scene_name(candidate, orientation, True)))

    def test_scene_pass_boundaries_are_explicit(self) -> None:
        for candidate in CANDIDATES:
            for orientation in ORIENTATIONS:
                for repeat in (False, True):
                    scene = bpy.data.scenes[scene_name(candidate, orientation, repeat)]
                    self.assertEqual(scene["wall_body_pass"], "common-occludable-world-depth")
                    self.assertEqual(scene["floor_reference_pass"], "base-surface")
                    self.assertTrue(scene["common_world_depth_participation"])
                    self.assertFalse(scene["engine_shadow_enabled"])
                    self.assertFalse(scene["baked_contact_shadow"])
                    self.assertEqual(scene["floor_regression_candidate"], "C4-A-B")

    def test_wall_mesh_has_exact_length_thickness_and_candidate_height(self) -> None:
        expected_thickness = WALL_CONTRACT["shared_wall_thickness_bu_proposal"]
        for candidate, definition in CANDIDATES.items():
            scene = bpy.data.scenes[scene_name(candidate, "O000", False)]
            wall = next(obj for obj in scene.objects if obj.get("component_role") == "straight-wall-body")
            xs = [vertex.co.x for vertex in wall.data.vertices]
            ys = [vertex.co.y for vertex in wall.data.vertices]
            zs = [vertex.co.z for vertex in wall.data.vertices]
            self.assertTrue(math.isclose(max(xs) - min(xs), 1.0, abs_tol=1e-7))
            self.assertTrue(math.isclose(max(ys) - min(ys), expected_thickness, abs_tol=1e-7))
            self.assertTrue(math.isclose(max(zs) - min(zs), definition["wall_height_bu"], abs_tol=1e-7))
            self.assertTrue(math.isclose(min(zs), 0.0, abs_tol=1e-7))

    def test_orientation_pair_reuses_one_mesh_data_block(self) -> None:
        for candidate in CANDIDATES:
            first_scene = bpy.data.scenes[scene_name(candidate, "O000", False)]
            second_scene = bpy.data.scenes[scene_name(candidate, "O090", False)]
            first = next(obj for obj in first_scene.objects if obj.get("component_role") == "straight-wall-body")
            second = next(obj for obj in second_scene.objects if obj.get("component_role") == "straight-wall-body")
            self.assertIs(first.data, second.data)

    def test_roots_hold_only_the_declared_rigid_rotation(self) -> None:
        for candidate in CANDIDATES:
            for orientation, definition in ORIENTATIONS.items():
                scene = bpy.data.scenes[scene_name(candidate, orientation, False)]
                root = next(obj for obj in scene.objects if obj.get("component_role") == "straight-wall-module-root")
                delta = root.rotation_euler.z - math.radians(definition["root_rotation_z_degrees"])
                self.assertTrue(math.isclose(math.sin(delta), 0.0, abs_tol=1e-6))
                self.assertTrue(math.isclose(math.cos(delta), 1.0, abs_tol=1e-6))
                self.assertEqual(list(root.scale), [1.0, 1.0, 1.0])

    def test_floor_reference_uses_approved_B_geometry(self) -> None:
        for candidate in CANDIDATES:
            scene = bpy.data.scenes[scene_name(candidate, "O000", False)]
            roots = [obj for obj in scene.objects if obj.get("module_kind") == "floor"]
            self.assertEqual(len(roots), 1)
            underlay = [obj for obj in scene.objects if obj.get("component_role") == "opaque-repeat-seam-underlay"]
            self.assertEqual(len(underlay), 1)
            top = next(obj for obj in scene.objects if obj.get("component_role") == "walkable-top-surface")
            xs = [vertex.co.x for vertex in top.data.vertices]
            self.assertTrue(math.isclose(min(xs), 0.018, abs_tol=1e-7))
            self.assertTrue(math.isclose(max(xs), 0.982, abs_tol=1e-7))

    def test_camera_and_shadowless_review_rig_are_fixed(self) -> None:
        for candidate in CANDIDATES:
            for orientation in ORIENTATIONS:
                scene = bpy.data.scenes[scene_name(candidate, orientation, False)]
                self.assertEqual(scene.camera.data.type, "ORTHO")
                self.assertTrue(math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-7))
                lights = [obj for obj in scene.objects if obj.type == "LIGHT"]
                self.assertEqual(len(lights), 3)
                self.assertTrue(all(not light.data.use_shadow for light in lights))


if __name__ == "__main__":
    unittest.main(argv=[__file__])
