"""Validate the final R1 facility-combination design-slice evidence."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import bpy


HERE = Path(__file__).resolve().parent
STEM = "facility-combination_c4-design-slice_R1"
EXPECTED_SCENES = {
    "B_R1_FULL_WALL",
    "B_R1_CUTAWAY",
    "B_R1_FOOTPRINT_OVERLAY",
    "B_R1_ORIGIN_DEPTH_ORDER_OVERLAY",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


checks = []


def check(name: str, condition: bool, detail: object) -> None:
    checks.append({"name": name, "pass": bool(condition), "detail": detail})
    if not condition:
        raise AssertionError(f"{name}: {detail}")


check("scene_set", set(bpy.data.scenes.keys()) == EXPECTED_SCENES, sorted(bpy.data.scenes.keys()))

for scene in bpy.data.scenes:
    check(f"{scene.name}.camera_ortho", scene.camera is not None and scene.camera.data.type == "ORTHO", None)
    check(
        f"{scene.name}.camera_scale",
        abs(float(scene.camera.data.ortho_scale) - 5.65685424949238) < 1e-5,
        float(scene.camera.data.ortho_scale),
    )
    check(f"{scene.name}.tile_basis", list(scene["tile_pixels_1x"]) == [64, 32], list(scene["tile_pixels_1x"]))
    check(f"{scene.name}.runtime_off", scene["runtime_registered"] is False and scene["catalog_registered"] is False, None)
    floors = [obj for obj in scene.objects if obj.type == "MESH" and obj.get("module_id") == "floor-b"]
    check(f"{scene.name}.floor_B_4x4", len(floors) == 32, len(floors))

full = bpy.data.scenes["B_R1_FULL_WALL"]
cut = bpy.data.scenes["B_R1_CUTAWAY"]
full_front = next(obj for obj in full.objects if obj.name.startswith("Front_W1_ordinary_3-tile_segment"))
cut_front = next(obj for obj in cut.objects if obj.name.startswith("Front_W1_ordinary_3-tile_segment"))
check("full_front_W1_height", abs(float(full_front.dimensions.z) - 1.62) < 1e-5, float(full_front.dimensions.z))
check("cut_front_W1_height", abs(float(cut_front.dimensions.z) - 0.46) < 1e-5, float(cut_front.dimensions.z))
check("front_W1_same_xy", all(abs(float(full_front.dimensions[index] - cut_front.dimensions[index])) < 1e-5 for index in (0, 1)), [list(full_front.dimensions), list(cut_front.dimensions)])

for module_id in ("D1_fixed", "N1_fixed", "inner-corner-k2", "E1_external_corner", "CAP1_endcap"):
    members = [obj for obj in cut.objects if obj.type == "MESH" and obj.get("module_id") == module_id]
    check(f"{module_id}.present", bool(members), len(members))
    check(f"{module_id}.full_height", max(float(obj.dimensions.z) for obj in members) >= 1.619, max(float(obj.dimensions.z) for obj in members))

manifest_path = HERE / "data" / f"{STEM}.manifest.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
for source_path, expected_hash in manifest["source_hashes"].items():
    actual_hash = sha256(Path(source_path))
    check(f"source_unchanged::{Path(source_path).name}", actual_hash == expected_hash, actual_hash)

diff = manifest["actual_1x_full_vs_cutaway_diff"]
check("actual_1x_diff_visible", diff["changed_fraction"] >= 0.10, diff)
check("actual_1x_diff_bounded", diff["changed_fraction"] < 0.20, diff)

sheet = HERE / "renders" / f"{STEM}_direct-comparison-sheet.png"
check("direct_comparison_sheet_exists", sheet.exists() and sheet.stat().st_size > 0, str(sheet))

result = {
    "status": "PASS",
    "passed": len(checks),
    "failed": 0,
    "checks": checks,
    "note": "Design-slice validation only; no production pixel/runtime authority promoted.",
}
(HERE / "data" / f"{STEM}.validation.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({"status": "PASS", "checks": len(checks)}))
