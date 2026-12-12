// Achterbahn Nr. 4 „Magnetbalken“ (gewählt von Kevin, 07.12.2026): schwebender Formel-1-Frontwagen und Glaskapseln mit Fahrgästen.
// Bauteile aus dem Labor-Entwurf labor/achterbahn-entwuerfe übernommen; Fahrtrichtung der Teile ist +x, oben +y.
import { toon, inked, glowTex as softDot } from './vehicles.js';
const T = window.THREE, TAU = Math.PI * 2, RED = 0xe3192b;
const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
const glowM = c => basic(c, { fog: false });
function mesh(geo, mat, x, y, z, ink) { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); return m; }
function add(g, geo, mat, x, y, z, ink = 0.05) { const m = mesh(geo, mat, x, y, z); if (ink) inked(g, m, ink); else g.add(m); return m; }

function rider(g, x, z, col, t0) { const head = add(g, new T.SphereGeometry(0.26, 12, 10), toon(col), x, 1.15, z, 0.08); const arms = [];
  for (const s of [-1, 1]) { const a = mesh(new T.BoxGeometry(0.1, 0.6, 0.1), toon(0x2b2a6e), x, 1.4, z + s * 0.3); g.add(a); arms.push(a); } return { head, arms, t0 }; }
function wagon(col, glow) { const g = new T.Group(); const body = new T.Mesh(new T.SphereGeometry(1, 20, 14), toon(col)); body.scale.set(1.5, 0.45, 0.95); body.position.y = 0.45; inked(g, body, 0.04);
  add(g, new T.BoxGeometry(2.4, 0.06, 0.06), glowM(glow), 0, 0.35, 0.95, 0); add(g, new T.BoxGeometry(2.4, 0.06, 0.06), glowM(glow), 0, 0.35, -0.95, 0);
  const rs = [rider(g, -0.5, -0.4, 0xffd21f, 0), rider(g, -0.5, 0.4, 0x48e8ff, 1), rider(g, 0.6, -0.4, 0xff2e9a, 2), rider(g, 0.6, 0.4, 0xc6ff3d, 3)]; rs.forEach(r => { r.head.position.y -= 0.25; r.arms.forEach(x => (x.position.y -= 0.25)); });
  const dome = new T.Mesh(new T.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI / 2), new T.MeshToonMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.28 })); dome.scale.set(1.35, 0.75, 0.85); dome.position.y = 0.62; g.add(dome);
  const s = new T.Sprite(new T.SpriteMaterial({ map: softDot, color: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.scale.set(4.5, 1.4, 1); s.position.y = -0.1; g.add(s); g.userData.hoverSprite = s; g.userData.riders = rs; return g; }

// Formel-1-Frontwagen, Varianten über o
export function f1Car(o) {
  const g = new T.Group(), col = o.col ?? RED, body = o.mat || toon(col, o.emis ? { emissive: o.emis } : undefined), dark = toon(o.dark ?? 0x16141c), acc = toon(o.acc ?? 0xffffff), k = 0.04;
  // Monocoque, Seitenkästen, Motorabdeckung
  add(g, new T.BoxGeometry(3.0, 0.55, 1.0), body, 0, 0.5, 0, k);
  if (!o.cigar) { for (const s of [-1, 1]) add(g, new T.BoxGeometry(1.7, 0.45, 0.55), body, -0.25, 0.45, s * 0.72, k); add(g, new T.BoxGeometry(1.7, 0.5, 0.65), body, -0.85, 0.95, 0, k); }
  // Nase
  const noseLen = o.nose === 'needle' ? 2.6 : o.nose === 'short' ? 1.5 : 2.1, nose = mesh(new T.CylinderGeometry(o.nose === 'needle' ? 0.06 : 0.14, o.cigar ? 0.5 : 0.42, noseLen, 10), body, 1.5 + noseLen / 2, o.cigar ? 0.5 : 0.42, 0); nose.rotation.z = -Math.PI / 2; nose.scale.set(1, 1, o.cigar ? 1 : 0.75); inked(g, nose, k);
  if (o.cigar) { const tail = mesh(new T.CylinderGeometry(0.5, 0.2, 1.6, 10), body, -2.2, 0.5, 0); tail.rotation.z = -Math.PI / 2; inked(g, tail, k); }
  const tip = 1.5 + noseLen;
  // Frontflügel
  if (o.wings !== false) { const fw = o.wideWing ? 2.7 : 2.2; add(g, new T.BoxGeometry(0.55, 0.07, fw), o.blade ? glowM(o.blade) : dark, tip - 0.2, 0.18, 0, o.blade ? 0 : k); for (const s of [-1, 1]) add(g, new T.BoxGeometry(0.55, 0.32, 0.06), dark, tip - 0.2, 0.3, s * fw / 2, k);
    add(g, new T.BoxGeometry(0.4, 0.05, fw * 0.9), acc, tip - 0.3, 0.27, 0, 0); }
  // Heckflügel
  if (o.wings !== false) { add(g, new T.BoxGeometry(0.15, 0.85, 0.12), dark, -1.95, 0.95, 0, k); add(g, new T.BoxGeometry(0.5, 0.07, 1.7), o.blade ? glowM(o.blade) : dark, -2.0, 1.42, 0, o.blade ? 0 : k); for (const s of [-1, 1]) add(g, new T.BoxGeometry(0.6, 0.55, 0.06), dark, -2.0, 1.25, s * 0.85, k); }
  if (o.fin) add(g, new T.BoxGeometry(1.6, 0.55, 0.05), body, -1.2, 1.45, 0, k);
  // Cockpit: Fahrerhelm mit Halo oder Glaskanzel
  if (o.canopy) { const c = mesh(new T.SphereGeometry(0.55, 16, 10, 0, TAU, 0, Math.PI / 2), new T.MeshToonMaterial({ color: 0x1a2a4a, transparent: true, opacity: 0.85 }), 0.4, 0.78, 0); c.scale.set(1.6, 0.8, 0.9); inked(g, c, 0.05); }
  else { add(g, new T.SphereGeometry(0.28, 14, 10), toon(o.helm ?? 0xffe14a), 0.35, 1.02, 0, 0.08); add(g, new T.BoxGeometry(0.1, 0.1, 0.36), basic(0x101828), 0.6, 1.06, 0, 0);
    if (o.halo !== false) { const h = mesh(new T.TorusGeometry(0.42, 0.055, 6, 18, Math.PI), dark, 0.55, 0.95, 0); h.rotation.set(0, Math.PI / 2, 0); h.rotation.z = 0; g.add(h); add(g, new T.BoxGeometry(0.06, 0.4, 0.06), dark, 0.97, 0.98, 0, 0); } }
  // Streifen / Leuchtlinien
  if (o.stripe) { add(g, new T.BoxGeometry(2.8, 0.06, 0.2), acc, 0.2, 0.8, 0, 0); add(g, new T.BoxGeometry(1.6, 0.06, 0.15), acc, -0.85, 1.21, 0, 0); }
  if (o.neon) for (const s of [-1, 1]) add(g, new T.BoxGeometry(3.6, 0.05, 0.05), glowM(o.neon), 0.2, 0.25, s * 1.0, 0);
  if (o.num) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill(); x.fillStyle = '#07030f'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.num, 32, 35);
    for (const s of [-1, 1]) { const p = mesh(new T.PlaneGeometry(0.5, 0.5), basic(0xffffff, { map: new T.CanvasTexture(c) }), -0.3, 0.55, s * 1.0); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); } }
  // Räder (offen), verkleidet oder schwebend
  g.userData.wheels = [];
  if (o.hover) { const s = new T.Sprite(new T.SpriteMaterial({ map: softDot, color: o.hover, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.scale.set(6, 2.2, 1); s.position.set(0, 0.05, 0); g.add(s); g.userData.hoverSprite = s; }
  else if (o.wheels !== false) for (const [x, r] of [[1.7, 0.4], [-1.3, 0.46]]) for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(x, r, s * (o.cigar ? 0.75 : 1.05)); const tyre = mesh(new T.CylinderGeometry(r, r, o.cigar ? 0.25 : 0.45, 16), o.covered ? body : dark); tyre.rotation.x = Math.PI / 2; inked(w, tyre, 0.04);
    const rim = mesh(new T.TorusGeometry(r * 0.6, r * 0.1, 6, 16), o.rimGlow ? glowM(o.rim ?? 0xffe14a) : toon(o.rim ?? 0xc8c8d8), 0, 0, s * 0.24); w.add(rim); g.add(w); g.userData.wheels.push(w); }
  if (o.jets) for (const s of [-0.3, 0.3]) { const j = mesh(new T.ConeGeometry(0.22, 1.6, 10), glowM(o.jets), -2.6, 0.6, s); j.rotation.z = Math.PI / 2; g.add(j); g.userData.jets = (g.userData.jets || []).concat(j); }
  if (o.holo) g.traverse(m => { if (m.isMesh && m.material && m.material.type === 'MeshToonMaterial') { m.material = new T.MeshBasicMaterial({ color: o.holo, wireframe: true, transparent: true, opacity: 0.85, fog: false }); } });
  return g;
}

// Fertige Ausführung Nr. 4: rot, Weiß statt Gelb, ohne Räder, schwebend
export const PICK4 = { car: { wheels: false, hover: 0xffffff, blade: 0xffffff, stripe: true, acc: 0xffffff, helm: 0xffffff }, pod: [RED, 0xffffff], beam: RED, glow: 0xffffff };
export function buildFront() { return f1Car(PICK4.car); }
export function buildPod() { return wagon(PICK4.pod[0], PICK4.pod[1]); }
