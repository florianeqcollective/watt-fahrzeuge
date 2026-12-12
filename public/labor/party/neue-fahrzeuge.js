// Neue Schwebe-Fahrzeuge (Auswahl Kevin, 08.12.2026: Retro-Rakete 42, Ente 45; Scheibengleiter und Jetboard am 08.12.2026 wieder entfernt; Entwürfe in labor/fahrzeuge-neu/spielstil.html).
// Spielstil wie die übrigen Fahrzeuge: Toon-Material, schwarze Kontur, Leuchtfarben. Alle schweben auf Leuchtkissen.
// customBody(v, colA) liefert Karosserie, Flammen, Fahrer-Haltung und eine Animation; rig.js setzt den Spielfahrer darauf.
import { toon, glowy, M, glowTex } from './vehicles.js';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
const neon = c => basic(c);
const put = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

// ---------- Formen ----------
// Seitenprofil (z, y) quer extrudiert (Breite in x) mit runder Fase
function profile(pts, width, mat, o = {}) {
  const s = new T.Shape(), P = pts.map(p => new T.Vector2(-p[0], p[1]));
  s.moveTo(P[0].x, P[0].y); if (o.sharp) P.slice(1).forEach(p => s.lineTo(p.x, p.y)); else s.splineThru(P.slice(1).concat([P[0]]));
  const bev = o.bevel ?? Math.min(width * 0.32, 0.09), depth = Math.max(0.002, width - 2 * bev);
  const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 4, curveSegments: 28, steps: 1 });
  geo.translate(0, 0, -depth / 2); geo.rotateY(Math.PI / 2); return new T.Mesh(geo, mat);
}
// Drehkörper entlang z: prof = [[z, r], …]
function lathe(prof, mat, seg = 40) { const geo = new T.LatheGeometry(prof.map(p => new T.Vector2(Math.max(0.0005, p[1]), p[0])), seg); geo.rotateX(Math.PI / 2); return new T.Mesh(geo, mat); }
const pipe = (pts, r, mat, seg = 32) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 10), mat);
function rod(a, b, r, mat) { const d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 12), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
function wing(pts, th, mat, y) { const s = new T.Shape(); s.moveTo(pts[0][0], -pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], -p[1])); const geo = new T.ExtrudeGeometry(s, { depth: th * 0.4, bevelEnabled: true, bevelThickness: th * 0.3, bevelSize: Math.min(th * 0.9, 0.04), bevelSegments: 3 }); geo.translate(0, 0, -th * 0.2); geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, mat); m.position.y = y; return m; }
const sym = h => h.concat(h.map(p => [-p[0], p[1]]).reverse());
const fuselage = (prof, base, draw) => lathe(prof, toon(0xffffff, { map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#' + new T.Color(base).getHexString(); x.fillRect(0, 0, w, h); draw(x, w, h); }) }), 48);
function sprite(c, s, op = 0.6) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.set(s, s, 1); return sp; }
const glassM = () => new T.MeshToonMaterial({ color: 0x8fe9ff, emissive: 0x0a3a55, transparent: true, opacity: 0.38, depthWrite: false, gradientMap: M.glass.gradientMap });

// Kontur für beliebige Formen: Rückseite entlang der Normalen aufgeblasen
const INKM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: 0.022 } }, vertexShader: 'uniform float w; void main(){ vec3 p = position + normalize(normal) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.027, 0.012, 0.06, 1.0); }' });
const INK_THIN = INKM.clone(); INK_THIN.uniforms = { w: { value: 0.011 } };
function ink(root) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.noInk && o.material && !o.material.transparent && o.material.type === 'MeshToonMaterial') list.push(o); });
  list.forEach(o => { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); const m = new T.Mesh(o.geometry, r < 0.12 ? INK_THIN : INKM); m.userData.noInk = true; o.add(m); });
}

// Schwebekissen mit Lichtkegel bis zum Boden (Boden liegt bei y = -hover)
function pad(B, x, y, z, r, c) {
  const g = B.g, h = Math.max(0.05, y + B.hover - r * 0.5);
  put(g, lathe([[-r * 0.5, r * 0.75], [-r * 0.2, r], [r * 0.3, r], [r * 0.5, r * 0.6]], toon(0x2a2640)), x, y, z, -Math.PI / 2);
  put(g, new T.Mesh(new T.CircleGeometry(r * 0.8, 20), neon(c)), x, y - r * 0.52, z, Math.PI / 2);
  put(g, new T.Mesh(new T.TorusGeometry(r * 0.9, r * 0.08, 8, 24), neon(c)), x, y - r * 0.4, z, Math.PI / 2);
  const cone = new T.Mesh(new T.ConeGeometry(r * 1.4, h, 20, 1, true), basic(c, { transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); cone.position.set(x, y - r * 0.5 - h / 2, z); g.add(cone);
  const s = put(g, sprite(c, r * 6, 0.5), x, y - r * 0.6, z); B.pads.push({ cone, s });
}
// Abgasstrahl ohne Comic-Look (für B.real): heißer blauweißer Kern, weicher orangefarbener Mantel, Machscheiben, Glühen an der Düse.
// Länge und Helligkeit folgen dem Schub (siehe anim in customBody).
const jetTex = canvasTex(16, 128, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
function jetFlame(B, x, y, z, r) {
  const g = new T.Group(), L = r * 9, am = (c, op) => basic(c, { map: jetTex, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false });
  const cone = (r0, len, m) => { const q = new T.Mesh(new T.CylinderGeometry(0.015, r0, len, 18, 1, true).rotateX(Math.PI / 2).translate(0, 0, len / 2), m); g.add(q); return q; };
  const core = cone(r * 0.5, L * 0.7, am(0xbfe6ff, 0.95)), mantle = cone(r * 0.82, L, am(0xff8a3a, 0.4)), halo = cone(r * 1.15, L * 1.25, am(0x7a5cff, 0.14));
  const disks = [0.16, 0.34, 0.52].map(u => { const d = sprite(0xdff2ff, r * 1.7 * (1 - u * 0.6), 0.75); d.position.z = L * u * 0.7; g.add(d); return d; });
  const hot = sprite(0xfff0d8, r * 4.5, 0.6); hot.position.z = r * 0.3; g.add(hot);
  g.userData.jet = { core, mantle, halo, disks, hot }; put(B.g, g, x, y, z); B.fl.push(g);
}
// Düse mit Dauerflamme nach hinten (+z)
function nozzle(B, x, y, z, r, len, c) {
  if (B.real) { const g = B.g; put(g, lathe([[-len, r * 1.05], [-len * 0.2, r], [0, r * 0.85]], toon(0x3a3e48)), x, y, z); put(g, new T.Mesh(new T.CircleGeometry(r * 0.78, 18), neon(0xffe2b0)), x, y, z - 0.02); jetFlame(B, x, y, z, r); return; }
  const g = B.g; put(g, lathe([[-len, r * 1.05], [-len * 0.2, r], [0, r * 0.85]], toon(0x5a5e6a)), x, y, z);
  put(g, new T.Mesh(new T.CircleGeometry(r * 0.78, 18), neon(0xffd27a)), x, y, z - 0.02);
  const f = new T.Mesh(new T.ConeGeometry(r * 0.75, r * 5, 14, 1, true).rotateX(-Math.PI / 2), basic(c, { transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending })); f.geometry.translate(0, 0, r * 2.5); put(g, f, x, y, z); B.fl.push(f);
  put(g, sprite(c, r * 7, 0.55), x, y, z + r);
}
function canopy(g, y, z, l, w, h, frame) { const c = new T.Mesh(new T.SphereGeometry(1, 26, 12, 0, TAU, 0, Math.PI / 2), glassM()); c.scale.set(w, h, l); put(g, c, 0, y, z);
  g.add(pipe(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return V(0, y + Math.sin(a) * h, z - Math.cos(a) * l); }), 0.025, frame, 24)); }

// ---------- Die vier Fahrzeuge: B = { g, hover, pads, fl } ----------
// Rückgabe: Fahrer-Platz (seat, sc), Haltung (pose), Blick (yaw), Hände (Fahrer-Koordinaten), Vorlage (lean)
const BUILD = {
  rakete(B, col) {
    const g = B.g, fin = toon(col ?? 0xe3192b);
    g.add(fuselage([[-1.3, 0.0], [-1.1, 0.16], [-0.7, 0.34], [0.0, 0.42], [0.7, 0.38], [1.0, 0.3], [1.05, 0.26]], 0xd8dce4, (x, w, h) => { x.fillStyle = '#e3192b'; x.fillRect(0, 0, w, h * 0.2); x.fillStyle = '#07030f'; x.fillRect(0, h * 0.2, w, h * 0.02); x.fillStyle = '#e3192b'; x.fillRect(w * 0.47, h * 0.22, w * 0.06, h * 0.7); }));
    for (const sx of [-1, 1]) { put(g, new T.Mesh(new T.TorusGeometry(0.09, 0.025, 10, 24), toon(0xf3f0ff)), sx * 0.41, 0.05, 0.25, 0, Math.PI / 2, 0); put(g, new T.Mesh(new T.CircleGeometry(0.075, 20), neon(0x8fe9ff)), sx * 0.418, 0.05, 0.25, 0, sx * Math.PI / 2, 0); }
    for (const a of [-0.55, 0.55, Math.PI]) { const f = new T.Group(); f.rotation.z = a + Math.PI; f.add(profile([[0.2, 0.3], [0.72, 0.62], [1.05, 0.66], [0.95, 0.3]], 0.06, fin, { bevel: 0.025 })); g.add(f);
      const p = V(0, 0.66, 0.95).applyAxisAngle(V(0, 0, 1), a + Math.PI); if (p.y < 0) pad(B, p.x, p.y, p.z, 0.16, 0x48e8ff); }
    pad(B, 0, -0.38, -0.75, 0.14, 0x48e8ff); canopy(g, 0.25, -0.42, 0.5, 0.3, 0.42, toon(0xf3f0ff)); g.add(rod(V(0, -0.02, -0.75), V(0, 0.2, -0.82), 0.02, M.dark));
    nozzle(B, 0, 0, 1.06, 0.22, 0.2, 0xff8a2a);
    return { seat: [0, -0.22, -0.32], sc: 0.62, pose: 'sitz', hands: () => [V(-0.1, 0.33, -0.7), V(0.1, 0.33, -0.7)] };
  },
  // Ente (Entenflügler), überarbeitet am 12.12.2026 (Kevin: „grafik für fahrzeug ente deutlich verbessern“): schlanker Jet mit
  // Blechstößen und Nieten auf den Flügeln, Triebwerksgondeln mit Leuchtringen, Winglets mit Positionslichtern, Lufteinlässen,
  // Rückenfinne, größerer Kanzel mit Rahmen und orangefarbener Schnabelspitze.
  ente(B, col) {
    B.real = true; // ohne Comic-Look: Glanzlack statt Stufen-Schattierung, keine Konturen, Abgasstrahl statt Zeichentrick-Flamme
    const g = B.g, base = col ?? 0x12c9b5, tq = toon(base), hex = '#' + new T.Color(base).getHexString(), dark = toon(0x23263a), steel = toon(0x9aa3b8), orange = toon(0xff9a1f);
    // Rumpf: Lackierung mit Farbkeil an der Nase, Längsstreifen, Blechstößen und Wartungsklappen
    const f = fuselage([[-1.62, 0.0], [-1.5, 0.05], [-1.2, 0.16], [-0.6, 0.29], [0.1, 0.33], [0.7, 0.3], [1.15, 0.22], [1.25, 0.16]], 0xf3f0ff, (x, w, h) => {
      x.fillStyle = hex; x.fillRect(0, 0, w, h * 0.16); x.fillRect(0, h * 0.9, w, h * 0.1);
      x.fillStyle = '#ff2e9a'; x.fillRect(0, h * 0.16, w, h * 0.014);
      x.fillStyle = hex; for (const u of [0.22, 0.72]) { x.beginPath(); x.moveTo(w * u, h * 0.2); x.lineTo(w * (u + 0.06), h * 0.2); x.lineTo(w * (u + 0.035), h * 0.86); x.lineTo(w * (u + 0.025), h * 0.86); x.closePath(); x.fill(); }
      x.strokeStyle = 'rgba(20,24,40,.38)'; x.lineWidth = 2; for (const v of [0.3, 0.45, 0.6, 0.75]) { x.beginPath(); x.moveTo(0, h * v); x.lineTo(w, h * v); x.stroke(); }
      for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(w * k / 8, h * 0.18); x.lineTo(w * k / 8, h * 0.9); x.stroke(); }
      x.fillStyle = 'rgba(20,24,40,.5)'; for (let k = 0; k < 8; k++) for (const v of [0.3, 0.45, 0.6, 0.75]) for (let d = 0; d < 6; d++) x.fillRect(w * (k / 8 + 0.012 + d * 0.02), h * v + 4, 2, 2);
      x.fillStyle = '#23263a'; for (const u of [0.1, 0.6]) x.fillRect(w * u, h * 0.5, w * 0.05, h * 0.05);
    }); f.scale.y = 0.82; g.add(f);
    put(g, lathe([[-0.13, 0.0], [-0.08, 0.035], [0.0, 0.052]], orange, 20), 0, 0, -1.5);          // Schnabelspitze
    g.add(rod(V(0, 0, -1.6), V(0, 0, -1.86), 0.012, steel)); put(g, new T.Mesh(new T.SphereGeometry(0.022, 8, 6), neon(0xff3b3b)), 0, 0, -1.87);
    // Flügel mit Blechstößen (Textur kachelt je Meter), farbige Vorderkante, Leuchtleiste, Querruder
    const panel = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#eef0f6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(30,34,52,.45)'; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.fillStyle = 'rgba(30,34,52,.5)'; for (let k = 6; k < w; k += 12) { x.fillRect(k, 5, 2, 2); x.fillRect(k, h - 7, 2, 2); x.fillRect(5, k, 2, 2); } });
    panel.wrapS = panel.wrapT = T.RepeatWrapping; panel.repeat.set(2.2, 2.2); const wingM = toon(0xffffff, { map: panel });
    g.add(wing(sym([[0.22, -0.2], [0.5, 0.2], [1.38, 0.88], [1.38, 1.02], [0.22, 1.06]]), 0.07, wingM, -0.08));
    g.add(wing(sym([[0.2, -1.05], [0.66, -0.74], [0.66, -0.62], [0.2, -0.6]]), 0.045, tq, 0.05));       // Entenflügel vorn
    for (const sx of [-1, 1]) {
      put(g, new T.Mesh(new T.BoxGeometry(0.07, 0.05, 1.12), tq), sx * 0.94, -0.06, 0.56, 0, -sx * 0.915, 0);          // Vorderkante in Farbe
      put(g, new T.Mesh(new T.BoxGeometry(0.03, 0.02, 1.1), neon(0xff2e9a)), sx * 0.97, -0.03, 0.53, 0, -sx * 0.915, 0);   // Leuchtleiste
      put(g, new T.Mesh(new T.BoxGeometry(0.62, 0.025, 0.1), dark), sx * 0.86, -0.05, 1.0);                               // Querruder
      put(g, new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.36), neon(0x48e8ff)), sx * 0.63, 0.085, -0.72, 0, -sx * 0.6, 0);    // Leuchtkante am Entenflügel
      // Winglet mit Positionslicht (links rot, rechts grün)
      const wl = profile([[0.84, -0.06], [0.98, 0.3], [1.1, 0.3], [1.04, -0.06]], 0.035, tq, { bevel: 0.012, sharp: true }); wl.position.x = sx * 1.38; wl.rotation.z = -sx * 0.22; g.add(wl);
      const nav = sx < 0 ? 0xff3b3b : 0x3bff7a; put(g, new T.Mesh(new T.SphereGeometry(0.035, 10, 8), neon(nav)), sx * 1.44, 0.25, 1.0); put(g, sprite(nav, 0.5, 0.7), sx * 1.44, 0.25, 1.0);
      // Triebwerksgondel: Einlauf mit Leuchtring, Mantel mit Kühlrippen, Düse
      put(g, lathe([[-0.62, 0.1], [-0.56, 0.15], [-0.2, 0.165], [0.25, 0.15], [0.42, 0.125]], dark, 28), sx * 0.45, -0.04, 0.72);
      put(g, new T.Mesh(new T.TorusGeometry(0.125, 0.022, 10, 28), neon(0x48e8ff)), sx * 0.45, -0.04, 0.11);
      put(g, new T.Mesh(new T.CircleGeometry(0.105, 20), basic(0x07030f)), sx * 0.45, -0.04, 0.105, 0, Math.PI, 0);
      for (const z of [0.5, 0.62, 0.74]) put(g, new T.Mesh(new T.TorusGeometry(0.168, 0.012, 6, 28), steel), sx * 0.45, -0.04, z);
      nozzle(B, sx * 0.45, -0.04, 1.3, 0.13, 0.18, 0xff8a2a);
      // Seitenleitwerk: nach außen geneigt, weißer Streifen, Leuchtspitze
      const fin = profile([[0.62, 0.14], [0.98, 0.8], [1.16, 0.8], [1.22, 0.14]], 0.05, tq, { bevel: 0.02, sharp: true }); fin.position.x = sx * 0.3; fin.rotation.z = -sx * 0.3; g.add(fin);
      put(g, new T.Mesh(new T.BoxGeometry(0.058, 0.07, 0.34), toon(0xf3f0ff)), sx * 0.44, 0.58, 1.04, 0, 0, -sx * 0.3);
      put(g, new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.2), neon(0xff2e9a)), sx * 0.535, 0.87, 1.07);
      // Lufteinlass am Rumpf
      put(g, new T.Mesh(new T.BoxGeometry(0.07, 0.13, 0.34), dark), sx * 0.27, 0.02, -0.12, 0, sx * 0.12, 0); put(g, new T.Mesh(new T.PlaneGeometry(0.11, 0.1), basic(0x07030f)), sx * 0.3, 0.02, -0.295, 0, Math.PI, 0);
    }
    // Rückenfinne mit Leuchtlinie, Antenne
    const spine = profile([[0.1, 0.24], [0.5, 0.36], [1.05, 0.3], [1.1, 0.2]], 0.06, tq, { bevel: 0.02 }); g.add(spine);
    put(g, new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.7), neon(0x48e8ff)), 0, 0.365, 0.62);
    g.add(rod(V(0, 0.3, 0.2), V(0, 0.52, 0.28), 0.01, steel)); put(g, new T.Mesh(new T.SphereGeometry(0.02, 8, 6), neon(0xffe14a)), 0, 0.53, 0.28);
    // Bauch: Leuchtstreifen und Schwebekissen
    put(g, new T.Mesh(new T.BoxGeometry(0.06, 0.02, 1.5), neon(0x48e8ff)), 0, -0.275, 0.1);
    pad(B, 0, -0.3, -0.95, 0.14, 0x48e8ff); pad(B, -0.8, -0.13, 0.62, 0.17, 0x48e8ff); pad(B, 0.8, -0.13, 0.62, 0.17, 0x48e8ff);
    canopy(g, 0.15, -0.56, 0.62, 0.27, 0.46, dark);
    return { real: true, seat: [0, -0.22, -0.38], sc: 0.55, pose: 'sitz', hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)] };
  }
};

// Für rig.js: Karosserie (Ursprung = Fahrwerksmitte, die auf v.rest schwebt) samt Fahrer-Angaben
export function customBody(v, colA) {
  const k = v.k || 1, body = new T.Group(), B = { g: new T.Group(), hover: v.rest / k, pads: [], fl: [] }; body.add(B.g); B.g.scale.setScalar(k);
  const r = BUILD[v.custom](B, colA);
  // Ohne Comic-Look (r.real): Stufen-Schattierung wird zu Glanzlack mit Licht und Spiegelung, keine Konturen
  if (r.real) { const seen = new Map(); B.g.traverse(o => { if (!o.isMesh || !o.material || o.material.type !== 'MeshToonMaterial') return; const m = o.material; if (!seen.has(m)) { const hsl = {}; m.color.getHSL(hsl); const glass = m.transparent, dark = hsl.l < 0.2, grey = hsl.s < 0.12;
      seen.set(m, new T.MeshStandardMaterial({ color: m.color, map: m.map || null, emissive: m.emissive || new T.Color(0), transparent: m.transparent, opacity: glass ? 0.5 : m.opacity, depthWrite: m.depthWrite, side: m.side,
        roughness: glass ? 0.05 : dark ? 0.45 : 0.24, metalness: glass ? 0.9 : grey ? 0.75 : 0.35, envMapIntensity: 1.6 })); } o.material = seen.get(m); o.castShadow = !m.transparent; }); }
  else ink(B.g);
  // real: der Abgasstrahl an den Düsen übernimmt auch den Boost, darum keine zusätzlichen Flammenkegel
  const flames = (r.real ? [] : v.flames).map(a => { const f = new T.Mesh(new T.ConeGeometry(0.15, 1, 10).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })); f.position.set(a[0], a[1], a[2]); f.visible = false; f.userData.z0 = a[2]; body.add(f); return f; });
  const seat = r.seat.map(x => x * k);
  return { body, flames, seat, sc: r.sc * k, pose: r.pose, rotY: r.rotY || 0, yaw: r.yaw || 0, lean: r.lean || 0, sway: !!r.sway, hands: r.hands,
    // lvl: Schub 0 bis gut 1 (aus der Leistung, siehe rig.js)
    anim(t, lvl = 0.5) { B.fl.forEach((f, i) => { const j = f.userData.jet; if (!j) { f.scale.set(1, 1, 0.8 + Math.random() * 0.45); return; }
        const k = Math.max(0, lvl), fl = 1 + 0.05 * Math.sin(t * 47 + i * 2) + 0.03 * Math.sin(t * 113 + i); f.scale.set(0.75 + 0.3 * k, 0.75 + 0.3 * k, (0.12 + 1.25 * k) * fl);
        j.core.material.opacity = 0.35 + 0.6 * Math.min(1, k); j.mantle.material.opacity = 0.12 + 0.34 * Math.min(1, k); j.halo.material.opacity = 0.04 + 0.14 * Math.min(1, k);
        j.disks.forEach((d, n) => { d.material.opacity = Math.max(0, k - 0.35) * (0.95 - n * 0.2); }); j.hot.material.opacity = 0.25 + 0.5 * Math.min(1, k); }); B.pads.forEach((p, i) => { const q = 0.8 + 0.2 * Math.sin(t * 9 + i * 1.7); p.s.material.opacity = 0.45 * q; p.cone.material.opacity = 0.12 + 0.06 * q; }); } };
}

// Beine des Spielfahrers in anderer Haltung (Kästen zwischen Hüfte, Knie, Fuß), für Motorrad und Brett
export function legsFor(pose, suit, inked, box) {
  const g = new T.Group();
  const seg = (w, m, p, q) => { const b = new T.Mesh(new T.BoxGeometry(w, 1, w), m), dv = q.clone().sub(p), len = dv.length(); b.position.copy(p).addScaledVector(dv, 0.5); b.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); b.scale.y = len; inked(g, b, 0.12); };
  const leg = (hip, knee, foot, ry = 0) => { seg(0.2, suit, hip, knee); seg(0.18, suit, knee, foot); const kb = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), suit); kb.position.copy(knee); g.add(kb); const bt = box(0.22, 0.13, 0.34, M.dark, foot.x, foot.y - 0.02, foot.z - 0.08); bt.rotation.y = ry; inked(g, bt, 0.1); };
  inked(g, box(0.5, 0.2, 0.34, suit, 0, pose === 'stehend' ? 0 : 0.04, 0));
  if (pose === 'stehend') [-1, 1].forEach(s => leg(V(s * 0.15, -0.05, 0), V(s * 0.3, -0.5, -0.16), V(s * 0.4, -0.94, 0.02), s * 0.25));
  else [-1, 1].forEach(s => leg(V(s * 0.15, 0.02, -0.05), V(s * 0.22, -0.08, -0.5), V(s * 0.24, -0.5, -0.24)));
  return g;
}
