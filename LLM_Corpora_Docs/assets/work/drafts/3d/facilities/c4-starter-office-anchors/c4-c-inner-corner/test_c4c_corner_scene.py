"""Saved Blender scene tests for C4-C corner candidates and assemblies."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4c_corner_spec import CAMERA_CONTRACT, CANDIDATES, MINIMUM_OFFICE_ASSEMBLY, ORIENTATIONS, OUTPUTS


class C4CInnerCornerSavedSceneTests(unittest.TestCase):
    def test_saved_path_and_expected_scenes(self) -> None:
        self.assertEqual(Path(bpy.data.filepath).resolve(), OUTPUTS["blend"].resolve())
        for candidate in CANDIDATES:
            for orientation in ORIENTATIONS:
                self.assertIsNotNone(bpy.data.scenes.get(f"C4C_{candidate}_{orientation}_SINGLE"))
            self.assertIsNotNone(bpy.data.scenes.get(f"C4C_{candidate}_CONNECTION"))
            self.assertIsNotNone(bpy.data.scenes.get(f"C4C_{candidate}_OFFICE"))

    def test_scene_pass_and_shadow_boundaries(self) -> None:
        for candidate in CANDIDATES:
            for orientation in ORIENTATIONS:
                scene = bpy.data.scenes[f"C4C_{candidate}_{orientation}_SINGLE"]
                self.assertEqual(scene["body_pass"], "common-occludable-world-depth")
                self.assertEqual(scene["floor_pass"], "base-surface")
                self.assertFalse(scene["engine_shadow_enabled"])
                self.assertFalse(scene["baked_contact_shadow"])
                lights = [obj for obj in scene.objects if obj.type == "LIGHT"]
                self.assertEqual(len(lights), 3)
                self.assertTrue(all(not light.data.use_shadow for light in lights))

    def test_candidate_component_count_and_height(self) -> None:
        for candidate, definition in CANDIDATES.items():
            scene = bpy.data.scenes[f"C4C_{candidate}_O000_SINGLE"]
            components = [obj for obj in scene.objects if obj.get("component_role") in {"clean-L-corner-body", "corner-arm-horizontal", "corner-arm-vertical", "corner-post"}]
            self.assertEqual(len(components), definition["component_count"])
            for obj in components:
                zs = [vertex.co.z for vertex in obj.data.vertices]
                self.assertTrue(math.isclose(min(zs), 0.0, abs_tol=1e-7))
                self.assertTrue(math.isclose(max(zs), 1.62, abs_tol=1e-7))

    def test_orientations_reuse_the_same_source_mesh_set(self) -> None:
        for candidate in CANDIDATES:
            source_sets = []
            for orientation in ORIENTATIONS:
                scene = bpy.data.scenes[f"C4C_{candidate}_{orientation}_SINGLE"]
                source_sets.append(sorted(obj.data.name for obj in scene.objects if obj.get("corner_source_component")))
            self.assertTrue(all(item == source_sets[0] for item in source_sets[1:]))

    def test_approved_W1_mesh_is_appended_and_reused(self) -> None:
        mesh = bpy.data.meshes.get("C4B_W1_CanonicalWallMesh")
        self.assertIsNotNone(mesh)
        xs = [vertex.co.x for vertex in mesh.vertices]
        ys = [vertex.co.y for vertex in mesh.vertices]
        zs = [vertex.co.z for vertex in mesh.vertices]
        self.assertTrue(math.isclose(max(xs) - min(xs), 1.0, abs_tol=1e-7))
        self.assertTrue(math.isclose(max(ys) - min(ys), 0.18, abs_tol=1e-7))
        self.assertTrue(math.isclose(max(zs) - min(zs), 1.62, abs_tol=1e-7))

    def test_minimum_office_has_exact_module_counts(self) -> None:
        for candidate in CANDIDATES:
            scene = bpy.data.scenes[f"C4C_{candidate}_OFFICE"]
            floor_roots = [obj for obj in scene.objects if obj.get("module_kind") == "floor"]
            straight_roots = [obj for obj in scene.objects if obj.get("component_role") == "straight-wall-module-root"]
            corner_roots = [obj for obj in scene.objects if obj.get("component_role") == "inner-corner-module-root"]
            self.assertEqual(len(floor_roots), MINIMUM_OFFICE_ASSEMBLY["floor_modules"])
            self.assertEqual(len(straight_roots), MINIMUM_OFFICE_ASSEMBLY["straight_wall_modules"])
            self.assertEqual(len(corner_roots), MINIMUM_OFFICE_ASSEMBLY["inner_corner_modules"])

    def test_camera_contract_is_fixed(self) -> None:
        for candidate in CANDIDATES:
            scene = bpy.data.scenes[f"C4C_{candidate}_O000_SINGLE"]
            self.assertEqual(scene.camera.data.type, "ORTHO")
            self.assertTrue(math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-7))


if __name__ == "__main__":
    unittest.main(argv=[__file__])
