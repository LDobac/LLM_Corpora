from __future__ import annotations

import unittest

import c2_authority_sync_spec as spec


class C2AuthoritySyncSpecTests(unittest.TestCase):
    def test_runtime_payload_identity_is_unchanged(self) -> None:
        self.assertEqual(spec.STABLE_ASSET_ID, "furniture/coffee-machine")
        self.assertEqual(spec.PACKAGE_REVISION, "c2-b-r01p02")
        self.assertEqual(spec.CANDIDATE_KEY, "furniture/coffee-machine.c2-b-r01p02")
        self.assertEqual(spec.SYNC_REVISION, "r02c01-s01")

    def test_canonical_correction_chain_is_exact(self) -> None:
        self.assertEqual(spec.HISTORICAL_AUTHORITY_SHA256, "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115")
        self.assertEqual(spec.CANONICAL_AUTHORITY_SHA256, "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928")
        self.assertEqual(spec.CORRECTION_APPROVAL_SHA256, "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2")
        self.assertEqual(spec.YAML_VALIDATION_SHA256, "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990")

    def test_predecessor_acceptance_is_preserved(self) -> None:
        self.assertEqual(spec.PREDECESSOR_ACCEPTANCE_SHA256, "AF2CC8878857D41F61F1CE3012EFF2CFE8CEE1D90302DA92B1A4D342996BD9A6")

    def test_key_and_url_contract_does_not_change(self) -> None:
        self.assertEqual(spec.MANIFEST_PUBLIC_URL, "/assets/runtime/furniture/coffee-machine/c2-b-r01p02/manifest.json")
        self.assertEqual(spec.texture_key("o090", "2x"), "llm.asset::furniture/coffee-machine::c2-b-r01p02::o090::2x")
        self.assertEqual(spec.public_url("o000", "1x"), "/assets/runtime/furniture/coffee-machine/c2-b-r01p02/furniture_coffee-machine_o000_c2-b-r01p02_1x.png")


if __name__ == "__main__":
    unittest.main()
