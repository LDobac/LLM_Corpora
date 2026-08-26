from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageStat


REPO_ROOT = Path(__file__).resolve().parents[2]
PUBLIC_ROOT = REPO_ROOT / "public"
OPTIMIZATION_REPORT = Path(__file__).with_name("static-webp-r02.report.json")
MONITOR_TARGET = PUBLIC_ROOT / "assets" / "runtime" / "monitor-meta" / "r02"
SPLASH_TARGET = (
    PUBLIC_ROOT
    / "assets"
    / "runtime"
    / "ui"
    / "startup-splash"
    / "r02"
    / "llm-corpora-startup-splash-r02.webp"
)
WEBP_QUALITY = 92
MINIMUM_PSNR_DB = 40.0
SHIPPING_MONITOR_STATES = {
    "monitor-close": {"live"},
    "monitor-mid": {"live"},
    "room-wide": {"live", "black"},
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def canonical_public_source(source: Path, source_public_root: Path) -> str:
    return (Path("public") / source.relative_to(source_public_root)).as_posix()


def encode_webp(
    source: Path,
    target: Path,
    source_public_root: Path,
) -> dict[str, Any]:
    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as opened:
        reference = opened.convert("RGB")
        reference.save(
            target,
            format="WEBP",
            quality=WEBP_QUALITY,
            method=6,
            exact=True,
            exif=b"",
            icc_profile=None,
        )
    with Image.open(target) as optimized:
        decoded = optimized.convert("RGB")
    difference = ImageChops.difference(reference, decoded)
    squared = ImageStat.Stat(difference).sum2
    sample_count = reference.width * reference.height * 3
    mse = sum(squared) / sample_count
    psnr = math.inf if mse == 0 else 10 * math.log10((255 * 255) / mse)
    if psnr < MINIMUM_PSNR_DB:
        raise RuntimeError(f"{target} PSNR {psnr:.3f}dB is below {MINIMUM_PSNR_DB:.1f}dB")
    return {
        "source": canonical_public_source(source, source_public_root),
        "target": target.relative_to(REPO_ROOT).as_posix(),
        "dimensions": [reference.width, reference.height],
        "sourceBytes": source.stat().st_size,
        "optimizedBytes": target.stat().st_size,
        "savedBytes": source.stat().st_size - target.stat().st_size,
        "psnrDb": round(psnr, 4),
        "sha256": sha256(target),
    }


def optimize_monitor(source_public_root: Path) -> list[dict[str, Any]]:
    monitor_source = source_public_root / "assets" / "runtime" / "monitor-meta" / "r01"
    source_manifest_path = monitor_source / "monitor-meta-r01.manifest.json"
    manifest = json.loads(source_manifest_path.read_text(encoding="utf-8"))
    manifest["packageRevision"] = "monitor-meta-r02"
    manifest["source"] = {
        "blendFile": "LLM_Corpora_Docs/assets/work/drafts/3d/monitor-meta-r01/monitor-meta-r01.blend",
        "buildScript": "tools/monitor-meta/build_monitor_meta_r01.py",
        "imageGenerationUsed": False,
    }
    records: list[dict[str, Any]] = []
    for view in manifest["views"]:
        view["representations"] = [
            representation
            for representation in view["representations"]
            if representation["state"] in SHIPPING_MONITOR_STATES[view["viewId"]]
        ]
        for representation in view["representations"]:
            source_url = representation["publicUrl"]
            source = source_public_root / source_url.lstrip("/")
            target_name = source.with_suffix(".webp").name
            target = MONITOR_TARGET / target_name
            record = encode_webp(source, target, source_public_root)
            records.append(record)
            representation["publicUrl"] = f"/assets/runtime/monitor-meta/r02/{target_name}"
            representation["textureKey"] = representation["textureKey"].replace(
                "monitor-meta-r01", "monitor-meta-r02"
            )
            representation["sha256"] = record["sha256"]
    MONITOR_TARGET.mkdir(parents=True, exist_ok=True)
    target_manifest_path = MONITOR_TARGET / "monitor-meta-r02.manifest.json"
    target_manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    records.append(
        {
            "source": canonical_public_source(source_manifest_path, source_public_root),
            "target": target_manifest_path.relative_to(REPO_ROOT).as_posix(),
            "sourceBytes": source_manifest_path.stat().st_size,
            "optimizedBytes": target_manifest_path.stat().st_size,
            "savedBytes": source_manifest_path.stat().st_size - target_manifest_path.stat().st_size,
            "sha256": sha256(target_manifest_path),
        }
    )
    return records


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-public-root",
        type=Path,
        required=True,
        help="Public root containing immutable monitor-meta/r01 and startup-splash/r01 sources.",
    )
    return parser.parse_args()


def main() -> None:
    source_public_root = parse_args().source_public_root.resolve()
    splash_source = (
        source_public_root
        / "assets"
        / "runtime"
        / "ui"
        / "startup-splash"
        / "r01"
        / "llm-corpora-startup-splash-r01.jpg"
    )
    records = optimize_monitor(source_public_root)
    records.append(encode_webp(splash_source, SPLASH_TARGET, source_public_root))
    source_bytes = sum(record["sourceBytes"] for record in records)
    optimized_bytes = sum(record["optimizedBytes"] for record in records)
    report = {
        "schemaVersion": 1,
        "revision": "static-webp-r02",
        "codec": {"format": "webp", "quality": WEBP_QUALITY, "method": 6},
        "qualityGate": {"minimumPsnrDb": MINIMUM_PSNR_DB},
        "summary": {
            "files": len(records),
            "sourceBytes": source_bytes,
            "optimizedBytes": optimized_bytes,
            "savedBytes": source_bytes - optimized_bytes,
            "savedPercent": round((1 - optimized_bytes / source_bytes) * 100, 3),
        },
        "files": records,
    }
    OPTIMIZATION_REPORT.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(report["summary"], indent=2))


if __name__ == "__main__":
    main()
