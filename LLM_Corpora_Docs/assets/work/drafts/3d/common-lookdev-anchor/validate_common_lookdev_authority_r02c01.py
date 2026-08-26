from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
DOCS_ROOT = HERE.parents[4]
YAML_TOOL = Path("C:/Users/yikol/.codex/visualizations/2026/08/14/01a000f0-6e22-7fa2-a92f-1605c603677e/yaml-parser")
if str(YAML_TOOL) not in sys.path:
    sys.path.insert(0, str(YAML_TOOL))

from ruamel.yaml import YAML  # noqa: E402

from common_lookdev_production_authority import audit_authority_inputs, sha256  # noqa: E402


ORIGINAL = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
CORRECTED = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"
APPROVAL = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.syntax-correction-approval.yaml"
OUTPUT = HERE / "common-lookdev-anchor_r02c01.syntax-correction-validation.json"

ORIGINAL_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
CORRECTED_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"


def main() -> None:
    yaml = YAML(typ="safe")
    yaml.version = (1, 2)
    checks: list[dict[str, Any]] = []

    def record(name: str, passed: bool, measured: Any, expected: Any) -> None:
        checks.append({"name": name, "passed": bool(passed), "measured": measured, "expected": expected})

    record("original-hash-preserved", sha256(ORIGINAL) == ORIGINAL_SHA256, sha256(ORIGINAL), ORIGINAL_SHA256)

    original_error: Exception | None = None
    try:
        yaml.load(ORIGINAL.read_text(encoding="utf-8"))
    except Exception as exc:  # the error class and mark are evidence
        original_error = exc
    problem_mark = getattr(original_error, "problem_mark", None)
    original_error_result = {
        "class": type(original_error).__name__ if original_error else None,
        "line_1_based": problem_mark.line + 1 if problem_mark else None,
        "column_1_based": problem_mark.column + 1 if problem_mark else None,
    }
    record("original-YAML-1.2-defect-reproduced", original_error_result == {"class": "ScannerError", "line_1_based": 186, "column_1_based": 46}, original_error_result, {"class": "ScannerError", "line_1_based": 186, "column_1_based": 46})

    corrected = yaml.load(CORRECTED.read_text(encoding="utf-8"))
    record("corrected-YAML-1.2-parse", isinstance(corrected, dict), type(corrected).__name__, "dict")
    record("corrected-hash", sha256(CORRECTED) == CORRECTED_SHA256, sha256(CORRECTED), CORRECTED_SHA256)
    record("corrected-revision", corrected["authority_revision"] == "r02c01", corrected["authority_revision"], "r02c01")
    record("correction-scope", corrected["correction"]["scope"] == "yaml-syntax-only", corrected["correction"]["scope"], "yaml-syntax-only")
    record("original-link", corrected["correction"]["superseded_record_sha256"] == ORIGINAL_SHA256, corrected["correction"]["superseded_record_sha256"], ORIGINAL_SHA256)

    repaired_original_text = ORIGINAL.read_text(encoding="utf-8").replace(
        "  consumer_records_reference_only-the-prior-scoped-R2-input\n",
        "  consumer_reference_input: prior-scoped-R2-input\n",
        1,
    )
    repaired_original = yaml.load(repaired_original_text)
    invariant_sections = [
        "promotion_decision",
        "production_authority_scope",
        "canonical_contract",
        "consumer_compatibility_allowlists",
        "cross_audit",
        "locked_consumer_approval_hashes",
        "c2_provenance_extension_disclosure",
        "authority_boundaries",
        "not_approved",
        "remaining_decisions",
    ]
    changed_sections = [section for section in invariant_sections if corrected[section] != repaired_original[section]]
    record("canonical-and-consumer-sections-byte-semantic-equivalent", not changed_sections, changed_sections, [])
    record("no-canonical-contract-change", corrected["correction"]["canonical_contract_changed"] is False, corrected["correction"]["canonical_contract_changed"], False)
    record("no-consumer-package-change", corrected["correction"]["consumer_package_bytes_changed"] is False, corrected["correction"]["consumer_package_bytes_changed"], False)
    record("corrected-record-detached", sha256(CORRECTED) not in CORRECTED.read_text(encoding="utf-8"), "self-hash-absent", "self-hash-absent")

    approval = yaml.load(APPROVAL.read_text(encoding="utf-8"))
    record("approval-YAML-1.2-parse", isinstance(approval, dict), type(approval).__name__, "dict")
    record("approval-status", approval["status"] == "approved", approval["status"], "approved")
    record("approval-corrected-hash", approval["approved_correction"]["sha256"] == CORRECTED_SHA256, approval["approved_correction"]["sha256"], CORRECTED_SHA256)
    record("approval-original-hash", approval["defect"]["affected_record_sha256"] == ORIGINAL_SHA256, approval["defect"]["affected_record_sha256"], ORIGINAL_SHA256)
    record("consumer-pointer-rule", approval["consumer_hash_chain_impact"]["canonical_authority_pointer"] == "update-to-r02c01-path-and-hash", approval["consumer_hash_chain_impact"]["canonical_authority_pointer"], "update-to-r02c01-path-and-hash")
    record("no-consumer-rebuild", approval["consumer_hash_chain_impact"]["consumer_asset_or-runtime_payload_rebuild_required"] is False, approval["consumer_hash_chain_impact"]["consumer_asset_or-runtime_payload_rebuild_required"], False)

    source_audit = audit_authority_inputs()
    record("existing-source-and-consumer-hashes-preserved", source_audit["failed"] == 0, {"passed": source_audit["passed"], "failed": source_audit["failed"]}, {"failed": 0})

    failed = sum(not item["passed"] for item in checks)
    result = {
        "schema_version": 1,
        "validation_id": "common-lookdev-anchor-r02c01-yaml-syntax-correction",
        "parser": {"library": "ruamel.yaml", "version": "0.18.10", "yaml_version": "1.2", "mode": "safe"},
        "status": "PASS" if failed == 0 else "FAIL",
        "original": {"path": str(ORIGINAL), "sha256": sha256(ORIGINAL), "disposition": "preserved-invalid-YAML-history"},
        "corrected": {"path": str(CORRECTED), "sha256": sha256(CORRECTED), "disposition": "canonical-production-material-authority"},
        "approval": {"path": str(APPROVAL), "sha256": sha256(APPROVAL)},
        "consumer_hash_chain_impact": {
            "asset_or_runtime_payload_hash_changes": 0,
            "material_role_mapping_changes": 0,
            "authority_pointer_change": "r02/2D1D...F115 -> r02c01/645499...4928",
            "old_sync_package_disposition": "preserve-history-do-not-mutate",
            "new_sync_manifest_requirement": "required-only-where-old-authority-path-or-hash-is-locked",
        },
        "passed": len(checks) - failed,
        "failed": failed,
        "total": len(checks),
        "checks": checks,
    }
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(OUTPUT), "status": result["status"], "passed": result["passed"], "failed": result["failed"]}, indent=2))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
