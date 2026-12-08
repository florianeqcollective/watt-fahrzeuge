// Farbpipeline für einen realistischeren Look (Stage 0.30.0, Wunsch Flo 08.12.2026, 18:29: Welten Richtung Photorealismus, nicht wie Zwift).
// three.js r128 rechnet standardmäßig ohne Gamma: Hex-Farben gelten als linear, die Ausgabe ist unkorrigiert. Das wirkt flach, knallig und „Bonbon“.
// Hier wird auf einen korrekten Ablauf umgestellt, ohne dass die Farbstellen im Code angefasst werden müssen:
//   • Farben, die im Code als sRGB gedacht sind (Hex, setRGB, setHSL), werden beim Setzen nach linear umgerechnet; getHex/getHSL rechnen zurück
//   • Zeichenflächen-Texturen (CanvasTexture) sind sRGB
//   • jeder Renderer gibt sRGB aus und nutzt Filmkurve (ACES): weichere Lichter, tiefere Schatten, weniger Sättigung in den hellen Bereichen
// Muss vor allen anderen Modulen geladen werden (erster Import in main.js). Mehrfaches Laden ist harmlos.
const T = THREE;
export const toLinear = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const toSRGB = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export const LOOK = { exposure: 1.2 };

if (!T.__lookPatched) {
  T.__lookPatched = true;
  const C = T.Color.prototype, conv = (c, f) => { c.r = f(c.r); c.g = f(c.g); c.b = f(c.b); return c; };
  const setHex = C.setHex, setRGB = C.setRGB, setHSL = C.setHSL, getHSL = C.getHSL;
  C.setHex = function (h) { setHex.call(this, h); return conv(this, toLinear); };
  C.setRGB = function (r, g, b) { setRGB.call(this, r, g, b); return conv(this, toLinear); };
  C.setHSL = function (h, s, l) { setHSL.call(this, h, s, l); return conv(this, toLinear); };
  const raw = (src) => { const c = new T.Color(); c.r = src.r; c.g = src.g; c.b = src.b; return c; };   // Kopie ohne Umrechnung (clone() ruft setRGB)
  C.clone = function () { return raw(this); };
  C.getHex = function () { const c = conv(raw(this), toSRGB); return (Math.round(c.r * 255) << 16) ^ (Math.round(c.g * 255) << 8) ^ Math.round(c.b * 255); };
  C.getHSL = function (t) { return getHSL.call(conv(raw(this), toSRGB), t); };
  const CT = T.CanvasTexture;
  T.CanvasTexture = function CanvasTexture(...a) { const t = new CT(...a); t.encoding = T.sRGBEncoding; return t; };
  T.CanvasTexture.prototype = CT.prototype;
  const WR = T.WebGLRenderer;
  T.WebGLRenderer = function WebGLRenderer(...a) { const r = new WR(...a); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = LOOK.exposure; return r; };
  T.WebGLRenderer.prototype = WR.prototype;
}
