import unittest

from research_seat_pilot_chair import CHAIR_CONFIG, caster_centers
from research_seat_pilot_chair_rotation import (
    CHAIR_ROTATION_CONFIG,
    inverse_rotate_chair_point,
    rotate_chair_axis,
    rotate_chair_bounds,
    rotate_chair_point,
    source_root_matrix_rows,
    target_root_matrix_rows,
)
from research_seat_pilot_rotation import transform_matrix_rows


class ResearchSeatPilotChairRotationTests(unittest.TestCase):
    def test_uses_the_exact_same_rigid_transform_as_the_approved_desk(self):
        rotation = CHAIR_ROTATION_CONFIG

        self.assertEqual(rotation["matrix"], transform_matrix_rows())
        self.assertEqual(rotation["determinant"], 1)
        self.assertFalse(rotation["mirror_used"])
        self.assertEqual(rotation["mesh_policy"], "reuse-source-meshes-without-edit")

    def test_rotates_the_approved_base_center_and_facing_without_repositioning(self):
        self.assertEqual(rotate_chair_point(CHAIR_CONFIG["base_center"]), [0.51, 1.04])
        self.assertEqual(rotate_chair_axis(CHAIR_CONFIG["facing_grid_direction"]), [1, 0])

    def test_target_root_matrix_contains_the_rotated_approved_center(self):
        source = source_root_matrix_rows()
        target = target_root_matrix_rows()

        self.assertEqual([source[0][3], source[1][3]], [0.96, 0.51])
        self.assertEqual([target[0][3], target[1][3]], [0.51, 1.04])
        self.assertEqual(
            target,
            [
                [0.0, 1.0, 0.0, 0.51],
                [-1.0, 0.0, 0.0, 1.04],
                [0.0, 0.0, 1.0, 0.0],
                [0.0, 0.0, 0.0, 1.0],
            ],
        )

    def test_inverse_transform_restores_chair_points(self):
        points = [
            CHAIR_CONFIG["base_center"],
            *caster_centers(CHAIR_CONFIG),
            CHAIR_CONFIG["seat"]["center"][:2],
            CHAIR_CONFIG["backrest"]["center"][:2],
        ]

        for point in points:
            restored = inverse_rotate_chair_point(rotate_chair_point(point))
            for actual, expected in zip(restored, point):
                self.assertAlmostEqual(actual, expected, places=11)

    def test_rotated_actual_source_bounds_stay_inside_the_1_by_2_footprint(self):
        source_bounds = CHAIR_ROTATION_CONFIG["source_actual_planar_bounds"]
        rotated = rotate_chair_bounds(source_bounds)

        self.assertGreaterEqual(rotated[0], 0.0)
        self.assertGreaterEqual(rotated[1], 0.0)
        self.assertLessEqual(rotated[2], 1.0)
        self.assertLessEqual(rotated[3], 2.0)
        self.assertEqual(rotated, CHAIR_ROTATION_CONFIG["target_expected_planar_bounds"])


if __name__ == "__main__":
    unittest.main()
