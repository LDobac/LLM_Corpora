"""Contract tests written before the C4-B wall specification."""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4b_wall_spec import (
    APPROVAL_BOUNDARY,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    ORIENTATIONS,
    RUNTIME_BOUNDARY,
    WALL_CONTRACT,
)


class C4BStraightWallSpecTests(unittest.TestCase):
    def test_projection_and_tile_size_remain_confirmed(self) -> None:
        self.assertEqual(CAMERA_CONTRACT["projection"], "orthographic-isometric-2to1")
        self.assertEqual(CAMERA_CONTRACT["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA_CONTRACT["source_pixel_basis_1x"], [[32, -16], [-32, -16]])

    def test_wall_is_exactly_one_tile_long_with_shared_proposal_thickness(self) -> None:
        self.assertEqual(WALL_CONTRACT["boundary_length_bu"], 1.0)
        self.assertEqual(WALL_CONTRACT["tile_footprint"], [1, 1])
        self.assertTrue(math.isclose(WALL_CONTRACT["shared_wall_thickness_bu_proposal"], 0.18))
        self.assertEqual(WALL_CONTRACT["canonical_boundary_endpoints_local_bu"], [[-0.5, 0.5, 0.0], [0.5, 0.5, 0.0]])

    def test_candidates_change_only_height(self) -> None:
        self.assertEqual(set(CANDIDATES), {"W1", "W2"})
        self.assertEqual({candidate["changed_variable"] for candidate in CANDIDATES.values()}, {"wall-height"})
        heights = [candidate["wall_height_bu"] for candidate in CANDIDATES.values()]
        self.assertEqual(heights, [1.62, 1.8])
        self.assertEqual(len(set(heights)), 2)

    def test_orientation_pair_is_one_rigid_source_transform(self) -> None:
        self.assertEqual(set(ORIENTATIONS), {"O000", "O090"})
        self.assertEqual(ORIENTATIONS["O000"]["root_rotation_z_degrees"], 0.0)
        self.assertEqual(ORIENTATIONS["O090"]["root_rotation_z_degrees"], -90.0)
        self.assertTrue(all(item["same_source_geometry_required"] for item in ORIENTATIONS.values()))

    def test_body_sort_uses_shared_world_depth_and_deterministic_tie_break(self) -> None:
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"], "shared-world-depth")
        self.assertEqual(
            DEPTH_OCCLUSION_CONTRACT["tie_break"],
            ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"],
        )
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["world_depth_formula"], "P + (A - O)")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["class_band_policy"], "prohibited")

    def test_shadow_is_separate_and_not_baked(self) -> None:
        self.assertFalse(RUNTIME_BOUNDARY["body_png_contains_shadow"])
        self.assertEqual(RUNTIME_BOUNDARY["engine_shadow"], "separate-pass-not-baked")
        self.assertEqual(RUNTIME_BOUNDARY["S2_shadow_kernel"]["ring_count"], 8)

    def test_c4a_b_is_the_floor_regression_input(self) -> None:
        floor = WALL_CONTRACT["floor_regression_input"]
        self.assertEqual(floor["candidate"], "B")
        self.assertEqual(floor["panel_inset_bu"], 0.018)
        self.assertEqual(floor["underlay_drop_bu"], 0.012)
        self.assertEqual(floor["approval_status"], "scoped-visual-approved")

    def test_gate_does_not_approve_runtime_material_or_extensions(self) -> None:
        self.assertEqual(APPROVAL_BOUNDARY["current_gate"], "C4-B-straight-wall-geometry-visual-review")
        self.assertFalse(APPROVAL_BOUNDARY["production_authority"])
        self.assertFalse(APPROVAL_BOUNDARY["runtime_registration"])
        self.assertFalse(APPROVAL_BOUNDARY["material_assignment_authority"])
        self.assertFalse(APPROVAL_BOUNDARY["C4_C_approval"])
        self.assertFalse(APPROVAL_BOUNDARY["extension_modules_approval"])


if __name__ == "__main__":
    unittest.main(argv=[__file__])
