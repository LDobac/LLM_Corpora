from __future__ import annotations

import unittest

import c1_pointer_sync_spec as spec


class C1PointerSyncSpecTests(unittest.TestCase):
    def test_payload_revision_and_runtime_contract_remain_unchanged(self) -> None:
        self.assertEqual(spec.PAYLOAD_REVISION, "c1-r02p02")
        self.assertEqual(spec.POINTER_REVISION, "c1-r02p02c01")
        self.assertEqual(spec.texture_key("o000", "1x"), "llm.asset::furniture/sofa::c1-r02p02::o000::1x")
        self.assertEqual(spec.public_url("o090", "2x"), "/assets/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o090_c1-r02p02_2x.png")

    def test_old_invalid_authority_is_historical_only(self) -> None:
        self.assertEqual(spec.OLD_AUTHORITY_SHA256, "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115")
        self.assertEqual(spec.CANONICAL_AUTHORITY_SHA256, "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928")

    def test_correction_chain_is_exact(self) -> None:
        self.assertEqual(spec.CORRECTION_APPROVAL_SHA256, "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2")
        self.assertEqual(spec.CORRECTION_VALIDATION_SHA256, "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990")


if __name__ == "__main__":
    unittest.main()
