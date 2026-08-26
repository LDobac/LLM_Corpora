"""Build the p02 authority-synchronized package without changing pixels."""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont

from c3_authority_sync_spec import ACCEPTED_AT, AUTHORITY, CANVAS, LOCKS, NEW, NEW_CANDIDATE, NEW_REV, NEW_RUNTIME, OLD, OLD_REV, ORIENTATIONS, RESOLUTIONS, STABLE_ID, public_url, texture_key


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def write_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def build_metadata() -> None:
    for orientation in ORIENTATIONS:
        record = json.loads(OLD[f"metadata_{orientation}"].read_text(encoding="utf-8"))
        record["package_revision"] = NEW_REV
        record["candidate_key"] = NEW_CANDIDATE
        write_json(NEW[f"metadata_{orientation}"], record)


def build_manifest() -> dict:
    record = json.loads(OLD["manifest"].read_text(encoding="utf-8"))
    record["package_revision"] = NEW_REV
    record["candidate_key"] = NEW_CANDIDATE
    for orientation_record in record["orientations"]:
        orientation = orientation_record["orientation"]
        orientation_record["metadata_public_url"] = public_url(NEW[f"metadata_{orientation}"])
        for representation in orientation_record["representations"]:
            resolution = representation["resolution"]
            path = NEW[f"png_{orientation}_{resolution}"]
            representation["texture_key"] = texture_key(orientation, resolution)
            representation["public_url"] = public_url(path)
            representation["sha256"] = sha256(path)
            representation["dimensions"] = CANVAS[resolution]
    write_json(NEW["manifest"], record)
    return record


def build_dependency() -> None:
    record = {
        "schema_version": 1,
        "record_type": "runtime-package-authority-dependencies",
        "stable_asset_id": STABLE_ID,
        "package_revision": NEW_REV,
        "supersedes": {
            "package_revision": OLD_REV,
            "acceptance_path": str(LOCKS["old_acceptance"]["path"]),
            "acceptance_sha256": LOCKS["old_acceptance"]["sha256"],
            "reason": "production-material-authority-activation-without-pixel-or-geometry-change",
        },
        "production_material_authority": {
            "status": "active-production-authority",
            "path": str(AUTHORITY["path"]),
            "sha256": AUTHORITY["sha256"],
            "canonical_data": {"path": str(AUTHORITY["canonical_data"]), "sha256": AUTHORITY["canonical_data_sha256"]},
            "reference_blend": {"path": str(AUTHORITY["reference_blend"]), "sha256": AUTHORITY["reference_blend_sha256"]},
            "consumer_allowlist": {
                "key": AUTHORITY["consumer_key"],
                "approved_consumer": AUTHORITY["approved_consumer"],
                "mapping_semantics": AUTHORITY["mapping_semantics"],
                "roles": AUTHORITY["roles"],
            },
        },
        "content_identity": {
            "definition_id": "compact-rack", "content_kind": "server-rack", "visual_key": "compact-rack",
            "logical_footprint": [1, 1], "catalog_write_performed": False,
        },
        "scope": {"runtime_deployed": False, "phaser_registered": False, "source_or_catalog_modified": False},
    }
    write_json(NEW["dependency"], record)


def build_index(manifest: dict) -> None:
    index = {
        "schema_version": 1,
        "record_type": "runtime-handoff-index",
        "stable_asset_id": STABLE_ID,
        "content_kind": "server-rack",
        "package_revision": NEW_REV,
        "candidate_key": NEW_CANDIDATE,
        "logical_footprint": [1, 1],
        "default_resolution": "1x",
        "runtime_deployed": False,
        "manifest": {"path": str(NEW["manifest"]), "public_url": public_url(NEW["manifest"])},
        "orientations": manifest["orientations"],
        "depth_order_contract": "shared-world-depth-Y-X-then-stable-ID",
        "shadow_contract": "S2-separate-eight-ring-normal-source-over",
        "authority_sha256": AUTHORITY["sha256"],
    }
    write_json(NEW["index"], index)


def make_proof() -> None:
    font_path = Path("C:/Windows/Fonts/segoeui.ttf")
    bold_path = Path("C:/Windows/Fonts/segoeuib.ttf")
    font = lambda size, bold=False: ImageFont.truetype(str(bold_path if bold else font_path), size) if font_path.is_file() else ImageFont.load_default()
    canvas = Image.new("RGB", (1500, 790), "#0D151D")
    draw = ImageDraw.Draw(canvas)
    draw.text((40, 28), "C3 B FRAMED STACK · R02 PRODUCTION AUTHORITY SYNC", font=font(32, True), fill="#E9F1F5")
    draw.text((40, 74), "p01 history preserved · p02 pixels copied byte-for-byte · authority allowlist synchronized · not deployed", font=font(17), fill="#A9BBC5")
    for row, orientation in enumerate(ORIENTATIONS):
        top = 125 + row * 315
        draw.rounded_rectangle((30, top, 1470, top + 285), 16, fill="#16232D", outline="#61D5E8", width=2)
        draw.text((50, top + 15), orientation, font=font(24, True), fill="#61D5E8")
        old = Image.open(OLD[f"png_{orientation}_1x"]).convert("RGBA")
        new = Image.open(NEW[f"png_{orientation}_1x"]).convert("RGBA")
        diff = ImageChops.difference(old, new)
        xor = int(np.count_nonzero(np.asarray(diff)))
        for index, (label, image) in enumerate((("p01 ACCEPTED 1×", old), ("p02 AUTHORITY-SYNC 1×", new), ("XOR VISUAL", diff))):
            checker = Image.new("RGBA", old.size, (28, 40, 49, 255))
            checker.alpha_composite(image)
            x = 55 + index * 310
            canvas.paste(checker.convert("RGB"), (x, top + 55))
            draw.text((x, top + 265), label, font=font(14, True), fill="#E9F1F5")
        draw.text((1010, top + 72), f"pixel XOR channels: {xor}", font=font(20, True), fill="#83D69C" if xor == 0 else "#FF7580")
        draw.text((1010, top + 116), f"{texture_key(orientation, '1x')}", font=font(13), fill="#A9BBC5")
        draw.text((1010, top + 154), "geometry/origin/depth/hit/S2: unchanged", font=font(15), fill="#A9BBC5")
        draw.text((1010, top + 194), "runtime_deployed: false", font=font(16, True), fill="#F6C768")
    NEW["review"].parent.mkdir(parents=True, exist_ok=True)
    canvas.save(NEW["review"], format="PNG", compress_level=9, optimize=False)


def main() -> None:
    if sha256(AUTHORITY["path"]) != AUTHORITY["sha256"] or sha256(AUTHORITY["canonical_data"]) != AUTHORITY["canonical_data_sha256"]:
        raise SystemExit("Production authority hash mismatch")
    if sha256(LOCKS["old_acceptance"]["path"]) != LOCKS["old_acceptance"]["sha256"]:
        raise SystemExit("Historical p01 acceptance changed")
    if sha256(LOCKS["source_blend"]) != LOCKS["source_blend_sha256"]:
        raise SystemExit("Approved C3 Blend changed")
    NEW_RUNTIME.mkdir(parents=True, exist_ok=True)
    for orientation in ORIENTATIONS:
        for resolution in RESOLUTIONS:
            shutil.copyfile(OLD[f"png_{orientation}_{resolution}"], NEW[f"png_{orientation}_{resolution}"])
    build_metadata()
    manifest = build_manifest()
    build_dependency()
    build_index(manifest)
    make_proof()
    print(json.dumps({"status": "authority-synchronized-not-deployed", "revision": NEW_REV, "all_png_bytes_preserved": all(OLD[f'png_{o}_{r}'].read_bytes() == NEW[f'png_{o}_{r}'].read_bytes() for o in ORIENTATIONS for r in RESOLUTIONS)}, indent=2))


if __name__ == "__main__":
    main()
