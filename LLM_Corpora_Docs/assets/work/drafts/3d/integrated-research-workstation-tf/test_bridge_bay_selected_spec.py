from __future__ import annotations

import math
import unittest

from bridge_bay_selected_spec import (
    HARD_CONSTRAINTS,
    INTERACTION_STATES,
    REFINED_CONCEPT,
    RIG_BONES,
    RIGID_TRANSFORM,
    all_contact_gaps,
    skeleton_segment_lengths,
    transform_point,
    validate_selected_spec,
)


class BridgeBaySelectedSpecTests(unittest.TestCase):
    def test_selection_and_authority_boundary_are_explicit(self) -> None:
        self.assertEqual(REFINED_CONCEPT["source_concept"], "B")
        self.assertEqual(REFINED_CONCEPT["id"], "bridge-bay-selected")
        self.assertFalse(REFINED_CONCEPT["authority"]["production"])
        self.assertFalse(REFINED_CONCEPT["authority"]["replaces_existing"])
        self.assertTrue(REFINED_CONCEPT["authority"]["final_visual_approval_required"])

    def test_hard_projection_footprint_and_direction_contract_stays_fixed(self) -> None:
        self.assertEqual(HARD_CONSTRAINTS["logical_footprint"], {"o000": [2, 2], "o090": [2, 2]})
        self.assertEqual(HARD_CONSTRAINTS["tile_pixels_1x"], [64, 32])
        self.assertEqual(HARD_CONSTRAINTS["standing_projection_px_1x"], 80)
        self.assertEqual(HARD_CONSTRAINTS["character_directions"], ["front", "right", "back", "left"])

    def test_every_required_interaction_state_exists_inside_the_footprint(self) -> None:
        self.assertEqual(
            set(INTERACTION_STATES),
            {"stand_review", "approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"},
        )
        for state_name, state in INTERACTION_STATES.items():
            self.assertGreaterEqual(state["chair_center_y"], 0.0)
            self.assertLessEqual(state["chair_center_y"], 2.0)
            minimum_y = -0.25 if state_name == "pre_sit" else 0.0
            for point in state["skeleton"].values():
                self.assertGreaterEqual(point[0], 0.0)
                self.assertLessEqual(point[0], 2.0)
                self.assertGreaterEqual(point[1], minimum_y)
                self.assertLessEqual(point[1], 2.0)

    def test_limb_bone_lengths_do_not_stretch_across_pose_states(self) -> None:
        reference = skeleton_segment_lengths(INTERACTION_STATES["work"]["skeleton"])
        for state_name, state in INTERACTION_STATES.items():
            measured = skeleton_segment_lengths(state["skeleton"])
            for bone_name in RIG_BONES["deforming_limb_bones"]:
                self.assertTrue(
                    math.isclose(measured[bone_name], reference[bone_name], abs_tol=1.0e-6),
                    f"{state_name} stretches {bone_name}: {measured[bone_name]} != {reference[bone_name]}",
                )

    def test_work_contacts_are_constructed_at_zero_gap(self) -> None:
        for label, gap in all_contact_gaps().items():
            self.assertTrue(math.isclose(gap, 0.0, abs_tol=1.0e-9), f"{label}: {gap}")

    def test_rigid_orientation_transform_closes_after_four_turns(self) -> None:
        self.assertEqual(RIGID_TRANSFORM[0], (0.0, 1.0, 0.0, 0.0))
        point = (0.31, 1.73, 0.84)
        transformed = point
        for _ in range(4):
            transformed = transform_point(transformed)
        for actual, expected in zip(transformed, point):
            self.assertTrue(math.isclose(actual, expected, abs_tol=1.0e-9))

    def test_data_level_validation_is_clean(self) -> None:
        self.assertEqual(validate_selected_spec(), [])


if __name__ == "__main__":
    unittest.main()
