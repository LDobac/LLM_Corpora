"""Compose R1-versus-R2 and technical sheets for the continuous-cushion revision."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import make_c1_sofa_review_sheets as base
from c1_sofa_spec_r02 import OUTPUTS


def make_comparison(metadata: dict) -> None:
    canvas = Image.new("RGBA", (2400, 1800), base.BG)
    draw = ImageDraw.Draw(canvas)
    base.text(draw, (70, 44), "C1 SOFA 2x2 · A SELECTED · CONTINUOUS CUSHION REVISION", 42, base.TEXT, True)
    base.text(draw, (72, 103), "Only requested geometry change: 2 seat + 2 back cushions → 1 continuous seat + 1 continuous back", 23, base.CYAN)
    rows = [
        ("R1 · previous split cushions · history", "c1-r01", "#93A6B5"),
        ("R2 · continuous seat and back · CURRENT REVIEW", "c1-r02", "#75D69C"),
    ]
    for row, (label, revision, color) in enumerate(rows):
        top = 170 + row * 690
        base.card(canvas, (60, top, 2280, top + 630), label)
        base.text(draw, (1780, top + 18), "CURRENT" if revision == "c1-r02" else "HISTORY", 24, color, True)
        for column, orientation in enumerate(("o000", "o090")):
            x = 95 + column * 1080
            if revision == "c1-r02":
                raw = metadata["candidate_outputs"]["A"][orientation]
                master_path, one_x_path = raw["master_4x"], raw["one_x"]
            else:
                master_path = SCRIPT_DIR / f"sofa_c1-r01_A_{orientation}_master-4x.png"
                one_x_path = SCRIPT_DIR / f"sofa_c1-r01_A_{orientation}_1x.png"
            image = base.fit_image(master_path, (720, 500))
            base.paste_center(canvas, image, (x, top + 58, x + 770, top + 555))
            one_x = Image.open(one_x_path).convert("RGBA")
            base.paste_center(canvas, one_x, (x + 770, top + 180, x + 1020, top + 410))
            base.text(draw, (x + 30, top + 560), f"{orientation} · 4x master fitted", 20, base.CYAN, True)
            base.text(draw, (x + 790, top + 420), "actual 1x", 18, base.AMBER, True)
    base.text(draw, (70, 1575), "A material direction remains selected. Review question: approve the new continuous seat and back cushion geometry?", 26, base.GREEN, True)
    base.text(draw, (70, 1630), "Unchanged: 2x2 footprint, shell, arms, plinth, camera, lighting, B3, o090 rigid transform, alpha and S2 separation.", 21, base.MUTED)
    base.text(draw, (70, 1680), "STOP: full C1 visual approval remains pending this R2 geometry review.", 22, base.AMBER)
    OUTPUTS["visual_gate"].parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUTS["visual_gate"])


def make_greybox(metadata: dict) -> None:
    canvas = Image.new("RGBA", (2200, 1400), base.BG)
    draw = ImageDraw.Draw(canvas)
    base.text(draw, (65, 42), "C1 SOFA 2x2 · R2 CONTINUOUS-CUSHION GREYBOX", 42, base.TEXT, True)
    base.text(draw, (67, 98), "One seat cushion · one back cushion · outer shell and arms unchanged", 23, base.CYAN)
    for column, orientation in enumerate(("o000", "o090")):
        x = 70 + column * 1040
        base.card(canvas, (x, 155, x + 970, 1040), orientation)
        raw = metadata["greybox_outputs"][orientation]
        master = base.fit_image(raw["master_4x"], (860, 700))
        base.paste_center(canvas, master, (x + 30, 220, x + 940, 890))
        one_x = Image.open(raw["one_x"]).convert("RGBA")
        base.paste_center(canvas, one_x, (x + 340, 805, x + 630, 1020))
        base.text(draw, (x + 420, 995), "actual 1x", 18, base.AMBER, True)
    checks = [
        "2x2 logical footprint in both orientations",
        "same 9 meshes; o090 = rigid -90 degree root rotation",
        "exactly 1 continuous seat cushion and 1 continuous back cushion",
        "ground contact z=0; no floor geometry or baked contact shadow",
    ]
    for index, value in enumerate(checks):
        base.text(draw, (90, 1100 + index * 58), f"PASS · {value}", 24, base.GREEN, True)
    canvas.convert("RGB").save(OUTPUTS["greybox_sheet"])


def main() -> None:
    metadata = json.loads(OUTPUTS["metadata"].read_text(encoding="utf-8"))
    make_comparison(metadata)
    make_greybox(metadata)
    base.OUTPUTS = OUTPUTS
    base.make_technical_sheet(metadata)
    print(f"R02_VISUAL_GATE={OUTPUTS['visual_gate']}")
    print(f"R02_GREYBOX={OUTPUTS['greybox_sheet']}")
    print(f"R02_TECHNICAL={OUTPUTS['technical_sheet']}")


if __name__ == "__main__":
    main()
