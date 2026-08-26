"""Contract tests written before the C4-C inner-corner specification."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4c_corner_spec import (
    APPROVAL_BOUNDARY,
    CANDIDATES,
    CORNER_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    MINIMUM_OFFICE_ASSEMBLY,
    OCCLUSION_PROOF,
    ORIENTATIONS,
    RUNTIME_BOUNDARY,
)


class C4CInnerCornerSpecTests(unittest.TestCase):
    def test_approved_floor_and_wall_inputs_are_locked(self) -> None:
        self.assertEqual(CORNER_CONTRACT["floor_regression_input"], {"candidate": "C4-A-B", "status": "scoped-visual-approved"})
        self.assertEqual(CORNER_CONTRACT["wall_regression_input"]["candidate"], "C4-B-W1")
        self.assertEqual(CORNER_CONTRACT["wall_regression_input"]["height_bu"], 1.62)
        self.assertEqual(CORNER_CONTRACT["wall_regression_input"]["thickness_bu"], 0.18)

    def test_candidates_change_only_corner_join_treatment(self) -> None:
        self.assertEqual(set(CANDIDATES), {"K1", "K2"})
        self.assertEqual({item["changed_variable"] for item in CANDIDATES.values()}, {"inner-corner-join-treatment"})
        self.assertEqual(CANDIDATES["K1"]["join_kind"], "clean-L-union")
        self.assertEqual(CANDIDATES["K2"]["join_kind"], "0.22-BU-square-corner-post")

    def test_four_orientations_are_rigid_source_variants(self) -> None:
        self.assertEqual(set(ORIENTATIONS), {"O000", "O090", "O180", "O270"})
        self.assertEqual([ORIENTATIONS[key]["root_rotation_z_degrees"] for key in ORIENTATIONS], [0.0, -90.0, -180.0, -270.0])
        self.assertTrue(all(item["same_source_geometry_required"] for item in ORIENTATIONS.values()))

    def test_neighbor_and_minimum_office_assemblies_match_C4_scope(self) -> None:
        self.assertEqual(CORNER_CONTRACT["required_neighbor_test"], "straight-wall-W1-to-inner-corner")
        self.assertEqual(MINIMUM_OFFICE_ASSEMBLY["floor_modules"], 4)
        self.assertEqual(MINIMUM_OFFICE_ASSEMBLY["floor_layout_tiles"], [2, 2])
        self.assertEqual(MINIMUM_OFFICE_ASSEMBLY["straight_wall_modules"], 2)
        self.assertEqual(MINIMUM_OFFICE_ASSEMBLY["inner_corner_modules"], 1)

    def test_world_depth_contract_and_tie_break_are_preserved(self) -> None:
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"], "shared-world-depth")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["world_depth_formula"], "P + (A - O)")
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["tie_break"], ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"])
        self.assertEqual(DEPTH_OCCLUSION_CONTRACT["class_band_policy"], "prohibited")

    def test_mixed_front_rear_corner_is_single_anchor_counterexample(self) -> None:
        self.assertEqual(OCCLUSION_PROOF["counterexample_orientations"], ["O090", "O270"])
        self.assertEqual(OCCLUSION_PROOF["correct_segment_order"], ["far-side-wall-arm", "interior-occluder-probe", "front-wall-arm"])
        self.assertEqual(OCCLUSION_PROOF["minimum_metadata_requirement"], "two-wall-arm-occlusion-segments-and-anchors")
        self.assertFalse(OCCLUSION_PROOF["runtime_implementation_in_scope"])

    def test_shadow_and_pass_boundaries_remain_separate(self) -> None:
        self.assertEqual(RUNTIME_BOUNDARY["body_pass"], "common-occludable-world-depth")
        self.assertEqual(RUNTIME_BOUNDARY["floor_pass"], "base-surface-separate")
        self.assertFalse(RUNTIME_BOUNDARY["body_png_contains_shadow"])
        self.assertEqual(RUNTIME_BOUNDARY["S2_shadow_kernel"]["ring_count"], 8)

    def test_gate_does_not_approve_production_or_extensions(self) -> None:
        self.assertEqual(APPROVAL_BOUNDARY["current_gate"], "C4-C-inner-corner-geometry-visual-review")
        self.assertFalse(APPROVAL_BOUNDARY["production_authority"])
        self.assertFalse(APPROVAL_BOUNDARY["runtime_registration"])
        self.assertFalse(APPROVAL_BOUNDARY["front_wall_cutaway_approval"])
        self.assertFalse(APPROVAL_BOUNDARY["extension_modules_approval"])


if __name__ == "__main__":
    unittest.main(argv=[__file__])
