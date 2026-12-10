"""Wattbuggy (Stage 0.48.0): rostiger Wüstenbuggy nach Flos Videovorlage (09.12.2026): offener Rohrkäfig, Blechhaube mit Rundscheinwerfern, dicke Reifen,
freiliegender Motor mit Auspuffrohren, Stachelstoßstange, Kanister, Fahne, Antenne, Fahrer im Schutzanzug.
Aufruf: python3 wattbuggy.py [-- --render ordner]. Erzeugt public/labor/party/models/wattbuggy.glb (Karosserie 'karosse' + ein Rad 'rad')."""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from fahrer import baue as baue_fahrer
import texturen

def build():
    reset(); texturen.make(TEXDIR)
    lack = mat('akzent_lack', hexc(0x9a3322), 0.15, 0.75, tex='lack')          # Spielerfarbe: Lack auf Käfig und Haube, stark abgenutzt
    rost = mat('blech_rost', hexc(0xffffff), 0.5, 0.65, tex='rost', tint=False)
    stahl = mat('stahl', hexc(0x9aa0a8), 0.9, 0.4, tex='stahl')
    dunkel = mat('metall_dunkel', hexc(0x2c2e34), 0.8, 0.5, tex='dunkel')
    messing = mat('messing', hexc(0xc79a45), 0.9, 0.35)
    leder = mat('leder', hexc(0x6b4126), 0.0, 0.6, tex='leder')
    gummi = mat('gummi', hexc(0x1b1b1d), 0.0, 0.9, tex='gummi')
    felge = mat('felge', hexc(0x4a4540), 0.7, 0.55, tex='dunkel')
    kanister = mat('kanister', hexc(0x5d6a3a), 0.3, 0.6, tex='lack')
    stoff = mat('stoff_fahne', hexc(0xa8261c), 0.0, 0.9, tex='leder')
    licht = mat('licht_front', hexc(0xfff2c0), 0.0, 0.3, emit=hexc(0xfff2c0), emit_k=4.0)
    rotlicht = mat('licht_rot', hexc(0xff2a1a), 0.0, 0.3, emit=hexc(0xff2a1a), emit_k=2.0)
    feder = mat('akzent_feder', hexc(0xc42a1c), 0.4, 0.4)
    K = empty('karosse'); parts = []
    P = lambda o: (setattr(o, 'parent', K), parts.append(o), o)[2]
    T = lambda n, pts, r=0.042, m=None: P(tube(n, pts, r, m or lack, res=6))
    # --- Bodenblech und Wanne ---
    P(box('boden', (1.12, 2.7, 0.06), (0, -0.1, 0.6), rost, bevel=0.02))
    P(box('heckblech', (1.12, 0.06, 0.5), (0, -1.5, 0.88), rost, bevel=0.02))
    for s in (-1, 1):
        P(box(f'seitenblech_{s}', (0.05, 1.3, 0.34), (s * 0.56, -0.9, 0.82), rost, bevel=0.02))
    # --- Rohrkäfig ---
    for s in (-1, 1):
        T(f'unten_{s}', [(s * 0.6, 1.55, 0.78), (s * 0.62, 0.4, 0.8), (s * 0.62, -1.0, 0.82), (s * 0.58, -1.6, 0.86)])
        T(f'mitte_{s}', [(s * 0.6, 1.0, 1.0), (s * 0.64, 0.2, 1.25), (s * 0.64, -1.0, 1.3)], 0.04)
        T(f'dach_{s}', [(s * 0.58, 0.4, 1.9), (s * 0.62, -0.3, 1.95), (s * 0.6, -1.05, 1.95)])
        T(f'saeule_v_{s}', [(s * 0.62, 0.42, 0.82), (s * 0.6, 0.4, 1.4), (s * 0.58, 0.4, 1.9)])
        T(f'saeule_h_{s}', [(s * 0.6, -1.05, 0.84), (s * 0.6, -1.05, 1.5), (s * 0.6, -1.05, 1.95)])
        T(f'diagonale_{s}', [(s * 0.6, 0.4, 0.85), (s * 0.63, -0.3, 1.45), (s * 0.6, -1.05, 1.95)], 0.04)
        T(f'strebe_vorn_{s}', [(s * 0.6, 1.55, 0.78), (s * 0.6, 0.9, 1.15), (s * 0.58, 0.4, 1.9)], 0.045)
        T(f'strebe_hinten_{s}', [(s * 0.58, -1.05, 1.95), (s * 0.5, -1.4, 1.5), (s * 0.55, -1.6, 0.86)], 0.045)
    T('dach_vorn', [(-0.58, 0.4, 1.9), (0, 0.42, 1.95), (0.58, 0.4, 1.9)]); T('dach_hinten', [(-0.6, -1.05, 1.95), (0, -1.08, 2.0), (0.6, -1.05, 1.95)])
    T('quer_unten_v', [(-0.62, 1.4, 0.8), (0, 1.42, 0.82), (0.62, 1.4, 0.8)], 0.05); T('quer_unten_h', [(-0.58, -1.6, 0.86), (0.58, -1.6, 0.86)], 0.05)
    T('kreuz_1', [(-0.6, -0.3, 1.45), (0.6, -0.3, 1.9)], 0.035, stahl); T('kreuz_2', [(0.6, -0.3, 1.45), (-0.6, -0.3, 1.9)], 0.035, stahl)
    # Scheinwerferbügel auf dem Dach vorn: vier Lampen
    T('lampenbuegel', [(-0.6, 0.6, 2.0), (0, 0.6, 2.0), (0.6, 0.6, 2.0)], 0.035, stahl)
    for s in (-1, 1): T(f'lampenfuss_{s}', [(s * 0.58, 0.4, 1.9), (s * 0.6, 0.6, 2.0)], 0.035, stahl)
    for i in range(4):
        x = -0.42 + i * 0.28
        P(cyl(f'lampe_{i}', 0.075, 0.1, (x, 0.68, 2.0), dunkel, axis='Y', verts=18, bevel=0.01)); P(ball(f'lampenglas_{i}', 0.065, (x, 0.75, 2.0), licht, scale=(1, 0.5, 1)))
    # --- Nase: Haube aus Rostblech, Rundscheinwerfer, Stachelstoßstange ---
    P(box('haube', (1.0, 1.15, 0.05), (0, 1.0, 1.05), lack, bevel=0.03, rot=(math.radians(-9), 0, 0)))
    P(box('nasenblech', (1.0, 0.05, 0.4), (0, 1.62, 0.82), rost, bevel=0.02, rot=(math.radians(-14), 0, 0)))
    for s in (-1, 1):
        P(cyl(f'scheinwerfer_{s}', 0.11, 0.14, (s * 0.34, 1.7, 1.0), dunkel, axis='Y', verts=22, bevel=0.012)); P(ball(f'scheinwerferglas_{s}', 0.095, (s * 0.34, 1.79, 1.0), licht, scale=(1, 0.5, 1)))
        P(box(f'kotfluegel_vorn_{s}', (0.34, 0.9, 0.04), (s * 0.95, 1.25, 1.12), mat('blech_dunkel', hexc(0x35302c), 0.6, 0.6, tex='stahl'), bevel=0.015, rot=(math.radians(10), 0, 0)))
    T('stossstange', [(-0.8, 1.9, 0.62), (-0.4, 2.02, 0.6), (0.4, 2.02, 0.6), (0.8, 1.9, 0.62)], 0.06, dunkel)
    for sx_ in (-0.45, 0.45): P(tube(f'halter_{sx_}', [(sx_, 1.6, 0.74), (sx_, 2.0, 0.62)], 0.05, stahl))
    for i in range(9):
        x = -0.72 + i * 0.18; z = 0.62 + (0.06 if i % 2 else 0.0)
        P(cyl(f'stachel{i}', 0.045, 0.34, (x, 2.2, z), stahl, axis='Y', verts=10, r2=0.005))
    # --- Beschriftung: Plaketten außen auf den Seitenblechen (eigene UV, Schablonenschrift) ---
    schrift = mat('schrift_blech', hexc(0xffffff), 0.3, 0.7, tex='schrift', tint=False)
    for s in (-1, 1):
        pl = box(f'plakette_{s}', (0.006, 0.78, 0.29), (s * 0.589, -0.9, 0.82), schrift, bevel=0.0)
        me = pl.data; uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                uvl.data[li].uv = ((co.y / 0.78 + 0.5) if s > 0 else (0.5 - co.y / 0.78), co.z / 0.29 + 0.5)
        P(pl)
    # --- Heck: Motor mit Auspuffrohren ---
    P(box('motorblock', (0.7, 0.55, 0.42), (0, -1.45, 1.0), dunkel, bevel=0.04))
    for s in (-0.18, 0.18):
        P(cyl(f'zylinder_{s}', 0.12, 0.4, (s, -1.45, 1.4), stahl, verts=18, bevel=0.01))
        for k in range(4): P(cyl(f'rippe_{s}_{k}', 0.16, 0.022, (s, -1.45, 1.24 + k * 0.09), stahl, verts=18))
        P(cyl(f'kopf_{s}', 0.14, 0.09, (s, -1.45, 1.63), messing, verts=18, bevel=0.02))
    P(cyl('luftfilter', 0.16, 0.12, (0, -1.2, 1.55), dunkel, verts=20, bevel=0.015))
    for s in (-1, 1):
        for k in range(3):
            y0 = -1.2 - k * 0.14
            P(tube(f'auspuff_{s}_{k}', [(s * 0.36, y0, 1.1), (s * 0.5, y0 - 0.1, 1.3), (s * 0.55, y0 - 0.25, 1.75)], 0.045, stahl))
        P(box(f'ruecklicht_{s}', (0.14, 0.05, 0.07), (s * 0.3, -1.76, 0.95), rotlicht, bevel=0.012))
    # Kanister, Ersatzrad, Seil
    for s in (-1, 1):
        P(box(f'kanister_{s}', (0.26, 0.14, 0.36), (s * 0.44, -1.62, 1.18), kanister, bevel=0.03)); P(torus(f'kanistergriff_{s}', 0.07, 0.014, (s * 0.44, -1.62, 1.4), stahl, rot=(math.pi / 2, 0, 0)))
        P(tube(f'kanisterband_{s}', [(s * 0.3, -1.62, 1.0), (s * 0.5, -1.62, 1.4)], 0.014, stahl))
    # --- Federbeine, Achsarme, Kotflügel (klein) ---
    blech = bpy.data.materials['blech_dunkel']
    for sx in (-1, 1):
        for sy, y in ((1, 1.25), (-1, -1.25)):
            ring = cyl(f'kf_{sx}_{sy}', 0.52 + 0.14, 0.34, (sx * 1.0, y, 0.52), blech, axis='X', verts=36)
            cut(ring, cyl('kfi', 0.52 + 0.08, 0.5, (sx * 1.0, y, 0.52), None, axis='X', verts=36))
            cut(ring, box('kfk', (0.8, 2.0, 1.0), (sx * 1.0, y, 0.0), None, bevel=0)); P(ring)
            P(tube(f'kf_stuetze_a_{sx}_{sy}', [(sx * 0.62, y + 0.3, 1.0), (sx * 0.9, y + 0.3, 1.12)], 0.04, dunkel))
            P(tube(f'kf_stuetze_b_{sx}_{sy}', [(sx * 0.62, y - 0.3, 1.0), (sx * 0.9, y - 0.3, 1.12)], 0.04, dunkel))

    # --- Fahne, Antenne, Seilspule ---
    T('fahnenmast', [(0.56, -1.05, 1.95), (0.58, -1.08, 2.7), (0.6, -1.1, 3.3)], 0.016, stahl)
    P(box('fahne', (0.5, 0.012, 0.32), (0.86, -1.1, 3.15), stoff, bevel=0.004, rot=(0, 0, math.radians(8))))
    T('antenne', [(-0.56, -1.05, 1.95), (-0.62, -1.1, 2.8), (-0.45, -1.2, 3.5)], 0.008, stahl)
    P(torus('seil', 0.11, 0.025, (-0.5, -1.0, 1.0), mat('seil', hexc(0xa89060), 0.0, 0.9, tex='leder'), rot=(0, math.pi / 2, 0)))
    P(box('sitzschale', (0.6, 0.55, 0.12), (0, -0.55, 1.07), leder, bevel=0.05, seg=4))
    P(box('lehne', (0.6, 0.12, 0.7), (0, -0.9, 1.45), leder, bevel=0.05, seg=4, rot=(math.radians(-8), 0, 0)))
    # --- Feinarbeit: Knotenbleche, Nieten, Haubenbolzen, Hörner, Schädel, Käfigdrähte, Ketten, Werkzeug, Motorteile ---
    knochen = mat('knochen', hexc(0xd9cfb4), 0.0, 0.7, tex='weiss')
    def niete(n, p, r=0.015): return P(cyl(n, r, r * 1.2, p, stahl, verts=6))
    for i in range(11):                                   # Nietenreihe an der Haubenkante und am Nasenblech
        x = -0.46 + i * 0.092
        niete(f'n_haube_v{i}', (x, 1.56, 1.0 - 0.0)); niete(f'n_haube_h{i}', (x, 0.46, 1.06 + 0.0))
        niete(f'n_nase{i}', (x, 1.65, 0.68))
    for i in range(14):
        y = 1.4 - i * 0.2; niete(f'n_bodenl{i}', (-0.5, y, 0.64)); niete(f'n_bodenr{i}', (0.5, y, 0.64))
    for i in range(7): niete(f'n_heck{i}', (-0.45 + i * 0.15, -1.54, 0.7))
    for s in (-1, 1):                                     # Knotenbleche an den Käfigecken
        for (y, z) in ((0.4, 1.9), (-1.05, 1.95), (0.42, 0.82), (-1.05, 0.84)):
            P(box(f'knoten_{s}_{y}_{z}', (0.012, 0.14, 0.14), (s * 0.62, y, z), rost, bevel=0.01, rot=(math.radians(45), 0, 0)))
        for k in range(3): P(torus(f'naht_{s}_{k}', 0.047, 0.01, (s * 0.62, 0.4, 0.82 + k * 0.5), dunkel, rot=(0, math.pi / 2, 0), major=14, minor=5))
        # Drahtkäfig vor den Scheinwerfern
        for k in range(3): T(f'gitter_{s}_{k}', [(s * 0.34 - 0.1 + k * 0.1, 1.85, 1.09), (s * 0.34 - 0.1 + k * 0.1, 1.85, 0.91)], 0.007, stahl)
        P(torus(f'gitterring_{s}', 0.12, 0.009, (s * 0.34, 1.86, 1.0), stahl, rot=(math.pi / 2, 0, 0), major=20, minor=5))
    # Hörner und Schädel an der Nase
    for s in (-1, 1):
        T(f'horn_{s}', [(s * 0.55, 1.75, 1.08), (s * 0.78, 1.9, 1.25), (s * 0.72, 2.0, 1.45)], 0.045, knochen)
        P(cyl(f'hornspitze_{s}', 0.045, 0.16, (s * 0.72, 2.0, 1.53), knochen, verts=10, r2=0.004))
    P(ball('schaedel', 0.12, (0, 1.42, 1.17), knochen, scale=(1, 1.1, 0.9))); P(box('kiefer', (0.12, 0.14, 0.07), (0, 1.5, 1.07), knochen, bevel=0.02))
    for s in (-1, 1): P(ball(f'augenhoehle_{s}', 0.03, (s * 0.05, 1.5, 1.19), dunkel))
    # Ketten hängen von der Stoßstange
    for s in (-1, 1):
        for k in range(8): P(torus(f'glied_{s}_{k}', 0.022, 0.006, (s * 0.2, 2.03 - k * 0.0, 0.58 - k * 0.04), stahl, rot=(math.radians(90 * (k % 2)), math.radians(20), 0), major=10, minor=4))
    # Schaufel am Käfig, Seilspule, Beil
    P(box('schaufelblatt', (0.16, 0.02, 0.22), (-0.66, -0.55, 1.18), stahl, bevel=0.008, rot=(0, math.radians(8), 0))); T('schaufelstiel', [(-0.66, -0.55, 1.28), (-0.66, -0.3, 1.78)], 0.016, leder)
    # Motorteile: Vergaserrohre, Keilriemen, Lüfter, Kabel, Ölstutzen
    for k in range(4): P(cyl(f'vergaser_{k}', 0.035, 0.18, (-0.12 + (k % 2) * 0.24, -1.28 - (k // 2) * 0.0, 1.6), messing, verts=12, r2=0.06))
    P(torus('riemen', 0.15, 0.012, (0, -1.15, 1.05), gummi, rot=(math.pi / 2, 0, 0)))
    lufter = cyl('luefter_nabe', 0.04, 0.05, (0, -1.15, 1.05), stahl, axis='Y', verts=10); P(lufter)
    for k in range(5): P(box(f'luefterblatt_{k}', (0.03, 0.01, 0.12), (math.cos(k * 1.2566) * 0.09, -1.15, 1.05 + math.sin(k * 1.2566) * 0.09), stahl, bevel=0.004, rot=(0, k * 1.2566, 0)))
    T('kabel_1', [(-0.18, -1.45, 1.66), (-0.3, -1.3, 1.2), (-0.35, -1.0, 1.0)], 0.01, gummi); T('kabel_2', [(0.18, -1.45, 1.66), (0.3, -1.3, 1.2), (0.35, -1.0, 1.0)], 0.01, gummi)
    # Schweißnähte an den unteren Rohren und Hakenöse vorn
    P(torus('abschlepphaken', 0.06, 0.012, (0, 2.04, 0.5), stahl, rot=(math.pi / 2, 0, 0), major=16, minor=5))
    bpy.context.view_layer.update()
    import fahrer_cel
    def an(knoten):
        def f(o):
            P(o); bpy.context.view_layer.update(); o.parent = knoten; o.matrix_parent_inverse = knoten.matrix_world.inverted(); return o
        return f
    keys = os.environ.get('FAHRER', 'abcd'); torsos = []
    for i, fk in enumerate(keys):   # vier Comic-Fahrer, je ein Knoten torso_<k> mit Kind kopf_<k>; das Spiel zeigt pro Rennfahrer genau einen
        torso = empty('torso_' + fk); torso.location = (0, -0.7, 1.35); kopf = empty('kopf_' + fk); kopf.location = (0, -0.68, 2.05)
        bpy.context.view_layer.update(); kopf.parent = torso; kopf.matrix_parent_inverse = torso.matrix_world.inverted()
        if i == 0: baue_fahrer(P, K, hexc(0xb8321f), an(torso), an(kopf), cel=dict(k='x', hose=0x1d1d21))
        fahrer_cel.baue_figur(fk, an(torso), an(kopf)); kopf.location.y += 0.14; kopf.location.z -= 0.06; torsos.append(torso)   # Kopf hängt nach vorn, lässig wie in der Vorlage
    # --- Rad: dicker Reifen, dunkle Felge, Radmuttern ---
    R, W = 0.52, 0.5
    rad = empty('rad'); wparts = []
    def RP(o): o.parent = rad; wparts.append(o); return o
    RP(cyl('reifen', R - 0.04, W, (0, 0, 0), gummi, axis='X', verts=48, bevel=0.12, seg=5))
    for i in range(0):
        a = i / 28 * math.tau; off = (0.15 if i % 2 else -0.15) * W
        RP(box(f'profil{i}', (W * 0.45, 0.07, 0.06), (off, math.cos(a) * (R - 0.01), math.sin(a) * (R - 0.01)), gummi, bevel=0.012, rot=(a, 0, 0)))
    schuessel = cyl('felgenschuessel', R * 0.6, W * 1.02, (0, 0, 0), felge, axis='X', verts=40, bevel=0.025)
    for i in range(8):
        a_ = i / 8 * math.tau
        cut(schuessel, cyl('loch', R * 0.1, W * 1.4, (0, math.cos(a_) * R * 0.38, math.sin(a_) * R * 0.38), None, axis='X', verts=14))
    RP(schuessel)
    for sg in (-1, 1): RP(torus(f'felgenlippe_{sg}', R * 0.6, 0.022, (sg * W * 0.5, 0, 0), stahl, rot=(0, math.pi / 2, 0), major=40, minor=8))
    RP(cyl('bremsscheibe', R * 0.46, 0.035, (0, 0, 0), stahl, axis='X', verts=36))
    RP(cyl('felgenmitte', R * 0.26, W * 1.14, (0, 0, 0), stahl, axis='X', verts=24, bevel=0.02))
    for sg in (-1, 1):
        RP(torus(f'wange_{sg}', R - 0.1, 0.016, (sg * W * 0.46, 0, 0), gummi, rot=(0, math.pi / 2, 0), major=48, minor=6))
        RP(torus(f'wange2_{sg}', R - 0.18, 0.012, (sg * W * 0.47, 0, 0), gummi, rot=(0, math.pi / 2, 0), major=48, minor=6))
    for i in range(8):
        a_ = i / 8 * math.tau
        for sg in (-1, 1): RP(cyl(f'mutter{i}_{sg}', 0.03, 0.045, (sg * W * 0.56, math.cos(a_) * R * 0.2, math.sin(a_) * R * 0.2), stahl, axis='X', verts=6))
    for i in range(40):
        a_ = i / 40 * math.tau; off = (0.2 if i % 2 else -0.2) * W
        RP(box(f'profil{i}', (W * 0.4, 0.045, 0.035), (off, math.cos(a_) * (R - 0.025), math.sin(a_) * (R - 0.025)), gummi, bevel=0.006, seg=1, rot=(a_, 0, 0)))
    return K, parts, rad, wparts, torsos

if __name__ == '__main__':
    K, parts, rad, wparts, torsos = build()
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'labor', 'party', 'models', 'wattbuggy.glb')
    a = args()
    print('Dreiecke Karosse', stats(parts), 'Rad', stats(wparts))
    if '--render' in a:
        from render import *
        outdir = a[a.index('--render') + 1]; os.makedirs(outdir, exist_ok=True)
        import bpy
        for s in (-1, 1):
            for y in (1.25, -1.25):
                bpy.ops.object.select_all(action='DESELECT')
                for o in wparts: o.select_set(True)
                bpy.context.view_layer.objects.active = wparts[0]
                bpy.ops.object.duplicate()
                for d in bpy.context.selected_objects: d.parent = None; d.location = (d.location.x + s * 1.0, d.location.y + y, d.location.z + 0.52)
        for o in wparts: o.hide_render = True
        setup_world_and_camera(VIEWS['dreiviertel'])
        for name, v in VIEWS.items():
            cam = bpy.context.scene.camera; d, h = v['dist'], v['h']; a_ = math.radians(v['az']); cam.location = (math.sin(a_) * d, -math.cos(a_) * d, h)
            cam.rotation_euler = (Vector((0, 0, 1.2)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.scene.render.filepath = os.path.join(outdir, f'wattbuggy_{name}.png'); bpy.ops.render.render(write_still=True)
    else:
        export(out, [K, rad] + torsos); print('geschrieben', out)
