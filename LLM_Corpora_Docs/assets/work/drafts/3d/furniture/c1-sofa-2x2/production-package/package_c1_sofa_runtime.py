"""Create the C1 R2 A production package without touching catalog or runtime trees."""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

import c1_sofa_runtime_spec as spec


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
    """Use the same Blender pixel loader and writer as the approved R2 render."""

    if destination.exists():
        destination.unlink()
    result = subprocess.run(
        [str(spec.BLENDER_EXECUTABLE), "--background", "--factory-startup", "--python", str(spec.DOWNSAMPLE_SCRIPT), "--", str(source), str(destination), str(factor)],
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not destination.is_file():
        raise RuntimeError(f"Blender downsample failed: {result.stderr}\n{result.stdout}")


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
        "runtime_footprint_polygon_1x": geometry["footprint"],
        "ground_contact": {
            "plane_z_bu": 0,
            "footprint_center_pixels_1x": geometry["origin"],
            "physical_support_count": 2,
            "all_supports_inside_footprint": True,
        },
        "alpha_geometry": alpha_geometry(png_1x),
        "depth_anchor": {
            "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
            "object": "Plinth_Front",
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
        "source_metadata": {"path": str(spec.SOURCE_METADATA), "sha256": sha256(spec.SOURCE_METADATA)},
    }


def checkerboard(width: int, height: int, cell: int = 16) -> Image.Image:
    image = Image.new("RGBA", (width, height), (238, 241, 245, 255))
    draw = ImageDraw.Draw(image)
    for y in range(0, height, cell):
        for x in range(0, width, cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, min(x + cell - 1, width - 1), min(y + cell - 1, height - 1)), fill=(218, 223, 229, 255))
    return image


def make_review_sheet(one_paths: dict[str, Path], two_paths: dict[str, Path]) -> Path:
    spec.REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    output = spec.REVIEW_DIR / f"sofa_{spec.PACKAGE_REVISION}_package-1x-2x-pixel-lock.png"
    sheet = Image.new("RGBA", (1120, 620), (25, 32, 43, 255))
    draw = ImageDraw.Draw(sheet)
    draw.text((32, 22), "C1 SOFA R2 A / c1-r02p01 / APPROVED PIXEL LOCK", fill=(240, 244, 248, 255))
    draw.text((32, 45), "1x is byte-copied from the scoped visual approval; 2x is deterministic premultiplied-alpha downsample.", fill=(172, 189, 207, 255))
    for column, orientation in enumerate(spec.ORIENTATIONS):
        x = 32 + column * 536
        draw.text((x, 82), f"{orientation}  actual 1x", fill=(255, 208, 112, 255))
        one_bg = checkerboard(*spec.CANVAS_1X)
        one_bg.alpha_composite(Image.open(one_paths[orientation]).convert("RGBA"))
        sheet.alpha_composite(one_bg, (x, 108))
        two_display = Image.open(two_paths[orientation]).convert("RGBA").resize(tuple(spec.CANVAS_1X), Image.Resampling.NEAREST)
        two_bg = checkerboard(*spec.CANVAS_1X)
        two_bg.alpha_composite(two_display)
        sheet.alpha_composite(two_bg, (x + 264, 108))
        draw.text((x + 264, 82), "2x shown at 0.5 display scale", fill=(179, 223, 255, 255))
        geometry = spec.ORIENTATION_GEOMETRY[orientation]
        y0 = 336
        lines = [
            f"origin {geometry['origin']}",
            f"depth  {geometry['depth']}",
            "footprint 2x2 / alpha-hit >=128 / S2 8-ring separate",
            f"1x sha256 {sha256(one_paths[orientation])[:24]}...",
            f"2x sha256 {sha256(two_paths[orientation])[:24]}...",
        ]
        for index, line in enumerate(lines):
            draw.text((x, y0 + index * 22), line, fill=(210, 220, 231, 255))
    sheet.save(output, compress_level=9)
    return output


def main() -> None:
    spec.PACKAGE_DIR.mkdir(parents=True, exist_ok=True)
    representations_by_orientation: dict[str, list[dict[str, Any]]] = {}
    generated_files: list[Path] = []
    source_locks: list[dict[str, Any]] = []
    one_paths: dict[str, Path] = {}
    two_paths: dict[str, Path] = {}

    if sha256(spec.VISUAL_APPROVAL) != spec.VISUAL_APPROVAL_SHA256:
        raise RuntimeError("scoped visual approval changed; stop at visual gate")

    for orientation in spec.ORIENTATIONS:
        master_source = spec.SOURCE_IMAGES[orientation]["master-4x"]
        one_source = spec.SOURCE_IMAGES[orientation]["1x"]
        if sha256(master_source) != spec.APPROVED_HASHES[orientation]["master-4x"]:
            raise RuntimeError(f"approved master changed: {orientation}")
        if sha256(one_source) != spec.APPROVED_HASHES[orientation]["1x"]:
            raise RuntimeError(f"approved 1x changed: {orientation}; stop at visual gate")

        master = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_master-4x.png"
        one = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_1x.png"
        two = spec.PACKAGE_DIR / f"{spec.stem(orientation)}_2x.png"
        shutil.copyfile(master_source, master)
        shutil.copyfile(one_source, one)
        premultiplied_box(master, two, 2)
        if one.read_bytes() != one_source.read_bytes():
            raise RuntimeError(f"approved 1x copy mismatch: {orientation}; stop at visual gate")
        one_paths[orientation] = one
        two_paths[orientation] = two
        generated_files.extend((master, one, two))
        source_locks.extend([
            {"orientation": orientation, "role": "approved-master-4x", "path": str(master_source), "sha256": sha256(master_source)},
            {"orientation": orientation, "role": "approved-actual-1x", "path": str(one_source), "sha256": sha256(one_source)},
        ])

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

    content_text = spec.GAME_CONTENT_SOURCE.read_text(encoding="utf-8")
    identity_audit = {
        "source": str(spec.GAME_CONTENT_SOURCE),
        "sha256": sha256(spec.GAME_CONTENT_SOURCE),
        "matched_definition": {
            "id": spec.CONTENT_ITEM_ID,
            "kind": spec.CONTENT_KIND,
            "visualKey": "sofa",
            "purchaseCostContentId": spec.STABLE_ASSET_ID,
            "footprint": {"width": 2, "height": 2},
        },
        "match_evidence_found": all(token in content_text for token in ("id: 'sofa'", "kind: 'furniture'", "visualKey: 'sofa'", "purchaseCostContentId: 'furniture/sofa'", "footprint: { width: 2, height: 2 }")),
        "asset_catalog": str(spec.ASSET_CATALOG),
        "asset_catalog_sha256": sha256(spec.ASSET_CATALOG),
        "resolution": "preserve-existing-runtime-content-id-without-writing-catalog",
        "superseded_unapproved_visual_stage_proposal": "furniture/sofa-2x2-c1",
    }
    index = {
        "schema_version": 1,
        "record_type": "c1-sofa-production-package-index",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "content_kind": spec.CONTENT_KIND,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": spec.CANDIDATE_KEY,
        "selected_visual": "C1-R2-A-continuous-seat-and-back",
        "logical_footprint": {orientation: spec.LOGICAL_FOOTPRINT for orientation in spec.ORIENTATIONS},
        "a3_resolution": {"default": "1x", "explicit_2x_pixel_scale": 2, "explicit_2x_display_scale": 0.5, "master_runtime_allowed": False},
        "identity_audit": identity_audit,
        "lookdev_dependency": {
            "revision": spec.LOOKDEV_REVISION,
            "approval_path": str(spec.R2_APPROVAL),
            "approval_sha256": sha256(spec.R2_APPROVAL),
            "data_path": str(spec.R2_DATA),
            "data_sha256": sha256(spec.R2_DATA),
            "scope": "scoped-common-candidate-only-not-final-global-production-material-authority",
            "global_production_authority": False,
        },
        "deployment": {"public_urls_declared": True, "runtime_files_copied": False, "runtime_registered": False, "catalog_modified": False},
        "excluded_scope": ["seat-count", "character-seating-or-interaction", "runtime-Phaser-registration", "mass-production"],
    }
    index_path = spec.PACKAGE_DIR / "authoring-index.json"
    write_json(index_path, index)
    generated_files.append(index_path)

    review_sheet = make_review_sheet(one_paths, two_paths)
    generated_files.append(review_sheet)
    provenance_inputs = [
        spec.SOURCE_BLEND, spec.SOURCE_METADATA, spec.SOURCE_SCENE_MANIFEST, spec.SOURCE_VALIDATION,
        spec.SOURCE_SCENE_INSPECTION, spec.SOURCE_DETERMINISM, spec.SOURCE_PROVENANCE,
        spec.VISUAL_APPROVAL, spec.VISUAL_GATE_SHEET, spec.OVERLAY_SHEET,
        spec.CONTRACT, spec.SCHEMA, spec.R2_APPROVAL, spec.R2_DATA,
        spec.GAME_CONTENT_SOURCE, spec.ASSET_CATALOG,
    ]
    reproduction_sources = [spec.HERE / "c1_sofa_runtime_spec.py", spec.HERE / "test_c1_sofa_runtime_spec.py", spec.DOWNSAMPLE_SCRIPT, Path(__file__).resolve()]
    provenance = {
        "schema_version": 1,
        "record_type": "c1-sofa-deterministic-provenance",
        "stable_asset_id": spec.STABLE_ASSET_ID,
        "package_revision": spec.PACKAGE_REVISION,
        "inputs": [{"path": str(path), "sha256": sha256(path)} for path in provenance_inputs],
        "approved_pixel_sources": source_locks,
        "reproduction_sources": [{"path": str(path), "sha256": sha256(path)} for path in reproduction_sources],
        "package_files_before_provenance": [{"path": str(path), "sha256": sha256(path)} for path in sorted(generated_files, key=lambda value: str(value).lower())],
        "downsample_2x": "Blender-5.1-float-premultiplied-alpha-2x2-box-linear-to-srgb-zero-rgb-at-zero-alpha",
        "approved_1x_policy": "byte-copy-approved-C1-R2-A-actual-1x; any mismatch stops at visual gate",
        "runtime_deployed": False,
    }
    provenance_path = spec.PACKAGE_DIR / "provenance.json"
    write_json(provenance_path, provenance)
    print(json.dumps({"package": str(spec.PACKAGE_DIR), "files": len(generated_files) + 1, "review": str(review_sheet)}, indent=2))


if __name__ == "__main__":
    main()
