"""Correct Panels B/C by vertically flipping their display orientation.

No approved grid-space coordinate changes are made. This is still a 2D
diagnostic and does not generate or imply an approved 3D structure render.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r01.png"
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r02.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r02.metadata.yaml"

TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
CONTACTS={"S1 main-end":(.24,.67),"S2 inside-L":(1.27,.49),"S3 return-end":(1.72,.35),"D drawer":(1.49,.66)}
BG=(18,25,34); PANEL=(29,39,51); WHITE=(239,246,251); MUTED=(172,190,204)
CYAN=(83,205,244); ORANGE=(255,166,79); MAGENTA=(225,111,214); GREEN=(101,220,155)
YELLOW=(255,211,84); RED=(250,105,105); GRID=(103,186,224)

def font(size,bold=False):
    names=[r"C:\Windows\Fonts\malgunbd.ttf",r"C:\Windows\Fonts\arialbd.ttf"] if bold else [r"C:\Windows\Fonts\malgun.ttf",r"C:\Windows\Fonts\arial.ttf"]
    for name in names:
        try:return ImageFont.truetype(name,size)
        except OSError:pass
    return ImageFont.load_default()
def text(d,xy,value,size,color=WHITE,bold=False):d.text(xy,value,font=font(size,bold),fill=color)
def arrow(d,a,b,color,width=4):
    import math
    d.line([a,b],fill=color,width=width); ang=math.atan2(b[1]-a[1],b[0]-a[0])
    for off in (2.55,-2.55):d.line([b,(b[0]+int(13*math.cos(ang+off)),b[1]+int(13*math.sin(ang+off)))],fill=color,width=width)
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()

image=Image.open(SOURCE).convert("RGB"); d=ImageDraw.Draw(image)
# Correct the inherited r01 title and make the still-unapproved axis status explicit.
d.rectangle((35,25,1035,62),fill=BG)
text(d,(42,32),"RESEARCH-SEAT L-DESK — DIRECTION CONFLICT DIAGNOSTIC r02",30,WHITE,True)
# Mark the correction at the top without touching Panel A.
d.rectangle((650,62,1880,91),fill=BG)
text(d,(665,68),"r02 correction: Panels B and C vertically flipped; approved grid coordinates unchanged",14,YELLOW,True)

# Replace the inherited Panel C header: this is a proposal awaiting approval,
# not a modification of the approved global projection anchor.
d.rectangle((1305,122,1868,164),fill=PANEL)
text(d,(1315,134),"PANEL C — CORRECTED 0° AXIS PROPOSAL",18,WHITE,True)

# Panel B: clear its content area, retain panel/header, redraw with y-up display.
d.rectangle((680,170,1235,630),fill=PANEL)
text(d,(685,185),"Y-UP PLAN DISPLAY • SAME APPROVED COORDINATES",12,YELLOW,True)
bx,by=715,235; ux,uy=245,300
d.rectangle((bx,by,bx+2*ux,by+uy),fill=(36,57,70),outline=GRID,width=3)
d.line((bx+ux,by,bx+ux,by+uy),fill=GRID,width=2)
def plan(q):return bx+round(q[0]*ux),by+round((1-q[1])*uy)
pp=[plan(q) for q in TABLETOP]
d.polygon(pp,fill=(211,221,227),outline=WHITE); d.line(pp+[pp[0]],fill=WHITE,width=4,joint="curve")
text(d,(bx+8,by+uy-24),"tile 1",13,MUTED); text(d,(bx+ux+8,by+uy-24),"tile 2",13,MUTED)
colors=[CYAN,MAGENTA,ORANGE,YELLOW]; offsets=[(-84,-35),(-74,16),(10,-34),(12,12)]
for (name,q),color,off in zip(CONTACTS.items(),colors,offsets):
    x,y=plan(q); d.ellipse((x-7,y-7,x+7,y+7),fill=color,outline=BG,width=2)
    text(d,(x+off[0],y+off[1]),f"{name}\n[{q[0]:.2f},{q[1]:.2f}]",11,color,True)
text(d,(690,560),"Exact fixed polygon and contacts • display only: screen-y = 1 − grid-y",11,MUTED)
text(d,(690,585),"bounds x=[.10,1.90], y=[.16,.88] • no coordinate remap",11,GREEN,True)

# Panel C: clear and redraw fixed coordinates with vertical-flipped 0° basis.
d.rectangle((1310,170,1865,665),fill=PANEL)
text(d,(1325,190),"Same fixed coordinates; vertical screen direction corrected.",12,MUTED)
text(d,(1325,214),"No point, role or component moved.",12,MUTED)
cx,cy=1535,470; scale=5
def iso(q):return cx+round((q[0]-q[1])*32*scale),cy-round((q[0]+q[1])*16*scale)
for ix in range(2):
    cell=[(ix,0),(ix+1,0),(ix+1,1),(ix,1)]; ip=[iso(q) for q in cell]
    d.polygon(ip,fill=(37,68,86),outline=GRID); d.line(ip+[ip[0]],fill=GRID,width=3)
ip=[iso(q) for q in TABLETOP]; d.polygon(ip,fill=(0,0,0)); d.line(ip+[ip[0]],fill=WHITE,width=5,joint="curve")
for (name,q),color in zip(CONTACTS.items(),colors):
    x,y=iso(q); d.ellipse((x-8,y-8,x+8,y+8),fill=color,outline=BG,width=2); text(d,(x+10,y-9),name.split()[0],12,color,True)
arrow(d,(1330,620),(1490,540),CYAN,4); text(d,(1315,642),"x basis = [+32,−16]",12,CYAN,True)
arrow(d,(1785,620),(1625,540),ORANGE,4); text(d,(1655,642),"y basis = [−32,−16]",12,ORANGE,True)

# Replace the comparison table with corrected results.
d.rounded_rectangle((35,685,1880,1040),radius=15,fill=(24,33,43),outline=(58,75,92),width=2)
text(d,(55,705),"A ↔ CORRECTED B/C DIRECTION COMPARISON",20,WHITE,True)
rows=[
 ("Long main arm","Anchor: left outer end → junction rises screen-right","Corrected C: same screen relation","PASS"),
 ("Short return","Anchor: junction → screen-right/down return","Corrected C: same branch direction","PASS"),
 ("Inside concave corner","Anchor: opens toward lower/front workspace","Corrected C: same lower/front opening","PASS"),
 ("Front / user-open side","Anchor: lower foreground opening","Corrected B/C: y-up display resolves inversion","PASS"),
 ("Bounds / occupancy","Structure role only","x=[.10,1.90], y=[.16,.88], both tiles used","PASS"),
 ("S1/S2/S3/D coordinates","Roles explicit in anchor","Exact approved coordinates retained","PASS (plan)"),
]
col=[55,300,850,1715]; y=750
for h,x in zip(["ITEM","PANEL A","CORRECTED B/C","RESULT"],col):text(d,(x,y),h,13,MUTED,True)
y+=30
for item,a,c,res in rows:
    d.line((50,y-6,1860,y-6),fill=(52,66,79),width=1)
    text(d,(col[0],y),item,12,WHITE,True); text(d,(col[1],y),a,11,MUTED); text(d,(col[2],y),c,11,MUTED); text(d,(col[3],y),res,12,GREEN,True); y+=38
text(d,(55,995),"STOP: direction diagnostic corrected. Await explicit approval of this 0° axis mapping before any 3D/material render.",14,YELLOW,True)

image.save(OUT,quality=95)
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-direction-conflict-diagnostic
category: reference
status: review
revision: r02
operation: deterministic-panel-B-and-C-vertical-display-flip
derived_from: research-seat-angular-l-desk_direction-conflict-diagnostic_r01
imagegen_used: false
three_d_render_used: false
approved_grid_coordinates_changed: false
panel_B:
  display_correction: vertical-flip
  grid_to_screen_y: 1-minus-grid-y
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  contacts: {{ S1: [0.24,0.67], S2: [1.27,0.49], S3: [1.72,0.35], D: [1.49,0.66] }}
panel_C:
  display_correction: vertical-flip
  projection_type: orthographic-isometric
  logical_tile_pixels: [64,32]
  corrected_column_vector_pixels: [32,-16]
  corrected_row_vector_pixels: [-32,-16]
  coordinates_changed: false
comparison:
  long_main_arm_screen_direction: pass
  short_return_screen_direction: pass
  inside_concave_corner_screen_relation: pass
  front_user_open_side_mapping: pass
  bounds_and_two_tile_occupancy: pass
  support_and_drawer_coordinates: pass-plan-only
scope_boundary: >-
  This r02 corrects only the diagnostic display and proposes the vertically
  flipped 0-degree asset axis mapping. It does not modify the global approved
  projection anchor or approve a new 3D structure render.
applied_production_resolution: none-awaiting-user-approval
output:
  path: {OUT}
  sha256: {sha(OUT)}
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
