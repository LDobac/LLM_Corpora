"""Inspect the saved C4-A Blender scene, PNGs, seams, and provenance."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from c4a_floor_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    FLOOR_CONTRACT,
    OUTPUTS,
    RUNTIME_BOUNDARY,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def close_pair(actual: list[float], expected: list[float], tolerance: float = 1e-4) -> bool:
    return all(math.isclose(float(left), float(right), abs_tol=tolerance) for left, right in zip(actual, expected))


def flatten_matrix(matrix: Any) -> list[float]:
    return [float(value) for row in matrix for value in row]


def project(scene: bpy.types.Scene, point: tuple[float, float, float]) -> list[float]:
    if bpy.context.window is not None:
        bpy.context.window.scene = scene
    bpy.context.view_layer.update()
    normalized = world_to_camera_view(scene, scene.camera, Vector(point))
    width, height = CAMERA_CONTRACT["full_render_pixels_4x"]
    return [float(normalized.x) * width, (1.0 - float(normalized.y)) * height]


def image_data(path: Path) -> tuple[int, int, array]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return width, height, pixels


def pixel_rgba_top_left(width: int, height: int, pixels: array, x: int, y_top: int) -> list[float]:
    x = min(max(x, 0), width - 1)
    y_top = min(max(y_top, 0), height - 1)
    y = height - 1 - y_top
    index = (y * width + x) * 4
    return [float(pixels[index + channel]) for channel in range(4)]


def alpha_report(path: Path) -> dict[str, Any]:
    width, height, pixels = image_data(path)
    visible: list[tuple[int, int]] = []
    opaque: list[tuple[int, int]] = []
    zero_alpha_rgb_max = 0.0
    for y in range(height):
        for x in range(width):
            index = (y * width + x) * 4
            alpha = float(pixels[index + 3])
            if alpha > 1.0 / 255.0:
                visible.append((x, y))
            if alpha >= 128.0 / 255.0:
                opaque.append((x, y))
            if alpha <= 1e-8:
                zero_alpha_rgb_max = max(zero_alpha_rgb_max, *(float(pixels[index + channel]) for channel in range(3)))

    def bounds(points: list[tuple[int, int]]) -> dict[str, int] | None:
        if not points:
            return None
        xs = [point[0] for point in points]
        ys = [point[1] for point in points]
        return {"x_min": min(xs), "x_max": max(xs), "y_min_bottom": min(ys), "y_max_bottom": max(ys)}

    visible_bounds = bounds(visible)
    opaque_bounds = bounds(opaque)
    corners = [
        pixel_rgba_top_left(width, height, pixels, 0, 0)[3],
        pixel_rgba_top_left(width, height, pixels, width - 1, 0)[3],
        pixel_rgba_top_left(width, height, pixels, 0, height - 1)[3],
        pixel_rgba_top_left(width, height, pixels, width - 1, height - 1)[3],
    ]
    return {
        "size": [width, height],
        "visible_pixel_count": len(visible),
        "opaque_pixel_count": len(opaque),
        "visible_bounds": visible_bounds,
        "opaque_bounds": opaque_bounds,
        "transparent_corners": all(alpha <= 1e-8 for alpha in corners),
        "corner_alpha": [round(alpha, 9) for alpha in corners],
        "zero_alpha_rgb_max": round(zero_alpha_rgb_max, 9),
        "not_clipped": bool(
            visible_bounds
            and visible_bounds["x_min"] > 0
            and visible_bounds["x_max"] < width - 1
            and visible_bounds["y_min_bottom"] > 0
            and visible_bounds["y_max_bottom"] < height - 1
        ),
    }


def crop_local_point(scene: bpy.types.Scene, measurement: dict[str, Any], point: tuple[float, float, float]) -> list[float]:
    full = project(scene, point)
    left, top = measurement["crop_top_left_4x"]
    return [(full[0] - left) / 4.0, (full[1] - top) / 4.0]


def seam_alpha_report(candidate_key: str, metadata: dict[str, Any]) -> dict[str, Any]:
    path = OUTPUTS[f"one_repeat_{candidate_key}"]
    width, height, pixels = image_data(path)
    scene = bpy.data.scenes[f"C4A_{candidate_key}_REPEAT_2X2"]
    measurement = metadata["candidates"][candidate_key]["measurements"]["repeat_2x2"]
    alpha_samples: list[float] = []
    for step in range(1, 40):
        value = step / 20.0
        for point in ((1.0, value, 0.0), (value, 1.0, 0.0)):
            local = crop_local_point(scene, measurement, point)
            sample = pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))
            alpha_samples.append(sample[3])
    center = crop_local_point(scene, measurement, (1.0, 1.0, 0.0))
    panel = crop_local_point(scene, measurement, (0.5, 0.5, 0.0))
    center_rgba = pixel_rgba_top_left(width, height, pixels, round(center[0]), round(center[1]))
    panel_rgba = pixel_rgba_top_left(width, height, pixels, round(panel[0]), round(panel[1]))
    center_luma = sum(center_rgba[:3]) / 3.0
    panel_luma = sum(panel_rgba[:3]) / 3.0
    return {
        "sample_count": len(alpha_samples),
        "minimum_alpha": round(min(alpha_samples), 9),
        "alpha_holes": sum(alpha < 128.0 / 255.0 for alpha in alpha_samples),
        "center_luma_linear": round(center_luma, 9),
        "panel_luma_linear": round(panel_luma, 9),
        "panel_minus_seam_luma": round(panel_luma - center_luma, 9),
    }


def record(checks: list[dict[str, Any]], name: str, passed: bool, details: Any) -> None:
    checks.append({"name": name, "passed": bool(passed), "details": details})


def main() -> None:
    checks: list[dict[str, Any]] = []
    metadata = json.loads(OUTPUTS["metadata"].read_text(encoding="utf-8"))
    record(checks, "saved-blend-path", Path(bpy.data.filepath).resolve() == OUTPUTS["blend"].resolve(), bpy.data.filepath)

    authority_hashes: dict[str, Any] = {}
    for authority_id, definition in AUTHORITY_INPUTS.items():
        path = definition.get("path")
        if path is None:
            authority_hashes[authority_id] = {"path": None, "status": "user-decision-no-file"}
            continue
        path = Path(path)
        actual_hash = sha256(path) if path.exists() else None
        expected_hash = definition.get("sha256_at_audit") or definition.get("sha256_at_approval")
        authority_hashes[authority_id] = {"path": str(path), "expected": expected_hash, "actual": actual_hash}
        record(checks, f"authority-{authority_id}-exists", path.exists(), str(path))
        record(checks, f"authority-{authority_id}-hash", actual_hash == expected_hash, authority_hashes[authority_id])

    required_outputs = [
        key for key in OUTPUTS if key not in {"validation", "provenance"}
    ]
    for output_id in required_outputs:
        record(checks, f"output-{output_id}-exists", Path(OUTPUTS[output_id]).exists(), str(OUTPUTS[output_id]))

    projection_reports: dict[str, Any] = {}
    alpha_reports: dict[str, Any] = {}
    seam_reports: dict[str, Any] = {}
    for candidate_key in CANDIDATES:
        single_scene = bpy.data.scenes.get(f"C4A_{candidate_key}_SINGLE")
        repeat_scene = bpy.data.scenes.get(f"C4A_{candidate_key}_REPEAT_2X2")
        record(checks, f"{candidate_key}-single-scene", single_scene is not None, f"C4A_{candidate_key}_SINGLE")
        record(checks, f"{candidate_key}-repeat-scene", repeat_scene is not None, f"C4A_{candidate_key}_REPEAT_2X2")
        for suffix, scene in (("single", single_scene), ("repeat", repeat_scene)):
            record(checks, f"{candidate_key}-{suffix}-ortho", scene.camera.data.type == "ORTHO", scene.camera.data.type)
            record(
                checks,
                f"{candidate_key}-{suffix}-ortho-scale",
                math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-5),
                scene.camera.data.ortho_scale,
            )
            record(checks, f"{candidate_key}-{suffix}-base-pass", bool(scene["base_surface_pass"]), scene["base_surface_pass"])
            record(checks, f"{candidate_key}-{suffix}-not-common-sort", not bool(scene["common_world_depth_participation"]), scene["common_world_depth_participation"])
            record(checks, f"{candidate_key}-{suffix}-no-engine-shadow", not bool(scene["engine_shadow_enabled"]), scene["engine_shadow_enabled"])
            record(checks, f"{candidate_key}-{suffix}-no-baked-shadow", not bool(scene["baked_floor_shadow"]), scene["baked_floor_shadow"])

        origin = project(single_scene, (0.0, 0.0, 0.0))
        x_axis = project(single_scene, (1.0, 0.0, 0.0))
        y_axis = project(single_scene, (0.0, 1.0, 0.0))
        basis_x = [x_axis[index] - origin[index] for index in range(2)]
        basis_y = [y_axis[index] - origin[index] for index in range(2)]
        measurement = metadata["candidates"][candidate_key]["measurements"]["single"]
        projected_vertices = [
            crop_local_point(single_scene, measurement, point)
            for point in ((1.0, 1.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 1.0, 0.0))
        ]
        projection_reports[candidate_key] = {
            "source_basis_4x": [[round(value, 6) for value in basis_x], [round(value, 6) for value in basis_y]],
            "projected_vertices_1x": [[round(value, 6) for value in point] for point in projected_vertices],
        }
        record(checks, f"{candidate_key}-basis-x", close_pair(basis_x, [128.0, -64.0]), basis_x)
        record(checks, f"{candidate_key}-basis-y", close_pair(basis_y, [-128.0, -64.0]), basis_y)
        expected_vertices = FLOOR_CONTRACT["projected_tile_vertices_pixels_1x"]
        record(
            checks,
            f"{candidate_key}-tile-vertices",
            all(close_pair(actual, expected, tolerance=0.05) for actual, expected in zip(projected_vertices, expected_vertices)),
            projection_reports[candidate_key],
        )

        alpha_reports[candidate_key] = {
            "single_1x": alpha_report(OUTPUTS[f"one_single_{candidate_key}"]),
            "repeat_2x2_1x": alpha_report(OUTPUTS[f"one_repeat_{candidate_key}"]),
            "single_master_4x": alpha_report(OUTPUTS[f"master_single_{candidate_key}"]),
        }
        for scale_id, report in alpha_reports[candidate_key].items():
            record(checks, f"{candidate_key}-{scale_id}-transparent-corners", report["transparent_corners"], report)
            record(checks, f"{candidate_key}-{scale_id}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
            record(checks, f"{candidate_key}-{scale_id}-not-clipped", report["not_clipped"], report)

        seam_reports[candidate_key] = seam_alpha_report(candidate_key, metadata)
        record(checks, f"{candidate_key}-repeat-seam-alpha-holes", seam_reports[candidate_key]["alpha_holes"] == 0, seam_reports[candidate_key])

    camera_a_single = bpy.data.scenes["C4A_A_SINGLE"].camera
    camera_b_single = bpy.data.scenes["C4A_B_SINGLE"].camera
    camera_a_repeat = bpy.data.scenes["C4A_A_REPEAT_2X2"].camera
    camera_b_repeat = bpy.data.scenes["C4A_B_REPEAT_2X2"].camera
    record(checks, "candidate-single-camera-matrix-invariant", close_pair(flatten_matrix(camera_a_single.matrix_world), flatten_matrix(camera_b_single.matrix_world)), "A/B single")
    record(checks, "candidate-repeat-camera-matrix-invariant", close_pair(flatten_matrix(camera_a_repeat.matrix_world), flatten_matrix(camera_b_repeat.matrix_world)), "A/B repeat")
    record(checks, "A-has-no-authored-seam-contrast", abs(seam_reports["A"]["panel_minus_seam_luma"]) <= 0.015, seam_reports["A"])
    record(checks, "B-has-authored-seam-contrast", seam_reports["B"]["panel_minus_seam_luma"] >= 0.02, seam_reports["B"])

    record(checks, "floor-shadow-disabled", not RUNTIME_BOUNDARY["shadow_enabled_for_floor_anchor"], RUNTIME_BOUNDARY)
    record(checks, "shared-world-depth-recorded-for-future-modules", DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"] == "shared-world-depth", DEPTH_OCCLUSION_CONTRACT)
    record(checks, "stable-tie-break-recorded", DEPTH_OCCLUSION_CONTRACT["tie_break"] == ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"], DEPTH_OCCLUSION_CONTRACT["tie_break"])
    record(checks, "S2-eight-ring-boundary-recorded", RUNTIME_BOUNDARY["S2_shadow_kernel_for_future_occludable_modules"]["ring_count"] == 8, RUNTIME_BOUNDARY)
    record(checks, "no-approved-output-path", all("work\\approved" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])
    record(checks, "no-runtime-output-path", all("assets\\runtime" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])

    failed = [check for check in checks if not check["passed"]]
    validation = {
        "schema_version": 1,
        "calibration_id": FLOOR_CONTRACT["calibration_id"],
        "status": "pass" if not failed else "fail",
        "technical_validation_only": True,
        "visual_approval": "pending-user-decision",
        "summary": {"passed": len(checks) - len(failed), "failed": len(failed), "total": len(checks)},
        "authority_hashes": authority_hashes,
        "projection": projection_reports,
        "alpha": alpha_reports,
        "repeat_seam": seam_reports,
        "checks": checks,
        "failed_checks": failed,
        "known_boundaries": [
            "neutral-greybox-only",
            "common-lookdev-R2-is-validation-input-not-production-material-authority",
            "runtime-package-and-registration-not-approved",
            "front-wall-cutaway-policy-future-user-gate",
            "C4-B-C-single-anchor-sufficiency-not-yet-tested",
        ],
    }
    OUTPUTS["validation"].write_text(json.dumps(validation, ensure_ascii=False, indent=2), encoding="utf-8")

    provenance_paths: dict[str, Path] = {
        "spec": HERE / "c4a_floor_spec.py",
        "spec_test": HERE / "test_c4a_floor_spec.py",
        "scene_test": HERE / "test_c4a_floor_scene.py",
        "builder": HERE / "build_c4a_floor_candidates.py",
        "validator": HERE / "validate_c4a_floor_candidates.py",
        "execution_brief": Path(OUTPUTS["execution_brief"]),
        "blend": Path(OUTPUTS["blend"]),
        "scene_manifest": Path(OUTPUTS["scene_manifest"]),
        "metadata": Path(OUTPUTS["metadata"]),
        "validation": Path(OUTPUTS["validation"]),
        "review_sheet": Path(OUTPUTS["review_sheet"]),
    }
    for candidate_key in CANDIDATES:
        for prefix in ("full_single", "master_single", "one_single", "full_repeat", "master_repeat", "one_repeat", "review_overlay"):
            provenance_paths[f"{prefix}_{candidate_key}"] = Path(OUTPUTS[f"{prefix}_{candidate_key}"])
    for authority_id, definition in AUTHORITY_INPUTS.items():
        if definition.get("path") is not None:
            provenance_paths[f"authority_{authority_id}"] = Path(definition["path"])
    provenance = {
        "schema_version": 1,
        "algorithm": "SHA-256",
        "self_hash_excluded": True,
        "files": {
            key: {"path": str(path), "sha256": sha256(path), "bytes": path.stat().st_size}
            for key, path in sorted(provenance_paths.items())
        },
    }
    OUTPUTS["provenance"].write_text(json.dumps(provenance, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"status": validation["status"], "summary": validation["summary"], "validation": str(OUTPUTS["validation"])}))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
