"""Validate the p02 detached acceptance and preserved p01 history."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from c3_authority_sync_spec import AUTHORITY, HERE, LOCKS, NEW, NEW_CANDIDATE, NEW_REV, NEW_RUNTIME, STABLE_ID
from make_c3_superseding_acceptance import locked_paths, sha256

sys.path.insert(0, str(HERE.parent))
from strict_json_schema import validate_contract_record  # noqa: E402


def main() -> None:
    acceptance = json.loads(NEW["acceptance"].read_text(encoding="utf-8"))
    schema_error = ""
    try:
        validate_contract_record(acceptance, LOCKS["schema"])
    except Exception as error:
        schema_error = str(error)
    locked = acceptance.get("locked_files", [])
    actual = {str(Path(entry["path"]).resolve()): entry for entry in locked}
    expected = {str(path.resolve()) for path in locked_paths()}
    mismatches = [path for path, entry in actual.items() if not Path(path).is_file() or sha256(Path(path)) != entry["sha256"]]
    sidecar = NEW["acceptance_sha"].read_text(encoding="ascii").strip()
    expected_sidecar = f"{sha256(NEW['acceptance'])} *{NEW['acceptance'].name}"
    runtime_files = {str(path.resolve()) for path in NEW_RUNTIME.rglob("*") if path.is_file()}
    dependency = json.loads(NEW["dependency"].read_text(encoding="utf-8"))
    checks = {
        "strict_acceptance_schema": not schema_error,
        "p02_identity_exact": acceptance["stable_asset_id"] == STABLE_ID and acceptance["package_revision"] == NEW_REV and acceptance["candidate_key"] == NEW_CANDIDATE,
        "locked_path_set_exact": set(actual) == expected and len(actual) == len(locked),
        "all_locked_hashes_match": not mismatches,
        "acceptance_detached_and_sidecar_exact": str(NEW["acceptance"].resolve()) not in actual and sidecar == expected_sidecar and re.fullmatch(r"[A-F0-9]{64} \*.+\.json", sidecar) is not None,
        "production_authority_locked": str(AUTHORITY["path"].resolve()) in actual and actual[str(AUTHORITY["path"].resolve())]["sha256"] == AUTHORITY["sha256"],
        "metadata_manifest_provenance_all_locked": runtime_files <= set(actual),
        "p01_acceptance_history_preserved_and_locked": sha256(LOCKS["old_acceptance"]["path"]) == LOCKS["old_acceptance"]["sha256"] and str(LOCKS["old_acceptance"]["path"].resolve()) in actual,
        "supersession_dependency_exact": dependency["supersedes"]["acceptance_sha256"] == LOCKS["old_acceptance"]["sha256"],
        "authority_sync_validation_passed": json.loads(NEW["validation"].read_text(encoding="utf-8"))["result"] == "PASS",
        "all_entries_not_deployed": all(entry["runtime_deployed"] is False for entry in locked),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-superseding-acceptance-validation",
        "result": "PASS" if passed else "FAIL",
        "acceptance": {"path": str(NEW["acceptance"]), "sha256": sha256(NEW["acceptance"])},
        "superseded_acceptance": {"path": str(LOCKS["old_acceptance"]["path"]), "sha256": LOCKS["old_acceptance"]["sha256"], "preserved": True},
        "locked_files": len(locked),
        "checks": checks,
        "schema_error": schema_error,
        "hash_mismatches": mismatches,
        "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"},
    }
    NEW["acceptance_validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
