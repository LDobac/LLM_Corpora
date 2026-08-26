"""Create the detached Bridge Bay r02p01 runtime-package acceptance lock."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path


DOCS = Path(r"C:\Workspace\LLM_Corpora_Docs")
WORK = DOCS / "assets" / "work"
PRODUCTION_SOURCE = WORK / "drafts" / "3d" / "integrated-research-workstation-tf" / "production-package"
RUNTIME_PACKAGE = WORK / "drafts" / "runtime" / "furniture" / "research-seat" / "bridge-bay-r02p01"
REVIEW = WORK / "review" / "runtime" / "furniture" / "research-seat" / "bridge-bay-r02p01"
APPROVED_RUNTIME = WORK / "approved" / "runtime-packaging"
APPROVED_TF = WORK / "approved" / "3d" / "integrated-research-workstation-tf"
HERE = Path(__file__).resolve().parent

CONTRACT = APPROVED_RUNTIME / "runtime-package-contract_v1.0.0.md"
SCHEMA = APPROVED_RUNTIME / "runtime-package-contract_v1.0.0.schema.json"
AUTHORITY = APPROVED_TF / "research-seat_bridge-bay-r02.authority-supersession.yaml"
VISUAL_APPROVAL = APPROVED_TF / "bridge-bay-selected_r02.scoped-visual-approval.yaml"
SOURCE_BLEND = WORK / "drafts" / "3d" / "integrated-research-workstation-tf" / "concept-b_bridge-bay-selected_r02.blend"
OUTPUT = APPROVED_RUNTIME / "research-seat_bridge-bay-r02p01.runtime-package-acceptance.json"
HASH_SIDECAR = HERE / "research-seat_bridge-bay-r02p01.runtime-package-acceptance.sha256"
ACCEPTED_AT = "2026-08-15T20:30:46+09:00"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def production_files(root: Path) -> list[Path]:
    return sorted(
        (
            path
            for path in root.rglob("*")
            if path.is_file()
            and "__pycache__" not in path.parts
            and path.suffix.lower() not in {".pyc", ".blend1"}
        ),
        key=lambda value: str(value).lower(),
    )


def iter_locked_paths() -> list[Path]:
    fixed = [CONTRACT, SCHEMA, AUTHORITY, VISUAL_APPROVAL, SOURCE_BLEND]
    generated_acceptance_sources = [HERE / "make_bridge_bay_acceptance.py", HERE / "validate_bridge_bay_acceptance.py"]
    paths = fixed + production_files(PRODUCTION_SOURCE) + production_files(RUNTIME_PACKAGE) + production_files(REVIEW) + generated_acceptance_sources
    unique = {path.resolve(): path.resolve() for path in paths}
    return sorted(unique.values(), key=lambda value: str(value).lower())


def role_for(path: Path) -> str:
    fixed_roles = {
        CONTRACT.resolve(): "contract-authority",
        SCHEMA.resolve(): "contract-schema",
        AUTHORITY.resolve(): "authority-supersession",
        VISUAL_APPROVAL.resolve(): "scoped-visual-approval",
        SOURCE_BLEND.resolve(): "canonical-blender-source",
        (HERE / "make_bridge_bay_acceptance.py").resolve(): "acceptance-generator",
        (HERE / "validate_bridge_bay_acceptance.py").resolve(): "acceptance-validator",
    }
    if path.resolve() in fixed_roles:
        return fixed_roles[path.resolve()]
    for root, prefix in (
        (PRODUCTION_SOURCE, "production-source"),
        (RUNTIME_PACKAGE, "runtime-package-source"),
        (REVIEW, "package-review"),
    ):
        try:
            relative = path.relative_to(root).as_posix()
            return f"{prefix}/{relative}"
        except ValueError:
            pass
    raise ValueError(f"No acceptance role for {path}")


def main() -> None:
    locked_paths = iter_locked_paths()
    missing = [str(path) for path in locked_paths if not path.is_file()]
    if missing:
        raise SystemExit(f"Missing acceptance inputs: {missing}")
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": "furniture/research-seat",
        "package_revision": "bridge-bay-r02p01",
        "candidate_key": "furniture/research-seat.bridge-bay-r02p01",
        "accepted_at": ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": [
            {
                "role": role_for(path),
                "path": str(path),
                "sha256": sha256(path),
                "runtime_deployed": False,
            }
            for path in locked_paths
        ],
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    OUTPUT.write_text(json.dumps(acceptance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    acceptance_hash = sha256(OUTPUT)
    HASH_SIDECAR.write_text(f"{acceptance_hash} *{OUTPUT.name}\n", encoding="ascii")
    print(f"ACCEPTANCE={OUTPUT}")
    print(f"LOCKED_FILES={len(locked_paths)}")
    print(f"ACCEPTANCE_SHA256={acceptance_hash}")


if __name__ == "__main__":
    main()
