"""Issue C4-P2 r01p02 as a pointer-only material-authority successor."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path


HERE = Path(__file__).resolve().parent
SYNC_REVISION = "c4p2-r01p02"
PAYLOAD_REVISION = "c4p2-r01p01"
SCHEMA_ID = "urn:llm-corpora:facility-authority-pointer-sync:1.0.0"
SYNC_ROOT = HERE / "authority-pointer-sync" / SYNC_REVISION
MANIFEST_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.authority-pointer-sync-manifest.json"
ACCEPTANCE_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.detached-pointer-sync-acceptance.json"
HANDOFF_PATH = SYNC_ROOT / f"facility-package_{SYNC_REVISION}.handoff.md"

PRODUCTION = HERE / "production-package"
PUBLIC_ROOT = PRODUCTION / "public" / "assets" / "runtime" / "facility" / "starter-office"
PREDECESSOR = {
    "acceptance": (PRODUCTION / "facility-package_c4p2-r01p01.detached-superseding-acceptance.json", "AECFF12A64FFE1C9AC1576438E1BEE087F148ED0E2BEDD6F3D7C933FCEB821A0"),
    "index": (PUBLIC_ROOT / "c4p2-r01p01.index.json", "3606D8B65E3E950DC8762E84B2A32340206FADAFBF00F16831CC484387A0ACDC"),
    "schema": (HERE / "schema" / "facility-production-package.schema.json", "BE7E22ED2E50DCFA650D2EAF6453286280A9585369BFF0ADE6935F4F46CA26D1"),
    "validation": (HERE / "facility-package_c4p2-r01p01.validation.json", "E8F4EA40BDCD476417F992D0E9B0DAC64C7A2027D8C366CF58B7786D4B96DB70"),
    "provenance": (HERE / "facility-package_c4p2-r01p01.provenance.sha256.json", "FB15FC0AD6652B29A78BAFD560ED09CFE6DE7268E049C8B4B1062226038F4C7B"),
    "handoff": (HERE / "facility-package_c4p2-r01p01_final-handoff.md", "2FC5B1DAEB35ADE7F4F2D78CDE2F0DF3B85E9708A00389733EAB5C6809ED3329"),
}
COMMON_ROOT = HERE.parents[5] / "work"
AUTHORITY_CHAIN = {
    "historical_invalid_r02": (COMMON_ROOT / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.production-material-authority.yaml", "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"),
    "correction_approval": (COMMON_ROOT / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02c01.syntax-correction-approval.yaml", "D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2"),
    "canonical_r02c01": (COMMON_ROOT / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02c01.production-material-authority.yaml", "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"),
    "yaml_1_2_validation": (COMMON_ROOT / "drafts" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02c01.syntax-correction-validation.json", "3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990"),
}
CANONICAL_DATA_SHA = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"
GEOMETRY_LOCK = HERE / "facility-package_c4p2-r01.geometry-lock.json"
CANDIDATE_BASELINE = HERE / "facility-package_c4p2-r01.render-determinism-baseline.json"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def digest_json(value) -> str:
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest().upper()


def write_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2), encoding="utf-8")


def build() -> None:
    for label, (path, expected) in {**PREDECESSOR, **AUTHORITY_CHAIN}.items():
        actual = sha256(path)
        if actual != expected:
            raise RuntimeError(f"Locked input mismatch {label}: {actual} != {expected}")
    predecessor_acceptance = json.loads(PREDECESSOR["acceptance"][0].read_text(encoding="utf-8"))
    png_locks = [entry for entry in predecessor_acceptance["locked_files"] if entry["public_url"].endswith(".png")]
    key_urls = []
    for manifest_path in sorted((PRODUCTION / "public").rglob("*.manifest.json")):
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        for orientation in manifest["orientations"]:
            for rep in orientation["representations"]:
                key_urls.append({"texture_key": rep["texture_key"], "public_url": rep["public_url"], "sha256": rep["sha256"]})
    manifest = {
        "schema_id": SCHEMA_ID,
        "document_type": "facility-authority-pointer-sync-manifest",
        "status": "accepted-pointer-only-successor",
        "sync_revision": SYNC_REVISION,
        "payload_package_revision": PAYLOAD_REVISION,
        "sync_kind": "canonical-material-authority-pointer-only-no-payload-rebuild",
        "predecessor": {label: {"path": str(path), "sha256": expected} for label, (path, expected) in PREDECESSOR.items()},
        "authority_correction_chain": {
            **{label: {"path": str(path), "sha256": expected} for label, (path, expected) in AUTHORITY_CHAIN.items()},
            "canonical_data_sha256": CANONICAL_DATA_SHA,
        },
        "payload_lock": {
            "public_locked_file_count": len(predecessor_acceptance["locked_files"]),
            "public_png_count": len(png_locks),
            "public_png_locks": png_locks,
            "public_file_set_digest": digest_json(predecessor_acceptance["locked_files"]),
            "public_key_url_digest": digest_json(sorted(key_urls, key=lambda item: item["texture_key"])),
            "geometry_lock_sha256": sha256(GEOMETRY_LOCK),
            "candidate_png_baseline_sha256": sha256(CANDIDATE_BASELINE),
        },
        "mutation_boundary": {
            "payload_rebuilt": False, "png_changed": False, "geometry_changed": False,
            "key_changed": False, "url_changed": False, "index_changed": False,
            "runtime_changed": False, "catalog_changed": False, "src_changed": False,
        },
    }
    write_json(MANIFEST_PATH, manifest)
    acceptance = {
        "schema_id": SCHEMA_ID,
        "document_type": "detached-facility-authority-pointer-sync-acceptance",
        "status": "accepted-pointer-sync-payload-unchanged",
        "sync_revision": SYNC_REVISION,
        "payload_package_revision": PAYLOAD_REVISION,
        "sync_manifest_sha256": sha256(MANIFEST_PATH),
        "predecessor_acceptance_sha256": PREDECESSOR["acceptance"][1],
        "canonical_authority_sha256": AUTHORITY_CHAIN["canonical_r02c01"][1],
        "correction_approval_sha256": AUTHORITY_CHAIN["correction_approval"][1],
        "yaml_1_2_validation_sha256": AUTHORITY_CHAIN["yaml_1_2_validation"][1],
        "activation_result": "canonical-r02c01-pointer-active-for-c4p2-facility-package",
        "payload_rebuild_required": False,
        "runtime_registered": False,
        "catalog_registered": False,
        "renderer_implemented": False,
        "remaining_unapproved": ["src-runtime-registration", "catalog-registration", "segmented-renderer-implementation"],
    }
    write_json(ACCEPTANCE_PATH, acceptance)
    handoff = f"""# C4-P2 authority pointer successor handoff

Date: 2026-08-15  
Successor sync revision: `{SYNC_REVISION}`  
Payload package revision: `{PAYLOAD_REVISION}` unchanged

This is a pointer-only successor. It does not rebuild, rename, move, or mutate the r01p01 public package, its 46 PNG files, its public index, its texture keys/URLs, geometry, or runtime state.

## Correction chain

- Historical invalid YAML r02: `{AUTHORITY_CHAIN['historical_invalid_r02'][1]}`; preserved, not canonical.
- Syntax correction approval: `{AUTHORITY_CHAIN['correction_approval'][1]}`.
- Canonical parseable r02c01 authority: `{AUTHORITY_CHAIN['canonical_r02c01'][1]}`.
- YAML 1.2 validation: `{AUTHORITY_CHAIN['yaml_1_2_validation'][1]}`; 18/18 PASS.
- Canonical material data: `{CANONICAL_DATA_SHA}`.

## Locked predecessor

- Acceptance: `{PREDECESSOR['acceptance'][1]}`.
- Index: `{PREDECESSOR['index'][1]}`.
- Schema: `{PREDECESSOR['schema'][1]}`.
- Validation: `{PREDECESSOR['validation'][1]}`.
- Provenance: `{PREDECESSOR['provenance'][1]}`.

## Gate handoff

Treat r01p02 as the current authority pointer for the unchanged r01p01 facility payload. Any later gate/runtime task must consume canonical r02c01, keep the r01p01 keys/URLs and bytes unchanged, and separately approve runtime/catalog registration and segmented renderer implementation. The invalid r02 record remains historical evidence only.
"""
    HANDOFF_PATH.write_text(handoff, encoding="utf-8")

    examples = HERE / "schema" / "pointer-sync-examples"
    negatives = HERE / "schema" / "pointer-sync-negative-fixtures"
    examples.mkdir(parents=True, exist_ok=True)
    negatives.mkdir(parents=True, exist_ok=True)
    for directory in (examples, negatives):
        for stale in directory.glob("*.json"):
            stale.unlink()
    write_json(examples / "valid-sync-manifest.json", manifest)
    write_json(examples / "valid-sync-acceptance.json", acceptance)
    bad_manifest_authority = copy.deepcopy(manifest)
    bad_manifest_authority["authority_correction_chain"]["canonical_r02c01"]["sha256"] = AUTHORITY_CHAIN["historical_invalid_r02"][1]
    negatives_values = {
        "unknown-manifest-field.json": dict(manifest, unexpected=True),
        "payload-rebuilt.json": dict(manifest, mutation_boundary=dict(manifest["mutation_boundary"], payload_rebuilt=True)),
        "png-changed.json": dict(manifest, mutation_boundary=dict(manifest["mutation_boundary"], png_changed=True)),
        "wrong-sync-revision.json": dict(manifest, sync_revision="c4p2-r01p01"),
        "wrong-canonical-authority.json": bad_manifest_authority,
        "runtime-registered.json": dict(acceptance, runtime_registered=True),
        "payload-rebuild-required.json": dict(acceptance, payload_rebuild_required=True),
        "wrong-activation.json": dict(acceptance, activation_result="old-r02-active"),
    }
    for name, value in negatives_values.items():
        write_json(negatives / name, value)
    print(json.dumps({"status": "built", "sync_revision": SYNC_REVISION, "payload_revision": PAYLOAD_REVISION, "png_locks": len(png_locks), "key_url_records": len(key_urls)}))


if __name__ == "__main__":
    build()
