"""Create deterministic, non-self-referential C3 package provenance."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from c3_compact_rack_package_spec import AUTHORITY, CONTRACT, HERE, IDENTITY, OUTPUTS, R2_DEPENDENCY, SOURCE_RENDERS


DETERMINISM = OUTPUTS["validation"].parent / "equipment_compact-rack_c3-b-r01p01.determinism-audit.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def inputs() -> list[tuple[str, Path]]:
    records: list[tuple[str, Path]] = [
        ("contract-authority", AUTHORITY["contract"]["path"]),
        ("contract-schema", AUTHORITY["schema"]["path"]),
        ("scoped-visual-approval", AUTHORITY["visual_approval"]["path"]),
        ("source-scene-manifest", AUTHORITY["source_scene_manifest"]["path"]),
        ("source-validation", AUTHORITY["source_validation"]["path"]),
        ("game-content-identity-source-read-only", AUTHORITY["game_content"]["path"]),
        ("R2-scoped-approval-pin", R2_DEPENDENCY["approval"]["path"]),
        ("R2-blend-pin", R2_DEPENDENCY["blend"]["path"]),
        ("R2-data-pin", R2_DEPENDENCY["data"]["path"]),
        ("package-spec", HERE / "c3_compact_rack_package_spec.py"),
        ("package-spec-tests", HERE / "test_c3_compact_rack_package_spec.py"),
        ("package-builder", HERE / "package_c3_compact_rack.py"),
        ("canonical-Blender-2x-downsampler", HERE / "downsample_c3_2x_blender.py"),
        ("strict-schema-validator", HERE / "strict_json_schema.py"),
        ("package-validator", HERE / "validate_c3_compact_rack_package.py"),
        ("determinism-auditor", HERE / "audit_c3_package_determinism.py"),
        ("provenance-generator", HERE / "make_c3_package_provenance.py"),
        ("package-validation", OUTPUTS["validation"]),
        ("determinism-audit", DETERMINISM),
        ("package-review", OUTPUTS["review"]),
        ("package-manifest", OUTPUTS["manifest"]),
        ("package-dependencies", OUTPUTS["dependency"]),
    ]
    for orientation in CONTRACT["orientations"]:
        records.extend((
            (f"approved-source-master/{orientation}", SOURCE_RENDERS[orientation]["master"]),
            (f"approved-source-1x/{orientation}", SOURCE_RENDERS[orientation]["approved_1x"]),
            (f"package-metadata/{orientation}", OUTPUTS[f"metadata_{orientation}"]),
            (f"package-png-1x/{orientation}", OUTPUTS[f"png_1x_{orientation}"]),
            (f"package-png-2x/{orientation}", OUTPUTS[f"png_2x_{orientation}"]),
        ))
    return sorted(records, key=lambda item: (item[0], str(item[1]).lower()))


def main() -> None:
    records = inputs()
    missing = [str(path) for _, path in records if not path.is_file()]
    if missing:
        raise SystemExit(f"Missing provenance inputs: {missing}")
    document = {
        "schema_version": 1,
        "record_type": "runtime-package-provenance",
        "stable_asset_id": IDENTITY["stable_asset_id"],
        "package_revision": IDENTITY["package_revision"],
        "candidate_key": IDENTITY["candidate_key"],
        "generated_at": IDENTITY["accepted_at"],
        "determinism": {
            "serialization": "UTF-8 JSON indent=2 ensure_ascii=false LF-final-newline",
            "PNG": "approved-1x-byte-copy-and-premultiplied-alpha-2x-box-compress-level-9-optimize-false",
            "self_reference": "provenance-output-excluded",
        },
        "material_dependency": {
            "status": R2_DEPENDENCY["status"],
            "boundary": R2_DEPENDENCY["boundary"],
        },
        "scope": {
            "runtime_deployed": False,
            "phaser_registered": False,
            "catalog_write_performed": False,
            "mass_production": False,
        },
        "inputs": [{"role": role, "path": str(path.resolve()), "sha256": sha256(path)} for role, path in records],
    }
    OUTPUTS["provenance"].write_text(json.dumps(document, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"status": "written", "inputs": len(records), "sha256": sha256(OUTPUTS["provenance"])}, indent=2))


if __name__ == "__main__":
    main()
