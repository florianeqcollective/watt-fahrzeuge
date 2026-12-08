// 12 neue Fahrzeug-Entwürfe (Kevin, 08.12.2026): Motorroller, Stehroller, Motorrad und Düsenjet je klassisch und futuristisch, dazu vier Ergänzungen.
// Fahrtrichtung -z, oben +y, Einheiten wie im Spiel (etwa Meter). Jedes Fahrzeug bringt seinen Standard-Avatar und dessen Haltung mit.
// Talente und Werte stehen nur in der Beschreibung; nichts davon ist im Spiel umgesetzt oder ausprobiert.
import { toon, glowy, inked, box, ball, cylX, cylY, cylZ, link, V, M, glowTex } from '../party/vehicles.js';
import { add, pose, basic, glowM, canvasTex, TAU } from './avatare.js';
const T = window.THREE;
const chrome = toon(0xd8dce8, { emissive: 0x202430 }), rubber = toon(0x16131f), dark = toon(0x1a1730);
const tube = (a, b, r, mat, g, ink = 0.25) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 8), mat); link(m, a, b); return add(g, m, ink); };
const glass = (c = 0x8fe9ff, op = 0.35) => new T.MeshToonMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, emissive: 0x0a2a40 });
function sprite(col, sx, sy, op = 0.8) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.set(sx, sy, 1); return s; }

// Rad: Achse quer (x). o.spokes (Speichen), o.white (Weißwand), o.rim (Felgenfarbe), o.glow (Leuchtring statt Reifen), o.wire (Drahtgitter), o.disc (Scheibe)
function wheel(r, w, o = {}) {
  const g = new T.Group(), spin = new T.Group(); g.add(spin);
  if (o.glow != null) { spin.add(new T.Mesh(new T.TorusGeometry(r, r * 0.12, 8, 32).rotateY(Math.PI / 2), glowM(o.glow))); spin.add(new T.Mesh(new T.TorusGeometry(r * 0.55, r * 0.04, 6, 24).rotateY(Math.PI / 2), glowM(o.glow))); g.add(sprite(o.glow, r * 3, r * 3, 0.35)); }
  else if (o.wire) { spin.add(new T.Mesh(new T.CylinderGeometry(r, r, w, 14, 2, true).rotateZ(Math.PI / 2), basic(0xd8dce8, { wireframe: true }))); add(spin, cylX(r * 0.35, w * 1.1, toon(0xff8a1f)), 0.1); }
  else {
    add(spin, cylX(r, w, rubber), 0.06);
    if (o.white) for (const s of [-1, 1]) { const ww = new T.Mesh(new T.RingGeometry(r * 0.62, r * 0.85, 24), basic(0xf3f0ff, { side: T.DoubleSide })); ww.rotation.y = Math.PI / 2; ww.position.x = s * (w / 2 + 0.004); spin.add(ww); }
    const rimM = o.rimGlow ? glowM(o.rim) : toon(o.rim ?? 0xd8dce8);
    if (o.disc) for (const s of [-1, 1]) { const d = new T.Mesh(new T.CircleGeometry(r * 0.78, 24), rimM); d.rotation.y = s * Math.PI / 2; d.position.x = s * (w / 2 + 0.006); spin.add(d); }
    else { for (const s of [-1, 1]) { const ring = new T.Mesh(new T.TorusGeometry(r * 0.7, r * 0.06, 6, 20).rotateY(Math.PI / 2), rimM); ring.position.x = s * w * 0.3; spin.add(ring); }
      spin.add(cylX(r * 0.18, w * 1.05, rimM)); }
    if (o.spokes) for (let i = 0; i < o.spokes; i++) { const a = i / o.spokes * TAU; for (const s of [-1, 1]) { const sp = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, r * 0.72, 4), chrome); sp.position.set(s * w * 0.2, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36); sp.rotation.x = a; spin.add(sp); } }
  }
  g.userData = { spin, r }; return g;
}
const scl = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
const at = (g, o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
function numTex(n, bg = '#ffffff', fg = '#07030f') { return canvasTex(64, 64, (x) => { x.fillStyle = bg; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill(); x.fillStyle = fg; x.font = '900 34px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 32, 35); }); }
function decal(tex, s, x, y, z, ry) { const m = new T.Mesh(new T.PlaneGeometry(s, s), basic(0xffffff, { map: tex, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; return m; }
const weave = canvasTex(64, 64, (x, w) => { x.fillStyle = '#b8863a'; x.fillRect(0, 0, w, w); x.strokeStyle = '#7a5420'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 8 + 4); x.lineTo(w, i * 8 + 4); x.stroke(); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.fillStyle = '#d8a858'; x.fillRect(i * 8, j * 8, 8, 4); } });
const planks = canvasTex(128, 64, (x, w, h) => { const c = ['#c8904a', '#b8803e', '#d49c56', '#c08646']; for (let i = 0; i < 4; i++) { x.fillStyle = c[i]; x.fillRect(0, i * 16, w, 16); x.fillStyle = '#7a4a20'; x.fillRect(0, i * 16 + 15, w, 1); x.fillRect((i * 37) % w, i * 16, 2, 16); } x.fillStyle = '#5a3a1a'; for (const p of [[6, 8], [122, 8], [6, 56], [122, 56]]) { x.beginPath(); x.arc(p[0], p[1], 2, 0, TAU); x.fill(); } });
const solar = canvasTex(64, 64, (x, w) => { x.fillStyle = '#1a3a8a'; x.fillRect(0, 0, w, w); x.strokeStyle = '#8ab8ff'; x.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, w); x.moveTo(0, i * 16); x.lineTo(w, i * 16); x.stroke(); } });
function roundel(cols) { return canvasTex(64, 64, (x) => { cols.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(32, 32, 30 - i * 10, 0, TAU); x.fill(); }); }); }
function edges(mesh, col, g) { const e = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 25), new T.LineBasicMaterial({ color: col, fog: false })); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.scale.copy(mesh.scale); g.add(e); return e; }

// ---------- Motorroller (gemeinsame Form, klassisch oder neon) ----------
function roller(neon) {
  const g = new T.Group(), W = [];
  const bodyM = neon ? new T.MeshBasicMaterial({ color: 0x48e8ff, transparent: true, opacity: 0.16, depthWrite: false, fog: false }) : toon(0x9fe3c8);
  const put = (m, ink = 0.05) => { if (neon) { g.add(m); edges(m, 0x48e8ff, g); return m; } return add(g, m, ink); };
  put(scl(pose(ball(0.45, bodyM), 0, 0.5, 0.42), 0.82, 0.72, 1.25), 0.05);
  add(g, pose(box(0.42, 0.07, 0.72, neon ? toon(0x24203a) : toon(0xf3ecd8)), 0, 0.27, -0.16), 0.05);
  put(pose(box(0.5, 0.78, 0.08, bodyM), 0, 0.64, -0.55, -0.22));
  put(pose(new T.Mesh(new T.SphereGeometry(0.28, 16, 10, 0, TAU, 0, Math.PI / 2), bodyM), 0, 0.3, -0.66));
  tube(V(0, 0.3, -0.66), V(0, 1.08, -0.6), 0.05, neon ? toon(0x3a3458) : chrome, g);
  add(g, cylX(0.035, 0.74, neon ? toon(0x3a3458) : chrome, 0, 1.1, -0.57), 0.2);
  add(g, pose(new T.Mesh(new T.CylinderGeometry(0.11, 0.12, 0.14, 18).rotateX(Math.PI / 2), neon ? toon(0x24203a) : chrome), 0, 1.13, -0.66), 0.08);
  g.add(pose(new T.Mesh(new T.CircleGeometry(0.09, 18), glowM(neon ? 0xff2e9a : 0xfff2b0)), 0, 1.13, -0.735, 0, Math.PI, 0)); g.add(at(g, sprite(neon ? 0xff2e9a : 0xfff2b0, 0.9, 0.9, 0.5), 0, 1.13, -0.8));
  if (!neon) for (const s of [-1, 1]) { tube(V(s * 0.3, 1.1, -0.57), V(s * 0.36, 1.32, -0.6), 0.015, chrome, g, 0.4); add(g, scl(pose(ball(0.06, chrome), s * 0.37, 1.36, -0.6), 1, 0.8, 0.4), 0.1); }
  add(g, pose(box(0.36, 0.12, 0.6, toon(neon ? 0x24203a : 0x6a3a22)), 0, 0.88, 0.32), 0.06);
  if (!neon) { tube(V(-0.2, 0.86, 0.72), V(-0.2, 0.86, 1.02), 0.02, chrome, g); tube(V(0.2, 0.86, 0.72), V(0.2, 0.86, 1.02), 0.02, chrome, g); add(g, pose(box(0.42, 0.26, 0.32, basic(0xffffff, { map: weave })), 0, 1.0, 0.88), 0.06); add(g, pose(ball(0.07, toon(0xe3192b)), 0, 0.62, 0.98), 0.08); }
  else { g.add(at(g, sprite(0x48e8ff, 2.4, 0.7, 0.6), 0, 0.06, 0)); for (const s of [-1, 1]) g.add(pose(box(0.02, 0.02, 1.3, glowM(0xff2e9a)), s * 0.3, 0.42, 0.25)); }
  for (const [z, r] of [[-0.66, 0.24], [0.58, 0.24]]) W.push(at(g, wheel(r, 0.16, neon ? { glow: 0x48e8ff } : { white: true, rim: 0xe8e0c8 }), 0, r, z));
  return { g, W, rider: neon ? 'robo' : 'hanna', pose: (t) => ({ hip: V(0, 0.98, 0.22), lean: 0.06, hands: [V(-0.32, 1.1, -0.55), V(0.32, 1.1, -0.55)], feet: [V(-0.14, 0.34, -0.22), V(0.14, 0.34, -0.22)], nod: Math.sin(t * 2) * 0.04, mood: 'happy' }) };
}

// ---------- Stehroller ----------
function kickflitzer() {
  const g = new T.Group(), W = [];
  add(g, pose(box(0.2, 0.05, 0.95, toon(0xff7a1f)), 0, 0.16, 0.02), 0.08); add(g, pose(box(0.18, 0.01, 0.8, toon(0x20202c)), 0, 0.19, 0.02), 0);
  tube(V(0, 0.16, -0.46), V(0, 1.06, -0.56), 0.035, chrome, g); add(g, cylX(0.03, 0.56, chrome, 0, 1.06, -0.56), 0.2);
  for (const s of [-1, 1]) add(g, pose(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.14, 10).rotateZ(Math.PI / 2), toon(0x20202c)), s * 0.25, 1.06, -0.56), 0.1);
  tube(V(0, 0.18, 0.47), V(0, 1.75, 0.55), 0.012, toon(0xf3f0ff), g, 0.4);
  const flagShape = new T.Shape(); flagShape.moveTo(0, 0); flagShape.lineTo(0, -0.26); flagShape.lineTo(0.45, -0.13); flagShape.lineTo(0, 0);
  const flag = new T.Group(); flag.position.set(0, 1.75, 0.55); const fm = new T.Mesh(new T.ShapeGeometry(flagShape), toon(0xe3192b, { side: T.DoubleSide })); fm.rotation.y = Math.PI / 2; flag.add(fm); g.add(flag);
  for (const z of [-0.5, 0.5]) W.push(at(g, wheel(0.12, 0.07, { rim: 0xff7a1f }), 0, 0.12, z));
  return { g, W, rider: 'kurier', anim: (t) => { flag.rotation.y = Math.PI + Math.sin(t * 10) * 0.25; },
    pose: (t) => { const k = (t * 1.1) % 1, push = k < 0.45, u = push ? k / 0.45 : (k - 0.45) / 0.55;
      const kick = push ? V(0.17, 0.05, -0.25 + u * 0.85) : V(0.17, 0.05 + Math.sin(u * Math.PI) * 0.28, 0.6 - u * 0.85);
      return { hip: V(0, 1.02 - (push ? Math.sin(u * Math.PI) * 0.06 : 0), 0.08), lean: 0.22, hands: [V(-0.25, 1.06, -0.56), V(0.25, 1.06, -0.56)], feet: [V(-0.07, 0.22, -0.12), kick], look: 0, nod: 0.05 }; } };
}
function hoverRoller() {
  const g = new T.Group(), W = [], board = new T.Group(); g.add(board);
  add(board, pose(box(0.52, 0.09, 1.2, toon(0x24203a)), 0, 0, 0), 0.06); for (const s of [-1, 1]) board.add(pose(box(0.02, 0.03, 1.2, glowM(0xff2e9a)), s * 0.27, 0, 0));
  board.add(pose(box(0.4, 0.01, 0.9, toon(0x3a3458)), 0, 0.05, 0));
  for (const z of [-0.38, 0.38]) { add(board, pose(new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.06, 18), toon(0x3a3458)), 0, -0.07, z), 0.08); board.add(pose(new T.Mesh(new T.CircleGeometry(0.15, 18), glowM(0xff2e9a)), 0, -0.105, z, Math.PI / 2)); }
  const under = at(g, sprite(0xff2e9a, 2.0, 1.4, 0.7), 0, -0.05, 0);
  tube(V(0, 0.04, -0.5), V(0, 1.0, -0.6), 0.04, toon(0x3a3458), board); add(board, pose(box(0.6, 0.06, 0.08, toon(0x3a3458)), 0, 1.0, -0.6), 0.1); for (const s of [-1, 1]) board.add(pose(box(0.1, 0.07, 0.09, glowM(0x48e8ff)), s * 0.32, 1.0, -0.6));
  return { g, W, rider: 'wurm', anim: (t) => { const y = 0.42 + Math.sin(t * 3) * 0.05; board.position.y = y; under.position.y = 0.02; under.material.opacity = 0.55 + Math.sin(t * 9) * 0.15; },
    pose: (t) => { const y = 0.42 + Math.sin(t * 3) * 0.05; return { hip: V(0, y + 0.55, 0.12), lean: 0.12, hands: [V(-0.27, y + 1.0, -0.6), V(0.27, y + 1.0, -0.6)], feet: [], tailEnd: V(0, -0.5, 0.25), nod: Math.sin(t * 7) * 0.12, look: Math.sin(t * 2) * 0.15 }; } };
}

// ---------- Motorräder ----------
function cafeRacer() {
  const g = new T.Group(), W = [], red = toon(0xc0182a), frame = toon(0x20202c);
  for (const [z, r] of [[-0.78, 0.36], [0.72, 0.36]]) W.push(at(g, wheel(r, 0.14, { spokes: 12, rim: 0xd8dce8 }), 0, r, z));
  tube(V(0, 0.42, 0.72), V(0, 0.55, 0.1), 0.04, frame, g); tube(V(0, 0.75, -0.48), V(0, 0.4, 0.1), 0.045, frame, g); tube(V(0, 0.78, -0.48), V(0, 0.85, 0.5), 0.04, frame, g);
  for (const s of [-1, 1]) tube(V(s * 0.1, 0.36, -0.78), V(s * 0.1, 1.0, -0.55), 0.03, chrome, g);
  add(g, scl(pose(ball(0.24, red), 0, 0.88, -0.18), 0.9, 0.7, 1.55), 0.05);
  g.add(pose(box(0.06, 0.02, 0.62, toon(0xf3f0ff)), 0, 1.04, -0.18));
  add(g, pose(box(0.3, 0.32, 0.38, dark), 0, 0.46, -0.02), 0.06); for (let i = 0; i < 4; i++) g.add(pose(box(0.34, 0.02, 0.4, chrome), 0, 0.36 + i * 0.07, -0.02));
  for (const s of [-1, 1]) add(g, pose(new T.Mesh(new T.CylinderGeometry(0.06, 0.04, 0.95, 10).rotateX(Math.PI / 2 - 0.1), chrome), s * 0.18, 0.38, 0.45), 0.1);
  add(g, pose(box(0.28, 0.09, 0.42, toon(0x2a2026)), 0, 0.9, 0.3), 0.06); add(g, scl(pose(ball(0.17, red), 0, 0.96, 0.58), 1, 0.6, 1), 0.06);
  add(g, pose(new T.Mesh(new T.CylinderGeometry(0.13, 0.15, 0.16, 18).rotateX(Math.PI / 2), chrome), 0, 0.98, -0.72), 0.08);
  g.add(pose(new T.Mesh(new T.CircleGeometry(0.11, 18), glowM(0xfff2b0)), 0, 0.98, -0.805, 0, Math.PI, 0)); at(g, sprite(0xfff2b0, 1, 1, 0.5), 0, 0.98, -0.86);
  for (const s of [-1, 1]) tube(V(s * 0.1, 0.97, -0.55), V(s * 0.32, 0.93, -0.5), 0.025, chrome, g);
  add(g, pose(decal(numTex('3', '#f3f0ff', '#c0182a'), 0.3, 0, 0, 0, 0), 0.15, 0.62, 0.6, 0, Math.PI / 2, 0), 0);
  return { g, W, rider: 'rocker', pose: (t) => ({ hip: V(0, 1.0, 0.3), lean: 0.78, hands: [V(-0.32, 0.95, -0.5), V(0.32, 0.95, -0.5)], feet: [V(-0.24, 0.44, 0.12), V(0.24, 0.44, 0.12)], nod: -0.25 }) };
}
function lichtrad() {
  const g = new T.Group(), W = [], body = toon(0x1a1730, { emissive: 0x0a0818 });
  for (const [z, r] of [[-0.85, 0.42], [0.85, 0.42]]) W.push(at(g, wheel(r, 0.22, { disc: true, rim: 0x48e8ff, rimGlow: true }), 0, r, z));
  for (const w of W) w.add(new T.Mesh(new T.TorusGeometry(0.43, 0.025, 6, 32).rotateY(Math.PI / 2), glowM(0x48e8ff)));
  add(g, scl(pose(ball(0.36, body), 0, 0.72, 0), 0.75, 0.8, 3.1), 0.03);
  add(g, scl(pose(ball(0.3, body), 0, 0.62, -0.85), 0.6, 0.75, 0.9), 0.05); add(g, scl(pose(ball(0.3, body), 0, 0.62, 0.85), 0.6, 0.75, 0.9), 0.05);
  for (const s of [-1, 1]) { const ln = new T.Mesh(new T.TorusGeometry(1.05, 0.018, 6, 40, Math.PI), glowM(0x48e8ff)); ln.scale.set(1, 0.28, 1); ln.rotation.set(0, Math.PI / 2, 0); ln.position.set(s * 0.275, 0.7, 0); g.add(ln); }
  const sc = new T.Mesh(new T.SphereGeometry(0.26, 16, 10, 0, TAU, 0, Math.PI / 2), glass(0x48e8ff, 0.4)); sc.position.set(0, 0.92, -0.62); sc.scale.set(0.9, 0.7, 1.4); sc.rotation.x = -0.35; g.add(sc);
  g.add(pose(box(0.4, 0.04, 0.03, glowM(0xff2e9a)), 0, 0.78, 1.17)); at(g, sprite(0xff2e9a, 1.2, 0.5, 0.6), 0, 0.78, 1.25);
  g.add(pose(box(0.3, 0.05, 0.03, glowM(0xf3f0ff)), 0, 0.82, -1.14)); at(g, sprite(0xf3f0ff, 1.4, 0.7, 0.55), 0, 0.82, -1.2);
  at(g, sprite(0x48e8ff, 3.2, 0.6, 0.35), 0, 0.03, 0);
  return { g, W, rider: 'neon', pose: (t) => ({ hip: V(0, 1.05, 0.38), lean: 1.12, hands: [V(-0.24, 0.98, -0.48), V(0.24, 0.98, -0.48)], feet: [V(-0.22, 0.58, 0.55), V(0.22, 0.58, 0.55)], nod: -0.55 }) };
}

// ---------- Düsenjets ----------
function propeller() {
  const g = new T.Group(), W = [], yel = toon(0xffd21f), teal = toon(0x12c9b5);
  add(g, pose(new T.Mesh(new T.CylinderGeometry(0.16, 0.42, 3.0, 18).rotateX(Math.PI / 2), yel), 0, 0.82, 0.3), 0.04);
  add(g, pose(new T.Mesh(new T.CylinderGeometry(0.46, 0.44, 0.34, 20, 1, true).rotateX(Math.PI / 2), toon(0x20202c, { side: T.DoubleSide })), 0, 0.82, -1.27), 0.05);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(g, pose(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.2, 8).rotateX(Math.PI / 2), chrome), Math.cos(a) * 0.3, 0.82 + Math.sin(a) * 0.3, -1.3), 0.1); }
  add(g, pose(new T.Mesh(new T.ConeGeometry(0.14, 0.3, 14).rotateX(-Math.PI / 2), toon(0xe3192b)), 0, 0.82, -1.55), 0.08);
  const prop = new T.Group(); prop.position.set(0, 0.82, -1.5); g.add(prop);
  for (const s of [0, Math.PI]) { const b = box(0.12, 0.8, 0.03, toon(0x5a3a22)); b.position.y = 0.4; const pv = new T.Group(); pv.rotation.z = s; add(pv, b, 0.08); prop.add(pv); }
  const blur = new T.Mesh(new T.CircleGeometry(0.85, 28), basic(0xffffff, { transparent: true, opacity: 0.12, depthWrite: false })); blur.position.set(0, 0.82, -1.52); blur.rotation.y = Math.PI; g.add(blur);
  add(g, pose(box(3.5, 0.07, 0.75, yel), 0, 0.55, -0.35), 0.05); for (const s of [-1, 1]) add(g, pose(box(0.5, 0.07, 0.72, teal), s * 1.52, 0.555, -0.35), 0.05);
  for (const s of [-1, 1]) g.add(pose(decal(roundel(['#12c9b5', '#ffffff', '#ff2e9a']), 0.55, 0, 0, 0, 0), s * 1.05, 0.595, -0.35, -Math.PI / 2, 0, 0));
  add(g, pose(box(1.3, 0.05, 0.38, yel), 0, 0.95, 1.65), 0.06); add(g, pose(box(0.05, 0.55, 0.45, teal), 0, 1.2, 1.68), 0.06);
  g.add(pose(decal(numTex('5', '#ffffff', '#12c9b5'), 0.5, 0, 0, 0, 0), 0.31, 0.8, 0.35, 0, Math.PI / 2, 0)); g.add(pose(decal(numTex('5', '#ffffff', '#12c9b5'), 0.5, 0, 0, 0, 0), -0.31, 0.8, 0.35, 0, -Math.PI / 2, 0));
  add(g, pose(new T.Mesh(new T.TorusGeometry(0.3, 0.05, 8, 20), toon(0x5a3a22)), 0, 1.14, 0.1, Math.PI / 2), 0.08);
  const ws = new T.Mesh(new T.PlaneGeometry(0.5, 0.22), glass(0xbfefff, 0.5)); ws.position.set(0, 1.25, -0.26); ws.rotation.x = -0.4; g.add(ws);
  for (const s of [-1, 1]) { tube(V(s * 0.25, 0.6, -0.55), V(s * 0.62, 0.2, -0.6), 0.035, toon(0x20202c), g); W.push(at(g, wheel(0.2, 0.1, { rim: 0xe3192b }), s * 0.66, 0.2, -0.6)); }
  W.push(at(g, wheel(0.08, 0.05, {}), 0, 0.08, 1.75)); tube(V(0, 0.65, 1.6), V(0, 0.1, 1.75), 0.02, toon(0x20202c), g);
  return { g, W, rider: 'flieger', anim: (t, dt) => { prop.rotation.z += dt * 40; },
    pose: (t) => ({ hip: V(0, 0.78, 0.18), lean: 0.05, hands: [V(-0.06, 0.92, -0.22), V(0.06, 0.92, -0.22)], feet: [V(-0.14, 0.45, -0.6), V(0.14, 0.45, -0.6)], wind: 1.4 }) };
}
function duesenpfeil() {
  const g = new T.Group(), W = [], pink = toon(0xff2e9a), white = toon(0xf3f0ff), wings = [];
  add(g, scl(pose(ball(0.68, pink), 0, 0.85, 0), 0.85, 0.7, 1.75), 0.04);
  add(g, scl(pose(ball(0.42, white), 0, 0.85, -0.85), 0.8, 0.6, 0.9), 0.05);
  const dome = new T.Mesh(new T.SphereGeometry(0.55, 20, 12, 0, TAU, 0, Math.PI / 2), glass(0x48e8ff, 0.3)); dome.position.set(0, 1.15, -0.1); dome.scale.set(0.95, 1.3, 1.3); g.add(dome);
  const fl = [];
  for (const s of [-1, 1]) {
    add(g, pose(new T.Mesh(new T.CylinderGeometry(0.24, 0.2, 1.1, 16).rotateX(Math.PI / 2), toon(0x3a3458)), s * 0.52, 0.66, 0.75), 0.05);
    g.add(pose(new T.Mesh(new T.CircleGeometry(0.17, 16), glowM(0xffd21f)), s * 0.52, 0.66, 1.31));
    const f = new T.Mesh(new T.ConeGeometry(0.17, 1.1, 14).rotateX(Math.PI / 2), basic(0xff8a1f, { transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, fog: false })); f.position.set(s * 0.52, 0.66, 1.88); f.rotation.y = Math.PI; g.add(f); fl.push(f);
    at(g, sprite(0xff8a1f, 1.2, 1.2, 0.6), s * 0.52, 0.66, 1.5);
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(1.35, 0.55); sh.lineTo(1.35, 0.95); sh.lineTo(0, 0.85); sh.lineTo(0, 0);
    const wg = new T.Group(); wg.position.set(s * 0.45, 0.75, -0.2); const wm = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), toon(0xf3f0ff, { side: T.DoubleSide })); wm.rotation.x = Math.PI / 2; wm.scale.x = s; add(wg, wm, 0.06);
    wg.add(pose(box(0.06, 0.02, 0.4, glowM(0x48e8ff)), s * 1.3, 0.01, 0.55)); g.add(wg); wings.push(wg);
  }
  add(g, pose(box(0.06, 0.5, 0.5, white), 0, 1.25, 1.0, -0.4), 0.06);
  for (const [x, z] of [[0, -1.0], [-0.45, 0.4], [0.45, 0.4]]) W.push(at(g, wheel(0.17, 0.1, { rim: 0xff2e9a }), x, 0.17, z));
  return { g, W, rider: 'neon', anim: (t) => { const fold = Math.max(0, Math.sin(t * 0.8)) * 0.6; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * fold; }); fl.forEach(f => f.scale.set(1, 1, 0.8 + Math.random() * 0.5)); },
    pose: (t) => ({ hip: V(0, 0.74, 0.0), lean: 0.3, hands: [V(-0.2, 0.98, -0.5), V(0.2, 0.98, -0.5)], feet: [V(-0.15, 0.55, -0.82), V(0.15, 0.55, -0.82)] }) };
}

// ---------- Ergänzungen ----------
function seifenkiste() {
  const g = new T.Group(), W = [];
  add(g, pose(box(0.8, 0.42, 1.55, toon(0xffffff, { map: planks })), 0, 0.52, 0.12), 0.05);
  add(g, scl(pose(new T.Mesh(new T.CylinderGeometry(0.01, 0.4, 0.55, 4, 1).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4), toon(0xffffff, { map: planks })), 0, 0.5, -0.9), 1.4, 0.75, 1), 0.05);
  g.add(pose(new T.Mesh(new T.PlaneGeometry(0.7, 1.0), toon(0x2a1a10)), 0, 0.735, 0.15, -Math.PI / 2));
  for (const s of [-1, 1]) g.add(pose(decal(numTex('7', '#ffd21f', '#e3192b'), 0.36, 0, 0, 0, 0), s * 0.405, 0.52, 0.15, 0, s * Math.PI / 2, 0));
  for (const [x, z] of [[-0.58, -0.72], [0.58, -0.72], [-0.58, 0.72], [0.58, 0.72]]) W.push(at(g, wheel(0.28, 0.06, { spokes: 10, rim: 0xf3f0ff, white: false }), x, 0.28, z));
  for (const z of [-0.72, 0.72]) tube(V(-0.58, 0.28, z), V(0.58, 0.28, z), 0.025, toon(0x3a2a1a), g);
  const rope = [-1, 1].map(s => { const m = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 5), toon(0xd8c8a0)); g.add(m); return m; });
  add(g, pose(box(0.06, 0.4, 0.5, toon(0xe3192b)), 0, 0.98, 0.8), 0.06); g.add(pose(box(0.02, 0.03, 0.5, toon(0xffd21f)), 0, 1.0, 0.8));
  return { g, W, rider: 'hanna', anim: () => { rope.forEach((m, i) => link(m, V((i ? 1 : -1) * 0.5, 0.3, -0.72), V((i ? 1 : -1) * 0.2, 0.86, -0.3))); },
    pose: (t) => ({ hip: V(0, 0.78, 0.38), lean: 0.1, hands: [V(-0.2, 0.86, -0.3), V(0.2, 0.86, -0.3)], feet: [V(-0.18, 0.78, -0.72), V(0.18, 0.78, -0.72)], wind: 1 }) };
}
function oldtimer() {
  const g = new T.Group(), W = [], blue = toon(0x3a78b8);
  add(g, pose(new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 2.3, 22).rotateX(Math.PI / 2), blue), 0, 0.62, 0.05), 0.04);
  add(g, scl(pose(ball(0.4, blue), 0, 0.62, -1.1), 1, 1, 1.1), 0.04); add(g, pose(new T.Mesh(new T.ConeGeometry(0.4, 0.9, 22).rotateX(Math.PI / 2), blue), 0, 0.62, 1.65), 0.04);
  g.add(pose(new T.Mesh(new T.CircleGeometry(0.22, 18), toon(0x20202c)), 0, 0.62, -1.535, 0, Math.PI, 0)); for (let i = -3; i <= 3; i++) g.add(pose(box(0.015, 0.4, 0.02, chrome), i * 0.055, 0.62, -1.54));
  for (const s of [-1, 1]) g.add(pose(decal(numTex('12'), 0.5, 0, 0, 0, 0), s * 0.405, 0.65, 0.55, 0, s * Math.PI / 2, 0));
  for (let i = 0; i < 3; i++) add(g, pose(new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.4, 8).rotateX(Math.PI / 2), chrome), 0.43, 0.4 + i * 0.09, -0.15), 0.12);
  add(g, pose(new T.Mesh(new T.TorusGeometry(0.3, 0.06, 8, 20), toon(0x20202c)), 0, 0.98, 0.12, Math.PI / 2), 0.08);
  const ws = new T.Mesh(new T.PlaneGeometry(0.46, 0.2), glass(0xbfefff, 0.55)); ws.position.set(0, 1.14, -0.24); ws.rotation.x = -0.25; g.add(ws);
  add(g, pose(new T.Mesh(new T.TorusGeometry(0.15, 0.02, 6, 18), toon(0x3a2a1a)), 0, 1.04, -0.15, -1.0), 0.15);
  for (const [z, r] of [[-0.88, 0.4], [0.82, 0.4]]) for (const s of [-1, 1]) { W.push(at(g, wheel(r, 0.13, { spokes: 16, rim: 0xd8dce8 }), s * 0.64, r, z)); tube(V(s * 0.3, 0.55, z), V(s * 0.62, r, z), 0.025, chrome, g); }
  return { g, W, rider: 'flieger', pose: (t) => ({ hip: V(0, 0.68, 0.32), lean: 0.12, hands: [V(-0.13, 1.03, -0.12), V(0.13, 1.05, -0.17)], feet: [V(-0.15, 0.4, -0.55), V(0.15, 0.4, -0.55)], wind: 1.2 }) };
}
function mondbuggy() {
  const g = new T.Group(), W = [], fr = toon(0xd8dce8), or = toon(0xff8a1f);
  const P = (x, y, z) => V(x, y, z);
  for (const s of [-1, 1]) { tube(P(s * 0.5, 0.5, -0.9), P(s * 0.5, 0.5, 0.9), 0.04, fr, g); tube(P(s * 0.5, 0.5, -0.4), P(s * 0.45, 1.15, -0.2), 0.035, fr, g); tube(P(s * 0.5, 0.5, 0.5), P(s * 0.45, 1.15, 0.4), 0.035, fr, g); tube(P(s * 0.45, 1.15, -0.2), P(s * 0.45, 1.15, 0.4), 0.035, or, g); }
  for (const z of [-0.9, 0.9, -0.4, 0.5]) tube(P(-0.5, 0.5, z), P(0.5, 0.5, z), 0.035, fr, g); tube(P(-0.45, 1.15, -0.2), P(0.45, 1.15, -0.2), 0.035, or, g);
  add(g, pose(box(0.9, 0.04, 1.6, toon(0x5a5a6a)), 0, 0.48, 0), 0.05);
  add(g, pose(box(0.42, 0.1, 0.42, or), 0, 0.72, 0.18), 0.06); add(g, pose(box(0.42, 0.5, 0.08, or), 0, 0.95, 0.4, 0.15), 0.06);
  tube(P(0, 0.5, -0.5), P(0, 1.0, -0.42), 0.03, fr, g); add(g, pose(box(0.4, 0.05, 0.05, or), 0, 1.0, -0.42), 0.12);
  tube(P(-0.35, 0.5, 0.85), P(-0.35, 1.9, 0.85), 0.018, fr, g, 0.4); const dish = new T.Mesh(new T.SphereGeometry(0.28, 16, 8, 0, TAU, 0, Math.PI * 0.35), toon(0xf3f0ff, { side: T.DoubleSide })); dish.position.set(-0.35, 1.9, 0.85); dish.rotation.x = -2.3; add(g, dish, 0.05);
  const sp = new T.Group(); sp.position.set(0.25, 1.2, 0.85); sp.rotation.x = -0.6; add(sp, box(0.6, 0.03, 0.5, basic(0xffffff, { map: solar })), 0.08); g.add(sp); tube(P(0.25, 0.5, 0.85), P(0.25, 1.18, 0.85), 0.02, fr, g);
  const blink = glowM(0xff2e9a); g.add(pose(ball(0.05, blink), -0.35, 1.97, 0.85));
  for (const [x, z] of [[-0.72, -0.75], [0.72, -0.75], [-0.72, 0.75], [0.72, 0.75]]) W.push(at(g, wheel(0.42, 0.34, { wire: true }), x, 0.42, z));
  return { g, W, rider: 'astro', anim: (t) => { blink.color.setHSL(0.9, 1, 0.3 + 0.4 * (Math.sin(t * 6) > 0 ? 1 : 0)); dish.rotation.z = t * 0.6; },
    pose: (t) => ({ hip: V(0, 0.98, 0.18), lean: 0.05, hands: [V(-0.17, 1.0, -0.42), V(0.17, 1.0, -0.42)], feet: [V(-0.18, 0.56, -0.5), V(0.18, 0.56, -0.5)], mood: 'happy' }) };
}
function kugelkapsel() {
  const g = new T.Group(), W = [], roll = new T.Group(); roll.position.y = 1.05; g.add(roll);
  const sph = new T.Mesh(new T.SphereGeometry(1.05, 32, 20), glass(0xbfefff, 0.16)); roll.add(sph);
  for (const [rx, rz, c] of [[0, 0, 0x48e8ff], [Math.PI / 2, 0, 0xff2e9a], [0, Math.PI / 2, 0x48e8ff]]) { const r = new T.Mesh(new T.TorusGeometry(1.05, 0.035, 8, 48), glowM(c)); r.rotation.set(rx, Math.PI / 2, rz); roll.add(r); }
  const ring = new T.Mesh(new T.TorusGeometry(1.06, 0.07, 8, 48).rotateY(Math.PI / 2), toon(0x3a3458)); ring.position.y = 1.05; add(g, ring, 0.05);
  add(g, pose(box(0.5, 0.1, 0.5, toon(0x3a3458)), 0, 0.62, 0.12), 0.06); add(g, pose(box(0.5, 0.55, 0.08, toon(0x3a3458)), 0, 0.88, 0.38, 0.1), 0.06);
  for (const s of [-1, 1]) { tube(V(s * 0.5, 0.62, 0.1), V(s * 1.0, 1.05, 0), 0.03, toon(0x3a3458), g); tube(V(s * 0.25, 0.62, -0.2), V(s * 0.25, 0.95, -0.35), 0.025, toon(0x5a5a6a), g); g.add(pose(ball(0.05, glowM(0x48e8ff)), s * 0.25, 0.97, -0.36)); }
  at(g, sprite(0x48e8ff, 2.6, 0.6, 0.4), 0, 0.04, 0);
  return { g, W, rider: 'robo', anim: (t, dt, v) => { roll.rotation.x -= v * dt / 1.05; },
    pose: (t) => ({ hip: V(0, 0.72, 0.15), lean: 0.08, hands: [V(-0.25, 0.97, -0.36), V(0.25, 0.97, -0.36)], feet: [V(-0.16, 0.3, -0.35), V(0.16, 0.3, -0.35)], mood: Math.sin(t * 0.7) > 0.3 ? 'cheer' : 'happy' }) };
}

export const FAHRZEUGE = [
  { id: 'dolce', name: 'Dolce', art: 'Motorroller', stil: 'klassisch', build: () => roller(false), v: 10, d: 'Runder Roller der 60er in Pastellmint mit Chromspiegeln, Rundscheinwerfer und Weidenkorb. Talent: wendig, das Schild hält länger. Schwäche: langsam auf der Geraden.' },
  { id: 'neonroller', name: 'Neon-Roller', art: 'Motorroller', stil: 'futuristisch', build: () => roller(true), v: 12, d: 'Dieselbe Rollerform, aber durchsichtig mit leuchtenden Kanten und Lichtringen statt Reifen. Talent: ruhige Aufgaben belohnen stärker. Sonst mittlere Werte.' },
  { id: 'kickflitzer', name: 'Kickflitzer', art: 'Stehroller', stil: 'klassisch', build: kickflitzer, v: 7, cam: 3.6, d: 'Tretroller mit Wimpel. Der Fahrer stößt sich sichtbar ab, im Spiel im Takt deiner Kadenz. Talent: Kadenz-Aufgabe zählt doppelt. Schwäche: kaum Windschatten, wird leicht geschubst.' },
  { id: 'hoverroller', name: 'Hoverboard-Roller', art: 'Stehroller', stil: 'futuristisch', build: hoverRoller, v: 10, d: 'Schwebendes Brett mit Lenkstange, leuchtender Unterseite und zwei Düsen. Talent: Bodenwellen stören nicht, sehr gute Lenkung. Schwäche: mäßiger Antritt.' },
  { id: 'cafe', name: 'Café Racer', art: 'Motorrad', stil: 'klassisch', build: cafeRacer, v: 15, d: 'Schmales Motorrad der 70er mit Speichenrädern, Rundscheinwerfer, Höckersitz und Chromauspuff. Talent: sehr schnell auf der Geraden, legt sich in Kurven. Schwäche: träge am Start.' },
  { id: 'lichtrad', name: 'Lichtrad', art: 'Motorrad', stil: 'futuristisch', build: lichtrad, v: 17, d: 'Vollverkleidetes Motorrad mit Lichtkante und leuchtenden Radscheiben, der Fahrer liegt fast flach. Talent: zweithöchste Endgeschwindigkeit. Schwäche: wenig Halt in engen Kurven.' },
  { id: 'propeller', name: 'Propellerflitzer', art: 'Düsenjet', stil: 'klassisch', build: propeller, v: 13, cam: 5.3, d: 'Kleiner Rennflieger mit Sternmotor, Holzpropeller, Fahrwerk und Rondellen in Fantasiefarben. Talent: der Boost hebt kurz ab und springt über Wellen. Schwäche: ohne Boost träge.' },
  { id: 'duesenpfeil', name: 'Düsenpfeil', art: 'Düsenjet', stil: 'futuristisch', build: duesenpfeil, v: 16, cam: 4.8, d: 'Dicker Comic-Jet auf Rädern mit Glaskuppel und zwei Düsen; die Flügel klappen ein und aus. Talent: Sprint-Aufgabe gibt den stärksten Boost. Schwäche: schlechteste Kurvenlage.' },
  { id: 'seifenkiste', name: 'Seifenkiste', art: 'Ergänzung', stil: 'klassisch', build: seifenkiste, v: 9, d: 'Holzkiste mit Kinderwagenrädern, Seillenkung und aufgemalter Nummer. Talent: zieht am meisten Nutzen aus dem Windschatten. Schwäche: schwach am Berg.' },
  { id: 'oldtimer', name: 'Oldtimer-Rennwagen', art: 'Ergänzung', stil: 'klassisch', build: oldtimer, v: 13, cam: 4.6, d: 'Zigarrenform mit Speichenrädern, Kühlergrill, Auspuffrohren und Startnummer im Kreis. Ausgeglichen wie der Wattbuggy, für Einsteiger mit Stil.' },
  { id: 'mondbuggy', name: 'Mondbuggy', art: 'Ergänzung', stil: 'futuristisch', build: mondbuggy, v: 8, d: 'Offener Rohrrahmen, Drahtgitterräder, Antennenschüssel und Solarpaneel. Talent: stark am Berg, weite Sprünge. Schwäche: langsam auf der Geraden.' },
  { id: 'kugelkapsel', name: 'Kugelkapsel', art: 'Ergänzung', stil: 'futuristisch', build: kugelkapsel, v: 10, d: 'Der Fahrer sitzt ruhig in einer rollenden Glaskugel mit Leuchtringen. Talent: Rempler bremsen nicht, man prallt ab. Schwäche: schwer zu lenken.' }
];
