"""Independently verify the Facility Tile Atlas R03 successor package."""

from __future__ import annotations

import importlib.util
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
    "rear-wall-y",
    "rear-wall-y-accent",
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
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
)


def configure_r03() -> None:
    package_revision = "facility-tile-atlas-r03"
    public_revision = "r03"
    public_root = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / public_revision
    source_root = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / package_revision
    verifier.SCRIPT_PATH = SCRIPT_PATH
    verifier.PACKAGE_REVISION = package_revision
    verifier.PUBLIC_REVISION = public_revision
    verifier.ATLAS_COLUMNS = 4
    verifier.ATLAS_ROWS = 4
    verifier.BUILD_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r03.py"
    verifier.PUBLIC_ROOT = public_root
    verifier.SOURCE_ROOT = source_root
    verifier.MANIFEST_PATH = public_root / "facility-tile-atlas-r03.manifest.json"
    verifier.VALIDATION_PATH = public_root / "facility-tile-atlas-r03.technical-validation.json"
    verifier.DESIGN_ANCHOR_PATH = source_root / "facility-tile-atlas-r03.design-anchor.md"
    verifier.BLEND_PATH = source_root / "facility-tile-atlas-r03.blend"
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
    configure_r03()
    verifier.main()
