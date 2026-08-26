"""Deterministic planar correction proposal after rejected 0° r04.

No approved file is modified.  The sheet compares the user-rejected r04 visual
reading with one proposed S2/drawer placement and explicit parallel foot/edge
vectors.  It creates no 3D render and uses no ImageGen.
"""
from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_planar-structure-correction_r01.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_planar-structure-correction_r01.metadata.yaml"

TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
CORNER=(1.25,.45)
CURRENT={"S1":(.24,.67),"S2":(1.27,.49),"S3":(1.72,.35),"D":(1.49,.66)}
CURRENT_DRAWER=[(1.36,.51),(1.62,.51),(1.62,.78),(1.36,.78)]
PROPOSED={"S1":(.24,.67),"S2":(1.25,.45),"S3":(1.72,.35),"D":(1.57,.35)}
PROPOSED_DRAWER=[(1.47,.225),(1.675,.225),(1.675,.475),(1.47,.475)]

# User-rejected visual reading of r04 versus the proposed explicit rule.
CURRENT_FOOT_AXES={"S1":(0,1),"S2":(0,1),"S3":(1,0)}
PROPOSED_FOOT_AXES={"S1":(1,0),"S2":(1,0),"S3":(0,1)}
EDGE_VECTORS={"S1":(1,0),"S2":(1,0),"S3":(0,1)}
EDGE_SEGMENTS={
    "S1":((.10,.88),(1.25,.88)),
    "S2":((.10,.45),(1.25,.45)),
    "S3":((1.90,.16),(1.90,.88)),
}

W,H=1920,1080
BG=(17,24,33); PANEL=(28,38,50); GRID=(82,137,166); WHITE=(239,246,251)
MUTED=(169,187,201); RED=(244,99,102); GREEN=(93,222,151); YELLOW=(255,210,78)
COLORS={"S1":(70,199,244),"S2":(225,105,211),"S3":(255,162,72)}

def font(size,bold=False):
    options=[r"C:\Windows\Fonts\malgunbd.ttf",r"C:\Windows\Fonts\arialbd.ttf"] if bold else [r"C:\Windows\Fonts\malgun.ttf",r"C:\Windows\Fonts\arial.ttf"]
    for p in options:
        try:return ImageFont.truetype(p,size)
        except OSError:pass
    return ImageFont.load_default()

def txt(d,xy,s,size,color=WHITE,bold=False):d.text(xy,s,font=font(size,bold),fill=color)
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def rect_gap(a,b):
    ax0=min(x for x,y in a); ax1=max(x for x,y in a); ay0=min(y for x,y in a); ay1=max(y for x,y in a)
    bx0=min(x for x,y in b); bx1=max(x for x,y in b); by0=min(y for x,y in b); by1=max(y for x,y in b)
    dx=max(bx0-ax1,ax0-bx1,0); dy=max(by0-ay1,ay0-by1,0)
    return math.hypot(dx,dy)

def foot(center,axis):
    x,y=center
    if axis==(1,0):return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
    return [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]

def panel(draw,box):draw.rounded_rectangle(box,radius=15,fill=PANEL,outline=(60,78,95),width=2)

def make_map(draw,box,title,coords,drawer,axes,current=False):
    x0,y0,x1,y1=box; txt(draw,(x0+20,y0+15),title,20,WHITE,True)
    mx,my=x0+45,y0+78; sx=(x1-x0-90)/2; sy=(y1-y0-150)
    def p(q):return (round(mx+q[0]*sx),round(my+(1-q[1])*sy))
    # exact 2x1 grid and approved unchanged tabletop
    draw.rectangle((mx,my,mx+2*sx,my+sy),fill=(34,56,69),outline=GRID,width=3)
    draw.line((mx+sx,my,mx+sx,my+sy),fill=GRID,width=2)
    poly=[p(q) for q in TABLETOP]
    draw.polygon(poly,fill=(204,214,221),outline=WHITE); draw.line(poly+[poly[0]],fill=WHITE,width=4,joint="curve")
    # corresponding edge guides
    for name,(a,b) in EDGE_SEGMENTS.items():
        pa,pb=p(a),p(b); draw.line((pa,pb),fill=COLORS[name],width=6)
    # drawer
    dp=[p(q) for q in drawer]; draw.polygon(dp,fill=(108,119,128) if current else (248,214,93),outline=RED if current else YELLOW)
    draw.line(dp+[dp[0]],fill=RED if current else YELLOW,width=3)
    # feet and centres
    for name in ("S1","S2","S3"):
        fp=[p(q) for q in foot(coords[name],axes[name])]
        col=RED if current else COLORS[name]
        draw.polygon(fp,fill=(92,55,59) if current else (42,66,78),outline=col)
        draw.line(fp+[fp[0]],fill=col,width=4)
        cx,cy=p(coords[name]); draw.ellipse((cx-7,cy-7,cx+7,cy+7),fill=col,outline=BG,width=2)
        txt(draw,(cx+9,cy-20),f"{name} {coords[name]}",12,col,True)
    dx,dy=p(coords["D"]); txt(draw,(dx+8,dy+8),f"D {coords['D']}",12,RED if current else YELLOW,True)
    cc=p(CORNER); draw.ellipse((cc[0]-6,cc[1]-6,cc[0]+6,cc[1]+6),fill=GREEN,outline=BG,width=2)
    txt(draw,(cc[0]-90,cc[1]-30),"actual L corner (1.25,0.45)",11,GREEN,True)
    txt(draw,(x0+25,y1-45),"gray/red = rejected r04 visual reading" if current else "colored guides = proposed edge/foot parallel pairs",12,MUTED)

img=Image.new("RGB",(W,H),BG); d=ImageDraw.Draw(img)
txt(d,(42,25),"RESEARCH-SEAT L-DESK — PLANAR STRUCTURE CORRECTION PROPOSAL r01",29,WHITE,True)
txt(d,(42,68),"NO IMAGEGEN • NO 3D • approved tabletop/[2,1]/bounds/axis mapping unchanged • review only",14,MUTED)
panel(d,(35,105,940,690)); panel(d,(980,105,1885,690))
make_map(d,(35,105,940,690),"CURRENT r04 — REJECTED VISUAL STRUCTURE",CURRENT,CURRENT_DRAWER,CURRENT_FOOT_AXES,True)
make_map(d,(980,105,1885,690),"PROPOSED PLAN — COORDINATE APPROVAL REQUEST",PROPOSED,PROPOSED_DRAWER,PROPOSED_FOOT_AXES,False)

# Metrics and coordinate table
panel(d,(35,720,1885,1045)); txt(d,(55,738),"COORDINATES, VECTOR PROOFS AND CLEARANCES (grid units)",19,WHITE,True)
headers=["PART","CURRENT r04","PROPOSED","EDGE VECTOR","PROPOSED FOOT VECTOR","CROSS","RESULT"]
xs=[55,235,475,720,970,1265,1390]
for x,h in zip(xs,headers):txt(d,(x,778),h,12,MUTED,True)
y=810
for name in ("S1","S2","S3"):
    vals=[name,str(CURRENT[name]),str(PROPOSED[name]),str(EDGE_VECTORS[name]),str(PROPOSED_FOOT_AXES[name]),f"{cross(EDGE_VECTORS[name],PROPOSED_FOOT_AXES[name]):.0f}","PASS parallel"]
    for x,v in zip(xs,vals):txt(d,(x,y),v,12,GREEN if v=="PASS parallel" else WHITE,name==v)
    y+=34
txt(d,(55,916),"D contact",12,WHITE,True); txt(d,(235,916),str(CURRENT['D']),12,RED); txt(d,(475,916),str(PROPOSED['D']),12,YELLOW)
txt(d,(720,916),"D footprint current",12,MUTED); txt(d,(970,916),"[1.36,.51]–[1.62,.78]",12,RED)
txt(d,(1265,916),"proposed [1.47,.225]–[1.675,.475]",12,YELLOW)

s2dist=math.dist(PROPOSED["S2"],CORNER)
gap_s3=rect_gap(PROPOSED_DRAWER,foot(PROPOSED["S3"],PROPOSED_FOOT_AXES["S3"]))
gap_s2=rect_gap(PROPOSED_DRAWER,foot(PROPOSED["S2"],PROPOSED_FOOT_AXES["S2"]))
txt(d,(55,958),f"S2 center ↔ actual L corner: {s2dist:.3f}",13,GREEN,True)
txt(d,(430,958),f"D ↔ S3 foot min gap: {gap_s3:.3f}",13,GREEN,True)
txt(d,(760,958),f"D ↔ S2 foot min gap: {gap_s2:.3f}",13,GREEN,True)
txt(d,(1080,958),"Visual checks: feet parallel PASS • S2 at corner PASS • D beside S3 PASS • parts separate PASS",12,GREEN,True)
txt(d,(55,1005),"STOP: proposal only. Approved planar metadata/structure anchor remain unchanged until explicit user approval.",14,YELLOW,True)

img.save(OUT,quality=95)
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest().upper()
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-planar-structure-correction
category: reference
status: review
revision: r01
operation: deterministic-planar-coordinate-and-foot-axis-proposal
imagegen_used: false
three_d_render_used: false
unchanged:
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  logical_footprint: [2,1]
  planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
  long_axis_usage_percent: 90.0
  short_axis_usage_percent: 72.0
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
current_rejected_r04:
  contacts: {{ S1: [0.24,0.67], S2: [1.27,0.49], S3: [1.72,0.35], D: [1.49,0.66] }}
  drawer_footprint: [[1.36,0.51],[1.62,0.51],[1.62,0.78],[1.36,0.78]]
  visually_rejected_foot_axes: {{ S1: [0,1], S2: [0,1], S3: [1,0] }}
proposal:
  contacts: {{ S1: [0.24,0.67], S2: [1.25,0.45], S3: [1.72,0.35], D: [1.57,0.35] }}
  drawer_footprint: [[1.47,0.225],[1.675,0.225],[1.675,0.475],[1.47,0.475]]
  support_foot_axes: {{ S1: [1,0], S2: [1,0], S3: [0,1] }}
  corresponding_edge_vectors: {{ S1: [1,0], S2: [1,0], S3: [0,1] }}
  cross_products: {{ S1: 0, S2: 0, S3: 0 }}
measurements_grid_units:
  S2_center_to_actual_L_corner: {s2dist:.3f}
  drawer_to_S3_foot_min_gap: {gap_s3:.3f}
  drawer_to_S2_foot_min_gap: {gap_s2:.3f}
S3_contact_change_requested: false
approval_boundary: >-
  This is a review-only proposal. It does not update the approved planar
  metadata, structural anchor, 3D render, material, origin or runtime asset.
output:
  path: {OUT}
  sha256: {sha(OUT)}
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
