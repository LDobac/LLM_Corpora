"""Pointer-only correction sync for the immutable C3 p02 payload."""

from pathlib import Path


HERE = Path(__file__).resolve().parent
WORK = HERE.parents[3]
STABLE_ID = "equipment/compact-rack"
PACKAGE_REVISION = "c3-b-r01p02"
CANDIDATE_KEY = f"{STABLE_ID}.{PACKAGE_REVISION}"
ACCEPTANCE_REVISION = "r02c01a01"
ACCEPTED_AT = "2026-08-15T23:13:11+09:00"
RUNTIME = WORK / "drafts" / "runtime" / "equipment" / "compact-rack" / PACKAGE_REVISION
APPROVED = WORK / "approved" / "runtime-packaging" / "c3-compact-rack-1x1"
AUTHORITY_DIR = WORK / "approved" / "3d" / "common-lookdev-anchor"
AUTHORITY_DRAFT = WORK / "drafts" / "3d" / "common-lookdev-anchor"

CHAIN = {
    "historical_invalid": {"path": AUTHORITY_DIR / "common-lookdev-anchor_r02.production-material-authority.yaml", "sha256": "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"},
    "canonical": {"path": AUTHORITY_DIR / "common-lookdev-anchor_r02c01.production-material-authority.yaml", "sha256": "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"},
    "correction_approval": {"path": AUTHORITY_DIR / "common-lookdev-anchor_r02c01.syntax-correction-approval.yaml", "sha256": "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2"},
    "yaml_validation": {"path": AUTHORITY_DRAFT / "common-lookdev-anchor_r02c01.syntax-correction-validation.json", "sha256": "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990"},
}

BASE_ACCEPTANCE = {
    "path": APPROVED / "equipment_compact-rack_c3-b-r01p02.runtime-package-acceptance.json",
    "sha256": "316F74DD03AF64DDE4B241CC16B1239DFE7462157F6E78258D72E8A2063A9C9D",
    "sidecar": APPROVED / "equipment_compact-rack_c3-b-r01p02.runtime-package-acceptance.sha256",
}
BASE = {
    "manifest": {"path": RUNTIME / "equipment_compact-rack_c3-b-r01p02.manifest.json", "sha256": "587B395218D785CB6DCE0FBBF37A1182B0F12B03A6E1E6D9304E7D6CCE7EE84E"},
    "index": {"path": RUNTIME / "equipment_compact-rack_c3-b-r01p02.runtime-index.json", "sha256": "1C93FC48E3A07BA99E647CBC4075515BAAD05E463CC269FB00CED82FDBC5927D"},
    "provenance": {"path": RUNTIME / "equipment_compact-rack_c3-b-r01p02.provenance.json", "sha256": "B0236728010A39252AF3E040BB877CFFDFCF6ACE08B4CC472D09BCCD049AA011"},
}
CONTRACT = WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.md"
SCHEMA = WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.schema.json"
STRICT_VALIDATOR = HERE.parent / "strict_json_schema.py"

PREFIX = "equipment_compact-rack_c3-b-r01p02.authority-pointer-r02c01a01"
OUTPUT = {
    "manifest": HERE / f"{PREFIX}.sync-manifest.json",
    "determinism": HERE / "validation" / f"{PREFIX}.determinism-audit.json",
    "validation": HERE / "validation" / f"{PREFIX}.validation.json",
    "acceptance": APPROVED / f"{PREFIX}.runtime-package-acceptance.json",
    "acceptance_sha": APPROVED / f"{PREFIX}.runtime-package-acceptance.sha256",
    "acceptance_validation": HERE / "validation" / f"{PREFIX}.acceptance-validation.json",
}
