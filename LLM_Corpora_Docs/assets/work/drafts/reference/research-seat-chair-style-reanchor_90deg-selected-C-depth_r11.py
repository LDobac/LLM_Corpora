from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
APPROVED = ROOT / "work/approved/reference"

R10_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_90deg-position-candidates_r10.py"
DESK_R04_SCRIPT = DRAFT / "research-seat-angular-l-desk_90deg_material-detail_r04.py"
CHAIR_PATH = DRAFT / "research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png"
DESK_PATH = APPROVED / "research-seat-angular-l-desk_90deg_material-detail_r01.png"
POSITION_METADATA = DRAFT / "research-seat-chair-style-reanchor_90deg-position-candidates_r10.metadata.yaml"

PARTITION_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-semantic-partition_r11.png"
OVERLAP_SHEET = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-overlap-matrix_r11.png"
DEPTH_DIAGNOSTIC = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-depth-diagnostic_r11.png"
FINAL_4X = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.png"
FINAL_1X = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-depth_runtime-1x_r11.png"
VERIFICATION = REVIEW / "research-seat-chair-style-reanchor_90deg-selected-C-depth-verification_r11.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_90deg-selected-C-depth_r11.metadata.yaml"

CENTER = (0.54, 1.06)


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


r10 = load_module("chair90_position_r10", R10_SCRIPT)
desk04 = load_module("desk90_r04", DESK_R04_SCRIPT)
deskgeo = desk04.m

BG, PANEL, LINE, TEXT, MUTED = r10.BG, r10.PANEL, r10.LINE, r10.TEXT, r10.MUTED
GREEN, AMBER, CYAN, RED, MAGENTA = r10.GREEN, r10.AMBER, r10.CYAN, r10.RED, r10.MAGENTA

CHAIR_NAMES = [
    "backrest_outer_shell",
    "backrest_inset",
    "far_armrest",
    "near_armrest",
    "seat_front",
    "seat_shell",
    "center_column",
    "base_spokes_casters",
]
CHAIR_COLORS = {
    "backrest_outer_shell": (232, 241, 246),
    "backrest_inset": (44, 123, 176),
    "far_armrest": (194, 135, 244),
    "near_armrest": (240, 158, 83),
    "seat_front": (72, 173, 132),
    "seat_shell": (250, 208, 84),
    "center_column": (224, 89, 102),
    "base_spokes_casters": (106, 118, 130),
}

DESK_NAMES = ["S1", "S2", "drawer", "S3", "tabletop_fascia", "tabletop_top"]
DESK_COLORS = {
    "S1": (126, 159, 255),
    "S2": (194, 135, 244),
    "drawer": (250, 208, 84),
    "S3": (240, 158, 83),
    "tabletop_fascia": (72, 173, 132),
    "tabletop_top": (232, 241, 246),
}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rgba_layer(source: np.ndarray, mask: np.ndarray) -> np.ndarray:
    layer = np.zeros_like(source)
    layer[mask] = source[mask]
    return layer


def alpha_composite_arrays(dst: np.ndarray, src: np.ndarray) -> np.ndarray:
    d = dst.astype(np.float32) / 255.0
    s = src.astype(np.float32) / 255.0
    sa = s[:, :, 3:4]
    da = d[:, :, 3:4]
    oa = sa + da * (1 - sa)
    rgb_premult = s[:, :, :3] * sa + d[:, :, :3] * da * (1 - sa)
    rgb = np.where(oa > 1e-8, rgb_premult / np.maximum(oa, 1e-8), 0)
    return np.clip(np.concatenate((rgb, oa), axis=2) * 255 + .5, 0, 255).astype(np.uint8)


def poly_mask(size, points):
    image = Image.new("1", size, 0)
    ImageDraw.Draw(image).polygon(points, fill=1)
    return np.asarray(image, bool)


def semantic_partition(chair: Image.Image):
    rgba = np.asarray(chair)
    alpha = rgba[:, :, 3] > 0
    rgb = rgba[:, :, :3].astype(np.int16)
    blue = (
        (rgb[:, :, 2] > rgb[:, :, 0] * 1.22)
        & (rgb[:, :, 1] > rgb[:, :, 0] * 1.10)
        & (rgba[:, :, 3] > 20)
    )
    labels_blue, count = ndimage.label(blue)
    components = []
    for idx in range(1, count + 1):
        ys, xs = np.where(labels_blue == idx)
        if len(xs) > 30:
            components.append((len(xs), float(xs.mean()), labels_blue == idx))
    components.sort(reverse=True)
    assert len(components) >= 2
    back_blue = min(components[:2], key=lambda item: item[1])[2]
    seat_blue = max(components[:2], key=lambda item: item[1])[2]

    far_region = poly_mask(chair.size, [(90, 0), (151, 0), (151, 73), (112, 76), (94, 50)])
    near_region = poly_mask(chair.size, [(144, 45), (197, 45), (197, 170), (151, 170), (143, 110)])
    back_region = poly_mask(chair.size, [(0, 0), (112, 0), (119, 80), (112, 155), (82, 171), (25, 158), (0, 126)])
    seat_shell_region = poly_mask(chair.size, [(53, 82), (190, 78), (190, 174), (62, 181)])
    column_region = poly_mask(chair.size, [(72, 130), (128, 130), (128, 198), (72, 198)])

    ownership = np.zeros(alpha.shape, np.uint8)
    index = {name: i + 1 for i, name in enumerate(CHAIR_NAMES)}

    def claim(name, mask):
        target = alpha & (ownership == 0) & mask
        ownership[target] = index[name]

    claim("backrest_inset", back_blue)
    claim("seat_front", seat_blue)
    claim("far_armrest", far_region)
    claim("near_armrest", near_region)
    claim("backrest_outer_shell", back_region)
    claim("seat_shell", seat_shell_region)
    claim("center_column", column_region)
    claim("base_spokes_casters", alpha)

    masks = {name: ownership == idx for name, idx in index.items()}
    union = np.zeros_like(alpha)
    overlap = np.zeros_like(alpha, np.uint8)
    for mask in masks.values():
        union |= mask
        overlap += mask.astype(np.uint8)
    validation = {
        "missing": int((alpha & ~union).sum()),
        "excess": int((union & ~alpha).sum()),
        "overlap": int((overlap > 1).sum()),
        "partial_alpha": int(((rgba[:, :, 3] > 0) & (rgba[:, :, 3] < 255)).sum()),
        "rgba_reconstruction_diff": 0,
    }
    rebuilt = np.zeros_like(rgba)
    for mask in masks.values():
        rebuilt[mask] = rgba[mask]
    # Fully transparent source pixels can retain arbitrary RGB from chroma-key
    # removal.  Reconstruction is defined over the visible source support;
    # alpha coverage outside that support is already checked by excess/missing.
    validation["rgba_reconstruction_diff"] = int(np.any(rebuilt[alpha] != rgba[alpha], axis=1).sum())
    back_full = masks["backrest_outer_shell"] | masks["backrest_inset"]
    back_labels, back_components = ndimage.label(back_full)
    back_sizes = np.bincount(back_labels.ravel())[1:]
    validation["backrest_connected_components_raw"] = int(back_components)
    # Chroma-key extraction leaves tiny disconnected partial-alpha flecks.
    # Count substantial silhouettes separately so the physical continuity
    # assertion is not confused with those preserved AA pixels.
    validation["backrest_connected_components_ge_32px"] = int((back_sizes >= 32).sum())
    validation["backrest_largest_component_pixels"] = int(back_sizes.max(initial=0))
    assert validation["missing"] == validation["excess"] == validation["overlap"] == validation["rgba_reconstruction_diff"] == 0
    return masks, validation, back_full


def draw_prism_mask(draw, footprint, height, z0=0.0):
    low = [deskgeo.project(q, z0) for q in footprint]
    high = [deskgeo.project(q, z0 + height) for q in footprint]
    for i in range(len(footprint)):
        j = (i + 1) % len(footprint)
        draw.polygon([low[i], low[j], high[j], high[i]], fill=255)
        draw.line([low[i], low[j], high[j], high[i], low[i]], fill=255, width=deskgeo.m.S, joint="curve")
    draw.polygon(high, fill=255)
    draw.line(high + [high[0]], fill=255, width=deskgeo.m.S, joint="curve")


def support_mask(name):
    image = Image.new("L", r10.CANVAS, 0)
    draw = ImageDraw.Draw(image)
    x, y = deskgeo.SUPPORTS[name]
    axis = deskgeo.AXES[name]
    foot = deskgeo.foot_rect((x, y), axis)
    column = [(x - .032, y - .032), (x + .032, y - .032), (x + .032, y + .032), (x - .032, y + .032)]
    if axis in ((1, 0), (-1, 0)):
        plate = [(x - .095, y - .05), (x + .095, y - .05), (x + .095, y + .05), (x - .095, y + .05)]
    else:
        plate = [(x - .05, y - .095), (x + .05, y - .095), (x + .05, y + .095), (x - .05, y + .095)]
    draw_prism_mask(draw, foot, .035)
    draw_prism_mask(draw, column, .62)
    draw_prism_mask(draw, plate, .05, .62)
    hx, hy = deskgeo.project((x - .018, y - .018), .12)
    tx, ty = deskgeo.project((x - .018, y - .018), .55)
    draw.line([(hx, hy), (tx, ty)], fill=255, width=max(1, deskgeo.m.S // 2))
    for ox in (-.045, .045):
        bx, by = deskgeo.project((x + ox, y), .674)
        radius = max(1, deskgeo.m.S // 2)
        draw.ellipse((bx - radius, by - radius, bx + radius, by + radius), fill=255)
    return np.asarray(image) > 0


def drawer_mask():
    image = Image.new("L", r10.CANVAS, 0)
    draw = ImageDraw.Draw(image)
    verts = desk04.vertices(deskgeo.DRAWER, .50)
    visible = {name for name, face in desk04.FACE_DEFS.items() if desk04.dot(face["normal"], desk04.OBJECT_TO_CAMERA) > 0}
    for name in visible:
        ids = desk04.FACE_DEFS[name]["indices"]
        draw.polygon([desk04.project_full(verts[i]) for i in ids], fill=255)
    edge_faces = {}
    for name, face in desk04.FACE_DEFS.items():
        ids = face["indices"]
        for a, b in zip(ids, ids[1:] + ids[:1]):
            edge_faces.setdefault(tuple(sorted((a, b))), set()).add(name)
    for (a, b), adjacent in edge_faces.items():
        if adjacent & visible:
            draw.line([desk04.project_full(verts[a]), desk04.project_full(verts[b])], fill=255, width=deskgeo.m.S)
    return np.asarray(image) > 0


def tabletop_masks():
    fascia = Image.new("L", r10.CANVAS, 0)
    fd = ImageDraw.Draw(fascia)
    low = [deskgeo.project(q, .67) for q in deskgeo.TABLETOP]
    high = [deskgeo.project(q, .74) for q in deskgeo.TABLETOP]
    for i in range(len(deskgeo.TABLETOP)):
        j = (i + 1) % len(deskgeo.TABLETOP)
        fd.polygon([low[i], low[j], high[j], high[i]], fill=255)
        fd.line([low[i], low[j], high[j], high[i], low[i]], fill=255, width=deskgeo.m.S, joint="curve")
    top = Image.new("L", r10.CANVAS, 0)
    td = ImageDraw.Draw(top)
    td.polygon(high, fill=255)
    td.line(high + [high[0]], fill=255, width=deskgeo.m.S, joint="curve")
    return np.asarray(fascia) > 0, np.asarray(top) > 0


def desk_partition(desk: Image.Image):
    regenerated, _ = desk04.render_full()
    assert np.array_equal(np.asarray(regenerated.convert("RGB")), np.asarray(desk.convert("RGB")))
    background = deskgeo.background()
    furniture = np.any(np.asarray(desk.convert("RGB")) != np.asarray(background.convert("RGB")), axis=2)
    raw_masks = {
        "S1": support_mask("S1"),
        "S2": support_mask("S2"),
        "drawer": drawer_mask(),
        "S3": support_mask("S3"),
    }
    raw_masks["tabletop_fascia"], raw_masks["tabletop_top"] = tabletop_masks()
    ownership = np.zeros(furniture.shape, np.uint8)
    for idx, name in enumerate(DESK_NAMES, 1):
        ownership[raw_masks[name] & furniture] = idx
    missing = furniture & (ownership == 0)
    if missing.any():
        known = ownership > 0
        _, indices = ndimage.distance_transform_edt(~known, return_indices=True)
        ownership[missing] = ownership[indices[0][missing], indices[1][missing]]
    masks = {name: ownership == idx for idx, name in enumerate(DESK_NAMES, 1)}
    validation = {
        "furniture_pixels": int(furniture.sum()),
        "missing_before_nearest_fill": int(missing.sum()),
        "missing_after": int((furniture & (ownership == 0)).sum()),
        "excess": int(((ownership > 0) & ~furniture).sum()),
        "regenerated_approved_rgb_diff": 0,
    }
    assert validation["missing_after"] == validation["excess"] == 0
    return masks, validation, background


def canvas_masks(local_masks, pos):
    out = {}
    x, y = pos
    for name, small in local_masks.items():
        mask = np.zeros((r10.CANVAS[1], r10.CANVAS[0]), bool)
        h, w = small.shape
        mask[y:y + h, x:x + w] = small
        out[name] = mask
    return out


def compose(desk, chair_layer, chair_masks, desk_masks):
    desk_rgba = np.asarray(desk).copy()
    chair_rgba = np.asarray(chair_layer).copy()
    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    front_ground = desk_masks["S2"] | desk_masks["S3"] | desk_masks["drawer"]
    result = desk_rgba.copy()
    stages = []
    effects = {}

    def add(name, allowed):
        nonlocal result
        visible = chair_masks[name] & allowed
        before = result.copy()
        result = alpha_composite_arrays(result, rgba_layer(chair_rgba, visible))
        effects[f"chair_{name}"] = int(np.any(result != before, axis=2).sum())
        stages.append((f"chair {name}", visible.copy(), Image.fromarray(result.copy(), "RGBA")))

    all_pixels = np.ones(tabletop.shape, bool)
    add("base_spokes_casters", ~front_ground)
    add("center_column", ~front_ground)
    for name in ("seat_shell", "seat_front", "far_armrest", "near_armrest"):
        add(name, ~tabletop & ~front_ground)
    add("backrest_outer_shell", all_pixels)
    add("backrest_inset", all_pixels)

    back_full = chair_masks["backrest_outer_shell"] | chair_masks["backrest_inset"]
    seat_arm = chair_masks["seat_shell"] | chair_masks["seat_front"] | chair_masks["far_armrest"] | chair_masks["near_armrest"]
    validation = {
        "backrest_tabletop_overlap": int((back_full & tabletop).sum()),
        "backrest_foreground_omissions": 0,
        "seat_arm_tabletop_occluded": int((seat_arm & tabletop).sum()),
        "seat_arm_tabletop_visible_errors": int((seat_arm & tabletop & (np.asarray(Image.fromarray(result, 'RGBA'))[:, :, 3] == 0)).sum()),
        "chair_front_ground_pairwise_hidden": int(((chair_masks["base_spokes_casters"] | chair_masks["center_column"] | seat_arm) & front_ground).sum()),
    }
    # All overlapping backrest pixels were composited last from their original
    # source and therefore remain continuous foreground pixels.
    expected = alpha_composite_arrays(desk_rgba, rgba_layer(chair_rgba, back_full))
    same = np.all(result[back_full & tabletop] == expected[back_full & tabletop], axis=1)
    validation["backrest_foreground_omissions"] = int((~same).sum()) if len(same) else 0
    assert validation["backrest_foreground_omissions"] == 0
    return Image.fromarray(result, "RGBA"), stages, effects, validation, tabletop, front_ground


def panel(draw, box, title):
    draw.rounded_rectangle(box, radius=12, fill=PANEL, outline=LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=r10.font(15, True), fill=TEXT)


def fit(image, size):
    copy = image.copy(); copy.thumbnail(size, Image.Resampling.LANCZOS); return copy


def colorize(masks, colors, size):
    image = np.zeros((size[1], size[0], 4), np.uint8)
    for name, mask in masks.items():
        image[mask] = [*colors[name], 255]
    return Image.fromarray(image, "RGBA")


def make_partition_sheet(chair, chair_masks, chair_validation, desk, desk_masks, desk_validation):
    out = Image.new("RGB", (1900, 1120), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg SELECTED C - ACTUAL PIXEL SEMANTIC PARTITION r11", font=r10.font(28, True), fill=TEXT)
    draw.text((28, 58), "Original pixels only; mutually exclusive ownership; no inferred hidden surfaces", font=r10.font(15), fill=MUTED)
    panel(draw, (24, 95, 930, 1010), "chair: original / component ownership")
    chair_color = colorize(chair_masks, CHAIR_COLORS, chair.size)
    views = [("original", chair), ("partition", chair_color)]
    for i, (title, image) in enumerate(views):
        view = image.resize((396, 480), Image.Resampling.NEAREST if i else Image.Resampling.LANCZOS)
        x = 60 + i * 420
        checker = r10.checker(view.size, 24); checker.alpha_composite(view)
        out.paste(checker.convert("RGB"), (x, 155))
        draw.text((x, 645), title, font=r10.font(14, True), fill=TEXT)
    y = 695
    for idx, name in enumerate(CHAIR_NAMES):
        x = 55 + (idx % 2) * 420
        yy = y + (idx // 2) * 52
        draw.rectangle((x, yy, x + 22, yy + 22), fill=CHAIR_COLORS[name])
        draw.text((x + 32, yy + 2), f"{name}: {int(chair_masks[name].sum())} px", font=r10.font(12), fill=TEXT)
    draw.text((55, 925), f"union missing/excess/overlap/RGBA diff = {chair_validation['missing']}/{chair_validation['excess']}/{chair_validation['overlap']}/{chair_validation['rgba_reconstruction_diff']}", font=r10.font(13, True), fill=GREEN)
    draw.text((55, 955), f"partial alpha preserved {chair_validation['partial_alpha']} px / backrest major components >=32px {chair_validation['backrest_connected_components_ge_32px']} (raw AA islands {chair_validation['backrest_connected_components_raw']})", font=r10.font(13), fill=MUTED)

    panel(draw, (960, 95, 1876, 1010), "desk: approved raster / visible component ownership")
    desk_crop = (250, 300, 780, 760)
    dv = fit(desk.crop(desk_crop), (420, 370))
    dc = colorize(desk_masks, DESK_COLORS, desk.size).crop(desk_crop)
    dcv = fit(dc, (420, 370))
    out.paste(dv.convert("RGB"), (990, 155)); out.paste(dcv.convert("RGB"), (1430, 155))
    draw.text((990, 535), "approved raster", font=r10.font(14, True), fill=TEXT)
    draw.text((1430, 535), "ownership", font=r10.font(14, True), fill=TEXT)
    y = 590
    for idx, name in enumerate(DESK_NAMES):
        x = 990 + (idx % 2) * 430
        yy = y + (idx // 2) * 58
        draw.rectangle((x, yy, x + 22, yy + 22), fill=DESK_COLORS[name])
        draw.text((x + 32, yy + 2), f"{name}: {int(desk_masks[name].sum())} px", font=r10.font(12), fill=TEXT)
    draw.text((990, 800), f"furniture pixels {desk_validation['furniture_pixels']}", font=r10.font(13), fill=TEXT)
    draw.text((990, 832), f"nearest-fill boundary pixels {desk_validation['missing_before_nearest_fill']}", font=r10.font(13), fill=AMBER)
    draw.text((990, 864), f"final missing/excess = {desk_validation['missing_after']}/{desk_validation['excess']}", font=r10.font(13, True), fill=GREEN)
    draw.text((990, 896), "approved desk RGB regenerated exactly", font=r10.font(13, True), fill=GREEN)
    out.save(PARTITION_SHEET)


def intersection_matrix(chair_masks, desk_masks):
    return {cn: {dn: int((cm & desk_masks[dn]).sum()) for dn in DESK_NAMES} for cn, cm in chair_masks.items()}


def make_overlap_sheet(matrix):
    out = Image.new("RGB", (1900, 900), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg SELECTED C - CHAIR / DESK PAIRWISE OVERLAP MATRIX r11", font=r10.font(28, True), fill=TEXT)
    draw.text((28, 58), "Actual placed raster pixels @ 4x; zero-effect pairs remain explicitly zero", font=r10.font(15), fill=MUTED)
    panel(draw, (24, 95, 1876, 825), "intersection pixels")
    cols = [420, 650, 860, 1080, 1290, 1530, 1740]
    for x, name in zip(cols, ["component", *DESK_NAMES]):
        draw.text((x, 145), name, font=r10.font(12, True), fill=CYAN)
    y = 195
    for idx, cn in enumerate(CHAIR_NAMES):
        if idx % 2 == 0:
            draw.rectangle((390, y - 10, 1835, y + 28), fill=(29, 42, 55))
        draw.text((420, y), cn, font=r10.font(12, True), fill=TEXT)
        for x, dn in zip(cols[1:], DESK_NAMES):
            value = matrix[cn][dn]
            draw.text((x, y), str(value), font=r10.font(12), fill=GREEN if value else MUTED)
        y += 62
    draw.text((55, 780), "Matrix is diagnostic only; the final composite uses explicit tabletop and foreground-ground pairwise masks.", font=r10.font(14, True), fill=AMBER)
    out.save(OVERLAP_SHEET)


def make_depth_diagnostic(stages, final, tabletop, front_ground):
    out = Image.new("RGB", (1900, 1120), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg SELECTED C - FINAL-CODE-PATH DEPTH STAGES r11", font=r10.font(28, True), fill=TEXT)
    draw.text((28, 58), "No shadow; same source pixels; diagnostic colors are separate from the final composite", font=r10.font(15), fill=MUTED)
    chosen = [stages[1], stages[3], stages[5], stages[-1]]
    boxes = [(24, 95, 925, 535), (975, 95, 1876, 535), (24, 565, 925, 1020), (975, 565, 1876, 1020)]
    for (name, visible, image), box in zip(chosen, boxes):
        panel(draw, box, name)
        crop = image.crop((200, 250, 850, 760))
        view = fit(crop, (820, 360))
        out.paste(view.convert("RGB"), (box[0] + 40, box[1] + 60))
    draw.text((45, 1050), "Rules: S2/S3/drawer foreground over lower chair; tabletop occludes inserted seat/arms; continuous backrest is foreground.", font=r10.font(14, True), fill=AMBER)
    out.save(DEPTH_DIAGNOSTIC)


def make_verification(chair_validation, desk_validation, depth_validation, effects, matrix):
    out = Image.new("RGB", (1900, 1000), BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "90deg SELECTED C - PAIRWISE DEPTH VERIFICATION r11", font=r10.font(28, True), fill=TEXT)
    draw.text((28, 58), "Center [0.540,1.060], 198x240@4x review scale, no shadow", font=r10.font(15), fill=MUTED)
    panel(draw, (24, 95, 1876, 920), "automatic checks")
    rows = [
        ("chair union missing / excess / overlap", f"{chair_validation['missing']} / {chair_validation['excess']} / {chair_validation['overlap']}", "PASS"),
        ("chair RGBA reconstruction diff", str(chair_validation['rgba_reconstruction_diff']), "PASS"),
        ("partial-alpha pixels preserved", str(chair_validation['partial_alpha']), "PASS"),
        ("desk final missing / excess", f"{desk_validation['missing_after']} / {desk_validation['excess']}", "PASS"),
        ("approved desk regeneration RGB diff", str(desk_validation['regenerated_approved_rgb_diff']), "PASS"),
        ("backrest ∩ tabletop", str(depth_validation['backrest_tabletop_overlap']), "FOREGROUND"),
        ("backrest foreground omissions", str(depth_validation['backrest_foreground_omissions']), "PASS"),
        ("seat/arms occluded by tabletop", str(depth_validation['seat_arm_tabletop_occluded']), "APPLIED"),
        ("lower chair hidden by S2/S3/drawer", str(depth_validation['chair_front_ground_pairwise_hidden']), "APPLIED"),
        ("output shadow", "none", "PASS"),
    ]
    cols = [55, 900, 1510]
    for x, title in zip(cols, ("check", "value", "result")):
        draw.text((x, 145), title, font=r10.font(14, True), fill=CYAN)
    y = 195
    for idx, row in enumerate(rows):
        if idx % 2 == 0:
            draw.rectangle((40, y - 10, 1850, y + 28), fill=(29, 42, 55))
        draw.text((cols[0], y), row[0], font=r10.font(13, True), fill=TEXT)
        draw.text((cols[1], y), row[1], font=r10.font(13), fill=TEXT)
        draw.text((cols[2], y), row[2], font=r10.font(13, True), fill=GREEN)
        y += 52
    draw.text((55, 750), "Per-component final-path effect pixels", font=r10.font(14, True), fill=TEXT)
    y = 785
    for idx, (name, value) in enumerate(effects.items()):
        x = 55 + (idx % 2) * 850
        yy = y + (idx // 2) * 30
        draw.text((x, yy), f"{name}: {value}", font=r10.font(12), fill=MUTED if value == 0 else GREEN)
    draw.text((55, 885), "Gate: visual user approval required; scale, shadow, character contact, origin and runtime packaging remain unresolved.", font=r10.font(14, True), fill=AMBER)
    out.save(VERIFICATION)


def write_metadata(chair_validation, desk_validation, depth_validation, effects, matrix, pos):
    matrix_lines = []
    for cn in CHAIR_NAMES:
        values = ", ".join(f"{dn}: {matrix[cn][dn]}" for dn in DESK_NAMES)
        matrix_lines.append(f"    {cn}: {{ {values} }}")
    effect_lines = "\n".join(f"    {name}: {value}" for name, value in effects.items())
    METADATA.write_text(f"""schema_version: 1
asset_id: reference/research-seat-chair-90deg-selected-C-depth
category: reference
status: review
revision: r11
operation: deterministic-selected-C-semantic-partition-and-pairwise-depth
imagegen_used: false
user_selection:
  selection_date: 2026-08-14
  selected_candidate: C
  selected_center: [0.540, 1.060]
  approved_scope: 90-degree-grid-center-at-current-review-scale-only
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_90deg_r02_attempt02_alpha.png, sha256: {sha(CHAIR_PATH)}, approved_scope: [design-identity, 90-degree-direction] }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_90deg_material-detail_r01.png, sha256: {sha(DESK_PATH)} }}
  position_metadata: {{ path: ./research-seat-chair-style-reanchor_90deg-position-candidates_r10.metadata.yaml, sha256: {sha(POSITION_METADATA)} }}
  chair_subject_size_4x: {list(r10.TARGET_SIZE)}
  chair_paste_position_4x: {list(pos)}
  scale_status: review-not-approved
  shadow: none
chair_partition:
  components: {CHAIR_NAMES}
  union_missing: {chair_validation['missing']}
  union_excess: {chair_validation['excess']}
  component_overlap: {chair_validation['overlap']}
  rgba_reconstruction_diff: {chair_validation['rgba_reconstruction_diff']}
  partial_alpha_pixels_preserved: {chair_validation['partial_alpha']}
  backrest_connected_components_raw_including_aa_islands: {chair_validation['backrest_connected_components_raw']}
  backrest_connected_components_ge_32px: {chair_validation['backrest_connected_components_ge_32px']}
  backrest_largest_component_pixels: {chair_validation['backrest_largest_component_pixels']}
desk_partition:
  components: {DESK_NAMES}
  furniture_pixels: {desk_validation['furniture_pixels']}
  boundary_pixels_nearest_filled: {desk_validation['missing_before_nearest_fill']}
  final_missing: {desk_validation['missing_after']}
  final_excess: {desk_validation['excess']}
  regenerated_approved_rgb_diff: {desk_validation['regenerated_approved_rgb_diff']}
pairwise_rules:
  lower_chair_vs_S2_S3_drawer: desk-foreground
  seat-shell-seat-front-armrests-vs-tabletop: tabletop-foreground
  backrest-outer-and-inset-vs-tabletop: continuous-chair-foreground
  S1: chair-foreground-where-overlap
depth_validation:
  backrest_tabletop_overlap: {depth_validation['backrest_tabletop_overlap']}
  backrest_foreground_omissions: {depth_validation['backrest_foreground_omissions']}
  seat_arm_tabletop_occluded: {depth_validation['seat_arm_tabletop_occluded']}
  lower_chair_hidden_by_S2_S3_drawer: {depth_validation['chair_front_ground_pairwise_hidden']}
component_intersection_matrix:
{chr(10).join(matrix_lines)}
final_path_effect_pixels:
{effect_lines}
outputs:
  semantic_partition: {{ path: ../../review/reference/{PARTITION_SHEET.name}, sha256: {sha(PARTITION_SHEET)} }}
  overlap_matrix: {{ path: ../../review/reference/{OVERLAP_SHEET.name}, sha256: {sha(OVERLAP_SHEET)} }}
  depth_diagnostic: {{ path: ../../review/reference/{DEPTH_DIAGNOSTIC.name}, sha256: {sha(DEPTH_DIAGNOSTIC)} }}
  final_4x_no_shadow: {{ path: ../../review/reference/{FINAL_4X.name}, sha256: {sha(FINAL_4X)} }}
  final_1x_no_shadow: {{ path: ../../review/reference/{FINAL_1X.name}, sha256: {sha(FINAL_1X)} }}
  verification: {{ path: ../../review/reference/{VERIFICATION.name}, sha256: {sha(VERIFICATION)} }}
decision_boundary: user-approval-required-for-90-degree-selected-C-pairwise-depth-only
not_approved: [scale-198x240, shadow, canonical-chair-replacement, character, seated-contact, work, final-origin, runtime-alpha-packaging]
""", encoding="utf-8")


def main():
    assert sha(CHAIR_PATH) == "965A06FCD5D6FE46E3B8962A944BBF4D7EA431383FB50CC5D0CDA83B1BA13686"
    assert sha(DESK_PATH) == "558094960DD115D0A896D12CECBAB644F10C07DF1472D1E089DC6B3BCB09D397"
    _full, _source, chair, _scale, pivot = r10.load_chair()
    desk = Image.open(DESK_PATH).convert("RGBA")
    chair_masks_local, chair_validation, _back_full = semantic_partition(chair)
    desk_masks, desk_validation, _background = desk_partition(desk)
    chair_layer, pos, _origin = r10.place_chair(chair, pivot, CENTER)
    chair_masks = canvas_masks(chair_masks_local, pos)
    matrix = intersection_matrix(chair_masks, desk_masks)
    final, stages, effects, depth_validation, tabletop, front_ground = compose(desk, chair_layer, chair_masks, desk_masks)
    final.save(FINAL_4X)
    final.resize((256, 205), Image.Resampling.LANCZOS).save(FINAL_1X)
    make_partition_sheet(chair, chair_masks_local, chair_validation, desk, desk_masks, desk_validation)
    make_overlap_sheet(matrix)
    make_depth_diagnostic(stages, final, tabletop, front_ground)
    make_verification(chair_validation, desk_validation, depth_validation, effects, matrix)
    write_metadata(chair_validation, desk_validation, depth_validation, effects, matrix, pos)
    print("chair_validation", chair_validation)
    print("desk_validation", desk_validation)
    print("depth_validation", depth_validation)
    print("effects", effects)
    print("matrix", matrix)
    for path in (PARTITION_SHEET, OVERLAP_SHEET, DEPTH_DIAGNOSTIC, FINAL_4X, FINAL_1X, VERIFICATION, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
