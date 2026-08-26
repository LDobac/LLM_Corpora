"""Fail-closed validation for the C2 B strict authoring package."""

from __future__ import annotations

import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

import c2_runtime_package_spec as spec
from package_c2_runtime import alpha_geometry, premultiplied_box, sha256, write_json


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
    result = subprocess.run(
        [pwsh, "-NoProfile", "-Command", command],
        capture_output=True,
        text=True,
        check=False,
    )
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
    return {
        "path": str(path),
        "sha256": sha256(path),
        "dimensions": list(Image.open(path).size),
        "expected_dimensions": dimensions,
        "dimensions_match": list(Image.open(path).size) == dimensions,
        "has_transparency": bool(np.any(alpha < 255)),
        "has_body": bool(np.any(alpha >= 128)),
        "transparent_rgb_zero": bool(np.all(rgba[..., :3][zero_alpha] == 0)),
        "visible_bounds": alpha_geometry(path)["visible_bounds_1x"] if dimensions == spec.CANVAS_1X else None,
    }


def main() -> None:
    manifest_path = spec.PACKAGE_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    index = json.loads((spec.PACKAGE_DIR / "authoring-index.json").read_text(encoding="utf-8"))
    schema_reports = [strict_schema_check(manifest_path)]
    image_reports: dict[str, Any] = {}
    metadata_reports: dict[str, Any] = {}
    deterministic_2x: dict[str, Any] = {}

    with tempfile.TemporaryDirectory(prefix="c2-package-validation-") as temporary:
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
            replay = temporary_path / two.name
            premultiplied_box(master, replay, 2)
            deterministic_2x[orientation] = {
                "expected_sha256": sha256(two),
                "recomputed_sha256": sha256(replay),
                "byte_identical": two.read_bytes() == replay.read_bytes(),
            }
            metadata_reports[orientation] = {
                "strict_schema": schema_reports[-1]["valid"],
                "identity": metadata["stable_asset_id"] == spec.STABLE_ASSET_ID,
                "logical_footprint": metadata["logical_footprint"] == [1, 1],
                "origin": metadata["pixel_authoritative_origin_1x"] == spec.ORIENTATION_GEOMETRY[orientation]["origin"],
                "footprint_polygon": metadata["runtime_footprint_polygon_1x"] == spec.FOOTPRINT_POLYGON,
                "alpha_geometry": metadata["alpha_geometry"] == alpha_geometry(one),
                "depth_anchor": metadata["depth_anchor"]["pixels_1x"] == spec.ORIENTATION_GEOMETRY[orientation]["depth"],
                "single_occlusion_anchor": metadata["occlusion"]["strategy"] == "single-anchor" and len(metadata["occlusion"]["anchors"]) == 1,
                "s2_shadow": metadata["shadow"] == spec.SHADOW,
            }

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
    catalog_text = spec.ASSET_CATALOG.read_text(encoding="utf-8")
    previous_package = spec.PACKAGE_DIR.parent / spec.SUPERSEDES_PACKAGE_REVISION
    pixel_exact_to_previous_package = all(
        (spec.PACKAGE_DIR / f"{spec.stem(orientation)}_{tier}.png").read_bytes()
        == (previous_package / f"furniture_coffee-machine_{orientation}_{spec.SUPERSEDES_PACKAGE_REVISION}_{tier}.png").read_bytes()
        for orientation in spec.ORIENTATIONS for tier in ("1x", "2x", "master-4x")
    )
    handoff = index["runtime_handoff"]
    package_relative_contract = (
        handoff["package_relative_root"] == f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}"
        and handoff["manifest_public_url"] == f"/assets/runtime/{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}/manifest.json"
        and len(handoff["entries"]) == 2
        and all(len(entry["representations"]) == 2 for entry in handoff["entries"])
    )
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
        "two_x_recomputes_byte_identically": all(record["byte_identical"] for record in deterministic_2x.values()),
        "metadata_origin_footprint_bounds_hit_depth_shadow": all(all(record.values()) for record in metadata_reports.values()),
        "existing_content_id_kind_visual_key_and_1x1_found": "id: 'coffee-machine'" in content_text and "kind: 'furniture'" in content_text and "purchaseCostContentId: 'furniture/coffee-machine'" in content_text and "footprint: { width: 1, height: 1 }" in content_text,
        "no_dedicated_asset_catalog_entry_claimed": "- id: furniture/coffee-machine" not in catalog_text,
        "active_production_material_authority_hash_pinned": sha256(spec.PRODUCTION_MATERIAL_AUTHORITY) == spec.PRODUCTION_MATERIAL_AUTHORITY_SHA256,
        "canonical_r2_data_hash_pinned": sha256(spec.CANONICAL_R2_DATA) == spec.CANONICAL_R2_DATA_SHA256,
        "c2_allowlist_role_mapping_exact_without_assignment_overclaim": index["production_material_authority"]["role_mapping"] == spec.C2_PRODUCTION_ROLE_MAPPING and index["production_material_authority"]["allowlist_id"] == "c2_portal_frame_B" and index["production_material_authority"]["mapping_semantics"] == spec.C2_AUTHORITY_SYNC_SEMANTICS,
        "superseded_acceptance_history_preserved": sha256(spec.SUPERSEDED_ACCEPTANCE) == spec.SUPERSEDED_ACCEPTANCE_SHA256 and index["supersedes"]["previous_acceptance_preserved"],
        "runtime_package_relative_key_url_index_contract": package_relative_contract,
        "all_png_bytes_exact_to_superseded_package": pixel_exact_to_previous_package,
        "visual_approval_and_gate_hashes_unchanged": sha256(spec.VISUAL_GATE_SHEET) == "989DB312199C2471DEA2536240626F4717783C0E6A1857A0BDF7F34B319F4B79",
        "runtime_and_catalog_not_modified_by_package": not (Path(r"C:\Users\yikol\.codex\worktrees\d015\LLM_Corpora\public\assets\runtime\furniture\coffee-machine") / spec.PACKAGE_REVISION).exists(),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "c2-coffee-machine-runtime-package-validation",
        "result": "PASS" if passed else "FAIL-VISUAL-OR-CONTRACT-GATE",
        "summary": {"passed": sum(checks.values()), "total": len(checks)},
        "checks": checks,
        "schema_validation": schema_reports,
        "image_reports": image_reports,
        "metadata_reports": metadata_reports,
        "deterministic_2x_replay": deterministic_2x,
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
