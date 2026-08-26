"""Three-panel direction-conflict diagnostic. No 3D geometry or ImageGen."""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
ANCHOR = ROOT / "work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png"
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r01.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r01.metadata.yaml"

TABLETOP = [(0.10,0.45),(1.25,0.45),(1.25,0.16),(1.90,0.16),(1.90,0.88),(0.10,0.88)]
CONTACTS = {
    "S1 main-end": (0.24,0.67),
    "S2 inside-L": (1.27,0.49),
    "S3 return-end": (1.72,0.35),
    "D drawer": (1.49,0.66),
}

BG=(18,25,34); PANEL=(29,39,51); WHITE=(239,246,251); MUTED=(172,190,204)
CYAN=(83,205,244); ORANGE=(255,166,79); MAGENTA=(225,111,214); GREEN=(101,220,155)
YELLOW=(255,211,84); RED=(250,105,105); GRID=(103,186,224)

def font(size:int,bold=False):
    names=[r"C:\Windows\Fonts\malgunbd.ttf",r"C:\Windows\Fonts\arialbd.ttf"] if bold else [r"C:\Windows\Fonts\malgun.ttf",r"C:\Windows\Fonts\arial.ttf"]
    for name in names:
        try:return ImageFont.truetype(name,size)
        except OSError:pass
    return ImageFont.load_default()

def text(d,xy,value,size,color=WHITE,bold=False): d.text(xy,value,font=font(size,bold),fill=color)

def arrow(d,a,b,color,width=4):
    d.line([a,b],fill=color,width=width)
    import math
    ang=math.atan2(b[1]-a[1],b[0]-a[0])
    for off in (2.55,-2.55):
        q=(b[0]+int(13*math.cos(ang+off)),b[1]+int(13*math.sin(ang+off)))
        d.line([b,q],fill=color,width=width)

def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()

canvas=Image.new("RGB",(1920,1080),BG); d=ImageDraw.Draw(canvas)
text(d,(42,25),"RESEARCH-SEAT L-DESK — DIRECTION CONFLICT DIAGNOSTIC r01",30,WHITE,True)
text(d,(42,65),"No ImageGen • no 3D volume • approved files unchanged • fixed 0° coordinates and projection basis",16,MUTED)

boxes=[(35,110,620,650),(665,110,1250,650),(1295,110,1880,650)]
for box in boxes:d.rounded_rectangle(box,radius=15,fill=PANEL,outline=(58,75,92),width=2)

# PANEL A — source anchor with annotations. Original is copied/read-only.
text(d,(55,128),"PANEL A — APPROVED STRUCTURE ANCHOR (ANNOTATED COPY)",18,WHITE,True)
src=Image.open(ANCHOR).convert("RGB")
src.thumbnail((545,455),Image.Resampling.LANCZOS)
ax,ay=55,175
canvas.paste(src,(ax,ay)); sx=src.width/1330; sy=src.height/1182
q=lambda x,y:(ax+round(x*sx),ay+round(y*sy))
# Anchor roles, not a new trace/geometry approval.
arrow(d,q(65,430),q(625,326),CYAN,5); text(d,q(80,355),"LONG MAIN ARM",14,CYAN,True)
arrow(d,q(680,326),q(1045,416),ORANGE,5); text(d,q(820,330),"SHORT RETURN",14,ORANGE,True)
d.line([q(600,420),q(660,405),q(725,423)],fill=MAGENTA,width=5); text(d,q(525,440),"INSIDE 90° CONCAVE CORNER",12,MAGENTA,True)
arrow(d,q(620,640),q(620,770),GREEN,5); text(d,q(455,750),"FRONT / USER OPEN SIDE",13,GREEN,True)
arrow(d,q(620,315),q(620,225),GRID,4); text(d,q(635,225),"BACK",13,GRID,True)
for label,xy in [("S1",(151,610)),("S2",(654,555)),("S3",(980,585)),("D",(835,610))]:
    cx,cy=q(*xy); d.ellipse((cx-14,cy-14,cx+14,cy+14),fill=BG,outline=YELLOW,width=3); text(d,(cx-10,cy-11),label,12,YELLOW,True)
arrow(d,q(884,650),q(960,650),YELLOW,3); text(d,q(790,680),"D adjacent to S3, separate",11,YELLOW)

# PANEL B — exact pure plan coordinates, no height or volumes.
text(d,(685,128),"PANEL B — APPROVED PLAN COORDINATES [2,1]",18,WHITE,True)
bx,by=715,235; ux,uy=245,300
d.rectangle((bx,by,bx+2*ux,by+uy),fill=(36,57,70),outline=GRID,width=3)
d.line((bx+ux,by,bx+ux,by+uy),fill=GRID,width=2)
def plan(q):return bx+round(q[0]*ux),by+round(q[1]*uy)
pp=[plan(q) for q in TABLETOP]
d.polygon(pp,fill=(211,221,227),outline=WHITE); d.line(pp+[pp[0]],fill=WHITE,width=4,joint="curve")
text(d,(bx+8,by+8),"tile 1",13,MUTED); text(d,(bx+ux+8,by+8),"tile 2",13,MUTED)
colors=[CYAN,MAGENTA,ORANGE,YELLOW]
offsets=[(-86,15),(-74,18),(12,-34),(14,12)]
for (name,qv),color,off in zip(CONTACTS.items(),colors,offsets):
    x,y=plan(qv); d.ellipse((x-7,y-7,x+7,y+7),fill=color,outline=BG,width=2)
    text(d,(x+off[0],y+off[1]),f"{name}\n[{qv[0]:.2f},{qv[1]:.2f}]",11,color,True)
text(d,(690,560),"Tabletop polygon (fixed):",12,MUTED,True)
text(d,(690,583),"[.10,.45] [.1.25,.45] [1.25,.16] [1.90,.16]",10,MUTED)
text(d,(690,602),"[1.90,.88] [.10,.88]  • bounds x=[.10,1.90], y=[.16,.88]",10,MUTED)

# PANEL C — fixed projection-anchor basis, coordinates unchanged.
text(d,(1315,128),"PANEL C — FIXED COORDS THROUGH APPROVED 0° BASIS",18,WHITE,True)
cx,cy=1535,355; scale=5
def iso(q):return cx+round((q[0]-q[1])*32*scale),cy+round((q[0]+q[1])*16*scale)
for ix in range(2):
    cell=[(ix,0),(ix+1,0),(ix+1,1),(ix,1)]
    ip=[iso(q) for q in cell]; d.polygon(ip,fill=(37,68,86),outline=GRID); d.line(ip+[ip[0]],fill=GRID,width=3)
ip=[iso(q) for q in TABLETOP]; d.polygon(ip,fill=(0,0,0)); d.line(ip+[ip[0]],fill=WHITE,width=5,joint="curve")
for (name,qv),color in zip(CONTACTS.items(),colors):
    x,y=iso(qv); d.ellipse((x-8,y-8,x+8,y+8),fill=color,outline=BG,width=2); text(d,(x+10,y-9),name.split()[0],12,color,True)
arrow(d,(1330,560),(1490,640),CYAN,4); text(d,(1315,642),"x basis = [+32,+16]",12,CYAN,True)
arrow(d,(1785,560),(1625,640),ORANGE,4); text(d,(1655,642),"y basis = [-32,+16]",12,ORANGE,True)
text(d,(1325,190),"Same polygon and S1/S2/S3/D coordinates as Panel B.",12,MUTED)
text(d,(1325,214),"No visibility repair; no point moved.",12,MUTED)

# Comparison and decision boundary.
d.rounded_rectangle((35,685,1880,1040),radius=15,fill=(24,33,43),outline=(58,75,92),width=2)
text(d,(55,705),"A ↔ C DIRECTION COMPARISON",20,WHITE,True)
rows=[
 ("Long main arm", "Anchor: left outer end → junction rises screen-right", "Fixed basis: approved x direction falls screen-right", "FAIL"),
 ("Short return", "Anchor: junction → screen-right return", "Fixed polygon/basis yields a different concavity/branch relation", "FAIL"),
 ("Inside concave corner", "Anchor: opens toward the front/user workspace", "Projected outline opens on a different screen-side relation", "FAIL"),
 ("Front / user-open side", "Anchor: lower foreground opening", "Plan metadata has no approved front/back axis mapping to anchor", "FAIL"),
 ("Bounds / occupancy", "Structure role only", "x=[.10,1.90], y=[.16,.88], both tiles used", "PASS"),
 ("S1/S2/S3/D coordinates", "Roles are explicit in structure anchor", "Exact approved coordinates retained", "PASS (plan only)"),
]
col=[55,300,850,1715]; y=750
for h,x in zip(["ITEM","PANEL A","PANEL C","RESULT"],col):text(d,(x,y),h,13,MUTED,True)
y+=30
for item,a,c,res in rows:
    d.line((50,y-6,1860,y-6),fill=(52,66,79),width=1)
    text(d,(col[0],y),item,12,WHITE,True); text(d,(col[1],y),a,11,MUTED); text(d,(col[2],y),c,11,MUTED); text(d,(col[3],y),res,12,GREEN if res.startswith("PASS") else RED,True); y+=38
text(d,(55,995),"STOP: A and C directions conflict. Do not create another 0° 3D/material render until the user selects Candidate A or B.",14,RED,True)

canvas.save(OUT,quality=95)
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-direction-conflict-diagnostic
category: reference
status: review
revision: r01
operation: deterministic-three-panel-2d-direction-diagnostic
imagegen_used: false
three_d_render_used: false
panel_A:
  source: ../../approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png
  operation: annotated-copy-only
panel_B:
  logical_footprint: [2,1]
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  contacts: {{ S1: [0.24,0.67], S2: [1.27,0.49], S3: [1.72,0.35], D: [1.49,0.66] }}
panel_C:
  projection_type: orthographic-isometric
  logical_tile_pixels: [64,32]
  column_vector_pixels: [32,16]
  row_vector_pixels: [-32,16]
  coordinates_changed: false
comparison:
  long_main_arm_screen_direction: fail
  short_return_screen_direction_and_branch_relation: fail
  inside_concave_corner_screen_relation: fail
  front_user_open_side_mapping: fail-missing-approved-axis-mapping
  bounds_and_two_tile_occupancy: pass
  support_and_drawer_coordinates: pass-plan-only
root_cause: >-
  The structural anchor approved screen roles, while the planar blockout approved
  exact grid coordinates, but no explicit mapping was approved between the
  anchor's main/return/front/back roles and projection r03's column/row axes.
decision_candidates:
  A: keep all planar coordinates; change only the 0-degree camera/axis direction mapping; affects approved projection/orientation mapping and requires reapproval of that scope
  B: keep projection r03 basis; remap tabletop polygon and S1/S2/S3/D coordinates; affects the approved planar blockout and requires reapproval of planar coordinates
applied_resolution: none-awaiting-user-decision
output:
  path: {OUT}
  sha256: {sha(OUT)}
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
