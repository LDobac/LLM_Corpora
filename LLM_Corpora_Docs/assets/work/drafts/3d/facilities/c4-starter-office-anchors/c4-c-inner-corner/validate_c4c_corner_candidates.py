"""Validate C4-C corner geometry, assemblies, occlusion proof, and provenance."""

from __future__ import annotations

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

from c4c_corner_spec import (  # noqa: E402
    AUTHORITY_INPUTS,
    CAMERA_CONTRACT,
    CANDIDATES,
    CORNER_CONTRACT,
    DEPTH_OCCLUSION_CONTRACT,
    MINIMUM_OFFICE_ASSEMBLY,
    OCCLUSION_PROOF,
    ORIENTATIONS,
    OUTPUTS,
    RUNTIME_BOUNDARY,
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


WALL_HEIGHT = CORNER_CONTRACT["wall_regression_input"]["height_bu"]


def record(checks: list[dict[str, Any]], name: str, passed: bool, details: Any) -> None:
    checks.append({"name": name, "passed": bool(passed), "details": details})


def scene_name(candidate: str, orientation: str) -> str:
    return f"C4C_{candidate}_{orientation}_SINGLE"


def corner_parts(scene: bpy.types.Scene) -> list[bpy.types.Object]:
    return sorted((obj for obj in scene.objects if obj.get("corner_source_component")), key=lambda obj: obj.get("component_role", ""))


def corner_root(scene: bpy.types.Scene) -> bpy.types.Object:
    return next(obj for obj in scene.objects if obj.get("component_role") == "inner-corner-module-root")


def repeat_vertical_report(scene: bpy.types.Scene, measurement: dict[str, Any], path: Path, world_xy: tuple[float, float]) -> dict[str, Any]:
    width, height, pixels = image_data(path)
    alphas: list[float] = []
    lumas: list[float] = []
    for step in range(1, 20):
        z = WALL_HEIGHT * step / 20.0
        local = crop_local_point(scene, measurement, (world_xy[0], world_xy[1], z))
        rgba = pixel_rgba_top_left(width, height, pixels, round(local[0]), round(local[1]))
        alphas.append(rgba[3])
        lumas.append(sum(rgba[:3]) / 3.0)
    return {
        "sample_count": len(alphas),
        "minimum_alpha": round(min(alphas), 9),
        "alpha_holes": sum(alpha < 128.0 / 255.0 for alpha in alphas),
        "luma_range_linear": round(max(lumas) - min(lumas), 9),
    }


def alpha_overlap(path_a: Path, path_b: Path) -> int:
    width_a, height_a, pixels_a = image_data(path_a)
    width_b, height_b, pixels_b = image_data(path_b)
    if (width_a, height_a) != (width_b, height_b):
        return -1
    return sum(pixels_a[index + 3] > 0.1 and pixels_b[index + 3] > 0.1 for index in range(0, len(pixels_a), 4))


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

    expected_paths = {
        "O000": [[48.0, 136.0], [80.0, 120.0], [112.0, 136.0]],
        "O090": [[80.0, 120.0], [112.0, 136.0], [80.0, 152.0]],
        "O180": [[112.0, 136.0], [80.0, 152.0], [48.0, 136.0]],
        "O270": [[80.0, 152.0], [48.0, 136.0], [80.0, 120.0]],
    }
    expected_single_anchors = {"O000": [48.0, 136.0], "O090": [80.0, 152.0], "O180": [80.0, 152.0], "O270": [80.0, 152.0]}
    projection: dict[str, Any] = {}
    alpha: dict[str, Any] = {}
    connection_reports: dict[str, Any] = {}
    office_reports: dict[str, Any] = {}

    for candidate, definition in CANDIDATES.items():
        alpha[candidate] = {}
        source_sets: list[list[str]] = []
        source_digests: list[list[str]] = []
        for orientation, orientation_definition in ORIENTATIONS.items():
            scene = bpy.data.scenes.get(scene_name(candidate, orientation))
            record(checks, f"{candidate}-{orientation}-scene", scene is not None, scene_name(candidate, orientation))
            record(checks, f"{candidate}-{orientation}-ortho", scene.camera.data.type == "ORTHO", scene.camera.data.type)
            record(checks, f"{candidate}-{orientation}-ortho-scale", math.isclose(scene.camera.data.ortho_scale, CAMERA_CONTRACT["orthographic_scale"], abs_tol=1e-7), scene.camera.data.ortho_scale)
            record(checks, f"{candidate}-{orientation}-common-world-depth", scene["body_pass"] == "common-occludable-world-depth", scene["body_pass"])
            record(checks, f"{candidate}-{orientation}-base-surface", scene["floor_pass"] == "base-surface", scene["floor_pass"])
            record(checks, f"{candidate}-{orientation}-no-engine-shadow", not bool(scene["engine_shadow_enabled"]), scene["engine_shadow_enabled"])
            record(checks, f"{candidate}-{orientation}-no-baked-shadow", not bool(scene["baked_contact_shadow"]), scene["baked_contact_shadow"])
            lights = [obj for obj in scene.objects if obj.type == "LIGHT"]
            record(checks, f"{candidate}-{orientation}-three-lights", len(lights) == 3, [obj.name for obj in lights])
            record(checks, f"{candidate}-{orientation}-review-shadows-disabled", all(not light.data.use_shadow for light in lights), [light.data.use_shadow for light in lights])

            parts = corner_parts(scene)
            record(checks, f"{candidate}-{orientation}-component-count", len(parts) == definition["component_count"], [obj.name for obj in parts])
            source_sets.append(sorted(obj.data.name for obj in parts))
            source_digests.append(sorted(mesh_digest(obj) for obj in parts))
            for part in parts:
                zs = [vertex.co.z for vertex in part.data.vertices]
                record(checks, f"{candidate}-{orientation}-{part.get('component_role')}-bottom-z", math.isclose(min(zs), 0.0, abs_tol=1e-7), [min(zs), max(zs)])
                record(checks, f"{candidate}-{orientation}-{part.get('component_role')}-height", math.isclose(max(zs), WALL_HEIGHT, abs_tol=1e-7), [min(zs), max(zs)])
            root = corner_root(scene)
            rotation_delta = root.rotation_euler.z - math.radians(orientation_definition["root_rotation_z_degrees"])
            record(checks, f"{candidate}-{orientation}-rigid-rotation", math.isclose(math.sin(rotation_delta), 0.0, abs_tol=1e-6) and math.isclose(math.cos(rotation_delta), 1.0, abs_tol=1e-6), math.degrees(root.rotation_euler.z))
            record(checks, f"{candidate}-{orientation}-unit-scale", close_pair(list(root.scale), [1.0, 1.0, 1.0]), list(root.scale))

            origin_full = project(scene, (0.5, 0.5, 0.0))
            x_full = project(scene, (1.5, 0.5, 0.0))
            y_full = project(scene, (0.5, 1.5, 0.0))
            basis_x = [x_full[index] - origin_full[index] for index in range(2)]
            basis_y = [y_full[index] - origin_full[index] for index in range(2)]
            record(checks, f"{candidate}-{orientation}-basis-x", close_pair(basis_x, [128.0, -64.0]), basis_x)
            record(checks, f"{candidate}-{orientation}-basis-y", close_pair(basis_y, [-128.0, -64.0]), basis_y)

            measured = metadata["candidates"][candidate]["orientations"][orientation]["measurements"]
            record(checks, f"{candidate}-{orientation}-origin", close_pair(measured["pixel_authoritative_origin_1x"], CORNER_CONTRACT["single_origin_pixels_1x_alignment_target"], tolerance=0.05), measured["pixel_authoritative_origin_1x"])
            record(checks, f"{candidate}-{orientation}-path", all(close_pair(actual, expected, tolerance=0.05) for actual, expected in zip(measured["path_pixels_1x"], expected_paths[orientation])), measured["path_pixels_1x"])
            record(checks, f"{candidate}-{orientation}-single-depth-anchor", close_pair(measured["single_pixel_depth_anchor_1x"], expected_single_anchors[orientation], tolerance=0.05), measured["single_pixel_depth_anchor_1x"])
            record(checks, f"{candidate}-{orientation}-two-baselines", len(measured["occlusion_baseline_segments_1x"]) == 2, measured["occlusion_baseline_segments_1x"])
            record(checks, f"{candidate}-{orientation}-two-segment-anchors", len(measured["segment_depth_anchors_1x"]) == 2, measured["segment_depth_anchors_1x"])
            projection[f"{candidate}_{orientation}"] = {
                "origin_1x": measured["pixel_authoritative_origin_1x"],
                "path_1x": measured["path_pixels_1x"],
                "single_depth_anchor_1x": measured["single_pixel_depth_anchor_1x"],
                "segment_depth_anchors_1x": measured["segment_depth_anchors_1x"],
                "single_anchor_sufficiency": orientation_definition["single_anchor_sufficiency_if_front_walls_visible"],
            }

            alpha[candidate][orientation] = {}
            for scale_id, key in (
                ("body_1x", f"one_single_{candidate}_{orientation}"),
                ("body_master_4x", f"master_single_{candidate}_{orientation}"),
                ("composite_1x", f"one_composite_single_{candidate}_{orientation}"),
            ):
                report = alpha_report(Path(OUTPUTS[key]))
                alpha[candidate][orientation][scale_id] = report
                record(checks, f"{candidate}-{orientation}-{scale_id}-transparent-corners", report["transparent_corners"], report)
                record(checks, f"{candidate}-{orientation}-{scale_id}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
                record(checks, f"{candidate}-{orientation}-{scale_id}-not-clipped", report["not_clipped"], report)
            body_hash = sha256(Path(OUTPUTS[f"one_single_{candidate}_{orientation}"]))
            composite_hash = sha256(Path(OUTPUTS[f"one_composite_single_{candidate}_{orientation}"]))
            record(
                checks,
                f"{candidate}-{orientation}-body-composite-pass-result",
                body_hash != composite_hash or orientation == "O180",
                {
                    "body_sha256": body_hash,
                    "composite_sha256": composite_hash,
                    "O180_equal_hash_reason": "two-visible-front-arms-fully-occlude-the-floor-at-1x-cutaway-policy-pending" if orientation == "O180" else None,
                },
            )

        record(checks, f"{candidate}-same-source-mesh-set", all(item == source_sets[0] for item in source_sets[1:]), source_sets)
        record(checks, f"{candidate}-same-source-mesh-digests", all(item == source_digests[0] for item in source_digests[1:]), source_digests)

        connection_scene = bpy.data.scenes[f"C4C_{candidate}_CONNECTION"]
        connection_measurement = metadata["candidates"][candidate]["connection_assembly"]
        connection_report = repeat_vertical_report(connection_scene, connection_measurement, Path(OUTPUTS[f"connection_body_one_{candidate}"]), (1.0, 1.0))
        connection_reports[candidate] = connection_report
        record(checks, f"{candidate}-connection-alpha-holes", connection_report["alpha_holes"] == 0, connection_report)
        for pass_id in ("body", "composite"):
            report = alpha_report(Path(OUTPUTS[f"connection_{pass_id}_one_{candidate}"]))
            record(checks, f"{candidate}-connection-{pass_id}-transparent-corners", report["transparent_corners"], report)
            record(checks, f"{candidate}-connection-{pass_id}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
            record(checks, f"{candidate}-connection-{pass_id}-not-clipped", report["not_clipped"], report)

        office_scene = bpy.data.scenes[f"C4C_{candidate}_OFFICE"]
        floor_roots = [obj for obj in office_scene.objects if obj.get("module_kind") == "floor"]
        straight_roots = [obj for obj in office_scene.objects if obj.get("component_role") == "straight-wall-module-root"]
        corner_roots = [obj for obj in office_scene.objects if obj.get("component_role") == "inner-corner-module-root"]
        record(checks, f"{candidate}-office-floor-count", len(floor_roots) == MINIMUM_OFFICE_ASSEMBLY["floor_modules"], len(floor_roots))
        record(checks, f"{candidate}-office-straight-count", len(straight_roots) == MINIMUM_OFFICE_ASSEMBLY["straight_wall_modules"], len(straight_roots))
        record(checks, f"{candidate}-office-corner-count", len(corner_roots) == MINIMUM_OFFICE_ASSEMBLY["inner_corner_modules"], len(corner_roots))
        office_measurement = metadata["candidates"][candidate]["minimum_office_assembly"]
        seam_reports = [
            repeat_vertical_report(office_scene, office_measurement, Path(OUTPUTS[f"office_body_one_{candidate}"]), (1.0, 2.0)),
            repeat_vertical_report(office_scene, office_measurement, Path(OUTPUTS[f"office_body_one_{candidate}"]), (2.0, 1.0)),
        ]
        office_reports[candidate] = seam_reports
        record(checks, f"{candidate}-office-connection-alpha-holes", all(report["alpha_holes"] == 0 for report in seam_reports), seam_reports)
        for pass_id in ("body", "composite"):
            report = alpha_report(Path(OUTPUTS[f"office_{pass_id}_one_{candidate}"]))
            record(checks, f"{candidate}-office-{pass_id}-transparent-corners", report["transparent_corners"], report)
            record(checks, f"{candidate}-office-{pass_id}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
            record(checks, f"{candidate}-office-{pass_id}-not-clipped", report["not_clipped"], report)

    W1_mesh = bpy.data.meshes.get("C4B_W1_CanonicalWallMesh")
    record(checks, "approved-W1-mesh-present", W1_mesh is not None, W1_mesh.name if W1_mesh else None)
    if W1_mesh is not None:
        xs = [vertex.co.x for vertex in W1_mesh.vertices]
        ys = [vertex.co.y for vertex in W1_mesh.vertices]
        zs = [vertex.co.z for vertex in W1_mesh.vertices]
        record(checks, "approved-W1-length", math.isclose(max(xs) - min(xs), 1.0, abs_tol=1e-7), [min(xs), max(xs)])
        record(checks, "approved-W1-thickness", math.isclose(max(ys) - min(ys), 0.18, abs_tol=1e-7), [min(ys), max(ys)])
        record(checks, "approved-W1-height", math.isclose(max(zs) - min(zs), 1.62, abs_tol=1e-7), [min(zs), max(zs)])

    far_overlap = alpha_overlap(Path(OUTPUTS["proof_far_arm_one"]), Path(OUTPUTS["proof_probe_one"]))
    front_overlap = alpha_overlap(Path(OUTPUTS["proof_front_arm_one"]), Path(OUTPUTS["proof_probe_one"]))
    proof_result = metadata["occlusion_proof_result"]
    record(checks, "proof-far-arm-overlaps-probe", far_overlap > 0, far_overlap)
    record(checks, "proof-front-arm-overlaps-probe", front_overlap > 0, front_overlap)
    record(checks, "proof-far-overlap-recorded", far_overlap == proof_result["far_arm_probe_overlap_pixels"], proof_result)
    record(checks, "proof-front-overlap-recorded", front_overlap == proof_result["front_arm_probe_overlap_pixels"], proof_result)
    proof_hashes = {key: sha256(Path(OUTPUTS[f"proof_composite_{key}"])) for key in ("corner_before_probe", "corner_after_probe", "segmented_reference")}
    record(checks, "proof-three-orders-distinct", len(set(proof_hashes.values())) == 3, proof_hashes)
    record(checks, "proof-single-before-has-one-wrong", proof_result["single_corner_before_probe"] == {"far_relation": "correct", "front_relation": "wrong"}, proof_result)
    record(checks, "proof-single-after-has-one-wrong", proof_result["single_corner_after_probe"] == {"far_relation": "wrong", "front_relation": "correct"}, proof_result)
    record(checks, "proof-segmented-both-correct", proof_result["segmented_reference"] == {"far_relation": "correct", "front_relation": "correct"}, proof_result)
    record(checks, "proof-no-runtime-implementation", not proof_result["runtime_implemented"] and not OCCLUSION_PROOF["runtime_implementation_in_scope"], proof_result)
    record(checks, "proof-two-segment-metadata-requirement", OCCLUSION_PROOF["minimum_metadata_requirement"] == "two-wall-arm-occlusion-segments-and-anchors", OCCLUSION_PROOF)
    for part in ("floor", "far_arm", "front_arm", "probe"):
        report = alpha_report(Path(OUTPUTS[f"proof_{part}_one"]))
        record(checks, f"proof-{part}-transparent-corners", report["transparent_corners"], report)
        record(checks, f"proof-{part}-zero-alpha-rgb", report["zero_alpha_rgb_max"] == 0.0, report)
        record(checks, f"proof-{part}-not-clipped", report["not_clipped"], report)

    record(checks, "shared-world-depth-recorded", DEPTH_OCCLUSION_CONTRACT["occludable_sort_scope"] == "shared-world-depth", DEPTH_OCCLUSION_CONTRACT)
    record(checks, "stable-tie-break-recorded", DEPTH_OCCLUSION_CONTRACT["tie_break"] == ["worldDepthAnchorY", "worldDepthAnchorX", "stableInstanceId"], DEPTH_OCCLUSION_CONTRACT)
    record(checks, "class-band-prohibited", DEPTH_OCCLUSION_CONTRACT["class_band_policy"] == "prohibited", DEPTH_OCCLUSION_CONTRACT)
    record(checks, "S2-eight-ring-boundary", RUNTIME_BOUNDARY["S2_shadow_kernel"]["ring_count"] == 8, RUNTIME_BOUNDARY)
    record(checks, "no-approved-output-path", all("work\\approved" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])
    record(checks, "no-runtime-output-path", all("assets\\runtime" not in str(path) for path in OUTPUTS.values()), [str(path) for path in OUTPUTS.values()])

    failed = [check for check in checks if not check["passed"]]
    validation = {
        "schema_version": 1,
        "calibration_id": CORNER_CONTRACT["calibration_id"],
        "status": "pass" if not failed else "fail",
        "technical_validation_only": True,
        "visual_approval": "pending-user-decision",
        "summary": {"passed": len(checks) - len(failed), "failed": len(failed), "total": len(checks)},
        "authority_hashes": authority_hashes,
        "projection_depth_occlusion": projection,
        "alpha_pass_separation": alpha,
        "straight_to_corner_seam": connection_reports,
        "minimum_office_seams": office_reports,
        "single_anchor_counterexample": proof_result,
        "checks": checks,
        "failed_checks": failed,
        "known_boundaries": [
            "neutral-greybox-only",
            "C4-A-B-and-C4-B-W1-are-locked-regression-inputs",
            "O090-O270-single-corner-sprite-anchor-insufficient-when-front-arm-visible",
            "segmented-parts-or-two-arm-anchors-reported-not-runtime-implemented",
            "front-wall-cutaway-future-user-gate",
            "production-material-runtime-catalog-and-extension-modules-not-approved",
            "representative-facility-slice-not-started-before-minimum-C4-visual-pass",
        ],
    }
    Path(OUTPUTS["validation"]).write_text(json.dumps(validation, ensure_ascii=False, indent=2), encoding="utf-8")

    provenance_paths: dict[str, Path] = {
        "spec": HERE / "c4c_corner_spec.py",
        "spec_test": HERE / "test_c4c_corner_spec.py",
        "scene_test": HERE / "test_c4c_corner_scene.py",
        "builder": HERE / "build_c4c_corner_candidates.py",
        "validator": HERE / "validate_c4c_corner_candidates.py",
        "execution_brief": Path(OUTPUTS["execution_brief"]),
        "blend": Path(OUTPUTS["blend"]),
        "scene_manifest": Path(OUTPUTS["scene_manifest"]),
        "metadata": Path(OUTPUTS["metadata"]),
        "validation": Path(OUTPUTS["validation"]),
        "review_sheet": Path(OUTPUTS["review_sheet"]),
        "occlusion_proof_sheet": Path(OUTPUTS["occlusion_proof_sheet"]),
    }
    for key, path in OUTPUTS.items():
        if key not in {"blend", "scene_manifest", "metadata", "validation", "provenance", "review_sheet", "occlusion_proof_sheet", "execution_brief"}:
            provenance_paths[f"output_{key}"] = Path(path)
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
