"""Tests for the formal C-character P2 seated-contact feasibility gate."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

from character_seated_contact_spec import (
    CHARACTER_SEATED_CONTACT_CONFIG,
    validate_character_seated_contact,
)


class CharacterSeatedContactSpecTests(unittest.TestCase):
    def setUp(self) -> None:
        self.report = validate_character_seated_contact(CHARACTER_SEATED_CONTACT_CONFIG)

    def test_approved_inputs_are_pinned(self) -> None:
        self.assertTrue(self.report["checks"]["approved_P1_structure_is_pinned"])
        self.assertTrue(self.report["checks"]["approved_4C_contact_reference_is_pinned"])

    def test_same_mesh_and_rig_policy_is_preserved(self) -> None:
        self.assertTrue(self.report["checks"]["same_mesh_and_rig_required"])
        self.assertTrue(self.report["checks"]["no_direction_specific_repose"])

    def test_back_contact_and_desk_clearance_gap_is_measured(self) -> None:
        measurements = self.report["measurements"]
        self.assertAlmostEqual(measurements["available_backrest_to_tabletop_plan_gap"], 0.115, places=9)
        self.assertAlmostEqual(measurements["canonical_torso_depth"], 0.4, places=9)
        self.assertAlmostEqual(measurements["required_additional_plan_clearance"], 0.285, places=9)

    def test_infeasible_contact_is_reported_without_mutating_approved_structure(self) -> None:
        self.assertFalse(self.report["checks"]["torso_fits_between_backrest_contact_and_tabletop"])
        self.assertEqual(self.report["status"], "proxy-fail-actual-Blender-mesh-diagnostic-required")
        self.assertEqual(
            self.report["decision_boundary"],
            "proxy-result-only-do-not-change-approved-inputs-before-actual-Blender-mesh-diagnostic",
        )

    def test_actual_blender_diagnostic_is_separate_from_proxy(self) -> None:
        path = Path(__file__).with_name("character-c_seated-contact-blender-diagnostic_r01.json")
        if not path.exists():
            self.skipTest("Blender diagnostic has not been generated")
        diagnostic = json.loads(path.read_text(encoding="utf-8"))
        self.assertFalse(diagnostic["actual_mesh_test"]["is_proxy_result"])
        self.assertEqual(
            diagnostic["actual_mesh_test"]["method"],
            "evaluated-Blender-mesh-BVH-triangle-intersection",
        )
        self.assertTrue(diagnostic["actual_mesh_test"]["actual_unwanted_collision"])
        self.assertTrue(diagnostic["source_integrity"]["P1_mesh_hash_matches_approved_manifest"])
        self.assertTrue(diagnostic["source_integrity"]["P1_rig_rest_hash_matches_approved_manifest"])
        self.assertFalse(diagnostic["source_integrity"]["source_blends_saved"])

    def test_actual_diagnostic_preserves_required_contacts(self) -> None:
        path = Path(__file__).with_name("character-c_seated-contact-blender-diagnostic_r01.json")
        if not path.exists():
            self.skipTest("Blender diagnostic has not been generated")
        diagnostic = json.loads(path.read_text(encoding="utf-8"))
        for gap in diagnostic["diagnostic_pose"]["contacts"].values():
            self.assertLessEqual(abs(gap), 1e-6)
        self.assertEqual(
            diagnostic["approval_boundary"],
            "diagnosis-only-no-P1-4B-4C-or-P2-approval-change",
        )


if __name__ == "__main__":
    unittest.main()
