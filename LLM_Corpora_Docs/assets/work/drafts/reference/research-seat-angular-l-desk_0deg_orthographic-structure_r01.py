"""Deterministic 0° orthographic structural verification render.

This uses only the approved planar-blockout coordinates.  It deliberately does
not sample, crop or project the rejected product-perspective image.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.metadata.yaml"
BLOCKOUT = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.metadata.yaml"

S = 4  # inspection resolution; logical tile remains exactly 64x32 at 1×.
HALF_W, HALF_H, Z = 32 * S, 16 * S, 58 * S
ORIGIN = (410 * S, 170 * S)
SIZE = (820 * S, 540 * S)

TABLETOP = [(0.10, 0.45), (1.25, 0.45), (1.25, 0.16), (1.90, 0.16), (1.90, 0.88), (0.10, 0.88)]
DRAWER = [(1.36, 0.51), (1.62, 0.51), (1.62, 0.78), (1.36, 0.78)]
CONTACTS = {
    "main-end": (0.24, 0.67),
    "inside-junction": (1.27, 0.49),
    "return-end": (1.72, 0.35),
    "drawer": (1.49, 0.66),
}


def p(point: tuple[float, float], z: float = 0.0) -> tuple[int, int]:
    x, y = point
    return (round(ORIGIN[0] + (x - y) * HALF_W), round(ORIGIN[1] + (x + y) * HALF_H - z * Z))


def polygon(draw: ImageDraw.ImageDraw, points, fill, outline=None, width=1):
    draw.polygon(points, fill=fill)
    if outline:
        draw.line(points + [points[0]], fill=outline, width=width, joint="curve")


def cube(draw: ImageDraw.ImageDraw, rect, height, top, side_x, side_y, outline, z0=0.0):
    """Axis-aligned grid-space cuboid with no perspective transform."""
    bottom = [p(q, z0) for q in rect]
    raised = [p(q, z0 + height) for q in rect]
    # visible side planes: x-max and y-max are the camera-facing plan edges.
    polygon(draw, [bottom[1], bottom[2], raised[2], raised[1]], side_x, outline, S)
    polygon(draw, [bottom[2], bottom[3], raised[3], raised[2]], side_y, outline, S)
    polygon(draw, raised, top, outline, S)


def support(draw: ImageDraw.ImageDraw, center, foot_axis: str):
    x, y = center
    # Floor foot follows the nearby tabletop edge: main support feet use x; return
    # support foot uses y.  Every foot and column is a separate component.
    if foot_axis == "x":
        foot = [(x-0.16, y-0.035), (x+0.16, y-0.035), (x+0.16, y+0.035), (x-0.16, y+0.035)]
    else:
        foot = [(x-0.035, y-0.16), (x+0.035, y-0.16), (x+0.035, y+0.16), (x-0.035, y+0.16)]
    cube(draw, foot, 0.035, (37, 41, 46), (21, 24, 29), (13, 15, 19), (8, 10, 12))
    column = [(x-0.035, y-0.035), (x+0.035, y-0.035), (x+0.035, y+0.035), (x-0.035, y+0.035)]
    cube(draw, column, 0.68, (56, 61, 67), (27, 31, 36), (15, 18, 22), (8, 10, 12))
    plate = [(x-0.09, y-0.055), (x+0.09, y-0.055), (x+0.09, y+0.055), (x-0.09, y+0.055)]
    cube(draw, plate, 0.03, (47, 51, 56), (25, 29, 33), (15, 17, 20), (8, 10, 12), z0=0.68)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main() -> None:
    if not BLOCKOUT.exists():
        raise FileNotFoundError(BLOCKOUT)
    # Guard all approved planar values; rendering must not silently redesign.
    assert min(x for x, _ in TABLETOP) == 0.10 and max(x for x, _ in TABLETOP) == 1.90
    assert min(y for _, y in TABLETOP) == 0.16 and max(y for _, y in TABLETOP) == 0.88
    assert len([name for name in CONTACTS if name != "drawer"]) == 3
    assert all(0 <= x <= 2 and 0 <= y <= 1 for x, y in CONTACTS.values())

    image = Image.new("RGB", SIZE, (22, 29, 39))
    d = ImageDraw.Draw(image)
    # Exact 0° [2,1] floor grid, shown only as a validation background.
    for x in range(2):
        cell = [(x, 0), (x+1, 0), (x+1, 1), (x, 1)]
        polygon(d, [p(q) for q in cell], (45, 86, 111), (105, 205, 246), S)
    outer = [p(q) for q in [(0, 0), (2, 0), (2, 1), (0, 1)]]
    d.line(outer + [outer[0]], fill=(151, 229, 255), width=2*S, joint="curve")
    # Build tall elements before top plane.  Their screen-height extension is
    # intentionally outside the grid while all bases remain within it.
    support(d, CONTACTS["main-end"], "x")
    support(d, CONTACTS["inside-junction"], "x")
    support(d, CONTACTS["return-end"], "y")
    # Independent drawer cabinet: 0.48 high, floor standing; it has a 0.20
    # logical-height air gap to tabletop underside at 0.70.
    cube(d, DRAWER, 0.48, (233, 237, 240), (190, 198, 204), (170, 180, 187), (142, 151, 158))
    # simple drawer front separation lines, plane-projected and no added parts
    a, b, c, e = DRAWER
    for level in (0.16, 0.32):
        left = p(c, level)
        right = p(e, level)
        d.line([left, right], fill=(134, 144, 151), width=S)
    # One continuous tabletop at z=0.74 with consistent 0.07 thickness.
    bottom = [p(q, 0.67) for q in TABLETOP]
    top = [p(q, 0.74) for q in TABLETOP]
    for i in range(len(TABLETOP)):
        j = (i + 1) % len(TABLETOP)
        # all boundary side strips shown; this is a neutral structural renderer.
        polygon(d, [bottom[i], bottom[j], top[j], top[i]], (196, 204, 210), (153, 163, 170), S)
    polygon(d, top, (246, 248, 249), (255, 255, 255), S)
    # Highlight the separate floor contacts, not as support geometry but as
    # verification markers. No labels or UI are burned into this render.
    for name, point in CONTACTS.items():
        cx, cy = p(point)
        color = (255, 205, 79) if name != "drawer" else (240, 240, 243)
        d.ellipse((cx-3*S, cy-3*S, cx+3*S, cy+3*S), fill=color, outline=(12, 15, 19), width=S)
    image.save(OUT, quality=95)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-orthographic-structure-render
category: reference
status: review
revision: r01
operation: deterministic-2to1-orthographic-structural-verification-render
derived_from:
  approved_planar_blockout: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.png
  approved_planar_blockout_metadata: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.metadata.yaml
  approved_structure_anchor: ../../approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
camera:
  type: orthographic
  isometric_tile_ratio: [2, 1]
  source_tile_px: [64, 32]
  inspection_scale: 4
  perspective_convergence: none
orientation: 0deg
logical_footprint: [2, 1]
planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
long_axis_usage_percent: 90.0
short_axis_usage_percent: 72.0
return_to_main_arm_ratio_percent: 62.6
tabletop_intersects_both_tiles: true
ground_contacts:
  T_support_1_main_end: [0.24, 0.67]
  T_support_2_inside_L_junction: [1.27, 0.49]
  T_support_3_return_end: [1.72, 0.35]
  drawer_cabinet_independent: [1.49, 0.66]
component_check: {{ tabletop: 1, T_supports: 3, independent_drawer_cabinet: 1, result: pass }}
projection_check: {{ orthographic_2to1: pass, product_perspective: not-used }}
floor_occupancy_check: {{ all_planar_parts_within_0_to_2_by_0_to_1: pass, both_tiles_used: pass }}
screen_silhouette_check: {{ elevated_vertical_silhouette: permitted, treated_as_floor_occupancy_violation: false }}
previous_failure_comparison:
  r01_material_detail: rejected-product-perspective-camera
  fixed_in_r01: geometry-and-camera-derived-directly-from-approved-planar-blockout; no-imagegen-and-no-product-render-scaling
output:
  path: {OUT}
  sha256: {sha(OUT)}
not_approved:
  - user-orthographic-structure-render-approval
  - production-material-render
  - final-runtime-scale-and-origin
  - actual-90-degree-render
  - chair
  - character
  - runtime-alpha
""", encoding="utf-8")
    print(f"render={OUT}\nrender_sha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__ == "__main__":
    main()
