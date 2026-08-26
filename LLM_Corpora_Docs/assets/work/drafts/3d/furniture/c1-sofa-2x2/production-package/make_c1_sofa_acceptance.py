"""Create the detached C1 sofa c1-r02p01 runtime-package acceptance lock."""

from __future__ import annotations

import json
from pathlib import Path

import c1_sofa_runtime_spec as spec
from package_c1_sofa_runtime import sha256


HASH_SIDECAR = spec.ACCEPTANCE_DIR / f"sofa_{spec.PACKAGE_REVISION}.runtime-package-acceptance.sha256"


def production_files(root: Path) -> list[Path]:
    return sorted(
        (
            path for path in root.rglob("*")
            if path.is_file()
            and "__pycache__" not in path.parts
            and path.suffix.lower() not in {".pyc", ".blend1"}
        ),
        key=lambda value: str(value).lower(),
    )


def iter_locked_paths() -> list[Path]:
    fixed = [
        spec.CONTRACT, spec.SCHEMA, spec.R2_APPROVAL, spec.R2_DATA,
        spec.VISUAL_APPROVAL, spec.SOURCE_BLEND, spec.SOURCE_METADATA,
        spec.SOURCE_SCENE_MANIFEST, spec.SOURCE_VALIDATION,
        spec.SOURCE_SCENE_INSPECTION, spec.SOURCE_DETERMINISM,
        spec.SOURCE_PROVENANCE, spec.GAME_CONTENT_SOURCE, spec.ASSET_CATALOG,
    ]
    paths = fixed + production_files(spec.HERE) + production_files(spec.PACKAGE_DIR) + production_files(spec.REVIEW_DIR)
    unique = {path.resolve(): path.resolve() for path in paths}
    return sorted(unique.values(), key=lambda value: str(value).lower())


def role_for(path: Path) -> str:
    fixed_roles = {
        spec.CONTRACT.resolve(): "contract-authority",
        spec.SCHEMA.resolve(): "contract-schema",
        spec.R2_APPROVAL.resolve(): "scoped-common-lookdev-dependency",
        spec.R2_DATA.resolve(): "scoped-common-lookdev-data",
        spec.VISUAL_APPROVAL.resolve(): "scoped-visual-approval",
        spec.SOURCE_BLEND.resolve(): "canonical-blender-source",
        spec.SOURCE_METADATA.resolve(): "approved-source-metadata",
        spec.SOURCE_SCENE_MANIFEST.resolve(): "saved-scene-manifest",
        spec.SOURCE_VALIDATION.resolve(): "approved-source-validation",
        spec.SOURCE_SCENE_INSPECTION.resolve(): "saved-scene-inspection",
        spec.SOURCE_DETERMINISM.resolve(): "approved-render-determinism",
        spec.SOURCE_PROVENANCE.resolve(): "approved-source-provenance",
        spec.GAME_CONTENT_SOURCE.resolve(): "read-only-content-identity-source",
        spec.ASSET_CATALOG.resolve(): "read-only-asset-catalog-source",
    }
    if path.resolve() in fixed_roles:
        return fixed_roles[path.resolve()]
    for root, prefix in (
        (spec.HERE, "c1-production-source"),
        (spec.PACKAGE_DIR, "runtime-package-staging"),
        (spec.REVIEW_DIR, "package-review"),
    ):
        try:
            return f"{prefix}/{path.relative_to(root).as_posix()}"
        except ValueError:
            pass
    raise ValueError(f"no acceptance role for {path}")


def main() -> None:
    locked_paths = iter_locked_paths()
    missing = [str(path) for path in locked_paths if not path.is_file()]
    if missing:
        raise SystemExit(f"missing acceptance inputs: {missing}")
    validation = json.loads((spec.PACKAGE_VALIDATION_DIR / "package-validation.json").read_text(encoding="utf-8"))
    if validation.get("result") != "PASS":
        raise SystemExit("package validation is not PASS")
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
            for path in locked_paths
        ],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    spec.ACCEPTANCE_DIR.mkdir(parents=True, exist_ok=True)
    spec.ACCEPTANCE_PATH.write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    acceptance_hash = sha256(spec.ACCEPTANCE_PATH)
    HASH_SIDECAR.write_text(f"{acceptance_hash} *{spec.ACCEPTANCE_PATH.name}\n", encoding="ascii")
    print(json.dumps({"acceptance": str(spec.ACCEPTANCE_PATH), "locked_files": len(locked_paths), "sha256": acceptance_hash}, indent=2))


if __name__ == "__main__":
    main()
