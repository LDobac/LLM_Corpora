"""Deterministically compose furniture-form review and footprint technical sheets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work" / "drafts" / "reference" / "research-seat-furniture-form-anchor_r01_alpha.png"
POSE = ROOT / "work" / "drafts" / "reference" / "character-pose-anchor_r01_alpha.png"
FORM = ROOT / "references" / "characters" / "character_form_anchor_c_r01.png"
REVIEW = ROOT / "work" / "review" / "reference" / "research-seat-furniture-form-anchor_r01_review.png"
TECH = ROOT / "work" / "review" / "reference" / "research-seat-furniture-form-anchor_r01_technical.png"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")
BG = "#101820"; PANEL = "#17232e"; TEXT = "#e7eef4"; MUTED = "#aabac7"; GRID = "#526778"
CYAN = "#57c7dd"; GREEN = "#69c78b"; ORANGE = "#f0a85e"; RED = "#e77d7d"; WIRE = "#b6c7d4"
SOURCE_TO_RUNTIME = 80 / 554


def ft(size, bold=False): return ImageFont.truetype(str(BOLD if bold else FONT), size)
def text(d, s, xy, size=18, fill=TEXT, bold=False): d.text(xy, s, font=ft(size, bold), fill=fill)
def line(d, pts, fill=WIRE, width=2): d.line(pts, fill=fill, width=width, joint="curve")
def iso(x, y, ox, oy): return round(ox + (x-y)*32), round(oy + (x+y)*16)


def load_furniture():
    source = Image.open(SOURCE).convert("RGBA")
    cells = {}
    # Deliberate source bounds; generated studies straddle equal grid halves.
    bounds = {
        ("A", 0): (40, 25, 620, 350), ("A", 90): (610, 20, 1510, 350),
        ("B", 0): (40, 350, 650, 690), ("B", 90): (610, 345, 1510, 690),
        ("C", 0): (40, 675, 650, 1015), ("C", 90): (610, 670, 1515, 1015),
    }
    for key, bounds_px in bounds.items():
        region = source.crop(bounds_px)
        bbox = region.getbbox()
        cells[key] = region.crop(bbox)
    return cells


def seated():
    source = Image.open(POSE).convert("RGBA")
    left = source.crop((0, 0, source.width//2, source.height))
    crop = left.crop(left.getbbox())
    return crop.resize((round(crop.width*SOURCE_TO_RUNTIME), round(crop.height*SOURCE_TO_RUNTIME)), Image.Resampling.LANCZOS)


def standing():
    src = Image.open(FORM).convert("RGB").crop((48, 12, 352, 438))
    return src.resize((57, 80), Image.Resampling.LANCZOS)


FURNITURE = load_furniture(); SEATED = seated(); STANDING = standing()


def scaled_furniture(candidate, orient, max_size):
    image = FURNITURE[(candidate, orient)]
    ratio = min(max_size[0]/image.width, max_size[1]/image.height)
    return image.resize((round(image.width*ratio), round(image.height*ratio)), Image.Resampling.LANCZOS)


def chair_overlay(canvas, x, y):
    canvas.alpha_composite(SEATED, (x, y))


def render_review():
    W,H=2500,1480; canvas=Image.new("RGBA",(W,H),BG); d=ImageDraw.Draw(canvas)
    text(d,"RESEARCH SEAT SET — FURNITURE FORM CANDIDATES",(54,34),37,TEXT,True)
    text(d,"REVIEW r01 · A/B/C structure candidates · 0° and 90° pairs · no candidate is approved",(56,86),21,MUTED)
    text(d,"Neutral matte graphite / steel-blue only; material, final origin, seated pose and runtime assets remain unresolved.",(56,118),17,MUTED)
    candidates={"A":("Bridge Desk","thick bridge top · rounded side supports · detached chair"),"B":("Soft Console","open shallow wrap desk · side tech panel · low wide chair"),"C":("Modular Rail","horizontal rail · ordered cable duct · docked panel chair")}
    for row,c in enumerate(("A","B","C")):
        y=170+row*420
        d.rounded_rectangle((54,y,2446,y+385),radius=14,fill=PANEL,outline="#334757",width=2)
        title,desc=candidates[c]
        text(d,f"{c} · {title}",(78,y+24),26,TEXT,True); text(d,desc,(78,y+61),17,MUTED)
        for col,o in enumerate((0,90)):
            px=330+col*1020
            text(d,f"{o}°",(px,y+24),20,CYAN,True)
            asset=scaled_furniture(c,o,(600,245))
            ax=px+(610-asset.width)//2; ay=y+104+(245-asset.height)//2
            canvas.alpha_composite(asset,(ax,ay))
            # Existing seated pose, deterministic and visibly separate from the empty-form study.
            ox=px+688; oy=y+235-SEATED.height
            d.rounded_rectangle((ox-11,oy-11,ox+SEATED.width+11,oy+SEATED.height+12),radius=9,fill="#1e3040",outline="#486070")
            chair_overlay(canvas,ox,oy)
            text(d,"provisional seated overlay",(ox-4,y+350),14,ORANGE)
            text(d,"same 80/554 scale",(ox-4,y+369),14,MUTED)
    text(d,"Overlay is a review-only sit-idle source. It does not approve the seated pose, contact geometry, origin, or furniture design.",(56,1440),17,TEXT)
    REVIEW.parent.mkdir(parents=True,exist_ok=True); canvas.convert("RGB").save(REVIEW,quality=95)


def diamond(d,x,y,ox,oy,fill=None,outline=GRID,width=1):
    cx,cy=iso(x,y,ox,oy); pts=[(cx,cy-16),(cx+32,cy),(cx,cy+16),(cx-32,cy)]
    d.polygon(pts,fill=fill); line(d,pts+[pts[0]],outline,width)
    return pts


def technical_panel(canvas,d,x0,y0,candidate,orient):
    pw,ph=600,580; d.rounded_rectangle((x0,y0,x0+pw,y0+ph),radius=13,fill=PANEL,outline="#334757",width=2)
    names={"A":"Bridge Desk","B":"Soft Console","C":"Modular Rail"}
    text(d,f"{candidate} · {names[candidate]}",(x0+20,y0+18),24,TEXT,True)
    footprint=[(0,0),(1,0)] if orient==0 else [(0,0),(0,1)]
    text(d,f"{orient}° · approved footprint " + ("[2, 1]" if orient==0 else "[1, 2]"),(x0+20,y0+52),17,GREEN)
    ox,oy=x0+285,y0+286
    for gy in range(-2,3):
        for gx in range(-2,4): diamond(d,gx,gy,ox,oy,fill="#22445d" if (gx,gy) in footprint else None,outline=CYAN if (gx,gy) in footprint else GRID,width=2 if (gx,gy) in footprint else 1)
    origin=(1.0,.5) if orient==0 else (.5,1.0); cx,cy=iso(*origin,ox,oy)
    d.ellipse((cx-6,cy-6,cx+6,cy+6),outline=ORANGE,width=2); line(d,[(cx-13,cy),(cx+13,cy)],ORANGE,2); line(d,[(cx,cy-13),(cx,cy+13)],ORANGE,2)
    text(d,"origin candidate",(cx+14,cy-18),13,ORANGE)
    asset=scaled_furniture(candidate,orient,(370,185))
    ax=x0+100+(390-asset.width)//2; ay=y0+116+(185-asset.height)//2
    canvas.alpha_composite(asset,(ax,ay))
    # seated overlay keeps source-to-runtime scale; guides are only validation points.
    sx=x0+263-SEATED.width//2; sy=y0+294-SEATED.height
    chair_overlay(canvas,sx,sy)
    fx,fy=sx+SEATED.width//2+14,sy+SEATED.height-3
    line(d,[(fx-13,fy),(fx+20,fy)],ORANGE,2); text(d,"feet",(fx+23,fy-10),13,ORANGE)
    hx,hy=sx+SEATED.width-5,sy+round(SEATED.height*.52)
    line(d,[(hx,hy),(hx+36,hy-8)],ORANGE,2); text(d,"hand reach",(hx+40,hy-20),13,ORANGE)
    ex,ey=sx+SEATED.width//2,sy+round(SEATED.height*.21)
    line(d,[(ex,ey),(ex+48,ey)],GREEN,2); text(d,"eye → monitor",(ex+52,ey-10),13,GREEN)
    text(d,"origin: " + ("[1.0, 0.5]" if orient==0 else "[0.5, 1.0]") + " candidate only",(x0+20,y0+442),16,ORANGE)
    text(d,"seated overlay: same 80/554 source→runtime scale",(x0+20,y0+471),15,MUTED)
    text(d,"check: seat / hip · feet · knee room · elbow · hand · eye",(x0+20,y0+503),15,MUTED)
    text(d,"visual footprint must be rechecked after final form selection",(x0+20,y0+533),14,MUTED)


def render_technical():
    W,H=2500,1380; canvas=Image.new("RGBA",(W,H),BG); d=ImageDraw.Draw(canvas)
    text(d,"RESEARCH SEAT SET — FORM CANDIDATE TECHNICAL CHECK",(54,34),36,TEXT,True)
    text(d,"REVIEW r01 · approved logical occupancy only: 0° [2, 1] · 90° [1, 2] · candidate origin ≠ final Phaser origin",(56,85),20,MUTED)
    text(d,"Tiles and guides are deterministic overlays. Furniture geometry is an ImageGen candidate and remains unapproved.",(56,116),17,MUTED)
    for row,c in enumerate(("A","B","C")):
        for col,o in enumerate((0,90)):
            technical_panel(canvas,d,54+col*1225,164+row*390,c,o)
    # Approved standing reference at 80px helps compare overlay scale without treating direction review as approved.
    x,y=2310,1220; d.rounded_rectangle((x-14,y-14,x+82,y+118),radius=9,fill="#1f3040",outline="#486070")
    canvas.paste(STANDING,(x,y),None); text(d,"approved C",(x-4,y+84),14,TEXT); text(d,"standing 80px",(x-4,y+103),14,MUTED)
    text(d,"No final furniture origin, ground contact, material, seated pose, or runtime asset is approved by this sheet.",(54,1338),17,TEXT)
    TECH.parent.mkdir(parents=True,exist_ok=True); canvas.convert("RGB").save(TECH,quality=95)


if __name__=="__main__":
    render_review(); render_technical()
