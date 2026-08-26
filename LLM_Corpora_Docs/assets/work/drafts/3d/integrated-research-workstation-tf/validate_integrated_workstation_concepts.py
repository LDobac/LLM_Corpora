"""Deterministic first-visual-gate validation and SHA-256 provenance.

This validator deliberately separates visual approval from technical feasibility.
It proves the hard gate invariants that can be established before a user selects a
concept.  Final skinned-rig, mesh-union/BVH, and runtime-package checks remain
deferred by design.
"""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
from typing import Any

from PIL import Image


TF_ROOT = Path(__file__).resolve().parent
DOCS_ROOT = TF_ROOT.parents[4]
REVIEW_ROOT = DOCS_ROOT / "assets/work/review/3d/integrated-research-workstation-tf"
PROMPT_ROOT = DOCS_ROOT / "assets/work/prompts/3d/integrated-research-workstation-tf"

VALIDATION_PATH = TF_ROOT / "integrated-research-workstation_tf-validation_r01.json"
PROVENANCE_PATH = TF_ROOT / "integrated-research-workstation_tf-provenance_r01.json"

METADATA_PATHS = sorted(TF_ROOT.glob("concept-*_r01.metadata.json"))
EXPECTED_CONCEPTS = {"A", "B", "C"}
EXPECTED_TOPOLOGIES = {"halo", "bridge", "sidecar"}
EXPECTED_STATUS = "experimental-replacement-candidate-first-visual-gate-unapproved"
EXPECTED_AUTHORITY = "visual-gate-only-no-P1-4B-4C-C0-R2-catalog-runtime-replacement"
EXPECTED_RIGID_FORMULA = ["y", "2-x", "z"]
EXPECTED_RIGID_PIVOT = [1.0, 1.0, 0.0]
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


def assert_points_rigid(source: list[list[float]], target: list[list[float]], label: str) -> None:
    assert len(source) == len(target), f"{label}: point count differs"
    for index, (source_point, target_point) in enumerate(zip(source, target)):
        expected = transformed(source_point)
        assert all(close(a, b) for a, b in zip(expected, target_point)), (
            f"{label}[{index}]: {target_point} != {expected}"
        )


def alpha_bbox(path: Path) -> dict[str, Any]:
    with Image.open(path) as image:
        rgba = image.convert("RGBA")
        bbox = rgba.getchannel("A").getbbox()
        assert bbox is not None, f"empty alpha: {path}"
        left, top, right, bottom = bbox
        corners = [rgba.getpixel(point)[3] for point in ((0, 0), (rgba.width - 1, 0), (0, rgba.height - 1), (rgba.width - 1, rgba.height - 1))]
        return {
            "pixels": [rgba.width, rgba.height],
            "alpha_bbox": [left, top, right, bottom],
            "alpha_bbox_height_px": bottom - top,
            "transparent_corners": all(alpha == 0 for alpha in corners),
        }


def validate_concept(metadata_path: Path) -> dict[str, Any]:
    data = json.loads(metadata_path.read_text(encoding="utf-8"))
    concept = data["concept"]

    assert data["status"] == EXPECTED_STATUS
    assert data["authority_boundary"] == EXPECTED_AUTHORITY
    assert data["logical_footprint"] == {"o000": [2, 2], "o090": [2, 2]}
    assert data["projection"]["type"] == "orthographic-isometric-2to1"
    assert data["projection"]["tile_pixels_1x"] == [64, 32]
    assert data["projection"]["render_pixels_1x"] == [256, 205]
    assert data["projection"]["render_pixels_4x"] == [1024, 820]
    assert data["rigid_orientation"]["formula"] == EXPECTED_RIGID_FORMULA
    assert data["rigid_orientation"]["pivot"] == EXPECTED_RIGID_PIVOT
    assert data["rigid_orientation"]["manual_screen_offset"] == [0.0, 0.0]
    assert data["rigid_orientation"]["same_system_root"] is True
    assert close(data["standing"]["projected_pixels_1x"], 80.0, 1.0e-3)
    assert 2.5 <= data["standing"]["head_count"] <= 3.0
    assert data["normalization_feasibility"]["all_mesh_object_scales_unit"] is True
    assert data["normalization_feasibility"]["all_pose_bone_scales_unit"] is True
    assert data["normalization_feasibility"]["bone_count"] >= 12

    bounds = data["dimensions"]["system_world_bounds_o000"]
    assert bounds["min"][0] >= -TOLERANCE and bounds["min"][1] >= -TOLERANCE
    assert bounds["max"][0] <= 2.0 + TOLERANCE and bounds["max"][1] <= 2.0 + TOLERANCE

    for name, gap in data["contact_construction"].items():
        if name.endswith("_gap_bu"):
            assert close(gap, 0.0), f"{concept} {name}: non-zero construction gap"

    contacts_0 = data["contacts"]["o000"]
    contacts_90 = data["contacts"]["o090"]
    assert set(contacts_0) == set(contacts_90)
    for name in contacts_0:
        expected = transformed(contacts_0[name]["world"])
        actual = contacts_90[name]["world"]
        assert all(close(a, b) for a, b in zip(expected, actual)), f"{concept} contact {name}"

    assert_points_rigid(
        data["interaction_envelope"]["o000_world"],
        data["interaction_envelope"]["o090_world"],
        f"{concept} interaction envelope",
    )
    assert_points_rigid(
        data["ground_supports"]["o000"],
        data["ground_supports"]["o090"],
        f"{concept} ground supports",
    )

    for orientation in ("o000", "o090"):
        for point in data["interaction_envelope"][f"{orientation}_world"]:
            assert -TOLERANCE <= point[0] <= 2.0 + TOLERANCE
            assert -TOLERANCE <= point[1] <= 2.0 + TOLERANCE
        for point in data["ground_supports"][orientation]:
            assert -TOLERANCE <= point[0] <= 2.0 + TOLERANCE
            assert -TOLERANCE <= point[1] <= 2.0 + TOLERANCE
            assert close(point[2], 0.0)

    output_checks: dict[str, Any] = {}
    for output_key, output_value in data["outputs"].items():
        output_path = Path(output_value)
        assert output_path.exists(), f"missing {output_key}: {output_path}"
        actual_hash = sha256(output_path)
        assert actual_hash == data["output_sha256"][output_key], f"hash mismatch: {output_path}"
        output_checks[output_key] = {"path": str(output_path), "sha256": actual_hash}

    image_checks: dict[str, Any] = {}
    for output_key in ("seated_o000_4x", "seated_o090_4x"):
        check = alpha_bbox(Path(data["outputs"][output_key]))
        assert check["pixels"] == [1024, 820]
        assert check["transparent_corners"]
        image_checks[output_key] = check
    for output_key in ("seated_o000_1x", "seated_o090_1x"):
        check = alpha_bbox(Path(data["outputs"][output_key]))
        assert check["pixels"] == [256, 205]
        assert check["transparent_corners"]
        image_checks[output_key] = check

    standing_alpha: dict[str, Any] = {}
    for direction in ("front", "right", "back", "left"):
        key = f"character_{direction}_1x"
        check = alpha_bbox(Path(data["outputs"][key]))
        assert check["pixels"] == [256, 205]
        assert check["transparent_corners"]
        # The approved P1 pipeline defines 80px as the projection of its common-XY
        # foot-contact-to-crown anchor.  Its full isometric alpha silhouette is
        # about 92.5px at 1x because head/feet depth also projects vertically.
        # Keep that distinction explicit: the anchor is asserted above at 80px,
        # while this band guards actual-scale raster readability and clipping.
        assert 88 <= check["alpha_bbox_height_px"] <= 95, (concept, direction, check)
        standing_alpha[direction] = check

    for output_key in ("structure_top", "structure_front", "structure_side"):
        with Image.open(Path(data["outputs"][output_key])) as image:
            assert image.size == (720, 720)

    for source in data["source_provenance"].values():
        source_path = Path(source["path"])
        assert source_path.exists()
        assert sha256(source_path) == source["sha256"]

    return {
        "concept": concept,
        "design_id": data["design"]["id"],
        "topology": data["design"]["topology"],
        "projected_character_height_px_1x": data["standing"]["projected_pixels_1x"],
        "head_count": data["standing"]["head_count"],
        "world_bounds_o000": bounds,
        "contact_gaps_bu": {
            name: gap
            for name, gap in data["contact_construction"].items()
            if name.endswith("_gap_bu")
        },
        "interaction_waypoints": len(data["interaction_envelope"]["o000_world"]),
        "rig_feasibility": {
            "armature": data["normalization_feasibility"]["armature"],
            "bone_count": data["normalization_feasibility"]["bone_count"],
            "all_mesh_object_scales_unit": True,
            "all_pose_bone_scales_unit": True,
            "final_binding": "deferred-until-user-selection",
        },
        "standing_character_alpha_checks": standing_alpha,
        "seated_image_checks": image_checks,
        "outputs": output_checks,
        "result": "PASS-first-visual-gate-technical-feasibility",
    }


def validate_protected_authority() -> dict[str, Any]:
    results: dict[str, Any] = {}
    for label, (path, expected_hash) in PROTECTED_AUTHORITY.items():
        assert path.exists(), f"protected authority missing: {path}"
        actual_hash = sha256(path)
        assert actual_hash == expected_hash, f"protected authority hash changed: {label}"
        results[label] = {"path": str(path), "sha256": actual_hash, "matches_approved_record": True}
    return results


def collect_provenance(extra_paths: list[Path]) -> dict[str, Any]:
    items: dict[str, Any] = {}
    candidates = [
        TF_ROOT / "TF_BRIEF.md",
        TF_ROOT / "integrated_workstation_spec.py",
        TF_ROOT / "test_integrated_workstation_spec.py",
        TF_ROOT / "build_integrated_workstation_concepts.py",
        TF_ROOT / "make_integrated_workstation_review_sheets.py",
        TF_ROOT / "validate_integrated_workstation_concepts.py",
        TF_ROOT / "integrated-research-workstation_tf-review-manifest_r01.json",
        PROMPT_ROOT / "integrated-greybox-concepts_r01.md",
        *METADATA_PATHS,
        *sorted(TF_ROOT.glob("concept-*_r01.blend")),
        *sorted(REVIEW_ROOT.glob("*.png")),
        *extra_paths,
    ]
    for path in candidates:
        assert path.exists(), f"provenance input missing: {path}"
        relative = path.relative_to(DOCS_ROOT).as_posix()
        items[relative] = {"bytes": path.stat().st_size, "sha256": sha256(path)}
    return dict(sorted(items.items()))


def main() -> None:
    assert len(METADATA_PATHS) == 3, f"expected 3 metadata files, found {len(METADATA_PATHS)}"
    concepts = [validate_concept(path) for path in METADATA_PATHS]
    assert {item["concept"] for item in concepts} == EXPECTED_CONCEPTS
    assert {item["topology"] for item in concepts} == EXPECTED_TOPOLOGIES

    protected_authority = validate_protected_authority()
    validation = {
        "schema_version": 1,
        "gate": "integrated-research-workstation-tf-first-visual-gate",
        "revision": "r01",
        "generated_by": "validate_integrated_workstation_concepts.py",
        "status": "PASS-technical-feasibility-unapproved-visual-selection-required",
        "scope": {
            "hard_constraints_validated": [
                "2x2 logical footprint at o000 and o090",
                "2:1 projection with 64x32 tile vectors",
                "80px standing character projection anchor",
                "root-only rigid o000-to-o090 equivalence",
                "ground/support/contact construction and in-footprint interaction envelope",
                "normalized mesh transforms and unit pose-bone scale feasibility",
                "isolated experimental status and authority boundary",
            ],
            "visual_reviewed": [
                "actual-1x seated readability",
                "natural whole-system proportion and silhouette",
                "no obvious visible furniture/body interpenetration in review renders",
                "pelvis/back/feet/hands contact relationship",
            ],
            "deferred_until_user_selection": [
                "final skinned rig and deformation envelopes",
                "mesh union and triangle/BVH supporting checks",
                "production materials and high-resolution rendering",
                "runtime package, catalog, or authority promotion",
            ],
        },
        "visual_vs_technical_approval": {
            "technical_feasibility": "PASS for first visual gate",
            "visual_approval": "NOT_GRANTED — explicit user concept selection required",
        },
        "concepts": concepts,
        "protected_authority_integrity": protected_authority,
        "review_note": (
            "No obvious visible intersections were found in the generated first-gate sheets. "
            "Connected greybox limb primitives intentionally meet at their joints; final skin/BVH "
            "normalization is deferred until one concept is selected."
        ),
    }
    VALIDATION_PATH.write_text(json.dumps(validation, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    provenance = {
        "schema_version": 1,
        "gate": "integrated-research-workstation-tf-first-visual-gate",
        "revision": "r01",
        "generated_by": "validate_integrated_workstation_concepts.py",
        "hash_algorithm": "SHA-256",
        "self_exclusion": "this provenance file is intentionally not self-hashed",
        "files": collect_provenance([VALIDATION_PATH]),
    }
    PROVENANCE_PATH.write_text(json.dumps(provenance, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"PASS: {len(concepts)} integrated concepts")
    print(f"PASS: {len(protected_authority)} protected authority hashes")
    print(f"validation: {VALIDATION_PATH}")
    print(f"provenance: {PROVENANCE_PATH}")


if __name__ == "__main__":
    main()
