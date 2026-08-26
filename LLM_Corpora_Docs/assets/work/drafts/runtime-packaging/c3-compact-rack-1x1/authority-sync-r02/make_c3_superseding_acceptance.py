"""Create strict detached p02 acceptance while preserving p01 history."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from c3_authority_sync_spec import ACCEPTED_AT, AUTHORITY, HERE, LOCKS, NEW, NEW_CANDIDATE, NEW_REV, NEW_RUNTIME, OLD, ORIENTATIONS, RESOLUTIONS, STABLE_ID


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def locked_paths() -> list[Path]:
    fixed = [
        AUTHORITY["path"], AUTHORITY["canonical_data"], AUTHORITY["reference_blend"],
        LOCKS["old_acceptance"]["path"], LOCKS["old_acceptance_sidecar"],
        LOCKS["contract"], LOCKS["schema"], LOCKS["visual_approval"], LOCKS["source_blend"],
        LOCKS["scene_manifest"], LOCKS["source_validation"],
        NEW["review"], NEW["validation"], NEW["determinism"],
        HERE.parent / "strict_json_schema.py",
    ]
    tools = [path for path in HERE.glob("*.py") if path.is_file()]
    runtime = [path for path in NEW_RUNTIME.rglob("*") if path.is_file()]
    return sorted({path.resolve() for path in fixed + tools + runtime}, key=lambda path: str(path).lower())


def role(path: Path) -> str:
    fixed = {
        AUTHORITY["path"].resolve(): "production-material-authority",
        AUTHORITY["canonical_data"].resolve(): "canonical-material-data",
        AUTHORITY["reference_blend"].resolve(): "common-reference-blend",
        LOCKS["old_acceptance"]["path"].resolve(): "superseded-p01-acceptance-history",
        LOCKS["old_acceptance_sidecar"].resolve(): "superseded-p01-acceptance-sidecar",
        LOCKS["contract"].resolve(): "runtime-contract",
        LOCKS["schema"].resolve(): "runtime-schema",
        LOCKS["visual_approval"].resolve(): "C3-scoped-visual-approval",
        LOCKS["source_blend"].resolve(): "C3-source-blend",
        LOCKS["scene_manifest"].resolve(): "C3-scene-manifest",
        LOCKS["source_validation"].resolve(): "C3-source-validation",
        NEW["review"].resolve(): "authority-sync-review",
        NEW["validation"].resolve(): "authority-sync-validation",
        NEW["determinism"].resolve(): "authority-sync-determinism-audit",
        (HERE.parent / "strict_json_schema.py").resolve(): "strict-schema-validator",
    }
    if path in fixed:
        return fixed[path]
    if path.parent == HERE:
        return f"authority-sync-tooling/{path.name}"
    try:
        return f"runtime-package-source/{path.relative_to(NEW_RUNTIME.resolve()).as_posix()}"
    except ValueError as error:
        raise ValueError(f"No role for {path}") from error


def main() -> None:
    paths = locked_paths()
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": STABLE_ID,
        "package_revision": NEW_REV,
        "candidate_key": NEW_CANDIDATE,
        "accepted_at": ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [{"role": role(path), "path": str(path), "sha256": sha256(path), "runtime_deployed": False} for path in paths],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    NEW["acceptance"].parent.mkdir(parents=True, exist_ok=True)
    NEW["acceptance"].write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    digest = sha256(NEW["acceptance"])
    NEW["acceptance_sha"].write_text(f"{digest} *{NEW['acceptance'].name}\n", encoding="ascii")
    print(json.dumps({"status": "accepted-superseding-p01-not-deployed", "locked_files": len(paths), "sha256": digest}, indent=2))


if __name__ == "__main__":
    main()
