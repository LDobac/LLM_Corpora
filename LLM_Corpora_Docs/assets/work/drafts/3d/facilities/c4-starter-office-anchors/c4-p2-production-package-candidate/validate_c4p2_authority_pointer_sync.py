"""Strictly validate the C4-P2 r01p02 pointer-only authority successor."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from build_c4p2_authority_pointer_sync import (
    ACCEPTANCE_PATH,
    AUTHORITY_CHAIN,
    CANDIDATE_BASELINE,
    GEOMETRY_LOCK,
    HANDOFF_PATH,
    HERE,
    MANIFEST_PATH,
    PAYLOAD_REVISION,
    PREDECESSOR,
    PRODUCTION,
    PUBLIC_ROOT,
    SYNC_REVISION,
    SYNC_ROOT,
    digest_json,
    sha256,
)
from validate_c4p2_package import schema_errors


SCHEMA_PATH = HERE / "schema" / "facility-authority-pointer-sync.schema.json"
BASELINE_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.determinism-baseline.json"
VALIDATION_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.validation.json"
PROVENANCE_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.provenance.sha256.json"


def sync_hashes() -> dict[str, str]:
    paths = [MANIFEST_PATH, ACCEPTANCE_PATH, HANDOFF_PATH, SCHEMA_PATH]
    paths.extend(sorted((HERE / "schema" / "pointer-sync-examples").glob("*.json")))
    paths.extend(sorted((HERE / "schema" / "pointer-sync-negative-fixtures").glob("*.json")))
    return {path.relative_to(HERE).as_posix(): sha256(path) for path in paths}


def capture() -> None:
    hashes = sync_hashes()
    BASELINE_PATH.write_text(json.dumps({"sync_revision": SYNC_REVISION, "files": hashes}, indent=2), encoding="utf-8")
    print(json.dumps({"status": "captured", "files": len(hashes)}))


def cross_errors(value: dict) -> list[str]:
    errors = []
    if value.get("document_type") == "facility-authority-pointer-sync-manifest":
        for label, (_, expected) in AUTHORITY_CHAIN.items():
            if value.get("authority_correction_chain", {}).get(label, {}).get("sha256") != expected:
                errors.append(f"authority chain mismatch: {label}")
        for label, (_, expected) in PREDECESSOR.items():
            if value.get("predecessor", {}).get(label, {}).get("sha256") != expected:
                errors.append(f"predecessor mismatch: {label}")
    if value.get("document_type") == "detached-facility-authority-pointer-sync-acceptance":
        if value.get("canonical_authority_sha256") != AUTHORITY_CHAIN["canonical_r02c01"][1]:
            errors.append("canonical authority mismatch")
        if value.get("predecessor_acceptance_sha256") != PREDECESSOR["acceptance"][1]:
            errors.append("predecessor acceptance mismatch")
    return errors


def validate() -> None:
    checks = []
    def check(name: str, passed: bool, detail=""):
        checks.append({"name": name, "passed": bool(passed), "detail": detail})

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    positive = [MANIFEST_PATH, ACCEPTANCE_PATH, *sorted((HERE / "schema" / "pointer-sync-examples").glob("*.json"))]
    for path in positive:
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema) + cross_errors(value)
        check(f"strict-positive:{path.name}", not errors, "; ".join(errors[:3]))
    for path in sorted((HERE / "schema" / "pointer-sync-negative-fixtures").glob("*.json")):
        value = json.loads(path.read_text(encoding="utf-8"))
        errors = schema_errors(value, schema, schema) + cross_errors(value)
        check(f"strict-negative-rejected:{path.name}", bool(errors), "" if errors else "unexpectedly accepted")

    for label, (path, expected) in AUTHORITY_CHAIN.items():
        check(f"authority-chain-hash:{label}", sha256(path) == expected, sha256(path))
    correction_validation = json.loads(AUTHORITY_CHAIN["yaml_1_2_validation"][0].read_text(encoding="utf-8"))
    check("yaml-1.2-validation-18-of-18", correction_validation["status"] == "PASS" and correction_validation["passed"] == correction_validation["total"] == 18 and correction_validation["failed"] == 0)
    check("yaml-validation-canonical-pointer", correction_validation["corrected"]["sha256"] == AUTHORITY_CHAIN["canonical_r02c01"][1])
    check("yaml-validation-old-invalid-history", correction_validation["original"]["sha256"] == AUTHORITY_CHAIN["historical_invalid_r02"][1] and correction_validation["original"]["disposition"] == "preserved-invalid-YAML-history")

    for label, (path, expected) in PREDECESSOR.items():
        check(f"predecessor-hash-unchanged:{label}", sha256(path) == expected, sha256(path))
    predecessor_acceptance = json.loads(PREDECESSOR["acceptance"][0].read_text(encoding="utf-8"))
    locked_mismatches = []
    for entry in predecessor_acceptance["locked_files"]:
        path = PRODUCTION / "public" / entry["public_url"].removeprefix("/")
        if not path.exists() or sha256(path) != entry["sha256"] or path.stat().st_size != entry["bytes"]:
            locked_mismatches.append(entry["public_url"])
    check("all-61-predecessor-public-files-unchanged", not locked_mismatches, ";".join(locked_mismatches[:3]))
    public_png = sorted((PRODUCTION / "public").rglob("*.png"))
    check("all-46-public-png-bytes-unchanged", len(public_png) == 46 and all(any(entry["public_url"] == "/" + path.relative_to(PRODUCTION / "public").as_posix() and entry["sha256"] == sha256(path) for entry in predecessor_acceptance["locked_files"]) for path in public_png))
    check("predecessor-index-unchanged", sha256(PUBLIC_ROOT / f"{PAYLOAD_REVISION}.index.json") == PREDECESSOR["index"][1])

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    current_keys = []
    for path in sorted((PRODUCTION / "public").rglob("*.manifest.json")):
        item = json.loads(path.read_text(encoding="utf-8"))
        for orientation in item["orientations"]:
            for rep in orientation["representations"]:
                current_keys.append({"texture_key": rep["texture_key"], "public_url": rep["public_url"], "sha256": rep["sha256"]})
    check("all-56-public-key-url-records-unchanged", manifest["payload_lock"]["public_key_url_digest"] == digest_json(sorted(current_keys, key=lambda item: item["texture_key"])), str(len(current_keys)))
    check("public-file-set-digest-unchanged", manifest["payload_lock"]["public_file_set_digest"] == digest_json(predecessor_acceptance["locked_files"]))
    candidate_baseline = json.loads(CANDIDATE_BASELINE.read_text(encoding="utf-8"))["hashes"]
    current_candidate = {path.name: sha256(path) for path in sorted((HERE / "package-candidate" / "assets").glob("*.png"))}
    check("all-54-candidate-png-unchanged", candidate_baseline == current_candidate, f"{sum(candidate_baseline.get(name) == digest for name, digest in current_candidate.items())}/54")
    geometry = json.loads(GEOMETRY_LOCK.read_text(encoding="utf-8"))
    entries = [entry for module in geometry["modules"].values() for orientation in module.values() for entry in orientation["geometry"]]
    check("geometry-lock-unchanged", sha256(GEOMETRY_LOCK) == manifest["payload_lock"]["geometry_lock_sha256"] and all(entry["source_mesh_digest"] == entry["copy_mesh_digest"] and entry["same_mesh_datablock"] for entry in entries))
    check("p1-source-blend-unchanged", sha256(Path(geometry["source_blend"])) == geometry["source_blend_sha256"])
    acceptance = json.loads(ACCEPTANCE_PATH.read_text(encoding="utf-8"))
    check("acceptance-locks-sync-manifest", acceptance["sync_manifest_sha256"] == sha256(MANIFEST_PATH))
    check("acceptance-pointer-only", acceptance["payload_rebuild_required"] is False and acceptance["runtime_registered"] is False and acceptance["catalog_registered"] is False and acceptance["renderer_implemented"] is False)
    check("sync-determinism", json.loads(BASELINE_PATH.read_text(encoding="utf-8"))["files"] == sync_hashes())

    passed = sum(item["passed"] for item in checks)
    result = {"sync_revision": SYNC_REVISION, "payload_revision": PAYLOAD_REVISION, "status": "PASS" if passed == len(checks) else "FAIL", "checks_total": len(checks), "checks_passed": passed, "checks_failed": len(checks) - passed, "checks": checks}
    VALIDATION_PATH.write_text(json.dumps(result, indent=2), encoding="utf-8")
    if result["status"] != "PASS":
        raise SystemExit(json.dumps({"status": "FAIL", "failed": [item for item in checks if not item["passed"]][:12]}))

    files = []
    scoped = []
    scoped.extend(("sync", path, SYNC_ROOT) for path in (MANIFEST_PATH, ACCEPTANCE_PATH, HANDOFF_PATH, BASELINE_PATH))
    scoped.extend(("schema", path, HERE / "schema") for path in [SCHEMA_PATH, *sorted((HERE / "schema" / "pointer-sync-examples").glob("*.json")), *sorted((HERE / "schema" / "pointer-sync-negative-fixtures").glob("*.json"))])
    scoped.extend(("script", path, HERE) for path in (HERE / "build_c4p2_authority_pointer_sync.py", HERE / "validate_c4p2_authority_pointer_sync.py"))
    scoped.extend(("authority", path, path.parent) for path, _ in AUTHORITY_CHAIN.values())
    scoped.extend(("predecessor", path, HERE) for path, _ in PREDECESSOR.values())
    scoped.extend(("public", path, PRODUCTION / "public") for path in sorted((item for item in (PRODUCTION / "public").rglob("*") if item.is_file())))
    for scope, path, root in scoped:
        files.append({"scope": scope, "path": path.relative_to(root).as_posix(), "absolute_source": str(path), "sha256": sha256(path), "bytes": path.stat().st_size})
    provenance = {"sync_revision": SYNC_REVISION, "payload_revision": PAYLOAD_REVISION, "algorithm": "SHA-256", "file_count": len(files), "files": files, "validation": {"path": VALIDATION_PATH.name, "sha256": sha256(VALIDATION_PATH)}, "mismatch_count": 0}
    PROVENANCE_PATH.write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    mismatch = [entry for entry in files if sha256(Path(entry["absolute_source"])) != entry["sha256"]]
    if mismatch or sha256(VALIDATION_PATH) != provenance["validation"]["sha256"]:
        raise SystemExit(json.dumps({"status": "FAIL", "provenance_mismatch": len(mismatch) + 1}))
    print(json.dumps({"status": "PASS", "checks": len(checks), "provenance_files": len(files), "public_payload_files": 61, "png": 46, "key_urls": 56, "mismatch": 0}))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--capture-determinism", action="store_true")
    args = parser.parse_args()
    capture() if args.capture_determinism else validate()


if __name__ == "__main__":
    main()
