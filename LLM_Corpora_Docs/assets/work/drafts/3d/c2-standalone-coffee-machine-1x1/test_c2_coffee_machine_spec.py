import unittest

from c2_coffee_machine_spec import (
    B1,
    CAMERA,
    CANDIDATES,
    CONTRACT,
    ORIENTATIONS,
    SHADOW,
)


class CoffeeMachineSpecTests(unittest.TestCase):
    def test_candidate_set_is_visual_gate_limited_and_recommends_a(self):
        self.assertEqual(list(CANDIDATES), ["A", "B"])
        self.assertEqual(CONTRACT["recommended_candidate"], "A")
        self.assertIsNone(CONTRACT["stable_asset_id"])
        self.assertEqual(CONTRACT["stable_asset_id_proposal"], "equipment/standalone-coffee-machine")

    def test_both_orientations_share_one_by_one_footprint_and_one_rigid_turn(self):
        self.assertEqual(CONTRACT["logical_footprint"], [1, 1])
        self.assertEqual(ORIENTATIONS["o000"]["root_rotation_z_degrees"], 0.0)
        self.assertEqual(ORIENTATIONS["o090"]["root_rotation_z_degrees"], -90.0)
        self.assertEqual(ORIENTATIONS["o090"]["rigid_formula"], ["y", "1-x", "z"])
        self.assertTrue(all(item["same_canonical_mesh"] for item in ORIENTATIONS.values()))

    def test_geometry_stays_inside_tile_and_uses_only_b1_details(self):
        self.assertGreaterEqual(B1["default_bu"], B1["range_bu"][0])
        self.assertLessEqual(B1["default_bu"], B1["range_bu"][1])
        for candidate in CANDIDATES.values():
            width, depth, _ = candidate["body_size_bu"]
            self.assertLessEqual(width, 0.82)
            self.assertLessEqual(depth, 0.82)
            self.assertLessEqual(B1["default_bu"], candidate["minimum_local_thickness_bu"] * 0.25)
            self.assertGreaterEqual(candidate["readability_steps"], 2)

    def test_scope_excludes_text_cups_consumables_characters_and_wall_mounting(self):
        self.assertEqual(
            CONTRACT["excluded_scope"],
            ["text", "micro-icons", "cup", "consumables", "character-interaction", "wall-mounting"],
        )
        self.assertEqual(CONTRACT["mounting"], "freestanding-floor-equipment")

    def test_camera_alpha_and_shadow_contracts_are_locked(self):
        self.assertEqual(CAMERA["tile_pixels_1x"], [64, 32])
        self.assertEqual(CAMERA["character_reference_height_pixels_1x"], 80)
        self.assertEqual(CAMERA["render_pixels_1x"], [256, 205])
        self.assertEqual(CAMERA["render_pixels_master_4x"], [1024, 820])
        self.assertEqual(CONTRACT["downsample"], "premultiplied-alpha-4x4-box")
        self.assertFalse(CONTRACT["floor_geometry"])
        self.assertFalse(CONTRACT["baked_floor_shadow"])
        self.assertEqual(SHADOW["render_layer"], "engine-separate")
        self.assertEqual(SHADOW["kernel"], "S2-8-ring-ellipse")
        self.assertEqual(SHADOW["ring_count"], 8)


if __name__ == "__main__":
    unittest.main()
