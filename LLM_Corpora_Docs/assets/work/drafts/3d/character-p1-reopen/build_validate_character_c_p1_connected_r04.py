"""Build the user-requested G-connected-human successor candidate.

This wrapper selects the isolated r04 path in the preserved Pareto validator.
It does not alter or promote the approved P1, the closed r03 candidates, the
catalog, or runtime assets.
"""
from __future__ import annotations

import os
from pathlib import Path


HERE = Path(__file__).resolve().parent
os.environ["P1_CONNECTED_R04"] = "1"
source = HERE / "build_validate_character_c_p1_pareto_r02.py"
exec(compile(source.read_text(encoding="utf-8"), str(source), "exec"))
