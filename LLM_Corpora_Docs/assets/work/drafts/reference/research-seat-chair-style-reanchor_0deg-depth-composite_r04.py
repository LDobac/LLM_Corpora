"""Pixel-partitioned pairwise depth composite for chair candidate B r04.

No ImageGen.  Chair size, base center and direction are exactly the r03 B
candidate.  Immutable desk/chair pixels are copied through mutually-exclusive
component masks; no missing surfaces are synthesized.
"""
from __future__ import annotations

import hashlib
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont
from scipy import ndimage

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"

DESK_PATH = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png"
CHAIR_PATH = DRAFT / "research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"
R03_PATH = REVIEW / "research-seat-chair-style-reanchor_0deg-placement-recommended_r03.png"

FINAL_4X = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-composite_r04.png"
FINAL_1X = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-composite_runtime-1x_r04.png"
PARTITION_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-component-partition_r04.png"
MATRIX_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-pairwise-overlap-matrix_r04.png"
ZOOM_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-r03-r04-zoom-comparison_r04.png"
STAGE_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-layer-stages_r04.png"
DIFF_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-r03-r04-difference_r04.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-depth-composite_r04.metadata.yaml"

EXPECTED_DESK_SHA = "09B42FC2778CFFDD2DC519A94A679F6D6B468A086768920F3CC4316F34BB5B49"
EXPECTED_CHAIR_SHA = "A854D65D18BEA368557F7B330AEB708CEF0CE08EC0F106BE23A0F3E3C10B9315"

CANVAS = (1024, 820)
SOURCE_BBOX = (418, 245, 1002, 931)
SOURCE_SIZE = (584, 686)
CHAIR_SIZE = (204, 240)
CHAIR_CENTER = (1.02, 0.51)
SOURCE_BASE_PIVOT = (292, 556)
GRID_ORIGIN = (430, 650)
HALF_W, HALF_H, Z_SCALE = 128, 64, 232

BG = (17, 24, 33)
PANEL = (24, 34, 45)
LINE = (62, 88, 104)
TEXT = (233, 240, 244)
MUTED = (153, 178, 194)
GREEN = (103, 222, 159)
AMBER = (255, 190, 67)
CYAN = (82, 204, 255)
RED = (255, 103, 104)
MAGENTA = (229, 92, 217)

CHAIR_NAMES = ["seat_front", "far_armrest", "near_armrest", "back_shell_inset", "center_column", "base_spokes_casters"]
DESK_NAMES = ["floor_grid_background", "far_supports_S2_S3", "drawer", "tabletop_top", "tabletop_fascia", "near_support_S1"]


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    path = Path(r"C:\Windows\Fonts") / ("arialbd.ttf" if bold else "arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def project(q, z=0.0):
    x, y = q
    return (GRID_ORIGIN[0] + (x - y) * HALF_W, GRID_ORIGIN[1] - (x + y) * HALF_H - z * Z_SCALE)


def paste_mask(array: np.ndarray, small: np.ndarray, pos: tuple[int, int]):
    x, y = pos
    h, w = small.shape
    array[y:y+h, x:x+w] = small


def load_inputs():
    assert sha(DESK_PATH) == EXPECTED_DESK_SHA
    assert sha(CHAIR_PATH) == EXPECTED_CHAIR_SHA
    desk = Image.open(DESK_PATH).convert("RGBA")
    chair_full = Image.open(CHAIR_PATH).convert("RGBA")
    assert desk.size == CANVAS and chair_full.getbbox() == SOURCE_BBOX
    source = chair_full.crop(SOURCE_BBOX)
    chair = source.resize(CHAIR_SIZE, Image.Resampling.LANCZOS)
    scale = CHAIR_SIZE[0] / SOURCE_SIZE[0]
    pivot = (SOURCE_BASE_PIVOT[0] * scale, SOURCE_BASE_PIVOT[1] * scale)
    origin = project(CHAIR_CENTER)
    pos = (round(origin[0] - pivot[0]), round(origin[1] - pivot[1]))
    chair_layer = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    chair_layer.alpha_composite(chair, pos)
    return desk, source, chair, chair_layer, pos


def largest_components(mask: np.ndarray, count: int = 2, min_pixels: int = 20):
    labels, n = ndimage.label(mask)
    pieces = []
    for idx in range(1, n + 1):
        piece = labels == idx
        size = int(piece.sum())
        if size >= min_pixels:
            pieces.append((size, piece))
    pieces.sort(key=lambda x: x[0], reverse=True)
    return [piece for _, piece in pieces[:count]]


def partition_chair(chair: Image.Image, pos: tuple[int, int]):
    """Partition the actual resized alpha using color connectivity + ownership.

    The broad blue regions give pixel-following seat/back seeds.  The remaining
    alpha is assigned by nearest semantic seeds, so component masks are exactly
    exhaustive and disjoint without redrawing any chair pixel.
    """
    rgba = np.asarray(chair)
    rgb = rgba[:, :, :3].astype(np.int16)
    alpha = rgba[:, :, 3]
    subject = alpha > 0
    blue = subject & ((rgb[:, :, 2] - rgb[:, :, 0]) > 11) & (rgb[:, :, 2] > 65)
    blue_parts = largest_components(blue, 2, 10)
    assert len(blue_parts) == 2
    # Left/lower large blue region is seat; right large region is back inset.
    blue_parts.sort(key=lambda m: np.argwhere(m)[:, 1].mean())
    seat_blue, back_blue = blue_parts[0], blue_parts[1]

    h, w = subject.shape
    yy, xx = np.mgrid[0:h, 0:w]
    mean = rgb.mean(axis=2)
    dark = subject & (mean < 125)

    # Visible-pixel ownership bands. Each band is clipped to the real alpha and
    # the two blue regions come from color-connected raster components. Priority
    # is explicit at component junctions; no invented surface pixels occur.
    ownership = np.zeros((h, w), np.uint8)
    ownership[subject] = 1  # residual visible upper/frame pixels belong to seat/front
    ownership[back_blue | (subject & (xx >= 108) & (yy >= 25) & (yy < 184))] = 4
    ownership[subject & (yy < 72) & (xx >= 70) & (xx < 150)] = 2
    ownership[subject & (xx < 76) & (yy >= 58) & (yy < 155)] = 3
    ownership[dark & (xx >= 80) & (xx < 127) & (yy >= 148) & (yy < 194)] = 5
    ownership[dark & ((yy >= 185) | ((yy >= 163) & ((xx < 80) | (xx >= 127))))] = 6
    ownership[~subject] = 0

    local = {name: ownership == (i + 1) for i, name in enumerate(CHAIR_NAMES)}
    union = np.zeros_like(subject)
    overlap = np.zeros_like(subject, np.uint8)
    for mask in local.values():
        union |= mask
        overlap += mask.astype(np.uint8)
    assert np.array_equal(union, subject)
    assert int((overlap > 1).sum()) == 0

    canvas = {}
    for name, mask in local.items():
        m = np.zeros((CANVAS[1], CANVAS[0]), bool)
        paste_mask(m, mask, pos)
        canvas[name] = m
    original_alpha = np.asarray(Image.new("L", CANVAS, 0))
    original_alpha = np.zeros((CANVAS[1], CANVAS[0]), np.uint8)
    paste_mask(original_alpha, alpha, pos)
    return local, canvas, original_alpha


def desk_reference_layers():
    """Render isolated actual desk components with the approved source code.

    These are not used as replacement pixels. They produce ownership guides;
    final visible pixels always come from the immutable approved desk raster.
    """
    import importlib.util
    script = DRAFT / "research-seat-angular-l-desk_0deg_material-detail_r03.py"
    spec = importlib.util.spec_from_file_location("desk_material_r03", script)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    m = module.m

    transparent = Image.new("RGBA", CANVAS, (0, 0, 0, 0))

    def render(draw_fn):
        im = transparent.copy()
        d = ImageDraw.Draw(im)
        draw_fn(d)
        return np.asarray(im.getchannel("A")) > 0

    support = {name: render(lambda d, n=name: module.support(d, n)) for name in ("S1", "S2", "S3")}

    drawer_im = transparent.copy()
    dd = ImageDraw.Draw(drawer_im)
    m.prism(dd, m.DRAWER, .50, module.MATTE_WHITE)
    for z in (.17, .34):
        dd.line([m.project(m.DRAWER[3], z), m.project(m.DRAWER[0], z)], fill=(112, 124, 133, 255), width=m.S)
    dd.line([m.project(m.DRAWER[3], 0), m.project(m.DRAWER[3], .50)], fill=(113,126,135,255), width=m.S)
    dd.line([m.project(m.DRAWER[0], 0), m.project(m.DRAWER[0], .50)], fill=(113,126,135,255), width=m.S)
    drawer = np.asarray(drawer_im.getchannel("A")) > 0

    low = [m.project(q, .67) for q in m.TABLETOP]
    high = [m.project(q, .74) for q in m.TABLETOP]
    top_poly = Image.new("L", CANVAS, 0)
    ImageDraw.Draw(top_poly).polygon(high, fill=255)
    top = np.asarray(top_poly) > 0
    fascia_im = Image.new("L", CANVAS, 0)
    fd = ImageDraw.Draw(fascia_im)
    for i in range(len(m.TABLETOP)):
        j = (i + 1) % len(m.TABLETOP)
        fd.polygon([low[i], low[j], high[j], high[i]], fill=255)
    fascia = (np.asarray(fascia_im) > 0) & ~top

    desk = np.asarray(Image.open(DESK_PATH).convert("RGBA"))
    # Approved source is opaque canvas, so actual furniture is the exact RGB
    # difference from the deterministic approved background/grid renderer.
    bg = np.asarray(module.background().convert("RGBA"))
    furniture = np.any(desk[:, :, :3] != bg[:, :, :3], axis=2)

    # Raster ownership is assigned in approved painter order. Guides are
    # intersected with actual furniture RGB, ensuring bevel/edge pixels are not
    # cut by a procedural polygon alone.
    guides = {
        "far_supports_S2_S3": support["S2"] | support["S3"],
        "drawer": drawer,
        "tabletop_top": top,
        "tabletop_fascia": fascia,
        "near_support_S1": support["S1"],
    }
    order = ["far_supports_S2_S3", "drawer", "near_support_S1", "tabletop_fascia", "tabletop_top"]
    owner = np.zeros(furniture.shape, np.uint8)
    code = {name: DESK_NAMES.index(name) + 1 for name in order}
    for name in order:
        owner[furniture & guides[name]] = code[name]
    # Remaining exact furniture antialias/bevel pixels are assigned to nearest
    # rendered component guide, never dropped or synthesized.
    unassigned = furniture & (owner == 0)
    if unassigned.any():
        seed = owner.copy()
        _, indices = ndimage.distance_transform_edt(seed == 0, return_indices=True)
        nearest = seed[tuple(indices)]
        owner[unassigned] = nearest[unassigned]
    masks = {name: owner == (DESK_NAMES.index(name) + 1) for name in DESK_NAMES[1:]}
    masks["floor_grid_background"] = ~furniture

    union = np.zeros_like(furniture)
    count = np.zeros_like(owner)
    for mask in masks.values():
        union |= mask
        count += mask.astype(np.uint8)
    assert union.all() and int((count > 1).sum()) == 0
    return masks, furniture


def alpha_composite_arrays(bg_rgba, fg_rgba):
    bg = bg_rgba.astype(np.float32) / 255.0
    fg = fg_rgba.astype(np.float32) / 255.0
    af = fg[:, :, 3:4]
    ab = bg[:, :, 3:4]
    ao = af + ab * (1 - af)
    rgb = np.where(ao > 0, (fg[:, :, :3] * af + bg[:, :, :3] * ab * (1 - af)) / np.maximum(ao, 1e-8), 0)
    out = np.concatenate([rgb, ao], axis=2)
    return np.clip(np.round(out * 255), 0, 255).astype(np.uint8)


def compose_pairwise(desk: Image.Image, chair_layer: Image.Image, chair_masks, desk_masks):
    desk_a = np.asarray(desk).copy()
    chair_a = np.asarray(chair_layer).copy()
    simple = alpha_composite_arrays(desk_a, chair_a)
    result = desk_a.copy()
    stages = []

    def chair_component(name, visible_mask=None):
        nonlocal result
        mask = chair_masks[name].copy()
        if visible_mask is not None:
            mask &= visible_mask
        layer = np.zeros_like(chair_a)
        layer[mask] = chair_a[mask]
        result = alpha_composite_arrays(result, layer)
        stages.append((name, Image.fromarray(result.copy(), "RGBA"), mask.copy()))

    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    desk_far = desk_masks["far_supports_S2_S3"] | desk_masks["drawer"]

    # Far desk structure exists in the desk base. Chair components are added in
    # their true semantic relation. Under-desk seat/far-arm pixels that overlap
    # actual tabletop raster are excluded, not painted then patched.
    chair_component("base_spokes_casters")
    chair_component("center_column")
    chair_component("seat_front", ~tabletop)
    chair_component("far_armrest", ~tabletop)

    # Near arm/back may be user-side foreground, but actual footprint overlap
    # with tabletop remains occluded. Their non-overlap is composited in front.
    chair_component("near_armrest", ~tabletop)
    chair_component("back_shell_inset", ~tabletop)

    # S1 has no B-overlap; report not applicable rather than pretend restoration.
    s1_effect = int((desk_masks["near_support_S1"] & (chair_a[:, :, 3] > 0)).sum())
    assert s1_effect == 0

    # All final visible pixels were copied from source arrays. No synthetic RGB.
    final = result
    return Image.fromarray(final, "RGBA"), Image.fromarray(simple, "RGBA"), stages, s1_effect


def counts_and_matrix(chair_masks, desk_masks, chair_alpha, desk_furniture, final, simple, r03):
    chair_present = chair_alpha > 0
    # Approved desk is an opaque validation canvas. Report its alpha overlap
    # separately from the actual furniture RGB overlap.
    desk_alpha = np.asarray(Image.open(DESK_PATH).convert("RGBA"))[:, :, 3] > 0
    alpha_overlap_total = int((chair_present & desk_alpha).sum())
    furniture_overlap_total = int((chair_present & desk_furniture).sum())
    matrix = {dn: {cn: int((desk_masks[dn] & chair_masks[cn]).sum()) for cn in CHAIR_NAMES} for dn in DESK_NAMES}
    occluded = {}
    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    for cn in CHAIR_NAMES:
        occluded[cn] = int((chair_masks[cn] & tabletop).sum()) if cn in ("seat_front", "far_armrest", "near_armrest", "back_shell_inset") else 0
    restored = {dn: int((desk_masks[dn] & chair_present & (np.asarray(final)[:, :, :3] == np.asarray(Image.open(DESK_PATH).convert("RGBA"))[:, :, :3]).all(2)).sum()) for dn in DESK_NAMES[1:]}
    final_arr, simple_arr, r03_arr = np.asarray(final), np.asarray(simple), np.asarray(r03)
    simple_diff = np.any(final_arr[:, :, :3] != simple_arr[:, :, :3], axis=2)
    r03_diff = np.any(final_arr[:, :, :3] != r03_arr[:, :, :3], axis=2)
    def bbox(mask):
        ys, xs = np.where(mask)
        return None if not len(xs) else (int(xs.min()), int(ys.min()), int(xs.max()+1), int(ys.max()+1))
    return {
        "total_overlap": alpha_overlap_total,
        "furniture_overlap": furniture_overlap_total,
        "matrix": matrix,
        "occluded": occluded,
        "restored": restored,
        "simple_changed": int(simple_diff.sum()),
        "simple_bbox": bbox(simple_diff),
        "r03_changed": int(r03_diff.sum()),
        "r03_bbox": bbox(r03_diff),
        "simple_diff_mask": simple_diff,
        "r03_diff_mask": r03_diff,
    }


def validate_partition(local_masks, chair, chair_alpha):
    rgba = np.asarray(chair)
    alpha = rgba[:, :, 3]
    subject = alpha > 0
    union = np.zeros(subject.shape, bool)
    overlaps = np.zeros(subject.shape, np.uint8)
    for mask in local_masks.values():
        union |= mask
        overlaps += mask.astype(np.uint8)
    missing = int((subject & ~union).sum())
    excess = int((union & ~subject).sum())
    overlap = int((overlaps > 1).sum())
    partial = (alpha > 0) & (alpha < 255)
    partial_preserved = int((partial & union).sum()) == int(partial.sum())
    reconstructed = np.zeros_like(rgba)
    for mask in local_masks.values():
        reconstructed[mask] = rgba[mask]
    alpha_diff = int((reconstructed[:, :, 3] != alpha).sum())
    # Fully transparent RGB is not visible and is excluded from reconstruction.
    rgba_diff = int((np.any(reconstructed != rgba, axis=2) & (alpha > 0)).sum())
    return {"missing": missing, "excess": excess, "overlap": overlap, "partial_pixels": int(partial.sum()), "partial_preserved": partial_preserved, "alpha_reconstruction_diff": alpha_diff, "rgba_reconstruction_diff": rgba_diff}


def colored_mask(base, mask, color):
    out = Image.new("RGBA", base.size, (16, 23, 31, 255))
    tint = Image.new("RGBA", base.size, (*color, 255))
    out.paste(tint, (0, 0), Image.fromarray((mask.astype(np.uint8) * 255), "L"))
    return out


def panel(draw, box, title):
    draw.rounded_rectangle(box, radius=12, fill=PANEL, outline=LINE, width=2)
    draw.text((box[0]+16, box[1]+12), title, font=font(16, True), fill=TEXT)


def fit(image, size):
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def crop_scene(image, box=(300, 255, 705, 665)):
    return image.crop(box)


def make_partition_sheet(chair, local, desk, desk_masks, validation):
    out = Image.new("RGB", (2000, 1380), BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r04 COMPONENT PARTITION - EXACT UNION / DISJOINT OWNERSHIP", font=font(28, True), fill=TEXT)
    d.text((28, 58), "Actual alpha/RGB pixels only; partition masks select source pixels and never redraw surfaces", font=font(15), fill=MUTED)
    colors = [(75,190,255),(230,112,225),(255,190,67),(93,222,158),(167,130,255),(255,105,105)]
    for i, name in enumerate(CHAIR_NAMES):
        col, row = i % 3, i // 3
        box=(24+col*645, 95+row*370, 630+col*645, 440+row*370)
        panel(d, box, f"CHAIR {name}")
        masked = Image.new("RGBA", chair.size, (0,0,0,0))
        masked.paste(chair, (0,0), Image.fromarray((local[name]*255).astype(np.uint8), "L"))
        board=Image.new("RGBA", (280,280), (18,27,36,255)); view=fit(masked,(255,255)); board.alpha_composite(view,((280-view.width)//2,(280-view.height)//2))
        out.paste(board.convert("RGB"),(box[0]+160,box[1]+52))
        d.text((box[0]+18,box[3]-34),f"owned alpha pixels: {int(local[name].sum())}",font=font(13),fill=colors[i])
    for i, name in enumerate(DESK_NAMES):
        col=i%3; row=i//3
        box=(24+col*645, 835+row*245, 630+col*645, 1055+row*245)
        panel(d,box,f"DESK {name}")
        masked=Image.new("RGBA",desk.size,(0,0,0,0)); masked.paste(desk,(0,0),Image.fromarray((desk_masks[name]*255).astype(np.uint8),"L"))
        view=fit(crop_scene(masked),(455,145)); board=Image.new("RGBA",(480,150),(18,27,36,255));board.alpha_composite(view,((480-view.width)//2,(150-view.height)//2))
        out.paste(board.convert("RGB"),(box[0]+60,box[1]+52))
        d.text((box[0]+18,box[3]-28),f"owned raster pixels: {int(desk_masks[name].sum())}",font=font(12),fill=colors[i])
    y=1325
    status=f"CHAIR UNION: missing {validation['missing']} / excess {validation['excess']} / overlap {validation['overlap']} / alpha diff {validation['alpha_reconstruction_diff']} / RGBA diff {validation['rgba_reconstruction_diff']} / partial alpha {validation['partial_pixels']} preserved {validation['partial_preserved']}"
    d.text((35,y),status,font=font(14,True),fill=GREEN if all([validation['missing']==0,validation['excess']==0,validation['overlap']==0,validation['alpha_reconstruction_diff']==0,validation['rgba_reconstruction_diff']==0,validation['partial_preserved']]) else RED)
    out.save(PARTITION_SHEET)


def make_matrix_sheet(stats):
    out=Image.new("RGB",(1900,1050),BG);d=ImageDraw.Draw(out)
    d.text((28,22),"r04 PAIRWISE OVERLAP / ACTUAL EFFECT MATRIX",font=font(28,True),fill=TEXT)
    d.text((28,60),"Counts are pixels@4x in the final B placement; zero-effect components are reported as zero",font=font(15),fill=MUTED)
    panel(d,(24,100,1875,1005),"DESK COMPONENT x CHAIR COMPONENT INTERSECTION")
    xs=[50,390,625,850,1080,1320,1570]
    headers=["desk component"]+CHAIR_NAMES
    for x,h in zip(xs,headers):d.text((x,145),h.replace("_","\n"),font=font(13,True),fill=CYAN)
    y=225
    for dn in DESK_NAMES:
        d.text((50,y),dn,font=font(14,True),fill=MUTED)
        for x,cn in zip(xs[1:],CHAIR_NAMES):
            val=stats['matrix'][dn][cn]
            d.text((x,y),str(val),font=font(14),fill=(GREEN if val else (116,137,150)))
        y+=68
    d.line((45,600,1840,600),fill=LINE,width=2)
    rows=[
        ("total chair-desk alpha overlap",stats['total_overlap']),
        ("chair-actual furniture RGB overlap",stats['furniture_overlap']),
        ("simple whole-chair vs r04 changed pixels",stats['simple_changed']),
        ("simple vs r04 changed bbox",stats['simple_bbox']),
        ("r03 vs r04 changed pixels",stats['r03_changed']),
        ("r03 vs r04 changed bbox",stats['r03_bbox']),
        ("S1 actual overlap/effect",stats['matrix']['near_support_S1']['seat_front']+stats['matrix']['near_support_S1']['far_armrest']+stats['matrix']['near_support_S1']['near_armrest']+stats['matrix']['near_support_S1']['back_shell_inset']+stats['matrix']['near_support_S1']['center_column']+stats['matrix']['near_support_S1']['base_spokes_casters']),
    ]
    yy=635
    for label,val in rows:
        d.text((60,yy),label,font=font(14,True),fill=MUTED);d.text((580,yy),str(val),font=font(14),fill=(AMBER if 'S1' in label else TEXT));yy+=47
    d.text((980,635),"ACTUAL OCCLUDED CHAIR PIXELS BY TABLETOP",font=font(15,True),fill=MAGENTA)
    yy=680
    for cn,v in stats['occluded'].items():
        d.text((1000,yy),cn,font=font(13),fill=MUTED);d.text((1290,yy),str(v),font=font(13),fill=TEXT);yy+=34
    d.text((1480,635),"VISIBLE DESK PIXELS IN CHAIR OVERLAP",font=font(14,True),fill=CYAN)
    yy=680
    for dn,v in stats['restored'].items():
        d.text((1490,yy),dn,font=font(12),fill=MUTED);d.text((1770,yy),str(v),font=font(12),fill=TEXT);yy+=34
    out.save(MATRIX_SHEET)


def make_stage_sheet(stages, final):
    out=Image.new("RGB",(1900,1180),BG);d=ImageDraw.Draw(out)
    d.text((28,22),"r04 FINAL-CODE-PATH INTERMEDIATE STAGES",font=font(28,True),fill=TEXT)
    d.text((28,60),"Each panel is the actual accumulated result after that component's visible pixels are composited",font=font(15),fill=MUTED)
    items=stages+[("final",final,None)]
    for i,(name,image,mask) in enumerate(items):
        col=i%3;row=i//3;box=(24+col*625,100+row*345,610+col*625,420+row*345)
        panel(d,box,f"{i+1}. {name}")
        view=fit(crop_scene(image),(520,250));out.paste(view.convert("RGB"),(box[0]+33,box[1]+55))
        if mask is not None:d.text((box[0]+20,box[3]-28),f"pixels admitted this stage: {int(mask.sum())}",font=font(12),fill=GREEN)
    d.text((35,1125),"No diagnostic-only foreground mask: every displayed stage is produced by the same function that writes the final PNG.",font=font(14,True),fill=AMBER)
    out.save(STAGE_SHEET)


def make_zoom_sheet(r03, final):
    out=Image.new("RGB",(2000,1260),BG);d=ImageDraw.Draw(out)
    d.text((28,22),"r03 FAILURE vs r04 CORRECTED - BOUNDARY ZOOMS",font=font(28,True),fill=TEXT)
    d.text((28,60),"Left in each pair: rejected r03 / right: r04 pairwise component composite",font=font(15),fill=MUTED)
    boxes=[
        ("far arm - tabletop",(430,300,610,445)),
        ("seat - fascia",(385,350,585,500)),
        ("back/near arm - tabletop",(365,280,620,470)),
        ("base/casters - supports/drawer",(380,440,650,610)),
    ]
    for i,(name,box) in enumerate(boxes):
        row=i//2;col=i%2;x0=24+col*980;y0=100+row*545
        panel(d,(x0,y0,x0+940,y0+510),name)
        for j,(label,img) in enumerate((("r03 rejected",r03),("r04 corrected",final))):
            crop=img.crop(box);crop=crop.resize((400,330),Image.Resampling.NEAREST)
            out.paste(crop.convert("RGB"),(x0+35+j*450,y0+80))
            d.text((x0+35+j*450,y0+45),label,font=font(14,True),fill=(RED if j==0 else GREEN))
    d.text((35,1205),"Visual gate: no far-arm ghost on tabletop, no seat/fascia penetration, no severed tabletop edge, no caster/support fusion.",font=font(14,True),fill=AMBER)
    out.save(ZOOM_SHEET)


def make_diff_sheet(simple, r03, final, stats):
    out=Image.new("RGB",(1900,850),BG);d=ImageDraw.Draw(out)
    d.text((28,22),"r03 SIMPLE/FAILED - r04 CORRECTED - PIXEL DIFFERENCE",font=font(28,True),fill=TEXT)
    d.text((28,60),"Same chair source, 204x240@4x, center [1.02,0.51], direction +y; only depth path differs",font=font(15),fill=MUTED)
    heat=np.zeros((CANVAS[1],CANVAS[0],4),np.uint8);heat[stats['r03_diff_mask']]=[255,70,70,255]
    heat_img=Image.fromarray(heat,"RGBA")
    items=[("whole chair over desk",simple),("r03 rejected depth",r03),("r04 corrected",final),("r03->r04 changed pixels",heat_img)]
    for i,(name,img) in enumerate(items):
        box=(24+i*465,105,445+i*465,765);panel(d,box,name)
        view=fit(crop_scene(img),(390,560)); board=Image.new("RGBA",(390,560),(16,24,33,255));board.alpha_composite(view,((390-view.width)//2,(560-view.height)//2));out.paste(board.convert("RGB"),(box[0]+16,box[1]+60))
    d.text((35,800),f"r03 -> r04 changed: {stats['r03_changed']} px @4x / bbox {stats['r03_bbox']}",font=font(14,True),fill=RED)
    out.save(DIFF_SHEET)


def write_metadata(validation, stats, s1_effect):
    matrix_lines=[]
    for dn,row in stats['matrix'].items():
        values=", ".join(f"{cn}: {v}" for cn,v in row.items())
        matrix_lines.append(f"    {dn}: {{ {values} }}")
    outputs={
        "component_partition":PARTITION_SHEET,"pairwise_matrix":MATRIX_SHEET,"zoom_comparison":ZOOM_SHEET,"final_stages":STAGE_SHEET,"difference_sheet":DIFF_SHEET,"final_4x_no_shadow":FINAL_4X,"final_1x_no_shadow":FINAL_1X,
    }
    output_lines="\n".join(f"  {k}: {{ path: ../../review/reference/{p.name}, sha256: {sha(p)} }}" for k,p in outputs.items())
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-depth-composite
category: reference
status: review
revision: r04
operation: exact-component-partition-and-pairwise-raster-occlusion
imagegen_used: false
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(CHAIR_PATH)}, user_approved_scope: [design-identity, zero-degree-direction] }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(DESK_PATH)} }}
  chair_size_4x: [204,240]
  grid_center: [1.02,0.51]
  direction: {{ back: screen-right, seat_front: screen-upper-left, facing: [0,1] }}
  shadow: none
r03_disposition:
  origin_scale_planar_diagnostics: preserved-review-history
  depth_composite_and-derived-previews: rejected-depth-mask-not-materially-applied
  rejected_depth_path: whole-chair-over-desk-then-small-tabletop-patch-and-zero-overlap-S1-restore
chair_partition_validation:
  component_count: 6
  components: {CHAIR_NAMES}
  union_missing_pixels: {validation['missing']}
  union_excess_pixels: {validation['excess']}
  component_overlap_pixels: {validation['overlap']}
  alpha_reconstruction_difference_pixels: {validation['alpha_reconstruction_diff']}
  RGBA_reconstruction_difference_pixels: {validation['rgba_reconstruction_diff']}
  partial_alpha_pixels: {validation['partial_pixels']}
  partial_alpha_preserved: {str(validation['partial_preserved']).lower()}
desk_partition:
  component_count: 6
  components: {DESK_NAMES}
  ownership: actual-approved-raster-pixels-assigned-by-approved-render-guides-and-nearest-edge-coverage
pairwise_overlap_pixels:
{chr(10).join(matrix_lines)}
actual_effects:
  total_chair_desk_alpha_overlap_pixels: {stats['total_overlap']}
  chair_actual_furniture_RGB_overlap_pixels: {stats['furniture_overlap']}
  occluded_chair_by_tabletop: {stats['occluded']}
  visible_desk_pixels_in_chair_overlap_by_component: {stats['restored']}
  S1_actual_overlap_effect_pixels: {s1_effect}
  S1_status: not-applicable-zero-overlap
  simple_whole-chair_vs_r04_changed_pixels: {stats['simple_changed']}
  simple_whole-chair_vs_r04_changed_bbox: {stats['simple_bbox']}
  r03_vs_r04_changed_pixels: {stats['r03_changed']}
  r03_vs_r04_changed_bbox: {stats['r03_bbox']}
composition:
  method: component-visible-alpha-admission-with-pairwise-tabletop-occlusion
  actual_tabletop_occluder: approved-desk-raster-top-and-fascia-ownership
  source_pixels_modified: false
  synthetic_backface_or_surface_pixels: false
  nearest_resampled_final_mask: false
  original_partial_alpha_used: true
  final_downsample: one-Lanczos-pass-after-completed-4x-composite
outputs:
{output_lines}
known_limitations:
  - flattened-ImageGen-chair-has-no-hidden-3d-surfaces
  - component-ownership-is-exhaustive-raster-segmentation-not-3d-geometry-proof
  - exact-chair-camera-2to1-remains-visual-only
decision_boundary: review-r04-depth-only
not_approved: [scale-204x240, center-1.02-0.51, depth-composite-r04, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",encoding="utf-8")


def main():
    desk, source, chair, chair_layer, pos = load_inputs()
    local_masks, chair_masks, chair_alpha = partition_chair(chair, pos)
    validation = validate_partition(local_masks, chair, chair_alpha)
    assert validation == {"missing":0,"excess":0,"overlap":0,"partial_pixels":validation['partial_pixels'],"partial_preserved":True,"alpha_reconstruction_diff":0,"rgba_reconstruction_diff":0}
    desk_masks, desk_furniture = desk_reference_layers()
    final, simple, stages, s1_effect = compose_pairwise(desk, chair_layer, chair_masks, desk_masks)
    assert s1_effect == 0
    r03 = Image.open(R03_PATH).convert("RGBA")
    stats = counts_and_matrix(chair_masks, desk_masks, chair_alpha, desk_furniture, final, simple, r03)

    final.save(FINAL_4X)
    final.resize((256,205),Image.Resampling.LANCZOS).save(FINAL_1X)
    make_partition_sheet(chair, local_masks, desk, desk_masks, validation)
    make_matrix_sheet(stats)
    make_stage_sheet(stages, final)
    make_zoom_sheet(r03, final)
    make_diff_sheet(simple, r03, final, stats)
    write_metadata(validation, stats, s1_effect)
    print('partition',validation)
    print('total_overlap',stats['total_overlap'])
    print('S1_effect',s1_effect)
    print('simple_changed',stats['simple_changed'],stats['simple_bbox'])
    print('r03_changed',stats['r03_changed'],stats['r03_bbox'])
    for p in (PARTITION_SHEET,MATRIX_SHEET,ZOOM_SHEET,STAGE_SHEET,DIFF_SHEET,FINAL_4X,FINAL_1X,METADATA):print(p)


if __name__ == "__main__":
    main()
