# Hilfsfunktionen fuer den Schwanensee-Bau in Blender (ohne Oberflaeche)
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
BLEND = r"C:\Users\info\Desktop\wf-schwanensee\labor\blender\schwanensee.blend"
OUT = r"C:\Users\info\Desktop\wf-schwanensee\public\labor\party\modelle"
SHOT = r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad"
def mat(name, rgb, rough=0.8, emit=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = 2.0
    m.diffuse_color = (*rgb, 1)
    return m
def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c
def link(o, c):
    for cc in list(o.users_collection): cc.objects.unlink(o)
    c.objects.link(o); return o
def setmat(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o
def sel(objs, active):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = active
def join(objs, name):
    sel(objs, objs[0]); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return o
def prim(kind, loc=(0,0,0), rot=(0,0,0), scale=(1,1,1), m=None, **kw):
    getattr(bpy.ops.mesh, "primitive_" + kind + "_add")(location=loc, rotation=rot, **kw)
    o = bpy.context.view_layer.objects.active; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if m: setmat(o, m)
    return o
def apply_all(o):
    sel([o], o)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    return o
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o
def normalize_height(o):
    zmin = min(v.co.z for v in o.data.vertices)
    for v in o.data.vertices: v.co.z -= zmin
    zmax = max(v.co.z for v in o.data.vertices); s = 1/zmax
    for v in o.data.vertices: v.co *= s
    o.data.update(); return o
def gable(w, d, h, z0, m, over=0.5, th=0.18):
    bm = bmesh.new(); W=w/2+over; D=d/2+over
    vs = [bm.verts.new(p) for p in [(-W,-D,z0),(W,-D,z0),(W,D,z0),(-W,D,z0),(0,-D,z0+h),(0,D,z0+h)]]
    for f in [(0,1,4),(2,3,5),(1,2,5,4),(3,0,4,5),(0,3,2,1)]: bm.faces.new([vs[i] for i in f])
    me = bpy.data.meshes.new("dach"); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("dach", me); bpy.context.scene.collection.objects.link(o); setmat(o, m)
    s = o.modifiers.new("s","SOLIDIFY"); s.thickness=th; apply_all(o); return o
def tri(pts, m, th=0.2):
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs); me = bpy.data.meshes.new("t"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(o); setmat(o, m)
    if th: s = o.modifiers.new("s","SOLIDIFY"); s.thickness=th; apply_all(o)
    return o
def bake_ao(o, rays=12, dist=None, strength=0.75, grad=0.0):
    me = o.data; bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    dist = dist or max(o.dimensions) * 0.35
    zs = [v.co.z for v in me.vertices]; zmin, zh = min(zs), max(1e-4, max(zs) - min(zs))
    dirs = []
    for k in range(rays):
        u = (k + 0.5) / rays; phi = k * 2.399963; r = math.sqrt(u); dirs.append(Vector((r*math.cos(phi), r*math.sin(phi), math.sqrt(max(0, 1-u)))))
    vals = []
    for v in me.vertices:
        n = v.normal.normalized(); t = n.orthogonal().normalized(); b = n.cross(t); occ = 0; p = v.co + n * dist * 0.01
        for d in dirs:
            w = (t*d.x + b*d.y + n*d.z).normalized(); hit = bvh.ray_cast(p, w, dist)
            if hit[0] is not None: occ += 1 - (hit[3] / dist) * 0.6
        a = 1 - strength * occ / rays
        if grad: a *= (1 - grad) + grad * ((v.co.z - zmin) / zh)
        vals.append(max(0.15, min(1, a)))
    if "AO" in me.color_attributes: me.color_attributes.remove(me.color_attributes["AO"])
    ca = me.color_attributes.new("AO", "BYTE_COLOR", "POINT")
    for i, a in enumerate(vals): ca.data[i].color = (a, a, a, 1)
    me.color_attributes.active_color = ca; me.color_attributes.render_color_index = me.color_attributes.find("AO")
def white_ao(o):
    me = o.data
    if "AO" in me.color_attributes: me.color_attributes.remove(me.color_attributes["AO"])
    ca = me.color_attributes.new("AO", "BYTE_COLOR", "POINT")
    for d in ca.data: d.color = (1,1,1,1)
    me.color_attributes.active_color = ca
def save(): bpy.ops.wm.save_mainfile()
