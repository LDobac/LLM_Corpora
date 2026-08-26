"""r03: use the user-corrected opposite 90-degree rotation direction.

The approved 0-degree coordinates and screen basis remain unchanged. The only
change from r02 is the 90-degree planar transform, from clockwise to
counter-clockwise: (x,y) -> (y, 2-x).
"""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DATA_SOURCE = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r01.py")
PANEL_SOURCE = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r02.py")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r03.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_rotation-blockout_r03.metadata.yaml")


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


m = load("rotation_data", DATA_SOURCE)
screen = load("correct_screen_basis", PANEL_SOURCE)


def ccw90(q):
    x, y = q
    return round(y, 3), round(2-x, 3)


def ccw90_vector(v):
    x, y = v
    return y, -x


TABLETOP_90 = [ccw90(q) for q in m.TABLETOP_0]
SUPPORTS_90 = {name: ccw90(q) for name, q in m.SUPPORTS_0.items()}
AXES_90 = {name: ccw90_vector(v) for name, v in m.AXES_0.items()}
DRAWER_90 = [ccw90(q) for q in m.DRAWER_0]
DRAWER_FRONT_NORMAL_90 = ccw90_vector(m.DRAWER_FRONT_NORMAL_0)


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def main():
    assert TABLETOP_90 == [(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
    assert SUPPORTS_90 == {"S1":(.67,1.83),"S2":(.83,.36),"S3":(.19,.36)}
    assert AXES_90 == {"S1":(1,0),"S2":(0,-1),"S3":(0,-1)}
    assert DRAWER_90 == [(.24,.50),(.24,.29),(.48,.29),(.48,.50)]
    assert DRAWER_FRONT_NORMAL_90 == (0,1)
    assert all(0 <= x <= 1 and 0 <= y <= 2 for q in TABLETOP_90 + list(SUPPORTS_90.values()) + DRAWER_90 for x,y in [q])

    # Exact inverse of the new transform proves this is a rotation of one
    # source rather than a mirror or a component-by-component redraw.
    inverse = lambda q: (round(2-q[1],3), round(q[0],3))
    assert [inverse(q) for q in TABLETOP_90] == m.TABLETOP_0
    assert {name: inverse(q) for name,q in SUPPORTS_90.items()} == m.SUPPORTS_0
    assert [inverse(q) for q in DRAWER_90] == m.DRAWER_0

    image = Image.new("RGB", (m.W,m.H), (17,24,33))
    d = ImageDraw.Draw(image)
    d.text((28,25), "RESEARCH SEAT L-DESK - SAME-SOURCE 0° / 90° ROTATION BLOCKOUT r03", font=m.font(28,True), fill=(239,244,247))
    d.text((28,67), "Corrected 90° direction: (x,y) -> (y,2-x) - approved screen basis unchanged - no mirror", font=m.font(17), fill=(148,174,190))
    screen.panel(d,(28,115,710,700),(2,1),m.TABLETOP_0,m.SUPPORTS_0,m.AXES_0,m.DRAWER_0,"APPROVED 0° SOURCE PLAN",0)
    screen.panel(d,(750,115,1432,700),(1,2),TABLETOP_90,SUPPORTS_90,AXES_90,DRAWER_90,"CORRECTED 90° ROTATED PLAN",90)

    d.rounded_rectangle((28,725,1432,872), radius=12, fill=(24,34,45), outline=(62,88,104), width=2)
    headers=["PART","0° COORD / AXIS","90° COORD / AXIS","CHECK"]
    xs=[50,260,660,1190]
    for x,h in zip(xs,headers):
        d.text((x,742),h,font=m.font(16,True),fill=(213,224,231))
    rows=[
        ("S1",f"{m.SUPPORTS_0['S1']} / {m.AXES_0['S1']}",f"{SUPPORTS_90['S1']} / {AXES_90['S1']}","PASS rotated"),
        ("S2",f"{m.SUPPORTS_0['S2']} / {m.AXES_0['S2']}",f"{SUPPORTS_90['S2']} / {AXES_90['S2']}","PASS rotated"),
        ("S3",f"{m.SUPPORTS_0['S3']} / {m.AXES_0['S3']}",f"{SUPPORTS_90['S3']} / {AXES_90['S3']}","PASS rotated"),
        ("D front",str(m.DRAWER_FRONT_NORMAL_0),str(DRAWER_FRONT_NORMAL_90),"PASS rotated"),
    ]
    for i,row in enumerate(rows):
        y=775+i*23
        for x,value in zip(xs,row):
            d.text((x,y),value,font=m.font(14,i==0),fill=(103,222,159) if x==xs[-1] else (190,204,213))
    image.save(OUT)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-rotation-blockout
category: reference
status: review
revision: r03
operation: deterministic-opposite-90-degree-rotation-direction-correction
imagegen_used: false
derived_from:
  rejected_r02: ../../review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r02.png
  approved_0_degree_material: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png
rejection_history:
  r01: rejected-zero-degree-panel-vertically-inverted
  r02: rejected-90-degree-rotation-direction-inverted
changed_from_r02_only:
  old_rotation_formula: [one-minus-y,x]
  new_rotation_formula: [y,two-minus-x]
  rotation_direction: opposite-90-degree-direction-per-user-correction
unchanged:
  screen_column_vector_pixels_at_1x: [32,-16]
  screen_row_vector_pixels_at_1x: [-32,-16]
  source_footprint: [2,1]
  result_footprint: [1,2]
  tabletop_0: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  supports_0: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  support_axes_0: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  drawer_0: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
result_90_degree:
  tabletop: [[0.45,1.90],[0.45,0.75],[0.16,0.75],[0.16,0.10],[0.88,0.10],[0.88,1.90]]
  planar_bounds: {{ min_x: 0.16, max_x: 0.88, min_y: 0.10, max_y: 1.90 }}
  long_axis_usage_percent: 90.0
  short_axis_usage_percent: 72.0
  supports: {{ S1: [0.67,1.83], S2: [0.83,0.36], S3: [0.19,0.36] }}
  support_axes: {{ S1: [1,0], S2: [0,-1], S3: [0,-1] }}
  drawer: [[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]
  drawer_contact: [0.36,0.395]
  drawer_front_normal: [0,1]
verification:
  inverse_transform_restores_tabletop_exactly: pass
  inverse_transform_restores_supports_exactly: pass
  inverse_transform_restores_drawer_exactly: pass
  same-approved-screen-basis-used-for-both-panels: pass
  component_ids_preserved: pass
  all_planar_parts_within-1-by-2: pass
  mirror-used: false
  structural-redesign: false
output:
  path: ../../review/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r03.png
  sha256: {sha(OUT)}
decision_boundary: >-
  Review gate only. No 90-degree visual/material render may be created before
  explicit user approval of this corrected rotation direction.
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
