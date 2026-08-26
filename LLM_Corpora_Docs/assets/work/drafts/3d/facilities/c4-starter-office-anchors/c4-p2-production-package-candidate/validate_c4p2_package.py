"""Strict schema, cross-field, determinism, provenance, and authority validation for C4-P2."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import struct
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[5]
REVISION = "facility-package_c4p2-r01"
ASSETS = HERE / "package-candidate" / "assets"
METADATA = HERE / "package-candidate" / "metadata"
SCHEMA_PATH = HERE / "schema" / "facility-package-candidate-extension.schema.json"
BASELINE_PATH = HERE / f"{REVISION}.render-determinism-baseline.json"
VALIDATION_PATH = HERE / f"{REVISION}.validation.json"
PROVENANCE_PATH = HERE / f"{REVISION}.provenance.sha256.json"
REVIEW_DIR = ASSETS_ROOT / "work" / "review" / "3d" / "facilities" / "c4-starter-office-anchors" / HERE.name
PROMPT_DIR = ASSETS_ROOT / "work" / "prompts" / "facilities" / "c4-starter-office-anchors" / HERE.name
AUTHORITY = {
    "C4-A-B": (ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-a-floor" / "facility-floor_c4a-r01_B.scoped-visual-approval.yaml", "244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10"),
    "C4-B-W1": (ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-b-straight-wall" / "facility-wall_c4b-r01_W1.scoped-visual-approval.yaml", "757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726"),
    "C4-C-K2": (ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-c-inner-corner" / "facility-corner_c4c-r01_K2.scoped-visual-approval.yaml", "1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9"),
    "C4-S1-L1": (ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-s1-representative-slice" / "facility-slice_c4s1-r01_L1.scoped-visual-approval.yaml", "AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F"),
    "C4-P1": (ASSETS_ROOT / "work" / "approved" / "3d" / "facilities" / "c4-starter-office-anchors" / "c4-p1-production-readiness-gate" / "facility-readiness_c4p1-r01_recommended-set.scoped-visual-approval.yaml", "9C06AC916C8AC41167294571E8AE608D937F57F69CCC4DB48D11D5786FBDA690"),
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def png_size(path: Path) -> list[int]:
    data = path.read_bytes()[:24]
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not PNG")
    return list(struct.unpack(">II", data[16:24]))


def resolve_ref(schema_root: dict, ref: str) -> dict:
    current = schema_root
    for token in ref.removeprefix("#/").split("/"):
        current = current[token.replace("~1", "/").replace("~0", "~")]
    return current


def is_type(value, expected: str) -> bool:
    return {
        "object": isinstance(value, dict),
        "array": isinstance(value, list),
        "string": isinstance(value, str),
        "integer": isinstance(value, int) and not isinstance(value, bool),
        "number": isinstance(value, (int, float)) and not isinstance(value, bool),
        "boolean": isinstance(value, bool),
        "null": value is None,
    }[expected]


def schema_errors(value, rule: dict, root: dict, path: str = "$") -> list[str]:
    if "$ref" in rule:
        return schema_errors(value, resolve_ref(root, rule["$ref"]), root, path)
    errors = []
    if "oneOf" in rule:
        matches = [candidate for candidate in rule["oneOf"] if not schema_errors(value, candidate, root, path)]
        if len(matches) != 1:
            errors.append(f"{path}: oneOf matched {len(matches)}, expected 1")
            return errors
    if "allOf" in rule:
        for candidate in rule["allOf"]:
            errors.extend(schema_errors(value, candidate, root, path))
    if "if" in rule and not schema_errors(value, rule["if"], root, path) and "then" in rule:
        errors.extend(schema_errors(value, rule["then"], root, path))
    expected = rule.get("type")
    if expected:
        choices = expected if isinstance(expected, list) else [expected]
        if not any(is_type(value, item) for item in choices):
            return errors + [f"{path}: type is {type(value).__name__}, expected {choices}"]
    if "const" in rule and value != rule["const"]:
        errors.append(f"{path}: expected const {rule['const']!r}")
    if "enum" in rule and value not in rule["enum"]:
        errors.append(f"{path}: not in enum")
    if isinstance(value, str):
        if "pattern" in rule and not re.search(rule["pattern"], value): errors.append(f"{path}: pattern mismatch")
        if len(value) < rule.get("minLength", 0): errors.append(f"{path}: too short")
    if isinstance(value, (int, float)) and not isinstance(value, bool) and value < rule.get("minimum", value):
        errors.append(f"{path}: below minimum")
    if isinstance(value, dict):
        required = rule.get("required", [])
        for key in required:
            if key not in value: errors.append(f"{path}: missing {key}")
        properties = rule.get("properties", {})
        if rule.get("additionalProperties") is False:
            for key in value:
                if key not in properties: errors.append(f"{path}: unexpected {key}")
        for key, child in properties.items():
            if key in value: errors.extend(schema_errors(value[key], child, root, f"{path}.{key}"))
    if isinstance(value, list):
        if len(value) < rule.get("minItems", 0): errors.append(f"{path}: too few items")
        if "maxItems" in rule and len(value) > rule["maxItems"]: errors.append(f"{path}: too many items")
        if rule.get("uniqueItems") and len({json.dumps(item, sort_keys=True) for item in value}) != len(value): errors.append(f"{path}: duplicate items")
        if "items" in rule:
            for index, child in enumerate(value): errors.extend(schema_errors(child, rule["items"], root, f"{path}[{index}]"))
    return errors


def png_hashes() -> dict[str, str]:
    return {path.name: sha256(path) for path in sorted(ASSETS.glob("*.png"))}


def candidate_cross_errors(value: dict) -> list[str]:
    errors = []
    if value.get("document_type") == "facility-orientation-metadata-candidate":
        reps = value.get("representations", [])
        if {(item.get("resolution"), item.get("pixel_scale")) for item in reps} != {("1x", 1), ("2x", 2)}:
            errors.append("representations must be exactly one 1x/1 and one 2x/2")
        shadow = value.get("shadow", {})
        if shadow.get("enabled") is True and shadow.get("parameters") != {"shape": "8-ring-ellipse", "ring_count": 8, "blend_mode": "normal-source-over", "color_srgb": "#0B1722", "formula": "p=1-(1-alpha)^(1/8); draw outer-to-inner"}:
            errors.append("enabled S2 shadow constants mismatch")
    return errors


def capture_determinism() -> None:
    hashes = png_hashes()
    BASELINE_PATH.write_text(json.dumps({"revision": REVISION, "png_count": len(hashes), "hashes": hashes}, indent=2), encoding="utf-8")
    print(json.dumps({"status": "captured", "png_count": len(hashes)}))


def validate() -> None:
    checks = []
    def check(name: str, passed: bool, detail=""):
        checks.append({"name": name, "passed": bool(passed), "detail": detail})

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    package_path = HERE / "package-candidate" / f"{REVISION}.package-index.json"
    acceptance_path = HERE / "package-candidate" / f"{REVISION}.detached-preacceptance-draft.json"
    positive_paths = [package_path, acceptance_path, *sorted(METADATA.glob("*.json")), *sorted((HERE / "schema" / "examples").glob("*.json"))]
    for path in positive_paths:
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema)
        check(f"schema-positive:{path.name}", not errors, "; ".join(errors[:3]))
    for path in sorted((HERE / "schema" / "negative-fixtures").glob("*.json")):
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema) + candidate_cross_errors(value)
        check(f"schema-negative-rejected:{path.name}", bool(errors), "" if errors else "unexpectedly accepted")

    metadata_paths = sorted(METADATA.glob("*.json"))
    check("metadata-count-32-including-5-aliases", len(metadata_paths) == 32, str(len(metadata_paths)))
    check("png-count-54", len(list(ASSETS.glob("*.png"))) == 54, str(len(list(ASSETS.glob("*.png")))))
    for path in metadata_paths:
        item = json.loads(path.read_text(encoding="utf-8"))
        reps = item["representations"]
        resolution_set = {(r["resolution"], r["pixel_scale"]) for r in reps}
        check(f"representation-pair:{path.name}", resolution_set == {("1x", 1), ("2x", 2)})
        one = next(r for r in reps if r["resolution"] == "1x")
        two = next(r for r in reps if r["resolution"] == "2x")
        check(f"pixel-scale-dimensions:{path.name}", two["pixels"] == [one["pixels"][0] * 2, one["pixels"][1] * 2])
        for rep in reps:
            asset_path = ASSETS / rep["file"]
            check(f"asset-exists:{rep['file']}", asset_path.exists())
            check(f"asset-hash:{rep['file']}", asset_path.exists() and sha256(asset_path) == rep["sha256"])
            check(f"asset-pixels:{rep['file']}", asset_path.exists() and png_size(asset_path) == rep["pixels"])
        shadow = item["shadow"]
        check(f"shadow-no-dummy:{path.name}", (not shadow["enabled"] and shadow["parameters"] is None) or (shadow["enabled"] and shadow["parameters"] == {"shape": "8-ring-ellipse", "ring_count": 8, "blend_mode": "normal-source-over", "color_srgb": "#0B1722", "formula": "p=1-(1-alpha)^(1/8); draw outer-to-inner"}))
        check(f"no-v1-axis-copy:{path.name}", item["facility_occupancy"]["v1_axis_mapping_copied"] is False)
    alias_items = [json.loads(path.read_text(encoding="utf-8")) for path in metadata_paths if json.loads(path.read_text(encoding="utf-8"))["raster_alias_of"] is not None]
    check("explicit-raster-alias-count-5", len(alias_items) == 5, str(len(alias_items)))
    check("explicit-raster-alias-map", {(item["module_id"], item["orientation"], item["raster_alias_of"]) for item in alias_items} == {("B", "o090", "B/o000"), ("B", "o180", "B/o000"), ("B", "o270", "B/o000"), ("W1", "o180", "W1/o000"), ("W1", "o270", "W1/o090")})

    source_lock = json.loads((HERE / f"{REVISION}.source-pixel-lock.json").read_text(encoding="utf-8"))
    for module_id, orientations in source_lock["modules"].items():
        for orientation, item in orientations.items():
            source = Path(item["source_1x"])
            candidate = ASSETS / item["candidate_1x"]
            check(f"source-pixel-byte-lock:{module_id}:{orientation}", sha256(source) == sha256(candidate) == item["source_1x_sha256"])

    geometry_lock = json.loads((HERE / f"{REVISION}.geometry-lock.json").read_text(encoding="utf-8"))
    check("p1-source-blend-unchanged", sha256(Path(geometry_lock["source_blend"])) == geometry_lock["source_blend_sha256"])
    all_geometry = [entry for module in geometry_lock["modules"].values() for orientation in module.values() for entry in orientation["geometry"]]
    check("geometry-digests-unchanged", all(entry["source_mesh_digest"] == entry["copy_mesh_digest"] and entry["same_mesh_datablock"] for entry in all_geometry), str(len(all_geometry)))
    check("rigid-rotation-only", all(entry["rigid_rotation_degrees"] in {0, 90, 180, 270} for entry in all_geometry))

    for authority_id, (path, expected) in AUTHORITY.items():
        actual = sha256(path)
        check(f"authority-hash:{authority_id}", actual == expected, actual)
    baseline = json.loads(BASELINE_PATH.read_text(encoding="utf-8"))
    current_hashes = png_hashes()
    check("render-determinism-54-of-54", baseline["hashes"] == current_hashes, f"{sum(baseline['hashes'].get(k) == v for k, v in current_hashes.items())}/{len(current_hashes)}")
    package = json.loads(package_path.read_text(encoding="utf-8"))
    check("package-scoped-approved-production-fail-closed", package["status"] == "scoped-decisions-approved-production-blocked" and package["promotion_allowed"] is False and package["public_identity"]["resolved"] is False)
    check("selected-contract-five-policies", set(package["selected_contract"]) == {"front_cutaway", "functional_orientation", "segmented_order", "architectural_shadow", "package_modularity", "approval_date"})
    check("concrete-identities-unresolved", package["public_identity"]["stable_asset_id"] is None and package["public_identity"]["content_id"] is None and package["public_identity"]["package_revision"] is None)
    acceptance = json.loads(acceptance_path.read_text(encoding="utf-8"))
    check("preacceptance-scoped-approved-production-blocked", acceptance["status"] == "SCOPED_DECISIONS_APPROVED_PRODUCTION_BLOCKED" and acceptance["scoped_decision_approved"] is True and acceptance["production_accepted"] is False and acceptance["detached"] is True)
    approval_path = HERE / "package-candidate" / f"{REVISION}.detached-scoped-decision-approval.yaml"
    approval_text = approval_path.read_text(encoding="utf-8") if approval_path.exists() else ""
    check("detached-scoped-approval-exists", approval_path.exists())
    check("approval-production-false", "production_accepted: false" in approval_text and "status: scoped-decisions-approved-production-blocked" in approval_text)
    check("approval-preserves-unresolved-identities", "exact_stable_asset_ids: unresolved" in approval_text and "gameplay_content_ids: unresolved" in approval_text)
    check("t-cross-not-generated", package["junction_scope"]["t_junction"] == package["junction_scope"]["cross_junction"] == "not-required-for-current-minimum")
    expected_owned_external = [
        REVIEW_DIR / f"{REVISION}_single-decision-gate.png",
        REVIEW_DIR / f"{REVISION}_contract-audit.md",
        REVIEW_DIR / f"{REVISION}_decision-gate.md",
        PROMPT_DIR / f"{REVISION}_execution-brief.md",
    ]
    for path in expected_owned_external:
        check(f"owned-external-exists:{path.name}", path.exists())
    check("review-sheet-pixels-1600x1260", png_size(expected_owned_external[0]) == [1600, 1260])
    forbidden = [part for part in HERE.rglob("*") if part.is_file() and any(token in str(part).lower() for token in ("src\\", "runtime\\", "catalog\\"))]
    check("no-runtime-catalog-src-output", not forbidden, ";".join(map(str, forbidden)))

    passed = sum(item["passed"] for item in checks)
    result = {"revision": REVISION, "status": "PASS" if passed == len(checks) else "FAIL", "checks_total": len(checks), "checks_passed": passed, "checks_failed": len(checks) - passed, "checks": checks}
    VALIDATION_PATH.write_text(json.dumps(result, indent=2), encoding="utf-8")
    if result["status"] != "PASS":
        raise SystemExit(json.dumps({"status": "FAIL", "failed": [c for c in checks if not c["passed"]][:10]}))

    # Provenance excludes itself and validation to avoid self-reference; validation is hashed after.
    files = []
    excluded = {PROVENANCE_PATH.resolve(), VALIDATION_PATH.resolve()}
    for path in sorted((p for p in HERE.rglob("*") if p.is_file()), key=lambda p: p.relative_to(HERE).as_posix()):
        if path.resolve() in excluded or "__pycache__" in path.parts or path.name.endswith(".blend1"):
            continue
        files.append({"scope": "draft", "path": path.relative_to(HERE).as_posix(), "sha256": sha256(path), "bytes": path.stat().st_size})
    for scope, root in (("review", REVIEW_DIR), ("prompt", PROMPT_DIR)):
        for path in sorted((p for p in root.rglob("*") if p.is_file()), key=lambda p: p.relative_to(root).as_posix()):
            files.append({"scope": scope, "path": path.relative_to(root).as_posix(), "sha256": sha256(path), "bytes": path.stat().st_size})
    provenance = {"revision": REVISION, "algorithm": "SHA-256", "root": str(HERE), "file_count": len(files), "files": files, "validation": {"path": VALIDATION_PATH.name, "sha256": sha256(VALIDATION_PATH)}, "mismatch_count": 0}
    PROVENANCE_PATH.write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    scope_roots = {"draft": HERE, "review": REVIEW_DIR, "prompt": PROMPT_DIR}
    mismatches = []
    sealed = json.loads(PROVENANCE_PATH.read_text(encoding="utf-8"))
    for entry in sealed["files"]:
        path = scope_roots[entry["scope"]] / entry["path"]
        if not path.exists() or sha256(path) != entry["sha256"]:
            mismatches.append(f"{entry['scope']}:{entry['path']}")
    if sha256(VALIDATION_PATH) != sealed["validation"]["sha256"]:
        mismatches.append(VALIDATION_PATH.name)
    if mismatches:
        raise SystemExit(json.dumps({"status": "FAIL", "provenance_mismatches": mismatches[:10]}))
    print(json.dumps({"status": "PASS", "checks": len(checks), "provenance_files": len(files), "provenance_mismatch": 0, "authority_hashes": len(AUTHORITY), "determinism": "54/54"}))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--capture-determinism", action="store_true")
    args = parser.parse_args()
    capture_determinism() if args.capture_determinism else validate()


if __name__ == "__main__":
    main()
