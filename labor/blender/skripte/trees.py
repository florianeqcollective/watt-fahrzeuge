import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
N = coll("Natur"); M = bpy.data.materials
for n in ("leaftree","spruce","spruce_snow","leaftree_bare","birch"):
    o = bpy.data.objects.get(n)
    if o: bpy.data.objects.remove(o)
bark = M["Rinde"]; bW = M["Birkenrinde"]; bD = M["BirkeDunkel"]
card = mat("Blattkarte",(1,1,1),0.9); ncard = mat("Nadelkarte",(1,1,1),0.9); snowM = mat("Schnee",(0.95,0.96,1.0),0.6)
def quad(bm, uv, corners, mi, nrm, nout):
    vs = [bm.verts.new(c) for c in corners]; f = bm.faces.new(vs); f.material_index = mi
    for lp,(u,v) in zip(f.loops, ((0,0),(1,0),(1,1),(0,1))): lp[uv].uv = (u,v)
    for vv in vs: nout[vv] = nrm
def trunk_into(bm, base, top, r0, r1, seg=7, mi=0):
    d = (top-base); q = d.normalized().to_track_quat('Z','Y').to_matrix()
    ring = lambda c, r: [bm.verts.new(c + q @ Vector((math.cos(a)*r, math.sin(a)*r, 0))) for a in [i*2*math.pi/seg for i in range(seg)]]
    a = ring(base, r0); b = ring(top, r1)
    for i in range(seg): f = bm.faces.new((a[i], a[(i+1)%seg], b[(i+1)%seg], b[i])); f.material_index = mi
def finish(name, bm, nout, mats):
    bm.verts.index_update(); nlist = [nout.get(v) for v in bm.verts]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    me.update(); cn = []
    for l in me.loops:
        n = nlist[l.vertex_index]; cn.append(n if n is not None else me.vertices[l.vertex_index].normal.copy())
    try: me.normals_split_custom_set(cn)
    except Exception as e: print("normals", e)
    o = bpy.data.objects.new(name, me); N.objects.link(o); return normalize_height(o)
def leaf_tree(name, leaves=True, seed=12, birch=False):
    rnd = random.Random(seed); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); nout = {}
    H0 = 6.5 if not birch else 7.5; r0 = 0.55 if not birch else 0.28
    trunk_into(bm, Vector((0,0,0)), Vector((0.25,0.1,H0)), r0, r0*0.65, 8)
    if birch:
        for k in range(6):
            z = 0.8 + k*1.1; trunk_into(bm, Vector((0.04*z,0.015*z,z)), Vector((0.04*(z+0.08),0.015*(z+0.08),z+0.12)), r0*1.03, r0*1.02, 8, mi=2)
    centers = []; nbr = 6 if not birch else 5
    for k in range(nbr):
        a = k*2*math.pi/nbr + rnd.uniform(-0.3,0.3); el = rnd.uniform(0.45, 0.85) if not birch else rnd.uniform(0.9, 1.2)
        b0 = Vector((0.2,0.1, (4.2 if not birch else 5.2) + rnd.uniform(0,1.6)))
        dv = Vector((math.cos(a)*math.cos(el), math.sin(a)*math.cos(el), math.sin(el)))
        b1 = b0 + dv * rnd.uniform(3.2, 4.8) * (0.8 if birch else 1); trunk_into(bm, b0, b1, 0.24 if not birch else 0.12, 0.08 if not birch else 0.04, 6)
        for j in range(3):
            a2 = a + rnd.uniform(-1.0,1.0); d2 = Vector((math.cos(a2), math.sin(a2), rnd.uniform(0.1,0.9) if not birch else rnd.uniform(-0.4,0.3))).normalized()
            s0 = b0.lerp(b1, rnd.uniform(0.4,0.95)); s1 = s0 + d2*rnd.uniform(1.4,2.8); trunk_into(bm, s0, s1, 0.08, 0.025, 5)
            centers.append((s1, 1.6))
        centers.append((b1, 1.9))
    top = Vector((0.25,0.1, 10.0 if not birch else 11.5))
    centers += [(top, 2.3), (top - Vector((0,0,2.0)), 2.6)]
    if leaves:
        ctr = Vector((0.2,0.1, 8.0 if not birch else 9.0))
        for (c, rad) in centers:
            for k in range(16 if not birch else 12):
                p = c + Vector((rnd.uniform(-1,1), rnd.uniform(-1,1), rnd.uniform(-0.8,0.9))).normalized() * rad * rnd.random()**0.45
                ax = Vector((rnd.uniform(-1,1), rnd.uniform(-1,1), rnd.uniform(-0.6,1))).normalized(); m = ax.to_track_quat('Z','Y').to_matrix()
                s = (2.0 if not birch else 1.5) * rnd.uniform(0.75, 1.25)
                if birch: m = m @ Matrix.Rotation(0.3, 3, 'X')
                corners = [m @ Vector((x*s/2, y*s/2*(1.25 if birch else 1), 0)) + p for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
                quad(bm, uv, corners, 1, ((p - ctr) + Vector((0,0,0.8))).normalized(), nout)
    mats = [bW if birch else bark, card] + ([bD] if birch else [])
    return finish(name, bm, nout, mats)
def spruce_tree(name, snow=False, seed=5):
    rnd = random.Random(seed); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); nout = {}
    H = 20.0; trunk_into(bm, Vector((0,0,0)), Vector((0,0,H)), 0.45, 0.06, 7)
    tiers = 17; caps = []
    for i in range(tiers):
        t = i/(tiers-1); z = 1.6 + t*(H-2.2); R = 4.4*(1-t)**0.95 + 0.35; nb = max(5, int(12*(1-t)+4))
        for k in range(nb):
            a = k*2*math.pi/nb + rnd.uniform(-0.25,0.25) + i*0.7; droop = 0.32 + 0.28*(1-t) + rnd.uniform(-0.05,0.05)
            Rk = R * rnd.uniform(0.85, 1.1)
            base = Vector((math.cos(a)*0.15, math.sin(a)*0.15, z)); tip = Vector((math.cos(a)*Rk, math.sin(a)*Rk, z - Rk*droop))
            side = Vector((-math.sin(a), math.cos(a), 0)); L = (tip-base).length; w = max(0.55, L*0.7)
            quad(bm, uv, [base - side*w*0.12, base + side*w*0.12, tip + side*w*0.5, tip - side*w*0.5], 1, Vector((math.cos(a), math.sin(a), 1.0)).normalized(), nout)
            if snow and rnd.random() < 0.85: caps.append((base.lerp(tip, 0.55) + Vector((0,0,0.1)), a, L*0.6, w*0.6))
    for (c, a, L, w) in caps:
        side = Vector((-math.sin(a), math.cos(a), 0)); fw = Vector((math.cos(a), math.sin(a), -0.35)).normalized()
        cs = [c - fw*L/2 - side*w/2, c + fw*L/2 - side*w*0.3, c + fw*L/2 + side*w*0.3, c - fw*L/2 + side*w/2]
        vs = [bm.verts.new(p) for p in cs]; topv = bm.verts.new(c + Vector((0,0,0.22)))
        for i in range(4): f = bm.faces.new((vs[i], vs[(i+1)%4], topv)); f.material_index = 2
    return finish(name, bm, nout, [bark, ncard] + ([snowM] if snow else []))
lt = leaf_tree("leaftree"); ltb = leaf_tree("leaftree_bare", leaves=False, seed=13); bi = leaf_tree("birch", seed=21, birch=True)
sp = spruce_tree("spruce"); sps = spruce_tree("spruce_snow", snow=True)
for o in (lt, ltb, bi, sp, sps):
    bake_ao(o, rays=10, strength=0.6, grad=0.35)
    print("TREE", o.name, len(o.data.polygons), tuple(round(x,2) for x in o.dimensions))
save()
