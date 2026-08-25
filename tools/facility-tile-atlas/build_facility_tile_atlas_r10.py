"""Build the themed Facility Tile Atlas R10 successor package.

R10 keeps every approved R09 home pixel while extending the fixed frame
contract with ocean and space window pairs. The remaining facilities are
rebuilt from the same deterministic Blender projection and surface topology.
"""

from __future__ import annotations

import importlib.util
import json
import math
import shutil
from pathlib import Path
from typing import Any

import bpy


SCRIPT_PATH = Path(__file__).resolve()
SCRIPT_DIR = SCRIPT_PATH.parent
REPO_ROOT = SCRIPT_DIR.parents[1]
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
R09_SCRIPT_PATH = SCRIPT_DIR / "build_facility_tile_atlas_r09.py"
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r10"
SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r10"
R09_SOURCE_ROOT = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "facility-tile-atlas-r09"
R09_PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "facility-tile-atlas" / "r09"
DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR / "facility-tile-atlas-r10.design-anchor.md"
DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.design-anchor.md"
APPROVED_REFERENCE_PATH = SOURCE_ROOT / "approved-home-office-reference.png"
BLEND_PATH = SOURCE_ROOT / "facility-tile-atlas-r10.blend"
MANIFEST_PATH = PUBLIC_ROOT / "facility-tile-atlas-r10.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "facility-tile-atlas-r10.technical-validation.json"
PACKAGE_REVISION = "facility-tile-atlas-r10"

FRAME_NAMES = (
    "floor-a",
    "floor-b",
    "floor-cable",
    "rear-wall-x",
    "rear-wall-x-accent",
    "rear-wall-x-terracotta",
    "rear-wall-y",
    "rear-wall-y-accent",
    "rear-wall-y-terracotta",
    "rear-corner",
    "rear-window-y-left",
    "rear-window-y-right",
    "rear-window-y-ocean-porthole-left",
    "rear-window-y-ocean-porthole-right",
    "rear-window-y-ocean-oval-left",
    "rear-window-y-ocean-oval-right",
    "rear-window-y-ocean-observation-left",
    "rear-window-y-ocean-observation-right",
    "rear-window-y-space-angular-left",
    "rear-window-y-space-angular-right",
    "rear-window-y-space-round-left",
    "rear-window-y-space-round-right",
    "rear-window-y-space-panoramic-left",
    "rear-window-y-space-panoramic-right",
    "front-plinth-x",
    "front-plinth-y",
    "front-corner",
)
LEGACY_FRAME_NAMES = FRAME_NAMES[:12] + FRAME_NAMES[-3:]
WINDOW_FRAME_NAMES = FRAME_NAMES[10:24]
REAR_FRAMES = FRAME_NAMES[3:24]
BASE_WINDOW_PAIR = ("rear-window-y-left", "rear-window-y-right")
OCEAN_WINDOW_PAIRS = (
    ("rear-window-y-ocean-porthole-left", "rear-window-y-ocean-porthole-right"),
    ("rear-window-y-ocean-oval-left", "rear-window-y-ocean-oval-right"),
    ("rear-window-y-ocean-observation-left", "rear-window-y-ocean-observation-right"),
)
SPACE_WINDOW_PAIRS = (
    ("rear-window-y-space-angular-left", "rear-window-y-space-angular-right"),
    ("rear-window-y-space-round-left", "rear-window-y-space-round-right"),
    ("rear-window-y-space-panoramic-left", "rear-window-y-space-panoramic-right"),
)

THEMES: tuple[dict[str, str], ...] = (
    {"visualKey": "home", "accent": "#4D6870", "floor": "#355261", "wall": "#65747B"},
    {"visualKey": "starter-office", "accent": "#B7C3C9", "floor": "#D7DDDE", "wall": "#F2F4F2"},
    {"visualKey": "expansion-office", "accent": "#B7C3C9", "floor": "#D7DDDE", "wall": "#F2F4F2"},
    {"visualKey": "data-center", "accent": "#91A1A8", "floor": "#C9D1D2", "wall": "#EEF1F0"},
    {"visualKey": "ocean-facility", "accent": "#48747A", "floor": "#335A60", "wall": "#61767A"},
    {"visualKey": "space-facility", "accent": "#AAB5C1", "floor": "#242B36", "wall": "#E2E6E8"},
)

MATERIALS: dict[str, bpy.types.Material] = {}


def load_r09_builder():
    spec = importlib.util.spec_from_file_location("facility_tile_atlas_r09_base", R09_SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load R09 builder: {R09_SCRIPT_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


r09 = load_r09_builder()
r08 = r09.r08
r07 = r08.r07
r04 = r07.r04
r02 = r07.r02
r01 = r07.r01


def material(visual_key: str, role: str, color: str, roughness: float, specular: float = 0.20) -> bpy.types.Material:
    key = f"{visual_key}:{role}:{color}"
    cached = MATERIALS.get(key)
    if cached is not None:
        return cached
    created = r01.vp.make_material(f"R10_{visual_key}_{role}", color, roughness, specular)
    created["facility_material_family"] = visual_key
    created["facility_material_role"] = role
    MATERIALS[key] = created
    return created


def axis_box(
    collection: bpy.types.Collection,
    name: str,
    axis: str,
    perpendicular: float,
    along: float,
    z: float,
    perpendicular_size: float,
    along_size: float,
    z_size: float,
    surface: bpy.types.Material,
    bevel: float = 0.004,
) -> bpy.types.Object:
    return r07.axis_box(
        collection,
        name,
        axis,
        perpendicular,
        along,
        z,
        perpendicular_size,
        along_size,
        z_size,
        surface,
        bevel,
    )


def add_theme_floor(
    collection: bpy.types.Collection,
    prefix: str,
    visual_key: str,
    palette: dict[str, bpy.types.Material],
    floor_surface: bpy.types.Material,
    accent: bpy.types.Material,
    variant: str,
) -> None:
    """Build a theme-owned floor while preserving the canonical R01 alpha."""
    exposed_role = r01.EXPOSED_BASE_MATERIAL_ROLE
    r01.logical_box(
        collection,
        f"{prefix}_Floor_Base",
        (0, 0, 0.025),
        (1, 1, 0.05),
        palette[exposed_role["paletteKey"]],
        0.008,
        exposed_role["id"],
        "floor-base",
    )
    inset = r01.logical_box(
        collection,
        f"{prefix}_Floor_Inset",
        (0, 0, 0.061),
        (0.925, 0.925, 0.022),
        floor_surface,
        0.010,
    )
    inset["floor_material_profile"] = visual_key
    detail_colors = {
        "starter-office": "#BCC6C9",
        "expansion-office": "#BCC6C9",
        "data-center": "#A6B4B6",
        "ocean-facility": "#244B52",
        "space-facility": "#596675",
    }
    detail = material(visual_key, "floor-detail", detail_colors[visual_key], 0.76, 0.20)
    if variant == "a":
        # Large modular tiles for modern offices, sealed epoxy service squares
        # for data, pressure-deck plates for ocean, and hull deck plates for space.
        for index, offset in enumerate((-0.24, 0.24)):
            r01.logical_box(collection, f"{prefix}_Floor_A_Seam_X_{index}", (offset, 0, 0.078), (0.012, 0.82, 0.008), detail, 0.002)
            r01.logical_box(collection, f"{prefix}_Floor_A_Seam_Y_{index}", (0, offset, 0.079), (0.82, 0.012, 0.008), detail, 0.002)
    elif variant == "b":
        r01.logical_box(collection, f"{prefix}_Floor_B_Border", (0, 0, 0.078), (0.78, 0.78, 0.009), detail, 0.006)
        r01.logical_box(collection, f"{prefix}_Floor_B_Core", (0, 0, 0.084), (0.67, 0.67, 0.009), floor_surface, 0.006)
        for index, offset in enumerate((-0.18, 0.18)):
            r01.logical_box(collection, f"{prefix}_Floor_B_Rib_{index}", (offset, 0, 0.090), (0.010, 0.56, 0.006), accent, 0.002)
    elif variant == "cable":
        r01.logical_box(collection, f"{prefix}_Cable_Rail", (0, 0, 0.080), (0.70, 0.060, 0.014), accent, 0.004)
        for index, x in enumerate((-0.25, 0.25)):
            r01.logical_box(collection, f"{prefix}_Cable_Node_{index}", (x, 0, 0.089), (0.08, 0.13, 0.020), detail, 0.004)
    else:
        raise RuntimeError(f"Unknown R10 floor variant: {variant}")


def add_theme_wall(
    collection: bpy.types.Collection,
    prefix: str,
    axis: str,
    visual_key: str,
    wall_surface: bpy.types.Material,
    accent: bpy.types.Material,
    variant: str = "base",
) -> None:
    height = 2.20
    detail = r02.REAR_DETAIL_CENTER
    tangent = 1.040
    body = axis_box(
        collection,
        f"{prefix}_Wall_{axis.upper()}_Body",
        axis,
        r02.REAR_BOUNDARY_CENTER,
        0,
        height / 2,
        r02.REAR_BOUNDARY_THICKNESS,
        tangent,
        height,
        wall_surface,
        0.005,
    )
    body["wall_material_profile"] = visual_key
    trim = material(visual_key, "trim", {
        "starter-office": "#D4DADC",
        "expansion-office": "#D4DADC",
        "data-center": "#A6B2B7",
        "ocean-facility": "#315B61",
        "space-facility": "#89949F",
    }[visual_key], 0.70, 0.24)
    axis_box(collection, f"{prefix}_Base_Rail", axis, detail, 0, 0.14, 0.035, tangent, 0.18, trim)
    axis_box(collection, f"{prefix}_Top_Rail", axis, detail, 0, 2.10, 0.035, tangent, 0.12, trim)

    if visual_key in {"starter-office", "expansion-office"}:
        inset = material(visual_key, "modern-white-panel", "#FAFBF8", 0.86, 0.16)
        axis_box(collection, f"{prefix}_Modern_Inset", axis, detail, 0, 1.16, 0.030, 0.90, 1.62, inset)
        for index, along in enumerate((-0.30, 0.30)):
            axis_box(collection, f"{prefix}_Modern_Seam_{index}", axis, detail + 0.004, along, 1.16, 0.012, 0.012, 1.55, trim, 0.001)
        if variant != "base":
            axis_box(collection, f"{prefix}_Modern_Accent", axis, detail + 0.006, 0, 1.80, 0.014, 0.70, 0.045, accent, 0.002)
    elif visual_key == "data-center":
        sealed = material(visual_key, "sealed-white-panel", "#F5F7F5", 0.80, 0.18)
        panel = axis_box(collection, f"{prefix}_Sealed_Panel", axis, detail, 0, 1.14, 0.034, 0.88, 1.66, sealed)
        panel["facility_sealed_panel"] = True
        for index, z in enumerate((0.58, 1.16, 1.74)):
            seam = axis_box(collection, f"{prefix}_Seal_H_{index}", axis, detail + 0.004, 0, z, 0.012, 0.82, 0.018, trim, 0.001)
            seam["facility_sealed_panel"] = True
        for index, along in enumerate((-0.42, 0.42)):
            seal = axis_box(collection, f"{prefix}_Seal_V_{index}", axis, detail + 0.004, along, 1.14, 0.012, 0.025, 1.70, trim, 0.001)
            seal["facility_sealed_panel"] = True
    elif visual_key == "ocean-facility":
        inner = material(visual_key, "teal-pressure-panel", "#507077", 0.82, 0.18)
        axis_box(collection, f"{prefix}_Pressure_Panel", axis, detail, 0, 1.15, 0.034, 0.88, 1.70, inner)
        for index, along in enumerate((-0.43, 0.43)):
            rib = axis_box(collection, f"{prefix}_Pressure_Rib_{index}", axis, detail + 0.006, along, 1.15, 0.045, 0.075, 1.85, trim, 0.006)
            rib["ocean_pressure_rib"] = True
    else:
        hull = material(visual_key, "white-hull-panel", "#E8ECEE", 0.72, 0.24)
        axis_box(collection, f"{prefix}_Hull_Panel", axis, detail, 0, 1.15, 0.034, 0.90, 1.68, hull)
        for index, z in enumerate((0.68, 1.62)):
            seam = axis_box(collection, f"{prefix}_Hull_Seam_{index}", axis, detail + 0.006, 0, z, 0.016, 0.82, 0.025, trim, 0.001)
            seam["space_hull_seam"] = True
        if axis == "y":
            r07.logical_segment(
                collection,
                f"{prefix}_Hull_Diagonal",
                (-0.42, detail - 0.008, 0.70),
                (0.42, detail - 0.008, 1.60),
                0.018,
                trim,
            )["space_hull_seam"] = True


def add_ring(
    collection: bpy.types.Collection,
    prefix: str,
    center_z: float,
    radius_x: float,
    radius_z: float,
    surface: bpy.types.Material,
    segments: int = 12,
) -> None:
    # The ring is deliberately on the room-facing side of the wall body.
    # R10's first render placed this detail behind the sealed panel, which made
    # the porthole/oval/round frames pixel-identical to a plain rear wall.
    y = r02.REAR_DETAIL_CENTER + 0.075
    for index in range(segments):
        a = math.tau * index / segments
        b = math.tau * (index + 1) / segments
        r07.logical_segment(
            collection,
            f"{prefix}_Ring_{index}",
            (radius_x * math.cos(a), y, center_z + radius_z * math.sin(a)),
            (radius_x * math.cos(b), y, center_z + radius_z * math.sin(b)),
            0.025,
            surface,
        )


def add_star_field(collection: bpy.types.Collection, prefix: str, half: str) -> None:
    star = material("space-facility", "window-star", "#FFF4C8", 0.34, 0.42)
    glow = material("space-facility", "solar-edge", "#F19B47", 0.52, 0.34)
    positions = ((-0.31, 0.93), (-0.08, 1.46), (0.17, 1.14), (0.34, 1.70))
    for index, (x, z) in enumerate(positions):
        dot = axis_box(collection, f"{prefix}_Star_{index}", "y", r02.REAR_DETAIL_CENTER + 0.095, x, z, 0.010, 0.025, 0.025, star, 0.001)
        dot["space_window_particle"] = True
    if half == "right":
        sun = axis_box(collection, f"{prefix}_Solar_Edge", "y", r02.REAR_DETAIL_CENTER + 0.090, 0.42, 1.25, 0.012, 0.12, 0.64, glow, 0.012)
        sun["space_window_solar_edge"] = True


def add_window_y(
    collection: bpy.types.Collection,
    prefix: str,
    visual_key: str,
    variant: str,
    half: str,
    wall_surface: bpy.types.Material,
    accent: bpy.types.Material,
) -> None:
    trim_color = "#C9D2D5" if visual_key in {"starter-office", "expansion-office"} else (
        "#A7C3C5" if visual_key == "ocean-facility" else "#B8C2CA"
    )
    trim = material(visual_key, f"{variant}-window-trim", trim_color, 0.62, 0.28)
    glass_color = "#6D929D" if visual_key in {"starter-office", "expansion-office"} else (
        "#164B56" if visual_key == "ocean-facility" else "#101827"
    )
    glass = material(visual_key, f"{variant}-window-glass", glass_color, 0.36, 0.34)

    if variant in {"ocean-porthole", "ocean-oval", "space-round"}:
        add_theme_wall(collection, prefix, "y", visual_key, wall_surface, accent)
        if variant == "ocean-oval":
            radius_x, radius_z = 0.39, 0.57
        elif variant == "ocean-porthole":
            radius_x, radius_z = 0.33, 0.40
        else:
            radius_x, radius_z = 0.35, 0.44
        front_plane = r02.REAR_DETAIL_CENTER + 0.055
        # Two overlapping plates form a readable octagonal/elliptical aperture
        # without relying on alpha masks. Both plates sit in front of the sealed
        # wall, so every half remains visible in independent atlas rendering.
        vertical_plate = axis_box(
            collection,
            f"{prefix}_Window_Glass_Vertical",
            "y",
            front_plane,
            0,
            1.22,
            0.026,
            radius_x * 1.34,
            radius_z * 1.90,
            glass,
            0.035,
        )
        horizontal_plate = axis_box(
            collection,
            f"{prefix}_Window_Glass_Horizontal",
            "y",
            front_plane + 0.004,
            0,
            1.22,
            0.026,
            radius_x * 1.90,
            radius_z * 1.34,
            glass,
            0.035,
        )
        vertical_plate["window_variant"] = variant
        horizontal_plate["window_variant"] = variant
        add_ring(collection, prefix, 1.22, radius_x, radius_z, trim)
        marker_x = -0.45 if half == "left" else 0.45
        marker = axis_box(
            collection,
            f"{prefix}_Pair_Outer_Bracket",
            "y",
            r02.REAR_DETAIL_CENTER + 0.080,
            marker_x,
            1.22,
            0.035,
            0.050,
            0.62,
            trim,
            0.006,
        )
        marker["window_pair_outer_bracket"] = half
        if variant == "ocean-porthole":
            bolt = material(visual_key, "porthole-bolt", "#D4E0DE", 0.54, 0.34)
            for index, angle in enumerate((0.0, math.pi / 2, math.pi, math.pi * 1.5)):
                rivet = axis_box(
                    collection,
                    f"{prefix}_Porthole_Bolt_{index}",
                    "y",
                    r02.REAR_DETAIL_CENTER + 0.100,
                    radius_x * math.cos(angle),
                    1.22 + radius_z * math.sin(angle),
                    0.018,
                    0.050,
                    0.050,
                    bolt,
                    0.004,
                )
                rivet["porthole_bolt"] = True
        elif variant == "ocean-oval":
            horizon = axis_box(
                collection,
                f"{prefix}_Oval_Horizon",
                "y",
                r02.REAR_DETAIL_CENTER + 0.090,
                0,
                1.22,
                0.014,
                0.62,
                0.025,
                trim,
                0.002,
            )
            horizon["ocean_oval_horizon"] = True
    else:
        height = 2.20
        if variant in {"space-panoramic", "ocean-observation"}:
            opening_low, opening_high = 0.62, 1.94
        elif variant == "space-angular":
            opening_low, opening_high = 0.70, 1.88
        else:
            opening_low, opening_high = 0.64, 1.86
        axis_box(collection, f"{prefix}_Window_Lower_Wall", "y", r02.REAR_BOUNDARY_CENTER, 0, opening_low / 2, r02.REAR_BOUNDARY_THICKNESS, 1.04, opening_low, wall_surface)
        header_height = height - opening_high
        axis_box(collection, f"{prefix}_Window_Header", "y", r02.REAR_BOUNDARY_CENTER, 0, opening_high + header_height / 2, r02.REAR_BOUNDARY_THICKNESS, 1.04, header_height, wall_surface)
        window = axis_box(collection, f"{prefix}_Window_Glass", "y", r02.REAR_DETAIL_CENTER - 0.010, 0, (opening_low + opening_high) / 2, 0.018, 1.02, opening_high - opening_low, glass, 0.003)
        window["window_variant"] = variant
        axis_box(collection, f"{prefix}_Window_Sill", "y", r02.REAR_DETAIL_CENTER, 0, opening_low, 0.045, 1.04, 0.10, trim)
        axis_box(collection, f"{prefix}_Window_Top", "y", r02.REAR_DETAIL_CENTER, 0, opening_high, 0.045, 1.04, 0.10, trim)
        outer_x = -0.48 if half == "left" else 0.48
        axis_box(collection, f"{prefix}_Window_Outer_Post", "y", r02.REAR_DETAIL_CENTER, outer_x, (opening_low + opening_high) / 2, 0.045, 0.075, opening_high - opening_low, trim)
        if variant == "space-angular":
            r07.logical_segment(collection, f"{prefix}_Angular_Upper", (-0.47, r02.REAR_DETAIL_CENTER - 0.012, opening_high - 0.02), (-0.20, r02.REAR_DETAIL_CENTER - 0.012, opening_high - 0.30), 0.035, trim)
            r07.logical_segment(collection, f"{prefix}_Angular_Lower", (0.20, r02.REAR_DETAIL_CENTER - 0.012, opening_low + 0.30), (0.47, r02.REAR_DETAIL_CENTER - 0.012, opening_low + 0.02), 0.035, trim)

    if visual_key == "ocean-facility":
        water = material(visual_key, "window-water-highlight", "#4B9AAA", 0.54, 0.28)
        for index, z in enumerate((0.92, 1.32, 1.66)):
            line = axis_box(collection, f"{prefix}_Water_Line_{index}", "y", r02.REAR_DETAIL_CENTER + 0.105, 0, z, 0.010, 0.48 + index * 0.11, 0.018, water, 0.001)
            line["ocean_window_depth_line"] = True
    elif visual_key == "space-facility":
        add_star_field(collection, prefix, half)

    for obj in collection.objects:
        if "Window" in obj.name or "Ring" in obj.name or obj.get("ocean_window_depth_line") or obj.get("space_window_particle"):
            obj["window_variant"] = variant
            obj["window_half"] = half


def frame_window_spec(frame_name: str) -> tuple[str, str] | None:
    if frame_name == "rear-window-y-left":
        return "base", "left"
    if frame_name == "rear-window-y-right":
        return "base", "right"
    for variant in (
        "ocean-porthole",
        "ocean-oval",
        "ocean-observation",
        "space-angular",
        "space-round",
        "space-panoramic",
    ):
        prefix = f"rear-window-y-{variant}-"
        if frame_name.startswith(prefix):
            return variant, frame_name.removeprefix(prefix)
    return None


def build_module_r10(
    scene: bpy.types.Scene,
    visual_key: str,
    frame_name: str,
    palette: dict[str, bpy.types.Material],
    floor_surface: bpy.types.Material,
    wall_surface: bpy.types.Material,
    accent: bpy.types.Material,
) -> bpy.types.Collection:
    if visual_key == "home" and frame_name in LEGACY_FRAME_NAMES:
        return r09.build_module_r09(scene, visual_key, frame_name, palette, floor_surface, wall_surface, accent)

    collection = r01.vp.make_collection(scene, f"ATLAS_{visual_key}_{frame_name}".upper().replace("-", "_"))
    prefix = f"{visual_key}_{frame_name}".replace("-", "_")
    if visual_key == "home":
        r07.add_home_wall(collection, prefix, "y", "ivory")
    elif frame_name in r02.FLOOR_FRAMES:
        variant = {"floor-a": "a", "floor-b": "b", "floor-cable": "cable"}[frame_name]
        add_theme_floor(collection, prefix, visual_key, palette, floor_surface, accent, variant)
    elif frame_name in r02.FRONT_FRAMES:
        if frame_name == "front-plinth-x":
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
        elif frame_name == "front-plinth-y":
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
        else:
            r02.add_front_plinth_x_r02(collection, prefix, palette, accent)
            r02.add_front_plinth_y_r02(collection, prefix, palette, accent)
            r01.logical_box(collection, f"{prefix}_Corner_Cap", (r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BOUNDARY_CENTER, r02.FRONT_BODY_CENTER_Z), (0.18, 0.18, r02.FRONT_BODY_HEIGHT), accent, 0.014)
    elif frame_name == "rear-corner":
        add_theme_wall(collection, prefix, "x", visual_key, wall_surface, accent)
        add_theme_wall(collection, prefix, "y", visual_key, wall_surface, accent)
        corner = material(visual_key, "corner-post", "#8E9AA0" if visual_key != "ocean-facility" else "#315B61", 0.66, 0.26)
        r01.logical_box(collection, f"{prefix}_Corner_Post", (r02.REAR_POST_CENTER, r02.REAR_POST_CENTER, 1.10), (0.18, 0.18, 2.20), corner, 0.012)
    elif frame_name.startswith("rear-wall-x"):
        variant = "base" if frame_name == "rear-wall-x" else "compatibility"
        add_theme_wall(collection, prefix, "x", visual_key, wall_surface, accent, variant)
    elif frame_name.startswith("rear-wall-y"):
        variant = "base" if frame_name == "rear-wall-y" else "compatibility"
        add_theme_wall(collection, prefix, "y", visual_key, wall_surface, accent, variant)
    else:
        spec = frame_window_spec(frame_name)
        if spec is None:
            raise RuntimeError(f"Unknown R10 facility atlas frame: {frame_name}")
        window_variant, half = spec
        allowed = (
            window_variant == "base" and visual_key in {"starter-office", "expansion-office"}
        ) or (
            window_variant.startswith("ocean-") and visual_key == "ocean-facility"
        ) or (
            window_variant.startswith("space-") and visual_key == "space-facility"
        )
        if allowed:
            add_window_y(collection, prefix, visual_key, window_variant, half, wall_surface, accent)
        else:
            add_theme_wall(collection, prefix, "y", visual_key, wall_surface, accent)
            if visual_key == "data-center":
                for obj in collection.objects:
                    obj["facility_sealed_panel"] = True

    for obj in collection.objects:
        obj["stable_asset_id"] = f"facility-atlas/{visual_key}/{frame_name}"
        obj["visual_key"] = visual_key
        obj["frame_name"] = frame_name
        obj["body_shadow_baked"] = False
        obj["r10_material_profile"] = visual_key
    return collection


def configure_r10() -> None:
    r09.configure_r09()
    r02.SCRIPT_PATH = SCRIPT_PATH
    r02.PUBLIC_ROOT = PUBLIC_ROOT
    r02.SOURCE_ROOT = SOURCE_ROOT
    r02.DESIGN_ANCHOR_PATH = DESIGN_ANCHOR_PATH
    r02.BLEND_PATH = BLEND_PATH
    r02.MANIFEST_PATH = MANIFEST_PATH
    r02.VALIDATION_PATH = VALIDATION_PATH
    r02.PACKAGE_REVISION = PACKAGE_REVISION
    r02.REAR_FRAMES = REAR_FRAMES
    r02.BOUNDARY_FRAMES = REAR_FRAMES + r02.FRONT_FRAMES
    r02.SURFACE_OWNERSHIP = {
        "floor": "exclusive-composited",
        "rear": {"strategy": "under-floor-composite", "frames": list(REAR_FRAMES)},
        "front": {"strategy": "alpha-disjoint-world-depth", "frames": list(r02.FRONT_FRAMES)},
    }
    r01.FRAME_NAMES = FRAME_NAMES
    r01.ATLAS_COLUMNS = 6
    r01.ATLAS_ROWS = 5
    r01.THEMES = THEMES
    r07.FRAME_NAMES = FRAME_NAMES
    r07.REAR_FRAMES = REAR_FRAMES
    r02.build_module_r02 = build_module_r10


def layout_styles() -> dict[str, dict[str, Any]]:
    shared = {
        "floorFrames": ["floor-a", "floor-b", "floor-cable"],
        "rearWallXFrames": ["rear-wall-x"],
        "rearWallYFrames": ["rear-wall-y"],
        "rearCornerFrame": "rear-corner",
    }
    return {
        "home": {
            **shared,
            "variantSeed": "home-seamless-window-cap-r09",
            "floorFrames": ["floor-cable"],
            "fixedFixtureFloorFrames": {"founderWorkstation": "floor-b", "serverRack": "floor-a"},
            "rightWallWindowPairs": [list(BASE_WINDOW_PAIR)],
        },
        "starter-office": {
            **shared,
            "variantSeed": "modern-white-office-r10",
            "rightWallWindowPairs": [list(BASE_WINDOW_PAIR), list(BASE_WINDOW_PAIR)],
        },
        "expansion-office": {
            **shared,
            "variantSeed": "modern-white-office-r10",
            "rightWallWindowPairs": [list(BASE_WINDOW_PAIR)] * 4,
        },
        "data-center": {
            **shared,
            "variantSeed": "data-center-sealed-white-r10",
            "rightWallWindowPairs": [],
        },
        "ocean-facility": {
            **shared,
            "variantSeed": "ocean-facility-teal-r10",
            "rightWallWindowPairs": [list(pair) for pair in OCEAN_WINDOW_PAIRS],
        },
        "space-facility": {
            **shared,
            "variantSeed": "space-facility-hull-r10",
            "rightWallWindowPairs": [list(pair) for pair in SPACE_WINDOW_PAIRS],
        },
    }


def restore_approved_home_frames(manifest: dict[str, Any]) -> int:
    for scale in (1, 2):
        for frame_name in LEGACY_FRAME_NAMES:
            source = R09_SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png"
            target = SOURCE_ROOT / f"frames-{scale}x" / source.name
            if not source.exists():
                raise RuntimeError(f"Missing immutable R09 home frame: {source}")
            shutil.copyfile(source, target)
        frame_paths = {
            frame_name: SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png"
            for frame_name in FRAME_NAMES
        }
        image_path = PUBLIC_ROOT / f"home_{scale}x.png"
        frames = r02.ORIGINAL_PACK_ATLAS(frame_paths, image_path, scale)
        atlas_path = PUBLIC_ROOT / f"home_{scale}x.atlas.json"
        r01.write_phaser_atlas(atlas_path, image_path.name, frames, scale, manifest["projection"]["origin1x"])
        home = next(atlas for atlas in manifest["atlases"] if atlas["visualKey"] == "home")
        representation = next(item for item in home["representations"] if item["pixelScale"] == scale)
        representation["frames"] = frames
        representation["imageSha256"] = r01.sha256(image_path)
        representation["atlasSha256"] = r01.sha256(atlas_path)
    return len(LEGACY_FRAME_NAMES) * 2


def same_frame_pixels(left: Path, right: Path) -> bool:
    left_width, left_height, left_pixels = r04.read_rgba8_png(left)
    right_width, right_height, right_pixels = r04.read_rgba8_png(right)
    return (left_width, left_height) == (right_width, right_height) and left_pixels == right_pixels


def compare_profile_frames(left_visual: str, right_visual: str) -> bool:
    return all(
        same_frame_pixels(
            SOURCE_ROOT / f"frames-{scale}x" / f"{left_visual}__{frame_name}_{scale}x.png",
            SOURCE_ROOT / f"frames-{scale}x" / f"{right_visual}__{frame_name}_{scale}x.png",
        )
        for scale in (1, 2)
        for frame_name in FRAME_NAMES
    )


def specialized_window_pixel_hashes() -> dict[str, str]:
    frames = (*OCEAN_WINDOW_PAIRS, *SPACE_WINDOW_PAIRS)
    return {
        frame_name: r01.sha256(
            SOURCE_ROOT
            / "frames-1x"
            / f"{'ocean-facility' if '-ocean-' in frame_name else 'space-facility'}__{frame_name}_1x.png"
        )
        for pair in frames
        for frame_name in pair
    }


def facility_floor_pixel_hashes() -> dict[str, dict[str, str]]:
    return {
        visual_key: {
            frame_name: r01.sha256(
                SOURCE_ROOT / "frames-1x" / f"{visual_key}__{frame_name}_1x.png"
            )
            for frame_name in r02.FLOOR_FRAMES
        }
        for visual_key in ("starter-office", "expansion-office", "data-center", "ocean-facility", "space-facility")
    }


def finalize_r10_contract() -> dict[str, Any]:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    restored_count = restore_approved_home_frames(manifest)
    r09_manifest = json.loads((R09_PUBLIC_ROOT / "facility-tile-atlas-r09.manifest.json").read_text(encoding="utf-8"))
    manifest["projection"]["visualMetrics"] = r09_manifest["projection"]["visualMetrics"]
    profiles = layout_styles()
    for atlas in manifest["atlases"]:
        atlas["layoutStyle"] = profiles[atlas["visualKey"]]
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    home_preserved = all(
        same_frame_pixels(
            SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png",
            R09_SOURCE_ROOT / f"frames-{scale}x" / f"home__{frame_name}_{scale}x.png",
        )
        for scale in (1, 2)
        for frame_name in LEGACY_FRAME_NAMES
    )
    modern_profiles_match = compare_profile_frames("starter-office", "expansion-office")
    ocean_variants = {
        str(obj.get("window_variant"))
        for obj in bpy.data.objects
        if obj.get("visual_key") == "ocean-facility" and obj.get("window_variant")
    }
    space_variants = {
        str(obj.get("window_variant"))
        for obj in bpy.data.objects
        if obj.get("visual_key") == "space-facility" and obj.get("window_variant")
    }
    data_window_objects = [
        obj for obj in bpy.data.objects
        if obj.get("visual_key") == "data-center" and obj.get("frame_name") in WINDOW_FRAME_NAMES
    ]
    window_pixel_hashes = specialized_window_pixel_hashes()
    ocean_wall_hash = r01.sha256(SOURCE_ROOT / "frames-1x" / "ocean-facility__rear-wall-y_1x.png")
    space_wall_hash = r01.sha256(SOURCE_ROOT / "frames-1x" / "space-facility__rear-wall-y_1x.png")
    window_pair_signatures = {
        variant: tuple(window_pixel_hashes[frame_name] for frame_name in pair)
        for variant, pair in (
            ("ocean-porthole", OCEAN_WINDOW_PAIRS[0]),
            ("ocean-oval", OCEAN_WINDOW_PAIRS[1]),
            ("ocean-observation", OCEAN_WINDOW_PAIRS[2]),
            ("space-angular", SPACE_WINDOW_PAIRS[0]),
            ("space-round", SPACE_WINDOW_PAIRS[1]),
            ("space-panoramic", SPACE_WINDOW_PAIRS[2]),
        )
    }
    specialized_windows_differ_from_walls = all(
        digest != (ocean_wall_hash if "-ocean-" in frame_name else space_wall_hash)
        for frame_name, digest in window_pixel_hashes.items()
    )
    specialized_window_styles_are_distinct = len(set(window_pair_signatures.values())) == 6
    floor_pixel_hashes = facility_floor_pixel_hashes()
    floor_signatures = {
        visual_key: tuple(frames[frame_name] for frame_name in r02.FLOOR_FRAMES)
        for visual_key, frames in floor_pixel_hashes.items()
    }
    floor_frames_are_distinct_within_theme = all(len(set(signature)) == 3 for signature in floor_signatures.values())
    themed_floor_profiles_are_distinct = (
        floor_signatures["starter-office"] == floor_signatures["expansion-office"]
        and len({
            floor_signatures["starter-office"],
            floor_signatures["data-center"],
            floor_signatures["ocean-facility"],
            floor_signatures["space-facility"],
        }) == 4
    )
    scene = bpy.context.scene
    scene.name = "Facility_Tile_Atlas_R10"
    scene["asset_id"] = "runtime/facility-tile-atlas-r10"
    scene["package_revision"] = PACKAGE_REVISION
    scene["frame_contract"] = list(FRAME_NAMES)
    scene["r09_home_frames_preserved"] = restored_count
    scene["starter_expansion_material_profile_shared"] = modern_profiles_match
    scene["data_center_window_pair_count"] = 0
    scene["ocean_window_variants"] = sorted(ocean_variants)
    scene["space_window_variants"] = sorted(space_variants)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)

    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    checks = validation["checks"]
    checks.update({
        "complete_twenty_seven_frame_r10_atlases": all(
            len(representation["frames"]) == len(FRAME_NAMES)
            for atlas in manifest["atlases"]
            for representation in atlas["representations"]
        ),
        "r10_atlas_dimensions_are_6x5": all(
            representation["dimensions"] == [960 * representation["pixelScale"], 800 * representation["pixelScale"]]
            for atlas in manifest["atlases"]
            for representation in atlas["representations"]
        ),
        "r09_home_pixels_preserved": home_preserved and restored_count == 30,
        "starter_and_expansion_material_frames_match": modern_profiles_match,
        "data_center_is_sealed_and_windowless": (
            profiles["data-center"]["rightWallWindowPairs"] == []
            and bool(data_window_objects)
            and all(obj.get("facility_sealed_panel") for obj in data_window_objects)
        ),
        "ocean_has_three_distinct_window_pairs": ocean_variants == {"ocean-porthole", "ocean-oval", "ocean-observation"},
        "space_has_three_distinct_window_pairs": space_variants == {"space-angular", "space-round", "space-panoramic"},
        "specialized_window_pixels_differ_from_plain_walls": specialized_windows_differ_from_walls,
        "six_specialized_window_styles_have_distinct_pixels": specialized_window_styles_are_distinct,
        "three_floor_variants_are_pixel_distinct_within_each_facility": floor_frames_are_distinct_within_theme,
        "modern_data_ocean_space_floor_profiles_are_pixel_distinct": themed_floor_profiles_are_distinct,
        "facility_layout_profiles_are_exact": (
            len(profiles["home"]["rightWallWindowPairs"]) == 1
            and len(profiles["starter-office"]["rightWallWindowPairs"]) == 2
            and len(profiles["expansion-office"]["rightWallWindowPairs"]) == 4
            and len(profiles["data-center"]["rightWallWindowPairs"]) == 0
            and len(profiles["ocean-facility"]["rightWallWindowPairs"]) == 3
            and len(profiles["space-facility"]["rightWallWindowPairs"]) == 3
        ),
        "r10_successor_paths_do_not_target_r09": PUBLIC_ROOT.name == "r10" and SOURCE_ROOT.name == PACKAGE_REVISION,
    })
    validation["measured"].update({
        "framesPerAtlas": len(FRAME_NAMES),
        "atlasGrid": [6, 5],
        "restoredR09HomeFrameRepresentations": restored_count,
        "oceanWindowVariants": sorted(ocean_variants),
        "spaceWindowVariants": sorted(space_variants),
        "specializedWindowPixelSha256": window_pixel_hashes,
        "specializedWindowPairSignatures": {
            variant: list(signature) for variant, signature in window_pair_signatures.items()
        },
        "facilityFloorPixelSha256": floor_pixel_hashes,
        "facilityFloorSignatures": {
            visual_key: list(signature) for visual_key, signature in floor_signatures.items()
        },
        "dataCenterWindowPairCount": 0,
    })
    validation["source"].update({
        "blendFile": str(BLEND_PATH),
        "blendSha256": r01.sha256(BLEND_PATH),
        "scriptFile": str(SCRIPT_PATH),
        "scriptSha256": r01.sha256(SCRIPT_PATH),
        "r09BuilderFile": str(R09_SCRIPT_PATH),
        "r09BuilderSha256": r01.sha256(R09_SCRIPT_PATH),
        "designAnchor": str(DESIGN_ANCHOR_PATH),
        "designAnchorSha256": r01.sha256(DESIGN_ANCHOR_PATH),
        "manifestFile": str(MANIFEST_PATH),
        "manifestSha256": r01.sha256(MANIFEST_PATH),
    })
    validation["status"] = "pass" if all(checks.values()) else "fail"
    VALIDATION_PATH.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if validation["status"] != "pass":
        failed = [name for name, passed in checks.items() if not passed]
        raise RuntimeError(f"Facility Tile Atlas R10 validation failed: {failed}")
    return {
        "manifestSha256": r01.sha256(MANIFEST_PATH),
        "checks": len(checks),
        "framesPerAtlas": len(FRAME_NAMES),
        "homeFramesPreserved": restored_count,
    }


def main() -> None:
    if not DESIGN_ANCHOR_SOURCE_PATH.exists():
        raise RuntimeError(f"Missing R10 design authority: {DESIGN_ANCHOR_SOURCE_PATH}")
    approved_reference = R09_SOURCE_ROOT / "approved-home-office-reference.png"
    if not approved_reference.exists():
        raise RuntimeError(f"Missing approved R09 home reference: {approved_reference}")
    SOURCE_ROOT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)
    shutil.copyfile(approved_reference, APPROVED_REFERENCE_PATH)
    configure_r10()
    r02.main()
    metrics = finalize_r10_contract()
    print(json.dumps({
        "status": "pass",
        "manifest": str(MANIFEST_PATH),
        "validation": str(VALIDATION_PATH),
        "blend": str(BLEND_PATH),
        **metrics,
    }, indent=2), flush=True)


if __name__ == "__main__":
    main()
