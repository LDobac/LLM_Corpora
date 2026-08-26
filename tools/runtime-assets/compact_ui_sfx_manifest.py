#!/usr/bin/env python3
"""Create the shipping UI-SFX manifest from the immutable full library manifest."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


SOURCE_COMMIT = "cabc0d00eff37770cb5759d36795c33a53ffbdb2"
SOURCE_MANIFEST_SHA256 = "92474AED14675BA62383706EB5F15A2AB048DAACEA166E96F0611FA0BF0ED9CA"
SHIPPING_ASSETS = (
    ("zen", "press"),
    ("zen", "select"),
    ("zen", "warning"),
    ("minimal", "warning"),
    ("zen", "delete"),
    ("zen", "check"),
    ("zen", "expand"),
    ("zen", "complete"),
    ("zen", "checkout"),
)
DEFAULT_OUTPUT = (
    Path(__file__).resolve().parents[2]
    / "public/assets/runtime/audio/third-party/uisfx/v0.4.0/runtime-manifest-r01.json"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Compact the UI SFX v0.4.0 provenance manifest to shipped cues only."
    )
    parser.add_argument(
        "--source-manifest",
        type=Path,
        required=True,
        help="Immutable full upstream-manifest.json from the pinned source snapshot.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help="Compact runtime manifest target.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    source_bytes = args.source_manifest.read_bytes()
    source_sha256 = hashlib.sha256(source_bytes).hexdigest().upper()
    if source_sha256 != SOURCE_MANIFEST_SHA256:
        raise SystemExit(
            "UI SFX source manifest SHA-256 mismatch: "
            f"expected {SOURCE_MANIFEST_SHA256}, got {source_sha256}"
        )

    source = json.loads(source_bytes)
    assets_by_identity = {
        (asset["pack"], asset["cue"]): asset
        for asset in source["assets"]
    }
    missing = [identity for identity in SHIPPING_ASSETS if identity not in assets_by_identity]
    if missing:
        raise SystemExit(f"UI SFX source manifest is missing shipping assets: {missing}")

    selected_assets = [assets_by_identity[identity] for identity in SHIPPING_ASSETS]
    if len({(asset["pack"], asset["cue"]) for asset in selected_assets}) != len(SHIPPING_ASSETS):
        raise SystemExit("UI SFX shipping identities are not unique.")

    runtime_bytes = {
        extension: sum(asset["files"][extension]["bytes"] for asset in selected_assets)
        for extension in ("mp3", "ogg")
    }
    output = {
        "schemaVersion": 1,
        "runtimeRevision": "uisfx-runtime-r01",
        "version": source["version"],
        "license": source["license"],
        "source": source["source"],
        "upstream": {
            "manifestSha256": SOURCE_MANIFEST_SHA256,
            "sourceCommit": SOURCE_COMMIT,
            "libraryAssetCount": source["summary"]["assets"],
        },
        "summary": {
            "selectedAssets": len(selected_assets),
            "mp3Bytes": runtime_bytes["mp3"],
            "oggBytes": runtime_bytes["ogg"],
        },
        "assets": selected_assets,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(
        json.dumps(
            {
                "sourceBytes": len(source_bytes),
                "outputBytes": args.output.stat().st_size,
                "selectedAssets": len(selected_assets),
                "outputSha256": hashlib.sha256(args.output.read_bytes()).hexdigest().upper(),
            },
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    main()
