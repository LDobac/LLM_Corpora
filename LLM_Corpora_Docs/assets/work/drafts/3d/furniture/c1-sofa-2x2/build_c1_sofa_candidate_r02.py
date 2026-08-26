"""Run the preserved R1 builder with the isolated R2 continuous-cushion spec."""

from __future__ import annotations

import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import build_c1_sofa_candidates as builder
import c1_sofa_spec_r02 as spec


for name in (
    "ASSETS_ROOT", "BEVEL", "CAMERA", "COMPONENTS", "FOOTPRINT",
    "GREYBOX_MATERIALS", "LOOKDEV_DIR", "MATERIAL_CANDIDATES", "NOT_APPROVED",
    "OUTPUTS", "PROPOSED_CATALOG_ID", "REVISION", "SHADOW_S2", "STATUS",
):
    setattr(builder, name, getattr(spec, name))


if __name__ == "__main__":
    builder.main()
