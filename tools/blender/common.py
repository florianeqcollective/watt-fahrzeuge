"""Gemeinsame Hilfen für die Blender-Skripte der Fahrzeuge (Stage 0.45.0).
Koordinaten beim Bauen: Blender Z oben, Vorderseite des Fahrzeugs = +Y, Boden = Z 0, Maße in Metern wie im Spiel.
Der glTF-Export dreht das nach Y oben und Vorderseite = -Z, so wie das Spiel es erwartet.
Materialnamen sind Teil der Schnittstelle zum Spiel (vehicles.js): akzent* = Spielerfarbe, glas* = Scheibe, licht* = leuchtet, Rest normal schattiert."""
import bpy, bmesh, math, os, sys
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
TEXDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_tex')

def mat(name, color, metal=0.0, rough=0.5, emit=None, emit_k=1.0, alpha=None, tex=None, tint=True):
    """tex = Name einer Textur aus texturen.py; tint=True: Farbe wird mit der Textur multipliziert (Spielerfarbe bleibt wirksam)."""
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = emit_k
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    if tex:
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEXDIR, tex + '.png')); t.image.colorspace_settings.name = 'sRGB'
        if tint:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            mx.inputs['A'].default_value = (*color, 1); nt.links.new(t.outputs['Color'], mx.inputs['B']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    _mats[name] = m; return m

def hexc(h):
    """sRGB-Hexwert -> lineare Farbe (so speichert glTF sie)."""
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def _finish(o, name, m, bevel=0.0, seg=3, smooth=True, parent=None):
    o.name = name
    if m: o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if bevel > 0:
        md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(35)
        bpy.ops.object.modifier_apply(modifier='bv')
    if smooth:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
        except Exception: bpy.ops.object.shade_smooth()
    o.select_set(False)
    if parent: o.parent = parent
    return o

def box(name, size, loc, m, bevel=0.04, rot=(0, 0, 0), seg=3, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.scale = size; bpy.ops.object.transform_apply(scale=True)
    return _finish(o, name, m, bevel, seg, parent=parent)

def cyl(name, r, depth, loc, m, axis='Z', verts=24, bevel=0.0, r2=None, parent=None, seg=2):
    rot = {'Z': (0, 0, 0), 'X': (0, math.pi / 2, 0), 'Y': (math.pi / 2, 0, 0)}[axis]
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    return _finish(bpy.context.active_object, name, m, bevel, seg, parent=parent)

def ball(name, r, loc, m, scale=(1, 1, 1), seg=24, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.active_object; o.scale = scale; bpy.ops.object.transform_apply(scale=True)
    return _finish(o, name, m, 0, parent=parent)

def torus(name, R, r, loc, m, rot=(0, 0, 0), major=32, minor=12, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major, minor_segments=minor, location=loc, rotation=rot)
    return _finish(bpy.context.active_object, name, m, 0, parent=parent)

def tube(name, pts, r, m, closed=False, res=10, parent=None):
    """Rohr entlang Punkten (glatte Kurve mit Rundung), z. B. Überrollbügel und Rahmen."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.resolution_u = res
    sp = cu.splines.new('POLY' if False else 'BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for p, q in zip(sp.bezier_points, pts):
        p.co = Vector(q); p.handle_left_type = p.handle_right_type = 'AUTO'
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object
    if m: o.data.materials.append(m)
    o.select_set(False)
    if parent: o.parent = parent
    return o

def cut(target, tool, keep_tool=False):
    """Boolesche Differenz (Mulde ausschneiden)."""
    md = target.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = tool; md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target; bpy.ops.object.modifier_apply(modifier='cut')
    if not keep_tool: bpy.data.objects.remove(tool, do_unlink=True)

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent
    return o

def mirrored(fn, name, **kw):
    """Teil links und rechts bauen: fn(side, name) wird mit side = -1, +1 aufgerufen."""
    return [fn(s, f'{name}_{"l" if s < 0 else "r"}') for s in (-1, 1)]

def stats(objs):
    tris = 0
    for o in objs:
        if o.type == 'MESH':
            me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); tris += sum(len(p.vertices) - 2 for p in me.polygons)
    return tris

def uvs(objs, size=1.6):
    """Würfelprojektion für alle Netze (gleichmäßige Texeldichte, size = Meter je Texturkachel)."""
    for o in objs:
        if o.type != 'MESH' or o.name.startswith(('plakette', 'schaedel')): continue
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.cube_project(cube_size=size); bpy.ops.object.mode_set(mode='OBJECT')

def all_objs(roots):
    out = []
    def w(o):
        out.append(o)
        for c in o.children: w(c)
    for r in roots: w(r)
    return out

def export(path, root_objs):
    uvs(all_objs(root_objs))
    for o in bpy.data.objects: o.select_set(False)
    def sel(o):
        o.select_set(True)
        for c in o.children: sel(c)
    for o in root_objs: sel(o)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_materials='EXPORT', export_cameras=False, export_lights=False)

def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a

