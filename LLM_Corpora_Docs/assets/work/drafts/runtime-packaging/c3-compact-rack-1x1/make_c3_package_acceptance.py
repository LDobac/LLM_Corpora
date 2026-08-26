"""Create the detached acceptance lock for C3 B Framed Stack c3-b-r01p01."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from c3_compact_rack_package_spec import ACCEPTANCE_DIR, AUTHORITY, CONTRACT, HERE, IDENTITY, OUTPUTS, R2_DEPENDENCY, RUNTIME_DIR, SOURCE_RENDERS


DETERMINISM = OUTPUTS["validation"].parent / "equipment_compact-rack_c3-b-r01p01.determinism-audit.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def iter_locked_paths() -> list[Path]:
    fixed = [
        *(record["path"] for record in AUTHORITY.values()),
        *(R2_DEPENDENCY[key]["path"] for key in ("approval", "blend", "data")),
        *(record[key] for record in SOURCE_RENDERS.values() for key in ("master", "approved_1x")),
        OUTPUTS["review"], OUTPUTS["validation"], DETERMINISM,
        HERE / "c3_compact_rack_package_spec.py",
        HERE / "test_c3_compact_rack_package_spec.py",
        HERE / "package_c3_compact_rack.py",
        HERE / "downsample_c3_2x_blender.py",
        HERE / "audit_c3_package_determinism.py",
        HERE / "strict_json_schema.py",
        HERE / "validate_c3_compact_rack_package.py",
        HERE / "make_c3_package_provenance.py",
        HERE / "make_c3_package_acceptance.py",
        HERE / "validate_c3_package_acceptance.py",
    ]
    runtime_files = [path for path in RUNTIME_DIR.rglob("*") if path.is_file()]
    return sorted({path.resolve() for path in fixed + runtime_files}, key=lambda path: str(path).lower())


def role_for(path: Path) -> str:
    fixed = {
        AUTHORITY["contract"]["path"].resolve(): "contract-authority",
        AUTHORITY["schema"]["path"].resolve(): "contract-schema",
        AUTHORITY["visual_approval"]["path"].resolve(): "scoped-visual-approval",
        AUTHORITY["source_scene_manifest"]["path"].resolve(): "source-scene-manifest",
        AUTHORITY["source_validation"]["path"].resolve(): "source-validation",
        AUTHORITY["game_content"]["path"].resolve(): "game-content-identity-source-read-only",
        R2_DEPENDENCY["approval"]["path"].resolve(): "R2-scoped-approval-pin",
        R2_DEPENDENCY["blend"]["path"].resolve(): "R2-blend-pin",
        R2_DEPENDENCY["data"]["path"].resolve(): "R2-data-pin",
        OUTPUTS["review"].resolve(): "package-review",
        OUTPUTS["validation"].resolve(): "package-validation",
        DETERMINISM.resolve(): "determinism-audit",
    }
    if path in fixed:
        return fixed[path]
    for orientation, source in SOURCE_RENDERS.items():
        if path == source["master"].resolve():
            return f"approved-source-master/{orientation}"
        if path == source["approved_1x"].resolve():
            return f"approved-source-1x/{orientation}"
    if path.parent == HERE:
        return f"acceptance-tooling/{path.name}"
    try:
        return f"runtime-package-source/{path.relative_to(RUNTIME_DIR.resolve()).as_posix()}"
    except ValueError as error:
        raise ValueError(f"No acceptance role for {path}") from error


def main() -> None:
    locked_paths = iter_locked_paths()
    missing = [str(path) for path in locked_paths if not path.is_file()]
    if missing:
        raise SystemExit(f"Missing acceptance inputs: {missing}")
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": IDENTITY["stable_asset_id"],
        "package_revision": IDENTITY["package_revision"],
        "candidate_key": IDENTITY["candidate_key"],
        "accepted_at": IDENTITY["accepted_at"],
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [
            {"role": role_for(path), "path": str(path), "sha256": sha256(path), "runtime_deployed": False}
            for path in locked_paths
        ],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    ACCEPTANCE_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUTS["acceptance"].write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    digest = sha256(OUTPUTS["acceptance"])
    OUTPUTS["acceptance_sha256"].write_text(f"{digest} *{OUTPUTS['acceptance'].name}\n", encoding="ascii")
    print(json.dumps({"status": "accepted-detached-not-deployed", "locked_files": len(locked_paths), "sha256": digest}, indent=2))


if __name__ == "__main__":
    main()
