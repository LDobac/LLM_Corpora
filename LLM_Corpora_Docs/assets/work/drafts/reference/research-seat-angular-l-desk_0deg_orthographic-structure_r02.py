"""Reframe r01's deterministic orthographic render without changing geometry."""
from __future__ import annotations

import importlib.util
from pathlib import Path

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
R01 = Path(__file__).with_name("research-seat-angular-l-desk_0deg_orthographic-structure_r01.py")
spec = importlib.util.spec_from_file_location("orthographic_r01", R01)
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load r01 renderer")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
# Preserve r01. r02 changes only the neutral canvas framing; all floor-space
# coordinates, z values, support dimensions and projection equations are r01's.
module.OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r02.png"
module.META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r02.metadata.yaml"
module.ORIGIN = (420, 180)
module.SIZE = (1024, 820)
module.main()
metadata = module.META
content = metadata.read_text(encoding="utf-8")
content = content.replace("revision: r01", "revision: r02", 1)
content = content.replace("deterministic-2to1-orthographic-structural-verification-render", "deterministic-2to1-orthographic-structural-verification-render-reframed", 1)
content += "reframing:\n  derived_from: r01\n  changed: neutral-validation-background-framing-only\n  geometry_camera_and_measurements: unchanged\n"
metadata.write_text(content, encoding="utf-8")
print(f"render={module.OUT}\nrender_sha256={module.sha(module.OUT)}\nmetadata={metadata}\nmetadata_sha256={module.sha(metadata)}")
