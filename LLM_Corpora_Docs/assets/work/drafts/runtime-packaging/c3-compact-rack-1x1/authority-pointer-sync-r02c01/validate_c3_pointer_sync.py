"""Validate the r02c01 pointer-only successor without rebuilding payload."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

from c3_pointer_sync_spec import BASE, BASE_ACCEPTANCE, CANDIDATE_KEY, CHAIN, HERE, OUTPUT, PACKAGE_REVISION, RUNTIME, STABLE_ID


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    unit = subprocess.run([sys.executable, "-m", "unittest", "-v", "test_c3_pointer_sync.py"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace")
    sync = read(OUTPUT["manifest"])
    base_acceptance = read(BASE_ACCEPTANCE["path"])
    authority_validation = read(CHAIN["yaml_validation"]["path"])
    locked_runtime = {entry["path"]: entry for entry in base_acceptance["locked_files"] if entry["role"].startswith("runtime-package-source/")}
    mismatches = [path for path, entry in locked_runtime.items() if not Path(path).is_file() or sha(Path(path)) != entry["sha256"]]
    sync_payload = {entry["path"]: entry for entry in sync["payload_lock"]["files"]}
    index = read(BASE["index"]["path"])
    manifest = read(BASE["manifest"]["path"])
    geometry = {}
    for orientation in ("o000", "o090"):
        path = RUNTIME / f"equipment_compact-rack_{orientation}_c3-b-r01p02.metadata.json"
        meta = read(path)
        geometry[orientation] = {
            "origin": meta["pixel_authoritative_origin_1x"],
            "depth": meta["depth_anchor"]["pixels_1x"],
            "visible_bounds": meta["alpha_geometry"]["visible_bounds_1x"],
            "opaque_bounds": meta["alpha_geometry"]["opaque_bounds_1x"],
            "hit_points": len(meta["alpha_geometry"]["hit_polygon_pixels_1x"]),
            "shadow": meta["shadow"],
        }
    canonical_text = CHAIN["canonical"]["path"].read_text(encoding="utf-8")
    approval_text = CHAIN["correction_approval"]["path"].read_text(encoding="utf-8")
    key_url_exact = True
    for orientation in ("o000", "o090"):
        m_entry = next(entry for entry in manifest["orientations"] if entry["orientation"] == orientation)
        i_entry = next(entry for entry in index["orientations"] if entry["orientation"] == orientation)
        key_url_exact &= m_entry == i_entry
        for rep in m_entry["representations"]:
            expected_key = f"llm.asset::{STABLE_ID}::{PACKAGE_REVISION}::{orientation}::{rep['resolution']}"
            expected_root = f"/assets/runtime/{STABLE_ID}/{PACKAGE_REVISION}/"
            key_url_exact &= rep["texture_key"] == expected_key and rep["public_url"].startswith(expected_root)
    expected_geometry = {
        "o000": {"origin": [128.000046, 137.772694], "depth": [129.280045, 126.892688]},
        "o090": {"origin": [128.000046, 137.772694], "depth": [126.720039, 126.892688]},
    }
    checks = {
        "unit_tests_5_of_5": unit.returncode == 0 and "Ran 5 tests" in unit.stderr,
        "historical_invalid_authority_hash_preserved": sha(CHAIN["historical_invalid"]["path"]) == CHAIN["historical_invalid"]["sha256"],
        "canonical_authority_hash_and_revision_exact": sha(CHAIN["canonical"]["path"]) == CHAIN["canonical"]["sha256"] and "authority_revision: r02c01" in canonical_text and "superseded_record_disposition: preserved-invalid-YAML-history-do-not-edit" in canonical_text,
        "correction_approval_hash_and_pointer_rule_exact": sha(CHAIN["correction_approval"]["path"]) == CHAIN["correction_approval"]["sha256"] and "canonical_authority_pointer: update-to-r02c01-path-and-hash" in approval_text and "consumer_asset_or-runtime_payload_rebuild_required: false" in approval_text,
        "YAML_1_2_validation_hash_and_18_of_18_PASS": sha(CHAIN["yaml_validation"]["path"]) == CHAIN["yaml_validation"]["sha256"] and authority_validation["status"] == "PASS" and (authority_validation["passed"], authority_validation["failed"], authority_validation["total"]) == (18, 0, 18),
        "base_p02_acceptance_preserved": sha(BASE_ACCEPTANCE["path"]) == BASE_ACCEPTANCE["sha256"],
        "all_10_runtime_payload_files_match_p02_acceptance": len(locked_runtime) == 10 and not mismatches and set(sync_payload) == set(locked_runtime) and all(sync_payload[path]["sha256"] == locked_runtime[path]["sha256"] for path in locked_runtime),
        "manifest_index_provenance_hashes_unchanged": all(sha(record["path"]) == record["sha256"] for record in BASE.values()),
        "package_revision_candidate_key_stable": sync["package_revision"] == PACKAGE_REVISION and sync["candidate_key"] == CANDIDATE_KEY and index["package_revision"] == PACKAGE_REVISION,
        "runtime_keys_and_URLs_unchanged": key_url_exact,
        "geometry_origin_depth_hit_shadow_unchanged": all(geometry[o]["origin"] == expected_geometry[o]["origin"] and geometry[o]["depth"] == expected_geometry[o]["depth"] and geometry[o]["visible_bounds"] == {"x": 103, "y": 50, "width": 50, "height": 100} and geometry[o]["opaque_bounds"] == {"x": 103, "y": 51, "width": 50, "height": 99} and geometry[o]["hit_points"] == 12 and geometry[o]["shadow"]["baked_into_body_png"] is False for o in geometry),
        "pointer_manifest_declares_zero_payload_changes": sync["invariants"] == {"asset_or_runtime_payload_hash_changes": 0, "PNG_or_metadata_changes": 0, "geometry_origin_depth_hit_shadow_changes": 0, "runtime_key_or_URL_changes": 0, "material_role_mapping_changes": 0, "authority_pointer_changes": 1, "runtime_deployed": False},
        "pointer_manifest_determinism_1_of_1": read(OUTPUT["determinism"])["summary"] == {"passed": 1, "total": 1, "status": "pass"},
    }
    passed = all(checks.values())
    report = {"schema_version": 1, "record_type": "authority-pointer-sync-validation", "result": "PASS" if passed else "FAIL", "checks": checks, "payload_hash_mismatches": mismatches, "geometry": geometry, "summary": {"passed": sum(checks.values()), "total": len(checks), "status": "pass" if passed else "fail"}}
    OUTPUT["validation"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUT["validation"].write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if not passed:
        raise SystemExit(json.dumps({key: value for key, value in checks.items() if not value}, indent=2))


if __name__ == "__main__":
    main()
