"""Issue a non-destructive verdict sheet for the strict r02 containment test."""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
REVIEW = ROOT / "work/review/reference"
DRAFT = ROOT / "work/drafts/reference"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    for name in (["arialbd.ttf", "DejaVuSans-Bold.ttf"] if bold else ["arial.ttf", "DejaVuSans.ttf"]):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def verdict_sheet(multiplier: int) -> Path:
    source = REVIEW / f"research-seat-angular-l-desk_0deg_scale_r02_{multiplier}x.png"
    destination = REVIEW / f"research-seat-angular-l-desk_0deg_scale_r03_{multiplier}x.png"
    image = Image.open(source).convert("RGB")
    d = ImageDraw.Draw(image)
    s = multiplier
    # Cover r02's mechanical-pass summary: r03 reports the whole gate result.
    d.rectangle((408*s, 128*s, 798*s, 334*s), fill=(20, 27, 36))
    d.rectangle((0, 346*s, 800*s, 456*s), fill=(20, 27, 36))
    red = (244, 111, 103)
    white = (235, 243, 249)
    pale = (186, 202, 215)
    d.text((430*s, 150*s), "STRICT CONTAINMENT: PASS", font=font(16*s, True), fill=(118, 211, 166))
    d.text((430*s, 181*s), "SCALE GATE: HOLD — NOT APPROVED", font=font(16*s, True), fill=red)
    lines = [
        "r09 can fit only at 38×20px (1× runtime).",
        "That preserves the no-protrusion rule, but is too small",
        "to validate desk/leg/drawer readability beside an 80px character.",
        "Cause: current structural prototype is a product-perspective view,",
        "not the approved 2:1 isometric render geometry.",
        "No scale or origin is approved by this review.",
    ]
    for i, line in enumerate(lines):
        d.text((430*s, (215 + 16*i)*s), line, font=font(10*s), fill=pale)
    d.text((42*s, 366*s), "Verdict: strict 2×1 containment is mechanically achievable only by excessive reduction; 0° runtime scale remains unapproved.", font=font(13*s), fill=white)
    d.text((42*s, 393*s), "Required next decision: accept this compact runtime size, or revise the production 0° render/projection while retaining r09's already approved structure.", font=font(11*s), fill=pale)
    d.text((42*s, 418*s), "No furniture geometry was changed. Material, final origin, real 90°, chair and seated pose remain unresolved.", font=font(11*s), fill=pale)
    image.save(destination, quality=95)
    return destination


outputs = [verdict_sheet(1), verdict_sheet(3)]
metadata = DRAFT / "research-seat-angular-l-desk_0deg_scale_r03.metadata.yaml"
metadata.write_text("""asset: reference/research-seat-0deg-scale-calibration
status: review
revision: r03
operation: deterministic-scale-gate-verdict-annotation
derived_from:
  - research-seat-angular-l-desk_0deg_scale_r02
  - research-seat-angular-l-desk_structural-anchor_r01
hard_rule:
  all opaque furniture silhouette pixels including the tabletop must remain inside 0-degree logical footprint [2,1]; any visual protrusion is prohibited
mechanical_containment:
  result: pass
  uniform_source_scale: 0.0358
  placed_silhouette_px_at_1x: [38, 20]
  alpha_containment_violations: 0
scale_gate_result: hold-not-approved
reason: current r09 product-perspective structural prototype requires excessive reduction to meet whole-silhouette containment and cannot validate runtime readability beside the 80px character
unresolved:
  - user-0deg-runtime-scale-decision
  - approved-2-to-1-isometric-production-render
  - final-phaser-origin
  - actual-90-degree-view
  - chair-placement
  - seated-pose
known_limitations:
  - r02 uses a conservative manually traced component envelope; it is not a final runtime alpha extraction
  - structural r01 was not changed
outputs:
""" + "\n".join(f"  - path: {p}\n    sha256: {sha(p)}" for p in outputs) + "\n", encoding="utf-8")
print("\n".join(f"{p}: {sha(p)}" for p in outputs + [metadata]))
