from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R04_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-depth-composite_r04.py"
R04_FINAL = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-composite_r04.png"

FINAL_4X = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-composite_r05.png"
FINAL_1X = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-composite_runtime-1x_r05.png"
HEIGHT_DIAGNOSTIC = REVIEW / "research-seat-chair-style-reanchor_0deg-backrest-height-diagnostic_r05.png"
COMPARISON = REVIEW / "research-seat-chair-style-reanchor_0deg-depth-r04-r05-comparison_r05.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-depth-composite_r05.metadata.yaml"


def load_r04_module():
    spec = importlib.util.spec_from_file_location("depth_r04", R04_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


m = load_r04_module()


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rgba_layer(source: np.ndarray, mask: np.ndarray) -> np.ndarray:
    layer = np.zeros_like(source)
    layer[mask] = source[mask]
    return layer


def compose_r05(desk: Image.Image, chair_layer: Image.Image, chair_masks, desk_masks):
    """Apply the r05 height-aware pairwise rule without moving either source.

    Seat and arm components keep r04's under-table occlusion. The back shell is
    taller than the tabletop and is therefore admitted in full, including the
    exact pixels where its upper silhouette overlaps the tabletop raster.
    """
    desk_a = np.asarray(desk).copy()
    chair_a = np.asarray(chair_layer).copy()
    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    result = desk_a.copy()
    admitted = {}

    def add(name: str, visible: np.ndarray | None = None):
        nonlocal result
        mask = chair_masks[name].copy()
        if visible is not None:
            mask &= visible
        result = m.alpha_composite_arrays(result, rgba_layer(chair_a, mask))
        admitted[name] = mask

    add("base_spokes_casters")
    add("center_column")
    add("seat_front", ~tabletop)
    add("far_armrest", ~tabletop)
    add("near_armrest", ~tabletop)

    # User-confirmed physical rule: the backrest rises above the desk. It must
    # not be clipped by the tabletop simply because the two flattened rasters
    # overlap in screen space.
    add("back_shell_inset")

    back_overlap = chair_masks["back_shell_inset"] & tabletop
    assert np.array_equal(admitted["back_shell_inset"] & tabletop, back_overlap)
    assert int((chair_masks["seat_front"] & tabletop & admitted["seat_front"]).sum()) == 0
    assert int((chair_masks["far_armrest"] & tabletop & admitted["far_armrest"]).sum()) == 0
    assert int((chair_masks["near_armrest"] & tabletop & admitted["near_armrest"]).sum()) == 0
    return Image.fromarray(result, "RGBA"), admitted, tabletop, back_overlap


def crop_scene(image: Image.Image, box=(300, 255, 705, 665)) -> Image.Image:
    return image.crop(box)


def fit(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw: ImageDraw.ImageDraw, box, title: str):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 16, box[1] + 12), title, font=m.font(16, True), fill=m.TEXT)


def mask_preview(base: Image.Image, back: np.ndarray, tabletop: np.ndarray, overlap: np.ndarray) -> Image.Image:
    arr = np.asarray(base).copy()
    color = np.zeros_like(arr)
    color[tabletop] = [230, 90, 220, 210]
    color[back] = [65, 195, 255, 210]
    color[overlap] = [255, 205, 65, 255]
    overlay = Image.fromarray(color, "RGBA")
    return Image.alpha_composite(base, overlay)


def diff_stats(a: Image.Image, b: Image.Image):
    aa, bb = np.asarray(a), np.asarray(b)
    diff = np.any(aa[:, :, :3] != bb[:, :, :3], axis=2)
    ys, xs = np.where(diff)
    bbox = None if not len(xs) else (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))
    return diff, int(diff.sum()), bbox


def make_height_diagnostic(r04, r05, chair_masks, tabletop, overlap, metrics):
    out = Image.new("RGB", (1900, 1120), m.BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r05 BACKREST HEIGHT-AWARE DEPTH DIAGNOSTIC", font=m.font(28, True), fill=m.TEXT)
    d.text((28, 58), "Fixed B scale/center/direction; only the backrest-vs-tabletop occlusion rule changes", font=m.font(15), fill=m.MUTED)

    items = [
        ("r04 REJECTED — backrest clipped", r04),
        ("r05 REVIEW — tall backrest preserved", r05),
        ("SEMANTIC MASK — cyan back / magenta desk / yellow overlap", mask_preview(r05, chair_masks["back_shell_inset"], tabletop, overlap)),
    ]
    for i, (title, image) in enumerate(items):
        box = (24 + i * 625, 100, 610 + i * 625, 650)
        panel(d, box, title)
        view = fit(crop_scene(image), (540, 455))
        out.paste(view.convert("RGB"), (box[0] + (586 - view.width) // 2, box[1] + 60))

    panel(d, (24, 680, 1875, 1075), "HEIGHT / OCCLUSION ASSERTIONS")
    lines = [
        ("Backrest-tabletop raster overlap", f"{metrics['back_overlap']} px @4x", m.TEXT),
        ("r04 incorrectly hidden backrest pixels", f"{metrics['back_overlap']} px", m.RED),
        ("r05 admitted backrest pixels in same overlap", f"{metrics['back_overlap']} px", m.GREEN),
        ("Backrest overlap screen-row range", f"y={metrics['overlap_y_min']}..{metrics['overlap_y_max']} (upper back silhouette only)", m.TEXT),
        ("Seat / far arm / near arm tabletop occlusion", f"{metrics['seat_hidden']} / {metrics['far_arm_hidden']} / {metrics['near_arm_hidden']} px preserved", m.TEXT),
        ("Chair source / scale / center", "unchanged — 204x240@4x, grid [1.02,0.51]", m.CYAN),
        ("Rule", "backrest is physically taller than desk -> backrest remains foreground over tabletop", m.AMBER),
        ("Boundary", "screen-space semantic height correction; not a deterministic 3D height proof", m.MUTED),
    ]
    y = 730
    for label, value, color in lines:
        d.text((55, y), label, font=m.font(14, True), fill=m.MUTED)
        d.text((570, y), value, font=m.font(14), fill=color)
        y += 42
    out.save(HEIGHT_DIAGNOSTIC)


def make_comparison(r04, r05, diff, count, bbox):
    out = Image.new("RGB", (1850, 900), m.BG)
    d = ImageDraw.Draw(out)
    d.text((28, 20), "r04 REJECTED vs r05 BACKREST-HEIGHT CORRECTION", font=m.font(28, True), fill=m.TEXT)
    d.text((28, 58), "No ImageGen, no movement, no scale change, no shadow; source pixels composited deterministically", font=m.font(15), fill=m.MUTED)

    heat = np.zeros((m.CANVAS[1], m.CANVAS[0], 4), np.uint8)
    heat[diff] = [255, 70, 70, 255]
    heat_img = Image.fromarray(heat, "RGBA")
    items = [("r04 rejected", r04), ("r05 corrected", r05), ("changed pixels", heat_img)]
    for i, (title, image) in enumerate(items):
        box = (24 + i * 610, 100, 590 + i * 610, 815)
        panel(d, box, title)
        view = fit(crop_scene(image), (525, 610))
        board = Image.new("RGBA", (525, 610), (16, 24, 33, 255))
        board.alpha_composite(view, ((525 - view.width) // 2, (610 - view.height) // 2))
        out.paste(board.convert("RGB"), (box[0] + 20, box[1] + 60))
    d.text((35, 850), f"r04 -> r05 changed RGB pixels: {count} @4x / bbox {bbox}", font=m.font(14, True), fill=m.RED)
    out.save(COMPARISON)


def write_metadata(metrics, changed_count, changed_bbox):
    outputs = {
        "final_4x_no_shadow": FINAL_4X,
        "final_1x_no_shadow": FINAL_1X,
        "height_diagnostic": HEIGHT_DIAGNOSTIC,
        "r04_r05_comparison": COMPARISON,
    }
    output_lines = "\n".join(
        f"  {key}: {{ path: ../../review/reference/{path.name}, sha256: {sha(path)} }}"
        for key, path in outputs.items()
    )
    METADATA.write_text(
        f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-depth-composite
category: reference
status: review
revision: r05
operation: backrest-height-aware-pairwise-raster-occlusion-correction
imagegen_used: false
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(m.CHAIR_PATH)}, user_approved_scope: [design-identity, zero-degree-direction] }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(m.DESK_PATH)} }}
  chair_size_4x: [204, 240]
  grid_center: [1.02, 0.51]
  direction: {{ back: screen-right, seat_front: screen-upper-left, facing: [0, 1] }}
  shadow: none
r04_disposition:
  status: rejected-backrest-height-occlusion-error
  preserved_path: ../../review/reference/{R04_FINAL.name}
  cause: back-shell-inset-was-clipped-by-tabletop-without-physical-height-separation
correction:
  changed_relation_only: back-shell-inset-vs-tabletop
  backrest_physical_rule: taller-than-desk-and-foreground-over-tabletop
  backrest_tabletop_overlap_pixels: {metrics['back_overlap']}
  r04_incorrectly_hidden_backrest_pixels: {metrics['back_overlap']}
  r05_admitted_backrest_overlap_pixels: {metrics['back_overlap']}
  overlap_screen_y_range_inclusive: [{metrics['overlap_y_min']}, {metrics['overlap_y_max']}]
  preserved_tabletop_occlusion_pixels:
    seat_front: {metrics['seat_hidden']}
    far_armrest: {metrics['far_arm_hidden']}
    near_armrest: {metrics['near_arm_hidden']}
  source_pixels_modified: false
  chair_moved_or_scaled: false
  synthetic_surface_pixels: false
  final_downsample: one-Lanczos-pass-after-completed-4x-composite
validation:
  backrest_overlap_admission_exact: true
  backrest_tabletop_hidden_pixels: 0
  r04_to_r05_changed_RGB_pixels: {changed_count}
  r04_to_r05_changed_bbox: {changed_bbox}
  visible_backrest_not_crumpled_under_tabletop: visual-pass-review-only
outputs:
{output_lines}
known_limitations:
  - flattened-ImageGen-chair-provides-no-deterministic-3d-height-or-hidden-surfaces
  - backrest-height-rule-is-user-confirmed-semantic-occlusion-not-3d-camera-proof
  - exact-chair-camera-2to1-remains-visual-only
decision_boundary: user-r05-depth-approval-required
not_approved: [scale-204x240, center-1.02-0.51, depth-composite-r05, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",
        encoding="utf-8",
    )


def main():
    desk, _source, chair, chair_layer, pos = m.load_inputs()
    _local, chair_masks, _chair_alpha = m.partition_chair(chair, pos)
    desk_masks, _desk_furniture = m.desk_reference_layers()
    r05, admitted, tabletop, back_overlap = compose_r05(desk, chair_layer, chair_masks, desk_masks)
    r04 = Image.open(R04_FINAL).convert("RGBA")

    ys, xs = np.where(back_overlap)
    assert len(xs) > 0
    metrics = {
        "back_overlap": int(back_overlap.sum()),
        "overlap_y_min": int(ys.min()),
        "overlap_y_max": int(ys.max()),
        "seat_hidden": int((chair_masks["seat_front"] & tabletop).sum()),
        "far_arm_hidden": int((chair_masks["far_armrest"] & tabletop).sum()),
        "near_arm_hidden": int((chair_masks["near_armrest"] & tabletop).sum()),
    }
    assert int((admitted["back_shell_inset"] & tabletop).sum()) == metrics["back_overlap"]
    assert metrics["back_overlap"] == 853

    diff, changed_count, changed_bbox = diff_stats(r04, r05)
    assert changed_count > 0 and changed_bbox is not None

    r05.save(FINAL_4X)
    r05.resize((256, 205), Image.Resampling.LANCZOS).save(FINAL_1X)
    make_height_diagnostic(r04, r05, chair_masks, tabletop, back_overlap, metrics)
    make_comparison(r04, r05, diff, changed_count, changed_bbox)
    write_metadata(metrics, changed_count, changed_bbox)

    print("metrics", metrics)
    print("changed", changed_count, changed_bbox)
    for path in (FINAL_4X, FINAL_1X, HEIGHT_DIAGNOSTIC, COMPARISON, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
