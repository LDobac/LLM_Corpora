"""Package approved C3 B pixels into strict A3 1x/2x authoring artifacts."""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any, Iterable

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont

from c3_compact_rack_package_spec import (
    AUTHORITY,
    BLENDER,
    CONTRACT,
    HERE,
    IDENTITY,
    OUTPUTS,
    R2_DEPENDENCY,
    RUNTIME_DIR,
    SOURCE_RENDERS,
    public_url,
    texture_key,
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.uint8)


def convex_hull(points: Iterable[tuple[float, float]]) -> list[list[float]]:
    unique = sorted(set(points))
    if len(unique) <= 1:
        return [[x, y] for x, y in unique]

    def cross(origin: tuple[float, float], first: tuple[float, float], second: tuple[float, float]) -> float:
        return (first[0] - origin[0]) * (second[1] - origin[1]) - (first[1] - origin[1]) * (second[0] - origin[0])

    lower: list[tuple[float, float]] = []
    for point in unique:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    upper: list[tuple[float, float]] = []
    for point in reversed(unique):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    return [[x, y] for x, y in lower[:-1] + upper[:-1]]


def alpha_geometry(pixels: np.ndarray) -> dict[str, Any]:
    alpha = pixels[:, :, 3]
    visible_y, visible_x = np.nonzero(alpha >= CONTRACT["alpha_visible_threshold"])
    opaque_y, opaque_x = np.nonzero(alpha >= CONTRACT["alpha_opaque_threshold"])
    if not len(visible_x) or not len(opaque_x):
        raise ValueError("Approved render has no visible opaque body")

    def bounds(xs: np.ndarray, ys: np.ndarray) -> dict[str, int]:
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        return {"x": x0, "y": y0, "width": x1 - x0 + 1, "height": y1 - y0 + 1}

    return {
        "visible_bounds_1x": bounds(visible_x, visible_y),
        "opaque_bounds_1x": bounds(opaque_x, opaque_y),
        "hit_polygon_pixels_1x": convex_hull((float(x) + 0.5, float(y) + 0.5) for x, y in zip(opaque_x, opaque_y)),
        "visible_threshold": CONTRACT["alpha_visible_threshold"],
        "opaque_threshold": CONTRACT["alpha_opaque_threshold"],
        "transparent_rgb": [0, 0, 0],
    }


def json_write(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def build_metadata(source_manifest: dict[str, Any]) -> dict[str, dict[str, Any]]:
    records: dict[str, dict[str, Any]] = {}
    for orientation in CONTRACT["orientations"]:
        source = source_manifest["candidates"]["B"]["orientations"][orientation]
        pixels = load_rgba(OUTPUTS[f"png_1x_{orientation}"])
        geometry = alpha_geometry(pixels)
        depth_index = int(source["depth_anchor"]["support_index"])
        metadata = {
            "schema_version": "1.0.0",
            "record_type": "runtime-orientation-metadata",
            "stable_asset_id": IDENTITY["stable_asset_id"],
            "package_revision": IDENTITY["package_revision"],
            "candidate_key": IDENTITY["candidate_key"],
            "orientation": orientation,
            "logical_footprint": CONTRACT["logical_footprint"],
            "canvas_pixels_1x": CONTRACT["canvas_1x"],
            "pixel_authoritative_origin_1x": source["origin_pixels_1x"],
            "runtime_footprint_polygon_1x": source["footprint_polygon_pixels_1x"],
            "ground_contact": {
                "plane_z_bu": 0,
                "footprint_center_pixels_1x": source["origin_pixels_1x"],
                "physical_support_count": len(source["ground_support_points_world_bu"]),
                "all_supports_inside_footprint": True,
            },
            "alpha_geometry": geometry,
            "depth_anchor": {
                "reference": "physical-ground-support-with-maximum-grid-x-plus-y",
                "object": f"C3_B_{orientation}_support_{depth_index}",
                "pixels_1x": source["depth_anchor"]["pixels_1x"],
            },
            "occlusion": {
                "strategy": "single-anchor",
                "anchors": [{"id": "static-depth", "pixels_1x": source["depth_anchor"]["pixels_1x"]}],
            },
            "shadow": {
                "enabled": CONTRACT["shadow"]["enabled"],
                "shape": CONTRACT["shadow"]["shape"],
                "center_pixels_1x": source["engine_shadow"]["center_pixels_1x"],
                "radius_pixels_1x": source["engine_shadow"]["radius_pixels_1x"],
                "soft_radius_pixels_1x": CONTRACT["shadow"]["soft_radius_pixels_1x"],
                "alpha": CONTRACT["shadow"]["alpha"],
                "color_srgb": CONTRACT["shadow"]["color_srgb"],
                "blend_mode": CONTRACT["shadow"]["blend_mode"],
                "ring_count": CONTRACT["shadow"]["ring_count"],
                "baked_into_body_png": CONTRACT["shadow"]["baked_into_body_png"],
            },
            "axis_mapping": CONTRACT["axis_mapping"],
            "source_metadata": {
                "path": str(AUTHORITY["source_scene_manifest"]["path"]),
                "sha256": AUTHORITY["source_scene_manifest"]["sha256"],
            },
        }
        json_write(OUTPUTS[f"metadata_{orientation}"], metadata)
        records[orientation] = metadata
    return records


def build_manifest() -> dict[str, Any]:
    orientations = []
    for orientation in CONTRACT["orientations"]:
        representations = []
        for resolution, scale, dimensions in (("1x", 1, CONTRACT["canvas_1x"]), ("2x", 2, CONTRACT["canvas_2x"])):
            path = OUTPUTS[f"png_{resolution}_{orientation}"]
            representations.append({
                "resolution": resolution,
                "pixel_scale": scale,
                "texture_key": texture_key(orientation, resolution),
                "public_url": public_url(path),
                "sha256": sha256(path),
                "dimensions": dimensions,
            })
        orientations.append({
            "orientation": orientation,
            "metadata_public_url": public_url(OUTPUTS[f"metadata_{orientation}"]),
            "representations": representations,
        })
    manifest = {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-manifest",
        "stable_asset_id": IDENTITY["stable_asset_id"],
        "package_revision": IDENTITY["package_revision"],
        "candidate_key": IDENTITY["candidate_key"],
        "status": "accepted",
        "logical_pixel_unit": CONTRACT["logical_pixel_unit"],
        "tile_basis_1x": CONTRACT["tile_basis_1x"],
        "default_resolution": CONTRACT["default_resolution"],
        "master_runtime_allowed": CONTRACT["master_runtime_allowed"],
        "orientations": orientations,
    }
    json_write(OUTPUTS["manifest"], manifest)
    return manifest


def make_dependency_record() -> None:
    record = {
        "schema_version": 1,
        "record_type": "runtime-package-dependencies",
        "stable_asset_id": IDENTITY["stable_asset_id"],
        "package_revision": IDENTITY["package_revision"],
        "content_identity": {
            "definition_id": IDENTITY["content_definition_id"],
            "content_kind": IDENTITY["content_kind"],
            "visual_key": IDENTITY["visual_key"],
            "footprint": IDENTITY["content_footprint"],
            "resolution": IDENTITY["identity_resolution"],
            "source_path": str(AUTHORITY["game_content"]["path"]),
            "source_sha256": AUTHORITY["game_content"]["sha256"],
            "catalog_write_performed": False,
        },
        "lookdev_R2": {
            "status": R2_DEPENDENCY["status"],
            "approval": {"path": str(R2_DEPENDENCY["approval"]["path"]), "sha256": R2_DEPENDENCY["approval"]["sha256"]},
            "blend": {"path": str(R2_DEPENDENCY["blend"]["path"]), "sha256": R2_DEPENDENCY["blend"]["sha256"]},
            "data": {"path": str(R2_DEPENDENCY["data"]["path"]), "sha256": R2_DEPENDENCY["data"]["sha256"]},
            "boundary": R2_DEPENDENCY["boundary"],
        },
        "scope": {
            "runtime_deployed": False,
            "phaser_registered": False,
            "mass_production": False,
            "excluded": ["cables", "emissive-animation", "maintenance-interaction", "runtime-registration", "derived-variants"],
        },
    }
    json_write(OUTPUTS["dependency"], record)


def make_proof_sheet() -> None:
    def font(size: int, bold: bool = False):
        path = Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf")
        return ImageFont.truetype(str(path), size) if path.is_file() else ImageFont.load_default()

    canvas = Image.new("RGB", (1500, 790), "#0D151D")
    draw = ImageDraw.Draw(canvas)
    draw.text((40, 28), "C3 B FRAMED STACK · PRODUCTION PACKAGE PIXEL LOCK", font=font(34, True), fill="#E9F1F5")
    draw.text((40, 75), "approved source 1× = packaged 1× byte-for-byte · 2× is A3 explicit tier · no public runtime deployment", font=font(18), fill="#A9BBC5")
    for row, orientation in enumerate(CONTRACT["orientations"]):
        top = 125 + row * 315
        draw.rounded_rectangle((30, top, 1470, top + 285), 16, fill="#16232D", outline="#61D5E8", width=2)
        draw.text((50, top + 15), orientation, font=font(24, True), fill="#61D5E8")
        source = Image.open(SOURCE_RENDERS[orientation]["approved_1x"]).convert("RGBA")
        packaged = Image.open(OUTPUTS[f"png_1x_{orientation}"]).convert("RGBA")
        two_x = Image.open(OUTPUTS[f"png_2x_{orientation}"]).convert("RGBA")
        diff = ImageChops.difference(source, packaged)
        diff_pixels = int(np.count_nonzero(np.asarray(diff)))
        for index, (label, image) in enumerate((("APPROVED 1×", source), ("PACKAGE 1×", packaged), ("PACKAGE 2× @ 0.5", two_x.resize(source.size, Image.Resampling.NEAREST)))):
            checker = Image.new("RGBA", source.size, (28, 40, 49, 255))
            checker.alpha_composite(image)
            x = 55 + index * 310
            canvas.paste(checker.convert("RGB"), (x, top + 55))
            draw.text((x, top + 265), label, font=font(15, True), fill="#E9F1F5")
        draw.text((1010, top + 80), f"1× XOR channels: {diff_pixels}", font=font(20, True), fill="#83D69C" if diff_pixels == 0 else "#FF7580")
        draw.text((1010, top + 122), f"key: {texture_key(orientation, '1x')}", font=font(14), fill="#A9BBC5")
        draw.text((1010, top + 160), "origin/depth/hit/S2: strict metadata", font=font(16), fill="#A9BBC5")
        draw.text((1010, top + 198), "runtime_deployed: false", font=font(16, True), fill="#F6C768")
    OUTPUTS["review"].parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUTPUTS["review"], format="PNG", compress_level=9, optimize=False)


def main() -> None:
    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
    for orientation in CONTRACT["orientations"]:
        source = SOURCE_RENDERS[orientation]
        if sha256(source["approved_1x"]) != source["approved_1x_sha256"] or sha256(source["master"]) != source["master_sha256"]:
            raise SystemExit(f"Approved source hash changed: {orientation}")
        shutil.copyfile(source["approved_1x"], OUTPUTS[f"png_1x_{orientation}"])
    completed = subprocess.run(
        [str(BLENDER), "--background", "--factory-startup", "--python", str(HERE / "downsample_c3_2x_blender.py")],
        cwd=HERE,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if completed.returncode:
        raise SystemExit(completed.stdout + completed.stderr)
    source_manifest = json.loads(AUTHORITY["source_scene_manifest"]["path"].read_text(encoding="utf-8"))
    build_metadata(source_manifest)
    build_manifest()
    make_dependency_record()
    make_proof_sheet()
    result = {
        "status": "packaged-authoring-only-not-runtime-deployed",
        "stable_asset_id": IDENTITY["stable_asset_id"],
        "revision": IDENTITY["package_revision"],
        "approved_1x_byte_identical": all(OUTPUTS[f"png_1x_{o}"].read_bytes() == SOURCE_RENDERS[o]["approved_1x"].read_bytes() for o in CONTRACT["orientations"]),
    }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
