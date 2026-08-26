"""Render 0/90 overlays and an exact 80px character-size review for P2 r03."""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPORT = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r03.json"
OUT_DIR = HERE.parents[2] / "review" / "3d" / "c0-research-seat-2x2"
OUTPUT = OUT_DIR / "c0-research-seat_2x2-character-contact-pose-combined-review_r03.png"

def font(size, bold=False):
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / ("seguisb.ttf" if bold else "segoeui.ttf")), size)

def text(draw, xy, value, size=16, color="#e9f3f8", bold=False):
    draw.text(xy, str(value), font=font(size, bold), fill=color)

def subject(path, maximum):
    im = Image.open(path).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    im = im.crop(bbox) if bbox else im
    im.thumbnail(maximum, Image.Resampling.LANCZOS)
    return im

def exact_height(path, height=80):
    im = Image.open(path).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    im = im.crop(bbox) if bbox else im
    width = max(1, round(im.width * height / im.height))
    return im.resize((width, height), Image.Resampling.LANCZOS)

def main():
    d = json.loads(REPORT.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    im = Image.new("RGB", (1800, 1320), "#0b1721")
    draw = ImageDraw.Draw(im)
    white, muted, cyan, green, orange, red = "#e9f3f8", "#9bb1bf", "#68c7e8", "#50e3ae", "#ffba49", "#ff7272"
    text(draw, (48, 28), "C0 2×2 · P2 CONTACT/POSE-ONLY COMBINED VALIDATION r03", 32, white, True)
    text(draw, (48, 74), "STRICT INFEASIBLE WITHIN SEARCH BOUNDS · BLOCKED / UNAPPROVED", 20, red, True)
    text(draw, (48, 110), "Unit scale preserved · no mesh/rest-length/furniture/C0/R2 change · no option applied", 16, cyan)

    renders = [("0° best residual", HERE / d["outputs"]["render_0deg"]),
               ("90° same rigid pose", HERE / d["outputs"]["render_90deg"])]
    for i, (title, path) in enumerate(renders):
        x0 = 44 + i * 650
        draw.rounded_rectangle((x0, 150, x0 + 620, 720), 16, fill="#112632", outline="#315b70", width=2)
        text(draw, (x0 + 22, 170), title, 21, white, True)
        pic = subject(path, (570, 470))
        im.paste(pic, (x0 + (620 - pic.width)//2, 215 + (450 - pic.height)//2), pic)
        count = d["direction_validation"]["actual_0deg_unexpected_pair_count" if i == 0 else "actual_90deg_unexpected_pair_count"]
        text(draw, (x0 + 22, 674), f"actual unexpected chair pairs: {count}", 17, red, True)

    draw.rounded_rectangle((1344, 150, 1756, 720), 16, fill="#112632", outline="#315b70", width=2)
    text(draw, (1368, 170), "SIMULTANEOUS GATES", 21, white, True)
    gates = d["simultaneous_blocker_pass"]
    rows = [
        ("chair intersections zero", gates["chair_intersections_zero"]),
        ("both hands reach", gates["both_hand_reach"]),
        ("unit scale ±1e-5", gates["unit_scale"]),
        ("strict contacts", gates["strict_contacts"]),
        ("ALL", gates["all"]),
    ]
    y = 224
    for label, passed in rows:
        text(draw, (1368, y), label, 17, white, label == "ALL")
        text(draw, (1680, y), "PASS" if passed else "FAIL", 17, green if passed else red, True)
        y += 52
    text(draw, (1368, 500), "best pose delta", 15, muted, True)
    pose = d["best_pose_delta"]
    text(draw, (1368, 530), f"root X {pose['root_X_BU']:+.3f} BU", 17, white)
    text(draw, (1368, 560), f"pelvis yaw {pose['pelvis_yaw_deg']:+d}°", 17, white)
    text(draw, (1368, 606), "direction result", 15, muted, True)
    text(draw, (1368, 636), "reach invariant; collisions 4 → 15", 16, orange, True)

    draw.rounded_rectangle((44, 750, 1110, 1110), 16, fill="#112632", outline="#315b70", width=2)
    text(draw, (68, 770), "STRICT CONTACT / REACH BEST RESIDUALS", 22, white, True)
    contacts = d["strict_required_contacts"]
    leg = contacts["leg_unit_scale_feasibility"]["L"]
    work = d["best_workpoint"]
    collision = d["best_collision_residual"]
    details = [
        ("pelvis-seat gap", f"{contacts['best_pose_contacts']['pelvis_seat_gap_BU']:+.9f} BU", green),
        ("back-backrest gap", f"{contacts['best_pose_contacts']['back_backrest_gap_BU']:+.9f} BU", green),
        ("unit-scale leg maximum drop", f"{leg['maximum_unit_scale_chain_drop_BU']:.9f} BU", white),
        ("required ankle drop", f"{leg['required_vertical_drop_BU']:.9f} BU", white),
        ("analytic minimum foot-floor residual", f"+{leg['analytic_minimum_floor_gap_BU']:.9f} BU", red),
        ("workpoint delta", str(work["delta_from_r02_workpoint_0deg"]), cyan),
        ("reach margins L / R", f"{work['reach_margin_BU']['L']:+.9f} / {work['reach_margin_BU']['R']:+.9f} BU", green),
        ("0° best collision residual", f"{collision['unexpected_pair_count']} pairs / {collision['triangle_overlap_pairs']} triangle pairs", red),
    ]
    y = 820
    for label, value, color in details:
        text(draw, (68, y), label, 16, muted)
        text(draw, (520, y), value, 16, color, True)
        y += 34

    draw.rounded_rectangle((1140, 750, 1756, 1110), 16, fill="#17232d", outline="#704a31", width=2)
    text(draw, (1164, 770), "DETERMINISTIC SEARCH", 22, white, True)
    s = d["search_scope"]
    search_rows = [
        f"pose: {s['pose_candidates_evaluated']} candidates",
        f"workpoint: {s['workpoint_candidates_evaluated']} candidates @ 0.010 BU",
        f"leg: {s['leg_candidates_evaluated_per_side']} / side @ 1°",
        "root X: -0.150..+0.150 BU @ 0.010",
        "pelvis yaw: -45..+45° @ 5°",
    ]
    y = 820
    for row in search_rows:
        text(draw, (1164, y), row, 16, white)
        y += 36
    text(draw, (1164, 1020), "Foot-floor relaxation was not applied.", 16, orange, True)
    text(draw, (1164, 1052), "It remains a policy change, not a solution.", 15, muted)

    text(draw, (48, 1140), "ACTUAL SIZE · CHARACTER CROWN-TO-GROUND/POSE BBOX = 80 PX", 18, white, True)
    char_paths = [("0°", HERE / d["outputs"]["character_only_0deg"]),
                  ("90°", HERE / d["outputs"]["character_only_90deg"])]
    x = 64
    for label, path in char_paths:
        tiny = exact_height(path, 80)
        draw.rectangle((x - 6, 1180, x + tiny.width + 6, 1272), outline="#315b70", width=1)
        im.paste(tiny, (x, 1186), tiny)
        text(draw, (x, 1278), label, 14, muted, True)
        x += 150
    text(draw, (400, 1190), "RESULT: no combined candidate passes chair=0, both-hand reach, unit scale, and all strict contacts together.", 17, red, True)
    text(draw, (400, 1230), "Next decision: accept contact/pose-only infeasibility and close/defer P2, or reopen one different approval domain.", 16, orange, True)
    text(draw, (400, 1270), "No P1 / 4B / 4C / C0 / R2 / catalog authority was changed.", 15, muted)
    im.save(OUTPUT)
    print(OUTPUT)

if __name__ == "__main__":
    main()
