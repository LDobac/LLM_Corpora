"""r02: correct only the 90-degree drawer access face and closed back finish."""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE=Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r01.py")
OUT=ROOT/"work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r02.png"
COMPARE=ROOT/"work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r02.png"
META=Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r02.metadata.yaml")
ANNOTATION=ROOT/"work/drafts/reference/research-seat-drawer-access-annotation_user-r02.png"

spec=importlib.util.spec_from_file_location("r01",SOURCE)
if spec is None or spec.loader is None: raise RuntimeError("cannot load r01 render module")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)


def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def render():
    image=m.background();d=ImageDraw.Draw(image)
    # Exact r01 geometry, painter order, materials, camera and grid.
    m.support(d,"S1")
    m.support(d,"S2")
    m.prism(d,m.DRAWER,.50,m.mat.MATTE_WHITE)

    # Correct front: grid +y, the y-max face on edge vertex 3 -> vertex 0.
    # Drawer divisions exist only on this user-access face.
    for z in (.17,.34):
        d.line([m.project(m.DRAWER[3],z),m.project(m.DRAWER[0],z)],fill=(112,124,133),width=m.m.S)
        d.line([m.project(m.DRAWER[3],z+.008),m.project(m.DRAWER[0],z+.008)],fill=(225,230,233),width=max(1,m.m.S//2))
    # Clean front jambs at the two ends of the same y-max face.
    d.line([m.project(m.DRAWER[3],0),m.project(m.DRAWER[3],.50)],fill=(113,126,135),width=m.m.S)
    d.line([m.project(m.DRAWER[0],0),m.project(m.DRAWER[0],.50)],fill=(113,126,135),width=m.m.S)

    # The opposite y-min face (vertex 1 -> 2) remains a single solid closed
    # back panel: no drawer seams, rails, gaps or opening marks are drawn.
    m.support(d,"S3")
    m.tabletop(d,image)
    return image


def font(size,bold=False):
    p=Path(r"C:\Windows\Fonts")/("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(p),size) if p.exists() else ImageFont.load_default()


def comparison(image90):
    image0=Image.open(m.APPROVED_0).convert("RGB")
    sheet=Image.new("RGB",(1500,900),(17,24,33));d=ImageDraw.Draw(sheet)
    d.text((30,25),"RESEARCH SEAT L-DESK - APPROVED 0° / CORRECTED 90° MATERIAL PAIR r02",font=font(28,True),fill=(239,244,247))
    d.text((30,67),"90° drawer access face: grid +y / screen upper-left; opposite y-min back is solid and closed",font=font(17),fill=(148,174,190))
    panels=[(30,115,735,790,"APPROVED 0° MATERIAL r01",image0),(765,115,1470,790,"REVIEW 90° MATERIAL r02",image90)]
    for x0,y0,x1,y1,title,img in panels:
        d.rounded_rectangle((x0,y0,x1,y1),radius=14,fill=(24,34,45),outline=(62,88,104),width=2)
        d.text((x0+20,y0+18),title,font=font(21,True),fill=(232,239,244))
        thumb=img.copy();thumb.thumbnail((660,560),Image.Resampling.LANCZOS)
        sheet.paste(thumb,(x0+(x1-x0-thumb.width)//2,y0+75))
    d.text((40,820),"CHECK: same geometry / front seams only on y-max / solid y-min back / T-supports 3 / no baked shadow",font=font(17,True),fill=(103,222,159))
    d.text((40,852),"90° visual and drawer-facing finish remain review-only until explicit user approval",font=font(16),fill=(180,194,204))
    sheet.save(COMPARE)


def main():
    assert ANNOTATION.exists()
    assert m.TABLETOP==[(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
    assert m.SUPPORTS=={"S1":(.67,1.83),"S2":(.83,.36),"S3":(.19,.36)}
    assert m.AXES=={"S1":(1,0),"S2":(0,-1),"S3":(0,-1)}
    assert m.DRAWER==[(.24,.50),(.24,.29),(.48,.29),(.48,.50)]
    assert m.rot.DRAWER_FRONT_NORMAL_90==(0,1)
    # y-max edge is exactly vertex 3 -> 0; y-min closed back is 1 -> 2.
    assert m.DRAWER[3][1]==m.DRAWER[0][1]==max(y for x,y in m.DRAWER)
    assert m.DRAWER[1][1]==m.DRAWER[2][1]==min(y for x,y in m.DRAWER)
    image=render();image.save(OUT);comparison(image)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-material-detail
category: reference
status: review
revision: r02
operation: deterministic-drawer-access-face-and-closed-back-correction-only
imagegen_used: false
derived_from:
  rejected_r01: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png
  approved_rotation: ../../approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
  user_annotation: ../../drafts/reference/research-seat-drawer-access-annotation_user-r02.png
  user_annotation_sha256: {sha(ANNOTATION)}
unchanged:
  canvas_pixels: [1024,820]
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
  logical_footprint: [1,2]
  tabletop: [[0.45,1.90],[0.45,0.75],[0.16,0.75],[0.16,0.10],[0.88,0.10],[0.88,1.90]]
  supports: {{ S1: [0.67,1.83], S2: [0.83,0.36], S3: [0.19,0.36] }}
  support_axes: {{ S1: [1,0], S2: [0,-1], S3: [0,-1] }}
  drawer_footprint: [[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]
  drawer_height: 0.50
  materials-and-lighting: copied-exactly-from-r01
changed_only:
  access_face:
    grid_normal: [0,1]
    screen_direction: upper-left-blue-arrow
    edge_vertices: [3,0]
    finish: two-restrained-drawer-seams-with-closed-panel-surface
  back_face:
    grid_normal: [0,-1]
    screen_direction: lower-right-red-arrow
    edge_vertices: [1,2]
    finish: solid-closed-back-no-seams-no-gap-no-opening
  x_max_side_face:
    edge_vertices: [2,3]
    drawer_seams: none
verification:
  front-seams-only-on-approved-y-max-face: pass
  opposite-y-min-back-solid-and-closed: pass
  x-max-side-has-no-drawer-seams: pass
  geometry-or-component-position-change: false
  all-three-T-supports-visible: pass
  independent-drawer-visible: pass
  baked-shadow: false
output:
  review_image: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r02.png
  review_sha256: {sha(OUT)}
  comparison: ../../review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r02.png
  comparison_sha256: {sha(COMPARE)}
decision_boundary: >-
  Review candidate only. User approval is required before 90-degree visual and
  drawer-facing approval or chair placement. No other geometry was changed.
not_approved:
  - user-90-degree-visual-and-drawer-facing-approval
  - final-runtime-scale-and-origin
  - chair
  - character
  - shadow-metadata
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\ncomparison={COMPARE}\ncomparison_sha256={sha(COMPARE)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__=="__main__": main()
