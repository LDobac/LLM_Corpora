from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
R08_SCRIPT = DRAFT / "research-seat-chair-style-reanchor_0deg-left-position-candidates_r08.py"

FINAL_4X = REVIEW / "research-seat-chair-style-reanchor_0deg-selected-B-depth_r09.png"
FINAL_1X = REVIEW / "research-seat-chair-style-reanchor_0deg-selected-B-depth_runtime-1x_r09.png"
DEPTH_DIAGNOSTIC = REVIEW / "research-seat-chair-style-reanchor_0deg-selected-B-depth-diagnostic_r09.png"
VERIFICATION = REVIEW / "research-seat-chair-style-reanchor_0deg-selected-B-depth-verification_r09.png"
METADATA = DRAFT / "research-seat-chair-style-reanchor_0deg-selected-B-depth_r09.metadata.yaml"

CENTER = (0.96, 0.51)


def load_module():
    spec = importlib.util.spec_from_file_location("r08", R08_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


r08 = load_module()
q = r08.q
r06 = r08.r06
m = r08.m


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def rgba_layer(source: np.ndarray, mask: np.ndarray) -> np.ndarray:
    layer = np.zeros_like(source)
    layer[mask] = source[mask]
    return layer


def bbox(mask: np.ndarray):
    ys, xs = np.where(mask)
    return None if not len(xs) else (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))


def fit(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    copy = image.copy()
    copy.thumbnail(size, Image.Resampling.LANCZOS)
    return copy


def panel(draw: ImageDraw.ImageDraw, box, title: str):
    draw.rounded_rectangle(box, radius=12, fill=m.PANEL, outline=m.LINE, width=2)
    draw.text((box[0] + 14, box[1] + 11), title, font=m.font(15, True), fill=m.TEXT)


def compose_selected_B(desk: Image.Image, chair_layer: Image.Image, chair_masks, desk_masks):
    desk_rgba = np.asarray(desk).copy()
    chair_rgba = np.asarray(chair_layer).copy()
    tabletop = desk_masks["tabletop_top"] | desk_masks["tabletop_fascia"]
    far_structure = desk_masks["far_supports_S2_S3"] | desk_masks["drawer"]
    s1 = desk_masks["near_support_S1"]

    result = desk_rgba.copy()
    stages = []

    def add(name: str, visible: np.ndarray):
        nonlocal result
        visible = visible & chair_masks[name]
        result = m.alpha_composite_arrays(result, rgba_layer(chair_rgba, visible))
        stages.append((name, visible.copy(), Image.fromarray(result.copy(), "RGBA")))

    # The chair is on the user/camera side of S2, S3 and the drawer. Its lower
    # structure is therefore drawn over those far desk parts. S1 has no raster
    # intersection at selected center B and requires no restoration layer.
    add("base_spokes_casters", np.ones(tabletop.shape, bool))
    add("center_column", np.ones(tabletop.shape, bool))

    # Seat and armrests can enter below the tabletop, but their pixels cannot
    # pass through the actual approved tabletop top/fascia raster.
    for name in ("seat_front", "far_armrest", "near_armrest"):
        add(name, ~tabletop)

    # The full tall backrest is a continuous user-side foreground component.
    # It remains in front wherever its screen silhouette overlaps the tabletop.
    add("backrest_outer_shell", np.ones(tabletop.shape, bool))
    add("backrest_inset", np.ones(tabletop.shape, bool))

    final = Image.fromarray(result, "RGBA")
    simple = Image.fromarray(m.alpha_composite_arrays(desk_rgba, chair_rgba), "RGBA")

    backrest_full = chair_masks["backrest_outer_shell"] | chair_masks["backrest_inset"]
    backrest_overlap = backrest_full & tabletop
    hidden_under_tabletop = (
        chair_masks["seat_front"] | chair_masks["far_armrest"] | chair_masks["near_armrest"]
    ) & tabletop
    chair_present = chair_rgba[:, :, 3] > 0

    expected_backrest = m.alpha_composite_arrays(desk_rgba, rgba_layer(chair_rgba, backrest_full))
    backrest_foreground_errors = int(
        np.any(result[backrest_overlap] != expected_backrest[backrest_overlap], axis=1).sum()
    ) if int(backrest_overlap.sum()) else 0
    hidden_component_errors = int(
        np.any(result[hidden_under_tabletop] != desk_rgba[hidden_under_tabletop], axis=1).sum()
    ) if int(hidden_under_tabletop.sum()) else 0
    s1_overlap = int((s1 & chair_present).sum())

    far_intersections = {
        name: int((far_structure & chair_masks[name]).sum())
        for name in chair_masks
    }
    tabletop_intersections = {
        name: int((tabletop & chair_masks[name]).sum())
        for name in chair_masks
    }
    diff = np.any(np.asarray(simple)[:, :, :3] != result[:, :, :3], axis=2)

    stats = {
        "backrest_tabletop_overlap": int(backrest_overlap.sum()),
        "backrest_foreground_errors": backrest_foreground_errors,
        "hidden_seat_arm_pixels": int(hidden_under_tabletop.sum()),
        "hidden_component_errors": hidden_component_errors,
        "s1_overlap": s1_overlap,
        "far_structure_intersections": far_intersections,
        "tabletop_intersections": tabletop_intersections,
        "simple_changed_pixels": int(diff.sum()),
        "simple_changed_bbox": bbox(diff),
        "backrest_overlap_mask": backrest_overlap,
        "hidden_component_mask": hidden_under_tabletop,
        "far_structure_mask": far_structure & chair_present,
        "tabletop_mask": tabletop,
    }
    return final, simple, stages, stats


def make_depth_diagnostic(final, simple, stages, stats):
    out = Image.new("RGB", (2000, 1260), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "r09 SELECTED B - FINAL-CODE-PATH DEPTH DIAGNOSTIC", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "User-approved center [0.96,0.51]; 204x240@4x provisional scale; no shadow; no ImageGen", font=m.font(15), fill=m.MUTED)

    crop_box = (285, 225, 745, 705)
    items = [("whole chair over desk (wrong baseline)", simple), ("selected B pairwise result", final)]
    for i, (title, image) in enumerate(items):
        box = (24 + i * 980, 95, 955 + i * 980, 760)
        panel(draw, box, title)
        view = fit(image.crop(crop_box), (850, 560))
        out.paste(view.convert("RGB"), (box[0] + (931 - view.width) // 2, box[1] + 60))

    diag = np.zeros((m.CANVAS[1], m.CANVAS[0], 4), np.uint8)
    diag[stats["hidden_component_mask"]] = [235, 91, 92, 235]
    diag[stats["far_structure_mask"]] = [80, 205, 141, 220]
    diag[stats["backrest_overlap_mask"]] = [60, 185, 245, 245]
    diag_img = Image.fromarray(diag, "RGBA")
    box = (24, 800, 955, 1205)
    panel(draw, box, "actual pairwise masks used by final code path")
    board = Image.new("RGBA", (860, 315), (18, 27, 36, 255))
    view = fit(diag_img.crop(crop_box), (800, 285))
    board.alpha_composite(view, ((860 - view.width) // 2, (315 - view.height) // 2))
    out.paste(board.convert("RGB"), (box[0] + 35, box[1] + 55))
    draw.text((70, 1160), "red: seat/arms behind tabletop  green: chair over far desk  blue: full backrest over tabletop", font=m.font(13, True), fill=m.TEXT)

    box = (1004, 800, 1955, 1205)
    panel(draw, box, "automatic checks")
    checks = [
        f"backrest/tabletop overlap: {stats['backrest_tabletop_overlap']} px@4x",
        f"backrest foreground omissions: {stats['backrest_foreground_errors']}",
        f"seat/arm pixels hidden by tabletop: {stats['hidden_seat_arm_pixels']}",
        f"hidden-component restoration errors: {stats['hidden_component_errors']}",
        f"S1 actual overlap/effect: {stats['s1_overlap']} (not applicable)",
        f"simple baseline -> pairwise changed: {stats['simple_changed_pixels']} px",
        f"changed bbox: {stats['simple_changed_bbox']}",
        "all displayed stages are the final compose function's actual output",
    ]
    y = 860
    for idx, line in enumerate(checks):
        color = m.GREEN if idx in (1, 3, 4, 7) else m.TEXT
        draw.text((1035, y), line, font=m.font(14, idx in (1, 3, 7)), fill=color)
        y += 39
    out.save(DEPTH_DIAGNOSTIC)


def make_verification(final, stats, placement_metrics):
    out = Image.new("RGB", (1850, 980), m.BG)
    draw = ImageDraw.Draw(out)
    draw.text((28, 20), "r09 SELECTED B DEPTH - 4x / 1x VERIFICATION", font=m.font(28, True), fill=m.TEXT)
    draw.text((28, 58), "Center approved; depth remains review. Same final composite is downsampled once with Lanczos for 1x.", font=m.font(15), fill=m.MUTED)

    crop4 = final.crop((285, 225, 745, 705))
    runtime = final.resize((m.CANVAS[0] // 4, m.CANVAS[1] // 4), Image.Resampling.LANCZOS)
    crop1 = runtime.crop((71, 56, 187, 177))
    panels = [
        ("4x pairwise composite", crop4, (24, 95, 900, 820), (790, 670)),
        ("1x runtime preview", crop1, (930, 95, 1826, 820), (700, 670)),
    ]
    for title, image, box, target in panels:
        panel(draw, box, title)
        view = fit(image, target)
        out.paste(view.convert("RGB"), (box[0] + (box[2] - box[0] - view.width) // 2, box[1] + 58))

    lines = [
        f"center [0.96,0.51] / proxy gap {placement_metrics['back_gap']:.3f} / footprint margin {placement_metrics['footprint_margin']:.4f}",
        f"continuous backrest foreground: PASS ({stats['backrest_foreground_errors']} omissions)",
        f"seat and armrests respect actual tabletop raster: PASS ({stats['hidden_component_errors']} errors)",
        "No shadow, no scale change, no source-pixel redraw. Depth approval is still required.",
    ]
    for i, line in enumerate(lines):
        draw.text((42, 855 + i * 29), line, font=m.font(14, i in (1, 2)), fill=(m.GREEN if i in (1, 2) else (m.AMBER if i == 3 else m.TEXT)))
    out.save(VERIFICATION)
    return runtime


def write_metadata(stats, placement_metrics, validation):
    far = ", ".join(f"{key}: {value}" for key, value in stats["far_structure_intersections"].items())
    table = ", ".join(f"{key}: {value}" for key, value in stats["tabletop_intersections"].items())
    METADATA.write_text(
        f"""schema_version: 1
asset_id: reference/research-seat-chair-0deg-selected-B-depth
category: reference
status: review
revision: r09
operation: deterministic-selected-B-explicit-pairwise-depth-composite
imagegen_used: false
user_approval:
  date: 2026-08-14
  selected_candidate: B
  approved_scope: [grid-center-0.96-0.51-at-current-review-scale]
fixed_inputs:
  chair: {{ path: ./research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png, sha256: {sha(m.CHAIR_PATH)}, approved_scope: [design-identity, zero-degree-direction] }}
  desk: {{ path: ../../approved/reference/research-seat-angular-l-desk_0deg_material-detail_r01.png, sha256: {sha(m.DESK_PATH)} }}
  chair_size_4x: [204, 240]
  grid_center: [0.96, 0.51]
  facing: [0, 1]
  semantic_partition: r06-user-approved-diagnostic
  shadow: none
placement:
  backrest_proxy_status: {placement_metrics['back_status']}
  backrest_proxy_gap_grid: {placement_metrics['back_gap']:.4f}
  caster_bounds: [{placement_metrics['caster_bounds'][0]:.4f}, {placement_metrics['caster_bounds'][1]:.4f}, {placement_metrics['caster_bounds'][2]:.4f}, {placement_metrics['caster_bounds'][3]:.4f}]
  footprint_margin: {placement_metrics['footprint_margin']:.4f}
partition_validation:
  missing: {validation['missing']}
  excess: {validation['excess']}
  overlap: {validation['overlap']}
  rgba_diff: {validation['rgba_diff']}
  partial_alpha_preserved: {str(validation['partial_preserved']).lower()}
depth_rules:
  base_column_vs_far_structure: chair-foreground
  seat_and_armrests_vs_tabletop: desk-tabletop-foreground
  full_backrest_vs_tabletop: chair-backrest-foreground
  near_support_S1: not-applicable-zero-overlap
depth_validation:
  backrest_tabletop_overlap_pixels_4x: {stats['backrest_tabletop_overlap']}
  backrest_foreground_omissions: {stats['backrest_foreground_errors']}
  hidden_seat_arm_pixels_4x: {stats['hidden_seat_arm_pixels']}
  hidden_component_errors: {stats['hidden_component_errors']}
  near_support_S1_overlap_pixels: {stats['s1_overlap']}
  simple_baseline_changed_pixels: {stats['simple_changed_pixels']}
  simple_baseline_changed_bbox: {list(stats['simple_changed_bbox'])}
  far_structure_intersections: {{ {far} }}
  tabletop_intersections: {{ {table} }}
outputs:
  final_4x_no_shadow: {{ path: ../../review/reference/{FINAL_4X.name}, sha256: {sha(FINAL_4X)} }}
  final_1x_no_shadow: {{ path: ../../review/reference/{FINAL_1X.name}, sha256: {sha(FINAL_1X)} }}
  depth_diagnostic: {{ path: ../../review/reference/{DEPTH_DIAGNOSTIC.name}, sha256: {sha(DEPTH_DIAGNOSTIC)} }}
  verification_sheet: {{ path: ../../review/reference/{VERIFICATION.name}, sha256: {sha(VERIFICATION)} }}
decision_boundary: user-depth-approval-required-before-shadow-or-90-degree-work
not_approved: [scale-204x240, final-depth, shadow, canonical-chair-replacement, 90-degree, character, seated-contact, work, final-origin, runtime-alpha]
""",
        encoding="utf-8",
    )


def main():
    desk, _source, chair, _old_layer, _old_pos = m.load_inputs()
    local, _backrest, alpha = r06.semantic_partition(chair)
    validation = r06.validate_partition(chair, local, alpha)
    assert validation["missing"] == validation["excess"] == validation["overlap"] == validation["rgba_diff"] == 0
    assert validation["partial_preserved"]

    chair_layer, pos = q.place_chair(chair, CENTER)
    chair_masks = r06.canvas_masks(local, pos)
    desk_masks, _ = m.desk_reference_layers()
    final, simple, stages, stats = compose_selected_B(desk, chair_layer, chair_masks, desk_masks)
    placement_metrics = q.metrics({"id": "B", "center": CENTER})

    assert placement_metrics["back_status"] == "clear"
    assert abs(placement_metrics["back_gap"] - 0.01) < 1e-9
    assert placement_metrics["footprint_margin"] > 0
    assert stats["backrest_foreground_errors"] == 0
    assert stats["hidden_component_errors"] == 0
    assert stats["s1_overlap"] == 0
    assert len(stages) == 7

    final.save(FINAL_4X)
    runtime = make_verification(final, stats, placement_metrics)
    runtime.save(FINAL_1X)
    make_depth_diagnostic(final, simple, stages, stats)
    # Re-write verification after diagnostics only to keep deterministic output
    # order explicit; its pixels do not depend on the diagnostic file.
    make_verification(final, stats, placement_metrics)
    write_metadata(stats, placement_metrics, validation)

    print("position", pos)
    print("placement", placement_metrics)
    print("stats", {k: v for k, v in stats.items() if not isinstance(v, np.ndarray)})
    for path in (FINAL_4X, FINAL_1X, DEPTH_DIAGNOSTIC, VERIFICATION, METADATA):
        print(path, sha(path))


if __name__ == "__main__":
    main()
