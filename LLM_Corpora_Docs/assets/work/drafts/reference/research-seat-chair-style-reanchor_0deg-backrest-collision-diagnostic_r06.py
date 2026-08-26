from __future__ import annotations

import hashlib
import importlib.util
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R04_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-depth-composite_r04.py"
R05_METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-depth-composite_r05.metadata.yaml"

PARTITION = REVIEW / "research-seat-chair-style-reanchor_0deg-semantic-partition_r06.png"
BACKREST = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-mask-diagnostic_r06.png"
PLANAR = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-planar-height-collision_r06.png"
PREVIEW_4X = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-semantic-preview_r06.png"
PREVIEW_1X = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-semantic-preview_runtime-1x_r06.png"
PREVIEW_SHEET = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-semantic-preview-sheet_r06.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-backrest-collision-diagnostic_r06.metadata.yaml"

NAMES = [
    "backrest_outer_shell",
    "backrest_inset",
    "far_armrest",
    "near_armrest",
    "seat_front",
    "center_column",
    "base_spokes_casters",
]


def load_r04():
    spec = importlib.util.spec_from_file_location("depth_r04", R04_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


m = load_r04()


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def polygon_mask(size, points):
    im = Image.new("L", size, 0)
    ImageDraw.Draw(im).polygon(points, fill=255)
    return np.asarray(im) > 0


def bbox(mask: np.ndarray):
    ys, xs = np.where(mask)
    return None if not len(xs) else (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))


def largest_components(mask: np.ndarray, count=2, minimum=10):
    labels, n = ndimage.label(mask)
    pieces = []
    for i in range(1, n + 1):
        piece = labels == i
        if int(piece.sum()) >= minimum:
            pieces.append((int(piece.sum()), piece))
    pieces.sort(reverse=True, key=lambda pair: pair[0])
    return [piece for _, piece in pieces[:count]]


def semantic_partition(chair: Image.Image):
    """Partition immutable visible pixels by surface-following chair semantics.

    Unlike r04, no broad rectangle is allowed to overwrite the backrest. The
    back shell uses an explicit visible U-frame band and the inset uses the
    connected right-hand blue panel. Armrest seeds are restricted to their
    actual neutral-colored visible surface regions.
    """
    rgba = np.asarray(chair)
    rgb = rgba[:, :, :3].astype(np.int16)
    alpha = rgba[:, :, 3]
    subject = alpha > 0
    h, w = subject.shape
    yy, xx = np.mgrid[0:h, 0:w]
    mean = rgb.mean(axis=2)
    spread = rgb.max(axis=2) - rgb.min(axis=2)
    neutral_surface = subject & (mean > 112) & (spread < 48)

    blue = subject & ((rgb[:, :, 2] - rgb[:, :, 0]) > 11) & (rgb[:, :, 2] > 65)
    blue_parts = largest_components(blue, 2, 10)
    assert len(blue_parts) == 2
    blue_parts.sort(key=lambda mask: np.argwhere(mask)[:, 1].mean())
    _seat_blue, back_blue = blue_parts

    # The inset polygon follows the visible blue panel boundary. Dilation owns
    # its dark antialiased rim but cannot escape this visible face.
    inset_face = polygon_mask(
        (w, h),
        [(132, 54), (183, 31), (194, 34), (197, 48), (187, 108),
         (128, 139), (120, 138), (118, 127), (124, 78)],
    )
    backrest_inset = ndimage.binary_dilation(back_blue, iterations=2) & subject & inset_face

    # Actual far arm: the small top-left neutral pad plus its short support.
    # This polygon stops at the visible seam and never spans the full back top.
    far_region = polygon_mask(
        (w, h),
        [(87, 13), (108, 4), (146, 25), (135, 34), (124, 45),
         (121, 55), (108, 54), (103, 47), (92, 39), (87, 28)],
    )
    far_armrest = neutral_surface & far_region
    far_armrest = ndimage.binary_dilation(far_armrest, iterations=1) & subject & far_region

    # Near arm: visible white L-shaped user-side arm only. The blue seat behind
    # it is excluded by the neutral-surface seed rather than a rectangular grab.
    near_region = polygon_mask(
        (w, h),
        [(0, 70), (17, 63), (69, 90), (69, 107), (57, 117),
         (28, 139), (11, 137), (0, 127)],
    )
    near_armrest = neutral_surface & near_region
    near_armrest = ndimage.binary_dilation(near_armrest, iterations=1) & subject & near_region

    # Visible backrest outer shell is a U-shaped band, not a filled bounding box.
    # Four bands follow the actual top, left, right, and lower frame surfaces.
    top_band = polygon_mask(
        (w, h),
        [(103, 31), (177, 0), (194, 4), (203, 14), (202, 29),
         (133, 58), (121, 55), (113, 48), (101, 42)],
    )
    left_band = polygon_mask(
        (w, h),
        [(101, 34), (132, 48), (127, 139), (119, 158), (109, 171),
         (96, 170), (88, 158), (89, 82), (93, 58)],
    )
    right_band = polygon_mask(
        (w, h),
        [(184, 24), (201, 15), (204, 24), (203, 96), (198, 111),
         (186, 121), (181, 110), (188, 95), (194, 41)],
    )
    lower_band = polygon_mask(
        (w, h),
        [(121, 132), (188, 99), (191, 113), (183, 123), (126, 153),
         (117, 165), (106, 172), (94, 164), (92, 153), (107, 154)],
    )
    shell_band = top_band | left_band | right_band | lower_band
    # Start from actual neutral/white surface pixels and expand only across
    # their immediate antialiased edge.  This prevents blue seat pixels inside
    # the broad left-band geometry from being mislabeled as white back shell.
    shell_seed = neutral_surface & shell_band
    shell_visible = ndimage.binary_dilation(shell_seed, iterations=2) & subject & shell_band & ~blue
    backrest_outer_shell = shell_visible & ~backrest_inset & ~far_armrest

    # Dark lower mechanics use bounded component regions. Everything not owned
    # above remains the seat/front assembly, giving an exact disjoint union.
    base_spokes_casters = subject & (yy >= 166)
    center_column = subject & (xx >= 92) & (xx <= 125) & (yy >= 148) & (yy < 177) & (mean < 140)
    base_spokes_casters &= ~center_column

    ownership = np.zeros((h, w), np.uint8)
    ownership[subject] = NAMES.index("seat_front") + 1
    for name, mask in (
        ("base_spokes_casters", base_spokes_casters),
        ("center_column", center_column),
        ("near_armrest", near_armrest),
        ("far_armrest", far_armrest),
        ("backrest_outer_shell", backrest_outer_shell),
        ("backrest_inset", backrest_inset),
    ):
        ownership[mask] = NAMES.index(name) + 1
    ownership[~subject] = 0
    masks = {name: ownership == (i + 1) for i, name in enumerate(NAMES)}
    backrest_full = masks["backrest_outer_shell"] | masks["backrest_inset"]
    return masks, backrest_full, alpha


def canvas_masks(local_masks, pos):
    out = {}
    for name, local in local_masks.items():
        mask = np.zeros((m.CANVAS[1], m.CANVAS[0]), bool)
        m.paste_mask(mask, local, pos)
        out[name] = mask
    return out


def validate_partition(chair, masks, alpha):
    subject = alpha > 0
    count = sum(mask.astype(np.uint8) for mask in masks.values())
    union = count > 0
    missing = int((subject & ~union).sum())
    excess = int((union & ~subject).sum())
    overlap = int((count > 1).sum())

    source = np.asarray(chair)
    rebuilt = np.zeros_like(source)
    for mask in masks.values():
        rebuilt[mask] = source[mask]
    # RGB values in fully transparent source pixels are non-visible payload and
    # are intentionally excluded; visible RGBA must reconstruct exactly.
    rgba_diff = int((np.any(rebuilt != source, axis=2) & subject).sum())
    partial = (alpha > 0) & (alpha < 255)
    partial_preserved = bool(np.array_equal(rebuilt[:, :, 3][partial], alpha[partial]))
    return {
        "missing": missing, "excess": excess, "overlap": overlap,
        "rgba_diff": rgba_diff, "partial_pixels": int(partial.sum()),
        "partial_preserved": partial_preserved,
    }


def old_new_reclassification(old_local, new_local, new_back):
    old_back = old_local["back_shell_inset"]
    gained = new_back & ~old_back
    from_far = new_back & old_local["far_armrest"]
    from_seat = new_back & old_local["seat_front"]
    lost = old_back & ~new_back
    return {
        "gained": gained, "from_far": from_far, "from_seat": from_seat, "lost": lost,
        "gained_count": int(gained.sum()), "gained_bbox": bbox(gained),
        "from_far_count": int(from_far.sum()), "from_far_bbox": bbox(from_far),
        "from_seat_count": int(from_seat.sum()), "from_seat_bbox": bbox(from_seat),
        "lost_count": int(lost.sum()), "lost_bbox": bbox(lost),
    }


def alpha_component_image(chair, mask):
    out = Image.new("RGBA", chair.size, (0, 0, 0, 0))
    out.paste(chair, (0, 0), Image.fromarray((mask * 255).astype(np.uint8), "L"))
    return out


def checker(size):
    out = Image.new("RGBA", size, (19, 27, 36, 255))
    d = ImageDraw.Draw(out)
    step = 12
    for y in range(0, size[1], step):
        for x in range(0, size[0], step):
            if (x // step + y // step) % 2:
                d.rectangle((x, y, x + step - 1, y + step - 1), fill=(28, 39, 50, 255))
    return out


def fit(image, size):
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw, box, title):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=m.font(15, True), fill=m.TEXT)


def colored_partition(chair, masks, colors, scale=3):
    rgba = np.asarray(chair)
    canvas = np.zeros_like(rgba)
    for name, mask in masks.items():
        canvas[:, :, :3][mask] = colors[name]
        canvas[:, :, 3][mask] = rgba[:, :, 3][mask]
    image = Image.fromarray(canvas, "RGBA")
    bg = checker(image.size)
    bg.alpha_composite(image)
    return bg.resize((image.width * scale, image.height * scale), Image.Resampling.NEAREST)


def make_partition_sheet(chair, old_local, new_local, new_back, validation, recl):
    colors = {
        "backrest_outer_shell": (63, 205, 255), "backrest_inset": (44, 126, 238),
        "far_armrest": (232, 101, 220), "near_armrest": (255, 183, 60),
        "seat_front": (92, 220, 154), "center_column": (164, 126, 255),
        "base_spokes_casters": (255, 95, 96),
    }
    old_colors = {
        "seat_front": colors["seat_front"], "far_armrest": colors["far_armrest"],
        "near_armrest": colors["near_armrest"], "back_shell_inset": (63, 205, 255),
        "center_column": colors["center_column"], "base_spokes_casters": colors["base_spokes_casters"],
    }
    out = Image.new("RGB", (2100, 1320), m.BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r06 CHAIR SEMANTIC MASK RE-PARTITION — EXACT SOURCE PIXEL OWNERSHIP", font=m.font(28, True), fill=m.TEXT)
    d.text((28, 58), "No ImageGen · fixed 204x240@4x diagnostic size · no source pixel redrawn", font=m.font(15), fill=m.MUTED)
    boxes = [(24, 96, 680, 905), (720, 96, 1376, 905), (1416, 96, 2072, 905)]
    items = [
        ("1. IMMUTABLE CHAIR SOURCE", checker(chair.size)),
        ("2. OLD r05/r04 OWNERSHIP", colored_partition(chair, old_local, old_colors, 3)),
        ("3. NEW r06 OWNERSHIP", colored_partition(chair, new_local, colors, 3)),
    ]
    items[0][1].alpha_composite(chair)
    items[0] = (items[0][0], items[0][1].resize((chair.width * 3, chair.height * 3), Image.Resampling.NEAREST))
    for box, (title, image) in zip(boxes, items):
        panel(d, box, title)
        view = fit(image, (610, 720))
        out.paste(view.convert("RGB"), (box[0] + (656 - view.width) // 2, box[1] + 60))

    panel(d, (24, 935, 2072, 1278), "AUTOMATIC VALIDATION / OLD→NEW RECLASSIFICATION")
    lines = [
        ("union missing / excess / overlap", f"{validation['missing']} / {validation['excess']} / {validation['overlap']}", m.GREEN),
        ("RGBA reconstruction diff", f"{validation['rgba_diff']} pixels", m.GREEN),
        ("partial-alpha coverage", f"{validation['partial_pixels']} pixels · preserved={validation['partial_preserved']}", m.GREEN),
        ("old non-back → new backrest_full", f"{recl['gained_count']} px · bbox {recl['gained_bbox']}", m.CYAN),
        ("old far_armrest → new backrest_full", f"{recl['from_far_count']} px · bbox {recl['from_far_bbox']}", m.AMBER),
        ("old seat_front → new backrest_full", f"{recl['from_seat_count']} px · bbox {recl['from_seat_bbox']}", m.AMBER),
        ("old back → new non-back", f"{recl['lost_count']} px · bbox {recl['lost_bbox']}", m.MUTED),
    ]
    y = 980
    for label, value, color in lines:
        d.text((50, y), label, font=m.font(14, True), fill=m.MUTED)
        d.text((620, y), value, font=m.font(14), fill=color)
        y += 39
    out.save(PARTITION)


def make_backrest_sheet(chair, old_local, new_local, new_back, recl, tabletop_local_overlap):
    out = Image.new("RGB", (2100, 1370), m.BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r06 BACKREST SURFACE / CONTINUITY DIAGNOSTIC", font=m.font(28, True), fill=m.TEXT)
    d.text((28, 58), "Outer shell and inset are separate disjoint owners; their union is the complete visible backrest proxy", font=m.font(15), fill=m.MUTED)
    heat = np.zeros((chair.height, chair.width, 4), np.uint8)
    heat[recl["gained"]] = [255, 72, 72, 255]
    heat[recl["lost"]] = [255, 194, 67, 255]
    overlap_img = np.zeros_like(heat)
    overlap_img[new_back] = [62, 203, 255, 170]
    overlap_img[tabletop_local_overlap] = [255, 70, 210, 255]
    items = [
        ("backrest_outer_shell", alpha_component_image(chair, new_local["backrest_outer_shell"])),
        ("backrest_inset", alpha_component_image(chair, new_local["backrest_inset"])),
        ("backrest_full union", alpha_component_image(chair, new_back)),
        ("old→new heatmap: red gained / amber lost", Image.fromarray(heat, "RGBA")),
        ("backrest_full ∩ tabletop: magenta", Image.fromarray(overlap_img, "RGBA")),
    ]
    for i, (title, image) in enumerate(items):
        col, row = i % 3, i // 3
        box = (24 + col * 690, 96 + row * 550, 674 + col * 690, 615 + row * 550)
        panel(d, box, title)
        bg = checker(chair.size); bg.alpha_composite(image)
        view = bg.resize((chair.width * 2, chair.height * 2), Image.Resampling.NEAREST)
        out.paste(view.convert("RGB"), (box[0] + 115, box[1] + 45))

    # Sixth panel: direct 4x and 1x continuity inspection.
    box = (1404, 646, 2054, 1165)
    panel(d, box, "4x / 1x BACKREST EDGE READABILITY")
    isolated = alpha_component_image(chair, new_back)
    bg4 = checker(chair.size); bg4.alpha_composite(isolated)
    view4 = bg4.resize((408, 480), Image.Resampling.NEAREST)
    out.paste(view4.convert("RGB"), (box[0] + 25, box[1] + 35))
    one = isolated.resize((51, 60), Image.Resampling.LANCZOS)
    bg1 = checker((51, 60)); bg1.alpha_composite(one)
    out.paste(bg1.resize((153, 180), Image.Resampling.NEAREST).convert("RGB"), (box[0] + 465, box[1] + 160))
    d.text((30, 1240), "Visual gate: top frame, both side rails, lower connector and blue inset must read as one continuous tall backrest.", font=m.font(15, True), fill=m.AMBER)
    d.text((30, 1280), "White far-arm pixels remain magenta in the partition and are not absorbed into the cyan back shell.", font=m.font(15), fill=m.MUTED)
    out.save(BACKREST)


def grid_project(q, origin=(270, 430), half_w=170, half_h=85):
    x, y = q
    return (origin[0] + (x - y) * half_w, origin[1] - (x + y) * half_h)


def rect_poly(bounds):
    xmin, ymin, xmax, ymax = bounds
    return [(xmin, ymin), (xmax, ymin), (xmax, ymax), (xmin, ymax)]


def overlap_rect(a, b):
    xmin, ymin = max(a[0], b[0]), max(a[1], b[1])
    xmax, ymax = min(a[2], b[2]), min(a[3], b[3])
    if xmax <= xmin or ymax <= ymin:
        return None, 0.0
    return (xmin, ymin, xmax, ymax), (xmax - xmin) * (ymax - ymin)


def planar_height_metrics():
    # Conservative proxies from visible silhouette proportions. The flattened
    # ImageGen source has no recoverable hidden depth, so these are deliberately
    # not elevated to exact geometry.
    seat = (0.74, 0.33, 1.30, 0.69)
    back = (0.74, 0.25, 1.30, 0.34)
    main = (0.10, 0.45, 1.25, 0.88)
    ret = (1.25, 0.16, 1.90, 0.88)
    back_main, area_main = overlap_rect(back, main)
    back_return, area_return = overlap_rect(back, ret)
    total = area_main + area_return
    penetration = 0.0 if back_return is None else back_return[2] - back_return[0]
    scale = 204 / 584
    heights = {
        "desk_underside": 0.67,
        "desk_top": 0.74,
        "seat": (556 - 300) * scale / 232,
        "armrest": (556 - 217) * scale / 232,
        "backrest_top": (556 - 0) * scale / 232,
    }
    return {
        "seat": seat, "back": back, "main": main, "return": ret,
        "back_main_overlap": back_main, "back_return_overlap": back_return,
        "back_overlap_area": total, "back_penetration": penetration,
        "seat_center_insertion": 0.51 - 0.45,
        "seat_proxy_insertion": seat[3] - 0.45,
        "status": "unresolved-conservative-proxy-indicates-return-wing-collision-risk",
        "heights": heights,
    }


def make_planar_sheet(metrics):
    out = Image.new("RGB", (1900, 1180), m.BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r06 FIXED-CENTER PLANAR / HEIGHT COLLISION DIAGNOSTIC", font=m.font(28, True), fill=m.TEXT)
    d.text((28, 58), "Center [1.02,0.51], 204x240@4x and +y facing are diagnostic invariants — no movement applied", font=m.font(15), fill=m.MUTED)
    panel(d, (24, 95, 1030, 1125), "A. CONSERVATIVE PLANAR PROXY ON APPROVED [2,1]")
    # Grid and tabletop L.
    grid = [(0, 0), (2, 0), (2, 1), (0, 1)]
    d.polygon([grid_project(q) for q in grid], fill=(31, 61, 76), outline=m.CYAN)
    d.line([grid_project((1, 0)), grid_project((1, 1))], fill=(79, 137, 165), width=2)
    table = [(0.10,0.45),(1.25,0.45),(1.25,0.16),(1.90,0.16),(1.90,0.88),(0.10,0.88)]
    d.polygon([grid_project(q) for q in table], fill=(215, 223, 228), outline=(255,255,255))
    # Approach boundary.
    d.line([grid_project((0.10,0.45)), grid_project((1.25,0.45))], fill=m.MAGENTA, width=7)
    d.text((70, 580), "magenta: main-desk user/access edge y=0.45", font=m.font(14, True), fill=m.MAGENTA)
    # Proxies.
    d.polygon([grid_project(q) for q in rect_poly(metrics["seat"])], fill=(68, 196, 139), outline=m.GREEN)
    d.polygon([grid_project(q) for q in rect_poly(metrics["back"])], fill=(64, 175, 245), outline=m.CYAN)
    if metrics["back_return_overlap"]:
        d.polygon([grid_project(q) for q in rect_poly(metrics["back_return_overlap"])], fill=(255, 91, 93), outline=(255,255,255))
    c = grid_project((1.02, 0.51)); d.ellipse((c[0]-7,c[1]-7,c[0]+7,c[1]+7),fill=m.AMBER)
    d.text((c[0]+10,c[1]-10),"fixed base center [1.02,0.51]",font=m.font(13,True),fill=m.AMBER)
    d.text((70, 620), "green: seat footprint proxy (allowed below tabletop)", font=m.font(14), fill=m.GREEN)
    d.text((70, 655), "cyan: backrest footprint proxy / red: return-wing risk overlap", font=m.font(14), fill=m.CYAN)
    d.text((70, 715), "Proxy assumptions (grid):", font=m.font(15, True), fill=m.TEXT)
    notes = [
        f"seat x[{metrics['seat'][0]:.2f},{metrics['seat'][2]:.2f}] y[{metrics['seat'][1]:.2f},{metrics['seat'][3]:.2f}]",
        f"back x[{metrics['back'][0]:.2f},{metrics['back'][2]:.2f}] y[{metrics['back'][1]:.2f},{metrics['back'][3]:.2f}]",
        f"seat center insertion beyond y=0.45: {metrics['seat_center_insertion']:.3f}",
        f"seat proxy max insertion: {metrics['seat_proxy_insertion']:.3f}",
        f"back/return overlap area: {metrics['back_overlap_area']:.4f} grid²",
        f"conservative x penetration: {metrics['back_penetration']:.3f} grid",
        "exact hidden footprint unavailable from flattened ImageGen alpha",
    ]
    y=755
    for note in notes:
        d.text((85,y),note,font=m.font(14),fill=m.TEXT);y+=39
    d.text((70,1055),"RESULT: UNRESOLVED — conservative proxy indicates return-wing collision risk",font=m.font(16,True),fill=m.RED)

    panel(d, (1060, 95, 1875, 1125), "B. PROJECTION-GUIDED HEIGHT ESTIMATES")
    h = metrics["heights"]
    z0, z1 = 1040, 220
    def zy(z): return z0 - z * (z0-z1) / 0.90
    d.line((1260,z0,1260,z1),fill=m.LINE,width=4)
    entries=[
        ("seat estimate",h["seat"],m.GREEN),
        ("armrest estimate",h["armrest"],m.AMBER),
        ("desk underside",h["desk_underside"],m.MUTED),
        ("desk top",h["desk_top"],m.TEXT),
        ("backrest top estimate",h["backrest_top"],m.CYAN),
    ]
    for label,z,color in entries:
        y=zy(z);d.line((1210,y,1600,y),fill=color,width=5);d.text((1620,y-11),f"{label}: z≈{z:.3f}",font=m.font(14,True),fill=color)
    d.text((1100, 730), "Estimate basis:", font=m.font(15, True), fill=m.TEXT)
    height_notes=[
        "source base pivot local y=556",
        "seat center local y=300",
        "armrest representative local y=217",
        "backrest top visible local y≈0",
        "projection z scale=232px@4x",
        "screen y also contains planar depth",
        "therefore these values are not 3D proof",
    ]
    y=770
    for note in height_notes:
        d.text((1120,y),note,font=m.font(14),fill=m.MUTED);y+=38
    d.text((1100,1055),"HEIGHT READ: backrest visibly exceeds desk top, but exact z remains unresolved",font=m.font(15,True),fill=m.AMBER)
    out.save(PLANAR)


def rgba_layer(source, mask):
    layer = np.zeros_like(source)
    layer[mask] = source[mask]
    return layer


def diagnostic_composite(desk, chair_layer, masks, desk_masks):
    desk_a = np.asarray(desk).copy()
    chair_a = np.asarray(chair_layer).copy()
    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    result = desk_a.copy()
    for name in ("base_spokes_casters", "center_column"):
        result = m.alpha_composite_arrays(result, rgba_layer(chair_a, masks[name]))
    for name in ("seat_front", "far_armrest", "near_armrest"):
        result = m.alpha_composite_arrays(result, rgba_layer(chair_a, masks[name] & ~tabletop))
    back_full = masks["backrest_outer_shell"] | masks["backrest_inset"]
    result = m.alpha_composite_arrays(result, rgba_layer(chair_a, back_full))
    overlap = back_full & tabletop
    # Compare against the mathematically expected alpha composite of the desk
    # and immutable chair pixel; AA edge pixels are blended, not byte-identical
    # to the uncomposited chair RGBA.
    expected = m.alpha_composite_arrays(desk_a, rgba_layer(chair_a, back_full))
    exact = np.all(result[overlap] == expected[overlap], axis=1)
    hidden = int((~exact).sum()) if len(exact) else 0
    assert hidden == 0
    return Image.fromarray(result,"RGBA"), tabletop, overlap, hidden


def make_preview_sheet(preview, overlap, metrics):
    out=Image.new("RGB",(1850,930),m.BG);d=ImageDraw.Draw(out)
    d.text((28,20),"r06 DIAGNOSTIC-ONLY BACKREST SEMANTIC COMPOSITE",font=m.font(28,True),fill=m.TEXT)
    d.text((28,58),"Fixed rejected B placement; this is not a final depth, scale, center or canonical asset",font=m.font(15),fill=m.MUTED)
    items=[("4x diagnostic preview",preview),("1x runtime readability",preview.resize((256,205),Image.Resampling.LANCZOS))]
    for i,(title,image) in enumerate(items):
        box=(24+i*900,95,875+i*900,825);panel(d,box,title)
        crop=image.crop((300,255,705,665)) if image.size==m.CANVAS else image.crop((75,63,176,167))
        view=fit(crop,(790,625));out.paste(view.convert("RGB"),(box[0]+(851-view.width)//2,box[1]+62))
    d.text((40,860),f"backrest_full ∩ tabletop: {int(overlap.sum())} px@4x · final foreground omissions: 0 · proxy collision status: {metrics['status']}",font=m.font(14,True),fill=m.AMBER)
    out.save(PREVIEW_SHEET)


def write_metadata(validation,recl,overlap,hidden,metrics,outputs):
    output_lines="\n".join(f"  {k}: {{ path: ../../review/reference/{p.name}, sha256: {sha(p)} }}" for k,p in outputs.items())
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-backrest-collision-diagnostic
category: reference
status: review
revision: r06
operation: semantic-backrest-repartition-and-fixed-center-collision-diagnostic
imagegen_used: false
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(m.CHAIR_PATH)}, user_approved_scope: [design-identity, zero-degree-direction] }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(m.DESK_PATH)} }}
  chair_size_4x: [204, 240]
  grid_center: [1.02, 0.51]
  direction: {{ back: screen-right, seat_front: screen-upper-left, facing: [0, 1] }}
  shadow: none
history:
  r04: rejected-backrest-height-occlusion-error
  r05: rejected-incomplete-backrest-semantic-mask-and-physical-footprint-unverified
semantic_partition:
  components: {NAMES}
  backrest_full: [backrest_outer_shell, backrest_inset]
  union_missing_pixels: {validation['missing']}
  union_excess_pixels: {validation['excess']}
  component_overlap_pixels: {validation['overlap']}
  RGBA_reconstruction_difference_pixels: {validation['rgba_diff']}
  partial_alpha_pixels: {validation['partial_pixels']}
  partial_alpha_preserved: {str(validation['partial_preserved']).lower()}
  old_nonback_to_new_backrest_full: {{ pixels: {recl['gained_count']}, bbox: {recl['gained_bbox']} }}
  old_far_armrest_to_new_backrest_full: {{ pixels: {recl['from_far_count']}, bbox: {recl['from_far_bbox']} }}
  old_seat_front_to_new_backrest_full: {{ pixels: {recl['from_seat_count']}, bbox: {recl['from_seat_bbox']} }}
  old_back_to_new_nonback: {{ pixels: {recl['lost_count']}, bbox: {recl['lost_bbox']} }}
diagnostic_composite:
  role: semantic-mask-continuity-preview-only
  backrest_full_tabletop_screen_overlap_pixels: {int(overlap.sum())}
  overlap_pixels_not_admitted_to_foreground: {hidden}
  seat_and_arm_tabletop_occlusion_preserved: true
  final_or_approved: false
planar_collision:
  exact_hidden_3d_available: false
  method: conservative-axis-aligned-grid-proxy
  seat_proxy: {{ bounds: {metrics['seat']}, role: allowed-under-tabletop }}
  backrest_proxy: {{ bounds: {metrics['back']}, role: must-not-enter-tabletop-footprint }}
  tabletop_main_proxy: {metrics['main']}
  tabletop_return_proxy: {metrics['return']}
  seat_center_insertion_grid_y: {metrics['seat_center_insertion']:.4f}
  seat_proxy_insertion_grid_y: {metrics['seat_proxy_insertion']:.4f}
  backrest_tabletop_overlap_area_grid_squared: {metrics['back_overlap_area']:.4f}
  conservative_penetration_grid_x: {metrics['back_penetration']:.4f}
  result: {metrics['status']}
height_estimates:
  method: projection-guided-from-visible-landmarks-not-3d-proof
  desk_underside_z: {metrics['heights']['desk_underside']:.4f}
  desk_top_z: {metrics['heights']['desk_top']:.4f}
  seat_z: {metrics['heights']['seat']:.4f}
  armrest_z: {metrics['heights']['armrest']:.4f}
  backrest_top_z: {metrics['heights']['backrest_top']:.4f}
outputs:
{output_lines}
decision_boundary: user-must-approve-r06-mask-and-collision-diagnostic-before-position-candidates
not_approved: [scale-204x240, center-1.02-0.51, depth, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",encoding="utf-8")


def main():
    desk,_source,chair,chair_layer,pos=m.load_inputs()
    old_local,_old_canvas,_alpha=m.partition_chair(chair,pos)
    new_local,new_back,alpha=semantic_partition(chair)
    validation=validate_partition(chair,new_local,alpha)
    assert validation=={"missing":0,"excess":0,"overlap":0,"rgba_diff":0,"partial_pixels":validation['partial_pixels'],"partial_preserved":True}
    recl=old_new_reclassification(old_local,new_local,new_back)
    new_canvas=canvas_masks(new_local,pos)
    desk_masks,_furniture=m.desk_reference_layers()
    preview,tabletop,overlap,hidden=diagnostic_composite(desk,chair_layer,new_canvas,desk_masks)
    metrics=planar_height_metrics()

    # Localize the tabletop overlap for the isolated mask sheet.
    local_overlap=np.zeros_like(new_back)
    x,y=pos
    local_overlap[:,:]=overlap[y:y+chair.height,x:x+chair.width]

    preview.save(PREVIEW_4X)
    preview.resize((256,205),Image.Resampling.LANCZOS).save(PREVIEW_1X)
    make_partition_sheet(chair,old_local,new_local,new_back,validation,recl)
    make_backrest_sheet(chair,old_local,new_local,new_back,recl,local_overlap)
    make_planar_sheet(metrics)
    make_preview_sheet(preview,overlap,metrics)
    outputs={"semantic_partition":PARTITION,"backrest_mask_diagnostic":BACKREST,"planar_height_collision":PLANAR,"diagnostic_preview_4x":PREVIEW_4X,"diagnostic_preview_1x":PREVIEW_1X,"diagnostic_preview_sheet":PREVIEW_SHEET}
    write_metadata(validation,recl,overlap,hidden,metrics,outputs)
    print("validation",validation)
    print("reclassification",{k:v for k,v in recl.items() if not isinstance(v,np.ndarray)})
    print("backrest overlap",int(overlap.sum()),"hidden",hidden)
    print("collision",metrics['status'],metrics['back_overlap_area'],metrics['back_penetration'])
    for p in (*outputs.values(),METADATA):print(p,sha(p))


if __name__=="__main__":
    main()
