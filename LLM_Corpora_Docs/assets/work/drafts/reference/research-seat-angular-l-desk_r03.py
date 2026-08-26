"""Deterministic r03 review sheets for the canonical 0-degree angular L-desk.

The generated source is intentionally used once.  The 90-degree panel is a
mirrored *geometric review proxy*, so its furniture identity cannot drift from
the canonical 0-degree source.  It is not final directional runtime art.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
FURNITURE = ROOT / "work/drafts/reference/research-seat-angular-l-desk_r03_alpha.png"
DIRECTIONS = ROOT / "work/drafts/reference/character-direction-anchor_r01_alpha.png"
POSES = ROOT / "work/drafts/reference/character-pose-anchor_r01_alpha.png"
REVIEW = ROOT / "work/review/reference/research-seat-angular-l-desk_r03_review.png"
TECH = ROOT / "work/review/reference/research-seat-angular-l-desk_r03_technical.png"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")

BG = "#101820"; PANEL = "#17242f"; TEXT = "#eef4f8"; MUTED = "#aebdca"
GRID = "#526d80"; CYAN = "#67cfe6"; GREEN = "#78d29a"; ORANGE = "#f3af64"
WHITE = "#e9eef1"; INK = "#1a2229"; GUIDE = "#c3d2dc"
INSPECTION_SCALE = 3
CHARACTER_RUNTIME_HEIGHT = 80
CHARACTER_SOURCE_HEIGHT = 554
SOURCE_TO_RUNTIME = CHARACTER_RUNTIME_HEIGHT / CHARACTER_SOURCE_HEIGHT

def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)

def label(draw, value, xy, size=18, fill=TEXT, bold=False):
    draw.text(xy, value, font=font(size, bold), fill=fill)

def crop_alpha(image):
    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    if not bbox:
        raise ValueError("expected opaque subject")
    return image.crop(bbox)

def resize_to_width(image, width):
    return image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)

def standing_character():
    source = Image.open(DIRECTIONS).convert("RGBA")
    first = crop_alpha(source.crop((0, 0, source.width // 4, source.height)))
    target = CHARACTER_RUNTIME_HEIGHT * INSPECTION_SCALE
    return first.resize((round(first.width * target / first.height), target), Image.Resampling.LANCZOS)

def seated_character():
    source = Image.open(POSES).convert("RGBA")
    first = crop_alpha(source.crop((0, 0, source.width // 2, source.height)))
    # Deliberately use the standing-approved source-to-runtime ratio.  This is
    # a provisional readability overlay, not a re-normalized seated height.
    ratio = SOURCE_TO_RUNTIME * INSPECTION_SCALE
    return first.resize((round(first.width * ratio), round(first.height * ratio)), Image.Resampling.LANCZOS)

FURNITURE_0 = resize_to_width(crop_alpha(Image.open(FURNITURE).convert("RGBA")), 80 * INSPECTION_SCALE)
FURNITURE_90 = ImageOps.mirror(FURNITURE_0)
STANDING = standing_character()
SEATED = seated_character()

def iso(x, y, ox, oy):
    return (round(ox + (x-y)*32*INSPECTION_SCALE), round(oy + (x+y)*16*INSPECTION_SCALE))

def diamond(draw, x, y, ox, oy, fill=None, outline=GRID, width=1):
    cx, cy = iso(x, y, ox, oy)
    half_w, half_h = 32*INSPECTION_SCALE, 16*INSPECTION_SCALE
    points = [(cx,cy-half_h),(cx+half_w,cy),(cx,cy+half_h),(cx-half_w,cy)]
    draw.polygon(points, fill=fill)
    draw.line(points + [points[0]], fill=outline, width=width, joint="curve")

def footprint_grid(draw, ox, oy, orientation):
    occupied = {(0,0),(1,0)} if orientation == 0 else {(0,0),(0,1)}
    for gy in range(-2, 4):
        for gx in range(-3, 4):
            active = (gx, gy) in occupied
            diamond(draw, gx, gy, ox, oy, "#254d5e" if active else None,
                    CYAN if active else GRID, 3 if active else 1)
    return occupied

def line(draw, points, fill=GUIDE, width=2):
    draw.line(points, fill=fill, width=width)

def review_sheet():
    W, H = 2100, 1100
    image = Image.new("RGBA", (W,H), BG); draw = ImageDraw.Draw(image)
    label(draw, "B — ANGULAR L-DESK / MODERN WHITE + BLACK", (58,38), 40, TEXT, True)
    label(draw, "REVIEW r03 · one canonical 0° source; 90° is a deterministic geometric mirror for identity checking", (60,94), 20, MUTED)
    label(draw, "Approved occupancy only: 0° [2,1] · 90° [1,2]. Form, final material, origin, seated pose, and runtime art remain unapproved.", (60,126), 17, MUTED)

    for index, orientation in enumerate((0,90)):
        x = 58 + index*1015; y = 180
        draw.rounded_rectangle((x,y,x+970,y+780), radius=18, fill=PANEL, outline="#385061", width=2)
        label(draw, f"{orientation}°", (x+30,y+28), 28, CYAN, True)
        label(draw, "canonical source" if orientation == 0 else "deterministic geometry proxy", (x+30,y+72), 17, MUTED)
        desk = FURNITURE_0 if orientation == 0 else FURNITURE_90
        dx = x + (970-desk.width)//2
        dy = y + 146
        image.alpha_composite(desk, (dx,dy))
        label(draw, "white desktop / black monitor arm / black task chair", (x+30,y+650), 18, WHITE)
        label(draw, "matte plastic + laminate reading only — not a material-anchor decision", (x+30,y+688), 16, MUTED)
        # Deliberately outside the desk image: it communicates scale without
        # pretending that this provisional pose has been approved for the chair.
        sx, sy = x+700, y+670-SEATED.height
        image.alpha_composite(SEATED, (sx,sy))
        draw.rounded_rectangle((sx-11,sy-11,sx+SEATED.width+11,sy+SEATED.height+11), radius=10, outline="#536d80", width=2)
        label(draw, "provisional seated overlay", (x+650,y+713), 14, ORANGE)
        label(draw, "same source→runtime ratio", (x+650,y+735), 14, MUTED)

    label(draw, "r03 corrects r02's unwanted view drift and out-of-scale technical composition; it does not replace the need for final 0°/90° directional art.", (58,1018), 17, TEXT)
    REVIEW.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(REVIEW, quality=95)

def technical_sheet():
    W, H = 2100, 1160
    image = Image.new("RGBA", (W,H), BG); draw = ImageDraw.Draw(image)
    label(draw, "B — ANGULAR L-DESK / FOOTPRINT + SCALE CHECK", (58,38), 39, TEXT, True)
    label(draw, "REVIEW r03 · 3× inspection view; every tile, furniture, and character is enlarged by the same factor", (60,94), 20, MUTED)
    label(draw, "Logical source metric remains 64×32 px/tile · standing character remains 80 px head-to-foot at 1×", (60,126), 17, MUTED)

    for index, orientation in enumerate((0,90)):
        x = 58 + index*1015; y = 180
        draw.rounded_rectangle((x,y,x+970,y+850), radius=18, fill=PANEL, outline="#385061", width=2)
        size = "[2,1]" if orientation == 0 else "[1,2]"
        label(draw, f"{orientation}° · approved logical footprint {size}", (x+30,y+28), 25, GREEN, True)
        label(draw, "64×32 tile grid drawn at 3× for inspection", (x+30,y+68), 16, MUTED)
        ox, oy = x+480, y+540
        footprint_grid(draw, ox, oy, orientation)
        desk = FURNITURE_0 if orientation == 0 else FURNITURE_90
        # Center the visual source at the logical center.  The lower opaque edge
        # is its explicit provisional ground-contact candidate.
        origin = (1.0,0.5) if orientation == 0 else (0.5,1.0)
        cx, cy = iso(*origin, ox, oy)
        dx, dy = round(cx-desk.width/2), round(cy-desk.height+20)
        image.alpha_composite(desk, (dx,dy))
        # Origin / candidate ground-contact marker.
        draw.ellipse((cx-8,cy-8,cx+8,cy+8), outline=ORANGE, width=3)
        line(draw, [(cx-18,cy),(cx+18,cy)], ORANGE, 2); line(draw, [(cx,cy-18),(cx,cy+18)], ORANGE, 2)
        label(draw, "provisional origin / ground-contact candidate", (x+30,y+700), 16, ORANGE)
        label(draw, "not final Phaser origin", (x+30,y+728), 16, MUTED)
        # Standing scale reference stands behind/alongside the set, not at its seat.
        stx, sty = x+790, y+790-STANDING.height
        image.alpha_composite(STANDING, (stx,sty))
        line(draw, [(stx-12,sty),(stx-12,sty+STANDING.height)], ORANGE, 2)
        label(draw, "80 px at 1×", (stx-28,sty-26), 14, ORANGE)
        # The seated source uses a different, front-facing review pose.  Show it
        # beside the grid at its unmodified source-to-runtime scale instead of
        # covering the desk and implying a false final seated alignment.
        sx, sy = x+700, y+190
        draw.rounded_rectangle((sx-10,sy-10,sx+SEATED.width+10,sy+SEATED.height+10), radius=10, outline="#536d80", width=2)
        image.alpha_composite(SEATED, (sx,sy))
        label(draw, "seated scale reference", (sx-2,sy+SEATED.height+20), 14, ORANGE)
        label(draw, "not final placement", (sx-2,sy+SEATED.height+41), 14, MUTED)
        label(draw, "Seated reference uses standing source→runtime ratio; contact, hand reach and eye height remain review-only.", (x+30,y+794), 15, MUTED)

    label(draw, "Pass criterion shown: matching canonical geometry, approved 2×1 ↔ 1×2 footprint, and uniform 1×/3× scale.  Final bounds/contact require a selected form.", (58,1080), 17, TEXT)
    TECH.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(TECH, quality=95)

if __name__ == "__main__":
    review_sheet()
    technical_sheet()
