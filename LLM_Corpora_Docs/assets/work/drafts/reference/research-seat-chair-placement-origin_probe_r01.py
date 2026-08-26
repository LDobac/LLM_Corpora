"""Temporary deterministic coordinate probe for the corrected 0-degree chair alpha."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SRC=ROOT/"work/drafts/reference/research-seat-chair-style-reanchor_corrected-0deg_r02_alpha.png"
OUT=ROOT/"work/drafts/reference/research-seat-chair-placement-origin_probe_r01.png"
im=Image.open(SRC).convert("RGBA"); box=im.getchannel("A").getbbox(); assert box
crop=im.crop(box); scale=2
canvas=Image.new("RGBA",(crop.width*scale+360,crop.height*scale+100),(17,24,33,255))
large=crop.resize((crop.width*scale,crop.height*scale),Image.Resampling.NEAREST)
canvas.alpha_composite(large,(40,40)); d=ImageDraw.Draw(canvas)
font=ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf",16)
bold=ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf",18)
for x in range(0,crop.width+1,25):
 px=40+x*scale; col=(255,100,100,180) if x%100==0 else (100,180,220,90)
 d.line((px,40,px,40+crop.height*scale),fill=col,width=2 if x%100==0 else 1)
 if x%50==0:d.text((px+2,42),str(x),font=font,fill=(255,255,255))
for y in range(0,crop.height+1,25):
 py=40+y*scale; col=(255,100,100,180) if y%100==0 else (100,180,220,90)
 d.line((40,py,40+crop.width*scale,py),fill=col,width=2 if y%100==0 else 1)
 if y%50==0:d.text((42,py+2),str(y),font=font,fill=(255,255,255))
d.text((40+crop.width*scale+20,50),f"alpha crop {crop.size}",font=bold,fill=(239,244,247))
d.text((40+crop.width*scale+20,82),f"full bbox {box}",font=font,fill=(195,207,215))
canvas.convert("RGB").save(OUT)
print(OUT)
