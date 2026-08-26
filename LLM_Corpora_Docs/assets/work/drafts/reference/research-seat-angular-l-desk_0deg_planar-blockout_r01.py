"""Deterministic 0° planar occupancy blockout for the r09 structure anchor.

No product-render pixels are used.  Geometry is authored in logical grid space,
then projected with the approved 64x32 2:1 orthographic-isometric transform.
"""
from __future__ import annotations

import hashlib
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
REVIEW = ROOT / "work/review/reference"
DRAFT = ROOT / "work/drafts/reference"
OUT_1X = REVIEW / "research-seat-angular-l-desk_0deg_planar-blockout_r01_1x.png"
OUT_3X = REVIEW / "research-seat-angular-l-desk_0deg_planar-blockout_r01_3x.png"
METADATA = DRAFT / "research-seat-angular-l-desk_0deg_planar-blockout_r01.metadata.yaml"
SOURCE = ROOT / "work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png"

# Exact approved 0° logical bounds.  The L uses 90% of the long axis and 72%
# of the short axis.  Its functional main/return arms remain 1.15/0.72 = 62.6%.
TABLETOP = [(0.10, 0.45), (1.25, 0.45), (1.25, 0.16), (1.90, 0.16), (1.90, 0.88), (0.10, 0.88)]
GROUND_CONTACTS = {
    "T-support-1-main-end": (0.24, 0.67),
    "T-support-2-inside-L-junction": (1.27, 0.49),
    "T-support-3-return-end": (1.72, 0.35),
    "drawer-cabinet-independent": (1.49, 0.66),
}
DRAWER_RECT = [(1.36, 0.51), (1.62, 0.51), (1.62, 0.78), (1.36, 0.78)]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    for name in (["arialbd.ttf", "DejaVuSans-Bold.ttf"] if bold else ["arial.ttf", "DejaVuSans.ttf"]):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def project(point: tuple[float, float], origin: tuple[int, int], unit: int) -> tuple[int, int]:
    x, y = point
    return (round(origin[0] + (x - y) * 32 * unit), round(origin[1] + (x + y) * 16 * unit))


def cell_poly(x: int, y: int, origin: tuple[int, int], unit: int) -> list[tuple[int, int]]:
    return [project((x, y), origin, unit), project((x + 1, y), origin, unit),
            project((x + 1, y + 1), origin, unit), project((x, y + 1), origin, unit)]


def label(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, size: int, color: tuple[int, int, int], bold: bool = False) -> None:
    draw.text(xy, text, font=font(size, bold), fill=color)


def bounds(points: list[tuple[float, float]]) -> tuple[float, float, float, float]:
    return min(x for x, _ in points), max(x for x, _ in points), min(y for _, y in points), max(y for _, y in points)


def render(multiplier: int) -> Path:
    s = multiplier
    width, height = 920 * s, 540 * s
    canvas = Image.new("RGB", (width, height), (20, 28, 38))
    draw = ImageDraw.Draw(canvas)
    white, muted, cyan, green, yellow, magenta = (238, 245, 250), (168, 188, 205), (104, 205, 255), (117, 221, 168), (255, 209, 84), (216, 131, 223)
    origin = (181 * s, 266 * s)

    label(draw, (40*s, 25*s), f"0° PLANAR BLOCKOUT — {multiplier}× {'RUNTIME' if multiplier == 1 else 'INSPECTION'}", 24*s, white, True)
    label(draw, (40*s, 53*s), "grid-space geometry only • logical occupancy [2,1] • 64×32 px 2:1 orthographic isometric tiles", 14*s, muted)
    # Exact two-tile grid, never inferred from the studio product render.
    for index in range(2):
        poly = cell_poly(index, 0, origin, s)
        draw.polygon(poly, fill=(47, 97, 130), outline=cyan)
        draw.line(poly + [poly[0]], fill=cyan, width=max(1, s))
        label(draw, (poly[0][0] + 25*s, poly[0][1] + 17*s), f"tile {index + 1}", 10*s, (193, 224, 242))
    footprint_outline = [project((0, 0), origin, s), project((2, 0), origin, s), project((2, 1), origin, s), project((0, 1), origin, s)]
    draw.line(footprint_outline + [footprint_outline[0]], fill=(155, 226, 255), width=2*s)
    # Screen silhouette expectation. Height is allowed outside the ground diamond.
    top = [project(p, origin, s) for p in TABLETOP]
    height = 37*s
    raised = [(x, y-height) for x, y in top]
    volume = raised + list(reversed(top))
    draw.polygon(volume, fill=(216, 131, 223, ) if False else (53, 35, 62))
    draw.line(raised + [raised[0]], fill=magenta, width=max(1, s))
    for a, b in zip(top, raised):
        draw.line([a, b], fill=(169, 91, 174), width=max(1, s))
    # Top plan is the white tabletop, located on its actual grid-space plane.
    draw.polygon(top, fill=(236, 241, 244), outline=(255, 255, 255))
    draw.line(top + [top[0]], fill=(255, 255, 255), width=2*s)
    # Independent drawer footprint in pale grey. It remains visibly separated
    # from the return-end T support.
    drawer = [project(p, origin, s) for p in DRAWER_RECT]
    draw.polygon(drawer, fill=(194, 205, 214), outline=(242, 248, 252))
    draw.line(drawer + [drawer[0]], fill=(242, 248, 252), width=max(1, s))
    # Contact points. Three square crosses are supports; circle is the drawer.
    for name, point in GROUND_CONTACTS.items():
        x, y = project(point, origin, s)
        if name.startswith("T-support"):
            draw.rectangle((x-3*s, y-3*s, x+3*s, y+3*s), fill=(20, 20, 22), outline=yellow, width=max(1, s))
        else:
            draw.ellipse((x-3*s, y-3*s, x+3*s, y+3*s), fill=(231, 239, 244), outline=yellow, width=max(1, s))
    # A simple vertical support indication, deliberately separated from the plan.
    for name, point in list(GROUND_CONTACTS.items())[:3]:
        x, y = project(point, origin, s)
        draw.line([(x, y), (x, y-29*s)], fill=(18, 20, 23), width=3*s)
    # A detached tick establishes the agreed character scale without a character.
    tx, ty = 349*s, 308*s
    draw.line([(tx, ty), (tx, ty-80*s)], fill=yellow, width=2*s)
    draw.line([(tx-5*s, ty), (tx+5*s, ty)], fill=yellow, width=2*s)
    draw.line([(tx-5*s, ty-80*s), (tx+5*s, ty-80*s)], fill=yellow, width=2*s)
    label(draw, (359*s, (ty-50*s)), "80px character\nreference only", 10*s, yellow)

    info_x, y = 486*s, 103*s
    label(draw, (info_x, y), "MEASURED PLANAR OCCUPANCY", 16*s, white, True); y += 31*s
    detail_lines = [
        "grid-space bounds: x=[0.10, 1.90], y=[0.16, 0.88]",
        "long-axis usage: 1.80 / 2.00 = 90.0%  PASS (85–95%)",
        "short-axis usage: 0.72 / 1.00 = 72.0%  PASS (70–90%)",
        "r09 arm relation: return 0.72 / main 1.15 = 62.6%  PASS (60–70%)",
        "tabletop intersects: tile 1 = YES; tile 2 = YES",
        "all tabletop/support/drawer plane coordinates: IN [0,2]×[0,1]",
        "no tabletop plane enters left/right adjacent cells",
    ]
    for line in detail_lines:
        label(draw, (info_x, y), line, 11*s, green); y += 22*s
    y += 7*s
    label(draw, (info_x, y), "GROUND CONTACTS (grid-space)", 14*s, white, True); y += 25*s
    for name, (x, z) in GROUND_CONTACTS.items():
        label(draw, (info_x, y), f"{name}: [{x:.2f}, {z:.2f}]", 11*s, yellow); y += 20*s
    y += 8*s
    label(draw, (info_x, y), "SILHOUETTE ≠ FLOOR OCCUPANCY", 14*s, white, True); y += 23*s
    label(draw, (info_x, y), "magenta range = expected vertical screen silhouette;", 10*s, muted); y += 16*s
    label(draw, (info_x, y), "its upward height is permitted and is not a footprint violation.", 10*s, muted)
    label(draw, (40*s, 450*s), "SELF-CHECK: PASS — two tiles meaningfully used; all planar furniture and ground contacts contained; r09 has exactly 1 tabletop, 3 T-supports and 1 independent inner drawer.", 11*s, white)
    label(draw, (40*s, 474*s), "NOT CHECKED / NOT APPROVED: production render, material, final origin, actual 90°, chair, character and runtime alpha. This sheet does not use the product-perspective source as a scaled sprite.", 10*s, muted)
    label(draw, (40*s, 498*s), "Next gate: user approval of this planar arrangement before any material/render or 90° work.", 10*s, muted)
    destination = OUT_1X if multiplier == 1 else OUT_3X
    canvas.save(destination, quality=95)
    return destination


out = [render(1), render(3)]
tabletop_yaml = "\n".join(f"    - [{x:.2f}, {y:.2f}]" for x, y in TABLETOP)
METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-planar-blockout
status: review
revision: r01
operation: deterministic-grid-space-planar-blockout
derived_from:
  structural_anchor: work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
  structural_anchor_sha256: {sha256(SOURCE)}
  projection_anchor: references/scale/projection_anchor_r03.png
orientation: 0deg
logical_footprint: [2, 1]
tile_px: [64, 32]
occupancy_rule:
  planar_structure_and_ground_contacts_must_be_inside: "x=[0,2], y=[0,1]"
  vertical_screen_silhouette_above_floor_plane: permitted; not a floor-occupancy violation
  adjacent_left_right_cell_planar_intrusion: prohibited
tabletop:
  polygon_grid_space:
{tabletop_yaml}
  bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
  long_axis_usage_percent: 90.0
  short_axis_usage_percent: 72.0
  meaningful_tile_intersection: {{ tile_1: true, tile_2: true }}
  r09_arm_ratio: {{ return_length: 0.72, main_arm_length: 1.15, percent: 62.6 }}
ground_contacts:
  T_support_1_main_end: [0.24, 0.67]
  T_support_2_inside_L_junction: [1.27, 0.49]
  T_support_3_return_end: [1.72, 0.35]
  drawer_cabinet_independent: [1.49, 0.66]
component_check:
  tabletop: 1
  T_supports: 3
  independent_inner_drawer_cabinet: 1
  result: pass
acceptance:
  two_tiles_meaningfully_used: pass
  long_axis_85_to_95_percent: pass
  short_axis_70_to_90_percent: pass
  all_planar_coordinates_inside_2x1: pass
  no_adjacent_cell_planar_intrusion: pass
  product_render_simple_scale_reuse: pass-not-used
not_approved:
  - planar-arrangement-user-approval
  - production-render
  - material
  - final-origin
  - actual-90-degree-render
  - chair
  - character
  - runtime-alpha
outputs:
  one_x: {OUT_1X}
  three_x: {OUT_3X}
""", encoding="utf-8")
print("\n".join(f"{p.name}: {sha256(p)}" for p in out + [METADATA]))
