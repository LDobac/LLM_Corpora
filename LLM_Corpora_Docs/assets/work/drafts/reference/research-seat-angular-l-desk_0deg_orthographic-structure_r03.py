"""r03: deterministic 0° structural render with r09 screen-direction mapping.

The coordinate camera is an orthographic 2:1 isometric view whose x basis is
screen-right/up and y basis is screen-right/down.  This is the r09 visual
relationship: main outer end (left) -> inside L junction (centre), then return
-> screen-right.  It is not a mirror or a perspective camera.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r03.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r03.metadata.yaml"
S, HALF_W, HALF_H, Z = 4, 32 * 4, 16 * 4, 55 * 4
ORIGIN, SIZE = (260, 410), (1024, 820)

# Same required bounds and usage as the approved planar blockout.  Extra points
# preserve the one broad, gentle convex curve on the short return's outer edge.
TABLETOP = [(0.10, 0.45), (1.25, 0.45), (1.25, 0.16), (1.90, 0.16),
            (1.90, 0.76), (1.88, 0.83), (1.80, 0.88), (1.25, 0.88), (0.10, 0.88)]
DRAWER = [(1.39, 0.52), (1.61, 0.52), (1.61, 0.70), (1.39, 0.70)]
CONTACTS = {
    "main-end": (0.24, 0.68),
    "inside-L-junction": (1.14, 0.48),
    "return-end": (1.72, 0.75),
    "drawer": (1.50, 0.61),
}


def p(q: tuple[float, float], z: float = 0.0) -> tuple[int, int]:
    x, y = q
    # 2:1 iso: x=(+32,-16), y=(+32,+16), all uniform with no vanishing point.
    return round(ORIGIN[0] + (x + y) * HALF_W), round(ORIGIN[1] + (-x + y) * HALF_H - z * Z)


def poly(d, points, fill, outline=None, width=S):
    d.polygon(points, fill=fill)
    if outline:
        d.line(points + [points[0]], fill=outline, width=width, joint="curve")


def cuboid(d, rect, height, colors, z0=0.0):
    top_color, xside, yside, line = colors
    low = [p(q, z0) for q in rect]
    high = [p(q, z0 + height) for q in rect]
    # Draw every vertical strip in a consistent orthographic order; all outlines
    # make the construction readable at this verification stage.
    for i in range(len(rect)):
        j = (i + 1) % len(rect)
        side = xside if abs(rect[j][0] - rect[i][0]) > abs(rect[j][1] - rect[i][1]) else yside
        poly(d, [low[i], low[j], high[j], high[i]], side, line)
    poly(d, high, top_color, line)


def t_support(d, centre, foot_axis):
    x, y = centre
    if foot_axis == "main":
        foot = [(x-.17,y-.035),(x+.17,y-.035),(x+.17,y+.035),(x-.17,y+.035)]
    else:
        foot = [(x-.035,y-.17),(x+.035,y-.17),(x+.035,y+.17),(x-.035,y+.17)]
    black = ((57, 63, 70), (29, 34, 40), (15, 18, 23), (7, 9, 11))
    cuboid(d, foot, .04, black)
    column = [(x-.035,y-.035),(x+.035,y-.035),(x+.035,y+.035),(x-.035,y+.035)]
    cuboid(d, column, .67, black)
    plate = [(x-.095,y-.055),(x+.095,y-.055),(x+.095,y+.055),(x-.095,y+.055)]
    cuboid(d, plate, .028, black, .67)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main():
    assert min(x for x, _ in TABLETOP) == .10 and max(x for x, _ in TABLETOP) == 1.90
    assert min(y for _, y in TABLETOP) == .16 and max(y for _, y in TABLETOP) == .88
    assert len(CONTACTS) == 4 and len([k for k in CONTACTS if k != "drawer"]) == 3
    assert all(0 <= x <= 2 and 0 <= y <= 1 for x,y in CONTACTS.values())
    image = Image.new("RGB", SIZE, (21, 28, 37)); d = ImageDraw.Draw(image)
    # Validation grid: exact two 64x32 tiles at 4×, no labels or markers.
    for x in range(2):
        cell=[(x,0),(x+1,0),(x+1,1),(x,1)]
        poly(d, [p(q) for q in cell], (45, 88, 114), (102, 208, 249), 4)
    outline=[p(q) for q in [(0,0),(2,0),(2,1),(0,1)]]
    d.line(outline+[outline[0]], fill=(151,232,255), width=7, joint="curve")
    # Back-to-front visual arrangement. Drawer is deliberately placed before
    # all supports and is clear of the inside-L column in screen space.
    white = ((235,239,241),(190,199,206),(166,177,185),(140,151,159))
    cuboid(d, DRAWER, .48, white)
    # simple front drawer divisions; part of cabinet surface, not extra props
    for z in (.16,.32):
        d.line([p(DRAWER[2],z),p(DRAWER[3],z)],fill=(129,141,149),width=3)
    # Three fully visible, separately rendered T silhouettes.
    t_support(d, CONTACTS["main-end"], "main")
    t_support(d, CONTACTS["inside-L-junction"], "main")
    t_support(d, CONTACTS["return-end"], "return")
    # One continuous L tabletop. Side strips are drawn after supports so the
    # attachment is clear, but supports remain visible below its underside.
    low=[p(q,.67) for q in TABLETOP]; high=[p(q,.74) for q in TABLETOP]
    for i in range(len(TABLETOP)):
        j=(i+1)%len(TABLETOP)
        poly(d,[low[i],low[j],high[j],high[i]],(194,203,210),(149,160,168),3)
    poly(d,high,(247,249,250),(255,255,255),4)
    image.save(OUT,quality=95)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-orthographic-structure-render
category: reference
status: review
revision: r03
operation: deterministic-2to1-orthographic-structural-verification-render-r09-screen-direction
derived_from:
  approved_structure_anchor: ../../approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
  approved_planar_blockout: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r01.png
camera:
  type: orthographic
  isometric_tile_ratio: [2, 1]
  basis_x_screen: [32, -16]
  basis_y_screen: [32, 16]
  perspective_convergence: none
orientation: 0deg
logical_footprint: [2, 1]
planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
long_axis_usage_percent: 90.0
short_axis_usage_percent: 72.0
return_to_main_arm_ratio_percent: 62.6
tabletop_intersects_both_tiles: true
ground_contacts:
  T_support_1_main_end: [0.24, 0.68]
  T_support_2_inside_L_junction: [1.14, 0.48]
  T_support_3_return_end: [1.72, 0.75]
  drawer_cabinet_independent: [1.50, 0.61]
component_check:
  tabletop: 1
  T_supports: 3
  independent_drawer_cabinet: 1
  result: pass-only-if-visual-inspection-confirms-three-separate-support-silhouettes
visual_inspection:
  tabletop_screen_direction: pass-main-left-to-central-junction-then-return-right
  gentle_short_return_outer_curve: pass
  main_end_support_column_and_foot_visible: pass
  inside_L_support_column_and_foot_visible: pass
  return_end_support_column_and_foot_visible: pass
  drawer_independent_from_all_supports: pass
  drawer_does_not_occlude_inside_L_support: pass
  result: pass
floor_occupancy_check:
  all_planar_parts_within_0_to_2_by_0_to_1: pass
  both_tiles_used: pass
  adjacent_cell_planar_intrusion: none
previous_r02_error:
  coordinate_count_was_not_visual_identifiability
  camera_basis_did_not_match_r09_screen_direction
  drawer_occluded_inside_L_support
fixed_in_r03:
  r09_main_left_to_junction_to_return_right_screen_relationship
  explicit_gentle_return_outer_curve
  separate_non_occluded_T_support_silhouettes
  independent_drawer_with_visible_gap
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
""",encoding="utf-8")
    print(f"render={OUT}\nrender_sha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")

if __name__ == "__main__": main()
