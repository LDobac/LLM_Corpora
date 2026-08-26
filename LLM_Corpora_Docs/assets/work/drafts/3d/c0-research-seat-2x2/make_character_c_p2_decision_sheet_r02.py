"""Render the diagnostic-only P2 quantitative decision sheet."""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPORT = HERE / "c0-research-seat_2x2-character-contact-decision_r02.json"
OUT_DIR = HERE.parents[2] / "review" / "3d" / "c0-research-seat-2x2"
OUTPUT = OUT_DIR / "c0-research-seat_2x2-character-contact-decision_r02.png"

def font(size, bold=False):
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / ("seguisb.ttf" if bold else "segoeui.ttf")), size)

def text(draw, xy, value, size=16, color="#e9f3f8", bold=False):
    draw.text(xy, str(value), font=font(size, bold), fill=color)

def main():
    d = json.loads(REPORT.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    im = Image.new("RGB", (1800, 1420), "#0b1721")
    draw = ImageDraw.Draw(im)
    white, muted, cyan, green, orange, red = "#e9f3f8", "#9bb1bf", "#68c7e8", "#50e3ae", "#ffba49", "#ff7272"
    text(draw, (48, 30), "C0 2×2 · P2 QUANTITATIVE DECISION DIAGNOSTIC r02", 34, white, True)
    text(draw, (48, 78), "DIAGNOSTIC ONLY · BLOCKED / UNAPPROVED · NO OPTION APPLIED", 20, red, True)
    text(draw, (48, 116), "Canonical C0: centers [0.960,0.896] / [0.896,1.040] · rearward 0.614 BU · transform [y,2-x,z]", 17, cyan)

    draw.rounded_rectangle((40, 160, 1135, 1260), 16, fill="#112632", outline="#315b70", width=2)
    text(draw, (64, 180), "15 ACTUAL CHAIR INTERSECTION PAIRS", 23, white, True)
    headers = ["ID", "component", "character", "object", "min separation", "envelope"]
    xs = [64, 138, 286, 420, 790, 975]
    for x, h in zip(xs, headers): text(draw, (x, 226), h, 15, muted, True)
    y = 260
    for row in d["chair_intersection_decomposition"]["pairs"]:
        sep = row["pair_local_minimum_relative_translation"]
        shrink = row["character_envelope_uniform_contraction"]
        obj = row["furniture_object"].replace("Chair_", "")[:30]
        sep_text = f"{sep.get('direction_axis','—')} {sep.get('minimum_clear_delta_BU_at_resolution','>0.500')}"
        shrink_text = f"scale {shrink.get('maximum_passing_uniform_scale_at_resolution','<0.200')}"
        values = [row["pair_id"].replace("chair-", ""), row["chair_component"], row["character_group"], obj, sep_text, shrink_text]
        for x, value in zip(xs, values): text(draw, (x, y), value, 14, white)
        draw.line((64, y + 27, 1110, y + 27), fill="#294756", width=1)
        y += 50
    summary = d["chair_intersection_decomposition"]["family_summary"]
    y += 8
    text(draw, (64, y), "placement-only common translation", 16, muted, True)
    text(draw, (365, y), "0 resolved · 15 remain", 16, red, True)
    y += 32
    text(draw, (64, y), "pair-local furniture / pose separation", 16, muted, True)
    text(draw, (365, y), "15 / 15 local clears · combined feasibility unproven", 16, orange, True)
    y += 32
    text(draw, (64, y), "pair-local character-envelope contraction", 16, muted, True)
    text(draw, (365, y), "13 / 15 clear · chair-06 and chair-13 remain", 16, orange, True)

    draw.rounded_rectangle((1160, 160, 1760, 615), 16, fill="#112632", outline="#315b70", width=2)
    text(draw, (1184, 180), "LEFT-HAND REACH", 23, white, True)
    reach = d["left_hand_reach"]
    text(draw, (1184, 226), f"reproduced margin  {reach['reproduced_margin_BU']:+.9f} BU", 20, red, True)
    for i, option in enumerate(reach["options"]):
        yy = 278 + i * 80
        text(draw, (1184, yy), option["id"], 15, cyan, True)
        delta = option.get("minimum_delta_BU_at_analytic_resolution", option.get("minimum_total_added_reach_BU", option.get("minimum_delta_BU")))
        text(draw, (1202, yy + 27), f"minimum {delta:.9f} BU · {option['family']}", 15, white)
    sweep = reach["chair_to_desk_clearance_sweep"]
    text(draw, (1184, 526), f"rearward +0.300 → margin {sweep[-1]['reach_margin_BU']:+.9f} BU", 16, red, True)
    text(draw, (1184, 558), "More chair clearance worsens reach.", 16, orange)

    draw.rounded_rectangle((1160, 640, 1760, 1015), 16, fill="#112632", outline="#315b70", width=2)
    text(draw, (1184, 660), "UNIT-SCALE NORMALIZATION", 23, white, True)
    unit = d["unit_scale_normalization"]
    text(draw, (1184, 706), f"12 bones · max recorded scale {unit['maximum_recorded_scale']:.9f}", 17, white)
    text(draw, (1184, 738), "pass: every related local scale (1,1,1) ±1e-5", 16, green, True)
    text(draw, (1184, 782), f"pelvis-seat gap {unit['contacts_after_normalization']['pelvis_to_seat_surface_gap_BU']:+.9f}", 16, white)
    text(draw, (1184, 814), f"back-backrest gap {unit['contacts_after_normalization']['back_to_backrest_surface_gap_BU']:+.9f}", 16, white)
    text(draw, (1184, 846), f"feet-floor gap +{unit['contacts_after_normalization']['left_foot_floor_gap_BU']:.9f} BU", 18, red, True)
    text(draw, (1184, 890), f"unexpected chair pairs after normalize: {len(unit['unexpected_chair_intersections_after_normalization'])}", 17, orange, True)
    text(draw, (1184, 934), "Relaxing no-stretch / foot-floor is a policy change,", 15, muted)
    text(draw, (1184, 960), "not a physical resolution.", 15, muted)

    draw.rounded_rectangle((1160, 1040, 1760, 1260), 16, fill="#17232d", outline="#704a31", width=2)
    text(draw, (1184, 1060), "JOINT PARETO RESULT", 22, white, True)
    text(draw, (1184, 1106), "0 combined candidates verified", 20, red, True)
    text(draw, (1184, 1146), "Independent lower bounds cannot be promoted", 15, muted)
    text(draw, (1184, 1172), "as a combined P2 solution.", 15, muted)
    text(draw, (1184, 1212), "First decision: which approval domain to reopen?", 16, orange, True)

    text(draw, (48, 1302), "FIRST USER DECISION BUNDLE", 20, white, True)
    text(draw, (48, 1340), "Choose ONE:  P1 character structure/envelope  ·  4B furniture mesh + derived C0 revalidation  ·  contact/pose rules (no-stretch preserved)", 17, orange, True)
    text(draw, (48, 1375), "No P1 / 4B / 4C / C0 approval, catalog status, P2 candidate, blend, or render was changed.", 15, muted)
    im.save(OUTPUT)
    print(OUTPUT)

if __name__ == "__main__":
    main()
