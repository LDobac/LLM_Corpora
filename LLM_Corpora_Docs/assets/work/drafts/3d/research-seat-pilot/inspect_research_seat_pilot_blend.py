"""Inspect the saved pilot blend and write measurements taken from the actual scene."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from research_seat_pilot_geometry import CONFIG, validate_geometry


def projected_pixel(scene: bpy.types.Scene, camera: bpy.types.Object, point: Vector) -> list[float]:
    normalized = world_to_camera_view(scene, camera, point)
    return [
        normalized.x * scene.render.resolution_x,
        (1.0 - normalized.y) * scene.render.resolution_y,
    ]


def spatial_bounds(obj: bpy.types.Object) -> list[float]:
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return [
        min(corner.x for corner in corners),
        min(corner.y for corner in corners),
        min(corner.z for corner in corners),
        max(corner.x for corner in corners),
        max(corner.y for corner in corners),
        max(corner.z for corner in corners),
    ]


def planar_bounds(obj: bpy.types.Object) -> list[float]:
    bounds = spatial_bounds(obj)
    return [bounds[0], bounds[1], bounds[3], bounds[4]]


def close_vector(actual: list[float], expected: list[float], tolerance: float = 0.001) -> bool:
    return all(abs(a - e) <= tolerance for a, e in zip(actual, expected))


def main() -> None:
    output_path = Path(sys.argv[sys.argv.index("--") + 1])
    scene = bpy.context.scene
    camera = scene.camera
    work_scale = CONFIG["camera"]["work_scale"]
    origin = projected_pixel(scene, camera, Vector((0.0, 0.0, 0.0)))
    projected = {
        "origin_work_pixels": origin,
        "column_work_pixels": projected_pixel(scene, camera, Vector((1.0, 0.0, 0.0))),
        "row_work_pixels": projected_pixel(scene, camera, Vector((0.0, 1.0, 0.0))),
        "vertical_work_pixels": projected_pixel(scene, camera, Vector((0.0, 0.0, 1.0))),
    }

    def delta(key: str) -> list[float]:
        point = projected[key]
        return [round((point[0] - origin[0]) / work_scale, 6), round((point[1] - origin[1]) / work_scale, 6)]

    actual_column = delta("column_work_pixels")
    actual_row = delta("row_work_pixels")
    actual_vertical = delta("vertical_work_pixels")
    model = bpy.data.collections["MODEL_0DEG_GREYBOX"]
    object_names = sorted(obj.name for obj in model.objects)
    tabletop = bpy.data.objects["Tabletop_L_Short_Return_Convex_Front"]
    drawer = bpy.data.objects["D1_Independent_Drawer"]
    feet = [bpy.data.objects[f"S{index}_T_Foot"] for index in range(1, 4)]
    footprint_x, footprint_y = CONFIG["footprint"]
    tolerance = 1e-6

    def inside_footprint(bounds: list[float]) -> bool:
        return (
            bounds[0] >= -tolerance
            and bounds[1] >= -tolerance
            and bounds[2] <= footprint_x + tolerance
            and bounds[3] <= footprint_y + tolerance
        )

    actual_bounds = {
        "tabletop": [round(value, 6) for value in planar_bounds(tabletop)],
        "drawer": [round(value, 6) for value in planar_bounds(drawer)],
        "support_feet": {
            foot.name.split("_")[0]: [round(value, 6) for value in planar_bounds(foot)] for foot in feet
        },
    }
    tabletop_spatial_bounds = spatial_bounds(tabletop)
    drawer_spatial_bounds = spatial_bounds(drawer)
    actual_drawer_gap = actual_bounds["drawer"][1] - actual_bounds["support_feet"]["S3"][3]
    actual_drawer_air_gap = tabletop_spatial_bounds[2] - drawer_spatial_bounds[5]
    actual_foot_axis_checks = {
        "S1": (actual_bounds["support_feet"]["S1"][3] - actual_bounds["support_feet"]["S1"][1])
        > (actual_bounds["support_feet"]["S1"][2] - actual_bounds["support_feet"]["S1"][0]),
        "S2": (actual_bounds["support_feet"]["S2"][2] - actual_bounds["support_feet"]["S2"][0])
        > (actual_bounds["support_feet"]["S2"][3] - actual_bounds["support_feet"]["S2"][1]),
        "S3": (actual_bounds["support_feet"]["S3"][2] - actual_bounds["support_feet"]["S3"][0])
        > (actual_bounds["support_feet"]["S3"][3] - actual_bounds["support_feet"]["S3"][1]),
    }
    scene_checks = {
        "actual_camera_column_matches_32_neg16": close_vector(actual_column, [32.0, -16.0]),
        "actual_camera_row_matches_neg32_neg16": close_vector(actual_row, [-32.0, -16.0]),
        "actual_tabletop_within_2x1": inside_footprint(actual_bounds["tabletop"]),
        "actual_drawer_within_2x1": inside_footprint(actual_bounds["drawer"]),
        "actual_support_feet_within_2x1": all(
            inside_footprint(bounds) for bounds in actual_bounds["support_feet"].values()
        ),
        "actual_support_foot_axes_match_requirement": all(actual_foot_axis_checks.values()),
        "actual_drawer_gap_to_S3_is_0_03": abs(actual_drawer_gap - 0.03) <= tolerance,
        "actual_drawer_has_0_20_air_gap_below_tabletop": abs(actual_drawer_air_gap - 0.20) <= tolerance,
        "actual_single_tabletop_object": sum(name.startswith("Tabletop_") for name in object_names) == 1,
        "actual_three_T_support_assemblies": all(
            all(f"S{index}_T_{part}" in object_names for part in ("Foot", "Column", "Mount"))
            for index in range(1, 4)
        ),
        "actual_independent_drawer_object": "D1_Independent_Drawer" in object_names
        and drawer.data != tabletop.data,
        "actual_orientation_is_0_degrees": scene.get("orientation_degrees") == 0,
        "actual_no_baked_shadow": scene.get("baked_shadow") is False,
    }
    config_report = validate_geometry(CONFIG)
    report = {
        **config_report,
        "status": "pass" if config_report["status"] == "pass" and all(scene_checks.values()) else "fail",
        "saved_blend": bpy.data.filepath,
        "scene_checks": scene_checks,
        "scene_measurements": {
            "camera_basis_1x_pixels": {
                "column": actual_column,
                "row": actual_row,
                "vertical_per_world_unit": actual_vertical,
            },
            "actual_planar_bounds": actual_bounds,
            "actual_support_foot_axis_checks": actual_foot_axis_checks,
            "actual_drawer_to_S3_gap": round(actual_drawer_gap, 6),
            "actual_drawer_air_gap_below_tabletop": round(actual_drawer_air_gap, 6),
            "model_object_count": len(object_names),
            "model_object_names": object_names,
        },
    }
    output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"ACTUAL_SCENE_VALIDATION={report['status']}")
    print(f"ACTUAL_CAMERA_COLUMN_1X={actual_column}")
    print(f"ACTUAL_CAMERA_ROW_1X={actual_row}")
    print(f"ACTUAL_SCENE_REPORT={output_path}")
    raise SystemExit(0 if report["status"] == "pass" else 1)


if __name__ == "__main__":
    main()
