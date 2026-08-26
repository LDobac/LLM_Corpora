"""Create the status-corrected approved axis-mapping record from review r02."""
from pathlib import Path
import hashlib
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
SOURCE = ROOT / "work/review/reference/research-seat-angular-l-desk_direction-conflict-diagnostic_r02.png"
OUT = ROOT / "work/approved/reference/research-seat-angular-l-desk_direction-axis-mapping_r01.png"

BG=(18,25,34); PANEL=(24,33,43); WHITE=(239,246,251); GREEN=(101,220,155); MUTED=(172,190,204)

def font(size,bold=False):
    candidates = [r"C:\Windows\Fonts\malgunbd.ttf",r"C:\Windows\Fonts\arialbd.ttf"] if bold else [r"C:\Windows\Fonts\malgun.ttf",r"C:\Windows\Fonts\arial.ttf"]
    for candidate in candidates:
        try: return ImageFont.truetype(candidate,size)
        except OSError: pass
    return ImageFont.load_default()

image=Image.open(SOURCE).convert("RGB")
d=ImageDraw.Draw(image)
d.rectangle((35,25,1100,62),fill=BG)
d.text((42,32),"RESEARCH-SEAT L-DESK — APPROVED DIRECTION AXIS MAPPING r01",font=font(28,True),fill=WHITE)
d.rectangle((650,62,1880,91),fill=BG)
d.text((665,68),"APPROVED: B/C vertical orientation corrected; approved planar coordinates unchanged",font=font(14,True),fill=GREEN)
d.rectangle((1305,122,1868,164),fill=(29,39,51))
d.text((1315,134),"PANEL C — APPROVED 0° ASSET AXIS",font=font(18,True),fill=WHITE)
d.rectangle((45,987,1865,1028),fill=PANEL)
d.text((55,997),"APPROVED AXIS ONLY: column [+32,-16], row [-32,-16]. 3D structure, material, origin and runtime asset remain unresolved.",font=font(14,True),fill=GREEN)
image.save(OUT,quality=95)
print(f"output={OUT}\nsha256={hashlib.sha256(OUT.read_bytes()).hexdigest().upper()}")
