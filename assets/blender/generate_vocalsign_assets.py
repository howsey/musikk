"""
VocalSign — Blender 4.x Studio 2D Asset Renderer (.blend + Transparent PNGs)
=============================================================================
Sculpts the VocalSign Bird Mascot & Iconic V-Wave Logo in Blender with PBR
studio lighting and renders crisp transparent PNG sprites (no Three.js needed
at runtime — ultra-lightweight web deployment!).

Outputs:
  - frontend/public/assets/vocalsign_bird_standby.png   (512x512 RGBA)
  - frontend/public/assets/vocalsign_bird_grooving.png  (512x512 RGBA)
  - frontend/public/assets/vocalsign_bird_mute.png      (512x512 RGBA)
  - frontend/public/assets/vocalsign_logo.png           (512x512 RGBA)
  - assets/blender/exports/vocalsign_bird.blend
  - assets/blender/exports/vocalsign_logo.blend

Usage (requires Blender 3.6+ or 4.x):
    blender --background --python assets/blender/generate_vocalsign_assets.py
"""

import math
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
OUT_PNG = ROOT / "frontend" / "public" / "assets"
OUT_BLEND = Path(__file__).resolve().parent / "exports"
OUT_PNG.mkdir(parents=True, exist_ok=True)
OUT_BLEND.mkdir(parents=True, exist_ok=True)


def hex_to_rgba(hex_str: str):
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (r ** 2.2, g ** 2.2, b ** 2.2, 1.0)


def make_pbr_mat(name: str, hex_color: str, roughness: float = 0.45, metallic: float = 0.0, emission: float = 0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgba = hex_to_rgba(hex_color)
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission > 0.0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def setup_studio_render(scene, res=512):
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items else "CYCLES"
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"

    # Camera
    bpy.ops.object.camera_add(location=(0.0, -4.4, 1.25), rotation=(math.radians(82), 0, 0))
    cam = bpy.context.active_object
    cam.data.lens = 55
    scene.camera = cam

    # 3-Point Studio Lighting
    for name, loc, energy, color, size in [
        ("KeyLight", (2.6, -3.2, 3.6), 240, (0.96, 0.95, 0.92), 2.0),
        ("RimLight", (-3.0, 2.2, 2.8), 190, (0.59, 0.69, 0.99), 1.8),
        ("FillLight", (2.2, -2.0, -0.4), 75, (1.0, 0.62, 0.26), 2.5),
    ]:
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.color = color
        l.data.size = size
        direction = bpy.data.objects["Camera"].location * 0 + (0, 0, 1.0)
        l.rotation_euler = (math.radians(60), 0, math.radians(35 if loc[0] > 0 else -135))


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


def render_bird_states():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup_studio_render(scene, 512)

    mat_slate = make_pbr_mat("SlateBody", "#191e2e", roughness=0.46, metallic=0.10)
    mat_wing = make_pbr_mat("SteelWing", "#2f3a50", roughness=0.40, metallic=0.18)
    mat_belly = make_pbr_mat("IvoryBelly", "#f4f1ea", roughness=0.52)
    mat_peri = make_pbr_mat("PeriwinkleMetal", "#97affd", roughness=0.25, metallic=0.55)
    mat_amber = make_pbr_mat("AmberStudio", "#ff9f43", roughness=0.28, metallic=0.22)
    mat_led = make_pbr_mat("LedRing", "#97affd", roughness=0.18, emission=2.4)
    mat_eye_w = make_pbr_mat("EyeIvory", "#f4f1ea", roughness=0.12)
    mat_pupil = make_pbr_mat("EyePupil", "#05070b", roughness=0.04)

    root = bpy.data.objects.new("VocalSignBird", None)
    bpy.context.collection.objects.link(root)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.82, location=(0, 0, 0.85))
    body = bpy.context.active_object
    body.scale = (0.95, 0.90, 1.08)
    body.data.materials.append(mat_slate)
    add_subsurf(body, 2)
    body.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.58, location=(0, -0.34, 0.72))
    belly = bpy.context.active_object
    belly.scale = (0.85, 0.74, 0.96)
    belly.data.materials.append(mat_belly)
    add_subsurf(belly, 1)
    belly.parent = root

    head_rig = bpy.data.objects.new("HeadRig", None)
    head_rig.location = (0, 0, 1.48)
    bpy.context.collection.objects.link(head_rig)
    head_rig.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.66, location=(0, 0, 0.16))
    head = bpy.context.active_object
    head.scale = (1.03, 0.96, 0.94)
    head.data.materials.append(mat_slate)
    add_subsurf(head, 2)
    head.parent = head_rig

    for side, sx in [("L", -0.25), ("R", 0.25)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.15, location=(sx, -0.54, 0.22))
        e = bpy.context.active_object
        e.data.materials.append(mat_eye_w)
        e.parent = head_rig
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.075, location=(sx * 1.03, -0.66, 0.22))
        p = bpy.context.active_object
        p.data.materials.append(mat_pupil)
        p.parent = head_rig

    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.16, depth=0.38, location=(0, -0.74, 0.06))
    beak = bpy.context.active_object
    beak.rotation_euler = (math.radians(-98), 0, 0)
    beak.scale = (1.15, 0.82, 1.0)
    beak.data.materials.append(mat_amber)
    add_subsurf(beak, 1)
    beak.parent = head_rig

    bpy.ops.mesh.primitive_torus_add(major_radius=0.73, minor_radius=0.065, location=(0, 0, 0.22), rotation=(math.radians(90), 0, 0))
    band = bpy.context.active_object
    band.data.materials.append(mat_peri)
    add_subsurf(band, 1)
    band.parent = head_rig

    for sx in (-0.71, 0.71):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.24, depth=0.16, location=(sx, 0, 0.16), rotation=(0, math.radians(90), 0))
        cup = bpy.context.active_object
        cup.data.materials.append(mat_amber)
        add_subsurf(cup, 1)
        cup.parent = head_rig

        bpy.ops.mesh.primitive_torus_add(major_radius=0.20, minor_radius=0.025, location=(sx + (-0.08 if sx < 0 else 0.08), 0, 0.16), rotation=(0, math.radians(90), 0))
        ring = bpy.context.active_object
        ring.data.materials.append(mat_led)
        ring.parent = head_rig

    wings = []
    for sx, ry in [(-0.78, 0.25), (0.78, -0.25)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.45, location=(sx, 0.04, 0.88))
        w = bpy.context.active_object
        w.scale = (0.34, 0.78, 1.05)
        w.rotation_euler = (0.12, ry, 0)
        w.data.materials.append(mat_wing)
        add_subsurf(w, 2)
        w.parent = root
        wings.append(w)

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND / "vocalsign_bird.blend"))

    # Render 3 expressive 2D PNG states
    states = [
        ("standby", 0.0, -0.22, 0.25, "#97affd"),
        ("grooving", 0.16, 0.20, 0.55, "#ff9f43"),
        ("mute", -0.22, 0.0, 0.08, "#ff5e57"),
    ]
    bsdf_led = mat_led.node_tree.nodes.get("Principled BSDF")
    for state_name, pitch, yaw, w_rot, led_hex in states:
        root.rotation_euler = (0, 0, yaw)
        head_rig.rotation_euler = (pitch, 0, 0)
        wings[0].rotation_euler = (0.12, w_rot, 0)
        wings[1].rotation_euler = (0.12, -w_rot, 0)
        rgba = hex_to_rgba(led_hex)
        bsdf_led.inputs["Base Color"].default_value = rgba
        if "Emission Color" in bsdf_led.inputs:
            bsdf_led.inputs["Emission Color"].default_value = rgba
        scene.render.filepath = str(OUT_PNG / f"vocalsign_bird_{state_name}.png")
        bpy.ops.render.render(write_still=True)


def render_vocalsign_logo():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup_studio_render(scene, 512)
    scene.camera.location = (0.0, -4.0, 0.0)
    scene.camera.rotation_euler = (math.radians(90), 0, 0)

    mat_tile = make_pbr_mat("LogoTile", "#0b0d14", roughness=0.35, metallic=0.28)
    mat_v = make_pbr_mat("LogoVWing", "#97affd", roughness=0.22, metallic=0.45, emission=0.5)
    mat_node = make_pbr_mat("LogoAmberDot", "#ff9f43", roughness=0.20, metallic=0.30, emission=0.8)

    bpy.ops.mesh.primitive_cube_add(size=1.8, location=(0, 0, 0))
    tile = bpy.context.active_object
    tile.scale = (1.0, 0.18, 1.0)
    bev = tile.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.24
    bev.segments = 5
    tile.data.materials.append(mat_tile)

    # Stylized V-wing arms
    for sx, rot_y in [(-0.28, -0.44), (0.28, 0.44)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.11, depth=1.12, location=(sx, -0.22, -0.05))
        arm = bpy.context.active_object
        arm.rotation_euler = (0, rot_y, 0)
        arm.data.materials.append(mat_v)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.17, location=(0.56, -0.25, 0.48))
    dot = bpy.context.active_object
    dot.data.materials.append(mat_node)

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND / "vocalsign_logo.blend"))
    scene.render.filepath = str(OUT_PNG / "vocalsign_logo.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    render_bird_states()
    render_vocalsign_logo()

