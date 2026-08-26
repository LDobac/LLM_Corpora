from __future__ import annotations

import hashlib
import importlib.util
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R06_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-backrest-collision-diagnostic_r06.py"

PLAN_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-position-candidates-planar_r07.png"
VISUAL_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-position-candidates-visual_r07.png"
METRIC_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-position-candidates-metrics_r07.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-position-candidates_r07.metadata.yaml"


def load_r06():
    spec = importlib.util.spec_from_file_location("r06", R06_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


r06 = load_r06()
m = r06.m

BASE_CENTER = (1.02, 0.51)
# Move only toward the user/open side: grid -y. The fixed 2x1 caster envelope
# and the conservative backrest proxy conflict, so the candidates expose the
# boundary instead of pretending that a passing center exists.
CANDIDATES = [
    {"id": "A", "label": "MAX MOVE INSIDE FOOTPRINT", "center": (1.02, 0.50)},
    {"id": "B", "label": "MINIMUM BACKREST TANGENT", "center": (1.02, 0.33)},
    {"id": "C", "label": "BACKREST 0.03 CLEARANCE", "center": (1.02, 0.30)},
]


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def project(q, z=0.0):
    return m.project(q, z)


def inv_project_delta(dx, dy):
    return (dx / (2 * m.HALF_W) - dy / (2 * m.HALF_H), -dx / (2 * m.HALF_W) - dy / (2 * m.HALF_H))


def rect_bounds_shift(bounds, dx, dy):
    return (bounds[0] + dx, bounds[1] + dy, bounds[2] + dx, bounds[3] + dy)


def overlap_rect(a, b):
    xmin, ymin = max(a[0], b[0]), max(a[1], b[1])
    xmax, ymax = min(a[2], b[2]), min(a[3], b[3])
    if xmax <= xmin or ymax <= ymin:
        return None, 0.0
    return (xmin, ymin, xmax, ymax), (xmax - xmin) * (ymax - ymin)


def distance_rects(a, b):
    dx = max(b[0] - a[2], a[0] - b[2], 0.0)
    dy = max(b[1] - a[3], a[1] - b[3], 0.0)
    return math.hypot(dx, dy)


def point_rect_distance(point, poly):
    xmin, xmax = min(q[0] for q in poly), max(q[0] for q in poly)
    ymin, ymax = min(q[1] for q in poly), max(q[1] for q in poly)
    dx = max(xmin - point[0], 0.0, point[0] - xmax)
    dy = max(ymin - point[1], 0.0, point[1] - ymax)
    return math.hypot(dx, dy)


def foot_rect(center, axis):
    x, y = center
    if abs(axis[0]) == 1:
        return [(x-.14,y-.032),(x+.14,y-.032),(x+.14,y+.032),(x-.14,y+.032)]
    return [(x-.032,y-.14),(x+.032,y-.14),(x+.032,y+.14),(x-.032,y+.14)]


def caster_contacts(center):
    scale = m.CHAIR_SIZE[0] / m.SOURCE_SIZE[0]
    source_contacts = {
        "C1_visible": (78, 558), "C2_visible": (513, 558),
        "C3_visible": (174, 682), "C4_visible": (406, 682),
        "C5_expected": (357, 477),
    }
    out = {}
    for name, q in source_contacts.items():
        dx = (q[0] - m.SOURCE_BASE_PIVOT[0]) * scale
        dy = (q[1] - m.SOURCE_BASE_PIVOT[1]) * scale
        gx, gy = inv_project_delta(dx, dy)
        out[name] = (center[0] + gx, center[1] + gy)
    return out


def metrics(candidate):
    center = candidate["center"]
    dx, dy = center[0] - BASE_CENTER[0], center[1] - BASE_CENTER[1]
    seat = rect_bounds_shift((0.74,0.33,1.30,0.69), dx, dy)
    back = rect_bounds_shift((0.74,0.25,1.30,0.34), dx, dy)
    main = (0.10,0.45,1.25,0.88)
    ret = (1.25,0.16,1.90,0.88)
    _, a1 = overlap_rect(back, main)
    ov, a2 = overlap_rect(back, ret)
    total = a1 + a2
    if total < 1e-12:
        total = 0.0
        ov = None
    penetration_x = 0.0 if ov is None else ov[2] - ov[0]
    # Euclidean minimum gap to union of the two rectangle proxies. Zero means
    # tangent or collision; overlap area disambiguates collision vs tangent.
    gap = min(distance_rects(back, main), distance_rects(back, ret))
    status = "clear" if total == 0 and gap > 0 else ("tangent" if total == 0 else "collision-risk")

    contacts = caster_contacts(center)
    bounds = (
        min(q[0] for q in contacts.values()), min(q[1] for q in contacts.values()),
        max(q[0] for q in contacts.values()), max(q[1] for q in contacts.values()),
    )
    margin = min(bounds[0], bounds[1], 2-bounds[2], 1-bounds[3])
    supports={"S1":((.17,.67),(0,1)),"S2":((1.64,.83),(1,0)),"S3":((1.64,.19),(1,0))}
    obstacles={name:foot_rect(q,axis) for name,(q,axis) in supports.items()}
    obstacles["D"]=[(1.50,.24),(1.71,.24),(1.71,.48),(1.50,.48)]
    clearances={name:min(point_rect_distance(q,poly) for q in contacts.values()) for name,poly in obstacles.items()}
    return {
        "center": center, "delta": (dx,dy), "seat": seat, "back": back,
        "overlap": ov, "overlap_area": total, "penetration_x": penetration_x,
        "back_gap": gap, "back_status": status,
        "contacts": contacts, "caster_bounds": bounds, "footprint_margin": margin,
        "clearances": clearances,
        "seat_center_insertion": center[1]-.45,
        "seat_proxy_insertion": seat[3]-.45,
        "screen_shift": (round((dx-dy)*m.HALF_W), round(-(dx+dy)*m.HALF_H)),
    }


def place_chair(chair, center):
    scale = m.CHAIR_SIZE[0] / m.SOURCE_SIZE[0]
    pivot = (m.SOURCE_BASE_PIVOT[0]*scale,m.SOURCE_BASE_PIVOT[1]*scale)
    origin=project(center)
    pos=(round(origin[0]-pivot[0]),round(origin[1]-pivot[1]))
    layer=Image.new("RGBA",m.CANVAS,(0,0,0,0));layer.alpha_composite(chair,pos)
    return layer,pos


def shifted_semantic_masks(local,pos):
    return r06.canvas_masks(local,pos)


def diagnostic_preview(desk,chair,local,desk_masks,center):
    layer,pos=place_chair(chair,center)
    masks=shifted_semantic_masks(local,pos)
    preview,tabletop,overlap,hidden=r06.diagnostic_composite(desk,layer,masks,desk_masks)
    assert hidden==0
    return preview,pos,int(overlap.sum())


def rect_poly(bounds):
    return [(bounds[0],bounds[1]),(bounds[2],bounds[1]),(bounds[2],bounds[3]),(bounds[0],bounds[3])]


def plan_project(q,origin=(310,470),half_w=180,half_h=90):
    x,y=q;return (origin[0]+(x-y)*half_w,origin[1]-(x+y)*half_h)


def fit(image,size):
    copy=image.copy();copy.thumbnail(size,Image.Resampling.LANCZOS);return copy


def panel(d,box,title):
    d.rounded_rectangle(box,radius=12,fill=m.PANEL,outline=m.LINE,width=2)
    d.text((box[0]+14,box[1]+11),title,font=m.font(15,True),fill=m.TEXT)


def make_plan_sheet(all_metrics):
    out=Image.new("RGB",(2100,1260),m.BG);d=ImageDraw.Draw(out)
    d.text((28,20),"r07 USER-SIDE MINIMUM CENTER-MOVEMENT CANDIDATES — PLANAR PROXY",font=m.font(28,True),fill=m.TEXT)
    d.text((28,58),"Scale 204x240@4x and +y facing fixed · only center y decreases · no ImageGen",font=m.font(15),fill=m.MUTED)
    boxes=[(24,95,680,980),(720,95,1376,980),(1416,95,2072,980)]
    table=[(.10,.45),(1.25,.45),(1.25,.16),(1.90,.16),(1.90,.88),(.10,.88)]
    grid=[(0,0),(2,0),(2,1),(0,1)]
    for candidate,box in zip(CANDIDATES,boxes):
        met=all_metrics[candidate['id']];panel(d,box,f"{candidate['id']} — {candidate['label']}")
        # Local plan origin shifted into each panel.
        def pp(q):
            p=plan_project(q);return (p[0]+box[0]-10,p[1]+box[1]-10)
        d.polygon([pp(q) for q in grid],fill=(31,61,76),outline=m.CYAN)
        d.line([pp((1,0)),pp((1,1))],fill=(75,125,150),width=2)
        d.polygon([pp(q) for q in table],fill=(215,223,228),outline=(255,255,255))
        d.line([pp((.10,.45)),pp((1.25,.45))],fill=m.MAGENTA,width=6)
        d.polygon([pp(q) for q in rect_poly(met['seat'])],fill=(76,197,139),outline=m.GREEN)
        d.polygon([pp(q) for q in rect_poly(met['back'])],fill=(62,180,245),outline=m.CYAN)
        if met['overlap']:
            d.polygon([pp(q) for q in rect_poly(met['overlap'])],fill=m.RED,outline=(255,255,255))
        c=pp(met['center']);d.ellipse((c[0]-7,c[1]-7,c[0]+7,c[1]+7),fill=m.AMBER)
        status_color=m.GREEN if met['back_status']=='clear' else (m.AMBER if met['back_status']=='tangent' else m.RED)
        y=640
        lines=[
            f"center [{met['center'][0]:.2f},{met['center'][1]:.2f}] / delta-y {met['delta'][1]:+.2f}",
            f"backrest proxy: {met['back_status']}",
            f"overlap area {met['overlap_area']:.4f} grid² / gap {met['back_gap']:.3f}",
            f"caster y [{met['caster_bounds'][1]:.3f},{met['caster_bounds'][3]:.3f}]",
            f"footprint margin {met['footprint_margin']:.3f}",
            f"seat center insertion {met['seat_center_insertion']:+.3f}",
            f"screen shift @4x {met['screen_shift']}",
        ]
        for i,line in enumerate(lines):
            d.text((box[0]+30,y),line,font=m.font(14,i==1),fill=(status_color if i==1 else m.TEXT));y+=40
    panel(d,(24,1010,2072,1215),"GATE / PROXY BOUNDARY")
    notes=[
        "A is the largest practical user-side move that keeps the measured caster envelope inside [2,1]; backrest collision risk remains.",
        "B is the minimum conservative-proxy tangent center; C adds 0.03 grid clearance. Both move casters outside y=0.",
        "The hidden 3D backrest footprint is unavailable, so clear/tangent are proxy results—not deterministic collision proof.",
        "No center is approved in this sheet. Select one candidate before any final pairwise depth composite.",
    ]
    for i,note in enumerate(notes):d.text((50,1055+i*38),note,font=m.font(15,i==3),fill=(m.AMBER if i>=2 else m.TEXT))
    out.save(PLAN_SHEET)


def crop_scene(image,box=(275,235,730,690)):return image.crop(box)


def make_visual_sheet(previews,all_metrics,overlaps):
    out=Image.new("RGB",(2100,1220),m.BG);d=ImageDraw.Draw(out)
    d.text((28,20),"r07 POSITION-ONLY VISUAL CANDIDATES — DIAGNOSTIC COMPOSITES",font=m.font(28,True),fill=m.TEXT)
    d.text((28,58),"All candidates use r06 semantic masks; not final depth, not approved placement, no shadow",font=m.font(15),fill=m.MUTED)
    boxes=[(24,95,680,1035),(720,95,1376,1035),(1416,95,2072,1035)]
    for candidate,box in zip(CANDIDATES,boxes):
        met=all_metrics[candidate['id']];panel(d,box,f"{candidate['id']} — center {met['center']}")
        view=fit(crop_scene(previews[candidate['id']]),(610,720));out.paste(view.convert('RGB'),(box[0]+(656-view.width)//2,box[1]+58))
        color=m.GREEN if met['footprint_margin']>=0 and met['back_status']!='collision-risk' else m.RED
        d.text((box[0]+30,850),f"proxy {met['back_status']} / footprint margin {met['footprint_margin']:.3f}",font=m.font(15,True),fill=color)
        d.text((box[0]+30,890),f"backrest-tabletop screen overlap {overlaps[candidate['id']]} px@4x",font=m.font(14),fill=m.TEXT)
        d.text((box[0]+30,930),f"source pixels and 204x240 scale unchanged",font=m.font(14),fill=m.CYAN)
    d.text((40,1085),"Visual comparison is position-only. The entire chair is translated as one rigid raster; no component, scale, color or direction changes.",font=m.font(15,True),fill=m.AMBER)
    d.text((40,1125),"No candidate passes both gates: A keeps footprint but retains collision risk; B/C clear the proxy but violate y>=0.",font=m.font(15),fill=m.RED)
    out.save(VISUAL_SHEET)


def make_metric_sheet(all_metrics):
    out=Image.new("RGB",(1900,1120),m.BG);d=ImageDraw.Draw(out)
    d.text((28,20),"r07 CENTER-MOVEMENT METRICS",font=m.font(28,True),fill=m.TEXT)
    d.text((28,58),"Conservative backrest proxy + measured caster contacts; all grid values are based on fixed 204x240@4x source",font=m.font(15),fill=m.MUTED)
    panel(d,(24,95,1875,1065),"CANDIDATE TABLE")
    xs=[50,760,1115,1480]
    for x,h in zip(xs,["metric","A minimum","B margin","C larger"]):d.text((x,145),h,font=m.font(15,True),fill=m.CYAN)
    rows=[]
    def vals(key,fn):return [fn(all_metrics[c['id']][key]) for c in CANDIDATES]
    rows.extend([
        ("center",vals('center',lambda v:f"[{v[0]:.2f},{v[1]:.2f}]")),
        ("delta from [1.02,0.51]",vals('delta',lambda v:f"[{v[0]:+.2f},{v[1]:+.2f}]")),
        ("backrest proxy status",vals('back_status',str)),
        ("backrest/table overlap area",vals('overlap_area',lambda v:f"{v:.4f} grid²")),
        ("backrest/table minimum gap",vals('back_gap',lambda v:f"{v:.3f}")),
        ("caster envelope",vals('caster_bounds',lambda v:f"x[{v[0]:.3f},{v[2]:.3f}] y[{v[1]:.3f},{v[3]:.3f}]")),
        ("strict [2,1] footprint margin",vals('footprint_margin',lambda v:f"{v:.3f}")),
        ("seat center insertion",vals('seat_center_insertion',lambda v:f"{v:+.3f}")),
        ("seat proxy max insertion",vals('seat_proxy_insertion',lambda v:f"{v:+.3f}")),
        ("S1 min caster clearance",[f"{all_metrics[c['id']]['clearances']['S1']:.3f}" for c in CANDIDATES]),
        ("S2 min caster clearance",[f"{all_metrics[c['id']]['clearances']['S2']:.3f}" for c in CANDIDATES]),
        ("S3 min caster clearance",[f"{all_metrics[c['id']]['clearances']['S3']:.3f}" for c in CANDIDATES]),
        ("drawer min caster clearance",[f"{all_metrics[c['id']]['clearances']['D']:.3f}" for c in CANDIDATES]),
        ("screen translation @4x",vals('screen_shift',str)),
    ])
    y=205
    for i,(label,values) in enumerate(rows):
        if i%2==0:d.rectangle((42,y-7,1850,y+29),fill=(29,41,53))
        d.text((55,y),label,font=m.font(13,True),fill=m.MUTED)
        for x,value in zip(xs[1:],values):
            color=m.RED if label=='strict [2,1] footprint margin' and value.startswith('-') else m.TEXT
            d.text((x,y),value,font=m.font(13),fill=color)
        y+=52
    d.text((55,965),"Constraint conflict: A preserves footprint but not backrest clearance; B is tangent and C is clear, but both fail footprint.",font=m.font(14,True),fill=m.AMBER)
    d.text((55,1005),"No recommendation is an approval. Hidden backrest depth remains proxy-limited until deterministic 3D geometry exists.",font=m.font(14),fill=m.MUTED)
    out.save(METRIC_SHEET)


def write_metadata(all_metrics,overlaps,outputs):
    candidates=[]
    for c in CANDIDATES:
        x=all_metrics[c['id']]
        disposition = ('rejected-footprint-outside-2x1' if x['footprint_margin'] < 0 else
                       ('rejected-backrest-proxy-collision-risk' if x['back_status']=='collision-risk' else 'review-not-approved'))
        candidates.append(f"  {c['id']}:\n    label: {c['label'].lower().replace(' ','-')}\n    center: [{x['center'][0]:.2f}, {x['center'][1]:.2f}]\n    delta_from_r06: [{x['delta'][0]:.2f}, {x['delta'][1]:.2f}]\n    backrest_proxy_status: {x['back_status']}\n    backrest_overlap_area_grid_squared: {x['overlap_area']:.4f}\n    backrest_minimum_gap_grid: {x['back_gap']:.4f}\n    caster_bounds: [{x['caster_bounds'][0]:.4f}, {x['caster_bounds'][1]:.4f}, {x['caster_bounds'][2]:.4f}, {x['caster_bounds'][3]:.4f}]\n    footprint_margin: {x['footprint_margin']:.4f}\n    obstacle_clearance: {{ S1: {x['clearances']['S1']:.4f}, S2: {x['clearances']['S2']:.4f}, S3: {x['clearances']['S3']:.4f}, drawer: {x['clearances']['D']:.4f} }}\n    screen_shift_4x: [{x['screen_shift'][0]}, {x['screen_shift'][1]}]\n    backrest_tabletop_screen_overlap_pixels: {overlaps[c['id']]}\n    disposition: {disposition}")
    output_lines="\n".join(f"  {k}: {{ path: ../../review/reference/{p.name}, sha256: {sha(p)} }}" for k,p in outputs.items())
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-position-candidates
category: reference
status: review
revision: r07
operation: deterministic-user-side-center-only-collision-clearance-candidates
imagegen_used: false
approved_input:
  r06_mask_and_collision_diagnostic: {{ status: user-approved-as-valid, metadata: ./research-seat-chair-style-reanchor_0deg-backrest-collision-diagnostic_r06.metadata.yaml }}
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(m.CHAIR_PATH)} }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(m.DESK_PATH)} }}
  chair_size_4x: [204, 240]
  direction: {{ back: screen-right, seat_front: screen-upper-left, facing: [0, 1] }}
  semantic_partition: r06
  shadow: none
movement_rule:
  axis: grid-y-only
  direction: negative-y-user-open-side
  components_move_as_single_rigid-raster: true
  scale_or_rotation_changed: false
candidates:
{chr(10).join(candidates)}
proxy_boundary:
  exact_hidden_3d_available: false
  backrest_proxy_method: r06-conservative-axis-aligned-grid-proxy
  caster_contacts: measured-visible-four-plus-structural-estimated-fifth
  candidate_A_role: maximum-user-side-move-with-nonnegative-footprint-margin-but-backrest-collision-risk-remains
  candidate_B_role: mathematical-minimum-backrest-tangent-but-strict-footprint-fails
  candidate_C_role: positive-backrest-proxy-clearance-but-strict-footprint-fails
  feasible_center_with_both_backrest-clearance-and-strict-footprint: false
outputs:
{output_lines}
decision_boundary: user-position-candidate-selection-required-before-final-depth-composite
not_approved: [scale-204x240, any-candidate-center, final-depth, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",encoding='utf-8')


def main():
    desk,_source,chair,_layer,_pos=m.load_inputs()
    local,new_back,alpha=r06.semantic_partition(chair)
    validation=r06.validate_partition(chair,local,alpha)
    assert validation['missing']==validation['excess']==validation['overlap']==validation['rgba_diff']==0
    desk_masks,_=m.desk_reference_layers()
    all_metrics={c['id']:metrics(c) for c in CANDIDATES}
    previews={};overlaps={}
    for c in CANDIDATES:
        preview,pos,overlap=diagnostic_preview(desk,chair,local,desk_masks,c['center'])
        previews[c['id']]=preview;overlaps[c['id']]=overlap
    # Candidate gate assertions.
    assert all_metrics['A']['back_status']=='collision-risk' and all_metrics['A']['footprint_margin']>=0
    assert all_metrics['B']['back_status']=='tangent' and all_metrics['B']['footprint_margin']<0
    assert all_metrics['C']['back_status']=='clear' and all_metrics['C']['footprint_margin']<0
    make_plan_sheet(all_metrics);make_visual_sheet(previews,all_metrics,overlaps);make_metric_sheet(all_metrics)
    outputs={'planar_candidates':PLAN_SHEET,'visual_candidates':VISUAL_SHEET,'metric_table':METRIC_SHEET}
    write_metadata(all_metrics,overlaps,outputs)
    for c in CANDIDATES:print(c['id'],all_metrics[c['id']])
    for p in (*outputs.values(),METADATA):print(p,sha(p))


if __name__=='__main__':main()
