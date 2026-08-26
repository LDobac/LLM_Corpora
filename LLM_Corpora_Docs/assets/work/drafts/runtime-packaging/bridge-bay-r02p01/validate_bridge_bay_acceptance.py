"""Validate the detached Bridge Bay acceptance and every locked byte."""

from __future__ import annotations

import json
from pathlib import Path

from make_bridge_bay_acceptance import (
    AUTHORITY,
    OUTPUT,
    RUNTIME_PACKAGE,
    SCHEMA,
    VISUAL_APPROVAL,
    iter_locked_paths,
    sha256,
)


HERE = Path(__file__).resolve().parent
REPORT = HERE / "bridge-bay-r02p01.acceptance-validation.json"


def main() -> None:
    acceptance = json.loads(OUTPUT.read_text(encoding="utf-8"))
    locked = acceptance["locked_files"]
    locked_by_path = {str(Path(entry["path"]).resolve()): entry for entry in locked}
    expected_paths = {str(path.resolve()) for path in iter_locked_paths()}
    actual_paths = set(locked_by_path)
    hash_mismatches = [
        path
        for path, entry in locked_by_path.items()
        if not Path(path).is_file() or sha256(Path(path)) != entry["sha256"]
    ]
    checks = {
        "identity_and_revision": acceptance["stable_asset_id"] == "furniture/research-seat"
        and acceptance["package_revision"] == "bridge-bay-r02p01"
        and acceptance["candidate_key"] == "furniture/research-seat.bridge-bay-r02p01",
        "authority_is_runtime_package_promotion_authority": acceptance["authority"] == "runtime-package-promotion-authority",
        "locked_path_set_exact": actual_paths == expected_paths,
        "all_locked_hashes_match": not hash_mismatches,
        "acceptance_is_detached": str(OUTPUT.resolve()) not in actual_paths,
        "authority_record_locked": str(AUTHORITY.resolve()) in actual_paths,
        "visual_approval_locked": str(VISUAL_APPROVAL.resolve()) in actual_paths,
        "contract_schema_locked": str(SCHEMA.resolve()) in actual_paths,
        "all_runtime_package_files_locked": all(
            str(path.resolve()) in actual_paths for path in RUNTIME_PACKAGE.rglob("*") if path.is_file()
        ),
        "not_claimed_deployed_before_runtime_handoff": all(not entry["runtime_deployed"] for entry in locked),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-acceptance-validation",
        "result": "PASS" if passed else "FAIL",
        "acceptance": {"path": str(OUTPUT), "sha256": sha256(OUTPUT)},
        "locked_files": len(locked),
        "checks": checks,
        "hash_mismatches": hash_mismatches,
    }
    REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if not passed:
        raise SystemExit("Bridge Bay acceptance validation failed")


if __name__ == "__main__":
    main()
