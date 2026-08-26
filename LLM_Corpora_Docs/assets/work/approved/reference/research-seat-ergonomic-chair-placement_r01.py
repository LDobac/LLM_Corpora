"""Freeze the user-approved r03 ergonomic-chair form and placement as approved r01.

The chair pixels, approved desk pixels, placement centers, and collision geometry are
copied unchanged. Only review-state annotations are replaced with approval-state text.
"""
from __future__ import annotations

import hashlib
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets")
REVIEW = ROOT / "work/review/reference"
DRAFT = ROOT / "work/drafts/reference"
APPROVED = ROOT / "work/approved/reference"

CHAIR0_DRAFT = DRAFT / "research-seat-ergonomic-chair_0deg_r01_alpha.png"
CHAIR90_DRAFT = DRAFT / "research-seat-ergonomic-chair_90deg_r01_alpha.png"
COMPOSITE0_REVIEW = REVIEW / "research-seat-ergonomic-chair-placement_0deg_r03.png"
COMPOSITE90_REVIEW = REVIEW / "research-seat-ergonomic-chair-placement_90deg_r03.png"

CHAIR0 = APPROVED / "research-seat-ergonomic-chair_0deg_r01.png"
CHAIR90 = APPROVED / "research-seat-ergonomic-chair_90deg_r01.png"
COMPOSITE0 = APPROVED / "research-seat-ergonomic-chair-placement_0deg_r01.png"
COMPOSITE90 = APPROVED / "research-seat-ergonomic-chair-placement_90deg_r01.png"
FORM = APPROVED / "research-seat-ergonomic-chair-form-pair_r01.png"
SHEET = APPROVED / "research-seat-ergonomic-chair-placement_r01.png"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def font(size: int, bold: bool = False):
    name = "arialbd.ttf" if bold else "arial.ttf"
    path = Path(r"C:\Windows\Fonts") / name
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


def alpha_crop(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    bounds = image.getchannel("A").getbbox()
    assert bounds
    return image.crop(bounds)


def normalized(path: Path, target_height: int = 270) -> Image.Image:
    image = alpha_crop(path)
    width = round(image.width * target_height / image.height)
    return image.resize((width, target_height), Image.Resampling.LANCZOS)


def make_form_pair() -> None:
    out = Image.new("RGB", (1300, 720), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((28, 22), "ERGONOMIC CHAIR FORM PAIR r01 - APPROVED", font=font(27, True), fill=(239, 244, 247))
    draw.text((28, 62), "Approved 2026-08-14 - form identity and 0/90 visual orientation pair", font=font(16), fill=(103, 222, 159))
    for x, title, path in (
        (30, "0 DEG REAR THREE-QUARTER", CHAIR0),
        (665, "90 DEG OPPOSITE-SIDE ROTATION", CHAIR90),
    ):
        draw.rounded_rectangle((x, 105, x + 605, 680), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 18, 122), title, font=font(19, True), fill=(229, 237, 242))
        image = normalized(path)
        image.thumbnail((520, 470), Image.Resampling.LANCZOS)
        out.paste(image, (x + (605 - image.width) // 2, 175), image)
    out.save(FORM)


def make_placement_sheet() -> None:
    c0 = Image.open(COMPOSITE0).convert("RGB")
    c90 = Image.open(COMPOSITE90).convert("RGB")
    out = Image.new("RGB", (1800, 1040), (17, 24, 33))
    draw = ImageDraw.Draw(out)
    draw.text((32, 23), "RESEARCH SEAT - ERGONOMIC CHAIR FORM AND FRONT PLACEMENT r01", font=font(29, True), fill=(239, 244, 247))
    draw.text((32, 65), "APPROVED 2026-08-14 - approved desk pixels unchanged - no seated character", font=font(16), fill=(103, 222, 159))
    panels = (
        (30, "0 DEG [2,1] - center [0.95,0.25] - faces +y", c0),
        (925, "90 DEG [1,2] - center [0.25,1.05] - faces +x", c90),
    )
    for x, title, image in panels:
        draw.rounded_rectangle((x, 105, x + 845, 760), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
        draw.text((x + 20, 122), title, font=font(20, True), fill=(229, 237, 242))
        crop = image.crop((150, 170, 850, 760))
        crop.thumbnail((790, 560), Image.Resampling.LANCZOS)
        out.paste(crop, (x + (845 - crop.width) // 2, 175))
    draw.rounded_rectangle((30, 790, 1770, 1005), radius=14, fill=(24, 34, 45), outline=(62, 88, 104), width=2)
    lines = (
        "APPROVED: compact ergonomic mesh chair form, paired 0/90 visual identity, and user-side front placement",
        "APPROVED: five-spoke/five-caster construction intent, two armrests, separate headrest, caster envelope radius 0.22",
        "APPROVED: no support or drawer ground collision; both envelopes remain inside their logical footprints",
        "BOUNDARY: chair runtime scale, seated contact, final origin, shadow metadata, and runtime alpha remain unresolved",
    )
    y = 820
    for index, line in enumerate(lines):
        color = (103, 222, 159) if index < 3 else (255, 190, 67)
        draw.text((52, y), line, font=font(16, True), fill=color)
        y += 44
    out.save(SHEET)


def main() -> None:
    APPROVED.mkdir(parents=True, exist_ok=True)
    for source, target in (
        (CHAIR0_DRAFT, CHAIR0),
        (CHAIR90_DRAFT, CHAIR90),
        (COMPOSITE0_REVIEW, COMPOSITE0),
        (COMPOSITE90_REVIEW, COMPOSITE90),
    ):
        shutil.copyfile(source, target)
        assert sha(source) == sha(target)
    make_form_pair()
    make_placement_sheet()
    print(f"form={FORM}\nform_sha256={sha(FORM)}\nsheet={SHEET}\nsheet_sha256={sha(SHEET)}")


if __name__ == "__main__":
    main()
