"""Create non-circular provenance for the C3 p02 authority sync."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from c3_authority_sync_spec import ACCEPTED_AT, AUTHORITY, HERE, LOCKS, NEW, NEW_CANDIDATE, NEW_REV, OLD, ORIENTATIONS, RESOLUTIONS, STABLE_ID


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def inputs() -> list[tuple[str, Path]]:
    records = [
        ("production-material-authority", AUTHORITY["path"]),
        ("canonical-material-data", AUTHORITY["canonical_data"]),
        ("common-reference-blend", AUTHORITY["reference_blend"]),
        ("historical-p01-acceptance", LOCKS["old_acceptance"]["path"]),
        ("historical-p01-acceptance-sidecar", LOCKS["old_acceptance_sidecar"]),
        ("runtime-contract", LOCKS["contract"]), ("runtime-schema", LOCKS["schema"]),
        ("C3-scoped-visual-approval", LOCKS["visual_approval"]),
        ("C3-source-blend", LOCKS["source_blend"]),
        ("C3-scene-manifest", LOCKS["scene_manifest"]),
        ("C3-source-validation", LOCKS["source_validation"]),
        ("p01-manifest", OLD["manifest"]),
        ("p02-manifest", NEW["manifest"]), ("p02-authority-dependencies", NEW["dependency"]),
        ("p02-runtime-index", NEW["index"]), ("p02-validation", NEW["validation"]),
        ("p02-determinism-audit", NEW["determinism"]), ("p02-review", NEW["review"]),
    ]
    for orientation in ORIENTATIONS:
        records.extend(((f"p01-metadata/{orientation}", OLD[f"metadata_{orientation}"]), (f"p02-metadata/{orientation}", NEW[f"metadata_{orientation}"])))
        for resolution in RESOLUTIONS:
            records.extend(((f"p01-png/{orientation}/{resolution}", OLD[f"png_{orientation}_{resolution}"]), (f"p02-png/{orientation}/{resolution}", NEW[f"png_{orientation}_{resolution}"])))
    for filename in (
        "c3_authority_sync_spec.py", "build_c3_authority_sync.py", "test_c3_authority_sync.py",
        "audit_c3_authority_sync_determinism.py", "validate_c3_authority_sync.py",
        "make_c3_authority_sync_provenance.py", "make_c3_superseding_acceptance.py",
        "validate_c3_superseding_acceptance.py",
    ):
        records.append((f"authority-sync-tooling/{filename}", HERE / filename))
    records.append(("strict-schema-validator", HERE.parent / "strict_json_schema.py"))
    return sorted(records, key=lambda value: (value[0], str(value[1]).lower()))


def main() -> None:
    records = inputs()
    missing = [str(path) for _, path in records if not path.is_file()]
    if missing:
        raise SystemExit(f"Missing provenance inputs: {missing}")
    document = {
        "schema_version": 1,
        "record_type": "runtime-package-authority-sync-provenance",
        "stable_asset_id": STABLE_ID,
        "package_revision": NEW_REV,
        "candidate_key": NEW_CANDIDATE,
        "generated_at": ACCEPTED_AT,
        "supersedes": {"package_revision": "c3-b-r01p01", "acceptance_sha256": LOCKS["old_acceptance"]["sha256"]},
        "production_material_authority": {"sha256": AUTHORITY["sha256"], "consumer_key": AUTHORITY["consumer_key"], "roles": AUTHORITY["roles"]},
        "non_circularity": "provenance-and-detached-acceptance-outputs-excluded-from-provenance-inputs",
        "pixel_and_geometry_change": False,
        "runtime_deployed": False,
        "inputs": [{"role": role, "path": str(path.resolve()), "sha256": sha256(path)} for role, path in records],
    }
    NEW["provenance"].write_text(json.dumps(document, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"status": "written", "inputs": len(records), "sha256": sha256(NEW["provenance"])}, indent=2))


if __name__ == "__main__":
    main()
