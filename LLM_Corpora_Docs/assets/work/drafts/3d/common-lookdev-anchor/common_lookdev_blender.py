"""Blender helpers for the deterministic Common Lookdev R1 package."""

from __future__ import annotations

import math
import binascii
import struct
import zlib
from array import array
from pathlib import Path
from typing import Any, Iterable

import bpy
from mathutils import Vector

from common_lookdev_data import (
    BEVEL_TIERS,
    CAMERA,
    COLOR_MANAGEMENT,
    COMMON_RIG_R1,
    MATERIAL_PRESETS,
    SHADOW_POLICY,
    srgb_hex_to_linear_rgba,
)


def set_active_scene(scene: bpy.types.Scene) -> None:
    if bpy.context.window is not None:
        bpy.context.window.scene = scene


def make_collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    return collection


def configure_main_scene(
    scene: bpy.types.Scene,
    revision: str = "R1",
    rig: dict[str, Any] = COMMON_RIG_R1,
) -> None:
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = CAMERA["render_pixels_work"][0]
    scene.render.resolution_y = CAMERA["render_pixels_work"][1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = COLOR_MANAGEMENT["output_color_depth"]
    scene.render.film_transparent = True
    scene.view_settings.view_transform = COLOR_MANAGEMENT["view_transform"]
    scene.view_settings.look = COLOR_MANAGEMENT["blender_look"]
    scene.view_settings.exposure = COLOR_MANAGEMENT["exposure"]
    scene.view_settings.gamma = COLOR_MANAGEMENT["gamma"]
    scene.display_settings.display_device = COLOR_MANAGEMENT["display_device"]
    scene.sequencer_colorspace_settings.name = COLOR_MANAGEMENT["sequencer_colorspace"]
    revision_slug = revision.lower()
    scene["asset_id"] = f"reference/common-lookdev-anchor-{revision_slug}-review-candidate"
    scene["revision"] = revision
    scene["status"] = "review-candidate-not-approved"
    scene["camera_id"] = CAMERA["id"]
    scene["rig_id"] = rig["id"]
    scene["baked_floor_shadow"] = False
    scene["ground_contact_shadow_layer"] = SHADOW_POLICY["ground_contact"]["render_layer"]

    world = bpy.data.worlds.new(f"Common_Lookdev_{revision}_World")
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear_rgba(rig["world_color_srgb"])
    background.inputs["Strength"].default_value = rig["world_strength"]
    world["candidate_id"] = rig["id"]
    scene.world = world


def add_camera(scene: bpy.types.Scene, revision: str = "R1") -> bpy.types.Object:
    data = bpy.data.cameras.new("Common_Orthographic_2to1")
    camera = bpy.data.objects.new(f"Common_Camera_{revision}", data)
    scene.collection.objects.link(camera)
    target = Vector(CAMERA["target"])
    direction = Vector(CAMERA["camera_position_direction"]).normalized()
    camera.location = target + direction * 8.0
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = CAMERA["orthographic_scale"]
    camera["camera_id"] = CAMERA["id"]
    camera["tile_pixels_1x"] = CAMERA["tile_pixels_1x"]
    camera["character_reference_height_pixels_1x"] = CAMERA["character_reference_height_pixels_1x"]
    camera["column_vector_pixels_1x"] = CAMERA["column_vector_pixels_1x"]
    camera["row_vector_pixels_1x"] = CAMERA["row_vector_pixels_1x"]
    scene.camera = camera
    return camera


def add_common_rig(
    scene: bpy.types.Scene,
    rig: dict[str, Any] = COMMON_RIG_R1,
) -> dict[str, bpy.types.Object]:
    result: dict[str, bpy.types.Object] = {}
    target = Vector((1.0, 0.5, 0.5))
    for light_id, definition in rig["lights"].items():
        data = bpy.data.lights.new(definition["name"], type="AREA")
        data.energy = definition["energy"]
        data.shape = definition["shape"]
        data.size = definition["size"]
        data.color = srgb_hex_to_linear_rgba(definition["color_srgb"])[0:3]
        light = bpy.data.objects.new(definition["name"], data)
        scene.collection.objects.link(light)
        light.location = definition["location"]
        light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
        light["rig_id"] = rig["id"]
        light["light_role"] = light_id
        light["color_srgb"] = definition["color_srgb"]
        result[light_id] = light
    return result


def _set_principled_value(node: bpy.types.ShaderNodeBsdfPrincipled, name: str, value: Any) -> None:
    if name in node.inputs:
        node.inputs[name].default_value = value


def make_preset_material(
    material_id: str,
    definition: dict[str, Any],
    revision: str = "R1",
) -> bpy.types.Material:
    material = bpy.data.materials.new(f"{revision}_{material_id}")
    material.use_nodes = True
    material["preset_id"] = material_id
    material["label"] = definition["label"]
    material["base_color_srgb"] = definition["base_color_srgb"]
    material["metallic"] = definition["metallic"]
    material["roughness"] = definition["roughness"]
    material["ior"] = definition["ior"]
    material["transmission_weight"] = definition["transmission_weight"]
    material["anisotropic"] = definition["anisotropic"]
    material["specular_ior_level"] = definition.get("specular_ior_level", 0.5)
    material["self_ao"] = definition["self_ao"]
    material["default_bevel_tier"] = definition["default_bevel_tier"]

    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    output.location = (520, 0)
    principled = nodes.new("ShaderNodeBsdfPrincipled")
    principled.location = (240, 0)
    principled.name = "Common Principled"

    base_linear = srgb_hex_to_linear_rgba(definition["base_color_srgb"])
    _set_principled_value(principled, "Base Color", base_linear)
    _set_principled_value(principled, "Metallic", definition["metallic"])
    _set_principled_value(principled, "Roughness", definition["roughness"])
    _set_principled_value(principled, "IOR", definition["ior"])
    _set_principled_value(principled, "Transmission Weight", definition["transmission_weight"])
    _set_principled_value(principled, "Anisotropic", definition["anisotropic"])
    _set_principled_value(
        principled,
        "Specular IOR Level",
        definition.get("specular_ior_level", 0.5),
    )

    color_output = None
    if definition["self_ao"]:
        rgb = nodes.new("ShaderNodeRGB")
        rgb.location = (-520, 80)
        rgb.outputs[0].default_value = base_linear
        ao = nodes.new("ShaderNodeAmbientOcclusion")
        ao.location = (-520, -120)
        ao.inputs["Distance"].default_value = SHADOW_POLICY["self_ao"]["distance_bu"]
        mix = nodes.new("ShaderNodeMixRGB")
        mix.location = (-250, 60)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = SHADOW_POLICY["self_ao"]["strength"]
        links.new(rgb.outputs[0], mix.inputs[1])
        links.new(ao.outputs["AO"], mix.inputs[2])
        color_output = mix.outputs[0]

    if material_id == "concrete_resin":
        noise = nodes.new("ShaderNodeTexNoise")
        noise.location = (-520, -330)
        noise.inputs["Scale"].default_value = 3.0
        noise.inputs["Detail"].default_value = 2.0
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.location = (-280, -300)
        ramp.color_ramp.elements[0].color = (0.92, 0.92, 0.92, 1.0)
        ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        variation = nodes.new("ShaderNodeMixRGB")
        variation.location = (0, 70)
        variation.blend_type = "MULTIPLY"
        variation.inputs[0].default_value = 0.35
        if color_output is not None:
            links.new(color_output, variation.inputs[1])
        else:
            variation.inputs[1].default_value = base_linear
        links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], variation.inputs[2])
        color_output = variation.outputs[0]

    if color_output is not None:
        links.new(color_output, principled.inputs["Base Color"])

    if material_id == "frosted_glass":
        _set_principled_value(principled, "Alpha", 0.72)
        _set_principled_value(principled, "Coat Weight", 0.08)
        _set_principled_value(principled, "Coat Roughness", 0.24)
        material.surface_render_method = "DITHERED"
        material["review_alpha"] = 0.72

    links.new(principled.outputs["BSDF"], output.inputs["Surface"])
    return material


def make_material_inventory(
    presets: dict[str, dict[str, Any]] = MATERIAL_PRESETS,
    revision: str = "R1",
) -> dict[str, bpy.types.Material]:
    return {
        material_id: make_preset_material(material_id, definition, revision=revision)
        for material_id, definition in presets.items()
    }


def _box_mesh(name: str, size: tuple[float, float, float]) -> bpy.types.Mesh:
    sx, sy, sz = (value / 2.0 for value in size)
    vertices = [
        (-sx, -sy, -sz),
        (sx, -sy, -sz),
        (sx, sy, -sz),
        (-sx, sy, -sz),
        (-sx, -sy, sz),
        (sx, -sy, sz),
        (sx, sy, sz),
        (-sx, sy, sz),
    ]
    faces = [
        (0, 3, 2, 1),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    ]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    return mesh


def add_box(
    collection: bpy.types.Collection,
    root: bpy.types.Object,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float, float],
    material: bpy.types.Material,
    coupon_id: str,
    component_role: str,
    bevel_tier: str,
) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, _box_mesh(name, size))
    collection.objects.link(obj)
    obj.location = center
    obj.data.materials.append(material)
    tier = BEVEL_TIERS[bevel_tier]
    width = min(tier["default_bu"], min(size) * tier["maximum_fraction_of_local_thickness"])
    if width > 0.0:
        modifier = obj.modifiers.new(f"{bevel_tier}_Common_Bevel", type="BEVEL")
        modifier.width = width
        modifier.segments = tier["segments"]
        modifier.limit_method = "ANGLE"
    obj["coupon_id"] = coupon_id
    obj["component_role"] = component_role
    obj["bevel_tier"] = bevel_tier
    obj["bevel_width_bu"] = width
    obj["material_preset_id"] = material.get("preset_id", "review-only")
    obj.parent = root
    obj.matrix_parent_inverse = root.matrix_world.inverted()
    return obj


def add_root(
    collection: bpy.types.Collection,
    coupon_id: str,
    pivot: tuple[float, float, float],
    non_production: bool,
) -> bpy.types.Object:
    root = bpy.data.objects.new(f"Root_{coupon_id}", None)
    collection.objects.link(root)
    root.location = pivot
    root["coupon_id"] = coupon_id
    root["camera"] = "common-camera-r1"
    root["rig"] = "common-rig-r1"
    root["non_production_coupon"] = non_production
    root["stable_asset_id"] = False
    root["orientation_pair"] = "0,90"
    return root


def assign_material(obj: bpy.types.Object, material: bpy.types.Material, material_id: str, bevel_tier: str) -> None:
    if obj.type != "MESH":
        return
    obj.data.materials.clear()
    obj.data.materials.append(material)
    obj["material_preset_id"] = material_id
    obj["bevel_tier"] = bevel_tier


def set_collection_render_state(collections: Iterable[bpy.types.Collection], visible: bpy.types.Collection) -> None:
    for collection in collections:
        collection.hide_render = collection != visible


def render_scene(scene: bpy.types.Scene, path: Path) -> None:
    set_active_scene(scene)
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def downsample_rgba_box(source_path: Path, target_path: Path, factor: int = 4) -> None:
    source = bpy.data.images.load(str(source_path), check_existing=False)
    width, height = source.size
    target_width, target_height = width // factor, height // factor
    if [target_width, target_height] != CAMERA["render_pixels_1x"]:
        raise RuntimeError(f"Unexpected 1x size for {source_path}: {target_width}x{target_height}")

    source_pixels = array("f", [0.0]) * (width * height * 4)
    source.pixels.foreach_get(source_pixels)
    target_pixels = array("f", [0.0]) * (target_width * target_height * 4)

    for ty in range(target_height):
        for tx in range(target_width):
            alpha_sum = 0.0
            premultiplied = [0.0, 0.0, 0.0]
            for oy in range(factor):
                sy = ty * factor + oy
                for ox in range(factor):
                    sx = tx * factor + ox
                    index = (sy * width + sx) * 4
                    alpha = source_pixels[index + 3]
                    alpha_sum += alpha
                    premultiplied[0] += source_pixels[index] * alpha
                    premultiplied[1] += source_pixels[index + 1] * alpha
                    premultiplied[2] += source_pixels[index + 2] * alpha
            sample_count = factor * factor
            output_alpha = alpha_sum / sample_count
            output_index = (ty * target_width + tx) * 4
            if alpha_sum > 1e-8:
                target_pixels[output_index] = premultiplied[0] / alpha_sum
                target_pixels[output_index + 1] = premultiplied[1] / alpha_sum
                target_pixels[output_index + 2] = premultiplied[2] / alpha_sum
            target_pixels[output_index + 3] = output_alpha

    write_png_rgba8(target_path, target_width, target_height, target_pixels)
    bpy.data.images.remove(source)


def _linear_to_srgb(channel: float) -> float:
    channel = min(max(channel, 0.0), 1.0)
    if channel <= 0.0031308:
        return channel * 12.92
    return 1.055 * (channel ** (1.0 / 2.4)) - 0.055


def _png_chunk(chunk_type: bytes, payload: bytes) -> bytes:
    checksum = binascii.crc32(chunk_type)
    checksum = binascii.crc32(payload, checksum) & 0xFFFFFFFF
    return struct.pack(">I", len(payload)) + chunk_type + payload + struct.pack(">I", checksum)


def write_png_rgba8(path: Path, width: int, height: int, pixels_linear: array) -> None:
    """Write straight-alpha sRGB PNG without Blender's generated-image save path."""

    rows = bytearray()
    for output_y in range(height):
        source_y = height - 1 - output_y
        rows.append(0)
        for x in range(width):
            index = (source_y * width + x) * 4
            alpha_byte = round(min(max(pixels_linear[index + 3], 0.0), 1.0) * 255.0)
            if alpha_byte == 0:
                red_byte = green_byte = blue_byte = 0
            else:
                red_byte = round(_linear_to_srgb(pixels_linear[index]) * 255.0)
                green_byte = round(_linear_to_srgb(pixels_linear[index + 1]) * 255.0)
                blue_byte = round(_linear_to_srgb(pixels_linear[index + 2]) * 255.0)
            rows.extend(
                (
                    red_byte,
                    green_byte,
                    blue_byte,
                    alpha_byte,
                )
            )
    payload = bytearray(b"\x89PNG\r\n\x1a\n")
    payload.extend(_png_chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)))
    payload.extend(_png_chunk(b"sRGB", b"\x00"))
    payload.extend(_png_chunk(b"IDAT", zlib.compress(bytes(rows), level=9)))
    payload.extend(_png_chunk(b"IEND", b""))
    path.write_bytes(payload)


def normalize_rgba_png(path: Path) -> None:
    """Rewrite a Blender RGBA render deterministically with zero RGB at zero alpha."""

    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    write_png_rgba8(path, width, height, pixels)
    bpy.data.images.remove(image)


def make_emission_material(name: str, color: tuple[float, float, float, float]) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_only"] = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = color
    emission.inputs["Strength"].default_value = 1.0
    links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def add_flat_plane(
    collection: bpy.types.Collection,
    name: str,
    center: tuple[float, float, float],
    size: tuple[float, float],
    material: bpy.types.Material,
) -> bpy.types.Object:
    width, height = size
    vertices = [
        (-width / 2, -height / 2, 0.0),
        (width / 2, -height / 2, 0.0),
        (width / 2, height / 2, 0.0),
        (-width / 2, height / 2, 0.0),
    ]
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], [(0, 1, 2, 3)])
    mesh.update()
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uv_by_vertex = {0: (0.0, 0.0), 1: (1.0, 0.0), 2: (1.0, 1.0), 3: (0.0, 1.0)}
    for polygon in mesh.polygons:
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv_layer.data[loop_index].uv = uv_by_vertex[vertex_index]
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = center
    obj.data.materials.append(material)
    return obj


def make_image_material(name: str, image: bpy.types.Image, interpolation: str) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.surface_render_method = "DITHERED"
    material["review_only"] = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    emission = nodes.new("ShaderNodeEmission")
    image_node = nodes.new("ShaderNodeTexImage")
    image_node.image = image
    image_node.interpolation = interpolation
    mix = nodes.new("ShaderNodeMixShader")
    links.new(image_node.outputs["Color"], emission.inputs["Color"])
    links.new(transparent.outputs["BSDF"], mix.inputs[1])
    links.new(emission.outputs["Emission"], mix.inputs[2])
    links.new(image_node.outputs["Alpha"], mix.inputs[0])
    links.new(mix.outputs["Shader"], output.inputs["Surface"])
    return material


def make_checker_material(name: str) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material["review_only"] = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    checker = nodes.new("ShaderNodeTexChecker")
    checker.inputs["Color1"].default_value = srgb_hex_to_linear_rgba("#D7DCE2")
    checker.inputs["Color2"].default_value = srgb_hex_to_linear_rgba("#75808C")
    checker.inputs["Scale"].default_value = 12.0
    texcoord = nodes.new("ShaderNodeTexCoord")
    links.new(texcoord.outputs["UV"], checker.inputs["Vector"])
    links.new(checker.outputs["Color"], emission.inputs["Color"])
    links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def add_text(
    collection: bpy.types.Collection,
    name: str,
    body: str,
    location: tuple[float, float, float],
    size: float,
    material: bpy.types.Material,
    align: str = "LEFT",
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}_Curve", type="FONT")
    curve.body = body
    curve.align_x = align
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = 0.0
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    obj.location = location
    obj.data.materials.append(material)
    return obj


def create_review_sheet_scene(
    name: str,
    output_path: Path,
    rows: list[dict[str, Any]],
    title: str,
    use_checker: bool,
    interpolation: str,
) -> bpy.types.Scene:
    scene = bpy.data.scenes.new(name)
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 2400
    scene.render.resolution_y = 1800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.display_settings.display_device = "sRGB"
    scene.world = bpy.data.worlds.new(f"{name}_World")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = srgb_hex_to_linear_rgba("#111923")
    background.inputs["Strength"].default_value = 1.0
    collection = make_collection(scene, f"{name}_LAYOUT")

    camera_data = bpy.data.cameras.new(f"{name}_Camera")
    camera = bpy.data.objects.new(f"{name}_Camera", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 18.0
    scene.camera = camera

    white = make_emission_material(f"{name}_White", srgb_hex_to_linear_rgba("#EAF1F7"))
    cyan = make_emission_material(f"{name}_Cyan", srgb_hex_to_linear_rgba("#6EDFF6"))
    dark_card = make_emission_material(f"{name}_Card", srgb_hex_to_linear_rgba("#182532"))
    checker = make_checker_material(f"{name}_Checker")
    add_text(collection, f"{name}_Title", title, (-10.8, 8.25, 0.4), 0.42, white)
    add_text(
        collection,
        f"{name}_Subtitle",
        "FIXED 2:1 CAMERA · 64x32 TILE · 80PX CHARACTER REFERENCE · NO BAKED FLOOR SHADOW",
        (-10.8, 7.72, 0.4),
        0.20,
        cyan,
    )

    y_positions = [6.4, 3.2, 0.0, -3.2, -6.4]
    for row_index, row in enumerate(rows):
        y = y_positions[row_index]
        add_text(collection, f"{name}_Row_{row_index}", row["label"], (-10.8, y + 1.38, 0.4), 0.22, white)
        for column_index, orientation in enumerate((0, 90)):
            x = -2.4 if column_index == 0 else 2.4
            backing = checker if use_checker else dark_card
            add_flat_plane(
                collection,
                f"{name}_Backing_{row_index}_{orientation}",
                (x, y, 0.0),
                (3.55, 2.70),
                backing,
            )
            image = bpy.data.images.load(str(row["images"][orientation]), check_existing=False)
            image_material = make_image_material(
                f"{name}_Image_{row_index}_{orientation}", image, interpolation
            )
            add_flat_plane(
                collection,
                f"{name}_ImagePlane_{row_index}_{orientation}",
                (x, y, 0.1),
                (3.15, 2.52),
                image_material,
            )
            add_text(
                collection,
                f"{name}_Orientation_{row_index}_{orientation}",
                f"{orientation} DEG",
                (x, y - 1.35, 0.4),
                0.19,
                cyan,
                align="CENTER",
            )

    render_scene(scene, output_path)
    return scene


def image_alpha_summary(path: Path) -> dict[str, Any]:
    image = bpy.data.images.load(str(path), check_existing=False)
    width, height = image.size
    pixels = array("f", [0.0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    corner_indices = [
        3,
        (width - 1) * 4 + 3,
        ((height - 1) * width) * 4 + 3,
        ((height * width) - 1) * 4 + 3,
    ]
    alphas = pixels[3::4]
    transparent_rgb_bleed_pixel_count = sum(
        1
        for index in range(0, len(pixels), 4)
        if pixels[index + 3] <= 0.001
        and max(pixels[index], pixels[index + 1], pixels[index + 2]) > (1.0 / 255.0)
    )
    summary = {
        "pixels": [width, height],
        "corner_alpha": [round(pixels[index], 6) for index in corner_indices],
        "transparent_corners": all(pixels[index] <= 0.001 for index in corner_indices),
        "opaque_pixel_count": sum(1 for alpha in alphas if alpha >= 0.999),
        "semi_transparent_pixel_count": sum(1 for alpha in alphas if 0.001 < alpha < 0.999),
        "transparent_rgb_bleed_pixel_count": transparent_rgb_bleed_pixel_count,
        "transparent_rgb_is_zero": transparent_rgb_bleed_pixel_count == 0,
    }
    bpy.data.images.remove(image)
    return summary
