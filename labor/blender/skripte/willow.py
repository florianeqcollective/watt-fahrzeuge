import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
N = coll("Natur")
o = bpy.data.objects.get("willow")
if o: bpy.data.objects.remove(o)
bark = mat("Rinde",(0.28,0.22,0.16),0.95); wcard = mat("Weidenkarte",(1,1,1),0.9); card = mat("Blattkarte",(1,1,1),0.9)
rnd = random.Random(31); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); nout = {}
def trunk(base, top, r0, r1, seg=8):
    d = (top-base); q = d.normalized().to_track_quat('Z','Y').to_matrix()
    ring = lambda c, r: [bm.verts.new(c + q @ Vector((math.cos(a)*r, math.sin(a)*r, 0))) for a in [i*2*math.pi/seg for i in range(seg)]]
    a = ring(base, r0); b = ring(top, r1)
    for i in range(seg): f = bm.faces.new((a[i], a[(i+1)%seg], b[(i+1)%seg], b[i])); f.material_index = 0
trunk(Vector((0,0,0)), Vector((0.3,0.2,4.2)), 0.75, 0.55, 10)
tips = []
for k in range(7):
    a = k*2*math.pi/7 + rnd.uniform(-0.2,0.2); b0 = Vector((0.3,0.2,3.6+rnd.uniform(0,0.8)))
    mid = b0 + Vector((math.cos(a)*2.4, math.sin(a)*2.4, 2.6)); end = b0 + Vector((math.cos(a)*5.0, math.sin(a)*5.0, 3.4))
    trunk(b0, mid, 0.34, 0.2, 7); trunk(mid, end, 0.2, 0.08, 6); tips.append((a, end))
# Kuppel oben: Blattkarten
ctr = Vector((0.3,0.2,7.2))
for k in range(70):
    p = ctr + Vector((rnd.uniform(-1,1), rnd.uniform(-1,1), rnd.uniform(-0.2,0.6))).normalized() * rnd.uniform(1.0, 5.2)
    ax = Vector((rnd.uniform(-1,1), rnd.uniform(-1,1), rnd.uniform(0.2,1))).normalized(); m = ax.to_track_quat('Z','Y').to_matrix(); s = rnd.uniform(1.6, 2.4)
    vs = [bm.verts.new(m @ Vector((x*s/2, y*s/2, 0)) + p) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]; f = bm.faces.new(vs); f.material_index = 2
    for lp,(u,v) in zip(f.loops, ((0,0),(1,0),(1,1),(0,1))): lp[uv].uv = (u,v)
    for vv in vs: nout[vv] = ((p - Vector((0.3,0.2,4))).normalized())
# Haengende Ruten: lange Karten rund um die Krone, aussen laenger
for k in range(150):
    a = rnd.uniform(0, 2*math.pi); R = rnd.uniform(2.2, 6.2); top = 8.0 - (R/6.2)**2*2.2 + rnd.uniform(-0.3,0.3)
    L = rnd.uniform(3.0, 6.5) * (0.6 + 0.5*R/6.2); w = rnd.uniform(0.7, 1.2)
    c = Vector((0.3 + math.cos(a)*R, 0.2 + math.sin(a)*R, top)); t = Vector((-math.sin(a), math.cos(a), 0)) * (w/2)
    sway = Vector((math.cos(a), math.sin(a), 0)) * rnd.uniform(0.0, 0.6)
    vs = [bm.verts.new(c - t), bm.verts.new(c + t), bm.verts.new(c + t + sway - Vector((0,0,L))), bm.verts.new(c - t + sway - Vector((0,0,L)))]
    f = bm.faces.new(vs); f.material_index = 1
    for lp,(u,v) in zip(f.loops, ((0,1),(1,1),(1,0),(0,0))): lp[uv].uv = (u,v)
    nrm = Vector((math.cos(a), math.sin(a), 0.35)).normalized()
    for vv in vs: nout[vv] = nrm
bm.verts.index_update(); nlist = [nout.get(v) for v in bm.verts]
me = bpy.data.meshes.new("willow"); bm.to_mesh(me); bm.free()
for m in (bark, wcard, card): me.materials.append(m)
me.update(); cn = [nlist[l.vertex_index] if nlist[l.vertex_index] is not None else me.vertices[l.vertex_index].normal.copy() for l in me.loops]
me.normals_split_custom_set(cn)
w = bpy.data.objects.new("willow", me); N.objects.link(w)
zmin = min(v.co.z for v in me.vertices)
bake_ao(w, rays=10, strength=0.55, grad=0.4)
print("WILLOW", len(me.polygons), tuple(round(x,1) for x in w.dimensions))
# Ruderboote leichter: Planken-Kugeln vereinfachen
for n in ("c_rowboat_red","c_rowboat_blue","c_rowboat_white"):
    o = bpy.data.objects[n]; d = o.modifiers.new("d","DECIMATE"); d.ratio = 0.35; apply_all(o); print("BOAT", n, len(o.data.polygons))
save()
