"""Validate the pointer-only successor acceptance and its non-circular lock DAG."""

from __future__ import annotations

import json
from pathlib import Path

import c2_authority_sync_spec as spec
from make_c2_authority_sync import sha256, write_json
from validate_c2_authority_sync import schema_check


REPORT = spec.HERE / "validation" / "coffee-machine_c2-b-r01p02-authority-r02c01-s01.acceptance-validation.json"


def main() -> None:
    acceptance = json.loads(spec.SUCCESSOR_ACCEPTANCE.read_text(encoding="utf-8"))
    locked = acceptance["locked_files"]
    locked_paths = {str(Path(entry["path"]).resolve()) for entry in locked}
    mismatches = [entry["path"] for entry in locked if not Path(entry["path"]).is_file() or sha256(Path(entry["path"])) != entry["sha256"]]
    payload_paths = {str((spec.PACKAGE_DIR / relative).resolve()) for relative in spec.PAYLOAD_HASHES}
    checks = {
        "strict_runtime_acceptance_schema": schema_check(spec.SUCCESSOR_ACCEPTANCE, spec.RUNTIME_SCHEMA),
        "same_runtime_identity_revision_and_candidate_key": acceptance["stable_asset_id"] == spec.STABLE_ASSET_ID and acceptance["package_revision"] == spec.PACKAGE_REVISION and acceptance["candidate_key"] == spec.CANDIDATE_KEY,
        "all_locked_hashes_match": not mismatches,
        "successor_acceptance_is_detached": str(spec.SUCCESSOR_ACCEPTANCE.resolve()) not in locked_paths,
        "predecessor_acceptance_locked_and_unchanged": str(spec.PREDECESSOR_ACCEPTANCE.resolve()) in locked_paths and sha256(spec.PREDECESSOR_ACCEPTANCE) == spec.PREDECESSOR_ACCEPTANCE_SHA256,
        "canonical_correction_chain_locked": all(str(path.resolve()) in locked_paths for path in (spec.HISTORICAL_AUTHORITY, spec.CANONICAL_AUTHORITY, spec.CORRECTION_APPROVAL, spec.YAML_VALIDATION, spec.CANONICAL_DATA)),
        "pointer_manifest_provenance_validation_locked": all(str(path.resolve()) in locked_paths for path in (spec.SYNC_SCHEMA, spec.SYNC_MANIFEST, spec.SYNC_PROVENANCE, spec.SYNC_VALIDATION)),
        "all_payload_files_locked_without_copy": payload_paths.issubset(locked_paths) and not any(spec.SYNC_DIR.rglob("*.png")),
        "no_runtime_deployment_claim": all(not entry["runtime_deployed"] for entry in locked),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "c2-authority-pointer-sync-successor-acceptance-validation",
        "result": "PASS" if passed else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "acceptance": {"path": str(spec.SUCCESSOR_ACCEPTANCE), "sha256": sha256(spec.SUCCESSOR_ACCEPTANCE)},
        "checks": checks,
        "locked_files": len(locked),
        "hash_mismatches": mismatches,
        "payload_rebuilt": False,
    }
    write_json(REPORT, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "report": str(REPORT)}, indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
