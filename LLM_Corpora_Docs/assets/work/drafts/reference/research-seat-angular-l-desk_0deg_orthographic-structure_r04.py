"""r04 deterministic 0-degree structure verification after axis approval.

The approved tabletop polygon and S1/S2/S3/D contacts are immutable.  This
renderer uses the approved vertically corrected asset basis and creates only a
neutral structural review render.  It does not use ImageGen or prior rejected
3D renders as geometry input.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r04.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r04.metadata.yaml"

S = 4
HALF_W, HALF_H, Z_SCALE = 32 * S, 16 * S, 58 * S
ORIGIN = (430, 635)
SIZE = (1024, 820)

# Exact approved planar values. Do not add curve points or remap contacts.
TABLETOP = [
    (0.10, 0.45), (1.25, 0.45), (1.25, 0.16),
    (1.90, 0.16), (1.90, 0.88), (0.10, 0.88),
]
CONTACTS = {
    "S1-main-end": (0.24, 0.67),
    "S2-inside-L": (1.27, 0.49),
    "S3-return-end": (1.72, 0.35),
    "D-drawer-contact": (1.49, 0.66),
}

# Preserve the drawer rectangle used by the approved planar-blockout source.
# D remains the exact approved representative floor-contact coordinate.
DRAWER = [(1.36, 0.51), (1.62, 0.51), (1.62, 0.78), (1.36, 0.78)]


def project(q: tuple[float, float], z: float = 0.0) -> tuple[int, int]:
    x, y = q
    # Approved r02 asset mapping: x=[+32,-16], y=[-32,-16].
    return (
        round(ORIGIN[0] + (x - y) * HALF_W),
        round(ORIGIN[1] - (x + y) * HALF_H - z * Z_SCALE),
    )


def polygon(draw, points, fill, outline=None, width=S):
    draw.polygon(points, fill=fill)
    if outline:
        draw.line(points + [points[0]], fill=outline, width=width, joint="curve")


def prism(draw, footprint, height, colors, z0=0.0):
    top_color, side_a, side_b, line = colors
    low = [project(q, z0) for q in footprint]
    high = [project(q, z0 + height) for q in footprint]
    # Draw all structural side strips before the top. Strong outlines make
    # separate parts legible without labels or contact markers.
    for i in range(len(footprint)):
        j = (i + 1) % len(footprint)
        dx = abs(footprint[j][0] - footprint[i][0])
        dy = abs(footprint[j][1] - footprint[i][1])
        color = side_a if dx >= dy else side_b
        polygon(draw, [low[i], low[j], high[j], high[i]], color, line, S)
    polygon(draw, high, top_color, line, S)


BLACK = ((61, 67, 74), (32, 37, 43), (17, 21, 26), (5, 7, 10))
WHITE = ((242, 245, 247), (202, 210, 216), (176, 187, 195), (122, 134, 143))


def t_support(draw, center, axis):
    x, y = center
    if axis == "main":
        foot = [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
        plate = [(x-.095,y-.05),(x+.095,y-.05),(x+.095,y+.05),(x-.095,y+.05)]
    else:
        foot = [(x-.032,y-.13),(x+.032,y-.13),(x+.032,y+.13),(x-.032,y+.13)]
        plate = [(x-.05,y-.095),(x+.05,y-.095),(x+.05,y+.095),(x-.05,y+.095)]
    column = [(x-.032,y-.032),(x+.032,y-.032),(x+.032,y+.032),(x-.032,y+.032)]
    prism(draw, foot, .035, BLACK)
    prism(draw, column, .62, BLACK)
    prism(draw, plate, .05, BLACK, .62)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main():
    assert TABLETOP == [(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
    assert CONTACTS == {
        "S1-main-end": (.24,.67), "S2-inside-L": (1.27,.49),
        "S3-return-end": (1.72,.35), "D-drawer-contact": (1.49,.66),
    }
    assert all(0 <= x <= 2 and 0 <= y <= 1 for x, y in TABLETOP + list(CONTACTS.values()) + DRAWER)

    image = Image.new("RGB", SIZE, (20, 27, 36))
    draw = ImageDraw.Draw(image)

    # Exact [2,1] floor grid. The elevated silhouette may rise above it.
    for x in range(2):
        cell = [(x,0),(x+1,0),(x+1,1),(x,1)]
        polygon(draw, [project(q) for q in cell], (41,79,101), (91,191,232), S)
    outer = [project(q) for q in [(0,0),(2,0),(2,1),(0,1)]]
    draw.line(outer + [outer[0]], fill=(143,224,248), width=2*S, joint="curve")

    # Far-to-near construction order under the approved basis. The drawer is
    # behind the three supports in screen depth and cannot erase their pixels.
    prism(draw, DRAWER, .50, WHITE)
    a, b, c, e = DRAWER
    for z in (.17, .34):
        draw.line([project(c,z), project(e,z)], fill=(125,137,146), width=S)

    # Exact original structural roles and contact coordinates.
    t_support(draw, CONTACTS["S3-return-end"], "return")
    t_support(draw, CONTACTS["S2-inside-L"], "main")
    t_support(draw, CONTACTS["S1-main-end"], "main")

    # One continuous fixed L tabletop, underside z=.67 and top z=.74.
    low = [project(q, .67) for q in TABLETOP]
    high = [project(q, .74) for q in TABLETOP]
    for i in range(len(TABLETOP)):
        j = (i + 1) % len(TABLETOP)
        polygon(draw, [low[i],low[j],high[j],high[i]], (197,205,211), (143,154,163), S)
    polygon(draw, high, (247,249,250), (255,255,255), S)

    image.save(OUT, quality=95)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-orthographic-structure-render
category: reference
status: review
revision: r04
operation: deterministic-fixed-coordinates-with-approved-vertical-axis-mapping
imagegen_used: false
derived_from:
  approved_structure_anchor: ../../approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
  approved_planar_blockout: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.png
  approved_axis_mapping: ../../approved/reference/research-seat-angular-l-desk_direction-axis-mapping_r01.png
prohibited_inputs: [orthographic-structure-r02, orthographic-structure-r03]
camera:
  type: orthographic
  isometric_tile_ratio: [2, 1]
  source_tile_px: [64, 32]
  inspection_scale: 4
  column_vector_pixels_at_1x: [32, -16]
  row_vector_pixels_at_1x: [-32, -16]
  perspective_convergence: none
orientation: 0deg
logical_footprint: [2, 1]
tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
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
drawer_provisional_volume:
  contact_semantics: approved-representative-floor-contact
  footprint: [[1.36,0.51],[1.62,0.51],[1.62,0.78],[1.36,0.78]]
  footprint_source: approved-planar-blockout-renderer-r01
  final_size_and_origin_approved: false
component_check:
  tabletop: 1
  T_supports: 3
  independent_drawer_cabinet: 1
  structural_roles_and_contacts_changed: false
  result: pending-direct-visual-inspection
floor_occupancy_check:
  all_planar_parts_within_x_0_to_2_y_0_to_1: pass
  both_tiles_used: pass
  adjacent_cell_planar_intrusion: none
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
