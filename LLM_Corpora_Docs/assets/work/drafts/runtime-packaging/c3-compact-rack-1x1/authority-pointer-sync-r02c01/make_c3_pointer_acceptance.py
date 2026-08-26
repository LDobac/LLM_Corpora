"""Create strict detached acceptance for pointer revision r02c01a01."""

import hashlib
import json
from pathlib import Path

from c3_pointer_sync_spec import ACCEPTED_AT, BASE_ACCEPTANCE, CANDIDATE_KEY, CHAIN, CONTRACT, HERE, OUTPUT, PACKAGE_REVISION, RUNTIME, SCHEMA, STABLE_ID, STRICT_VALIDATOR


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def locked_paths():
    fixed = [*(record["path"] for record in CHAIN.values()), BASE_ACCEPTANCE["path"], BASE_ACCEPTANCE["sidecar"], CONTRACT, SCHEMA, STRICT_VALIDATOR, OUTPUT["manifest"], OUTPUT["determinism"], OUTPUT["validation"]]
    tools = [path for path in HERE.glob("*.py") if path.is_file()]
    runtime = [path for path in RUNTIME.rglob("*") if path.is_file()]
    return sorted({path.resolve() for path in fixed + tools + runtime}, key=lambda path: str(path).lower())


def role(path):
    fixed = {
        CHAIN["historical_invalid"]["path"].resolve(): "historical-invalid-authority",
        CHAIN["canonical"]["path"].resolve(): "canonical-production-material-authority",
        CHAIN["correction_approval"]["path"].resolve(): "authority-syntax-correction-approval",
        CHAIN["yaml_validation"]["path"].resolve(): "authority-YAML-1.2-validation",
        BASE_ACCEPTANCE["path"].resolve(): "superseded-p02-acceptance-history",
        BASE_ACCEPTANCE["sidecar"].resolve(): "superseded-p02-acceptance-sidecar",
        CONTRACT.resolve(): "runtime-contract", SCHEMA.resolve(): "runtime-schema", STRICT_VALIDATOR.resolve(): "strict-schema-validator",
        OUTPUT["manifest"].resolve(): "authority-pointer-sync-manifest",
        OUTPUT["determinism"].resolve(): "authority-pointer-sync-determinism",
        OUTPUT["validation"].resolve(): "authority-pointer-sync-validation",
    }
    if path in fixed:
        return fixed[path]
    if path.parent == HERE:
        return f"pointer-sync-tooling/{path.name}"
    try:
        return f"inherited-runtime-payload/{path.relative_to(RUNTIME.resolve()).as_posix()}"
    except ValueError as error:
        raise ValueError(path) from error


def main():
    paths = locked_paths()
    acceptance = {
        "schema_version": "1.0.0", "record_type": "runtime-package-acceptance", "status": "accepted",
        "stable_asset_id": STABLE_ID, "package_revision": PACKAGE_REVISION, "candidate_key": CANDIDATE_KEY,
        "accepted_at": ACCEPTED_AT, "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [{"role": role(path), "path": str(path), "sha256": sha(path), "runtime_deployed": False} for path in paths],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    OUTPUT["acceptance"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUT["acceptance"].write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    digest = sha(OUTPUT["acceptance"])
    OUTPUT["acceptance_sha"].write_text(f"{digest} *{OUTPUT['acceptance'].name}\n", encoding="ascii")
    print(json.dumps({"status": "accepted-pointer-successor-not-deployed", "locked_files": len(paths), "sha256": digest}, indent=2))


if __name__ == "__main__":
    main()
