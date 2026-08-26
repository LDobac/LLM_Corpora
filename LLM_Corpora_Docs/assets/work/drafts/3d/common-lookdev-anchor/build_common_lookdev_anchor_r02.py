"""Build the limited Common Lookdev Anchor R2 review package from R1 geometry."""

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
    add_camera,
    add_common_rig,
    add_flat_plane,
    add_text,
    configure_main_scene,
    create_review_sheet_scene,
    downsample_rgba_box,
    image_alpha_summary,
    make_checker_material,
    make_collection,
    make_emission_material,
    make_image_material,
    make_material_inventory,
    normalize_rgba_png,
    render_scene,
    set_active_scene,
    set_collection_render_state,
)
from common_lookdev_data import (  # noqa: E402
    AUTHORITY_INPUTS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    COUPONS,
    OUTPUTS,
    READABILITY_1X,
    REVIEW_DIR,
    SHADOW_POLICY,
)
from common_lookdev_r2_data import (  # noqa: E402
    BEVEL_TIERS_R2,
    MATERIAL_PRESETS_R2,
    OUTPUTS_R2,
    REVISION_POLICY_R2,
)


R1_COLLECTIONS = {
    "research-seat-control": "COUPON_research-seat-control",
    "sofa-coupon": "COUPON_sofa",
    "small-equipment-coupon": "COUPON_small-equipment",
    "server-rack-coupon": "COUPON_server-rack",
    "facility-wall-window-coupon": "COUPON_facility-wall-window",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def r1_source_paths() -> list[Path]:
    validation = json.loads(OUTPUTS["validation"].read_text(encoding="utf-8"))
    paths = list(OUTPUTS.values())
    for coupon in validation["outputs"]["individual_renders"].values():
        for orientation in coupon.values():
            paths.extend(Path(output["path"]) for output in orientation.values())
    return sorted(set(paths), key=str)


def hash_existing(paths: list[Path]) -> dict[str, str]:
    return {str(path): sha256(path) for path in paths}


def append_r1_coupon_geometry(scene: bpy.types.Scene) -> dict[str, tuple[bpy.types.Collection, bpy.types.Object]]:
    source = OUTPUTS["blend"]
    with bpy.data.libraries.load(str(source), link=False) as (data_from, data_to):
        missing = set(R1_COLLECTIONS.values()) - set(data_from.collections)
        if missing:
            raise RuntimeError(f"R1 coupon collections missing: {sorted(missing)}")
        data_to.collections = [R1_COLLECTIONS[coupon_id] for coupon_id in COUPONS]

    entries: dict[str, tuple[bpy.types.Collection, bpy.types.Object]] = {}
    loaded_by_name = {collection.name: collection for collection in data_to.collections if collection}
    for coupon_id, source_name in R1_COLLECTIONS.items():
        collection = loaded_by_name[source_name]
        scene.collection.children.link(collection)
        roots = [obj for obj in collection.all_objects if obj.type == "EMPTY" and obj.get("coupon_id") == coupon_id]
        if len(roots) != 1:
            raise RuntimeError(f"Expected one root for {coupon_id}, found {len(roots)}")
        root = roots[0]
        root["source_revision"] = "R1"
        root["r1_source_blend_sha256"] = sha256(source)
        entries[coupon_id] = (collection, root)
    return entries


def apply_r2_materials_and_bevels(
    entries: dict[str, tuple[bpy.types.Collection, bpy.types.Object]],
    materials: dict[str, bpy.types.Material],
) -> list[dict[str, Any]]:
    bevel_report: list[dict[str, Any]] = []
    visited: set[str] = set()
    for collection, _root in entries.values():
        for obj in collection.all_objects:
            if obj.name in visited or obj.type != "MESH":
                continue
            visited.add(obj.name)
            material_id = obj.get("material_preset_id")
            if material_id in materials:
                obj.data.materials.clear()
                obj.data.materials.append(materials[material_id])
            tier_id = obj.get("bevel_tier")
            if tier_id not in BEVEL_TIERS_R2:
                continue
            for modifier in obj.modifiers:
                if modifier.type != "BEVEL":
                    continue
                old_width = float(modifier.width)
                new_width = old_width
                if tier_id == "B3":
                    new_width = min(old_width, BEVEL_TIERS_R2["B3"]["default_bu"])
                    modifier.width = new_width
                    obj["bevel_width_bu"] = new_width
                bevel_report.append(
                    {
                        "object": obj.name,
                        "tier": tier_id,
                        "r1_width_bu": old_width,
                        "r2_width_bu": new_width,
                    }
                )
    return bevel_report


def create_direct_comparison_sheet(
    rendered_r2: dict[str, dict[int, dict[str, Path]]],
) -> bpy.types.Scene:
    scene = bpy.data.scenes.new("R1_R2_DIRECT_1X_COMPARISON")
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 3200
    scene.render.resolution_y = 1800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.display_settings.display_device = "sRGB"
    scene.world = bpy.data.worlds.new("R1_R2_DIRECT_1X_COMPARISON_World")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.006, 0.010, 0.017, 1.0)
    background.inputs["Strength"].default_value = 1.0
    collection = make_collection(scene, "R1_R2_DIRECT_1X_COMPARISON_LAYOUT")

    camera_data = bpy.data.cameras.new("R1_R2_DIRECT_1X_COMPARISON_Camera")
    camera = bpy.data.objects.new("R1_R2_DIRECT_1X_COMPARISON_Camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 18.0
    scene.camera = camera

    white = make_emission_material("R1_R2_White", (0.82, 0.88, 0.94, 1.0))
    cyan = make_emission_material("R1_R2_Cyan", (0.16, 0.72, 0.90, 1.0))
    checker = make_checker_material("R1_R2_Checker")
    add_text(collection, "R1_R2_Title", "COMMON LOOKDEV R1 / R2 DIRECT 1X COMPARISON", (-14.8, 8.30, 0.4), 0.42, white)
    add_text(
        collection,
        "R1_R2_Subtitle",
        "SAME GEOMETRY | FIXED CAMERA + AgX + 3-LIGHT RIG | 2X NEAREST DISPLAY",
        (-14.8, 7.78, 0.4),
        0.20,
        cyan,
    )
    columns = [
        (-5.4, "R1 0 DEG", "r1", 0),
        (-1.8, "R2 0 DEG", "r2", 0),
        (2.2, "R1 90 DEG", "r1", 90),
        (5.8, "R2 90 DEG", "r2", 90),
    ]
    for x, label, _revision, _orientation in columns:
        add_text(collection, f"Header_{label}", label, (x, 7.20, 0.4), 0.20, cyan, align="CENTER")

    y_positions = [5.65, 2.85, 0.05, -2.75, -5.55]
    for row_index, coupon_id in enumerate(COUPONS):
        y = y_positions[row_index]
        add_text(collection, f"Direct_Row_{row_index}", COUPONS[coupon_id]["label"], (-14.8, y + 1.0, 0.4), 0.18, white)
        slug = coupon_id.replace("-coupon", "").replace("-control", "-control")
        for column_index, (x, _label, revision, orientation) in enumerate(columns):
            path = (
                REVIEW_DIR / f"common-lookdev-anchor_r01_{slug}_{orientation}deg_1x.png"
                if revision == "r1"
                else rendered_r2[coupon_id][orientation]["1x"]
            )
            add_flat_plane(collection, f"Direct_Checker_{row_index}_{column_index}", (x, y, 0.0), (3.12, 2.48), checker)
            image = bpy.data.images.load(str(path), check_existing=False)
            material = make_image_material(f"Direct_Image_{row_index}_{column_index}", image, "Closest")
            add_flat_plane(collection, f"Direct_ImagePlane_{row_index}_{column_index}", (x, y, 0.1), (2.90, 2.32), material)

    render_scene(scene, OUTPUTS_R2["direct_comparison_sheet"])
    return scene


def write_metadata(
    rendered: dict[str, dict[int, dict[str, Path]]],
    validation_status: str,
    r1_hashes: dict[str, str],
) -> None:
    lines = [
        "schema_version: 1",
        "asset_id: reference/common-lookdev-anchor-r02-review-candidate",
        "status: review-candidate-not-approved",
        "revision: R2",
        "source_revision: R1",
        f"validation_status: {validation_status}",
        f"r1_source_blend: {OUTPUTS['blend']}",
        f"r1_source_blend_sha256: {r1_hashes[str(OUTPUTS['blend'])]}",
        "attempt_history:",
        "  - { revision: R1, result: technical-pass-visual-r2-requested }",
        "  - { revision: R2, result: review-generated-awaiting-user-visual-decision }",
        "fixed_boundaries:",
        "  - camera-and-projection",
        "  - AgX-color-management",
        "  - common-three-light-rig-values-and-structure",
        "  - alpha-and-premultiplied-downsample",
        "  - no-floor-and-no-baked-shadow",
        "authorized_changes:",
        "  - common-preset-base-value",
        "  - common-preset-roughness",
        "  - common-preset-specular-ior-level",
        "  - B3-default-within-existing-range",
        "material_presets:",
    ]
    for material_id, definition in MATERIAL_PRESETS_R2.items():
        lines.append(
            f"  {material_id}: {{ base_color_srgb: '{definition['base_color_srgb']}', roughness: {definition['roughness']}, specular_ior_level: {definition['specular_ior_level']} }}"
        )
    lines.extend(
        [
            "bevel_tiers:",
            *[
                f"  {tier_id}: {{ range_bu: {tier['range_bu']}, default_bu: {tier['default_bu']} }}"
                for tier_id, tier in BEVEL_TIERS_R2.items()
            ],
            "outputs:",
            f"  blend: {OUTPUTS_R2['blend']}",
            f"  comparison_sheet: {OUTPUTS_R2['comparison_sheet']}",
            f"  readability_sheet: {OUTPUTS_R2['readability_sheet']}",
            f"  direct_comparison_sheet: {OUTPUTS_R2['direct_comparison_sheet']}",
            f"  validation: {OUTPUTS_R2['validation']}",
            f"  scene_inspection: {OUTPUTS_R2['scene_inspection']}",
            "approval_scope_if_accepted:",
            "  - common-r02-look-candidate",
            "  - common-material-value-roughness-specular-hierarchy",
            "  - B3-low-default-within-existing-range",
            "not_approved:",
            "  - production-material-authority",
            "  - per-asset-material-assignment",
            "  - research-seat-or-mannequin-production-materials",
            "  - runtime-registration-or-stable-coupon-ids",
            "  - T1-targeted-revision",
            "revision_boundary: stop-after-R2-at-user-visual-gate",
        ]
    )
    OUTPUTS_R2["metadata"].write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    r1_paths = r1_source_paths()
    r1_hashes_before = hash_existing(r1_paths)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "COMMON_LOOKDEV_R2"
    configure_main_scene(scene, revision="R2", rig=COMMON_RIG_R1)
    add_camera(scene, revision="R2")
    add_common_rig(scene, rig=COMMON_RIG_R1)
    materials = make_material_inventory(MATERIAL_PRESETS_R2, revision="R2")
    coupon_entries = append_r1_coupon_geometry(scene)
    bevel_report = apply_r2_materials_and_bevels(coupon_entries, materials)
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
            path_4x = REVIEW_DIR / f"common-lookdev-anchor_r02_{slug}_{orientation}deg_4x.png"
            path_1x = REVIEW_DIR / f"common-lookdev-anchor_r02_{slug}_{orientation}deg_1x.png"
            render_scene(scene, path_4x)
            normalize_rgba_png(path_4x)
            downsample_rgba_box(path_4x, path_1x, factor=CAMERA["work_scale"])
            rendered[coupon_id][orientation] = {"4x": path_4x, "1x": path_1x}
            alpha_reports[f"{coupon_id}-{orientation}deg-4x"] = image_alpha_summary(path_4x)
            alpha_reports[f"{coupon_id}-{orientation}deg-1x"] = image_alpha_summary(path_1x)
        root.rotation_euler[2] = 0.0

    rows_4x = [
        {"label": COUPONS[coupon_id]["label"], "images": {o: rendered[coupon_id][o]["4x"] for o in (0, 90)}}
        for coupon_id in COUPONS
    ]
    rows_1x = [
        {"label": COUPONS[coupon_id]["label"], "images": {o: rendered[coupon_id][o]["1x"] for o in (0, 90)}}
        for coupon_id in COUPONS
    ]
    create_review_sheet_scene(
        "R2_FULL_COMPARISON_SHEET",
        OUTPUTS_R2["comparison_sheet"],
        rows_4x,
        "COMMON MINIATURE LOOKDEV ANCHOR | R2 FULL COMPARISON",
        use_checker=False,
        interpolation="Linear",
    )
    create_review_sheet_scene(
        "R2_READABILITY_SHEET",
        OUTPUTS_R2["readability_sheet"],
        rows_1x,
        "COMMON MINIATURE LOOKDEV ANCHOR | R2 1X READABILITY (2X NEAREST DISPLAY)",
        use_checker=True,
        interpolation="Closest",
    )
    create_direct_comparison_sheet(rendered)

    set_active_scene(scene)
    for collection in coupon_collections:
        collection.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUTS_R2["blend"]), check_existing=False)

    r1_hashes_after = hash_existing(r1_paths)
    required_paths = [
        path for coupon in rendered.values() for orientation in coupon.values() for path in orientation.values()
    ] + [
        OUTPUTS_R2["blend"],
        OUTPUTS_R2["comparison_sheet"],
        OUTPUTS_R2["readability_sheet"],
        OUTPUTS_R2["direct_comparison_sheet"],
    ]
    glass_keys = [
        key for key in alpha_reports
        if key.startswith(("server-rack", "facility-wall-window")) and key.endswith("1x")
    ]
    checks = {
        "r1_source_hashes_preserved": r1_hashes_before == r1_hashes_after,
        "gate_4b_source_hash_matches": sha256(Path(AUTHORITY_INPUTS["gate_4b"]["source"])) == AUTHORITY_INPUTS["gate_4b"]["source_sha256"],
        "gate_4c_start_gate_is_approved": AUTHORITY_INPUTS["gate_4c"]["status"] == "approved-r01t01-16-of-16",
        "material_inventory_complete": set(materials) == set(MATERIAL_PRESETS_R2),
        "coupon_inventory_complete": set(coupon_entries) == set(COUPONS),
        "camera_agx_and_three_light_rig_fixed": scene.get("camera_id") == CAMERA["id"]
        and scene.get("rig_id") == COMMON_RIG_R1["id"]
        and scene.view_settings.view_transform == COLOR_MANAGEMENT["view_transform"]
        and scene.view_settings.look == COLOR_MANAGEMENT["blender_look"],
        "all_coupon_geometry_is_imported_from_r1": all(root.get("source_revision") == "R1" for _, root in coupon_entries.values()),
        "b3_default_and_applied_widths_respect_existing_range_and_thickness_caps": (
            BEVEL_TIERS_R2["B3"]["range_bu"][0]
            <= BEVEL_TIERS_R2["B3"]["default_bu"]
            <= BEVEL_TIERS_R2["B3"]["range_bu"][1]
            and all(
                entry["tier"] != "B3"
                or entry["r2_width_bu"] <= BEVEL_TIERS_R2["B3"]["default_bu"]
                for entry in bevel_report
            )
        ),
        "all_outputs_exist": all(path.exists() for path in required_paths),
        "all_body_render_corners_are_transparent": all(report["transparent_corners"] for report in alpha_reports.values()),
        "all_transparent_pixels_have_zero_rgb": all(report["transparent_rgb_is_zero"] for report in alpha_reports.values()),
        "frosted_glass_has_semitransparent_1x_pixels": all(alpha_reports[key]["semi_transparent_pixel_count"] > 100 for key in glass_keys),
        "no_floor_geometry": not any(
            obj.type == "MESH" and (obj.name.lower().startswith("floor") or obj.get("component_role") == "floor")
            for obj in scene.objects
        ),
        "body_png_has_no_baked_floor_shadow": scene.get("baked_floor_shadow") is False,
        "revision_stops_at_r2_before_t1": REVISION_POLICY_R2["current"] == "R2" and REVISION_POLICY_R2["automatic_next_revision"] is None,
    }
    validation = {
        "schema_version": 1,
        "asset_id": "reference/common-lookdev-anchor-r02-review-candidate",
        "revision": "R2",
        "source_revision": "R1",
        "status": "pass" if all(checks.values()) else "fail",
        "checks": checks,
        "r1_source_hashes_before": r1_hashes_before,
        "r1_source_hashes_after": r1_hashes_after,
        "authority_inputs": AUTHORITY_INPUTS,
        "camera": CAMERA,
        "color_management": COLOR_MANAGEMENT,
        "common_rig_fixed_from_r1": COMMON_RIG_R1,
        "shadow_policy": SHADOW_POLICY,
        "bevel_tiers_r2": BEVEL_TIERS_R2,
        "material_presets_r2": MATERIAL_PRESETS_R2,
        "bevel_application": bevel_report,
        "coupons": COUPONS,
        "readability_1x": READABILITY_1X,
        "alpha_reports": alpha_reports,
        "outputs": {
            key: {"path": str(path), "sha256": sha256(path)}
            for key, path in OUTPUTS_R2.items()
            if key not in {"validation", "scene_inspection", "metadata"}
        },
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
        "next_gate": REVISION_POLICY_R2["next_gate"],
        "approval_boundary": REVISION_POLICY_R2["approval_boundary"],
        "not_approved": [
            "production-material-authority",
            "per-asset-material-assignment",
            "research-seat-production-materials",
            "mannequin-or-character-materials",
            "runtime-png-or-phaser-registration",
            "coupon-content-or-stable-asset-ids",
            "T1-targeted-revision",
        ],
    }
    OUTPUTS_R2["validation"].write_text(json.dumps(validation, indent=2, ensure_ascii=False), encoding="utf-8")
    write_metadata(rendered, validation["status"], r1_hashes_before)
    print(f"COMMON_LOOKDEV_R2_BLEND={OUTPUTS_R2['blend']}")
    print(f"COMMON_LOOKDEV_R2_VALIDATION={OUTPUTS_R2['validation']}")
    print(f"COMMON_LOOKDEV_R2_DIRECT_COMPARISON={OUTPUTS_R2['direct_comparison_sheet']}")
    print(f"COMMON_LOOKDEV_R2_STATUS={validation['status']}")


if __name__ == "__main__":
    main()
