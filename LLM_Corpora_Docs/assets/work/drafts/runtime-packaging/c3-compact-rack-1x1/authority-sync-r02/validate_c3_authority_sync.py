"""Strictly validate C3 p02 pixels, metadata, authority, and handoff index."""

from __future__ import annotations

import copy
import hashlib
import json
import subprocess
import sys

import numpy as np
from PIL import Image

from c3_authority_sync_spec import AUTHORITY, CANVAS, HERE, LOCKS, NEW, NEW_CANDIDATE, NEW_REV, OLD, ORIENTATIONS, RESOLUTIONS, STABLE_ID, public_url, texture_key

sys.path.insert(0, str(HERE.parent))
from strict_json_schema import validate_contract_record  # noqa: E402


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def authority_mapping_exact(text: str) -> bool:
    required = [
        "mapping_semantics: compatibility-allowlist-not-individual-asset-assignment",
        "c3_framed_stack_B:", "approved_consumer: C3-B-framed-stack-r01",
        "carcass: powder_coated_steel", "rail: anodized_aluminum",
        "module: molded_plastic_graphite", "module_accent: molded_plastic_steel_blue",
        "glass: frosted_glass",
    ]
    return all(fragment in text for fragment in required)


def main() -> None:
    unit = subprocess.run([sys.executable, "-m", "unittest", "-v", "test_c3_authority_sync.py"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    old_manifest, new_manifest = read(OLD["manifest"]), read(NEW["manifest"])
    schema_errors = []
    for label, record in [("manifest", new_manifest), *[(orientation, read(NEW[f"metadata_{orientation}"])) for orientation in ORIENTATIONS]]:
        try:
            validate_contract_record(record, LOCKS["schema"])
        except Exception as error:
            schema_errors.append(f"{label}: {error}")
    pixels = {}
    metadata = {}
    manifest_index = {}
    index = read(NEW["index"])
    for orientation in ORIENTATIONS:
        pixels[orientation] = {}
        for resolution in RESOLUTIONS:
            old_path, new_path = OLD[f"png_{orientation}_{resolution}"], NEW[f"png_{orientation}_{resolution}"]
            old_rgba = np.asarray(Image.open(old_path).convert("RGBA"), dtype=np.uint8)
            new_rgba = np.asarray(Image.open(new_path).convert("RGBA"), dtype=np.uint8)
            pixels[orientation][resolution] = {
                "byte_identical": old_path.read_bytes() == new_path.read_bytes(),
                "xor_channels": int(np.count_nonzero(old_rgba ^ new_rgba)),
                "sha256": sha256(new_path),
                "dimensions": list(Image.open(new_path).size),
            }
        old_meta, new_meta = read(OLD[f"metadata_{orientation}"]), read(NEW[f"metadata_{orientation}"])
        old_semantics, new_semantics = copy.deepcopy(old_meta), copy.deepcopy(new_meta)
        for item in (old_semantics, new_semantics):
            item.pop("package_revision")
            item.pop("candidate_key")
        metadata[orientation] = {
            "semantic_fields_unchanged": old_semantics == new_semantics,
            "revision_updated_only": new_meta["package_revision"] == NEW_REV and new_meta["candidate_key"] == NEW_CANDIDATE,
            "origin": new_meta["pixel_authoritative_origin_1x"],
            "depth": new_meta["depth_anchor"]["pixels_1x"],
            "visible_bounds": new_meta["alpha_geometry"]["visible_bounds_1x"],
            "opaque_bounds": new_meta["alpha_geometry"]["opaque_bounds_1x"],
            "hit_polygon_points": len(new_meta["alpha_geometry"]["hit_polygon_pixels_1x"]),
            "shadow": new_meta["shadow"],
        }
        manifest_entry = next(value for value in new_manifest["orientations"] if value["orientation"] == orientation)
        index_entry = next(value for value in index["orientations"] if value["orientation"] == orientation)
        manifest_index[f"{orientation}_metadata_url"] = manifest_entry["metadata_public_url"] == public_url(NEW[f"metadata_{orientation}"])
        manifest_index[f"{orientation}_index_mirror"] = manifest_entry == index_entry
        for rep in manifest_entry["representations"]:
            resolution = rep["resolution"]
            path = NEW[f"png_{orientation}_{resolution}"]
            manifest_index[f"{orientation}_{resolution}"] = rep == {
                "resolution": resolution,
                "pixel_scale": int(resolution[0]),
                "texture_key": texture_key(orientation, resolution),
                "public_url": public_url(path),
                "sha256": sha256(path),
                "dimensions": CANVAS[resolution],
            }
    dependency = read(NEW["dependency"])
    determinism = read(NEW["determinism"])
    checks = {
        "unit_tests_6_of_6": unit.returncode == 0 and "Ran 6 tests" in unit.stderr,
        "strict_schema_manifest_and_metadata": not schema_errors,
        "authority_record_and_canonical_data_hashes": sha256(AUTHORITY["path"]) == AUTHORITY["sha256"] and sha256(AUTHORITY["canonical_data"]) == AUTHORITY["canonical_data_sha256"],
        "authority_C3_allowlist_and_role_mapping_exact": authority_mapping_exact(AUTHORITY["path"].read_text(encoding="utf-8")),
        "historical_p01_acceptance_preserved": sha256(LOCKS["old_acceptance"]["path"]) == LOCKS["old_acceptance"]["sha256"],
        "approved_source_blend_unchanged": sha256(LOCKS["source_blend"]) == LOCKS["source_blend_sha256"],
        "all_o000_o090_1x_2x_pixels_byte_identical_and_XOR_zero": all(value["byte_identical"] and value["xor_channels"] == 0 for orientation in pixels.values() for value in orientation.values()),
        "geometry_origin_depth_hit_shadow_unchanged": all(value["semantic_fields_unchanged"] and value["revision_updated_only"] for value in metadata.values()),
        "runtime_keys_URLs_hashes_dimensions_and_index_exact": all(manifest_index.values()),
        "authority_dependency_is_active_and_non_deployed": dependency["production_material_authority"]["status"] == "active-production-authority" and dependency["production_material_authority"]["sha256"] == AUTHORITY["sha256"] and dependency["scope"] == {"runtime_deployed": False, "phaser_registered": False, "source_or_catalog_modified": False},
        "supersession_points_to_exact_p01_acceptance": dependency["supersedes"]["acceptance_sha256"] == LOCKS["old_acceptance"]["sha256"] and dependency["supersedes"]["package_revision"] == "c3-b-r01p01",
        "deterministic_rebuild_10_of_10": determinism["summary"] == {"passed": 10, "total": 10, "status": "pass"},
        "runtime_handoff_identity_and_scope": index["stable_asset_id"] == STABLE_ID and index["package_revision"] == NEW_REV and index["logical_footprint"] == [1, 1] and index["runtime_deployed"] is False,
        "no_master_runtime_representation": new_manifest["master_runtime_allowed"] is False and all("master" not in path.name for path in NEW["manifest"].parent.iterdir()),
    }
    passed = all(checks.values())
    report = {
        "schema_version": 1,
        "record_type": "runtime-package-authority-sync-validation",
        "result": "PASS" if passed else "FAIL",
        "checks": checks,
        "schema_errors": schema_errors,
        "pixels": pixels,
        "metadata": metadata,
        "manifest_index_checks": manifest_index,
        "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"},
    }
    NEW["validation"].parent.mkdir(parents=True, exist_ok=True)
    NEW["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
