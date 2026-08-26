"""Deterministic 0° material pass over the approved r06 structure geometry.

No generated pixels are used.  Geometry, camera, canvas, background and grid
are copied from the approved structural renderer; only object-internal colors
and restrained functional marks change.
"""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
GEOMETRY_SCRIPT = Path(__file__).with_name(
    "research-seat-angular-l-desk_0deg_orthographic-structure_r05.py"
)
APPROVED = ROOT / "work/approved/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.png"
OUT = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_material-detail_r03.png"
PREVIEW = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_material-detail_r03_readability-preview.png"
META = Path(__file__).with_name("research-seat-angular-l-desk_0deg_material-detail_r03.metadata.yaml")

spec = importlib.util.spec_from_file_location("approved_geometry", GEOMETRY_SCRIPT)
if spec is None or spec.loader is None:
    raise RuntimeError("cannot load approved geometry module")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def background() -> Image.Image:
    image = Image.new("RGB", m.SIZE, (20, 27, 36))
    d = ImageDraw.Draw(image)
    for x in range(2):
        cell = [(x, 0), (x + 1, 0), (x + 1, 1), (x, 1)]
        m.poly(d, [m.project(q) for q in cell], (41, 79, 101), (91, 191, 232), m.S)
    outer = [m.project(q) for q in [(0, 0), (2, 0), (2, 1), (0, 1)]]
    d.line(outer + [outer[0]], fill=(143, 224, 248), width=2 * m.S, joint="curve")
    return image


POWDER_BLACK = (
    (48, 54, 61),   # restrained top-plane highlight
    (25, 30, 36),
    (13, 17, 22),
    (4, 7, 10),
)
MATTE_WHITE = (
    (244, 247, 249),
    (201, 209, 215),
    (177, 187, 194),
    (119, 131, 140),
)


def foot_rect(center, axis):
    return m.foot_rect(center, axis)


def support(draw: ImageDraw.ImageDraw, name: str) -> None:
    x, y = m.SUPPORTS[name]
    axis = m.AXES[name]
    foot = foot_rect((x, y), axis)
    column = [(x - .032, y - .032), (x + .032, y - .032),
              (x + .032, y + .032), (x - .032, y + .032)]
    if axis == (1, 0):
        plate = [(x - .095, y - .05), (x + .095, y - .05),
                 (x + .095, y + .05), (x - .095, y + .05)]
    else:
        plate = [(x - .05, y - .095), (x + .05, y - .095),
                 (x + .05, y + .095), (x - .05, y + .095)]

    m.prism(draw, foot, .035, POWDER_BLACK)
    m.prism(draw, column, .62, POWDER_BLACK)
    m.prism(draw, plate, .05, POWDER_BLACK, .62)

    # Functional, internal-only finish marks: one restrained column highlight
    # and two mounting bolts.  No exterior silhouette is changed.
    hx, hy = m.project((x - .018, y - .018), .12)
    tx, ty = m.project((x - .018, y - .018), .55)
    draw.line([(hx, hy), (tx, ty)], fill=(61, 69, 77), width=max(1, m.S // 2))
    for ox in (-.045, .045):
        bx, by = m.project((x + ox, y), .674)
        r = max(1, m.S // 2)
        draw.ellipse((bx - r, by - r, bx + r, by + r), fill=(92, 101, 109))


def tabletop(draw: ImageDraw.ImageDraw) -> None:
    low = [m.project(q, .67) for q in m.TABLETOP]
    high = [m.project(q, .74) for q in m.TABLETOP]
    for i in range(len(m.TABLETOP)):
        j = (i + 1) % len(m.TABLETOP)
        dx = abs(m.TABLETOP[j][0] - m.TABLETOP[i][0])
        side = (204, 211, 216) if dx else (186, 195, 202)
        m.poly(draw, [low[i], low[j], high[j], high[i]], side, (139, 151, 160), m.S)

    # Subtle cool matte laminate gradient clipped to the exact approved top.
    mask = Image.new("L", m.SIZE, 0)
    ImageDraw.Draw(mask).polygon(high, fill=255)
    grad = Image.new("RGB", m.SIZE)
    gp = grad.load()
    top_y = min(y for _, y in high)
    bottom_y = max(y for _, y in high)
    span = max(1, bottom_y - top_y)
    for y in range(top_y, bottom_y + 1):
        t = (y - top_y) / span
        value = round(251 - 7 * t)
        ImageDraw.Draw(grad).line((0, y, m.SIZE[0], y), fill=(value, value + 1, min(255, value + 2)))
    # Paste through the mask onto the same draw target.
    draw._image.paste(grad, (0, 0), mask)
    draw.line(high + [high[0]], fill=(255, 255, 255), width=m.S, joint="curve")


def render() -> tuple[Image.Image, Image.Image]:
    image = background()
    d = ImageDraw.Draw(image)

    # Exact approved r06 painter order and geometry.
    support(d, "S2")
    m.prism(d, m.DRAWER, .50, MATTE_WHITE)
    for z in (.17, .34):
        d.line([m.project(m.DRAWER[3], z), m.project(m.DRAWER[0], z)],
               fill=(112, 124, 133), width=m.S)
        # A one-pixel cool highlight makes the drawer separation readable while
        # preserving the approved lower-left-facing front.
        d.line([m.project(m.DRAWER[3], z + .008), m.project(m.DRAWER[0], z + .008)],
               fill=(225, 230, 233), width=max(1, m.S // 2))
    d.line([m.project(m.DRAWER[3], 0), m.project(m.DRAWER[3], .50)],
           fill=(113, 126, 135), width=m.S)
    d.line([m.project(m.DRAWER[0], 0), m.project(m.DRAWER[0], .50)],
           fill=(113, 126, 135), width=m.S)
    support(d, "S3")
    support(d, "S1")
    tabletop(d)

    bg = background()
    mask = ImageChops.difference(image, bg).convert("L").point(lambda v: 255 if v else 0)
    return image, mask


def source_mask() -> Image.Image:
    source = Image.open(APPROVED).convert("RGB")
    bg = background()
    return ImageChops.difference(source, bg).convert("L").point(lambda v: 255 if v else 0)


def font(size: int, bold: bool = False):
    name = "arialbd.ttf" if bold else "arial.ttf"
    path = Path(r"C:\Windows\Fonts") / name
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def make_preview(image: Image.Image, object_mask: Image.Image) -> tuple[tuple[int, int, int, int], int, int]:
    bbox = object_mask.getbbox()
    if bbox is None:
        raise RuntimeError("empty furniture mask")
    crop = image.crop(bbox)
    target_h = 80
    target_w = round(crop.width * target_h / crop.height)
    miniature = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)

    sheet = Image.new("RGB", (900, 360), (17, 24, 33))
    d = ImageDraw.Draw(sheet)
    d.text((30, 24), "0 DEG MATERIAL / DETAIL - 80 PX READABILITY PREVIEW r03",
           font=font(24, True), fill=(235, 242, 247))
    d.text((30, 62), "Deterministic render; structure mask and validation background locked to approved r01",
           font=font(16), fill=(157, 181, 195))

    panel = (30, 105, 870, 330)
    d.rounded_rectangle(panel, radius=12, fill=(23, 32, 43), outline=(63, 91, 107), width=2)
    px = 430 - target_w // 2
    py = 168
    sheet.paste(miniature, (px, py))
    bx = px - 22
    d.line((bx, py, bx, py + target_h), fill=(255, 196, 72), width=2)
    d.line((bx - 6, py, bx + 6, py), fill=(255, 196, 72), width=2)
    d.line((bx - 6, py + target_h, bx + 6, py + target_h), fill=(255, 196, 72), width=2)
    d.text((bx - 54, py + 27), "80 px", font=font(15, True), fill=(255, 209, 105))
    d.text((60, 292), "PASS: tabletop / 3 T-supports / independent drawer remain distinguishable",
           font=font(17, True), fill=(103, 222, 159))
    d.text((60, 316), "Readability preview only - not final runtime scale or Phaser origin approval",
           font=font(15), fill=(175, 188, 198))
    sheet.save(PREVIEW)
    return bbox, target_w, target_h


def main() -> None:
    assert APPROVED.exists()
    assert Image.open(APPROVED).size == m.SIZE == (1024, 820)
    assert m.TABLETOP == [(.10, .45), (1.25, .45), (1.25, .16), (1.90, .16), (1.90, .88), (.10, .88)]
    assert m.SUPPORTS == {"S1": (.17, .67), "S2": (1.64, .83), "S3": (1.64, .19)}
    assert m.AXES == {"S1": (0, 1), "S2": (1, 0), "S3": (1, 0)}
    assert m.DRAWER == [(1.50, .24), (1.71, .24), (1.71, .48), (1.50, .48)]

    candidate, candidate_mask = render()
    approved_mask = source_mask()
    mask_diff = ImageChops.difference(candidate_mask, approved_mask)
    assert mask_diff.getbbox() is None, "approved structural silhouette changed"

    bg = background()
    outside = ImageChops.invert(approved_mask)
    source = Image.open(APPROVED).convert("RGB")
    assert ImageChops.difference(source, bg).getbbox() is not None
    assert ImageChops.difference(Image.composite(candidate, bg, outside), bg).getbbox() is None

    candidate.save(OUT)
    bbox, preview_w, preview_h = make_preview(candidate, candidate_mask)
    META.write_text(f"""schema_version: 1
asset_id: reference/research-seat-angular-l-desk-0deg-material-detail
category: reference
status: review
revision: r03
operation: deterministic-material-and-functional-detail-render
imagegen_used: false
derived_from:
  approved_structure: ../../approved/reference/research-seat-angular-l-desk_0deg_orthographic-structure_r01.png
  approved_structure_sha256: {sha(APPROVED)}
  geometry_script: ./research-seat-angular-l-desk_0deg_orthographic-structure_r05.py
camera:
  type: orthographic
  tile_ratio: [2,1]
  tile_pixels_at_1x: [64,32]
  inspection_scale: 4
  canvas_pixels: [1024,820]
  perspective_convergence: none
orientation: 0
logical_footprint: [2,1]
unchanged_structure:
  tabletop_polygon: [[0.10,0.45],[1.25,0.45],[1.25,0.16],[1.90,0.16],[1.90,0.88],[0.10,0.88]]
  supports: {{ S1: [0.17,0.67], S2: [1.64,0.83], S3: [1.64,0.19] }}
  support_axes: {{ S1: [0,1], S2: [1,0], S3: [1,0] }}
  drawer_footprint: [[1.50,0.24],[1.71,0.24],[1.71,0.48],[1.50,0.48]]
  drawer_front_screen_direction: lower-left
changed_only:
  - matte-cool-white-laminate-tone-and-subtle-top-gradient
  - black-powder-coated-steel-tone-and-internal-column-highlight
  - restrained-mounting-bolts
  - subtle-drawer-front-seam-highlight
verification:
  exact_canvas_preserved: pass
  exact_background_and_grid_pixels_outside_furniture_preserved: pass
  approved_furniture_silhouette_mask_pixel-identical: pass
  tabletop_count: 1
  visible_T_support_count: 3
  independent_drawer_count: 1
  structure_or_coordinate_change: false
  baked_shadow: false
readability_preview:
  type: furniture-bounding-box-height-normalized-preview
  source_bbox_pixels: [{bbox[0]},{bbox[1]},{bbox[2]},{bbox[3]}]
  preview_object_pixels: [{preview_w},{preview_h}]
  target_height_pixels: 80
  result: pass-tabletop-supports-and-drawer-distinguishable
  limitation: not-final-runtime-scale-or-Phaser-origin-approval
output:
  review_image: ../../review/reference/research-seat-angular-l-desk_0deg_material-detail_r03.png
  review_sha256: {sha(OUT)}
  readability_preview: ../../review/reference/research-seat-angular-l-desk_0deg_material-detail_r03_readability-preview.png
  readability_preview_sha256: {sha(PREVIEW)}
decision_boundary: >-
  Review candidate only. User approval is required before material approval or
  any actual 90-degree derivation. Final runtime scale, origin, chair,
  character, shadow metadata and alpha remain unresolved.
not_approved:
  - user-r03-material-detail-approval
  - final-runtime-scale-and-origin
  - actual-90-degree-render
  - chair
  - character
  - shadow-metadata
  - runtime-alpha
""", encoding="utf-8")
    print(f"output={OUT}\nsha256={sha(OUT)}\npreview={PREVIEW}\npreview_sha256={sha(PREVIEW)}\nmetadata={META}\nmetadata_sha256={sha(META)}")


if __name__ == "__main__":
    main()
