from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec_r02 import OUTPUTS


def main() -> None:
    files = sorted(SCRIPT_DIR.glob("sofa_c1-r02_*_o*_*.png"))
    if len(files) != 8: raise RuntimeError(f"Expected 8 R2 body renders, found {len(files)}")
    target = OUTPUTS["validation"].parent / "sofa_c1-r02.determinism-baseline.json"
    target.write_text(json.dumps({"schema_version": 1, "body_render_count": 8, "hashes": {path.name: hashlib.sha256(path.read_bytes()).hexdigest().upper() for path in files}}, indent=2), encoding="utf-8")
    print(f"R02_DETERMINISM_BASELINE={target}")


if __name__ == "__main__": main()
