import unittest

from research_seat_pilot_geometry import CONFIG
from research_seat_pilot_rotation import (
    ROTATION_CONFIG,
    inverse_rotate_point,
    rotate_axis,
    rotate_point,
    transformed_planar_bounds,
)


class ResearchSeatPilotRotationTests(unittest.TestCase):
    def test_maps_the_0_degree_center_to_the_90_degree_center_without_mirroring(self):
        self.assertEqual(rotate_point([1.0, 0.5]), [0.5, 1.0])
        self.assertEqual(ROTATION_CONFIG["determinant"], 1)
        self.assertFalse(ROTATION_CONFIG["mirror_used"])

    def test_inverse_transform_restores_every_approved_planar_point(self):
        points = list(CONFIG["tabletop"]["polygon"])
        points.extend(support["contact"] for support in CONFIG["supports"])
        drawer = CONFIG["drawer"]["bounds"]
        points.extend(
            [
                [drawer[0], drawer[1]],
                [drawer[2], drawer[1]],
                [drawer[2], drawer[3]],
                [drawer[0], drawer[3]],
            ]
        )

        for point in points:
            self.assertEqual(inverse_rotate_point(rotate_point(point)), point)

    def test_rotated_planar_parts_stay_inside_the_1_by_2_footprint(self):
        bounds = transformed_planar_bounds(CONFIG)

        for component_bounds in bounds.values():
            self.assertGreaterEqual(component_bounds[0], 0.0)
            self.assertGreaterEqual(component_bounds[1], 0.0)
            self.assertLessEqual(component_bounds[2], 1.0)
            self.assertLessEqual(component_bounds[3], 2.0)

    def test_rotates_each_T_foot_axis_with_the_same_rigid_transform(self):
        rotated_axes = {
            support["id"]: rotate_axis(support["foot_axis"]) for support in CONFIG["supports"]
        }

        self.assertEqual(rotated_axes, {"S1": [1, 0], "S2": [0, -1], "S3": [0, -1]})

    def test_preserves_the_camera_calibration(self):
        self.assertEqual(ROTATION_CONFIG["camera_change"], "none")
        self.assertEqual(ROTATION_CONFIG["target_footprint"], [1, 2])
        self.assertEqual(ROTATION_CONFIG["source_orientation_degrees"], 0)
        self.assertEqual(ROTATION_CONFIG["target_orientation_degrees"], 90)


if __name__ == "__main__":
    unittest.main()
