"""Validate every lock in the detached C1 c1-r02p02 acceptance."""

from __future__ import annotations

import json
from pathlib import Path

import c1_authority_sync_spec as spec
from build_c1_authority_sync import sha256, write_json
from validate_c1_authority_sync import strict_schema_check


def main() -> None:
    acceptance = json.loads(spec.ACCEPTANCE.read_text(encoding="utf-8"))
    schema = strict_schema_check(spec.ACCEPTANCE)
    locks = []
    for item in acceptance["locked_files"]:
        path = Path(item["path"])
        actual = sha256(path) if path.is_file() else None
        locks.append({
            "role": item["role"], "path": item["path"],
            "expected_sha256": item["sha256"], "actual_sha256": actual,
            "match": actual == item["sha256"], "runtime_deployed": item["runtime_deployed"],
        })
    package_validation = json.loads((spec.VALIDATION_DIR / "package-validation.json").read_text(encoding="utf-8"))
    sidecar_hash = spec.ACCEPTANCE_SIDECAR.read_text(encoding="ascii").split()[0]
    runtime_target = Path(r"C:\Users\yikol\.codex\worktrees\0dee\LLM_Corpora\public\assets\runtime\furniture\sofa") / spec.PACKAGE_REVISION
    checks = {
        "strict_acceptance_schema": schema["valid"],
        "identity_revision_candidate": acceptance["stable_asset_id"] == spec.STABLE_ASSET_ID and acceptance["package_revision"] == spec.PACKAGE_REVISION and acceptance["candidate_key"] == spec.CANDIDATE_KEY,
        "all_locked_files_match": all(lock["match"] for lock in locks),
        "all_locks_are_not_runtime_deployed": all(not lock["runtime_deployed"] for lock in locks),
        "sidecar_matches_acceptance": sidecar_hash == sha256(spec.ACCEPTANCE),
        "production_authority_is_locked": any(lock["role"] == "production-material-authority" and lock["actual_sha256"] == spec.MATERIAL_AUTHORITY_SHA256 for lock in locks),
        "predecessor_acceptance_history_is_locked": any(lock["role"] == "superseded-acceptance-preserved-history" and lock["actual_sha256"] == spec.PREDECESSOR_ACCEPTANCE_SHA256 for lock in locks),
        "package_validation_pass_and_pixel_xor_zero": package_validation["result"] == "PASS" and package_validation["pixel_xor_nonzero_channels"] == 0,
        "runtime_catalog_src_not_deployed": not runtime_target.exists(),
    }
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-authority-sync-detached-acceptance-validation",
        "result": "PASS" if all(checks.values()) else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks), "locked_files": len(locks)},
        "checks": checks,
        "schema_validation": schema,
        "locks": locks,
        "acceptance_sha256": sha256(spec.ACCEPTANCE),
        "predecessor_acceptance_sha256": sha256(spec.PREDECESSOR_ACCEPTANCE),
        "runtime_deployed": False,
        "catalog_or_src_modified": False,
    }
    write_json(spec.ACCEPTANCE_VALIDATION, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "acceptance_sha256": report["acceptance_sha256"], "report": str(spec.ACCEPTANCE_VALIDATION)}, indent=2))
    if report["result"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
