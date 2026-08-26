from __future__ import annotations

import unittest

from common_lookdev_production_authority import (
    AUTHORITY_BOUNDARY,
    COMMON_AUTHORITY_INPUTS,
    CONSUMER_CONTRACTS,
    audit_authority_inputs,
)
from validate_common_lookdev_production_authority_record import validate_record


class CommonLookdevProductionAuthorityTests(unittest.TestCase):
    def test_promotion_uses_the_approved_r2_bytes_without_new_look_values(self) -> None:
        self.assertEqual(
            COMMON_AUTHORITY_INPUTS["deterministic_data"]["sha256"],
            "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        )
        self.assertEqual(
            COMMON_AUTHORITY_INPUTS["scoped_visual_approval"]["sha256"],
            "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        )
        self.assertFalse(AUTHORITY_BOUNDARY["new_material_values"])
        self.assertFalse(AUTHORITY_BOUNDARY["new_visual_revision"])

    def test_cross_audit_contains_only_the_five_approved_consumers(self) -> None:
        self.assertEqual(
            set(CONSUMER_CONTRACTS),
            {"bridge_bay", "c1_sofa_A", "c2_portal_frame_B", "c3_framed_stack_B", "c4p1_recommended_set"},
        )

    def test_role_mappings_are_compatibility_allowlists_not_asset_assignments(self) -> None:
        self.assertEqual(CONSUMER_CONTRACTS["c1_sofa_A"]["allowed_material_roles"]["shell"], "molded_plastic_steel_blue")
        self.assertEqual(CONSUMER_CONTRACTS["c2_portal_frame_B"]["allowed_material_roles"]["display"], "frosted_glass")
        self.assertEqual(CONSUMER_CONTRACTS["c3_framed_stack_B"]["allowed_material_roles"]["glass"], "frosted_glass")
        self.assertEqual(CONSUMER_CONTRACTS["c4p1_recommended_set"]["allowed_material_roles"]["wall"], "concrete_resin")
        self.assertEqual(AUTHORITY_BOUNDARY["mapping_semantics"], "compatibility-allowlist-not-individual-asset-assignment")

    def test_out_of_scope_authorities_remain_excluded(self) -> None:
        excluded = set(AUTHORITY_BOUNDARY["excluded"])
        self.assertIn("individual-asset-material-assignment", excluded)
        self.assertIn("gameplay-or-catalog-id", excluded)
        self.assertIn("runtime-registration", excluded)
        self.assertIn("production-fabric-preset", excluded)

    def test_current_authority_inputs_and_consumer_evidence_match_locked_hashes(self) -> None:
        result = audit_authority_inputs()
        self.assertEqual(result["failed"], 0, result)
        self.assertGreaterEqual(result["passed"], 20)

    def test_c2_rolling_provenance_drift_is_disclosed_and_bypassed_by_detached_hashes(self) -> None:
        result = audit_authority_inputs()
        self.assertEqual(len(result["warnings"]), 1)
        warning = result["warnings"][0]
        self.assertEqual(warning["name"], "historical-provenance-drift:c2_portal_frame_B")
        self.assertRegex(warning["current_sha256"], r"^[A-F0-9]{64}$")
        self.assertIn("not-pixel-look-or-contract-drift", warning["classification"])

    def test_detached_authority_record_has_valid_links_hashes_and_boundaries(self) -> None:
        result = validate_record()
        self.assertEqual(result["failed"], 0, result)


if __name__ == "__main__":
    unittest.main()
