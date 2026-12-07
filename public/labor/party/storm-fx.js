// Darstellung des Gegenwind-Sturms (Idee I-08), gemeinsam für das Rennen und die Labor-Vorschau:
// große Gewitterwolke mit Gesicht (lacht, dann pustet sie), kleine Regenwolke über Getroffenen, Comic-Windebene in 2D.
import { toon, inked, ball, box } from './vehicles.js';
const T = window.THREE;

function toonMats() { return { dark: toon(0x2a2140), mid: toon(0x3b2f5c), eye: new T.MeshBasicMaterial({ color: 0xffffff }), red: new T.MeshBasicMaterial({ color: 0xff2040 }), black: new T.MeshBasicMaterial({ color: 0x07030f }), tooth: new T.MeshBasicMaterial({ color: 0xfffbea }) }; }
// Kleine Regenwolke über einem getroffenen Fahrer (für alle anderen sichtbar)
export function miniCloud() {
  const g = new T.Group(), m = toonMats();
  [[0, 0, 0, 0.9], [-0.8, -0.15, 0.1, 0.65], [0.8, -0.1, 0, 0.7], [0.3, 0.35, -0.1, 0.6]].forEach(([x, y, z, r]) => inked(g, ball(r, m.dark, x, y, z), 0.08));
  for (const s of [-1, 1]) { const e = ball(0.16, m.red, s * 0.32, 0.05, 0.85); g.add(e); }
  const lp = []; for (let i = 0; i < 24; i++) { const x = Math.random() * 2.4 - 1.2, z = Math.random() * 1.2 - 0.6; lp.push(x, -0.6, z, x - 0.05, -1.2, z); }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lp, 3)), new T.LineBasicMaterial({ color: 0xb8c4ff })); g.add(rain); g.userData.rain = rain;
  g.visible = false; return g;
}
// Große Gewitterwolke mit fiesem Gesicht
export function evilCloud() {
  const g = new T.Group(), m = toonMats(), face = new T.Group();
  m.dark = toon(0x48445e, { emissive: 0x14121f }); m.mid = toon(0x625c80, { emissive: 0x1a1730 }); m.eye = new T.MeshBasicMaterial({ color: 0xfff6c8 });
  [[-5.5, 0.4, 0, 3.2], [-2.8, 1.9, -0.5, 3.8], [0.6, 2.6, -0.8, 4.3], [3.8, 1.6, -0.4, 3.6], [6.2, 0.3, 0, 2.9], [0, -0.6, 0.6, 4.2], [-3.5, -1.2, 0.3, 2.8], [3.6, -1.1, 0.3, 2.9]].forEach(([x, y, z, r], i) => inked(g, ball(r, i % 3 ? m.dark : m.mid, x, y, z), 0.05));
  g.add(face); face.position.set(0, 0.2, 4.5);
  for (const s of [-1, 1]) {
    const eye = ball(0.95, m.eye, s * 1.55, 0.7, 0, 1.25, 0.62, 0.35); eye.rotation.z = s * 0.38; face.add(eye);
    const pupil = ball(0.36, m.red, s * 1.45, 0.62, 0.32); face.add(pupil);
    const brow = box(2.4, 0.55, 0.5, m.black, s * 1.4, 1.5, 0.25); brow.rotation.z = s * -0.55; face.add(brow);
  }
  const mouth = new T.Group(); mouth.position.set(0, -1.05, 0.1); face.add(mouth);
  const lip = new T.Mesh(new T.CircleGeometry(2.1, 32, Math.PI, Math.PI), m.black); mouth.add(lip);
  const teeth = []; for (let i = -3; i <= 3; i++) { const tt = new T.Mesh(new T.ConeGeometry(0.22, 0.5, 4), m.tooth); tt.rotation.z = Math.PI; tt.position.set(i * 0.55, -0.22, 0.05); mouth.add(tt); teeth.push(tt); }
  const glow = new T.PointLight(0xff2040, 0, 40, 2); glow.position.set(0, 0.6, 2); face.add(glow);
  const blowM = new T.Group(); blowM.position.set(0, -1.25, 0.15); face.add(blowM);
  inked(blowM, new T.Mesh(new T.TorusGeometry(0.55, 0.28, 10, 20), m.mid), 0.12); blowM.add(new T.Mesh(new T.CircleGeometry(0.5, 20), m.black)); blowM.visible = false;
  g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.fog = false; } });
  return { g, face, mouth, glow, blowM };
}

// Fahrer und Kamera für eine Ansicht einstellen, Sturm nur für die Person zeigen, die ihn abbekommt

// ---------- Windebene (2D über dem Bild): Comic-Windlinien vom Wolkenmund zum Fahrer ----------
const WL = Array.from({ length: 24 }, () => ({ u: Math.random(), spd: 0.55 + Math.random() * 0.5, a: 0, wob: Math.random() * 6, w: 2 + Math.random() * 4, curl: Math.random() < 0.35 }));
function respawn(l) { l.u = 0; l.a = (Math.random() - 0.5) * 2.6; l.spd = 0.55 + Math.random() * 0.5; l.w = 2 + Math.random() * 4; l.curl = Math.random() < 0.35; }
WL.forEach(respawn); WL.forEach(l => (l.u = Math.random()));
let wlLast = 0;
export function drawWind(cv, mx, my, gk, t) {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); if (gk < 0.02) return;
  if (t !== wlLast) { const dt = Math.min(0.05, Math.max(0, t - wlLast)); wlLast = t; for (const l of WL) { l.u += dt * l.spd; if (l.u > 1.15) respawn(l); } }
  const x0 = mx * w, y0 = my * h, s = w / 900;
  // Punkt auf der Bahn einer Linie: vom Mund nach außen unten, mit Welle
  const at = (l, u) => { const rad = u * u * w * 0.95, a = l.a + Math.PI / 2, wv = Math.sin(u * 9 + l.wob + t * 4) * 18 * s * u; return [x0 + Math.cos(a) * rad * 1.15 + Math.cos(a + Math.PI / 2) * wv, y0 + Math.sin(a) * rad * 0.75 + Math.sin(a + Math.PI / 2) * wv]; };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const l of WL) {
    const u1 = Math.min(1.15, l.u), u0 = Math.max(0.16, u1 - 0.22),  fade = gk * Math.min(1, Math.max(0, l.u - 0.16) * 5) * Math.min(1, (1.15 - l.u) * 4); if (fade <= 0.01) continue;
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(at(l, u0 + (u1 - u0) * i / 10));
    if (l.curl) { const [ex, ey] = pts[pts.length - 1], rr = 10 * s * (0.5 + u1); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 1.6; pts.push([ex + Math.cos(a) * rr, ey + rr + Math.sin(a) * rr]); } }
    const lw = l.w * s * (0.6 + u1 * 2.2);
    for (const [col, k] of [['rgba(7,3,15,' + 0.85 * fade + ')', 1.9], ['rgba(242,248,255,' + fade + ')', 1]]) { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  }
}
