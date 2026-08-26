from __future__ import annotations

import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4a_floor_spec import (
    APPROVAL_BOUNDARY,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    FLOOR_CONTRACT,
    OUTPUTS,
    RUNTIME_BOUNDARY,
)


class C4AFloorSpecTests(unittest.TestCase):
    def test_floor_keeps_confirmed_projection_and_tile_contract(self) -> None:
        self.assertEqual(CAMERA_CONTRACT["projection"], "orthographic-isometric-2to1")
        self.assertEqual(CAMERA_CONTRACT["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA_CONTRACT["source_pixel_basis_1x"], [[32, -16], [-32, -16]])
        self.assertEqual(CAMERA_CONTRACT["runtime_pixel_basis_1x"], [[32, 16], [-32, 16]])
        self.assertEqual(FLOOR_CONTRACT["tile_footprint"], [1, 1])
        self.assertEqual(FLOOR_CONTRACT["blender_units_per_tile_edge"], 1.0)

    def test_review_canvas_has_padding_but_preserves_exact_tile_extent(self) -> None:
        self.assertEqual(FLOOR_CONTRACT["canvas_pixels_1x"], [72, 40])
        self.assertEqual(FLOOR_CONTRACT["origin_pixels_1x"], [36.0, 20.0])
        self.assertEqual(FLOOR_CONTRACT["projected_tile_extent_pixels_1x"], [64.0, 32.0])
        self.assertEqual(FLOOR_CONTRACT["projected_tile_vertices_pixels_1x"], [
            [36.0, 4.0],
            [68.0, 20.0],
            [36.0, 36.0],
            [4.0, 20.0],
        ])

    def test_candidates_change_only_repeat_seam_treatment(self) -> None:
        self.assertEqual(set(CANDIDATES), {"A", "B"})
        self.assertEqual(CANDIDATES["A"]["changed_variable"], "repeat-seam-treatment")
        self.assertEqual(CANDIDATES["B"]["changed_variable"], "repeat-seam-treatment")
        self.assertEqual(CANDIDATES["A"]["panel_inset_bu"], 0.0)
        self.assertGreater(CANDIDATES["B"]["panel_inset_bu"], 0.0)
        for candidate in CANDIDATES.values():
            self.assertEqual(candidate["status"], "review-candidate-not-approved")
            self.assertIsNone(candidate["stable_asset_id"])
            self.assertIsNone(candidate["content_id"])
            self.assertEqual(candidate["material_scope"], "neutral-technical-greybox-only")

    def test_floor_is_separate_base_pass_with_diagnostic_depth_anchor(self) -> None:
        self.assertEqual(RUNTIME_BOUNDARY["body_pass"], "base-surface-separate")
        self.assertFalse(RUNTIME_BOUNDARY["participates_in_common_occludable_world_depth"])
        self.assertEqual(RUNTIME_BOUNDARY["engine_shadow"], "separate-pass-not-baked")
        self.assertFalse(RUNTIME_BOUNDARY["shadow_enabled_for_floor_anchor"])
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_1x"], [36.0, 36.0])
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["pixel_depth_anchor_role"], "diagnostic-near-vertex-only")
        self.assertEqual(len(DEPTH_OCCLUSION_CONTRACT["near_occlusion_baseline_segments_1x"]), 2)

    def test_future_wall_and_corner_contract_uses_shared_depth_not_class_bands(self) -> None:
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"], "shared-world-depth")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["tie_break"], ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"])
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["single_anchor_failure_action"], "prove-segmented-parts-or-multiple-anchors-in-assembly-review")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["front_wall_policy"], "future-user-gate-after-c4-evidence")

    def test_outputs_stay_inside_draft_review_and_prompt_boundaries(self) -> None:
        self.assertIn("work\\drafts\\3d\\facilities", str(OUTPUTS["blend"]))
        self.assertIn("work\\review\\3d\\facilities", str(OUTPUTS["review_sheet"]))
        self.assertIn("work\\prompts\\facilities", str(OUTPUTS["execution_brief"]))
        self.assertNotIn("work\\approved", str(OUTPUTS))
        self.assertNotIn("assets\\runtime", str(OUTPUTS))

    def test_approval_boundary_is_visual_geometry_only(self) -> None:
        self.assertEqual(APPROVAL_BOUNDARY["current_gate"], "C4-A-floor-geometry-and-repeat-seam-visual-review")
        self.assertFalse(APPROVAL_BOUNDARY["production_authority"])
        self.assertFalse(APPROVAL_BOUNDARY["runtime_registration"])
        self.assertFalse(APPROVAL_BOUNDARY["material_assignment_authority"])


if __name__ == "__main__":
    unittest.main(argv=[__file__])
