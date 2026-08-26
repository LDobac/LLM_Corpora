"""Fail-closed validation for the C1 R2 A production package."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

import c1_sofa_runtime_spec as spec
from package_c1_sofa_runtime import alpha_geometry, premultiplied_box, sha256, write_json


REPORT = spec.PACKAGE_VALIDATION_DIR / "package-validation.json"


def strict_schema_check(path: Path) -> dict[str, Any]:
    pwsh = shutil.which("pwsh") or r"C:\Program Files\PowerShell\7\pwsh.exe"
    json_path = str(path).replace("'", "''")
    schema_path = str(spec.SCHEMA).replace("'", "''")
    command = (
        f"$json = Get-Content -Raw -LiteralPath '{json_path}'; "
        f"$ok = $json | Test-Json -SchemaFile '{schema_path}' -ErrorAction Stop; "
        "if (-not $ok) { exit 1 }"
    )
    result = subprocess.run([pwsh, "-NoProfile", "-Command", command], capture_output=True, text=True, check=False)
    return {
        "path": str(path),
        "valid": result.returncode == 0,
        "validator": "PowerShell-Test-Json-JSON-Schema-2020-12",
        "stderr": result.stderr.strip(),
    }


def image_check(path: Path, dimensions: list[int]) -> dict[str, Any]:
    rgba = np.asarray(Image.open(path).convert("RGBA"))
    alpha = rgba[..., 3]
    zero_alpha = alpha == 0
    actual_dimensions = list(Image.open(path).size)
    return {
        "path": str(path),
        "sha256": sha256(path),
        "dimensions": actual_dimensions,
        "expected_dimensions": dimensions,
        "dimensions_match": actual_dimensions == dimensions,
        "has_transparency": bool(np.any(alpha < 255)),
        "has_body": bool(np.any(alpha >= 128)),
        "transparent_rgb_zero": bool(np.all(rgba[..., :3][zero_alpha] == 0)),
    }


def package_files() -> list[Path]:
    return sorted(
        (path for path in spec.PACKAGE_DIR.iterdir() if path.is_file()),
        key=lambda value: value.name.lower(),
    )


def main() -> None:
    manifest_path = spec.PACKAGE_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    schema_reports = [strict_schema_check(manifest_path)]
    image_reports: dict[str, Any] = {}
    metadata_reports: dict[str, Any] = {}
    deterministic_replay: dict[str, Any] = {}

    with tempfile.TemporaryDirectory(prefix="c1-sofa-package-validation-") as temporary:
        temporary_path = Path(temporary)
        for orientation in spec.ORIENTATIONS:
            master = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_master-4x.png"
            one = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_1x.png"
            two = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_2x.png"
            metadata_path = spec.PACKAGE_DIR / f"{spec.stem(orientation)}.metadata.json"
            metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
            schema_reports.append(strict_schema_check(metadata_path))
            image_reports[orientation] = {
                "master-4x": image_check(master, spec.MASTER_4X),
                "1x": image_check(one, spec.CANVAS_1X),
                "2x": image_check(two, spec.CANVAS_2X),
            }
            replay_two = temporary_path / f"{orientation}-2x.png"
            replay_one = temporary_path / f"{orientation}-1x.png"
            premultiplied_box(master, replay_two, 2)
            premultiplied_box(master, replay_one, 4)
            approved_pixels = np.asarray(Image.open(one).convert("RGBA"))
            replay_pixels = np.asarray(Image.open(replay_one).convert("RGBA"))
            deterministic_replay[orientation] = {
                "two_x_expected_sha256": sha256(two),
                "two_x_recomputed_sha256": sha256(replay_two),
                "two_x_byte_identical": two.read_bytes() == replay_two.read_bytes(),
                "four_x_to_approved_one_x_pixel_identical": bool(np.array_equal(approved_pixels, replay_pixels)),
                "four_x_to_approved_one_x_max_channel_delta": int(np.abs(approved_pixels.astype(np.int16) - replay_pixels.astype(np.int16)).max()),
            }
            geometry = spec.ORIENTATION_GEOMETRY[orientation]
            metadata_reports[orientation] = {
                "strict_schema": schema_reports[-1]["valid"],
                "identity": metadata["stable_asset_id"] == spec.STABLE_ASSET_ID,
                "logical_footprint_2x2": metadata["logical_footprint"] == [2, 2],
                "origin": metadata["pixel_authoritative_origin_1x"] == geometry["origin"],
                "footprint_polygon": metadata["runtime_footprint_polygon_1x"] == geometry["footprint"],
                "alpha_geometry": metadata["alpha_geometry"] == alpha_geometry(one),
                "depth_anchor": metadata["depth_anchor"]["pixels_1x"] == geometry["depth"],
                "single_occlusion_anchor": metadata["occlusion"]["strategy"] == "single-anchor" and len(metadata["occlusion"]["anchors"]) == 1,
                "s2_shadow": metadata["shadow"] == spec.SHADOW,
                "source_metadata_hash": metadata["source_metadata"]["sha256"] == sha256(spec.SOURCE_METADATA),
            }

    before_rebuild = {path.name: sha256(path) for path in package_files()}
    rebuild = subprocess.run(
        [sys.executable, str(spec.HERE / "package_c1_sofa_runtime.py")],
        cwd=spec.HERE,
        capture_output=True,
        text=True,
        check=False,
    )
    after_rebuild = {path.name: sha256(path) for path in package_files()}

    manifest_urls_and_keys = all(
        orientation_record["metadata_public_url"] == spec.metadata_public_url(orientation_record["orientation"])
        and all(
            representation["texture_key"] == spec.texture_key(orientation_record["orientation"], representation["resolution"])
            and representation["public_url"] == spec.public_url(orientation_record["orientation"], representation["resolution"])
            for representation in orientation_record["representations"]
        )
        for orientation_record in manifest["orientations"]
    )
    content_text = spec.GAME_CONTENT_SOURCE.read_text(encoding="utf-8")
    runtime_target = spec.GAME_CONTENT_SOURCE.parents[3] / "public/assets/runtime/furniture/sofa" / spec.PACKAGE_REVISION
    checks = {
        "strict_schema_manifest_and_two_metadata": all(report["valid"] for report in schema_reports),
        "manifest_identity_and_revision": manifest["stable_asset_id"] == spec.STABLE_ASSET_ID and manifest["package_revision"] == spec.PACKAGE_REVISION,
        "manifest_o000_o090_exactly": [record["orientation"] for record in manifest["orientations"]] == list(spec.ORIENTATIONS),
        "a3_default_1x_explicit_2x_no_runtime_master": manifest["default_resolution"] == "1x" and not manifest["master_runtime_allowed"],
        "public_relative_urls_and_keys": manifest_urls_and_keys,
        "approved_master_hashes_unchanged": all(image_reports[o]["master-4x"]["sha256"] == spec.APPROVED_HASHES[o]["master-4x"] for o in spec.ORIENTATIONS),
        "approved_actual_1x_bytes_unchanged": all(image_reports[o]["1x"]["sha256"] == spec.APPROVED_HASHES[o]["1x"] for o in spec.ORIENTATIONS),
        "all_images_dimensions_alpha_and_zero_bleed": all(
            report["dimensions_match"] and report["has_transparency"] and report["has_body"] and report["transparent_rgb_zero"]
            for orientation in image_reports.values() for report in orientation.values()
        ),
        "two_x_recomputes_byte_identically": all(record["two_x_byte_identical"] for record in deterministic_replay.values()),
        "approved_one_x_recomputes_pixel_identically_from_master": all(record["four_x_to_approved_one_x_pixel_identical"] for record in deterministic_replay.values()),
        "metadata_origin_footprint_bounds_hit_depth_shadow": all(all(record.values()) for record in metadata_reports.values()),
        "existing_sofa_content_identity_and_2x2_found": all(token in content_text for token in ("id: 'sofa'", "kind: 'furniture'", "visualKey: 'sofa'", "purchaseCostContentId: 'furniture/sofa'", "footprint: { width: 2, height: 2 }")),
        "r2_scoped_dependency_hash_pinned": sha256(spec.R2_APPROVAL) == spec.R2_APPROVAL_SHA256 and not spec.R2_IS_GLOBAL_PRODUCTION_AUTHORITY,
        "scoped_visual_approval_hash_pinned": sha256(spec.VISUAL_APPROVAL) == spec.VISUAL_APPROVAL_SHA256,
        "deterministic_full_package_rebuild": rebuild.returncode == 0 and before_rebuild == after_rebuild,
        "runtime_not_deployed": not runtime_target.exists(),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "c1-sofa-runtime-package-validation",
        "result": "PASS" if passed else "FAIL-VISUAL-OR-CONTRACT-GATE",
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "checks": checks,
        "schema_validation": schema_reports,
        "image_reports": image_reports,
        "metadata_reports": metadata_reports,
        "deterministic_replay": deterministic_replay,
        "full_package_rebuild": {"returncode": rebuild.returncode, "stdout": rebuild.stdout.strip(), "stderr": rebuild.stderr.strip(), "hashes_before": before_rebuild, "hashes_after": after_rebuild},
        "visual_gate": {"approved_1x_pixel_bytes_changed": not checks["approved_actual_1x_bytes_unchanged"], "stop_required": not checks["approved_actual_1x_bytes_unchanged"]},
        "runtime_deployed": False,
        "catalog_modified": False,
    }
    write_json(REPORT, report)
    print(json.dumps({"result": report["result"], "summary": report["summary"], "report": str(REPORT)}, indent=2))
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
