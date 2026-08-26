"""C3 production-material-authority synchronization specification."""

from __future__ import annotations

from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
PACKAGE_ROOT: Final = HERE.parents[1]
WORK: Final = HERE.parents[3]
OLD_REV: Final = "c3-b-r01p01"
NEW_REV: Final = "c3-b-r01p02"
STABLE_ID: Final = "equipment/compact-rack"
OLD_CANDIDATE: Final = f"{STABLE_ID}.{OLD_REV}"
NEW_CANDIDATE: Final = f"{STABLE_ID}.{NEW_REV}"
ACCEPTED_AT: Final = "2026-08-15T23:00:07+09:00"

OLD_RUNTIME: Final = WORK / "drafts" / "runtime" / "equipment" / "compact-rack" / OLD_REV
NEW_RUNTIME: Final = WORK / "drafts" / "runtime" / "equipment" / "compact-rack" / NEW_REV
REVIEW_DIR: Final = WORK / "review" / "runtime" / "equipment" / "compact-rack" / NEW_REV
VALIDATION_DIR: Final = HERE / "validation"
ACCEPTANCE_DIR: Final = WORK / "approved" / "runtime-packaging" / "c3-compact-rack-1x1"
SOURCE_DIR: Final = WORK / "drafts" / "3d" / "c3-compact-rack-1x1"
SOURCE_VALIDATION: Final = WORK / "validation" / "3d" / "c3-compact-rack-1x1"
OLD_TOOLING: Final = HERE.parent

AUTHORITY: Final = {
    "path": WORK / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.production-material-authority.yaml",
    "sha256": "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115",
    "canonical_data": WORK / "drafts" / "3d" / "common-lookdev-anchor" / "common_lookdev_r2_data.py",
    "canonical_data_sha256": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
    "reference_blend": WORK / "drafts" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.blend",
    "reference_blend_sha256": "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
    "consumer_key": "c3_framed_stack_B",
    "approved_consumer": "C3-B-framed-stack-r01",
    "mapping_semantics": "compatibility-allowlist-not-individual-asset-assignment",
    "roles": {
        "carcass": "powder_coated_steel",
        "rail": "anodized_aluminum",
        "module": "molded_plastic_graphite",
        "module_accent": "molded_plastic_steel_blue",
        "glass": "frosted_glass",
    },
}

LOCKS: Final = {
    "old_acceptance": {
        "path": ACCEPTANCE_DIR / "equipment_compact-rack_c3-b-r01p01.runtime-package-acceptance.json",
        "sha256": "AC9443C4B571837147ED3FA82C07361B03D24D548A8622561BB066C0CC66DEB3",
    },
    "old_acceptance_sidecar": ACCEPTANCE_DIR / "equipment_compact-rack_c3-b-r01p01.runtime-package-acceptance.sha256",
    "contract": WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.md",
    "schema": WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.schema.json",
    "visual_approval": WORK / "approved" / "3d" / "c3-compact-rack-1x1" / "compact-rack_c3-r01_B.scoped-visual-approval.yaml",
    "source_blend": SOURCE_DIR / "compact-rack_c3-r01_candidates.blend",
    "source_blend_sha256": "60B26E6BB4EDE2407E4FB6176B144BC96B0EEA2538D73FF741A6B95467AADE88",
    "scene_manifest": SOURCE_VALIDATION / "compact-rack_c3-r01.scene-manifest.json",
    "source_validation": SOURCE_VALIDATION / "compact-rack_c3-r01.validation.json",
}

ORIENTATIONS: Final = ("o000", "o090")
RESOLUTIONS: Final = ("1x", "2x")
CANVAS: Final = {"1x": [256, 205], "2x": [512, 410]}


def name(revision: str, orientation: str | None = None, suffix: str = "") -> str:
    middle = f"_{orientation}" if orientation else ""
    return f"equipment_compact-rack{middle}_{revision}{suffix}"


OLD = {
    "manifest": OLD_RUNTIME / f"{name(OLD_REV)}.manifest.json",
    "dependency": OLD_RUNTIME / f"{name(OLD_REV)}.dependencies.json",
    "provenance": OLD_RUNTIME / f"{name(OLD_REV)}.provenance.json",
}
NEW = {
    "manifest": NEW_RUNTIME / f"{name(NEW_REV)}.manifest.json",
    "dependency": NEW_RUNTIME / f"{name(NEW_REV)}.dependencies.json",
    "index": NEW_RUNTIME / f"{name(NEW_REV)}.runtime-index.json",
    "provenance": NEW_RUNTIME / f"{name(NEW_REV)}.provenance.json",
    "review": REVIEW_DIR / f"{name(NEW_REV)}_authority-sync-proof.png",
    "validation": VALIDATION_DIR / f"{name(NEW_REV)}.validation.json",
    "determinism": VALIDATION_DIR / f"{name(NEW_REV)}.determinism-audit.json",
    "acceptance": ACCEPTANCE_DIR / f"{name(NEW_REV)}.runtime-package-acceptance.json",
    "acceptance_sha": ACCEPTANCE_DIR / f"{name(NEW_REV)}.runtime-package-acceptance.sha256",
    "acceptance_validation": VALIDATION_DIR / f"{name(NEW_REV)}.acceptance-validation.json",
}
for orientation in ORIENTATIONS:
    OLD[f"metadata_{orientation}"] = OLD_RUNTIME / f"{name(OLD_REV, orientation)}.metadata.json"
    NEW[f"metadata_{orientation}"] = NEW_RUNTIME / f"{name(NEW_REV, orientation)}.metadata.json"
    for resolution in RESOLUTIONS:
        OLD[f"png_{orientation}_{resolution}"] = OLD_RUNTIME / f"{name(OLD_REV, orientation)}_{resolution}.png"
        NEW[f"png_{orientation}_{resolution}"] = NEW_RUNTIME / f"{name(NEW_REV, orientation)}_{resolution}.png"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ID}::{NEW_REV}::{orientation}::{resolution}"


def public_url(path: Path) -> str:
    return f"/assets/runtime/{STABLE_ID}/{NEW_REV}/{path.relative_to(NEW_RUNTIME).as_posix()}"
