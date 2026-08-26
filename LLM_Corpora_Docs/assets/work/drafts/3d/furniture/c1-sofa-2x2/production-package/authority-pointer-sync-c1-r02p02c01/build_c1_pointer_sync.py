"""Build a pointer-only authority correction without rebuilding C1 payload."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

import c1_pointer_sync_spec as spec


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def require_hash(path: Path, expected: str, label: str) -> None:
    actual = sha256(path)
    if actual != expected:
        raise RuntimeError(f"{label} changed: {actual} != {expected}")


def lock(path: Path) -> dict[str, str]:
    return {"path": str(path), "sha256": sha256(path)}


def payload_files() -> list[Path]:
    return sorted((path for path in spec.PAYLOAD_DIR.rglob("*") if path.is_file()), key=lambda value: str(value).lower())


def main() -> None:
    fixed = [
        (spec.OLD_AUTHORITY, spec.OLD_AUTHORITY_SHA256, "historical invalid authority"),
        (spec.CANONICAL_AUTHORITY, spec.CANONICAL_AUTHORITY_SHA256, "canonical authority"),
        (spec.CORRECTION_APPROVAL, spec.CORRECTION_APPROVAL_SHA256, "correction approval"),
        (spec.CORRECTION_VALIDATION, spec.CORRECTION_VALIDATION_SHA256, "YAML 1.2 validation"),
        (spec.PREDECESSOR_ACCEPTANCE, spec.PREDECESSOR_ACCEPTANCE_SHA256, "predecessor acceptance"),
        (spec.PAYLOAD_MANIFEST, spec.PAYLOAD_MANIFEST_SHA256, "payload manifest"),
        (spec.PAYLOAD_HANDOFF_INDEX, spec.PAYLOAD_HANDOFF_INDEX_SHA256, "payload handoff index"),
        (spec.PAYLOAD_PROVENANCE, spec.PAYLOAD_PROVENANCE_SHA256, "payload provenance"),
        (spec.PAYLOAD_VALIDATION, spec.PAYLOAD_VALIDATION_SHA256, "payload validation"),
    ]
    for path, expected, label in fixed:
        require_hash(path, expected, label)

    correction = json.loads(spec.CORRECTION_VALIDATION.read_text(encoding="utf-8"))
    if correction["status"] != "PASS" or correction["passed"] != 18 or correction["failed"] != 0:
        raise RuntimeError("canonical authority YAML 1.2 correction validation is not 18/18 PASS")
    if correction["original"]["sha256"] != spec.OLD_AUTHORITY_SHA256 or correction["corrected"]["sha256"] != spec.CANONICAL_AUTHORITY_SHA256:
        raise RuntimeError("correction chain does not link old and canonical authority")

    payload_manifest = json.loads(spec.PAYLOAD_MANIFEST.read_text(encoding="utf-8"))
    keys = [representation["texture_key"] for orientation in payload_manifest["orientations"] for representation in orientation["representations"]]
    urls = [representation["public_url"] for orientation in payload_manifest["orientations"] for representation in orientation["representations"]]
    expected_keys = [spec.texture_key(o, r) for o in ("o000", "o090") for r in ("1x", "2x")]
    expected_urls = [spec.public_url(o, r) for o in ("o000", "o090") for r in ("1x", "2x")]
    if keys != expected_keys or urls != expected_urls:
        raise RuntimeError("payload key or URL changed")

    sync_manifest = {
        "schema_version": 1,
        "record_type": "c1-sofa-canonical-authority-pointer-sync-manifest",
        "status": "accepted-pointer-sync",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "pointer_revision": spec.POINTER_REVISION,
        "payload_revision": spec.PAYLOAD_REVISION,
        "payload_rebuild_required": False,
        "historical_authority": lock(spec.OLD_AUTHORITY),
        "canonical_authority": lock(spec.CANONICAL_AUTHORITY),
        "correction_chain": {
            "approval": lock(spec.CORRECTION_APPROVAL),
            "yaml_1_2_validation": lock(spec.CORRECTION_VALIDATION),
            "scope": "yaml-syntax-only",
            "payload_changed": False,
        },
        "predecessor_acceptance": lock(spec.PREDECESSOR_ACCEPTANCE),
        "payload_locks": [lock(path) for path in payload_files()],
        "runtime_contract_snapshot": {"manifest_sha256": sha256(spec.PAYLOAD_MANIFEST), "keys": keys, "urls": urls},
        "non_circularity": "sync-manifest-locks-prior-payload-and-correction-chain; provenance-locks-sync-manifest; detached-acceptance-locks-provenance-without-self-hash",
    }
    write_json(spec.SYNC_MANIFEST, sync_manifest)

    inputs = [
        spec.OLD_AUTHORITY, spec.CANONICAL_AUTHORITY, spec.CORRECTION_APPROVAL,
        spec.CORRECTION_VALIDATION, spec.PREDECESSOR_ACCEPTANCE,
        spec.PAYLOAD_MANIFEST, spec.PAYLOAD_HANDOFF_INDEX,
        spec.PAYLOAD_PROVENANCE, spec.PAYLOAD_VALIDATION,
        spec.RUNTIME_CONTRACT, spec.RUNTIME_SCHEMA, spec.SYNC_SCHEMA,
    ]
    reproduction = [spec.HERE / "c1_pointer_sync_spec.py", spec.HERE / "test_c1_pointer_sync_spec.py", Path(__file__).resolve()]
    provenance = {
        "schema_version": 1,
        "record_type": "c1-sofa-canonical-authority-pointer-sync-provenance",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "pointer_revision": spec.POINTER_REVISION,
        "payload_revision": spec.PAYLOAD_REVISION,
        "sync_manifest": lock(spec.SYNC_MANIFEST),
        "inputs": [lock(path) for path in inputs],
        "reproduction_sources": [lock(path) for path in reproduction],
        "payload_rebuilt": False,
        "non_circularity": "does-not-hash-self-or-successor-acceptance",
    }
    write_json(spec.SYNC_PROVENANCE, provenance)
    print(json.dumps({"sync_manifest": str(spec.SYNC_MANIFEST), "pointer_revision": spec.POINTER_REVISION, "payload_revision": spec.PAYLOAD_REVISION, "payload_files_locked": len(sync_manifest["payload_locks"]), "payload_rebuilt": False}, indent=2))


if __name__ == "__main__":
    main()
