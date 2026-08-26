"""Strict C3 B Framed Stack runtime-package specification."""

from __future__ import annotations

from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
BLENDER: Final = Path("C:/Program Files/Blender Foundation/Blender 5.1/blender.exe")
ASSETS_ROOT: Final = HERE.parents[3]
WORK: Final = ASSETS_ROOT / "work"
SOURCE_DIR: Final = WORK / "drafts" / "3d" / "c3-compact-rack-1x1"
SOURCE_VALIDATION_DIR: Final = WORK / "validation" / "3d" / "c3-compact-rack-1x1"
RUNTIME_DIR: Final = WORK / "drafts" / "runtime" / "equipment" / "compact-rack" / "c3-b-r01p01"
REVIEW_DIR: Final = WORK / "review" / "runtime" / "equipment" / "compact-rack" / "c3-b-r01p01"
VALIDATION_DIR: Final = HERE / "validation"
ACCEPTANCE_DIR: Final = WORK / "approved" / "runtime-packaging" / "c3-compact-rack-1x1"

IDENTITY: Final = {
    "stable_asset_id": "equipment/compact-rack",
    "content_definition_id": "compact-rack",
    "content_kind": "server-rack",
    "visual_key": "compact-rack",
    "content_footprint": [1, 1],
    "package_revision": "c3-b-r01p01",
    "candidate_key": "equipment/compact-rack.c3-b-r01p01",
    "accepted_at": "2026-08-15T21:13:01+09:00",
    "identity_resolution": "exact-existing-game-content-match-no-catalog-write",
}

CONTRACT: Final = {
    "schema_version": "1.0.0",
    "logical_pixel_unit": "1x-pixel",
    "tile_basis_1x": [64, 32],
    "default_resolution": "1x",
    "master_runtime_allowed": False,
    "logical_footprint": [1, 1],
    "canvas_1x": [256, 205],
    "canvas_2x": [512, 410],
    "orientations": ["o000", "o090"],
    "alpha_visible_threshold": 1,
    "alpha_opaque_threshold": 128,
    "shadow": {
        "enabled": True,
        "shape": "ellipse",
        "soft_radius_pixels_1x": 3.0,
        "alpha": 0.19,
        "color_srgb": "#0B1722",
        "blend_mode": "normal-source-over",
        "ring_count": 8,
        "baked_into_body_png": False,
    },
    "axis_mapping": {
        "source_basis": [[32, -16], [-32, -16]],
        "runtime_basis": [[32, 16], [-32, 16]],
        "source_world_to_runtime_grid_formula": "runtime_x=1.5-source_y; runtime_y=1.5-source_x",
        "changes_global_projection": False,
    },
}

AUTHORITY: Final = {
    "contract": {
        "path": WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.md",
        "sha256": "56B37E6423FB1882CE2EA26B5D3743CAECD2A2A01FE309D85F5224449546BDE6",
    },
    "schema": {
        "path": WORK / "approved" / "runtime-packaging" / "runtime-package-contract_v1.0.0.schema.json",
        "sha256": "CFC12FB413FB6DB9E39A01FA9459FF58E3DB640DF7D5E6C0EEE26CE346F75738",
    },
    "visual_approval": {
        "path": WORK / "approved" / "3d" / "c3-compact-rack-1x1" / "compact-rack_c3-r01_B.scoped-visual-approval.yaml",
        "sha256": "4F6A7C592D3644CB834A2E76838F654E9227B37B11616377C11AAF7B332B8BA3",
    },
    "source_scene_manifest": {
        "path": SOURCE_VALIDATION_DIR / "compact-rack_c3-r01.scene-manifest.json",
        "sha256": "629433F4D564A71D0DC37C341910B0DB8723FEBB54897EC603EDA4C0EE8260F1",
    },
    "source_validation": {
        "path": SOURCE_VALIDATION_DIR / "compact-rack_c3-r01.validation.json",
        "sha256": "018B50D970630371D84FA91084AC46D66CD8F9E29F4485C55E4F2E5251CE5E79",
    },
    "game_content": {
        "path": Path(r"C:\Workspace\LLM_Corpora\src\game\content\InitialGameContent.ts"),
        "sha256": "89F791990B344694F112EE40C5C4ED5E759517FA2FED73D4106234F55D08EF6C",
    },
}

R2_DEPENDENCY: Final = {
    "status": "scoped-common-candidate-final-production-authority-pending",
    "approval": {
        "path": WORK / "approved" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.scoped-visual-approval.yaml",
        "sha256": "C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93",
    },
    "blend": {
        "path": WORK / "drafts" / "3d" / "common-lookdev-anchor" / "common-lookdev-anchor_r02.blend",
        "sha256": "FACEF260FBBD89C41CC322CE792DD9949B56E85B73067E0AF6EFE791D74FA63D",
    },
    "data": {
        "path": WORK / "drafts" / "3d" / "common-lookdev-anchor" / "common_lookdev_r2_data.py",
        "sha256": "2E6AB45089334F1223D727BCE5E8E32E0B1FE67F22B6946E22E2952A59EB4CCD",
    },
    "boundary": "current-R2-hash-pin-only-not-global-or-per-asset-final-production-material-authority",
}

SOURCE_RENDERS: Final = {
    "o000": {
        "master": SOURCE_DIR / "compact-rack_c3-r01_B_o000_r2_master-4x.png",
        "master_sha256": "651AEA2C5C3664537DEE090CF482810CD6B61E39AD294BE6EAABEBDE046DA4A1",
        "approved_1x": SOURCE_DIR / "compact-rack_c3-r01_B_o000_r2_1x.png",
        "approved_1x_sha256": "1F3E9D0BECCF6B9C1D741E4AC1DF9E904D0FDC7B6D7BFFDA2665AFA30847C000",
    },
    "o090": {
        "master": SOURCE_DIR / "compact-rack_c3-r01_B_o090_r2_master-4x.png",
        "master_sha256": "44931052B56C155669F6C491A17347F5D577898F71B75A2421E8B20BE31A683D",
        "approved_1x": SOURCE_DIR / "compact-rack_c3-r01_B_o090_r2_1x.png",
        "approved_1x_sha256": "ADBB28BBCA1D3E5BA036778A86BDC0DF6E4676EC8DB4769BB0182E3150BC2093",
    },
}

OUTPUTS: Final = {
    "manifest": RUNTIME_DIR / "equipment_compact-rack_c3-b-r01p01.manifest.json",
    "dependency": RUNTIME_DIR / "equipment_compact-rack_c3-b-r01p01.dependencies.json",
    "provenance": RUNTIME_DIR / "equipment_compact-rack_c3-b-r01p01.provenance.json",
    "validation": VALIDATION_DIR / "equipment_compact-rack_c3-b-r01p01.validation.json",
    "acceptance": ACCEPTANCE_DIR / "equipment_compact-rack_c3-b-r01p01.runtime-package-acceptance.json",
    "acceptance_sha256": ACCEPTANCE_DIR / "equipment_compact-rack_c3-b-r01p01.runtime-package-acceptance.sha256",
    "acceptance_validation": VALIDATION_DIR / "equipment_compact-rack_c3-b-r01p01.acceptance-validation.json",
    "review": REVIEW_DIR / "equipment_compact-rack_c3-b-r01p01_package-proof.png",
}

for orientation in CONTRACT["orientations"]:
    base = f"equipment_compact-rack_{orientation}_c3-b-r01p01"
    OUTPUTS[f"png_1x_{orientation}"] = RUNTIME_DIR / f"{base}_1x.png"
    OUTPUTS[f"png_2x_{orientation}"] = RUNTIME_DIR / f"{base}_2x.png"
    OUTPUTS[f"metadata_{orientation}"] = RUNTIME_DIR / f"{base}.metadata.json"


def texture_key(orientation: str, resolution: str) -> str:
    return f"llm.asset::{IDENTITY['stable_asset_id']}::{IDENTITY['package_revision']}::{orientation}::{resolution}"


def public_url(path: Path) -> str:
    relative = path.relative_to(RUNTIME_DIR)
    return f"/assets/runtime/{IDENTITY['stable_asset_id']}/{IDENTITY['package_revision']}/{relative.as_posix()}"
