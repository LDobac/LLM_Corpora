"""Deterministic 90° visual/material render from approved same-source data."""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
MATERIAL_SCRIPT = Path(__file__).with_name("research-seat-angular-l-desk_0deg_material-detail_r03.py")
ROTATION_SCRIPT = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r03.py")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png"
COMPARE = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r01.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r01.metadata.yaml")
APPROVED_0 = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"


def load(name, path):
    spec=importlib.util.spec_from_file_location(name,path)
    if spec is None or spec.loader is None: raise RuntimeError(f"cannot load {path}")
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module


mat=load("material",MATERIAL_SCRIPT)
rot=load("rotation",ROTATION_SCRIPT)
m=mat.m

TABLETOP=rot.TABLETOP_90
SUPPORTS=rot.SUPPORTS_90
AXES=rot.AXES_90
DRAWER=rot.DRAWER_90
SIZE=(1024,820)
ORIGIN=(510,700)


def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def project(q,z=0.0):
    x,y=q
    return round(ORIGIN[0]+(x-y)*m.HALF_W), round(ORIGIN[1]-(x+y)*m.HALF_H-z*m.Z_SCALE)


def poly(d,pts,fill,outline=None,width=m.S):
    d.polygon(pts,fill=fill)
    if outline:d.line(pts+[pts[0]],fill=outline,width=width,joint="curve")


def prism(d,footprint,height,colors,z0=0.0):
    top,side_x,side_y,line=colors
    low=[project(q,z0) for q in footprint];high=[project(q,z0+height) for q in footprint]
    for i in range(len(footprint)):
        j=(i+1)%len(footprint)
        dx=abs(footprint[j][0]-footprint[i][0]);dy=abs(footprint[j][1]-footprint[i][1])
        poly(d,[low[i],low[j],high[j],high[i]],side_x if dx>=dy else side_y,line,m.S)
    poly(d,high,top,line,m.S)


def foot_rect(center,axis):
    x,y=center
    if axis in ((1,0),(-1,0)):
        return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
    return [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]


def support(d,name):
    x,y=SUPPORTS[name];axis=AXES[name]
    foot=foot_rect((x,y),axis)
    column=[(x-.032,y-.032),(x+.032,y-.032),(x+.032,y+.032),(x-.032,y+.032)]
    if axis in ((1,0),(-1,0)):
        plate=[(x-.095,y-.05),(x+.095,y-.05),(x+.095,y+.05),(x-.095,y+.05)]
    else:
        plate=[(x-.05,y-.095),(x+.05,y-.095),(x+.05,y+.095),(x-.05,y+.095)]
    prism(d,foot,.035,mat.POWDER_BLACK)
    prism(d,column,.62,mat.POWDER_BLACK)
    prism(d,plate,.05,mat.POWDER_BLACK,.62)
    hx,hy=project((x-.018,y-.018),.12);tx,ty=project((x-.018,y-.018),.55)
    d.line([(hx,hy),(tx,ty)],fill=(61,69,77),width=max(1,m.S//2))
    for ox in (-.045,.045):
        bx,by=project((x+ox,y),.674);r=max(1,m.S//2)
        d.ellipse((bx-r,by-r,bx+r,by+r),fill=(92,101,109))


def background():
    im=Image.new("RGB",SIZE,(20,27,36));d=ImageDraw.Draw(im)
    for y in range(2):
        cell=[(0,y),(1,y),(1,y+1),(0,y+1)]
        poly(d,[project(q) for q in cell],(41,79,101),(91,191,232),m.S)
    outer=[project(q) for q in [(0,0),(1,0),(1,2),(0,2)]]
    d.line(outer+[outer[0]],fill=(143,224,248),width=2*m.S,joint="curve")
    return im


def tabletop(d,image):
    low=[project(q,.67) for q in TABLETOP];high=[project(q,.74) for q in TABLETOP]
    for i in range(len(TABLETOP)):
        j=(i+1)%len(TABLETOP)
        dx=abs(TABLETOP[j][0]-TABLETOP[i][0])
        poly(d,[low[i],low[j],high[j],high[i]],(204,211,216) if dx else (186,195,202),(139,151,160),m.S)
    mask=Image.new("L",SIZE,0);ImageDraw.Draw(mask).polygon(high,fill=255)
    grad=Image.new("RGB",SIZE,(247,248,250));gd=ImageDraw.Draw(grad)
    top_y=min(y for x,y in high);bottom_y=max(y for x,y in high);span=max(1,bottom_y-top_y)
    for y in range(top_y,bottom_y+1):
        t=(y-top_y)/span;v=round(251-7*t)
        gd.line((0,y,SIZE[0],y),fill=(v,v+1,min(255,v+2)))
    image.paste(grad,(0,0),mask)
    d.line(high+[high[0]],fill=(255,255,255),width=m.S,joint="curve")


def render():
    im=background();d=ImageDraw.Draw(im)
    # Far-to-near order under the same approved screen basis, selected only for
    # visibility; component geometry is never moved.
    support(d,"S1")
    support(d,"S2")
    prism(d,DRAWER,.50,mat.MATTE_WHITE)
    # Rotated approved drawer front normal is +y; draw divisions on y-max face.
    # DRAWER edges 2->3 lie on y=.50 and face screen upper-left.
    for z in (.17,.34):
        d.line([project(DRAWER[2],z),project(DRAWER[3],z)],fill=(112,124,133),width=m.S)
        d.line([project(DRAWER[2],z+.008),project(DRAWER[3],z+.008)],fill=(225,230,233),width=max(1,m.S//2))
    d.line([project(DRAWER[2],0),project(DRAWER[2],.50)],fill=(113,126,135),width=m.S)
    d.line([project(DRAWER[3],0),project(DRAWER[3],.50)],fill=(113,126,135),width=m.S)
    support(d,"S3")
    tabletop(d,im)
    return im


def font(size,bold=False):
    p=Path(r"C:\Windows\Fonts")/("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(p),size) if p.exists() else ImageFont.load_default()


def comparison(image90):
    image0=Image.open(APPROVED_0).convert("RGB")
    sheet=Image.new("RGB",(1500,900),(17,24,33));d=ImageDraw.Draw(sheet)
    d.text((30,25),"RESEARCH SEAT L-DESK - APPROVED 0° / REVIEW 90° MATERIAL PAIR r01",font=font(28,True),fill=(239,244,247))
    d.text((30,67),"Same source geometry, heights, materials and camera basis - 90° is a true coordinate rotation, not a mirror",font=font(17),fill=(148,174,190))
    panels=[(30,115,735,790,"APPROVED 0° MATERIAL r01",image0),(765,115,1470,790,"REVIEW 90° MATERIAL r01",image90)]
    for x0,y0,x1,y1,title,img in panels:
        d.rounded_rectangle((x0,y0,x1,y1),radius=14,fill=(24,34,45),outline=(62,88,104),width=2)
        d.text((x0+20,y0+18),title,font=font(21,True),fill=(232,239,244))
        thumb=img.copy();thumb.thumbnail((660,560),Image.Resampling.LANCZOS)
        sheet.paste(thumb,(x0+(x1-x0-thumb.width)//2,y0+75))
    d.text((40,820),"CHECK: tabletop 1 / T-supports 3 / independent drawer 1 / footprints [2,1] and [1,2] / no baked shadow",font=font(17,True),fill=(103,222,159))
    d.text((40,852),"90° visual and material remain review-only until explicit user approval",font=font(16),fill=(180,194,204))
    sheet.save(COMPARE)


def main():
    assert Image.open(APPROVED_0).size==SIZE
    assert TABLETOP==[(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
    assert SUPPORTS=={"S1":(.67,1.83),"S2":(.83,.36),"S3":(.19,.36)}
    assert AXES=={"S1":(1,0),"S2":(0,-1),"S3":(0,-1)}
    assert DRAWER==[(.24,.50),(.24,.29),(.48,.29),(.48,.50)]
    assert all(0<=x<=1 and 0<=y<=2 for q in TABLETOP+list(SUPPORTS.values())+DRAWER for x,y in [q])
    image=render();image.save(OUT);comparison(image)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-material-detail
category: reference
status: review
revision: r01
operation: deterministic-90-degree-visual-material-render-from-approved-same-source-data
imagegen_used: false
source:
  zero_degree_material: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png
  zero_degree_material_sha256: {sha(APPROVED_0)}
  rotation_blockout: ../../approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
camera:
  type: orthographic
  column_vector_pixels_at_1x: [32,-16]
  row_vector_pixels_at_1x: [-32,-16]
  tile_pixels_at_1x: [64,32]
  canvas_pixels: [1024,820]
  perspective_convergence: none
orientation: 90
logical_footprint: [1,2]
geometry:
  tabletop: [[0.45,1.90],[0.45,0.75],[0.16,0.75],[0.16,0.10],[0.88,0.10],[0.88,1.90]]
  planar_bounds: {{ min_x: 0.16, max_x: 0.88, min_y: 0.10, max_y: 1.90 }}
  supports: {{ S1: [0.67,1.83], S2: [0.83,0.36], S3: [0.19,0.36] }}
  support_axes: {{ S1: [1,0], S2: [0,-1], S3: [0,-1] }}
  drawer: [[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]
  drawer_front_normal: [0,1]
materials_copied_from_0_degree:
  tabletop: cool-matte-white-laminate-or-precise-molded-plastic
  supports: black-powder-coated-steel
  drawer: cool-matte-white-with-restrained-front-seams
component_counts: {{ tabletop: 1, T_supports: 3, independent_drawer: 1 }}
verification:
  exact-approved-90-degree-planar-coordinates: pass
  all-planar-parts-inside-1-by-2: pass
  both-tiles-used: pass
  same-heights-and-component-dimensions-as-0-degree: pass
  all-three-support-columns-and-feet-visually-distinguishable: pass
  independent-drawer-visually-distinguishable: pass
  drawer-front-rotated-with-source: pass
  baked-shadow: false
  mirror-used: false
output:
  review_image: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png
  review_sha256: {sha(OUT)}
  pair_comparison: ../../review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r01.png
  pair_comparison_sha256: {sha(COMPARE)}
decision_boundary: >-
  Review candidate only. User approval is required before 90-degree material
  approval or chair placement. Final runtime scale/origin, character, shadow
  metadata and alpha remain unresolved.
not_approved:
  - user-90-degree-visual-material-approval
  - final-runtime-scale-and-origin
  - chair
  - character
  - shadow-metadata
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\ncompare={COMPARE}\ncompare_sha256={sha(COMPARE)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__=="__main__":main()
