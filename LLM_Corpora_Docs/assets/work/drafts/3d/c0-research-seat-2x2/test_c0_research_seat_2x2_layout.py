"""Tests for the C0 2x2 placement-only revision."""

from __future__ import annotations

import unittest

from c0_research_seat_2x2_layout import C0_LAYOUT_CONFIG, validate_c0_layout


class C0ResearchSeat2x2LayoutTests(unittest.TestCase):
    def setUp(self) -> None:
        self.report = validate_c0_layout(C0_LAYOUT_CONFIG)

    def test_footprint_is_square_in_both_directions(self) -> None:
        self.assertEqual(C0_LAYOUT_CONFIG["target_footprint"]["orientation_0"], [2, 2])
        self.assertEqual(C0_LAYOUT_CONFIG["target_footprint"]["orientation_90"], [2, 2])
        self.assertTrue(self.report["checks"]["target_footprint_is_2x2"])

    def test_mesh_geometry_is_read_only(self) -> None:
        self.assertFalse(C0_LAYOUT_CONFIG["change_boundary"]["mesh_edit_allowed"])
        self.assertTrue(self.report["checks"]["approved_4B_source_is_pinned"])
        self.assertTrue(self.report["checks"]["mesh_exterior_change_is_prohibited"])

    def test_rearward_offset_uses_actual_mesh_sweep_plus_clearance(self) -> None:
        measurements = self.report["measurements"]
        self.assertAlmostEqual(measurements["proxy_deficit"], 0.285, places=9)
        self.assertAlmostEqual(measurements["planar_proxy_offset_with_clearance"], 0.295, places=9)
        self.assertAlmostEqual(measurements["actual_mesh_first_clear_offset"], 0.604, places=9)
        self.assertAlmostEqual(measurements["selected_rearward_offset"], 0.614, places=9)
        self.assertAlmostEqual(measurements["resulting_plan_gap"], 0.729, places=9)
        self.assertAlmostEqual(measurements["resulting_proxy_clearance"], 0.329, places=9)

    def test_new_centers_are_related_by_square_rigid_rotation(self) -> None:
        self.assertEqual(C0_LAYOUT_CONFIG["placement"]["orientation_0_chair_center"], [0.96, 0.896])
        self.assertEqual(C0_LAYOUT_CONFIG["placement"]["orientation_90_chair_center"], [0.896, 1.04])
        self.assertTrue(self.report["checks"]["direction_pair_uses_one_rigid_transform"])

    def test_layout_gate_does_not_approve_contact_or_runtime(self) -> None:
        self.assertTrue(self.report["checks"]["scope_stays_placement_only"])
        self.assertEqual(self.report["status"], "pass-layout-spec-candidate-not-approved")


if __name__ == "__main__":
    unittest.main()
