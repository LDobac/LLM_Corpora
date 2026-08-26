from __future__ import annotations

import unittest

import c1_sofa_runtime_spec as spec


class C1SofaRuntimeSpecTests(unittest.TestCase):
    def test_existing_content_identity_is_preserved(self) -> None:
        self.assertEqual(spec.STABLE_ASSET_ID, "furniture/sofa")
        self.assertEqual(spec.CONTENT_ITEM_ID, "sofa")
        self.assertEqual(spec.LOGICAL_FOOTPRINT, [2, 2])

    def test_package_uses_a3_keys_and_public_relative_urls(self) -> None:
        self.assertEqual(spec.DEFAULT_RESOLUTION, "1x")
        self.assertEqual(spec.texture_key("o000", "1x"), "llm.asset::furniture/sofa::c1-r02p01::o000::1x")
        self.assertEqual(
            spec.public_url("o090", "2x"),
            "/assets/runtime/furniture/sofa/c1-r02p01/furniture_sofa_o090_c1-r02p01_2x.png",
        )

    def test_approved_r2_a_pixels_are_hash_locked(self) -> None:
        self.assertEqual(spec.APPROVED_HASHES["o000"]["1x"], "D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13")
        self.assertEqual(spec.APPROVED_HASHES["o090"]["1x"], "D9B403D2AF3FB09569ECCD3154B53D6F161E1B02AB1E37C1B2B72F978ABC14E6")

    def test_orientation_depth_and_s2_shadow_are_fixed(self) -> None:
        self.assertEqual(spec.ORIENTATIONS, ("o000", "o090"))
        self.assertEqual(spec.TILE_BASIS_1X, [64, 32])
        self.assertEqual(spec.SHADOW["ring_count"], 8)
        self.assertFalse(spec.SHADOW["baked_into_body_png"])
        self.assertNotEqual(spec.ORIENTATION_GEOMETRY["o000"]["depth"], spec.ORIENTATION_GEOMETRY["o090"]["depth"])

    def test_r2_is_scoped_dependency_not_global_authority(self) -> None:
        self.assertEqual(spec.R2_APPROVAL_SHA256, "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93")
        self.assertFalse(spec.R2_IS_GLOBAL_PRODUCTION_AUTHORITY)


if __name__ == "__main__":
    unittest.main()
