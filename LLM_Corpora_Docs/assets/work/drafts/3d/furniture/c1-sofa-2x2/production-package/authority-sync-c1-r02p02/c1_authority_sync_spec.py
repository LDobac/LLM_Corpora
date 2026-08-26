"""Immutable authority-sync contract for C1 sofa c1-r02p02."""

from __future__ import annotations

from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[7]
STABLE_ASSET_ID = "furniture/sofa"
PACKAGE_REVISION = "c1-r02p02"
PREDECESSOR_REVISION = "c1-r02p01"
CANDIDATE_KEY = f"{STABLE_ASSET_ID}.{PACKAGE_REVISION}"
ORIENTATIONS = ("o000", "o090")
RESOLUTIONS = ("1x", "2x")
LOGICAL_FOOTPRINT = [2, 2]
CANVAS = {"1x": [256, 205], "2x": [512, 410], "master-4x": [1024, 820]}
ACCEPTED_AT = "2026-08-15T23:00:09+09:00"

PREDECESSOR_DIR = DOCS / "assets/work/drafts/runtime/furniture/sofa" / PREDECESSOR_REVISION
PACKAGE_DIR = DOCS / "assets/work/drafts/runtime/furniture/sofa" / PACKAGE_REVISION
VALIDATION_DIR = PACKAGE_DIR / "validation"
APPROVAL_DIR = DOCS / "assets/work/approved/runtime-packaging/c1-sofa-2x2"
PREDECESSOR_ACCEPTANCE = APPROVAL_DIR / f"sofa_{PREDECESSOR_REVISION}.runtime-package-acceptance.json"
ACCEPTANCE = APPROVAL_DIR / f"sofa_{PACKAGE_REVISION}.runtime-package-acceptance.json"
ACCEPTANCE_SIDECAR = APPROVAL_DIR / f"sofa_{PACKAGE_REVISION}.runtime-package-acceptance.sha256"
ACCEPTANCE_VALIDATION = APPROVAL_DIR / f"sofa_{PACKAGE_REVISION}.acceptance-validation.json"

MATERIAL_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
MATERIAL_AUTHORITY_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
CANONICAL_DATA = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py"
CANONICAL_DATA_SHA256 = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"
PREDECESSOR_ACCEPTANCE_SHA256 = "08DEA0F6744AECCBA63486826FE2BA333D500B85DA3253763E34B6529746F6A0"
SCOPED_VISUAL_APPROVAL = DOCS / "assets/work/approved/3d/furniture/c1-sofa-2x2/sofa_c1-r02.scoped-visual-approval.yaml"
SCOPED_VISUAL_APPROVAL_SHA256 = "3D8E9223A1CF5A3D6199BD2B37B70353C126940792C955317EDF18B34780C0E3"
SOURCE_BLEND = DOCS / "assets/work/drafts/3d/furniture/c1-sofa-2x2/sofa_c1-r02_candidates.blend"
SOURCE_BLEND_SHA256 = "296A1142ACA9CCE7FEE579E9D7FB27171DBE7CC4EE3E459F48731489628DD80C"
SOURCE_METADATA = DOCS / "assets/work/drafts/3d/furniture/c1-sofa-2x2/sofa_c1-r02.metadata.json"
SOURCE_METADATA_SHA256 = "E482C7BD851FED847943BE52B506BE802EF3956EF20FF56524156464F2F52950"
CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"

ROLE_MAPPING = {
    "shell": "molded_plastic_steel_blue",
    "cushion_visual_proxy": "concrete_resin",
    "frame": "anodized_aluminum",
    "underbody": "powder_coated_steel",
}
CONSUMER_ID = "C1-sofa-A-continuous-r02"
FABRIC_CAVEAT = "concrete_resin-is-readability-proxy-not-production-fabric-authority"

APPROVED_PIXEL_HASHES = {
    "o000": {
        "master-4x": "53A48B089387F35FCE5DC63489EBEBA1DECC1B8FCABDB1CD8DB25A05A52CBF9C",
        "1x": "D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13",
        "2x": "B083B7556DCF668306F64BCEAECFD74BBEA953E794841E56BC0F7881FC1A9938",
    },
    "o090": {
        "master-4x": "776CBD99CB195ADA240C0DC37FD521F02CC3B60DBF3BDB7350E4F1887B95BA58",
        "1x": "D9B403D2AF3FB09569ECCD3154B53D6F161E1B02AB1E37C1B2B72F978ABC14E6",
        "2x": "ABA89B3057AC3FE79AA5D340305C1886191E851D84C0C5DD0FF6074A0FBCA074",
    },
}


def stem(orientation: str, revision: str = PACKAGE_REVISION) -> str:
    return f"furniture_sofa_{orientation}_{revision}"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{orientation}::{resolution}"


def public_root() -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}"


def public_url(orientation: str, resolution: str) -> str:
    return f"{public_root()}/{stem(orientation)}_{resolution}.png"


def metadata_url(orientation: str) -> str:
    return f"{public_root()}/{stem(orientation)}.metadata.json"
