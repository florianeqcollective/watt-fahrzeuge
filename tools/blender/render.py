"""Prüfbild eines Fahrzeugs aus Blender (Cycles auf der CPU, kleine Auflösung): python3 render.py <modul> <ausgabeordner>"""
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector

def setup_world_and_camera(view, size=(640, 400), samples=24):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    try: sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.resolution_x, sc.render.resolution_y = size
    w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.95, 0.66, 0.42, 1); bg.inputs['Strength'].default_value = 0.9
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); g = bpy.context.active_object
    gm = bpy.data.materials.new('boden'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.42, 0.22, 0.11, 1); g.data.materials.append(gm)
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 5.5; ld.color = (1.0, 0.82, 0.58); ld.angle = math.radians(8); lo = bpy.data.objects.new('sun', ld); bpy.context.collection.objects.link(lo); lo.rotation_euler = (math.radians(62), 0, math.radians(35))
    cam = bpy.data.cameras.new('c'); cam.lens = 45; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    d, h = view['dist'], view['h']; a = math.radians(view['az'])
    co.location = (math.sin(a) * d, -math.cos(a) * d, h)
    t = Vector(view.get('target', (0, 0, 0.9))); dirv = t - co.location; co.rotation_euler = dirv.to_track_quat('-Z', 'Y').to_euler()

VIEWS = {'dreiviertel': dict(az=35, dist=7.2, h=2.8), 'seite': dict(az=90, dist=8.0, h=1.4), 'hinten': dict(az=205, dist=7.2, h=2.6), 'vorn': dict(az=-25, dist=7.0, h=1.8)}
