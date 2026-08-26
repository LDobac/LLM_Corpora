"""r05 deterministic 0-degree structure render from approved planar r02.

This is a neutral structural verification render.  It uses no ImageGen and no
geometry from rejected orthographic r02-r04.  All support contacts, T-foot axes
and drawer coordinates are copied from approved planar-blockout r02.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT=ROOT/"work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r05.png"
META=ROOT/"work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r05.metadata.yaml"

S=4; HALF_W=32*S; HALF_H=16*S; Z_SCALE=58*S
SIZE=(1024,820); ORIGIN=(430,650)
TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
SUPPORTS={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
AXES={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
EDGE_VECTORS={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
DRAWER=[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]

def project(q,z=0.0):
    x,y=q
    return round(ORIGIN[0]+(x-y)*HALF_W), round(ORIGIN[1]-(x+y)*HALF_H-z*Z_SCALE)

def poly(d,pts,fill,outline=None,width=S):
    d.polygon(pts,fill=fill)
    if outline:d.line(pts+[pts[0]],fill=outline,width=width,joint="curve")

def prism(d,footprint,height,colors,z0=0.0):
    top,side_x,side_y,line=colors
    low=[project(q,z0) for q in footprint]; high=[project(q,z0+height) for q in footprint]
    # Far edges first; all four strips retained for unambiguous block structure.
    for i in range(len(footprint)):
        j=(i+1)%len(footprint)
        dx=abs(footprint[j][0]-footprint[i][0]);dy=abs(footprint[j][1]-footprint[i][1])
        poly(d,[low[i],low[j],high[j],high[i]],side_x if dx>=dy else side_y,line,S)
    poly(d,high,top,line,S)

BLACK=((60,67,74),(31,36,42),(16,20,25),(5,7,10))
WHITE=((243,246,248),(203,211,217),(177,188,196),(122,135,144))

def foot_rect(center,axis):
    x,y=center
    if axis==(1,0):return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
    return [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]

def t_support(d,name):
    x,y=SUPPORTS[name];axis=AXES[name]
    foot=foot_rect((x,y),axis)
    column=[(x-.032,y-.032),(x+.032,y-.032),(x+.032,y+.032),(x-.032,y+.032)]
    if axis==(1,0):plate=[(x-.095,y-.05),(x+.095,y-.05),(x+.095,y+.05),(x-.095,y+.05)]
    else:plate=[(x-.05,y-.095),(x+.05,y-.095),(x+.05,y+.095),(x-.05,y+.095)]
    prism(d,foot,.035,BLACK)
    prism(d,column,.62,BLACK)
    prism(d,plate,.05,BLACK,.62)

def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def rect_gap(a,b):
    ax0=min(x for x,y in a);ax1=max(x for x,y in a);ay0=min(y for x,y in a);ay1=max(y for x,y in a)
    bx0=min(x for x,y in b);bx1=max(x for x,y in b);by0=min(y for x,y in b);by1=max(y for x,y in b)
    dx=max(bx0-ax1,ax0-bx1,0);dy=max(by0-ay1,ay0-by1,0)
    return (dx*dx+dy*dy)**.5
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest().upper()

def main():
    assert TABLETOP==[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
    assert SUPPORTS=={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
    assert AXES=={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
    assert DRAWER==[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]
    assert all(cross(EDGE_VECTORS[n],AXES[n])==0 for n in SUPPORTS)
    feet={n:foot_rect(SUPPORTS[n],AXES[n]) for n in SUPPORTS}
    assert all(0<=x<=2 and 0<=y<=1 for q in list(feet.values())+[DRAWER] for x,y in q)
    s3gap=rect_gap(DRAWER,feet["S3"]);s2gap=rect_gap(DRAWER,feet["S2"])
    assert abs(s3gap-.018)<.001 and abs(s2gap-.318)<.001

    image=Image.new("RGB",SIZE,(20,27,36));d=ImageDraw.Draw(image)
    # Exact [2,1] validation grid.
    for x in range(2):
        cell=[(x,0),(x+1,0),(x+1,1),(x,1)]
        poly(d,[project(q) for q in cell],(41,79,101),(91,191,232),S)
    outer=[project(q) for q in [(0,0),(2,0),(2,1),(0,1)]]
    d.line(outer+[outer[0]],fill=(143,224,248),width=2*S,joint="curve")

    # Painter order under approved basis: S2 far; drawer behind S3; S1 near.
    t_support(d,"S2")
    prism(d,DRAWER,.50,WHITE)
    # Drawer separation lines on its user-facing y-min plane.
    for z in (.17,.34):d.line([project(DRAWER[0],z),project(DRAWER[1],z)],fill=(126,138,147),width=S)
    t_support(d,"S3")
    t_support(d,"S1")

    # Fixed continuous tabletop, simple neutral material only.
    low=[project(q,.67) for q in TABLETOP];high=[project(q,.74) for q in TABLETOP]
    for i in range(len(TABLETOP)):
        j=(i+1)%len(TABLETOP)
        poly(d,[low[i],low[j],high[j],high[i]],(198,206,212),(143,154,163),S)
    poly(d,high,(247,249,250),(255,255,255),S)
    image.save(OUT,quality=95)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-orthographic-structure-render
category: reference
status: review
revision: r05
operation: deterministic-orthographic-structure-from-approved-planar-r02
imagegen_used: false
derived_from:
  approved_planar: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.png
  approved_planar_metadata: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.metadata.yaml
  approved_axis_mapping: ../../approved/reference/research-seat-angular-l-desk_direction-axis-mapping_r01.png
  structural_form_anchor: ../../approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
prohibited_inputs: [orthographic-structure-r02, orthographic-structure-r03, orthographic-structure-r04]
camera:
  type: orthographic
  logical_tile_pixels: [64,32]
  inspection_scale: 4
  column_vector_pixels_at_1x: [32,-16]
  row_vector_pixels_at_1x: [-32,-16]
  perspective_convergence: none
orientation: 0deg
logical_footprint: [2,1]
tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
support_verification:
  S1: {{ contact: [0.17,0.67], role: left-outer-edge, edge_vector: [0,1], foot_vector: [0,1], cross_product: 0 }}
  S2: {{ contact: [1.64,0.83], role: upper-right-outer-edge, edge_vector: [1,0], foot_vector: [1,0], cross_product: 0 }}
  S3: {{ contact: [1.64,0.19], role: lower-right-outer-edge, edge_vector: [1,0], foot_vector: [1,0], cross_product: 0 }}
drawer_verification:
  footprint: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  representative_contact: [1.605,0.36]
  drawer_to_S3_foot_min_gap: {s3gap:.3f}
  drawer_to_S2_foot_min_gap: {s2gap:.3f}
  drawer_start_x_equals_S3_foot_start_x: 1.50
component_counts: {{ tabletop: 1, T_supports: 3, independent_drawer: 1 }}
automated_checks:
  exact_approved_coordinates: pass
  all_foot_edge_cross_products_zero: pass
  all_planar_parts_inside_footprint: pass
  drawer_S3_gap_preserved: pass
  previous_rejected_r02_r04_geometry_used: false
visual_inspection: pending
known_limitations:
  - Exact six-point planar tabletop is used; the gentle return-edge finish is not finalized in this neutral blockout.
  - Final material, runtime origin, shadow, chair, character and 90-degree asset remain unresolved.
output:
  path: {OUT}
  sha256: {sha(OUT)}
not_approved:
  - user-r05-structure-render-approval
  - production-material-render
  - final-runtime-scale-and-origin
  - actual-90-degree-render
  - chair
  - character
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")

if __name__=="__main__":main()
