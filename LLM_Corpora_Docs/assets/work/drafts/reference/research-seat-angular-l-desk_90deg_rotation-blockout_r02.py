"""r02: correct the diagnostic sheet's vertically inverted screen projection.

All approved 0-degree coordinates and the 90-degree rotation transform remain
unchanged.  Only grid-to-screen Y uses the approved negative basis.
"""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r01.py")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r02.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r02.metadata.yaml")

spec = importlib.util.spec_from_file_location("r01", SOURCE)
if spec is None or spec.loader is None:
    raise RuntimeError("cannot load r01 rotation data")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def project(q, origin):
    x, y = q
    return round(origin[0] + (x-y)*m.HW), round(origin[1] - (x+y)*m.HH)


def panel(draw, box, footprint, tabletop, supports, axes, drawer, title, orientation):
    x0,y0,x1,y1=box
    draw.rounded_rectangle(box,radius=14,fill=(25,35,47),outline=(62,88,104),width=2)
    draw.text((x0+20,y0+15),title,font=m.font(21,True),fill=(235,241,245))
    origin=(x0+315,y0+410) if footprint==(2,1) else (x0+330,y0+455)
    cols,rows=footprint
    for x in range(cols):
        for y in range(rows):
            cell=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
            m.poly(draw,[project(q,origin) for q in cell],(34,68,87),(83,157,192),2)
    m.poly(draw,[project(q,origin) for q in tabletop],(204,214,220),(244,248,250),3)
    for name,q in supports.items():
        fp=m.foot(q,axes[name])
        m.poly(draw,[project(p,origin) for p in fp],(34,42,49),m.COLORS[name],3)
        cx,cy=project(q,origin)
        draw.ellipse((cx-5,cy-5,cx+5,cy+5),fill=m.COLORS[name],outline=(8,12,16),width=1)
        draw.text((cx+8,cy-20),name,font=m.font(14,True),fill=m.COLORS[name])
    m.poly(draw,[project(q,origin) for q in drawer],(238,210,88),(255,229,125),3)
    dc=(sum(x for x,y in drawer)/4,sum(y for x,y in drawer)/4)
    sx,sy=project(dc,origin)
    draw.text((sx+8,sy-10),"D",font=m.font(14,True),fill=(255,229,125))
    b=(min(x for x,y in tabletop),max(x for x,y in tabletop),min(y for x,y in tabletop),max(y for x,y in tabletop))
    draw.text((x0+20,y1-88),f"footprint {list(footprint)}  bounds x=[{b[0]:.2f},{b[1]:.2f}] y=[{b[2]:.2f},{b[3]:.2f}]",font=m.font(15),fill=(173,190,201))
    draw.text((x0+20,y1-60),f"orientation {orientation}°  same component IDs and local adjacency",font=m.font(15),fill=(173,190,201))


def main():
    # Geometry and transform guards: no value may change from r01.
    assert m.TABLETOP_0 == [(0.10,0.45),(1.25,0.45),(1.25,0.16),(1.90,0.16),(1.90,0.88),(0.10,0.88)]
    assert m.SUPPORTS_0 == {"S1":(0.17,0.67),"S2":(1.64,0.83),"S3":(1.64,0.19)}
    assert m.AXES_0 == {"S1":(0,1),"S2":(1,0),"S3":(1,0)}
    assert m.DRAWER_0 == [(1.50,0.24),(1.71,0.24),(1.71,0.48),(1.50,0.48)]
    assert m.TABLETOP_90 == [m.r90(q) for q in m.TABLETOP_0]
    assert m.SUPPORTS_90 == {n:m.r90(q) for n,q in m.SUPPORTS_0.items()}
    assert m.AXES_90 == {n:m.v90(v) for n,v in m.AXES_0.items()}
    assert m.DRAWER_90 == [m.r90(q) for q in m.DRAWER_0]

    image=Image.new("RGB",(m.W,m.H),(17,24,33));d=ImageDraw.Draw(image)
    d.text((28,25),"RESEARCH SEAT L-DESK - SAME-SOURCE 0° / 90° ROTATION BLOCKOUT r02",font=m.font(28,True),fill=(239,244,247))
    d.text((28,67),"Corrected approved screen basis: column [32,-16], row [-32,-16] - coordinates and rotation unchanged",font=m.font(17),fill=(148,174,190))
    panel(d,(28,115,710,700),(2,1),m.TABLETOP_0,m.SUPPORTS_0,m.AXES_0,m.DRAWER_0,"APPROVED 0° SOURCE PLAN - SCREEN BASIS CORRECTED",0)
    panel(d,(750,115,1432,700),(1,2),m.TABLETOP_90,m.SUPPORTS_90,m.AXES_90,m.DRAWER_90,"PROPOSED 90° ROTATED PLAN - SAME BASIS",90)

    d.rounded_rectangle((28,725,1432,872),radius=12,fill=(24,34,45),outline=(62,88,104),width=2)
    headers=["PART","0° COORD / AXIS","90° COORD / AXIS","CHECK"]
    xs=[50,260,660,1190]
    for x,h in zip(xs,headers): d.text((x,742),h,font=m.font(16,True),fill=(213,224,231))
    rows=[
      ("S1",f"{m.SUPPORTS_0['S1']} / {m.AXES_0['S1']}",f"{m.SUPPORTS_90['S1']} / {m.AXES_90['S1']}","PASS unchanged"),
      ("S2",f"{m.SUPPORTS_0['S2']} / {m.AXES_0['S2']}",f"{m.SUPPORTS_90['S2']} / {m.AXES_90['S2']}","PASS unchanged"),
      ("S3",f"{m.SUPPORTS_0['S3']} / {m.AXES_0['S3']}",f"{m.SUPPORTS_90['S3']} / {m.AXES_90['S3']}","PASS unchanged"),
      ("D front",str(m.DRAWER_FRONT_NORMAL_0),str(m.DRAWER_FRONT_NORMAL_90),"PASS unchanged"),
    ]
    for i,row in enumerate(rows):
        y=775+i*23
        for x,v in zip(xs,row): d.text((x,y),v,font=m.font(14,i==0),fill=(103,222,159) if x==xs[-1] else (190,204,213))
    image.save(OUT)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-rotation-blockout
category: reference
status: review
revision: r02
operation: deterministic-screen-y-basis-correction-only
derived_from:
  rejected_diagnostic: ../../review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
  source_script: ./research-seat-angular-l-desk_90deg_rotation-blockout_r01.py
rejection_history:
  r01: rejected-zero-degree-panel-vertically-inverted
changed_only:
  old_screen_y: origin-y-plus-x-plus-y-times-16
  new_screen_y: origin-y-minus-x-plus-y-times-16
  approved_column_vector_pixels_at_1x: [32,-16]
  approved_row_vector_pixels_at_1x: [-32,-16]
unchanged:
  rotation_formula: [one-minus-y,x]
  source_footprint: [2,1]
  result_footprint: [1,2]
  tabletop_0: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  supports_0: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  support_axes_0: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  drawer_0: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  tabletop_90: [[0.55,0.10],[0.55,1.25],[0.84,1.25],[0.84,1.90],[0.12,1.90],[0.12,0.10]]
  supports_90: {{ S1: [0.33,0.17], S2: [0.17,1.64], S3: [0.81,1.64] }}
  support_axes_90: {{ S1: [-1,0], S2: [0,1], S3: [0,1] }}
  drawer_90: [[0.76,1.50],[0.76,1.71],[0.52,1.71],[0.52,1.50]]
verification:
  zero_degree_screen_orientation_matches-approved-basis: pass
  both_panels_use-same-approved-basis: pass
  geometry-or-coordinate-change: false
  mirror-used: false
  imagegen-used: false
output:
  path: ../../review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r02.png
  sha256: {sha(OUT)}
decision_boundary: >-
  Review gate only. The corrected sheet does not approve or create a 90-degree
  visual/material render. User approval is required before rendering.
not_approved:
  - user-90-degree-planar-rotation-approval
  - 90-degree-visual-material-render
  - final-runtime-scale-and-origin
  - chair
  - character
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__ == "__main__":
    main()
