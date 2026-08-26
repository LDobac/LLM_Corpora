"""Validate C2 geometry, saved scene, RGBA output, readability, and provenance."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from c2_coffee_machine_spec import AUTHORITY_INPUTS, CAMERA, CANDIDATES, CONTRACT, ORIENTATIONS, OUTPUTS


HERE = Path(__file__).resolve().parent


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def srgb_to_linear(values: np.ndarray) -> np.ndarray:
    return np.where(values <= 0.04045, values / 12.92, ((values + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(values: np.ndarray) -> np.ndarray:
    clipped = np.clip(values, 0.0, 1.0)
    return np.where(clipped <= 0.0031308, clipped * 12.92, 1.055 * clipped ** (1.0 / 2.4) - 0.055)


def premultiplied_linear_downsample(source: np.ndarray, factor: int = 4) -> np.ndarray:
    height, width, channels = source.shape
    if channels != 4 or width % factor or height % factor:
        raise ValueError("RGBA dimensions must be divisible by factor")
    alpha = source[:, :, 3:4].astype(np.float64) / 255.0
    # Match the approved Blender helper exactly: Blender's PNG loader exposes the
    # normalized stored RGB values to the pixel buffer, then write_png_rgba8
    # applies the helper's linear-to-sRGB transfer on output.
    linear = source[:, :, :3].astype(np.float64) / 255.0
    premultiplied = linear * alpha
    target_height, target_width = height // factor, width // factor
    alpha_mean = alpha.reshape(target_height, factor, target_width, factor, 1).mean(axis=(1, 3))
    premultiplied_mean = premultiplied.reshape(target_height, factor, target_width, factor, 3).mean(axis=(1, 3))
    output_linear = np.divide(premultiplied_mean, alpha_mean, out=np.zeros_like(premultiplied_mean), where=alpha_mean > 1e-12)
    output_rgb = np.rint(linear_to_srgb(output_linear) * 255.0)
    output_alpha = np.rint(alpha_mean * 255.0)
    output = np.clip(np.concatenate((output_rgb, output_alpha), axis=2), 0, 255).astype(np.uint8)
    output[output[:, :, 3] == 0, :3] = 0
    return output


def image_report(path: Path, expected: list[int]) -> dict[str, Any]:
    pixels = load_rgba(path)
    alpha = pixels[:, :, 3]
    ys, xs = np.nonzero(alpha > 0)
    opaque = alpha >= 128
    values = pixels[:, :, :3].astype(np.float64)
    luminance = values[:, :, 0] * 0.2126 + values[:, :, 1] * 0.7152 + values[:, :, 2] * 0.0722
    body_luminance = luminance[opaque]
    histogram = np.histogram(body_luminance, bins=np.arange(0, 257, 32))[0]
    minimum_bin_pixels = max(3, round(len(body_luminance) * 0.02))
    occupied_bins = int(np.count_nonzero(histogram >= minimum_bin_pixels))
    zero_alpha_rgb = int(np.count_nonzero(np.any(pixels[:, :, :3] != 0, axis=2) & (alpha == 0)))
    return {
        "path": str(path),
        "sha256": sha256(path),
        "dimensions": [pixels.shape[1], pixels.shape[0]],
        "dimensions_match": [pixels.shape[1], pixels.shape[0]] == expected,
        "mode_rgba": Image.open(path).mode == "RGBA",
        "visible_bounds": {"x_min": int(xs.min()), "x_max": int(xs.max()), "y_min": int(ys.min()), "y_max": int(ys.max())},
        "safe_padding": {"left": int(xs.min()), "right": pixels.shape[1] - 1 - int(xs.max()), "top": int(ys.min()), "bottom": pixels.shape[0] - 1 - int(ys.max())},
        "transparent_corners": all(int(alpha[y, x]) == 0 for x, y in ((0, 0), (pixels.shape[1] - 1, 0), (0, pixels.shape[0] - 1), (pixels.shape[1] - 1, pixels.shape[0] - 1))),
        "zero_alpha_rgb_bleed_pixels": zero_alpha_rgb,
        "partial_alpha_pixels": int(np.count_nonzero((alpha > 0) & (alpha < 255))),
        "opaque_pixel_count": int(np.count_nonzero(opaque)),
        "luminance_percentiles": [round(float(value), 3) for value in np.percentile(body_luminance, [10, 50, 90])],
        "occupied_32_value_bins": occupied_bins,
        "minimum_pixels_per_occupied_bin": minimum_bin_pixels,
        "minimum_two_step_readability_pass": occupied_bins >= 3 and float(np.percentile(body_luminance, 90) - np.percentile(body_luminance, 10)) >= 35.0,
    }


def independent_8bit_downsample_is_close(master: Path, target: Path) -> bool:
    recomputed = premultiplied_linear_downsample(load_rgba(master))
    actual = load_rgba(target)
    if int(np.max(np.abs(recomputed[:, :, 3].astype(int) - actual[:, :, 3].astype(int)))) > 1:
        return False
    mutually_visible = (recomputed[:, :, 3] > 0) & (actual[:, :, 3] > 0)
    return bool(np.array_equal(recomputed[:, :, :3][mutually_visible], actual[:, :, :3][mutually_visible]))


def source_file_inventory() -> list[Path]:
    files = [path for path in HERE.rglob("*") if path.is_file() and "__pycache__" not in path.parts and path != OUTPUTS["provenance"]]
    files.extend(path for path in OUTPUTS["review_visual_gate"].parent.glob("coffee-machine_c2-r01_*.png") if path.is_file())
    return sorted(set(files), key=lambda path: str(path).lower())


def main() -> None:
    manifest = json.loads(OUTPUTS["scene_manifest"].read_text(encoding="utf-8"))
    inspection = json.loads(OUTPUTS["saved_scene_inspection"].read_text(encoding="utf-8"))
    downsample_audit_path = HERE / "validation" / "coffee-machine_c2-r01.downsample-blender-audit.json"
    downsample_audit = json.loads(downsample_audit_path.read_text(encoding="utf-8"))
    determinism_audit_path = HERE / "validation" / "coffee-machine_c2-r01.determinism-audit.json"
    determinism_audit = json.loads(determinism_audit_path.read_text(encoding="utf-8"))
    checks: dict[str, bool] = {}
    checks["spec_unit_tests_pass"] = subprocess.run([sys.executable, "-m", "unittest", "test_c2_coffee_machine_spec.py"], cwd=HERE, capture_output=True, text=True).returncode == 0
    checks["authority_inputs_exist_and_hash_match"] = all(value["path"].is_file() and sha256(value["path"]) == value["sha256_at_audit"] for value in AUTHORITY_INPUTS.values())
    checks["stable_id_remains_proposal_only"] = manifest["stable_asset_id"] is None and manifest["stable_asset_id_proposal"] == CONTRACT["stable_asset_id_proposal"]
    checks["exactly_two_visual_candidates"] = list(manifest["candidates"]) == ["A", "B"]
    checks["recommended_candidate_is_a"] = manifest["recommended_candidate"] == "A"
    checks["saved_scene_inspection_passes_21_of_21"] = inspection["check_summary"] == {"passed": 21, "total": 21, "status": "pass"}
    checks["common_camera_matrix_is_identical_for_all_orientations"] = all(
        record["camera_matrix_world"] == manifest["camera"]["matrix_world"]
        for candidate in manifest["candidates"].values()
        for record in candidate["orientations"].values()
    )
    checks["o000_o090_share_mesh_fingerprints"] = all(
        {item["component_role"]: item["mesh_fingerprint"] for item in candidate["orientations"]["o000"]["components"]}
        == {item["component_role"]: item["mesh_fingerprint"] for item in candidate["orientations"]["o090"]["components"]}
        for candidate in manifest["candidates"].values()
    )
    checks["o000_o090_preserve_child_local_matrices"] = all(inspection["pair_local_equal"].values())
    checks["o090_is_negative_ninety_rigid_turn_about_tile_center"] = all(
        candidate["orientations"]["o090"]["root_rotation_z_degrees"] == -90.0
        and candidate["orientations"]["o090"]["root_pivot_bu"] == [0.5, 0.5, 0.0]
        and candidate["orientations"]["o090"]["rigid_formula"] == ["y", "1-x", "z"]
        for candidate in manifest["candidates"].values()
    )
    checks["all_ground_supports_are_inside_one_by_one_and_on_z_zero"] = all(
        -1e-6 <= point[0] <= 1.0 + 1e-6 and -1e-6 <= point[1] <= 1.0 + 1e-6 and abs(point[2]) <= 1e-6
        for candidate in manifest["candidates"].values()
        for orientation in candidate["orientations"].values()
        for point in orientation["ground_support_points_world_bu"]
    )
    checks["all_saved_mesh_bounds_fit_one_by_one_tile"] = all(
        component["bounds_in_root_bu"]["min"][0] >= -0.5 - 1e-6
        and component["bounds_in_root_bu"]["max"][0] <= 0.5 + 1e-6
        and component["bounds_in_root_bu"]["min"][1] >= -0.5 - 1e-6
        and component["bounds_in_root_bu"]["max"][1] <= 0.5 + 1e-6
        and component["bounds_in_root_bu"]["min"][2] >= -1e-6
        for candidate in inspection["collections"].values()
        for orientation in candidate.values()
        for component in orientation["components"].values()
    )
    checks["all_components_use_b1_within_approved_range"] = all(
        item["bevel_tier"] == "B1" and 0.0 < item["bevel_width_bu"] <= 0.012
        for candidate in manifest["candidates"].values()
        for orientation in candidate["orientations"].values()
        for item in orientation["components"]
    )
    checks["functional_component_roles_exist_without_text_icons_or_cups"] = all(
        {"front_panel", "display", "dispense_bay", "spout", "tray"}.issubset({item["component_role"] for item in candidate["orientations"]["o000"]["components"]})
        for candidate in manifest["candidates"].values()
    ) and inspection["checks"]["excluded_scope_objects_absent"]
    checks["body_has_self_ao_and_no_baked_floor_shadow"] = manifest["lookdev"]["self_ao"] == "R2-material-node-only" and manifest["shadow"]["render_layer"] == "engine-separate" and manifest["shadow"]["baked_into_body_png"] is False
    checks["s2_shadow_contract_is_eight_ring_separate_layer"] = manifest["shadow"]["kernel"] == "S2-8-ring-ellipse" and manifest["shadow"]["ring_count"] == 8 and manifest["shadow"]["render_layer"] == "engine-separate"
    checks["preflight_overhang_failure_is_preserved"] = (HERE / "validation" / "coffee-machine_c2-r01_preflight-tray-overhang.json").is_file()
    checks["deterministic_replay_has_sixteen_byte_identical_renders_and_identical_saved_scene_semantics"] = (
        determinism_audit["summary"]["render_byte_identical_passed"] == 16
        and determinism_audit["summary"]["render_total"] == 16
        and determinism_audit["summary"]["render_status"] == "pass"
        and determinism_audit["summary"]["saved_scene_semantic_passed"] is True
        and determinism_audit["summary"]["status"] == "pass"
    )

    image_reports: dict[str, Any] = {}
    exact_downsample: dict[str, bool] = {}
    orientation_visual_difference: dict[str, bool] = {}
    for candidate in CANDIDATES:
        for orientation in ORIENTATIONS:
            for mode in ("greybox", "r2"):
                master_key = f"{mode}_master_{candidate}_{orientation}"
                one_key = f"{mode}_1x_{candidate}_{orientation}"
                image_reports[master_key] = image_report(OUTPUTS[master_key], CAMERA["render_pixels_master_4x"])
                image_reports[one_key] = image_report(OUTPUTS[one_key], CAMERA["render_pixels_1x"])
                exact_downsample[f"{mode}_{candidate}_{orientation}"] = np.array_equal(premultiplied_linear_downsample(load_rgba(OUTPUTS[master_key])), load_rgba(OUTPUTS[one_key]))
        orientation_visual_difference[candidate] = sha256(OUTPUTS[f"r2_1x_{candidate}_o000"]) != sha256(OUTPUTS[f"r2_1x_{candidate}_o090"])

    checks["all_sixteen_pngs_match_rgba_dimension_alpha_padding_contract"] = all(
        report["dimensions_match"] and report["mode_rgba"] and report["transparent_corners"] and report["zero_alpha_rgb_bleed_pixels"] == 0 and min(report["safe_padding"].values()) > 0
        for report in image_reports.values()
    )
    checks["canonical_blender_helper_recomputes_all_eight_1x_outputs_byte_identically"] = downsample_audit["summary"] == {"passed": 8, "total": 8, "status": "pass"}
    checks["independent_8bit_audit_matches_visible_rgb_and_alpha_within_one"] = all(
        independent_8bit_downsample_is_close(
            OUTPUTS[f"{mode}_master_{candidate}_{orientation}"],
            OUTPUTS[f"{mode}_1x_{candidate}_{orientation}"],
        )
        for candidate in CANDIDATES for orientation in ORIENTATIONS for mode in ("greybox", "r2")
    )
    checks["all_r2_actual_1x_outputs_have_minimum_two_step_value_readability"] = all(image_reports[f"r2_1x_{candidate}_{orientation}"]["minimum_two_step_readability_pass"] for candidate in CANDIDATES for orientation in ORIENTATIONS)
    checks["both_orientation_pairs_have_distinct_rigid_view_results"] = all(orientation_visual_difference.values())
    checks["manifest_output_hashes_match_current_files"] = all(Path(record["path"]).is_file() and sha256(Path(record["path"])) == record["sha256"] for record in manifest["outputs"].values())
    checks["all_four_review_sheets_exist"] = all(OUTPUTS[key].is_file() for key in ("review_greybox", "review_actual_1x", "review_overlay", "review_visual_gate"))

    report = {
        "schema_version": 1,
        "calibration_id": CONTRACT["calibration_id"],
        "revision": CONTRACT["candidate_revision"],
        "status": "pass-review-candidate-awaiting-user-visual-approval" if all(checks.values()) else "fail",
        "checks": checks,
        "check_summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if all(checks.values()) else "fail"},
        "image_reports": image_reports,
        "exact_downsample": exact_downsample,
        "orientation_visual_difference": orientation_visual_difference,
        "saved_scene_inspection": {"path": str(OUTPUTS["saved_scene_inspection"]), "sha256": sha256(OUTPUTS["saved_scene_inspection"]), "summary": inspection["check_summary"]},
        "recommended_candidate": "A",
        "recommendation_reason": CONTRACT["recommendation_reason"],
        "approval_boundary": CONTRACT["approval_boundary"],
        "not_approved": manifest["not_approved"],
    }
    if OUTPUTS["validation"].is_file():
        previous = json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))
        if previous.get("check_summary", {}).get("status") == "fail":
            failed_checks = [name for name, value in previous.get("checks", {}).items() if not value]
            slug = "independent-8bit-audit" if any("independent_8bit" in name for name in failed_checks) else "external-downsample-audit"
            failure_path = OUTPUTS["validation"].with_name(f"coffee-machine_c2-r01_failed-{slug}.validation.json")
            if not failure_path.exists():
                failure_path.write_text(json.dumps(previous, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUTPUTS["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    provenance = {
        "schema_version": 1,
        "calibration_id": CONTRACT["calibration_id"],
        "revision": CONTRACT["candidate_revision"],
        "hash_algorithm": "SHA-256",
        "files": [{"path": str(path), "bytes": path.stat().st_size, "sha256": sha256(path)} for path in source_file_inventory()],
        "authority_inputs": [{"path": str(value["path"]), "sha256": sha256(value["path"]), "role": value["role"]} for value in AUTHORITY_INPUTS.values()],
        "non_circular_rule": "this-provenance-file-does-not-hash-itself",
        "approval_boundary": CONTRACT["approval_boundary"],
    }
    OUTPUTS["provenance"].write_text(json.dumps(provenance, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"validation": report["check_summary"], "provenance_files": len(provenance["files"]), "recommended": "A"}, indent=2))
    if not all(checks.values()):
        for name, value in checks.items():
            if not value:
                print(f"FAILED: {name}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
