"""ImageGen ergonomic-chair pair composited in front of immutable approved desks."""
from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DESK0=ROOT/"work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
DESK90=ROOT/"work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png"
CHAIR0=ROOT/"work/drafts/reference/research-seat-ergonomic-chair_0deg_r01_alpha.png"
CHAIR90=ROOT/"work/drafts/reference/research-seat-ergonomic-chair_90deg_r01_alpha.png"
REF=ROOT/"work/drafts/reference/research-seat-chair-form-reference_user-r01.png"
OUT0=ROOT/"work/review/reference/research-seat-ergonomic-chair-placement_0deg_r03.png"
OUT90=ROOT/"work/review/reference/research-seat-ergonomic-chair-placement_90deg_r03.png"
FORM=ROOT/"work/review/reference/research-seat-ergonomic-chair-form-pair_r03.png"
SHEET=ROOT/"work/review/reference/research-seat-ergonomic-chair-placement_r03.png"
META=ROOT/"work/drafts/reference/research-seat-ergonomic-chair-placement_r03.metadata.yaml"

S=4;HW=32*S;HH=16*S;ZS=58*S
ORIGIN={0:(430,650),90:(510,700)}
CENTER={0:(.95,.25),90:(.25,1.05)}
FACING={0:(0,1),90:(1,0)}
CASTER_R=.22;TURN_R=.25;TARGET_H=270
TABLE0=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
TABLE90=[(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
SUP0={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
AX0={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
DRAW0=[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest().upper()
def font(n,b=False):
 p=Path(r"C:\Windows\Fonts")/("arialbd.ttf" if b else "arial.ttf")
 return ImageFont.truetype(str(p),n) if p.exists() else ImageFont.load_default()
def rot(q):x,y=q;return (y,2-x)
def rot_vec(v):x,y=v;return (y,-x)
def project(q,z,ori):
 x,y=q;ox,oy=ORIGIN[ori];return round(ox+(x-y)*HW),round(oy-(x+y)*HH-z*ZS)
def alpha_crop(path):
 im=Image.open(path).convert("RGBA");box=im.getchannel("A").getbbox();assert box
 return im.crop(box)
def normalized(path):
 im=alpha_crop(path);w=round(im.width*TARGET_H/im.height)
 return im.resize((w,TARGET_H),Image.Resampling.LANCZOS)
def composite(desk,chair,ori):
 base=Image.open(desk).convert("RGBA");asset=normalized(chair);ground=project(CENTER[ori],0,ori)
 # Generated chair is a foreground object in the user-side open space. Align
 # the lowest caster pixel to the chair ground contact and keep the source desk immutable.
 pos=(round(ground[0]-asset.width/2),ground[1]-asset.height)
 base.alpha_composite(asset,pos);return base.convert("RGB"),pos,asset.size
def rect(center,hx,hy):
 x,y=center;return [(x-hx,y-hy),(x+hx,y-hy),(x+hx,y+hy),(x-hx,y+hy)]
def foot(c,a):return rect(c,.14,.032) if abs(a[0]) else rect(c,.032,.14)
def dist_point_rect(c,r):
 x,y=c;x0=min(p[0] for p in r);x1=max(p[0] for p in r);y0=min(p[1] for p in r);y1=max(p[1] for p in r)
 return math.hypot(max(x0-x,0,x-x1),max(y0-y,0,y-y1))
def clearances():
 obs={n:foot(SUP0[n],AX0[n]) for n in SUP0};obs["D"]=DRAW0
 return {n:dist_point_rect(CENTER[0],r)-CASTER_R for n,r in obs.items()},{n:dist_point_rect(CENTER[0],r)-TURN_R for n,r in obs.items()}
def plan(draw,origin,ori,scale):
 ox,oy=origin;mx,my=((2,1) if ori==0 else (1,2))
 def p(q):return round(ox+q[0]*scale),round(oy+q[1]*scale)
 draw.rectangle((ox,oy,ox+mx*scale,oy+my*scale),fill=(34,53,66),outline=(116,214,246),width=3)
 for x in range(1,mx):draw.line([p((x,0)),p((x,my))],fill=(69,126,156),width=2)
 for y in range(1,my):draw.line([p((0,y)),p((mx,y))],fill=(69,126,156),width=2)
 table=TABLE0 if ori==0 else TABLE90;draw.polygon([p(q) for q in table],fill=(205,214,220),outline=(250,252,253))
 if ori==0:sups,axes,drawer=SUP0,AX0,DRAW0
 else:sups={n:rot(q) for n,q in SUP0.items()};axes={n:(a[1],-a[0]) for n,a in AX0.items()};drawer=[rot(q) for q in DRAW0]
 for n,c in sups.items():draw.polygon([p(q) for q in foot(c,axes[n])],fill=(17,22,27),outline=(100,114,125))
 draw.polygon([p(q) for q in drawer],fill=(160,172,181),outline=(242,246,248))
 c=p(CENTER[ori]);r=round(CASTER_R*scale);tr=round(TURN_R*scale)
 draw.ellipse((c[0]-tr,c[1]-tr,c[0]+tr,c[1]+tr),outline=(255,188,63),width=3)
 draw.ellipse((c[0]-r,c[1]-r,c[0]+r,c[1]+r),fill=(28,36,43),outline=(96,221,160),width=3)
 f=FACING[ori];end=p((CENTER[ori][0]+f[0]*.22,CENTER[ori][1]+f[1]*.22));draw.line([c,end],fill=(83,185,255),width=5)
 draw.ellipse((c[0]-4,c[1]-4,c[0]+4,c[1]+4),fill=(255,255,255))
def make_form():
 out=Image.new("RGB",(1300,720),(17,24,33));d=ImageDraw.Draw(out)
 d.text((28,22),"ERGONOMIC CHAIR FORM PAIR r03 — IMAGEGEN REVIEW",font=font(27,True),fill=(239,244,247))
 d.text((28,62),"User reference: tall mesh back · separate headrest · two armrests · five-caster base",font=font(16),fill=(153,178,194))
 for x,title,path in ((30,"0° REAR THREE-QUARTER",CHAIR0),(665,"90° OPPOSITE-SIDE ROTATION",CHAIR90)):
  d.rounded_rectangle((x,105,x+605,680),radius=14,fill=(24,34,45),outline=(62,88,104),width=2);d.text((x+18,122),title,font=font(19,True),fill=(229,237,242))
  im=normalized(path);im.thumbnail((520,470),Image.Resampling.LANCZOS);out.paste(im,(x+(605-im.width)//2,175),im)
 out.save(FORM)
def make_sheet(c0,c90,env,turn):
 out=Image.new("RGB",(1800,1320),(17,24,33));d=ImageDraw.Draw(out)
 d.text((32,23),"RESEARCH SEAT — ERGONOMIC CHAIR IN FRONT OF DESK r03",font=font(29,True),fill=(239,244,247))
 d.text((32,65),"Approved desk pixels unchanged · ImageGen chair forms only · no character · user-side front placement",font=font(16),fill=(153,178,194))
 panels=((30,"0° [2,1] — chair faces +y",c0),(925,"90° [1,2] — chair faces +x",c90))
 for x,title,im in panels:
  d.rounded_rectangle((x,105,x+845,760),radius=14,fill=(24,34,45),outline=(62,88,104),width=2);d.text((x+20,122),title,font=font(20,True),fill=(229,237,242))
  crop=im.crop((150,170,850,760));crop.thumbnail((790,560),Image.Resampling.LANCZOS);out.paste(crop,(x+(845-crop.width)//2,175))
 d.rounded_rectangle((30,790,1770,1275),radius=14,fill=(24,34,45),outline=(62,88,104),width=2);d.text((52,810),"FRONT-PLACEMENT / COLLISION CHECK",font=font(21,True),fill=(229,237,242))
 plan(d,(70,875),0,300);plan(d,(790,840),90,190)
 me=min(env.items(),key=lambda x:x[1]);mt=min(turn.items(),key=lambda x:x[1])
 lines=[
  "0° center [0.95,0.25] → 90° center [0.25,1.05]",
  "facing 0° [0,+1] → 90° [+1,0] toward the desk",
  "caster envelope radius 0.22 · turn-review radius 0.25",
  "chair is on the user-side front edge; only 0.02 grid unit tucks below tabletop",
  f"nearest caster/support-drawer clearance: {me[0]} {me[1]:.3f}",
  f"nearest turn/support-drawer clearance: {mt[0]} {mt[1]:.3f}",
  "PASS: both chair envelopes remain inside logical footprint",
  "PASS: no support or drawer ground collision",
  "PENDING: user form/position approval before seated character work",
 ]
 y=850
 for line in lines:
  col=(103,222,159) if line.startswith("PASS") else ((255,190,67) if line.startswith("PENDING") else (195,207,215));d.text((1045,y),line,font=font(16,line.startswith(("PASS","PENDING"))),fill=col);y+=44
 d.text((54,1240),"Green = caster envelope · amber = turn envelope · blue arrow = chair facing toward desk",font=font(15),fill=(158,182,196));out.save(SHEET)
def main():
 assert sha(DESK0)=="09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
 assert sha(DESK90)=="558094960DD115D0A896D12CECBAB644F10C07DF1472D1E089DC6B3BCB09D397"
 assert rot(CENTER[0])==CENTER[90] and rot_vec(FACING[0])==FACING[90]
 c0,pos0,size0=composite(DESK0,CHAIR0,0);c90,pos90,size90=composite(DESK90,CHAIR90,90);c0.save(OUT0);c90.save(OUT90)
 env,turn=clearances();assert all(v>0 for v in env.values()) and all(v>0 for v in turn.values())
 assert CENTER[0][0]-TURN_R>=0 and CENTER[0][0]+TURN_R<=2 and CENTER[0][1]-TURN_R>=0 and CENTER[0][1]+TURN_R<=1
 assert CENTER[0][1]<.45 and abs((CENTER[0][1]+CASTER_R)-.47)<.001
 make_form();make_sheet(c0,c90,env,turn)
 META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-ergonomic-chair-placement
category: reference
status: review
revision: r03
operation: imagegen-isolated-chair-pair-chroma-key-alpha-and-deterministic-front-composite
generation_model: Codex-built-in-imagegen-model-not-exposed
imagegen_calls: 2
references:
  user_form_reference: {{ path: ./research-seat-chair-form-reference_user-r01.png, sha256: {sha(REF)} }}
  approved_desk_0: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(DESK0)} }}
  approved_desk_90: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(DESK90)} }}
chair_form:
  fixed_components: {{ padded_seat: 1, framed_mesh_back: 1, separate_headrest: 1, adjustable_armrests: 2, center_column: 1, caster_spokes: 5, casters: 5 }}
  material_direction: matte-black-fabric-charcoal-frame-gray-mesh-black-base
  zero_degree_raw: {{ path: ./research-seat-ergonomic-chair_0deg_r01_raw.png, sha256: {sha(CHAIR0.with_name('research-seat-ergonomic-chair_0deg_r01_raw.png'))} }}
  zero_degree_alpha: {{ path: ./research-seat-ergonomic-chair_0deg_r01_alpha.png, sha256: {sha(CHAIR0)} }}
  ninety_degree_raw: {{ path: ./research-seat-ergonomic-chair_90deg_r01_raw.png, sha256: {sha(CHAIR90.with_name('research-seat-ergonomic-chair_90deg_r01_raw.png'))} }}
  ninety_degree_alpha: {{ path: ./research-seat-ergonomic-chair_90deg_r01_alpha.png, sha256: {sha(CHAIR90)} }}
  alpha_method: remove_chroma_key-auto-border-soft-matte-despill
placement:
  zero_degree: {{ center: [0.95,0.25], facing: [0,1], footprint: [2,1] }}
  ninety_degree: {{ center: [0.25,1.05], facing: [1,0], footprint: [1,2] }}
  transform: [y,two-minus-x]
  caster_envelope_radius: {CASTER_R}
  turn_review_radius: {TURN_R}
  normalized_visual_height_pixels_at_4x: {TARGET_H}
  tabletop_front_edge_y_0deg: 0.45
  caster_envelope_tuck_under_tabletop: 0.02
clearance_grid_units:
  caster: {{ S1: {env['S1']:.3f}, S2: {env['S2']:.3f}, S3: {env['S3']:.3f}, drawer: {env['D']:.3f} }}
  turn: {{ S1: {turn['S1']:.3f}, S2: {turn['S2']:.3f}, S3: {turn['S3']:.3f}, drawer: {turn['D']:.3f} }}
verification:
  approved_desk_hashes_unchanged: pass
  chair_in_user-side-front-space: pass
  chair_faces_toward_desk: pass
  envelopes_inside_logical_footprints: pass
  support_or_drawer_ground_collision: absent
  component_identity_between_directions: visual-pass-for-review
  exact_mathematical_3d-rotation-proof: unavailable-imagegen-limitation
outputs:
  form_pair: {{ path: ../../review/reference/research-seat-ergonomic-chair-form-pair_r03.png, sha256: {sha(FORM)} }}
  composite_0: {{ path: ../../review/reference/research-seat-ergonomic-chair-placement_0deg_r03.png, sha256: {sha(OUT0)}, paste_xy: [{pos0[0]},{pos0[1]}], normalized_size: [{size0[0]},{size0[1]}] }}
  composite_90: {{ path: ../../review/reference/research-seat-ergonomic-chair-placement_90deg_r03.png, sha256: {sha(OUT90)}, paste_xy: [{pos90[0]},{pos90[1]}], normalized_size: [{size90[0]},{size90[1]}] }}
  review_sheet: {{ path: ../../review/reference/research-seat-ergonomic-chair-placement_r03.png, sha256: {sha(SHEET)} }}
decision_boundary: review-only-user-approval-required-before-seated-character
not_approved: [chair-form-and-placement, seated-character, final-origin, shadow-metadata, runtime-alpha]
""",encoding="utf-8")
 print(f"form={FORM}\nsheet={SHEET}\nsha256={sha(SHEET)}\nmetadata={META}")
if __name__=="__main__":main()
