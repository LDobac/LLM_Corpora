from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[2]
THUMBNAIL_DIR = ROOT / "public/assets/runtime/character/appearance-pool/r01/thumbnails"
OUTPUT = ROOT / "public/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.review.png"
PROFILES = (
    ("founder-kang-dohyeon", "강도현 · 창업자"),
    ("researcher-seo-yuna", "서윤아"),
    ("researcher-han-jimin", "한지민"),
    ("researcher-oh-minseo", "오민서"),
    ("researcher-kim-taeo", "김태오"),
    ("researcher-park-junho", "박준호"),
    ("researcher-lee-doyun", "이도윤"),
    ("researcher-choi-hyunwoo", "최현우"),
    ("researcher-kang-minjae", "강민재"),
    ("researcher-lim-sion", "임시온"),
    ("researcher-bae-jihun", "배지훈"),
)

CANVAS = (1280, 1060)
MARGIN = 32
COLUMNS = 4
CELL_WIDTH = 292
CELL_HEIGHT = 318
IMAGE_SIZE = 260
BACKGROUND = (20, 27, 35, 255)
CARD = (35, 45, 57, 255)
FOUNDER_CARD = (56, 48, 44, 255)
TEXT = (233, 241, 245, 255)
MUTED = (155, 178, 190, 255)


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        Path("C:/Windows/Fonts/malgunbd.ttf"),
        Path("C:/Windows/Fonts/malgun.ttf"),
    )
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size=size)
    return ImageFont.load_default()


def main() -> None:
    canvas = Image.new("RGBA", CANVAS, BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    draw.text((MARGIN, 16), "CHARACTER PROFILE THUMBNAILS · R01", font=font(25), fill=TEXT)
    draw.text((MARGIN, 50), "front head-and-shoulders · in-game source · 11 profiles", font=font(14), fill=MUTED)
    for index, (profile_id, label) in enumerate(PROFILES):
        column = index % COLUMNS
        row = index // COLUMNS
        left = MARGIN + column * (CELL_WIDTH + 12)
        top = 82 + row * (CELL_HEIGHT + 12)
        draw.rounded_rectangle(
            (left, top, left + CELL_WIDTH, top + CELL_HEIGHT),
            radius=14,
            fill=FOUNDER_CARD if index == 0 else CARD,
        )
        source = Image.open(THUMBNAIL_DIR / f"{profile_id}_profile-r01.png").convert("RGB")
        source.thumbnail((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.LANCZOS)
        image_left = left + (CELL_WIDTH - source.width) // 2
        image_top = top + 12
        canvas.paste(source, (image_left, image_top))
        draw.text((left + 16, top + 280), label, font=font(16), fill=TEXT)
        draw.text((left + 16, top + 302), profile_id, font=font(9), fill=MUTED)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUT, optimize=True)
    print(OUTPUT)


if __name__ == "__main__":
    main()
