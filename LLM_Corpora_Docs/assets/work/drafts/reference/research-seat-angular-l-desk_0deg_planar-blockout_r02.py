"""Approved 0-degree planar placement r02 from user-annotated review r03."""
from pathlib import Path
import hashlib, math
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT=ROOT/"work/approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.png"
META=ROOT/"work/approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.metadata.yaml"
TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
SUPPORTS={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
AXES={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
ROLES={"S1":"left outer edge","S2":"upper-right outer edge","S3":"lower-right outer edge"}
EDGE_VECTORS={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
EDGE_SEGMENTS={"S1":((.10,.45),(.10,.88)),"S2":((1.25,.88),(1.90,.88)),"S3":((1.25,.16),(1.90,.16))}
DRAWER=[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]; D=(1.605,.36)
W,H=1600,1080;BG=(17,24,33);PANEL=(28,38,50);WHITE=(239,246,251);MUTED=(169,187,201)
GRID=(82,137,166);GREEN=(93,222,151);YELLOW=(255,210,78);COL={"S1":(70,199,244),"S2":(225,105,211),"S3":(255,162,72)}
def font(s,b=False):
    for p in ([r"C:\Windows\Fonts\malgunbd.ttf",r"C:\Windows\Fonts\arialbd.ttf"] if b else [r"C:\Windows\Fonts\malgun.ttf",r"C:\Windows\Fonts\arial.ttf"]):
        try:return ImageFont.truetype(p,s)
        except OSError:pass
    return ImageFont.load_default()
def txt(d,xy,s,z,c=WHITE,b=False):d.text(xy,s,font=font(z,b),fill=c)
def foot(c,a):
    x,y=c
    return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)] if a==(1,0) else [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]
def gap(a,b):
    ax0=min(x for x,y in a);ax1=max(x for x,y in a);ay0=min(y for x,y in a);ay1=max(y for x,y in a)
    bx0=min(x for x,y in b);bx1=max(x for x,y in b);by0=min(y for x,y in b);by1=max(y for x,y in b)
    return math.hypot(max(bx0-ax1,ax0-bx1,0),max(by0-ay1,ay0-by1,0))
def cross(a,b):return a[0]*b[1]-a[1]*b[0]

img=Image.new("RGB",(W,H),BG);d=ImageDraw.Draw(img)
txt(d,(42,24),"RESEARCH-SEAT L-DESK — APPROVED 0° PLANAR PLACEMENT r02",28,WHITE,True)
txt(d,(42,65),"APPROVED 2026-08-13 • [2,1] • support roles/coordinates, foot axes and drawer placement",14,GREEN,True)
d.rounded_rectangle((35,105,1565,650),radius=15,fill=PANEL,outline=(60,78,95),width=2)
mx,my=170,165;sx=620;sy=420
def p(q):return(round(mx+q[0]*sx),round(my+(1-q[1])*sy))
d.rectangle((mx,my,mx+2*sx,my+sy),fill=(34,56,69),outline=GRID,width=3);d.line((mx+sx,my,mx+sx,my+sy),fill=GRID,width=2)
pp=[p(q) for q in TABLETOP];d.polygon(pp,fill=(204,214,221),outline=WHITE);d.line(pp+[pp[0]],fill=WHITE,width=4)
for n,(a,b) in EDGE_SEGMENTS.items():d.line((p(a),p(b)),fill=COL[n],width=8)
for n in ("S1","S2","S3"):
    fp=[p(q) for q in foot(SUPPORTS[n],AXES[n])];d.polygon(fp,fill=(40,62,74),outline=COL[n]);d.line(fp+[fp[0]],fill=COL[n],width=5)
    q=p(SUPPORTS[n]);d.ellipse((q[0]-8,q[1]-8,q[0]+8,q[1]+8),fill=COL[n],outline=BG,width=2)
    offsets={"S1":(12,-24),"S2":(-180,12),"S3":(-190,12)};off=offsets[n];txt(d,(q[0]+off[0],q[1]+off[1]),f"{n} {SUPPORTS[n]} — {ROLES[n]}",13,COL[n],True)
dp=[p(q) for q in DRAWER];d.polygon(dp,fill=(244,215,91),outline=YELLOW);d.line(dp+[dp[0]],fill=YELLOW,width=5)
q=p(D);txt(d,(q[0]-95,q[1]-18),f"D {D}",14,YELLOW,True)
# Approved alignment plane shared by drawer and S3 foot start x.
align_x=1.50;d.line((p((align_x,.14)),p((align_x,.52))),fill=GREEN,width=4);txt(d,(p((align_x,.52))[0]+8,p((align_x,.52))[1]),"aligned x=1.50",12,GREEN,True)

d.rounded_rectangle((35,680,1565,1045),radius=15,fill=PANEL,outline=(60,78,95),width=2)
txt(d,(55,698),"APPROVED COORDINATES AND STRUCTURAL CHECKS (grid units)",18,WHITE,True)
xs=[55,170,365,600,830,1045,1190,1345];heads=["PART","CONTACT","ROLE","EDGE VECTOR","FOOT VECTOR","CROSS","CONTAINED","RESULT"]
for x,h in zip(xs,heads):txt(d,(x,738),h,11,MUTED,True)
y=768
for n in ("S1","S2","S3"):
    contained=all(0<=x<=2 and 0<=yy<=1 for x,yy in foot(SUPPORTS[n],AXES[n]))
    vals=[n,str(SUPPORTS[n]),ROLES[n],str(EDGE_VECTORS[n]),str(AXES[n]),str(cross(EDGE_VECTORS[n],AXES[n])),str(contained),"APPROVED"]
    for x,v in zip(xs,vals):
        txt(d,(x,y),v,11,GREEN if v=="APPROVED" else WHITE,n==v)
    y+=29
s3gap=gap(DRAWER,foot(SUPPORTS["S3"],AXES["S3"]));s2gap=gap(DRAWER,foot(SUPPORTS["S2"],AXES["S2"]))
txt(d,(55,878),f"Drawer {DRAWER} • D {D}",12,GREEN,True)
txt(d,(55,910),f"D↔S3 gap {s3gap:.3f} • D↔S2 gap {s2gap:.3f} • drawer/S3 horizontal start x=1.50",12,GREEN,True)
txt(d,(55,980),"APPROVAL BOUNDARY: planar support roles/contacts, foot axes and drawer placement only.",13,YELLOW,True)

img.save(OUT,quality=95);sha=lambda q:hashlib.sha256(Path(q).read_bytes()).hexdigest().upper()
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-planar-blockout
category: reference
status: approved
revision: r02
approval_date: 2026-08-13
approval_scope: 0-degree-planar-support-and-drawer-placement
operation: deterministic-approved-status-render-from-user-annotated-review-r03
approved_from:
  review_revision: r03
  review_path: ../../review/reference/research-seat-angular-l-desk_drawer-position-correction_r03.png
  review_sha256: F38848BC86144DEAC5C390818DC9A0B85433F625FC44E738178721ED2C2199B3
supersedes:
  planar_revision: r01
  rules:
    - old-support-contacts-and-roles
    - old-S2-inside-L-role
    - old-drawer-contact-and-footprint
unchanged:
  logical_footprint: [2,1]
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
  long_axis_usage_percent: 90.0
  short_axis_usage_percent: 72.0
  return_to_main_arm_ratio_percent: 62.6
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
approved_supports:
  S1: {{ contact: [0.17,0.67], role: left-outer-edge, foot_long_axis: [0,1], corresponding_edge_vector: [0,1], cross_product: 0 }}
  S2: {{ contact: [1.64,0.83], role: upper-right-outer-edge, foot_long_axis: [1,0], corresponding_edge_vector: [1,0], cross_product: 0 }}
  S3: {{ contact: [1.64,0.19], role: lower-right-outer-edge, foot_long_axis: [1,0], corresponding_edge_vector: [1,0], cross_product: 0 }}
approved_drawer:
  contact: [1.605,0.36]
  footprint: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  relation_to_S3: inside-adjacent-with-visible-non-fused-gap
  drawer_to_S3_foot_min_gap: {s3gap:.3f}
  drawer_to_S2_foot_min_gap: {s2gap:.3f}
  drawer_start_x_equals_S3_foot_start_x: 1.50
containment:
  all_support_feet_within_x_0_to_2_y_0_to_1: true
  drawer_within_x_0_to_2_y_0_to_1: true
  tabletop_intersects_both_tiles: true
scope_boundary: >-
  This approval updates the 0-degree planar support roles, support contacts,
  foot axes and drawer placement only. It does not approve a new 3D render,
  material, final Phaser origin, 90-degree asset, chair, character or runtime art.
approved_source:
  path: ./research-seat-angular-l-desk_0deg_planar-blockout_r02.png
  sha256: {sha(OUT)}
not_approved:
  - revised-0-degree-orthographic-structure-render
  - production-material-render
  - final-runtime-scale-and-origin
  - actual-90-degree-render
  - chair
  - character
  - runtime-alpha
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
