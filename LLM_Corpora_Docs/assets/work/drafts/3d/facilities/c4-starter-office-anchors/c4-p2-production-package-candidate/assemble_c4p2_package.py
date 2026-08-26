"""Assemble strict C4-P2 candidate metadata from locked pixels and projection renders."""

from __future__ import annotations

import hashlib
import json
import struct
import zlib
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS = HERE / "package-candidate" / "assets"
METADATA = HERE / "package-candidate" / "metadata"
EXAMPLES = HERE / "schema" / "examples"
NEGATIVE = HERE / "schema" / "negative-fixtures"
REVISION = "facility-package_c4p2-r01"
SCHEMA_ID = "urn:llm-corpora:facility-package-candidate-extension:0.1.0"
CONTRACT_HASH = "56B37E6423FB1882CE2EA26B5D3743CAECD2A2A01FE309D85F5224449546BDE6"
CONTRACT_SCHEMA_HASH = "CFC12FB413FB6DB9E39A01FA9459FF58E3DB640DF7D5E6C0EEE26CE346F75738"
R2_APPROVAL_HASH = "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93"
R2_DATA_HASH = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def read_rgba8(path: Path) -> tuple[int, int, bytes]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Not PNG: {path}")
    offset, idat = 8, bytearray()
    width = height = bit_depth = color_type = None
    while offset < len(data):
        length = struct.unpack(">I", data[offset:offset + 4])[0]
        kind = data[offset + 4:offset + 8]
        payload = data[offset + 8:offset + 8 + length]
        offset += 12 + length
        if kind == b"IHDR":
            width, height, bit_depth, color_type = struct.unpack(">IIBB", payload[:10])
        elif kind == b"IDAT":
            idat.extend(payload)
        elif kind == b"IEND":
            break
    if bit_depth != 8 or color_type != 6:
        raise ValueError(f"Expected RGBA8 PNG, got depth={bit_depth} type={color_type}: {path}")
    raw = zlib.decompress(bytes(idat))
    stride, bpp = width * 4, 4
    rows, previous, cursor = [], bytearray(stride), 0
    for _ in range(height):
        filter_type = raw[cursor]
        cursor += 1
        scan = bytearray(raw[cursor:cursor + stride])
        cursor += stride
        for x in range(stride):
            left = scan[x - bpp] if x >= bpp else 0
            up = previous[x]
            up_left = previous[x - bpp] if x >= bpp else 0
            if filter_type == 1:
                scan[x] = (scan[x] + left) & 255
            elif filter_type == 2:
                scan[x] = (scan[x] + up) & 255
            elif filter_type == 3:
                scan[x] = (scan[x] + ((left + up) // 2)) & 255
            elif filter_type == 4:
                p = left + up - up_left
                pa, pb, pc = abs(p - left), abs(p - up), abs(p - up_left)
                predictor = left if pa <= pb and pa <= pc else (up if pb <= pc else up_left)
                scan[x] = (scan[x] + predictor) & 255
            elif filter_type != 0:
                raise ValueError(f"Unsupported PNG filter {filter_type}")
        rows.append(scan)
        previous = scan
    return width, height, b"".join(rows)


def pixel_geometry(path: Path) -> dict:
    width, height, rgba = read_rgba8(path)
    visible, opaque = [], []
    for y in range(height):
        for x in range(width):
            alpha = rgba[(y * width + x) * 4 + 3]
            if alpha > 0:
                visible.append((x, y))
            if alpha >= 128:
                opaque.append((x, y))
    if not visible or not opaque:
        raise ValueError(f"No visible/opaque pixels: {path}")

    def bounds(points: list[tuple[int, int]]) -> dict:
        xs, ys = [p[0] for p in points], [p[1] for p in points]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        return {"x": x0, "y": y0, "width": x1 - x0 + 1, "height": y1 - y0 + 1}

    # A deterministic conservative hit polygon derived from the opaque extent.
    b = bounds(opaque)
    hit = [[b["x"], b["y"]], [b["x"] + b["width"], b["y"]], [b["x"] + b["width"], b["y"] + b["height"]], [b["x"], b["y"] + b["height"]]]
    return {"pixels": [width, height], "opaque_bounds": b, "visible_bounds": bounds(visible), "hit_polygon": hit}


def source_depth_data() -> dict:
    root = HERE.parent
    floor = json.loads((root / "c4-a-floor" / "facility-floor_c4a-r01.metadata.json").read_text(encoding="utf-8"))["candidates"]["B"]
    wall = json.loads((root / "c4-b-straight-wall" / "facility-wall_c4b-r01.metadata.json").read_text(encoding="utf-8"))["candidates"]["W1"]["orientations"]
    corner = json.loads((root / "c4-c-inner-corner" / "facility-corner_c4c-r01.metadata.json").read_text(encoding="utf-8"))["candidates"]["K2"]["orientations"]
    result = {
        ("B", "o000"): (floor["pixel_authoritative_origin_1x"], floor["pixel_depth_anchor"]["pixels_1x"]),
    }
    for orientation in ("O000", "O090"):
        item = wall[orientation]
        result[("W1", orientation.lower())] = (item["pixel_authoritative_origin_1x"], item["pixel_depth_anchor"]["pixels_1x"])
    for orientation in ("O000", "O090", "O180", "O270"):
        item = corner[orientation]
        result[("K2", orientation.lower())] = (item["pixel_authoritative_origin_1x"], item["single_pixel_depth_anchor"]["pixels_1x"])
    return result


def representations(module_id: str, orientation: str, raster_orientation: str | None = None) -> tuple[list[dict], dict]:
    reps, geometry = [], None
    raster_orientation = raster_orientation or orientation
    for resolution, scale in (("1x", 1), ("2x", 2)):
        file_name = f"{REVISION}_{module_id.lower()}_{raster_orientation}_{resolution}.png"
        path = ASSETS / file_name
        current = pixel_geometry(path)
        reps.append({"resolution": resolution, "pixel_scale": scale, "file": file_name, "sha256": sha256(path), "pixels": current["pixels"]})
        if scale == 1:
            geometry = current
    return reps, geometry


def occupancy(module_id: str) -> dict:
    if module_id == "B":
        return {"kind": "floor-1x1", "boundary_length_bu": None, "wall_height_bu": None, "wall_thickness_bu": None, "v1_axis_mapping_copied": False}
    if module_id in {"K2", "E1"}:
        kind = "corner-1x1"
    elif module_id == "F1":
        kind = "segmented-cutaway-3x3-evidence"
    else:
        kind = "boundary-edge-1x1"
    return {"kind": kind, "boundary_length_bu": 1.0 if module_id != "F1" else None, "wall_height_bu": 1.62, "wall_thickness_bu": 0.18, "v1_axis_mapping_copied": False}


def occlusion(module_id: str, orientation: str) -> dict:
    if module_id == "F1":
        order = {
            "o000": ["far", "interior"],
            "o090": ["far", "interior", "front", "joint-post"],
            "o180": ["interior", "front", "joint-post"],
            "o270": ["far", "interior", "front", "joint-post"],
        }[orientation]
        return {"mode": "segmented-required", "order": order, "front_visible_height_bu": 0.46, "renderer_implemented": False, "part_texture_binding_status": "scoped-contract-selected-assets-not-emitted", "unresolved_roles": ["part-texture-assets-not-emitted", "runtime-interleave-unimplemented"]}
    if module_id == "K2":
        return {"mode": "segmented-required", "order": ["far", "front", "joint-post"], "front_visible_height_bu": None, "renderer_implemented": False, "part_texture_binding_status": "scoped-contract-selected-assets-not-emitted", "unresolved_roles": ["part-texture-assets-not-emitted", "runtime-interleave-unimplemented"]}
    unresolved = []
    if module_id == "D1": unresolved = ["door-swing-and-handed-variants-out-of-scope"]
    return {"mode": "single-body", "order": [], "front_visible_height_bu": None, "renderer_implemented": False, "part_texture_binding_status": "not-applicable", "unresolved_roles": unresolved}


def assemble() -> None:
    METADATA.mkdir(parents=True, exist_ok=True)
    EXAMPLES.mkdir(parents=True, exist_ok=True)
    NEGATIVE.mkdir(parents=True, exist_ok=True)
    for directory in (METADATA, EXAMPLES, NEGATIVE):
        for stale in directory.glob("*.json"):
            stale.unlink()
    source_lock = json.loads((HERE / f"{REVISION}.source-pixel-lock.json").read_text(encoding="utf-8"))
    geometry_lock = json.loads((HERE / f"{REVISION}.geometry-lock.json").read_text(encoding="utf-8"))
    depth_data = source_depth_data()
    module_orientations = {
        "B": ["o000", "o090", "o180", "o270"], "W1": ["o000", "o090", "o180", "o270"], "K2": ["o000", "o090", "o180", "o270"],
        "F1": ["o000", "o090", "o180", "o270"], "D1": ["o000", "o090", "o180", "o270"],
        "N1": ["o000", "o090", "o180", "o270"], "E1": ["o000", "o090", "o180", "o270"], "CAP1": ["o000", "o090", "o180", "o270"],
    }
    raster_aliases = {
        ("B", "o090"): "o000", ("B", "o180"): "o000", ("B", "o270"): "o000",
        ("W1", "o180"): "o000", ("W1", "o270"): "o090",
    }
    metadata_files = {}
    for module_id, orientations in module_orientations.items():
        metadata_files[module_id] = []
        for orientation in orientations:
            raster_orientation = raster_aliases.get((module_id, orientation), orientation)
            reps, pixel = representations(module_id, orientation, raster_orientation)
            source_backed = module_id in {"B", "W1", "K2"}
            if source_backed:
                lock = source_lock["modules"][module_id][raster_orientation]
                source = lock["source_1x"]
                source_hash = lock["source_1x_sha256"]
                origin, depth_anchor = depth_data[(module_id, raster_orientation)]
                status, depth_status = "scoped-decision-approved-source-locked", "approved-source"
            else:
                source = geometry_lock["source_blend"]
                source_hash = geometry_lock["source_blend_sha256"]
                origin = [128, 160] if module_id == "F1" else [64, 124]
                depth_anchor = origin
                status = "scoped-decision-approved-segment-policy-runtime-blocked" if module_id == "F1" else "scoped-decision-approved-packaging-projection"
                depth_status = "segment-binding-pending" if module_id == "F1" else "candidate-projection-unapproved"
            shadow_status = "confirmed-floor-disabled" if module_id == "B" else "scoped-decision-approved-architectural-disabled"
            metadata = {
                "schema_id": SCHEMA_ID,
                "document_type": "facility-orientation-metadata-candidate",
                "status": status,
                "module_id": module_id,
                "orientation": orientation,
                "authority_class": "immutable-approved-source-pixels" if source_backed else "p1-approved-geometry-packaging-projection",
                "raster_alias_of": f"{module_id}/{raster_orientation}" if raster_orientation != orientation else None,
                "facility_occupancy": occupancy(module_id),
                "representations": reps,
                "origin_1x": origin,
                "world_depth": {"basis": "shared-world-depth", "anchor_1x": depth_anchor, "sort_participation": module_id != "B", "authority_status": depth_status},
                "alpha_bounds_1x": pixel["opaque_bounds"],
                "visible_bounds_1x": pixel["visible_bounds"],
                "hit_polygon_1x": pixel["hit_polygon"],
                "occlusion": occlusion(module_id, orientation),
                "shadow": {"enabled": False, "baked_into_body": False, "authority_status": shadow_status, "parameters": None},
                "source_lock": {"source": source, "source_sha256": source_hash, "geometry_modified": False, "material_modified": False, "rigid_rotation_only": not source_backed},
            }
            name = f"{REVISION}_{module_id.lower()}_{orientation}.metadata.json"
            (METADATA / name).write_text(json.dumps(metadata, indent=2), encoding="utf-8")
            metadata_files[module_id].append(name)

    package = {
        "schema_id": SCHEMA_ID,
        "document_type": "facility-package-index-candidate",
        "status": "scoped-decisions-approved-production-blocked",
        "authority_status": "non-authoritative-extension-proposal",
        "contract_reference": {"version": "1.0.0", "sha256": CONTRACT_HASH, "schema_sha256": CONTRACT_SCHEMA_HASH, "facility_extension_required": True, "v1_axis_mapping_copied": False},
        "public_identity": {"stable_asset_id": None, "content_id": None, "package_revision": None, "stable_instance_id_policy": "topology-derived-persisted-within-layout-namespace-exact-grammar-pending", "key_template": "llm.asset::<stable-asset-id>::<package-revision>::<orientation>::<resolution>", "url_template": "/assets/runtime/<stable-asset-id>/<package-revision>/<file-name>", "resolved": False},
        "tile_contract": {"tile_pixels_1x": [64, 32], "projection": "orthographic-isometric-2to1", "wall_height_bu": 1.62, "wall_thickness_bu": 0.18, "k2_post_bu": 0.22},
        "material_authority": {"look": "common-R2-scoped", "approval_sha256": R2_APPROVAL_HASH, "data_sha256": R2_DATA_HASH, "final_common_material_authority": "pending"},
        "selected_contract": {
            "front_cutaway": "structural-front-wall-only-0.46-BU-functional-and-connection-modules-full-height",
            "functional_orientation": "same-approved-shape-rigid-four-no-mirror-door-swing-and-handed-variants-unapproved",
            "segmented_order": ["far-wall", "interior-furniture-and-characters", "front-low-wall"],
            "architectural_shadow": "disabled-no-baked-shadow-movable-S2-separate-scope",
            "package_modularity": "independent-modules-explicit-symmetric-raster-alias",
            "approval_date": "2026-08-15",
        },
        "modules": [],
        "junction_scope": {"t_junction": "not-required-for-current-minimum", "cross_junction": "not-required-for-current-minimum", "proof": "A single rectangular complete-office boundary is a degree-2 closed cycle. B fills cells; W1/D1/N1 substitute boundary edges; K2/E1 turn corners; CAP1 terminates an optional open run. No degree-3 or degree-4 branch exists."},
        "promotion_allowed": False,
    }
    policies = {
        "B": ("floor", "one approved bitmap with explicit O090/O180/O270 raster aliases", ["o000", "o090", "o180", "o270"], []),
        "W1": ("straight-wall", "O000/O090 canonical rasters with explicit O180→O000 and O270→O090 aliases", ["o000", "o090", "o180", "o270"], []),
        "K2": ("inner-corner", "four approved unique orientations", ["o000", "o090", "o180", "o270"], []),
        "F1": ("cutaway-policy", "four semantic entries; structural front wall only at 0.46 BU; runtime part emission/interleave blocked", ["o000", "o090", "o180", "o270"], []),
        "D1": ("door", "approved rigid-four, no mirror; door swing/handed variants out of scope", ["o000", "o090", "o180", "o270"], []),
        "N1": ("window", "approved rigid-four, no mirror, full-height under cutaway policy", ["o000", "o090", "o180", "o270"], []),
        "E1": ("external-corner", "approved rigid-four, no mirror, full-height under cutaway policy", ["o000", "o090", "o180", "o270"], []),
        "CAP1": ("wall-end-cap", "approved rigid-four, no mirror, full-height under cutaway policy", ["o000", "o090", "o180", "o270"], []),
    }
    for module_id in ("B", "W1", "K2", "F1", "D1", "N1", "E1", "CAP1"):
        kind, policy, available, blocked = policies[module_id]
        package["modules"].append({"candidate_local_id": module_id, "kind": kind, "orientation_policy": policy, "available_orientations": available, "blocked_orientations": blocked, "metadata_files": metadata_files[module_id]})
    package_path = HERE / "package-candidate" / f"{REVISION}.package-index.json"
    package_path.parent.mkdir(parents=True, exist_ok=True)
    package_path.write_text(json.dumps(package, indent=2), encoding="utf-8")

    preacceptance = {
        "schema_id": SCHEMA_ID, "document_type": "facility-package-preacceptance-draft", "status": "SCOPED_DECISIONS_APPROVED_PRODUCTION_BLOCKED", "detached": True, "scoped_decision_approved": True, "production_accepted": False,
        "blockers": ["concrete stable asset/content IDs and package revision unresolved", "stableInstanceId exact grammar pending", "segmented part texture assets not emitted", "runtime segmented renderer unimplemented and unapproved", "final common material authority pending"],
        "prohibited_effects": ["runtime registration", "catalog registration", "public URL publication", "Phaser renderer implementation", "segmented renderer enablement", "production acceptance", "full office production"],
    }
    pre_path = HERE / "package-candidate" / f"{REVISION}.detached-preacceptance-draft.json"
    pre_path.write_text(json.dumps(preacceptance, indent=2), encoding="utf-8")
    (EXAMPLES / "valid-package-index.json").write_text(json.dumps(package, indent=2), encoding="utf-8")
    sample = json.loads((METADATA / metadata_files["B"][0]).read_text(encoding="utf-8"))
    (EXAMPLES / "valid-orientation-metadata.json").write_text(json.dumps(sample, indent=2), encoding="utf-8")
    (EXAMPLES / "valid-preacceptance-blocked.json").write_text(json.dumps(preacceptance, indent=2), encoding="utf-8")

    negatives = {
        "unknown-property.json": dict(package, unexpected=True),
        "resolved-public-identity.json": dict(package, public_identity=dict(package["public_identity"], resolved=True)),
        "promotion-enabled.json": dict(package, promotion_allowed=True),
        "fake-stable-id.json": dict(package, public_identity=dict(package["public_identity"], stable_asset_id="facility/wall/w1")),
        "production-accepted-preacceptance.json": dict(preacceptance, production_accepted=True),
        "renderer-enabled.json": dict(sample, occlusion=dict(sample["occlusion"], renderer_implemented=True)),
        "bad-resolution-pair.json": dict(sample, representations=[sample["representations"][0], sample["representations"][0]]),
        "bad-pixel-scale.json": dict(sample, representations=[sample["representations"][0], dict(sample["representations"][1], pixel_scale=1)]),
        "shadow-without-s2.json": dict(sample, shadow=dict(sample["shadow"], enabled=True, parameters=None)),
        "copied-v1-axis-mapping.json": dict(sample, facility_occupancy=dict(sample["facility_occupancy"], v1_axis_mapping_copied=True)),
    }
    for name, value in negatives.items():
        (NEGATIVE / name).write_text(json.dumps(value, indent=2), encoding="utf-8")
    print(json.dumps({"status": "assembled", "metadata": sum(len(v) for v in metadata_files.values()), "negative_fixtures": len(negatives)}))


if __name__ == "__main__":
    assemble()
