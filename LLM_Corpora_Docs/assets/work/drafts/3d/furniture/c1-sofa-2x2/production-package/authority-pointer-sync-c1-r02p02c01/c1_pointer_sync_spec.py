"""Pointer-only canonical authority correction for immutable C1 payload c1-r02p02."""

from __future__ import annotations

from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[7]
STABLE_ASSET_ID = "furniture/sofa"
PAYLOAD_REVISION = "c1-r02p02"
POINTER_REVISION = "c1-r02p02c01"
CANDIDATE_KEY = f"{STABLE_ASSET_ID}.{POINTER_REVISION}"
ACCEPTED_AT = "2026-08-15T23:15:15+09:00"

SYNC_DIR = DOCS / "assets/work/drafts/runtime-packaging/c1-sofa-2x2" / POINTER_REVISION
SYNC_MANIFEST = SYNC_DIR / "authority-pointer-sync.manifest.json"
SYNC_SCHEMA = HERE / "authority-pointer-sync.schema.json"
SYNC_PROVENANCE = SYNC_DIR / "provenance.json"
SYNC_VALIDATION = SYNC_DIR / "validation.json"

APPROVAL_DIR = DOCS / "assets/work/approved/runtime-packaging/c1-sofa-2x2"
PREDECESSOR_ACCEPTANCE = APPROVAL_DIR / "sofa_c1-r02p02.runtime-package-acceptance.json"
PREDECESSOR_ACCEPTANCE_SHA256 = "667B9FB2648E1A6FE3E963EEEB38A2124D8019890D4EAE650A26F67633A70549"
ACCEPTANCE = APPROVAL_DIR / f"sofa_{POINTER_REVISION}.runtime-package-acceptance.json"
ACCEPTANCE_SIDECAR = APPROVAL_DIR / f"sofa_{POINTER_REVISION}.runtime-package-acceptance.sha256"
ACCEPTANCE_VALIDATION = APPROVAL_DIR / f"sofa_{POINTER_REVISION}.acceptance-validation.json"

OLD_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
OLD_AUTHORITY_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
CANONICAL_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"
CANONICAL_AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
CORRECTION_APPROVAL = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml"
CORRECTION_APPROVAL_SHA256 = "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2"
CORRECTION_VALIDATION = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json"
CORRECTION_VALIDATION_SHA256 = "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990"

PAYLOAD_DIR = DOCS / "assets/work/drafts/runtime/furniture/sofa" / PAYLOAD_REVISION
PAYLOAD_MANIFEST = PAYLOAD_DIR / "manifest.json"
PAYLOAD_MANIFEST_SHA256 = "B6B20CBA592DF951C44AC2ED1295FDB24CB5889A3C87C8A7A7505A965F4BFFF3"
PAYLOAD_HANDOFF_INDEX = PAYLOAD_DIR / "runtime-handoff-index.json"
PAYLOAD_HANDOFF_INDEX_SHA256 = "59874591BB1B529FD62435CAA3CABC5AD83BE788D2E2919EADB74139FE0C938C"
PAYLOAD_PROVENANCE = PAYLOAD_DIR / "provenance.json"
PAYLOAD_PROVENANCE_SHA256 = "E1F97F584169F84B2A585315810FC73724D7BAAEE6B9A6B2546CA579A9D6B425"
PAYLOAD_VALIDATION = PAYLOAD_DIR / "validation/package-validation.json"
PAYLOAD_VALIDATION_SHA256 = "38996D8BFAE0B5F5613D2496767F15C002C3762EBA443E7FDE8C8089A0702FFD"
RUNTIME_CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
RUNTIME_SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"

PNG_HASHES = {
    "o000": {"1x": "D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13", "2x": "B083B7556DCF668306F64BCEAECFD74BBEA953E794841E56BC0F7881FC1A9938"},
    "o090": {"1x": "D9B403D2AF3FB09569ECCD3154B53D6F161E1B02AB1E37C1B2B72F978ABC14E6", "2x": "ABA89B3057AC3FE79AA5D340305C1886191E851D84C0C5DD0FF6074A0FBCA074"},
}


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ASSET_ID}::{PAYLOAD_REVISION}::{orientation}::{resolution}"


def public_url(orientation: str, resolution: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PAYLOAD_REVISION}/furniture_sofa_{orientation}_{PAYLOAD_REVISION}_{resolution}.png"
