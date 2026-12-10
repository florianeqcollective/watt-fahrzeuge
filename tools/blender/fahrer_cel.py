"""Vier Fahrer im Comic-Stil der Videovorlage (Stage 0.52.0, Flo 09.12.2026: müde Augen, Strubbelhaar, Streetwear, flache Farben, dicke Konturen).
a = Dreadlocks, weißes Trägerhemd, Kette; b = Zöpfe mit lila Spitzen, gelbe Kapuzenjacke; c = blonde Stacheln, braune Jacke, Bart;
d = schwarzes Strubbelhaar, graues Hemd, Kreuzkette. Sitzen im Koordinatensystem des Wattbuggys (Z hoch, Front +Y); ox verschiebt für die Vorschau."""
import math, random
from common import *
from mathutils import Vector

FIG = {
    'a': dict(haut=0x6b3f2a, haar=0x14100e, spitze=None, top=0xe9e5da, jacke=None, kragen=None, innen=None, hose=0x1d1d21),
    'b': dict(haut=0xdca47e, haar=0x1a1520, spitze=0x7a45b8, top=0xf1ede4, jacke=0xf4c81c, kragen=None, innen=0xf1ede4, hose=0x4a6aa8),
    'c': dict(haut=0xecd0a8, haar=0xe9c95e, spitze=None, top=0xe8e4d8, jacke=0x6a4630, kragen=0x2a2420, innen=0xe8e4d8, hose=0x2a2a30),
    'd': dict(haut=0xd6aa82, haar=0x1c1816, spitze=None, top=0x6c7078, jacke=None, kragen=None, innen=None, hose=0x1a1a1e),
}

def spike(Pk, name, base, d, ln, r, m, verts=7):
    d = Vector(d).normalized(); o = cyl(name, r, ln, tuple(Vector(base) + d * ln / 2), m, verts=verts, r2=0.0, bevel=0.0, seg=1)
    o.rotation_euler = Vector((0, 0, 1)).rotation_difference(d).to_euler(); return Pk(o)

def baue_figur(key, Pt, Pk, ox=0.0, haupt=None):
    """Oberkörper-Teile an Pt, Kopf-Teile an Pk. Beine und Lenkrad bleiben dem Fahrzeug (Pb)."""
    f = FIG[key]; rnd = random.Random(sum(map(ord, key)) * 17)
    X = lambda x: x + ox
    haut = mat(f'haut_{key}', hexc(f['haut']), 0, 0.9)
    kopfm = mat(f'gesicht_{key}', (1, 1, 1), 0, 0.9, tex=f'gesicht_{key}', tint=False)
    haar = mat(f'haar_{key}', hexc(f['haar']), 0, 0.85)
    sch = 'schraffur'
    top = mat(f'top_{key}', hexc(f['top']), 0, 0.9, tex=sch)
    messing = mat('gold_c', hexc(0xd4aa3a), 0.6, 0.35); silber = mat('silber_c', hexc(0xc8ccd2), 0.8, 0.3)
    # Hals, Rumpf
    Pt(cyl(f'hals_{key}', 0.07, 0.3, (X(0), -0.68, 2.0), haut, verts=14))
    breit = 1.3 if key in 'ac' else 1.18
    rump = mat(f'rumpf_{key}', hexc(f['top']), 0, 0.9, tex=sch)
    Pt(ball(f'rumpf_{key}', 0.34, (X(0), -0.76, 1.62), rump, scale=(breit * 0.95, 0.72, 1.12)))
    for s in (-1, 1): Pt(ball(f'schulter_{key}{s}', 0.17, (X(s * 0.36), -0.78, 1.9), mat(f'aermel_{key}', hexc(f['jacke'] or f['top']), 0, 0.9, tex=sch) if f['jacke'] else (haut if key == 'a' else top)))
    # Kleidung
    if f['jacke']:
        jm = mat(f'jacke_{key}', hexc(f['jacke']), 0, 0.9, tex=sch)
        Pt(ball(f'jacke_{key}', 0.37, (X(0), -0.78, 1.55), jm, scale=(1.38, 0.88, 1.3)))
        Pt(box(f'jackenschlitz_{key}', (0.025, 0.02, 0.5), (X(0), -0.455, 1.55), mat('naht', hexc(0x161210), 0, 0.9), bevel=0.004, seg=1))
        if key == 'b':   # Kapuze, Kordeln, Sternflecken
            Pt(ball('kapuze_b', 0.2, (X(0), -0.9, 1.98), jm, scale=(1.5, 0.9, 0.8)))
            for s in (-1, 1): Pt(tube(f'kordel_b{s}', [(X(s * 0.09), -0.45, 1.95), (X(s * 0.1), -0.43, 1.7)], 0.012, mat('weiss_c', hexc(0xf4f0e6), 0, 0.9)))
            Pt(ball('stern_b', 0.045, (X(0.25), -0.52, 1.62), mat('lila_c', hexc(0x8a60c8), 0, 0.8), scale=(1, 0.3, 1)))
            Pt(box('flicken_b', (0.14, 0.02, 0.07), (X(-0.2), -0.5, 1.4), mat('rot_c', hexc(0xd8302a), 0, 0.8), bevel=0.01))
        else:            # c: Kragen dunkel, Brusttasche, Hemd mit Stern
            for s in (-1, 1): Pt(box(f'kragen_c{s}', (0.16, 0.06, 0.24), (X(s * 0.15), -0.5, 1.95), mat('kragen_c', hexc(f['kragen']), 0, 0.9), bevel=0.02, rot=(0, math.radians(s * 15), 0)))
            Pt(box('fleck_c', (0.07, 0.02, 0.07), (X(0.24), -0.52, 1.62), mat('orange_c', hexc(0xe0902a), 0, 0.8), bevel=0.008))
            Pt(box('hemd_c', (0.2, 0.02, 0.45), (X(0), -0.46, 1.58), top, bevel=0.01))
    if key == 'a':   # Kette, Armbänder
        Pt(tube('kette_a', [(X(-0.14), -0.5, 1.98), (X(0), -0.43, 1.82), (X(0.14), -0.5, 1.98)], 0.018, silber))
    if key == 'd':   # Kreuzkette
        Pt(tube('kette_d', [(X(-0.1), -0.52, 1.98), (X(0), -0.4, 1.58), (X(0.1), -0.52, 1.98)], 0.01, messing))
        Pt(box('kreuz1_d', (0.03, 0.015, 0.12), (X(0), -0.43, 1.55), messing, bevel=0.004, seg=1)); Pt(box('kreuz2_d', (0.09, 0.015, 0.03), (X(0), -0.43, 1.58), messing, bevel=0.004, seg=1))

    # Details nach Figur
    nm = mat('naht', hexc(0x161210), 0, 0.9)
    if key == 'b':
        for sg in (-1, 1): Pt(box(f'tasche_b{sg}', (0.17, 0.02, 0.11), (X(sg * 0.2), -0.47, 1.32), mat('jacke_b', hexc(f['jacke']), 0, 0.9, tex=sch), bevel=0.01, rot=(0, 0, math.radians(sg * 10))))
        Pt(box('reisser_b', (0.012, 0.02, 0.4), (X(0), -0.45, 1.62), mat('silber_c', hexc(0xc8ccd2), 0.8, 0.3), bevel=0.003, seg=1))
    if key == 'c':
        for sg in (-1, 1): Pt(box(f'klappe_c{sg}', (0.13, 0.02, 0.07), (X(sg * 0.2), -0.47, 1.5), nm, bevel=0.01)); Pt(box(f'naht_c{sg}', (0.015, 0.02, 0.5), (X(sg * 0.33), -0.5, 1.5), nm, bevel=0.003, seg=1))
    if key == 'd':
        Pt(box('ausschnitt_d', (0.2, 0.02, 0.07), (X(0), -0.45, 1.9), mat('haut_d2', hexc(f['haut']), 0, 0.9), bevel=0.02))
        Pt(box('aufdruck_d', (0.2, 0.02, 0.1), (X(0), -0.46, 1.62), mat('print_d', hexc(0xc9c2b0), 0, 0.9), bevel=0.01))
    if key == 'a':
        Pt(box('saum_a', (0.5, 0.02, 0.03), (X(0), -0.46, 1.3), nm, bevel=0.005, seg=1))
        for sg in (-1, 1): Pt(torus(f'band_a{sg}', 0.095, 0.02, (X(sg * 0.43), -0.5, 1.7), mat('band_a', hexc(0xd4aa3a), 0.4, 0.5), rot=(math.pi / 2 - 0.3, 0, 0)))
    # Arme zum Lenkrad, Hände
    for s in (-1, 1):
        am = mat(f'aermel_{key}', hexc(f['jacke'] or f['top']), 0, 0.9, tex=sch) if key != 'a' else haut
        Pt(tube(f'arm_{key}{s}', [(X(s * 0.38), -0.78, 1.88), (X(s * 0.46), -0.4, 1.62), (X(s * 0.22), 0.0, 1.6)], 0.1 if key != 'd' else 0.11, am))
        hx = X(s * 0.2)
        Pt(ball(f'hand_{key}{s}', 0.085, (hx, 0.03, 1.6), haut, scale=(1.1, 1, 0.9)))
        for i in range(4):   # vier Finger greifen um den Lenkradkranz, Daumen obenauf
            fx = hx + (i - 1.5) * 0.045
            Pt(tube(f'finger_{key}{s}{i}', [(fx, 0.06, 1.64), (fx, 0.13, 1.63), (fx, 0.16, 1.57)], 0.021, haut, res=5))
        Pt(tube(f'daumen_{key}{s}', [(hx - s * 0.05, 0.0, 1.64), (hx - s * 0.04, 0.09, 1.69), (hx - s * 0.02, 0.14, 1.66)], 0.024, haut, res=5))
        if key != 'a':   # Ärmelbündchen
            Pt(torus(f'bund_{key}{s}', 0.1, 0.028, (hx - s * 0.02, -0.03, 1.6), mat(f'bund_{key}', hexc(f['top'] if key != 'd' else 0x3a3d44), 0, 0.9), rot=(math.pi / 2, 0, 0)))
    # Kopf: länglicher Schädel mit Gesicht, Ohren, Haare
    h = 0.4; hc = (X(0), -0.62, 2.42)
    schaedel = ball(f'schaedel_{key}', h, hc, kopfm, scale=(0.86, 0.9, 1.1)); Pk(schaedel)
    # Gesichts-UV: planare Projektion von vorn (u = x, v = z)
    me = schaedel.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (0.5 + co.x / (2 * h * 0.86 * 0.98), 0.5 + co.z / (2 * h * 1.1 * 0.98))
    Pk(ball(f'kinn_{key}', 0.15, (X(0), -0.36, 2.02), kopfm if False else haut, scale=(0.8, 0.8, 0.9)))   # spitzes Kinn
    nase = cyl(f'nase_{key}', 0.03, 0.07, (X(0), -0.26, 2.3), haut, verts=6, r2=0.01, bevel=0.0, seg=1); nase.rotation_euler = (math.radians(-95), 0, 0); Pk(nase)
    for s in (-1, 1): Pk(ball(f'ohr_{key}{s}', 0.055, (X(s * 0.35), -0.62, 2.38), haut, scale=(0.5, 1, 1.2)))
    hm = haar
    if key == 'a':   # Dreadlocks
        Pk(ball('haarkappe_a', 0.46, (X(0), -0.76, 2.7), hm, scale=(0.95, 1.0, 0.78)))
        for i in range(30):
            a = i / 22 * math.tau; r0 = 0.26; base = (X(math.sin(a) * r0 * 0.95), -0.66 + math.cos(a) * r0 * 0.4 - 0.05, 2.78)
            d = (math.sin(a) * 0.9, math.cos(a) * 0.3 - 0.25, -0.5 if abs(math.sin(a)) > 0.3 else 0.5)
            spike(Pk, f'dread_{i}', base, d, 0.7 + rnd.random() * 0.3, 0.045, hm, verts=6)
        for s in (-1, 1): Pk(torus(f'ring_a{s}', 0.035, 0.008, (X(s * 0.35), -0.62, 2.36), silber, rot=(0, math.pi / 2, 0)))
    elif key == 'b':  # Zöpfe, lila Spitzen, Haarspange, Ringe
        Pk(ball('haarkappe_b', 0.46, (X(0), -0.76, 2.7), hm, scale=(0.95, 1.0, 0.78)))
        Pk(box('pony_b', (0.34, 0.1, 0.1), (X(0), -1.0, 2.66), hm, bevel=0.03))
        for s in (-1, 1):
            Pk(ball(f'dutt_b{s}', 0.1, (X(s * 0.27), -0.7, 2.92), hm)); spike(Pk, f'spitze_b{s}', (X(s * 0.29), -0.7, 2.96), (s * 0.7, 0, 1), 0.2, 0.05, mat('lila_h', hexc(f['spitze']), 0, 0.85))
            spike(Pk, f'strahne_b{s}', (X(s * 0.2), -0.45, 2.45), (s * 0.15, 0.2, -1), 0.5, 0.032, mat('lila_h', hexc(f['spitze']), 0, 0.85))
            Pk(torus(f'ring_b{s}', 0.04, 0.008, (X(s * 0.35), -0.62, 2.36), silber, rot=(0, math.pi / 2, 0)))
        Pk(box('spange_b', (0.1, 0.02, 0.035), (X(-0.26), -0.3, 2.66), mat('weiss_c', hexc(0xf4f0e6), 0, 0.9), bevel=0.008, rot=(0, math.radians(20), 0)))
        Pk(box('pony2_b', (0.3, 0.05, 0.12), (X(0), -0.28, 2.74), hm, bevel=0.02))
    elif key == 'c':  # blonde Stacheln
        Pk(ball('haarkappe_c', 0.46, (X(0), -0.76, 2.7), hm, scale=(0.95, 1.0, 0.78)))
        for i in range(46):
            a = rnd.random() * math.tau; e = rnd.random()
            base = (X(math.sin(a) * 0.22 * e), -0.72 + math.cos(a) * 0.2 * e, 2.84 + 0.1 * (1 - e)); d = (math.sin(a) * (0.6 + e), math.cos(a) * (0.5 + e) * 0.5, 0.9 - 0.4 * e)
            spike(Pk, f'stachel_{i}', base, d, 0.45 + rnd.random() * 0.4, 0.08, hm, verts=5)
        Pk(torus('ring_c', 0.035, 0.008, (X(0.35), -0.62, 2.36), silber, rot=(0, math.pi / 2, 0)))
    else:             # d: schwarzes Strubbelhaar mit langem Pony, verdeckt ein Auge halb
        Pk(ball('haarkappe_d', 0.46, (X(0), -0.76, 2.7), hm, scale=(0.95, 1.0, 0.78)))
        for i in range(18):
            a = (i / 18 - 0.5) * math.pi * 1.6; base = (X(math.sin(a) * 0.26), -0.6 + math.cos(a) * 0.1, 2.82)
            spike(Pk, f'strubbel_{i}', base, (math.sin(a) * 1.1, 0.3 - abs(a) * 0.1, 0.5 - abs(a) * 0.2), 0.45 + rnd.random() * 0.25, 0.065, hm, verts=5)
        for i in range(6):
            spike(Pk, f'pony_{i}', (X(-0.25 + i * 0.1), -0.3, 2.78), (0.1 - i * 0.03, 0.3, -0.9), 0.42, 0.055, hm, verts=5)
