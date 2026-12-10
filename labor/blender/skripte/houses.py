import sys; sys.path.insert(0, r"C:\Users\info\AppData\Local\Temp\claude\s\168376980187\scratchpad\bl")
from swlib import *
Hc = coll("Haeuser")
for o in list(Hc.objects): bpy.data.objects.remove(o)
plaster = mat("Putz",(0.92,0.89,0.82),0.95); plaster2 = mat("PutzGelb",(0.93,0.84,0.62),0.95); plaster3 = mat("PutzRosa",(0.9,0.76,0.7),0.95)
wood = mat("HolzChalet",(0.36,0.2,0.1),0.85); woodL = mat("HolzHell",(0.55,0.36,0.2),0.85); shingle = mat("Schindel",(0.22,0.17,0.14),0.9); shingle2 = mat("ZiegelRot",(0.5,0.2,0.12),0.9)
stone = mat("Stein",(0.62,0.6,0.55),0.95); stoneD = mat("SteinDunkel",(0.42,0.4,0.37),0.95); glass = mat("Fenster",(0.18,0.24,0.32),0.2)
shut = mat("Laden",(0.18,0.36,0.2),0.7); shutR = mat("LadenRot",(0.5,0.12,0.1),0.7); white = mat("WandWeiss",(0.93,0.9,0.82),0.9)
box = mat("Blumenkasten",(0.55,0.12,0.1),0.8); ger = mat("BlumeRot",(0.9,0.15,0.2),0.7); leafG = mat("LaubBalkon",(0.2,0.4,0.15),0.9)
winLit = mat("FensterLicht",(0.95,0.75,0.45),0.4,emit=(1.0,0.7,0.35))
def window(P, x, y, z, face, w=1.0, h=1.2, shutter=shut, lit=False):
    # face: Normalrichtung 'y-' (vorn), 'y+', 'x-', 'x+'
    ax = 'x' if face[0]=='y' else 'y'; s = -1 if face[1]=='-' else 1
    def at(u, v, d): return (x + (u if ax=='x' else 0) + (d*s if ax=='y' else 0), y + (u if ax=='y' else 0) + (d*s if ax=='x' else 0), z + v)
    def bx(u, v, d, su, sv, sd, m):
        sc = (su, sd, sv) if ax=='x' else (sd, su, sv); P.append(prim("cube", loc=at(u,v,d), scale=sc, m=m))
    bx(0,0,0.02,w/2,h/2,0.05, winLit if lit else glass)
    bx(0,h/2+0.06,0.06,w/2+0.12,0.06,0.08, white); bx(0,-h/2-0.06,0.08,w/2+0.15,0.07,0.12, white)
    bx(-w/2-0.05,0,0.06,0.05,h/2,0.07, white); bx(w/2+0.05,0,0.06,0.05,h/2,0.07, white); bx(0,0,0.07,0.03,h/2,0.06, white); bx(0,0.1,0.07,w/2,0.03,0.06, white)
    if shutter:
        for sd in (-1,1):
            bx(sd*(w/2+0.38),0,0.06,0.3,h/2+0.05,0.04, shutter)
            for k in range(5): bx(sd*(w/2+0.38),-h/2+0.2+k*0.24,0.1,0.28,0.025,0.02, white)
def flowerbox(P, x, y, z, face, w=1.1):
    ax = 'x' if face[0]=='y' else 'y'; s = -1 if face[1]=='-' else 1
    c = (x + (0.25*s if ax=='y' else 0), y + (0.25*s if ax=='x' else 0), z)
    P.append(prim("cube", loc=c, scale=((w/2,0.14,0.13) if ax=='x' else (0.14,w/2,0.13)), m=box))
    for k in range(6):
        u = -w/2 + 0.1 + k*(w-0.2)/5; cc = (c[0] + (u if ax=='x' else 0), c[1] + (u if ax=='y' else 0), c[2]+0.18)
        P.append(prim("ico_sphere", subdivisions=1, loc=cc, scale=(0.13,0.13,0.11), m=ger if k%2 else leafG))
def chalet(name, W, D, wall, roof, shutter, balcony_side=True, x=0, floors_wood=1):
    P=[]
    P.append(prim("cube", loc=(0,0,0.4), scale=(W/2+0.15,D/2+0.15,0.4), m=stone))                  # Sockel
    P.append(prim("cube", loc=(0,0,1.9), scale=(W/2,D/2,1.1), m=wall))                              # Erdgeschoss Putz
    # Holz-Obergeschoss aus liegenden Bohlen
    for k in range(12): P.append(prim("cube", loc=(0,0,3.12+k*0.23), scale=(W/2+0.04,D/2+0.04,0.11), m=wood if k%2 else woodL))
    zt = 3.0 + 12*0.23
    roof_h = W*0.36
    r = gable(W, D, roof_h, zt, roof, over=1.3, th=0.25); P.append(r)
    for y in (-D/2, D/2):   # Giebelwand Holz
        P.append(tri([(-W/2,y,zt),(W/2,y,zt),(0,y,zt+roof_h-0.2)], woodL, 0.12))
        for k in range(1,6): P.append(prim("cube", loc=(0, y + (-0.08 if y<0 else 0.08), zt + k*roof_h/6.5), scale=(W/2*(1-k/6.5)+0.02,0.02,0.03), m=wood))
    # Pfetten-Koepfe unter dem Dach
    for xx in (-W/2+0.2, -W/4, 0, W/4, W/2-0.2):
        zz = zt + roof_h*(1-abs(xx)/(W/2+1.3))-0.25
        P.append(prim("cube", loc=(xx, -D/2-0.9, zz), scale=(0.12,0.9,0.14), m=wood))
    # Fenster Erdgeschoss vorn und seitlich, Obergeschoss
    for xx in (-W/3, W/3): window(P, xx, -D/2, 1.95, 'y-', shutter=shutter); window(P, xx, -D/2, 4.1, 'y-', shutter=shutter, lit=True)
    for yy in (-D/4, D/4): window(P, -W/2, yy, 1.95, 'x-', shutter=shutter); window(P, W/2, yy, 4.1, 'x+', shutter=shutter, lit=True)
    # Tuer mit Vordach
    P.append(prim("cube", loc=(0,-D/2-0.03,1.45), scale=(0.6,0.06,1.05), m=wood)); P.append(prim("cube", loc=(0,-D/2-0.05,2.6), scale=(0.75,0.08,0.08), m=white))
    P.append(prim("cube", loc=(0,-D/2-0.6,2.75), rot=(math.radians(15),0,0), scale=(1.0,0.65,0.06), m=roof))
    # Balkon vorn ueber die ganze Breite (Obergeschoss), geschnitzte Bretter
    yb = -D/2 - 0.75
    P.append(prim("cube", loc=(0, yb, 3.15), scale=(W/2+0.3, 0.75, 0.08), m=wood))
    for k in range(int(W/0.22)+3):
        xx = -W/2-0.25 + k*0.22; P.append(prim("cube", loc=(xx, yb-0.7, 3.65), scale=(0.08,0.025,0.42), m=woodL))
    P.append(prim("cube", loc=(0, yb-0.7, 4.1), scale=(W/2+0.3,0.05,0.06), m=wood)); P.append(prim("cube", loc=(0, yb-0.7, 3.25), scale=(W/2+0.3,0.05,0.05), m=wood))
    for xx in (-W/2-0.25, W/2+0.25): P.append(prim("cube", loc=(xx, yb-0.7, 3.65), scale=(0.07,0.07,0.5), m=wood))
    for xx in (-W/3, W/3): flowerbox(P, xx, yb-0.55, 4.2, 'y-', 1.6)
    for xx in (-W/3, W/3): flowerbox(P, xx, -D/2, 1.25, 'y-', 1.2)
    # Schornstein, Holzstapel
    P.append(prim("cube", loc=(W*0.22, D*0.2, zt+roof_h*0.7), scale=(0.4,0.4,1.1), m=stone)); P.append(prim("cube", loc=(W*0.22, D*0.2, zt+roof_h*0.7+1.15), scale=(0.5,0.5,0.08), m=stoneD))
    for k in range(10): P.append(prim("cylinder", vertices=6, loc=(W/2+0.35, -D/3+k*0.18, 0.35+ (k%3)*0.28), rot=(0,math.radians(90),0), scale=(0.12,0.12,0.5), m=woodL))
    o = join(P, name); link(o, Hc); o.location = (x, -80, 0); return o
h1 = chalet("c_house_a", 9.0, 8.0, plaster, shingle, shut, x=0)
h2 = chalet("c_house_b", 8.0, 7.0, plaster2, shingle2, shutR, x=14)
h3 = chalet("c_house_c", 10.5, 8.5, plaster3, shingle, shut, x=28)
# ---- Futuristische Villen: weisse Kuben, auskragende Platte, Glasfront, Solardach, Leuchtband ----
fW = mat("FuturWeiss",(0.9,0.92,0.94),0.25); fG = mat("FuturGlas",(0.32,0.5,0.6),0.05); fD = mat("Graphit",(0.1,0.11,0.13),0.4)
glow = mat("LeuchtCyan",(0.4,0.95,1.0),0.3,emit=(0.3,0.9,1.0)); warm = mat("LeuchtWarm",(1.0,0.85,0.6),0.3,emit=(1.0,0.78,0.5)); green = mat("Dachgarten",(0.25,0.5,0.2),0.9)
def villa(name, x, variant):
    P=[]
    P.append(prim("cube", loc=(0,0,1.6), scale=(5,4,1.6), m=fW)); P.append(prim("cube", loc=(0,-3.98,1.6), scale=(4.2,0.04,1.2), m=fG))
    for k in range(6): P.append(prim("cube", loc=(-3.5+k*1.4,-4.02,1.6), scale=(0.05,0.05,1.2), m=fW))
    P.append(prim("cube", loc=(1.5 if variant else -1.2,-1.2,4.5), scale=(4.2,4.4,1.3), m=fW))
    P.append(prim("cube", loc=(1.5 if variant else -1.2,-5.58,4.5), scale=(3.6,0.04,0.9), m=fG))
    P.append(prim("cube", loc=(1.5 if variant else -1.2,-1.2,5.85), scale=(4.4,4.6,0.08), m=fD))
    for i in range(4):
        for j in range(3): P.append(prim("cube", loc=((1.5 if variant else -1.2)-3+i*2,-3.2+j*2,5.98), rot=(math.radians(-12),0,0), scale=(0.9,0.85,0.03), m=fD))
    P.append(prim("cube", loc=(0,0,3.24), scale=(5.05,4.05,0.05), m=glow)); P.append(prim("cube", loc=(1.5 if variant else -1.2,-5.6,3.25), scale=(4.2,0.05,0.04), m=glow))
    P.append(prim("cube", loc=(-3 if variant else 3,0.5,3.35), scale=(1.8,3.2,0.12), m=green))
    for k in range(8): P.append(prim("ico_sphere", subdivisions=1, loc=((-3 if variant else 3)+(k%4-1.5)*0.8, 0.5+(k//4-0.5)*2.4, 3.7), scale=(0.45,0.45,0.4), m=green))
    P.append(prim("cube", loc=(0,-3.99,2.6), scale=(4.0,0.03,0.02), m=warm))
    o = join(P, name); link(o, Hc); o.location = (x, -100, 0); return o
villa("f_house_a", 0, 0); villa("f_house_b", 14, 1)
for o in Hc.objects: bake_ao(o, rays=10, strength=0.7)
print("HOUSES", [(o.name, len(o.data.polygons), tuple(round(v,1) for v in o.dimensions)) for o in Hc.objects])
save()
