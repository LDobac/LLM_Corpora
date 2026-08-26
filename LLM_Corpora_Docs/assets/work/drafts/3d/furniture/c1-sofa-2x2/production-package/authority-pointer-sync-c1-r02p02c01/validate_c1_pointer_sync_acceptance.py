"""Validate detached C1 pointer-only successor acceptance."""

from __future__ import annotations

import json
from pathlib import Path

import c1_pointer_sync_spec as spec
from build_c1_pointer_sync import sha256, write_json
from validate_c1_pointer_sync import schema_check


def main() -> None:
    acceptance = json.loads(spec.ACCEPTANCE.read_text(encoding="utf-8"))
    schema = schema_check(spec.ACCEPTANCE, spec.RUNTIME_SCHEMA)
    locks = []
    for item in acceptance["locked_files"]:
        path = Path(item["path"])
        actual = sha256(path) if path.is_file() else None
        locks.append({"role": item["role"], "path": item["path"], "expected_sha256": item["sha256"], "actual_sha256": actual, "match": actual == item["sha256"], "runtime_deployed": item["runtime_deployed"]})
    sync_validation = json.loads(spec.SYNC_VALIDATION.read_text(encoding="utf-8"))
    sidecar_hash = spec.ACCEPTANCE_SIDECAR.read_text(encoding="ascii").split()[0]
    checks = {
        "strict_runtime_acceptance_schema": schema["valid"],
        "pointer_identity_revision": acceptance["stable_asset_id"] == spec.STABLE_ASSET_ID and acceptance["package_revision"] == spec.POINTER_REVISION,
        "all_locked_files_match": all(item["match"] for item in locks),
        "all_locks_not_runtime_deployed": all(not item["runtime_deployed"] for item in locks),
        "canonical_authority_locked": any(item["role"] == "canonical-production-material-authority" and item["actual_sha256"] == spec.CANONICAL_AUTHORITY_SHA256 for item in locks),
        "old_authority_locked_as_history": any(item["role"] == "historical-invalid-authority-preserved" and item["actual_sha256"] == spec.OLD_AUTHORITY_SHA256 for item in locks),
        "correction_approval_and_validation_locked": any(item["role"] == "syntax-correction-approval" and item["actual_sha256"] == spec.CORRECTION_APPROVAL_SHA256 for item in locks) and any(item["role"] == "yaml-1.2-correction-validation" and item["actual_sha256"] == spec.CORRECTION_VALIDATION_SHA256 for item in locks),
        "predecessor_acceptance_preserved": sha256(spec.PREDECESSOR_ACCEPTANCE) == spec.PREDECESSOR_ACCEPTANCE_SHA256,
        "pointer_validation_pass_no_payload_rebuild": sync_validation["result"] == "PASS" and not sync_validation["payload_rebuilt"],
        "payload_manifest_key_url_hash_unchanged": sha256(spec.PAYLOAD_MANIFEST) == spec.PAYLOAD_MANIFEST_SHA256 and sync_validation["checks"]["keys_and_urls_are_byte_semantically_unchanged"],
        "sidecar_matches": sidecar_hash == sha256(spec.ACCEPTANCE),
    }
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-canonical-authority-pointer-sync-acceptance-validation",
        "result": "PASS" if all(checks.values()) else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks), "locked_files": len(locks)},
        "checks": checks,
        "schema_validation": schema,
        "locks": locks,
        "acceptance_sha256": sha256(spec.ACCEPTANCE),
        "payload_revision": spec.PAYLOAD_REVISION,
        "pointer_revision": spec.POINTER_REVISION,
        "payload_rebuilt": False,
        "runtime_deployed": False,
    }
    write_json(spec.ACCEPTANCE_VALIDATION, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "acceptance_sha256": report["acceptance_sha256"], "report": str(spec.ACCEPTANCE_VALIDATION)}, indent=2))
    if report["result"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
