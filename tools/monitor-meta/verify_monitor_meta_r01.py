"""Independently verify the generated monitor-meta R01 runtime package."""

from __future__ import annotations

import hashlib
import json
import re
import struct
from pathlib import Path

try:
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
except ImportError:
    bpy = None
    world_to_camera_view = None
    Vector = None


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
PUBLIC_ROOT = REPO_ROOT / "public" / "assets" / "runtime" / "monitor-meta" / "r01"
DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"
BLEND_PATH = DOCS_ROOT / "assets" / "work" / "drafts" / "3d" / "monitor-meta-r01" / "monitor-meta-r01.blend"
MANIFEST_PATH = PUBLIC_ROOT / "monitor-meta-r01.manifest.json"
VALIDATION_PATH = PUBLIC_ROOT / "monitor-meta-r01.technical-validation.json"
AUTHORITY_SHA256 = "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"
EXPECTED_APERTURE = {"x": 190, "y": 107, "width": 900, "height": 506}
EXPECTED_QUAD = [[190, 107], [1090, 107], [1090, 613], [190, 613]]
EXPECTED_BEZEL = {
    "construction": "single-continuous-rectangular-ring",
    "objectName": "Bezel_Continuous_Rail",
    "cornerJoin": "coplanar-continuous",
    "continuousCorners": ["top-left", "top-right", "bottom-right", "bottom-left"],
    "innerBoundsWorld": {"left": -0.22, "right": 0.22, "bottom": 1.096311111, "top": 1.343688889},
    "railWidthWorld": 0.022,
    "depthWorld": 0.012,
    "centerY": -0.075,
}
EXPECTED_RACK_HEIGHT_SCALE = 1.3
EXPECTED_RACK_COMPONENTS = {
    "HomeOffice_Compact_Rack_Chassis": (-1.24, 0.12, 0.82, 0.74, 0.71, 1.42),
    "HomeOffice_Compact_Rack_Front": (-1.24, -0.265, 0.68, 0.045, 0.71, 1.18),
    "HomeOffice_Compact_Rack_Top_Cap": (-1.24, -0.275, 0.74, 0.07, 1.365, 0.09),
    "HomeOffice_Compact_Rack_Bottom_Plinth": (-1.24, -0.27, 0.86, 0.76, 0.07, 0.14),
    "HomeOffice_Compact_Rack_Rail_00": (-1.56, -0.295, 0.04, 0.04, 0.71, 1.10),
    "HomeOffice_Compact_Rack_Rail_01": (-0.92, -0.295, 0.04, 0.04, 0.71, 1.10),
    "HomeOffice_Compact_Rack_Vent_00": (-1.24, -0.315, 0.50, 0.025, 1.20, 0.035),
    "HomeOffice_Compact_Rack_Vent_01": (-1.24, -0.315, 0.50, 0.025, 1.13, 0.035),
    "HomeOffice_Compact_Rack_Vent_02": (-1.24, -0.315, 0.50, 0.025, 0.25, 0.035),
}
EXPECTED_ENVIRONMENT = {
    "setting": "bright-warm-starter-home-office",
    "recognitionPriority": "first-pass-broad-silhouettes",
    "monitorRole": "physical-counterpart-of-founder-workstation",
    "observerCue": "empty-chair-facing-starter-workstation",
    "humanPresence": "absent",
    "readableText": False,
    "requiredCues": [
        "starter-personal-pc-desk-form",
        "side-desktop-tower",
        "empty-chair",
        "adjacent-compact-rack",
        "warm-paneled-home-shell",
    ],
    "palette": ["warm-cream", "light-natural-wood", "home-tile", "sage", "steel-blue", "monitor-cyan"],
    "spatialComposition": {
        "rackSide": "screen-left-of-workstation",
        "relationVisibleInViews": ["monitor-mid", "room-wide"],
        "scaleAuthority": "starter-home-runtime-assets",
        "ratioContracts": {
            "rackWidthToDeskWidth": [0.45, 0.60],
            "rackHeightToDesktopTowerHeight": [2.2, 2.9],
            "rackTopToMonitorTop": [1.15, 1.45],
            "monitorWidthToDeskWidth": [0.30, 0.45],
            "chairSeatTopToDeskTop": [0.45, 0.55],
            "chairBackTopToDeskTop": [0.95, 1.15],
        },
    },
    "lightingDesign": {
        "mode": "bright-warm-starter-home",
        "windowState": "soft-daylight",
        "exposureEv": -0.25,
        "blackScreenRemainsUnlit": True,
    },
    "continuityReference": {
        "facilityId": "home",
        "fixedItems": ["home-personal-pc-desk:o000@(0,0)", "home-compact-rack:o000@(0,2)"],
        "formPackages": ["personal-pc-desk-r02", "compact-rack-c3-b-r01p02"],
        "interpretation": "real-world-counterpart-not-exact-copy",
    },
}
HOME_OFFICE_CUE_OBJECTS = {
    "starter-personal-pc-desk-form": ("HomeOffice_Desk_Top", "HomeOffice_Starter_Desk_Pedestal"),
    "side-desktop-tower": ("HomeOffice_PC_Tower_Chassis", "HomeOffice_PC_Tower_Front"),
    "empty-chair": ("HomeOffice_Empty_Chair_Back", "HomeOffice_Empty_Chair_Seat"),
    "adjacent-compact-rack": (
        "HomeOffice_Compact_Rack_Chassis",
        "HomeOffice_Compact_Rack_Front",
    ),
    "warm-paneled-home-shell": (
        "HomeOffice_Back_Wall",
        "HomeOffice_Window_Day_Glass",
        "HomeOffice_Light_Wood_Floor",
        "HomeOffice_Home_Tile_00",
    ),
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def png_ihdr(path: Path) -> tuple[int, int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise AssertionError(f"Not a PNG: {path}")
    width, height, _depth, color_type = struct.unpack(">IIBB", data[16:26])
    return width, height, color_type


def rect_inside(inner: dict, outer: dict) -> bool:
    return (
        inner["x"] >= outer["x"]
        and inner["y"] >= outer["y"]
        and inner["x"] + inner["width"] <= outer["x"] + outer["width"] + 0.001
        and inner["y"] + inner["height"] <= outer["y"] + outer["height"] + 0.001
    )


def verify_bezel_geometry(manifest: dict, errors: list[str]) -> None:
    geometry = manifest.get("bezelGeometry")
    if geometry != EXPECTED_BEZEL:
        errors.append("bezel manifest geometry contract")
        return
    if bpy is None:
        errors.append("bezel blend verification requires Blender Python")
        return
    if not BLEND_PATH.exists():
        errors.append("bezel source blend missing")
        return

    bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH), load_ui=False)
    rail_names = sorted(
        obj.name for obj in bpy.data.objects
        if obj.name.startswith("Bezel_") and obj.name.endswith("_Rail")
    )
    if rail_names != [geometry["objectName"]]:
        errors.append(f"bezel rail object set {rail_names}")
        return
    bezel = bpy.data.objects.get(geometry["objectName"])
    if bezel is None or bezel.type != "MESH":
        errors.append("bezel ring mesh missing")
        return
    if len(bezel.data.vertices) != 16 or len(bezel.data.polygons) != 16:
        errors.append("bezel ring topology counts")
    if any(len(polygon.vertices) != 4 for polygon in bezel.data.polygons):
        errors.append("bezel ring non-quad face")
    if len(bezel.modifiers) != 0:
        errors.append("bezel ring modifier can deform corners")

    bounds = geometry["innerBoundsWorld"]
    width = geometry["railWidthWorld"]
    front_y = geometry["centerY"] - geometry["depthWorld"] / 2.0
    back_y = geometry["centerY"] + geometry["depthWorld"] / 2.0
    layer = {
        (bounds["left"] - width, front_y, bounds["top"] + width),
        (bounds["right"] + width, front_y, bounds["top"] + width),
        (bounds["right"] + width, front_y, bounds["bottom"] - width),
        (bounds["left"] - width, front_y, bounds["bottom"] - width),
        (bounds["left"], front_y, bounds["top"]),
        (bounds["right"], front_y, bounds["top"]),
        (bounds["right"], front_y, bounds["bottom"]),
        (bounds["left"], front_y, bounds["bottom"]),
    }
    expected_vertices = layer | {(x, back_y, z) for x, _y, z in layer}
    actual_vertices = [tuple(float(value) for value in (bezel.matrix_world @ vertex.co)) for vertex in bezel.data.vertices]
    expected_vertices = [tuple(float(value) for value in vertex) for vertex in expected_vertices]
    vertices_match = len(actual_vertices) == len(expected_vertices) and all(
        any(max(abs(left - right) for left, right in zip(actual_vertex, expected_vertex)) <= 1e-6 for actual_vertex in actual_vertices)
        for expected_vertex in expected_vertices
    )
    if not vertices_match:
        errors.append("bezel ring world vertices")

    adjacency = {index: set() for index in range(len(bezel.data.vertices))}
    for polygon in bezel.data.polygons:
        indices = list(polygon.vertices)
        for index, neighbor in zip(indices, indices[1:] + indices[:1]):
            adjacency[index].add(neighbor)
            adjacency[neighbor].add(index)
    visited: set[int] = set()
    pending = [0] if adjacency else []
    while pending:
        index = pending.pop()
        if index in visited:
            continue
        visited.add(index)
        pending.extend(adjacency[index] - visited)
    if len(visited) != 16:
        errors.append("bezel ring disconnected topology")
    if bezel.get("construction") != geometry["construction"] or bezel.get("corner_join") != geometry["cornerJoin"]:
        errors.append("bezel blend custom-property contract")


def verify_home_office_environment(manifest: dict, errors: list[str]) -> None:
    if manifest.get("environmentDesign") != EXPECTED_ENVIRONMENT:
        errors.append("home-office semantic contract")
    room_wide = next((view for view in manifest.get("views", []) if view.get("viewId") == "room-wide"), None)
    if room_wide is None or room_wide.get("narrativeRole") != "bright-starter-home-workstation-reveal":
        errors.append("home-office wide narrative role")
    if bpy is None:
        errors.append("home-office blend verification requires Blender Python")
        return
    if not BLEND_PATH.exists():
        errors.append("home-office source blend missing")
        return
    if Path(bpy.data.filepath).resolve() != BLEND_PATH.resolve():
        bpy.ops.wm.open_mainfile(filepath=str(BLEND_PATH), load_ui=False)
    for cue, object_names in HOME_OFFICE_CUE_OBJECTS.items():
        missing = [name for name in object_names if bpy.data.objects.get(name) is None]
        if missing:
            errors.append(f"home-office cue {cue}: {missing}")
    scene = bpy.data.scenes.get("Monitor_Meta_R01")
    if scene is None:
        errors.append("home-office scene missing")
    else:
        if scene.get("environment_setting") != EXPECTED_ENVIRONMENT["setting"]:
            errors.append("home-office blend setting")
        if scene.get("observer_cue") != EXPECTED_ENVIRONMENT["observerCue"]:
            errors.append("home-office blend observer cue")
        if scene.get("human_presence") != "absent":
            errors.append("home-office blend human presence")
        if scene.get("rack_screen_side") != "screen-left-of-workstation":
            errors.append("home-office rack screen side")
        if abs(float(scene.get("rack_height_scale", 0.0)) - EXPECTED_RACK_HEIGHT_SCALE) > 1e-9:
            errors.append("home-office rack height scale")
        if abs(float(scene.get("rack_height_world", 0.0)) - 1.846) > 1e-9:
            errors.append("home-office rack height world")
        if scene.get("lighting_mode") != "bright-warm-starter-home":
            errors.append("home-office lighting mode")
        if scene.get("continuity_facility_id") != "home":
            errors.append("home-office continuity facility")
        if scene.get("continuity_fixed_items") != "home-personal-pc-desk:o000@(0,0),home-compact-rack:o000@(0,2)":
            errors.append("home-office continuity fixed items")
        if scene.get("continuity_form_packages") != "personal-pc-desk-r02,compact-rack-c3-b-r01p02":
            errors.append("home-office continuity form packages")
    if any(obj.type == "FONT" for obj in bpy.data.objects):
        errors.append("home-office readable text object")
    if any("person" in obj.name.casefold() or "human" in obj.name.casefold() for obj in bpy.data.objects):
        errors.append("home-office visible person object")
    desk = bpy.data.objects.get("HomeOffice_Desk_Top")
    tower = bpy.data.objects.get("HomeOffice_PC_Tower_Chassis")
    monitor = bpy.data.objects.get("Monitor_Main_Housing")
    chair_seat = bpy.data.objects.get("HomeOffice_Empty_Chair_Seat")
    chair_back = bpy.data.objects.get("HomeOffice_Empty_Chair_Back")
    rack = bpy.data.objects.get("HomeOffice_Compact_Rack_Chassis")
    if (
        desk is None
        or tower is None
        or monitor is None
        or chair_seat is None
        or chair_back is None
        or rack is None
        or Vector is None
    ):
        errors.append("home-office starter-layout objects")
    else:
        def bounds(obj) -> dict[str, float]:
            points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
            return {
                "minX": min(point.x for point in points),
                "maxX": max(point.x for point in points),
                "minZ": min(point.z for point in points),
                "maxZ": max(point.z for point in points),
            }

        desk_bounds = bounds(desk)
        tower_bounds = bounds(tower)
        monitor_bounds = bounds(monitor)
        chair_seat_bounds = bounds(chair_seat)
        chair_back_bounds = bounds(chair_back)
        rack_bounds = bounds(rack)
        screen_bottom = EXPECTED_BEZEL["innerBoundsWorld"]["bottom"]
        screen_left = EXPECTED_BEZEL["innerBoundsWorld"]["left"]
        if chair_back_bounds["maxZ"] >= screen_bottom or tower_bounds["maxZ"] >= screen_bottom or rack_bounds["maxX"] >= screen_left:
            errors.append("home-office starter-layout aperture clearance")
        rack_gap = desk_bounds["minX"] - rack_bounds["maxX"]
        if not 0.0 < rack_gap < 0.25:
            errors.append("home-office desk-rack adjacency")
        measured_ratios = {
            "rackWidthToDeskWidth": (
                (rack_bounds["maxX"] - rack_bounds["minX"])
                / (desk_bounds["maxX"] - desk_bounds["minX"])
            ),
            "rackHeightToDesktopTowerHeight": (
                (rack_bounds["maxZ"] - rack_bounds["minZ"])
                / (tower_bounds["maxZ"] - tower_bounds["minZ"])
            ),
            "rackTopToMonitorTop": rack_bounds["maxZ"] / monitor_bounds["maxZ"],
            "monitorWidthToDeskWidth": (
                (monitor_bounds["maxX"] - monitor_bounds["minX"])
                / (desk_bounds["maxX"] - desk_bounds["minX"])
            ),
            "chairSeatTopToDeskTop": chair_seat_bounds["maxZ"] / desk_bounds["maxZ"],
            "chairBackTopToDeskTop": chair_back_bounds["maxZ"] / desk_bounds["maxZ"],
        }
        ratio_contracts = EXPECTED_ENVIRONMENT["spatialComposition"]["ratioContracts"]
        for name, measured in measured_ratios.items():
            lower, upper = ratio_contracts[name]
            if not lower <= measured <= upper:
                errors.append(f"home-office source ratio {name}={measured:.6f}")
        if desk.get("continuity_role") != "home-personal-pc-desk" or desk.get("fixed_layout_reference") != "o000@(0,0)":
            errors.append("home-office desk continuity role")
        if tower.get("continuity_role") != "side-desktop-tower":
            errors.append("home-office tower continuity role")
        if rack.get("continuity_role") != "home-compact-rack" or rack.get("fixed_layout_reference") != "o000@(0,2)":
            errors.append("home-office rack continuity role")
        if abs(float(rack.get("height_scale", 0.0)) - EXPECTED_RACK_HEIGHT_SCALE) > 1e-9:
            errors.append("home-office rack object height scale")

        for object_name, (x, y, width, depth, base_center_z, base_height) in EXPECTED_RACK_COMPONENTS.items():
            component = bpy.data.objects.get(object_name)
            if component is None:
                errors.append(f"home-office rack component missing {object_name}")
                continue
            expected_location = (x, y, base_center_z * EXPECTED_RACK_HEIGHT_SCALE)
            expected_dimensions = (width, depth, base_height * EXPECTED_RACK_HEIGHT_SCALE)
            if any(abs(float(component.location[index]) - expected_location[index]) > 1e-6 for index in range(3)):
                errors.append(f"home-office rack component location {object_name}")
            if any(abs(float(component.dimensions[index]) - expected_dimensions[index]) > 1e-6 for index in range(3)):
                errors.append(f"home-office rack component dimensions {object_name}")
        plinth = bpy.data.objects.get("HomeOffice_Compact_Rack_Bottom_Plinth")
        if abs(rack_bounds["minZ"]) > 1e-6 or plinth is None or abs(bounds(plinth)["minZ"]) > 1e-6:
            errors.append("home-office rack floor anchor")

        camera = scene.camera if scene is not None else None
        if camera is None or world_to_camera_view is None:
            errors.append("home-office authored-view projection camera")
        else:
            manifest_views = {view["viewId"]: view for view in manifest.get("views", [])}
            for view_id in EXPECTED_ENVIRONMENT["spatialComposition"]["relationVisibleInViews"]:
                view = manifest_views.get(view_id)
                if view is None:
                    errors.append(f"home-office missing relation view {view_id}")
                    continue
                camera.location = tuple(view["camera"]["location"])
                camera.rotation_euler = (
                    Vector(tuple(view["camera"]["target"])) - camera.location
                ).to_track_quat("-Z", "Y").to_euler()
                bpy.context.view_layer.update()
                rack_center = world_to_camera_view(scene, camera, rack.location)
                desk_center = world_to_camera_view(scene, camera, desk.location)
                rack_corners = [world_to_camera_view(scene, camera, rack.matrix_world @ Vector(corner)) for corner in rack.bound_box]
                desk_corners = [world_to_camera_view(scene, camera, desk.matrix_world @ Vector(corner)) for corner in desk.bound_box]
                rack_visible = max(point.x for point in rack_corners) >= 0.0 and min(point.x for point in rack_corners) <= 1.0 and max(point.y for point in rack_corners) >= 0.0 and min(point.y for point in rack_corners) <= 1.0
                desk_visible = max(point.x for point in desk_corners) >= 0.0 and min(point.x for point in desk_corners) <= 1.0 and max(point.y for point in desk_corners) >= 0.0 and min(point.y for point in desk_corners) <= 1.0
                if not rack_visible or not desk_visible or rack_center.x >= desk_center.x:
                    errors.append(f"home-office rack screen-left relation {view_id}")


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    prior = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    if manifest.get("schemaVersion") != "1.0.0" or manifest.get("recordType") != "monitor-meta-package":
        errors.append("manifest identity")
    if manifest.get("packageRevision") != "monitor-meta-r01" or manifest.get("status") != "first-pass-integrated":
        errors.append("revision/status")
    if manifest.get("authoritySha256") != AUTHORITY_SHA256:
        errors.append("authority")
    if manifest.get("logicalCanvas1x") != [1280, 720]:
        errors.append("logical canvas")
    if manifest.get("proceduralOverlay", {}).get("staticNoiseBaked") is not False:
        errors.append("static baked")
    if manifest.get("proceduralOverlay", {}).get("screenUiBaked") is not False:
        errors.append("ui baked")
    if manifest.get("environmentDesign") != EXPECTED_ENVIRONMENT:
        errors.append("environment design")

    views = manifest.get("views", [])
    expected_views = ["monitor-close", "monitor-mid", "room-wide"]
    if [view.get("viewId") for view in views] != expected_views:
        errors.append("view order")
    distances: list[float] = []
    sha_pattern = re.compile(r"^[A-F0-9]{64}$")
    representation_count = 0
    for view in views:
        view_id = view.get("viewId")
        camera = view.get("camera", {})
        if camera.get("lensMm") != manifest.get("cameraPath", {}).get("sharedLensMm"):
            errors.append(f"shared lens {view_id}")
        distances.append(camera.get("distanceFromScreen", 0.0))
        screen = view.get("screenRect1x", {})
        safe = view.get("safeAreaRect1x", {})
        if not rect_inside(safe, screen):
            errors.append(f"safe area {view_id}")
        if view_id == "monitor-close":
            if screen != EXPECTED_APERTURE or view.get("screenQuad1x") != EXPECTED_QUAD:
                errors.append("title aperture")
        representations = view.get("representations", [])
        representation_count += len(representations)
        pairs = {(record.get("state"), record.get("resolution")) for record in representations}
        if pairs != {(state, resolution) for state in ("live", "black") for resolution in ("1x", "2x")}:
            errors.append(f"representation pair {view_id}")
        live_hashes: dict[str, str] = {}
        black_hashes: dict[str, str] = {}
        for record in representations:
            path = REPO_ROOT / "public" / record["publicUrl"].lstrip("/")
            if not path.exists():
                errors.append(f"missing {path}")
                continue
            width, height, color_type = png_ihdr(path)
            expected_dimensions = [1280, 720] if record["resolution"] == "1x" else [2560, 1440]
            if [width, height] != expected_dimensions or record.get("dimensions") != expected_dimensions:
                errors.append(f"dimensions {path.name}")
            if color_type != 6:
                errors.append(f"rgba {path.name}")
            digest = sha256(path)
            if digest != record.get("sha256") or not sha_pattern.fullmatch(record.get("sha256", "")):
                errors.append(f"hash {path.name}")
            expected_scale = 1.0 if record["resolution"] == "1x" else 0.5
            if record.get("displayScale") != expected_scale:
                errors.append(f"display scale {path.name}")
            if record["state"] == "live":
                live_hashes[record["resolution"]] = digest
            else:
                black_hashes[record["resolution"]] = digest
        if any(live_hashes.get(resolution) == black_hashes.get(resolution) for resolution in ("1x", "2x")):
            errors.append(f"live black byte equality {view_id}")

    if representation_count != 12:
        errors.append(f"representation count {representation_count}")
    if len(distances) != 3 or not distances[0] < distances[1] < distances[2]:
        errors.append("dolly order")
    close_live = next(
        record
        for view in views if view["viewId"] == "monitor-close"
        for record in view["representations"]
        if record["state"] == "live" and record["resolution"] == "1x"
    )
    if close_live.get("publicUrl") != "/assets/runtime/monitor-meta/r01/monitor-meta-room_1x.png":
        errors.append("title 1x URL")
    if close_live.get("textureKey") != "llm.presentation::monitor-meta/room::monitor-meta-r01::1x":
        errors.append("title 1x key")
    if prior.get("status") != "pass" or not all(prior.get("checks", {}).values()):
        errors.append("build-time validation")
    if prior.get("titleApertureCalibration", {}).get("maxErrorPixels1x", 999.0) > 0.01:
        errors.append("measured title aperture")
    if prior.get("checks", {}).get("singleContinuousBezelRail") is not True:
        errors.append("build-time bezel continuity")
    if prior.get("checks", {}).get("homeOfficeCueObjectsPresent") is not True:
        errors.append("build-time home-office cue objects")
    if prior.get("checks", {}).get("homeOfficeSemanticContract") is not True:
        errors.append("build-time home-office semantic contract")
    if prior.get("checks", {}).get("rackScreenLeftInEveryVisibleAuthoredView") is not True:
        errors.append("build-time rack screen-left authored views")
    if prior.get("checks", {}).get("starterLayoutClearScreenAperture") is not True:
        errors.append("build-time starter-layout aperture clearance")
    if prior.get("checks", {}).get("starterHomeLayoutMatchesReference") is not True:
        errors.append("build-time starter-home layout continuity")
    if prior.get("checks", {}).get("rackVerticalStructureScaledExactly") is not True:
        errors.append("build-time rack vertical structure scale")
    if prior.get("checks", {}).get("noReadableTextOrVisiblePerson") is not True:
        errors.append("build-time no-text/person contract")
    verify_bezel_geometry(manifest, errors)
    verify_home_office_environment(manifest, errors)

    result = {
        "status": "pass" if not errors else "fail",
        "manifestSha256": sha256(MANIFEST_PATH),
        "representationCount": representation_count,
        "viewCount": len(views),
        "titleAperture1x": EXPECTED_APERTURE,
        "titleApertureMaxErrorPixels1x": prior.get("titleApertureCalibration", {}).get("maxErrorPixels1x"),
        "bezelGeometry": manifest.get("bezelGeometry"),
        "environmentDesign": manifest.get("environmentDesign"),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
