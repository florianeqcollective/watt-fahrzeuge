// Vier neue Schwebe-Fahrzeuge (Auswahl Kevin, 08.12.2026: Retro-Rakete 42, Ente 45, Scheibengleiter 37 B, Jetboard 24 C; Entwürfe in labor/fahrzeuge-neu/spielstil.html).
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
// Düse mit Dauerflamme nach hinten (+z)
function nozzle(B, x, y, z, r, len, c) {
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
  ente(B, col) {
    const g = B.g, wh = toon(0xf3f0ff), tq = toon(col ?? 0x12c9b5), hex = '#' + new T.Color(col ?? 0x12c9b5).getHexString();
    const f = fuselage([[-1.55, 0.0], [-1.2, 0.15], [-0.4, 0.3], [0.6, 0.3], [1.2, 0.26]], 0xf3f0ff, (x, w, h) => { x.fillStyle = hex; x.fillRect(0, h * 0.12, w, h * 0.03); for (let i = 0; i < 6; i++) x.fillRect(w * 0.4, h * (0.3 + i * 0.07), w * 0.2, h * 0.025); x.fillStyle = '#ff2e9a'; x.fillRect(0, h * 0.7, w, h * 0.02); }); f.scale.y = 0.85; g.add(f);
    g.add(wing(sym([[0.2, -0.1], [1.3, 0.85], [1.3, 1.0], [0.2, 1.05]]), 0.06, wh, -0.08)); g.add(wing(sym([[0.2, -1.0], [0.62, -0.72], [0.62, -0.62], [0.2, -0.62]]), 0.04, tq, 0.04));
    for (const sx of [-1, 1]) { const fin = profile([[0.6, 0.15], [0.95, 0.75], [1.12, 0.75], [1.18, 0.15]], 0.05, tq, { bevel: 0.02, sharp: true }); fin.position.x = sx * 0.26; fin.rotation.z = -sx * 0.28; g.add(fin); nozzle(B, sx * 0.13, 0, 1.2, 0.12, 0.2, 0xff8a2a); put(g, new T.Mesh(new T.BoxGeometry(0.05, 0.03, 1.2), neon(0xff2e9a)), sx * 0.7, -0.05, 0.4, 0, -sx * 0.78, 0); }
    pad(B, 0, -0.3, -0.9, 0.14, 0x48e8ff); pad(B, -0.75, -0.12, 0.6, 0.17, 0x48e8ff); pad(B, 0.75, -0.12, 0.6, 0.17, 0x48e8ff);
    canopy(g, 0.16, -0.5, 0.55, 0.24, 0.4, tq);
    return { seat: [0, -0.22, -0.38], sc: 0.55, pose: 'sitz', hands: () => [V(-0.12, 0.3, -0.62), V(0.12, 0.3, -0.62)] };
  },
  scheibe(B, col) {
    const g = B.g, tq = toon(col ?? 0x12c9b5), wh = toon(0xf3f0ff), dk = toon(0x2a2640);
    g.add(profile([[-0.75, 0.42], [-0.6, 0.66], [-0.2, 0.72], [0.05, 0.62], [0.05, 0.4], [-0.4, 0.3]], 0.42, tq, { bevel: 0.14 }));
    g.add(profile([[0.0, 0.52], [0.05, 0.62], [0.6, 0.62], [0.95, 0.72], [1.0, 0.62], [0.7, 0.5]], 0.32, wh, { bevel: 0.08 }));
    g.add(profile([[-0.3, 0.2], [0.3, 0.18], [0.5, 0.36], [-0.2, 0.42]], 0.34, dk, { bevel: 0.06 }));
    for (let i = 0; i < 4; i++) put(g, new T.Mesh(new T.BoxGeometry(0.38, 0.02, 0.36), toon(0x5a5e6a)), 0, 0.22 + i * 0.05, 0.1);
    const disc = (z, y, r) => { put(g, new T.Mesh(new T.CylinderGeometry(r, r * 1.05, 0.1, 36), toon(0xf3f0ff)), 0, y, z); put(g, new T.Mesh(new T.TorusGeometry(r * 1.02, 0.035, 8, 44), neon(0x48e8ff)), 0, y - 0.03, z, Math.PI / 2); pad(B, 0, y - 0.08, z, r * 0.5, 0x48e8ff); };
    disc(-1.0, -0.05, 0.36); disc(0.95, -0.05, 0.4);
    for (const sx of [-1, 1]) { g.add(rod(V(sx * 0.1, 0.0, -1.0), V(sx * 0.1, 0.75, -0.7), 0.028, toon(0xd8dce4))); g.add(pipe([V(sx * 0.12, 0.3, 0.2), V(sx * 0.14, 0.12, 0.6), V(sx * 0.1, 0.0, 0.95)], 0.03, tq, 12)); }
    g.add(pipe([V(-0.42, 0.86, -0.6), V(-0.2, 0.82, -0.7), V(0.2, 0.82, -0.7), V(0.42, 0.86, -0.6)], 0.022, dk, 20));
    const hl = new T.Group(); hl.add(lathe([[0.0, 0.054], [-0.054, 0.09], [-0.077, 0.085]], toon(0xd8dce4))); put(hl, new T.Mesh(new T.CircleGeometry(0.072, 18), neon(0xfff4d0)), 0, 0, -0.078, 0, Math.PI, 0); put(hl, sprite(0xfff4d0, 0.8, 0.5), 0, 0, -0.09); put(g, hl, 0, 0.62, -0.88);
    put(g, new T.Mesh(new T.BoxGeometry(0.14, 0.04, 0.03), neon(0xff2a4a)), 0, 0.68, 1.02);
    return { seat: [0, 0.76, 0.35], sc: 0.85, pose: 'reiten', lean: 0.55, hands: () => [V(-0.5, 0.08, -1.12), V(0.5, 0.08, -1.12)] };
  },
  jetboard(B, col) {
    const g = B.g, L = 1.35, hl = L / 2, deck = toon(0x2a2a30), acc = col ?? 0xff7a1f, accHex = '#' + new T.Color(acc).getHexString();
    g.add(profile([[-hl, 0.14], [-hl + 0.12, 0.03], [-hl + 0.28, 0.0], [hl - 0.28, 0.0], [hl - 0.12, 0.03], [hl, 0.14], [hl - 0.02, 0.17], [hl - 0.14, 0.07], [hl - 0.28, 0.045], [-hl + 0.28, 0.045], [-hl + 0.14, 0.07], [-hl + 0.02, 0.17]], 0.36, deck, { bevel: 0.03 }));
    const grip = new T.Mesh(new T.PlaneGeometry(0.34, L - 0.56), toon(0xffffff, { map: canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#1a1826'; x.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } x.fillStyle = accHex; x.fillRect(w * 0.44, 0, w * 0.12, h); }) })); grip.userData.noInk = true; put(g, grip, 0, 0.069, 0, -Math.PI / 2);
    for (const sx of [-1, 1]) put(g, new T.Mesh(new T.BoxGeometry(0.014, 0.02, L - 0.5), neon(acc)), sx * 0.19, 0.03, 0);
    for (const sx of [-1, 1]) { g.add(rod(V(sx * 0.16, 0.0, 0.0), V(sx * 0.38, -0.02, 0.0), 0.03, toon(0x3a3458))); put(g, lathe([[-0.3, 0.09], [-0.2, 0.12], [0.2, 0.12], [0.28, 0.08]], toon(acc)), sx * 0.45, -0.03, 0.0); put(g, new T.Mesh(new T.CircleGeometry(0.09, 18), toon(0x2a2640)), sx * 0.45, -0.03, -0.31, 0, Math.PI, 0); nozzle(B, sx * 0.45, -0.03, 0.28, 0.08, 0.06, 0xff8a2a); pad(B, sx * 0.45, -0.16, 0.0, 0.1, acc); }
    put(g, sprite(acc, 2.0, 0.35), 0, -0.12, 0);
    return { seat: [0, 0.97, 0.02], sc: 1, pose: 'stehend', rotY: Math.PI / 2, yaw: -Math.PI / 2 * 0.85, lean: 0.28, sway: true, hands: (t) => [V(-0.78, 0.38 + Math.sin(t * 2) * 0.12, 0.08), V(0.78, 0.4 - Math.sin(t * 2) * 0.12, -0.02)] };
  }
};

// Für rig.js: Karosserie (Ursprung = Fahrwerksmitte, die auf v.rest schwebt) samt Fahrer-Angaben
export function customBody(v, colA) {
  const k = v.k || 1, body = new T.Group(), B = { g: new T.Group(), hover: v.rest / k, pads: [], fl: [] }; body.add(B.g); B.g.scale.setScalar(k);
  const r = BUILD[v.custom](B, colA); ink(B.g);
  const flames = v.flames.map(a => { const f = new T.Mesh(new T.ConeGeometry(0.15, 1, 10).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })); f.position.set(a[0], a[1], a[2]); f.visible = false; f.userData.z0 = a[2]; body.add(f); return f; });
  const seat = r.seat.map(x => x * k);
  return { body, flames, seat, sc: r.sc * k, pose: r.pose, rotY: r.rotY || 0, yaw: r.yaw || 0, lean: r.lean || 0, sway: !!r.sway, hands: r.hands,
    anim(t) { B.fl.forEach(f => f.scale.set(1, 1, 0.8 + Math.random() * 0.45)); B.pads.forEach((p, i) => { const q = 0.8 + 0.2 * Math.sin(t * 9 + i * 1.7); p.s.material.opacity = 0.45 * q; p.cone.material.opacity = 0.12 + 0.06 * q; }); } };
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
