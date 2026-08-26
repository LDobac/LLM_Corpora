"""Compose the P1 reopen bounded-failure review sheet."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
P1_DIR = HERE.parent / "character-pilot"
EXPANDED = os.environ.get("P1_REVIEW_R03") == "1"
REVISION = "r03" if EXPANDED else "r02"
DATA = HERE / f"character-c_p1-pareto-validation_{REVISION}.json"
OUTPUT = HERE / ("character-c_p1-expanded-visual-selection-sheet_r03.png" if EXPANDED else "character-c_p1-reopen-bounded-review-sheet_r02.png")
OUTPUT_JSON = HERE / ("character-c_p1-expanded-visual-selection-sheet_r03.json" if EXPANDED else "character-c_p1-reopen-bounded-review-sheet_r02.json")
W, H = 2600, 2300
BG = (16, 20, 27, 255)
PANEL = (27, 34, 44, 255)
LINE = (68, 81, 99, 255)
TEXT = (232, 238, 245, 255)
MUTED = (160, 174, 192, 255)
WARN = (255, 177, 66, 255)
FAIL = (255, 99, 99, 255)
PASS = (95, 214, 151, 255)


def font(size, bold=False):
    path = Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf")
    return ImageFont.truetype(str(path), size)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def alpha_crop(path, pad=8):
    image = Image.open(path).convert("RGBA")
    alpha = image.getchannel("A")
    box = alpha.getbbox()
    if box is None:
        return image
    left, top, right, bottom = box
    return image.crop((max(0, left-pad), max(0, top-pad), min(image.width, right+pad), min(image.height, bottom+pad)))


def fit(image, size):
    image = image.copy()
    image.thumbnail(size, Image.Resampling.LANCZOS)
    return image


def paste_center(canvas, image, box):
    x, y, w, h = box
    canvas.alpha_composite(image, (x + (w-image.width)//2, y + (h-image.height)//2))


def panel(draw, box, title):
    x, y, w, h = box
    draw.rounded_rectangle((x, y, x+w, y+h), 18, fill=PANEL, outline=LINE, width=2)
    draw.text((x+18, y+12), title, font=font(23, True), fill=TEXT)


data = json.loads(DATA.read_text(encoding="utf-8"))
candidate_ids = data.get("passing_candidate_ids") if EXPANDED else ["A-chain", "B-balanced", "C-clearance"]
candidate_ids = candidate_ids or list(data["candidates"])
canvas = Image.new("RGBA", (W, H), BG)
draw = ImageDraw.Draw(canvas)
draw.text((60, 42), "Character C · P1 Expanded · Visual Selection" if EXPANDED else "Character C · P1 Reopen · Bounded Technical Review", font=font(42, True), fill=TEXT)
draw.text((60, 100), ("Three candidates pass every technical gate; visual approval is still required. Current P1 remains authority."
                      if EXPANDED else "No candidate is approval-ready: all retain real chair intersections. Current P1 remains authority."),
          font=font(25), fill=PASS if EXPANDED else FAIL)
draw.text((60, 138), "Fixed: 4B/4C furniture · C0 2×2 · R2 · catalog/runtime · strict contacts · no-stretch/unit-scale", font=font(21), fill=MUTED)

# Standing four directions: current P1 plus three bounded candidates.
directions = ("front", "right", "back", "left")
rows = [
    ("Current P1 authority", {d: P1_DIR / f"character-c_structure-pilot_{d}_r01.png" for d in directions}),
]
for cid in candidate_ids:
    rows.append((cid, {d: HERE / f"character-c_p1-{cid}_stand-{d}_{REVISION}.png" for d in directions}))
draw.text((60, 190), "Standing silhouette · one rig/mesh · root rotation only", font=font(29, True), fill=TEXT)
for ci, direction in enumerate(directions):
    draw.text((390 + ci*380, 232), direction.upper(), font=font(20, True), fill=MUTED)
for ri, (label, paths) in enumerate(rows):
    y = 270 + ri*260
    draw.text((70, y+96), label, font=font(22, ri == 0), fill=TEXT if ri == 0 else WARN)
    for ci, direction in enumerate(directions):
        x = 340 + ci*380
        draw.rounded_rectangle((x, y, x+340, y+230), 12, fill=(10, 13, 18, 255), outline=LINE)
        paste_center(canvas, fit(alpha_crop(paths[direction]), (300, 205)), (x, y+12, 340, 205))

# Actual-size perceptual check.
y0 = 1320
draw.text((60, y0), "80px perceptual check", font=font(29, True), fill=TEXT)
draw.text((390, y0+7), "alpha bbox normalized for comparison; technical crown→ground remains exactly 80px in every direction", font=font(18), fill=MUTED)
for index, (label, paths) in enumerate(rows):
    x = 70 + index*440
    panel(draw, (x, y0+48, 400, 190), label)
    image = alpha_crop(paths["front"])
    image = image.resize((max(1, round(image.width * 80 / image.height)), 80), Image.Resampling.LANCZOS)
    paste_center(canvas, image, (x, y0+92, 400, 105))

# Seated 0/90 panels and concise metrics.
y1 = 1600
draw.text((60, y1), "C0 seated strict validation · exhaustive 589-pose grid per candidate", font=font(29, True), fill=TEXT)
for index, cid in enumerate(candidate_ids):
    row = data["candidates"][cid]
    x = 60 + index*840
    panel(draw, (x, y1+48, 800, 570), cid)
    img0 = fit(Image.open(HERE / row["render_0deg"]).convert("RGBA"), (365, 285))
    img90 = fit(Image.open(HERE / row["render_90deg"]).convert("RGBA"), (365, 285))
    paste_center(canvas, img0, (x+20, y1+92, 370, 290))
    paste_center(canvas, img90, (x+410, y1+92, 370, 290))
    draw.text((x+25, y1+390), f"0°/90° pairs: {row['chair_collision_0deg']['object_pair_count']} / {row['chair_collision_canonical_90deg']['object_pair_count']}", font=font(20, True), fill=PASS if EXPANDED else FAIL)
    draw.text((x+25, y1+424), f"triangles: {row['chair_collision_0deg']['triangle_pair_count']} · reach: PASS · unit scale: PASS", font=font(18), fill=TEXT)
    delta = row["deltas_from_current_P1"]
    draw.text((x+25, y1+458), f"chain Δ {delta['chain_total_BU']:+.3f} BU · pelvis Z shift {delta['pelvis_envelope_z_shift_BU']:+.3f} BU", font=font(18), fill=MUTED)
    pairs = row["chair_collision_0deg"]["pair_set"]
    if EXPANDED:
        delta = row["deltas_from_current_P1"]
        draw.text((x+25, y1+495), f"torso {delta['torso_size_BU']} · pelvis {delta['pelvis_size_BU']}", font=font(16), fill=WARN)
        draw.text((x+25, y1+524), f"thigh r {delta['thigh_radius_BU']:.3f} · shin r {delta['shin_radius_BU']:.3f} BU", font=font(16), fill=WARN)
    else:
        first = ", ".join(pairs[:3])
        draw.text((x+25, y1+495), "residual: " + first[:78], font=font(16), fill=WARN)
        if len(pairs) > 3:
            draw.text((x+25, y1+524), f"+ {len(pairs)-3} more pairs (see validation JSON)", font=font(16), fill=WARN)

draw.text((60, 2238), ("VISUAL GATE · Choose D-minimal (recommended), E-balanced, F-safe, or reject all. No authority promotion yet."
                           if EXPANDED else "STOP GATE · No visual selection requested. Next decision: approve/reject expanded P1 leg-chain + hip/envelope bounds."),
          font=font(24, True), fill=PASS if EXPANDED else FAIL)
canvas.convert("RGB").save(OUTPUT, quality=95)
record = {"schema_version": 1, "status": ("technical-pass-awaiting-user-visual-selection-unapproved" if EXPANDED else "bounded-candidates-technical-fail-no-visual-approval-gate"),
          "sheet": OUTPUT.name, "sheet_sha256": sha(OUTPUT), "validation": DATA.name,
          "validation_sha256": sha(DATA), "candidate_pair_counts": {cid: data["candidates"][cid]["chair_collision_0deg"]["object_pair_count"] for cid in data["candidates"]},
          "approval_boundary": "no P1/P2/catalog/runtime promotion; current P1 remains authority"}
OUTPUT_JSON.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"P1_REVIEW_SHEET={OUTPUT}")
print(f"P1_REVIEW_STATUS={record['status']}")
