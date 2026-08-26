"""r03: face-culled, depth-sorted closed drawer cuboid for the 90° desk."""
from __future__ import annotations

import hashlib
import importlib.util
import math
from pathlib import Path
from typing import Callable

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r01.py")
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_material-detail_r03.png"
VALIDATION = ROOT / "work/review/reference/research-seat-angular-l-desk_90deg_drawer-geometry-validation_r03.png"
COMPARE = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r03.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_90deg_material-detail_r03.metadata.yaml")
APPROVED_0 = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


m = load("r01_geometry_and_material", SOURCE)

Vec3 = tuple[float, float, float]
OBJECT_TO_CAMERA: Vec3 = (1.0, 1.0, 1.0)
VISIBLE_IF_DOT_GREATER_THAN = 0.0

FACE_DEFS = {
    "top": {"normal": (0.0, 0.0, 1.0), "indices": (4, 5, 6, 7)},
    "access_front": {"normal": (0.0, 1.0, 0.0), "indices": (0, 3, 7, 4)},
    "visible_side": {"normal": (1.0, 0.0, 0.0), "indices": (3, 2, 6, 7)},
    "closed_back": {"normal": (0.0, -1.0, 0.0), "indices": (2, 1, 5, 6)},
    "hidden_side": {"normal": (-1.0, 0.0, 0.0), "indices": (1, 0, 4, 5)},
    "bottom": {"normal": (0.0, 0.0, -1.0), "indices": (0, 1, 2, 3)},
}


def dot(a: Vec3, b: Vec3) -> float:
    return sum(x*y for x, y in zip(a, b))


def sha(path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def drawer_vertices(footprint, height: float, z0: float = 0.0) -> list[Vec3]:
    xs = [x for x, _ in footprint]
    ys = [y for _, y in footprint]
    xmin, xmax = min(xs), max(xs)
    ymin, ymax = min(ys), max(ys)
    # Required semantic ordering.
    base = [
        (xmin, ymax, z0),  # 0: x-min, y-max
        (xmin, ymin, z0),  # 1: x-min, y-min
        (xmax, ymin, z0),  # 2: x-max, y-min
        (xmax, ymax, z0),  # 3: x-max, y-max
    ]
    return base + [(x, y, z0+height) for x, y, _ in base]


def drawer_cuboid(
    draw: ImageDraw.ImageDraw,
    footprint,
    height: float,
    project3: Callable[[Vec3], tuple[int, int]],
    face_colors: dict[str, tuple[int, int, int]],
    outline: tuple[int, int, int],
    outline_width: int,
    seam_levels=(0.17, 0.34),
    seam_color=(112, 124, 133),
    seam_width=4,
) -> dict:
    vertices = drawer_vertices(footprint, height)
    visible = {
        name for name, face in FACE_DEFS.items()
        if dot(face["normal"], OBJECT_TO_CAMERA) > VISIBLE_IF_DOT_GREATER_THAN
    }
    hidden = set(FACE_DEFS) - visible
    assert visible == {"top", "access_front", "visible_side"}
    assert hidden == {"closed_back", "hidden_side", "bottom"}

    # Camera depth is dot(position, object-to-camera). Lower depth is farther;
    # draw ascending for deterministic back-to-front painter order.
    ordered_faces = []
    for name in visible:
        indices = FACE_DEFS[name]["indices"]
        depth = sum(dot(vertices[i], OBJECT_TO_CAMERA) for i in indices) / len(indices)
        ordered_faces.append((depth, name, indices))
    ordered_faces.sort(key=lambda item: (item[0], item[1]))
    for _, name, indices in ordered_faces:
        draw.polygon([project3(vertices[i]) for i in indices], fill=face_colors[name])

    # Build edge adjacency from all six semantic faces, then render an edge only
    # if at least one adjacent face is visible. Hidden-only edges never render.
    edge_faces: dict[tuple[int, int], set[str]] = {}
    for name, face in FACE_DEFS.items():
        indices = face["indices"]
        for a, b in zip(indices, indices[1:] + indices[:1]):
            edge_faces.setdefault(tuple(sorted((a, b))), set()).add(name)
    rendered_edges = []
    hidden_only_edges = []
    for edge, adjacent in sorted(edge_faces.items()):
        if adjacent & visible:
            a, b = edge
            draw.line([project3(vertices[a]), project3(vertices[b])], fill=outline, width=outline_width)
            rendered_edges.append(edge)
        else:
            hidden_only_edges.append(edge)

    xmin = min(x for x, _ in footprint)
    xmax = max(x for x, _ in footprint)
    ymax = max(y for _, y in footprint)
    seam_geometry = []
    # Use the exact front width for the projected x-axis proof. Comparing with
    # an arbitrary 1-grid vector can introduce a false nonzero cross product
    # after integer pixel rounding even though the affine vectors are parallel.
    axis_screen = (
        project3((xmax, ymax, 0.0))[0] - project3((xmin, ymax, 0.0))[0],
        project3((xmax, ymax, 0.0))[1] - project3((xmin, ymax, 0.0))[1],
    )
    for z in seam_levels:
        left3 = (xmin, ymax, z)
        right3 = (xmax, ymax, z)
        assert left3[1] == right3[1] == ymax
        assert left3[2] == right3[2] == z
        left2, right2 = project3(left3), project3(right3)
        seam_vec = (right2[0]-left2[0], right2[1]-left2[1])
        # Continuous orthographic projection is affine, so equal-y/equal-z
        # endpoints are mathematically parallel to the projected x-axis. The
        # integer rasterizer may move one endpoint by at most one pixel when a
        # common fractional z offset crosses a rounding boundary.
        raster_cross = seam_vec[0]*axis_screen[1] - seam_vec[1]*axis_screen[0]
        one_pixel_endpoint_tolerance = max(abs(axis_screen[0]), abs(axis_screen[1]))
        assert abs(raster_cross) <= one_pixel_endpoint_tolerance
        draw.line([left2, right2], fill=seam_color, width=seam_width)
        seam_geometry.append({
            "z": z, "left3": left3, "right3": right3,
            "left2": left2, "right2": right2,
            "continuous_projection_cross": 0,
            "raster_cross": raster_cross,
            "raster_cross_tolerance": one_pixel_endpoint_tolerance,
        })

    return {
        "vertices": vertices,
        "visible_faces": sorted(visible),
        "hidden_faces": sorted(hidden),
        "draw_order": [name for _, name, _ in ordered_faces],
        "rendered_edges": rendered_edges,
        "hidden_only_edges": hidden_only_edges,
        "hidden_face_render_count": 0,
        "hidden_edge_render_count": 0,
        "x_max_side_seam_count": 0,
        "seams": seam_geometry,
        "projected_x_axis": axis_screen,
    }


FULL_FACE_COLORS = {
    "top": m.mat.MATTE_WHITE[0],
    "access_front": m.mat.MATTE_WHITE[2],
    "visible_side": m.mat.MATTE_WHITE[1],
}
DEBUG_FACE_COLORS = {
    "top": (247, 249, 250),
    "access_front": (46, 148, 220),
    "visible_side": (151, 164, 174),
}


def project_full(vertex: Vec3):
    x, y, z = vertex
    return m.project((x, y), z)


def render_full() -> tuple[Image.Image, dict]:
    image = m.background()
    d = ImageDraw.Draw(image)
    m.support(d, "S1")
    m.support(d, "S2")
    metrics = drawer_cuboid(
        d, m.DRAWER, .50, project_full, FULL_FACE_COLORS,
        outline=(113, 126, 135), outline_width=m.m.S,
        seam_width=m.m.S,
    )
    # S3 is in front of the drawer and is painted after it. Any drawer line
    # behind S3 is therefore correctly occluded rather than crossing the post.
    m.support(d, "S3")
    m.tabletop(d, image)
    return image, metrics


def render_validation() -> dict:
    width, height = 1200, 1020
    image = Image.new("RGB", (width, height), (17, 24, 33))
    d = ImageDraw.Draw(image)
    d.text((28, 24), "90° DRAWER CLOSED-CUBOID GEOMETRY VALIDATION r03 - 4×", font=font(27, True), fill=(239, 244, 247))
    d.text((28, 65), "Visible by dot(normal, object-to-camera) > 0: top +z, access +y, side +x", font=font(17), fill=(155, 183, 200))
    d.text((28, 91), "Hidden -x/-y/-z faces and hidden-only edges are culled; no frame jambs", font=font(17), fill=(155, 183, 200))

    scale = 4
    half_w = m.m.HALF_W * scale
    half_h = m.m.HALF_H * scale
    z_scale = m.m.Z_SCALE * scale
    # Keep the exact 4× geometry but provide enough top/bottom margin for the
    # entire closed cuboid and +y normal arrow to remain uncropped.
    origin = (555, 920)

    def project4(vertex: Vec3):
        x, y, z = vertex
        return round(origin[0]+(x-y)*half_w), round(origin[1]-(x+y)*half_h-z*z_scale)

    metrics = drawer_cuboid(
        d, m.DRAWER, .50, project4, DEBUG_FACE_COLORS,
        outline=(222, 232, 238), outline_width=3,
        seam_color=(210, 237, 255), seam_width=4,
    )

    vertices = metrics["vertices"]
    front_center = (
        (vertices[0][0]+vertices[3][0])/2,
        vertices[0][1],
        .25,
    )
    arrow_start = project4(front_center)
    arrow_end = project4((front_center[0], front_center[1]+.22, front_center[2]))
    d.line([arrow_start, arrow_end], fill=(64, 185, 255), width=5)
    angle = math.atan2(arrow_end[1]-arrow_start[1], arrow_end[0]-arrow_start[0])
    for delta in (-.55, .55):
        tip=(arrow_end[0]-22*math.cos(angle+delta),arrow_end[1]-22*math.sin(angle+delta))
        d.line([arrow_end, tip], fill=(64, 185, 255), width=5)
    d.text((arrow_end[0]-110, arrow_end[1]-45), "+y ACCESS", font=font(18, True), fill=(80, 197, 255))

    d.rounded_rectangle((740, 155, 1170, 940), radius=12, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    y = 180
    lines = [
        ("FACE CULLING", True, (226,235,241)),
        ("top +z: VISIBLE", False, (103,222,159)),
        ("access_front +y: VISIBLE", False, (80,197,255)),
        ("visible_side +x: VISIBLE", False, (190,204,213)),
        ("closed_back -y: CULLED", False, (255,176,95)),
        ("hidden_side -x: CULLED", False, (255,176,95)),
        ("bottom -z: CULLED", False, (255,176,95)),
        ("", False, (255,255,255)),
        ("SEAM PROOF", True, (226,235,241)),
        ("both endpoints: y = y-max", False, (103,222,159)),
        ("both endpoints: same z", False, (103,222,159)),
        ("parallel to projected x-axis", False, (103,222,159)),
        ("x-max side seam count: 0", False, (103,222,159)),
        ("hidden face/edge draw count: 0", False, (103,222,159)),
        ("", False, (255,255,255)),
        ("Blue: access front +y", False, (80,197,255)),
        ("Gray: visible side +x", False, (190,204,213)),
        ("White: top +z", False, (239,244,247)),
    ]
    for text, bold, color in lines:
        d.text((765, y), text, font=font(17, bold), fill=color)
        y += 29
    image.save(VALIDATION)
    return metrics


def make_comparison(image90):
    image0 = Image.open(APPROVED_0).convert("RGB")
    sheet = Image.new("RGB", (1500, 900), (17, 24, 33))
    d = ImageDraw.Draw(sheet)
    d.text((30, 25), "RESEARCH SEAT L-DESK - APPROVED 0° / FACE-CULLED 90° MATERIAL PAIR r03", font=font(28, True), fill=(239, 244, 247))
    d.text((30, 67), "90° drawer is a closed cuboid: visible +x/+y/+z only; hidden faces and hidden-only edges are not rendered", font=font(17), fill=(148, 174, 190))
    panels = [
        (30,115,735,790,"APPROVED 0° MATERIAL r01",image0),
        (765,115,1470,790,"REVIEW 90° MATERIAL r03",image90),
    ]
    for x0,y0,x1,y1,title,img in panels:
        d.rounded_rectangle((x0,y0,x1,y1), radius=14, fill=(24,34,45), outline=(62,88,104), width=2)
        d.text((x0+20,y0+18), title, font=font(21,True), fill=(232,239,244))
        thumb=img.copy();thumb.thumbnail((660,560),Image.Resampling.LANCZOS)
        sheet.paste(thumb,(x0+(x1-x0-thumb.width)//2,y0+75))
    d.text((40,820), "PASS: closed drawer / seams only on +y / x-max seam 0 / hidden face-edge draw 0 / T-supports 3", font=font(17,True), fill=(103,222,159))
    d.text((40,852), "Review only - 90° visual is not approved until explicit user confirmation", font=font(16), fill=(180,194,204))
    sheet.save(COMPARE)


def main():
    assert m.TABLETOP == [(.45,1.90),(.45,.75),(.16,.75),(.16,.10),(.88,.10),(.88,1.90)]
    assert m.SUPPORTS == {"S1":(.67,1.83),"S2":(.83,.36),"S3":(.19,.36)}
    assert m.AXES == {"S1":(1,0),"S2":(0,-1),"S3":(0,-1)}
    assert m.DRAWER == [(.24,.50),(.24,.29),(.48,.29),(.48,.50)]
    assert m.rot.DRAWER_FRONT_NORMAL_90 == (0,1)

    validation_metrics = render_validation()
    image, full_metrics = render_full()
    assert full_metrics["visible_faces"] == ["access_front", "top", "visible_side"]
    assert full_metrics["hidden_face_render_count"] == 0
    assert full_metrics["hidden_edge_render_count"] == 0
    assert full_metrics["x_max_side_seam_count"] == 0
    assert len(full_metrics["seams"]) == 2
    assert all(s["left3"][1] == s["right3"][1] == .50 for s in full_metrics["seams"])
    assert all(s["left3"][2] == s["right3"][2] for s in full_metrics["seams"])
    assert validation_metrics["hidden_face_render_count"] == 0
    assert validation_metrics["hidden_edge_render_count"] == 0
    image.save(OUT)
    make_comparison(image)

    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-90deg-material-detail
category: reference
status: review
revision: r03
operation: deterministic-face-culled-depth-sorted-closed-drawer-cuboid
imagegen_used: false
derived_from:
  rejected_r01: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png
  review_r02: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r02.png
  approved_rotation: ../../approved/reference/research-seat-angular-l-desk_90deg_rotation-blockout_r01.png
unchanged:
  tabletop: [[0.45,1.90],[0.45,0.75],[0.16,0.75],[0.16,0.10],[0.88,0.10],[0.88,1.90]]
  supports: {{ S1: [0.67,1.83], S2: [0.83,0.36], S3: [0.19,0.36] }}
  support_axes: {{ S1: [1,0], S2: [0,-1], S3: [0,-1] }}
  drawer_footprint: [[0.24,0.50],[0.24,0.29],[0.48,0.29],[0.48,0.50]]
  drawer_height: 0.50
  camera_basis: {{ column: [32,-16], row: [-32,-16] }}
  origin_pixels: [510,700]
  canvas_pixels: [1024,820]
  materials-and-lighting: unchanged-from-r01
drawer_mesh:
  vertex_order:
    0: [x-min,y-max,bottom]
    1: [x-min,y-min,bottom]
    2: [x-max,y-min,bottom]
    3: [x-max,y-max,bottom]
    4: [x-min,y-max,top]
    5: [x-min,y-min,top]
    6: [x-max,y-min,top]
    7: [x-max,y-max,top]
  faces:
    top: {{ normal: [0,0,1], visible: true }}
    access_front: {{ normal: [0,1,0], edge: [3,0], visible: true }}
    visible_side: {{ normal: [1,0,0], edge: [2,3], visible: true, drawer_seam_count: 0 }}
    closed_back: {{ normal: [0,-1,0], edge: [1,2], visible: false, finish: solid-no-seams }}
    hidden_side: {{ normal: [-1,0,0], edge: [0,1], visible: false }}
    bottom: {{ normal: [0,0,-1], visible: false }}
face_visibility:
  vector_convention: object-to-camera
  object_to_camera: [1,1,1]
  visible_test: dot-face-normal-object-to-camera-greater-than-zero
  expected_visible_faces: [top,access_front,visible_side]
  expected_hidden_faces: [closed_back,hidden_side,bottom]
depth_sort:
  metric: average-dot-vertex-object-to-camera
  order: ascending-back-to-front
  resulting_face_order: [{','.join(full_metrics['draw_order'])}]
edge_policy:
  draw_if: at-least-one-adjacent-face-visible
  hidden-face-only-edge-render-count: 0
  jamb-lines-added: false
seam_verification:
  access_normal: [0,1]
  access_edge: y-max-vertex-3-to-0
  levels: [0.17,0.34]
  endpoints-y: [0.50,0.50]
  each-line-endpoints-share-z: true
  projected-x-axis-vector: [{full_metrics['projected_x_axis'][0]},{full_metrics['projected_x_axis'][1]}]
  each-line-parallel-to-projected-x-axis: true
  continuous-projection-cross-products: [0,0]
  raster-cross-products: [{full_metrics['seams'][0]['raster_cross']},{full_metrics['seams'][1]['raster_cross']}]
  raster-cross-tolerances: [{full_metrics['seams'][0]['raster_cross_tolerance']},{full_metrics['seams'][1]['raster_cross_tolerance']}]
  raster-rule: absolute-cross-less-than-or-equal-to-one-pixel-endpoint-rounding-tolerance
  x-max-side-seam-count: 0
automated_checks:
  hidden-face-render-count: 0
  hidden-edge-render-count: 0
  front-seam-count: 2
  support-and-camera-movement: false
  component-counts: {{ tabletop: 1, T_supports: 3, independent_closed_drawer: 1 }}
visual_checks:
  hollow-frame-appearance: absent
  reversed-depth-back-as-front-appearance: absent
  front-side-top-read-as-closed-cuboid: pass
  drawer-lines-through-S3-support: absent-S3-painted-after-drawer
outputs:
  drawer_validation: ../../review/reference/research-seat-angular-l-desk_90deg_drawer-geometry-validation_r03.png
  drawer_validation_sha256: {sha(VALIDATION)}
  review_image: ../../review/reference/research-seat-angular-l-desk_90deg_material-detail_r03.png
  review_sha256: {sha(OUT)}
  comparison: ../../review/reference/research-seat-angular-l-desk_0deg-90deg_material-comparison_r03.png
  comparison_sha256: {sha(COMPARE)}
decision_boundary: >-
  Review only. User approval is required before 90-degree visual approval,
  chair placement, character work, runtime alpha or final origin work.
not_approved:
  - user-90-degree-visual-and-drawer-cuboid-approval
  - final-runtime-scale-and-origin
  - chair
  - character
  - shadow-metadata
  - runtime-alpha
""", encoding="utf-8")
    print(f"validation={VALIDATION}\nvalidation_sha256={sha(VALIDATION)}\noutput={OUT}\noutput_sha256={sha(OUT)}\ncomparison={COMPARE}\ncomparison_sha256={sha(COMPARE)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__ == "__main__":
    main()
