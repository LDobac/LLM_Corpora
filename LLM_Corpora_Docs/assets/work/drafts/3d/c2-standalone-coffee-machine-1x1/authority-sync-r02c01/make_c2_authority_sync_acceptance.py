"""Create the successor detached acceptance for the pointer-only r02c01 sync."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import c2_authority_sync_spec as spec
from make_c2_authority_sync import sha256, write_json


ACCEPTED_AT = "2026-08-15T23:12:52+09:00"


def locked(role: str, path: Path) -> dict[str, Any]:
    return {"role": role, "path": str(path), "sha256": sha256(path), "runtime_deployed": False}


def main() -> None:
    validation = json.loads(spec.SYNC_VALIDATION.read_text(encoding="utf-8"))
    if validation["result"] != "PASS":
        raise RuntimeError("pointer sync validation must pass before successor acceptance")
    records = [
        locked("runtime-contract", spec.RUNTIME_CONTRACT),
        locked("runtime-contract-schema", spec.RUNTIME_SCHEMA),
        locked("pointer-sync-schema", spec.SYNC_SCHEMA),
        locked("pointer-sync-manifest", spec.SYNC_MANIFEST),
        locked("pointer-sync-provenance", spec.SYNC_PROVENANCE),
        locked("pointer-sync-validation", spec.SYNC_VALIDATION),
        locked("predecessor-acceptance-history", spec.PREDECESSOR_ACCEPTANCE),
        locked("historical-invalid-r02-authority", spec.HISTORICAL_AUTHORITY),
        locked("canonical-r02c01-authority", spec.CANONICAL_AUTHORITY),
        locked("r02c01-correction-approval", spec.CORRECTION_APPROVAL),
        locked("r02c01-yaml-1.2-validation", spec.YAML_VALIDATION),
        locked("canonical-r2-data", spec.CANONICAL_DATA),
    ]
    for relative_path in sorted(spec.PAYLOAD_HASHES):
        records.append(locked("unchanged-runtime-package-payload", spec.PACKAGE_DIR / relative_path))
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "accepted_at": ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": sorted(records, key=lambda record: (record["path"], record["role"])),
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    write_json(spec.SUCCESSOR_ACCEPTANCE, acceptance)
    print(json.dumps({"successor_acceptance": str(spec.SUCCESSOR_ACCEPTANCE), "locked_files": len(records), "payload_rebuilt": False}, indent=2))


if __name__ == "__main__":
    main()
