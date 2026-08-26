"""Replay the C3 B package and prove all generated pre-acceptance bytes are stable."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

from c3_compact_rack_package_spec import CONTRACT, OUTPUTS, VALIDATION_DIR


HERE = Path(__file__).resolve().parent


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def generated_paths() -> list[Path]:
    paths = [OUTPUTS["manifest"], OUTPUTS["dependency"], OUTPUTS["review"]]
    for orientation in CONTRACT["orientations"]:
        paths.extend((OUTPUTS[f"png_1x_{orientation}"], OUTPUTS[f"png_2x_{orientation}"], OUTPUTS[f"metadata_{orientation}"]))
    return paths


def main() -> None:
    paths = generated_paths()
    before = {str(path): sha256(path) for path in paths}
    completed = subprocess.run([sys.executable, "package_c3_compact_rack.py"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if completed.returncode:
        raise SystemExit(completed.stdout + completed.stderr)
    after = {str(path): sha256(path) for path in paths}
    comparisons = {path: {"before": digest, "after": after[path], "byte_identical": digest == after[path]} for path, digest in before.items()}
    passed = sum(item["byte_identical"] for item in comparisons.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-determinism-audit",
        "comparisons": comparisons,
        "summary": {"passed": passed, "total": len(paths), "status": "pass" if passed == len(paths) else "fail"},
    }
    VALIDATION_DIR.mkdir(parents=True, exist_ok=True)
    path = VALIDATION_DIR / "equipment_compact-rack_c3-b-r01p01.determinism-audit.json"
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if report["summary"]["status"] != "pass":
        raise SystemExit(1)


if __name__ == "__main__":
    main()

