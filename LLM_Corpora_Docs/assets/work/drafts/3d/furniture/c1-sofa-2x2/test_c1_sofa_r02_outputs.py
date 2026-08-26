from __future__ import annotations

import json
import unittest

from c1_sofa_spec_r02 import OUTPUTS


class C1SofaR02OutputTests(unittest.TestCase):
    def test_saved_scene_passes_with_nine_meshes(self) -> None:
        report = json.loads((OUTPUTS["validation"].parent / "sofa_c1-r02.scene-inspection.json").read_text(encoding="utf-8"))
        self.assertEqual(report["status"], "pass")
        self.assertEqual(len(report["mesh_hashes"]), 9)

    def test_validation_passes_with_repeatable_outputs(self) -> None:
        report = json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))
        self.assertEqual(report["status"], "pass")
        self.assertEqual(report["metrics"]["deterministic_hash_matches"], "8/8")
        self.assertEqual(report["full_visual_approval"], "pending-r02-geometry-review")

    def test_r02_review_sheets_exist(self) -> None:
        self.assertTrue(OUTPUTS["visual_gate"].is_file())
        self.assertTrue(OUTPUTS["greybox_sheet"].is_file())
        self.assertTrue(OUTPUTS["technical_sheet"].is_file())


if __name__ == "__main__": unittest.main()
