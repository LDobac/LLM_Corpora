"""Snapshot and compare deterministic C2 build outputs."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from c2_coffee_machine_spec import CANDIDATES, ORIENTATIONS, OUTPUTS, VALIDATION_DIR


SNAPSHOT = VALIDATION_DIR / "coffee-machine_c2-r01.determinism-snapshot.json"
REPORT = VALIDATION_DIR / "coffee-machine_c2-r01.determinism-audit.json"
SCENE_SNAPSHOT = VALIDATION_DIR / "coffee-machine_c2-r01.scene-semantics-snapshot.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def build_files() -> dict[str, Path]:
    files = {"blend": OUTPUTS["blend"], "scene_manifest": OUTPUTS["scene_manifest"]}
    for candidate in CANDIDATES:
        for orientation in ORIENTATIONS:
            for mode in ("greybox", "r2"):
                files[f"{mode}_master_{candidate}_{orientation}"] = OUTPUTS[f"{mode}_master_{candidate}_{orientation}"]
                files[f"{mode}_1x_{candidate}_{orientation}"] = OUTPUTS[f"{mode}_1x_{candidate}_{orientation}"]
    return files


def inventory() -> dict[str, dict[str, object]]:
    return {name: {"path": str(path), "bytes": path.stat().st_size, "sha256": sha256(path)} for name, path in build_files().items()}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("snapshot", "compare", "scene-snapshot", "scene-compare"))
    args = parser.parse_args()
    if args.mode == "snapshot":
        payload = {"schema_version": 1, "phase": "before-replay", "files": inventory()}
        SNAPSHOT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"snapshot": str(SNAPSHOT), "files": len(payload["files"])}, indent=2))
        return
    if args.mode == "scene-snapshot":
        path = OUTPUTS["saved_scene_inspection"]
        payload = {"path": str(path), "bytes": path.stat().st_size, "sha256": sha256(path), "payload": json.loads(path.read_text(encoding="utf-8"))}
        SCENE_SNAPSHOT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"scene_snapshot": str(SCENE_SNAPSHOT), "sha256": payload["sha256"]}, indent=2))
        return
    if args.mode == "scene-compare":
        report = json.loads(REPORT.read_text(encoding="utf-8"))
        before = json.loads(SCENE_SNAPSHOT.read_text(encoding="utf-8"))
        path = OUTPUTS["saved_scene_inspection"]
        after_payload = json.loads(path.read_text(encoding="utf-8"))
        semantic_equal = before["payload"] == after_payload
        report["saved_scene_semantic_replay"] = {
            "before_sha256": before["sha256"],
            "after_sha256": sha256(path),
            "json_semantics_identical": semantic_equal,
            "inspection_summary": after_payload["check_summary"],
        }
        report["summary"]["saved_scene_semantic_passed"] = semantic_equal and after_payload["check_summary"]["status"] == "pass"
        report["summary"]["status"] = "pass" if report["summary"]["render_status"] == "pass" and report["summary"]["saved_scene_semantic_passed"] else "fail"
        REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(report["summary"], indent=2))
        if report["summary"]["status"] != "pass":
            raise SystemExit(1)
        return
    before = json.loads(SNAPSHOT.read_text(encoding="utf-8"))["files"]
    after = inventory()
    comparisons = {
        name: {
            "path": after[name]["path"],
            "before_sha256": before[name]["sha256"],
            "after_sha256": after[name]["sha256"],
            "before_bytes": before[name]["bytes"],
            "after_bytes": after[name]["bytes"],
            "byte_identical": before[name]["sha256"] == after[name]["sha256"] and before[name]["bytes"] == after[name]["bytes"],
        }
        for name in before
    }
    render_records = {name: record for name, record in comparisons.items() if name not in ("blend", "scene_manifest")}
    render_passed = sum(record["byte_identical"] for record in render_records.values())
    summary = {
        "render_byte_identical_passed": render_passed,
        "render_total": len(render_records),
        "render_status": "pass" if render_passed == len(render_records) else "fail",
        "volatile_save_container_files": [name for name in ("blend", "scene_manifest") if not comparisons[name]["byte_identical"]],
        "saved_scene_semantic_passed": None,
        "status": "awaiting-scene-semantic-replay",
    }
    REPORT.write_text(json.dumps({"schema_version": 1, "replay_count": 1, "determinism_contract": "render-bytes-plus-saved-scene-semantics; Blender-container-bytes-observed-not-claimed-stable", "comparisons": comparisons, "summary": summary}, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))
    if summary["render_status"] != "pass":
        for name, record in comparisons.items():
            if name not in ("blend", "scene_manifest") and not record["byte_identical"]:
                print(f"CHANGED: {name}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
