from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
MANIFEST_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.technical-validation.json"
OUTPUT_PATH = PUBLIC_ROOT / "character-appearance-pool-r01.sit-work-review.png"
WIDTH = 1560
HEADER_HEIGHT = 130
ROW_HEIGHT = 278


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    candidates = [
        Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def checker(size: tuple[int, int], cell: int = 10) -> Image.Image:
    image = Image.new("RGBA", size, (33, 39, 49, 255))
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            color = (44, 52, 64, 255) if ((x // cell) + (y // cell)) % 2 else (35, 42, 52, 255)
            draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=color)
    return image


def alpha_crop(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    if bbox is None:
        raise RuntimeError(f"Empty actor frame: {path}")
    return image.crop(bbox)


def paste_center(canvas: Image.Image, sprite: Image.Image, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    x = x0 + (x1 - x0 - sprite.width) // 2
    y = y0 + (y1 - y0 - sprite.height) // 2
    canvas.alpha_composite(sprite, (x, y))


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    rows = manifest["profiles"]
    canvas = Image.new("RGBA", (WIDTH, HEADER_HEIGHT + ROW_HEIGHT * len(rows)), (14, 18, 24, 255))
    draw = ImageDraw.Draw(canvas)
    title = font(34, True)
    body = font(18)
    small = font(14)
    label = font(22, True)
    draw.text((30, 20), "G R04 · 11 APPEARANCES · SIT-WORK R01", fill=(231, 237, 245, 255), font=title)
    draw.text(
        (30, 70),
        "Actor only · 8 frames @ 8 fps · same G rig/anchors · no furniture output · technical PASS",
        fill=(84, 218, 155, 255), font=body,
    )
    draw.text(
        (30, 98), "Left: literal 1x alpha crops for frames 0–7   Right: frame 0 at 3x nearest-neighbour",
        fill=(164, 177, 196, 255), font=small,
    )

    validation_by_id = {row["id"]: row for row in validation["profiles"]}
    for row_index, profile in enumerate(rows):
        top = HEADER_HEIGHT + row_index * ROW_HEIGHT
        fill = (25, 31, 40, 255) if row_index % 2 == 0 else (21, 27, 35, 255)
        draw.rectangle((20, top + 6, WIDTH - 20, top + ROW_HEIGHT - 6), fill=fill, outline=(62, 75, 92, 255), width=2)
        gender = "F" if profile["gender"] == "female" else "M"
        role = "FOUNDER" if profile["role"] == "founder" else f"RESEARCHER · {gender}"
        draw.text((42, top + 28), profile["displayName"], fill=(235, 239, 245, 255), font=label)
        draw.text((42, top + 62), profile["id"], fill=(137, 171, 218, 255), font=small)
        draw.text((42, top + 88), role, fill=(209, 169, 91, 255), font=small)
        draw.text(
            (42, top + 116),
            f"{profile['hairStyle']} · {profile['topStyle']} · {profile['eyewear']}",
            fill=(174, 183, 197, 255), font=small,
        )
        checks = validation_by_id[profile["id"]]["checks"]
        draw.text(
            (42, top + 145), "PASS" if all(checks.values()) else "FAIL",
            fill=(84, 218, 155, 255) if all(checks.values()) else (245, 93, 93, 255), font=label,
        )

        strip_left = 310
        frame_width = 104
        frame_top = top + 30
        frame_bottom = top + 235
        for frame_index, frame in enumerate(profile["frames"]):
            rep = next(item for item in frame["representations"] if item["resolution"] == "1x")
            path = REPO_ROOT / "public" / rep["publicUrl"].lstrip("/")
            sprite = alpha_crop(path)
            x0 = strip_left + frame_index * frame_width
            tile = checker((frame_width - 8, frame_bottom - frame_top), 8)
            canvas.alpha_composite(tile, (x0, frame_top))
            paste_center(canvas, sprite, (x0, frame_top, x0 + frame_width - 8, frame_bottom))
            draw.text((x0 + 4, frame_bottom + 5), str(frame_index), fill=(150, 163, 181, 255), font=small)

        preview_left = strip_left + frame_width * 8 + 28
        preview_box = (preview_left, top + 18, WIDTH - 42, top + ROW_HEIGHT - 18)
        preview_background = checker((preview_box[2] - preview_box[0], preview_box[3] - preview_box[1]), 14)
        canvas.alpha_composite(preview_background, (preview_box[0], preview_box[1]))
        first_rep = next(item for item in profile["frames"][0]["representations"] if item["resolution"] == "1x")
        first_path = REPO_ROOT / "public" / first_rep["publicUrl"].lstrip("/")
        first = alpha_crop(first_path)
        enlarged = first.resize((first.width * 3, first.height * 3), Image.Resampling.NEAREST)
        paste_center(canvas, enlarged, preview_box)

    canvas.convert("RGB").save(OUTPUT_PATH, format="PNG", optimize=False)
    manifest["review"] = {
        "publicUrl": f"/assets/runtime/character/appearance-pool/r01/{OUTPUT_PATH.name}",
        "sha256": sha256(OUTPUT_PATH),
        "dimensions": list(canvas.size),
        "literal1xFrameStrips": True,
        "nearestPreviewScale": 3,
        "gate": "user-sit-work-appearance-review-required",
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"review": str(OUTPUT_PATH), "sha256": sha256(OUTPUT_PATH), "dimensions": canvas.size}, indent=2))


if __name__ == "__main__":
    main()
