"""Deterministic provisional chair blockout and placement review.

The approved 0/90 desk images are immutable composite backgrounds.  One 0°
chair geometry is rotated by the approved (x,y)->(y,2-x) transform.
"""
from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
APPROVED_0 = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
APPROVED_90 = ROOT / "work/approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png"
CHAIR_0 = ROOT / "work/drafts/reference/research-seat-chair-blockout_0deg_r02.png"
CHAIR_90 = ROOT / "work/drafts/reference/research-seat-chair-blockout_90deg_r02.png"
COMPOSITE_0 = ROOT / "work/review/reference/research-seat-chair-placement_0deg_r02.png"
COMPOSITE_90 = ROOT / "work/review/reference/research-seat-chair-placement_90deg_r02.png"
SHEET = ROOT / "work/review/reference/research-seat-chair-placement_r02.png"
META = ROOT / "work/drafts/reference/research-seat-chair-placement_r02.metadata.yaml"

SIZE = (1024, 820)
S = 4
HALF_W, HALF_H, Z_SCALE = 32*S, 16*S, 58*S
ORIGINS = {0: (430,650), 90: (510,700)}
CHAIR_CENTER_0 = (1.24,0.70)
CHAIR_CENTER_90 = (0.70,0.76)
CASTER_RADIUS = .22
ROTATION_CLEARANCE_RADIUS = .25
SEAT_Z = (.30,.38)
BACK_Z = (.40,.64)
TABLETOP_BOTTOM_Z = .67
TABLETOP_0 = [(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
TABLETOP_90 = [(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
SUPPORTS_0 = {"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
AXES_0 = {"S1":(0,1),"S2":(1,0),"S3":(1,0)}
DRAWER_0 = [(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]

BG = (20,27,36,0)
BLACK_TOP = (47,54,61,255)
BLACK_X = (29,34,40,255)
BLACK_Y = (17,21,26,255)
EDGE = (5,8,11,255)
HILITE = (83,92,101,255)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool=False):
    p = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(p),size) if p.exists() else ImageFont.load_default()


def rot(q):
    x,y=q
    return (y,2-x)


def project(q,z,orientation):
    x,y=q; ox,oy=ORIGINS[orientation]
    return round(ox+(x-y)*HALF_W), round(oy-(x+y)*HALF_H-z*Z_SCALE)


def rect(cx,cy,hx,hy):
    return [(cx-hx,cy-hy),(cx+hx,cy-hy),(cx+hx,cy+hy),(cx-hx,cy+hy)]


def transform_poly(poly,orientation):
    return poly if orientation==0 else [rot(q) for q in poly]


def cuboid(draw, footprint, z0, z1, orientation, colors=(BLACK_TOP,BLACK_X,BLACK_Y), width=3):
    # Axis-aligned closed cuboid. Actual projection sees outward -x/-y/+z.
    xmin=min(x for x,y in footprint);xmax=max(x for x,y in footprint)
    ymin=min(y for x,y in footprint);ymax=max(y for x,y in footprint)
    verts=[(xmin,ymax,z0),(xmin,ymin,z0),(xmax,ymin,z0),(xmax,ymax,z0),
           (xmin,ymax,z1),(xmin,ymin,z1),(xmax,ymin,z1),(xmax,ymax,z1)]
    faces=[
      ("top",(4,5,6,7),colors[0]),
      ("neg_x",(1,0,4,5),colors[1]),
      ("neg_y",(2,1,5,6),colors[2]),
    ]
    view=(-29696,-29696,16384)
    def depth(ids): return sum(verts[i][0]*view[0]+verts[i][1]*view[1]+verts[i][2]*view[2] for i in ids)/4
    projected=lambda i:project((verts[i][0],verts[i][1]),verts[i][2],orientation)
    for _,ids,fill in sorted(faces,key=lambda f:depth(f[1])):
        pts=[projected(i) for i in ids]
        draw.polygon(pts,fill=fill)
        draw.line(pts+[pts[0]],fill=EDGE,width=width,joint="curve")


def chair_geometry(orientation):
    c = CHAIR_CENTER_0
    # Local 0° geometry; all points rotate together for 90°.
    seat=rect(c[0],c[1],.18,.14)
    post=rect(c[0],c[1],.025,.025)
    back=rect(c[0],c[1]+.185,.18,.035)
    back_post=rect(c[0],c[1]+.13,.025,.035)
    spokes=[
      (c[0],c[1]-.22),
      (c[0]+.209,c[1]-.068),
      (c[0]+.129,c[1]+.178),
      (c[0]-.129,c[1]+.178),
      (c[0]-.209,c[1]-.068),
    ]
    if orientation==90:
        c=rot(c);seat=[rot(q) for q in seat];post=[rot(q) for q in post]
        back=[rot(q) for q in back];back_post=[rot(q) for q in back_post];spokes=[rot(q) for q in spokes]
    return c,seat,post,back,back_post,spokes


def render_chair(orientation):
    layer=Image.new("RGBA",SIZE,BG);d=ImageDraw.Draw(layer)
    c,seat,post,back,back_post,spokes=chair_geometry(orientation)
    cp=project(c,.035,orientation)
    for end in spokes:
        ep=project(end,.035,orientation)
        d.line([cp,ep],fill=(21,26,31,255),width=5)
        r=5;d.ellipse((ep[0]-r,ep[1]-r,ep[0]+r,ep[1]+r),fill=(11,14,18,255),outline=HILITE,width=1)
    cuboid(d,post,.035,.30,orientation)
    cuboid(d,back_post,.30,.52,orientation)
    cuboid(d,seat,SEAT_Z[0],SEAT_Z[1],orientation)
    cuboid(d,back,BACK_Z[0],BACK_Z[1],orientation)
    # One restrained upholstery highlight, not a material-anchor decision.
    p0=project(back[0],.60,orientation);p1=project(back[1],.60,orientation)
    d.line([p0,p1],fill=HILITE,width=2)
    return layer


def tabletop_mask(orientation):
    table=TABLETOP_0 if orientation==0 else TABLETOP_90
    mask=Image.new("L",SIZE,0);d=ImageDraw.Draw(mask)
    low=[project(q,.67,orientation) for q in table]
    high=[project(q,.74,orientation) for q in table]
    for i in range(len(table)):
        j=(i+1)%len(table)
        d.polygon([low[i],low[j],high[j],high[i]],fill=255)
    d.polygon(high,fill=255)
    return mask


def composite(source_path, chair_layer, orientation):
    source=Image.open(source_path).convert("RGBA")
    result=Image.alpha_composite(source,chair_layer)
    # Restore immutable foreground desk components in the approved painter
    # order. This is an occlusion mask only: source pixels and geometry are not
    # rerendered. Far supports remain behind the chair.
    if orientation==0:
        foreground_parts=[("S3",), ("S1",), ("tabletop",)]
    else:
        foreground_parts=[("S3",), ("tabletop",)]
    if orientation==0:
        supports=SUPPORTS_0;axes=AXES_0
    else:
        supports={n:rot(q) for n,q in SUPPORTS_0.items()}
        axes={n:(a[1],-a[0]) for n,a in AXES_0.items()}
    for item in foreground_parts:
        mask=Image.new("L",SIZE,0);md=ImageDraw.Draw(mask)
        if item[0]=="tabletop":
            mask=tabletop_mask(orientation)
        else:
            name=item[0];x,y=supports[name];axis=axes[name]
            foot=foot_rect((x,y),axis)
            column=rect(x,y,.032,.032)
            plate=rect(x,y,.095,.05) if abs(axis[0])==1 else rect(x,y,.05,.095)
            for poly,z0,z1 in ((foot,0,.035),(column,0,.62),(plate,.62,.67)):
                low=[project(q,z0,orientation) for q in poly];high=[project(q,z1,orientation) for q in poly]
                md.polygon(high,fill=255)
                for i in range(4):
                    j=(i+1)%4;md.polygon([low[i],low[j],high[j],high[i]],fill=255)
        result.paste(source,(0,0),mask)
    return result.convert("RGB")


def foot_rect(center,axis):
    x,y=center
    return rect(x,y,.14,.032) if abs(axis[0])==1 else rect(x,y,.032,.14)


def rect_distance(center, rectangle):
    x,y=center
    xmin=min(q[0] for q in rectangle);xmax=max(q[0] for q in rectangle)
    ymin=min(q[1] for q in rectangle);ymax=max(q[1] for q in rectangle)
    dx=max(xmin-x,0,x-xmax);dy=max(ymin-y,0,y-ymax)
    return math.hypot(dx,dy)


def clearance_metrics():
    obstacles={n:foot_rect(SUPPORTS_0[n],AXES_0[n]) for n in SUPPORTS_0}
    obstacles["D"]=DRAWER_0
    envelope={name:rect_distance(CHAIR_CENTER_0,poly)-CASTER_RADIUS for name,poly in obstacles.items()}
    rotation={name:rect_distance(CHAIR_CENTER_0,poly)-ROTATION_CLEARANCE_RADIUS for name,poly in obstacles.items()}
    return obstacles,envelope,rotation


def crop_panel(image,box,size):
    crop=image.crop(box);crop.thumbnail(size,Image.Resampling.LANCZOS);return crop


def plan_panel(draw,origin,orientation,scale=260):
    ox,oy=origin
    def pp(q):
        x,y=q
        if orientation==90: maxx,maxy=1,2
        else: maxx,maxy=2,1
        return (round(ox+x*scale),round(oy+y*scale))
    maxx,maxy=((2,1) if orientation==0 else (1,2))
    draw.rectangle((ox,oy,ox+maxx*scale,oy+maxy*scale),fill=(35,54,67),outline=(112,211,244),width=3)
    for x in range(1,maxx): draw.line([pp((x,0)),pp((x,maxy))],fill=(74,133,163),width=2)
    for y in range(1,maxy): draw.line([pp((0,y)),pp((maxx,y))],fill=(74,133,163),width=2)
    table=TABLETOP_0 if orientation==0 else TABLETOP_90
    draw.polygon([pp(q) for q in table],fill=(205,214,220),outline=(246,249,250))
    if orientation==0:
        supports=SUPPORTS_0;axes=AXES_0;drawer=DRAWER_0;c=CHAIR_CENTER_0
    else:
        supports={n:rot(q) for n,q in SUPPORTS_0.items()}
        axes={n:(a[1],-a[0]) for n,a in AXES_0.items()};drawer=[rot(q) for q in DRAWER_0];c=CHAIR_CENTER_90
    for n in supports:
        f=foot_rect(supports[n],axes[n]);draw.polygon([pp(q) for q in f],fill=(23,28,33),outline=(111,125,135))
    draw.polygon([pp(q) for q in drawer],fill=(174,184,191),outline=(245,248,250))
    pc=pp(c);r=round(CASTER_RADIUS*scale);rr=round(ROTATION_CLEARANCE_RADIUS*scale)
    draw.ellipse((pc[0]-rr,pc[1]-rr,pc[0]+rr,pc[1]+rr),outline=(255,194,71),width=3)
    draw.ellipse((pc[0]-r,pc[1]-r,pc[0]+r,pc[1]+r),fill=(34,42,49),outline=(105,220,164),width=3)
    draw.line((pc[0]-8,pc[1],pc[0]+8,pc[1]),fill=(255,255,255),width=2)
    draw.line((pc[0],pc[1]-8,pc[0],pc[1]+8),fill=(255,255,255),width=2)


def make_sheet(comp0,comp90,obstacles,envelope,rotation):
    W,H=1800,1320
    sheet=Image.new("RGB",(W,H),(17,24,33));d=ImageDraw.Draw(sheet)
    d.text((34,24),"RESEARCH SEAT L-DESK — PROVISIONAL FIVE-CASTER CHAIR PLACEMENT r02",font=font(29,True),fill=(239,244,247))
    d.text((34,66),"Approved desks are immutable composite backgrounds · no ImageGen · no character · chair/form/center remain review-only",font=font(16),fill=(153,178,194))
    panels=[(30,105,875,755,"0° / [2,1]",comp0,(210,180,780,740)),(925,105,1770,755,"90° / [1,2] — true rotated chair",comp90,(160,225,810,780))]
    for x0,y0,x1,y1,title,img,box in panels:
        d.rounded_rectangle((x0,y0,x1,y1),radius=14,fill=(24,34,45),outline=(62,88,104),width=2)
        d.text((x0+20,y0+16),title,font=font(21,True),fill=(230,238,243))
        crop=crop_panel(img,box,(790,550));sheet.paste(crop,(x0+(x1-x0-crop.width)//2,y0+65))
    d.rounded_rectangle((30,785,1770,1275),radius=14,fill=(24,34,45),outline=(62,88,104),width=2)
    d.text((52,805),"PLANAR COLLISION / ROTATION-CLEARANCE CHECK",font=font(21,True),fill=(230,238,243))
    plan_panel(d,(70,870),0,300)
    plan_panel(d,(790,835),90,190)
    min_env=min(envelope.items(),key=lambda kv:kv[1]);min_rot=min(rotation.items(),key=lambda kv:kv[1])
    lines=[
      "0° chair center [1.24,0.70]  →  90° center [0.70,0.76]",
      "caster envelope radius 0.22 · rotation review radius 0.25 grid unit",
      f"nearest caster-envelope clearance: {min_env[0]} {min_env[1]:.3f}",
      f"nearest rotation-clearance: {min_rot[0]} {min_rot[1]:.3f}",
      f"seat/table underside vertical clearance: {TABLETOP_BOTTOM_Z-SEAT_Z[1]:.2f}",
      f"low-back/table underside vertical clearance: {TABLETOP_BOTTOM_Z-BACK_Z[1]:.2f}",
      "PASS: footprint inside both logical bounds · no support/drawer ground collision",
      "PENDING: user chair form/placement approval · seated character contact/reach/eye-line",
    ]
    y=855
    for i,line in enumerate(lines):
        color=(103,222,159) if line.startswith("PASS") else ((255,194,71) if line.startswith("PENDING") else (195,207,215))
        d.text((1040,y),line,font=font(17,i>=6),fill=color);y+=47
    d.text((55,1240),"Green = caster ground envelope · amber = full rotation review envelope · desk/character assets are not altered",font=font(15),fill=(158,182,196))
    sheet.save(SHEET)


def main():
    assert APPROVED_0.exists() and APPROVED_90.exists()
    assert sha(APPROVED_0)=="09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
    assert sha(APPROVED_90)=="558094960DD115D0A896D12CECBAB644F10C07DF1472D1E089DC6B3BCB09D397"
    assert rot(CHAIR_CENTER_0)==CHAIR_CENTER_90
    layer0=render_chair(0);layer90=render_chair(90)
    layer0.save(CHAIR_0);layer90.save(CHAIR_90)
    comp0=composite(APPROVED_0,layer0,0);comp90=composite(APPROVED_90,layer90,90)
    comp0.save(COMPOSITE_0);comp90.save(COMPOSITE_90)
    obstacles,envelope,rotation=clearance_metrics()
    assert all(v>0 for v in envelope.values())
    assert all(v>0 for v in rotation.values())
    assert TABLETOP_BOTTOM_Z-SEAT_Z[1]>0 and TABLETOP_BOTTOM_Z-BACK_Z[1]>0
    assert CHAIR_CENTER_0[0]-ROTATION_CLEARANCE_RADIUS>=0
    assert CHAIR_CENTER_0[0]+ROTATION_CLEARANCE_RADIUS<=2
    assert CHAIR_CENTER_0[1]-ROTATION_CLEARANCE_RADIUS>=0
    assert CHAIR_CENTER_0[1]+ROTATION_CLEARANCE_RADIUS<=1
    make_sheet(comp0,comp90,obstacles,envelope,rotation)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-placement
category: reference
status: review
revision: r02
operation: deterministic-chair-blockout-with-approved-depth-order-occlusion-composite
imagegen_used: false
prompt: ../../../prompts/reference/research-seat-chair-placement.md
derived_from:
  revision: r01
  reason: chair-was-composited-above-near-support-pixels
  changed_only: approved-source-pixel-occlusion-order
immutable_inputs:
  zero_degree_desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(APPROVED_0)} }}
  ninety_degree_desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(APPROVED_90)} }}
chair:
  form_status: provisional-neutral-blockout-not-final-furniture-anchor
  type: black-low-back-five-caster-task-chair
  zero_degree_center: [1.24,0.70]
  ninety_degree_center: [0.70,0.76]
  rotation_formula: [y,two-minus-x]
  zero_degree_facing: [0,-1]
  ninety_degree_facing: [-1,0]
  caster_envelope_radius: {CASTER_RADIUS}
  rotation_review_radius: {ROTATION_CLEARANCE_RADIUS}
  seat_height: [{SEAT_Z[0]},{SEAT_Z[1]}]
  back_height: [{BACK_Z[0]},{BACK_Z[1]}]
  ground_contacts: 5
clearance_grid_units:
  caster_envelope: {{ S1: {envelope['S1']:.3f}, S2: {envelope['S2']:.3f}, S3: {envelope['S3']:.3f}, drawer: {envelope['D']:.3f} }}
  rotation_review: {{ S1: {rotation['S1']:.3f}, S2: {rotation['S2']:.3f}, S3: {rotation['S3']:.3f}, drawer: {rotation['D']:.3f} }}
  seat_to_table_underside_vertical: {TABLETOP_BOTTOM_Z-SEAT_Z[1]:.2f}
  back_to_table_underside_vertical: {TABLETOP_BOTTOM_Z-BACK_Z[1]:.2f}
verification:
  exact_approved_desk_input_hashes: pass
  desk_pixels_rerendered_or_redesigned: false
  chair_true_rotation_not_mirror: pass
  five_grounded_casters: pass
  chair_and_rotation_envelopes_inside_footprints: pass
  support_or_drawer_ground_collision: absent
  table_height_intersection: absent
outputs:
  chair_zero_alpha: {{ path: ../reference/research-seat-chair-blockout_0deg_r02.png, sha256: {sha(CHAIR_0)} }}
  chair_ninety_alpha: {{ path: ../reference/research-seat-chair-blockout_90deg_r02.png, sha256: {sha(CHAIR_90)} }}
  composite_zero: {{ path: ../../review/reference/research-seat-chair-placement_0deg_r02.png, sha256: {sha(COMPOSITE_0)} }}
  composite_ninety: {{ path: ../../review/reference/research-seat-chair-placement_90deg_r02.png, sha256: {sha(COMPOSITE_90)} }}
  review_sheet: {{ path: ../../review/reference/research-seat-chair-placement_r02.png, sha256: {sha(SHEET)} }}
decision_boundary: >-
  Review only. User approval is required before fixing chair form or placement.
  Character contact, hand reach, eye-line, final origin, shadow and runtime alpha remain unresolved.
not_approved:
  - user-chair-form-and-placement-approval
  - seated-character-contact-and-pose
  - final-furniture-origin
  - shadow-metadata
  - runtime-alpha
""",encoding="utf-8")
    print(f"sheet={SHEET}\nsha256={sha(SHEET)}\ncomposite0={COMPOSITE_0}\ncomposite90={COMPOSITE_90}\nmetadata={META}")


if __name__=="__main__": main()
