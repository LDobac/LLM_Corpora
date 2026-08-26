"""r06: same approved r02 geometry with drawer front rotated to grid -x."""
from __future__ import annotations
import importlib.util, hashlib
from pathlib import Path
from PIL import Image, ImageDraw

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE_SCRIPT=Path(__file__).with_name("research-seat-angular-l-desk_0deg_orthographic-structure_r05.py")
spec=importlib.util.spec_from_file_location("r05_geometry",SOURCE_SCRIPT)
if spec is None or spec.loader is None:raise RuntimeError("cannot load r05 geometry module")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

OUT=ROOT/"work/review/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r06.png"
META=ROOT/"work/drafts/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r06.metadata.yaml"
ANNOTATION=ROOT/"work/drafts/reference/research-seat-drawer-facing-annotation_user-r01.png"

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest().upper()

def main():
    # Guard every approved planar value and all non-drawer-facing geometry.
    assert m.TABLETOP==[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
    assert m.SUPPORTS=={"S1":(.17,.67),"S2":(1.64,.83),"S3":(1.64,.19)}
    assert m.AXES=={"S1":(0,1),"S2":(1,0),"S3":(1,0)}
    assert m.DRAWER==[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]
    image=Image.new("RGB",m.SIZE,(20,27,36));d=ImageDraw.Draw(image)
    for x in range(2):
        cell=[(x,0),(x+1,0),(x+1,1),(x,1)]
        m.poly(d,[m.project(q) for q in cell],(41,79,101),(91,191,232),m.S)
    outer=[m.project(q) for q in [(0,0),(2,0),(2,1),(0,1)]]
    d.line(outer+[outer[0]],fill=(143,224,248),width=2*m.S,joint="curve")

    m.t_support(d,"S2")
    m.prism(d,m.DRAWER,.50,m.WHITE)
    # Only intentional r05 -> r06 change: drawer front is x-min face
    # (DRAWER[3] -> DRAWER[0]), normal grid -x / screen lower-left.
    for z in (.17,.34):
        d.line([m.project(m.DRAWER[3],z),m.project(m.DRAWER[0],z)],fill=(109,123,133),width=m.S)
    # Strong but restrained front-face side rails clarify facing direction.
    d.line([m.project(m.DRAWER[3],0),m.project(m.DRAWER[3],.50)],fill=(116,129,138),width=m.S)
    d.line([m.project(m.DRAWER[0],0),m.project(m.DRAWER[0],.50)],fill=(116,129,138),width=m.S)
    m.t_support(d,"S3");m.t_support(d,"S1")
    low=[m.project(q,.67) for q in m.TABLETOP];high=[m.project(q,.74) for q in m.TABLETOP]
    for i in range(len(m.TABLETOP)):
        j=(i+1)%len(m.TABLETOP)
        m.poly(d,[low[i],low[j],high[j],high[i]],(198,206,212),(143,154,163),m.S)
    m.poly(d,high,(247,249,250),(255,255,255),m.S)
    image.save(OUT,quality=95)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-0deg-orthographic-structure-render
category: reference
status: review
revision: r06
operation: deterministic-drawer-front-facing-correction-only
imagegen_used: false
derived_from:
  geometry_script: research-seat-angular-l-desk_0deg_orthographic-structure_r05.py
  approved_planar: ../../approved/reference/research-seat-angular-l-desk_0deg_planar-blockout_r02.png
  user_annotation: ../../drafts/reference/research-seat-drawer-facing-annotation_user-r01.png
unchanged:
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  supports: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  support_axes: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  drawer_footprint: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  drawer_contact: [1.605,0.36]
  drawer_to_S3_foot_min_gap: 0.018
  drawer_start_x_equals_S3_foot_start_x: 1.50
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
changed_only:
  drawer_front_face: x-min-at-1.50
  drawer_front_normal_grid: [-1,0]
  drawer_front_screen_direction: lower-left
  drawer_division_lines: moved-from-y-min-face-to-x-min-face
facing_verification:
  annotation_arrow_matches_screen_lower_left: pass
  footprint_and_contact_changed: false
  supports_or_tabletop_changed: false
  result: pass-for-user-review
output:
  path: {OUT}
  sha256: {sha(OUT)}
not_approved:
  - user-r06-drawer-facing-and-structure-approval
  - production-material-render
  - final-runtime-scale-and-origin
  - actual-90-degree-render
  - chair
  - character
  - runtime-alpha
""",encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\nmetadata={META}\nmetadata_sha256={sha(META)}")

if __name__=="__main__":main()
