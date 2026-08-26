"""Create the status-corrected approval image from the preserved r01 geometry."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work" / "review" / "reference" / "research-seat-footprint-calibration_r01.png"
OUTPUT = ROOT / "work" / "approved" / "reference" / "research-seat-footprint-calibration_r02.png"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")
BG = "#101820"
PANEL = "#17232e"
TEXT = "#e7eef4"
MUTED = "#aabac7"
GREEN = "#69c78b"
RED = "#e77d7d"
ORANGE = "#f0a85e"


def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def write(draw, text, xy, size, color=TEXT, bold=False):
    draw.text(xy, text, font=font(size, bold), fill=color)


def clear(draw, box, color):
    draw.rectangle(box, fill=color)


def panel_status(draw, x, candidate, orientation):
    clear(draw, (x + 12, 180, x + 590, 258), PANEL)
    if candidate == "A":
        write(draw, "A · 1×1 compact — REJECTED", (x + 24, 190), 23, RED, True)
        write(draw, f"{orientation}° · rejected for research-seat-set · geometry retained", (x + 24, 224), 16, MUTED)
    else:
        footprint = "[2, 1]" if orientation == 0 else "[1, 2]"
        write(draw, "B · 2×1 extended — SELECTED", (x + 24, 190), 23, GREEN, True)
        write(draw, f"{orientation}° · occupancy approved {footprint} · wire volume remains provisional", (x + 24, 224), 16, MUTED)


def main():
    image = Image.open(SOURCE).convert("RGB")
    draw = ImageDraw.Draw(image)

    # Only status/annotation fields change. Geometry and r01 measurement marks remain untouched.
    clear(draw, (0, 0, image.width, 155), BG)
    write(draw, "RESEARCH SEAT SET — APPROVED OCCUPANCY DECISION r02", (58, 35), 38, TEXT, True)
    write(draw, "B selected / occupancy approved · 0° [2, 1] · 90° [1, 2]", (60, 88), 22, GREEN)
    write(draw, "A rejected for research-seat-set · r01 comparison geometry and measurements retained unchanged", (60, 120), 17, MUTED)

    for x, candidate, orientation in ((58, "A", 0), (678, "A", 90), (1298, "B", 0), (1918, "B", 90)):
        panel_status(draw, x, candidate, orientation)

    # Density panel headings become status-aware without changing their diagrams.
    clear(draw, (80, 878, 1218, 950), PANEL)
    write(draw, "A · 1×1 compact — REJECTED FOR RESEARCH-SEAT-SET", (82, 880), 24, RED, True)
    clear(draw, (1342, 878, 2480, 950), PANEL)
    write(draw, "B · 2×1 — SELECTED / OCCUPANCY APPROVED", (1344, 880), 24, GREEN, True)

    clear(draw, (0, 1540, image.width, image.height), BG)
    write(draw, "Origin [1.0, 0.5] / [0.5, 1.0]: calibration candidate, not final Phaser origin.", (58, 1564), 17, ORANGE)
    write(draw, "Decision boundary: occupancy approved only. Furniture form, material, final origin, seated pose, and runtime asset remain unresolved.", (58, 1599), 17, TEXT)
    write(draw, "Legend and r01 wireframe geometry are unchanged; this r02 differs only by deterministic annotation and status correction.", (58, 1631), 16, MUTED)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUTPUT, quality=95)


if __name__ == "__main__":
    main()
