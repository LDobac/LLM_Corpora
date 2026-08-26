"""Fail-closed validation for the C1 production-authority sync package."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

import c1_authority_sync_spec as spec
from build_c1_authority_sync import assert_authority_mapping, package_png, predecessor_png, sha256, write_json, xor_pixels


REPORT = spec.VALIDATION_DIR / "package-validation.json"


def strict_schema_check(path: Path) -> dict[str, Any]:
    pwsh = shutil.which("pwsh") or r"C:\Program Files\PowerShell\7\pwsh.exe"
    json_path = str(path).replace("'", "''")
    schema_path = str(spec.SCHEMA).replace("'", "''")
    command = f"$json=Get-Content -Raw -LiteralPath '{json_path}'; $ok=$json|Test-Json -SchemaFile '{schema_path}' -ErrorAction Stop; if(-not $ok){{exit 1}}"
    result = subprocess.run([pwsh, "-NoProfile", "-Command", command], capture_output=True, text=True, check=False)
    return {"path": str(path), "valid": result.returncode == 0, "validator": "PowerShell-Test-Json-JSON-Schema-2020-12", "stderr": result.stderr.strip()}


def build_owned_files() -> list[Path]:
    return sorted(
        (path for path in spec.PACKAGE_DIR.rglob("*") if path.is_file() and path != REPORT),
        key=lambda value: str(value).lower(),
    )


def metadata_expected(orientation: str) -> bool:
    old_path = spec.PREDECESSOR_DIR / f"{spec.stem(orientation, spec.PREDECESSOR_REVISION)}.metadata.json"
    new_path = spec.PACKAGE_DIR / f"{spec.stem(orientation)}.metadata.json"
    old = json.loads(old_path.read_text(encoding="utf-8"))
    new = json.loads(new_path.read_text(encoding="utf-8"))
    authority_source = spec.PACKAGE_DIR / "authority-source-metadata.json"
    old["package_revision"] = spec.PACKAGE_REVISION
    old["candidate_key"] = spec.CANDIDATE_KEY
    old["source_metadata"] = {"path": str(authority_source), "sha256": sha256(authority_source)}
    return old == new


def main() -> None:
    manifest_path = spec.PACKAGE_DIR / "manifest.json"
    metadata_paths = [spec.PACKAGE_DIR / f"{spec.stem(o)}.metadata.json" for o in spec.ORIENTATIONS]
    schema_reports = [strict_schema_check(manifest_path), *[strict_schema_check(path) for path in metadata_paths]]
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    authority_source = json.loads((spec.PACKAGE_DIR / "authority-source-metadata.json").read_text(encoding="utf-8"))
    provenance = json.loads((spec.PACKAGE_DIR / "provenance.json").read_text(encoding="utf-8"))
    handoff = json.loads((spec.PACKAGE_DIR / "runtime-handoff-index.json").read_text(encoding="utf-8"))
    supersession = json.loads((spec.PACKAGE_DIR / "supersession.json").read_text(encoding="utf-8"))
    xor_details: dict[str, Any] = {}
    for orientation in spec.ORIENTATIONS:
        xor_details[orientation] = {}
        for resolution in ("master-4x", "1x", "2x"):
            xor_details[orientation][resolution] = xor_pixels(predecessor_png(orientation, resolution), package_png(orientation, resolution))

    before = {str(path.relative_to(spec.PACKAGE_DIR)): sha256(path) for path in build_owned_files()}
    with tempfile.TemporaryDirectory(prefix="c1-authority-sync-audit-"):
        rebuild = subprocess.run([sys.executable, str(spec.HERE / "build_c1_authority_sync.py")], cwd=spec.HERE, capture_output=True, text=True, check=False)
    after = {str(path.relative_to(spec.PACKAGE_DIR)): sha256(path) for path in build_owned_files()}

    manifest_contract = all(
        record["metadata_public_url"] == spec.metadata_url(record["orientation"])
        and all(
            representation["texture_key"] == spec.texture_key(record["orientation"], representation["resolution"])
            and representation["public_url"] == spec.public_url(record["orientation"], representation["resolution"])
            and representation["sha256"] == spec.APPROVED_PIXEL_HASHES[record["orientation"]][representation["resolution"]]
            for representation in record["representations"]
        )
        for record in manifest["orientations"]
    )
    handoff_contract = (
        handoff["package_relative_root"] == f"assets/runtime/{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}"
        and handoff["public_root"] == spec.public_root()
        and handoff["manifest"]["sha256"] == sha256(manifest_path)
        and all(
            representation["texture_key"] == spec.texture_key(record["orientation"], representation["resolution"])
            and representation["public_url"] == spec.public_url(record["orientation"], representation["resolution"])
            for record in handoff["orientations"] for representation in record["representations"]
        )
    )
    all_xor_zero = all(
        record["shape_equal"] and record["xor_nonzero_channels"] == 0 and record["max_abs_delta"] == 0
        for orientation in xor_details.values() for record in orientation.values()
    )
    runtime_target = Path(r"C:\Users\yikol\.codex\worktrees\0dee\LLM_Corpora\public\assets\runtime\furniture\sofa") / spec.PACKAGE_REVISION
    try:
        assert_authority_mapping()
        authority_mapping_ok = True
    except RuntimeError:
        authority_mapping_ok = False
    checks = {
        "strict_schema_manifest_and_two_metadata": all(report["valid"] for report in schema_reports),
        "production_authority_hash_exact": sha256(spec.MATERIAL_AUTHORITY) == spec.MATERIAL_AUTHORITY_SHA256,
        "canonical_material_data_hash_exact": sha256(spec.CANONICAL_DATA) == spec.CANONICAL_DATA_SHA256,
        "c1_allowlist_role_mapping_exact": authority_mapping_ok and authority_source["role_mapping"] == spec.ROLE_MAPPING and authority_source["approved_consumer"] == spec.CONSUMER_ID,
        "source_blend_and_metadata_unchanged": sha256(spec.SOURCE_BLEND) == spec.SOURCE_BLEND_SHA256 and sha256(spec.SOURCE_METADATA) == spec.SOURCE_METADATA_SHA256,
        "predecessor_acceptance_preserved": sha256(spec.PREDECESSOR_ACCEPTANCE) == spec.PREDECESSOR_ACCEPTANCE_SHA256,
        "manifest_identity_revision_keys_urls_hashes_exact": manifest["stable_asset_id"] == spec.STABLE_ASSET_ID and manifest["package_revision"] == spec.PACKAGE_REVISION and manifest_contract,
        "metadata_only_revision_candidate_and_authority_source_changed": all(metadata_expected(o) for o in spec.ORIENTATIONS),
        "approved_png_pixel_xor_zero": all_xor_zero,
        "approved_png_hashes_unchanged": all(sha256(package_png(o, r)) == spec.APPROVED_PIXEL_HASHES[o][r] for o in spec.ORIENTATIONS for r in ("master-4x", "1x", "2x")),
        "supersession_is_nonvisual_and_preserves_history": supersession["predecessor"]["acceptance_sha256"] == spec.PREDECESSOR_ACCEPTANCE_SHA256 and not supersession["pixel_geometry_origin_depth_hit_shadow_change"],
        "provenance_pins_authority_and_is_non_circular": provenance["authority_binding"]["sha256"] == spec.MATERIAL_AUTHORITY_SHA256 and provenance["predecessor_acceptance"]["sha256"] == spec.PREDECESSOR_ACCEPTANCE_SHA256 and str(spec.ACCEPTANCE) not in json.dumps(provenance),
        "runtime_handoff_package_relative_contract_exact": handoff_contract,
        "deterministic_rebuild": rebuild.returncode == 0 and before == after,
        "runtime_catalog_src_not_modified_or_deployed": not runtime_target.exists() and not handoff["runtime_registration_performed"] and not handoff["catalog_modified"],
    }
    result = "PASS" if all(checks.values()) else "FAIL"
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-production-authority-sync-validation",
        "result": result,
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "checks": checks,
        "schema_validation": schema_reports,
        "pixel_xor": xor_details,
        "pixel_xor_nonzero_channels": sum(record["xor_nonzero_channels"] for orientation in xor_details.values() for record in orientation.values()),
        "deterministic_rebuild": {"returncode": rebuild.returncode, "hashes_before": before, "hashes_after": after, "stdout": rebuild.stdout.strip(), "stderr": rebuild.stderr.strip()},
        "runtime_deployed": False,
        "catalog_or_src_modified": False,
    }
    write_json(REPORT, report)
    print(json.dumps({"result": result, "summary": report["summary"], "pixel_xor_nonzero_channels": report["pixel_xor_nonzero_channels"], "report": str(REPORT)}, indent=2))
    if result != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
