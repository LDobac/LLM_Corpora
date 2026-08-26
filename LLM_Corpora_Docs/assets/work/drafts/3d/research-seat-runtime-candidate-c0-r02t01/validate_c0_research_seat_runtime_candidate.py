from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from c0_research_seat_runtime_spec import (
    ASSET_AXIS_MAPPING,
    AUTHORITY,
    CANDIDATE,
    COMMON_CROP,
    ORIENTATIONS,
    OUTPUTS,
    PLACEMENT_AUTHORITY,
    RIGID_TRANSFORM,
    VISUAL_APPROVAL,
)
from package_c0_research_seat_runtime_candidate import (
    SOURCE_SCENE_MANIFEST,
    alpha_geometry,
    derive_contact_shadow,
    load_rgba,
    matrix_multiply,
    premultiplied_downsample,
    runtime_footprint_polygon,
    sha256,
    vectors_close,
    zero_alpha_rgb_count,
)


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def image_contract(path: Path, pixels: list[int]) -> dict[str, Any]:
    rgba = load_rgba(path)
    alpha = rgba[:, :, 3]
    height, width = rgba.shape[:2]
    visible_y, visible_x = np.nonzero(alpha > 0)
    visible_bounds = alpha_geometry(rgba)["visible_bounds"]
    return {
        "path": str(path),
        "sha256": sha256(path),
        "dimensions": [width, height],
        "expected_dimensions": pixels,
        "dimensions_match": [width, height] == pixels,
        "mode_rgba": Image.open(path).mode == "RGBA",
        "has_transparency": int(alpha.min()) == 0,
        "has_body": int(alpha.max()) > 0,
        "transparent_corners": all(int(alpha[y, x]) == 0 for x, y in ((0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1))),
        "zero_alpha_rgb_bleed_pixels": zero_alpha_rgb_count(rgba),
        "visible_bounds": visible_bounds,
        "safe_padding": {
            "left": int(visible_x.min()),
            "right": width - 1 - int(visible_x.max()),
            "top": int(visible_y.min()),
            "bottom": height - 1 - int(visible_y.max()),
        },
    }


def point_in_convex_polygon(point: list[float], polygon: list[list[float]], tolerance: float = 1e-6) -> bool:
    signs: list[bool] = []
    for index, first in enumerate(polygon):
        second = polygon[(index + 1) % len(polygon)]
        cross = (second[0] - first[0]) * (point[1] - first[1]) - (second[1] - first[1]) * (point[0] - first[0])
        if abs(cross) > tolerance:
            signs.append(cross > 0.0)
    return not signs or all(sign == signs[0] for sign in signs)


def main() -> None:
    scene = load_json(OUTPUTS["scene_manifest"])
    package = load_json(OUTPUTS["package_manifest"])
    source = load_json(SOURCE_SCENE_MANIFEST)
    gate_4b = load_json(AUTHORITY["gate_4b_validation"])
    gate_4c = load_json(AUTHORITY["gate_4c_validation"])
    c0_placement = load_json(AUTHORITY["c0_placement_validation"])
    metadata = {orientation: load_json(OUTPUTS[f"metadata_{orientation}"]) for orientation in ("o000", "o090")}

    source_objects = {**source["desk_objects"], **source["chair_objects"]}
    candidate_0 = scene["orientations"]["o000"]["objects"]
    candidate_90 = scene["orientations"]["o090"]["objects"]
    names = sorted(candidate_0)
    transform = RIGID_TRANSFORM["matrix_row_major"]
    mesh_hash_matches = sum(candidate_0[name]["mesh_sha256"] == candidate_90[name]["mesh_sha256"] for name in names)
    canonical_hash_matches = sum(candidate_0[name]["mesh_sha256"] == source_objects[name]["mesh_sha256"] for name in names)
    rigid_world_matches = sum(
        vectors_close(matrix_multiply(transform, candidate_0[name]["matrix_world"]), candidate_90[name]["matrix_world"])
        for name in names
    )

    image_reports: dict[str, Any] = {}
    recomputed_outputs_match: dict[str, bool] = {}
    metadata_geometry_matches: dict[str, bool] = {}
    metadata_shadow_matches: dict[str, bool] = {}
    for orientation in ("o000", "o090"):
        master = load_rgba(OUTPUTS[f"master_{orientation}"])
        two_x = load_rgba(OUTPUTS[f"png_2x_{orientation}"])
        one_x = load_rgba(OUTPUTS[f"png_1x_{orientation}"])
        image_reports[orientation] = {
            "master_4x": image_contract(OUTPUTS[f"master_{orientation}"], COMMON_CROP["master_pixels"]),
            "2x": image_contract(OUTPUTS[f"png_2x_{orientation}"], COMMON_CROP["outputs"]["2x"]),
            "1x": image_contract(OUTPUTS[f"png_1x_{orientation}"], COMMON_CROP["outputs"]["1x"]),
        }
        recomputed_outputs_match[orientation] = bool(
            np.array_equal(premultiplied_downsample(master, 2), two_x)
            and np.array_equal(premultiplied_downsample(master, 4), one_x)
        )
        metadata_geometry_matches[orientation] = metadata[orientation]["alpha_geometry"] == alpha_geometry(one_x)
        metadata_shadow_matches[orientation] = metadata[orientation]["engine_contact_shadow"] == derive_contact_shadow(one_x)

    manifest_files_exist = all(Path(entry["path"]).is_file() for entry in package["files"].values())
    manifest_hashes_match = all(sha256(Path(entry["path"])) == entry["sha256"] for entry in package["files"].values())
    metadata_hashes_match = all(
        sha256(OUTPUTS[f"metadata_{orientation}"]) == package["metadata_sha256"][orientation]
        for orientation in ("o000", "o090")
    )
    camera_source = source["camera"]["matrix_world"]
    camera_candidate = scene["camera"]["matrix_world"]
    camera_rotation_indices = [index for index in range(16) if index not in (3, 7, 11)]
    chair_center_0 = scene["orientations"]["o000"]["measurements"]["chair_center_world"]
    chair_center_90 = scene["orientations"]["o090"]["measurements"]["chair_center_world"]
    reproduction_scripts_match = all(
        Path(entry["path"]).is_file() and sha256(Path(entry["path"])) == entry["sha256"]
        for entry in package["reproduction_scripts"].values()
    )
    all_image_contracts_pass = all(
        report["dimensions_match"]
        and report["mode_rgba"]
        and report["has_transparency"]
        and report["has_body"]
        and report["transparent_corners"]
        and report["zero_alpha_rgb_bleed_pixels"] == 0
        and min(report["safe_padding"].values()) > 0
        for orientation in image_reports.values()
        for report in orientation.values()
    )

    checks = {
        "stable_source_asset_id_is_existing_furniture_research_seat": package["stable_asset_id"] == "furniture/research-seat",
        "candidate_key_is_revisioned_and_not_new_content_id": package["candidate_key"] == CANDIDATE["candidate_key"],
        "scoped_visual_approval_is_pinned_while_package_acceptance_remains_pending": (
            package["status"] == CANDIDATE["status"]
            and package["scoped_visual_approval"] == {
                "path": str(VISUAL_APPROVAL["path"]),
                "sha256": VISUAL_APPROVAL["sha256"],
                "kind": VISUAL_APPROVAL["kind"],
                "status": VISUAL_APPROVAL["status"],
                "package_contract_accepted": False,
                "production_authority": False,
            }
            and all(metadata[o]["scoped_visual_approval"] == package["scoped_visual_approval"] for o in metadata)
            and sha256(VISUAL_APPROVAL["path"]) == VISUAL_APPROVAL["sha256"]
        ),
        "previous_c0_r02_is_preserved_and_marked_superseded_by_targeted_fix": package["supersedes"]["status"] == "superseded-by-targeted-origin-footprint-overlay-fix" and Path(package["supersedes"]["manifest_path"]).is_file(),
        "precanonical_c0_r01_remains_preserved_as_history_only": package["history_only_precanonical"]["status"] == "superseded-pre-canonical-attempt-not-for-approval" and Path(package["history_only_precanonical"]["manifest_path"]).is_file(),
        "gate_4b_validation_passes": gate_4b["status"] == "pass" and all(gate_4b["checks"].values()),
        "gate_4c_regression_passes_16_of_16": gate_4c["status"] == "pass" and len(gate_4c["checks"]) == 16 and all(gate_4c["checks"].values()),
        "gate_4b_source_hash_preserved": sha256(AUTHORITY["gate_4b_source_0"]) == AUTHORITY["gate_4b_source_0_sha256"],
        "r2_blend_hash_preserved": sha256(AUTHORITY["lookdev_blend"]) == AUTHORITY["lookdev_blend_sha256"],
        "r2_data_hash_preserved": sha256(AUTHORITY["lookdev_data"]) == AUTHORITY["lookdev_data_sha256"],
        "c0_placement_approval_hash_preserved": sha256(AUTHORITY["c0_placement_approval"]) == AUTHORITY["c0_placement_approval_sha256"],
        "c0_placement_source_hash_preserved": sha256(AUTHORITY["c0_placement_source_0"]) == AUTHORITY["c0_placement_source_0_sha256"],
        "c0_placement_validation_hash_preserved": sha256(AUTHORITY["c0_placement_validation"]) == AUTHORITY["c0_placement_validation_sha256"],
        "c0_placement_validation_passes_13_of_13": c0_placement["status"].startswith("pass") and len(c0_placement["checks"]) == 13 and all(c0_placement["checks"].values()),
        "approval_records_exist": all(Path(AUTHORITY[key]).is_file() for key in ("lookdev_approval", "gate_4b_approval", "gate_4c_approval", "c0_placement_approval")),
        "object_names_identical_36": len(names) == 36 and names == sorted(candidate_90) and names == sorted(source_objects),
        "candidate_mesh_hashes_identical_36_of_36": mesh_hash_matches == 36,
        "candidate_mesh_hashes_match_4b_canonical_36_of_36": canonical_hash_matches == 36,
        "o090_world_matrices_use_one_shared_rigid_transform_36_of_36": rigid_world_matches == 36,
        "rigid_transform_is_approved_formula": package["rigid_transform"] == RIGID_TRANSFORM,
        "no_manual_screen_offset": package["rigid_transform"]["manual_screen_offset_pixels"] == [0, 0],
        "logical_footprints_are_2x2_for_both_orientations": package["logical_footprints"] == {key: [2, 2] for key in ORIENTATIONS},
        "approved_C0_chair_centers_are_reproduced": vectors_close(chair_center_0, [*PLACEMENT_AUTHORITY["chair_center_o000"], 0.0]) and vectors_close(chair_center_90, [*PLACEMENT_AUTHORITY["chair_center_o090"], 0.0]),
        "approved_C0_rearward_shift_is_applied_in_scene": abs((source["chair_root"]["center_world"][1] + 1.0 - chair_center_0[1]) - PLACEMENT_AUTHORITY["chair_rearward_shift_bu"]) <= 1e-6,
        "camera_orientation_matches_4b_and_target_translation_matches_2x2_center": vectors_close([camera_candidate[i] for i in camera_rotation_indices], [camera_source[i] for i in camera_rotation_indices]) and vectors_close([camera_candidate[3]-camera_source[3], camera_candidate[7]-camera_source[7], camera_candidate[11]-camera_source[11]], [0.0, 0.5, 0.0]),
        "camera_orthographic_scale_matches_4b_source": abs(scene["camera"]["orthographic_scale_actual"] - source["camera"]["orthographic_scale"]) <= 1e-6,
        "same_master_crop_for_both_orientations": package["common_master_crop"] == COMMON_CROP and not COMMON_CROP["direction_specific_crop_scale_or_offset"],
        "asset_axis_mapping_is_explicit_and_global_projection_unchanged": package["asset_axis_mapping"] == ASSET_AXIS_MAPPING and not package["asset_axis_mapping"]["changes_global_projection"],
        "source_world_to_runtime_grid_mapping_is_explicit": package["asset_axis_mapping"]["source_world_to_runtime_grid"] == {
            "formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
            "matrix": [[0, -1], [-1, 0]],
            "translation": [1.5, 1.5],
            "derived_from_logical_footprint": [2, 2],
        },
        "all_png_dimensions_alpha_padding_and_bleed_checks_pass": all_image_contracts_pass,
        "one_x_and_two_x_recompute_exactly_from_each_master": all(recomputed_outputs_match.values()),
        "opaque_bounds_and_hit_polygons_recompute_from_alpha": all(metadata_geometry_matches.values()),
        "engine_contact_shadows_recompute_from_alpha_and_r2_policy": all(metadata_shadow_matches.values()),
        "body_pngs_have_no_baked_shadow": all(not metadata[o]["engine_contact_shadow"]["baked_into_body_png"] for o in metadata),
        "scene_has_no_floor_or_mannequin": not scene["floor_geometry"] and not scene["mannequin_in_render"],
        "material_assignments_cover_all_36_objects": len(scene["material_assignments"]) == 36,
        "all_material_assignments_are_candidate_only": all(value.get("assignment_status", "C0-candidate-pending-approval") == "C0-candidate-pending-approval" for value in scene["material_assignments"].values()),
        "pixel_authoritative_origins_are_projected_and_inside_canvas": all(
            0 <= metadata[o]["pixel_authoritative_origin"]["1x_pixels"][0] < COMMON_CROP["outputs"]["1x"][0]
            and 0 <= metadata[o]["pixel_authoritative_origin"]["1x_pixels"][1] < COMMON_CROP["outputs"]["1x"][1]
            for o in metadata
        ),
        "runtime_footprint_polygons_match_64x32_handoff_formula": all(
            metadata[o]["runtime_footprint_polygon_1x"]
            == runtime_footprint_polygon(
                metadata[o]["pixel_authoritative_origin"]["1x_pixels"],
                metadata[o]["logical_footprint"],
            )
            for o in metadata
        ),
        "pixel_origins_use_source_far_tile_center_for_runtime_tile_zero": all(
            vectors_close(metadata[o]["pixel_authoritative_origin"]["world"], [1.5, 1.5, 0.0])
            and metadata[o]["pixel_origin_derivation"]["runtime_grid_coordinate"] == [0.0, 0.0]
            for o in metadata
        ),
        "all_physical_ground_supports_are_inside_runtime_2x2_guide": all(
            point_in_convex_polygon(
                support["1x_pixels"],
                metadata[o]["runtime_footprint_polygon_1x"],
            )
            for o in metadata
            for support in metadata[o]["ground_contact"]["physical_support_points"]
        ),
        "ground_planes_are_z_zero": all(metadata[o]["ground_contact"]["plane"] == {"normal": [0.0, 0.0, 1.0], "offset": 0.0} for o in metadata),
        "depth_anchors_derive_from_physical_supports": all(metadata[o]["depth_ordering"]["reference"] == "physical-ground-support-with-maximum-grid-x-plus-y" for o in metadata),
        "manifest_files_exist": manifest_files_exist,
        "manifest_sha256_values_match": manifest_hashes_match,
        "metadata_sha256_values_match": metadata_hashes_match,
        "reproduction_scripts_exist_and_sha256_values_match": reproduction_scripts_match,
        "review_sheet_set_is_complete": all(OUTPUTS[key].is_file() for key in ("review_structure", "review_1x", "review_overlay", "review_comparison")),
        "runtime_catalog_and_source_registration_remain_false": not scene["runtime_registration"] and not scene["production_approval"],
    }
    passed = sum(bool(value) for value in checks.values())
    report = {
        "schema_version": 1,
        **CANDIDATE,
        "status": "pass" if passed == len(checks) else "fail",
        "summary": {"passed": passed, "total": len(checks)},
        "checks": checks,
        "object_regression": {
            "count": len(names),
            "same_mesh_hashes": mesh_hash_matches,
            "canonical_mesh_hashes": canonical_hash_matches,
            "shared_rigid_world_matrices": rigid_world_matches,
        },
        "image_reports": image_reports,
        "recomputed_outputs_match": recomputed_outputs_match,
        "metadata_geometry_matches": metadata_geometry_matches,
        "metadata_shadow_matches": metadata_shadow_matches,
        "package_manifest": {"path": str(OUTPUTS["package_manifest"]), "sha256": sha256(OUTPUTS["package_manifest"])},
        "approval_boundary": "scoped-visual-approved-package-contract-and-production-promotion-pending",
        "not_approved": [
            "anchor-and-material-production-authority",
            "final-runtime-package-contract-acceptance",
            "runtime-PNG-promotion-and-Phaser-registration",
            "BootScene-or-content-save-changes",
            "sit-idle-work-keyboard-contact",
            "character-or-mannequin-runtime-render",
        ],
    }
    OUTPUTS["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"C0_VALIDATION={OUTPUTS['validation']}")
    print(f"C0_VALIDATION_STATUS={report['status']}")
    print(f"C0_VALIDATION_CHECKS={passed}/{len(checks)}")
    if report["status"] != "pass":
        failed = [key for key, value in checks.items() if not value]
        raise SystemExit(f"Validation failed: {failed}")


if __name__ == "__main__":
    main()
