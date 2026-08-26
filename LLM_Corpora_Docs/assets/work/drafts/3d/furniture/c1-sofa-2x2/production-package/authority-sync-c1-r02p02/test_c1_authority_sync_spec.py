from __future__ import annotations

import unittest

import c1_authority_sync_spec as spec


class C1AuthoritySyncSpecTests(unittest.TestCase):
    def test_identity_and_superseding_revision_are_fixed(self) -> None:
        self.assertEqual(spec.STABLE_ASSET_ID, "furniture/sofa")
        self.assertEqual(spec.PREDECESSOR_REVISION, "c1-r02p01")
        self.assertEqual(spec.PACKAGE_REVISION, "c1-r02p02")
        self.assertEqual(spec.LOGICAL_FOOTPRINT, [2, 2])

    def test_production_authority_and_canonical_data_are_hash_pinned(self) -> None:
        self.assertEqual(spec.MATERIAL_AUTHORITY_SHA256, "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115")
        self.assertEqual(spec.CANONICAL_DATA_SHA256, "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD")

    def test_c1_allowlist_role_mapping_is_exact(self) -> None:
        self.assertEqual(spec.CONSUMER_ID, "C1-sofa-A-continuous-r02")
        self.assertEqual(spec.ROLE_MAPPING, {
            "shell": "molded_plastic_steel_blue",
            "cushion_visual_proxy": "concrete_resin",
            "frame": "anodized_aluminum",
            "underbody": "powder_coated_steel",
        })

    def test_runtime_handoff_uses_revisioned_key_and_public_url(self) -> None:
        self.assertEqual(spec.texture_key("o090", "2x"), "llm.asset::furniture/sofa::c1-r02p02::o090::2x")
        self.assertEqual(spec.public_url("o000", "1x"), "/assets/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o000_c1-r02p02_1x.png")


if __name__ == "__main__":
    unittest.main()
