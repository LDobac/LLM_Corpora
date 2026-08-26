"""Deterministic source contract for the layered compact-rack successor."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Final


HERE: Final = Path(__file__).resolve().parent
WORKSPACE_ROOT: Final = HERE.parents[5]
PUBLIC_RUNTIME_ROOT: Final = (
    WORKSPACE_ROOT
    / "LLM_Corpora"
    / "public"
    / "assets"
    / "runtime"
    / "equipment"
    / "compact-rack"
)

PACKAGE: Final = {
    "stable_asset_id": "equipment/compact-rack",
    "visual_key": "compact-rack",
    "package_revision": "c3-b-r02p01",
    "candidate_key": "equipment/compact-rack.c3-b-r02p01",
    "logical_footprint": [1, 1],
    "mount_coordinate_space": "logical-1x-top-left-offset-from-rack-world-origin",
}

ORIENTATIONS: Final = {
    "o000": {"root_rotation_z_degrees": 0.0},
    "o090": {"root_rotation_z_degrees": -90.0},
}

LAYERS: Final = ("body", "foreground-frame")
REPRESENTATION_SCALES: Final = {"1x": 1, "2x": 2}
CANVAS_PIXELS_1X: Final = [256, 205]
MASTER_SCALE: Final = 4
CANVAS_PIXELS_MASTER: Final = [value * MASTER_SCALE for value in CANVAS_PIXELS_1X]
TILE_BASIS_1X: Final = [64, 32]
RACK_CAPACITY_U: Final = 6

# Screen-space bounding rectangles of the authored recessed mounting plane,
# expressed as top-left offsets from the rack's pixel-authoritative world origin.
MOUNT_BAYS_1X: Final = {
    "o000": [{"bay_index": 0, "x": 3.392, "y": -61.403, "width": 17.92, "height": 62.261}],
    "o090": [{"bay_index": 0, "x": -21.312, "y": -61.403, "width": 17.92, "height": 62.261}],
}

CAMERA: Final = {
    "camera_id": "common-camera-r1",
    "camera_position_direction": [-1.0, -1.0, 0.816496580927726],
    "orthographic_scale": 256.0 / (32.0 * math.sqrt(2.0)),
    "target": [0.5, 0.5, 0.90],
}

BODY_SIZE_BU: Final = [0.80, 0.70, 1.70]
BASE_SIZE_BU: Final = [0.82, 0.74, 0.12]
CAP_SIZE_BU: Final = [0.80, 0.70, 0.10]
MOUNT_GEOMETRY: Final = {
    "capacity_u": RACK_CAPACITY_U,
    "opening_width_bu": 0.56,
    "opening_height_bu": 1.36,
    "opening_bottom_bu": 0.25,
    "recess_depth_bu": 0.10,
    "rail_width_bu": 0.050,
    "frame_thickness_bu": 0.065,
    "u_marker_height_bu": 0.014,
}

OUTPUT_ROOT: Final = PUBLIC_RUNTIME_ROOT / PACKAGE["package_revision"]
OUTPUTS: Final = {
    "blend": HERE / "compact-rack_c3-b-r02p01_layered.blend",
    "manifest": OUTPUT_ROOT / "manifest.json",
    "runtime_index": OUTPUT_ROOT / "runtime-index.json",
    "authority_sync": OUTPUT_ROOT / "authority-sync.json",
    "acceptance": OUTPUT_ROOT / "acceptance.json",
    "acceptance_sha256": OUTPUT_ROOT / "acceptance.sha256",
    "validation": OUTPUT_ROOT / "validation.json",
}

for orientation in ORIENTATIONS:
    OUTPUTS[f"metadata_{orientation}"] = OUTPUT_ROOT / (
        f"equipment_compact-rack_{orientation}_{PACKAGE['package_revision']}.metadata.json"
    )
    for layer in LAYERS:
        layer_slug = layer.replace("-", "_")
        OUTPUTS[f"master_{layer}_{orientation}"] = HERE / (
            f"equipment_compact-rack_{orientation}_{PACKAGE['package_revision']}_{layer_slug}_master-4x.png"
        )
        for resolution in REPRESENTATION_SCALES:
            OUTPUTS[f"runtime_{layer}_{orientation}_{resolution}"] = OUTPUT_ROOT / (
                f"equipment_compact-rack_{orientation}_{PACKAGE['package_revision']}_{layer_slug}_{resolution}.png"
            )
