"""Resolve immutable provenance after the Docs directory moved into the repository."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any


LEGACY_DOCS_ROOT = "C:/Workspace/LLM_Corpora_Docs"
RELOCATION_MANIFEST_NAME = "provenance-relocations.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def resolve_recorded_path(recorded_path: str | None, repo_root: Path) -> Path:
    if not isinstance(recorded_path, str) or not recorded_path.strip():
        return repo_root / "__missing_provenance_path__"
    recorded = Path(recorded_path)
    if not recorded.is_absolute():
        return repo_root / recorded
    if recorded.exists():
        return recorded

    normalized = recorded_path.replace("\\", "/")
    legacy = LEGACY_DOCS_ROOT.casefold()
    candidate = normalized.casefold()
    if candidate == legacy:
        return repo_root / "LLM_Corpora_Docs"
    if candidate.startswith(f"{legacy}/"):
        relative = normalized[len(LEGACY_DOCS_ROOT) + 1 :]
        return repo_root / "LLM_Corpora_Docs" / Path(relative)
    return recorded


def load_relocation_manifest(repo_root: Path) -> dict[str, Any]:
    path = repo_root / "tools" / RELOCATION_MANIFEST_NAME
    manifest = json.loads(path.read_text(encoding="utf-8"))
    if manifest.get("schemaVersion") != 1 or not isinstance(manifest.get("relocations"), list):
        raise ValueError(f"Invalid provenance relocation manifest: {path}")
    return manifest


def provenance_file_matches(
    recorded_path: str | None,
    recorded_sha256: str | None,
    repo_root: Path,
) -> bool:
    if not isinstance(recorded_sha256, str) or not recorded_sha256.strip():
        return False
    path = resolve_recorded_path(recorded_path, repo_root)
    if not path.is_file():
        return False

    expected = recorded_sha256.upper()
    actual = sha256(path)
    if actual == expected:
        return True

    try:
        relative_path = path.resolve().relative_to(repo_root.resolve()).as_posix()
        relocations = load_relocation_manifest(repo_root)["relocations"]
    except (FileNotFoundError, ValueError):
        return False

    for relocation in relocations:
        if relocation.get("path") != relative_path:
            continue
        historical = {
            value.upper()
            for value in relocation.get("historicalSha256", [])
            if isinstance(value, str)
        }
        return (
            expected in historical
            and actual == str(relocation.get("currentSha256", "")).upper()
        )
    return False
