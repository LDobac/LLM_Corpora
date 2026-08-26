"""Validate the complete pre-acceptance C3 compact-rack package."""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from c3_compact_rack_package_spec import AUTHORITY, CONTRACT, IDENTITY, OUTPUTS, R2_DEPENDENCY, SOURCE_RENDERS, VALIDATION_DIR, public_url, texture_key
from package_c3_compact_rack import alpha_geometry
from strict_json_schema import validate_contract_record


HERE = Path(__file__).resolve().parent
DETERMINISM = VALIDATION_DIR / "equipment_compact-rack_c3-b-r01p01.determinism-audit.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def check_game_identity(text: str) -> bool:
    compact = re.sub(r"\s+", "", text)
    return all(fragment in compact for fragment in (
        "contentId:'equipment/compact-rack'",
        "id:'compact-rack',label:'컴팩트랙',kind:'server-rack'",
        "visualKey:'compact-rack'",
        'footprint:{width:1,height:1}',
        "definitionId:'compact-rack'",
    ))


def main() -> None:
    unit = subprocess.run([sys.executable, "-m", "unittest", "-v", "test_c3_compact_rack_package_spec.py"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    manifest = read_json(OUTPUTS["manifest"])
    metadata = {orientation: read_json(OUTPUTS[f"metadata_{orientation}"]) for orientation in CONTRACT["orientations"]}
    schema_errors: list[str] = []
    for label, record in [("manifest", manifest), *metadata.items()]:
        try:
            validate_contract_record(record, AUTHORITY["schema"]["path"])
        except Exception as error:
            schema_errors.append(f"{label}: {error}")

    authority_hashes = {name: sha256(record["path"]) == record["sha256"] for name, record in AUTHORITY.items()}
    r2_hashes = {name: sha256(R2_DEPENDENCY[name]["path"]) == R2_DEPENDENCY[name]["sha256"] for name in ("approval", "blend", "data")}
    source_hashes: dict[str, bool] = {}
    pixel_checks: dict[str, dict[str, Any]] = {}
    manifest_checks: dict[str, bool] = {}
    metadata_checks: dict[str, bool] = {}
    for orientation in CONTRACT["orientations"]:
        source = SOURCE_RENDERS[orientation]
        source_hashes[f"{orientation}_master"] = sha256(source["master"]) == source["master_sha256"]
        source_hashes[f"{orientation}_approved_1x"] = sha256(source["approved_1x"]) == source["approved_1x_sha256"]
        one = rgba(OUTPUTS[f"png_1x_{orientation}"])
        two = rgba(OUTPUTS[f"png_2x_{orientation}"])
        source_one = rgba(source["approved_1x"])
        pixel_checks[orientation] = {
            "approved_1x_byte_identical": OUTPUTS[f"png_1x_{orientation}"].read_bytes() == source["approved_1x"].read_bytes(),
            "approved_1x_xor_channels": int(np.count_nonzero(one ^ source_one)),
            "dimensions_1x": list(Image.open(OUTPUTS[f"png_1x_{orientation}"]).size),
            "dimensions_2x": list(Image.open(OUTPUTS[f"png_2x_{orientation}"]).size),
            "transparent_rgb_zero_1x": bool(np.all(one[one[:, :, 3] == 0, :3] == 0)),
            "transparent_rgb_zero_2x": bool(np.all(two[two[:, :, 3] == 0, :3] == 0)),
            "partial_alpha_1x": int(np.count_nonzero((one[:, :, 3] > 0) & (one[:, :, 3] < 255))),
            "partial_alpha_2x": int(np.count_nonzero((two[:, :, 3] > 0) & (two[:, :, 3] < 255))),
        }
        entry = next(item for item in manifest["orientations"] if item["orientation"] == orientation)
        manifest_checks[f"{orientation}_metadata_url"] = entry["metadata_public_url"] == public_url(OUTPUTS[f"metadata_{orientation}"])
        for representation in entry["representations"]:
            resolution = representation["resolution"]
            path = OUTPUTS[f"png_{resolution}_{orientation}"]
            manifest_checks[f"{orientation}_{resolution}"] = (
                representation["texture_key"] == texture_key(orientation, resolution)
                and representation["public_url"] == public_url(path)
                and representation["sha256"] == sha256(path)
                and representation["dimensions"] == CONTRACT[f"canvas_{resolution}"]
                and representation["pixel_scale"] == int(resolution[0])
            )
        meta = metadata[orientation]
        recomputed = alpha_geometry(one)
        metadata_checks[f"{orientation}_alpha_geometry"] = meta["alpha_geometry"] == recomputed
        metadata_checks[f"{orientation}_logical_footprint"] = meta["logical_footprint"] == [1, 1]
        metadata_checks[f"{orientation}_origin_ground"] = meta["pixel_authoritative_origin_1x"] == meta["ground_contact"]["footprint_center_pixels_1x"]
        metadata_checks[f"{orientation}_depth_occlusion"] = meta["depth_anchor"]["pixels_1x"] == meta["occlusion"]["anchors"][0]["pixels_1x"]
        metadata_checks[f"{orientation}_S2_separate"] = meta["shadow"] == {
            "enabled": True,
            "shape": "ellipse",
            "center_pixels_1x": meta["shadow"]["center_pixels_1x"],
            "radius_pixels_1x": meta["shadow"]["radius_pixels_1x"],
            "soft_radius_pixels_1x": 3.0,
            "alpha": 0.19,
            "color_srgb": "#0B1722",
            "blend_mode": "normal-source-over",
            "ring_count": 8,
            "baked_into_body_png": False,
        }

    dependency = read_json(OUTPUTS["dependency"])
    determinism = read_json(DETERMINISM)
    game_text = AUTHORITY["game_content"]["path"].read_text(encoding="utf-8")
    checks = {
        "unit_tests_7_of_7": unit.returncode == 0 and "Ran 7 tests" in unit.stderr,
        "strict_contract_schema_manifest_and_metadata": not schema_errors,
        "authority_hashes_locked": all(authority_hashes.values()),
        "approved_source_hashes_locked": all(source_hashes.values()),
        "approved_1x_pixels_unchanged": all(value["approved_1x_byte_identical"] and value["approved_1x_xor_channels"] == 0 for value in pixel_checks.values()),
        "A3_1x_and_2x_dimensions": all(value["dimensions_1x"] == CONTRACT["canvas_1x"] and value["dimensions_2x"] == CONTRACT["canvas_2x"] for value in pixel_checks.values()),
        "alpha_transparency_and_partial_glass": all(value["transparent_rgb_zero_1x"] and value["transparent_rgb_zero_2x"] and value["partial_alpha_1x"] > 0 and value["partial_alpha_2x"] > 0 for value in pixel_checks.values()),
        "public_keys_urls_hashes_and_dimensions": all(manifest_checks.values()),
        "origin_footprint_depth_hit_and_S2_metadata": all(metadata_checks.values()),
        "determinism_replay_9_of_9": determinism["summary"] == {"passed": 9, "total": 9, "status": "pass"},
        "exact_existing_content_identity": check_game_identity(game_text),
        "catalog_not_written": dependency["content_identity"]["catalog_write_performed"] is False,
        "R2_hash_pin_valid_and_authority_pending": all(r2_hashes.values()) and "pending" in dependency["lookdev_R2"]["status"] and "not-global" in dependency["lookdev_R2"]["boundary"],
        "not_runtime_deployed_or_registered": dependency["scope"]["runtime_deployed"] is False and dependency["scope"]["phaser_registered"] is False and dependency["scope"]["mass_production"] is False,
        "master_not_packaged_or_public": manifest["master_runtime_allowed"] is False and all("master" not in path.name for path in OUTPUTS["manifest"].parent.iterdir()),
        "proof_sheet_exists": OUTPUTS["review"].is_file(),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-validation",
        "result": "PASS" if passed else "FAIL",
        "identity": IDENTITY,
        "checks": checks,
        "schema_errors": schema_errors,
        "authority_hashes": authority_hashes,
        "source_hashes": source_hashes,
        "R2_dependency_hashes": r2_hashes,
        "pixel_checks": pixel_checks,
        "manifest_checks": manifest_checks,
        "metadata_checks": metadata_checks,
        "unit_test_output": {"stdout": unit.stdout, "stderr": unit.stderr, "returncode": unit.returncode},
        "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"},
    }
    VALIDATION_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUTS["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
