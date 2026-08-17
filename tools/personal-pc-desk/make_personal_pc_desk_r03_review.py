"""Create the labelled R03 work-pose visual review sheet.

The 1x panels are pasted without resampling.  The large composite uses only
nearest-neighbour 4x scaling so no blur can hide disconnected pixels.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r03"
MANIFEST_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "personal-pc-desk-r03.technical-validation.json"
OUTPUT = PUBLIC_ROOT / "personal-pc-desk-r03_work-pose-review-sheet.png"
OUTPUT_JSON = PUBLIC_ROOT / "personal-pc-desk-r03_work-pose-review-sheet.json"

WIDTH, HEIGHT = 1100, 1280
BG = (14, 18, 24, 255)
PANEL = (27, 34, 44, 255)
LINE = (69, 83, 101, 255)
TEXT = (235, 240, 246, 255)
MUTED = (159, 176, 196, 255)
PASS = (93, 215, 153, 255)
WARN = (255, 181, 70, 255)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    path = Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf")
    return ImageFont.truetype(str(path), size)


def source_path(public_url: str) -> Path:
    return REPO_ROOT / "public" / public_url.lstrip("/")


def checker(size: tuple[int, int], cell: int = 8) -> Image.Image:
    result = Image.new("RGBA", size, (35, 42, 52, 255))
    draw = ImageDraw.Draw(result)
    for y in range(0, size[1], cell):
        for x in range(0, size[0], cell):
            if (x // cell + y // cell) % 2:
                draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill=(45, 53, 65, 255))
    return result


def on_checker(image: Image.Image) -> Image.Image:
    base = checker(image.size)
    base.alpha_composite(image.convert("RGBA"))
    return base


def panel(
    canvas: Image.Image,
    draw: ImageDraw.ImageDraw,
    image: Image.Image,
    x: int,
    y: int,
    title: str,
) -> None:
    draw.rounded_rectangle((x - 10, y - 42, x + 266, y + 215), radius=12, fill=PANEL, outline=LINE, width=2)
    draw.text((x, y - 34), title, font=font(17, True), fill=TEXT)
    canvas.alpha_composite(on_checker(image), (x, y))
    draw.rectangle((x, y, x + 255, y + 204), outline=LINE, width=1)


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    if validation["status"] != "technical-pass-awaiting-user-work-pose-visual-review":
        raise RuntimeError("Review sheet requires a technical-pass candidate")
    if manifest["status"] != "candidate-awaiting-user-work-pose-visual-review" or manifest["runtimeAccepted"]:
        raise RuntimeError("Review sheet must not imply runtime approval")

    composite_path = source_path(manifest["review"]["actual1xComposite"]["publicUrl"])
    overlay_path = source_path(manifest["review"]["actual1xAnchorOverlay"]["publicUrl"])
    actor_path = source_path(manifest["actorWorkClip"]["frames"][0]["representations"][0]["publicUrl"])
    composite = Image.open(composite_path).convert("RGBA")
    actor = Image.open(actor_path).convert("RGBA")
    overlay = Image.open(overlay_path).convert("RGBA")
    for label, image in (("composite", composite), ("actor", actor), ("overlay", overlay)):
        if image.size != (256, 205):
            raise RuntimeError(f"{label} is not actual 1x: {image.size}")

    canvas = Image.new("RGBA", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(canvas)
    draw.text((30, 24), "PERSONAL PC DESK R03 · G WORK POSE", font=font(30, True), fill=TEXT)
    draw.text((30, 63), "TECHNICAL PASS", font=font(20, True), fill=PASS)
    draw.text((210, 63), "USER VISUAL REVIEW REQUIRED · NOT RUNTIME ACCEPTED", font=font(20, True), fill=WARN)
    panel(canvas, draw, composite, 30, 125, "COMPOSITE · ACTUAL 1X")
    panel(canvas, draw, actor, 422, 125, "ACTOR ONLY · ACTUAL 1X")
    panel(canvas, draw, overlay, 814, 125, "ANCHORS · ACTUAL 1X")

    draw.rounded_rectangle((28, 365, 1072, 1255), radius=14, fill=PANEL, outline=LINE, width=2)
    draw.text((42, 379), "COMPOSITE · 4X NEAREST (NO BLUR)", font=font(20, True), fill=TEXT)
    enlarged = on_checker(composite).resize((1024, 820), Image.Resampling.NEAREST)
    canvas.alpha_composite(enlarged, (38, 423))
    draw.rectangle((38, 423, 1061, 1242), outline=LINE, width=1)
    draw.text((620, 389), "Yellow = fixture · Cyan = actor (overlay panel)", font=font(15), fill=MUTED)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUTPUT, format="PNG", optimize=False, compress_level=9)
    record = {
        "schemaVersion": 1,
        "status": "technical-pass-user-work-pose-visual-review-required",
        "runtimeAccepted": False,
        "sheet": OUTPUT.name,
        "sheetSha256": sha256(OUTPUT),
        "dimensions": [WIDTH, HEIGHT],
        "actual1xSources": {
            "composite": {"path": composite_path.name, "sha256": sha256(composite_path)},
            "actorOnly": {"path": actor_path.name, "sha256": sha256(actor_path)},
            "anchorOverlay": {"path": overlay_path.name, "sha256": sha256(overlay_path)},
        },
        "enlargement": {"source": composite_path.name, "scale": 4, "resampling": "nearest"},
        "validationSha256": sha256(VALIDATION_PATH),
    }
    OUTPUT_JSON.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    manifest["review"]["reviewSheet"] = {
        "publicUrl": f"/assets/runtime/equipment/personal-pc-desk/r03/{OUTPUT.name}",
        "sha256": sha256(OUTPUT),
        "dimensions": [WIDTH, HEIGHT],
        "actual1xPanelsUnscaled": True,
        "nearestEnlargementScale": 4,
        "statusBoundary": "technical-pass-user-work-pose-visual-review-required",
    }
    manifest["review"]["reviewSheetRecord"] = {
        "publicUrl": f"/assets/runtime/equipment/personal-pc-desk/r03/{OUTPUT_JSON.name}",
        "sha256": sha256(OUTPUT_JSON),
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({
        "status": record["status"],
        "sheet": str(OUTPUT),
        "sheetSha256": record["sheetSha256"],
        "record": str(OUTPUT_JSON),
        "manifestSha256": sha256(MANIFEST_PATH),
    }, indent=2))


if __name__ == "__main__":
    main()
