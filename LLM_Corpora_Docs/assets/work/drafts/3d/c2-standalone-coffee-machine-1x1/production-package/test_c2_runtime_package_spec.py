from __future__ import annotations

import unittest

import c2_runtime_package_spec as spec


class C2RuntimePackageSpecTests(unittest.TestCase):
    def test_existing_content_identity_is_preserved(self) -> None:
        self.assertEqual(spec.STABLE_ASSET_ID, "furniture/coffee-machine")
        self.assertEqual(spec.CONTENT_KIND, "furniture")
        self.assertEqual(spec.CONTENT_ITEM_ID, "coffee-machine")
        self.assertEqual(spec.LOGICAL_FOOTPRINT, [1, 1])

    def test_package_uses_a3_keys_and_public_relative_urls(self) -> None:
        self.assertEqual(spec.DEFAULT_RESOLUTION, "1x")
        self.assertEqual(spec.texture_key("o000", "1x"), "llm.asset::furniture/coffee-machine::c2-b-r01p02::o000::1x")
        self.assertEqual(
            spec.public_url("o090", "2x"),
            "/assets/runtime/furniture/coffee-machine/c2-b-r01p02/furniture_coffee-machine_o090_c2-b-r01p02_2x.png",
        )

    def test_approved_b_pixels_are_hash_locked(self) -> None:
        self.assertEqual(
            spec.APPROVED_HASHES["o000"]["1x"],
            "FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2",
        )
        self.assertEqual(
            spec.APPROVED_HASHES["o090"]["1x"],
            "03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F",
        )

    def test_orientation_and_shadow_contract_are_fixed(self) -> None:
        self.assertEqual(spec.ORIENTATIONS, ("o000", "o090"))
        self.assertEqual(spec.TILE_BASIS_1X, [64, 32])
        self.assertEqual(spec.SHADOW["ring_count"], 8)
        self.assertFalse(spec.SHADOW["baked_into_body_png"])

    def test_r2_production_authority_and_c2_role_mapping_are_pinned(self) -> None:
        self.assertEqual(spec.LOOKDEV_REVISION, "R2")
        self.assertEqual(
            spec.PRODUCTION_MATERIAL_AUTHORITY_SHA256,
            "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115",
        )
        self.assertEqual(
            spec.CANONICAL_R2_DATA_SHA256,
            "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        )
        self.assertEqual(
            spec.C2_PRODUCTION_ROLE_MAPPING,
            {
                "outer_body": "molded_plastic_steel_blue",
                "dark_structure": "powder_coated_steel",
                "inner_bay": "molded_plastic_graphite",
                "metal_trim": "anodized_aluminum",
                "display": "frosted_glass",
            },
        )
        self.assertEqual(
            spec.C2_AUTHORITY_SYNC_SEMANTICS,
            "compatibility-allowlist-match-not-new-individual-asset-assignment-authority",
        )

    def test_superseding_revision_preserves_previous_acceptance_history(self) -> None:
        self.assertEqual(spec.PACKAGE_REVISION, "c2-b-r01p02")
        self.assertEqual(spec.SUPERSEDES_PACKAGE_REVISION, "c2-b-r01p01")
        self.assertEqual(
            spec.SUPERSEDED_ACCEPTANCE_SHA256,
            "0E896B9B822A1E41F0D8F432AA551B13E43F296E25D34A37316F2DEC2827FDE8",
        )


if __name__ == "__main__":
    unittest.main()
