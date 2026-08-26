import unittest

from research_seat_pilot_chair import CHAIR_CONFIG, validate_chair_design


class ResearchSeatPilotChairTests(unittest.TestCase):
    def test_preserves_the_approved_identity_direction_and_review_position(self):
        chair = CHAIR_CONFIG

        self.assertEqual(chair["orientation_degrees"], 0)
        self.assertEqual(chair["facing_grid_direction"], [0, 1])
        self.assertEqual(chair["base_center"], [0.96, 0.51])
        self.assertEqual(chair["identity"]["outer_shell"], "rounded-white-shell")
        self.assertEqual(chair["identity"]["inset"], "steel-blue-inset")
        self.assertEqual(chair["identity"]["proportion_language"], "chunky-premium-miniature")

    def test_has_one_connected_chair_with_the_required_component_counts(self):
        report = validate_chair_design(CHAIR_CONFIG)

        self.assertTrue(report["checks"]["required_component_counts_match"])
        self.assertEqual(
            report["measurements"]["required_component_counts"],
            {
                "seat": 1,
                "backrest": 1,
                "armrest": 2,
                "center_column": 1,
                "spoke": 5,
                "caster": 5,
            },
        )
        self.assertTrue(report["checks"]["single_connected_assembly_declared"])

    def test_seat_and_arms_fit_below_the_desktop_while_backrest_rises_above_it(self):
        report = validate_chair_design(CHAIR_CONFIG)

        self.assertTrue(report["checks"]["seat_can_pass_below_tabletop"])
        self.assertTrue(report["checks"]["armrests_can_pass_below_tabletop"])
        self.assertTrue(report["checks"]["backrest_rises_above_tabletop"])
        self.assertGreater(report["measurements"]["seat_clearance_below_tabletop"], 0.0)
        self.assertGreater(report["measurements"]["armrest_clearance_below_tabletop"], 0.0)
        self.assertGreater(report["measurements"]["backrest_height_above_tabletop"], 0.0)

    def test_floor_contacts_stay_inside_the_2_by_1_footprint_and_clear_desk_ground_parts(self):
        report = validate_chair_design(CHAIR_CONFIG)

        self.assertTrue(report["checks"]["five_casters_contact_floor"])
        self.assertTrue(report["checks"]["chair_ground_footprint_within_2x1"])
        self.assertTrue(report["checks"]["analytic_ground_clearance_from_desk"])
        self.assertGreater(report["measurements"]["minimum_ground_clearance_from_desk"], 0.0)

    def test_gate_4a_uses_only_flat_identifier_colors_and_no_mannequin(self):
        report = validate_chair_design(CHAIR_CONFIG)

        self.assertTrue(report["checks"]["identifier_colors_are_not_production_materials"])
        self.assertTrue(report["checks"]["mannequin_is_out_of_scope"])
        self.assertFalse(CHAIR_CONFIG["materials"]["production_materials"])
        self.assertFalse(CHAIR_CONFIG["contains_mannequin"])


if __name__ == "__main__":
    unittest.main()
