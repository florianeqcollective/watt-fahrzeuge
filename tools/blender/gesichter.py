"""Gesichter und Schraffur für die Fahrer im Comic-Stil der Videovorlage (Stage 0.52.0, Flo 09.12.2026): flache Farben, dicke schwarze Linien,
schwere Lider mit dunklen Ringen, kleine Nase, schmaler Mund. Reines PIL, Vorderansicht (planare Projektion auf den Kopf)."""
import os
from PIL import Image, ImageDraw, ImageFilter

S = 4          # Überabtastung
W = 512

# Figuren: Hautton, Augenform, Besonderheiten
FIG = [
    dict(name='a', haut=(112, 66, 44), schatten=(86, 48, 32), bart=False, luecke=False, brauen=0.6, lid=0.55, mund=0.0),
    dict(name='b', haut=(222, 170, 130), schatten=(196, 140, 104), bart=False, luecke=False, brauen=0.45, lid=0.35, mund=0.0),
    dict(name='c', haut=(236, 206, 168), schatten=(206, 170, 130), bart=True, luecke=True, brauen=0.5, lid=0.6, mund=0.05),
    dict(name='d', haut=(214, 170, 130), schatten=(184, 140, 104), bart=False, luecke=True, brauen=0.4, lid=0.5, mund=0.0),
]

def gesicht(f, out):
    N = W * S; im = Image.new('RGB', (N, N), f['haut']); d = ImageDraw.Draw(im)
    k = N / 512.0
    P = lambda x: int(x * k)
    # Schattenfläche seitlich und unter dem Kinn (flach, mit harter Kante)
    d.polygon([(0, 0), (P(70), 0), (P(40), P(330)), (P(110), P(470)), (0, N)], fill=f['schatten'])
    d.polygon([(N, 0), (P(442), 0), (P(472), P(330)), (P(402), P(470)), (N, N)], fill=f['schatten'])
    d.polygon([(P(150), P(430)), (P(362), P(430)), (P(330), P(512)), (P(182), P(512))], fill=f['schatten'])
    lw = P(9)
    for cx in (150, 362):
        sg = -1 if cx < 256 else 1
        # dunkle Ringe unter dem Auge
        d.ellipse((P(cx - 56), P(264), P(cx + 56), P(322)), fill=tuple(int(c * 0.72) for c in f['haut']))
        # Augapfel
        box = (P(cx - 52), P(214), P(cx + 52), P(292)); d.ellipse(box, fill=(246, 244, 236), outline=(10, 8, 8), width=lw)
        # Pupille, schaut leicht zur Seite
        px = cx + sg * 10; d.ellipse((P(px - 20), P(228), P(px + 20), P(278)), fill=(10, 8, 8))
        d.ellipse((P(px + 2), P(236), P(px + 11), P(246)), fill=(246, 244, 236))
        # schweres oberes Lid: Hautfläche über dem Auge mit dicker Kante
        cover = int(f['lid'] * 78)
        d.pieslice((P(cx - 56), P(206), P(cx + 56), P(300)), 180, 360, fill=f['haut'])
        d.rectangle((P(cx - 56), P(206), P(cx + 56), P(214 + cover * 0.5)), fill=f['haut'])
        d.line((P(cx - 58), P(228 + cover * 0.5), P(cx + 58), P(232 + cover * 0.5)), fill=(10, 8, 8), width=int(lw * 1.5))
        # untere Lidlinie und Tränensack
        d.arc((P(cx - 50), P(262), P(cx + 50), P(318)), 20, 160, fill=(10, 8, 8), width=P(5))
        # Braue
        y0 = 192 - f['brauen'] * 14; d.line((P(cx - 56 * sg * -1 - 6), P(y0 + 6), P(cx + 56 * sg * -1 + 6), P(y0 - 4 * sg)), fill=(14, 10, 10), width=P(13))
    # Nase
    d.line((P(256), P(300), P(246), P(350), ), fill=(10, 8, 8), width=P(7)); d.line((P(246), P(350), P(266), P(354)), fill=(10, 8, 8), width=P(7))
    # Mund: schmaler Strich, Mundwinkel hängen
    y = 400 + f['mund'] * 100; d.line((P(204), P(y), P(256), P(y + 6), P(310), P(y - 4)), fill=(10, 8, 8), width=P(8), joint='curve')
    if f['luecke']:   # Zahnlücke
        d.polygon([(P(250), P(y + 6)), (P(272), P(y + 4)), (P(270), P(y + 28)), (P(252), P(y + 28))], fill=(240, 236, 224), outline=(10, 8, 8))
    if f['bart']:
        import random; r = random.Random(7)
        for _ in range(260):
            x = r.randint(170, 342); yy = r.randint(380, 470); d.ellipse((P(x), P(yy), P(x + 4), P(yy + 4)), fill=(60, 44, 34))
    im = im.resize((W, W), Image.LANCZOS); im.save(os.path.join(out, f"gesicht_{f['name']}.png"))

def schraffur(out):
    """Weiße Fläche mit schwarzen Zackenstrichen wie die Falten- und Schattenschraffur der Vorlage; wird mit der Kleidungsfarbe multipliziert."""
    import random; r = random.Random(11)
    N = 1024; im = Image.new('RGB', (N, N), (255, 255, 255)); d = ImageDraw.Draw(im)
    for _ in range(130):
        x = r.randint(0, N); y = r.randint(0, N); ln = r.randint(40, 190); w = r.randint(6, 22); a = r.choice([-1, 1])
        d.polygon([(x, y), (x + a * w, y + ln * 0.35), (x + a * w * 0.2, y + ln)], fill=(34, 30, 30))
    for _ in range(40):
        x = r.randint(0, N); y = r.randint(0, N); d.line((x, y, x + r.randint(-60, 60), y + r.randint(30, 120)), fill=(70, 60, 56), width=4)
    im = im.filter(ImageFilter.GaussianBlur(0.6)); im.save(os.path.join(out, 'schraffur.png'))

def make(out):
    for f in FIG: gesicht(f, out)
    schraffur(out)

if __name__ == '__main__':
    make(os.path.join(os.path.dirname(os.path.abspath(__file__)), '_tex'))
