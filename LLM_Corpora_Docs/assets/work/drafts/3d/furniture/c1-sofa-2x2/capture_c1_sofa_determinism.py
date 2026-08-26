"""Capture body-render hashes before the required repeat build."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec import OUTPUTS


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main() -> None:
    files = sorted(SCRIPT_DIR.glob("sofa_c1-r01_*_o*_*.png"))
    if len(files) != 12:
        raise RuntimeError(f"Expected 12 body renders, found {len(files)}")
    target = OUTPUTS["validation"].parent / "sofa_c1-r01.determinism-baseline.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    report = {"schema_version": 1, "body_render_count": len(files), "hashes": {path.name: sha256(path) for path in files}}
    target.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"DETERMINISM_BASELINE={target}")


if __name__ == "__main__":
    main()
