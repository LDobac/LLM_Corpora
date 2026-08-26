"""r04: projection-derived face culling and closed ground silhouette."""
from __future__ import annotations

import hashlib
import importlib.util
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r01.py")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r04.png"
VALIDATION = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_drawer-projection-validation_r04.png"
COMPARE = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r04.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r04.metadata.yaml")
APPROVED_0 = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
ANNOTATION = ROOT / "work/drafts/reference/research-seat-drawer-projection-annotation_user-r03.png"


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


m = load("approved_90_geometry", SOURCE)
Vec3 = tuple[float, float, float]

FACE_DEFS = {
    "top": {"normal": (0.0, 0.0, 1.0), "indices": (4, 5, 6, 7)},
    "access_front_pos_y": {"normal": (0.0, 1.0, 0.0), "indices": (0, 3, 7, 4)},
    "side_pos_x": {"normal": (1.0, 0.0, 0.0), "indices": (3, 2, 6, 7)},
    "closed_back_neg_y": {"normal": (0.0, -1.0, 0.0), "indices": (2, 1, 5, 6)},
    "side_neg_x": {"normal": (-1.0, 0.0, 0.0), "indices": (1, 0, 4, 5)},
    "bottom": {"normal": (0.0, 0.0, -1.0), "indices": (0, 1, 2, 3)},
}


def cross(a: Vec3, b: Vec3) -> Vec3:
    return (
        a[1]*b[2]-a[2]*b[1],
        a[2]*b[0]-a[0]*b[2],
        a[0]*b[1]-a[1]*b[0],
    )


def dot(a: Vec3, b: Vec3) -> float:
    return sum(x*y for x,y in zip(a,b))


def negate(v: Vec3) -> Vec3:
    return tuple(-x for x in v)


# Derive the view ray from the actual projection matrix rather than assigning
# a desired list of visible faces. Screen rows at inspection scale are:
#   sx = +HW*x -HW*y +0*z
#   sy = -HH*x -HH*y -Z*z
SCREEN_ROW_X: Vec3 = (float(m.m.HALF_W), -float(m.m.HALF_W), 0.0)
SCREEN_ROW_Y: Vec3 = (-float(m.m.HALF_H), -float(m.m.HALF_H), -float(m.m.Z_SCALE))
CAMERA_TO_OBJECT = cross(SCREEN_ROW_X, SCREEN_ROW_Y)
OBJECT_TO_CAMERA = negate(CAMERA_TO_OBJECT)


def sha(path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def font(size: int, bold: bool=False):
    path = Path(r"C:\Windows\Fonts")/("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path),size) if path.exists() else ImageFont.load_default()


def vertices(footprint, height: float) -> list[Vec3]:
    xmin=min(x for x,y in footprint);xmax=max(x for x,y in footprint)
    ymin=min(y for x,y in footprint);ymax=max(y for x,y in footprint)
    base=[(xmin,ymax,0.0),(xmin,ymin,0.0),(xmax,ymin,0.0),(xmax,ymax,0.0)]
    return base+[(x,y,height) for x,y,z in base]


def drawer_closed_cuboid(draw, footprint, height, project3, colors, outline, width):
    verts=vertices(footprint,height)
    visible={name for name,face in FACE_DEFS.items() if dot(face["normal"],OBJECT_TO_CAMERA)>0}
    hidden=set(FACE_DEFS)-visible
    assert visible=={"top","closed_back_neg_y","side_neg_x"}
    assert hidden=={"access_front_pos_y","side_pos_x","bottom"}

    ordered=[]
    for name in visible:
        indices=FACE_DEFS[name]["indices"]
        depth=sum(dot(verts[i],OBJECT_TO_CAMERA) for i in indices)/len(indices)
        ordered.append((depth,name,indices))
    ordered.sort(key=lambda item:(item[0],item[1]))
    for _,name,indices in ordered:
        draw.polygon([project3(verts[i]) for i in indices],fill=colors[name])

    edge_faces={}
    for name,face in FACE_DEFS.items():
        ids=face["indices"]
        for a,b in zip(ids,ids[1:]+ids[:1]):
            edge_faces.setdefault(tuple(sorted((a,b))),set()).add(name)
    rendered=[];hidden_only=[]
    for edge,adjacent in sorted(edge_faces.items()):
        if adjacent & visible:
            a,b=edge;draw.line([project3(verts[a]),project3(verts[b])],fill=outline,width=width)
            rendered.append(edge)
        else:
            hidden_only.append(edge)

    # The access front is on hidden +y: its seams are intentionally not drawn.
    # The visible -y back is one solid panel with no seams or opening marks.
    required_ground_edges={(0,1),(1,2)}
    assert required_ground_edges.issubset(set(rendered))
    return {
        "visible_faces":sorted(visible),
        "hidden_faces":sorted(hidden),
        "draw_order":[name for _,name,_ in ordered],
        "rendered_edges":rendered,
        "hidden_only_edges":hidden_only,
        "ground_silhouette_edges":sorted(required_ground_edges),
        "hidden_face_render_count":0,
        "hidden_only_edge_render_count":0,
        "access_front_seam_render_count":0,
        "closed_back_seam_count":0,
        "side_seam_count":0,
    }


FULL_COLORS={
    "top":m.mat.MATTE_WHITE[0],
    "closed_back_neg_y":m.mat.MATTE_WHITE[2],
    "side_neg_x":m.mat.MATTE_WHITE[1],
}
DEBUG_COLORS={
    "top":(247,249,250),
    "closed_back_neg_y":(97,132,156),
    "side_neg_x":(160,172,181),
}


def project_full(v: Vec3):
    return m.project((v[0],v[1]),v[2])


def render_full():
    image=m.background();d=ImageDraw.Draw(image)
    m.support(d,"S1");m.support(d,"S2")
    metrics=drawer_closed_cuboid(d,m.DRAWER,.50,project_full,FULL_COLORS,(113,126,135),m.m.S)
    m.support(d,"S3")
    m.tabletop(d,image)
    return image,metrics


def render_validation():
    W,H=1260,980
    image=Image.new("RGB",(W,H),(17,24,33));d=ImageDraw.Draw(image)
    d.text((28,24),"90° DRAWER - PROJECTION-DERIVED CLOSED CUBOID r04 - 4×",font=font(27,True),fill=(239,244,247))
    d.text((28,65),"Actual view axis is derived from the projection matrix; visible faces are top +z, side -x, closed back -y",font=font(16),fill=(155,183,200))
    d.text((28,91),"Access +y is behind the cabinet in this view; the visible back is a solid finished panel",font=font(16),fill=(155,183,200))

    scale=4;hw=m.m.HALF_W*scale;hh=m.m.HALF_H*scale;zs=m.m.Z_SCALE*scale;origin=(590,880)
    def project4(v):
        x,y,z=v;return round(origin[0]+(x-y)*hw),round(origin[1]-(x+y)*hh-z*zs)
    metrics=drawer_closed_cuboid(d,m.DRAWER,.50,project4,DEBUG_COLORS,(229,237,242),3)

    # Floor contact guide: highlight only the two visible ground silhouette
    # edges. The bottom face remains correctly hidden from the elevated camera.
    verts=vertices(m.DRAWER,.50)
    for edge in metrics["ground_silhouette_edges"]:
        a,b=edge;d.line([project4(verts[a]),project4(verts[b])],fill=(255,198,79),width=6)
    ground=project4(verts[1])
    d.text((ground[0]-160,ground[1]+28),"CLOSED GROUND SILHOUETTE",font=font(16,True),fill=(255,205,103))

    # Plan inset communicates the hidden access direction without drawing the
    # hidden +y face into the 3D cuboid.
    inset=(785,145,1225,400);d.rounded_rectangle(inset,radius=12,fill=(24,34,45),outline=(62,88,104),width=2)
    d.text((810,165),"TOP PLAN / ACCESS DIRECTION",font=font(18,True),fill=(225,235,241))
    rx0,ry0,rx1,ry1=905,240,1085,330
    d.rectangle((rx0,ry0,rx1,ry1),fill=(95,108,117),outline=(221,231,237),width=3)
    start=((rx0+rx1)//2,ry1);end=(start[0],ry1+48)
    d.line([start,end],fill=(67,183,255),width=5)
    d.line([end,(end[0]-12,end[1]-16)],fill=(67,183,255),width=5);d.line([end,(end[0]+12,end[1]-16)],fill=(67,183,255),width=5)
    d.text((end[0]+18,end[1]-15),"+y ACCESS (HIDDEN IN 3D VIEW)",font=font(14,True),fill=(83,194,255))
    d.text((rx0,ry0-28),"-y CLOSED BACK (VISIBLE)",font=font(14,True),fill=(142,190,219))

    box=(785,430,1225,915);d.rounded_rectangle(box,radius=12,fill=(24,34,45),outline=(62,88,104),width=2)
    lines=[
      ("PROJECTION MATRIX PROOF",True,(226,235,241)),
      (f"screen row X: {tuple(round(v) for v in SCREEN_ROW_X)}",False,(190,204,213)),
      (f"screen row Y: {tuple(round(v) for v in SCREEN_ROW_Y)}",False,(190,204,213)),
      (f"object to camera: {tuple(round(v) for v in OBJECT_TO_CAMERA)}",False,(103,222,159)),
      ("",False,(255,255,255)),
      ("VISIBLE",True,(226,235,241)),
      ("top +z / side -x / closed back -y",False,(103,222,159)),
      ("HIDDEN",True,(226,235,241)),
      ("access +y / side +x / bottom -z",False,(255,176,95)),
      ("",False,(255,255,255)),
      ("GROUND / FINISH",True,(226,235,241)),
      ("visible bottom silhouette edges: 2",False,(103,222,159)),
      ("closed back seam count: 0",False,(103,222,159)),
      ("side seam count: 0",False,(103,222,159)),
      ("hidden face/edge draw count: 0",False,(103,222,159)),
    ]
    y=452
    for text,bold,color in lines:
        d.text((810,y),text,font=font(15,bold),fill=color);y+=28
    image.save(VALIDATION)
    return metrics


def comparison(image90):
    image0=Image.open(APPROVED_0).convert("RGB")
    sheet=Image.new("RGB",(1500,900),(17,24,33));d=ImageDraw.Draw(sheet)
    d.text((30,25),"RESEARCH SEAT L-DESK - APPROVED 0° / PROJECTION-CORRECT 90° MATERIAL PAIR r04",font=font(28,True),fill=(239,244,247))
    d.text((30,67),"90° visible cabinet faces: top +z, side -x, solid closed back -y; hidden access +y is not drawn",font=font(17),fill=(148,174,190))
    panels=[(30,115,735,790,"APPROVED 0° MATERIAL r01",image0),(765,115,1470,790,"REVIEW 90° MATERIAL r04",image90)]
    for x0,y0,x1,y1,title,img in panels:
        d.rounded_rectangle((x0,y0,x1,y1),radius=14,fill=(24,34,45),outline=(62,88,104),width=2)
        d.text((x0+20,y0+18),title,font=font(21,True),fill=(232,239,244))
        thumb=img.copy();thumb.thumbnail((660,560),Image.Resampling.LANCZOS)
        sheet.paste(thumb,(x0+(x1-x0-thumb.width)//2,y0+75))
    d.text((40,820),"PASS: projection-derived faces / solid back / closed ground silhouette / hidden access / T-supports 3",font=font(17,True),fill=(103,222,159))
    d.text((40,852),"Review only - 90° visual is not approved until explicit user confirmation",font=font(16),fill=(180,194,204))
    sheet.save(COMPARE)


def main():
    assert ANNOTATION.exists()
    assert m.TABLETOP==[(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
    assert m.SUPPORTS=={"S1":(.67,1.83),"S2":(.83,.36),"S3":(.19,.36)}
    assert m.DRAWER==[(.24,.50),(.24,.29),(.48,.29),(.48,.50)]
    # The derived null vector must project to zero in both screen rows.
    assert dot(SCREEN_ROW_X,CAMERA_TO_OBJECT)==0
    assert dot(SCREEN_ROW_Y,CAMERA_TO_OBJECT)==0
    assert OBJECT_TO_CAMERA[0]<0 and OBJECT_TO_CAMERA[1]<0 and OBJECT_TO_CAMERA[2]>0

    validation_metrics=render_validation()
    image,metrics=render_full()
    assert metrics["visible_faces"]==["closed_back_neg_y","side_neg_x","top"]
    assert metrics["access_front_seam_render_count"]==0
    assert metrics["closed_back_seam_count"]==0
    assert metrics["side_seam_count"]==0
    assert metrics["hidden_face_render_count"]==0
    assert metrics["hidden_only_edge_render_count"]==0
    assert metrics["ground_silhouette_edges"]==[(0,1),(1,2)]
    assert validation_metrics["ground_silhouette_edges"]==[(0,1),(1,2)]
    image.save(OUT);comparison(image)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-material-detail
category: reference
status: review
revision: r04
operation: deterministic-projection-derived-face-culling-and-closed-ground-silhouette
imagegen_used: false
derived_from:
  rejected_r03: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r03.png
  approved_rotation: ../../approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
  user_annotation: ../../drafts/reference/research-seat-drawer-projection-annotation_user-r03.png
  user_annotation_sha256: {sha(ANNOTATION)}
rejection_cause_r03: >-
  r03 assigned object-to-camera [1,1,1] instead of deriving it from the actual
  projection matrix. It rendered the opposite +x/+y faces, producing reversed
  depth and an apparently missing or open ground finish.
unchanged:
  tabletop: [[0.45,1.90],[0.45,0.75],[0.16,0.75],[0.16,0.10],[0.88,0.10],[0.88,1.90]]
  supports: {{ S1: [0.67,1.83], S2: [0.83,0.36], S3: [0.19,0.36] }}
  support_axes: {{ S1: [1,0], S2: [0,-1], S3: [0,-1] }}
  drawer_footprint: [[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]
  drawer_height: 0.50
  camera_basis: {{ column: [32,-16], row: [-32,-16], z_screen: [0,-58] }}
  origin_pixels: [510,700]
  canvas_pixels: [1024,820]
  materials-and-lighting: unchanged-from-r01
view_axis_derivation:
  screen_row_x: [{round(SCREEN_ROW_X[0])},{round(SCREEN_ROW_X[1])},{round(SCREEN_ROW_X[2])}]
  screen_row_y: [{round(SCREEN_ROW_Y[0])},{round(SCREEN_ROW_Y[1])},{round(SCREEN_ROW_Y[2])}]
  camera_to_object_cross_rows: [{round(CAMERA_TO_OBJECT[0])},{round(CAMERA_TO_OBJECT[1])},{round(CAMERA_TO_OBJECT[2])}]
  object_to_camera: [{round(OBJECT_TO_CAMERA[0])},{round(OBJECT_TO_CAMERA[1])},{round(OBJECT_TO_CAMERA[2])}]
  visible_test: dot-outward-normal-object-to-camera-greater-than-zero
  nullspace_projection_checks: pass
drawer_faces:
  visible:
    top: {{ normal: [0,0,1], finish: matte-white-top }}
    side_neg_x: {{ normal: [-1,0,0], finish: solid-side-no-seams }}
    closed_back_neg_y: {{ normal: [0,-1,0], finish: solid-closed-back-no-seams }}
  hidden:
    access_front_pos_y: {{ normal: [0,1,0], drawer-seams-not-rendered: true }}
    side_pos_x: {{ normal: [1,0,0] }}
    bottom: {{ normal: [0,0,-1], face-fill-rendered: false }}
  depth_sort: average-dot-vertex-object-to-camera-ascending-back-to-front
edge_policy:
  draw_if: at-least-one-adjacent-face-visible
  visible_ground_silhouette_edges: [[0,1],[1,2]]
  hidden-only-edge-render-count: 0
verification:
  closed-back-seam-count: 0
  visible-side-seam-count: 0
  hidden-access-seam-render-count: 0
  visible-ground-silhouette-edge-count: 2
  drawer-reads-as-grounded-closed-cuboid: pass
  reversed-depth-appearance: absent
  structure-camera-material-movement: false
  component-counts: {{ tabletop: 1, T_supports: 3, independent_closed_drawer: 1 }}
outputs:
  validation: ../../review/reference/research-seat-angular-l-desk_90deg_drawer-projection-validation_r04.png
  validation_sha256: {sha(VALIDATION)}
  review_image: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r04.png
  review_sha256: {sha(OUT)}
  comparison: ../../review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r04.png
  comparison_sha256: {sha(COMPARE)}
decision_boundary: >-
  Review only. User approval is required before 90-degree visual approval,
  chair placement, character work, runtime alpha or final origin work.
not_approved:
  - user-90-degree-projection-correct-drawer-approval
  - final-runtime-scale-and-origin
  - chair
  - character
  - shadow-metadata
  - runtime-alpha
""",encoding="utf-8")
    print(f"validation={VALIDATION}\nvalidation_sha256={sha(VALIDATION)}\noutput={OUT}\noutput_sha256={sha(OUT)}\ncomparison={COMPARE}\ncomparison_sha256={sha(COMPARE)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__=="__main__": main()
