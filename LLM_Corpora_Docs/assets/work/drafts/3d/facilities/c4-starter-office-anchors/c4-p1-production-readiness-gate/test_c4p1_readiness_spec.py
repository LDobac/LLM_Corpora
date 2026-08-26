"""Pure contract tests for C4-P1."""

from __future__ import annotations

import hashlib
import unittest
from pathlib import Path

from c4p1_readiness_spec import (
    AUTHORITY_INPUTS,
    CONNECTION_MODULES,
    CUTAWAY_CANDIDATES,
    FUNCTIONAL_MODULES,
    GLOBAL_CONTRACT,
    ORIENTATION_RULES,
    OUTPUTS,
    SCOPE_BOUNDARY,
    validate_static_contract,
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


class C4P1SpecTests(unittest.TestCase):
    def test_static_contract_is_self_consistent(self) -> None:
        self.assertEqual(validate_static_contract(), [])

    def test_approved_authorities_are_hash_immutable(self) -> None:
        for authority in AUTHORITY_INPUTS.values():
            self.assertEqual(sha256(Path(authority["path"])), authority["sha256"])

    def test_projection_and_locked_geometry_remain_unchanged(self) -> None:
        self.assertEqual(GLOBAL_CONTRACT["tile_pixels_1x"], [64, 32])
        self.assertEqual(GLOBAL_CONTRACT["pixel_basis_1x"], [[32, -16], [-32, -16]])
        self.assertEqual(GLOBAL_CONTRACT["wall_height_bu"], 1.62)
        self.assertEqual(GLOBAL_CONTRACT["wall_thickness_bu"], 0.18)
        self.assertEqual(GLOBAL_CONTRACT["k2_post_size_bu"], 0.22)

    def test_f1_is_the_only_recommended_cutaway(self) -> None:
        selected = [key for key, value in CUTAWAY_CANDIDATES.items() if value["recommended"]]
        self.assertEqual(selected, ["F1"])
        self.assertLess(CUTAWAY_CANDIDATES["F1"]["front_wall_visible_height_bu"], GLOBAL_CONTRACT["wall_height_bu"])

    def test_four_orientations_cover_each_arm_exactly_once(self) -> None:
        self.assertEqual(list(ORIENTATION_RULES), ["O000", "O090", "O180", "O270"])
        for rule in ORIENTATION_RULES.values():
            self.assertEqual(set(rule["front_arms"]) | set(rule["far_arms"]), {"horizontal", "vertical"})
            self.assertFalse(set(rule["front_arms"]) & set(rule["far_arms"]))

    def test_mixed_orientations_bracket_probe(self) -> None:
        for orientation in ("O090", "O270"):
            order = ORIENTATION_RULES[orientation]["segment_order"]
            probe = order.index("probe")
            self.assertGreater(probe, 0)
            self.assertLess(probe, len(order) - 1)

    def test_door_and_window_are_single_candidate_kinds(self) -> None:
        self.assertEqual(set(FUNCTIONAL_MODULES), {"D1", "N1"})
        self.assertEqual(FUNCTIONAL_MODULES["D1"]["kind"], "door")
        self.assertEqual(FUNCTIONAL_MODULES["N1"]["kind"], "window")
        self.assertFalse(FUNCTIONAL_MODULES["D1"]["production_decision"])
        self.assertFalse(FUNCTIONAL_MODULES["N1"]["production_decision"])

    def test_connection_scope_has_only_proven_minimum_shapes(self) -> None:
        self.assertEqual(set(CONNECTION_MODULES), {"E1", "CAP1"})
        self.assertEqual(CONNECTION_MODULES["E1"]["kind"], "external-corner")
        self.assertEqual(CONNECTION_MODULES["CAP1"]["kind"], "wall-end-cap")

    def test_t_and_cross_junctions_are_excluded(self) -> None:
        self.assertFalse(SCOPE_BOUNDARY["T_junction_created"])
        self.assertFalse(SCOPE_BOUNDARY["cross_junction_created"])

    def test_no_output_targets_approved_runtime_or_catalog(self) -> None:
        for path in OUTPUTS.values():
            normalized = str(path).replace("/", "\\").lower()
            self.assertNotIn("\\work\\approved\\", normalized)
            self.assertNotIn("\\assets\\runtime\\", normalized)
            self.assertNotIn("\\assets\\catalog\\", normalized)


if __name__ == "__main__":
    unittest.main()
