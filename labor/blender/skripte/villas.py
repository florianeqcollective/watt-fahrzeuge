import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
Hc = coll("Haeuser")
for n in ("f_house_a","f_house_b"):
    o = bpy.data.objects.get(n)
    if o: bpy.data.objects.remove(o)
fW = mat("FuturWeiss",(0.9,0.92,0.94),0.25); gf = mat("Glasfront",(0.05,0.08,0.11),0.1); fD = mat("Graphit",(0.1,0.11,0.13),0.4)
slat = mat("Holzlamelle",(0.42,0.24,0.12),0.7); glow = mat("LeuchtCyan",(0.4,0.95,1.0),0.3,emit=(0.3,0.9,1.0)); warm = mat("FensterLicht",(0.95,0.75,0.45),0.4,emit=(1.0,0.7,0.35))
green = mat("Dachgarten",(0.2,0.42,0.16),0.9); pool = mat("Pool",(0.1,0.5,0.7),0.1); deck = mat("Holz",(0.45,0.28,0.15),0.8); conc = mat("Beton",(0.7,0.7,0.68),0.9)
def villa(name, x, flip):
    s = -1 if flip else 1; P = []
    # Erdgeschoss: zurueckgesetzter Glaskoerper mit duennen Pfosten
    P.append(prim("cube", loc=(0,0,1.55), scale=(5.2,4.0,1.55), m=fW))
    P.append(prim("cube", loc=(0,-4.02,1.5), scale=(4.6,0.04,1.3), m=gf))
    for k in range(7): P.append(prim("cube", loc=(-4.2+k*1.4,-4.07,1.5), scale=(0.05,0.05,1.32), m=fW))
    P.append(prim("cube", loc=(0,-4.06,2.86), scale=(4.7,0.06,0.05), m=warm))
    # Obergeschoss auskragend, mit Holzlamellen und Bandfenster
    ox = s*1.6
    P.append(prim("cube", loc=(ox,-1.2,4.55), scale=(4.4,4.6,1.35), m=fW))
    P.append(prim("cube", loc=(ox,-5.82,4.6), scale=(3.8,0.04,0.75), m=gf))
    for k in range(18): P.append(prim("cube", loc=(ox-4.1+k*0.48 if k < 6 else ox-4.1+k*0.48, -5.86, 4.6), scale=(0.07,0.08,0.95), m=slat)) if k < 5 else None
    for k in range(10): P.append(prim("cube", loc=(ox+s*4.42, -4.8+k*0.8, 4.55), scale=(0.08,0.12,1.3), m=slat))
    P.append(prim("cube", loc=(ox,-1.2,5.95), scale=(4.6,4.8,0.08), m=fD))
    for i in range(4):
        for j in range(3): P.append(prim("cube", loc=(ox-3+i*2,-3.4+j*2,6.08), rot=(math.radians(-10),0,0), scale=(0.92,0.86,0.03), m=fD))
    P.append(prim("cube", loc=(ox,-5.84,3.25), scale=(4.4,0.05,0.04), m=glow))
    # Dachgarten auf dem Erdgeschoss
    gx = -s*3.2
    P.append(prim("cube", loc=(gx,0.9,3.2), scale=(1.9,3.0,0.12), m=green))
    for k in range(9): P.append(prim("ico_sphere", subdivisions=1, loc=(gx+(k%3-1)*1.1, 0.9+(k//3-1)*1.8, 3.6), scale=(0.5,0.5,0.45), m=green))
    for k in range(6): P.append(prim("cube", loc=(gx-1.95, -1.9+k*1.15, 3.6), scale=(0.03,0.5,0.4), m=gf))
    # Terrasse mit Pool
    P.append(prim("cube", loc=(0,-7.2,0.1), scale=(5.6,2.8,0.1), m=deck))
    P.append(prim("cube", loc=(-s*2.2,-7.4,0.13), scale=(2.4,1.6,0.06), m=pool))
    P.append(prim("cube", loc=(-s*2.2,-7.4,0.11), scale=(2.6,1.8,0.06), m=conc))
    for k in range(3): P.append(prim("cube", loc=(s*2.6+k*0.0, -6.0-k*1.0, 0.45), scale=(0.9,0.35,0.15), m=fW))
    o = join([p for p in P if p], name); link(o, Hc); o.location = (x, -100, 0); return o
villa("f_house_a", 0, False); villa("f_house_b", 14, True)
for n in ("f_house_a","f_house_b"): bake_ao(bpy.data.objects[n], rays=10, strength=0.7)
print("VILLAS ok")
save()
