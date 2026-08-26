from __future__ import annotations

import json
import unittest

from c1_sofa_spec import OUTPUTS


class C1SofaOutputTests(unittest.TestCase):
    def test_saved_scene_inspection_passes(self) -> None:
        path = OUTPUTS["validation"].parent / "sofa_c1-r01.scene-inspection.json"
        report = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(report["status"], "pass")
        self.assertEqual(report["passed"], report["total"])

    def test_full_validation_passes(self) -> None:
        report = json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))
        self.assertEqual(report["status"], "pass")
        self.assertEqual(report["passed"], report["total"])
        self.assertEqual(report["metrics"]["deterministic_hash_matches"], "12/12")

    def test_visual_gate_outputs_exist(self) -> None:
        self.assertTrue(OUTPUTS["greybox_sheet"].is_file())
        self.assertTrue(OUTPUTS["visual_gate"].is_file())
        self.assertTrue(OUTPUTS["technical_sheet"].is_file())


if __name__ == "__main__":
    unittest.main()
