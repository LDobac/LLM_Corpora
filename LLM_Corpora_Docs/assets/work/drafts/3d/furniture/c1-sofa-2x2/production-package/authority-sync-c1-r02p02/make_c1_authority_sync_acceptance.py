"""Create detached superseding acceptance for C1 c1-r02p02."""

from __future__ import annotations

import json
from pathlib import Path

import c1_authority_sync_spec as spec
from build_c1_authority_sync import sha256


def files_under(root: Path) -> list[Path]:
    return sorted(
        (path for path in root.rglob("*") if path.is_file() and "__pycache__" not in path.parts and path.suffix.lower() not in {".pyc", ".blend1"}),
        key=lambda value: str(value).lower(),
    )


def locked_paths() -> list[Path]:
    fixed = [
        spec.CONTRACT, spec.SCHEMA, spec.MATERIAL_AUTHORITY, spec.CANONICAL_DATA,
        spec.PREDECESSOR_ACCEPTANCE, spec.SCOPED_VISUAL_APPROVAL,
        spec.SOURCE_BLEND, spec.SOURCE_METADATA,
    ]
    paths = fixed + files_under(spec.HERE) + files_under(spec.PACKAGE_DIR)
    unique = {path.resolve(): path.resolve() for path in paths}
    return sorted(unique.values(), key=lambda value: str(value).lower())


def role_for(path: Path) -> str:
    fixed = {
        spec.CONTRACT.resolve(): "contract-authority",
        spec.SCHEMA.resolve(): "contract-schema",
        spec.MATERIAL_AUTHORITY.resolve(): "production-material-authority",
        spec.CANONICAL_DATA.resolve(): "canonical-production-material-data",
        spec.PREDECESSOR_ACCEPTANCE.resolve(): "superseded-acceptance-preserved-history",
        spec.SCOPED_VISUAL_APPROVAL.resolve(): "scoped-visual-approval",
        spec.SOURCE_BLEND.resolve(): "canonical-blender-source",
        spec.SOURCE_METADATA.resolve(): "approved-source-metadata",
    }
    if path.resolve() in fixed:
        return fixed[path.resolve()]
    for root, prefix in ((spec.HERE, "authority-sync-source"), (spec.PACKAGE_DIR, "runtime-package-staging")):
        try:
            return f"{prefix}/{path.relative_to(root).as_posix()}"
        except ValueError:
            pass
    raise ValueError(f"no lock role for {path}")


def main() -> None:
    validation_path = spec.VALIDATION_DIR / "package-validation.json"
    validation = json.loads(validation_path.read_text(encoding="utf-8"))
    if validation["result"] != "PASS" or validation["pixel_xor_nonzero_channels"] != 0:
        raise SystemExit("authority-sync package validation has not passed")
    if sha256(spec.PREDECESSOR_ACCEPTANCE) != spec.PREDECESSOR_ACCEPTANCE_SHA256:
        raise SystemExit("predecessor acceptance history changed")
    paths = locked_paths()
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "accepted_at": spec.ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [
            {"role": role_for(path), "path": str(path), "sha256": sha256(path), "runtime_deployed": False}
            for path in paths
        ],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    spec.APPROVAL_DIR.mkdir(parents=True, exist_ok=True)
    spec.ACCEPTANCE.write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    acceptance_hash = sha256(spec.ACCEPTANCE)
    spec.ACCEPTANCE_SIDECAR.write_text(f"{acceptance_hash} *{spec.ACCEPTANCE.name}\n", encoding="ascii")
    print(json.dumps({"acceptance": str(spec.ACCEPTANCE), "sha256": acceptance_hash, "locked_files": len(paths), "supersedes": spec.PREDECESSOR_ACCEPTANCE_SHA256}, indent=2))


if __name__ == "__main__":
    main()
