"""Independently verify the reference-faithful Facility Tile Atlas R04 package."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R02_VERIFIER_PATH = SCRIPT_DIR / "verify_facility_tile_atlas_r02.py"


def load_r02_verifier():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r02_verifier", R02_VERIFIER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R02 verifier: {R02_VERIFIER_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


verifier = load_r02_verifier()

FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
REAR_FRAMES = (
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
)
HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM = 0.03


def configure_r04() -> None:
    package_revision = "facility-tile-atlas-r04"
    public_revision = "r04"
    public_root = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / public_revision
    source_root = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / package_revision
    verifier.SCRIPT_PATH = SCRIPT_PATH
    verifier.PACKAGE_REVISION = package_revision
    verifier.PUBLIC_REVISION = public_revision
    verifier.ATLAS_COLUMNS = 4
    verifier.ATLAS_ROWS = 4
    verifier.BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r04.py"
    verifier.PUBLIC_ROOT = public_root
    verifier.SOURCE_ROOT = source_root
    verifier.MANIFEST_PATH = public_root / "facility-tile-atlas-r04.manifest.json"
    verifier.VALIDATION_PATH = public_root / "facility-tile-atlas-r04.technical-validation.json"
    verifier.DESIGN_ANCHOR_PATH = source_root / "facility-tile-atlas-r04.design-anchor.md"
    verifier.BLEND_PATH = source_root / "facility-tile-atlas-r04.blend"
    verifier.FRAME_NAMES = FRAME_NAMES
    verifier.FLOOR_FRAMES = FRAME_NAMES[:3]
    verifier.REAR_FRAMES = REAR_FRAMES
    verifier.BOUNDARY_FRAMES = REAR_FRAMES + verifier.FRONT_FRAMES
    verifier.SURFACE_OWNERSHIP = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(verifier.FRONT_FRAMES)},
    }


if __name__ == "__main__":
    configure_r04()
    verifier.main()
    validation = json.loads(verifier.VALIDATION_PATH.read_text(encoding="utf-8"))
    measured_ratio = validation.get("measured", {}).get("homePixelMetrics", {}).get(
        "maximumFrontCoolSpeckleRatio"
    )
    if not isinstance(measured_ratio, (int, float)) or measured_ratio > HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM:
        raise SystemExit(
            f"R04 home front cool-speckle ratio {measured_ratio!r} exceeds "
            f"{HOME_FRONT_COOL_SPECKLE_RATIO_MAXIMUM}."
        )
