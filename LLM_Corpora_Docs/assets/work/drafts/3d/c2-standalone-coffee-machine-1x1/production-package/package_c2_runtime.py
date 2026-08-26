"""Create the C2 B authoring package without touching catalog or runtime trees."""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

import c2_runtime_package_spec as spec


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def premultiplied_box(source: Path, destination: Path, factor: int) -> None:
    rgba = np.asarray(Image.open(source).convert("RGBA"), dtype=np.uint32)
    height, width = rgba.shape[:2]
    if height % factor or width % factor:
        raise ValueError(f"non-integral downsample: {width}x{height} / {factor}")
    alpha = rgba[..., 3]
    premultiplied = rgba[..., :3] * alpha[..., None]
    alpha_sum = alpha.reshape(height // factor, factor, width // factor, factor).sum(axis=(1, 3))
    premultiplied_sum = premultiplied.reshape(
        height // factor, factor, width // factor, factor, 3
    ).sum(axis=(1, 3))
    divisor = factor * factor
    output_alpha = (alpha_sum + divisor // 2) // divisor
    output_rgb = np.zeros_like(premultiplied_sum, dtype=np.uint32)
    nonzero = alpha_sum > 0
    output_rgb[nonzero] = (
        premultiplied_sum[nonzero] + alpha_sum[nonzero, None] // 2
    ) // alpha_sum[nonzero, None]
    output = np.concatenate((np.clip(output_rgb, 0, 255), output_alpha[..., None]), axis=2).astype(np.uint8)
    output[output[..., 3] == 0, :3] = 0
    destination.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(output, "RGBA").save(destination, compress_level=9)


def convex_hull(points: list[tuple[float, float]]) -> list[list[float]]:
    points = sorted(set(points))
    if len(points) <= 1:
        return [[x, y] for x, y in points]

    def cross(o: tuple[float, float], a: tuple[float, float], b: tuple[float, float]) -> float:
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower: list[tuple[float, float]] = []
    for point in points:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    upper: list[tuple[float, float]] = []
    for point in reversed(points):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    return [[x, y] for x, y in lower[:-1] + upper[:-1]]


def alpha_geometry(path: Path) -> dict[str, Any]:
    alpha = np.asarray(Image.open(path).convert("RGBA"))[..., 3]

    def bounds(threshold: int) -> dict[str, int]:
        ys, xs = np.nonzero(alpha >= threshold)
        if not len(xs):
            raise ValueError(f"empty alpha body: {path}")
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        return {"x": x0, "y": y0, "width": x1 - x0 + 1, "height": y1 - y0 + 1}

    opaque_y, opaque_x = np.nonzero(alpha >= 128)
    points = [(float(x) + 0.5, float(y) + 0.5) for x, y in zip(opaque_x.tolist(), opaque_y.tolist())]
    return {
        "visible_bounds_1x": bounds(1),
        "opaque_bounds_1x": bounds(128),
        "hit_polygon_pixels_1x": convex_hull(points),
        "visible_threshold": 1,
        "opaque_threshold": 128,
        "transparent_rgb": [0, 0, 0],
    }


def metadata(orientation: str, png_1x: Path) -> dict[str, Any]:
    geometry = spec.ORIENTATION_GEOMETRY[orientation]
    return {
        "schema_version": "1.0.0",
        "record_type": "runtime-orientation-metadata",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "orientation": orientation,
        "logical_footprint": spec.LOGICAL_FOOTPRINT,
        "canvas_pixels_1x": spec.CANVAS_1X,
        "pixel_authoritative_origin_1x": geometry["origin"],
        "runtime_footprint_polygon_1x": spec.FOOTPRINT_POLYGON,
        "ground_contact": {
            "plane_z_bu": 0,
            "footprint_center_pixels_1x": geometry["origin"],
            "physical_support_count": 4,
            "all_supports_inside_footprint": True,
        },
        "alpha_geometry": alpha_geometry(png_1x),
        "depth_anchor": {
            "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
            "object": "C2_B_base_plinth",
            "pixels_1x": geometry["depth"],
        },
        "occlusion": {
            "strategy": "single-anchor",
            "anchors": [{"id": "body-depth", "pixels_1x": geometry["depth"]}],
        },
        "shadow": spec.SHADOW,
        "axis_mapping": {
            "source_basis": [[32, -16], [-32, -16]],
            "runtime_basis": [[32, 16], [-32, 16]],
            "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
            "changes_global_projection": False,
        },
        "source_metadata": {"path": str(spec.SOURCE_BLEND), "sha256": sha256(spec.SOURCE_BLEND)},
    }


def main() -> None:
    spec.PACKAGE_DIR.mkdir(parents=True, exist_ok=True)
    representations_by_orientation: dict[str, list[dict[str, Any]]] = {}
    generated_files: list[Path] = []
    source_locks: list[dict[str, Any]] = []

    for orientation in spec.ORIENTATIONS:
        master_source = spec.SOURCE_IMAGES[orientation]["master-4x"]
        one_source = spec.SOURCE_IMAGES[orientation]["1x"]
        if sha256(master_source) != spec.APPROVED_HASHES[orientation]["master-4x"]:
            raise RuntimeError(f"approved master changed: {orientation}")
        if sha256(one_source) != spec.APPROVED_HASHES[orientation]["1x"]:
            raise RuntimeError(f"approved 1x changed: {orientation}")

        master = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_master-4x.png"
        one = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_1x.png"
        two = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_2x.png"
        shutil.copyfile(master_source, master)
        shutil.copyfile(one_source, one)
        premultiplied_box(master, two, 2)
        generated_files.extend((master, one, two))
        source_locks.extend(
            [
                {"orientation": orientation, "role": "approved-master-4x", "path": str(master_source), "sha256": sha256(master_source)},
                {"orientation": orientation, "role": "approved-actual-1x", "path": str(one_source), "sha256": sha256(one_source)},
            ]
        )

        metadata_path = spec.PACKAGE_DIR / f"{spec.stem(orientation)}.metadata.json"
        write_json(metadata_path, metadata(orientation, one))
        generated_files.append(metadata_path)
        representations_by_orientation[orientation] = [
            {
                "resolution": resolution,
                "pixel_scale": 1 if resolution == "1x" else 2,
                "texture_key": spec.texture_key(orientation, resolution),
                "public_url": spec.public_url(orientation, resolution),
                "sha256": sha256(one if resolution == "1x" else two),
                "dimensions": spec.CANVAS_1X if resolution == "1x" else spec.CANVAS_2X,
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
        "tile_basis_1x": spec.TILE_BASIS_1X,
        "default_resolution": spec.DEFAULT_RESOLUTION,
        "master_runtime_allowed": False,
        "orientations": [
            {
                "orientation": orientation,
                "metadata_public_url": spec.metadata_public_url(orientation),
                "representations": representations_by_orientation[orientation],
            }
            for orientation in spec.ORIENTATIONS
        ],
    }
    manifest_path = spec.PACKAGE_DIR / "manifest.json"
    write_json(manifest_path, manifest)
    generated_files.append(manifest_path)

    identity_audit = {
        "source": str(spec.GAME_CONTENT_SOURCE),
        "sha256": sha256(spec.GAME_CONTENT_SOURCE),
        "matched_definition": {
            "id": spec.CONTENT_ITEM_ID,
            "kind": spec.CONTENT_KIND,
            "visualKey": "coffee-machine",
            "purchaseCostContentId": spec.STABLE_ASSET_ID,
            "footprint": {"width": 1, "height": 1},
        },
        "asset_catalog": str(spec.ASSET_CATALOG),
        "asset_catalog_sha256": sha256(spec.ASSET_CATALOG),
        "dedicated_asset_entry_found": False,
        "resolution": "preserve-existing-runtime-content-id-and-kind-without-writing-catalog",
        "superseded_unapproved_visual_stage_proposal": "equipment/standalone-coffee-machine",
    }
    index = {
        "schema_version": 1,
        "record_type": "c2-coffee-machine-production-package-index",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "content_kind": spec.CONTENT_KIND,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "selected_visual": "C2-B-portal-frame",
        "supersedes": {
            "package_revision": spec.SUPERSEDES_PACKAGE_REVISION,
            "acceptance_path": str(spec.SUPERSEDED_ACCEPTANCE),
            "acceptance_sha256": sha256(spec.SUPERSEDED_ACCEPTANCE),
            "reason": "synchronize-unchanged-approved-C2-bytes-to-active-common-R2-production-material-authority",
            "previous_acceptance_preserved": True,
        },
        "logical_footprint": {orientation: spec.LOGICAL_FOOTPRINT for orientation in spec.ORIENTATIONS},
        "a3_resolution": {"default": "1x", "explicit_2x_pixel_scale": 2, "explicit_2x_display_scale": 0.5, "master_runtime_allowed": False},
        "identity_audit": identity_audit,
        "production_material_authority": {
            "revision": spec.LOOKDEV_REVISION,
            "authority_path": str(spec.PRODUCTION_MATERIAL_AUTHORITY),
            "authority_sha256": sha256(spec.PRODUCTION_MATERIAL_AUTHORITY),
            "canonical_data_path": str(spec.CANONICAL_R2_DATA),
            "canonical_data_sha256": sha256(spec.CANONICAL_R2_DATA),
            "allowlist_id": "c2_portal_frame_B",
            "approved_consumer": "C2-B-portal-frame-r01",
            "role_mapping": spec.C2_PRODUCTION_ROLE_MAPPING,
            "mapping_semantics": spec.C2_AUTHORITY_SYNC_SEMANTICS,
            "material_or_visual_numeric_change": False,
        },
        "runtime_handoff": {
            "package_relative_root": f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}",
            "manifest_public_url": f"/assets/runtime/{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}/manifest.json",
            "manifest_package_relative_path": f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}/manifest.json",
            "entries": [
                {
                    "orientation": orientation,
                    "metadata_public_url": spec.metadata_public_url(orientation),
                    "metadata_package_relative_path": f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}/{spec.stem(orientation)}.metadata.json",
                    "representations": [
                        {
                            "resolution": resolution,
                            "texture_key": spec.texture_key(orientation, resolution),
                            "public_url": spec.public_url(orientation, resolution),
                            "package_relative_path": f"{spec.STABLE_ASSET_ID}/{spec.PACKAGE_REVISION}/{spec.stem(orientation)}_{resolution}.png",
                        }
                        for resolution in spec.RESOLUTIONS
                    ],
                }
                for orientation in spec.ORIENTATIONS
            ],
        },
        "deployment": {"public_urls_declared": True, "runtime_files_copied": False, "runtime_registered": False, "catalog_modified": False},
        "excluded_scope": ["cup", "consumables", "character-interaction", "runtime-Phaser-registration", "mass-production"],
    }
    index_path = spec.PACKAGE_DIR / "authoring-index.json"
    write_json(index_path, index)
    generated_files.append(index_path)

    provenance_inputs = [
        spec.SOURCE_BLEND,
        spec.SOURCE_SCENE_MANIFEST,
        spec.SOURCE_VALIDATION,
        spec.SOURCE_DETERMINISM,
        spec.SOURCE_DOWNSAMPLE_AUDIT,
        spec.VISUAL_APPROVAL,
        spec.VISUAL_GATE_SHEET,
        spec.ACTUAL_1X_SHEET,
        spec.OVERLAY_SHEET,
        spec.CONTRACT,
        spec.SCHEMA,
        spec.R2_APPROVAL,
        spec.PRODUCTION_MATERIAL_AUTHORITY,
        spec.CANONICAL_R2_DATA,
        spec.SUPERSEDED_ACCEPTANCE,
        spec.GAME_CONTENT_SOURCE,
        spec.ASSET_CATALOG,
    ]
    reproduction_sources = [
        spec.HERE / "c2_runtime_package_spec.py",
        spec.HERE / "test_c2_runtime_package_spec.py",
        Path(__file__).resolve(),
        spec.HERE / "validate_c2_runtime.py",
        spec.HERE / "make_c2_acceptance.py",
        spec.HERE / "validate_c2_acceptance.py",
    ]
    provenance = {
        "schema_version": 1,
        "record_type": "c2-coffee-machine-deterministic-provenance",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "supersedes": {
            "package_revision": spec.SUPERSEDES_PACKAGE_REVISION,
            "acceptance_path": str(spec.SUPERSEDED_ACCEPTANCE),
            "acceptance_sha256": sha256(spec.SUPERSEDED_ACCEPTANCE),
        },
        "production_material_authority": {
            "path": str(spec.PRODUCTION_MATERIAL_AUTHORITY),
            "sha256": sha256(spec.PRODUCTION_MATERIAL_AUTHORITY),
            "canonical_data_path": str(spec.CANONICAL_R2_DATA),
            "canonical_data_sha256": sha256(spec.CANONICAL_R2_DATA),
            "allowlist_id": "c2_portal_frame_B",
            "role_mapping": spec.C2_PRODUCTION_ROLE_MAPPING,
            "mapping_semantics": spec.C2_AUTHORITY_SYNC_SEMANTICS,
            "non_circular": "authority-record-does-not-reference-this-superseding-package-or-acceptance",
        },
        "inputs": [{"path": str(path), "sha256": sha256(path)} for path in provenance_inputs],
        "approved_pixel_sources": source_locks,
        "reproduction_sources": [{"path": str(path), "sha256": sha256(path)} for path in reproduction_sources],
        "package_files_before_provenance": [{"path": str(path), "sha256": sha256(path)} for path in sorted(generated_files)],
        "downsample_2x": "integer-premultiplied-alpha-2x2-box-round-half-up-zero-rgb-at-zero-alpha",
        "approved_1x_policy": "byte-copy-approved-C2-B-actual-1x; prior canonical-Blender-4x-replay-remains-authority",
        "runtime_deployed": False,
    }
    provenance_path = spec.PACKAGE_DIR / "provenance.json"
    write_json(provenance_path, provenance)
    print(json.dumps({"package": str(spec.PACKAGE_DIR), "files": len(generated_files) + 1}, indent=2))


if __name__ == "__main__":
    main()
