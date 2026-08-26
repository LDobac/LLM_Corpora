"""Replay the C3 build and prove render-byte and saved-scene semantic determinism."""

from __future__ import annotations

import hashlib
import json
import subprocess
from pathlib import Path

from c3_compact_rack_spec import CANDIDATES, ORIENTATIONS, OUTPUTS, VALIDATION_DIR


HERE = Path(__file__).resolve().parent
BLENDER = Path("C:/Program Files/Blender Foundation/Blender 5.1/blender.exe")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def render_paths() -> list[Path]:
    return [
        OUTPUTS[f"{mode}_{scale}_{candidate}_{orientation}"]
        for candidate in CANDIDATES
        for orientation in ORIENTATIONS
        for mode in ("greybox", "r2")
        for scale in ("master", "1x")
    ]


def semantic_snapshot() -> dict:
    inspection = json.loads(OUTPUTS["saved_scene_inspection"].read_text(encoding="utf-8"))
    return {
        "camera_matrix_world": inspection["camera_matrix_world"],
        "collections": inspection["collections"],
        "pair_local_equal": inspection["pair_local_equal"],
        "pair_mesh_equal": inspection["pair_mesh_equal"],
    }


def run(command: list[str]) -> None:
    completed = subprocess.run(command, cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if completed.returncode != 0:
        raise RuntimeError(f"Command failed ({completed.returncode}): {' '.join(command)}\n{completed.stdout}\n{completed.stderr}")


def main() -> None:
    paths = render_paths()
    before = {str(path): sha256(path) for path in paths}
    before_semantics = semantic_snapshot()
    run([str(BLENDER), "--background", "--factory-startup", "--python", "build_c3_compact_rack.py"])
    run([str(BLENDER), "--background", str(OUTPUTS["blend"]), "--python", "inspect_c3_saved_scene.py"])
    after = {str(path): sha256(path) for path in paths}
    after_semantics = semantic_snapshot()
    comparisons = {path: {"before": digest, "after": after[path], "byte_identical": digest == after[path]} for path, digest in before.items()}
    render_passed = sum(item["byte_identical"] for item in comparisons.values())
    semantic_equal = before_semantics == after_semantics
    report = {
        "schema_version": 1,
        "blender": str(BLENDER),
        "method": "same-build-script-clean-factory-startup-full-replay",
        "render_comparisons": comparisons,
        "saved_scene_semantic_identical": semantic_equal,
        "summary": {
            "render_byte_identical_passed": render_passed,
            "render_total": len(comparisons),
            "render_status": "pass" if render_passed == len(comparisons) else "fail",
            "saved_scene_semantic_passed": semantic_equal,
            "status": "pass" if render_passed == len(comparisons) and semantic_equal else "fail",
        },
    }
    VALIDATION_DIR.mkdir(parents=True, exist_ok=True)
    path = VALIDATION_DIR / "compact-rack_c3-r01.determinism-audit.json"
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if report["summary"]["status"] != "pass":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
