"""Immutable inputs for the C2 r02c01 pointer-only authority sync."""

from __future__ import annotations

from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[5]
STABLE_ASSET_ID = "furniture/coffee-machine"
PACKAGE_REVISION = "c2-b-r01p02"
CANDIDATE_KEY = f"{STABLE_ASSET_ID}.{PACKAGE_REVISION}"
SYNC_REVISION = "r02c01-s01"
ORIENTATIONS = ("o000", "o090")
RESOLUTIONS = ("1x", "2x")

PACKAGE_DIR = DOCS / "assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1" / PACKAGE_REVISION
SYNC_DIR = DOCS / "assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1/authority-sync" / SYNC_REVISION
SYNC_SCHEMA = HERE / "c2-authority-sync-manifest.schema.json"
SYNC_MANIFEST = SYNC_DIR / "authority-sync-manifest.json"
SYNC_PROVENANCE = SYNC_DIR / "authority-sync-provenance.json"
SYNC_VALIDATION = SYNC_DIR / "authority-sync-validation.json"

ACCEPTANCE_DIR = DOCS / "assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1"
PREDECESSOR_ACCEPTANCE = ACCEPTANCE_DIR / "coffee-machine_c2-b-r01p02.runtime-package-acceptance.json"
PREDECESSOR_ACCEPTANCE_SHA256 = "AF2CC8878857D41F61F1CE3012EFF2CFE8CEE1D90302DA92B1A4D342996BD9A6"
SUCCESSOR_ACCEPTANCE = ACCEPTANCE_DIR / "coffee-machine_c2-b-r01p02-authority-r02c01-s01.runtime-package-acceptance.json"

HISTORICAL_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
HISTORICAL_AUTHORITY_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
CANONICAL_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"
CANONICAL_AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
CORRECTION_APPROVAL = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml"
CORRECTION_APPROVAL_SHA256 = "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2"
YAML_VALIDATION = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-validation.json"
YAML_VALIDATION_SHA256 = "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990"
CANONICAL_DATA = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py"
CANONICAL_DATA_SHA256 = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"

RUNTIME_CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
RUNTIME_SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"
MANIFEST_PUBLIC_URL = f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/manifest.json"

PAYLOAD_HASHES = {
    "manifest.json": "FE090BDD3222B0D27B465B1EC118A5C4CB3E1FA5BA877DEE334BDD32348CB2EF",
    "authoring-index.json": "D95EFBCBCFE31240E408DC560F0C2093F164C6ED033290F9612D3429BD6E3828",
    "provenance.json": "C9A4E16C240AE2D4017C68AE851EACB08A7AF96C0D1DB681B61C134F4481B28F",
    "validation/package-validation.json": "A63A75849780B3F1EFC666744BFC10D71CECC15A705DB6C0EE9039BBB4E61F12",
    "furniture_coffee-machine_o000_c2-b-r01p02_1x.png": "FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2",
    "furniture_coffee-machine_o000_c2-b-r01p02.metadata.json": "356E2204FD9A3E6B8864F7C1265C0D3CAD59A514AE00B329261E10EB70E7E9D3",
    "furniture_coffee-machine_o000_c2-b-r01p02_2x.png": "380C53DC5DE31CD7DD65ADD812590E440242494A59822DCA9C115C685C0E54CD",
    "furniture_coffee-machine_o000_c2-b-r01p02_master-4x.png": "65D7A53132B8472AFEB1F10950073FC6B9C6FA99DBEC3EC4AB47F6D5AD012EA3",
    "furniture_coffee-machine_o090_c2-b-r01p02_1x.png": "03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F",
    "furniture_coffee-machine_o090_c2-b-r01p02.metadata.json": "7119729F8D3FEE32B1F49397E5673905D7E5765D48AC0C4F384E9745C58AEA08",
    "furniture_coffee-machine_o090_c2-b-r01p02_2x.png": "4E44A9F2D842A3BC1189C9C74515E8A5BF3D8D70354859D842F3ED8CC84E3F76",
    "furniture_coffee-machine_o090_c2-b-r01p02_master-4x.png": "6320A92A0C25F4E4CF478F46688C501BF8C921464B3EA0AD157947D9C5C26046",
}


def stem(orientation: str) -> str:
    return f"furniture_coffee-machine_{orientation}_{PACKAGE_REVISION}"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{orientation}::{resolution}"


def public_url(orientation: str, resolution: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/{stem(orientation)}_{resolution}.png"
