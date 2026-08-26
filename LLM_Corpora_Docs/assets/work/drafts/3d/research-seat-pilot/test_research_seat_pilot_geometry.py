import math
import unittest

from research_seat_pilot_geometry import CONFIG, validate_geometry


class ResearchSeatPilotGeometryTests(unittest.TestCase):
    def test_uses_the_new_left_junction_right_support_layout(self):
        supports = CONFIG["supports"]

        self.assertEqual([support["id"] for support in supports], ["S1", "S2", "S3"])
        self.assertEqual(
            [support["role"] for support in supports],
            ["left-outer-edge", "L-junction", "right-return-end"],
        )
        self.assertEqual(
            [support["foot_axis"] for support in supports],
            [[0, 1], [1, 0], [1, 0]],
        )

    def test_tabletop_and_ground_contacts_fill_but_do_not_leave_the_2_by_1_footprint(self):
        report = validate_geometry(CONFIG)

        self.assertTrue(report["checks"]["tabletop_within_2x1"])
        self.assertTrue(report["checks"]["tabletop_uses_both_tiles"])
        self.assertGreaterEqual(report["measurements"]["tabletop_x_usage_percent"], 90.0)
        self.assertTrue(report["checks"]["all_ground_contacts_within_2x1"])

    def test_junction_support_stays_close_to_the_L_connection(self):
        report = validate_geometry(CONFIG)

        self.assertLessEqual(
            report["measurements"]["junction_support_distance_to_inside_corner"],
            CONFIG["acceptance"]["junction_support_max_corner_distance"],
        )

    def test_drawer_is_independent_under_the_return_and_adjacent_to_the_right_support(self):
        report = validate_geometry(CONFIG)

        self.assertTrue(report["checks"]["drawer_within_2x1"])
        self.assertTrue(report["checks"]["drawer_under_side_return"])
        self.assertTrue(report["checks"]["drawer_separate_from_tabletop"])
        self.assertTrue(report["checks"]["drawer_adjacent_to_right_support"])
        self.assertAlmostEqual(
            report["measurements"]["drawer_to_right_support_gap"],
            CONFIG["drawer"]["target_gap_to_right_support"],
            places=6,
        )

    def test_camera_basis_is_the_approved_research_seat_2_to_1_mapping(self):
        camera = CONFIG["camera"]

        self.assertEqual(camera["tile_pixels_1x"], [64, 32])
        self.assertEqual(camera["column_vector_pixels_1x"], [32, -16])
        self.assertEqual(camera["row_vector_pixels_1x"], [-32, -16])
        self.assertAlmostEqual(camera["elevation_degrees"], 30.0)
        self.assertAlmostEqual(
            camera["orthographic_scale"],
            camera["render_pixels_1x"][0] / (32.0 * math.sqrt(2.0)),
            places=6,
        )


if __name__ == "__main__":
    unittest.main()
