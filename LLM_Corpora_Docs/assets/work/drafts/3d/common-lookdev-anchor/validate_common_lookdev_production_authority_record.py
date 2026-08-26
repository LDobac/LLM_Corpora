from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from common_lookdev_production_authority import DOCS_ROOT, audit_authority_inputs, sha256


HERE = Path(__file__).resolve().parent
RECORD = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"
BRIEF = DOCS_ROOT / "assets/prompts/reference/common-lookdev-anchor.md"
OUTPUT = HERE / "common-lookdev-anchor_r02.production-authority-record-validation.json"


def validate_record() -> dict[str, Any]:
    text = RECORD.read_text(encoding="utf-8")
    lines = text.splitlines()
    checks: list[dict[str, Any]] = []

    def record(name: str, passed: bool, measured: Any, expected: Any) -> None:
        checks.append({"name": name, "passed": bool(passed), "measured": measured, "expected": expected})

    record("yaml-no-tabs", not any("\t" in line for line in lines), "no-tabs" if not any("\t" in line for line in lines) else "tab-found", "no-tabs")
    invalid_indents = [index for index, line in enumerate(lines, 1) if line.strip() and (len(line) - len(line.lstrip(" "))) % 2]
    record("yaml-two-space-indentation", not invalid_indents, invalid_indents, [])

    top_level_keys = [line.split(":", 1)[0] for line in lines if line and not line.startswith(" ") and ":" in line]
    duplicates = sorted({key for key in top_level_keys if top_level_keys.count(key) > 1})
    record("yaml-unique-top-level-keys", not duplicates, duplicates, [])

    required_fragments = [
        "status: active-production-authority",
        "promotion_result: PASS",
        "numeric_change_from_scoped_R2: false",
        "mapping_semantics: compatibility-allowlist-not-individual-asset-assignment",
        "individual_asset_material_assignments: not-promoted-by-this-record",
        "remaining_decisions: []",
    ]
    missing_fragments = [fragment for fragment in required_fragments if fragment not in text]
    record("required-authority-boundaries", not missing_fragments, missing_fragments, [])

    paths: list[Path] = []
    for line in lines:
        match = re.match(r"^\s+path:\s+(.+?)\s*$", line)
        if match:
            paths.append((RECORD.parent / match.group(1)).resolve())
    missing_paths = [str(path) for path in paths if not path.is_file()]
    record("relative-paths-resolve", bool(paths) and not missing_paths, missing_paths, [])

    locked_pairs = {
        "../../../drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
        "../../../drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.blend": "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
        "../../../drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-authority-audit.json": re.search(r"hash_metadata_and_provenance:[\s\S]+?sha256:\s+([A-F0-9]{64})", text).group(1),
        "../../../drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-authority-scene-audit.json": re.search(r"saved_Blender_scenes:[\s\S]+?sha256:\s+([A-F0-9]{64})", text).group(1),
        "./common-lookdev-anchor_r02.scoped-visual-approval.yaml": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
        "../../runtime-packaging/c2-standalone-coffee-machine-1x1/coffee-machine_c2-b-r01p01.runtime-package-acceptance.json": "0E896B9B822A1E41F0D8F432AA551B13E43F296E25D34A37316F2DEC2827FDE8",
    }
    mismatches = []
    for relative_path, expected_hash in locked_pairs.items():
        path = (RECORD.parent / relative_path).resolve()
        actual = sha256(path) if path.is_file() else "MISSING"
        if actual != expected_hash:
            mismatches.append({"path": str(path), "actual": actual, "expected": expected_hash})
    record("recorded-sha256-values-match", not mismatches, mismatches, [])

    audit = audit_authority_inputs()
    record("source-and-consumer-hash-audit", audit["failed"] == 0, {"passed": audit["passed"], "failed": audit["failed"]}, {"failed": 0})

    brief_text = BRIEF.read_text(encoding="utf-8")
    record(
        "reference-brief-synchronized",
        "common-lookdev-anchor_r02c01.production-material-authority.yaml" in brief_text and "개별 에셋별 재질 배정" in brief_text,
        sha256(BRIEF),
        "authority path and exclusion boundary present",
    )
    record("detached-record-does-not-hash-itself", sha256(RECORD) not in text, "self-hash-absent", "self-hash-absent")

    failed = sum(not check["passed"] for check in checks)
    return {
        "schema_version": 1,
        "validation_id": "common-lookdev-anchor-r02-production-authority-record",
        "status": "PASS" if failed == 0 else "FAIL",
        "record_path": str(RECORD),
        "record_sha256": sha256(RECORD),
        "brief_path": str(BRIEF),
        "brief_sha256": sha256(BRIEF),
        "passed": len(checks) - failed,
        "failed": failed,
        "total": len(checks),
        "checks": checks,
    }


def main() -> None:
    result = validate_record()
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(OUTPUT), "status": result["status"], "record_sha256": result["record_sha256"]}, indent=2))
    if result["status"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
