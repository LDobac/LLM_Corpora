"""Create the detached acceptance for the validated, non-deployed C2 package."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import c2_runtime_package_spec as spec
from package_c2_runtime import sha256, write_json


ACCEPTED_AT = "2026-08-15T22:59:30+09:00"


def locked(role: str, path: Path, runtime_deployed: bool = False) -> dict[str, Any]:
    return {"role": role, "path": str(path), "sha256": sha256(path), "runtime_deployed": runtime_deployed}


def iter_locked() -> list[dict[str, Any]]:
    records = [
        locked("contract-authority", spec.CONTRACT),
        locked("contract-schema", spec.SCHEMA),
        locked("scoped-visual-approval", spec.VISUAL_APPROVAL),
        locked("scoped-r2-history", spec.R2_APPROVAL),
        locked("active-common-production-material-authority", spec.PRODUCTION_MATERIAL_AUTHORITY),
        locked("canonical-r2-deterministic-data", spec.CANONICAL_R2_DATA),
        locked("superseded-detached-acceptance-history", spec.SUPERSEDED_ACCEPTANCE),
        locked("source-blend", spec.SOURCE_BLEND),
        locked("source-scene-manifest", spec.SOURCE_SCENE_MANIFEST),
        locked("source-validation", spec.SOURCE_VALIDATION),
        locked("source-determinism-audit", spec.SOURCE_DETERMINISM),
        locked("source-canonical-downsample-audit", spec.SOURCE_DOWNSAMPLE_AUDIT),
        locked("existing-content-identity-source", spec.GAME_CONTENT_SOURCE),
        locked("approved-visual-gate-sheet", spec.VISUAL_GATE_SHEET),
        locked("approved-actual-1x-sheet", spec.ACTUAL_1X_SHEET),
        locked("approved-origin-depth-footprint-shadow-overlay", spec.OVERLAY_SHEET),
    ]
    for path in sorted(item for item in spec.PACKAGE_DIR.rglob("*") if item.is_file()):
        role = "authoring-package-file"
        if path.name == "manifest.json":
            role = "strict-runtime-manifest"
        elif path.name.endswith(".metadata.json"):
            role = "strict-runtime-orientation-metadata"
        elif path.name.endswith("_1x.png"):
            role = "approved-pixel-runtime-target-1x"
        elif path.name.endswith("_2x.png"):
            role = "deterministic-runtime-target-2x"
        elif path.name.endswith("_master-4x.png"):
            role = "authoring-master-validation-only"
        elif path.name == "package-validation.json":
            role = "strict-package-validation"
        records.append(locked(role, path))
    return sorted(records, key=lambda record: (record["path"], record["role"]))


def main() -> None:
    validation = json.loads((spec.PACKAGE_VALIDATION_DIR / "package-validation.json").read_text(encoding="utf-8"))
    if validation["result"] != "PASS":
        raise RuntimeError("C2 package validation must pass before detached acceptance")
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
        "locked_files": iter_locked(),
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    write_json(spec.ACCEPTANCE_PATH, acceptance)
    print(json.dumps({"acceptance": str(spec.ACCEPTANCE_PATH), "locked_files": len(acceptance["locked_files"]), "runtime_deployed": False}, indent=2))


if __name__ == "__main__":
    main()
