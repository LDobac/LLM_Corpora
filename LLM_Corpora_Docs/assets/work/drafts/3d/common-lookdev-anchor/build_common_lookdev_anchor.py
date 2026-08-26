"""Build and render the Common Lookdev Anchor R1 review package."""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any

import bpy


HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from common_lookdev_blender import (  # noqa: E402
    add_box,
    add_camera,
    add_common_rig,
    add_root,
    assign_material,
    configure_main_scene,
    create_review_sheet_scene,
    downsample_rgba_box,
    image_alpha_summary,
    make_collection,
    make_material_inventory,
    normalize_rgba_png,
    render_scene,
    set_active_scene,
    set_collection_render_state,
)
from common_lookdev_data import (  # noqa: E402
    AUTHORITY_INPUTS,
    BASELINE_GREYBOX_RIG,
    BEVEL_TIERS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    COUPONS,
    MATERIAL_PRESETS,
    OUTPUTS,
    READABILITY_1X,
    REVISION_POLICY,
    REVIEW_DIR,
    SHADOW_POLICY,
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def record_root(root: bpy.types.Object, coupon_id: str) -> None:
    definition = COUPONS[coupon_id]
    root["label"] = definition["label"]
    root["role"] = definition["role"]
    root["bevel_tiers"] = ",".join(definition["bevel_tiers"])
    root["materials"] = ",".join(definition["materials"])
    root["manual_screen_offset"] = "0,0"


def import_research_seat_control(
    scene: bpy.types.Scene,
    materials: dict[str, bpy.types.Material],
) -> tuple[bpy.types.Collection, bpy.types.Object]:
    source_path = Path(AUTHORITY_INPUTS["gate_4b"]["source"])
    actual_hash = sha256(source_path)
    if actual_hash != AUTHORITY_INPUTS["gate_4b"]["source_sha256"]:
        raise RuntimeError(f"4B read-only control hash mismatch: {actual_hash}")

    container = make_collection(scene, "COUPON_research-seat-control")
    source_collection_names = ["MODEL_0DEG_GREYBOX", "CHAIR_0DEG_GREYBOX"]
    with bpy.data.libraries.load(str(source_path), link=False) as (data_from, data_to):
        missing = sorted(set(source_collection_names) - set(data_from.collections))
        if missing:
            raise RuntimeError(f"4B control collections missing: {missing}")
        data_to.collections = source_collection_names

    imported_collections = [collection for collection in data_to.collections if collection is not None]
    for collection in imported_collections:
        container.children.link(collection)

    root = add_root(container, "research-seat-control", (1.0, 1.0, 0.0), False)
    record_root(root, "research-seat-control")
    root["source_path"] = str(source_path)
    root["source_sha256"] = actual_hash
    root["source_gate"] = "4B-r02"
    imported_objects = {obj for collection in imported_collections for obj in collection.all_objects}
    for obj in sorted(imported_objects, key=lambda value: value.name):
        if obj.parent is None or obj.parent not in imported_objects:
            matrix_world = obj.matrix_world.copy()
            obj.parent = root
            obj.matrix_world = matrix_world
        if obj.type != "MESH":
            continue
        name = obj.name.lower()
        if "tabletop" in name or "drawer" in name:
            material_id, tier = "concrete_resin", "B2"
        elif "mount" in name or "fork" in name or "wheel" in name:
            material_id, tier = "anodized_aluminum", "B1"
        elif "steelblueinset" in name:
            material_id, tier = "molded_plastic_steel_blue", "B3"
        elif "outershell" in name or "_pad" in name:
            material_id, tier = "molded_plastic_graphite", "B3"
        else:
            material_id, tier = "powder_coated_steel", "B2"
        assign_material(obj, materials[material_id], material_id, tier)
        obj["coupon_id"] = "research-seat-control"
        obj["geometry_authority"] = "4B-r02-read-only-copy"
    return container, root


def build_sofa(
    scene: bpy.types.Scene, materials: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Collection, bpy.types.Object]:
    coupon_id = "sofa-coupon"
    collection = make_collection(scene, "COUPON_sofa")
    root = add_root(collection, coupon_id, (1.0, 0.5, 0.0), True)
    record_root(root, coupon_id)
    add_box(collection, root, "Sofa_Frame", (1.0, 0.50, 0.16), (1.72, 0.70, 0.12), materials["powder_coated_steel"], coupon_id, "frame", "B2")
    add_box(collection, root, "Sofa_Seat_Shell", (1.0, 0.47, 0.38), (1.60, 0.62, 0.34), materials["molded_plastic_steel_blue"], coupon_id, "seat-shell", "B3")
    add_box(collection, root, "Sofa_Cushion_Left", (0.61, 0.40, 0.57), (0.70, 0.50, 0.18), materials["concrete_resin"], coupon_id, "cushion-left", "B3")
    add_box(collection, root, "Sofa_Cushion_Right", (1.39, 0.40, 0.57), (0.70, 0.50, 0.18), materials["concrete_resin"], coupon_id, "cushion-right", "B3")
    add_box(collection, root, "Sofa_Back_Left", (0.61, 0.76, 0.86), (0.70, 0.20, 0.68), materials["molded_plastic_steel_blue"], coupon_id, "back-left", "B3")
    add_box(collection, root, "Sofa_Back_Right", (1.39, 0.76, 0.86), (0.70, 0.20, 0.68), materials["molded_plastic_steel_blue"], coupon_id, "back-right", "B3")
    add_box(collection, root, "Sofa_Arm_Left", (0.13, 0.50, 0.62), (0.20, 0.70, 0.78), materials["molded_plastic_steel_blue"], coupon_id, "arm-left", "B3")
    add_box(collection, root, "Sofa_Arm_Right", (1.87, 0.50, 0.62), (0.20, 0.70, 0.78), materials["molded_plastic_steel_blue"], coupon_id, "arm-right", "B3")
    return collection, root


def build_small_equipment(
    scene: bpy.types.Scene, materials: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Collection, bpy.types.Object]:
    coupon_id = "small-equipment-coupon"
    collection = make_collection(scene, "COUPON_small-equipment")
    root = add_root(collection, coupon_id, (1.0, 0.5, 0.0), True)
    record_root(root, coupon_id)
    add_box(collection, root, "Equipment_MainBody", (1.0, 0.50, 0.45), (0.76, 0.70, 0.82), materials["molded_plastic_graphite"], coupon_id, "main-body", "B2")
    add_box(collection, root, "Equipment_FrontPanel", (1.0, 0.135, 0.48), (0.58, 0.035, 0.52), materials["powder_coated_steel"], coupon_id, "front-panel", "B1")
    add_box(collection, root, "Equipment_Display", (1.0, 0.110, 0.60), (0.34, 0.022, 0.18), materials["molded_plastic_steel_blue"], coupon_id, "display", "B1")
    add_box(collection, root, "Equipment_Indicator_A", (0.83, 0.095, 0.34), (0.055, 0.024, 0.055), materials["molded_plastic_steel_blue"], coupon_id, "indicator-a", "B1")
    add_box(collection, root, "Equipment_Indicator_B", (0.95, 0.095, 0.34), (0.055, 0.024, 0.055), materials["molded_plastic_steel_blue"], coupon_id, "indicator-b", "B1")
    add_box(collection, root, "Equipment_Handle_Left", (0.72, 0.50, 0.82), (0.045, 0.42, 0.045), materials["anodized_aluminum"], coupon_id, "handle-left", "B1")
    add_box(collection, root, "Equipment_Handle_Right", (1.28, 0.50, 0.82), (0.045, 0.42, 0.045), materials["anodized_aluminum"], coupon_id, "handle-right", "B1")
    add_box(collection, root, "Equipment_Handle_Top", (1.0, 0.50, 0.84), (0.58, 0.045, 0.045), materials["anodized_aluminum"], coupon_id, "handle-top", "B1")
    return collection, root


def build_server_rack(
    scene: bpy.types.Scene, materials: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Collection, bpy.types.Object]:
    coupon_id = "server-rack-coupon"
    collection = make_collection(scene, "COUPON_server-rack")
    root = add_root(collection, coupon_id, (1.0, 0.5, 0.0), True)
    record_root(root, coupon_id)
    add_box(collection, root, "Rack_Carcass", (1.0, 0.50, 0.90), (0.88, 0.82, 1.76), materials["powder_coated_steel"], coupon_id, "carcass", "B2")
    add_box(collection, root, "Rack_Recess", (1.0, 0.085, 0.92), (0.66, 0.035, 1.45), materials["molded_plastic_graphite"], coupon_id, "recess", "B1")
    add_box(collection, root, "Rack_Rail_Left", (0.70, 0.060, 0.92), (0.055, 0.035, 1.48), materials["anodized_aluminum"], coupon_id, "rail-left", "B1")
    add_box(collection, root, "Rack_Rail_Right", (1.30, 0.060, 0.92), (0.055, 0.035, 1.48), materials["anodized_aluminum"], coupon_id, "rail-right", "B1")
    for index, z in enumerate((0.38, 0.62, 0.86, 1.10, 1.34), start=1):
        add_box(collection, root, f"Rack_Module_{index}", (1.0, 0.035, z), (0.50, 0.025, 0.15), materials["molded_plastic_graphite"], coupon_id, f"module-{index}", "B1")
        add_box(collection, root, f"Rack_LED_{index}", (0.80, 0.015, z), (0.045, 0.018, 0.045), materials["molded_plastic_steel_blue"], coupon_id, f"led-{index}", "B1")
    add_box(collection, root, "Rack_FrostedDoor", (1.0, 0.020, 0.92), (0.69, 0.028, 1.50), materials["frosted_glass"], coupon_id, "frosted-door", "B2")
    return collection, root


def build_facility_wall(
    scene: bpy.types.Scene, materials: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Collection, bpy.types.Object]:
    coupon_id = "facility-wall-window-coupon"
    collection = make_collection(scene, "COUPON_facility-wall-window")
    root = add_root(collection, coupon_id, (1.0, 0.5, 0.0), True)
    record_root(root, coupon_id)
    add_box(collection, root, "Facility_LeftPanel", (0.30, 0.50, 0.86), (0.52, 0.18, 1.62), materials["concrete_resin"], coupon_id, "left-panel", "B2")
    add_box(collection, root, "Facility_RightPanel", (1.70, 0.50, 0.86), (0.52, 0.18, 1.62), materials["concrete_resin"], coupon_id, "right-panel", "B2")
    add_box(collection, root, "Facility_Frame_Left", (0.59, 0.49, 0.86), (0.07, 0.22, 1.64), materials["powder_coated_steel"], coupon_id, "frame-left", "B2")
    add_box(collection, root, "Facility_Frame_Right", (1.41, 0.49, 0.86), (0.07, 0.22, 1.64), materials["powder_coated_steel"], coupon_id, "frame-right", "B2")
    add_box(collection, root, "Facility_Frame_Top", (1.0, 0.49, 1.65), (0.88, 0.22, 0.07), materials["anodized_aluminum"], coupon_id, "frame-top", "B1")
    add_box(collection, root, "Facility_Frame_Bottom", (1.0, 0.49, 0.07), (0.88, 0.22, 0.07), materials["anodized_aluminum"], coupon_id, "frame-bottom", "B1")
    add_box(collection, root, "Facility_FrostedWindow", (1.0, 0.485, 0.86), (0.77, 0.030, 1.48), materials["frosted_glass"], coupon_id, "frosted-window", "B2")
    add_box(collection, root, "Facility_PanelSeam_Left", (0.30, 0.397, 0.86), (0.025, 0.018, 1.35), materials["anodized_aluminum"], coupon_id, "panel-seam-left", "B1")
    add_box(collection, root, "Facility_PanelSeam_Right", (1.70, 0.397, 0.86), (0.025, 0.018, 1.35), materials["anodized_aluminum"], coupon_id, "panel-seam-right", "B1")
    return collection, root


def write_metadata(
    rendered: dict[str, dict[int, dict[str, Path]]], validation_status: str
) -> None:
    lines = [
        "schema_version: 1",
        "asset_id: reference/common-lookdev-anchor-r01-review-candidate",
        "category: reference",
        "status: review",
        "revision: R1",
        "approval_status: not-approved",
        "attempt_history:",
        "  - { revision: R1, status: review-generated-awaiting-user-decision }",
        "  - { revision: R2, status: not-generated }",
        "  - { revision: T1, status: not-generated }",
        "authority_inputs:",
        f"  gate_4b_source: {AUTHORITY_INPUTS['gate_4b']['source']}",
        f"  gate_4b_sha256: {AUTHORITY_INPUTS['gate_4b']['source_sha256']}",
        f"  gate_4c_status: {AUTHORITY_INPUTS['gate_4c']['status']}",
        "  main_visual_role: mood-and-palette-only",
        "  material_detail_role: research-seat-specific-regression-reference-only",
        "  projection_visual_style_role: history-draft-only",
        "candidate:",
        f"  camera: {CAMERA['id']}",
        f"  rig: {COMMON_RIG_R1['id']}",
        f"  color_management: {COLOR_MANAGEMENT['view_transform']} / {COLOR_MANAGEMENT['look']}",
        "  body_png: transparent-rgba-no-baked-floor-shadow",
        "  ground_contact_shadow: engine-separate-not-rendered",
        "bevel_tiers:",
    ]
    for tier_id, tier in BEVEL_TIERS.items():
        lines.append(f"  {tier_id}: {{ range_bu: {tier['range_bu']}, default_bu: {tier['default_bu']} }}")
    lines.extend(["material_presets:"])
    for material_id, definition in MATERIAL_PRESETS.items():
        lines.append(
            f"  {material_id}: {{ base_color_srgb: '{definition['base_color_srgb']}', metallic: {definition['metallic']}, roughness: {definition['roughness']} }}"
        )
    lines.extend(
        [
            "outputs:",
            f"  blend: {OUTPUTS['blend']}",
            f"  comparison_sheet: {OUTPUTS['comparison_sheet']}",
            f"  readability_sheet: {OUTPUTS['readability_sheet']}",
            f"  validation: {OUTPUTS['validation']}",
            f"  scene_inspection: {OUTPUTS['scene_inspection']}",
            f"validation_status: {validation_status}",
            "approved_scope: []",
            "not_approved:",
            "  - common-production-material-authority",
            "  - per-asset-material-assignment",
            "  - research-seat-production-materials",
            "  - mannequin-or-character-materials",
            "  - sit-idle-work-or-animation",
            "  - final-origin",
            "  - per-asset-contact-shadow-metadata",
            "  - runtime-png-or-phaser-registration",
            "  - coupon-content-or-stable-asset-ids",
            "revision_boundary: stop-after-R1-until-explicit-user-feedback",
        ]
    )
    OUTPUTS["metadata"].write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "COMMON_LOOKDEV_R1"
    configure_main_scene(scene)
    add_camera(scene)
    add_common_rig(scene)
    materials = make_material_inventory()

    coupon_entries = {
        "research-seat-control": import_research_seat_control(scene, materials),
        "sofa-coupon": build_sofa(scene, materials),
        "small-equipment-coupon": build_small_equipment(scene, materials),
        "server-rack-coupon": build_server_rack(scene, materials),
        "facility-wall-window-coupon": build_facility_wall(scene, materials),
    }
    coupon_collections = [entry[0] for entry in coupon_entries.values()]
    rendered: dict[str, dict[int, dict[str, Path]]] = {}
    alpha_reports: dict[str, dict[str, Any]] = {}
    for coupon_id, (collection, root) in coupon_entries.items():
        rendered[coupon_id] = {}
        for orientation in (0, 90):
            set_collection_render_state(coupon_collections, collection)
            root.rotation_euler[2] = 0.0 if orientation == 0 else -math.pi / 2.0
            root["render_orientation_degrees"] = orientation
            slug = coupon_id.replace("-coupon", "").replace("-control", "-control")
            path_4x = REVIEW_DIR / f"common-lookdev-anchor_r01_{slug}_{orientation}deg_4x.png"
            path_1x = REVIEW_DIR / f"common-lookdev-anchor_r01_{slug}_{orientation}deg_1x.png"
            render_scene(scene, path_4x)
            normalize_rgba_png(path_4x)
            downsample_rgba_box(path_4x, path_1x, factor=CAMERA["work_scale"])
            rendered[coupon_id][orientation] = {"4x": path_4x, "1x": path_1x}
            alpha_reports[f"{coupon_id}-{orientation}deg-4x"] = image_alpha_summary(path_4x)
            alpha_reports[f"{coupon_id}-{orientation}deg-1x"] = image_alpha_summary(path_1x)
        root.rotation_euler[2] = 0.0

    rows_4x = [
        {
            "label": COUPONS[coupon_id]["label"],
            "images": {orientation: rendered[coupon_id][orientation]["4x"] for orientation in (0, 90)},
        }
        for coupon_id in COUPONS
    ]
    rows_1x = [
        {
            "label": COUPONS[coupon_id]["label"],
            "images": {orientation: rendered[coupon_id][orientation]["1x"] for orientation in (0, 90)},
        }
        for coupon_id in COUPONS
    ]
    create_review_sheet_scene(
        "R1_FULL_COMPARISON_SHEET",
        OUTPUTS["comparison_sheet"],
        rows_4x,
        "COMMON MINIATURE LOOKDEV ANCHOR · R1 FULL COMPARISON",
        use_checker=False,
        interpolation="Linear",
    )
    create_review_sheet_scene(
        "R1_READABILITY_SHEET",
        OUTPUTS["readability_sheet"],
        rows_1x,
        "COMMON MINIATURE LOOKDEV ANCHOR · R1 1X READABILITY (2X NEAREST DISPLAY)",
        use_checker=True,
        interpolation="Closest",
    )

    set_active_scene(scene)
    for collection in coupon_collections:
        collection.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS["blend"]), check_existing=False)

    source_hash_pass = sha256(Path(AUTHORITY_INPUTS["gate_4b"]["source"])) == AUTHORITY_INPUTS["gate_4b"]["source_sha256"]
    required_paths = [
        path
        for coupon in rendered.values()
        for orientation in coupon.values()
        for path in orientation.values()
    ] + [OUTPUTS["blend"], OUTPUTS["comparison_sheet"], OUTPUTS["readability_sheet"]]
    glass_keys = [key for key in alpha_reports if key.startswith(("server-rack", "facility-wall-window")) and key.endswith("1x")]
    checks = {
        "gate_4b_source_hash_matches": source_hash_pass,
        "gate_4c_start_gate_is_approved": AUTHORITY_INPUTS["gate_4c"]["status"] == "approved-r01t01-16-of-16",
        "material_inventory_complete": set(materials) == set(MATERIAL_PRESETS),
        "coupon_inventory_complete": set(coupon_entries) == set(COUPONS),
        "all_coupons_use_common_camera_and_rig": all(
            root.get("camera") == CAMERA["id"] and root.get("rig") == COMMON_RIG_R1["id"]
            for _, root in coupon_entries.values()
        ),
        "all_outputs_exist": all(path.exists() for path in required_paths),
        "all_body_render_corners_are_transparent": all(report["transparent_corners"] for report in alpha_reports.values()),
        "all_transparent_pixels_have_zero_rgb": all(
            report["transparent_rgb_is_zero"] for report in alpha_reports.values()
        ),
        "frosted_glass_has_semitransparent_1x_pixels": all(
            alpha_reports[key]["semi_transparent_pixel_count"] > 100 for key in glass_keys
        ),
        "no_floor_geometry": not any(
            obj.type == "MESH" and (obj.name.lower().startswith("floor") or obj.get("component_role") == "floor")
            for obj in scene.objects
        ),
        "body_png_has_no_baked_floor_shadow": scene.get("baked_floor_shadow") is False,
        "revision_stops_at_r1": REVISION_POLICY["current"] == "R1" and REVISION_POLICY["automatic_next_revision"] is None,
    }
    validation = {
        "schema_version": 1,
        "asset_id": "reference/common-lookdev-anchor-r01-review-candidate",
        "revision": "R1",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "authority_inputs": AUTHORITY_INPUTS,
        "baseline_greybox_rig": BASELINE_GREYBOX_RIG,
        "common_rig_r1": COMMON_RIG_R1,
        "camera": CAMERA,
        "color_management": COLOR_MANAGEMENT,
        "shadow_policy": SHADOW_POLICY,
        "bevel_tiers": BEVEL_TIERS,
        "material_presets": MATERIAL_PRESETS,
        "coupons": COUPONS,
        "readability_1x": READABILITY_1X,
        "alpha_reports": alpha_reports,
        "outputs": {
            "blend": {"path": str(OUTPUTS["blend"]), "sha256": sha256(OUTPUTS["blend"])},
            "comparison_sheet": {"path": str(OUTPUTS["comparison_sheet"]), "sha256": sha256(OUTPUTS["comparison_sheet"])},
            "readability_sheet": {"path": str(OUTPUTS["readability_sheet"]), "sha256": sha256(OUTPUTS["readability_sheet"])},
            "individual_renders": {
                coupon_id: {
                    f"{orientation}deg": {
                        scale: {"path": str(path), "sha256": sha256(path)}
                        for scale, path in paths.items()
                    }
                    for orientation, paths in orientations.items()
                }
                for coupon_id, orientations in rendered.items()
            },
        },
        "approval_boundary": "automatically-validated-r1-review-package-not-production-material-approval",
        "not_approved": [
            "common-production-material-authority",
            "per-asset-material-assignment",
            "research-seat-production-materials",
            "mannequin-or-character-materials",
            "sit-idle-work-or-animation",
            "final-origin",
            "per-asset-contact-shadow-metadata",
            "runtime-png-or-phaser-registration",
            "coupon-content-or-stable-asset-ids",
        ],
    }
    OUTPUTS["validation"].write_text(json.dumps(validation, indent=2, ensure_ascii=False), encoding="utf-8")
    write_metadata(rendered, validation["status"])
    print(f"COMMON_LOOKDEV_BLEND={OUTPUTS['blend']}")
    print(f"COMMON_LOOKDEV_VALIDATION={OUTPUTS['validation']}")
    print(f"COMMON_LOOKDEV_COMPARISON={OUTPUTS['comparison_sheet']}")
    print(f"COMMON_LOOKDEV_READABILITY={OUTPUTS['readability_sheet']}")
    print(f"COMMON_LOOKDEV_STATUS={validation['status']}")


if __name__ == "__main__":
    main()
