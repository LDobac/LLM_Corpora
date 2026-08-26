"""r04 deterministic structural blockout — deliberately no ImageGen output.

The one component definition below is the only geometry source.  Both
orientations use the same component IDs and the same rotation transform.
"""
from __future__ import annotations
from pathlib import Path
from math import hypot
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
OUT = ROOT / "work/drafts/reference/research-seat-angular-l-desk_structure_r04.png"
CHARACTER = ROOT / "work/drafts/reference/character-pose-anchor_r01_alpha.png"
FONT = Path(r"C:\Windows\Fonts\segoeui.ttf")
BOLD = Path(r"C:\Windows\Fonts\segoeuib.ttf")

S = 3                       # inspection multiplier; logical tile stays 64 x 32 at 1x
TOP_H = 105                 # 35 px at 1x; only a structural blockout measure
TOP_THICKNESS = 12
BG = "#101820"; PANEL = "#17242f"; TEXT = "#eef4f8"; MUTED = "#aec0cd"
GRID = "#527087"; CYAN = "#62d6ec"; GREEN = "#78d29a"; ORANGE = "#f3af64"
WHITE = "#edf1f3"; WHITE_SIDE = "#bfcad0"; BLACK = "#151d23"; BLACK_LITE = "#2d3942"

# All positions are in the 0-degree 2 x 1 logical plan.  Supports are at the
# three exposed tabletop corners; the floor-standing drawer module is the
# fourth structural support.  No component is optional.
TABLETOP_L = [(0.04,0.04),(1.96,0.04),(1.96,0.48),(0.86,0.48),(0.86,0.96),(0.04,0.96)]
T_LEGS = {
    "leg-left-rear": (0.18, 0.18),
    "leg-right-rear": (1.78, 0.18),
    "leg-left-return": (0.18, 0.80),
}
DRAWER = (1.66, 0.08, 1.92, 0.40)
CHAIR = (1.24, 0.70)
MONITOR = (1.15, 0.21)
PARTS = {
    "tabletop": ["tabletop-white-L"],
    "t_leg": list(T_LEGS),
    "drawer": ["drawer-module-white-floor-standing"],
    "monitor": ["monitor-black"],
    "monitor_arm": ["monitor-arm-black-articulated"],
    "chair": ["chair-black-five-caster"],
}
EXPECTED = {"tabletop": 1, "t_leg": 3, "drawer": 1, "monitor": 1, "monitor_arm": 1, "chair": 1}
CONNECTIONS = {
    "tabletop-white-L": ["leg-left-rear", "leg-right-rear", "leg-left-return", "drawer-module-white-floor-standing", "monitor-arm-black-articulated"],
    "monitor-arm-black-articulated": ["monitor-black"],
    "chair-black-five-caster": [],
}
EXPECTED_CONNECTIONS = {
    "tabletop-white-L": ["leg-left-rear", "leg-right-rear", "leg-left-return", "drawer-module-white-floor-standing", "monitor-arm-black-articulated"],
    "monitor-arm-black-articulated": ["monitor-black"],
    "chair-black-five-caster": [],
}

def ft(size, bold=False): return ImageFont.truetype(str(BOLD if bold else FONT), size)
def text(d, value, xy, size=18, fill=TEXT, bold=False): d.text(xy, value, font=ft(size,bold), fill=fill)
def transform(point, orientation):
    x, y = point
    return (x, y) if orientation == 0 else (1-y, x)
def project(point, z, origin, orientation):
    x, y = transform(point, orientation)
    return (round(origin[0] + (x-y)*32*S), round(origin[1] + (x+y)*16*S - z))
def line(d, points, fill, width=2): d.line(points, fill=fill, width=width, joint="curve")
def draw_grid(d, origin, orientation):
    active = {(0,0),(1,0)} if orientation == 0 else {(0,0),(0,1)}
    for y in range(-2,4):
        for x in range(-3,4):
            cx,cy = project((x,y),0,origin,orientation=0)
            halfw,halfh=32*S,16*S
            points=[(cx,cy-halfh),(cx+halfw,cy),(cx,cy+halfh),(cx-halfw,cy)]
            hit=(x,y) in active
            d.polygon(points, fill="#244e61" if hit else None)
            line(d,points+[points[0]], CYAN if hit else GRID, 3 if hit else 1)
def prism(d, points, low, high, origin, orientation, top, side):
    bottom=[project(p,low,origin,orientation) for p in points]
    upper=[project(p,high,origin,orientation) for p in points]
    for i in range(len(points)):
        j=(i+1)%len(points)
        d.polygon([bottom[i],bottom[j],upper[j],upper[i]],fill=side)
    d.polygon(upper,fill=top)
    line(d,upper+[upper[0]], BLACK_LITE,1)
def rect(x0,y0,x1,y1): return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def t_leg(d, point, origin, orientation):
    x,y=point
    # Floor foot, column, and a short underside connector: a fully connected T.
    prism(d,rect(x-.045,y-.22,x+.045,y+.22),0,5,origin,orientation,BLACK_LITE,BLACK)
    prism(d,rect(x-.040,y-.040,x+.040,y+.040),0,TOP_H-TOP_THICKNESS,origin,orientation,BLACK_LITE,BLACK)
    prism(d,rect(x-.14,y-.045,x+.14,y+.045),TOP_H-TOP_THICKNESS-3,TOP_H-TOP_THICKNESS+2,origin,orientation,BLACK_LITE,BLACK)
def drawer_module(d, origin, orientation):
    x0,y0,x1,y1=DRAWER
    prism(d,rect(x0,y0,x1,y1),0,TOP_H-TOP_THICKNESS,origin,orientation,WHITE,WHITE_SIDE)
    # Two clear drawer seams, still purely structural / non-material detail.
    for fraction in (.36,.68):
        a=project((x0+0.02,y1-0.01),fraction*(TOP_H-TOP_THICKNESS),origin,orientation)
        b=project((x1-0.02,y1-0.01),fraction*(TOP_H-TOP_THICKNESS),origin,orientation)
        line(d,[a,b],"#7d8b94",1)
def chair(d, origin, orientation):
    x,y=CHAIR
    # Five-caster base expressed as five deterministic spokes around the seat.
    center=project((x,y),0,origin,orientation)
    for dx,dy in ((.20,0),(-.20,0),(0,.20),(0,-.20),(.14,-.14)):
        end=project((x+dx,y+dy),0,origin,orientation)
        line(d,[center,end],BLACK_LITE,4)
        d.ellipse((end[0]-5,end[1]-5,end[0]+5,end[1]+5),fill=BLACK)
    prism(d,rect(x-.17,y-.16,x+.17,y+.16),45,59,origin,orientation,BLACK_LITE,BLACK)
    prism(d,rect(x-.16,y+.09,x+.16,y+.16),58,105,origin,orientation,BLACK_LITE,BLACK)
def monitor(d, origin, orientation):
    x,y=MONITOR
    # Arm is two physical black links, then one monitor; neither is duplicated on rotation.
    base=project((x+.22,y),TOP_H,origin,orientation)
    elbow=project((x+.12,y),TOP_H+30,origin,orientation)
    joint=project((x,y),TOP_H+48,origin,orientation)
    line(d,[base,elbow,joint],BLACK,8)
    d.ellipse((elbow[0]-6,elbow[1]-6,elbow[0]+6,elbow[1]+6),fill=BLACK_LITE)
    prism(d,rect(x-.24,y-.035,x+.16,y+.035),TOP_H+48,TOP_H+83,origin,orientation,BLACK,BLACK_LITE)
def tabletop(d, origin, orientation): prism(d,TABLETOP_L,TOP_H-TOP_THICKNESS,TOP_H,origin,orientation,WHITE,WHITE_SIDE)
def approved_seated_overlay():
    source=Image.open(CHARACTER).convert("RGBA")
    # The right-side pose has the same C-form researcher without the legacy cube;
    # crop deliberately excludes the wide guide frame before runtime scaling.
    half=source.crop((source.width//2,0,source.width,source.height))
    figure=half.crop((110,150,500,850))
    alpha=figure.getchannel("A")
    bbox=alpha.getbbox()
    figure=figure.crop(bbox)
    scale=(80/554)*S
    return figure.resize((round(figure.width*scale),round(figure.height*scale)),Image.Resampling.LANCZOS)
SEATED=approved_seated_overlay()

def validate():
    assert {key:len(value) for key,value in PARTS.items()} == EXPECTED, "component-count-change"
    assert CONNECTIONS == EXPECTED_CONNECTIONS, "connection-graph-change"
    assert all(0<=x<=2 and 0<=y<=1 for x,y in TABLETOP_L), "tabletop-outside-2x1"
    for orientation, expected_bound in ((0,(2,1)),(90,(1,2))):
        rotated=[transform(point,orientation) for point in TABLETOP_L]
        assert min(x for x,y in rotated)>=0 and min(y for x,y in rotated)>=0, "negative-footprint-bound"
        assert max(x for x,y in rotated)<=expected_bound[0] and max(y for x,y in rotated)<=expected_bound[1], "footprint-overrun"
    for point in [*T_LEGS.values(), CHAIR, MONITOR]:
        assert 0<=point[0]<=2 and 0<=point[1]<=1, "component-outside-footprint"
    x0,y0,x1,y1=DRAWER
    assert 0<=x0<x1<=2 and 0<=y0<y1<=1, "drawer-outside-footprint"
    return "PASS: fixed component count and connection graph; all transforms remain in approved footprints."

def panel(image, x, orientation):
    d=ImageDraw.Draw(image); y=180
    d.rounded_rectangle((x,y,x+970,y+830),radius=18,fill=PANEL,outline="#3a5263",width=2)
    footprint="[2,1]" if orientation==0 else "[1,2]"
    text(d,f"{orientation}° · same structural source · {footprint}",(x+28,y+28),25,GREEN,True)
    text(d,"no generated material art — deterministic blockout only",(x+28,y+68),16,MUTED)
    origin=(x+430,y+590)
    draw_grid(d,origin,orientation)
    for point in T_LEGS.values(): t_leg(d,point,origin,orientation)
    drawer_module(d,origin,orientation)
    chair(d,origin,orientation)
    tabletop(d,origin,orientation)
    monitor(d,origin,orientation)
    # Approved C form, at the chair's actual plan coordinate. The visual pose is
    # review-only; its image is not regenerated or re-proportioned.
    chair_screen=project(CHAIR,0,origin,orientation)
    px=round(chair_screen[0]-SEATED.width*.47); py=round(chair_screen[1]-SEATED.height-20)
    image.alpha_composite(SEATED,(px,py))
    d.ellipse((chair_screen[0]-8,chair_screen[1]-8,chair_screen[0]+8,chair_screen[1]+8),outline=ORANGE,width=3)
    line(d,[(chair_screen[0]-18,chair_screen[1]),(chair_screen[0]+18,chair_screen[1])],ORANGE,2)
    line(d,[(chair_screen[0],chair_screen[1]-18),(chair_screen[0],chair_screen[1]+18)],ORANGE,2)
    text(d,"actual chair plan anchor",(x+28,y+708),16,ORANGE)
    text(d,"character overlay: knee / feet / hands / eye-line require later posed validation",(x+28,y+738),15,MUTED)
    text(d,"supports: 3 black T legs + 1 white floor-standing drawer module",(x+28,y+774),15,WHITE)

def render():
    result=validate()
    image=Image.new("RGBA",(2100,1300),BG); d=ImageDraw.Draw(image)
    text(d,"B — ANGULAR L-DESK / DETERMINISTIC STRUCTURAL BLOCKOUT",(58,38),39,TEXT,True)
    text(d,"DRAFT r04 · fixed bill of materials; a part addition, deletion, or connection change fails validation and is rejected.",(60,94),19,MUTED)
    text(d,"Source metric 64×32px/tile · inspection multiplier 3× · character reference 80px standing at 1× · no ImageGen used.",(60,126),17,MUTED)
    panel(image,58,0); panel(image,1073,90)
    text(d,"FIXED COMPONENT LIST",(58,1045),18,WHITE,True)
    text(d,"1 white L tabletop · 3 black T legs · 1 white floor-standing drawer module · 1 monitor · 1 black articulated arm · 1 black five-caster chair",(58,1074),16,TEXT)
    text(d,"CONNECTION GRAPH",(58,1112),18,WHITE,True)
    text(d,"tabletop underside → T1 [0.18,0.18], T2 [1.78,0.18], T3 [0.18,0.80], drawer D1 [1.66..1.92,0.08..0.40] → floor",(58,1142),16,TEXT)
    text(d,"tabletop → articulated arm → monitor; chair is a separate movable component at plan anchor [1.24,0.70]. Any count or graph change raises a rejected validation result.",(58,1170),16,TEXT)
    text(d,result,(58,1212),16,GREEN)
    text(d,"Status: draft only. Passing this structure check does not approve furniture form, material, final origin, seated pose, or runtime art.",(58,1242),16,TEXT)
    OUT.parent.mkdir(parents=True,exist_ok=True); image.convert("RGB").save(OUT,quality=95)

if __name__=="__main__": render()
