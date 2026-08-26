"""Verify the layered compact-rack runtime package and write durable evidence."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from PIL import Image

from c3_compact_rack_layers_spec import (
    CANVAS_PIXELS_1X,
    LAYERS,
    MOUNT_BAYS_1X,
    ORIENTATIONS,
    OUTPUTS,
    PACKAGE,
    RACK_CAPACITY_U,
    REPRESENTATION_SCALES,
)


PREDECESSOR_ROOT = OUTPUTS["manifest"].parent.parent / "c3-b-r01p02"
CANONICAL_AUTHORITY = (
    Path(__file__).resolve().parents[4]
    / "work"
    / "approved"
    / "3d"
    / "common-lookdev-anchor"
    / "common-lookdev-anchor_r02c01.production-material-authority.yaml"
)
CANONICAL_AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
ACCEPTED_AT = "2026-08-25T18:00:00+09:00"
PRESERVED_METADATA_FIELDS = (
    "logical_footprint",
    "canvas_pixels_1x",
    "pixel_authoritative_origin_1x",
    "runtime_footprint_polygon_1x",
    "ground_contact",
    "depth_anchor",
    "occlusion",
    "shadow",
    "axis_mapping",
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def resolve_public_url(public_url: str) -> Path:
    prefix = "/assets/runtime/equipment/compact-rack/"
    if not public_url.startswith(prefix):
        raise ValueError(f"Unexpected compact-rack public URL: {public_url}")
    return OUTPUTS["manifest"].parent.parent / public_url.removeprefix(prefix)


def runtime_public_url(path: Path) -> str:
    return (
        "/assets/runtime/equipment/compact-rack/"
        f"{PACKAGE['package_revision']}/{path.name}"
    )


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def runtime_lock(role: str, path: Path) -> dict[str, Any]:
    return {
        "role": role,
        "path": runtime_public_url(path),
        "sha256": sha256(path),
        "runtime_deployed": True,
    }


def payload_locks() -> list[dict[str, Any]]:
    locks = [
        runtime_lock("runtime-index", OUTPUTS["runtime_index"]),
        runtime_lock("runtime-manifest", OUTPUTS["manifest"]),
    ]
    for orientation in ORIENTATIONS:
        locks.append(runtime_lock(f"orientation-metadata/{orientation}", OUTPUTS[f"metadata_{orientation}"]))
        for layer in LAYERS:
            for resolution in REPRESENTATION_SCALES:
                locks.append(runtime_lock(
                    f"runtime-image/{orientation}/{layer}/{resolution}",
                    OUTPUTS[f"runtime_{layer}_{orientation}_{resolution}"],
                ))
    locks.append(runtime_lock("runtime-validation", OUTPUTS["validation"]))
    return locks


def write_authority_sync_and_acceptance() -> None:
    if sha256(CANONICAL_AUTHORITY) != CANONICAL_AUTHORITY_SHA256:
        raise RuntimeError("Canonical r02c01 authority hash changed; refusing to accept package.")

    locks = payload_locks()
    authority_sync = {
        "schema_version": 1,
        "record_type": "runtime-package-authority-pointer-sync",
        "status": "active-pointer-successor",
        "stable_asset_id": PACKAGE["stable_asset_id"],
        "package_revision": PACKAGE["package_revision"],
        "candidate_key": PACKAGE["candidate_key"],
        "authority_semantics": "compatibility-allowlist-not-individual-asset-assignment",
        "canonical_authority": {
            "path": str(CANONICAL_AUTHORITY),
            "sha256": CANONICAL_AUTHORITY_SHA256,
            "revision": "r02c01",
            "status": "active-production-authority",
        },
        "payload_lock": {
            "policy": "new-revision-layered-runtime-payload",
            "files": [
                {"role": lock["role"], "path": lock["path"], "sha256": lock["sha256"]}
                for lock in locks
            ],
        },
        "invariants": {
            "stable_asset_id_preserved": True,
            "payload_revision_changed": True,
            "geometry_origin_depth_hit_shadow_preserved": True,
            "mount_surface_and_foreground_layers_added": True,
            "runtime_deployed": True,
        },
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    write_json(OUTPUTS["authority_sync"], authority_sync)

    acceptance_locks = [
        {
            "role": "canonical-production-material-authority",
            "path": str(CANONICAL_AUTHORITY),
            "sha256": CANONICAL_AUTHORITY_SHA256,
            "runtime_deployed": False,
        },
        runtime_lock("runtime-authority-sync", OUTPUTS["authority_sync"]),
        *locks,
        {
            "role": "authoring-source/blend",
            "path": str(OUTPUTS["blend"]),
            "sha256": sha256(OUTPUTS["blend"]),
            "runtime_deployed": False,
        },
    ]
    acceptance = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-acceptance",
        "status": "accepted",
        "stable_asset_id": PACKAGE["stable_asset_id"],
        "package_revision": PACKAGE["package_revision"],
        "candidate_key": PACKAGE["candidate_key"],
        "accepted_at": ACCEPTED_AT,
        "authority": "runtime-package-promotion-authority",
        "contract_decisions": {
            "identity_resolution": "A3-revisioned-key-1x-default-explicit-2x-tier",
            "depth_shadow": "shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow",
            "schema_acceptance": "strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock",
        },
        "locked_files": acceptance_locks,
        "immutability": "any-locked-byte-or-contract-semantic-change-requires-new-package-revision",
    }
    write_json(OUTPUTS["acceptance"], acceptance)
    OUTPUTS["acceptance_sha256"].write_text(
        f"{sha256(OUTPUTS['acceptance'])} *{OUTPUTS['acceptance'].name}\n",
        encoding="ascii",
    )

    written_acceptance = read_json(OUTPUTS["acceptance"])
    written_locks = written_acceptance["locked_files"]
    for lock in written_locks:
        if not lock["runtime_deployed"]:
            continue
        locked_path = resolve_public_url(lock["path"])
        if sha256(locked_path) != lock["sha256"]:
            raise RuntimeError(f"Detached acceptance lock mismatch: {lock['path']}")
    sidecar = OUTPUTS["acceptance_sha256"].read_text(encoding="ascii")
    expected_sidecar = f"{sha256(OUTPUTS['acceptance'])} *{OUTPUTS['acceptance'].name}\n"
    if sidecar != expected_sidecar:
        raise RuntimeError("Detached acceptance SHA-256 sidecar mismatch.")


def alpha_metrics(path: Path) -> dict[str, Any]:
    with Image.open(path) as image:
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        histogram = alpha.histogram()
        total = rgba.width * rgba.height
        transparent = histogram[0]
        visible = total - transparent
        opaque = histogram[255]
        return {
            "mode": image.mode,
            "dimensions": [rgba.width, rgba.height],
            "transparent_pixels": transparent,
            "visible_pixels": visible,
            "opaque_pixels": opaque,
            "transparent_ratio": round(transparent / total, 6),
            "visible_ratio": round(visible / total, 6),
            "alpha_bbox": list(alpha.getbbox()) if alpha.getbbox() else None,
            "corner_alpha": [
                alpha.getpixel((0, 0)),
                alpha.getpixel((rgba.width - 1, 0)),
                alpha.getpixel((0, rgba.height - 1)),
                alpha.getpixel((rgba.width - 1, rgba.height - 1)),
            ],
        }


def verify() -> dict[str, Any]:
    checks: dict[str, bool] = {}
    evidence: dict[str, Any] = {"images": {}, "metadata": {}}
    manifest = read_json(OUTPUTS["manifest"])
    checks["stable_identity_preserved"] = (
        manifest["stable_asset_id"] == PACKAGE["stable_asset_id"]
        and manifest["visual_key"] == PACKAGE["visual_key"]
    )
    checks["successor_revision_is_exact"] = manifest["package_revision"] == PACKAGE["package_revision"]
    checks["both_orientations_present_once"] = [
        record["orientation"] for record in manifest["orientations"]
    ] == list(ORIENTATIONS)
    checks["composition_order_is_body_servers_foreground"] = manifest["layer_composition_order"] == [
        "body",
        "mounted-servers",
        "foreground-frame",
    ]

    body_hashes: list[str] = []
    foreground_hashes: list[str] = []
    all_images_valid = True
    foreground_is_sparse_and_visible = True
    for orientation_record in manifest["orientations"]:
        orientation = orientation_record["orientation"]
        metadata = read_json(resolve_public_url(orientation_record["metadata_public_url"]))
        predecessor = read_json(
            PREDECESSOR_ROOT / f"equipment_compact-rack_{orientation}_c3-b-r01p02.metadata.json"
        )
        evidence["metadata"][orientation] = {
            "rack_mount": metadata.get("rack_mount"),
            "preserved_fields": list(PRESERVED_METADATA_FIELDS),
        }
        rack_mount = metadata.get("rack_mount", {})
        checks[f"{orientation}_exactly_one_mount_bay"] = (
            rack_mount.get("capacity_u") == RACK_CAPACITY_U
            and rack_mount.get("coordinate_space") == PACKAGE["mount_coordinate_space"]
            and rack_mount.get("mount_bays_1x") == MOUNT_BAYS_1X[orientation]
            and len(rack_mount.get("mount_bays_1x", [])) == 1
        )
        checks[f"{orientation}_origin_footprint_hit_depth_shadow_preserved"] = all(
            metadata.get(field) == predecessor.get(field) for field in PRESERVED_METADATA_FIELDS
        ) and metadata.get("alpha_geometry", {}).get("hit_polygon_pixels_1x") == predecessor.get(
            "alpha_geometry", {}
        ).get("hit_polygon_pixels_1x")

        body_representations = orientation_record.get("representations", [])
        foreground_representations = orientation_record.get("foreground_representations", [])
        checks[f"{orientation}_body_has_1x_and_2x"] = [
            record.get("resolution") for record in body_representations
        ] == list(REPRESENTATION_SCALES)
        checks[f"{orientation}_foreground_has_1x_and_2x"] = [
            record.get("resolution") for record in foreground_representations
        ] == list(REPRESENTATION_SCALES)

        for expected_layer, records in (
            ("body", body_representations),
            ("foreground-frame", foreground_representations),
        ):
            for record in records:
                resolution = record["resolution"]
                pixel_scale = REPRESENTATION_SCALES[resolution]
                path = resolve_public_url(record["public_url"])
                metrics = alpha_metrics(path)
                evidence["images"][f"{orientation}/{expected_layer}/{resolution}"] = {
                    "path": str(path),
                    "sha256": sha256(path),
                    **metrics,
                }
                expected_dimensions = [value * pixel_scale for value in CANVAS_PIXELS_1X]
                valid = (
                    record.get("layer") == expected_layer
                    and record.get("pixel_scale") == pixel_scale
                    and record.get("dimensions") == expected_dimensions
                    and metrics["dimensions"] == expected_dimensions
                    and metrics["mode"] == "RGBA"
                    and record.get("sha256") == sha256(path)
                    and metrics["visible_pixels"] > 0
                    and metrics["transparent_pixels"] > 0
                    and metrics["corner_alpha"] == [0, 0, 0, 0]
                )
                all_images_valid = all_images_valid and valid
                if expected_layer == "body":
                    body_hashes.append(sha256(path))
                else:
                    foreground_hashes.append(sha256(path))
                    foreground_is_sparse_and_visible = foreground_is_sparse_and_visible and (
                        0.0 < metrics["visible_ratio"] < 0.12
                        and metrics["transparent_ratio"] > 0.88
                        and metrics["alpha_bbox"] is not None
                    )

    checks["all_eight_images_are_rgba_full_canvas_and_hashed"] = all_images_valid
    checks["foreground_frames_are_transparent_sparse_overlays"] = foreground_is_sparse_and_visible
    checks["orientation_and_layer_outputs_are_not_aliases"] = (
        len(set(body_hashes)) == len(body_hashes)
        and len(set(foreground_hashes)) == len(foreground_hashes)
        and set(body_hashes).isdisjoint(foreground_hashes)
    )
    checks["blend_source_exists"] = OUTPUTS["blend"].is_file()
    status = "PASS" if all(checks.values()) else "FAIL"
    payload = {
        "schema_version": 1,
        "record_type": "layered-compact-rack-validation",
        "status": status,
        "stable_asset_id": PACKAGE["stable_asset_id"],
        "visual_key": PACKAGE["visual_key"],
        "package_revision": PACKAGE["package_revision"],
        "checks": checks,
        "evidence": evidence,
    }
    write_json(OUTPUTS["validation"], payload)
    if status == "PASS":
        write_authority_sync_and_acceptance()
    return payload


if __name__ == "__main__":
    result = verify()
    print(json.dumps({"status": result["status"], "checks": result["checks"]}, indent=2))
    raise SystemExit(0 if result["status"] == "PASS" else 1)
