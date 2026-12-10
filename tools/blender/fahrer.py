"""Ab Stage 0.52.0 baut fahrer_cel.py die vier Comic-Fahrer (Oberkörper, Kopf); hier bleiben im Modus cel nur Becken, Beine und Lenkrad. Ältere Fassung: Fahrer im Stil der ersten Videovorlage: gelber Schutzanzug, geschlossener Helm mit Visier und Filter, Schläuche, Gürtel mit Taschen,
Strahlenzeichen auf der Brust, Handschuhe, Stiefel, dazu Lenkrad, Lenksäule und Schalthebel. Sitzt im Wattbuggy-Koordinatensystem (Z hoch, Front +Y)."""
import math
from common import *

def baue(P, K, farbe_helm_streifen, Pt=None, Pk=None, cel=None):
    """Pt: Funktion für Teile am Oberkörper (Knoten 'torso'), Pk: für Teile am Kopf (Knoten 'kopf'). Ohne sie hängt alles an P."""
    Pt = Pt or P; Pk = Pk or P
    if cel:   # Comic-Fahrer (fahrer_cel.py) ersetzt Oberkörper und Kopf; hier bleiben nur Becken, Beine und Lenkrad, in Hosenfarbe
        import bpy; Pt = Pk = lambda o: bpy.data.objects.remove(o, do_unlink=True)
    P0 = P
    anzug = mat('anzug', hexc(0xf2e21a), 0.0, 0.7, tex='anzug')
    anzug_d = mat('anzug_dunkel', hexc(0xc9b812), 0.0, 0.75, tex='anzug')
    strahl = mat('abzeichen', (1, 1, 1), 0.0, 0.6, tex='strahlung', tint=False)
    visier = mat('visier', (1, 1, 1), 0.3, 0.12, tex='visier', tint=False)
    gummi = mat('gummi', hexc(0x1b1b1d), 0.0, 0.85, tex='gummi')
    leder = mat('leder', hexc(0x6b4126), 0.0, 0.55, tex='leder')
    stahl = mat('stahl', hexc(0x9aa0a8), 0.9, 0.35, tex='stahl')
    dunkel = mat('metall_dunkel', hexc(0x2c2e34), 0.8, 0.45, tex='dunkel')
    if cel: anzug = anzug_d = mat('hose_' + cel['k'], hexc(cel['hose']), 0.0, 0.9, tex='schraffur'); gummi = mat('schuh_' + cel['k'], hexc(0x1c1c20), 0.0, 0.9)
    messing = mat('messing', hexc(0xc79a45), 0.9, 0.3)
    rot = mat('akzent_hebel', hexc(0xd02a1f), 0.1, 0.4)
    led = mat('licht_dosis', hexc(0x66ff66), 0.0, 0.3, emit=hexc(0x66ff66), emit_k=3.0)
    # Becken, Oberkörper (leicht nach hinten gelehnt), Schultern
    P(ball('becken', 0.3, (0, -0.62, 1.22), anzug, scale=(1.05, 0.85, 0.7)))
    Pt(ball('rumpf', 0.34, (0, -0.76, 1.64), anzug, scale=(1.0, 0.8, 1.08)))
    Pt(ball('weste', 0.34, (0, -0.66, 1.66), mat('weste', hexc(0x3a2a1c), 0.0, 0.7, tex='leder'), scale=(1.04, 0.5, 0.95)))
    Pt(cyl('hals', 0.12, 0.2, (0, -0.7, 2.0), anzug_d, verts=14))
    Pt(tube('kragen', [(-0.26, -0.7, 2.0), (0, -0.62, 2.05), (0.26, -0.7, 2.0)], 0.07, anzug_d))
    for s in (-1, 1):
        Pt(ball(f'schulter_{s}', 0.14, (s * 0.35, -0.78, 1.88), anzug_d))
    # Kopf: Helm, Visier, Filter, Schlauch, Schnallen
    Pk(ball('helm', 0.29, (0, -0.68, 2.3), anzug, scale=(1.0, 1.05, 1.05)))
    Pk(ball('visier', 0.2, (0, -0.48, 2.32), visier, scale=(1.2, 0.5, 0.8)))
    Pk(torus('visierrand', 0.22, 0.02, (0, -0.47, 2.32), dunkel, rot=(math.pi / 2, 0, 0)))
    Pk(cyl('filter', 0.075, 0.12, (0, -0.36, 2.16), stahl, axis='Y', verts=16, bevel=0.01))
    Pk(cyl('filterring', 0.085, 0.03, (0, -0.31, 2.16), dunkel, axis='Y', verts=16))
    Pk(tube('schlauch_l', [(-0.07, -0.4, 2.14), (-0.3, -0.5, 1.85), (-0.4, -0.85, 1.7), (-0.25, -1.0, 1.5)], 0.028, gummi))
    Pk(tube('schlauch_r', [(0.07, -0.4, 2.14), (0.3, -0.5, 1.85), (0.4, -0.85, 1.7), (0.25, -1.0, 1.5)], 0.028, gummi))
    Pk(torus('helmband', 0.285, 0.022, (0, -0.68, 2.42), mat('akzent_helm', farbe_helm_streifen, 0.1, 0.4, tex='lack'), rot=(math.radians(8), 0, 0)))
    Pk(ball('ohr_l', 0.07, (-0.28, -0.7, 2.28), dunkel, scale=(0.5, 1, 1))); Pk(ball('ohr_r', 0.07, (0.28, -0.7, 2.28), dunkel, scale=(0.5, 1, 1)))
    # Brust: Abzeichen, Dosimeter, Gurte, Gürtel mit Taschen
    ab = cyl('abzeichen', 0.12, 0.02, (0.0, -0.46, 1.75), strahl, axis='Y', verts=32); ab.rotation_euler = (math.radians(100), 0, 0); Pt(ab)
    Pt(box('dosimeter', (0.1, 0.05, 0.12), (0.22, -0.5, 1.64), dunkel, bevel=0.012)); Pt(ball('dosisled', 0.015, (0.22, -0.48, 1.68), led))
    for s in (-1, 1):
        Pt(tube(f'gurt_{s}', [(s * 0.22, -0.55, 1.95), (s * 0.15, -0.46, 1.62), (s * 0.12, -0.5, 1.32)], 0.025, leder))
    Pt(tube('guertel', [(-0.3, -0.62, 1.38), (0, -0.4, 1.38), (0.3, -0.62, 1.38)], 0.04, leder))
    Pt(box('schnalle', (0.07, 0.03, 0.07), (0, -0.41, 1.38), messing, bevel=0.01))
    for s in (-1, 1): Pt(box(f'tasche_{s}', (0.11, 0.07, 0.13), (s * 0.27, -0.52, 1.34), leder, bevel=0.02))
    # Arme zum Lenkrad, Handschuhe
    for s in (-1, 1):
        Pt(tube(f'arm_{s}', [(s * 0.36, -0.78, 1.88), (s * 0.44, -0.4, 1.62), (s * 0.22, 0.0, 1.6)], 0.085, anzug))
        Pt(ball(f'hand_{s}', 0.1, (s * 0.2, 0.02, 1.6), gummi, scale=(1, 1, 0.9)))
        Pt(ball(f'manschette_{s}', 0.1, (s * 0.24, -0.05, 1.6), anzug_d, scale=(1.0, 0.7, 1.0)))
    # Beine, Knieschützer, Stiefel
    for s in (-1, 1):
        P(tube(f'oberschenkel_{s}', [(s * 0.17, -0.65, 1.22), (s * 0.18, -0.35, 1.38), (s * 0.18, -0.12, 1.42)], 0.1, anzug))
        P(tube(f'unterschenkel_{s}', [(s * 0.18, -0.12, 1.42), (s * 0.18, 0.12, 1.0), (s * 0.18, 0.18, 0.82)], 0.085, anzug))
        P(ball(f'knie_{s}', 0.11, (s * 0.18, -0.08, 1.46), gummi, scale=(1, 0.9, 0.9)))
        P(box(f'stiefel_{s}', (0.16, 0.34, 0.14), (s * 0.18, 0.28, 0.72), gummi, bevel=0.045))
        P(box(f'stiefelsohle_{s}', (0.17, 0.36, 0.04), (s * 0.18, 0.28, 0.66), dunkel, bevel=0.012))
    # Lenkrad, Lenksäule, Schalthebel
    lr = torus('lenkrad', 0.24, 0.035, (0, 0.02, 1.6), leder, rot=(math.radians(62), 0, 0)); P(lr)
    nabe = cyl('lenknabe', 0.05, 0.08, (0, 0.02, 1.6), dunkel, axis='Y', verts=14); nabe.rotation_euler = (math.radians(62), 0, 0); P(nabe)
    P(tube('lenksaeule', [(0, 0.02, 1.58), (0, 0.22, 1.35), (0, 0.42, 1.15)], 0.035, stahl))
    P(tube('hebel', [(0.5, -0.25, 1.07), (0.5, -0.2, 1.4)], 0.025, stahl)); P(ball('hebelknauf', 0.05, (0.5, -0.2, 1.43), rot))
