"""Validate the selected-A continuous-cushion R2 package."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import validate_c1_sofa_candidates as base
from c1_sofa_spec_r02 import CHANGE_DECISION, COMPONENTS, FOOTPRINT, MATERIAL_CANDIDATES, NOT_APPROVED, OUTPUTS, STATUS


def main() -> None:
    metadata = json.loads(OUTPUTS["metadata"].read_text(encoding="utf-8"))
    manifest = json.loads(OUTPUTS["manifest"].read_text(encoding="utf-8"))
    inspection_path = OUTPUTS["validation"].parent / "sofa_c1-r02.scene-inspection.json"
    inspection = json.loads(inspection_path.read_text(encoding="utf-8"))
    baseline_path = OUTPUTS["validation"].parent / "sofa_c1-r02.determinism-baseline.json"
    baseline = json.loads(baseline_path.read_text(encoding="utf-8"))
    checks = []
    def record(name, passed, measured): base.record(checks, name, passed, measured)

    record("status-r02-pending", metadata["status"] == STATUS and metadata["stable_asset_id"] is False, [metadata["status"], metadata["stable_asset_id"]])
    record("selected-A-only", metadata["candidate_count"] == 1 and set(metadata["candidate_definitions"]) == {"A"}, metadata["candidate_definitions"])
    record("A-material-preserved", metadata["candidate_definitions"]["A"]["shell"] == "molded_plastic_steel_blue", metadata["candidate_definitions"]["A"])
    record("full-visual-pending", CHANGE_DECISION["full_visual_approval"] == "pending-r02-geometry-review", CHANGE_DECISION)
    record("square-footprint", metadata["logical_footprint"] == {"o000": [2, 2], "o090": [2, 2]}, metadata["logical_footprint"])
    record("rigid-transform", metadata["rigid_transform"]["formula"] == ["y", "2-x", "z"] and metadata["rigid_transform"]["manual_screen_offset"] == [0.0, 0.0], metadata["rigid_transform"])
    roles = [component["role"] for component in COMPONENTS]
    record("one-continuous-seat", roles.count("continuous-seat-cushion") == 1, roles)
    record("one-continuous-back", roles.count("continuous-back-cushion") == 1, roles)
    record("no-split-cushion-role", not any(("left" in role or "right" in role) for role in roles if "cushion" in role), roles)
    record("component-count-9", len(COMPONENTS) == 9, len(COMPONENTS))
    base.COMPONENTS = COMPONENTS
    bounds = base.physical_bounds()
    record("physical-xy-inside-2x2", bounds["min"][0] >= 0 and bounds["min"][1] >= 0 and bounds["max"][0] <= 2 and bounds["max"][1] <= 2, bounds)
    record("ground-contact-z0", abs(bounds["min"][2]) <= 1e-9, bounds["min"][2])
    record("scene-inspection", inspection["status"] == "pass", f"{inspection['passed']}/{inspection['total']}")
    record("mesh-hash-scene-metadata", inspection["mesh_hashes"] == metadata["mesh_hashes"], len(inspection["mesh_hashes"]))
    record("mesh-hash-manifest-metadata", {item["name"]: item["mesh_sha256"] for item in manifest["objects"]} == metadata["mesh_hashes"], len(manifest["objects"]))

    image_reports = {}
    alpha_groups = {"o000": [], "o090": []}
    all_outputs = {"greybox": metadata["greybox_outputs"], "A": metadata["candidate_outputs"]["A"]}
    for variant, orientations in all_outputs.items():
        for orientation, paths in orientations.items():
            for scale_key, expected_size in (("master_4x", [1024, 820]), ("one_x", [256, 205])):
                path = Path(paths[scale_key])
                key = f"{variant}-{orientation}-{scale_key}"
                report = base.image_report(path)
                image_reports[key] = report
                record(f"{key}-dimensions", report["pixels"] == expected_size, report["pixels"])
                record(f"{key}-transparent-corners", report["transparent_corners"], report["corner_rgba"])
                record(f"{key}-zero-rgb", report["zero_rgb_at_zero_alpha"], report["transparent_rgb_bleed_pixels"])
                record(f"{key}-not-clipped", report["margins"] is not None and min(report["margins"]) >= 2, report["margins"])
                record(f"{key}-partial-alpha", report["partial_alpha_pixels"] > 0, report["partial_alpha_pixels"])
                if scale_key == "one_x":
                    record(f"{key}-opaque-area", report["opaque_pixels"] >= 2500, report["opaque_pixels"])
                    alpha_groups[orientation].append(report["alpha_sha256"])
    for orientation, hashes in alpha_groups.items():
        record(f"{orientation}-same-alpha-greybox-A", len(set(hashes)) == 1, hashes)

    current_hashes = {path.name: base.sha256(path) for path in sorted(SCRIPT_DIR.glob("sofa_c1-r02_*_o*_*.png"))}
    record("repeat-build-count-8", len(current_hashes) == baseline["body_render_count"] == 8, len(current_hashes))
    record("repeat-build-hashes-8", current_hashes == baseline["hashes"], {"matched": sum(current_hashes.get(key) == value for key, value in baseline["hashes"].items()), "total": 8})
    review_outputs = [OUTPUTS["greybox_sheet"], OUTPUTS["visual_gate"], OUTPUTS["technical_sheet"]]
    record("review-sheets", all(path.exists() for path in review_outputs), [str(path) for path in review_outputs])
    record("approval-boundary", set(NOT_APPROVED).issubset(metadata["not_approved"]), metadata["not_approved"])

    validation = {
        "schema_version": 1,
        "status": "pass" if all(item["passed"] for item in checks) else "fail",
        "passed": sum(item["passed"] for item in checks),
        "total": len(checks),
        "checks": checks,
        "metrics": {
            "physical_bounds_bu": bounds,
            "component_count": len(COMPONENTS),
            "continuous_cushion_count": 2,
            "body_render_count": len(current_hashes),
            "saved_scene_inspection": f"{inspection['passed']}/{inspection['total']}",
            "deterministic_hash_matches": f"{sum(current_hashes.get(key) == value for key, value in baseline['hashes'].items())}/8",
            "image_reports": image_reports,
        },
        "selected_material_direction": "A",
        "full_visual_approval": "pending-r02-geometry-review",
        "not_approved": metadata["not_approved"],
    }
    OUTPUTS["validation"].write_text(json.dumps(validation, indent=2, ensure_ascii=False), encoding="utf-8")

    prompt = OUTPUTS["metadata"].parents[4] / "prompts" / "3d" / "furniture" / "c1-sofa-2x2" / "c1-sofa-2x2_continuous-cushion-revision_r02.md"
    files = [
        SCRIPT_DIR / "c1_sofa_spec_r02.py", SCRIPT_DIR / "test_c1_sofa_r02_spec.py", SCRIPT_DIR / "test_c1_sofa_r02_outputs.py",
        SCRIPT_DIR / "build_c1_sofa_candidate_r02.py", SCRIPT_DIR / "make_c1_sofa_r02_review_sheets.py",
        SCRIPT_DIR / "inspect_c1_sofa_scene_r02.py", SCRIPT_DIR / "capture_c1_sofa_r02_determinism.py",
        SCRIPT_DIR / "validate_c1_sofa_r02.py", OUTPUTS["blend"], OUTPUTS["metadata"], OUTPUTS["manifest"],
        inspection_path, baseline_path, OUTPUTS["validation"], prompt,
        OUTPUTS["validation"].parent / "c1-sofa-2x2_continuous-cushion-handoff_r02.md", *review_outputs,
        *sorted(SCRIPT_DIR.glob("sofa_c1-r02_*_o*_*.png")),
        SCRIPT_DIR / "sofa_c1-r01.metadata.json",
        *sorted(SCRIPT_DIR.glob("sofa_c1-r01_A_o*_*.png")),
    ]
    provenance = {
        "schema_version": 1,
        "status": "selected-A-geometry-revision-visual-review-pending",
        "files": {str(path): {"bytes": path.stat().st_size, "sha256": base.sha256(path)} for path in files},
        "authority_inputs": metadata["authority_inputs"],
        "change_decision": CHANGE_DECISION,
    }
    OUTPUTS["provenance"].write_text(json.dumps(provenance, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"C1_R02_VALIDATION={validation['status']} {validation['passed']}/{validation['total']}")
    print(f"C1_R02_PROVENANCE={OUTPUTS['provenance']}")
    if validation["status"] != "pass":
        print("FAILED=" + ",".join(item["name"] for item in checks if not item["passed"]))
        raise SystemExit(1)


if __name__ == "__main__": main()
