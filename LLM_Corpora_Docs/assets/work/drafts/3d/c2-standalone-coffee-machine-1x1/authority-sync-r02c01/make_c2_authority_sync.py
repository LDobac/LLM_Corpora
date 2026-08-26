"""Create the pointer-only r02c01 authority sync without rebuilding C2 payload."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

import c2_authority_sync_spec as spec


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def pointer(path: Path, expected_hash: str, disposition: str) -> dict[str, str]:
    actual = sha256(path)
    if actual != expected_hash:
        raise RuntimeError(f"hash mismatch: {path}: {actual} != {expected_hash}")
    return {"path": str(path), "sha256": actual, "disposition": disposition}


def main() -> None:
    package_files = []
    for relative_path, expected_hash in sorted(spec.PAYLOAD_HASHES.items()):
        path = spec.PACKAGE_DIR / relative_path
        actual = sha256(path)
        if actual != expected_hash:
            raise RuntimeError(f"payload changed: {relative_path}: {actual} != {expected_hash}")
        package_files.append({"relative_path": relative_path, "sha256": actual})

    manifest = {
        "schema_version": 1,
        "record_type": "c2-runtime-package-authority-pointer-sync",
        "status": "accepted",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "sync_revision": spec.SYNC_REVISION,
        "payload_pointer": {
            "package_path": str(spec.PACKAGE_DIR),
            "package_relative_root": f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}",
            "manifest_public_url": spec.MANIFEST_PUBLIC_URL,
            "predecessor_acceptance": pointer(
                spec.PREDECESSOR_ACCEPTANCE,
                spec.PREDECESSOR_ACCEPTANCE_SHA256,
                "preserved-authority-sync-predecessor-do-not-edit",
            ),
            "package_files": package_files,
            "key_url_entries": [
                {
                    "orientation": orientation,
                    "resolution": resolution,
                    "texture_key": spec.texture_key(orientation, resolution),
                    "public_url": spec.public_url(orientation, resolution),
                }
                for orientation in spec.ORIENTATIONS
                for resolution in spec.RESOLUTIONS
            ],
        },
        "authority_pointer": {
            "historical_invalid_r02": pointer(
                spec.HISTORICAL_AUTHORITY,
                spec.HISTORICAL_AUTHORITY_SHA256,
                "preserved-invalid-YAML-history-not-canonical-input",
            ),
            "canonical_r02c01": pointer(
                spec.CANONICAL_AUTHORITY,
                spec.CANONICAL_AUTHORITY_SHA256,
                "canonical-production-material-authority",
            ),
            "correction_approval": pointer(
                spec.CORRECTION_APPROVAL,
                spec.CORRECTION_APPROVAL_SHA256,
                "approved-compatible-YAML-syntax-correction",
            ),
            "yaml_1_2_validation": pointer(
                spec.YAML_VALIDATION,
                spec.YAML_VALIDATION_SHA256,
                "YAML-1.2-parse-and-semantic-equivalence-PASS-18-of-18",
            ),
            "canonical_data": pointer(
                spec.CANONICAL_DATA,
                spec.CANONICAL_DATA_SHA256,
                "unchanged-deterministic-R2-contract",
            ),
        },
        "invariants": {
            "payload_rebuilt": False,
            "png_bytes_changed": False,
            "blend_changed": False,
            "geometry_changed": False,
            "origin_depth_hit_shadow_changed": False,
            "key_url_changed": False,
            "catalog_runtime_src_modified": False,
            "mapping_semantics": "compatibility-allowlist-match-not-new-individual-asset-assignment-authority",
        },
        "non_circularity": {
            "predecessor_does_not_reference_sync": True,
            "canonical_authority_does_not_reference_sync": True,
            "sync_manifest_does_not_hash_successor_acceptance": True,
            "successor_acceptance_locks_sync_manifest": True,
        },
    }
    write_json(spec.SYNC_MANIFEST, manifest)

    scripts = [
        spec.HERE / "c2_authority_sync_spec.py",
        spec.HERE / "test_c2_authority_sync_spec.py",
        spec.HERE / "make_c2_authority_sync.py",
        spec.HERE / "validate_c2_authority_sync.py",
        spec.HERE / "make_c2_authority_sync_acceptance.py",
        spec.HERE / "validate_c2_authority_sync_acceptance.py",
    ]
    provenance = {
        "schema_version": 1,
        "record_type": "c2-authority-pointer-sync-provenance",
        "sync_revision": spec.SYNC_REVISION,
        "payload_rebuilt": False,
        "sync_manifest": {"path": str(spec.SYNC_MANIFEST), "sha256": sha256(spec.SYNC_MANIFEST)},
        "sync_schema": {"path": str(spec.SYNC_SCHEMA), "sha256": sha256(spec.SYNC_SCHEMA)},
        "predecessor_acceptance": {"path": str(spec.PREDECESSOR_ACCEPTANCE), "sha256": sha256(spec.PREDECESSOR_ACCEPTANCE)},
        "authority_chain": [
            {"role": "historical-invalid-r02", "path": str(spec.HISTORICAL_AUTHORITY), "sha256": sha256(spec.HISTORICAL_AUTHORITY)},
            {"role": "canonical-r02c01", "path": str(spec.CANONICAL_AUTHORITY), "sha256": sha256(spec.CANONICAL_AUTHORITY)},
            {"role": "correction-approval", "path": str(spec.CORRECTION_APPROVAL), "sha256": sha256(spec.CORRECTION_APPROVAL)},
            {"role": "yaml-1.2-validation", "path": str(spec.YAML_VALIDATION), "sha256": sha256(spec.YAML_VALIDATION)},
            {"role": "canonical-data", "path": str(spec.CANONICAL_DATA), "sha256": sha256(spec.CANONICAL_DATA)},
        ],
        "payload_files": package_files,
        "reproduction_sources": [{"path": str(path), "sha256": sha256(path)} for path in scripts],
        "successor_acceptance_included": False,
    }
    write_json(spec.SYNC_PROVENANCE, provenance)
    print(json.dumps({"sync_manifest": str(spec.SYNC_MANIFEST), "payload_files_referenced": len(package_files), "payload_rebuilt": False}, indent=2))


if __name__ == "__main__":
    main()
