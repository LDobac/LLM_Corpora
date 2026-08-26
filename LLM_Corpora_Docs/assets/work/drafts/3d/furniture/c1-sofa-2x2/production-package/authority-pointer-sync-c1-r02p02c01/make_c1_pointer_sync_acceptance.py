"""Create detached acceptance for pointer-only C1 authority correction."""

from __future__ import annotations

import json
from pathlib import Path

import c1_pointer_sync_spec as spec
from build_c1_pointer_sync import sha256


def source_files() -> list[Path]:
    return sorted((path for path in spec.HERE.rglob("*") if path.is_file() and "__pycache__" not in path.parts and path.suffix.lower() not in {".pyc"}), key=lambda value: str(value).lower())


def locked_paths() -> list[Path]:
    fixed = [
        spec.RUNTIME_CONTRACT, spec.RUNTIME_SCHEMA,
        spec.OLD_AUTHORITY, spec.CANONICAL_AUTHORITY,
        spec.CORRECTION_APPROVAL, spec.CORRECTION_VALIDATION,
        spec.PREDECESSOR_ACCEPTANCE,
        spec.PAYLOAD_MANIFEST, spec.PAYLOAD_HANDOFF_INDEX,
        spec.PAYLOAD_PROVENANCE, spec.PAYLOAD_VALIDATION,
        spec.SYNC_MANIFEST, spec.SYNC_PROVENANCE, spec.SYNC_VALIDATION,
    ]
    unique = {path.resolve(): path.resolve() for path in fixed + source_files()}
    return sorted(unique.values(), key=lambda value: str(value).lower())


def role_for(path: Path) -> str:
    roles = {
        spec.RUNTIME_CONTRACT.resolve(): "runtime-contract-authority",
        spec.RUNTIME_SCHEMA.resolve(): "runtime-contract-schema",
        spec.OLD_AUTHORITY.resolve(): "historical-invalid-authority-preserved",
        spec.CANONICAL_AUTHORITY.resolve(): "canonical-production-material-authority",
        spec.CORRECTION_APPROVAL.resolve(): "syntax-correction-approval",
        spec.CORRECTION_VALIDATION.resolve(): "yaml-1.2-correction-validation",
        spec.PREDECESSOR_ACCEPTANCE.resolve(): "superseded-pointer-acceptance-preserved-history",
        spec.PAYLOAD_MANIFEST.resolve(): "immutable-payload-manifest",
        spec.PAYLOAD_HANDOFF_INDEX.resolve(): "immutable-runtime-handoff-index",
        spec.PAYLOAD_PROVENANCE.resolve(): "immutable-payload-provenance",
        spec.PAYLOAD_VALIDATION.resolve(): "immutable-payload-validation",
        spec.SYNC_MANIFEST.resolve(): "canonical-authority-pointer-sync-manifest",
        spec.SYNC_PROVENANCE.resolve(): "pointer-sync-provenance",
        spec.SYNC_VALIDATION.resolve(): "pointer-sync-validation",
    }
    if path.resolve() in roles:
        return roles[path.resolve()]
    return f"pointer-sync-source/{path.relative_to(spec.HERE).as_posix()}"


def main() -> None:
    validation = json.loads(spec.SYNC_VALIDATION.read_text(encoding="utf-8"))
    if validation["result"] != "PASS" or validation["payload_rebuilt"]:
        raise SystemExit("pointer sync validation is not PASS/no-rebuild")
    paths = locked_paths()
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.POINTER_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "accepted_at": spec.ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [{"role": role_for(path), "path": str(path), "sha256": sha256(path), "runtime_deployed": False} for path in paths],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    spec.ACCEPTANCE.write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    acceptance_hash = sha256(spec.ACCEPTANCE)
    spec.ACCEPTANCE_SIDECAR.write_text(f"{acceptance_hash} *{spec.ACCEPTANCE.name}\n", encoding="ascii")
    print(json.dumps({"acceptance": str(spec.ACCEPTANCE), "sha256": acceptance_hash, "locked_files": len(paths), "payload_revision": spec.PAYLOAD_REVISION, "pointer_revision": spec.POINTER_REVISION}, indent=2))


if __name__ == "__main__":
    main()
