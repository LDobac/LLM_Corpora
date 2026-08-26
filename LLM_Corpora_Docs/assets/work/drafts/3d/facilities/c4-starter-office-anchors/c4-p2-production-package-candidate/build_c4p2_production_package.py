"""Build the accepted C4-P2 staged public package without altering approved pixels."""

from __future__ import annotations

import copy
import hashlib
import json
import shutil
from pathlib import Path


HERE = Path(__file__).resolve().parent
REVISION = "c4p2-r01p01"
SCHEMA_ID = "urn:llm-corpora:facility-production-package:1.0.0"
CANDIDATE_ASSETS = HERE / "package-candidate" / "assets"
CANDIDATE_METADATA = HERE / "package-candidate" / "metadata"
PRODUCTION = HERE / "production-package"
PUBLIC_ROOT = PRODUCTION / "public" / "assets" / "runtime" / "facility" / "starter-office"
ACCEPTANCE_PATH = PRODUCTION / "facility-package_c4p2-r01p01.detached-superseding-acceptance.json"
MATERIAL_AUTHORITY = HERE.parents[5] / "work" / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.production-material-authority.yaml"
MATERIAL_AUTHORITY_SHA = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
MATERIAL_DATA_SHA = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"
SCOPED_APPROVAL = HERE / "package-candidate" / "facility-package_c4p2-r01.detached-scoped-decision-approval.yaml"
PREACCEPTANCE = HERE / "package-candidate" / "facility-package_c4p2-r01.detached-preacceptance-draft.json"


MODULES = {
    "B": {
        "slug": "floor-b", "stable_asset_id": "facility/starter-office/floor-b", "kind": "floor",
        "aliases": {"o090": "o000", "o180": "o000", "o270": "o000"},
        "materials": {"floor": "molded_plastic_steel_blue", "seam": "powder_coated_steel"},
    },
    "W1": {
        "slug": "wall-w1", "stable_asset_id": "facility/starter-office/wall-w1", "kind": "straight-wall",
        "aliases": {"o180": "o000", "o270": "o090"},
        "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel"},
    },
    "K2": {
        "slug": "inner-corner-k2", "stable_asset_id": "facility/starter-office/inner-corner-k2", "kind": "inner-corner",
        "aliases": {}, "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel"},
    },
    "D1": {
        "slug": "door-d1", "stable_asset_id": "facility/starter-office/door-d1", "kind": "fixed-visual-door",
        "aliases": {}, "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel", "leaf": "molded_plastic_graphite", "accent": "anodized_aluminum"},
    },
    "N1": {
        "slug": "window-n1", "stable_asset_id": "facility/starter-office/window-n1", "kind": "fixed-window",
        "aliases": {}, "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel", "glass": "frosted_glass"},
    },
    "E1": {
        "slug": "external-corner-e1", "stable_asset_id": "facility/starter-office/external-corner-e1", "kind": "external-corner",
        "aliases": {}, "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel"},
    },
    "CAP1": {
        "slug": "end-cap-cap1", "stable_asset_id": "facility/starter-office/end-cap-cap1", "kind": "wall-end-cap",
        "aliases": {}, "materials": {"wall": "concrete_resin", "frame": "powder_coated_steel"},
    },
}
ORIENTATIONS = ("o000", "o090", "o180", "o270")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def write_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2), encoding="utf-8")


def public_url(path: Path) -> str:
    relative = path.relative_to(PRODUCTION / "public").as_posix()
    return "/" + relative


def build() -> None:
    if sha256(MATERIAL_AUTHORITY) != MATERIAL_AUTHORITY_SHA:
        raise RuntimeError("Common R2 production material authority hash mismatch")
    index_entries = []
    for local_id, config in MODULES.items():
        module_root = PUBLIC_ROOT / config["slug"] / REVISION
        module_root.mkdir(parents=True, exist_ok=True)
        manifest_orientations = []
        metadata_orientations = {}
        copied_canonical = set()
        for orientation in ORIENTATIONS:
            alias_target = config["aliases"].get(orientation)
            raster_orientation = alias_target or orientation
            source_metadata_path = CANDIDATE_METADATA / f"facility-package_c4p2-r01_{local_id.lower()}_{orientation}.metadata.json"
            source_metadata = json.loads(source_metadata_path.read_text(encoding="utf-8"))
            representations = []
            for resolution, pixel_scale in (("1x", 1), ("2x", 2)):
                source_png = CANDIDATE_ASSETS / f"facility-package_c4p2-r01_{local_id.lower()}_{raster_orientation}_{resolution}.png"
                file_name = f"facility-starter-office-{config['slug']}_{REVISION}_{raster_orientation}_{resolution}.png"
                target_png = module_root / file_name
                canonical_token = (raster_orientation, resolution)
                if canonical_token not in copied_canonical:
                    shutil.copyfile(source_png, target_png)
                    copied_canonical.add(canonical_token)
                key = f"llm.asset::{config['stable_asset_id']}::{REVISION}::{orientation}::{resolution}"
                alias_key = None if alias_target is None else f"llm.asset::{config['stable_asset_id']}::{REVISION}::{raster_orientation}::{resolution}"
                representations.append({
                    "resolution": resolution,
                    "pixel_scale": pixel_scale,
                    "texture_key": key,
                    "public_url": public_url(target_png),
                    "file_name": file_name,
                    "sha256": sha256(target_png),
                    "pixels": source_metadata["representations"][0 if resolution == "1x" else 1]["pixels"],
                    "alias_of_key": alias_key,
                })
            manifest_orientations.append({"orientation": orientation, "raster_alias_of": alias_target, "representations": representations})
            is_floor = local_id == "B"
            is_wall = local_id == "W1"
            metadata_orientations[orientation] = {
                "orientation": orientation,
                "raster_alias_of": alias_target,
                "origin_1x": source_metadata["origin_1x"],
                "world_depth": {
                    "basis": "shared-world-depth",
                    "anchor_1x": source_metadata["world_depth"]["anchor_1x"],
                    "sort_participation": source_metadata["world_depth"]["sort_participation"],
                },
                "opaque_bounds_1x": source_metadata["alpha_bounds_1x"],
                "visible_bounds_1x": source_metadata["visible_bounds_1x"],
                "hit_polygon_1x": source_metadata["hit_polygon_1x"],
                "presentation": {
                    "height_mode": "floor-surface" if is_floor else ("structural-front-cutaway-policy" if is_wall else "full-height"),
                    "front_cutaway_eligible": is_wall,
                    "front_visible_height_bu": 0.46 if is_wall else None,
                    "segment_order": ["far-wall", "interior-object", "front-cutaway-wall"],
                    "segmented_renderer_implemented": False,
                },
                "shadow": {"enabled": False, "baked_into_body": False, "movable_object_s2_scope": "separate"},
                "source_metadata_sha256": sha256(source_metadata_path),
            }

        manifest = {
            "schema_id": SCHEMA_ID,
            "document_type": "facility-runtime-manifest",
            "status": "accepted-package-bytes-runtime-registration-pending",
            "stable_asset_id": config["stable_asset_id"],
            "package_revision": REVISION,
            "content_id": None,
            "runtime_registered": False,
            "catalog_registered": False,
            "door_gameplay_state": "fixed-visual-no-open-close-interaction-or-gameplay-state" if local_id == "D1" else "not-applicable",
            "orientations": manifest_orientations,
        }
        excluded = ["gameplay-content-ID", "runtime-registration", "catalog-registration", "T-junction", "cross-junction"]
        if local_id == "D1": excluded.extend(["door-open-close-state", "door-interaction", "door-swing-variant", "door-handed-variant"])
        metadata = {
            "schema_id": SCHEMA_ID,
            "document_type": "facility-runtime-metadata",
            "status": "accepted-package-metadata-runtime-registration-pending",
            "stable_asset_id": config["stable_asset_id"],
            "package_revision": REVISION,
            "content_id": None,
            "module_kind": config["kind"],
            "occupancy": {
                "footprint": [1, 1],
                "boundary_length_bu": None if local_id == "B" else 1.0,
                "wall_height_bu": None if local_id == "B" else 1.62,
                "wall_thickness_bu": None if local_id == "B" else 0.18,
                "v1_c0_axis_mapping_copied": False,
            },
            "material_authority": {
                "asset_id": "reference/common-lookdev-anchor",
                "authority_sha256": MATERIAL_AUTHORITY_SHA,
                "canonical_data_sha256": MATERIAL_DATA_SHA,
                "allowlist_consumer": "C4-P1-F1-D1-N1-E1-CAP1-r01",
            },
            "material_roles": config["materials"],
            "orientation_contract": "o000-o090-o180-o270-rigid-rotation-or-explicit-raster-alias-no-mirror",
            "orientations": metadata_orientations,
            "excluded_scope": excluded,
        }
        stem = f"facility-starter-office-{config['slug']}_{REVISION}"
        manifest_path = module_root / f"{stem}.manifest.json"
        metadata_path = module_root / f"{stem}.metadata.json"
        write_json(manifest_path, manifest)
        write_json(metadata_path, metadata)
        index_entries.append({
            "stable_asset_id": config["stable_asset_id"],
            "manifest_url": public_url(manifest_path),
            "metadata_url": public_url(metadata_path),
            "manifest_sha256": sha256(manifest_path),
            "metadata_sha256": sha256(metadata_path),
        })

    index = {
        "schema_id": SCHEMA_ID,
        "document_type": "facility-public-package-index",
        "status": "accepted-package-index-runtime-registration-pending",
        "package_revision": REVISION,
        "public_root": "/assets/runtime/facility/starter-office",
        "render_order": ["far-wall", "interior-object", "front-cutaway-wall"],
        "stable_instance_id_policy": "topology-derived-persisted-within-layout-namespace",
        "gameplay_content_ids_created": False,
        "modules": index_entries,
        "cutaway_policy": {
            "ordinary_front_wall_height_bu": 0.46,
            "full_height_modules": ["door-d1", "window-n1", "inner-corner-k2", "external-corner-e1", "end-cap-cap1"],
            "evidence_asset_publication": False,
        },
    }
    index_path = PUBLIC_ROOT / f"{REVISION}.index.json"
    write_json(index_path, index)

    locked_files = []
    for path in sorted((item for item in (PRODUCTION / "public").rglob("*") if item.is_file()), key=lambda p: public_url(p)):
        locked_files.append({"public_url": public_url(path), "sha256": sha256(path), "bytes": path.stat().st_size})
    acceptance = {
        "schema_id": SCHEMA_ID,
        "document_type": "detached-facility-package-acceptance",
        "status": "accepted-package-artifacts-runtime-registration-pending",
        "acceptance_scope": "public-relative-package-bytes-metadata-and-contract",
        "supersedes": [sha256(SCOPED_APPROVAL), sha256(PREACCEPTANCE)],
        "material_authority": MATERIAL_AUTHORITY_SHA,
        "package_index": sha256(index_path),
        "locked_files": locked_files,
        "runtime_registered": False,
        "catalog_registered": False,
        "renderer_implemented": False,
        "gameplay_content_ids_created": False,
        "remaining_unapproved": [
            "src-runtime-registration", "catalog-registration", "segmented-renderer-implementation",
            "door-open-close-interaction-gameplay-state", "door-swing-or-handed-variants", "T-or-cross-junctions",
        ],
    }
    write_json(ACCEPTANCE_PATH, acceptance)
    examples = HERE / "schema" / "production-examples"
    negatives = HERE / "schema" / "production-negative-fixtures"
    examples.mkdir(parents=True, exist_ok=True)
    negatives.mkdir(parents=True, exist_ok=True)
    for directory in (examples, negatives):
        for stale in directory.glob("*.json"):
            stale.unlink()
    first_manifest_path = PRODUCTION / "public" / index_entries[0]["manifest_url"].removeprefix("/")
    first_metadata_path = PRODUCTION / "public" / index_entries[0]["metadata_url"].removeprefix("/")
    first_manifest = json.loads(first_manifest_path.read_text(encoding="utf-8"))
    first_metadata = json.loads(first_metadata_path.read_text(encoding="utf-8"))
    write_json(examples / "valid-index.json", index)
    write_json(examples / "valid-manifest.json", first_manifest)
    write_json(examples / "valid-metadata.json", first_metadata)
    write_json(examples / "valid-acceptance.json", acceptance)
    bad_key = copy.deepcopy(first_manifest)
    bad_key["orientations"][0]["representations"][0]["texture_key"] = "invalid-key"
    bad_pair = copy.deepcopy(first_manifest)
    bad_pair["orientations"][0]["representations"][1] = copy.deepcopy(bad_pair["orientations"][0]["representations"][0])
    bad_shadow = copy.deepcopy(first_metadata)
    bad_shadow["orientations"]["o000"]["shadow"]["enabled"] = True
    baked_shadow = copy.deepcopy(first_metadata)
    baked_shadow["orientations"]["o000"]["shadow"]["baked_into_body"] = True
    bad_content = copy.deepcopy(first_metadata)
    bad_content["content_id"] = "invented-gameplay-id"
    bad_runtime = copy.deepcopy(first_manifest)
    bad_runtime["runtime_registered"] = True
    bad_acceptance = copy.deepcopy(acceptance)
    bad_acceptance["renderer_implemented"] = True
    negative_values = {
        "unknown-index-property.json": dict(index, unexpected=True),
        "bad-stable-asset-id.json": dict(first_manifest, stable_asset_id="facility/starter-office/invented"),
        "bad-texture-key.json": bad_key,
        "bad-resolution-pair.json": bad_pair,
        "baked-shadow.json": baked_shadow,
        "enabled-fixed-shadow.json": bad_shadow,
        "invented-content-id.json": bad_content,
        "runtime-registered.json": bad_runtime,
        "renderer-implemented.json": bad_acceptance,
        "production-index-wrong-order.json": dict(index, render_order=["front-cutaway-wall", "interior-object", "far-wall"]),
    }
    for name, value in negative_values.items():
        write_json(negatives / name, value)
    print(json.dumps({"status": "built", "modules": 7, "semantic_orientations": 28, "public_png": len(list((PRODUCTION / "public").rglob("*.png"))), "locked_files": len(locked_files)}))


if __name__ == "__main__":
    build()
