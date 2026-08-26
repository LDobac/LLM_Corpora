"""Validate the detached pointer-successor acceptance and exact lock set."""

import json
import re
import sys
from pathlib import Path

from c3_pointer_sync_spec import BASE_ACCEPTANCE, CANDIDATE_KEY, CHAIN, HERE, OUTPUT, PACKAGE_REVISION, RUNTIME, SCHEMA, STABLE_ID
from make_c3_pointer_acceptance import locked_paths, sha

sys.path.insert(0, str(HERE.parent))
from strict_json_schema import validate_contract_record  # noqa: E402


def main():
    acceptance = json.loads(OUTPUT["acceptance"].read_text(encoding="utf-8"))
    schema_error = ""
    try:
        validate_contract_record(acceptance, SCHEMA)
    except Exception as error:
        schema_error = str(error)
    actual = {str(Path(entry["path"]).resolve()): entry for entry in acceptance.get("locked_files", [])}
    expected = {str(path.resolve()) for path in locked_paths()}
    mismatches = [path for path, entry in actual.items() if not Path(path).is_file() or sha(Path(path)) != entry["sha256"]]
    sidecar = OUTPUT["acceptance_sha"].read_text(encoding="ascii").strip()
    expected_sidecar = f"{sha(OUTPUT['acceptance'])} *{OUTPUT['acceptance'].name}"
    runtime_files = {str(path.resolve()) for path in RUNTIME.rglob("*") if path.is_file()}
    checks = {
        "strict_acceptance_schema": not schema_error,
        "package_identity_and_key_URL_revision_unchanged": acceptance["stable_asset_id"] == STABLE_ID and acceptance["package_revision"] == PACKAGE_REVISION and acceptance["candidate_key"] == CANDIDATE_KEY,
        "exact_lock_set_and_hashes": set(actual) == expected and len(actual) == len(acceptance["locked_files"]) and not mismatches,
        "acceptance_detached_and_sidecar_exact": str(OUTPUT["acceptance"].resolve()) not in actual and sidecar == expected_sidecar and re.fullmatch(r"[A-F0-9]{64} \*.+\.json", sidecar) is not None,
        "canonical_and_full_correction_chain_locked": all(str(record["path"].resolve()) in actual and actual[str(record["path"].resolve())]["sha256"] == record["sha256"] for record in CHAIN.values()),
        "historical_p02_acceptance_preserved_and_locked": sha(BASE_ACCEPTANCE["path"]) == BASE_ACCEPTANCE["sha256"] and str(BASE_ACCEPTANCE["path"].resolve()) in actual,
        "all_inherited_runtime_payload_locked_without_rebuild": runtime_files <= set(actual),
        "pointer_validation_passed": json.loads(OUTPUT["validation"].read_text(encoding="utf-8"))["result"] == "PASS",
        "all_files_not_deployed": all(entry["runtime_deployed"] is False for entry in acceptance["locked_files"]),
    }
    passed = all(checks.values())
    report = {"schema_version": 1, "record_type": "authority-pointer-successor-acceptance-validation", "result": "PASS" if passed else "FAIL", "acceptance": {"path": str(OUTPUT["acceptance"]), "sha256": sha(OUTPUT["acceptance"])}, "superseded_acceptance": {"path": str(BASE_ACCEPTANCE["path"]), "sha256": BASE_ACCEPTANCE["sha256"], "preserved": True}, "locked_files": len(acceptance["locked_files"]), "checks": checks, "schema_error": schema_error, "hash_mismatches": mismatches, "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"}}
    OUTPUT["acceptance_validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
