"""Deterministic technical review renderer. No furniture form is generated here."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work" / "review" / "reference" / "research-seat-footprint-calibration_r01.png"
DRAFT = ROOT / "work" / "drafts" / "reference" / "research-seat-footprint-calibration_r01.png"
FORM_C = ROOT / "references" / "characters" / "character_form_anchor_c_r01.png"
POSE_ALPHA = ROOT / "work" / "drafts" / "reference" / "character-pose-anchor_r01_alpha.png"

W, H = 2560, 1690
BG = "#101820"
PANEL = "#17232e"
GRID = "#526778"
TEXT = "#e7eef4"
MUTED = "#aabac7"
CYAN = "#57c7dd"
BLUE = "#5a8fd8"
GREEN = "#69c78b"
ORANGE = "#f0a85e"
RED = "#e77d7d"
WIRE = "#b6c7d4"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")
SOURCE_TO_RUNTIME = 80 / 554  # Approved C standing source silhouette: 554px -> 80px.


def f(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def iso(x, y, ox, oy):
    return (round(ox + (x - y) * 32), round(oy + (x + y) * 16))


def rotate(x, y, orientation):
    return (x, y) if orientation == 0 else (-y, x)


def diamond(draw, x, y, ox, oy, fill=None, outline=GRID, width=1):
    cx, cy = iso(x, y, ox, oy)
    points = [(cx, cy - 16), (cx + 32, cy), (cx, cy + 16), (cx - 32, cy)]
    draw.polygon(points, fill=fill)
    draw.line(points + [points[0]], fill=outline, width=width)
    return points


def title(draw, text, xy, size=24):
    draw.text(xy, text, font=f(size, True), fill=TEXT)


def label(draw, text, xy, size=17, color=MUTED):
    draw.text(xy, text, font=f(size), fill=color)


def line(draw, pts, color=WIRE, width=2):
    draw.line(pts, fill=color, width=width, joint="curve")


def rect_world(draw, center, size, z, orientation, ox, oy, color=WIRE, fill=None):
    cx, cy = center
    sx, sy = size[0] / 2, size[1] / 2
    world = [(cx - sx, cy - sy), (cx + sx, cy - sy), (cx + sx, cy + sy), (cx - sx, cy + sy)]
    bottom = [iso(*rotate(x, y, orientation), ox, oy) for x, y in world]
    top = [(x, y - z) for x, y in bottom]
    if fill:
        draw.polygon(top, fill=fill)
    line(draw, bottom + [bottom[0]], color)
    line(draw, top + [top[0]], color)
    for a, b in zip(bottom, top):
        line(draw, [a, b], color)


def guide_cross(draw, x, y, text=None):
    draw.ellipse((x - 6, y - 6, x + 6, y + 6), outline=ORANGE, width=2)
    line(draw, [(x - 13, y), (x + 13, y)], ORANGE, 2)
    line(draw, [(x, y - 13), (x, y + 13)], ORANGE, 2)
    if text:
        label(draw, text, (x + 16, y - 14), 14, ORANGE)


def seated_overlay():
    source = Image.open(POSE_ALPHA).convert("RGBA")
    # The left study is sit-idle. Preserve its original source scale; never normalize to 80px.
    left = source.crop((0, 0, source.width // 2, source.height))
    bbox = left.getbbox()
    crop = left.crop(bbox)
    return crop.resize((round(crop.width * SOURCE_TO_RUNTIME), round(crop.height * SOURCE_TO_RUNTIME)), Image.Resampling.LANCZOS)


def form_c_thumbnail():
    image = Image.open(FORM_C).convert("RGB")
    # Approved C standing study, retained as a source thumbnail rather than a new alpha asset.
    crop = image.crop((48, 12, 352, 438))
    return crop.resize((57, 80), Image.Resampling.LANCZOS)


SEATED = seated_overlay()
FORM_THUMB = form_c_thumbnail()


def draw_single_panel(canvas, draw, x0, y0, candidate, orientation):
    pw, ph = 602, 650
    draw.rounded_rectangle((x0, y0, x0 + pw, y0 + ph), radius=14, fill=PANEL, outline="#334757", width=2)
    name = "A · 1×1 compact" if candidate == "A" else "B · 2×1 extended"
    title(draw, name, (x0 + 24, y0 + 20), 25)
    label(draw, f"{orientation}° · neutral wire volume · provisional", (x0 + 24, y0 + 55), 17)
    ox, oy = x0 + 296, y0 + 310
    footprint = [(0, 0)] if candidate == "A" else ([(0, 0), (1, 0)] if orientation == 0 else [(0, 0), (0, 1)])
    # Context grid and highlighted logical occupancy.
    for gy in range(-2, 3):
        for gx in range(-2, 3):
            filled = (gx, gy) in footprint
            diamond(draw, gx, gy, ox, oy, fill="#22445d" if filled else None, outline=CYAN if filled else GRID, width=2 if filled else 1)
    # 0° and 90° use the same logical centre at the footprint midpoint.
    logical_center = (0.5, 0.5) if candidate == "A" else ((1.0, 0.5) if orientation == 0 else (0.5, 1.0))
    cx, cy = iso(*logical_center, ox, oy)
    guide_cross(draw, cx, cy, "candidate origin")
    # Back desk block, screen volume, seat block, and keyboard reach guide: all intentionally generic.
    if candidate == "A":
        desk_center, desk_size = (0.46, 0.18), (1.12, 0.50)
        chair_center, chair_size = (0.54, 0.90), (0.60, 0.56)
        spill = [(0, 1), (-1, 1)]
    else:
        desk_center, desk_size = (0.96, 0.25), (1.48, 0.54)
        chair_center, chair_size = (0.95, 0.87), (0.70, 0.58)
        spill = []
    if orientation == 90:
        desk_center = rotate(*desk_center, 90)
        chair_center = rotate(*chair_center, 90)
    rect_world(draw, desk_center, desk_size, 38, orientation, ox, oy, CYAN, "#172f3f")
    screen_center = (desk_center[0], desk_center[1] - 0.09)
    rect_world(draw, screen_center, (0.34, 0.13), 70, orientation, ox, oy, GREEN, "#1f423f")
    rect_world(draw, chair_center, chair_size, 22, orientation, ox, oy, WIRE, "#2d3540")
    # Keyboard-hand plane; a positional guide, never a component proposal.
    rect_world(draw, (desk_center[0], desk_center[1] + 0.12), (0.56, 0.18), 40, orientation, ox, oy, ORANGE)
    seat_p = iso(*chair_center, ox, oy)
    draw.ellipse((seat_p[0] - 7, seat_p[1] - 30, seat_p[0] + 7, seat_p[1] - 16), outline=ORANGE, width=2)
    label(draw, "seat / hip", (seat_p[0] + 12, seat_p[1] - 43), 13, ORANGE)
    if spill:
        for sx, sy in spill:
            diamond(draw, sx, sy, ox, oy, fill="#4f3033", outline=RED, width=2)
        sx, sy = iso(*spill[0], ox, oy)
        label(draw, "visual spill", (sx + 25, sy + 12), 14, RED)
    # Current seated review pose: its source-to-runtime reduction is preserved.
    px = seat_p[0] - SEATED.width // 2
    py = seat_p[1] - 18 - SEATED.height
    canvas.alpha_composite(SEATED, (px, py))
    # Contact, feet, hand reach, and eye-height guides.
    foot_x, foot_y = px + SEATED.width // 2 + 16, py + SEATED.height - 5
    line(draw, [(foot_x - 15, foot_y), (foot_x + 19, foot_y)], ORANGE, 2)
    label(draw, "feet", (foot_x + 24, foot_y - 10), 13, ORANGE)
    hand_y = py + round(SEATED.height * 0.53)
    line(draw, [(px + SEATED.width - 16, hand_y), (px + SEATED.width + 28, hand_y - 6)], ORANGE, 2)
    label(draw, "hand reach", (px + SEATED.width + 31, hand_y - 19), 13, ORANGE)
    eye_y = py + round(SEATED.height * 0.21)
    line(draw, [(px + SEATED.width // 2, eye_y), (px + SEATED.width // 2 + 50, eye_y)], GREEN, 2)
    label(draw, "eye → monitor", (px + SEATED.width // 2 + 54, eye_y - 10), 13, GREEN)
    # Under-panel technical values.
    label(draw, "logical centre: " + ("[0.5, 0.5]" if candidate == "A" else ("[1.0, 0.5]" if orientation == 0 else "[0.5, 1.0]")), (x0 + 24, y0 + 508), 16)
    if candidate == "A":
        label(draw, "ground range: x 0.18–0.82 · y 0.12–0.88", (x0 + 24, y0 + 536), 16)
        label(draw, "risk: chair/feet exceed occupied tile", (x0 + 24, y0 + 568), 16, RED)
    else:
        label(draw, "ground range: 0° x 0.10–1.90 · 90° y 0.10–1.90", (x0 + 24, y0 + 536), 16)
        label(draw, "candidate: desk + chair stay inside 2 tiles", (x0 + 24, y0 + 568), 16, GREEN)
    label(draw, "seated overlay uses 80/554 source→runtime scale (not height-normalized)", (x0 + 24, y0 + 606), 14, MUTED)


def density_grid(draw, ox, oy):
    for gy in range(7):
        for gx in range(7):
            diamond(draw, gx, gy, ox, oy, fill=None, outline="#405462", width=1)


def density_seat(canvas, draw, ox, oy, gx, gy, candidate, orientation=0):
    if candidate == "A":
        cells = [(gx, gy)]
        chair = (gx + .52, gy + .88)
        desk = (gx + .45, gy + .20)
    else:
        cells = [(gx, gy), (gx + 1, gy)]
        chair = (gx + .95, gy + .86)
        desk = (gx + .95, gy + .25)
    for cell in cells:
        diamond(draw, *cell, ox, oy, fill="#24475a", outline=CYAN, width=1)
    rect_world(draw, desk, (1.0 if candidate == "A" else 1.45, .45), 20, orientation, ox, oy, CYAN)
    rect_world(draw, chair, (.5, .5), 13, orientation, ox, oy, WIRE)
    p = iso(*chair, ox, oy)
    canvas.alpha_composite(SEATED, (p[0] - SEATED.width // 2, p[1] - 16 - SEATED.height))


def draw_density_panel(canvas, draw, x0, y0, candidate):
    pw, ph = 1180, 650
    draw.rounded_rectangle((x0, y0, x0 + pw, y0 + ph), radius=14, fill=PANEL, outline="#334757", width=2)
    heading = "A · 1×1 compact: 9 logical seats / visual conflicts" if candidate == "A" else "B · 2×1: 6 logical seats / readable one-tile lanes"
    title(draw, heading, (x0 + 24, y0 + 20), 25)
    label(draw, "7×7 room · 64×32px tiles · generic wire volumes only", (x0 + 24, y0 + 56), 17)
    ox, oy = x0 + 360, y0 + 205
    density_grid(draw, ox, oy)
    if candidate == "A":
        for gx, gy in [(1, 1), (3, 1), (5, 1), (1, 3), (3, 3), (5, 3), (1, 5), (3, 5), (5, 5)]:
            density_seat(canvas, draw, ox, oy, gx, gy, "A")
        label(draw, "logical 1×1 footprint allows 9 sets, but seated envelopes touch across aisles.", (x0 + 24, y0 + 555), 17, RED)
        label(draw, "At 80px-scale, feet / hands / monitor guides compete in the same local area.", (x0 + 24, y0 + 587), 17, RED)
    else:
        for gx, gy in [(1, 1), (4, 1), (1, 3), (4, 3), (1, 5), (4, 5)]:
            density_seat(canvas, draw, ox, oy, gx, gy, "B")
        label(draw, "Each set costs 2 tiles, but retained lanes separate seated bodies and monitor volumes.", (x0 + 24, y0 + 555), 17, GREEN)
        label(draw, "0° / 90° use the same logical footprint centre after axis swap; validate again with final furniture.", (x0 + 24, y0 + 587), 17, GREEN)
    # Approved C standing baseline is a reference thumbnail, not an approved direction asset.
    swatch_x, swatch_y = x0 + 1025, y0 + 468
    draw.rounded_rectangle((swatch_x - 12, swatch_y - 12, swatch_x + 82, swatch_y + 112), radius=9, fill="#1f3040", outline="#486070")
    canvas.paste(FORM_THUMB, (swatch_x, swatch_y), None)
    label(draw, "approved C", (swatch_x - 4, swatch_y + 88), 14, TEXT)
    label(draw, "standing 80px", (swatch_x - 4, swatch_y + 105), 14, MUTED)


def main():
    canvas = Image.new("RGBA", (W, H), BG)
    draw = ImageDraw.Draw(canvas)
    title(draw, "RESEARCH SEAT SET — FOOTPRINT CALIBRATION", (58, 35), 38)
    label(draw, "REVIEW r01 · deterministic technical wireframe · 1×1 and 2×1 are both unapproved occupancy hypotheses", (60, 88), 21)
    label(draw, "one combined desk + chair furniture · one researcher limit + one assignment slot · no furniture form, material, shadow, or runtime asset", (60, 120), 17, MUTED)
    for i, (candidate, orient) in enumerate([("A", 0), ("A", 90), ("B", 0), ("B", 90)]):
        draw_single_panel(canvas, draw, 58 + i * 620, 170, candidate, orient)
    draw_density_panel(canvas, draw, 58, 860, "A")
    draw_density_panel(canvas, draw, 1320, 860, "B")
    label(draw, "Legend: cyan = occupied logical tile / wire desk · white = wire chair · orange = contact/reach guide · green = monitor/valid clearance · red = spill/conflict", (58, 1570), 16)
    label(draw, "Decision boundary: select occupancy only. Furniture form anchor, seated-pose approval, and runtime production remain blocked until a user choice.", (58, 1601), 17, TEXT)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    DRAFT.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUT, quality=95)
    canvas.convert("RGB").save(DRAFT, quality=95)


if __name__ == "__main__":
    main()
