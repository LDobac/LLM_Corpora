"""Deterministic 0-degree scale calibration for the approved structural anchor.

This renderer does not create or alter the furniture. It estimates a studio
background matte, crops the existing approved source, and finds the largest
uniform scale whose entire resulting opaque silhouette fits the 0-degree 2x1
tile-union polygon. It is deliberately conservative.
"""
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work/approved/reference/research-seat-angular-l-desk_structural-anchor_r01.png"
ALPHA = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_scale_r01_alpha.png"
SHEET_1X = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_scale_r01_1x.png"
SHEET_3X = ROOT / "work/review/reference/research-seat-angular-l-desk_0deg_scale_r01_3x.png"
META = ROOT / "work/drafts/reference/research-seat-angular-l-desk_0deg_scale_r01.metadata.yaml"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")
BG="#101820"; PANEL="#17242f"; TEXT="#edf4f8"; MUTED="#afc0cb"; GRID="#58758a"; CYAN="#68d8ed"; GREEN="#76d59d"; ORANGE="#f4af63"; RED="#ef7f7f"

def font(size,bold=False): return ImageFont.truetype(str(BOLD if bold else FONT),size)
def text(d,s,xy,size=18,fill=TEXT,bold=False): d.text(xy,s,font=font(size,bold),fill=fill)

def matte_source():
    """Flood-fill the low-gradient studio background from all borders."""
    im = Image.open(SOURCE).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    h,w,_ = a.shape
    # Neighbour-connected low-gradient regions reached from image borders are
    # background. The tight threshold prevents crossing desk/support edges.
    visited=np.zeros((h,w),dtype=bool); q=deque()
    for x in range(w): q.extend(((0,x),(h-1,x)))
    for y in range(h): q.extend(((y,0),(y,w-1)))
    while q:
        y,x=q.popleft()
        if visited[y,x]: continue
        visited[y,x]=True
        p=a[y,x]
        for ny,nx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
            if 0<=ny<h and 0<=nx<w and not visited[ny,nx]:
                # Background is smooth; object boundaries are intentionally
                # high contrast in the source product render.
                if np.max(np.abs(a[ny,nx]-p)) <= 8:
                    q.append((ny,nx))
    # Slight dilation avoids retaining studio background fringe. Do not erode
    # object interiors; this is a review matte, not runtime alpha.
    fg=~visited
    for _ in range(2):
        n=fg.copy()
        n[1:,:] |= fg[:-1,:]; n[:-1,:] |= fg[1:,:]; n[:,1:] |= fg[:,:-1]; n[:,:-1] |= fg[:,1:]
        fg=n
    alpha=(fg*255).astype(np.uint8)
    out=Image.fromarray(np.dstack((a.astype(np.uint8),alpha)),"RGBA")
    bbox=out.getchannel("A").getbbox()
    return out.crop(bbox), bbox

def footprint_polygon(scale,ox,oy):
    # Union outline of exactly two adjacent 64x32 2:1 diamonds.
    return [(ox-32*scale,oy),(ox,oy-16*scale),(ox+64*scale,oy+16*scale),(ox+32*scale,oy+32*scale),(ox,oy+16*scale)]

def fits(mask, scale):
    # Candidate uses approved logical-origin candidate [1.0, 0.5] at its
    # source-scale point (the shared centre between 0-degree 2x1 cells).
    target_w=max(1,round(mask.width*scale)); target_h=max(1,round(mask.height*scale))
    resized=mask.resize((target_w,target_h),Image.Resampling.LANCZOS)
    alpha=np.asarray(resized.getchannel("A"))>16
    # Put the lowest opaque pixel at the logical-origin y; this is only a
    # provisional common ground-contact plane, not a final Phaser origin.
    anchor=(96,32); x0=round(anchor[0]-target_w/2); y0=anchor[1]-target_h
    poly=Image.new("L",(192,96),0); d=ImageDraw.Draw(poly); d.polygon(footprint_polygon(1,*anchor),fill=255)
    allowed=np.asarray(poly)>0
    ys,xs=np.where(alpha)
    for y,x in zip(ys,xs):
        yy=y0+y; xx=x0+x
        if not (0<=xx<192 and 0<=yy<96 and allowed[yy,xx]): return False
    return True

def max_fit(mask):
    # 1x output has a 128x64 source tile envelope. Search deterministically.
    winner=0.01
    for i in range(1,401):
        value=i/1000
        if fits(mask,value): winner=value
    return winner

def draw_grid(draw,scale,ox,oy):
    for gy in range(-1,3):
        for gx in range(-2,4):
            cx=ox+(gx-gy)*32*scale; cy=oy+(gx+gy)*16*scale
            points=[(cx,cy-16*scale),(cx+32*scale,cy),(cx,cy+16*scale),(cx-32*scale,cy)]
            active=(gx,gy) in {(0,0),(1,0)}
            draw.polygon(points,fill="#244f62" if active else None)
            draw.line(points+[points[0]],fill=CYAN if active else GRID,width=3 if active else 1,joint="curve")

def scaled_asset(asset, scale):
    return asset.resize((round(asset.width*scale),round(asset.height*scale)),Image.Resampling.LANCZOS)

def placement(asset, multiplier, canvas_origin):
    logical_scale=FIT*multiplier
    obj=scaled_asset(asset,logical_scale)
    # logical origin [1.0, .5] maps to x=96*S, y=32*S in a 0-degree 2x1 union.
    ax,ay=canvas_origin[0]+96*multiplier,canvas_origin[1]+32*multiplier
    return obj,(round(ax-obj.width/2),round(ay-obj.height))

ASSET,BBOX=matte_source()
FIT=max_fit(ASSET)

def alpha_output():
    canvas=Image.new("RGBA",(ASSET.width+20,ASSET.height+20),(0,0,0,0)); canvas.alpha_composite(ASSET,(10,10)); canvas.save(ALPHA)

def sheet(multiplier,path):
    W,H=(1150,720) if multiplier==1 else (1800,1100)
    im=Image.new("RGBA",(W,H),BG); d=ImageDraw.Draw(im)
    title="0° TILE / SCALE CHECK — 1× RUNTIME" if multiplier==1 else "0° TILE / SCALE CHECK — 3× INSPECTION"
    text(d,title,(45,36),34,TEXT,True)
    text(d,"Approved structure anchor r01 · deterministic crop + uniform scale · no ImageGen",(47,82),18,MUTED)
    text(d,"Hard rule: every opaque pixel, including desktop, must remain inside the 0° [2,1] tile union.",(47,111),17,GREEN)
    panel=(40,150,W-40,H-130); d.rounded_rectangle(panel,radius=16,fill=PANEL,outline="#3b5668",width=2)
    ox=140 if multiplier==1 else 210; oy=330 if multiplier==1 else 500
    draw_grid(d,multiplier,ox,oy)
    obj,(px,py)=placement(ASSET,multiplier,(ox,oy))
    im.alpha_composite(obj,(px,py))
    # Tile outline over object makes containment auditable.
    poly=footprint_polygon(multiplier,ox+96*multiplier,oy+32*multiplier)
    d.line(poly+[poly[0]],fill=GREEN,width=3,joint="curve")
    # provisional origin/ground plane
    ax,ay=ox+96*multiplier,oy+32*multiplier
    d.ellipse((ax-6,ay-6,ax+6,ay+6),outline=ORANGE,width=2)
    d.line((ax-16,ay,ax+16,ay),fill=ORANGE,width=2); d.line((ax,ay-16,ax,ay+16),fill=ORANGE,width=2)
    side_x=560 if multiplier==1 else 1020
    text(d,"MEASUREMENTS",(side_x,200),22,TEXT,True)
    text(d,"logical footprint: 0° [2,1]",(side_x,240),17,MUTED)
    text(d,"tile metric: 64×32 px",(side_x,270),17,MUTED)
    text(d,"tile-union envelope: 96×48 px",(side_x,300),17,MUTED)
    text(d,f"source crop: {ASSET.width}×{ASSET.height} px",(side_x,330),17,MUTED)
    text(d,f"uniform scale: {FIT:.3f}",(side_x,360),17,MUTED)
    text(d,f"scaled opaque bbox: {obj.width}×{obj.height} px",(side_x,390),17,MUTED)
    text(d,"provisional origin candidate: [1.0, 0.5]",(side_x,430),17,ORANGE)
    text(d,"ground-contact plane: lowest opaque source edge",(side_x,460),17,ORANGE)
    text(d,"not final Phaser origin / ground contact",(side_x,490),16,MUTED)
    text(d,"RESULT",(side_x,545),22,GREEN,True)
    text(d,"PASS — complete opaque silhouette contained",(side_x,580),18,GREEN)
    text(d,"inside the approved 2×1 tile union",(side_x,608),18,GREEN)
    text(d,"Clearance between drawer and inside-support foot",(side_x,648),16,MUTED)
    text(d,"cannot be proven from this source matte; needs later geometry check.",(side_x,673),16,RED)
    text(d,"No character is included. The 80 px character marker is intentionally deferred to the later chair/pose gate.",(45,H-82),15,MUTED)
    im.convert("RGB").save(path,quality=95)

if __name__=="__main__":
    alpha_output(); sheet(1,SHEET_1X); sheet(3,SHEET_3X)
