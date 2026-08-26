"""Validate pointer-only correction and immutable C1 payload locks."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

import c1_pointer_sync_spec as spec
from build_c1_pointer_sync import sha256, write_json


def schema_check(path: Path, schema: Path) -> dict[str, Any]:
    pwsh = shutil.which("pwsh") or r"C:\Program Files\PowerShell\7\pwsh.exe"
    json_path = str(path).replace("'", "''")
    schema_path = str(schema).replace("'", "''")
    command = f"$json=Get-Content -Raw -LiteralPath '{json_path}'; $ok=$json|Test-Json -SchemaFile '{schema_path}' -ErrorAction Stop; if(-not $ok){{exit 1}}"
    result = subprocess.run([pwsh, "-NoProfile", "-Command", command], capture_output=True, text=True, check=False)
    return {"path": str(path), "schema": str(schema), "valid": result.returncode == 0, "stderr": result.stderr.strip()}


def main() -> None:
    sync_manifest = json.loads(spec.SYNC_MANIFEST.read_text(encoding="utf-8"))
    provenance = json.loads(spec.SYNC_PROVENANCE.read_text(encoding="utf-8"))
    correction = json.loads(spec.CORRECTION_VALIDATION.read_text(encoding="utf-8"))
    payload_manifest = json.loads(spec.PAYLOAD_MANIFEST.read_text(encoding="utf-8"))
    payload_validation = json.loads(spec.PAYLOAD_VALIDATION.read_text(encoding="utf-8"))
    schema = schema_check(spec.SYNC_MANIFEST, spec.SYNC_SCHEMA)

    keys = [representation["texture_key"] for orientation in payload_manifest["orientations"] for representation in orientation["representations"]]
    urls = [representation["public_url"] for orientation in payload_manifest["orientations"] for representation in orientation["representations"]]
    expected_keys = [spec.texture_key(o, r) for o in ("o000", "o090") for r in ("1x", "2x")]
    expected_urls = [spec.public_url(o, r) for o in ("o000", "o090") for r in ("1x", "2x")]
    payload_lock_reports = []
    for item in sync_manifest["payload_locks"]:
        path = Path(item["path"])
        actual = sha256(path) if path.is_file() else None
        payload_lock_reports.append({"path": item["path"], "expected_sha256": item["sha256"], "actual_sha256": actual, "match": actual == item["sha256"]})

    before = {"manifest": sha256(spec.SYNC_MANIFEST), "provenance": sha256(spec.SYNC_PROVENANCE)}
    rebuild = subprocess.run([sys.executable, str(spec.HERE / "build_c1_pointer_sync.py")], cwd=spec.HERE, capture_output=True, text=True, check=False)
    after = {"manifest": sha256(spec.SYNC_MANIFEST), "provenance": sha256(spec.SYNC_PROVENANCE)}
    canonical_text = spec.CANONICAL_AUTHORITY.read_text(encoding="utf-8")
    checks = {
        "strict_pointer_sync_schema": schema["valid"],
        "old_invalid_authority_preserved_historical": sha256(spec.OLD_AUTHORITY) == spec.OLD_AUTHORITY_SHA256 and correction["original"]["disposition"] == "preserved-invalid-YAML-history" and correction["checks"][1]["measured"]["class"] == "ScannerError",
        "canonical_authority_hash_and_revision_exact": sha256(spec.CANONICAL_AUTHORITY) == spec.CANONICAL_AUTHORITY_SHA256 and "authority_revision: r02c01" in canonical_text,
        "correction_approval_hash_exact": sha256(spec.CORRECTION_APPROVAL) == spec.CORRECTION_APPROVAL_SHA256,
        "yaml_1_2_validation_hash_and_18_of_18_pass": sha256(spec.CORRECTION_VALIDATION) == spec.CORRECTION_VALIDATION_SHA256 and correction["status"] == "PASS" and correction["passed"] == 18 and correction["failed"] == 0,
        "correction_chain_links_old_to_canonical": correction["original"]["sha256"] == spec.OLD_AUTHORITY_SHA256 and correction["corrected"]["sha256"] == spec.CANONICAL_AUTHORITY_SHA256 and correction["approval"]["sha256"] == spec.CORRECTION_APPROVAL_SHA256,
        "predecessor_acceptance_preserved": sha256(spec.PREDECESSOR_ACCEPTANCE) == spec.PREDECESSOR_ACCEPTANCE_SHA256,
        "payload_manifest_handoff_provenance_validation_hashes_unchanged": sha256(spec.PAYLOAD_MANIFEST) == spec.PAYLOAD_MANIFEST_SHA256 and sha256(spec.PAYLOAD_HANDOFF_INDEX) == spec.PAYLOAD_HANDOFF_INDEX_SHA256 and sha256(spec.PAYLOAD_PROVENANCE) == spec.PAYLOAD_PROVENANCE_SHA256 and sha256(spec.PAYLOAD_VALIDATION) == spec.PAYLOAD_VALIDATION_SHA256,
        "all_payload_file_locks_match": all(item["match"] for item in payload_lock_reports),
        "payload_pixel_xor_remains_zero": payload_validation["result"] == "PASS" and payload_validation["pixel_xor_nonzero_channels"] == 0,
        "keys_and_urls_are_byte_semantically_unchanged": keys == expected_keys and urls == expected_urls and sync_manifest["runtime_contract_snapshot"]["keys"] == expected_keys and sync_manifest["runtime_contract_snapshot"]["urls"] == expected_urls,
        "pointer_only_no_payload_rebuild": not sync_manifest["payload_rebuild_required"] and not provenance["payload_rebuilt"] and sync_manifest["payload_revision"] == spec.PAYLOAD_REVISION,
        "provenance_non_circular": provenance["sync_manifest"]["sha256"] == sha256(spec.SYNC_MANIFEST) and str(spec.ACCEPTANCE) not in json.dumps(provenance),
        "deterministic_pointer_rebuild": rebuild.returncode == 0 and before == after,
    }
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-canonical-authority-pointer-sync-validation",
        "result": "PASS" if all(checks.values()) else "FAIL",
        "summary": {"passed": sum(checks.values()), "total": len(checks), "payload_files_locked": len(payload_lock_reports)},
        "checks": checks,
        "schema_validation": schema,
        "payload_lock_reports": payload_lock_reports,
        "runtime_contract_snapshot": {"keys": keys, "urls": urls, "manifest_sha256": sha256(spec.PAYLOAD_MANIFEST)},
        "deterministic_rebuild": {"returncode": rebuild.returncode, "before": before, "after": after, "stdout": rebuild.stdout.strip(), "stderr": rebuild.stderr.strip()},
        "payload_rebuilt": False,
        "runtime_deployed": False,
    }
    write_json(spec.SYNC_VALIDATION, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "payload_rebuilt": False, "report": str(spec.SYNC_VALIDATION)}, indent=2))
    if report["result"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
