"""Build C1 c1-r02p02 by authority-only sync; never mutate p01 or runtime trees."""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

import c1_authority_sync_spec as spec


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def require_hash(path: Path, expected: str, label: str) -> None:
    actual = sha256(path)
    if actual != expected:
        raise RuntimeError(f"{label} hash changed: {actual} != {expected}")


def assert_authority_mapping() -> None:
    text = spec.MATERIAL_AUTHORITY.read_text(encoding="utf-8")
    required = [
        "c1_sofa_A:", f"approved_consumer: {spec.CONSUMER_ID}",
        *[f"{role}: {material}" for role, material in spec.ROLE_MAPPING.items()],
        f"caveat: {spec.FABRIC_CAVEAT}",
        f"c1_sofa_A_scoped_visual: {spec.SCOPED_VISUAL_APPROVAL_SHA256}",
    ]
    missing = [token for token in required if token not in text]
    if missing:
        raise RuntimeError(f"C1 authority allowlist mapping missing: {missing}")


def xor_pixels(left: Path, right: Path) -> dict[str, int | bool]:
    a = np.asarray(Image.open(left).convert("RGBA"), dtype=np.uint8)
    b = np.asarray(Image.open(right).convert("RGBA"), dtype=np.uint8)
    if a.shape != b.shape:
        return {"shape_equal": False, "xor_nonzero_channels": -1, "max_abs_delta": 255}
    xor = np.bitwise_xor(a, b)
    delta = np.abs(a.astype(np.int16) - b.astype(np.int16))
    return {
        "shape_equal": True,
        "xor_nonzero_channels": int(np.count_nonzero(xor)),
        "max_abs_delta": int(delta.max()),
    }


def predecessor_png(orientation: str, resolution: str) -> Path:
    return spec.PREDECESSOR_DIR / f"{spec.stem(orientation, spec.PREDECESSOR_REVISION)}_{resolution}.png"


def package_png(orientation: str, resolution: str) -> Path:
    return spec.PACKAGE_DIR / f"{spec.stem(orientation)}_{resolution}.png"


def main() -> None:
    require_hash(spec.MATERIAL_AUTHORITY, spec.MATERIAL_AUTHORITY_SHA256, "production material authority")
    require_hash(spec.CANONICAL_DATA, spec.CANONICAL_DATA_SHA256, "canonical material data")
    require_hash(spec.PREDECESSOR_ACCEPTANCE, spec.PREDECESSOR_ACCEPTANCE_SHA256, "predecessor acceptance")
    require_hash(spec.SCOPED_VISUAL_APPROVAL, spec.SCOPED_VISUAL_APPROVAL_SHA256, "C1 scoped visual approval")
    assert_authority_mapping()
    spec.PACKAGE_DIR.mkdir(parents=True, exist_ok=True)

    authority_source = {
        "schema_version": 1,
        "record_type": "c1-sofa-production-material-authority-binding",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "consumer_allowlist_key": "c1_sofa_A",
        "approved_consumer": spec.CONSUMER_ID,
        "production_material_authority": {"path": str(spec.MATERIAL_AUTHORITY), "sha256": sha256(spec.MATERIAL_AUTHORITY)},
        "canonical_material_data": {"path": str(spec.CANONICAL_DATA), "sha256": sha256(spec.CANONICAL_DATA)},
        "role_mapping": spec.ROLE_MAPPING,
        "caveat": spec.FABRIC_CAVEAT,
        "predecessor_acceptance": {"path": str(spec.PREDECESSOR_ACCEPTANCE), "sha256": sha256(spec.PREDECESSOR_ACCEPTANCE)},
        "scoped_visual_approval": {"path": str(spec.SCOPED_VISUAL_APPROVAL), "sha256": sha256(spec.SCOPED_VISUAL_APPROVAL)},
        "visual_or_geometry_change": False,
        "non_circularity": "authority-and-predecessor-are-prior-inputs; orientation-metadata-hashes-this-record; acceptance-hashes-output-without-self-hash",
    }
    authority_source_path = spec.PACKAGE_DIR / "authority-source-metadata.json"
    write_json(authority_source_path, authority_source)

    generated: list[Path] = [authority_source_path]
    xor_report: dict[str, Any] = {}
    representations: dict[str, list[dict[str, Any]]] = {}
    for orientation in spec.ORIENTATIONS:
        xor_report[orientation] = {}
        for resolution in ("master-4x", "1x", "2x"):
            source = predecessor_png(orientation, resolution)
            destination = package_png(orientation, resolution)
            require_hash(source, spec.APPROVED_PIXEL_HASHES[orientation][resolution], f"predecessor {orientation} {resolution}")
            shutil.copyfile(source, destination)
            comparison = xor_pixels(source, destination)
            if not comparison["shape_equal"] or comparison["xor_nonzero_channels"] != 0:
                raise RuntimeError(f"pixel XOR changed: {orientation} {resolution}: {comparison}")
            xor_report[orientation][resolution] = comparison
            generated.append(destination)

        old_metadata_path = spec.PREDECESSOR_DIR / f"{spec.stem(orientation, spec.PREDECESSOR_REVISION)}.metadata.json"
        metadata = json.loads(old_metadata_path.read_text(encoding="utf-8"))
        metadata["package_revision"] = spec.PACKAGE_REVISION
        metadata["candidate_key"] = spec.CANDIDATE_KEY
        metadata["source_metadata"] = {"path": str(authority_source_path), "sha256": sha256(authority_source_path)}
        metadata_path = spec.PACKAGE_DIR / f"{spec.stem(orientation)}.metadata.json"
        write_json(metadata_path, metadata)
        generated.append(metadata_path)
        representations[orientation] = [
            {
                "resolution": resolution,
                "pixel_scale": 1 if resolution == "1x" else 2,
                "texture_key": spec.texture_key(orientation, resolution),
                "public_url": spec.public_url(orientation, resolution),
                "sha256": sha256(package_png(orientation, resolution)),
                "dimensions": spec.CANVAS[resolution],
            }
            for resolution in spec.RESOLUTIONS
        ]

    manifest = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-manifest",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "status": "accepted",
        "logical_pixel_unit": "1x-pixel",
        "tile_basis_1x": [64, 32],
        "default_resolution": "1x",
        "master_runtime_allowed": False,
        "orientations": [
            {"orientation": orientation, "metadata_public_url": spec.metadata_url(orientation), "representations": representations[orientation]}
            for orientation in spec.ORIENTATIONS
        ],
    }
    manifest_path = spec.PACKAGE_DIR / "manifest.json"
    write_json(manifest_path, manifest)
    generated.append(manifest_path)

    supersession = {
        "schema_version": 1,
        "record_type": "c1-sofa-runtime-package-supersession",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "predecessor": {"package_revision": spec.PREDECESSOR_REVISION, "acceptance_path": str(spec.PREDECESSOR_ACCEPTANCE), "acceptance_sha256": sha256(spec.PREDECESSOR_ACCEPTANCE), "disposition": "preserved-immutable-history"},
        "successor": {"package_revision": spec.PACKAGE_REVISION, "candidate_key": spec.CANDIDATE_KEY},
        "reason": "sync-existing-C1-allowlist-role-mapping-to-promoted-common-R2-production-material-authority",
        "authority_sha256": sha256(spec.MATERIAL_AUTHORITY),
        "pixel_geometry_origin_depth_hit_shadow_change": False,
        "runtime_deployed": False,
    }
    supersession_path = spec.PACKAGE_DIR / "supersession.json"
    write_json(supersession_path, supersession)
    generated.append(supersession_path)

    old_index = json.loads((spec.PREDECESSOR_DIR / "authoring-index.json").read_text(encoding="utf-8"))
    authoring_index = {
        "schema_version": 1,
        "record_type": "c1-sofa-production-package-index",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "content_kind": "furniture",
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "selected_visual": old_index["selected_visual"],
        "logical_footprint": old_index["logical_footprint"],
        "a3_resolution": old_index["a3_resolution"],
        "identity_audit": old_index["identity_audit"],
        "production_material_authority": {
            "status": "active-production-authority",
            "path": str(spec.MATERIAL_AUTHORITY),
            "sha256": sha256(spec.MATERIAL_AUTHORITY),
            "canonical_data_path": str(spec.CANONICAL_DATA),
            "canonical_data_sha256": sha256(spec.CANONICAL_DATA),
            "consumer_allowlist_key": "c1_sofa_A",
            "approved_consumer": spec.CONSUMER_ID,
            "role_mapping": spec.ROLE_MAPPING,
            "caveat": spec.FABRIC_CAVEAT,
        },
        "predecessor_acceptance": {"path": str(spec.PREDECESSOR_ACCEPTANCE), "sha256": sha256(spec.PREDECESSOR_ACCEPTANCE)},
        "manifest": {"path": str(manifest_path), "sha256": sha256(manifest_path)},
        "deployment": {"public_urls_declared": True, "runtime_files_copied": False, "runtime_registered": False, "catalog_modified": False},
        "excluded_scope": old_index["excluded_scope"],
    }
    authoring_index_path = spec.PACKAGE_DIR / "authoring-index.json"
    write_json(authoring_index_path, authoring_index)
    generated.append(authoring_index_path)

    package_relative_root = f"assets/runtime/{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}"
    handoff_orientations = []
    for orientation in spec.ORIENTATIONS:
        metadata_path = spec.PACKAGE_DIR / f"{spec.stem(orientation)}.metadata.json"
        handoff_orientations.append({
            "orientation": orientation,
            "metadata": {"source_path": str(metadata_path), "package_relative_path": f"{package_relative_root}/{metadata_path.name}", "public_url": spec.metadata_url(orientation), "sha256": sha256(metadata_path)},
            "representations": [
                {
                    "resolution": resolution,
                    "texture_key": spec.texture_key(orientation, resolution),
                    "source_path": str(package_png(orientation, resolution)),
                    "package_relative_path": f"{package_relative_root}/{package_png(orientation, resolution).name}",
                    "public_url": spec.public_url(orientation, resolution),
                    "sha256": sha256(package_png(orientation, resolution)),
                    "dimensions": spec.CANVAS[resolution],
                }
                for resolution in spec.RESOLUTIONS
            ],
        })
    handoff_index = {
        "schema_version": 1,
        "record_type": "c1-sofa-runtime-deployment-handoff-index",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "public_mount": "public/",
        "package_relative_root": package_relative_root,
        "public_root": spec.public_root(),
        "manifest": {"source_path": str(manifest_path), "package_relative_path": f"{package_relative_root}/manifest.json", "public_url": f"{spec.public_root()}/manifest.json", "sha256": sha256(manifest_path)},
        "orientations": handoff_orientations,
        "default_resolution": "1x",
        "two_x_display_scale": 0.5,
        "copy_set_excludes_authoring_master_4x": True,
        "runtime_registration_performed": False,
        "catalog_modified": False,
    }
    handoff_index_path = spec.PACKAGE_DIR / "runtime-handoff-index.json"
    write_json(handoff_index_path, handoff_index)
    generated.append(handoff_index_path)

    xor_report_path = spec.VALIDATION_DIR / "pixel-xor-report.json"
    xor_payload = {
        "schema_version": 1,
        "record_type": "c1-sofa-authority-sync-pixel-xor",
        "predecessor_revision": spec.PREDECESSOR_REVISION,
        "successor_revision": spec.PACKAGE_REVISION,
        "result": "PASS",
        "comparisons": xor_report,
        "total_nonzero_xor_channels": sum(record["xor_nonzero_channels"] for orientation in xor_report.values() for record in orientation.values()),
    }
    write_json(xor_report_path, xor_payload)
    generated.append(xor_report_path)

    provenance_inputs = [
        spec.MATERIAL_AUTHORITY, spec.CANONICAL_DATA, spec.PREDECESSOR_ACCEPTANCE,
        spec.SCOPED_VISUAL_APPROVAL, spec.SOURCE_BLEND, spec.SOURCE_METADATA,
        spec.CONTRACT, spec.SCHEMA,
        spec.PREDECESSOR_DIR / "manifest.json", spec.PREDECESSOR_DIR / "provenance.json",
    ]
    reproduction_sources = [spec.HERE / "c1_authority_sync_spec.py", spec.HERE / "test_c1_authority_sync_spec.py", Path(__file__).resolve()]
    provenance = {
        "schema_version": 1,
        "record_type": "c1-sofa-authority-sync-deterministic-provenance",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "authority_binding": {"path": str(spec.MATERIAL_AUTHORITY), "sha256": sha256(spec.MATERIAL_AUTHORITY), "canonical_data_sha256": sha256(spec.CANONICAL_DATA), "consumer_allowlist_key": "c1_sofa_A", "role_mapping": spec.ROLE_MAPPING},
        "predecessor_acceptance": {"path": str(spec.PREDECESSOR_ACCEPTANCE), "sha256": sha256(spec.PREDECESSOR_ACCEPTANCE)},
        "inputs": [{"path": str(path), "sha256": sha256(path)} for path in provenance_inputs],
        "reproduction_sources": [{"path": str(path), "sha256": sha256(path)} for path in reproduction_sources],
        "package_files_before_provenance": [{"path": str(path), "sha256": sha256(path)} for path in sorted(generated, key=lambda value: str(value).lower())],
        "pixel_policy": "byte-copy-predecessor-PNGs-and-require-RGBA-XOR-zero",
        "non_circularity": "does-not-hash-self-or-successor-acceptance; successor-acceptance-hashes-this-provenance",
        "runtime_deployed": False,
    }
    provenance_path = spec.PACKAGE_DIR / "provenance.json"
    write_json(provenance_path, provenance)
    print(json.dumps({"package": str(spec.PACKAGE_DIR), "revision": spec.PACKAGE_REVISION, "files": len(generated) + 1, "pixel_xor_nonzero": 0}, indent=2))


if __name__ == "__main__":
    main()
