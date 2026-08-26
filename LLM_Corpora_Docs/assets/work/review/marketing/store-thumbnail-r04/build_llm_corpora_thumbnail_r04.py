"""Build the LLM CORPORA R04 store thumbnail from shipped game visuals.

The renderer deliberately avoids generated concept art and 3D gameplay imagery.
It reuses the title monitor asset, title-menu typography, UI theme colors, and the
icon geometry implemented in ``src/ui/UiIcon.ts``.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import math
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps


SCRIPT_PATH = Path(__file__).resolve()
DOCS_ROOT = SCRIPT_PATH.parents[5]
GAME_ROOT = (
    DOCS_ROOT.parent
    if (DOCS_ROOT.parent / "package.json").is_file()
    else DOCS_ROOT.parent / "LLM_Corpora"
)
SOURCE_MONITOR = GAME_ROOT / "public/assets/runtime/monitor-meta/r01/monitor-meta-room_2x.png"
OUTPUT_DIR = SCRIPT_PATH.parent
OUTPUT = OUTPUT_DIR / "llm-corpora-store-thumbnail-r04.jpg"
REVIEW_616 = OUTPUT_DIR / "previews/llm-corpora-store-thumbnail-r04-616x353.jpg"
REVIEW_320 = OUTPUT_DIR / "previews/llm-corpora-store-thumbnail-r04-320x180.jpg"

FINAL_SIZE = (1920, 1080)
SUPERSAMPLE = 2
WORK_SIZE = tuple(value * SUPERSAMPLE for value in FINAL_SIZE)

# The 2x monitor is 2560x1440. This crop keeps the real bezel while expanding
# the verified 1800x1012 screen aperture to roughly 88% of the final canvas.
MONITOR_CROP = (256, 144, 2304, 1296)
SCREEN = (116, 66, 1804, 1015)
# monitor-meta-r01's verified safe area transformed through MONITOR_CROP.
# All promotional text and system panels must stay inside this rectangle.
CONTENT_SAFE = (218, 142, 1702, 938)

COLORS = {
    "screen": "#030B11",
    "screen_top": "#0A2130",
    "chrome_950": "#0B1522",
    "chrome_900": "#101C2B",
    "chrome_800": "#17283A",
    "chrome_border": "#34485E",
    "title": "#D9F5FB",
    "text": "#DBE6F1",
    "muted": "#94A6B9",
    "cyan": "#38C8F4",
    "blue": "#2B6FA8",
    "blue_dark": "#215A8B",
    "green": "#2F8F62",
    "amber": "#BD8239",
}


@dataclass(frozen=True)
class Point:
    x: float
    y: float


def scaled(value: float) -> int:
    return round(value * SUPERSAMPLE)


def scaled_box(box: tuple[float, float, float, float]) -> tuple[int, int, int, int]:
    return tuple(scaled(value) for value in box)  # type: ignore[return-value]


def rgba(color: str, alpha: int = 255) -> tuple[int, int, int, int]:
    value = color.lstrip("#")
    return tuple(int(value[index : index + 2], 16) for index in (0, 2, 4)) + (alpha,)


def resolve_font(bold: bool, size: int, korean: bool = False) -> ImageFont.FreeTypeFont:
    windows_fonts = Path("C:/Windows/Fonts")
    candidates = (
        [windows_fonts / "malgunbd.ttf", windows_fonts / "segoeuib.ttf"]
        if korean and bold
        else [windows_fonts / "malgun.ttf", windows_fonts / "segoeui.ttf"]
        if korean
        else [windows_fonts / "segoeuib.ttf", windows_fonts / "arialbd.ttf"]
        if bold
        else [windows_fonts / "segoeui.ttf", windows_fonts / "arial.ttf"]
    )
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), scaled(size))
    raise FileNotFoundError(f"No suitable system font found in {windows_fonts}")


def tracking_width(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, tracking: float) -> float:
    widths = [draw.textlength(character, font=font) for character in text]
    return sum(widths) + scaled(tracking) * max(0, len(text) - 1)


def draw_tracking_text(
    draw: ImageDraw.ImageDraw,
    position: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: float,
) -> None:
    x = scaled(position[0])
    y = scaled(position[1])
    for character in text:
        draw.text((x, y), character, font=font, fill=fill, anchor="la")
        x += draw.textlength(character, font=font) + scaled(tracking)


def draw_glow_line(
    base: Image.Image,
    start: Point,
    end: Point,
    color: str,
    width: float = 5,
    glow_radius: float = 14,
) -> None:
    glow = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    coordinates = (scaled(start.x), scaled(start.y), scaled(end.x), scaled(end.y))
    glow_draw.line(coordinates, fill=rgba(color, 105), width=scaled(width * 2.2))
    glow = glow.filter(ImageFilter.GaussianBlur(scaled(glow_radius)))
    base.alpha_composite(glow)
    line = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    ImageDraw.Draw(line).line(coordinates, fill=rgba(color, 200), width=scaled(width))
    base.alpha_composite(line)


def draw_arrowhead(draw: ImageDraw.ImageDraw, start: Point, end: Point, color: str, size: float = 15) -> None:
    angle = math.atan2(end.y - start.y, end.x - start.x)
    tip = (scaled(end.x), scaled(end.y))
    wing_a = (
        scaled(end.x - size * math.cos(angle - math.pi / 6)),
        scaled(end.y - size * math.sin(angle - math.pi / 6)),
    )
    wing_b = (
        scaled(end.x - size * math.cos(angle + math.pi / 6)),
        scaled(end.y - size * math.sin(angle + math.pi / 6)),
    )
    draw.polygon((tip, wing_a, wing_b), fill=rgba(color, 230))


def draw_icon(draw: ImageDraw.ImageDraw, icon: str, center: Point, size: float, color: str) -> None:
    """Mirror the runtime line icons from src/ui/UiIcon.ts."""
    cx, cy = scaled(center.x), scaled(center.y)
    half = scaled(size / 2)
    line = max(scaled(1.4), scaled(size / 13))
    ink = rgba(color)

    def point(x: float, y: float) -> tuple[int, int]:
        return (cx + scaled(x), cy + scaled(y))

    if icon == "flask":
        draw.line((point(-size * 0.14, -size * 0.36), point(size * 0.14, -size * 0.36)), fill=ink, width=line)
        draw.line((point(-size * 0.08, -size * 0.36), point(-size * 0.08, -size * 0.08)), fill=ink, width=line)
        draw.line((point(size * 0.08, -size * 0.36), point(size * 0.08, -size * 0.08)), fill=ink, width=line)
        draw.line(
            (
                point(-size * 0.08, -size * 0.08),
                point(-size * 0.31, size * 0.335),
                point(size * 0.31, size * 0.335),
                point(size * 0.08, -size * 0.08),
            ),
            fill=ink,
            width=line,
            joint="curve",
        )
        draw.line((point(-size * 0.2, size * 0.14), point(size * 0.2, size * 0.14)), fill=ink, width=line)
        return

    if icon == "connected-nodes":
        radius = scaled(size * 0.13)
        nodes = [point(0, -size * 0.31), point(-size * 0.29, size * 0.275), point(size * 0.29, size * 0.275)]
        draw.line((point(0, -size * 0.18), point(-size * 0.24, size * 0.17)), fill=ink, width=line)
        draw.line((point(0, -size * 0.18), point(size * 0.24, size * 0.17)), fill=ink, width=line)
        for x, y in nodes:
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=ink, width=line)
        return

    if icon == "staff-group":
        heads = [
            (point(0, -size * 0.24), scaled(size * 0.15)),
            (point(-size * 0.25, -size * 0.10), scaled(size * 0.12)),
            (point(size * 0.25, -size * 0.10), scaled(size * 0.12)),
        ]
        for (x, y), radius in heads:
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=ink, width=line)
        draw.arc(scaled_box((center.x - size * 0.30, center.y, center.x + size * 0.30, center.y + size * 0.58)), 180, 360, fill=ink, width=line)
        draw.arc(scaled_box((center.x - size * 0.48, center.y + size * 0.07, center.x - size * 0.02, center.y + size * 0.52)), 180, 324, fill=ink, width=line)
        draw.arc(scaled_box((center.x + size * 0.02, center.y + size * 0.07, center.x + size * 0.48, center.y + size * 0.52)), 216, 360, fill=ink, width=line)
        return

    if icon == "server-rack":
        for offset in (-size * 0.28, 0, size * 0.28):
            box = (center.x - size * 0.36, center.y + offset - size * 0.12, center.x + size * 0.36, center.y + offset + size * 0.12)
            draw.rounded_rectangle(scaled_box(box), radius=scaled(3), outline=ink, width=line)
            dot = point(size * 0.25, offset)
            dot_radius = max(scaled(1), scaled(size * 0.035))
            draw.ellipse((dot[0] - dot_radius, dot[1] - dot_radius, dot[0] + dot_radius, dot[1] + dot_radius), fill=ink)
        return

    if icon == "bar-chart":
        draw.line((point(-size * 0.36, size * 0.325), point(-size * 0.36, -size * 0.325)), fill=ink, width=line)
        draw.line((point(-size * 0.36, size * 0.325), point(size * 0.36, size * 0.325)), fill=ink, width=line)
        for x, top, height in ((-0.24, 0.045, 0.28), (-0.05, -0.115, 0.44), (0.14, -0.275, 0.60)):
            draw.rectangle(scaled_box((center.x + size * x, center.y + size * top, center.x + size * (x + 0.18), center.y + size * (top + height))), outline=ink, width=line)
        return

    raise ValueError(f"Unsupported thumbnail icon: {icon}")


def add_radial_glow(base: Image.Image, center: Point, radius: float, color: str, alpha: int) -> None:
    glow = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(glow)
    draw.ellipse(
        scaled_box((center.x - radius * 0.5, center.y - radius * 0.5, center.x + radius * 0.5, center.y + radius * 0.5)),
        fill=rgba(color, alpha),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(scaled(radius * 0.42)))
    base.alpha_composite(glow)


def draw_node_card(
    base: Image.Image,
    box: tuple[float, float, float, float],
    icon: str,
    label: str,
    accent: str,
    detail: str,
) -> None:
    glow = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.rounded_rectangle(scaled_box(box), radius=scaled(24), outline=rgba(accent, 110), width=scaled(8))
    glow = glow.filter(ImageFilter.GaussianBlur(scaled(15)))
    base.alpha_composite(glow)

    layer = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.rounded_rectangle(scaled_box(box), radius=scaled(22), fill=rgba(COLORS["chrome_900"], 244), outline=rgba(accent, 210), width=scaled(3))
    x1, y1, x2, y2 = box
    compact = x2 - x1 < 270
    icon_tile_left = x1 + (18 if compact else 26)
    icon_tile_size = 90 if compact else 100
    icon_center = Point(icon_tile_left + icon_tile_size / 2, (y1 + y2) / 2 - 6)
    draw.rounded_rectangle(
        scaled_box((icon_tile_left, icon_center.y - icon_tile_size / 2, icon_tile_left + icon_tile_size, icon_center.y + icon_tile_size / 2)),
        radius=scaled(20),
        fill=rgba(accent, 34),
        outline=rgba(accent, 105),
        width=scaled(2),
    )
    draw_icon(draw, icon, icon_center, 64 if compact else 72, accent)
    detail_left = x1 + (120 if compact else 151)
    detail_right = x2 - 22
    preferred_font_size = 38 if len(label) <= 2 else 30
    font_size = preferred_font_size
    while font_size > 23:
        candidate = resolve_font(True, font_size, korean=True)
        if draw.textlength(label, font=candidate) <= scaled(detail_right - detail_left):
            break
        font_size -= 1
    font = resolve_font(True, font_size, korean=True)
    if draw.textlength(label, font=font) > scaled(detail_right - detail_left):
        raise ValueError(f"Node label '{label}' exceeds its card text column")
    draw.text((scaled(detail_left), scaled(y1 + 27)), label, font=font, fill=rgba(COLORS["text"]), anchor="la")

    if detail == "progress":
        bar = (detail_left, y2 - 30, detail_right, y2 - 17)
        draw.rounded_rectangle(scaled_box(bar), radius=scaled(7), fill=rgba(COLORS["chrome_950"], 255))
        fill = (bar[0], bar[1], bar[0] + (bar[2] - bar[0]) * 0.72, bar[3])
        draw.rounded_rectangle(scaled_box(fill), radius=scaled(7), fill=rgba(accent, 230))
    elif detail == "capacity":
        indicator_gap = 6
        indicator_width = (detail_right - detail_left - indicator_gap * 4) / 5
        for index in range(5):
            left = detail_left + index * (indicator_width + indicator_gap)
            draw.rounded_rectangle(
                scaled_box((left, y2 - 32, left + indicator_width, y2 - 16)),
                radius=scaled(4),
                fill=rgba(accent, 230 if index < 4 else 55),
            )
    elif detail == "trend":
        trend_width = detail_right - detail_left
        points = [
            (detail_left, y2 - 17),
            (detail_left + trend_width * 0.25, y2 - 29),
            (detail_left + trend_width * 0.5, y2 - 24),
            (detail_left + trend_width * 0.75, y2 - 45),
            (detail_right, y2 - 52),
        ]
        draw.line([(scaled(x), scaled(y)) for x, y in points], fill=rgba(accent, 235), width=scaled(5), joint="curve")
    base.alpha_composite(layer)


def assert_inside(outer: tuple[float, float, float, float], inner: tuple[float, float, float, float], label: str) -> None:
    if inner[0] < outer[0] or inner[1] < outer[1] or inner[2] > outer[2] or inner[3] > outer[3]:
        raise ValueError(f"{label} {inner} exceeds verified content safe area {outer}")


def build() -> Image.Image:
    core_box = (1102, 423, 1416, 737)
    core_footprint = (1086, 423, 1432, 737)
    research_box = (1030, 220, 1310, 371)
    server_box = (814, 754, 1094, 905)
    customer_box = (1430, 500, 1680, 660)
    plate = (224, 474, 806, 594)
    for label, box in (
        ("AI core", core_footprint),
        ("research node", research_box),
        ("server node", server_box),
        ("customer/revenue node", customer_box),
        ("genre plate", plate),
    ):
        assert_inside(CONTENT_SAFE, box, label)

    source = Image.open(SOURCE_MONITOR).convert("RGBA")
    frame = source.crop(MONITOR_CROP).resize(WORK_SIZE, Image.Resampling.LANCZOS)

    # Darken the physical housing slightly so the bright edge frames the screen
    # without competing with the title or core graphic.
    vignette = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    vignette_draw = ImageDraw.Draw(vignette)
    vignette_draw.rectangle((0, 0, *WORK_SIZE), fill=(5, 12, 18, 22))
    frame.alpha_composite(vignette)

    screen_layer = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    screen_draw = ImageDraw.Draw(screen_layer)
    screen_draw.rounded_rectangle(scaled_box(SCREEN), radius=scaled(14), fill=rgba(COLORS["screen"], 247), outline=rgba(COLORS["cyan"], 60), width=scaled(2))
    frame.alpha_composite(screen_layer)

    # A restrained grid and top wash continue the actual title-screen CRT language.
    # They live on a separate layer so their transparency blends with the dark
    # screen instead of replacing it and revealing the pale monitor glass.
    decor_layer = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    decor_draw = ImageDraw.Draw(decor_layer)
    left, top, right, bottom = SCREEN
    for x in range(190, 1780, 88):
        decor_draw.line((scaled(x), scaled(top + 1), scaled(x), scaled(bottom - 1)), fill=rgba(COLORS["cyan"], 8), width=scaled(1))
    for y in range(130, 990, 78):
        decor_draw.line((scaled(left + 1), scaled(y), scaled(right - 1), scaled(y)), fill=rgba(COLORS["cyan"], 8), width=scaled(1))
    decor_draw.rectangle(scaled_box((left + 1, top + 1, right - 1, top + 155)), fill=rgba(COLORS["screen_top"], 58))
    frame.alpha_composite(decor_layer)

    add_radial_glow(frame, Point(1259, 575), 470, COLORS["cyan"], 82)
    add_radial_glow(frame, Point(1340, 650), 280, COLORS["blue"], 48)

    # Connections sit behind every UI node. Their geometry is purpose-built for
    # the capsule, but their color and stroke language come from the game UI.
    connections = [
        (Point(1238, 371), Point(1238, 423)),
        (Point(1134, 686), Point(1080, 773)),
        (Point(1404, 580), Point(1430, 580)),
    ]
    for start, end in connections:
        draw_glow_line(frame, start, end, COLORS["cyan"], width=5.5, glow_radius=13)
    arrow_layer = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    arrow_draw = ImageDraw.Draw(arrow_layer)
    for start, end in connections:
        draw_arrowhead(arrow_draw, start, end, COLORS["cyan"], size=16)
    frame.alpha_composite(arrow_layer)

    # Hero AI core, based on the shipped connected-nodes icon.
    core_glow = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    core_glow_draw = ImageDraw.Draw(core_glow)
    core_glow_draw.rounded_rectangle(scaled_box(core_box), radius=scaled(42), outline=rgba(COLORS["cyan"], 150), width=scaled(13))
    core_glow = core_glow.filter(ImageFilter.GaussianBlur(scaled(24)))
    frame.alpha_composite(core_glow)

    core_layer = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    core_draw = ImageDraw.Draw(core_layer)
    core_draw.rounded_rectangle(scaled_box(core_box), radius=scaled(38), fill=rgba(COLORS["chrome_950"], 250), outline=rgba(COLORS["cyan"], 235), width=scaled(4))
    inner = (1130, 451, 1388, 709)
    core_draw.rounded_rectangle(scaled_box(inner), radius=scaled(30), fill=rgba(COLORS["chrome_800"], 238), outline=rgba(COLORS["blue"], 200), width=scaled(3))
    # Chip contacts make the central symbol read as compute, not an abstract dashboard.
    for offset in (475, 525, 575, 625, 675):
        core_draw.line((scaled(1086), scaled(offset), scaled(1102), scaled(offset)), fill=rgba(COLORS["cyan"], 190), width=scaled(7))
        core_draw.line((scaled(1416), scaled(offset), scaled(1432), scaled(offset)), fill=rgba(COLORS["cyan"], 190), width=scaled(7))
    draw_icon(core_draw, "connected-nodes", Point(1259, 557), 154, COLORS["cyan"])
    core_font = resolve_font(True, 38)
    if core_draw.textlength("LLM CORE", font=core_font) > scaled(inner[2] - inner[0] - 36):
        raise ValueError("LLM CORE label exceeds the inner core panel")
    core_draw.text((scaled(1259), scaled(647)), "LLM CORE", font=core_font, fill=rgba(COLORS["text"]), anchor="ma")
    frame.alpha_composite(core_layer)

    draw_node_card(frame, research_box, "flask", "연구", COLORS["blue"], "progress")
    draw_node_card(frame, server_box, "server-rack", "서버", COLORS["green"], "capacity")
    draw_node_card(frame, customer_box, "staff-group", "고객·매출", COLORS["amber"], "trend")

    typography = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    text_draw = ImageDraw.Draw(typography)
    title_font = resolve_font(True, 102)
    title_position = (220, 152)
    title_width = tracking_width(text_draw, "LLM CORPORA", title_font, tracking=7) / SUPERSAMPLE
    if title_position[0] + title_width > research_box[0] - 24:
        raise ValueError("LLM CORPORA does not keep the required clearance from the research node")
    draw_tracking_text(text_draw, title_position, "LLM CORPORA", title_font, rgba(COLORS["title"]), tracking=7)
    hook_font = resolve_font(True, 52, korean=True)
    text_draw.text((scaled(224), scaled(302)), "AI 기업 경영 시뮬레이션", font=hook_font, fill=rgba(COLORS["text"]), anchor="la")
    text_draw.rounded_rectangle(scaled_box((224, 388, 462, 396)), radius=scaled(4), fill=rgba(COLORS["cyan"], 240))
    text_draw.rounded_rectangle(scaled_box((480, 388, 610, 396)), radius=scaled(4), fill=rgba(COLORS["blue"], 175))

    # A single large genre plate replaces the former menu buttons and microcopy.
    text_draw.rounded_rectangle(scaled_box(plate), radius=scaled(22), fill=rgba(COLORS["blue_dark"], 226), outline=rgba(COLORS["cyan"], 170), width=scaled(3))
    plate_font = resolve_font(True, 40)
    plate_text_width = tracking_width(text_draw, "AI COMPANY TYCOON", plate_font, tracking=2.4) / SUPERSAMPLE
    if plate_text_width > plate[2] - plate[0] - 84:
        raise ValueError("AI COMPANY TYCOON exceeds its genre plate")
    draw_tracking_text(text_draw, (266, 507), "AI COMPANY TYCOON", plate_font, rgba(COLORS["title"]), tracking=2.4)
    frame.alpha_composite(typography)

    # Deterministic CRT finish derived from MonitorPresentation's spacing/static contract.
    crt = Image.new("RGBA", WORK_SIZE, (0, 0, 0, 0))
    crt_draw = ImageDraw.Draw(crt)
    for y in range(SCREEN[1] + 3, SCREEN[3], 6):
        crt_draw.line((scaled(SCREEN[0] + 2), scaled(y), scaled(SCREEN[2] - 2), scaled(y)), fill=(7, 16, 24, 24), width=scaled(1))
    generator = random.Random(0x4C4C4D)
    for _ in range(54):
        width = generator.randint(4, 78)
        height = 2 if generator.random() > 0.86 else 1
        x = generator.uniform(SCREEN[0] + 4, SCREEN[2] - width - 4)
        y = generator.uniform(SCREEN[1] + 4, SCREEN[3] - height - 4)
        color = COLORS["cyan"] if generator.random() > 0.78 else COLORS["title"]
        crt_draw.rectangle(scaled_box((x, y, x + width, y + height)), fill=rgba(color, generator.randint(7, 24)))
    crt_draw.rounded_rectangle(scaled_box((SCREEN[0] + 4, SCREEN[1] + 4, SCREEN[2] - 4, SCREEN[3] - 4)), radius=scaled(11), outline=rgba(COLORS["title"], 25), width=scaled(1))
    frame.alpha_composite(crt)

    final = frame.resize(FINAL_SIZE, Image.Resampling.LANCZOS).convert("RGB")
    return final


def save_outputs(final: Image.Image) -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    REVIEW_616.parent.mkdir(parents=True, exist_ok=True)
    final.save(OUTPUT, "JPEG", quality=94, optimize=True, progressive=True, subsampling=0)
    steam = ImageOps.fit(final, (616, 353), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    steam.save(REVIEW_616, "JPEG", quality=94, optimize=True, progressive=True, subsampling=0)
    compact = final.resize((320, 180), Image.Resampling.LANCZOS)
    compact.save(REVIEW_320, "JPEG", quality=94, optimize=True, progressive=True, subsampling=0)


if __name__ == "__main__":
    image = build()
    save_outputs(image)
    print(f"output={OUTPUT}")
    print(f"dimensions={image.width}x{image.height}")
    print(f"bytes={OUTPUT.stat().st_size}")
    print(f"review_616={REVIEW_616}")
    print(f"review_320={REVIEW_320}")
