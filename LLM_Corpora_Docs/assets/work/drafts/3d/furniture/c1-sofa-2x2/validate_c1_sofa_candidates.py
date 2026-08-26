"""Validate C1 sofa renders, metadata, repeatability, and provenance."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from c1_sofa_spec import (
    BEVEL,
    COMPONENTS,
    FOOTPRINT,
    MATERIAL_CANDIDATES,
    NOT_APPROVED,
    OUTPUTS,
    SHADOW_S2,
    STATUS,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def record(checks: list[dict], name: str, passed: bool, measured) -> None:
    checks.append({"name": name, "passed": bool(passed), "measured": measured})


def image_report(path: Path) -> dict:
    image = Image.open(path).convert("RGBA")
    width, height = image.size
    pixels = list(image.getdata())
    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    corners = [image.getpixel((0, 0)), image.getpixel((width - 1, 0)), image.getpixel((0, height - 1)), image.getpixel((width - 1, height - 1))]
    transparent_bleed = sum(1 for r, g, b, a in pixels if a == 0 and (r or g or b))
    return {
        "pixels": [width, height],
        "bbox": list(bbox) if bbox else None,
        "margins": [bbox[0], bbox[1], width - bbox[2], height - bbox[3]] if bbox else None,
        "corner_rgba": corners,
        "transparent_corners": all(pixel[3] == 0 for pixel in corners),
        "zero_rgb_at_zero_alpha": transparent_bleed == 0,
        "transparent_rgb_bleed_pixels": transparent_bleed,
        "opaque_pixels": sum(1 for pixel in pixels if pixel[3] == 255),
        "partial_alpha_pixels": sum(1 for pixel in pixels if 0 < pixel[3] < 255),
        "alpha_sha256": hashlib.sha256(alpha.tobytes()).hexdigest().upper(),
    }


def physical_bounds() -> dict:
    mins = [float("inf"), float("inf"), float("inf")]
    maxs = [float("-inf"), float("-inf"), float("-inf")]
    for item in COMPONENTS:
        for axis in range(3):
            mins[axis] = min(mins[axis], item["center"][axis] - item["size"][axis] / 2)
            maxs[axis] = max(maxs[axis], item["center"][axis] + item["size"][axis] / 2)
    return {"min": [round(value, 6) for value in mins], "max": [round(value, 6) for value in maxs]}


def main() -> None:
    metadata = json.loads(OUTPUTS["metadata"].read_text(encoding="utf-8"))
    manifest = json.loads(OUTPUTS["manifest"].read_text(encoding="utf-8"))
    inspection_path = OUTPUTS["validation"].parent / "sofa_c1-r01.scene-inspection.json"
    inspection = json.loads(inspection_path.read_text(encoding="utf-8"))
    baseline_path = OUTPUTS["validation"].parent / "sofa_c1-r01.determinism-baseline.json"
    baseline = json.loads(baseline_path.read_text(encoding="utf-8"))
    checks: list[dict] = []

    record(checks, "status-unapproved", metadata["status"] == STATUS and metadata["stable_asset_id"] is False, [metadata["status"], metadata["stable_asset_id"]])
    record(checks, "two-candidates-maximum", metadata["candidate_count"] == 2 and set(metadata["candidate_definitions"]) == {"A", "B"}, metadata["candidate_count"])
    record(checks, "recommended-A", metadata["recommended_candidate"] == "A", metadata["recommended_candidate"])
    record(checks, "square-footprint", metadata["logical_footprint"] == {"o000": [2, 2], "o090": [2, 2]}, metadata["logical_footprint"])
    record(checks, "rigid-transform", metadata["rigid_transform"]["formula"] == ["y", "2-x", "z"] and metadata["rigid_transform"]["manual_screen_offset"] == [0.0, 0.0], metadata["rigid_transform"])
    record(checks, "B3-approved-range", BEVEL["approved_range_bu"][0] <= BEVEL["width_bu"] <= BEVEL["approved_range_bu"][1], BEVEL)
    bounds = physical_bounds()
    record(checks, "physical-xy-inside-2x2", bounds["min"][0] >= 0 and bounds["min"][1] >= 0 and bounds["max"][0] <= 2 and bounds["max"][1] <= 2, bounds)
    record(checks, "ground-contact-z0", abs(bounds["min"][2]) <= 1e-9, bounds["min"][2])
    record(checks, "shell-cushion-partition", sum(item["material_role"] == "shell" for item in COMPONENTS) == 4 and sum(item["material_role"] == "cushion" for item in COMPONENTS) == 4, {"shell": 4, "cushion": 4})
    record(checks, "S2-separated", SHADOW_S2["ring_count"] == 8 and SHADOW_S2["body_png_contains_shadow"] is False, SHADOW_S2)
    record(checks, "scene-inspection", inspection["status"] == "pass", f"{inspection['passed']}/{inspection['total']}")
    record(checks, "mesh-hash-scene-metadata", inspection["mesh_hashes"] == metadata["mesh_hashes"], len(inspection["mesh_hashes"]))
    record(checks, "mesh-hash-manifest-metadata", {item["name"]: item["mesh_sha256"] for item in manifest["objects"]} == metadata["mesh_hashes"], len(manifest["objects"]))

    image_reports: dict[str, dict] = {}
    alpha_groups: dict[str, list[str]] = {"o000": [], "o090": []}
    all_outputs = {"greybox": metadata["greybox_outputs"], **metadata["candidate_outputs"]}
    for variant, orientations in all_outputs.items():
        for orientation, paths in orientations.items():
            for scale_key, expected_size in (("master_4x", [1024, 820]), ("one_x", [256, 205])):
                path = Path(paths[scale_key])
                key = f"{variant}-{orientation}-{scale_key}"
                report = image_report(path)
                image_reports[key] = report
                record(checks, f"{key}-dimensions", report["pixels"] == expected_size, report["pixels"])
                record(checks, f"{key}-transparent-corners", report["transparent_corners"], report["corner_rgba"])
                record(checks, f"{key}-zero-rgb-at-zero-alpha", report["zero_rgb_at_zero_alpha"], report["transparent_rgb_bleed_pixels"])
                record(checks, f"{key}-not-clipped", report["margins"] is not None and min(report["margins"]) >= 2, report["margins"])
                record(checks, f"{key}-edge-antialiasing", report["partial_alpha_pixels"] > 0, report["partial_alpha_pixels"])
                if scale_key == "one_x":
                    record(checks, f"{key}-opaque-area", report["opaque_pixels"] >= 2500, report["opaque_pixels"])
                    alpha_groups[orientation].append(report["alpha_sha256"])

    for orientation, hashes in alpha_groups.items():
        record(checks, f"{orientation}-same-geometry-alpha-all-materials", len(set(hashes)) == 1, hashes)

    current_hashes = {path.name: sha256(path) for path in sorted(SCRIPT_DIR.glob("sofa_c1-r01_*_o*_*.png"))}
    record(checks, "repeat-build-body-render-count", len(current_hashes) == baseline["body_render_count"] == 12, len(current_hashes))
    record(checks, "repeat-build-body-render-hashes", current_hashes == baseline["hashes"], {"matched": sum(current_hashes.get(key) == value for key, value in baseline["hashes"].items()), "total": len(baseline["hashes"])})

    review_outputs = [OUTPUTS["greybox_sheet"], OUTPUTS["visual_gate"], OUTPUTS["technical_sheet"]]
    record(checks, "review-sheet-inventory", all(path.exists() for path in review_outputs), [str(path) for path in review_outputs])
    record(checks, "approval-boundary", set(NOT_APPROVED).issubset(metadata["not_approved"]), metadata["not_approved"])

    validation = {
        "schema_version": 1,
        "status": "pass" if all(check["passed"] for check in checks) else "fail",
        "passed": sum(check["passed"] for check in checks),
        "total": len(checks),
        "checks": checks,
        "metrics": {
            "physical_bounds_bu": bounds,
            "component_count": len(COMPONENTS),
            "mesh_hash_count": len(metadata["mesh_hashes"]),
            "body_render_count": len(current_hashes),
            "image_reports": image_reports,
            "saved_scene_inspection": f"{inspection['passed']}/{inspection['total']}",
            "deterministic_hash_matches": f"{sum(current_hashes.get(key) == value for key, value in baseline['hashes'].items())}/{len(baseline['hashes'])}",
        },
        "recommended_candidate": "A",
        "approval_boundary": metadata["approval_boundary"],
        "not_approved": metadata["not_approved"],
    }
    OUTPUTS["validation"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUTS["validation"].write_text(json.dumps(validation, indent=2, ensure_ascii=False), encoding="utf-8")

    provenance_files = [
        SCRIPT_DIR / "c1_sofa_spec.py",
        SCRIPT_DIR / "build_c1_sofa_candidates.py",
        SCRIPT_DIR / "make_c1_sofa_review_sheets.py",
        SCRIPT_DIR / "inspect_c1_sofa_scene.py",
        SCRIPT_DIR / "capture_c1_sofa_determinism.py",
        SCRIPT_DIR / "validate_c1_sofa_candidates.py",
        SCRIPT_DIR / "test_c1_sofa_spec.py",
        SCRIPT_DIR / "test_c1_sofa_outputs.py",
        OUTPUTS["metadata"].parents[4] / "prompts" / "3d" / "furniture" / "c1-sofa-2x2" / "c1-sofa-2x2_execution-brief_r01.md",
        OUTPUTS["blend"],
        OUTPUTS["blend"].with_suffix(".blend1"),
        OUTPUTS["metadata"],
        OUTPUTS["manifest"],
        inspection_path,
        baseline_path,
        OUTPUTS["validation"],
        OUTPUTS["validation"].parent / "c1-sofa-2x2_visual-gate-handoff_r01.md",
        *review_outputs,
        *sorted(SCRIPT_DIR.glob("sofa_c1-r01_*_o*_*.png")),
    ]
    provenance = {
        "schema_version": 1,
        "status": "unapproved-visual-gate-evidence",
        "files": {str(path): {"bytes": path.stat().st_size, "sha256": sha256(path)} for path in provenance_files},
        "authority_inputs": metadata["authority_inputs"],
    }
    OUTPUTS["provenance"].write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    print(f"C1_VALIDATION={validation['status']} {validation['passed']}/{validation['total']}")
    print(f"C1_PROVENANCE={OUTPUTS['provenance']}")
    if validation["status"] != "pass":
        failed = [check["name"] for check in checks if not check["passed"]]
        print("FAILED=" + ",".join(failed))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
