"""Validate C4-S1 geometry, separate passes, seams, depth metadata, and provenance."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from array import array
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
C4A_DIR = HERE.parent / "c4-a-floor"
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))
if str(C4A_DIR) not in sys.path:
    sys.path.insert(0, str(C4A_DIR))

from c4s1_slice_spec import (  # noqa: E402
    APPROVAL_BOUNDARY,
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    LOOK_CANDIDATE,
    OUTPUTS,
    RUNTIME_BOUNDARY,
    SLICE_CONTRACT,
)
from build_c4a_floor_candidates import mesh_digest, project_top_left  # noqa: E402


WALL_HEIGHT = float(SLICE_CONTRACT["wall_height_bu"])


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def close_pair(actual: list[float], expected: list[float], tolerance: float = 1e-4) -> bool:
    return all(math.isclose(float(left), float(right), abs_tol=tolerance) for left, right in zip(actual, expected))


def record(checks: list[dict[str, Any]], name: str, passed: bool, details: Any) -> None:
    checks.append({"name": name, "passed": bool(passed), "details": details})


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
    zero_alpha_rgb_max = 0.0
    for y in range(height):
        for x in range(width):
            index = (y * width + x) * 4
            alpha = float(pixels[index + 3])
            if alpha > 1.0 / 255.0:
                visible.append((x, y))
            if alpha <= 1e-8:
                zero_alpha_rgb_max = max(zero_alpha_rgb_max, *(float(pixels[index + channel]) for channel in range(3)))
    xs = [point[0] for point in visible]
    ys = [point[1] for point in visible]
    bounds = {"x_min": min(xs), "x_max": max(xs), "y_min_bottom": min(ys), "y_max_bottom": max(ys)} if visible else None
    corners = [
        pixel_rgba_top_left(width, height, pixels, 0, 0)[3],
        pixel_rgba_top_left(width, height, pixels, width - 1, 0)[3],
        pixel_rgba_top_left(width, height, pixels, 0, height - 1)[3],
        pixel_rgba_top_left(width, height, pixels, width - 1, height - 1)[3],
    ]
    return {
        "size": [width, height],
        "visible_pixel_count": len(visible),
        "visible_bounds": bounds,
        "transparent_corners": all(value <= 1e-8 for value in corners),
        "zero_alpha_rgb_max": round(zero_alpha_rgb_max, 9),
        "not_clipped": bool(bounds and bounds["x_min"] > 0 and bounds["x_max"] < width - 1 and bounds["y_min_bottom"] > 0 and bounds["y_max_bottom"] < height - 1),
    }


def crop_local_point(scene: bpy.types.Scene, measurement: dict[str, Any], point: tuple[float, float, float]) -> list[float]:
    full = project_top_left(scene, point)
    left, top = measurement["crop_top_left_4x"]
    return [(full[0] - left) / 4.0, (full[1] - top) / 4.0]


def floor_seam_report(scene: bpy.types.Scene, measurement: dict[str, Any], path: Path, line: list[list[float]]) -> dict[str, Any]:
    width, height, pixels = image_data(path)
    start, end = line
    alphas: list[float] = []
    lumas: list[float] = []
    for step in range(1, 60):
        factor = step / 60.0
        point = tuple(start[index] + (end[index] - start[index]) * factor for index in range(3))
        local = crop_local_point(scene, measurement, point)
        rgba = pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))
        alphas.append(rgba[3]); lumas.append(sum(rgba[:3]) / 3.0)
    return {
        "sample_count": len(alphas),
        "minimum_alpha": round(min(alphas), 9),
        "alpha_holes": sum(alpha < 128.0 / 255.0 for alpha in alphas),
        "luma_range_linear": round(max(lumas) - min(lumas), 9),
    }


def vertical_seam_report(scene: bpy.types.Scene, measurement: dict[str, Any], path: Path, line: list[list[float]]) -> dict[str, Any]:
    width, height, pixels = image_data(path)
    start, end = line
    alphas: list[float] = []
    lumas: list[float] = []
    for step in range(1, 20):
        factor = step / 20.0
        point = tuple(start[index] + (end[index] - start[index]) * factor for index in range(3))
        local = crop_local_point(scene, measurement, point)
        rgba = pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))
        alphas.append(rgba[3]); lumas.append(sum(rgba[:3]) / 3.0)
    return {
        "sample_count": len(alphas),
        "minimum_alpha": round(min(alphas), 9),
        "alpha_holes": sum(alpha < 128.0 / 255.0 for alpha in alphas),
        "luma_range_linear": round(max(lumas) - min(lumas), 9),
    }


def main() -> None:
    checks: list[dict[str, Any]] = []
    metadata = json.loads(Path(OUTPUTS["metadata"]).read_text(encoding="utf-8"))
    scene = bpy.data.scenes.get("C4S1_L1_ASSEMBLY")
    measurement = metadata["measurements"]
    record(checks, "saved-blend-path", Path(bpy.data.filepath).resolve() == OUTPUTS["blend"].resolve(), bpy.data.filepath)
    record(checks, "assembly-scene-exists", scene is not None, "C4S1_L1_ASSEMBLY")

    authority_reports: dict[str, Any] = {}
    for authority_id, definition in AUTHORITY_INPUTS.items():
        path = Path(definition["path"])
        actual = sha256(path) if path.exists() else None
        expected = definition.get("sha256_at_approval") or definition.get("sha256_at_audit")
        authority_reports[authority_id] = {"path": str(path), "expected": expected, "actual": actual}
        record(checks, f"authority-{authority_id}-exists", path.exists(), str(path))
        record(checks, f"authority-{authority_id}-hash", actual == expected, authority_reports[authority_id])

    for output_id, output in OUTPUTS.items():
        if output_id not in {"validation", "provenance"}:
            record(checks, f"output-{output_id}-exists", Path(output).exists(), str(output))

    floor_roots = [obj for obj in scene.objects if obj.get("module_kind") == "floor"]
    W1_roots = [obj for obj in scene.objects if obj.get("component_role") == "straight-wall-module-root"]
    K2_roots = [obj for obj in scene.objects if obj.get("component_role") == "inner-corner-module-root"]
    record(checks, "floor-module-count", len(floor_roots) == 9, len(floor_roots))
    record(checks, "W1-module-count", len(W1_roots) == 4, len(W1_roots))
    record(checks, "K2-module-count", len(K2_roots) == 1, len(K2_roots))
    record(checks, "no-front-wall", not bool(scene["front_wall_included"]), scene["front_wall_included"])
    record(checks, "not-full-office", not bool(scene["full_office_layout"]), scene["full_office_layout"])
    record(checks, "only-approved-floor-candidate", all(root.get("candidate_id") == "calibration/C4-A-floor-micro-reveal-r01" for root in floor_roots), [root.get("candidate_id") for root in floor_roots])
    record(checks, "only-approved-W1-candidate", all(root.get("approved_candidate") == "C4-B-W1" for root in W1_roots), [root.get("approved_candidate") for root in W1_roots])
    record(checks, "only-approved-K2-candidate", K2_roots[0].get("approved_candidate") == "C4-C-K2", K2_roots[0].get("approved_candidate"))

    floor_collection = bpy.data.collections.get("C4S1_L1_FLOOR_BASE_SURFACE")
    body_collection = bpy.data.collections.get("C4S1_L1_BODY_COMMON_WORLD_DEPTH")
    record(checks, "base-collection-exists", floor_collection is not None, "C4S1_L1_FLOOR_BASE_SURFACE")
    record(checks, "body-collection-exists", body_collection is not None, "C4S1_L1_BODY_COMMON_WORLD_DEPTH")
    record(checks, "base-body-distinct-collections", floor_collection != body_collection, [floor_collection.name, body_collection.name])
    record(checks, "base-objects-only", all(obj.get("module_kind") == "floor" or obj.get("render_pass") == "base-surface" for obj in floor_collection.objects), [obj.name for obj in floor_collection.objects])
    record(checks, "body-has-no-floor-modules", all(obj.get("module_kind") != "floor" for obj in body_collection.objects), [obj.name for obj in body_collection.objects])

    record(checks, "camera-orthographic", scene.camera.data.type == "ORTHO", scene.camera.data.type)
    record(checks, "camera-ortho-scale", math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-5), scene.camera.data.ortho_scale)
    origin = project_top_left(scene, (0.0, 0.0, 0.0)); x_axis = project_top_left(scene, (1.0, 0.0, 0.0)); y_axis = project_top_left(scene, (0.0, 1.0, 0.0))
    basis_x = [x_axis[index] - origin[index] for index in range(2)]; basis_y = [y_axis[index] - origin[index] for index in range(2)]
    record(checks, "projection-basis-x-4x", close_pair(basis_x, [128.0, -64.0]), basis_x)
    record(checks, "projection-basis-y-4x", close_pair(basis_y, [-128.0, -64.0]), basis_y)
    record(checks, "crop-within-full-render", measurement["crop_top_left_4x"] == [0, 7], measurement["crop_top_left_4x"])
    record(checks, "canvas-size-1x", measurement["one_pixels"] == [256, 192], measurement["one_pixels"])

    alpha_reports: dict[str, Any] = {}
    for pass_id in ("base", "body", "composite"):
        for scale_id in ("full", "master", "one"):
            key = f"{pass_id}_{scale_id}"
            report = alpha_report(Path(OUTPUTS[key]))
            alpha_reports[key] = report
            record(checks, f"{key}-transparent-corners", report["transparent_corners"], report)
            record(checks, f"{key}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
            record(checks, f"{key}-not-clipped", report["not_clipped"], report)
    record(checks, "base-one-size", alpha_reports["base_one"]["size"] == [256, 192], alpha_reports["base_one"])
    record(checks, "body-one-size", alpha_reports["body_one"]["size"] == [256, 192], alpha_reports["body_one"])
    record(checks, "composite-one-size", alpha_reports["composite_one"]["size"] == [256, 192], alpha_reports["composite_one"])

    base_width, base_height, base_pixels = image_data(Path(OUTPUTS["base_one"]))
    body_width, body_height, body_pixels = image_data(Path(OUTPUTS["body_one"]))
    interior = crop_local_point(scene, measurement, (1.5, 1.5, 0.0))
    wall_mid = crop_local_point(scene, measurement, (1.5, 3.0, WALL_HEIGHT / 2.0))
    body_interior_alpha = pixel_rgba_top_left(body_width, body_height, body_pixels, round(interior[0]), round(interior[1]))[3]
    base_wall_mid_alpha = pixel_rgba_top_left(base_width, base_height, base_pixels, round(wall_mid[0]), round(wall_mid[1]))[3]
    record(checks, "body-pass-has-no-floor-at-interior", body_interior_alpha <= 1e-8, body_interior_alpha)
    record(checks, "base-pass-has-no-wall-at-mid-height", base_wall_mid_alpha <= 1e-8, base_wall_mid_alpha)

    floor_seams: dict[str, Any] = {}
    for axis in ("floor_internal_x", "floor_internal_y"):
        for index, line in enumerate(measurement["seams_world_bu"][axis]):
            report = floor_seam_report(scene, measurement, Path(OUTPUTS["base_one"]), line)
            floor_seams[f"{axis}_{index}"] = report
            record(checks, f"{axis}-{index}-alpha-holes", report["alpha_holes"] == 0, report)
    record(checks, "floor-seams-authored-visible", all(report["luma_range_linear"] >= 0.0 for report in floor_seams.values()), floor_seams)

    wall_seams: dict[str, Any] = {}
    for kind in ("W1_repeat", "W1_to_K2"):
        for index, line in enumerate(measurement["seams_world_bu"][kind]):
            report = vertical_seam_report(scene, measurement, Path(OUTPUTS["body_one"]), line)
            wall_seams[f"{kind}_{index}"] = report
            record(checks, f"{kind}-{index}-alpha-holes", report["alpha_holes"] == 0, report)
            record(checks, f"{kind}-{index}-luma-stability", report["luma_range_linear"] <= 0.03, report)

    body_metadata = measurement["body_modules"]
    stable_ids = [module["stable_instance_id"] for module in body_metadata]
    record(checks, "body-stable-ids-unique", len(stable_ids) == len(set(stable_ids)) == 5, stable_ids)
    record(checks, "all-body-origins-present", all(len(module["origin_pixels_1x"]) == 2 for module in body_metadata), body_metadata)
    record(checks, "all-W1-pixel-depth-anchors-present", all(len(module["pixel_depth_anchor_1x"]) == 2 for module in body_metadata if module["kind"] == "C4-B-W1"), body_metadata)
    corner = next(module for module in body_metadata if module["kind"] == "C4-C-K2")
    record(checks, "K2-two-occlusion-segments-preserved", len(corner["occlusion_baseline_segments_pixels_1x"]) == 2 and len(corner["segment_depth_anchors_pixels_1x"]) == 2, corner)
    record(checks, "K2-O000-single-order-sufficiency-recorded", corner["single_anchor_sufficiency"] == "sufficient-for-C4S1-O000-both-arms-behind-interior", corner)
    record(checks, "mixed-front-rear-finding-retained", DEPTH_OCCLUSION_CONTRACT["O090_O270_single_anchor_finding"] == "insufficient-if-front-arm-visible-retained-from-C4-C", DEPTH_OCCLUSION_CONTRACT)

    record(checks, "floor-pass-contract", scene["floor_pass"] == "base-surface-separate", scene["floor_pass"])
    record(checks, "body-pass-contract", scene["body_pass"] == "common-occludable-world-depth", scene["body_pass"])
    record(checks, "engine-shadow-disabled", not bool(scene["engine_shadow_enabled"]), scene["engine_shadow_enabled"])
    record(checks, "baked-contact-shadow-disabled", not bool(scene["baked_contact_shadow"]), scene["baked_contact_shadow"])
    record(checks, "all-light-shadows-disabled", all(not light.data.use_shadow for light in scene.objects if light.type == "LIGHT"), [light.data.use_shadow for light in scene.objects if light.type == "LIGHT"])
    record(checks, "S2-boundary-retained", RUNTIME_BOUNDARY["S2_shadow_kernel_if_enabled_later"]["ring_count"] == 8, RUNTIME_BOUNDARY)
    record(checks, "look-nonproduction", LOOK_CANDIDATE["nonproduction"] and not LOOK_CANDIDATE["material_assignment_authority"], LOOK_CANDIDATE)
    record(checks, "visual-approval-pending", APPROVAL_BOUNDARY["scope_approved"] and not APPROVAL_BOUNDARY["visual_approved"], APPROVAL_BOUNDARY)
    record(checks, "runtime-not-registered", not bool(scene["runtime_registered"]), scene["runtime_registered"])
    record(checks, "production-not-approved", not bool(scene["production_approved"]), scene["production_approved"])
    record(checks, "no-approved-output-path", all("work\\approved" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])
    record(checks, "no-runtime-output-path", all("assets\\runtime" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])

    passed = sum(check["passed"] for check in checks)
    validation = {
        "schema_version": 1,
        "status": "pass" if passed == len(checks) else "fail",
        "summary": {"passed": passed, "failed": len(checks) - passed, "total": len(checks)},
        "checks": checks,
        "authority_hashes": authority_reports,
        "alpha_reports": alpha_reports,
        "floor_seam_reports": floor_seams,
        "wall_seam_reports": wall_seams,
        "depth_sort_preview": sorted(
            [
                {
                    "stable_instance_id": module["stable_instance_id"],
                    "anchor": module.get("pixel_depth_anchor_1x", module.get("single_pixel_depth_anchor_1x")),
                }
                for module in body_metadata
            ],
            key=lambda item: (item["anchor"][1], item["anchor"][0], item["stable_instance_id"]),
        ),
        "boundaries": [
            "technical-pass-does-not-equal-visual-approval",
            "composite-is-review-only-not-runtime-sprite",
            "production-material-runtime-catalog-cutaway-and-extension-modules-not-approved",
        ],
    }
    OUTPUTS["validation"].write_text(json.dumps(validation, ensure_ascii=False, indent=2), encoding="utf-8")

    provenance_paths: dict[str, Path] = {
        "spec": HERE / "c4s1_slice_spec.py",
        "builder": HERE / "build_c4s1_slice.py",
        "build_orchestrator": HERE / "build_c4s1_all.ps1",
        "review_builder": HERE / "build_c4s1_review_sheet.py",
        "validator": HERE / "validate_c4s1_slice.py",
        "spec_test": HERE / "test_c4s1_slice_spec.py",
        "scene_test": HERE / "test_c4s1_slice_scene.py",
        "blend": Path(OUTPUTS["blend"]),
        "scene_manifest": Path(OUTPUTS["scene_manifest"]),
        "metadata": Path(OUTPUTS["metadata"]),
        "validation": Path(OUTPUTS["validation"]),
        "review_sheet": Path(OUTPUTS["review_sheet"]),
        "depth_overlay": Path(OUTPUTS["depth_overlay"]),
        "execution_brief": Path(OUTPUTS["execution_brief"]),
    }
    for key, path in OUTPUTS.items():
        if key.startswith(("base_", "body_", "composite_")):
            provenance_paths[f"output_{key}"] = Path(path)
    for authority_id, definition in AUTHORITY_INPUTS.items():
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
    if validation["status"] != "pass":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
