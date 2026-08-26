"""Validate the detached acceptance and every locked byte."""

from __future__ import annotations

import json
from pathlib import Path

import c2_runtime_package_spec as spec
from package_c2_runtime import sha256, write_json
from validate_c2_runtime import strict_schema_check


REPORT = spec.HERE / "validation" / f"coffee-machine_{spec.PACKAGE_REVISION}.acceptance-validation.json"


def main() -> None:
    acceptance = json.loads(spec.ACCEPTANCE_PATH.read_text(encoding="utf-8"))
    locked = acceptance["locked_files"]
    mismatches = [
        entry["path"]
        for entry in locked
        if not Path(entry["path"]).is_file() or sha256(Path(entry["path"])) != entry["sha256"]
    ]
    schema = strict_schema_check(spec.ACCEPTANCE_PATH)
    locked_paths = {str(Path(entry["path"]).resolve()) for entry in locked}
    package_paths = {str(path.resolve()) for path in spec.PACKAGE_DIR.rglob("*") if path.is_file()}
    checks = {
        "strict_acceptance_schema": schema["valid"],
        "identity_and_revision": acceptance["stable_asset_id"] == spec.STABLE_ASSET_ID and acceptance["package_revision"] == spec.PACKAGE_REVISION and acceptance["candidate_key"] == spec.CANDIDATE_KEY,
        "authority_is_runtime_package_promotion_authority": acceptance["authority"] == "runtime-package-promotion-authority",
        "all_locked_hashes_match": not mismatches,
        "acceptance_is_detached_and_non_circular": str(spec.ACCEPTANCE_PATH.resolve()) not in locked_paths,
        "all_package_files_locked": package_paths.issubset(locked_paths),
        "contract_schema_visual_and_material_authorities_locked": all(str(path.resolve()) in locked_paths for path in (spec.CONTRACT, spec.SCHEMA, spec.VISUAL_APPROVAL, spec.R2_APPROVAL, spec.PRODUCTION_MATERIAL_AUTHORITY, spec.CANONICAL_R2_DATA)),
        "superseded_acceptance_history_locked_unchanged": str(spec.SUPERSEDED_ACCEPTANCE.resolve()) in locked_paths and sha256(spec.SUPERSEDED_ACCEPTANCE) == spec.SUPERSEDED_ACCEPTANCE_SHA256,
        "approved_one_x_and_generated_two_x_locked": all(
            str((spec.PACKAGE_DIR / f"{spec.stem(orientation)}_{resolution}.png").resolve()) in locked_paths
            for orientation in spec.ORIENTATIONS for resolution in spec.RESOLUTIONS
        ),
        "nothing_claimed_runtime_deployed": all(not entry["runtime_deployed"] for entry in locked),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "c2-coffee-machine-runtime-package-acceptance-validation",
        "result": "PASS" if passed else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "acceptance": {"path": str(spec.ACCEPTANCE_PATH), "sha256": sha256(spec.ACCEPTANCE_PATH)},
        "strict_schema": schema,
        "locked_files": len(locked),
        "checks": checks,
        "hash_mismatches": mismatches,
    }
    write_json(REPORT, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "report": str(REPORT)}, indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
