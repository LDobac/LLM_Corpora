"""Build one deterministic pointer-sync manifest; never touch runtime payload."""

import hashlib
import json

from c3_pointer_sync_spec import ACCEPTANCE_REVISION, BASE, BASE_ACCEPTANCE, CANDIDATE_KEY, CHAIN, OUTPUT, PACKAGE_REVISION, STABLE_ID


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main() -> None:
    for record in [*CHAIN.values(), BASE_ACCEPTANCE, *BASE.values()]:
        if sha256(record["path"]) != record["sha256"]:
            raise SystemExit(f"Locked input changed: {record['path']}")
    acceptance = json.loads(BASE_ACCEPTANCE["path"].read_text(encoding="utf-8"))
    payload = sorted(
        ({"role": entry["role"], "path": entry["path"], "sha256": entry["sha256"]} for entry in acceptance["locked_files"] if entry["role"].startswith("runtime-package-source/")),
        key=lambda entry: entry["path"].lower(),
    )
    record = {
        "schema_version": 1,
        "record_type": "runtime-package-authority-pointer-sync",
        "status": "active-pointer-successor",
        "stable_asset_id": STABLE_ID,
        "package_revision": PACKAGE_REVISION,
        "candidate_key": CANDIDATE_KEY,
        "acceptance_revision": ACCEPTANCE_REVISION,
        "supersedes": {
            "acceptance_path": str(BASE_ACCEPTANCE["path"]),
            "acceptance_sha256": BASE_ACCEPTANCE["sha256"],
            "disposition": "preserved-historical-lock-with-invalid-authority-pointer",
        },
        "authority_chain": {
            "historical_invalid": {"path": str(CHAIN["historical_invalid"]["path"]), "sha256": CHAIN["historical_invalid"]["sha256"], "disposition": "preserved-invalid-YAML-history-do-not-use-as-canonical"},
            "canonical": {"path": str(CHAIN["canonical"]["path"]), "sha256": CHAIN["canonical"]["sha256"], "revision": "r02c01", "status": "active-production-authority"},
            "correction_approval": {"path": str(CHAIN["correction_approval"]["path"]), "sha256": CHAIN["correction_approval"]["sha256"]},
            "yaml_1_2_validation": {"path": str(CHAIN["yaml_validation"]["path"]), "sha256": CHAIN["yaml_validation"]["sha256"], "result": "PASS", "passed": 18, "failed": 0, "total": 18},
        },
        "payload_lock": {
            "policy": "pointer-only-no-payload-rebuild",
            "manifest": BASE["manifest"], "runtime_index": BASE["index"], "provenance": BASE["provenance"],
            "files": payload,
        },
        "invariants": {
            "asset_or_runtime_payload_hash_changes": 0,
            "PNG_or_metadata_changes": 0,
            "geometry_origin_depth_hit_shadow_changes": 0,
            "runtime_key_or_URL_changes": 0,
            "material_role_mapping_changes": 0,
            "authority_pointer_changes": 1,
            "runtime_deployed": False,
        },
        "non_circularity": "sync-manifest-does-not-lock-itself-or-successor-acceptance",
    }
    OUTPUT["manifest"].parent.mkdir(parents=True, exist_ok=True)
    OUTPUT["manifest"].write_text(json.dumps(record, indent=2, ensure_ascii=False, default=str) + "\n", encoding="utf-8")
    print(json.dumps({"status": "pointer-synchronized", "payload_files": len(payload), "sha256": sha256(OUTPUT["manifest"])}, indent=2))


if __name__ == "__main__":
    main()
