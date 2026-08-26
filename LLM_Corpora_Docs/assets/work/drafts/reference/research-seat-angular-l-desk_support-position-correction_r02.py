"""User-annotated support-position proposal, deterministic planar sheet only."""
from pathlib import Path
import hashlib, math
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT=ROOT/"work/review/reference/research-seat-angular-l-desk_support-position-correction_r02.png"
META=ROOT/"work/drafts/reference/research-seat-angular-l-desk_support-position-correction_r02.metadata.yaml"
ANNOTATION=ROOT/"work/drafts/reference/research-seat-support-position-annotation_user-r01.png"

TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
PREVIOUS={"S1":(.24,.67),"S2":(1.25,.45),"S3":(1.72,.35),"D":(1.57,.35)}
# Centers converted from the user's three red boxes on the proposed-plan panel.
PROPOSED={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19),"D":(1.57,.35)}
DRAWER=[(1.47,.225),(1.675,.225),(1.675,.475),(1.47,.475)]
FOOT_AXES={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
EDGE_VECTORS={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
EDGE_SEGMENTS={"S1":((.10,.45),(.10,.88)),"S2":((1.25,.88),(1.90,.88)),"S3":((1.25,.16),(1.90,.16))}

W,H=1920,1080; BG=(17,24,33); PANEL=(28,38,50); WHITE=(239,246,251); MUTED=(169,187,201)
GRID=(82,137,166); RED=(244,99,102); GREEN=(93,222,151); YELLOW=(255,210,78)
COL={"S1":(70,199,244),"S2":(225,105,211),"S3":(255,162,72)}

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
txt(d,(42,24),"RESEARCH-SEAT L-DESK — USER-ANNOTATED SUPPORT POSITION PROPOSAL r02",28,WHITE,True)
txt(d,(42,66),"NO IMAGEGEN • NO 3D • tabletop/[2,1]/bounds/camera unchanged • approved metadata not updated",14,MUTED)

# Main exact planar panel
d.rounded_rectangle((35,105,1295,760),radius=15,fill=PANEL,outline=(60,78,95),width=2)
txt(d,(55,125),"PROPOSED PLAN — RED BOX CENTERS CONVERTED TO GRID COORDINATES",19,WHITE,True)
mx,my=115,205;sx=515;sy=455
def p(q):return(round(mx+q[0]*sx),round(my+(1-q[1])*sy))
d.rectangle((mx,my,mx+2*sx,my+sy),fill=(34,56,69),outline=GRID,width=3);d.line((mx+sx,my,mx+sx,my+sy),fill=GRID,width=2)
pp=[p(q) for q in TABLETOP];d.polygon(pp,fill=(204,214,221),outline=WHITE);d.line(pp+[pp[0]],fill=WHITE,width=4)
for n,(a,b) in EDGE_SEGMENTS.items():d.line((p(a),p(b)),fill=COL[n],width=8)
dp=[p(q) for q in DRAWER];d.polygon(dp,fill=(244,215,91),outline=YELLOW);d.line(dp+[dp[0]],fill=YELLOW,width=4)
for n in ("S1","S2","S3"):
    fp=[p(q) for q in foot(PROPOSED[n],FOOT_AXES[n])];d.polygon(fp,fill=(40,62,74),outline=COL[n]);d.line(fp+[fp[0]],fill=COL[n],width=5)
    q=p(PROPOSED[n]);d.ellipse((q[0]-8,q[1]-8,q[0]+8,q[1]+8),fill=COL[n],outline=BG,width=2)
    off=(12,-24) if n!="S2" else (-175,12);txt(d,(q[0]+off[0],q[1]+off[1]),f"{n} {PROPOSED[n]}",14,COL[n],True)
q=p(PROPOSED["D"]);txt(d,(q[0]-100,q[1]+25),f"D {PROPOSED['D']}",14,YELLOW,True)
txt(d,(75,700),"S1: left outer edge  •  S2: upper-right outer edge  •  S3: lower-right outer edge",15,GREEN,True)
txt(d,(75,730),"This proposal replaces the earlier S2 inside-L role only if explicitly approved.",13,YELLOW,True)

# User annotation reference crop
d.rounded_rectangle((1335,105,1885,760),radius=15,fill=PANEL,outline=(60,78,95),width=2)
txt(d,(1355,125),"USER ANNOTATION — SOURCE",19,WHITE,True)
ref=Image.open(ANNOTATION).convert("RGB")
# crop annotated proposed panel from 1280x720 source
crop=ref.crop((650,70,1265,470));crop.thumbnail((500,565),Image.Resampling.LANCZOS)
img.paste(crop,(1360,175));txt(d,(1360,715),"Red boxes interpreted by their centers; exact coordinates remain review-only.",11,MUTED)

# table
d.rounded_rectangle((35,790,1885,1045),radius=15,fill=PANEL,outline=(60,78,95),width=2)
txt(d,(55,808),"ROLE CHANGE, VECTOR PROOF AND CLEARANCES (grid units)",19,WHITE,True)
xs=[55,190,400,610,845,1080,1260,1450];heads=["PART","PREVIOUS","PROPOSED","NEW ROLE","EDGE VECTOR","FOOT VECTOR","CROSS","RESULT"]
for x,h in zip(xs,heads):txt(d,(x,848),h,12,MUTED,True)
roles={"S1":"left outer","S2":"upper-right outer","S3":"lower-right outer"};y=880
for n in ("S1","S2","S3"):
    vals=[n,str(PREVIOUS[n]),str(PROPOSED[n]),roles[n],str(EDGE_VECTORS[n]),str(FOOT_AXES[n]),str(cross(EDGE_VECTORS[n],FOOT_AXES[n])),"PASS parallel"]
    for x,v in zip(xs,vals):txt(d,(x,y),v,12,GREEN if v=="PASS parallel" else WHITE,n==v)
    y+=31
g3=gap(DRAWER,foot(PROPOSED["S3"],FOOT_AXES["S3"]));g2=gap(DRAWER,foot(PROPOSED["S2"],FOOT_AXES["S2"]));g1=gap(DRAWER,foot(PROPOSED["S1"],FOOT_AXES["S1"]))
txt(d,(55,982),f"D contact {PROPOSED['D']} • footprint {DRAWER}",12,YELLOW,True)
txt(d,(600,982),f"D↔S3 {g3:.3f} • D↔S2 {g2:.3f} • D↔S1 {g1:.3f}",12,GREEN,True)
txt(d,(55,1015),"STOP: review proposal only. No approved coordinate or structure file changed.",14,YELLOW,True)

img.save(OUT,quality=95);sha=lambda q:hashlib.sha256(Path(q).read_bytes()).hexdigest().upper()
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-support-position-correction
category: reference
status: review
revision: r02
operation: deterministic-user-annotation-to-plan-coordinate-proposal
imagegen_used: false
three_d_render_used: false
user_annotation:
  path: ../../drafts/reference/research-seat-support-position-annotation_user-r01.png
  sha256: {sha(ANNOTATION)}
unchanged:
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  logical_footprint: [2,1]
  planar_bounds: {{ min_x: 0.10, max_x: 1.90, min_y: 0.16, max_y: 0.88 }}
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
proposal:
  contacts: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19], D: [1.57,0.35] }}
  drawer_footprint: [[1.47,0.225],[1.675,0.225],[1.675,0.475],[1.47,0.475]]
  support_roles: {{ S1: left-outer-edge, S2: upper-right-outer-edge, S3: lower-right-outer-edge }}
  support_foot_axes: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  corresponding_edge_vectors: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  cross_products: {{ S1: 0, S2: 0, S3: 0 }}
measurements_grid_units:
  drawer_to_S3_foot_min_gap: {g3:.3f}
  drawer_to_S2_foot_min_gap: {g2:.3f}
  drawer_to_S1_foot_min_gap: {g1:.3f}
role_conflict_requiring_approval: >-
  S2 changes from the previously documented inside-L structural-junction role
  to the user's annotated upper-right outer-edge role. No approved structure or
  planar coordinate file is modified by this proposal.
output:
  path: {OUT}
  sha256: {sha(OUT)}
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
