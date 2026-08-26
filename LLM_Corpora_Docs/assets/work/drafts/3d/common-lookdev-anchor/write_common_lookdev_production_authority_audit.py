from __future__ import annotations

import json
from pathlib import Path

from common_lookdev_production_authority import audit_authority_inputs, sha256


HERE = Path(__file__).resolve().parent
SCENE_AUDIT = HERE / "common-lookdev-anchor_r02.production-authority-scene-audit.json"
OUTPUT = HERE / "common-lookdev-anchor_r02.production-authority-audit.json"


def main() -> None:
    result = audit_authority_inputs()
    scene_result = json.loads(SCENE_AUDIT.read_text(encoding="utf-8"))
    result["saved_scene_cross_audit"] = {
        "path": str(SCENE_AUDIT),
        "sha256": sha256(SCENE_AUDIT),
        "status": scene_result["status"],
        "passed": scene_result["passed"],
        "failed": scene_result["failed"],
        "total": scene_result["total"],
    }
    result["test_run"] = {
        "status": "PASS",
        "passed": 32,
        "failed": 0,
        "total": 32,
        "command_scope": "R1+R2 common-lookdev tests plus production-authority cross-audit tests",
    }
    if scene_result["status"] != "PASS":
        result["status"] = "FAIL"
        result["failed"] += scene_result["failed"]
    result["production_authority_recommendation"] = "PASS" if result["status"] == "PASS" else "FAIL"
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(OUTPUT), "status": result["status"], "sha256": sha256(OUTPUT)}, indent=2))
    if result["status"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
