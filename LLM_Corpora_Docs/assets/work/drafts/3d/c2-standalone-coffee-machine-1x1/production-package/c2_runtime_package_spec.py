"""Fixed identity, pixel, coordinate, and dependency contract for C2 B."""

from __future__ import annotations

from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[5]
C2_DRAFT = HERE.parent
C2_VALIDATION = C2_DRAFT / "validation"
PACKAGE_REVISION = "c2-b-r01p02"
SUPERSEDES_PACKAGE_REVISION = "c2-b-r01p01"
PACKAGE_DIR = DOCS / "assets/work/drafts/runtime/c2-standalone-coffee-machine-1x1" / PACKAGE_REVISION
PACKAGE_VALIDATION_DIR = PACKAGE_DIR / "validation"
ACCEPTANCE_DIR = DOCS / "assets/work/approved/runtime-packaging/c2-standalone-coffee-machine-1x1"
ACCEPTANCE_PATH = ACCEPTANCE_DIR / f"coffee-machine_{PACKAGE_REVISION}.runtime-package-acceptance.json"

STABLE_ASSET_ID = "furniture/coffee-machine"
CONTENT_KIND = "furniture"
CONTENT_ITEM_ID = "coffee-machine"
CANDIDATE_KEY = f"{STABLE_ASSET_ID}.{PACKAGE_REVISION}"
ORIENTATIONS = ("o000", "o090")
RESOLUTIONS = ("1x", "2x")
LOGICAL_FOOTPRINT = [1, 1]
CANVAS_1X = [256, 205]
CANVAS_2X = [512, 410]
MASTER_4X = [1024, 820]
TILE_BASIS_1X = [64, 32]
DEFAULT_RESOLUTION = "1x"
LOOKDEV_REVISION = "R2"

SOURCE_BLEND = C2_DRAFT / "coffee-machine_c2-r01_candidates.blend"
SOURCE_SCENE_MANIFEST = C2_VALIDATION / "coffee-machine_c2-r01.scene-manifest.json"
SOURCE_VALIDATION = C2_VALIDATION / "coffee-machine_c2-r01.validation.json"
SOURCE_DETERMINISM = C2_VALIDATION / "coffee-machine_c2-r01.determinism-audit.json"
SOURCE_DOWNSAMPLE_AUDIT = C2_VALIDATION / "coffee-machine_c2-r01.downsample-blender-audit.json"
VISUAL_APPROVAL = DOCS / "assets/work/approved/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_B.scoped-visual-approval.yaml"
VISUAL_GATE_SHEET = DOCS / "assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_visual-gate.png"
ACTUAL_1X_SHEET = DOCS / "assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_r2-o000-o090-actual-1x-comparison.png"
OVERLAY_SHEET = DOCS / "assets/work/review/3d/c2-standalone-coffee-machine-1x1/coffee-machine_c2-r01_origin-depth-footprint-shadow-overlay.png"
CONTRACT = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.md"
SCHEMA = DOCS / "assets/work/approved/runtime-packaging/runtime-package-contract_v1.0.0.schema.json"
R2_APPROVAL = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.scoped-visual-approval.yaml"
R2_APPROVAL_SHA256 = "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93"
PRODUCTION_MATERIAL_AUTHORITY = DOCS / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
PRODUCTION_MATERIAL_AUTHORITY_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"
CANONICAL_R2_DATA = DOCS / "assets/work/drafts/3d/common-lookdev-anchor/common_lookdev_r2_data.py"
CANONICAL_R2_DATA_SHA256 = "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD"
SUPERSEDED_ACCEPTANCE = ACCEPTANCE_DIR / "coffee-machine_c2-b-r01p01.runtime-package-acceptance.json"
SUPERSEDED_ACCEPTANCE_SHA256 = "0E896B9B822A1E41F0D8F432AA551B13E43F296E25D34A37316F2DEC2827FDE8"
GAME_CONTENT_SOURCE = Path(r"C:\Users\yikol\.codex\worktrees\d015\LLM_Corpora\src\game\content\InitialGameContent.ts")
ASSET_CATALOG = DOCS / "assets/catalog/assets.yaml"

C2_PRODUCTION_ROLE_MAPPING = {
    "outer_body": "molded_plastic_steel_blue",
    "dark_structure": "powder_coated_steel",
    "inner_bay": "molded_plastic_graphite",
    "metal_trim": "anodized_aluminum",
    "display": "frosted_glass",
}
C2_AUTHORITY_SYNC_SEMANTICS = "compatibility-allowlist-match-not-new-individual-asset-assignment-authority"

APPROVED_HASHES = {
    "o000": {
        "master-4x": "65D7A53132B8472AFEB1F10950073FC6B9C6FA99DBEC3EC4AB47F6D5AD012EA3",
        "1x": "FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2",
    },
    "o090": {
        "master-4x": "6320A92A0C25F4E4CF478F46688C501BF8C921464B3EA0AD157947D9C5C26046",
        "1x": "03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F",
    },
}

SOURCE_IMAGES = {
    orientation: {
        "master-4x": C2_DRAFT / f"coffee-machine_c2-r01_B_{orientation}_r2_master-4x.png",
        "1x": C2_DRAFT / f"coffee-machine_c2-r01_B_{orientation}_r2_1x.png",
    }
    for orientation in ORIENTATIONS
}

ORIENTATION_GEOMETRY = {
    "o000": {"origin": [128.000046, 130.718167], "depth": [128.960052, 121.598167]},
    "o090": {"origin": [128.000046, 130.718167], "depth": [127.040047, 121.598167]},
}

FOOTPRINT_POLYGON = [
    [128.000046, 114.718167],
    [160.000046, 130.718167],
    [128.000046, 146.718167],
    [96.000046, 130.718167],
]

SHADOW = {
    "enabled": True,
    "shape": "ellipse",
    "center_pixels_1x": [129.000045, 141.838161],
    "radius_pixels_1x": [18.240005, 3.0],
    "soft_radius_pixels_1x": 3.0,
    "alpha": 0.19,
    "color_srgb": "#0B1722",
    "blend_mode": "normal-source-over",
    "ring_count": 8,
    "baked_into_body_png": False,
}


def stem(orientation: str) -> str:
    return f"furniture_coffee-machine_{orientation}_{PACKAGE_REVISION}"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{STABLE_ASSET_ID}::{PACKAGE_REVISION}::{orientation}::{resolution}"


def public_url(orientation: str, resolution: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/{stem(orientation)}_{resolution}.png"


def metadata_public_url(orientation: str) -> str:
    return f"/assets/runtime/{STABLE_ASSET_ID}/{PACKAGE_REVISION}/{stem(orientation)}.metadata.json"
