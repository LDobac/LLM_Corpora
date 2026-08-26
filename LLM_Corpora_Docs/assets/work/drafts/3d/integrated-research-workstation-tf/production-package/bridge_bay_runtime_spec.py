"""Authoring specification for the Bridge Bay r02 production export.

This module is data-only.  It deliberately does not register assets with the
game or claim that the current runtime consumer supports the state graph.
"""

from __future__ import annotations

PACKAGE_REVISION = "bridge-bay-r02p01"
ORIENTATIONS = ("o000", "o090")
RESOLUTIONS = ("1x", "2x")
CANVAS_1X = (256, 205)
PIXEL_SCALES = {"1x": 1, "2x": 2}
DISPLAY_SCALES = {"1x": 1.0, "2x": 0.5}

INTERACTION_STATES = {
    "approach": 10,
    "pre_sit": 20,
    "sit_out": 30,
    "work": 45,
    "exit_sit": 60,
    "depart": 75,
}

CHAIR_POSITION_BY_STATE = {
    "approach": "out",
    "pre_sit": "out",
    "sit_out": "out",
    "work": "in",
    "exit_sit": "out",
    "depart": "out",
}

STATIC_ASSET_ID = "furniture/research-seat"
CHAIR_ASSET_IDS = {
    "in": "furniture/research-seat-chair-in",
    "out": "furniture/research-seat-chair-out",
}
CHARACTER_ASSET_IDS = {
    state: f"character/researcher-bridge-bay-{state.replace('_', '-')}" for state in INTERACTION_STATES
}
WORK_VISIBLE_ASSET_IDS = {
    "work-static-visible": "furniture/research-seat-work-visible",
    "work-chair-visible": "furniture/research-seat-chair-in-work-visible",
    "work-character-visible": "character/researcher-bridge-bay-work-visible",
}

COMPONENTS = {
    "static": STATIC_ASSET_ID,
    **{f"chair-{position}": asset_id for position, asset_id in CHAIR_ASSET_IDS.items()},
    **{f"character-{state}": asset_id for state, asset_id in CHARACTER_ASSET_IDS.items()},
    **WORK_VISIBLE_ASSET_IDS,
}

DEFAULT_FURNITURE_LAYER = "static-empty-seat"
RUNTIME_REGISTERED = False
PRODUCTION_APPROVED = False
MASTER_RUNTIME_ALLOWED = False


def component_file_stem(asset_id: str, orientation: str) -> str:
    """Return the canonical component filename stem."""

    return f"{asset_id.replace('/', '_')}_{orientation}_{PACKAGE_REVISION}"


def texture_key(asset_id: str, orientation: str, resolution: str) -> str:
    return f"llm.asset::{asset_id}::{PACKAGE_REVISION}::{orientation}::{resolution}"


def runtime_url(asset_id: str, orientation: str, resolution: str) -> str:
    stem = component_file_stem(asset_id, orientation)
    return f"/assets/runtime/{asset_id}/{PACKAGE_REVISION}/{stem}_{resolution}.png"


def component_plan() -> list[dict[str, str]]:
    """Return the canonical, stable export order."""

    return [
        {"component": component, "stable_asset_id": asset_id}
        for component, asset_id in COMPONENTS.items()
    ]


def validate_spec() -> list[str]:
    failures: list[str] = []
    if ORIENTATIONS != ("o000", "o090"):
        failures.append("production orientations must preserve o000 and o090")
    if RESOLUTIONS != ("1x", "2x"):
        failures.append("runtime representations must be 1x and 2x only")
    if DISPLAY_SCALES.get("2x") != 0.5:
        failures.append("2x display scale must be 0.5")
    if set(INTERACTION_STATES) != set(CHAIR_POSITION_BY_STATE):
        failures.append("every character state needs a chair position")
    if RUNTIME_REGISTERED or PRODUCTION_APPROVED:
        failures.append("authoring package must not claim registration or approval")
    if MASTER_RUNTIME_ALLOWED:
        failures.append("runtime masters are forbidden")
    return failures
