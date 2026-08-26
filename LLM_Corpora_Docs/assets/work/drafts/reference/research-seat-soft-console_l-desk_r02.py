"""Deterministic review sheets for the revised B L-desk candidate."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work" / "drafts" / "reference" / "research-seat-soft-console_l-desk_r02_alpha.png"
POSE = ROOT / "work" / "drafts" / "reference" / "character-pose-anchor_r01_alpha.png"
FORM = ROOT / "references" / "characters" / "character_form_anchor_c_r01.png"
REVIEW = ROOT / "work" / "review" / "reference" / "research-seat-soft-console_l-desk_r02_review.png"
TECH = ROOT / "work" / "review" / "reference" / "research-seat-soft-console_l-desk_r02_technical.png"
FONT=Path(r"C:\Windows\Fonts\segoeui.ttf"); BOLD=Path(r"C:\Windows\Fonts\segoeuib.ttf")
BG="#101820"; PANEL="#17232e"; TEXT="#e7eef4"; MUTED="#aabac7"; GRID="#526778"; CYAN="#57c7dd"; GREEN="#69c78b"; ORANGE="#f0a85e"; WIRE="#b6c7d4"
RATIO=80/554

def ft(size,bold=False): return ImageFont.truetype(str(BOLD if bold else FONT),size)
def txt(d,s,xy,size=18,fill=TEXT,bold=False): d.text(xy,s,font=ft(size,bold),fill=fill)
def ln(d,pts,fill=WIRE,width=2): d.line(pts,fill=fill,width=width,joint="curve")
def iso(x,y,ox,oy): return round(ox+(x-y)*32),round(oy+(x+y)*16)

def source_views():
    source=Image.open(SOURCE).convert("RGBA")
    left=source.crop((0,0,source.width//2,source.height)); right=source.crop((source.width//2,0,source.width,source.height))
    return [part.crop(part.getbbox()) for part in (left,right)]

def sit():
    src=Image.open(POSE).convert("RGBA"); left=src.crop((0,0,src.width//2,src.height)); crop=left.crop(left.getbbox())
    return crop.resize((round(crop.width*RATIO),round(crop.height*RATIO)),Image.Resampling.LANCZOS)

VIEWS=source_views(); SIT=sit()

def scaled(image,maxsize):
    ratio=min(maxsize[0]/image.width,maxsize[1]/image.height)
    return image.resize((round(image.width*ratio),round(image.height*ratio)),Image.Resampling.LANCZOS)

def diamond(d,x,y,ox,oy,fill=None,outline=GRID,width=1):
    cx,cy=iso(x,y,ox,oy); ps=[(cx,cy-16),(cx+32,cy),(cx,cy+16),(cx-32,cy)]
    d.polygon(ps,fill=fill); ln(d,ps+[ps[0]],outline,width)

def review():
    W,H=2100,1050; img=Image.new("RGBA",(W,H),BG); d=ImageDraw.Draw(img)
    txt(d,"B · SOFT CONSOLE — ANGULAR L-DESK REVISION",(52,34),38,TEXT,True)
    txt(d,"REVIEW r02 · revised B candidate · open 90° L plan · provisional matte molded plastic",(54,86),21,MUTED)
    txt(d,"Occupancy remains approved: 0° [2, 1] · 90° [1, 2]. Form, material, final origin and seated pose remain unapproved.",(54,118),17,MUTED)
    for col,orient in enumerate((0,90)):
        x=52+col*1020; y=166; imgd=(x,y,x+970,y+780)
        d.rounded_rectangle(imgd,radius=15,fill=PANEL,outline="#334757",width=2)
        txt(d,f"{orient}°",(x+24,y+22),25,CYAN,True)
        txt(d,"open, angular internal L corner · plastic shell supports · low office chair",(x+24,y+59),17,MUTED)
        asset=scaled(VIEWS[col],(780,470)); ax=x+(800-asset.width)//2; ay=y+118+(470-asset.height)//2; img.alpha_composite(asset,(ax,ay))
        sx=x+770; sy=y+470-SIT.height
        d.rounded_rectangle((sx-10,sy-10,sx+SIT.width+10,sy+SIT.height+11),radius=9,fill="#1e3040",outline="#486070")
        img.alpha_composite(SIT,(sx,sy)); txt(d,"provisional seated overlay",(sx-2,y+680),14,ORANGE); txt(d,"same 80/554 scale",(sx-2,y+701),14,MUTED)
        txt(d,"Material reading: cool gray molded plastic with muted slate-blue trim; not material-anchor approval.",(x+24,y+735),15,MUTED)
    txt(d,"This revision only evaluates the revised B form. It does not approve the furniture anchor, origin, ground contact, seated pose, or runtime asset.",(52,1005),17,TEXT)
    REVIEW.parent.mkdir(parents=True,exist_ok=True); img.convert("RGB").save(REVIEW,quality=95)

def technical():
    W,H=2100,1060; img=Image.new("RGBA",(W,H),BG); d=ImageDraw.Draw(img)
    txt(d,"B · SOFT CONSOLE — ANGULAR L-DESK TECHNICAL CHECK",(52,34),37,TEXT,True)
    txt(d,"REVIEW r02 · deterministic tile overlay · origin candidates are not final Phaser origins",(54,86),20,MUTED)
    for col,orient in enumerate((0,90)):
        x=52+col*1020; y=145; d.rounded_rectangle((x,y,x+970,y+810),radius=15,fill=PANEL,outline="#334757",width=2)
        footprint=[(0,0),(1,0)] if orient==0 else [(0,0),(0,1)]
        txt(d,f"{orient}° · approved footprint " + ("[2, 1]" if orient==0 else "[1, 2]"),(x+24,y+22),24,GREEN,True)
        ox,oy=x+476,y+500
        for gy in range(-3,4):
            for gx in range(-3,5): diamond(d,gx,gy,ox,oy,fill="#22445d" if (gx,gy) in footprint else None,outline=CYAN if (gx,gy) in footprint else GRID,width=2 if (gx,gy) in footprint else 1)
        asset=scaled(VIEWS[col],(680,370)); ax=x+(700-asset.width)//2; ay=y+126+(370-asset.height)//2; img.alpha_composite(asset,(ax,ay))
        sx=x+420-SIT.width//2; sy=y+530-SIT.height; img.alpha_composite(SIT,(sx,sy))
        origin=(1,.5) if orient==0 else (.5,1); cx,cy=iso(*origin,ox,oy)
        d.ellipse((cx-6,cy-6,cx+6,cy+6),outline=ORANGE,width=2); ln(d,[(cx-14,cy),(cx+14,cy)],ORANGE,2); ln(d,[(cx,cy-14),(cx,cy+14)],ORANGE,2); txt(d,"origin candidate",(cx+17,cy-18),14,ORANGE)
        fx,fy=sx+SIT.width//2+12,sy+SIT.height-3; ln(d,[(fx-14,fy),(fx+19,fy)],ORANGE,2); txt(d,"feet",(fx+22,fy-10),14,ORANGE)
        hx,hy=sx+SIT.width-6,sy+round(SIT.height*.52); ln(d,[(hx,hy),(hx+42,hy-9)],ORANGE,2); txt(d,"hand reach",(hx+46,hy-20),14,ORANGE)
        ex,ey=sx+SIT.width//2,sy+round(SIT.height*.21); ln(d,[(ex,ey),(ex+55,ey)],GREEN,2); txt(d,"eye → monitor",(ex+59,ey-10),14,GREEN)
        txt(d,"candidate origin: " + ("[1.0, 0.5]" if orient==0 else "[0.5, 1.0]") + " — not final Phaser origin",(x+24,y+668),17,ORANGE)
        txt(d,"check: seat/hip · feet · knee room · elbow · hand-to-keyboard · monitor eye height",(x+24,y+705),16,MUTED)
        txt(d,"visual silhouette clearance and ground contact require final form selection and revalidation",(x+24,y+740),16,MUTED)
    txt(d,"No final furniture origin, ground contact, material, seated pose, or runtime asset is approved by this sheet.",(52,1014),17,TEXT)
    TECH.parent.mkdir(parents=True,exist_ok=True); img.convert("RGB").save(TECH,quality=95)

if __name__=="__main__": review(); technical()
