"""Create a deterministic contact sheet for visual review of R10 frames."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r10.py"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r10"
OUTPUT_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.review-sheet.png"
INDEX_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.review-sheet.json"
FRAME_SIZE = 160

ROWS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("home", ("floor-a", "floor-b", "floor-cable", "rear-wall-x", "rear-wall-y", "rear-window-y-left", "rear-window-y-right")),
    ("starter-office", ("floor-a", "floor-b", "floor-cable", "rear-wall-x", "rear-wall-y", "rear-window-y-left", "rear-window-y-right")),
    ("expansion-office", ("floor-a", "floor-b", "floor-cable", "rear-wall-x", "rear-wall-y", "rear-window-y-left", "rear-window-y-right")),
    ("data-center", ("floor-a", "floor-b", "floor-cable", "rear-wall-x", "rear-wall-y", "rear-window-y-left", "rear-window-y-right")),
    ("ocean-facility", (
        "floor-a", "floor-b", "floor-cable", "rear-wall-y",
        "rear-window-y-ocean-porthole-left", "rear-window-y-ocean-porthole-right",
        "rear-window-y-ocean-oval-left", "rear-window-y-ocean-oval-right",
        "rear-window-y-ocean-observation-left", "rear-window-y-ocean-observation-right",
    )),
    ("space-facility", (
        "floor-a", "floor-b", "floor-cable", "rear-wall-y",
        "rear-window-y-space-angular-left", "rear-window-y-space-angular-right",
        "rear-window-y-space-round-left", "rear-window-y-space-round-right",
        "rear-window-y-space-panoramic-left", "rear-window-y-space-panoramic-right",
    )),
)


def load_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r10_review_builder", BUILD_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R10 builder helpers: {BUILD_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> None:
    builder = load_builder()
    columns = max(len(frames) for _visual_key, frames in ROWS)
    width = columns * FRAME_SIZE
    height = len(ROWS) * FRAME_SIZE
    # Mid-value checkerboard makes both transparent silhouettes and near-black
    # space windows legible without altering the source frame pixels.
    output = bytearray(width * height * 4)
    for y in range(height):
        for x in range(width):
            checker = 38 if ((x // 16) + (y // 16)) % 2 == 0 else 52
            offset = (y * width + x) * 4
            output[offset:offset + 4] = bytes((checker, checker, checker, 255))

    cells: list[dict[str, object]] = []
    for row, (visual_key, frame_names) in enumerate(ROWS):
        for column, frame_name in enumerate(frame_names):
            source_path = SOURCE_ROOT / "frames-1x" / f"{visual_key}__{frame_name}_1x.png"
            source_width, source_height, source = builder.r04.read_rgba8_png(source_path)
            if (source_width, source_height) != (FRAME_SIZE, FRAME_SIZE):
                raise RuntimeError(f"Unexpected review frame dimensions: {source_path}")
            for source_y in range(FRAME_SIZE):
                for source_x in range(FRAME_SIZE):
                    source_offset = (source_y * FRAME_SIZE + source_x) * 4
                    alpha = source[source_offset + 3]
                    if alpha == 0:
                        continue
                    target_x = column * FRAME_SIZE + source_x
                    target_y = row * FRAME_SIZE + source_y
                    target_offset = (target_y * width + target_x) * 4
                    inverse = 255 - alpha
                    for channel in range(3):
                        output[target_offset + channel] = (
                            source[source_offset + channel] * alpha
                            + output[target_offset + channel] * inverse
                            + 127
                        ) // 255
                    output[target_offset + 3] = 255
            cells.append({
                "visualKey": visual_key,
                "frameName": frame_name,
                "column": column,
                "row": row,
                "x": column * FRAME_SIZE,
                "y": row * FRAME_SIZE,
                "width": FRAME_SIZE,
                "height": FRAME_SIZE,
            })

    builder.r04.write_rgba8_png(OUTPUT_PATH, width, height, output)
    INDEX_PATH.write_text(json.dumps({
        "schemaVersion": "1.0.0",
        "recordType": "facility-tile-atlas-r10-review-sheet",
        "image": OUTPUT_PATH.name,
        "dimensions": [width, height],
        "frameSize": FRAME_SIZE,
        "cells": cells,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": "pass",
        "reviewSheet": str(OUTPUT_PATH),
        "reviewIndex": str(INDEX_PATH),
        "dimensions": [width, height],
        "cells": len(cells),
    }, indent=2), flush=True)


if __name__ == "__main__":
    main()
