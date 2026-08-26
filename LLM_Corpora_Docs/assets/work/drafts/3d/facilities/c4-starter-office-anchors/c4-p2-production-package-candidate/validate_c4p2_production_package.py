"""Validate the final C4-P2 staged public package and detached acceptance."""

from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path

from build_c4p2_production_package import (
    ACCEPTANCE_PATH,
    CANDIDATE_ASSETS,
    HERE,
    MATERIAL_AUTHORITY,
    MATERIAL_AUTHORITY_SHA,
    MODULES,
    ORIENTATIONS,
    PREACCEPTANCE,
    PRODUCTION,
    PUBLIC_ROOT,
    REVISION,
    SCOPED_APPROVAL,
)
from validate_c4p2_package import AUTHORITY, PROMPT_DIR, REVIEW_DIR, png_size, schema_errors, sha256


SCHEMA_PATH = HERE / "schema" / "facility-production-package.schema.json"
BASELINE_PATH = HERE / "facility-package_c4p2-r01p01.determinism-baseline.json"
VALIDATION_PATH = HERE / "facility-package_c4p2-r01p01.validation.json"
PROVENANCE_PATH = HERE / "facility-package_c4p2-r01p01.provenance.sha256.json"


def production_hashes() -> dict[str, str]:
    excluded = {VALIDATION_PATH.resolve(), PROVENANCE_PATH.resolve(), BASELINE_PATH.resolve()}
    return {
        path.relative_to(PRODUCTION).as_posix(): sha256(path)
        for path in sorted((item for item in PRODUCTION.rglob("*") if item.is_file()), key=lambda p: p.relative_to(PRODUCTION).as_posix())
        if path.resolve() not in excluded
    }


def capture() -> None:
    hashes = production_hashes()
    BASELINE_PATH.write_text(json.dumps({"revision": REVISION, "file_count": len(hashes), "hashes": hashes}, indent=2), encoding="utf-8")
    print(json.dumps({"status": "captured", "files": len(hashes)}))


def cross_errors(value: dict) -> list[str]:
    errors = []
    kind = value.get("document_type")
    if kind == "facility-runtime-manifest":
        if [item.get("orientation") for item in value.get("orientations", [])] != list(ORIENTATIONS):
            errors.append("orientations must be o000/o090/o180/o270")
        for orientation in value.get("orientations", []):
            reps = orientation.get("representations", [])
            if {(item.get("resolution"), item.get("pixel_scale")) for item in reps} != {("1x", 1), ("2x", 2)}:
                errors.append("representation pair mismatch")
            for rep in reps:
                expected_key = f"llm.asset::{value['stable_asset_id']}::{value['package_revision']}::{orientation['orientation']}::{rep['resolution']}"
                if rep.get("texture_key") != expected_key:
                    errors.append("texture key mismatch")
                if orientation.get("raster_alias_of"):
                    expected_alias = f"llm.asset::{value['stable_asset_id']}::{value['package_revision']}::{orientation['raster_alias_of']}::{rep['resolution']}"
                    if rep.get("alias_of_key") != expected_alias:
                        errors.append("alias key mismatch")
                elif rep.get("alias_of_key") is not None:
                    errors.append("canonical representation has alias")
    if kind == "facility-runtime-metadata":
        is_wall = value.get("module_kind") == "straight-wall"
        for orientation in value.get("orientations", {}).values():
            presentation = orientation.get("presentation", {})
            if presentation.get("front_cutaway_eligible") != is_wall:
                errors.append("cutaway eligibility mismatch")
            if presentation.get("front_visible_height_bu") != (0.46 if is_wall else None):
                errors.append("front height mismatch")
            shadow = orientation.get("shadow", {})
            if shadow.get("enabled") is not False or shadow.get("baked_into_body") is not False:
                errors.append("fixed architectural shadow mismatch")
        if value.get("content_id") is not None:
            errors.append("gameplay content ID invented")
    return errors


def validate() -> None:
    checks = []
    def check(name: str, passed: bool, detail=""):
        checks.append({"name": name, "passed": bool(passed), "detail": detail})

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    index_path = PUBLIC_ROOT / f"{REVISION}.index.json"
    public_json = sorted((PRODUCTION / "public").rglob("*.json"))
    positive_paths = [*public_json, ACCEPTANCE_PATH, *sorted((HERE / "schema" / "production-examples").glob("*.json"))]
    for path in positive_paths:
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema) + cross_errors(value)
        check(f"strict-positive:{path.name}", not errors, "; ".join(errors[:3]))
    for path in sorted((HERE / "schema" / "production-negative-fixtures").glob("*.json")):
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema) + cross_errors(value)
        check(f"strict-negative-rejected:{path.name}", bool(errors), "" if errors else "unexpectedly accepted")

    check("module-count-7", len(MODULES) == 7)
    check("public-json-count-15", len(public_json) == 15, str(len(public_json)))
    public_png = sorted((PRODUCTION / "public").rglob("*.png"))
    check("public-png-count-46", len(public_png) == 46, str(len(public_png)))
    check("no-public-f1-evidence", not any("f1" in path.name.lower() for path in public_png))
    index = json.loads(index_path.read_text(encoding="utf-8"))
    check("index-seven-independent-modules", [item["stable_asset_id"] for item in index["modules"]] == [config["stable_asset_id"] for config in MODULES.values()])
    check("render-order-far-interior-front", index["render_order"] == ["far-wall", "interior-object", "front-cutaway-wall"])
    check("no-gameplay-content-ids", index["gameplay_content_ids_created"] is False)
    check("t-cross-excluded", all("T-junction" in json.loads(Path(PRODUCTION / "public" / item["metadata_url"].removeprefix("/")).read_text(encoding="utf-8"))["excluded_scope"] and "cross-junction" in json.loads(Path(PRODUCTION / "public" / item["metadata_url"].removeprefix("/")).read_text(encoding="utf-8"))["excluded_scope"] for item in index["modules"]))

    expected_aliases = {
        "facility/starter-office/floor-b": {"o090": "o000", "o180": "o000", "o270": "o000"},
        "facility/starter-office/wall-w1": {"o180": "o000", "o270": "o090"},
    }
    actual_aliases = {}
    for entry in index["modules"]:
        manifest_path = PRODUCTION / "public" / entry["manifest_url"].removeprefix("/")
        metadata_path = PRODUCTION / "public" / entry["metadata_url"].removeprefix("/")
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        check(f"index-manifest-hash:{entry['stable_asset_id']}", sha256(manifest_path) == entry["manifest_sha256"])
        check(f"index-metadata-hash:{entry['stable_asset_id']}", sha256(metadata_path) == entry["metadata_sha256"])
        actual_aliases[entry["stable_asset_id"]] = {item["orientation"]: item["raster_alias_of"] for item in manifest["orientations"] if item["raster_alias_of"]}
        if entry["stable_asset_id"].endswith("door-d1"):
            check("door-fixed-visual-only", manifest["door_gameplay_state"] == "fixed-visual-no-open-close-interaction-or-gameplay-state" and all(token in metadata["excluded_scope"] for token in ("door-open-close-state", "door-interaction", "door-swing-variant", "door-handed-variant")))
        for orientation in manifest["orientations"]:
            for rep in orientation["representations"]:
                path = PRODUCTION / "public" / rep["public_url"].removeprefix("/")
                check(f"public-file:{rep['texture_key']}", path.exists() and sha256(path) == rep["sha256"] and png_size(path) == rep["pixels"])
    check("explicit-alias-contract", {key: value for key, value in actual_aliases.items() if value} == expected_aliases)

    candidate_expected = []
    for local_id, config in MODULES.items():
        canonical_orientations = sorted(set(config["aliases"].values()) | (set(ORIENTATIONS) - set(config["aliases"])))
        for orientation in canonical_orientations:
            for resolution in ("1x", "2x"):
                candidate_expected.append(sha256(CANDIDATE_ASSETS / f"facility-package_c4p2-r01_{local_id.lower()}_{orientation}_{resolution}.png"))
    check("public-pixels-byte-identical-to-approved-package-inputs", Counter(sha256(path) for path in public_png) == Counter(candidate_expected))
    candidate_baseline = json.loads((HERE / "facility-package_c4p2-r01.render-determinism-baseline.json").read_text(encoding="utf-8"))["hashes"]
    current_candidate_hashes = {path.name: sha256(path) for path in sorted(CANDIDATE_ASSETS.glob("*.png"))}
    check("all-54-approved-candidate-pixels-unchanged", candidate_baseline == current_candidate_hashes, f"{sum(candidate_baseline.get(name) == digest for name, digest in current_candidate_hashes.items())}/54")
    geometry_lock = json.loads((HERE / "facility-package_c4p2-r01.geometry-lock.json").read_text(encoding="utf-8"))
    check("p1-source-blend-unchanged", sha256(Path(geometry_lock["source_blend"])) == geometry_lock["source_blend_sha256"])
    geometry_entries = [entry for module in geometry_lock["modules"].values() for orientation in module.values() for entry in orientation["geometry"]]
    check("projection-geometry-digests-unchanged", all(entry["source_mesh_digest"] == entry["copy_mesh_digest"] and entry["same_mesh_datablock"] for entry in geometry_entries), str(len(geometry_entries)))
    check("material-authority-hash", sha256(MATERIAL_AUTHORITY) == MATERIAL_AUTHORITY_SHA)
    for authority_id, (path, expected) in AUTHORITY.items():
        check(f"immutable-authority:{authority_id}", sha256(path) == expected)

    acceptance = json.loads(ACCEPTANCE_PATH.read_text(encoding="utf-8"))
    public_files = sorted((path for path in (PRODUCTION / "public").rglob("*") if path.is_file()), key=lambda p: "/" + p.relative_to(PRODUCTION / "public").as_posix())
    actual_locked = [{"public_url": "/" + path.relative_to(PRODUCTION / "public").as_posix(), "sha256": sha256(path), "bytes": path.stat().st_size} for path in public_files]
    check("acceptance-locks-all-61-public-files", acceptance["locked_files"] == actual_locked, f"{len(actual_locked)}")
    check("acceptance-index-hash", acceptance["package_index"] == sha256(index_path))
    check("acceptance-supersedes-prior-two", acceptance["supersedes"] == [sha256(SCOPED_APPROVAL), sha256(PREACCEPTANCE)])
    check("acceptance-no-runtime-promotion", acceptance["runtime_registered"] is False and acceptance["catalog_registered"] is False and acceptance["renderer_implemented"] is False)
    check("deterministic-production-files", json.loads(BASELINE_PATH.read_text(encoding="utf-8"))["hashes"] == production_hashes())

    passed = sum(item["passed"] for item in checks)
    result = {"revision": REVISION, "status": "PASS" if passed == len(checks) else "FAIL", "checks_total": len(checks), "checks_passed": passed, "checks_failed": len(checks) - passed, "checks": checks}
    VALIDATION_PATH.write_text(json.dumps(result, indent=2), encoding="utf-8")
    if result["status"] != "PASS":
        raise SystemExit(json.dumps({"status": "FAIL", "failed": [item for item in checks if not item["passed"]][:12]}))

    excluded = {VALIDATION_PATH.resolve(), PROVENANCE_PATH.resolve()}
    files = []
    for scope, root in (("draft", HERE), ("review", REVIEW_DIR), ("prompt", PROMPT_DIR)):
        for path in sorted((item for item in root.rglob("*") if item.is_file()), key=lambda p: p.relative_to(root).as_posix()):
            if path.resolve() in excluded or "__pycache__" in path.parts or path.name.endswith(".blend1"):
                continue
            files.append({"scope": scope, "path": path.relative_to(root).as_posix(), "sha256": sha256(path), "bytes": path.stat().st_size})
    provenance = {"revision": REVISION, "algorithm": "SHA-256", "file_count": len(files), "files": files, "validation": {"path": VALIDATION_PATH.name, "sha256": sha256(VALIDATION_PATH)}, "mismatch_count": 0}
    PROVENANCE_PATH.write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    roots = {"draft": HERE, "review": REVIEW_DIR, "prompt": PROMPT_DIR}
    mismatch = [entry for entry in provenance["files"] if sha256(roots[entry["scope"]] / entry["path"]) != entry["sha256"]]
    if mismatch or sha256(VALIDATION_PATH) != provenance["validation"]["sha256"]:
        raise SystemExit(json.dumps({"status": "FAIL", "provenance_mismatch": len(mismatch) + 1}))
    print(json.dumps({"status": "PASS", "checks": len(checks), "public_files": len(public_files), "public_png": len(public_png), "provenance_files": len(files), "mismatch": 0}))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--capture-determinism", action="store_true")
    args = parser.parse_args()
    capture() if args.capture_determinism else validate()


if __name__ == "__main__":
    main()
