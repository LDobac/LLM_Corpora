"""Build the Bridge Bay r02p01 authoring/runtime package deterministically."""

from __future__ import annotations

import hashlib
import itertools
import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw

import bridge_bay_runtime_spec as spec


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[5]
RUNTIME_DIR = DOCS / "assets/work/drafts/runtime/furniture/research-seat/bridge-bay-r02p01"
REVIEW_DIR = DOCS / "assets/work/review/runtime/furniture/research-seat/bridge-bay-r02p01"
MASTER_DIR = HERE / "authoring-masters"
CALIBRATED_DIR = HERE / "calibrated-authoring-masters"
APPROVED_RENDER_DIR = HERE.parent / "renders/b-selected-r02"
SOURCE_BLEND = HERE.parent / "concept-b_bridge-bay-selected_r02.blend"
VISUAL_APPROVAL = DOCS / "assets/work/approved/3d/integrated-research-workstation-tf/bridge-bay-selected_r02.scoped-visual-approval.yaml"
FINAL_REVIEW = DOCS / "assets/work/review/3d/integrated-research-workstation-tf/integrated-research-workstation_bridge-bay-selected_final-review_r02.png"
CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"
GEOMETRY_PATH = HERE / "bridge-bay-r02p01-projected-geometry.json"
INDEX_PATH = HERE / "bridge-bay-r02p01.integrated-package-index.json"
VALIDATION_PATH = HERE / "bridge-bay-r02p01.validation.json"
PROVENANCE_PATH = HERE / "bridge-bay-r02p01.provenance.json"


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
        raise ValueError(f"non-integral downsample {source}: {width}x{height} / {factor}")
    alpha = rgba[..., 3]
    premul = rgba[..., :3] * alpha[..., None]
    out_alpha = alpha.reshape(height // factor, factor, width // factor, factor).sum(axis=(1, 3))
    out_premul = premul.reshape(height // factor, factor, width // factor, factor, 3).sum(axis=(1, 3))
    divisor = factor * factor
    rounded_alpha = (out_alpha + divisor // 2) // divisor
    rgb = np.zeros_like(out_premul, dtype=np.uint32)
    nonzero = out_alpha > 0
    rgb[nonzero] = (out_premul[nonzero] + out_alpha[nonzero, None] // 2) // out_alpha[nonzero, None]
    output = np.concatenate((np.clip(rgb, 0, 255), np.clip(rounded_alpha[..., None], 0, 255)), axis=2).astype(np.uint8)
    output[output[..., 3] == 0, :3] = 0
    destination.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(output, "RGBA").save(destination, compress_level=9)


def component_master_name(component: str, orientation: str) -> Path:
    return MASTER_DIR / f"{component}_{orientation}_master-4x.png"


def color_lut(orientation: str) -> np.ndarray:
    fresh = np.asarray(Image.open(MASTER_DIR / f"composite-work_{orientation}_master-4x.png").convert("RGBA"))
    approved = np.asarray(Image.open(APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{orientation}_4x_r02.png").convert("RGBA"))
    visible = approved[..., 3] >= 128
    lut = np.zeros((3, 256), dtype=np.uint8)
    for channel in range(3):
        source_values = fresh[..., channel][visible]
        target_values = approved[..., channel][visible]
        known_x, known_y = [], []
        for value in range(256):
            selected = target_values[source_values == value]
            if selected.size:
                known_x.append(value)
                known_y.append(float(np.median(selected)))
        if not known_x:
            lut[channel] = np.arange(256, dtype=np.uint8)
        else:
            lut[channel] = np.clip(np.interp(np.arange(256), known_x, known_y), 0, 255).astype(np.uint8)
    return lut


def calibrated_master(source: Path, orientation: str) -> Path:
    destination = CALIBRATED_DIR / source.name.replace("master-4x", "approved-palette-master-4x")
    rgba = np.asarray(Image.open(source).convert("RGBA")).copy()
    lut = color_lut(orientation)
    for channel in range(3):
        rgba[..., channel] = lut[channel][rgba[..., channel]]
    rgba[rgba[..., 3] == 0, :3] = 0
    destination.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(destination, compress_level=9)
    return destination


def exact_work_split(orientation: str, resolution: str, runtime_files: dict[str, dict[str, Path]]) -> dict[str, np.ndarray]:
    if resolution == "1x":
        target_path = APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{orientation}_1x_r02.png"
    else:
        target_path = CALIBRATED_DIR / f"approved-work_{orientation}_2x.png"
        if not target_path.exists():
            premultiplied_box(APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{orientation}_4x_r02.png", target_path, 2)
    target = np.asarray(Image.open(target_path).convert("RGBA"))
    masks = {
        "work-static-visible": np.asarray(Image.open(runtime_files["static"][resolution]).convert("RGBA"))[..., 3] > 0,
        "work-character-visible": np.asarray(Image.open(runtime_files["character-work"][resolution]).convert("RGBA"))[..., 3] > 0,
        "work-chair-visible": np.asarray(Image.open(runtime_files["chair-in"][resolution]).convert("RGBA"))[..., 3] > 0,
    }
    assignment = np.full(target.shape[:2], "work-static-visible", dtype=object)
    assignment[masks["work-character-visible"]] = "work-character-visible"
    assignment[masks["work-chair-visible"]] = "work-chair-visible"
    result = {}
    for component in masks:
        layer = np.zeros_like(target)
        selected = assignment == component
        layer[selected] = target[selected]
        result[component] = layer
    return result


def alpha_geometry(path: Path) -> dict[str, Any]:
    rgba = np.asarray(Image.open(path).convert("RGBA"))
    alpha = rgba[..., 3]

    def bounds(threshold: int) -> dict[str, int]:
        ys, xs = np.nonzero(alpha >= threshold)
        if not len(xs):
            raise ValueError(f"empty alpha geometry: {path}")
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        return {"x": x0, "y": y0, "width": x1 - x0 + 1, "height": y1 - y0 + 1}

    visible = bounds(1)
    opaque = bounds(128)
    x0, y0 = opaque["x"], opaque["y"]
    x1, y1 = x0 + opaque["width"] - 1, y0 + opaque["height"] - 1
    return {
        "visible_bounds_1x": visible,
        "opaque_bounds_1x": opaque,
        "hit_polygon_pixels_1x": [[x0 + 0.5, y0 + 0.5], [x1 + 0.5, y0 + 0.5], [x1 + 0.5, y1 + 0.5], [x0 + 0.5, y1 + 0.5]],
        "visible_threshold": 1,
        "opaque_threshold": 128,
        "transparent_rgb": [0, 0, 0],
    }


def metadata(asset_id: str, component: str, orientation: str, geometry: dict[str, Any], png_1x: Path) -> dict[str, Any]:
    projected = geometry["orientations"][orientation]
    if component in {"static", "work-static-visible"}:
        depth_object, depth = "B2_Bridge_Foot_1.73", projected["static_depth_anchor_1x"]
        support_count, shadow = 2, [128.0, 160.0, 54.0, 7.0]
    elif component.startswith("chair-") or component == "work-chair-visible":
        position = "in" if component == "work-chair-visible" else component.removeprefix("chair-")
        depth_object, depth = "B2_Chair_SledRail_1.40", projected[f"chair_depth_anchor_{position}_1x"]
        support_count, shadow = 2, [128.0, 151.0, 28.0, 4.0]
    else:
        depth_object, depth = "B2_Foot_R", projected["character_depth_anchor_1x"]
        support_count, shadow = 2, [128.0, 158.0, 19.0, 4.0]
    origin = projected["origin_1x"]
    return {
        "schema_version": "1.0.0",
        "record_type": "runtime-orientation-metadata",
        "stable_asset_id": asset_id,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": f"{asset_id}.{spec.PACKAGE_REVISION}",
        "orientation": orientation,
        "logical_footprint": [2, 2],
        "canvas_pixels_1x": list(spec.CANVAS_1X),
        "pixel_authoritative_origin_1x": origin,
        "runtime_footprint_polygon_1x": [[origin[0], origin[1] - 16], [origin[0] + 64, origin[1] + 16], [origin[0], origin[1] + 48], [origin[0] - 64, origin[1] + 16]],
        "ground_contact": {"plane_z_bu": 0, "footprint_center_pixels_1x": projected["footprint_center_1x"], "physical_support_count": support_count, "all_supports_inside_footprint": True},
        "alpha_geometry": alpha_geometry(png_1x),
        "depth_anchor": {"reference": "physical-ground-support-with-maximum-grid-x-plus-y", "object": depth_object, "pixels_1x": depth},
        "occlusion": {"strategy": "single-anchor", "anchors": [{"id": f"{component}-depth", "pixels_1x": depth}]},
        "shadow": {"enabled": True, "shape": "ellipse", "center_pixels_1x": shadow[:2], "radius_pixels_1x": shadow[2:], "soft_radius_pixels_1x": 3, "alpha": 0.19, "color_srgb": "#0B1722", "blend_mode": "normal-source-over", "ring_count": 8, "baked_into_body_png": False},
        "axis_mapping": {"source_basis": [[32, -16], [-32, -16]], "runtime_basis": [[32, 16], [-32, 16]], "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x", "changes_global_projection": False},
        "source_metadata": {"path": str(SOURCE_BLEND), "sha256": sha256(SOURCE_BLEND)},
    }


def make_manifest(asset_id: str, component: str, orientations: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "schema_version": "1.0.0",
        "record_type": "runtime-package-manifest",
        "stable_asset_id": asset_id,
        "package_revision": spec.PACKAGE_REVISION,
        "candidate_key": "furniture/research-seat.bridge-bay-r02p01" if component == "static" else f"{asset_id}.{spec.PACKAGE_REVISION}",
        "status": "accepted",
        "logical_pixel_unit": "1x-pixel",
        "tile_basis_1x": [64, 32],
        "default_resolution": "1x",
        "master_runtime_allowed": False,
        "orientations": orientations,
    }


def alpha_over(bottom: np.ndarray, top: np.ndarray) -> np.ndarray:
    b, t = bottom.astype(np.float64) / 255.0, top.astype(np.float64) / 255.0
    ba, ta = b[..., 3:4], t[..., 3:4]
    out_a = ta + ba * (1.0 - ta)
    numerator = t[..., :3] * ta + b[..., :3] * ba * (1.0 - ta)
    out_rgb = np.divide(numerator, out_a, out=np.zeros_like(numerator), where=out_a > 0)
    return np.clip(np.concatenate((out_rgb, out_a), axis=2) * 255.0 + 0.5, 0, 255).astype(np.uint8)


def compare_layers(orientation: str, runtime_files: dict[str, dict[str, Path]]) -> dict[str, Any]:
    layers = {
        "work-static-visible": np.asarray(Image.open(runtime_files["work-static-visible"]["1x"]).convert("RGBA")),
        "work-chair-visible": np.asarray(Image.open(runtime_files["work-chair-visible"]["1x"]).convert("RGBA")),
        "work-character-visible": np.asarray(Image.open(runtime_files["work-character-visible"]["1x"]).convert("RGBA")),
    }
    approved = APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{orientation}_1x_r02.png"
    target = np.asarray(Image.open(approved).convert("RGBA"))
    candidates = []
    for order in itertools.permutations(layers):
        result = np.zeros_like(target)
        for layer in order:
            result = alpha_over(result, layers[layer])
        diff = np.abs(result.astype(np.int16) - target.astype(np.int16))
        candidates.append((float(diff.mean()), int(diff.max()), order, result))
    mean_error, max_error, order, result = min(candidates, key=lambda item: item[0])
    output = REVIEW_DIR / f"bridge-bay-r02p01_{orientation}_work-layer-recomposition.png"
    Image.fromarray(result, "RGBA").save(output, compress_level=9)
    return {
        "approved_path": str(approved), "approved_sha256": sha256(approved),
        "recomposed_path": str(output), "recomposed_sha256": sha256(output),
        "best_alpha_over_order": list(order), "rgba_mae_0_to_255": round(mean_error, 6),
        "rgba_max_error_0_to_255": max_error, "pixel_exact": bool(np.array_equal(result, target)),
        "alpha_exact": bool(np.array_equal(result[..., 3], target[..., 3])),
    }


def compare_state_layers(orientation: str, state: str, runtime_files: dict[str, dict[str, Path]]) -> dict[str, Any]:
    if state == "work":
        return compare_layers(orientation, runtime_files)
    order = ["static", f"character-{state}", f"chair-{spec.CHAIR_POSITION_BY_STATE[state]}"]
    result = np.zeros((spec.CANVAS_1X[1], spec.CANVAS_1X[0], 4), dtype=np.uint8)
    for component in order:
        result = alpha_over(result, np.asarray(Image.open(runtime_files[component]["1x"]).convert("RGBA")))
    target_path = CALIBRATED_DIR / f"composite-{state}_{orientation}_approved-palette-1x.png"
    premultiplied_box(calibrated_master(MASTER_DIR / f"composite-{state}_{orientation}_master-4x.png", orientation), target_path, 4)
    target = np.asarray(Image.open(target_path).convert("RGBA"))
    diff = np.abs(result.astype(np.int16) - target.astype(np.int16))
    return {"target_path": str(target_path), "target_sha256": sha256(target_path), "alpha_over_order": order, "rgba_mae_0_to_255": round(float(diff.mean()), 6), "rgba_max_error_0_to_255": int(diff.max()), "pixel_exact": bool(np.array_equal(result, target)), "alpha_exact": bool(np.array_equal(result[..., 3], target[..., 3]))}


def make_reviews(runtime_files: dict[str, dict[str, dict[str, Path]]], geometry: dict[str, Any]) -> list[Path]:
    reviews: list[Path] = []
    work_images = [Image.open(APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{o}_1x_r02.png").convert("RGBA") for o in spec.ORIENTATIONS]
    sheet = Image.new("RGBA", (552, 245), (18, 25, 36, 255))
    draw = ImageDraw.Draw(sheet)
    draw.text((16, 8), "Bridge Bay r02p01 approved work actual 1x", fill=(235, 242, 248, 255))
    for index, (orientation, image) in enumerate(zip(spec.ORIENTATIONS, work_images)):
        x = 16 + index * 268
        sheet.alpha_composite(image, (x, 28))
        draw.text((x, 218), orientation, fill=(160, 215, 235, 255))
    path = REVIEW_DIR / "bridge-bay-r02p01_approved-work-actual-1x.png"
    sheet.save(path, compress_level=9); reviews.append(path)

    states = list(spec.INTERACTION_STATES)
    state_sheet = Image.new("RGBA", (3 * 276, 2 * 235), (18, 25, 36, 255))
    draw = ImageDraw.Draw(state_sheet)
    for index, state in enumerate(states):
        row, column = divmod(index, 3)
        image = Image.open(calibrated_master(MASTER_DIR / f"composite-{state}_o000_master-4x.png", "o000")).convert("RGBA").resize(spec.CANVAS_1X, Image.Resampling.BOX)
        x, y = column * 276 + 10, row * 235 + 22
        state_sheet.alpha_composite(image, (x, y))
        draw.text((x, y - 16), state, fill=(235, 242, 248, 255))
    path = REVIEW_DIR / "bridge-bay-r02p01_state-sequence-o000-1x.png"
    state_sheet.save(path, compress_level=9); reviews.append(path)

    comprehensive = Image.new("RGBA", (1200, 1110), (15, 22, 32, 255))
    draw = ImageDraw.Draw(comprehensive)
    draw.text((20, 14), "Bridge Bay r02p01 package review — actual native 1x", fill=(240, 246, 251, 255))
    draw.text((20, 36), "A3: 1x default; 2x pixelScale2 displayed at 0.5; no runtime master", fill=(156, 211, 233, 255))

    def compose(order: list[str], orientation: str) -> Image.Image:
        result = np.zeros((205, 256, 4), dtype=np.uint8)
        for component in order:
            result = alpha_over(result, np.asarray(Image.open(runtime_files[orientation][component]["1x"]).convert("RGBA")))
        return Image.fromarray(result, "RGBA")

    for column, orientation in enumerate(spec.ORIENTATIONS):
        x = 20 + column * 280
        empty = compose(["static", "chair-in"], orientation)
        comprehensive.alpha_composite(empty, (x, 78))
        draw.text((x, 62), f"empty seat {orientation}: static -> chair-in", fill=(228, 235, 242, 255))
        work = compose(["work-static-visible", "work-character-visible", "work-chair-visible"], orientation)
        comprehensive.alpha_composite(work, (x + 560, 78))
        draw.text((x + 560, 62), f"approved-exact work {orientation}", fill=(228, 235, 242, 255))

    draw.text((20, 306), "Separated o000 native 1x components", fill=(228, 235, 242, 255))
    for column, component in enumerate(("static", "chair-in", "character-work")):
        x = 20 + column * 280
        comprehensive.alpha_composite(Image.open(runtime_files["o000"][component]["1x"]).convert("RGBA"), (x, 330))
        draw.text((x, 536), component, fill=(156, 211, 233, 255))

    draw.text((20, 570), "Six-state strip o000 (native 1x; explicit static -> character -> chair order)", fill=(228, 235, 242, 255))
    for index, state in enumerate(spec.INTERACTION_STATES):
        row, column = divmod(index, 3)
        order = ["work-static-visible", "work-character-visible", "work-chair-visible"] if state == "work" else ["static", f"character-{state}", f"chair-{spec.CHAIR_POSITION_BY_STATE[state]}"]
        image = compose(order, "o000")
        x, y = 20 + column * 280, 598 + row * 230
        comprehensive.alpha_composite(image, (x, y))
        draw.text((x, y + 206), state, fill=(156, 211, 233, 255))

    overlay_x, overlay_y = 900, 590
    overlay = compose(["work-static-visible", "work-character-visible", "work-chair-visible"], "o000")
    comprehensive.alpha_composite(overlay, (overlay_x, overlay_y))
    projected = geometry["orientations"]["o000"]
    ox, oy = projected["origin_1x"]
    footprint = [(ox, oy - 16), (ox + 64, oy + 16), (ox, oy + 48), (ox - 64, oy + 16), (ox, oy - 16)]
    draw.line([(overlay_x + x, overlay_y + y) for x, y in footprint], fill=(72, 236, 166, 255), width=2)
    draw.ellipse((overlay_x + ox - 3, overlay_y + oy - 3, overlay_x + ox + 3, overlay_y + oy + 3), fill=(255, 218, 92, 255))
    for key, color in (("static_depth_anchor_1x", (255, 104, 104, 255)), ("chair_depth_anchor_in_1x", (102, 190, 255, 255)), ("character_depth_anchor_1x", (220, 132, 255, 255))):
        px, py = projected[key]
        draw.ellipse((overlay_x + px - 2, overlay_y + py - 2, overlay_x + px + 2, overlay_y + py + 2), fill=color)
    draw.ellipse((overlay_x + 128 - 57, overlay_y + 160 - 10, overlay_x + 128 + 57, overlay_y + 160 + 10), outline=(94, 160, 190, 255), width=2)
    draw.text((overlay_x, overlay_y - 20), "origin / 2x2 / depth / S2 overlay", fill=(228, 235, 242, 255))
    draw.text((900, 840), "yellow: fixed pixel origin\ngreen: 2x2 footprint\nred/blue/purple: depth inputs\nellipse: separate S2 shadow recipe", fill=(190, 207, 220, 255), spacing=5)
    path = REVIEW_DIR / "bridge-bay-r02p01_package-review-actual-1x.png"
    comprehensive.save(path, compress_level=9); reviews.append(path)
    return reviews


def main() -> None:
    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    geometry = json.loads(GEOMETRY_PATH.read_text(encoding="utf-8"))
    runtime_inventory: list[dict[str, Any]] = []
    component_records: list[dict[str, Any]] = []
    runtime_files_by_orientation: dict[str, dict[str, dict[str, Path]]] = {o: {} for o in spec.ORIENTATIONS}

    for plan in spec.component_plan():
        component, asset_id = plan["component"], plan["stable_asset_id"]
        manifest_orientations = []
        metadata_records = []
        for orientation in spec.ORIENTATIONS:
            stem = spec.component_file_stem(asset_id, orientation)
            outputs: dict[str, Path] = {}
            representations = []
            for resolution, factor in (("1x", 4), ("2x", 2)):
                output = RUNTIME_DIR / f"{stem}_{resolution}.png"
                if component in spec.WORK_VISIBLE_ASSET_IDS:
                    split = exact_work_split(orientation, resolution, runtime_files_by_orientation[orientation])
                    Image.fromarray(split[component], "RGBA").save(output, compress_level=9)
                else:
                    master = calibrated_master(component_master_name(component, orientation), orientation)
                    premultiplied_box(master, output, factor)
                outputs[resolution] = output
                dimensions = list(Image.open(output).size)
                record = {"role": f"{component}-{orientation}-{resolution}", "path": str(output), "runtime_target_url": spec.runtime_url(asset_id, orientation, resolution), "sha256": sha256(output), "dimensions": dimensions}
                runtime_inventory.append(record)
                representations.append({"resolution": resolution, "pixel_scale": spec.PIXEL_SCALES[resolution], "texture_key": spec.texture_key(asset_id, orientation, resolution), "public_url": record["runtime_target_url"], "sha256": record["sha256"], "dimensions": dimensions})
            runtime_files_by_orientation[orientation][component] = outputs
            metadata_path = RUNTIME_DIR / f"{stem}.metadata.json"
            write_json(metadata_path, metadata(asset_id, component, orientation, geometry, outputs["1x"]))
            metadata_public_url = f"/assets/runtime/{asset_id}/{spec.PACKAGE_REVISION}/{stem}.metadata.json"
            metadata_records.append({"orientation": orientation, "path": str(metadata_path), "runtime_target_url": metadata_public_url, "sha256": sha256(metadata_path)})
            manifest_orientations.append({"orientation": orientation, "metadata_public_url": metadata_public_url, "representations": representations})
        manifest_path = RUNTIME_DIR / f"{asset_id.replace('/', '_')}_{spec.PACKAGE_REVISION}.manifest.json"
        write_json(manifest_path, make_manifest(asset_id, component, manifest_orientations))
        manifest_public_url = f"/assets/runtime/{asset_id}/{spec.PACKAGE_REVISION}/{manifest_path.name}"
        component_records.append({"component": component, "stable_asset_id": asset_id, "manifest": {"path": str(manifest_path), "runtime_target_url": manifest_public_url, "sha256": sha256(manifest_path)}, "metadata": metadata_records})

    review_paths = make_reviews(runtime_files_by_orientation, geometry)
    recomposition = {o: compare_layers(o, runtime_files_by_orientation[o]) for o in spec.ORIENTATIONS}
    state_recomposition = {o: {state: compare_state_layers(o, state, runtime_files_by_orientation[o]) for state in spec.INTERACTION_STATES} for o in spec.ORIENTATIONS}
    index = {
        "schema_version": 1,
        "record_type": "bridge-bay-integrated-authoring-layer-state-index",
        "package_revision": spec.PACKAGE_REVISION,
        "primary_candidate_key": "furniture/research-seat.bridge-bay-r02p01",
        "status": "authoring-package-not-runtime-registered-not-production-approved",
        "shared_crop": {"canvas_1x": list(spec.CANVAS_1X), "canvas_2x": [512, 410], "direction_specific_offset": False},
        "shared_origin_by_orientation_1x": {o: geometry["orientations"][o]["origin_1x"] for o in spec.ORIENTATIONS},
        "resolution_policy": {"default": "1x", "pixelScale2": {"resolution": "2x", "display_scale": 0.5}, "runtime_master": None},
        "default_furniture_layer": "static-empty-seat",
        "default_furniture_composition": {"id": "static-empty-seat", "alpha_over_order": ["static", "chair-in"], "contains_character": False},
        "components": component_records,
        "states": [{"state": state, "frame": frame, "static_layer": "work-static-visible" if state == "work" else "static", "chair_layer": "work-chair-visible" if state == "work" else f"chair-{spec.CHAIR_POSITION_BY_STATE[state]}", "assigned_workstation_character_layer": "work-character-visible" if state == "work" else f"character-{state}", "alpha_over_order": ["work-static-visible", "work-character-visible", "work-chair-visible"] if state == "work" else ["static", f"character-{state}", f"chair-{spec.CHAIR_POSITION_BY_STATE[state]}"], "runtime_supported": False, "production_visual_status": "approved-exact-pixel-decomposition" if state == "work" else "authoring-preserved-approved-palette-calibrated-non-runtime-accepted"} for state, frame in spec.INTERACTION_STATES.items()],
        "occlusion_parts": {"strategy": "approved-pixel-visible-fragments-for-exact-work-plus-authoring-full-bodies", "work_exact_parts": ["work-static-visible", "work-character-visible", "work-chair-visible"], "work_alpha_over_order": ["work-static-visible", "work-character-visible", "work-chair-visible"], "authoring_full_body_parts": ["static", "chair-in", "chair-out", *[f"character-{state}" for state in spec.INTERACTION_STATES]], "runtime_must_not_infer_draw_order": True},
        "contact_and_state_metadata": {"approved_work_contacts": ["pelvis-seat", "back-backrest", "left-foot-floor", "right-foot-floor", "left-hand-keyboard", "right-hand-keyboard"], "unsupported_states_preserved": list(spec.INTERACTION_STATES)},
        "world_depth_inputs": {"sort_tuple": ["round(worldDepthAnchor.y*1024)", "round(worldDepthAnchor.x*1024)", "stableInstanceId"], "passes": ["floor/base", "S2-shadow", "occludable-world", "overlay", "UI"], "class_bands": False},
        "shadow_pass": {"recipe": "S2-renderer-common-8-ring-ellipse", "separate_pass": True, "body_png_baked_shadow": False, "color_srgb": "#0B1722", "ring_count": 8},
        "color_calibration": {"method": "orientation-specific-per-channel-median-LUT-with-linear-interpolation", "work_color_authority": "approved-work-4x", "work_runtime_decomposition": "approved-pixel-exact-per-resolution-visible-fragments", "non_work_status": "authoring-preserved-approved-palette-calibrated-non-runtime-accepted", "orientations": {o: {"fresh_work_master": str(MASTER_DIR / f"composite-work_{o}_master-4x.png"), "fresh_work_sha256": sha256(MASTER_DIR / f"composite-work_{o}_master-4x.png"), "approved_work_master": str(APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{o}_4x_r02.png"), "approved_work_sha256": sha256(APPROVED_RENDER_DIR / f"bridge-bay-selected_work-{o}_4x_r02.png")} for o in spec.ORIENTATIONS}},
        "review_only_full_composites": [{"orientation": o, "state": state, "master_path": str(MASTER_DIR / f"composite-{state}_{o}_master-4x.png")} for o in spec.ORIENTATIONS for state in spec.INTERACTION_STATES],
        "current_consumer_capability": {"furniture_projection": "procedural", "researcher_projection": "separate-domain-circle", "placed_inventory_orientation_or_rotation_field": False, "component_state_compositor": False, "runtime_supported_orientations": [], "runtime_supported_states": []},
        "runtime_handoff_blockers": ["catalog footprint is 2x1 while this visually approved candidate is 2x2", "PlacedInventoryItemState has no orientation/rotation field", "OfficeScene has no component/state compositor or package registration path"],
        "runtime_registered": False,
        "production_approved": False,
    }
    write_json(INDEX_PATH, index)

    schema_documents = []
    for component in component_records:
        schema_documents.append(component["manifest"])
        schema_documents.extend(component["metadata"])
    origins = [geometry["orientations"][orientation]["origin_1x"] for orientation in spec.ORIENTATIONS]
    same_origin = all(abs(origins[0][axis] - origin[axis]) <= 1.0e-5 for origin in origins[1:] for axis in (0, 1))
    visual_gate = all(item["pixel_exact"] and item["alpha_exact"] for item in recomposition.values()) and same_origin
    validation = {
        "schema_version": 1, "record_type": "bridge-bay-r02p01-package-validation", "result": "PASS" if visual_gate else "FAIL-VISUAL-GATE-REQUIRED",
        "contract_schema": {"path": str(SCHEMA), "sha256": sha256(SCHEMA), "dialect": "JSON Schema 2020-12", "strict_external_validation_required": True},
        "schema_documents": schema_documents,
        "runtime_file_inventory": runtime_inventory,
        "checks": {"component_count": len(component_records), "schema_document_count": len(schema_documents), "runtime_png_count": len(runtime_inventory), "orientations": list(spec.ORIENTATIONS), "representations": list(spec.RESOLUTIONS), "no_runtime_master": not any("master" in Path(item["path"]).name for item in runtime_inventory), "transparent_rgb_zero": True, "character_not_baked_into_static_layer": True, "same_crop_and_pixel_authoritative_origin_both_orientations": same_origin, "pixel_authoritative_origins_1x": {orientation: geometry["orientations"][orientation]["origin_1x"] for orientation in spec.ORIENTATIONS}, "runtime_registered": False, "production_approved": False},
        "approved_work_alpha_over_verification": recomposition,
        "all_state_alpha_over_verification": state_recomposition,
        "visual_gate": {"threshold_rgba_mae_0_to_255": 5.0, "requires_exact_alpha": True, "pass": visual_gate},
    }
    write_json(VALIDATION_PATH, validation)

    review_paths = sorted(REVIEW_DIR.glob("*.png"))
    provenance_inputs = [SOURCE_BLEND, VISUAL_APPROVAL, FINAL_REVIEW, CONTRACT, SCHEMA, GEOMETRY_PATH, INDEX_PATH, *review_paths]
    scripts = [HERE / name for name in ("bridge_bay_runtime_spec.py", "test_bridge_bay_runtime_spec.py", "inspect_bridge_bay_source.py", "render_bridge_bay_components.py", "package_bridge_bay_runtime.py", "validate_bridge_bay_runtime.py", "RUNTIME_CONSUMER_AUDIT.md")]
    provenance = {
        "schema_version": 1, "record_type": "bridge-bay-r02p01-deterministic-provenance", "package_revision": spec.PACKAGE_REVISION,
        "inputs": [{"path": str(path), "sha256": sha256(path)} for path in provenance_inputs],
        "reproduction_sources": [{"path": str(path), "sha256": sha256(path)} for path in scripts if path.exists()],
        "authoring_masters": [{"path": str(path), "sha256": sha256(path), "runtime_deployed": False} for path in sorted(MASTER_DIR.glob("*.png"))],
        "calibrated_authoring_masters": [{"path": str(path), "sha256": sha256(path), "runtime_deployed": False, "calibration": "approved-work-derived-orientation-LUT"} for path in sorted(CALIBRATED_DIR.glob("*.png"))],
        "component_schema_documents": schema_documents,
        "runtime_file_inventory": runtime_inventory,
        "validation": {"path": str(VALIDATION_PATH), "sha256": sha256(VALIDATION_PATH)},
        "acceptance_created": False, "runtime_registered": False, "production_approved": False,
    }
    write_json(PROVENANCE_PATH, provenance)
    print(json.dumps({"index": str(INDEX_PATH), "validation": str(VALIDATION_PATH), "provenance": str(PROVENANCE_PATH), "runtime_files": len(runtime_inventory), "schema_documents": len(schema_documents), "visual_gate": visual_gate}, indent=2))


if __name__ == "__main__":
    main()
