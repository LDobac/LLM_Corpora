"""Strictly validate the C2 pointer-only r02c01 sync chain."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import c2_authority_sync_spec as spec
from make_c2_authority_sync import sha256, write_json


def schema_check(path: Path, schema: Path) -> bool:
    pwsh = shutil.which("pwsh") or r"C:\Program Files\PowerShell\7\pwsh.exe"
    json_path = str(path).replace("'", "''")
    schema_path = str(schema).replace("'", "''")
    command = f"$json=Get-Content -Raw -LiteralPath '{json_path}'; $ok=$json | Test-Json -SchemaFile '{schema_path}' -ErrorAction Stop; if(-not $ok){{exit 1}}"
    return subprocess.run([pwsh, "-NoProfile", "-Command", command], capture_output=True, text=True, check=False).returncode == 0


def main() -> None:
    sync = json.loads(spec.SYNC_MANIFEST.read_text(encoding="utf-8"))
    runtime_manifest_path = spec.PACKAGE_DIR / "manifest.json"
    runtime_manifest = json.loads(runtime_manifest_path.read_text(encoding="utf-8"))
    package_records = {entry["relative_path"]: entry["sha256"] for entry in sync["payload_pointer"]["package_files"]}
    current_package_hashes = {relative: sha256(spec.PACKAGE_DIR / relative) for relative in spec.PAYLOAD_HASHES}
    actual_key_urls = {
        (orientation["orientation"], representation["resolution"]): (representation["texture_key"], representation["public_url"])
        for orientation in runtime_manifest["orientations"]
        for representation in orientation["representations"]
    }
    expected_key_urls = {
        (orientation, resolution): (spec.texture_key(orientation, resolution), spec.public_url(orientation, resolution))
        for orientation in spec.ORIENTATIONS for resolution in spec.RESOLUTIONS
    }
    validation_record = json.loads(spec.YAML_VALIDATION.read_text(encoding="utf-8"))
    sync_text = spec.SYNC_MANIFEST.read_text(encoding="utf-8")
    provenance_text = spec.SYNC_PROVENANCE.read_text(encoding="utf-8")
    checks = {
        "strict_sync_schema": schema_check(spec.SYNC_MANIFEST, spec.SYNC_SCHEMA),
        "strict_runtime_manifest_schema": schema_check(runtime_manifest_path, spec.RUNTIME_SCHEMA),
        "strict_runtime_metadata_schemas": all(schema_check(spec.PACKAGE_DIR / f"{spec.stem(o)}.metadata.json", spec.RUNTIME_SCHEMA) for o in spec.ORIENTATIONS),
        "historical_invalid_authority_hash_preserved": sha256(spec.HISTORICAL_AUTHORITY) == spec.HISTORICAL_AUTHORITY_SHA256,
        "canonical_authority_hash": sha256(spec.CANONICAL_AUTHORITY) == spec.CANONICAL_AUTHORITY_SHA256,
        "correction_approval_hash": sha256(spec.CORRECTION_APPROVAL) == spec.CORRECTION_APPROVAL_SHA256,
        "yaml_1_2_validation_hash_and_pass_18_of_18": sha256(spec.YAML_VALIDATION) == spec.YAML_VALIDATION_SHA256 and validation_record["status"] == "PASS" and validation_record["passed"] == 18 and validation_record["failed"] == 0,
        "canonical_data_unchanged": sha256(spec.CANONICAL_DATA) == spec.CANONICAL_DATA_SHA256,
        "predecessor_acceptance_unchanged": sha256(spec.PREDECESSOR_ACCEPTANCE) == spec.PREDECESSOR_ACCEPTANCE_SHA256,
        "all_payload_hashes_exact": current_package_hashes == spec.PAYLOAD_HASHES and package_records == spec.PAYLOAD_HASHES,
        "runtime_key_url_contract_exact": actual_key_urls == expected_key_urls and sync["payload_pointer"]["manifest_public_url"] == spec.MANIFEST_PUBLIC_URL,
        "payload_geometry_origin_depth_hit_shadow_locked_by_metadata_hashes": all(f"{spec.stem(o)}.metadata.json" in package_records for o in spec.ORIENTATIONS),
        "payload_pngs_locked_and_not_rebuilt": all(f"{spec.stem(o)}_{r}.png" in package_records for o in spec.ORIENTATIONS for r in ("1x", "2x", "master-4x")) and not any(spec.SYNC_DIR.rglob("*.png")),
        "sync_does_not_reference_successor_acceptance": str(spec.SUCCESSOR_ACCEPTANCE) not in sync_text and str(spec.SUCCESSOR_ACCEPTANCE) not in provenance_text,
        "no_catalog_runtime_src_mutation_claim": sync["invariants"]["catalog_runtime_src_modified"] is False,
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "c2-authority-pointer-sync-validation",
        "result": "PASS" if passed else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "checks": checks,
        "sync_manifest": {"path": str(spec.SYNC_MANIFEST), "sha256": sha256(spec.SYNC_MANIFEST)},
        "sync_provenance": {"path": str(spec.SYNC_PROVENANCE), "sha256": sha256(spec.SYNC_PROVENANCE)},
        "payload_rebuilt": False,
    }
    write_json(spec.SYNC_VALIDATION, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "report": str(spec.SYNC_VALIDATION)}, indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
