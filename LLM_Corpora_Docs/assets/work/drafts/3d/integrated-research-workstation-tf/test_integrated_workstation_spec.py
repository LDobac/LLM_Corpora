from __future__ import annotations

import math
import unittest

from integrated_workstation_spec import (
    CONCEPTS,
    FOOTPRINT,
    PIVOT,
    RIGID_TRANSFORM,
    STANDING_HEIGHT_BU,
    TILE_PIXELS_1X,
    all_contact_points,
    seated_segment_lengths,
    transform_point,
    validate_spec,
)


class IntegratedWorkstationSpecTests(unittest.TestCase):
    def test_hard_projection_and_footprint_contract_is_fixed(self) -> None:
        self.assertEqual(TILE_PIXELS_1X, (64, 32))
        self.assertEqual(FOOTPRINT, (2.0, 2.0))
        self.assertEqual(PIVOT, (1.0, 1.0, 0.0))
        self.assertEqual(RIGID_TRANSFORM[0], (0.0, 1.0, 0.0, 0.0))

    def test_all_concepts_satisfy_data_level_constraints(self) -> None:
        self.assertEqual(validate_spec(), [])

    def test_rigid_transform_round_trip_closes_after_four_turns(self) -> None:
        source = (0.37, 1.62, 0.44)
        transformed = source
        for _ in range(4):
            transformed = transform_point(transformed)
        for actual, expected in zip(transformed, source):
            self.assertAlmostEqual(actual, expected, places=12)

    def test_contact_points_and_access_path_remain_inside_both_orientations(self) -> None:
        for concept in CONCEPTS.values():
            for point in all_contact_points(concept).values():
                for candidate in (point, transform_point(point)):
                    self.assertGreaterEqual(candidate[0], 0.0)
                    self.assertLessEqual(candidate[0], 2.0)
                    self.assertGreaterEqual(candidate[1], 0.0)
                    self.assertLessEqual(candidate[1], 2.0)

    def test_body_families_are_meaningfully_different_without_thin_chain_outliers(self) -> None:
        head_counts = {round(c["character"]["head_count"], 2) for c in CONCEPTS.values()}
        pelvis_widths = {round(c["character"]["pelvis_width"], 2) for c in CONCEPTS.values()}
        self.assertEqual(len(head_counts), 3)
        self.assertEqual(len(pelvis_widths), 3)
        for concept in CONCEPTS.values():
            char = concept["character"]
            self.assertGreaterEqual(char["thigh_radius"], 0.12)
            self.assertGreaterEqual(char["shin_radius"], 0.11)
            self.assertAlmostEqual(char["standing_height_bu"], STANDING_HEIGHT_BU)

    def test_left_and_right_limb_lengths_are_symmetric(self) -> None:
        for concept in CONCEPTS.values():
            lengths = seated_segment_lengths(concept)
            self.assertTrue(math.isclose(lengths["thigh.L"], lengths["thigh.R"], abs_tol=1e-12))
            self.assertTrue(math.isclose(lengths["shin.L"], lengths["shin.R"], abs_tol=1e-12))


if __name__ == "__main__":
    unittest.main()

