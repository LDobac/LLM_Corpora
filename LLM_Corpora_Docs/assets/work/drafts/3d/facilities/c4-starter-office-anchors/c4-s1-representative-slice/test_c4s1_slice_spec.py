"""Pure contract tests for the approved C4-S1 representative slice scope."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4s1_slice_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    LOOK_CANDIDATE,
    OUTPUTS,
    RUNTIME_BOUNDARY,
    SLICE_CONTRACT,
)


class C4S1SliceSpecTests(unittest.TestCase):
    def test_approved_scope_is_exactly_one_three_by_three_rear_wall_slice(self) -> None:
        self.assertEqual(SLICE_CONTRACT["slice_id"], "C4-S1")
        self.assertEqual(SLICE_CONTRACT["floor_layout_tiles"], [3, 3])
        self.assertEqual(SLICE_CONTRACT["floor_modules"], 9)
        self.assertEqual(SLICE_CONTRACT["straight_wall_modules"], 4)
        self.assertEqual(SLICE_CONTRACT["inner_corner_modules"], 1)
        self.assertEqual(SLICE_CONTRACT["corner_candidate"], "C4-C-K2")
        self.assertEqual(SLICE_CONTRACT["corner_orientation"], "O000")

    def test_layout_contains_no_front_wall_or_extension_module(self) -> None:
        self.assertEqual(SLICE_CONTRACT["visible_wall_roles"], ["far-y-wall", "far-x-wall"])
        self.assertFalse(SLICE_CONTRACT["front_wall_included"])
        self.assertEqual(SLICE_CONTRACT["extension_modules"], [])
        self.assertFalse(SLICE_CONTRACT["full_office_layout"])

    def test_approved_module_authorities_are_pinned(self) -> None:
        self.assertEqual(AUTHORITY_INPUTS["c4a_floor_B_approval"]["sha256_at_approval"], "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10")
        self.assertEqual(AUTHORITY_INPUTS["c4b_wall_W1_approval"]["sha256_at_approval"], "757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726")
        self.assertEqual(AUTHORITY_INPUTS["c4c_corner_K2_approval"]["sha256_at_approval"], "1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9")

    def test_camera_preserves_two_to_one_sixty_four_by_thirty_two_projection(self) -> None:
        self.assertEqual(CAMERA_CONTRACT["projection"], "orthographic-isometric-2to1")
        self.assertEqual(CAMERA_CONTRACT["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA_CONTRACT["canvas_pixels_1x"], [256, 192])
        self.assertEqual(CAMERA_CONTRACT["work_scale"], 4)

    def test_floor_body_and_shadow_boundaries_remain_separate(self) -> None:
        self.assertEqual(RUNTIME_BOUNDARY["floor_pass"], "base-surface-separate")
        self.assertEqual(RUNTIME_BOUNDARY["body_pass"], "common-occludable-world-depth")
        self.assertEqual(RUNTIME_BOUNDARY["engine_shadow"], "separate-pass-not-baked")
        self.assertFalse(RUNTIME_BOUNDARY["shadow_rendered_for_C4S1"])
        self.assertFalse(RUNTIME_BOUNDARY["body_png_contains_shadow"])

    def test_depth_contract_uses_pixel_anchors_without_class_bands(self) -> None:
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["world_depth_formula"], "P + (A - O)")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["tie_break"], ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"])
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["class_band_policy"], "prohibited")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["corner_segment_requirement"], "preserve-two-wall-arm-segments-even-though-O000-single-order-is-sufficient")

    def test_look_is_one_nonproduction_candidate(self) -> None:
        self.assertEqual(LOOK_CANDIDATE["candidate_id"], "L1")
        self.assertTrue(LOOK_CANDIDATE["nonproduction"])
        self.assertFalse(LOOK_CANDIDATE["material_assignment_authority"])
        self.assertEqual(LOOK_CANDIDATE["variants"], 1)

    def test_gate_does_not_authorize_runtime_production_or_extensions(self) -> None:
        self.assertTrue(APPROVAL_BOUNDARY["scope_approved"])
        self.assertFalse(APPROVAL_BOUNDARY["visual_approved"])
        self.assertFalse(APPROVAL_BOUNDARY["production_authority"])
        self.assertFalse(APPROVAL_BOUNDARY["runtime_registration"])
        self.assertFalse(APPROVAL_BOUNDARY["cutaway_approval"])
        self.assertFalse(APPROVAL_BOUNDARY["extension_modules_approval"])
        self.assertTrue(all("work\\approved" not in str(path) for path in OUTPUTS.values()))
        self.assertTrue(all("assets\\runtime" not in str(path) for path in OUTPUTS.values()))


if __name__ == "__main__":
    unittest.main(argv=[__file__])
