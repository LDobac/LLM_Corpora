from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any


DOCS_ROOT = Path(__file__).resolve().parents[5]

COMMON_DATA_SHA256 = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"
SCOPED_APPROVAL_SHA256 = "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93"


COMMON_AUTHORITY_INPUTS: dict[str, dict[str, str]] = {
    "scoped_visual_approval": {
        "path": "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256": SCOPED_APPROVAL_SHA256,
    },
    "deterministic_data": {
        "path": "assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py",
        "sha256": COMMON_DATA_SHA256,
    },
    "blend": {
        "path": "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.blend",
        "sha256": "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
    },
    "validation": {
        "path": "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.validation.json",
        "sha256": "7B1917ED5CC52C7ECFF4A7402BA2BF64D0242A83E3D5F17DD88F9BECB7D2B1B3",
    },
    "saved_scene_inspection": {
        "path": "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scene-inspection.json",
        "sha256": "24F55635485315A8CA98BEAF093E8C64C32EF26839BB481C220DC1A175ECD835",
    },
}


CONSUMER_CONTRACTS: dict[str, dict[str, Any]] = {
    "bridge_bay": {
        "approved_candidate": "Bridge Bay r02",
        "approval_kind": "active integrated research-seat production authority",
        "allowed_material_roles": {
            "bridge-work-surface": "concrete_resin",
            "desk-support": "powder_coated_steel",
            "ground-support": "powder_coated_steel",
            "monitor-stand": "powder_coated_steel",
            "seat-contact-surface": "molded_plastic_steel_blue",
            "back-contact-surface": "molded_plastic_steel_blue",
            "monitor-body": "molded_plastic_graphite",
            "keyboard-workpoint": "molded_plastic_graphite",
            "chair-pedestal-frame-and-swivel": "molded_plastic_graphite",
            "keyboard-readability-detail": "anodized_aluminum",
        },
        "allowed_bevel_tiers": ["B1", "B2", "B3", "local-thickness-cap"],
        "excluded_local_materials": ["screen-glow", "character-skin-hair-clothing-shoe"],
        "evidence": {
            "scoped_approval": [
                "assets/work/approved/3d/integrated-research-workstation-tf/bridge-bay-selected_r02.scoped-visual-approval.yaml",
                "853A730E5AB2EF7B6F596A0599C59323A35931BA91EC13C1ED25B25A9A8E1E00",
            ],
            "authority": [
                "assets/work/approved/3d/integrated-research-workstation-tf/research-seat_bridge-bay-r02.authority-supersession.yaml",
                "86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B",
            ],
            "blend": [
                "assets/work/drafts/3d/integrated-research-workstation-tf/concept-b_bridge-bay-selected_r02.blend",
                "7E36FEB8DEC3E8996C1AF840DB2D793B61851E269816BAFEBB24CEC6D260C526",
            ],
            "metadata": [
                "assets/work/drafts/3d/integrated-research-workstation-tf/concept-b_bridge-bay-selected_r02.metadata.json",
                "8CD41474A4AF86B47B2DDC91694EFF85CBDCF8A73A86D97FB9E231EEE152156C",
            ],
            "validation": [
                "assets/work/drafts/3d/integrated-research-workstation-tf/integrated-research-workstation_bridge-bay-selected_validation_r02.json",
                "C03919FE4D546F628E44D35ADBEEB1F1F2113B7B6482AD0340A4D4FE3754147B",
            ],
            "approved_pixel_sheet": [
                "assets/work/review/3d/integrated-research-workstation-tf/integrated-research-workstation_bridge-bay-selected_final-review_r02.png",
                "EB67B7E639211D9FF7F504D5FF2370E4304E12428745E7121B44DD73F6898257",
            ],
        },
        "provenance_json": "assets/work/drafts/3d/integrated-research-workstation-tf/concept-b_bridge-bay-selected_r02.metadata.json",
    },
    "c1_sofa_A": {
        "approved_candidate": "C1 sofa A continuous r02",
        "approval_kind": "scoped asset visual approval",
        "allowed_material_roles": {
            "shell": "molded_plastic_steel_blue",
            "cushion_visual_proxy": "concrete_resin",
            "frame": "anodized_aluminum",
            "underbody": "powder_coated_steel",
        },
        "allowed_bevel_tiers": ["B3"],
        "excluded_local_materials": ["production-fabric-preset"],
        "evidence": {
            "approval": [
                "assets/work/approved/3d/furniture/c1-sofa-2x2/sofa_c1-r02.scoped-visual-approval.yaml",
                "3D8E9223A1CF5A3D6199BD2B37B70353C126940792C955317EDF18B34780C0E3",
            ],
            "blend": [
                "assets/work/drafts/3d/furniture/c1-sofa-2x2/sofa_c1-r02_candidates.blend",
                "296A1142ACA9CCE7FEE579E9D7FB27171DBE7CC4EE3E459F48731489628DD80C",
            ],
            "metadata": [
                "assets/work/drafts/3d/furniture/c1-sofa-2x2/sofa_c1-r02.metadata.json",
                "E482C7BD851FED847943BE52B506BE802EF3956EF20FF56524156464F2F52950",
            ],
            "validation": [
                "assets/work/validation/3d/furniture/c1-sofa-2x2/sofa_c1-r02.validation.json",
                "DEAA8FB06985C36EC63E249B3840549421102511A968112E0D1B85DA86899BA1",
            ],
            "approved_pixel_sheet": [
                "assets/work/review/3d/furniture/c1-sofa-2x2/sofa_c1-r02_A-continuous-seat-back_visual-gate.png",
                "807BA59D7D0C44B8B117453D1252AD11F8D5F35F37C73694464AA0A4909279CB",
            ],
        },
        "provenance_json": "assets/work/drafts/3d/furniture/c1-sofa-2x2/sofa_c1-r02.metadata.json",
    },
    "c2_portal_frame_B": {
        "approved_candidate": "C2-B portal frame r01",
        "approval_kind": "scoped asset visual approval",
        "allowed_material_roles": {
            "outer_body": "molded_plastic_steel_blue",
            "dark_structure": "powder_coated_steel",
            "inner_bay": "molded_plastic_graphite",
            "metal_trim": "anodized_aluminum",
            "display": "frosted_glass",
        },
        "allowed_bevel_tiers": ["B1", "local-thickness-cap"],
        "excluded_local_materials": [],
        "evidence": {
            "approval": [
                "assets/work/approved/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_B.scoped-visual-approval.yaml",
                "E1622C50B2F671A1F0B08255CD60E430E15EAA5151E172CE536CCE5789DE80DD",
            ],
            "blend": [
                "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_candidates.blend",
                "441285BDD62469EB587731D837C607D5922DA02A67F25924B4505C9C8E7DA52B",
            ],
            "validation": [
                "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/validation/coffee-machine_c2-r01.validation.json",
                "D6A062B54CF6E050586AD3C34283EC8E3EBF5B379392E9CFA28741476B15FA00",
            ],
            "approved_pixel_o000_1x": [
                "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_B_o000_r2_1x.png",
                "FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2",
            ],
            "approved_pixel_o090_1x": [
                "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_B_o090_r2_1x.png",
                "03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F",
            ],
            "detached_runtime_acceptance": [
                "assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1/coffee-machine_c2-b-r01p01.runtime-package-acceptance.json",
                "0E896B9B822A1E41F0D8F432AA551B13E43F296E25D34A37316F2DEC2827FDE8",
            ],
        },
        "provenance_json": "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/validation/coffee-machine_c2-r01.provenance.sha256.json",
        "historical_provenance_drift": {
            "path": "assets/work/drafts/3d/c2-standalone-coffee-machine-1x1/validation/coffee-machine_c2-r01.provenance.sha256.json",
            "visual_approval_declared_sha256": "E285EC1B5BE5D46C91321A453706AA19B5914FCB29FFF06A95377AA2723430E2",
            "current_sha256": "6D3703835222DF2A1B8355A8BBBA450CF021AAFE742DB2D8BF535ABC5B0C9422",
            "classification": "append-only-runtime-packaging-provenance-extension-not-pixel-look-or-contract-drift",
            "authority_resolution": "direct-approved-pixel-source-validation-and-detached-runtime-acceptance-hashes-used",
        },
    },
    "c3_framed_stack_B": {
        "approved_candidate": "C3-B framed stack r01",
        "approval_kind": "scoped asset visual approval",
        "allowed_material_roles": {
            "carcass": "powder_coated_steel",
            "rail": "anodized_aluminum",
            "module": "molded_plastic_graphite",
            "module_accent": "molded_plastic_steel_blue",
            "glass": "frosted_glass",
        },
        "allowed_bevel_tiers": ["B1", "B2", "local-thickness-cap"],
        "excluded_local_materials": [],
        "evidence": {
            "approval": [
                "assets/work/approved/3d/c3-compact-rack-1x1/compact-rack_c3-r01_B.scoped-visual-approval.yaml",
                "4F6A7C592D3644CB834A2E76838F654E9227B37B11616377C11AAF7B332B8BA3",
            ],
            "blend": [
                "assets/work/drafts/3d/c3-compact-rack-1x1/compact-rack_c3-r01_candidates.blend",
                "60B26E6BB4EDE2407E4FB6176B144BC96B0EEA2538D73FF741A6B95467AADE88",
            ],
            "validation": [
                "assets/work/validation/3d/c3-compact-rack-1x1/compact-rack_c3-r01.validation.json",
                "018B50D970630371D84FA91084AC46D66CD8F9E29F4485C55E4F2E5251CE5E79",
            ],
            "provenance": [
                "assets/work/validation/3d/c3-compact-rack-1x1/compact-rack_c3-r01.provenance.sha256.json",
                "5EF7351A5A4C3B7E9E448575AABA74C1D30D3F37C11751531F6F61C5138C8318",
            ],
            "approved_pixel_o000_1x": [
                "assets/work/drafts/3d/c3-compact-rack-1x1/compact-rack_c3-r01_B_o000_r2_1x.png",
                "1F3E9D0BECCF6B9C1D741E4AC1DF9E904D0FDC7B6D7BFFDA2665AFA30847C000",
            ],
            "approved_pixel_o090_1x": [
                "assets/work/drafts/3d/c3-compact-rack-1x1/compact-rack_c3-r01_B_o090_r2_1x.png",
                "ADBB28BBCA1D3E5BA036778A86BDC0DF6E4676EC8DB4769BB0182E3150BC2093",
            ],
        },
        "provenance_json": "assets/work/validation/3d/c3-compact-rack-1x1/compact-rack_c3-r01.provenance.sha256.json",
    },
    "c4p1_recommended_set": {
        "approved_candidate": "C4-P1 F1-D1-N1-E1-CAP1 recommended set r01",
        "approval_kind": "detached scoped visual approval",
        "allowed_material_roles": {
            "floor": "molded_plastic_steel_blue",
            "seam": "powder_coated_steel",
            "wall": "concrete_resin",
            "frame": "powder_coated_steel",
            "infill": "molded_plastic_graphite",
            "accent": "anodized_aluminum",
            "glass": "frosted_glass",
        },
        "allowed_bevel_tiers": ["B1", "B2", "B3", "local-thickness-cap"],
        "excluded_local_materials": ["neutral-greybox-set"],
        "presentation_exception": "review crops are 1024x768 and 256x192; source camera scale and full 1024x820 render basis remain R2-compatible",
        "evidence": {
            "approval": [
                "assets/work/approved/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml",
                "9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690",
            ],
            "blend": [
                "assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01.blend",
                "BFE373B7AE8EF0A5E5E59CAB9E9E44DBAAAE1C753FDE090CB8AA9866D638654D",
            ],
            "metadata": [
                "assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01.metadata.json",
                "669F94864D5FCB73DF434065D5D359BD2653E1B44B33FE7930A2B59AAA518DA4",
            ],
            "validation": [
                "assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01.validation.json",
                "51CDF444FC8FEBBF8DE659826B6E84CB5D56FE4CD5E45FDB8405D2D2E235B769",
            ],
            "approved_pixel_sheet": [
                "assets/work/review/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01_actual-1x-comparison.png",
                "23702A3F4D72C577B1AF9AC49637C3856CFA13CA76EA0FA50CB06BBD00E1EAB3",
            ],
        },
        "provenance_json": "assets/work/drafts/3d/facilities/c4-starter-office-anchors/c4-p1-production-readiness-gate/facility-readiness_c4p1-r01.metadata.json",
    },
}


AUTHORITY_BOUNDARY = {
    "promotion_kind": "detached-common-production-material-authority",
    "mapping_semantics": "compatibility-allowlist-not-individual-asset-assignment",
    "new_material_values": False,
    "new_visual_revision": False,
    "excluded": [
        "individual-asset-material-assignment",
        "derived-per-asset-color-variant",
        "gameplay-or-catalog-id",
        "runtime-registration",
        "runtime-origin-depth-or-shadow-values",
        "production-fabric-preset",
        "character-or-mannequin-production-materials",
        "coupon-content-id",
    ],
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def _contains_string(value: Any, expected: str) -> bool:
    if isinstance(value, str):
        return value.upper() == expected.upper()
    if isinstance(value, dict):
        return any(_contains_string(item, expected) for item in value.values())
    if isinstance(value, list):
        return any(_contains_string(item, expected) for item in value)
    return False


def audit_authority_inputs() -> dict[str, Any]:
    checks: list[dict[str, Any]] = []
    warnings: list[dict[str, Any]] = []

    def record(name: str, passed: bool, measured: Any, expected: Any) -> None:
        checks.append({"name": name, "passed": bool(passed), "measured": measured, "expected": expected})

    for name, item in COMMON_AUTHORITY_INPUTS.items():
        path = DOCS_ROOT / item["path"]
        actual = sha256(path) if path.is_file() else "MISSING"
        record(f"common-hash:{name}", actual == item["sha256"], actual, item["sha256"])

    for consumer_id, consumer in CONSUMER_CONTRACTS.items():
        for evidence_name, (relative_path, expected_hash) in consumer["evidence"].items():
            path = DOCS_ROOT / relative_path
            actual = sha256(path) if path.is_file() else "MISSING"
            record(f"consumer-hash:{consumer_id}:{evidence_name}", actual == expected_hash, actual, expected_hash)

        provenance_path = DOCS_ROOT / consumer["provenance_json"]
        try:
            provenance = json.loads(provenance_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            record(f"provenance-json:{consumer_id}", False, type(exc).__name__, "readable JSON")
            continue
        record(
            f"provenance-r2-scoped-approval:{consumer_id}",
            _contains_string(provenance, SCOPED_APPROVAL_SHA256),
            SCOPED_APPROVAL_SHA256 if _contains_string(provenance, SCOPED_APPROVAL_SHA256) else "NOT_FOUND",
            SCOPED_APPROVAL_SHA256,
        )
        if consumer_id in {"bridge_bay", "c1_sofa_A", "c4p1_recommended_set"}:
            record(
                f"provenance-r2-data:{consumer_id}",
                _contains_string(provenance, COMMON_DATA_SHA256),
                COMMON_DATA_SHA256 if _contains_string(provenance, COMMON_DATA_SHA256) else "NOT_FOUND",
                COMMON_DATA_SHA256,
            )

        if "historical_provenance_drift" in consumer:
            drift = consumer["historical_provenance_drift"]
            drift_path = DOCS_ROOT / drift["path"]
            actual = sha256(drift_path) if drift_path.is_file() else "MISSING"
            warnings.append(
                {
                    "name": f"historical-provenance-drift:{consumer_id}",
                    "visual_approval_declared_sha256": drift["visual_approval_declared_sha256"],
                    "current_sha256": actual,
                    "current_hash_matches_recorded_extension": actual == drift["current_sha256"],
                    "classification": drift["classification"],
                    "authority_resolution": drift["authority_resolution"],
                }
            )

    failed = sum(not check["passed"] for check in checks)
    return {
        "schema_version": 1,
        "audit_id": "common-lookdev-anchor-r02-production-authority-cross-audit",
        "status": "PASS" if failed == 0 else "FAIL",
        "passed": len(checks) - failed,
        "failed": failed,
        "total": len(checks),
        "checks": checks,
        "warnings": warnings,
    }
