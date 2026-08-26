"""Fixed identity, pixel, coordinate, and dependency contract for C1 R2 A."""

from __future__ import annotations

from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[6]
C1_DRAFT = HERE.parent
C1_VALIDATION = DOCS / "assets/work/validation/3d/furniture/c1-sofa-2x2"
PACKAGE_REVISION = "c1-r02p01"
PACKAGE_DIR = DOCS / "assets/work/drafts/runtime/furniture/sofa" / PACKAGE_REVISION
PACKAGE_VALIDATION_DIR = PACKAGE_DIR / "validation"
REVIEW_DIR = DOCS / "assets/work/review/runtime/furniture/sofa" / PACKAGE_REVISION
ACCEPTANCE_DIR = DOCS / "assets/work/approved/runtime-packaging/c1-sofa-2x2"
ACCEPTANCE_PATH = ACCEPTANCE_DIR / f"sofa_{PACKAGE_REVISION}.runtime-package-acceptance.json"

STABLE_ASSET_ID = "furniture/sofa"
CONTENT_KIND = "furniture"
CONTENT_ITEM_ID = "sofa"
CANDIDATE_KEY = f"{STABLE_ASSET_ID}.{PACKAGE_REVISION}"
ORIENTATIONS = ("o000", "o090")
RESOLUTIONS = ("1x", "2x")
LOGICAL_FOOTPRINT = [2, 2]
CANVAS_1X = [256, 205]
CANVAS_2X = [512, 410]
MASTER_4X = [1024, 820]
TILE_BASIS_1X = [64, 32]
DEFAULT_RESOLUTION = "1x"
LOOKDEV_REVISION = "R2"
R2_IS_GLOBAL_PRODUCTION_AUTHORITY = False
ACCEPTED_AT = "2026-08-15T21:20:22+09:00"
BLENDER_EXECUTABLE = Path(r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe")
DOWNSAMPLE_SCRIPT = HERE / "downsample_c1_sofa_blender.py"

SOURCE_BLEND = C1_DRAFT / "sofa_c1-r02_candidates.blend"
SOURCE_METADATA = C1_DRAFT / "sofa_c1-r02.metadata.json"
SOURCE_SCENE_MANIFEST = C1_DRAFT / "sofa_c1-r02.scene-manifest.json"
SOURCE_VALIDATION = C1_VALIDATION / "sofa_c1-r02.validation.json"
SOURCE_SCENE_INSPECTION = C1_VALIDATION / "sofa_c1-r02.scene-inspection.json"
SOURCE_DETERMINISM = C1_VALIDATION / "sofa_c1-r02.determinism-baseline.json"
SOURCE_PROVENANCE = C1_VALIDATION / "sofa_c1-r02.provenance.sha256.json"
VISUAL_APPROVAL = DOCS / "assets/work/approved/3d/furniture/c1-sofa-2x2/sofa_c1-r02.scoped-visual-approval.yaml"
VISUAL_GATE_SHEET = DOCS / "assets/work/review/3d/furniture/c1-sofa-2x2/sofa_c1-r02_A-continuous-seat-back_visual-gate.png"
OVERLAY_SHEET = DOCS / "assets/work/review/3d/furniture/c1-sofa-2x2/sofa_c1-r02_A-continuous_origin-depth-footprint-shadow.png"
CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"
R2_APPROVAL = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml"
R2_DATA = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py"
R2_APPROVAL_SHA256 = "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93"
VISUAL_APPROVAL_SHA256 = "3D8E9223A1CF5A3D6199BD2B37B70353C126940792C955317EDF18B34780C0E3"
GAME_CONTENT_SOURCE = Path(r"C:\Users\yikol\.codex\worktrees\0dee\LLM_Corpora\src\game\content\InitialGameContent.ts")
ASSET_CATALOG = DOCS / "assets/catalog/assets.yaml"

APPROVED_HASHES = {
    "o000": {
        "master-4x": "53A48B089387F35FCE5DC63489EBEBA1DECC1B8FCABDB1CD8DB25A05A52CBF9C",
        "1x": "D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13",
    },
    "o090": {
        "master-4x": "776CBD99CB195ADA240C0DC37FD521F02CC3B60DBF3BDB7350E4F1887B95BA58",
        "1x": "D9B403D2AF3FB09569ECCD3154B53D6F161E1B02AB1E37C1B2B72F978ABC14E6",
    },
}

SOURCE_IMAGES = {
    orientation: {
        "master-4x": C1_DRAFT / f"sofa_c1-r02_A_{orientation}_master-4x.png",
        "1x": C1_DRAFT / f"sofa_c1-r02_A_{orientation}_1x.png",
    }
    for orientation in ORIENTATIONS
}

ORIENTATION_GEOMETRY = {
    "o000": {
        "origin": [112.000038, 118.015124],
        "depth": [138.240036, 131.135121],
        "footprint": [[112.000038, 150.015125], [176.000046, 118.015118], [112.000046, 86.015131], [48.000038, 118.015131]],
    },
    "o090": {
        "origin": [112.000038, 118.015124],
        "depth": [85.76004, 131.135127],
        "footprint": [[48.000042, 118.015131], [112.000038, 150.015125], [176.000046, 118.015118], [112.000046, 86.015131]],
    },
}

SHADOW = {
    "enabled": True,
    "shape": "ellipse",
    "center_pixels_1x": [113.000038, 120.015124],
    "radius_pixels_1x": [50.0, 18.0],
    "soft_radius_pixels_1x": 4.0,
    "alpha": 0.2,
    "color_srgb": "#0B1722",
    "blend_mode": "normal-source-over",
    "ring_count": 8,
    "baked_into_body_png": False,
}


def stem(orientation: str) -> str:
    return f"furniture_sofa_{orientation}_{PACKAGE_REVISION}"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{orientation}::{resolution}"


def public_url(orientation: str, resolution: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/{stem(orientation)}_{resolution}.png"


def metadata_public_url(orientation: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/{stem(orientation)}.metadata.json"
