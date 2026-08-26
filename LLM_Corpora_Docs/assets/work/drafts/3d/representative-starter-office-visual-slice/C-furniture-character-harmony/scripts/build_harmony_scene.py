import bpy
import hashlib
import json
from pathlib import Path


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\C-furniture-character-harmony")
LAYOUT_PATH = ROOT / "data" / "harmony-layout_r0.json"
BLEND_PATH = ROOT / "harmony-review_r0.blend"
MANIFEST_PATH = ROOT / "data" / "harmony-scene-manifest_r0.json"
PIXELS_PER_BU = 64.0


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras):
        for datablock in list(datablocks):
            datablocks.remove(datablock)


def link_only(obj: bpy.types.Object, collection: bpy.types.Collection) -> None:
    for current in list(obj.users_collection):
        current.objects.unlink(obj)
    collection.objects.link(obj)


def make_emission_material(name: str, image_path: Path) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.surface_render_method = "DITHERED"
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    texture = nodes.new("ShaderNodeTexImage")
    image = bpy.data.images.load(str(image_path), check_existing=True)
    image.colorspace_settings.name = "sRGB"
    texture.image = image
    texture.interpolation = "Closest"
    texture.extension = "CLIP"
    material.node_tree.links.new(texture.outputs["Color"], emission.inputs["Color"])
    emission.inputs["Strength"].default_value = 1.0
    material.node_tree.links.new(transparent.outputs["BSDF"], mix.inputs[1])
    material.node_tree.links.new(emission.outputs["Emission"], mix.inputs[2])
    material.node_tree.links.new(texture.outputs["Alpha"], mix.inputs[0])
    material.node_tree.links.new(mix.outputs["Shader"], output.inputs["Surface"])
    return material


def make_sprite(asset: dict, metadata: dict, index: int, collection: bpy.types.Collection, canvas: tuple[int, int]) -> bpy.types.Object:
    image_path = Path(asset["image"])
    origin_x, origin_y = metadata["pixel_authoritative_origin_1x"]
    target_x, target_y = asset["screen_origin"]
    draw_x = round(target_x - origin_x)
    draw_y = round(target_y - origin_y)
    source_width, source_height = metadata["canvas_pixels_1x"]
    center_x_px = draw_x + source_width / 2.0
    center_y_px = draw_y + source_height / 2.0
    x_bu = (center_x_px - canvas[0] / 2.0) / PIXELS_PER_BU
    y_bu = (canvas[1] / 2.0 - center_y_px) / PIXELS_PER_BU
    width_bu = source_width / PIXELS_PER_BU
    height_bu = source_height / PIXELS_PER_BU

    mesh = bpy.data.meshes.new(f"MESH_{asset['id']}")
    half_w, half_h = width_bu / 2.0, height_bu / 2.0
    mesh.from_pydata(
        [(-half_w, -half_h, 0.0), (half_w, -half_h, 0.0), (half_w, half_h, 0.0), (-half_w, half_h, 0.0)],
        [],
        [(0, 1, 2, 3)],
    )
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs = ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))
    for loop, uv in zip(mesh.loops, uvs):
        uv_layer.data[loop.index].uv = uv
    obj = bpy.data.objects.new(f"SPRITE_{index:02d}_{asset['id']}", mesh)
    collection.objects.link(obj)
    obj.location = (x_bu, y_bu, index * 0.01)
    obj.data.materials.append(make_emission_material(f"MAT_LOCKED_{asset['id']}", image_path))
    obj["review_only"] = True
    obj["approved_pixel_source"] = str(image_path)
    obj["approved_pixel_sha256"] = sha256(image_path)
    obj["metadata_source"] = asset["metadata"]
    obj["candidate"] = asset["candidate"]
    obj["package_revision"] = asset["package_revision"]
    obj["pixel_authoritative_origin"] = tuple(metadata["pixel_authoritative_origin_1x"])
    obj["logical_footprint"] = tuple(asset["footprint"])
    return obj


def make_marker(name: str, x_px: float, y_px: float, canvas: tuple[int, int], kind: str, collection: bpy.types.Collection) -> bpy.types.Object:
    x_bu = (x_px - canvas[0] / 2.0) / PIXELS_PER_BU
    y_bu = (canvas[1] / 2.0 - y_px) / PIXELS_PER_BU
    marker = bpy.data.objects.new(name, None)
    marker.empty_display_type = "PLAIN_AXES" if kind == "origin" else "CIRCLE"
    marker.empty_display_size = 0.10
    marker.location = (x_bu, y_bu, 0.2)
    marker["marker_kind"] = kind
    collection.objects.link(marker)
    return marker


def build() -> None:
    layout = json.loads(LAYOUT_PATH.read_text(encoding="utf-8"))
    canvas = tuple(layout["canvas_pixels_actual_1x"])
    clear_scene()

    sprites = bpy.data.collections.new("APPROVED_PIXEL_SPRITES")
    diagnostics = bpy.data.collections.new("ORIGIN_DEPTH_DIAGNOSTICS")
    bpy.context.scene.collection.children.link(sprites)
    bpy.context.scene.collection.children.link(diagnostics)
    diagnostics.hide_render = True

    manifest_assets = []
    for index, asset in enumerate(layout["assets"]):
        metadata_path = Path(asset["metadata"])
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        obj = make_sprite(asset, metadata, index, sprites, canvas)
        origin_x, origin_y = asset["screen_origin"]
        metadata_origin_x, metadata_origin_y = metadata["pixel_authoritative_origin_1x"]
        depth_x = origin_x + metadata["depth_anchor"]["pixels_1x"][0] - metadata_origin_x
        depth_y = origin_y + metadata["depth_anchor"]["pixels_1x"][1] - metadata_origin_y
        make_marker(f"ORIGIN_{asset['id']}", origin_x, origin_y, canvas, "origin", diagnostics)
        make_marker(f"DEPTH_{asset['id']}", depth_x, depth_y, canvas, "depth", diagnostics)
        manifest_assets.append(
            {
                "id": asset["id"],
                "object": obj.name,
                "candidate": asset["candidate"],
                "package_revision": asset["package_revision"],
                "approved_pixel_source": str(Path(asset["image"])),
                "approved_pixel_sha256": sha256(Path(asset["image"])),
                "metadata_source": str(metadata_path),
                "metadata_sha256": sha256(metadata_path),
                "screen_origin_actual_1x": asset["screen_origin"],
                "depth_anchor_actual_1x": [round(depth_x, 6), round(depth_y, 6)],
                "footprint": asset["footprint"],
            }
        )

    camera_data = bpy.data.cameras.new("common-camera-r1_locked-pixel-review")
    camera_data.type = "ORTHO"
    # Blender's orthographic scale is the horizontal camera width; 12 BU at
    # 768 px keeps the locked source pixels at exactly 64 px per BU.
    camera_data.ortho_scale = canvas[0] / PIXELS_PER_BU
    camera = bpy.data.objects.new("CAMERA_actual-1x_locked-pixel-review", camera_data)
    bpy.context.scene.collection.objects.link(camera)
    camera.location = (0.0, 0.0, 10.0)
    camera.rotation_euler = (0.0, 0.0, 0.0)
    camera.data.lens = 50
    camera.rotation_euler[0] = 0.0
    camera.rotation_euler[1] = 0.0
    camera.rotation_euler[2] = 0.0
    camera.rotation_mode = "XYZ"
    # Point the camera down -Z; a zero Euler camera already looks along local -Z.
    bpy.context.scene.camera = camera

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = canvas[0]
    scene.render.resolution_y = canvas[1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene["review_scope"] = "task-C-furniture-character-harmony"
    scene["design_anchor_gate"] = "GO"
    scene["production_runtime_gate"] = "NO-GO-outside-this-review"
    scene["source_geometry_or_material_modified"] = False
    scene["composition_basis"] = "approved-native-1x-pixels"
    scene["tile_basis_actual_1x"] = (64, 32)
    scene["r1_created"] = False

    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), check_existing=False)
    manifest = {
        "schema_version": 1,
        "record_type": "task-C-harmony-review-scene-manifest",
        "status": "PASS",
        "blend_path": str(BLEND_PATH),
        "blend_sha256": sha256(BLEND_PATH),
        "layout_path": str(LAYOUT_PATH),
        "layout_sha256": sha256(LAYOUT_PATH),
        "canvas_actual_1x": list(canvas),
        "tile_basis_actual_1x": [64, 32],
        "projection": "orthographic-isometric-2to1-baked-in-approved-source-pixels",
        "source_geometry_or_material_modified": False,
        "assets": manifest_assets,
        "collections": [sprites.name, diagnostics.name],
        "diagnostics_hidden_from_render": True,
        "r1_created": False,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Saved {BLEND_PATH}")
    print(f"Wrote {MANIFEST_PATH}")


if __name__ == "__main__":
    build()
