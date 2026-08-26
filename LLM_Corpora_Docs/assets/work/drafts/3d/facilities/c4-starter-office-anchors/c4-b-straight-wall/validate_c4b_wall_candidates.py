"""Validate saved C4-B scenes, raster anchors, repeats, and provenance."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
C4A_DIR = HERE.parent / "c4-a-floor"
for module_dir in (HERE, C4A_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c4b_wall_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    DEPTH_OCCLUSION_CONTRACT,
    ORIENTATIONS,
    OUTPUTS,
    RUNTIME_BOUNDARY,
    WALL_CONTRACT,
)
from build_c4a_floor_candidates import mesh_digest  # noqa: E402
from validate_c4a_floor_candidates import (  # noqa: E402
    alpha_report,
    close_pair,
    crop_local_point,
    image_data,
    pixel_rgba_top_left,
    project,
    sha256,
)


def scene_name(candidate: str, orientation: str, repeat: bool) -> str:
    return f"C4B_{candidate}_{orientation}_{'REPEAT_2' if repeat else 'SINGLE'}"


def wall_object(scene: bpy.types.Scene) -> bpy.types.Object:
    return next(obj for obj in scene.objects if obj.get("component_role") == "straight-wall-body")


def root_objects(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return sorted(
        (obj for obj in scene.objects if obj.get("component_role") == "straight-wall-module-root"),
        key=lambda obj: obj["stable_instance_id"],
    )


def record(checks: list[dict[str, Any]], name: str, passed: bool, details: Any) -> None:
    checks.append({"name": name, "passed": bool(passed), "details": details})


def geometry_extent(mesh: bpy.types.Mesh) -> dict[str, float]:
    return {
        axis: max(getattr(vertex.co, axis) for vertex in mesh.vertices) - min(getattr(vertex.co, axis) for vertex in mesh.vertices)
        for axis in ("x", "y", "z")
    }


def sample_rgba_at_world(
    scene: bpy.types.Scene,
    measurement: dict[str, Any],
    path: Path,
    point: tuple[float, float, float],
) -> list[float]:
    width, height, pixels = image_data(path)
    local = crop_local_point(scene, measurement, point)
    return pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))


def repeat_seam_report(
    candidate_key: str,
    orientation_key: str,
    metadata: dict[str, Any],
) -> dict[str, Any]:
    scene = bpy.data.scenes[scene_name(candidate_key, orientation_key, True)]
    measurement = metadata["candidates"][candidate_key]["orientations"][orientation_key]["measurements"]["repeat_2"]
    path = Path(OUTPUTS[f"one_repeat_{candidate_key}_{orientation_key}"])
    width, height, pixels = image_data(path)
    wall_height = CANDIDATES[candidate_key]["wall_height_bu"]
    alphas: list[float] = []
    for step in range(1, 20):
        z = wall_height * step / 20.0
        local = crop_local_point(scene, measurement, (1.0, 1.0, z))
        alphas.append(pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))[3])

    if orientation_key == "O000":
        points = [(0.9, 1.0, wall_height * 0.55), (1.0, 1.0, wall_height * 0.55), (1.1, 1.0, wall_height * 0.55)]
    else:
        points = [(1.0, 0.9, wall_height * 0.55), (1.0, 1.0, wall_height * 0.55), (1.0, 1.1, wall_height * 0.55)]
    lumas: list[float] = []
    for point in points:
        local = crop_local_point(scene, measurement, point)
        rgba = pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))
        lumas.append(sum(rgba[:3]) / 3.0)
    return {
        "sample_count": len(alphas),
        "minimum_alpha": round(min(alphas), 9),
        "alpha_holes": sum(alpha < 128.0 / 255.0 for alpha in alphas),
        "mid_height_luma_samples_linear": [round(value, 9) for value in lumas],
        "mid_height_luma_range_linear": round(max(lumas) - min(lumas), 9),
    }


def main() -> None:
    checks: list[dict[str, Any]] = []
    metadata = json.loads(Path(OUTPUTS["metadata"]).read_text(encoding="utf-8"))
    record(checks, "saved-blend-path", Path(bpy.data.filepath).resolve() == OUTPUTS["blend"].resolve(), bpy.data.filepath)

    authority_hashes: dict[str, Any] = {}
    for authority_id, definition in AUTHORITY_INPUTS.items():
        path_value = definition.get("path")
        if path_value is None:
            authority_hashes[authority_id] = {"path": None, "status": "user-decision-no-file"}
            continue
        path = Path(path_value)
        actual_hash = sha256(path) if path.exists() else None
        expected_hash = definition.get("sha256_at_audit") or definition.get("sha256_at_approval")
        authority_hashes[authority_id] = {"path": str(path), "expected": expected_hash, "actual": actual_hash}
        record(checks, f"authority-{authority_id}-exists", path.exists(), str(path))
        record(checks, f"authority-{authority_id}-hash", actual_hash == expected_hash, authority_hashes[authority_id])

    for output_id, path in OUTPUTS.items():
        if output_id not in {"validation", "provenance"}:
            record(checks, f"output-{output_id}-exists", Path(path).exists(), str(path))

    projection: dict[str, Any] = {}
    alpha: dict[str, Any] = {}
    repeats: dict[str, Any] = {}
    expected_boundary_pixels = {
        "O000": [[32.0, 124.0], [64.0, 108.0]],
        "O090": [[64.0, 108.0], [96.0, 124.0]],
    }
    expected_depth_pixels = {"O000": [32.0, 124.0], "O090": [96.0, 124.0]}

    for candidate_key, candidate in CANDIDATES.items():
        alpha[candidate_key] = {}
        repeats[candidate_key] = {}
        single_meshes: dict[str, bpy.types.Mesh] = {}
        for orientation_key, orientation in ORIENTATIONS.items():
            single = bpy.data.scenes.get(scene_name(candidate_key, orientation_key, False))
            repeat = bpy.data.scenes.get(scene_name(candidate_key, orientation_key, True))
            record(checks, f"{candidate_key}-{orientation_key}-single-scene", single is not None, scene_name(candidate_key, orientation_key, False))
            record(checks, f"{candidate_key}-{orientation_key}-repeat-scene", repeat is not None, scene_name(candidate_key, orientation_key, True))

            for suffix, scene in (("single", single), ("repeat", repeat)):
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-ortho", scene.camera.data.type == "ORTHO", scene.camera.data.type)
                record(
                    checks,
                    f"{candidate_key}-{orientation_key}-{suffix}-ortho-scale",
                    math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-7),
                    scene.camera.data.ortho_scale,
                )
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-common-world-depth", bool(scene["common_world_depth_participation"]), scene["common_world_depth_participation"])
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-no-engine-shadow", not bool(scene["engine_shadow_enabled"]), scene["engine_shadow_enabled"])
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-no-baked-shadow", not bool(scene["baked_contact_shadow"]), scene["baked_contact_shadow"])
                lights = [obj for obj in scene.objects if obj.type == "LIGHT"]
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-three-lights", len(lights) == 3, [obj.name for obj in lights])
                record(checks, f"{candidate_key}-{orientation_key}-{suffix}-review-shadows-disabled", all(not light.data.use_shadow for light in lights), [light.data.use_shadow for light in lights])

            single_wall = wall_object(single)
            single_meshes[orientation_key] = single_wall.data
            extent = geometry_extent(single_wall.data)
            record(checks, f"{candidate_key}-{orientation_key}-length", math.isclose(extent["x"], 1.0, abs_tol=1e-7), extent)
            record(
                checks,
                f"{candidate_key}-{orientation_key}-thickness",
                math.isclose(extent["y"], WALL_CONTRACT["shared_wall_thickness_bu_proposal"], abs_tol=1e-7),
                extent,
            )
            record(checks, f"{candidate_key}-{orientation_key}-height", math.isclose(extent["z"], candidate["wall_height_bu"], abs_tol=1e-7), extent)
            roots = root_objects(single)
            record(checks, f"{candidate_key}-{orientation_key}-single-root-count", len(roots) == 1, [root.name for root in roots])
            rotation_delta = roots[0].rotation_euler.z - math.radians(orientation["root_rotation_z_degrees"])
            record(
                checks,
                f"{candidate_key}-{orientation_key}-root-rigid-rotation",
                math.isclose(math.sin(rotation_delta), 0.0, abs_tol=1e-6) and math.isclose(math.cos(rotation_delta), 1.0, abs_tol=1e-6),
                math.degrees(roots[0].rotation_euler.z),
            )
            record(checks, f"{candidate_key}-{orientation_key}-unit-root-scale", close_pair(list(roots[0].scale), [1.0, 1.0, 1.0]), list(roots[0].scale))

            origin_full = project(single, (0.5, 0.5, 0.0))
            x_axis_full = project(single, (1.5, 0.5, 0.0))
            y_axis_full = project(single, (0.5, 1.5, 0.0))
            z_axis_full = project(single, (0.5, 0.5, 1.0))
            basis_x = [x_axis_full[index] - origin_full[index] for index in range(2)]
            basis_y = [y_axis_full[index] - origin_full[index] for index in range(2)]
            z_height_pixels_1x = (origin_full[1] - z_axis_full[1]) / 4.0
            record(checks, f"{candidate_key}-{orientation_key}-basis-x", close_pair(basis_x, [128.0, -64.0]), basis_x)
            record(checks, f"{candidate_key}-{orientation_key}-basis-y", close_pair(basis_y, [-128.0, -64.0]), basis_y)

            measured = metadata["candidates"][candidate_key]["orientations"][orientation_key]["measurements"]["single"]
            record(
                checks,
                f"{candidate_key}-{orientation_key}-origin-alignment",
                close_pair(measured["pixel_authoritative_origin_1x"], WALL_CONTRACT["single_origin_pixels_1x_alignment_target"], tolerance=0.05),
                measured["pixel_authoritative_origin_1x"],
            )
            record(
                checks,
                f"{candidate_key}-{orientation_key}-boundary-segment",
                all(close_pair(actual, expected, tolerance=0.05) for actual, expected in zip(measured["boundary_contact_segment_pixels_1x"], expected_boundary_pixels[orientation_key])),
                measured["boundary_contact_segment_pixels_1x"],
            )
            record(
                checks,
                f"{candidate_key}-{orientation_key}-pixel-depth-anchor",
                close_pair(measured["pixel_depth_anchor_1x"], expected_depth_pixels[orientation_key], tolerance=0.05),
                measured["pixel_depth_anchor_1x"],
            )
            endpoint_y = [point[1] for point in measured["boundary_contact_segment_pixels_1x"]]
            record(checks, f"{candidate_key}-{orientation_key}-depth-is-near-endpoint", math.isclose(measured["pixel_depth_anchor_1x"][1], max(endpoint_y), abs_tol=0.05), endpoint_y)
            record(
                checks,
                f"{candidate_key}-{orientation_key}-projected-height",
                math.isclose(measured["projected_wall_height_pixels_1x"], candidate["wall_height_bu"] * z_height_pixels_1x, abs_tol=0.05),
                {"actual": measured["projected_wall_height_pixels_1x"], "expected": candidate["wall_height_bu"] * z_height_pixels_1x},
            )
            projection[f"{candidate_key}_{orientation_key}"] = {
                "source_basis_4x": [[round(value, 6) for value in basis_x], [round(value, 6) for value in basis_y]],
                "vertical_pixels_per_BU_1x": round(z_height_pixels_1x, 6),
                "origin_1x": measured["pixel_authoritative_origin_1x"],
                "depth_anchor_1x": measured["pixel_depth_anchor_1x"],
                "boundary_1x": measured["boundary_contact_segment_pixels_1x"],
                "vertical_interval_1x": measured["occlusion_vertical_interval_pixels_1x"],
            }

            alpha[candidate_key][orientation_key] = {}
            for scale_id, output_key in (
                ("body_single_1x", f"one_single_{candidate_key}_{orientation_key}"),
                ("body_single_master_4x", f"master_single_{candidate_key}_{orientation_key}"),
                ("body_repeat_1x", f"one_repeat_{candidate_key}_{orientation_key}"),
                ("composite_single_1x", f"one_composite_single_{candidate_key}_{orientation_key}"),
                ("composite_repeat_1x", f"one_composite_repeat_{candidate_key}_{orientation_key}"),
            ):
                report = alpha_report(Path(OUTPUTS[output_key]))
                alpha[candidate_key][orientation_key][scale_id] = report
                record(checks, f"{candidate_key}-{orientation_key}-{scale_id}-transparent-corners", report["transparent_corners"], report)
                record(checks, f"{candidate_key}-{orientation_key}-{scale_id}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
                record(checks, f"{candidate_key}-{orientation_key}-{scale_id}-not-clipped", report["not_clipped"], report)

            body_path = Path(OUTPUTS[f"one_single_{candidate_key}_{orientation_key}"])
            composite_path = Path(OUTPUTS[f"one_composite_single_{candidate_key}_{orientation_key}"])
            floor_point = (0.5, 0.25, 0.0)
            body_floor_rgba = sample_rgba_at_world(single, measured, body_path, floor_point)
            composite_floor_rgba = sample_rgba_at_world(single, measured, composite_path, floor_point)
            record(checks, f"{candidate_key}-{orientation_key}-body-excludes-floor", body_floor_rgba[3] <= 1e-8, body_floor_rgba)
            record(checks, f"{candidate_key}-{orientation_key}-composite-includes-floor", composite_floor_rgba[3] >= 128.0 / 255.0, composite_floor_rgba)
            record(
                checks,
                f"{candidate_key}-{orientation_key}-body-composite-distinct",
                sha256(body_path) != sha256(composite_path),
                {"body": sha256(body_path), "composite": sha256(composite_path)},
            )

            repeat_roots = root_objects(repeat)
            record(checks, f"{candidate_key}-{orientation_key}-repeat-root-count", len(repeat_roots) == 2, [root.name for root in repeat_roots])
            separation = (repeat_roots[1].location - repeat_roots[0].location).length
            record(checks, f"{candidate_key}-{orientation_key}-repeat-root-separation", math.isclose(separation, 1.0, abs_tol=1e-7), separation)
            repeats[candidate_key][orientation_key] = repeat_seam_report(candidate_key, orientation_key, metadata)
            record(checks, f"{candidate_key}-{orientation_key}-repeat-alpha-holes", repeats[candidate_key][orientation_key]["alpha_holes"] == 0, repeats[candidate_key][orientation_key])
            record(checks, f"{candidate_key}-{orientation_key}-repeat-luma-continuity", repeats[candidate_key][orientation_key]["mid_height_luma_range_linear"] <= 0.03, repeats[candidate_key][orientation_key])

        record(checks, f"{candidate_key}-same-source-mesh-data", single_meshes["O000"] is single_meshes["O090"], [mesh.name for mesh in single_meshes.values()])
        record(
            checks,
            f"{candidate_key}-same-source-mesh-digest",
            mesh_digest(wall_object(bpy.data.scenes[scene_name(candidate_key, "O000", False)]))
            == mesh_digest(wall_object(bpy.data.scenes[scene_name(candidate_key, "O090", False)])),
            metadata["candidates"][candidate_key]["canonical_mesh_sha256"],
        )

    record(checks, "candidate-only-height-differs", CANDIDATES["W1"]["wall_height_bu"] != CANDIDATES["W2"]["wall_height_bu"], CANDIDATES)
    record(checks, "shared-thickness-recorded", WALL_CONTRACT["shared_wall_thickness_bu_proposal"] == 0.18, WALL_CONTRACT)
    record(checks, "floor-B-approval-recorded", WALL_CONTRACT["floor_regression_input"]["approval_status"] == "scoped-visual-approved", WALL_CONTRACT["floor_regression_input"])
    record(checks, "shared-world-depth-recorded", DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"] == "shared-world-depth", DEPTH_OCCLUSION_CONTRACT)
    record(checks, "stable-tie-break-recorded", DEPTH_OCCLUSION_CONTRACT["tie_break"] == ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"], DEPTH_OCCLUSION_CONTRACT)
    record(checks, "class-band-prohibited", DEPTH_OCCLUSION_CONTRACT["class_band_policy"] == "prohibited", DEPTH_OCCLUSION_CONTRACT)
    record(checks, "single-anchor-sufficiency-pending", DEPTH_OCCLUSION_CONTRACT["single_anchor_sufficiency"].startswith("pending"), DEPTH_OCCLUSION_CONTRACT)
    record(checks, "S2-eight-ring-boundary-recorded", RUNTIME_BOUNDARY["S2_shadow_kernel"]["ring_count"] == 8, RUNTIME_BOUNDARY)
    record(checks, "no-approved-output-path", all("work\\approved" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])
    record(checks, "no-runtime-output-path", all("assets\\runtime" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])

    failed = [check for check in checks if not check["passed"]]
    validation = {
        "schema_version": 1,
        "calibration_id": WALL_CONTRACT["calibration_id"],
        "status": "pass" if not failed else "fail",
        "technical_validation_only": True,
        "visual_approval": "pending-user-decision",
        "summary": {"passed": len(checks) - len(failed), "failed": len(failed), "total": len(checks)},
        "authority_hashes": authority_hashes,
        "projection_depth_occlusion": projection,
        "alpha_pass_separation": alpha,
        "repeat_seam": repeats,
        "checks": checks,
        "failed_checks": failed,
        "known_boundaries": [
            "neutral-greybox-only",
            "common-R2-facility-coupon-is-nonproduction-scale-input",
            "shared-0.18-BU-thickness-is-pending-this-visual-gate",
            "production-material-and-runtime-package-not-approved",
            "single-anchor-sufficiency-pending-C4-assembly",
            "front-wall-cutaway-policy-future-user-gate",
            "C4-C-and-extension-modules-not-approved",
        ],
    }
    Path(OUTPUTS["validation"]).write_text(json.dumps(validation, ensure_ascii=False, indent=2), encoding="utf-8")

    provenance_paths: dict[str, Path] = {
        "spec": HERE / "c4b_wall_spec.py",
        "spec_test": HERE / "test_c4b_wall_spec.py",
        "scene_test": HERE / "test_c4b_wall_scene.py",
        "builder": HERE / "build_c4b_wall_candidates.py",
        "validator": HERE / "validate_c4b_wall_candidates.py",
        "execution_brief": Path(OUTPUTS["execution_brief"]),
        "blend": Path(OUTPUTS["blend"]),
        "scene_manifest": Path(OUTPUTS["scene_manifest"]),
        "metadata": Path(OUTPUTS["metadata"]),
        "validation": Path(OUTPUTS["validation"]),
        "review_sheet": Path(OUTPUTS["review_sheet"]),
    }
    for candidate_key in CANDIDATES:
        for orientation_key in ORIENTATIONS:
            for prefix in (
                "full_single",
                "master_single",
                "one_single",
                "full_composite_single",
                "master_composite_single",
                "one_composite_single",
                "full_repeat",
                "master_repeat",
                "one_repeat",
                "full_composite_repeat",
                "master_composite_repeat",
                "one_composite_repeat",
                "review_overlay",
            ):
                key = f"{prefix}_{candidate_key}_{orientation_key}"
                provenance_paths[key] = Path(OUTPUTS[key])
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
    Path(OUTPUTS["provenance"]).write_text(json.dumps(provenance, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"status": validation["status"], "summary": validation["summary"], "validation": str(OUTPUTS["validation"])}))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
