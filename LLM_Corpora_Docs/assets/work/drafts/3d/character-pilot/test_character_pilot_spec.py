"""Observable P1 rules for the formal C-character 3D pipeline pilot."""

from __future__ import annotations

import unittest

from character_pilot_spec import CHARACTER_PILOT_CONFIG, validate_character_pilot_spec


class CharacterPilotSpecTests(unittest.TestCase):
    def test_uses_one_canonical_mesh_and_one_rig_without_direction_variants(self) -> None:
        config = CHARACTER_PILOT_CONFIG

        self.assertEqual(config["canonical_model"]["mesh_count"], 1)
        self.assertEqual(config["canonical_model"]["armature_count"], 1)
        self.assertFalse(config["direction_policy"]["direction_specific_mesh_edit"])
        self.assertFalse(config["direction_policy"]["direction_specific_repose"])
        self.assertFalse(config["direction_policy"]["direction_specific_scale"])

    def test_preserves_approved_c_proportion_and_standing_scale(self) -> None:
        config = CHARACTER_PILOT_CONFIG
        ratio = config["scale"]["standing_height_world"] / config["scale"]["head_height_world"]

        self.assertGreaterEqual(ratio, 2.5)
        self.assertLessEqual(ratio, 3.0)
        self.assertAlmostEqual(config["scale"]["standing_projection_pixels_1x"], 80.0, places=6)
        self.assertEqual(config["runtime_anchor"]["phaser_origin"], [0.5, 1.0])
        self.assertEqual(config["runtime_anchor"]["ground_contact"], "bilateral-sole-midpoint")

    def test_four_character_facing_directions_are_root_rotations_only(self) -> None:
        directions = CHARACTER_PILOT_CONFIG["directions"]

        self.assertEqual(list(directions), ["front", "right", "back", "left"])
        self.assertEqual(directions["front"], {"facing": [0, -1], "root_rotation_degrees": 0})
        self.assertEqual(directions["right"], {"facing": [1, 0], "root_rotation_degrees": 90})
        self.assertEqual(directions["back"], {"facing": [0, 1], "root_rotation_degrees": 180})
        self.assertEqual(directions["left"], {"facing": [-1, 0], "root_rotation_degrees": 270})

    def test_structure_gate_does_not_promote_4c_or_approve_production_identity(self) -> None:
        config = CHARACTER_PILOT_CONFIG

        self.assertEqual(config["gate"], "character-P1-structure")
        self.assertEqual(config["approved_inputs"]["seated_contact"]["revision"], "r01t01")
        self.assertEqual(config["approved_inputs"]["seated_contact"]["role"], "contact-feasibility-reference-only")
        self.assertFalse(config["appearance"]["production_materials"])
        self.assertFalse(config["appearance"]["face_identity_approved"])
        self.assertFalse(config["appearance"]["clothing_identity_approved"])

    def test_complete_spec_passes_the_pure_validation_boundary(self) -> None:
        report = validate_character_pilot_spec(CHARACTER_PILOT_CONFIG)

        self.assertEqual(report["status"], "pass")
        self.assertTrue(all(report["checks"].values()))


if __name__ == "__main__":
    unittest.main()
