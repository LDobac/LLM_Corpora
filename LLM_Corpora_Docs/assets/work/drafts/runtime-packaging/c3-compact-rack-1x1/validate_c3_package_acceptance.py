"""Validate the detached C3 acceptance schema, exact lock set, and bytes."""

from __future__ import annotations

import json
import re
from pathlib import Path

from c3_compact_rack_package_spec import AUTHORITY, IDENTITY, OUTPUTS, RUNTIME_DIR
from make_c3_package_acceptance import iter_locked_paths, sha256
from strict_json_schema import validate_contract_record


def main() -> None:
    acceptance = json.loads(OUTPUTS["acceptance"].read_text(encoding="utf-8"))
    schema_error = ""
    try:
        validate_contract_record(acceptance, AUTHORITY["schema"]["path"])
    except Exception as error:
        schema_error = str(error)
    locked = acceptance.get("locked_files", [])
    locked_by_path = {str(Path(entry["path"]).resolve()): entry for entry in locked}
    expected = {str(path.resolve()) for path in iter_locked_paths()}
    actual = set(locked_by_path)
    hash_mismatches = [path for path, entry in locked_by_path.items() if not Path(path).is_file() or sha256(Path(path)) != entry["sha256"]]
    sidecar = OUTPUTS["acceptance_sha256"].read_text(encoding="ascii").strip()
    expected_sidecar = f"{sha256(OUTPUTS['acceptance'])} *{OUTPUTS['acceptance'].name}"
    runtime_files = {str(path.resolve()) for path in RUNTIME_DIR.rglob("*") if path.is_file()}
    checks = {
        "strict_contract_schema": not schema_error,
        "identity_revision_candidate_exact": acceptance.get("stable_asset_id") == IDENTITY["stable_asset_id"] and acceptance.get("package_revision") == IDENTITY["package_revision"] and acceptance.get("candidate_key") == IDENTITY["candidate_key"],
        "authority_is_runtime_package_promotion_authority": acceptance.get("authority") == "runtime-package-promotion-authority",
        "locked_path_set_exact": actual == expected and len(actual) == len(locked),
        "all_locked_hashes_match": not hash_mismatches,
        "acceptance_is_detached": str(OUTPUTS["acceptance"].resolve()) not in actual,
        "acceptance_sidecar_matches": sidecar == expected_sidecar and re.fullmatch(r"[A-F0-9]{64} \*.+\.json", sidecar) is not None,
        "contract_schema_visual_approval_locked": all(str(AUTHORITY[key]["path"].resolve()) in actual for key in ("contract", "schema", "visual_approval")),
        "all_runtime_package_files_locked": runtime_files <= actual,
        "not_claimed_runtime_deployed": all(entry["runtime_deployed"] is False for entry in locked),
        "package_validation_passed": json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))["result"] == "PASS",
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-acceptance-validation",
        "result": "PASS" if passed else "FAIL",
        "acceptance": {"path": str(OUTPUTS["acceptance"]), "sha256": sha256(OUTPUTS["acceptance"])},
        "locked_files": len(locked),
        "checks": checks,
        "schema_error": schema_error,
        "missing_locked_paths": sorted(expected - actual),
        "unexpected_locked_paths": sorted(actual - expected),
        "hash_mismatches": hash_mismatches,
        "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"},
    }
    OUTPUTS["acceptance_validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
