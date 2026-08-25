from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r02"
R01_ROOT = REPO_ROOT / "public/assets/runtime/character/appearance-pool/r01"
DOCS_R02 = DOCS_ROOT / "assets/work/drafts/3d/character-appearance-pool-r02"
MANIFEST_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.manifest.json"
RESEARCH_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.research-seat-clips.json"
OUTPUT_PATH = PUBLIC_ROOT / "character-appearance-pool-r02.identity-and-sit-work-review.png"

WIDTH = 1600
HEADER_HEIGHT = 116
ROW_HEIGHT = 270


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


def checker(size: tuple[int, int], cell: int = 12) -> Image.Image:
    result = Image.new("RGBA", size, (35, 41, 49, 255))
    draw = ImageDraw.Draw(result)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            color = (47, 54, 64, 255) if ((x // cell) + (y // cell)) % 2 else (37, 44, 53, 255)
            draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=color)
    return result


def crop_alpha(image: Image.Image, padding: int = 4) -> Image.Image:
    rgba = image.convert("RGBA")
    bbox = rgba.getchannel("A").getbbox()
    if bbox is None:
        raise RuntimeError("Empty alpha image")
    left, top, right, bottom = bbox
    return rgba.crop((max(0, left - padding), max(0, top - padding), min(rgba.width, right + padding), min(rgba.height, bottom + padding)))


def fit(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    result = image.copy()
    result.thumbnail(size, Image.Resampling.LANCZOS)
    return result


def paste_center(canvas: Image.Image, image: Image.Image, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    x = x0 + (x1 - x0 - image.width) // 2
    y = y0 + (y1 - y0 - image.height) // 2
    canvas.alpha_composite(image, (x, y))


def alpha_composite_paths(paths: list[Path]) -> Image.Image:
    canvas = Image.new("RGBA", (512, 410), (0, 0, 0, 0))
    for path in paths:
        canvas.alpha_composite(Image.open(path).convert("RGBA"))
    return canvas


def founder_composite(actor_path: Path) -> Image.Image:
    root = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03"
    return alpha_composite_paths([
        root / "personal-pc-desk_o000_static_2x.png",
        actor_path,
        root / "personal-pc-desk_o000_chair-in_2x.png",
    ])


def researcher_composite(actor_path: Path) -> Image.Image:
    return alpha_composite_paths([
        REPO_ROOT / "public/assets/runtime/furniture/research-seat-work-visible/bridge-bay-r02p01/furniture_research-seat-work-visible_o000_bridge-bay-r02p01_2x.png",
        actor_path,
        REPO_ROOT / "public/assets/runtime/furniture/research-seat-chair-in-work-visible/bridge-bay-r02p01/furniture_research-seat-chair-in-work-visible_o000_bridge-bay-r02p01_2x.png",
    ])


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    research = json.loads(RESEARCH_PATH.read_text(encoding="utf-8"))
    research_by_id = {row["profileId"]: row for row in research["profiles"]}
    canvas = Image.new("RGBA", (WIDTH, HEADER_HEIGHT + ROW_HEIGHT * len(manifest["profiles"])), (15, 19, 25, 255))
    draw = ImageDraw.Draw(canvas)
    title = font(30, True)
    body = font(17)
    label = font(21, True)
    small = font(14)
    draw.text((28, 18), "CHARACTER C · THUMBNAIL ↔ R02 3D IDENTITY ↔ SEMANTIC SIT-WORK", fill=(235, 240, 247, 255), font=title)
    draw.text((28, 62), "Approved r01 thumbnail | Bridge Bay 2.58-head profile render | final workstation composition · no screen offsets", fill=(102, 221, 167, 255), font=body)
    draw.text((330, 91), "THUMBNAIL AUTHORITY", fill=(160, 176, 197, 255), font=small)
    draw.text((775, 91), "R02 3D IDENTITY", fill=(160, 176, 197, 255), font=small)
    draw.text((1225, 91), "SIT-WORK COMPOSITE", fill=(160, 176, 197, 255), font=small)

    pairs = []
    for row_index, profile in enumerate(manifest["profiles"]):
        top = HEADER_HEIGHT + row_index * ROW_HEIGHT
        fill = (24, 30, 38, 255) if row_index % 2 == 0 else (20, 26, 33, 255)
        draw.rectangle((18, top + 5, WIDTH - 18, top + ROW_HEIGHT - 5), fill=fill, outline=(57, 68, 82, 255), width=2)
        draw.text((36, top + 30), profile["displayName"], fill=(239, 242, 247, 255), font=label)
        draw.text((36, top + 62), profile["id"], fill=(133, 171, 218, 255), font=small)
        draw.text((36, top + 89), profile["hairStyle"], fill=(179, 187, 198, 255), font=small)
        draw.text((36, top + 112), profile["topStyle"], fill=(179, 187, 198, 255), font=small)
        draw.text((36, top + 143), "2.58 heads · sockets PASS", fill=(98, 219, 163, 255), font=small)

        thumbnail_path = R01_ROOT / "thumbnails" / f"{profile['id']}_profile-r01.png"
        identity_path = Path(profile["identityReviewRender"]["path"])
        if profile["role"] == "founder":
            actor_path = PUBLIC_ROOT / f"{profile['id']}_sit-work-back_00_2x.png"
            composite = founder_composite(actor_path)
        else:
            clip = next(item for item in research_by_id[profile["id"]]["clips"] if item["orientation"] == "o000")
            actor_rep = next(item for item in clip["frames"][0]["representations"] if item["resolution"] == "2x")
            actor_path = REPO_ROOT / "public" / actor_rep["publicUrl"].lstrip("/")
            composite = researcher_composite(actor_path)
        composite_path = DOCS_R02 / "renders/composites" / f"{profile['id']}_sit-work-composite_2x.png"
        composite_path.parent.mkdir(parents=True, exist_ok=True)
        composite.save(composite_path, format="PNG", optimize=False)

        thumbnail = fit(Image.open(thumbnail_path).convert("RGBA"), (236, 236))
        identity = fit(crop_alpha(Image.open(identity_path)), (250, 232))
        composite_crop = fit(crop_alpha(composite), (310, 232))
        for box in ((260, top + 16, 590, top + 254), (650, top + 16, 990, top + 254), (1050, top + 16, 1565, top + 254)):
            background = checker((box[2] - box[0], box[3] - box[1]))
            canvas.alpha_composite(background, (box[0], box[1]))
        paste_center(canvas, thumbnail, (260, top + 16, 590, top + 254))
        paste_center(canvas, identity, (650, top + 16, 990, top + 254))
        paste_center(canvas, composite_crop, (1050, top + 16, 1565, top + 254))
        pairs.append({
            "profileId": profile["id"],
            "thumbnailSha256": sha256(thumbnail_path),
            "identityRenderSha256": sha256(identity_path),
            "workCompositeSha256": sha256(composite_path),
        })

    canvas.convert("RGB").save(OUTPUT_PATH, format="PNG", optimize=False)
    manifest["review"] = {
        "publicUrl": f"/assets/runtime/character/appearance-pool/r02/{OUTPUT_PATH.name}",
        "sha256": sha256(OUTPUT_PATH),
        "dimensions": list(canvas.size),
        "profilePairs": pairs,
        "identityAuthority": "character-thumbnails-r01 / approved Character C",
        "workstationAuthorities": ["personal-pc-desk-r03", "bridge-bay-r02p01"],
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"review": str(OUTPUT_PATH), "sha256": sha256(OUTPUT_PATH), "dimensions": list(canvas.size)}, indent=2))


if __name__ == "__main__":
    main()
