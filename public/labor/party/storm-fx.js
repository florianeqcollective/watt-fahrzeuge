// Darstellung des Gegenwind-Sturms (Idee I-08), gemeinsam für das Rennen und die Labor-Vorschau:
// große Gewitterwolke mit Gesicht (lacht, dann pustet sie), kleine Regenwolke über Getroffenen, Comic-Windebene in 2D.
import { toon, inked, ball, box, glowTex } from './vehicles.js';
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

// Freche weiße Wolke (Kevin, 07.12.2026: „mach die wolke weiss und doch etwas schöner“), aus labor/sturm-video übernommen.
// Gibt { g, face, mouth (Grinsen), blowM (Pustemund), eyes, cheeks, swirls, set(cheek, open, grin, t) } zurück.
export function puffyCloud() {
  const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const softDot = glowTex;
  const cloud = new T.Group();
  const cm = [toon(0xd8d2f0, { emissive: 0x1a1428 }), toon(0xeae6fa, { emissive: 0x1e1830 }), toon(0xf8f6ff, { emissive: 0x221c34 })]; // weiß mit lavendelfarbenen Schatten (Wunsch Kevin: Wolke weiß)
  for (let i = 0; i < 34; i++) { const a = rnd(i) * TAU, r = 3 + rnd(i, 2) * 6, y = (rnd(i, 3) - 0.35) * 6, s = 2.4 + rnd(i, 4) * 2.2; const m = new T.Mesh(new T.SphereGeometry(s, 18, 12), cm[i % 3]); m.position.set(Math.cos(a) * r * 1.5, y + Math.abs(Math.cos(a)) * 1.5, Math.sin(a) * r * 0.4 - 4.5); inked(cloud, m, 0.03); }
  // helle Kanten oben (Licht von der Abendsonne)
  for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.SphereGeometry(1.6 + rnd(i, 7) * 1.4, 14, 10), toon(0xffffff, { emissive: 0x2a2440 })); m.position.set((rnd(i, 8) - 0.5) * 16, 5 + rnd(i, 9) * 2.5, -3.5 + rnd(i, 10)); cloud.add(m); }
  const face = new T.Group(); face.position.set(0, 0.4, 4.4); face.scale.setScalar(1.35); cloud.add(face);
  // Gesichtsfläche: ein flacher, hellerer Wolkenbauch hinter dem Gesicht
  { const fb = new T.Mesh(new T.SphereGeometry(5.2, 24, 16), cm[2]); fb.scale.set(1.25, 0.95, 0.42); fb.position.set(0, 0.2, 2.6); cloud.add(fb); } // ohne schwarze Kontur: der Kreis ums Gesicht störte (Kevin, 07.12.2026)
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * 1.9, 1.3, 0); face.add(e);
    const white = new T.Mesh(new T.SphereGeometry(1.05, 18, 12), new T.MeshBasicMaterial({ color: 0xe8dcff })); white.scale.set(1.15, 0.72, 0.4); white.rotation.z = s * 0.22; inked(e, white, 0.08);
    const iris = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), new T.MeshBasicMaterial({ color: 0x9a4aff })); iris.position.set(-s * 0.1, -0.05, 0.32); e.add(iris);
    const pup = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), new T.MeshBasicMaterial({ color: 0x14061e })); pup.position.set(-s * 0.12, -0.05, 0.5); e.add(pup);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: softDot, color: 0xb06aff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); glow.scale.setScalar(4.2); glow.position.z = 0.2; e.add(glow);
    const lid = new T.Mesh(new T.BoxGeometry(2.6, 0.5, 0.5), cm[1]); lid.position.set(0, 0.62, 0.3); lid.rotation.z = s * -0.3; e.add(lid); // halb geschlossenes Lid: frech, nicht wütend
    return { e, iris, pup, lid, glow }; });
  // Grinsen: breiter Halbmond mit Zahnreihe (keine Reißzähne) und Zunge
  const grin = new T.Group(); grin.position.set(0, -1.2, 0.5); face.add(grin);
  { const sh = new T.Shape(); sh.moveTo(-2.2, 0.2); sh.quadraticCurveTo(0, -2.1, 2.2, 0.2); sh.quadraticCurveTo(0, -0.7, -2.2, 0.2); const m = new T.Mesh(new T.ShapeGeometry(sh, 24), new T.MeshBasicMaterial({ color: 0x1a0a24 })); grin.add(m);
    const teeth = new T.Mesh(new T.BoxGeometry(2.6, 0.32, 0.1), new T.MeshBasicMaterial({ color: 0xf4f0ff })); teeth.position.set(0, -0.32, 0.05); grin.add(teeth);
    const tongue = new T.Mesh(new T.CircleGeometry(0.45, 16), new T.MeshBasicMaterial({ color: 0xc04a8a })); tongue.position.set(0.3, -0.95, 0.06); tongue.scale.y = 0.6; grin.add(tongue); }
  const blushTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,140,190,.85)'); g.addColorStop(1, 'rgba(255,140,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  // Backen aus fünf kleinen Wolkenbäuschen, die beim Luftholen aufquellen; davor ein zarter Rosaschimmer
  const cheeks = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 2.7, -0.9, -0.1); face.add(g);
    [[0, 0, 0, 0.95], [s * 0.55, 0.35, -0.1, 0.62], [s * 0.6, -0.4, -0.1, 0.58], [-s * 0.35, -0.5, 0.05, 0.55], [s * 0.15, 0.55, -0.15, 0.5]].forEach(([x, y, z, r]) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), cm[2]); m.position.set(x, y, z); inked(g, m, 0.04); });
    const blush = new T.Sprite(new T.SpriteMaterial({ map: blushTex, transparent: true, depthWrite: false })); blush.position.set(0, -0.05, 0.9); blush.scale.setScalar(1.6); g.add(blush); g.userData.blush = blush; return g; });
  const blowMouth = new T.Group(); blowMouth.position.set(0, -1.1, 0.7); face.add(blowMouth); { const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.24, 10, 22), toon(0xe6dcf6)); inked(blowMouth, ring, 0.1); const hole = new T.Mesh(new T.CircleGeometry(0.52, 20), new T.MeshBasicMaterial({ color: 0x14061e })); hole.position.z = 0.06; blowMouth.add(hole); }
  const brows = [-1, 1].map(s => { const b = new T.Mesh(new T.BoxGeometry(1.8, 0.26, 0.35), new T.MeshBasicMaterial({ color: 0x3a2a5a })); b.position.set(s * 1.9, 2.35, 0.25); face.add(b); return b; });
  // Wirbel an den Seiten (wie die Spiralen im Bild): weiche, drehende Bänder
  const swirls = [-1, 1].map(s => { const pts = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU * 2.2, r = 0.6 + i / 80 * 3.2; pts.push(V(Math.cos(a) * r, i / 80 * -5, Math.sin(a) * r)); } const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.18, 6), new T.MeshBasicMaterial({ color: 0xd8ccff, transparent: true, opacity: 0.55, fog: false })); m.position.set(s * 10, -1, 0); cloud.add(m); return m; });
  
  const set = (cheek, open, grinK, t) => {
    cheeks.forEach((ch, i) => { ch.scale.setScalar(1 + (cheek - 1) * 0.9); ch.position.x = (i ? 1 : -1) * (2.35 + cheek * 0.4); ch.userData.blush.material.opacity = 0.55 + (cheek - 1) * 0.5; });
    grin.visible = open < 0.25; blowMouth.visible = !grin.visible; blowMouth.scale.setScalar(0.5 + open * 0.9); grin.scale.set(1 + grinK * 0.15, 1 + grinK * 0.25 + Math.sin(t * 22) * 0.06 * grinK, 1);
    eyes.forEach((e, i) => { e.lid.position.y = 0.62 - cheek * 0.08; e.glow.material.opacity = 0.6 + 0.3 * Math.sin(t * 3); });
    brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (-0.22 - cheek * 0.12); }); swirls.forEach((w, i) => { w.rotation.y = t * (i ? 1.6 : -1.6); });
    cloud.scale.setScalar(1 + (cheek - 1) * 0.05); };
  return { g: cloud, face, mouth: grin, blowM: blowMouth, eyes, cheeks, swirls, set, glow: { intensity: 0 } };
}
