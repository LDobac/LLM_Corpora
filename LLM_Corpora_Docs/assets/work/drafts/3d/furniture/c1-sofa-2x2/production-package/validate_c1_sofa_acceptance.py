"""Validate strict schema and every detached C1 acceptance hash lock."""

from __future__ import annotations

import json
from pathlib import Path

import c1_sofa_runtime_spec as spec
from package_c1_sofa_runtime import sha256, write_json
from validate_c1_sofa_runtime import strict_schema_check


REPORT = spec.ACCEPTANCE_DIR / f"sofa_{spec.PACKAGE_REVISION}.acceptance-validation.json"
HASH_SIDECAR = spec.ACCEPTANCE_DIR / f"sofa_{spec.PACKAGE_REVISION}.runtime-package-acceptance.sha256"


def main() -> None:
    acceptance = json.loads(spec.ACCEPTANCE_PATH.read_text(encoding="utf-8"))
    schema_report = strict_schema_check(spec.ACCEPTANCE_PATH)
    lock_reports = []
    for record in acceptance["locked_files"]:
        path = Path(record["path"])
        actual = sha256(path) if path.is_file() else None
        lock_reports.append({
            "role": record["role"],
            "path": record["path"],
            "expected_sha256": record["sha256"],
            "actual_sha256": actual,
            "match": actual == record["sha256"],
            "runtime_deployed": record["runtime_deployed"],
        })
    sidecar_hash = HASH_SIDECAR.read_text(encoding="ascii").split()[0]
    checks = {
        "strict_schema": schema_report["valid"],
        "identity_and_revision": acceptance["stable_asset_id"] == spec.STABLE_ASSET_ID and acceptance["package_revision"] == spec.PACKAGE_REVISION,
        "all_locked_files_exist_and_match": all(record["match"] for record in lock_reports),
        "all_locks_are_staging_not_runtime_deployed": all(not record["runtime_deployed"] for record in lock_reports),
        "acceptance_sidecar_matches": sidecar_hash == sha256(spec.ACCEPTANCE_PATH),
        "package_validation_passed": json.loads((spec.PACKAGE_VALIDATION_DIR / "package-validation.json").read_text(encoding="utf-8"))["result"] == "PASS",
        "runtime_and_catalog_promotion_excluded": not (spec.GAME_CONTENT_SOURCE.parents[3] / "public/assets/runtime/furniture/sofa" / spec.PACKAGE_REVISION).exists(),
    }
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-detached-acceptance-validation",
        "result": "PASS" if all(checks.values()) else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks), "locked_files": len(lock_reports)},
        "checks": checks,
        "schema_validation": schema_report,
        "lock_reports": lock_reports,
        "acceptance_sha256": sha256(spec.ACCEPTANCE_PATH),
        "runtime_deployed": False,
        "catalog_modified": False,
    }
    write_json(REPORT, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "report": str(REPORT)}, indent=2))
    if report["result"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
