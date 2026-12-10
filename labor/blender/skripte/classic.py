import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
M = bpy.data.materials
B = coll("Klassisch")
for o in list(B.objects): bpy.data.objects.remove(o)
wood = mat("Holz",(0.45,0.28,0.15),0.8); dwood = mat("HolzDunkel",(0.25,0.15,0.08),0.8); redw = mat("HolzRot",(0.48,0.14,0.08),0.85)
white = mat("WandWeiss",(0.93,0.9,0.82),0.9); stone = mat("Stein",(0.62,0.6,0.55),0.95); stoneD = mat("SteinDunkel",(0.42,0.4,0.37),0.95); roofG = mat("DachGruen",(0.22,0.42,0.36),0.6); roofS = mat("DachSchiefer",(0.25,0.27,0.32),0.7); glass = mat("Fenster",(0.18,0.24,0.32),0.2); gold = mat("Gold",(0.85,0.65,0.2),0.35)
iron = mat("Eisen",(0.08,0.09,0.1),0.5); warm = mat("LeuchtWarm",(1.0,0.85,0.6),0.3,emit=(1.0,0.78,0.5)); feder = mat("Gefieder",(0.93,0.93,0.9),0.9); schnabel = mat("Schnabel",(0.85,0.32,0.06),0.5); schwarz = mat("Schwarz",(0.03,0.03,0.03),0.6)
redH = mat("RumpfRot2",(0.62,0.12,0.07),0.6); blueH = mat("RumpfBlau2",(0.1,0.25,0.5),0.6); greenH = mat("RumpfGruen2",(0.12,0.38,0.25),0.6); sail = M.get("Segel") or mat("Segel",(0.97,0.95,0.9),0.9)
blue = mat("SitzBlau2",(0.12,0.3,0.6),0.6)
def done(o, name, x):
    o.name = name; o.data.name = name; link(o, B); o.location = (x, -40, 0); return o
# ---- Ruderboot aus Planken ----
def rowboat(name, hull, x):
    P = []
    for k in range(5):   # Planken als gekruemmte Streifen
        z = 0.08 + k*0.12; w = 0.42 + k*0.07
        o = prim("uv_sphere", segments=28, ring_count=8, m=hull if k < 4 else wood)
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:
            x0,y0,z0 = v.co; f = 1 - 0.6*max(0,-y0)**2.2
            v.co = (x0*w*f, y0*1.9, z0*0.07 + z)
        bm.to_mesh(o.data); bm.free(); s = o.modifiers.new("s","SOLIDIFY"); s.thickness=0.04; apply_all(o); P.append(smooth(o))
    hullo = prim("uv_sphere", segments=28, ring_count=12, m=hull)
    bm = bmesh.new(); bm.from_mesh(hullo.data)
    for v in [v for v in bm.verts if v.co.z > 0.35]: bm.verts.remove(v)
    for v in bm.verts:
        x0,y0,z0 = v.co; f = 1 - 0.55*max(0,-y0)**2
        v.co = (x0*0.7*f, y0*1.9, z0*0.5 + 0.45)
    bm.to_mesh(hullo.data); bm.free(); s = hullo.modifiers.new("s","SOLIDIFY"); s.thickness=0.05; apply_all(hullo); P.append(smooth(hullo))
    P.append(prim("cube", loc=(0,0,0.66), scale=(0.66,1.85,0.03), m=wood))   # Dollbord (wird nur Leiste)
    P[-1].scale = (1,1,1)
    for y in (-0.6,0.2,0.95): P.append(prim("cube", loc=(0,y,0.52), scale=(0.6*(1-0.3*abs(y)),0.11,0.03), m=wood))
    P.append(prim("cube", loc=(0,0.2,0.18), scale=(0.45,1.25,0.02), m=dwood))
    for s in (1,-1):
        P.append(prim("cylinder", vertices=8, loc=(s*0.95,0.15,0.62), rot=(0,math.radians(84)*s,0), scale=(0.025,0.025,0.9), m=wood))
        P.append(prim("cube", loc=(s*1.75,0.15,0.55), rot=(0,math.radians(84)*s,0), scale=(0.1,0.015,0.3), m=wood))
    o = join(P, name); return done(o, name, x)
# Dollbord-Platte entfernen (unschoen): einfacher neu bauen ohne
rb = [rowboat("c_rowboat_red", redH, 0), rowboat("c_rowboat_blue", blueH, 4), rowboat("c_rowboat_white", greenH, 8)]
# ---- Segeljolle mit Gaffelsegel ----
P = []
hl = prim("uv_sphere", segments=28, ring_count=12, m=white); bm = bmesh.new(); bm.from_mesh(hl.data)
for v in [v for v in bm.verts if v.co.z > 0.3]: bm.verts.remove(v)
for v in bm.verts:
    x0,y0,z0 = v.co; f = 1 - 0.7*max(0,-y0)**2
    v.co = (x0*0.85*f, y0*2.3, z0*0.55 + 0.4)
bm.to_mesh(hl.data); bm.free(); s = hl.modifiers.new("s","SOLIDIFY"); s.thickness=0.05; apply_all(hl); P.append(smooth(hl))
P.append(prim("cube", loc=(0,0.4,0.5), scale=(0.75,1.5,0.03), m=wood))
P.append(prim("cylinder", vertices=10, loc=(0,-0.7,3.2), scale=(0.05,0.05,3.0), m=wood))
P.append(prim("cylinder", vertices=8, loc=(0,0.4,1.05), rot=(math.radians(90),0,0), scale=(0.035,0.035,1.15), m=wood))
P.append(tri([(0,-0.66,1.1),(0,-0.66,5.9),(0,1.5,1.1)], sail, 0.02)); P.append(tri([(0,-0.75,1.0),(0,-0.75,5.2),(0,-2.2,0.75)], sail, 0.02))
P.append(prim("cube", loc=(0,2.25,0.25), scale=(0.03,0.2,0.45), m=dwood))
done(join(P, "c_sailboat"), "c_sailboat", 12)
# ---- Schwanen-Tretboot (klassisch) ----
import importlib
def swan_body(m, sx=1, sy=1, sz=1):
    o = prim("uv_sphere", segments=32, ring_count=16, m=m)
    for v in o.data.vertices:
        x,y,z = v.co; w = 0.44 * (1 - 0.45*max(0,y)**2) * (1 - 0.15*max(0,-y-0.4)); X = x*w; Y = y*0.8; Z = z*0.3
        if y > 0.35: Z += 0.35*(y-0.35)**2
        if z < 0: Z *= 0.7
        if y < -0.4 and z > 0: Z += 0.1*(-y-0.4)
        v.co = (X*sx, Y*sy, (Z+0.22)*sz)
    return smooth(o)
def neck(m, scale, pts, rad):
    cu = bpy.data.curves.new("hals", "CURVE"); cu.dimensions = "3D"; sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for bp,p,r in zip(sp.bezier_points, pts, rad): bp.co = [c*scale for c in p]; bp.handle_left_type = bp.handle_right_type = "AUTO"; bp.radius = r*scale/0.1
    cu.bevel_depth = 0.1; cu.bevel_resolution = 4; cu.resolution_u = 10; cu.use_fill_caps = True
    ob = bpy.data.objects.new("hals", cu); bpy.context.scene.collection.objects.link(ob); sel([ob], ob); bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active; setmat(o, m); return smooth(o)
P = [swan_body(feder, 2.6, 1.6, 1.4)]
sc = 1.8; P.append(neck(feder, sc, [(0,-0.5,0.36),(0,-0.74,0.72),(0,-0.62,1.1),(0,-0.74,1.3)], [0.2,0.1,0.085,0.075]))
for p in P[-1:]: 
    for v in p.data.vertices: v.co.y -= 0.25; v.co.z -= 0.1
hx,hy,hz = 0, -0.8*sc - 0.25, 1.33*sc - 0.1
P.append(smooth(prim("uv_sphere", segments=20, ring_count=12, loc=(hx,hy,hz), scale=(0.085*sc,0.15*sc,0.09*sc), m=feder)))
P.append(smooth(prim("cone", vertices=12, loc=(hx,hy-0.2*sc,hz-0.04*sc), rot=(math.radians(-100),0,0), scale=(0.048*sc,0.04*sc,0.14*sc), radius1=1, radius2=0.3, depth=1, m=schnabel)))
P.append(prim("uv_sphere", segments=12, ring_count=8, loc=(hx,hy-0.12*sc,hz+0.015*sc), scale=(0.04*sc,0.045*sc,0.04*sc), m=schwarz))
P.append(prim("cube", loc=(0,0.35,0.95), scale=(0.62,0.22,0.06), m=blue)); P.append(prim("cube", loc=(0,0.6,1.2), scale=(0.62,0.05,0.25), m=blue))
for sx in (1,-1):
    for sy in (-0.3,0.65): P.append(prim("cylinder", vertices=8, loc=(sx*0.6,sy,1.45), scale=(0.025,0.025,0.5), m=white))
P.append(prim("cube", loc=(0,0.17,1.95), scale=(0.72,0.56,0.04), m=blue))
for k in range(8): P.append(prim("cube", loc=(-0.63+k*0.18,-0.39,1.86), scale=(0.08,0.02,0.06), m=white if k%2 else blue))
done(join(P, "c_pedalo"), "c_pedalo", 16)
# ---- Pavillon (klassisch, aus erster Fassung, verfeinert) ----
P=[prim("cylinder", vertices=8, loc=(0,0,0.25), scale=(4.2,4.2,0.25), m=stone), prim("cylinder", vertices=8, loc=(0,0,0.55), scale=(3.9,3.9,0.06), m=white)]
for k in range(8):
    a = k*math.pi/4 + math.pi/8; P.append(prim("cylinder", vertices=12, loc=(3.5*math.cos(a),3.5*math.sin(a),2.3), scale=(0.16,0.16,1.75), m=white))
    P.append(prim("cylinder", vertices=12, loc=(3.5*math.cos(a),3.5*math.sin(a),3.95), scale=(0.24,0.24,0.1), m=white))
    if k != 6:
        a2 = a + math.pi/8; L = 2*3.5*math.sin(math.pi/8)
        P.append(prim("cube", loc=(3.3*math.cos(a2),3.3*math.sin(a2),1.45), rot=(0,0,a2+math.pi/2), scale=(L/2,0.05,0.05), m=white))
        for j in range(5):
            t=(j+1)/6-0.5; px=3.3*math.cos(a2)+t*L*math.cos(a2+math.pi/2); py=3.3*math.sin(a2)+t*L*math.sin(a2+math.pi/2)
            P.append(prim("cylinder", vertices=6, loc=(px,py,1.0), scale=(0.04,0.04,0.45), m=white))
    # Bogen-Zierleiste zwischen den Saeulen
    a3 = a + math.pi/8; P.append(prim("torus", loc=(3.3*math.cos(a3),3.3*math.sin(a3),3.6), rot=(math.radians(90),0,a3+math.pi/2), major_radius=1.25, minor_radius=0.05, major_segments=16, minor_segments=4, m=white))
P.append(prim("cylinder", vertices=8, loc=(0,0,4.15), scale=(3.9,3.9,0.15), m=white))
roof = prim("uv_sphere", segments=8, ring_count=10, loc=(0,0,4.3), m=roofG)
for v in roof.data.vertices:
    x,y,z = v.co; z = max(z, 0); r = math.hypot(x,y); k = 1 - z; s = 4.3*(0.12 + 0.88*k**1.4) / max(r,1e-4) if r > 1e-4 else 0
    v.co = (x*s, y*s, z*2.8)
P.append(roof)
for k in range(8):
    a = k*math.pi/4 + math.pi/8; P.append(prim("cube", loc=(3.0*math.cos(a),3.0*math.sin(a),5.2), rot=(0,0,a), scale=(0.08,0.08,1.2), m=white))
P += [prim("cylinder", vertices=8, loc=(0,0,7.4), scale=(0.25,0.25,0.4), m=roofG), prim("uv_sphere", loc=(0,0,8.0), scale=(0.22,0.22,0.22), segments=10, ring_count=6, m=gold), prim("cone", loc=(0,0,8.5), scale=(0.06,0.06,0.4), m=gold)]
done(join(P, "c_pavilion"), "c_pavilion", 22)
# ---- Laterne (gusseisern, Laternenkopf ragt Richtung -Y) ----
L=[prim("cylinder", vertices=10, loc=(0,0,0.35), scale=(0.2,0.2,0.35), m=iron), prim("cylinder", vertices=10, loc=(0,0,0.75), scale=(0.13,0.13,0.08), m=iron), prim("cylinder", vertices=8, loc=(0,0,2.4), scale=(0.065,0.065,1.7), m=iron)]
for k in range(4): L.append(prim("cylinder", vertices=6, loc=(0,0,1.0+k*0.9), scale=(0.085,0.085,0.03), m=iron))
cu = bpy.data.curves.new("arm","CURVE"); cu.dimensions="3D"; sp = cu.splines.new("BEZIER"); sp.bezier_points.add(2)
for bp,p in zip(sp.bezier_points, [(0,0,4.0),(0,-0.5,4.5),(0,-1.1,4.35)]): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
cu.bevel_depth = 0.04; cu.resolution_u = 8; arm = bpy.data.objects.new("arm", cu); bpy.context.scene.collection.objects.link(arm); sel([arm], arm); bpy.ops.object.convert(target="MESH"); arm = bpy.context.view_layer.objects.active; setmat(arm, iron); L.append(arm)
L.append(prim("cylinder", vertices=6, loc=(0,-1.15,4.05), scale=(0.2,0.2,0.28), m=warm)); L.append(prim("cone", vertices=6, loc=(0,-1.15,4.45), scale=(0.3,0.3,0.15), m=iron)); L.append(prim("cylinder", vertices=6, loc=(0,-1.15,3.75), scale=(0.22,0.22,0.03), m=iron))
L.append(prim("uv_sphere", loc=(0,-1.15,4.65), scale=(0.05,0.05,0.05), segments=8, ring_count=5, m=iron))
done(join(L, "c_lamp"), "c_lamp", 26)
# ---- Bootshaus aus Holz (Steg zeigt nach -Y) ----
P=[]
for x in (-3.2,0,3.2):
    for y in (-2,-6,-10,-14): P.append(prim("cylinder", vertices=8, loc=(x,y,-0.5), scale=(0.15,0.15,1.6), m=dwood))
for k in range(36): P.append(prim("cube", loc=(0,-1.2-k*0.4,1.0), scale=(3.6,0.18,0.06), m=wood if k%3 else dwood))
for s in (-2.6, 2.6): P.append(prim("cube", loc=(s,-11.5,2.6), scale=(0.12,3.5,1.5), m=redw))
P.append(prim("cube", loc=(0,-8.0,2.6), scale=(2.7,0.12,1.5), m=redw)); P.append(prim("cube", loc=(0,-15,3.5), scale=(2.7,0.12,0.6), m=redw))
for k in range(14): P.append(prim("cube", loc=(-2.73,-8.2-k*0.5,2.6), scale=(0.03,0.04,1.48), m=dwood)); P.append(prim("cube", loc=(2.73,-8.2-k*0.5,2.6), scale=(0.03,0.04,1.48), m=dwood))
r = gable(5.4, 7.2, 2.4, 4.2, roofS, 0.6); r.location=(0,-11.5,0); sel([r], r); bpy.ops.object.transform_apply(location=True); P.append(r)
for y in (-8.0,-15): P.append(tri([(-2.7,y,4.2),(2.7,y,4.2),(0,y,6.6)], redw, 0.2))
for s in (1,-1):
    for y in (-10,-13):
        P.append(prim("cube", loc=(s*2.75,y,2.8), scale=(0.05,0.55,0.6), m=glass)); P.append(prim("cube", loc=(s*2.77,y,2.8), scale=(0.04,0.7,0.06), m=white)); P.append(prim("cube", loc=(s*2.77,y,2.8), scale=(0.04,0.06,0.65), m=white))
        P.append(prim("cube", loc=(s*2.85,y,2.1), scale=(0.15,0.6,0.12), m=mat("Blumenkasten",(0.55,0.12,0.1),0.8)))
        for f in range(4): P.append(prim("uv_sphere", loc=(s*2.9,y-0.45+f*0.3,2.3), scale=(0.12,0.12,0.12), segments=6, ring_count=4, m=mat("BlumeRot",(0.9,0.15,0.2),0.7)))
P.append(prim("cube", loc=(0,-7.92,2.0), scale=(0.6,0.06,1.0), m=dwood))
for x in (-2.65,2.65):
    for y in (-8.0,-15): P.append(prim("cube", loc=(x,y,2.6), scale=(0.15,0.15,1.6), m=white))
for s in (-1,1):
    P.append(prim("cube", loc=(s*3.5,-4,1.95), scale=(0.05,4,0.05), m=white))
    for y in range(0,9,2): P.append(prim("cube", loc=(s*3.5,-y-0.1,1.5), scale=(0.05,0.05,0.45), m=white))
P.append(prim("cylinder", vertices=8, loc=(3.3,-15.5,1.4), rot=(math.radians(90),0,0), scale=(0.35,0.35,0.15), m=mat("Rettungsring",(0.95,0.4,0.1),0.6)))
done(join(P, "c_boathouse"), "c_boathouse", 32)
# ---- Steinportal (Oeffnung halbe Breite 6.8, Scheitel 7.2) ----
HW, SIDE, AP = 6.8, 4.2, 7.2; R = (HW**2 + (AP-SIDE)**2) / (2*(AP-SIDE)); cz = AP - R
def cutter(y0, depth):
    bm = bmesh.new(); pts=[(-HW,-1),(HW,-1)]; a0 = math.atan2(SIDE-cz, HW); a1 = math.pi - a0
    for k in range(25): a = a0 + (a1-a0)*k/24; pts.append((R*math.cos(a), cz+R*math.sin(a)))
    f = [bm.verts.new((x, y0, z)) for x,z in pts]; b = [bm.verts.new((x, y0+depth, z)) for x,z in pts]
    bm.faces.new(f); bm.faces.new(list(reversed(b))); n=len(pts)
    for i in range(n): bm.faces.new((f[i],f[(i+1)%n],b[(i+1)%n],b[i]))
    me=bpy.data.meshes.new("cut"); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new("cut",me); bpy.context.scene.collection.objects.link(o); return o
wall = prim("cube", loc=(0,0.8,6), scale=(13,0.8,6.5), m=stone); cut = cutter(-1, 4)
bo = wall.modifiers.new("b","BOOLEAN"); bo.object = cut; bo.operation="DIFFERENCE"; apply_all(wall); bpy.data.objects.remove(cut)
P=[wall]; a0 = math.atan2(SIDE-cz, HW); a1 = math.pi - a0
for k in range(15):
    a = a0 + (a1-a0)*(k+0.5)/15; rr = R+0.55
    P.append(prim("cube", loc=(rr*math.cos(a), -0.15, cz+rr*math.sin(a)), rot=(0, -(a-math.pi/2), 0), scale=(0.42 if k!=7 else 0.55, 0.3, 0.6 if k!=7 else 0.85), m=stoneD))
for s in (-1,1):
    for k in range(4): P.append(prim("cube", loc=(s*(HW+0.45+(k%2)*0.15), -0.15, 0.5+k*1.0), scale=(0.45+(k%2)*0.15,0.3,0.48), m=stoneD))
P.append(prim("cube", loc=(0,0.6,12.6), scale=(13.4,1.1,0.25), m=stoneD))
for k in range(9): P.append(prim("cube", loc=(-12+k*3,0.6,13.4), scale=(0.8,0.9,0.6), m=stone))
rnd = random.Random(2)
for k in range(60):
    x = rnd.uniform(-12.5,12.5); z = rnd.uniform(0.5,12)
    if abs(x) < HW+1.2 and z < AP+1.2: continue
    P.append(prim("cube", loc=(x,-0.05,z), scale=(rnd.uniform(0.5,1.1),0.1,rnd.uniform(0.3,0.5)), m=stoneD if k%3 else stone))
P.append(prim("cube", loc=(0,-0.35,AP+1.6), scale=(1.6,0.1,0.5), m=mat("Wappen",(0.2,0.25,0.5),0.6)))
done(join(P, "c_portal"), "c_portal", 40)
for o in B.objects: bake_ao(o, rays=10, strength=0.7)
print("CLASSIC", [(o.name, len(o.data.polygons)) for o in B.objects])
save()
