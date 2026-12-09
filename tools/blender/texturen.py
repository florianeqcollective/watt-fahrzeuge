"""Prozedurale Texturen für die Blender-Fahrzeuge (Stage 0.46.0). Reine Python-Erzeugung, kein Fremdmaterial, mit festem Zufallswert.
Handgemalt-abgenutzter Stil nach Flos Video: Schmutz in den Ecken, Kratzer, Rost, abgeplatzter Lack, Gewebe, Risse.
Aufruf: python3 texturen.py <ordner>  schreibt alle PNG (512x512, kachelbar)."""
import numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFilter
N = 512

def noise(seed, cells, n=N):
    """Kachelbares Rauschen: zufällige Gitterwerte, bikubisch auf n x n gebracht."""
    r = np.random.default_rng(seed); g = r.random((cells, cells)).astype(np.float32)
    im = Image.fromarray((np.tile(g, (3, 3)) * 255).astype(np.uint8)).resize((n * 3, n * 3), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32)[n:2 * n, n:2 * n] / 255

def fbm(seed, base=4, octs=5, n=N):
    t = np.zeros((n, n), np.float32); a = 1.0; tot = 0
    for i in range(octs):
        t += a * noise(seed + i * 17, base * 2 ** i, n); tot += a; a *= 0.5
    return t / tot

def norm(a):
    a = a - a.min(); return a / max(1e-6, a.max())

def scratches(seed, count, length=(30, 140), n=N, light=True):
    r = np.random.default_rng(seed); im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = r.integers(0, n, 2); a = r.uniform(0, np.pi); l = r.integers(*length)
        d.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], fill=int(r.integers(90, 255)), width=int(r.choice([1, 1, 2])))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255

def drips(seed, count, n=N):
    r = np.random.default_rng(seed); im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for _ in range(count):
        x = int(r.integers(0, n)); y = int(r.integers(0, n)); l = int(r.integers(30, 160)); d.line([(x, y), (x, y + l)], fill=int(r.integers(60, 160)), width=int(r.choice([2, 3, 4])))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)), np.float32) / 255

def save(name, rgb, out):
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), 'RGB').save(os.path.join(out, name + '.png'))

def tint(img, col):
    return img[..., None] * np.array(col, np.float32)

def schrift(out):
    """Schablonenschrift auf abgeblättertem Rostblech: Plakette mit Namen und Startnummer-Feld."""
    from PIL import ImageDraw, ImageFont
    w, h = 512, 192
    base = np.zeros((h, w, 3), np.float32); n = fbm(201, 4, 5)[:h, :w]
    base[:] = (np.array([0.45, 0.2, 0.1]) * (0.6 + 0.6 * n[..., None]))
    im = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8), 'RGB'); d = ImageDraw.Draw(im)
    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 120)
    except Exception: f = ImageFont.load_default()
    d.rectangle((6, 6, w - 7, h - 7), outline=(235, 225, 200), width=6)
    d.text((w // 2, h // 2), 'WATT', font=f, fill=(238, 228, 205), anchor='mm')
    arr = np.asarray(im, np.float32) / 255
    wear = np.clip((fbm(202, 10, 5)[:h, :w] - 0.45) * 3, 0, 1)[..., None]
    arr = arr * (1 - wear * 0.65) + wear * np.array([0.3, 0.14, 0.07]) * 0.65
    save('schrift', arr, out)

def make(out):
    os.makedirs(out, exist_ok=True); schrift(out)
    import gesichter; gesichter.make(out)
    # 1. Lack (Graustufen-Tönung, wird mit der Spielerfarbe multipliziert): Schmutz, Kratzer, Rost, Läufer, Flecken
    base = 0.9 + 0.1 * (fbm(1, 3, 4) - 0.5)
    dirt = np.clip((fbm(2, 6, 5) - 0.52) * 3.2, 0, 1)
    sc = scratches(3, 140); rust = np.clip((fbm(4, 8, 5) - 0.62) * 5, 0, 1) * np.clip(fbm(5, 3, 3) * 1.6 - 0.45, 0, 1)
    dr = drips(6, 40)
    v = base * (1 - 0.5 * dirt) * (1 - 0.4 * dr) * (1 + 0.45 * sc)
    rust = np.clip((fbm(4, 6, 6) - 0.38) * 3.0, 0, 1) * np.clip(fbm(5, 3, 3) * 1.8 - 0.4, 0, 1)
    rgb = tint(v, (1, 1, 1)); rgb = rgb * (1 - rust[..., None]) + rust[..., None] * np.array([0.34, 0.15, 0.07])
    save('lack', rgb, out)
    # 1b. Rostblech: orange-braune Flecken, dunkle Pickel, Reste von Lack, Kratzer, Läufer
    r1 = fbm(101, 4, 6); r2 = fbm(102, 9, 5); pit = np.clip((fbm(103, 30, 3) - 0.62) * 7, 0, 1)
    base = tint(0.45 + 0.5 * r1, (0.62, 0.3, 0.12)); orange = np.clip((r2 - 0.45) * 3, 0, 1)[..., None] * np.array([0.35, 0.2, 0.05])
    flake = np.clip((fbm(104, 6, 5) - 0.6) * 5, 0, 1)[..., None]
    rgb = base + orange; rgb = rgb * (1 - 0.7 * pit[..., None]) * (1 - 0.35 * dr[..., None]); rgb = rgb * (1 - flake) + flake * np.array([0.25, 0.1, 0.06])
    rgb += sc[..., None] * 0.18; save('rost', np.clip(rgb, 0, 1), out)
    # 2. Gestrichenes Weiß/Creme: abgeplatzt, schmutzig
    c = np.array([0.94, 0.9, 0.8], np.float32); v = 0.9 + 0.15 * (fbm(11, 5, 5) - 0.5)
    chips = np.clip((fbm(12, 10, 5) - 0.66) * 6, 0, 1)
    rgb = tint(v, c) * (1 - 0.3 * dirt[..., None]); rgb = rgb * (1 - chips[..., None]) + chips[..., None] * np.array([0.45, 0.3, 0.22])
    rgb *= 1 + 0.3 * sc[..., None]; save('weiss', np.clip(rgb, 0, 1), out)
    # 3. Stahl: gebürstet, Kratzer, Rostpunkte
    brushed = np.repeat(noise(21, 128)[:, :1], N, axis=1) * 0.5 + noise(22, 6) * 0.5
    v = 0.62 + 0.25 * (brushed - 0.5) + 0.35 * sc; rr = np.clip((fbm(23, 12, 4) - 0.68) * 7, 0, 1)
    rgb = tint(v, (1, 1, 1.05)); rgb = rgb * (1 - rr[..., None]) + rr[..., None] * np.array([0.42, 0.22, 0.1]); save('stahl', rgb, out)
    # 4. Dunkles Metall: Körnung, Ölflecken
    v = 0.22 + 0.12 * fbm(31, 24, 3) + 0.2 * sc * 0.5; oil = np.clip((fbm(32, 4, 4) - 0.6) * 4, 0, 1); save('dunkel', tint(v * (1 - 0.4 * oil), (1, 1, 1.1)), out)
    # 5. Gummi: Körnung, Staub, feine Risse
    v = 0.12 + 0.08 * fbm(41, 40, 3); dust = np.clip((fbm(42, 5, 5) - 0.5) * 2.5, 0, 1); rgb = tint(v, (1, 1, 1)) + dust[..., None] * np.array([0.22, 0.18, 0.12]) * 0.6
    rgb += scratches(43, 50, (10, 50))[..., None] * 0.15; save('gummi', rgb, out)
    # 6. Rostbraune Felge: Flecken, Lack
    v = 0.55 + 0.35 * fbm(51, 4, 5); rgb = tint(v, (0.58, 0.36, 0.2)); rgb += (np.clip((fbm(52, 9, 5) - 0.55) * 4, 0, 1))[..., None] * np.array([0.2, 0.1, 0.02]); rgb *= 1 + 0.25 * sc[..., None]; save('felge', rgb, out)
    # 7. Leder: Narben, Risse, abgewetzt
    cr = np.abs(fbm(61, 14, 3) - 0.5) * 2; crack = np.clip(1 - cr * 18, 0, 1); v = 0.55 + 0.3 * fbm(62, 6, 5) - 0.15 * crack; save('leder', tint(v, (0.48, 0.28, 0.16)) * 1.6, out)
    # 8. Anzug (gelber Schutzanzug): Gewebe, Falten, Flecken, Schweiß- und Dreckränder
    w = (np.sin(np.arange(N)[None, :] * 0.8) * np.sin(np.arange(N)[:, None] * 0.8)) * 0.04
    fold = np.abs(fbm(71, 5, 4) - 0.5) * 2; creases = np.clip(1 - fold * 9, 0, 1) * 0.35; st = np.clip((fbm(72, 7, 5) - 0.55) * 4, 0, 1)
    v = 0.95 + w - creases * 0.35 - 0.1 * dirt
    rgb = tint(v, (0.95, 0.9, 0.12)); rgb = rgb * (1 - 0.12 * st[..., None]); save('anzug', np.clip(rgb, 0, 1), out)
    # 9. Strahlenzeichen / Totenkopf als Abzeichen
    im = Image.new('RGB', (N, N), (22, 22, 20)); d = ImageDraw.Draw(im); c0 = N // 2
    for k in range(3):
        a0 = -90 + k * 120 - 30; d.pieslice([c0 - 190, c0 - 190, c0 + 190, c0 + 190], a0, a0 + 60, fill=(236, 214, 30))
    d.ellipse([c0 - 50, c0 - 50, c0 + 50, c0 + 50], fill=(22, 22, 20)); d.ellipse([c0 - 32, c0 - 32, c0 + 32, c0 + 32], fill=(236, 214, 30))
    arr = np.asarray(im, np.float32) / 255; arr *= (0.8 + 0.2 * fbm(81, 6, 4))[..., None]; save('strahlung', arr, out)
    # 10. Visier: dunkles Glas mit Himmelsschimmer
    yy = np.linspace(0, 1, N)[:, None] * np.ones((1, N), np.float32); v = 0.05 + 0.25 * np.clip(1 - yy * 1.4, 0, 1) ** 2 + 0.05 * fbm(91, 6, 3)
    rgb = tint(v, (0.55, 0.75, 0.9)); rgb += scratches(92, 40)[..., None] * 0.06; save('visier', rgb, out)

if __name__ == '__main__':
    make(sys.argv[1] if len(sys.argv) > 1 else 'tex')
