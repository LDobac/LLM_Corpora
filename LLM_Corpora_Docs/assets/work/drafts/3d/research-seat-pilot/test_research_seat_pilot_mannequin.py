"""Gate-4C observable rules for the deterministic seated-contact mannequin."""

from __future__ import annotations

import math
import unittest

from research_seat_pilot_mannequin import (
    MANNEQUIN_CONFIG,
    rotate_pose_point,
    validate_mannequin_contact,
)


class ResearchSeatPilotMannequinTests(unittest.TestCase):
    def test_anchor_proportion_and_part_inventory_are_preserved(self) -> None:
        config = MANNEQUIN_CONFIG
        ratio = config["scale_reference"]["standing_height_world"] / config["head"]["size"][2]

        self.assertGreaterEqual(ratio, 2.5)
        self.assertLessEqual(ratio, 3.0)
        self.assertEqual(config["pose"]["id"], "seated-contact")
        self.assertEqual(config["pose"]["source_pose_count"], 1)
        self.assertEqual(
            config["parts"],
            {
                "head": 1,
                "torso": 1,
                "pelvis": 1,
                "upper_arm": 2,
                "lower_arm": 2,
                "hand": 2,
                "thigh": 2,
                "shin": 2,
                "foot": 2,
            },
        )
        self.assertFalse(config["materials"]["production_materials"])

    def test_standing_reference_projects_to_approved_80_pixels(self) -> None:
        reference = MANNEQUIN_CONFIG["scale_reference"]
        projected_height = (
            reference["standing_height_world"] * reference["camera_vertical_pixels_per_world_unit_1x"]
        )

        self.assertAlmostEqual(projected_height, 80.0, places=6)

    def test_seated_contact_and_clearance_rules_pass_analytically(self) -> None:
        report = validate_mannequin_contact(MANNEQUIN_CONFIG)

        self.assertEqual(report["status"], "pass")
        self.assertTrue(all(report["checks"].values()))
        self.assertAlmostEqual(report["measurements"]["pelvis_to_seat_surface_gap"], 0.0, places=6)
        self.assertEqual(report["measurements"]["foot_floor_gaps"], {"left": 0.0, "right": 0.0})
        self.assertAlmostEqual(report["measurements"]["back_to_backrest_surface_gap"], 0.0, places=6)
        self.assertGreater(report["measurements"]["knee_clearance_below_tabletop"], 0.0)
        self.assertGreater(report["measurements"]["elbow_clearance_from_armrest_plan"], 0.0)
        self.assertGreaterEqual(report["measurements"]["hand_reach_margin"]["left"], 0.0)
        self.assertGreaterEqual(report["measurements"]["hand_reach_margin"]["right"], 0.0)

    def test_target_pose_is_only_the_common_rigid_transform(self) -> None:
        source_point = MANNEQUIN_CONFIG["joints"]["left_hand"]
        target_point = rotate_pose_point(source_point)

        self.assertEqual(target_point, [source_point[1], 2.0 - source_point[0], source_point[2]])
        self.assertEqual(MANNEQUIN_CONFIG["rotation"]["manual_screen_offset"], [0.0, 0.0])
        self.assertEqual(MANNEQUIN_CONFIG["rotation"]["determinant"], 1.0)
        self.assertFalse(MANNEQUIN_CONFIG["rotation"]["direction_specific_repose"])

    def test_spine_angle_is_neutral_and_not_a_work_pose(self) -> None:
        report = validate_mannequin_contact(MANNEQUIN_CONFIG)
        spine_angle = report["measurements"]["spine_angle_from_vertical_degrees"]

        self.assertGreaterEqual(spine_angle, 3.0)
        self.assertLessEqual(spine_angle, 12.0)
        self.assertNotIn("keyboard", MANNEQUIN_CONFIG["pose"]["contacts"])
        self.assertFalse(MANNEQUIN_CONFIG["pose"]["sit_idle_approved"])
        self.assertFalse(MANNEQUIN_CONFIG["pose"]["work_approved"])


if __name__ == "__main__":
    unittest.main()
