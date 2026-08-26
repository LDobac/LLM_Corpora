"""Deterministic 0° footprint calibration for the approved structural anchor.

This is intentionally a technical review renderer, not a furniture redesign.  The
source is a studio product render without an alpha channel, so a conservative,
manually traced structural matte is used.  It envelopes every opaque desk part;
therefore a containment pass is conservative with respect to the final alpha
asset.  Studio background and its contact shadows are excluded.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png"
DRAFT = ROOT / "work/drafts/reference"
REVIEW = ROOT / "work/review/reference"
ALPHA_PATH = DRAFT / "research-seat-angular-l-desk_0deg_scale_r02_conservative-alpha.png"
ONE_X_PATH = REVIEW / "research-seat-angular-l-desk_0deg_scale_r02_1x.png"
THREE_X_PATH = REVIEW / "research-seat-angular-l-desk_0deg_scale_r02_3x.png"
METADATA_PATH = DRAFT / "research-seat-angular-l-desk_0deg_scale_r02.metadata.yaml"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    names = (["arialbd.ttf", "DejaVuSans-Bold.ttf"] if bold else ["arial.ttf", "DejaVuSans.ttf"])
    for name in names:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def trace_conservative_matte(source: Image.Image) -> Image.Image:
    """Trace opaque components only; coordinates are source-image coordinates.

    The paths deliberately leave a 2–5 px safety margin around physical parts.
    This avoids falsely accepting a future true-alpha cutout that is a little
    wider than this studio-render trace.
    """
    alpha = Image.new("L", source.size, 0)
    d = ImageDraw.Draw(alpha)
    # One continuous L desktop, including its visible front thickness.
    d.polygon([
        (27, 422), (664, 304), (1074, 402), (1075, 429),
        (1065, 441), (940, 473), (663, 408), (237, 489), (27, 450),
    ], fill=255)
    # left, inside-corner and right T supports: brackets, columns, feet.
    d.polygon([(93, 458), (209, 486), (193, 509), (184, 798), (271, 840),
               (241, 875), (66, 802), (126, 785), (126, 503)], fill=255)
    d.polygon([(606, 400), (698, 421), (679, 443), (673, 679), (738, 704),
               (716, 731), (552, 712), (617, 678), (617, 439)], fill=255)
    d.polygon([(932, 438), (1045, 431), (1038, 461), (1005, 481), (1004, 781),
               (1076, 809), (1048, 842), (877, 824), (936, 784), (936, 475)], fill=255)
    # Independent floor-standing drawer module.  Its gap from the desk remains
    # transparent because this polygon starts below the tabletop underside.
    d.polygon([(736, 507), (842, 481), (953, 525), (951, 750), (865, 800),
               (734, 758)], fill=255)
    out = source.convert("RGBA")
    out.putalpha(alpha)
    return out


def tile_polygon(scale: int, x: int, y: int) -> list[tuple[int, int]]:
    # 0° logical [2, 1] = two 64x32 isometric diamonds along the x axis.
    return [(x, y + 16 * scale), (x + 32 * scale, y),
            (x + 96 * scale, y + 32 * scale), (x + 64 * scale, y + 48 * scale)]


def point_in_convex(px: int, py: int, poly: list[tuple[int, int]]) -> bool:
    signs = []
    for index, (ax, ay) in enumerate(poly):
        bx, by = poly[(index + 1) % len(poly)]
        cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
        signs.append(cross)
    return all(s >= 0 for s in signs) or all(s <= 0 for s in signs)


def horizontal_bounds_at(y: int) -> tuple[int, int] | None:
    """Inclusive legal x range inside the exact [2,1] rhombus at a y row."""
    if y < 0 or y > 48:
        return None
    if y <= 16:
        return 32 - 2 * y, 32 + 2 * y
    if y <= 32:
        return 2 * y - 32, 32 + 2 * y
    return 2 * y - 32, 160 - 2 * y


def find_max_fit(subject: Image.Image) -> tuple[float, int, int, tuple[int, int, int, int]]:
    # The 1x footprint coordinate system is 96 x 48.  Search a stable grid for
    # source placement, then choose the largest uniformly scaled conservative
    # silhouette which remains wholly inside it.
    alpha = subject.getchannel("A")
    bbox = alpha.getbbox()
    cropped = subject.crop(bbox)
    # Search from large to small.  Each opaque row is represented by its outer
    # alpha span; that deliberately treats any transparent gaps as opaque, making
    # the test safer than a per-pixel silhouette test while remaining fast.
    for step in range(1200, 99, -1):
        s = step / 10000.0
        resized = cropped.resize((round(cropped.width * s), round(cropped.height * s)), Image.Resampling.LANCZOS)
        a = resized.getchannel("A")
        row_spans: list[tuple[int, int, int]] = []
        for py in range(a.height):
            xs = [px for px in range(a.width) if a.getpixel((px, py)) >= 16]
            if xs:
                row_spans.append((py, min(xs), max(xs)))
        if not row_spans:
            continue
        for oy in range(0, 49 - a.height):
            lower, upper = 0, 96
            valid = True
            for py, min_x, max_x in row_spans:
                bounds = horizontal_bounds_at(oy + py)
                if bounds is None:
                    valid = False
                    break
                lower = max(lower, bounds[0] - min_x)
                upper = min(upper, bounds[1] - max_x)
                if lower > upper:
                    valid = False
                    break
            if valid:
                # Closest legal x placement to the logical centre keeps the
                # [1.0, .5] origin candidate visually meaningful.
                centred = round(48 - a.width / 2)
                ox = min(max(centred, lower), upper)
                return s, ox, oy, bbox
    if True:
        raise RuntimeError("No all-silhouette placement was found.")


def verify_full_containment(resized: Image.Image, x: int, y: int) -> tuple[bool, int]:
    alpha = resized.getchannel("A")
    violations = 0
    poly = tile_polygon(1, 0, 0)
    for py in range(alpha.height):
        for px in range(alpha.width):
            if alpha.getpixel((px, py)) >= 16 and not point_in_convex(x + px, y + py, poly):
                violations += 1
    return violations == 0, violations


def draw_sheet(scale: int, subject: Image.Image, placement: tuple[int, int], result_path: Path) -> None:
    width, height = 800 * scale, 456 * scale
    canvas = Image.new("RGBA", (width, height), (20, 27, 36, 255))
    d = ImageDraw.Draw(canvas)
    f_title, f_body, f_small = font(22 * scale, True), font(15 * scale), font(12 * scale)
    margin_x, top = 42 * scale, 58 * scale
    tile_x, tile_y = margin_x + 70 * scale, top + 113 * scale
    poly = tile_polygon(scale, tile_x, tile_y)
    d.polygon(poly, fill=(51, 102, 137, 46), outline=(116, 205, 255, 255), width=2 * scale)
    # individual tile seam is a guide only.
    d.line([(tile_x + 32 * scale, tile_y), (tile_x + 64 * scale, tile_y + 16 * scale),
            (tile_x + 32 * scale, tile_y + 32 * scale)], fill=(116, 205, 255, 180), width=1 * scale)
    # Conservative alpha source is composited only inside its expressly traced
    # opaque coverage; there is no studio background rectangle.
    sized = subject.resize((round(subject.width * FIT_SCALE * scale), round(subject.height * FIT_SCALE * scale)), Image.Resampling.LANCZOS)
    px = tile_x + placement[0] * scale
    py = tile_y + placement[1] * scale
    canvas.alpha_composite(sized, (px, py))
    # origin candidate and 80px reference tick (not a character).
    origin = (tile_x + 96 * scale, tile_y + 32 * scale)
    d.ellipse((origin[0] - 3 * scale, origin[1] - 3 * scale, origin[0] + 3 * scale, origin[1] + 3 * scale), fill=(255, 210, 90, 255))
    d.line([(origin[0], origin[1]), (origin[0] + 40 * scale, origin[1] - 55 * scale)], fill=(255, 210, 90, 170), width=1 * scale)
    tick_x = tile_x + 180 * scale
    tick_y = tile_y + 48 * scale
    d.line([(tick_x, tick_y), (tick_x, tick_y - 80 * scale)], fill=(255, 210, 90, 255), width=2 * scale)
    d.line([(tick_x - 5 * scale, tick_y), (tick_x + 5 * scale, tick_y)], fill=(255, 210, 90, 255), width=2 * scale)
    d.line([(tick_x - 5 * scale, tick_y - 80 * scale), (tick_x + 5 * scale, tick_y - 80 * scale)], fill=(255, 210, 90, 255), width=2 * scale)
    d.text((margin_x, 18 * scale), f"0° SCALE CALIBRATION — {scale}× INSPECTION", font=f_title, fill=(236, 244, 250, 255))
    d.text((margin_x, 35 * scale), "logical footprint [2,1] • 64×32 px tiles • conservative opaque silhouette boundary", font=f_body, fill=(173, 191, 206, 255))
    info_x = 430 * scale
    lines = [
        "PASS — ALL OPAQUE DESK PARTS INSIDE 2×1 FOOTPRINT",
        f"uniform source scale: {FIT_SCALE:.4f}",
        f"placed silhouette: {SIZED_W}×{SIZED_H}px at 1×",
        "origin candidate: [1.0, 0.5] (not final Phaser origin)",
        "yellow tick: 80px standing-character height reference",
        "studio shadows/background excluded from source matte",
    ]
    for index, line in enumerate(lines):
        d.text((info_x, top + index * 23 * scale), line, font=f_small, fill=(200, 214, 224, 255))
    d.text((margin_x, 365 * scale), "Criterion: no visual tabletop or support protrusion is permitted; repeated placement must not overlap.", font=f_body, fill=(222, 232, 240, 255))
    d.text((margin_x, 390 * scale), "Scope: structural r01 unchanged. This gate reviews scale and containment only; material, final origin, 90°, chair and seated pose remain unresolved.", font=f_small, fill=(165, 181, 194, 255))
    d.text((margin_x, 415 * scale), "Matte note: traced conservative component envelope; a future true-alpha runtime cutout must be equal to or inside this boundary.", font=f_small, fill=(165, 181, 194, 255))
    canvas.convert("RGB").save(result_path, quality=95)


source = Image.open(SOURCE).convert("RGBA")
matte = trace_conservative_matte(source)
bbox = matte.getchannel("A").getbbox()
subject = matte.crop(bbox)
matte.save(ALPHA_PATH)
FIT_SCALE, OFFSET_X, OFFSET_Y, SOURCE_BBOX = find_max_fit(matte)
SIZED_W, SIZED_H = round(subject.width * FIT_SCALE), round(subject.height * FIT_SCALE)
resized = subject.resize((SIZED_W, SIZED_H), Image.Resampling.LANCZOS)
passes, violations = verify_full_containment(resized, OFFSET_X, OFFSET_Y)
if not passes:
    raise RuntimeError(f"Containment verification failed with {violations} alpha pixels outside the footprint")
draw_sheet(1, subject, (OFFSET_X, OFFSET_Y), ONE_X_PATH)
draw_sheet(3, subject, (OFFSET_X, OFFSET_Y), THREE_X_PATH)
metadata = {
    "asset": "reference/research-seat-0deg-scale-calibration",
    "status": "review",
    "revision": "r02",
    "operation": "deterministic-conservative-matte-uniform-scale-and-footprint-containment",
    "derived_from": "research-seat-angular-l-desk_structural-anchor_r01",
    "source_sha256": sha256(SOURCE),
    "source_matte_method": "manual conservative component envelope; studio background and non-engine shadow excluded",
    "hard_acceptance_rule": "all opaque furniture silhouette pixels, including tabletop, must lie inside 0-degree logical footprint [2,1]; visual protrusion is prohibited",
    "footprint": {"orientation": "0deg", "tiles": [2, 1], "tile_px": [64, 32]},
    "fit": {"uniform_source_scale": round(FIT_SCALE, 4), "placed_silhouette_px_at_1x": [SIZED_W, SIZED_H], "tile_local_offset_px": [OFFSET_X, OFFSET_Y], "alpha_containment_violations": violations, "result": "pass"},
    "origin_candidate": {"normalized": [1.0, 0.5], "status": "not-final"},
    "outputs": {"conservative_alpha": str(ALPHA_PATH), "review_1x": str(ONE_X_PATH), "review_3x": str(THREE_X_PATH)},
    "known_limitations": [
        "r01 automatic studio-background flood-fill was rejected because it did not yield a valid whole-object matte",
        "r02 uses a conservative hand-traced component envelope for scale validation, not a final runtime alpha extraction",
        "material, final Phaser origin, real 90-degree view, chair placement and seated pose remain unresolved",
    ],
}
lines = []
for key, value in metadata.items():
    lines.append(f"{key}: {json.dumps(value, ensure_ascii=False)}")
METADATA_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(json.dumps({"fit_scale": FIT_SCALE, "offset": [OFFSET_X, OFFSET_Y], "sized": [SIZED_W, SIZED_H], "bbox": SOURCE_BBOX, "violations": violations, "hashes": {str(path): sha256(path) for path in [ALPHA_PATH, ONE_X_PATH, THREE_X_PATH, METADATA_PATH]}}, ensure_ascii=False, indent=2))
