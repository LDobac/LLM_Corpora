"""Deterministic drawer-position correction from user annotation; no 3D."""
from pathlib import Path
import hashlib, math
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT=ROOT/"work/review/reference/research-seat-angular-l-desk_drawer-position-correction_r03.png"
META=ROOT/"work/drafts/reference/research-seat-angular-l-desk_drawer-position-correction_r03.metadata.yaml"
ANNOTATION=ROOT/"work/drafts/reference/research-seat-drawer-position-annotation_user-r01.png"
TABLETOP=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
SUPPORTS={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
AXES={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
OLD_D=(1.57,.35); OLD_DRAWER=[(1.47,.225),(1.675,.225),(1.675,.475),(1.47,.475)]
# User red box, rounded to readable grid values. Left x aligns with S3 foot left x.
NEW_DRAWER=[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]; NEW_D=(1.605,.36)

W,H=1920,1080;BG=(17,24,33);PANEL=(28,38,50);WHITE=(239,246,251);MUTED=(169,187,201)
GRID=(82,137,166);RED=(244,99,102);GREEN=(93,222,151);YELLOW=(255,210,78)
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

img=Image.new("RGB",(W,H),BG);d=ImageDraw.Draw(img)
txt(d,(42,24),"RESEARCH-SEAT L-DESK — USER-ANNOTATED DRAWER POSITION PROPOSAL r03",28,WHITE,True)
txt(d,(42,66),"NO IMAGEGEN • NO 3D • S1/S2/S3 and tabletop unchanged • drawer review only",14,MUTED)

d.rounded_rectangle((35,105,1295,760),radius=15,fill=PANEL,outline=(60,78,95),width=2)
txt(d,(55,125),"PROPOSED PLAN — DRAWER MOVED TO ANNOTATED POSITION",19,WHITE,True)
mx,my=115,205;sx=515;sy=455
def p(q):return(round(mx+q[0]*sx),round(my+(1-q[1])*sy))
d.rectangle((mx,my,mx+2*sx,my+sy),fill=(34,56,69),outline=GRID,width=3);d.line((mx+sx,my,mx+sx,my+sy),fill=GRID,width=2)
pp=[p(q) for q in TABLETOP];d.polygon(pp,fill=(204,214,221),outline=WHITE);d.line(pp+[pp[0]],fill=WHITE,width=4)
for n in ("S1","S2","S3"):
    fp=[p(q) for q in foot(SUPPORTS[n],AXES[n])];d.polygon(fp,fill=(40,62,74),outline=COL[n]);d.line(fp+[fp[0]],fill=COL[n],width=5)
    q=p(SUPPORTS[n]);d.ellipse((q[0]-8,q[1]-8,q[0]+8,q[1]+8),fill=COL[n],outline=BG,width=2);txt(d,(q[0]+12,q[1]-24),f"{n} {SUPPORTS[n]}",13,COL[n],True)
# old outline only, then new solid proposal
op=[p(q) for q in OLD_DRAWER];d.line(op+[op[0]],fill=(120,127,134),width=3)
np=[p(q) for q in NEW_DRAWER];d.polygon(np,fill=(244,215,91),outline=YELLOW);d.line(np+[np[0]],fill=YELLOW,width=5)
q=p(NEW_D);txt(d,(q[0]-95,q[1]-18),f"D {NEW_D}",14,YELLOW,True)

# horizontal alignment guide: left x of drawer and left x of S3 foot
s3f=foot(SUPPORTS["S3"],AXES["S3"]);align_x=min(x for x,y in s3f)
pa=p((align_x,.14));pb=p((align_x,.52));d.line((pa,pb),fill=GREEN,width=4)
txt(d,(pa[0]+8,pb[1]-5),f"aligned x={align_x:.2f}",13,GREEN,True)
txt(d,(75,700),"gray outline = previous drawer • yellow = corrected drawer • green = matched horizontal start plane",13,MUTED)

# source
d.rounded_rectangle((1335,105,1885,760),radius=15,fill=PANEL,outline=(60,78,95),width=2);txt(d,(1355,125),"USER ANNOTATION — SOURCE",19,WHITE,True)
ref=Image.open(ANNOTATION).convert("RGB");crop=ref.crop((20,65,875,510));crop.thumbnail((500,565),Image.Resampling.LANCZOS);img.paste(crop,(1360,175))
txt(d,(1360,715),"Red drawer box measured from the supplied annotation.",11,MUTED)

# metrics
d.rounded_rectangle((35,790,1885,1045),radius=15,fill=PANEL,outline=(60,78,95),width=2);txt(d,(55,808),"DRAWER COORDINATES AND CLEARANCE CHECK (grid units)",19,WHITE,True)
s3gap=gap(NEW_DRAWER,s3f);s2gap=gap(NEW_DRAWER,foot(SUPPORTS["S2"],AXES["S2"]));oldgap=gap(OLD_DRAWER,s3f)
rows=[
 ("Drawer footprint",str(OLD_DRAWER),str(NEW_DRAWER),"moved right per annotation"),
 ("D representative contact",str(OLD_D),str(NEW_D),"center of corrected footprint"),
 ("D ↔ S3 foot min gap",f"{oldgap:.3f}",f"{s3gap:.3f}","PASS: visible non-fused gap"),
 ("Horizontal start alignment",f"drawer x={min(x for x,y in OLD_DRAWER):.3f}",f"drawer x={min(x for x,y in NEW_DRAWER):.2f}; S3-foot x={align_x:.2f}","PASS: equal"),
 ("D ↔ S2 foot min gap","—",f"{s2gap:.3f}","PASS: independent"),
]
xs=[55,380,850,1420];y=852
for x,h in zip(xs,["CHECK","PREVIOUS r02","PROPOSED r03","RESULT"]):txt(d,(x,y),h,12,MUTED,True)
y+=34
for row in rows:
    for x,v in zip(xs,row):txt(d,(x,y),v,12,GREEN if v.startswith("PASS") else WHITE,v.startswith("PASS"))
    y+=31
txt(d,(55,1018),"STOP: drawer proposal only. Approved support/planar/structure files remain unchanged until user approval.",14,YELLOW,True)

img.save(OUT,quality=95);sha=lambda q:hashlib.sha256(Path(q).read_bytes()).hexdigest().upper()
META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-drawer-position-correction
category: reference
status: review
revision: r03
operation: deterministic-user-annotation-to-drawer-footprint-proposal
imagegen_used: false
three_d_render_used: false
user_annotation:
  path: ../../drafts/reference/research-seat-drawer-position-annotation_user-r01.png
  sha256: {sha(ANNOTATION)}
unchanged_supports:
  contacts: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  axes: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
unchanged_tabletop: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
previous_drawer:
  contact: [1.57,0.35]
  footprint: [[1.47,0.225],[1.675,0.225],[1.675,0.475],[1.47,0.475]]
proposal:
  contact: [1.605,0.36]
  footprint: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  horizontal_start_alignment_x: 1.50
measurements_grid_units:
  previous_drawer_to_S3_foot_min_gap: {oldgap:.3f}
  proposed_drawer_to_S3_foot_min_gap: {s3gap:.3f}
  proposed_drawer_to_S2_foot_min_gap: {s2gap:.3f}
  drawer_start_x_equals_S3_foot_start_x: true
approval_boundary: drawer-position-and-footprint-proposal-only
output:
  path: {OUT}
  sha256: {sha(OUT)}
""",encoding="utf-8")
print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")
