"""Validate C3 geometry, saved scene, RGBA output, readability, and provenance."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from c3_compact_rack_spec import AUTHORITY_INPUTS, BEVEL_TIERS, CAMERA, CANDIDATES, CONTRACT, ORIENTATIONS, OUTPUTS


HERE = Path(__file__).resolve().parent


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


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
        "visible_size": [int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)],
        "safe_padding": {"left": int(xs.min()), "right": pixels.shape[1] - 1 - int(xs.max()), "top": int(ys.min()), "bottom": pixels.shape[0] - 1 - int(ys.max())},
        "transparent_corners": all(int(alpha[y, x]) == 0 for x, y in ((0, 0), (pixels.shape[1] - 1, 0), (0, pixels.shape[0] - 1), (pixels.shape[1] - 1, pixels.shape[0] - 1))),
        "zero_alpha_rgb_bleed_pixels": zero_alpha_rgb,
        "partial_alpha_pixels": int(np.count_nonzero((alpha > 0) & (alpha < 255))),
        "opaque_pixel_count": int(np.count_nonzero(opaque)),
        "luminance_percentiles": [round(float(value), 3) for value in np.percentile(body_luminance, [10, 50, 90])],
        "occupied_32_value_bins": occupied_bins,
        "minimum_three_step_readability_pass": occupied_bins >= 3 and float(np.percentile(body_luminance, 90) - np.percentile(body_luminance, 10)) >= 35.0,
    }


def source_inventory() -> list[Path]:
    files = [path for path in HERE.rglob("*") if path.is_file() and "__pycache__" not in path.parts and path != OUTPUTS["provenance"]]
    files.extend(path for path in OUTPUTS["review_visual_gate"].parent.glob("compact-rack_c3-r01_*.png") if path.is_file())
    files.extend(path for path in OUTPUTS["validation"].parent.rglob("*") if path.is_file() and path != OUTPUTS["provenance"])
    return sorted(set(files), key=lambda path: str(path).lower())


def main() -> None:
    manifest = json.loads(OUTPUTS["scene_manifest"].read_text(encoding="utf-8"))
    inspection = json.loads(OUTPUTS["saved_scene_inspection"].read_text(encoding="utf-8"))
    downsample = json.loads((OUTPUTS["validation"].parent / "compact-rack_c3-r01.downsample-blender-audit.json").read_text(encoding="utf-8"))
    determinism = json.loads((OUTPUTS["validation"].parent / "compact-rack_c3-r01.determinism-audit.json").read_text(encoding="utf-8"))
    checks: dict[str, bool] = {}
    checks["spec_unit_tests_pass"] = subprocess.run([sys.executable, "-m", "unittest", "test_c3_compact_rack_spec.py"], cwd=HERE, capture_output=True, text=True).returncode == 0
    checks["authority_inputs_exist_and_hash_match"] = all(value["path"].is_file() and sha256(value["path"]) == value["sha256_at_audit"] for value in AUTHORITY_INPUTS.values())
    checks["stable_id_remains_proposal_only"] = manifest["stable_asset_id"] is None and manifest["stable_asset_id_proposal"] == CONTRACT["stable_asset_id_proposal"]
    checks["exactly_two_visual_candidates"] = list(manifest["candidates"]) == ["A", "B"]
    checks["recommended_candidate_is_A"] = manifest["recommended_candidate"] == "A"
    checks["saved_scene_inspection_passes"] = inspection["check_summary"]["status"] == "pass" and inspection["check_summary"]["passed"] == inspection["check_summary"]["total"]
    checks["common_camera_matrix_is_identical_for_all_orientations"] = all(record["camera_matrix_world"] == manifest["camera"]["matrix_world"] for candidate in manifest["candidates"].values() for record in candidate["orientations"].values())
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
        for candidate in manifest["candidates"].values() for orientation in candidate["orientations"].values() for point in orientation["ground_support_points_world_bu"]
    )
    checks["all_saved_mesh_bounds_fit_one_by_one_tile"] = all(
        item["bounds_in_root_bu"]["min"][0] >= -0.5 - 1e-6 and item["bounds_in_root_bu"]["max"][0] <= 0.5 + 1e-6
        and item["bounds_in_root_bu"]["min"][1] >= -0.5 - 1e-6 and item["bounds_in_root_bu"]["max"][1] <= 0.5 + 1e-6
        and item["bounds_in_root_bu"]["min"][2] >= -1e-6
        for candidate in inspection["collections"].values() for orientation in candidate.values() for item in orientation["components"].values()
    )
    checks["B1_B2_hierarchy_respects_ranges_and_thickness_caps"] = all(
        item["bevel_tier"] in BEVEL_TIERS and 0.0 < item["bevel_width_bu"] <= BEVEL_TIERS[item["bevel_tier"]]["range_bu"][1]
        for candidate in manifest["candidates"].values() for orientation in candidate["orientations"].values() for item in orientation["components"]
    )
    checks["carcass_rail_module_glass_layers_are_separate"] = all(
        {"carcass", "rail", "module", "glass"}.issubset({item["structural_layer"] for item in candidate["orientations"]["o000"]["components"]})
        for candidate in manifest["candidates"].values()
    )
    checks["module_rhythm_is_structural_not_U_count_or_microtexture"] = manifest["slot_semantics"] == "visual-rhythm-only-not-a-U-count-contract" and all(candidate["definition"]["module_gap_bu"] >= 0.075 for candidate in manifest["candidates"].values())
    checks["body_self_AO_and_engine_separate_S2_shadow"] = manifest["lookdev"]["self_ao"] == "R2-material-node-only" and manifest["shadow"]["kernel"] == "S2-8-ring-ellipse" and manifest["shadow"]["ring_count"] == 8 and manifest["shadow"]["render_layer"] == "engine-separate" and manifest["shadow"]["baked_into_body_png"] is False
    checks["deterministic_replay_has_16_byte_identical_renders_and_scene_semantics"] = determinism["summary"] == {"render_byte_identical_passed": 16, "render_total": 16, "render_status": "pass", "saved_scene_semantic_passed": True, "status": "pass"}

    image_reports: dict[str, Any] = {}
    orientation_difference: dict[str, bool] = {}
    for candidate in CANDIDATES:
        for orientation in ORIENTATIONS:
            for mode in ("greybox", "r2"):
                for scale, expected in (("master", CAMERA["render_pixels_master_4x"]), ("1x", CAMERA["render_pixels_1x"])):
                    key = f"{mode}_{scale}_{candidate}_{orientation}"
                    image_reports[key] = image_report(OUTPUTS[key], expected)
        orientation_difference[candidate] = sha256(OUTPUTS[f"r2_1x_{candidate}_o000"]) != sha256(OUTPUTS[f"r2_1x_{candidate}_o090"])

    checks["all_16_pngs_match_RGBA_dimension_alpha_padding_contract"] = all(report["dimensions_match"] and report["mode_rgba"] and report["transparent_corners"] and report["zero_alpha_rgb_bleed_pixels"] == 0 and min(report["safe_padding"].values()) > 0 for report in image_reports.values())
    checks["canonical_helper_recomputes_all_8_actual_1x_byte_identically"] = downsample["summary"] == {"passed": 8, "total": 8, "status": "pass"}
    checks["all_R2_actual_1x_outputs_have_three_step_value_readability"] = all(image_reports[f"r2_1x_{candidate}_{orientation}"]["minimum_three_step_readability_pass"] for candidate in CANDIDATES for orientation in ORIENTATIONS)
    checks["all_R2_outputs_preserve_partial_alpha_glass"] = all(image_reports[f"r2_{scale}_{candidate}_{orientation}"]["partial_alpha_pixels"] > 0 for candidate in CANDIDATES for orientation in ORIENTATIONS for scale in ("master", "1x"))
    checks["both_orientation_pairs_have_distinct_rigid_view_results"] = all(orientation_difference.values())
    checks["manifest_render_hashes_match_current_files"] = all(Path(record["path"]).is_file() and sha256(Path(record["path"])) == record["sha256"] for record in manifest["outputs"].values())
    checks["all_four_review_sheets_exist"] = all(OUTPUTS[key].is_file() for key in ("review_greybox", "review_actual_1x", "review_overlay", "review_visual_gate"))
    checks["approval_boundary_blocks_promotion_and_mass_production"] = all(value in manifest["not_approved"] for value in ("approved-record", "stable-asset-or-content-id", "catalog-promotion", "runtime-copy", "production-material-authority", "mass-production"))

    report = {
        "schema_version": 1,
        "calibration_id": CONTRACT["calibration_id"],
        "revision": CONTRACT["candidate_revision"],
        "status": "pass-review-candidate-awaiting-user-visual-approval" if all(checks.values()) else "fail",
        "checks": checks,
        "check_summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if all(checks.values()) else "fail"},
        "image_reports": image_reports,
        "orientation_visual_difference": orientation_difference,
        "saved_scene_inspection": {"path": str(OUTPUTS["saved_scene_inspection"]), "sha256": sha256(OUTPUTS["saved_scene_inspection"]), "summary": inspection["check_summary"]},
        "recommended_candidate": "A",
        "recommendation_reason": CONTRACT["recommendation_reason"],
        "approval_boundary": CONTRACT["approval_boundary"],
        "not_approved": manifest["not_approved"],
    }
    OUTPUTS["validation"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUTS["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    provenance = {
        "schema_version": 1,
        "calibration_id": CONTRACT["calibration_id"],
        "revision": CONTRACT["candidate_revision"],
        "hash_algorithm": "SHA-256",
        "files": [{"path": str(path), "bytes": path.stat().st_size, "sha256": sha256(path)} for path in source_inventory()],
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

