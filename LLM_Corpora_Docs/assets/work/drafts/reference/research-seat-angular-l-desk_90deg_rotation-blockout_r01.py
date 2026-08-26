"""Deterministic 90-degree planar rotation from the approved 0-degree data."""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r01.metadata.yaml")

TABLETOP_0 = [(0.10,0.45),(1.25,0.45),(1.25,0.16),(1.90,0.16),(1.90,0.88),(0.10,0.88)]
SUPPORTS_0 = {"S1":(0.17,0.67),"S2":(1.64,0.83),"S3":(1.64,0.19)}
AXES_0 = {"S1":(0,1),"S2":(1,0),"S3":(1,0)}
DRAWER_0 = [(1.50,0.24),(1.71,0.24),(1.71,0.48),(1.50,0.48)]
DRAWER_FRONT_NORMAL_0 = (-1,0)

# Positive 90-degree orientation: rotate the entire 2x1 local frame clockwise
# into 1x2 while keeping all coordinates positive: (x,y) -> (1-y,x).
def r90(q):
    x,y=q
    return (round(1-y,3),round(x,3))
def v90(v):
    x,y=v
    return (-y,x)

TABLETOP_90=[r90(q) for q in TABLETOP_0]
SUPPORTS_90={n:r90(q) for n,q in SUPPORTS_0.items()}
AXES_90={n:v90(v) for n,v in AXES_0.items()}
DRAWER_90=[r90(q) for q in DRAWER_0]
DRAWER_FRONT_NORMAL_90=v90(DRAWER_FRONT_NORMAL_0)

W,H=1460,900
PANEL_Y=150
S=4
HW,HH=32*S,16*S

def font(size,bold=False):
    p=Path(r"C:\Windows\Fonts")/("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(p),size) if p.exists() else ImageFont.load_default()

def project(q,origin):
    x,y=q
    return (round(origin[0]+(x-y)*HW),round(origin[1]+(x+y)*HH))

def poly(d,points,fill,outline,width=2):
    d.polygon(points,fill=fill)
    d.line(points+[points[0]],fill=outline,width=width,joint="curve")

def foot(center,axis):
    x,y=center
    if axis in ((1,0),(-1,0)):
        return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
    return [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]

COLORS={"S1":(52,195,239),"S2":(222,93,195),"S3":(255,166,64)}

def plan_panel(d,box,footprint,tabletop,supports,axes,drawer,title,orientation):
    x0,y0,x1,y1=box
    d.rounded_rectangle(box,radius=14,fill=(25,35,47),outline=(62,88,104),width=2)
    d.text((x0+20,y0+15),title,font=font(21,True),fill=(235,241,245))
    if footprint==(2,1): origin=(x0+275,y0+360)
    else: origin=(x0+330,y0+300)
    cols,rows=footprint
    for x in range(cols):
        for y in range(rows):
            cell=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
            poly(d,[project(q,origin) for q in cell],(34,68,87),(83,157,192),2)
    pts=[project(q,origin) for q in tabletop]
    poly(d,pts,(204,214,220),(244,248,250),3)
    for name,q in supports.items():
        fp=foot(q,axes[name])
        poly(d,[project(p,origin) for p in fp],(34,42,49),COLORS[name],3)
        cx,cy=project(q,origin)
        d.ellipse((cx-5,cy-5,cx+5,cy+5),fill=COLORS[name],outline=(8,12,16),width=1)
        d.text((cx+8,cy-20),name,font=font(14,True),fill=COLORS[name])
    poly(d,[project(q,origin) for q in drawer],(238,210,88),(255,229,125),3)
    dc=(sum(x for x,y in drawer)/4,sum(y for x,y in drawer)/4)
    sx,sy=project(dc,origin)
    d.text((sx+8,sy-10),"D",font=font(14,True),fill=(255,229,125))
    b=(min(x for x,y in tabletop),max(x for x,y in tabletop),min(y for x,y in tabletop),max(y for x,y in tabletop))
    d.text((x0+20,y1-88),f"footprint {list(footprint)}  bounds x=[{b[0]:.2f},{b[1]:.2f}] y=[{b[2]:.2f},{b[3]:.2f}]",font=font(15),fill=(173,190,201))
    d.text((x0+20,y1-60),f"orientation {orientation}°  same component IDs and local adjacency",font=font(15),fill=(173,190,201))
    return origin

def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest().upper()

def main():
    assert TABLETOP_90==[(.55,.10),(.55,1.25),(.84,1.25),(.84,1.90),(.12,1.90),(.12,.10)]
    assert SUPPORTS_90=={"S1":(.33,.17),"S2":(.17,1.64),"S3":(.81,1.64)}
    assert AXES_90=={"S1":(-1,0),"S2":(0,1),"S3":(0,1)}
    assert DRAWER_90==[(.76,1.50),(.76,1.71),(.52,1.71),(.52,1.50)]
    assert DRAWER_FRONT_NORMAL_90==(0,-1)
    assert all(0<=x<=1 and 0<=y<=2 for q in TABLETOP_90+list(SUPPORTS_90.values())+DRAWER_90 for x,y in [q])
    # Inverse rotation proves this is the same source, not a mirrored redraw.
    inv=lambda q:(round(q[1],3),round(1-q[0],3))
    assert [inv(q) for q in TABLETOP_90]==TABLETOP_0
    assert {n:inv(q) for n,q in SUPPORTS_90.items()}==SUPPORTS_0
    assert [inv(q) for q in DRAWER_90]==DRAWER_0

    im=Image.new("RGB",(W,H),(17,24,33));d=ImageDraw.Draw(im)
    d.text((28,25),"RESEARCH SEAT L-DESK - SAME-SOURCE 0° / 90° ROTATION BLOCKOUT r01",font=font(28,True),fill=(239,244,247))
    d.text((28,67),"No ImageGen - no 2D mirror - exact transform (x,y) -> (1-y,x) - visual render not started",font=font(17),fill=(148,174,190))
    plan_panel(d,(28,115,710,700),(2,1),TABLETOP_0,SUPPORTS_0,AXES_0,DRAWER_0,"APPROVED 0° SOURCE PLAN",0)
    plan_panel(d,(750,115,1432,700),(1,2),TABLETOP_90,SUPPORTS_90,AXES_90,DRAWER_90,"PROPOSED 90° ROTATED PLAN",90)

    # Deterministic mapping table.
    d.rounded_rectangle((28,725,1432,872),radius=12,fill=(24,34,45),outline=(62,88,104),width=2)
    headers=["PART","0° COORD / AXIS","90° COORD / AXIS","CHECK"]
    xs=[50,260,660,1190]
    for x,h in zip(xs,headers): d.text((x,742),h,font=font(16,True),fill=(213,224,231))
    rows=[
        ("S1",f"{SUPPORTS_0['S1']} / {AXES_0['S1']}",f"{SUPPORTS_90['S1']} / {AXES_90['S1']}","PASS same ID"),
        ("S2",f"{SUPPORTS_0['S2']} / {AXES_0['S2']}",f"{SUPPORTS_90['S2']} / {AXES_90['S2']}","PASS same ID"),
        ("S3",f"{SUPPORTS_0['S3']} / {AXES_0['S3']}",f"{SUPPORTS_90['S3']} / {AXES_90['S3']}","PASS same ID"),
        ("D front",str(DRAWER_FRONT_NORMAL_0),str(DRAWER_FRONT_NORMAL_90),"PASS rotated"),
    ]
    for i,row in enumerate(rows):
        y=775+i*23
        for x,v in zip(xs,row): d.text((x,y),v,font=font(14, i==0),fill=(103,222,159) if x==xs[-1] else (190,204,213))
    im.save(OUT)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-rotation-blockout
category: reference
status: review
revision: r01
operation: deterministic-clockwise-90-degree-planar-transform-from-approved-0-degree-data
imagegen_used: false
source:
  material_detail: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png
  material_detail_revision: r01
  planar_reference: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.metadata.yaml
transform:
  formula: [one-minus-y, x]
  inverse_formula: [y, one-minus-x]
  mirror_used: false
  source_footprint: [2,1]
  result_footprint: [1,2]
source_0_degree:
  tabletop: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  supports: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  support_axes: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  drawer: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  drawer_front_normal: [-1,0]
result_90_degree:
  tabletop: [[0.55,0.10],[0.55,1.25],[0.84,1.25],[0.84,1.90],[0.12,1.90],[0.12,0.10]]
  planar_bounds: {{ min_x: 0.12, max_x: 0.84, min_y: 0.10, max_y: 1.90 }}
  long_axis_usage_percent: 90.0
  short_axis_usage_percent: 72.0
  supports: {{ S1: [0.33,0.17], S2: [0.17,1.64], S3: [0.81,1.64] }}
  support_axes: {{ S1: [-1,0], S2: [0,1], S3: [0,1] }}
  drawer: [[0.76,1.50],[0.76,1.71],[0.52,1.71],[0.52,1.50]]
  drawer_contact: [0.64,1.605]
  drawer_front_normal: [0,-1]
verification:
  inverse_transform_restores_tabletop_exactly: pass
  inverse_transform_restores_supports_exactly: pass
  inverse_transform_restores_drawer_exactly: pass
  component_ids_preserved: pass
  support_axes_rotated_mathematically: pass
  all_planar_parts_within_1_by_2: pass
  both_tiles_used: pass
  structural-redesign: false
output:
  path: ../../review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
  sha256: {sha(OUT)}
decision_boundary: >-
  This is a planar rotation approval gate only. It does not approve or create a
  90-degree visual/material render. User approval is required before rendering.
not_approved:
  - user-90-degree-planar-rotation-approval
  - 90-degree-visual-material-render
  - final-runtime-scale-and-origin
  - chair
  - character
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")

if __name__=="__main__": main()
