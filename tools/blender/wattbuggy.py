"""Wattbuggy (Stage 0.45.0): rote Rohrrahmen-Wanne mit weißen Streifen, grobe Stollenreifen mit braunen Felgen, Heckmotor mit Zylindern und
Auspuffrohren, Gastanks, Lederschale, Überrollbügel, Stachelstoßstange. Vorbild: Videovorlage von Flo (07.12.2026).
Aufruf: python3 wattbuggy.py [--render ordner]. Erzeugt public/labor/party/models/wattbuggy.glb (Karosserie 'karosse' + ein Rad 'rad')."""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from fahrer import baue as baue_fahrer
import texturen

def build():
    reset(); texturen.make(TEXDIR)
    lack = mat('akzent_lack', hexc(0xc8261e), 0.15, 0.4, tex='lack')          # Spielerfarbe
    weiss = mat('streifen_weiss', hexc(0xf0ece4), 0.0, 0.55, tex='weiss')
    stahl = mat('stahl', hexc(0x9aa0a8), 0.9, 0.35, tex='stahl')
    dunkel = mat('metall_dunkel', hexc(0x2c2e34), 0.8, 0.45, tex='dunkel')
    messing = mat('messing', hexc(0xc79a45), 0.9, 0.3)
    leder = mat('leder', hexc(0x6b4126), 0.0, 0.55, tex='leder')
    gummi = mat('gummi', hexc(0x1b1b1d), 0.0, 0.85, tex='gummi')
    felge = mat('felge', hexc(0x7a5434), 0.4, 0.5, tex='felge')
    licht = mat('licht_front', hexc(0xfff2c0), 0.0, 0.3, emit=hexc(0xfff2c0), emit_k=3.0)
    rotlicht = mat('licht_rot', hexc(0xff2a1a), 0.0, 0.3, emit=hexc(0xff2a1a), emit_k=2.0)
    K = empty('karosse'); parts = []
    P = lambda o: (setattr(o, 'parent', K), parts.append(o), o)[2]

    # --- Wanne: Rohrrahmen und Schale (Bodenhöhe z = 0.82 ist die Karosserie-Mitte im Spiel) ---
    tub = box('wanne', (1.34, 2.9, 0.5), (0, -0.15, 0.82), lack, bevel=0.14, seg=5)
    hole = box('mulde', (0.98, 1.5, 0.5), (0, -0.55, 1.0), None, bevel=0.1, seg=3)
    cut(tub, hole); P(tub)
    P(box('boden', (1.1, 2.6, 0.08), (0, -0.2, 0.58), dunkel, bevel=0.03))
    # Randrohre mit weißem Streifen
    for s in (-1, 1):
        P(tube(f'rand_{s}', [(s * 0.66, 1.25, 0.9), (s * 0.7, 0.5, 1.07), (s * 0.7, -0.6, 1.08), (s * 0.66, -1.45, 0.96)], 0.07, lack))
        P(box(f'streifen_a_{s}', (0.11, 0.55, 0.035), (s * 0.7, 0.55, 1.14), weiss, bevel=0.012, rot=(math.radians(-6), 0, 0)))
        P(box(f'streifen_b_{s}', (0.11, 0.55, 0.035), (s * 0.7, -0.35, 1.145), weiss, bevel=0.012))
        P(box(f'seite_streifen_{s}', (0.03, 1.9, 0.07), (s * 0.675, -0.1, 0.86), weiss, bevel=0.012))
    # Nase mit Stachelstoßstange
    P(box('nase', (1.0, 0.9, 0.34), (0, 1.55, 0.78), lack, bevel=0.12, seg=4, rot=(math.radians(-8), 0, 0)))
    P(tube('stossstange', [(-0.78, 2.12, 0.62), (-0.4, 2.2, 0.6), (0.4, 2.2, 0.6), (0.78, 2.12, 0.62)], 0.055, stahl))
    for sx_ in (-0.4, 0.4):
        P(tube(f'halter_{sx_}', [(sx_, 1.95, 0.72), (sx_, 2.2, 0.62)], 0.05, stahl))
    for i in range(7):
        x = -0.69 + i * 0.23
        P(cyl(f'stachel{i}', 0.055, 0.34, (x, 2.36, 0.64), stahl, axis='Y', verts=10, r2=0.006))
    for s in (-1, 1):
        P(ball(f'scheinwerfer_{s}', 0.11, (s * 0.36, 2.02, 0.84), licht, scale=(1, 0.8, 1)))
        P(torus(f'ring_{s}', 0.12, 0.02, (s * 0.36, 2.06, 0.84), dunkel, rot=(math.pi / 2, 0, 0)))
    # --- Hinten: Motor ---
    P(box('motorblock', (0.8, 0.62, 0.5), (0, -1.78, 0.98), dunkel, bevel=0.05))
    for s in (-0.2, 0.2):
        P(cyl(f'zylinder_{s}', 0.13, 0.46, (s, -1.74, 1.42), stahl, verts=18, bevel=0.01))
        for k in range(4): P(cyl(f'rippe_{s}_{k}', 0.17, 0.025, (s, -1.74, 1.24 + k * 0.1), stahl, verts=18))
        P(cyl(f'kopf_{s}', 0.15, 0.1, (s, -1.74, 1.68), messing, verts=18, bevel=0.02))
        P(cyl(f'zuendkerze_{s}', 0.025, 0.14, (s, -1.74, 1.78), stahl, verts=8))
    for s in (-1, 1):
        P(tube(f'auspuff_{s}', [(s * 0.34, -1.55, 1.0), (s * 0.42, -1.95, 0.95), (s * 0.45, -2.2, 0.98)], 0.07, stahl))
        P(cyl(f'auspuffende_{s}', 0.09, 0.08, (s * 0.45, -2.24, 0.98), dunkel, axis='Y', verts=14))
        P(box(f'ruecklicht_{s}', (0.16, 0.06, 0.08), (s * 0.28, -2.1, 1.08), rotlicht, bevel=0.015))
    # Gastanks seitlich hinter dem Sitz
    for s in (-1, 1):
        P(cyl(f'tank_{s}', 0.17, 0.95, (s * 0.38, -1.05, 1.22), weiss, axis='Y', verts=22, bevel=0.0))
        for y in (-0.75, -1.35): P(torus(f'band_{s}_{y}', 0.175, 0.016, (s * 0.38, y, 1.22), stahl, rot=(math.pi / 2, 0, 0)))
        P(cyl(f'ventil_{s}', 0.04, 0.1, (s * 0.38, -0.55, 1.22), messing, axis='Y', verts=10))
    # --- Sitz, Überrollbügel ---
    P(box('sitzschale', (0.6, 0.55, 0.12), (0, -0.55, 1.07), leder, bevel=0.05, seg=4))
    P(box('lehne', (0.6, 0.12, 0.7), (0, -0.9, 1.45), leder, bevel=0.05, seg=4, rot=(math.radians(-8), 0, 0)))
    P(tube('buegel', [(-0.62, -0.95, 1.0), (-0.6, -1.0, 1.9), (0, -1.03, 2.08), (0.6, -1.0, 1.9), (0.62, -0.95, 1.0)], 0.06, lack))
    P(box('buegelstreifen', (0.5, 0.04, 0.05), (0, -1.03, 2.08), weiss, bevel=0.015))
    P(tube('strebe_l', [(-0.6, -1.0, 1.85), (-0.34, -1.7, 1.15)], 0.04, stahl)); P(tube('strebe_r', [(0.6, -1.0, 1.85), (0.34, -1.7, 1.15)], 0.04, stahl))
    P(box('armaturenbrett', (0.9, 0.3, 0.2), (0, 0.45, 1.12), dunkel, bevel=0.06, rot=(math.radians(-18), 0, 0)))
    # Kotflügel: Halbschale über jedem Rad, Achsarme
    for sx in (-1, 1):
        for sy, y in ((1, 1.25), (-1, -1.25)):
            ring = cyl(f'kf_{sx}_{sy}', 0.52 + 0.17, 0.5, (sx * 1.0, y, 0.52), lack, axis='X', verts=40)
            cut(ring, cyl('kfi', 0.52 + 0.1, 0.6, (sx * 1.0, y, 0.52), None, axis='X', verts=40))
            cut(ring, box('kfk', (0.8, 2.0, 1.0), (sx * 1.0, y, 0.52 - 0.5 - 0.02 + 0.0), None, bevel=0))
            ring.location.z += 0.0; P(ring)
            P(tube(f'kf_stuetze_a_{sx}_{sy}', [(sx * 0.6, y + 0.3, 1.0), (sx * 0.9, y + 0.3, 1.12)], 0.05, dunkel))
            P(tube(f'kf_stuetze_b_{sx}_{sy}', [(sx * 0.6, y - 0.3, 1.0), (sx * 0.9, y - 0.3, 1.12)], 0.05, dunkel))
            P(tube(f'achsarm_{sx}_{sy}', [(sx * 0.6, y * 0.9, 0.8), (sx * 0.95, y, 0.55)], 0.05, dunkel))
    baue_fahrer(P, K, hexc(0xc8261e))
    # --- Rad ---
    R, W = 0.52, 0.46
    rad = empty('rad'); wparts = []
    def RP(o): o.parent = rad; wparts.append(o); return o
    reifen = cyl('reifen', R - 0.06, W, (0, 0, 0), gummi, axis='X', verts=48, bevel=0.1, seg=5); RP(reifen)
    for i in range(24):
        a = i / 24 * math.tau; off = (0.2 if i % 2 else -0.2) * W
        RP(box(f'stollen{i}', (W * 0.55, 0.15, 0.11), (off, math.cos(a) * (R - 0.03), math.sin(a) * (R - 0.03)), gummi, bevel=0.03, rot=(a, 0, 0)))
    RP(cyl('felgenschuessel', R * 0.62, W * 1.02, (0, 0, 0), felge, axis='X', verts=32, bevel=0.03))
    RP(cyl('felgenmitte', R * 0.3, W * 1.15, (0, 0, 0), stahl, axis='X', verts=24, bevel=0.02))
    for i in range(6):
        a = i / 6 * math.tau
        RP(cyl(f'schraube{i}', 0.03, 0.04, (W * 0.56, math.cos(a) * R * 0.42, math.sin(a) * R * 0.42), dunkel, axis='X', verts=8))
        RP(cyl(f'schraube{i}b', 0.03, 0.04, (-W * 0.56, math.cos(a) * R * 0.42, math.sin(a) * R * 0.42), dunkel, axis='X', verts=8))
    return K, parts, rad, wparts

if __name__ == '__main__':
    K, parts, rad, wparts = build()
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'labor', 'party', 'models', 'wattbuggy.glb')
    rad.location = (0, 0, 0)
    a = args()
    print('Dreiecke Karosse', stats(parts), 'Rad', stats(wparts))
    if '--render' in a:
        from render import *
        outdir = a[a.index('--render') + 1]; os.makedirs(outdir, exist_ok=True)
        # Räder zur Ansicht an die vier Naben setzen
        import bpy
        for s in (-1, 1):
            for y in (1.25, -1.25):
                bpy.ops.object.select_all(action='DESELECT')
                for o in wparts: o.select_set(True)
                bpy.context.view_layer.objects.active = wparts[0]
                bpy.ops.object.duplicate(); dup = bpy.context.selected_objects
                for d in dup: d.parent = None; d.location = (d.location.x + s * 1.0, d.location.y + y, d.location.z + 0.52)
        for o in wparts: o.hide_render = True
        setup_world_and_camera(VIEWS['dreiviertel'])
        for name, v in VIEWS.items():
            import importlib; cam = bpy.context.scene.camera
            d, h = v['dist'], v['h']; a_ = math.radians(v['az']); cam.location = (math.sin(a_) * d, -math.cos(a_) * d, h)
            cam.rotation_euler = (Vector((0, 0, 0.9)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.scene.render.filepath = os.path.join(outdir, f'wattbuggy_{name}.png'); bpy.ops.render.render(write_still=True)
    else:
        export(out, [K, rad]); print('geschrieben', out)
