"""Deterministic technical validation and provenance for Bridge Bay r02."""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
from typing import Any

from PIL import Image


HERE = Path(__file__).resolve().parent
DOCS_ROOT = HERE.parents[4]
WORK_DIR = DOCS_ROOT / "assets/work"
REVIEW_DIR = WORK_DIR / "review/3d/integrated-research-workstation-tf"
PROMPT_DIR = WORK_DIR / "prompts/3d/integrated-research-workstation-tf"

METADATA_PATH = HERE / "concept-b_bridge-bay-selected_r02.metadata.json"
INSPECTION_PATH = HERE / "concept-b_bridge-bay-selected_r02.blend-inspection.json"
REVIEW_MANIFEST_PATH = HERE / "integrated-research-workstation_bridge-bay-selected_review-manifest_r02.json"
REVIEW_SHEET_PATH = REVIEW_DIR / "integrated-research-workstation_bridge-bay-selected_final-review_r02.png"
VALIDATION_PATH = HERE / "integrated-research-workstation_bridge-bay-selected_validation_r02.json"
PROVENANCE_PATH = HERE / "integrated-research-workstation_bridge-bay-selected_provenance_r02.json"
TOLERANCE = 1.0e-6

PROTECTED_AUTHORITY = {
    "P1_character_structure": (
        DOCS_ROOT / "assets/work/drafts/3d/character-pilot/character-c_structure-pilot_r01.blend",
        "ADC1E2B09818B32F38B689CC94B4DA4FD84892E15B21A8DB24DAEAAC5FFB7CF0",
    ),
    "4B_chair_desk_o000": (
        DOCS_ROOT / "assets/work/drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_0deg-greybox_r02t01.blend",
        "66E09CD3B019C39C9E5A3AE1BFFAFE1459144202E0DA3704743A489A6E09ADEE",
    ),
    "4B_chair_desk_o090": (
        DOCS_ROOT / "assets/work/drafts/3d/research-seat-pilot/research-seat-pilot_chair-desk_90deg-greybox_r02.blend",
        "D8EA7215179E7533FFE3911DB2202C41434590A23400CF93B4BE0D7F4A1AE6A1",
    ),
    "4C_seated_contact_o000": (
        DOCS_ROOT / "assets/work/drafts/3d/research-seat-pilot/research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.blend",
        "5805A5577349646F0FBC5D0007B371D4A79F94A5493031A083C8CE286CFADE55",
    ),
    "4C_seated_contact_o090": (
        DOCS_ROOT / "assets/work/drafts/3d/research-seat-pilot/research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.blend",
        "6853EA59C81F7B09EDEBA73477F05BB623BE93A19A67E7C2AC885E7ADCB7D4E6",
    ),
    "C0_2x2_o000": (
        DOCS_ROOT / "assets/work/drafts/3d/c0-research-seat-2x2/c0-research-seat_2x2_0deg-greybox_r01.blend",
        "F4AB1B744C68278AEB6FD3CF70C960EC9EE2E2C20899BCC16D84950DF2033B6B",
    ),
    "C0_2x2_o090": (
        DOCS_ROOT / "assets/work/drafts/3d/c0-research-seat-2x2/c0-research-seat_2x2_90deg-greybox_r01.blend",
        "7795570E5D077432639AB707897865C8E5F4A5ECD7515ADB89F540BB59716452",
    ),
    "R2_common_lookdev": (
        DOCS_ROOT / "assets/work/drafts/3d/common-lookdev-anchor/common-lookdev-anchor_r02.blend",
        "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
    ),
    "C0_runtime_approval": (
        DOCS_ROOT / "assets/work/approved/3d/research-seat-runtime-candidate/research-seat_c0-r02t01.scoped-visual-approval.yaml",
        "F45AC895E826DE21B84AE377F9B4871D5C2A0CFCB3FB99F2748B82E1DB838A65",
    ),
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def close(a: float, b: float, tolerance: float = TOLERANCE) -> bool:
    return math.isclose(float(a), float(b), abs_tol=tolerance, rel_tol=0.0)


def transformed(point: list[float]) -> list[float]:
    return [point[1], 2.0 - point[0], point[2]]


def image_report(path: Path) -> dict[str, Any]:
    with Image.open(path) as image:
        rgba = image.convert("RGBA")
        bbox = rgba.getchannel("A").getbbox()
        assert bbox is not None, f"empty alpha: {path}"
        corners = [rgba.getpixel(point)[3] for point in ((0, 0), (rgba.width - 1, 0), (0, rgba.height - 1), (rgba.width - 1, rgba.height - 1))]
        return {
            "pixels": [rgba.width, rgba.height],
            "alpha_bbox": list(bbox),
            "alpha_bbox_height_px": bbox[3] - bbox[1],
            "transparent_corners": all(value == 0 for value in corners),
        }


def validate_outputs(metadata: dict[str, Any]) -> dict[str, Any]:
    reports: dict[str, Any] = {}
    for key, value in metadata["outputs"].items():
        path = Path(value)
        assert path.exists(), f"missing output: {path}"
        actual_hash = sha256(path)
        assert actual_hash == metadata["output_sha256"][key], f"hash mismatch: {path}"
        reports[key] = {"path": str(path), "bytes": path.stat().st_size, "sha256": actual_hash}

    for orientation in ("o000", "o090"):
        four = image_report(Path(metadata["outputs"][f"work_{orientation}_4x"]))
        one = image_report(Path(metadata["outputs"][f"work_{orientation}_1x"]))
        assert four["pixels"] == [1024, 820] and four["transparent_corners"]
        assert one["pixels"] == [256, 205] and one["transparent_corners"]
        reports[f"work_{orientation}_4x"]["image"] = four
        reports[f"work_{orientation}_1x"]["image"] = one

    for direction in ("front", "right", "back", "left"):
        four = image_report(Path(metadata["outputs"][f"character_{direction}_4x"]))
        one = image_report(Path(metadata["outputs"][f"character_{direction}_1x"]))
        assert four["pixels"] == [1024, 820] and four["transparent_corners"]
        assert one["pixels"] == [256, 205] and one["transparent_corners"]
        # Same approved P1 camera/unit convention: 80px common-XY anchor and
        # roughly 90px complete isometric silhouette including body depth.
        assert 88 <= one["alpha_bbox_height_px"] <= 96
        reports[f"character_{direction}_4x"]["image"] = four
        reports[f"character_{direction}_1x"]["image"] = one

    for state in ("approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"):
        report = image_report(Path(metadata["outputs"][f"state_{state}"]))
        assert report["pixels"] == [720, 576] and report["transparent_corners"]
        reports[f"state_{state}"]["image"] = report
    for view in ("top", "front", "side"):
        report = image_report(Path(metadata["outputs"][f"structure_{view}"]))
        assert report["pixels"] == [720, 720] and report["transparent_corners"]
        reports[f"structure_{view}"]["image"] = report
    return reports


def validate_protected_authority() -> dict[str, Any]:
    report: dict[str, Any] = {}
    for label, (path, expected_hash) in PROTECTED_AUTHORITY.items():
        assert path.exists(), f"protected authority missing: {path}"
        actual_hash = sha256(path)
        assert actual_hash == expected_hash, f"protected authority changed: {label}"
        report[label] = {"path": str(path), "sha256": actual_hash, "matches_approved_record": True}
    return report


def collect_provenance(extra_paths: list[Path]) -> dict[str, Any]:
    candidates = [
        HERE / "TF_BRIEF.md",
        HERE / "B_SELECTION_RECORD.md",
        HERE / "bridge_bay_selected_spec.py",
        HERE / "test_bridge_bay_selected_spec.py",
        HERE / "build_bridge_bay_selected_refinement.py",
        HERE / "inspect_bridge_bay_selected_blend.py",
        HERE / "make_bridge_bay_selected_review_sheet.py",
        HERE / "validate_bridge_bay_selected_refinement.py",
        HERE / "concept-b_bridge-bay-selected_r02.blend",
        METADATA_PATH,
        INSPECTION_PATH,
        REVIEW_MANIFEST_PATH,
        REVIEW_SHEET_PATH,
        PROMPT_DIR / "bridge-bay-selected-refinement_r02.md",
        *sorted((HERE / "renders/b-selected-r02").glob("*.png")),
        *extra_paths,
    ]
    result: dict[str, Any] = {}
    for path in candidates:
        assert path.exists(), f"provenance input missing: {path}"
        relative = path.relative_to(DOCS_ROOT).as_posix()
        result[relative] = {"bytes": path.stat().st_size, "sha256": sha256(path)}
    return dict(sorted(result.items()))


def main() -> None:
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    inspection = json.loads(INSPECTION_PATH.read_text(encoding="utf-8"))
    review_manifest = json.loads(REVIEW_MANIFEST_PATH.read_text(encoding="utf-8"))

    assert metadata["status"] == "selected-refinement-candidate-final-visual-gate-unapproved"
    assert metadata["selection"]["source_concept"] == "B"
    assert metadata["selection"]["final_refined_visual_approval"] == "pending"
    assert metadata["authority_boundary"] == "no-P1-4B-4C-C0-R2-catalog-runtime-replacement"
    assert metadata["hard_constraints"]["logical_footprint"] == {"o000": [2, 2], "o090": [2, 2]}
    assert metadata["projection"]["type"] == "orthographic-isometric-2to1"
    assert metadata["projection"]["tile_pixels_1x"] == [64, 32]
    assert metadata["projection"]["column_vector_pixels_1x"] == [32, -16]
    assert metadata["projection"]["row_vector_pixels_1x"] == [-32, -16]
    assert close(metadata["projection"]["standing_anchor_projected_pixels_1x"], 80.0, 1.0e-3)
    assert metadata["rigid_orientation"]["formula"] == ["y", "2-x", "z"]
    assert metadata["rigid_orientation"]["pivot"] == [1.0, 1.0, 0.0]
    assert metadata["rigid_orientation"]["same_system_root"] is True
    assert metadata["rigid_orientation"]["manual_screen_offset"] == [0.0, 0.0]

    bounds = metadata["dimensions"]["system_world_bounds_work_o000"]
    assert bounds["min"][0] >= -TOLERANCE and bounds["min"][1] >= -TOLERANCE
    assert bounds["max"][0] <= 2.0 + TOLERANCE and bounds["max"][1] <= 2.0 + TOLERANCE
    assert close(metadata["dimensions"]["chair_travel_bu"], 0.30)
    assert 2.5 <= metadata["dimensions"]["head_count"] <= 3.0

    for name, gap in metadata["contact_gaps_bu"].items():
        assert close(gap, 0.0, 1.0e-9), f"{name}: {gap}"
    assert set(metadata["contacts"]["o000"]) == set(metadata["contacts"]["o090"])
    for name, source in metadata["contacts"]["o000"].items():
        target = metadata["contacts"]["o090"][name]["world"]
        expected = transformed(source["world"])
        assert all(close(a, b) for a, b in zip(target, expected)), f"rigid contact mismatch: {name}"
    for source, target in zip(metadata["interaction"]["path_o000"], metadata["interaction"]["path_o090"]):
        expected = transformed(source)
        assert all(close(a, b) for a, b in zip(target, expected))

    rig = metadata["rig_and_binding"]
    assert rig["total_bones"] == 16
    assert rig["deform_bones"] == rig["expected_deform_bones"] == 15
    assert rig["binding"]["bound_mesh_objects"] == rig["binding"]["mesh_objects"]
    assert rig["binding"]["all_vertices_weighted"] is True
    assert rig["pose_scale"]["all_states_unit"] is True
    assert rig["normalized_transform_report"]["all_mesh_object_scales_unit"] is True
    assert set(metadata["interaction"]["actions"]["states"]) == {
        "stand_review", "approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"
    }

    collision = metadata["collision_validation"]
    assert collision["all_interaction_states_clear"] is True
    assert collision["blocking_state_count"] == 0
    assert len(collision["states"]) == 6
    for state, report in collision["states"].items():
        assert report["blocking_pair_count"] == 0, state

    assert inspection["result"] == "PASS"
    assert inspection["scene"]["selected_source_concept"] == "B"
    assert inspection["scene"]["production_authority"] is False
    assert inspection["scene"]["runtime_or_catalog_change"] is False
    assert inspection["projection"]["type"] == "ORTHO"
    assert close(inspection["projection"]["orthographic_scale"], metadata["projection"]["orthographic_scale"])
    assert inspection["rig"]["total_bones"] == rig["total_bones"]
    assert inspection["rig"]["deform_bones"] == rig["deform_bones"]
    assert inspection["rig"]["all_pose_scales_unit"] is True
    assert inspection["binding"]["all_bound_to_canonical_rig"] is True
    assert inspection["binding"]["all_vertices_weighted"] is True
    assert inspection["normalization"]["all_mesh_object_scales_unit"] is True
    assert inspection["normalization"]["system_root_scale_unit"] is True
    assert inspection["normalization"]["rig_object_scale_unit"] is True
    assert set(inspection["rig"]["pose_markers"]) == {
        "stand_review", "approach", "pre_sit", "sit_out", "work", "exit_sit", "depart"
    }

    output_report = validate_outputs(metadata)
    for source in metadata["source_provenance"].values():
        path = Path(source["path"])
        assert path.exists() and sha256(path) == source["sha256"]

    assert REVIEW_SHEET_PATH.exists()
    with Image.open(REVIEW_SHEET_PATH) as sheet:
        assert sheet.size == (3000, 3700)
    assert review_manifest["status"] == "final-visual-gate-unapproved"
    assert review_manifest["sheet"]["sha256"] == sha256(REVIEW_SHEET_PATH)
    assert review_manifest["metadata"]["sha256"] == sha256(METADATA_PATH)
    assert review_manifest["blend"]["sha256"] == sha256(Path(metadata["outputs"]["blend"]))

    protected = validate_protected_authority()
    validation = {
        "schema_version": 1,
        "asset_id": "experimental/integrated-research-workstation/bridge-bay-selected",
        "revision": "r02",
        "generated_by": "validate_bridge_bay_selected_refinement.py",
        "status": "PASS-technical-refinement-final-visual-approval-pending",
        "selection": {
            "concept": "B — Bridge Bay",
            "concept_visual_selection": "recorded",
            "refined_final_visual_approval": "pending",
        },
        "technical_approval": {
            "result": "PASS",
            "hard_constraints": "PASS",
            "saved_blend_inspection": "PASS",
            "canonical_rig_and_binding": "PASS",
            "interaction_state_bvh": "PASS — zero blocking states",
            "contact_graph": "PASS",
            "deterministic_output_hashes": "PASS",
        },
        "validated": {
            "logical_footprint": {"o000": [2, 2], "o090": [2, 2]},
            "standing_anchor_px_1x": metadata["projection"]["standing_anchor_projected_pixels_1x"],
            "system_bounds_work_o000": bounds,
            "rig_bones": rig["total_bones"],
            "deform_bones": rig["deform_bones"],
            "bound_mesh_objects": rig["binding"]["bound_mesh_objects"],
            "interaction_states_bvh_checked": len(collision["states"]),
            "blocking_states": collision["blocking_state_count"],
            "contact_gaps_bu": metadata["contact_gaps_bu"],
        },
        "visual_review": {
            "sheet": str(REVIEW_SHEET_PATH),
            "manual_review_note": "No obvious inappropriate visible intersection found in work, structure, contact, or interaction panels.",
            "decision_required": "Approve or reject refined B r02; technical PASS does not promote authority.",
        },
        "outputs": output_report,
        "saved_blend_inspection": {"path": str(INSPECTION_PATH), "sha256": sha256(INSPECTION_PATH)},
        "protected_authority_integrity": protected,
        "deferred": [
            "runtime package and catalog changes",
            "promotion to approved authority",
            "production animation polish beyond the validated structural sequence",
        ],
    }
    VALIDATION_PATH.write_text(json.dumps(validation, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    provenance = {
        "schema_version": 1,
        "asset_id": "experimental/integrated-research-workstation/bridge-bay-selected",
        "revision": "r02",
        "generated_by": "validate_bridge_bay_selected_refinement.py",
        "hash_algorithm": "SHA-256",
        "self_exclusion": "this provenance file is intentionally not self-hashed",
        "files": collect_provenance([VALIDATION_PATH]),
    }
    PROVENANCE_PATH.write_text(json.dumps(provenance, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("PASS: Bridge Bay selected r02 technical refinement")
    print(f"validation: {VALIDATION_PATH}")
    print(f"provenance: {PROVENANCE_PATH}")


if __name__ == "__main__":
    main()
