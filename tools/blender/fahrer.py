"""Fahrer im Stil der Videovorlage: gelber Schutzanzug, geschlossener Helm mit Visier und Filter, Schläuche, Gürtel mit Taschen,
Strahlenzeichen auf der Brust, Handschuhe, Stiefel, dazu Lenkrad, Lenksäule und Schalthebel. Sitzt im Wattbuggy-Koordinatensystem (Z hoch, Front +Y)."""
import math
from common import *

def baue(P, K, farbe_helm_streifen):
    anzug = mat('anzug', hexc(0xf2e21a), 0.0, 0.7, tex='anzug')
    anzug_d = mat('anzug_dunkel', hexc(0xc9b812), 0.0, 0.75, tex='anzug')
    strahl = mat('abzeichen', (1, 1, 1), 0.0, 0.6, tex='strahlung', tint=False)
    visier = mat('visier', (1, 1, 1), 0.3, 0.12, tex='visier', tint=False)
    gummi = mat('gummi', hexc(0x1b1b1d), 0.0, 0.85, tex='gummi')
    leder = mat('leder', hexc(0x6b4126), 0.0, 0.55, tex='leder')
    stahl = mat('stahl', hexc(0x9aa0a8), 0.9, 0.35, tex='stahl')
    dunkel = mat('metall_dunkel', hexc(0x2c2e34), 0.8, 0.45, tex='dunkel')
    messing = mat('messing', hexc(0xc79a45), 0.9, 0.3)
    rot = mat('akzent_hebel', hexc(0xd02a1f), 0.1, 0.4)
    led = mat('licht_dosis', hexc(0x66ff66), 0.0, 0.3, emit=hexc(0x66ff66), emit_k=3.0)
    # Becken, Oberkörper (leicht nach hinten gelehnt), Schultern
    P(ball('becken', 0.3, (0, -0.62, 1.22), anzug, scale=(1.05, 0.85, 0.7)))
    P(ball('rumpf', 0.34, (0, -0.76, 1.68), anzug, scale=(1.0, 0.8, 1.22)))
    P(tube('kragen', [(-0.26, -0.7, 2.0), (0, -0.62, 2.05), (0.26, -0.7, 2.0)], 0.07, anzug_d))
    for s in (-1, 1):
        P(ball(f'schulter_{s}', 0.14, (s * 0.35, -0.78, 1.88), anzug_d))
    # Kopf: Helm, Visier, Filter, Schlauch, Schnallen
    P(ball('helm', 0.29, (0, -0.68, 2.2), anzug, scale=(1.0, 1.05, 1.05)))
    P(ball('visier', 0.2, (0, -0.48, 2.22), visier, scale=(1.15, 0.5, 0.78)))
    P(torus('visierrand', 0.22, 0.02, (0, -0.47, 2.22), dunkel, rot=(math.pi / 2, 0, 0)))
    P(cyl('filter', 0.075, 0.12, (0, -0.36, 2.06), stahl, axis='Y', verts=16, bevel=0.01))
    P(cyl('filterring', 0.085, 0.03, (0, -0.31, 2.06), dunkel, axis='Y', verts=16))
    P(tube('schlauch_l', [(-0.07, -0.4, 2.04), (-0.3, -0.5, 1.8), (-0.4, -0.85, 1.7), (-0.25, -1.0, 1.5)], 0.028, gummi))
    P(tube('schlauch_r', [(0.07, -0.4, 2.04), (0.3, -0.5, 1.8), (0.4, -0.85, 1.7), (0.25, -1.0, 1.5)], 0.028, gummi))
    P(box('helmstreifen', (0.07, 0.5, 0.03), (0, -0.7, 2.47), mat('akzent_helm', farbe_helm_streifen, 0.1, 0.4, tex='lack'), bevel=0.012))
    P(ball('ohr_l', 0.07, (-0.28, -0.7, 2.18), dunkel, scale=(0.5, 1, 1))); P(ball('ohr_r', 0.07, (0.28, -0.7, 2.18), dunkel, scale=(0.5, 1, 1)))
    # Brust: Abzeichen, Dosimeter, Gurte, Gürtel mit Taschen
    ab = cyl('abzeichen', 0.12, 0.02, (0.0, -0.46, 1.75), strahl, axis='Y', verts=32); ab.rotation_euler = (math.radians(100), 0, 0); P(ab)
    P(box('dosimeter', (0.1, 0.05, 0.12), (0.22, -0.5, 1.64), dunkel, bevel=0.012)); P(ball('dosisled', 0.015, (0.22, -0.48, 1.68), led))
    for s in (-1, 1):
        P(tube(f'gurt_{s}', [(s * 0.22, -0.55, 1.95), (s * 0.15, -0.46, 1.62), (s * 0.12, -0.5, 1.32)], 0.025, leder))
    P(tube('guertel', [(-0.3, -0.62, 1.38), (0, -0.4, 1.38), (0.3, -0.62, 1.38)], 0.04, leder))
    P(box('schnalle', (0.07, 0.03, 0.07), (0, -0.41, 1.38), messing, bevel=0.01))
    for s in (-1, 1): P(box(f'tasche_{s}', (0.11, 0.07, 0.13), (s * 0.27, -0.52, 1.34), leder, bevel=0.02))
    # Arme zum Lenkrad, Handschuhe
    for s in (-1, 1):
        P(tube(f'arm_{s}', [(s * 0.36, -0.78, 1.88), (s * 0.44, -0.4, 1.62), (s * 0.22, 0.0, 1.6)], 0.085, anzug))
        P(ball(f'hand_{s}', 0.1, (s * 0.2, 0.02, 1.6), gummi, scale=(1, 1, 0.9)))
        P(ball(f'manschette_{s}', 0.1, (s * 0.24, -0.05, 1.6), anzug_d, scale=(1.0, 0.7, 1.0)))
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
