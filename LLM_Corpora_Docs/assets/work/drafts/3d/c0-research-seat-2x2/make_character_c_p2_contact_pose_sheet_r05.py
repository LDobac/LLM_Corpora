"""Create the corrected r05 combined-validation review sheet."""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPORT = HERE / "c0-research-seat_2x2-character-contact-pose-combined_r05.json"
OUT_DIR = HERE.parents[2] / "review" / "3d" / "c0-research-seat-2x2"
OUTPUT = OUT_DIR / "c0-research-seat_2x2-character-contact-pose-combined-review_r05.png"


def font(size, bold=False):
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / ("seguisb.ttf" if bold else "segoeui.ttf")), size)


def label(draw, xy, value, size=16, color="#e9f3f8", bold=False):
    draw.text(xy, str(value), font=font(size, bold), fill=color)


def subject(path, maximum):
    image = Image.open(path).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    image = image.crop(bbox) if bbox else image
    image.thumbnail(maximum, Image.Resampling.LANCZOS)
    return image


def exact_height(path, height=80):
    image = Image.open(path).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    image = image.crop(bbox) if bbox else image
    width = max(1, round(image.width * height / image.height))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def main():
    data = json.loads(REPORT.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    canvas = Image.new("RGB", (1800, 1320), "#0b1721")
    draw = ImageDraw.Draw(canvas)
    white, muted, cyan, green, orange, red = "#e9f3f8", "#9bb1bf", "#68c7e8", "#50e3ae", "#ffba49", "#ff7272"

    label(draw, (48, 28), "C0 2x2 · P2 CORRECTED COMBINED VALIDATION r05", 32, white, True)
    label(draw, (48, 74), "STRICT INFEASIBLE WITHIN DECLARED SEARCH BOUNDS · BLOCKED / UNAPPROVED", 20, red, True)
    label(draw, (48, 110), "Fresh clone per candidate · immutable winner · serialized reload · exact rigid invariant", 16, cyan)

    for index, (title, path) in enumerate((("0° corrected winner", HERE / data["outputs"]["render_0deg"]),
                                           ("90° exact rigid equivalent", HERE / data["outputs"]["render_90deg"]))):
        x0 = 44 + index * 650
        draw.rounded_rectangle((x0, 150, x0 + 620, 720), 16, fill="#112632", outline="#315b70", width=2)
        label(draw, (x0 + 22, 170), title, 21, white, True)
        picture = subject(path, (570, 455))
        canvas.paste(picture, (x0 + (620 - picture.width) // 2, 215 + (445 - picture.height) // 2), picture)
        collision = data["rigid_invariance"]["exact_clone_both_sides"]["0e+00"]
        count = collision["0deg" if index == 0 else "90deg_exact_clone_both"]["object_pair_count"]
        triangles = collision["0deg" if index == 0 else "90deg_exact_clone_both"]["triangle_pair_count"]
        label(draw, (x0 + 22, 674), f"unwanted chair pairs: {count} / triangle pairs: {triangles}", 17, red, True)

    draw.rounded_rectangle((1344, 150, 1756, 720), 16, fill="#112632", outline="#315b70", width=2)
    label(draw, (1368, 170), "SIMULTANEOUS GATES", 21, white, True)
    gates = data["simultaneous_blocker_pass"]
    gate_rows = (("chair intersections zero", gates["chair_intersections_zero"]),
                 ("both hands reach", gates["both_hand_reach"]),
                 ("unit scale ±1e-5", gates["unit_scale"]),
                 ("pelvis / back contact", gates["pelvis_seat_back_contacts"]),
                 ("both feet / floor", gates["both_feet_floor"]),
                 ("ALL", gates["all"]))
    y = 224
    for title, passed in gate_rows:
        label(draw, (1368, y), title, 16, white, title == "ALL")
        label(draw, (1680, y), "PASS" if passed else "FAIL", 16, green if passed else red, True)
        y += 46
    pose = data["winner"]["parameters"]
    label(draw, (1368, 520), "CORRECTED WINNER", 15, muted, True)
    label(draw, (1368, 550), f"root X {pose['root_X_BU']:+.3f} BU", 17, white)
    label(draw, (1368, 580), f"pelvis yaw {pose['pelvis_yaw_deg']:+d}°", 17, white)
    label(draw, (1368, 624), "rigid direction", 15, muted, True)
    label(draw, (1368, 652), "5 → 5 · 246 → 246", 17, green, True)

    draw.rounded_rectangle((44, 750, 1110, 1110), 16, fill="#112632", outline="#315b70", width=2)
    label(draw, (68, 770), "CORRECTED CONTACT / COLLISION / REACH", 22, white, True)
    contacts = data["strict_required_contacts"]
    left = contacts["leg_unit_scale_feasibility"]["L"]
    right = contacts["leg_unit_scale_feasibility"]["R"]
    reach = data["hands_reach"]
    collision = data["chair_collision"]
    rows = (("pelvis-seat gap", f"{contacts['fresh_pose_contacts']['pelvis_seat_gap_BU']:+.12f} BU", green),
            ("back-backrest gap", f"{contacts['fresh_pose_contacts']['back_backrest_gap_BU']:+.12f} BU", green),
            ("raw analytic foot residual L / R", f"{left['analytic_minimum_floor_gap_BU']:+.12f} / {right['analytic_minimum_floor_gap_BU']:+.12f} BU", red),
            ("r04 quantized-bound reproduction", f"+{contacts['r04_accepted_bound_reproduction']['L']['quantized_input_recomputed_BU']:.12f} BU", cyan),
            ("workpoint delta", str(reach["delta_from_r02_workpoint_0deg"]), cyan),
            ("reach margins L / R", f"{reach['margin_BU']['L']:+.12f} / {reach['margin_BU']['R']:+.12f} BU", green),
            ("chair residual", f"{collision['object_pair_count']} pairs / {collision['triangle_pair_count']} triangle pairs", red),
            ("ALL", "FAIL · two independent blockers", red))
    y = 820
    for title, value, color in rows:
        label(draw, (68, y), title, 16, muted)
        label(draw, (520, y), value, 16, color, True)
        y += 34

    draw.rounded_rectangle((1140, 750, 1756, 1110), 16, fill="#17232d", outline="#3d705a", width=2)
    label(draw, (1164, 770), "LIFECYCLE / PROVENANCE", 22, white, True)
    lifecycle = data["lifecycle_validation"]
    checks = (("template → fresh clone", lifecycle["unit_template_vs_unmodified_fresh_clone"]["within_1e-6_BU"]),
              ("winner → fresh reconstruction", lifecycle["winner_moment_vs_fresh_parameter_reconstruction"]["within_1e-6_BU"]),
              ("fresh → serialized reload", lifecycle["fresh_reconstruction_vs_serialized_reloaded_diagnostic"]["within_1e-6_BU"]),
              ("exact rigid clone", data["rigid_invariance"]["exact_clone_pair_and_triangle_invariant_pass"]),
              ("canonical 0° / 90° furniture", data["rigid_invariance"]["canonical_pair_and_triangle_invariant_pass"]),
              ("25-submesh 1e-6 contract", data["rigid_invariance"]["canonical_furniture_contract"]["pass"]))
    y = 820
    for title, passed in checks:
        label(draw, (1164, y), title, 16, white)
        label(draw, (1660, y), "PASS" if passed else "FAIL", 16, green if passed else red, True)
        y += 36
    label(draw, (1164, 1048), "r03: HISTORICAL INVALID · DO NOT REUSE", 15, orange, True)
    label(draw, (1164, 1074), "r04 audit accepted · r05 corrected authority", 14, muted)

    label(draw, (48, 1140), "ACTUAL SIZE · CHARACTER ALPHA BBOX HEIGHT = 80 PX", 18, white, True)
    x = 64
    for title, path in (("0°", HERE / data["outputs"]["character_only_0deg"]),
                        ("90°", HERE / data["outputs"]["character_only_90deg"])):
        tiny = exact_height(path, 80)
        draw.rectangle((x - 6, 1180, x + tiny.width + 6, 1272), outline="#315b70", width=1)
        canvas.paste(tiny, (x, 1186), tiny)
        label(draw, (x, 1278), title, 14, muted, True)
        x += 150
    label(draw, (400, 1188), "VALID OPTIONS: close/defer P2 under current rules, or reopen P1 structure/envelope for a new combined validation.", 16, orange, True)
    label(draw, (400, 1228), "4B-only and contact-relaxation-only cannot remove both independent blockers.", 16, white)
    label(draw, (400, 1268), "No P1 / 4B / 4C / C0 / R2 / catalog / approval authority changed.", 15, muted)

    canvas.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    main()

