// Avatare für die neuen Fahrzeug-Entwürfe (Kevin, 08.12.2026: „neue avatare und fahrzeuge … einige futuristisch, einige klassisch“).
// Jeder Avatar ist eine Gliederfigur im Spielstil (Toon-Material, Tusche-Kontur). Arme und Beine werden jedes Bild neu zwischen Gelenkpunkten
// ausgerichtet, damit dieselbe Figur sitzen, liegen, stehen, treten und Gesten machen kann.
import { toon, glowy, inked, box, ball, INK, link, V, M } from '../party/vehicles.js';
const T = window.THREE;
export const TAU = Math.PI * 2;
export const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
export const glowM = c => basic(c, { fog: false });
export const add = (g, m, ink = 0.06) => (ink ? inked(g, m, ink) : (g.add(m), m));
// Lage setzen, bevor die Kontur kopiert wird (inked übernimmt Position und Drehung nur einmal)
export const pose = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

// Glied (Arm, Bein) mit Tusche-Kontur, wird per link() zwischen zwei Punkte gelegt
function limb(r, mat) {
  const g = new T.Group(), geo = new T.CylinderGeometry(r, r, 1, 8);
  const ink = new T.Mesh(geo, INK); ink.scale.set(1.35, 1, 1.35); g.add(ink, new T.Mesh(geo, mat)); return g;
}
// Gelenk zwischen a und b bei Gliedlänge L; hint zeigt, wohin das Gelenk ausweicht (Knie nach vorn, Ellbogen nach außen unten)
function bend(a, b, L, hint) {
  const d = b.clone().sub(a); let len = d.length();
  if (len > L * 0.995) { b = a.clone().addScaledVector(d, L * 0.995 / len); len = L * 0.995; }
  const n = d.clone().normalize(), p = hint.clone().sub(n.clone().multiplyScalar(hint.dot(n))).normalize();
  const h = Math.sqrt(Math.max(0, (L / 2) ** 2 - (len / 2) ** 2));
  return { j: a.clone().lerp(b, 0.5).addScaledVector(p, h), end: b };
}

// ---------- Gesichter und Köpfe ----------
const SKIN = 0xffd2a8, EYE = 0x140c22;
function face(h, o = {}) {
  add(h, ball(0.22, toon(o.skin || SKIN), 0, 0.2, 0), 0.05);
  for (const s of [-1, 1]) { h.add(ball(0.032, basic(EYE), s * 0.085, 0.23, -0.19)); h.add(ball(0.012, basic(0xffffff), s * 0.085 + 0.01, 0.245, -0.215)); }
  h.add(ball(0.03, toon(0xf0a080), 0, 0.18, -0.215));
  const sm = new T.Mesh(new T.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), basic(0x7a2030)); sm.position.set(0, 0.11, -0.2); sm.rotation.z = Math.PI; h.add(sm);
  if (o.cheeks) for (const s of [-1, 1]) h.add(ball(0.035, basic(0xff9aa8, { transparent: true, opacity: 0.6 }), s * 0.14, 0.15, -0.16, 1, 0.6, 0.4));
}
function goggles(h, y, z, col, glass = 0x8fe9ff, r = 0.07) {
  for (const s of [-1, 1]) { const ring = new T.Mesh(new T.TorusGeometry(r, 0.022, 6, 16), toon(col)); ring.position.set(s * 0.09, y, z); h.add(ring);
    const gl = new T.Mesh(new T.CircleGeometry(r, 16), toon(glass, { emissive: 0x0a3a55, transparent: true, opacity: 0.85 })); gl.position.set(s * 0.09, y, z - 0.005); gl.rotation.y = Math.PI; h.add(gl); }
}
const halfSphere = (r, mat, tl = Math.PI / 2) => new T.Mesh(new T.SphereGeometry(r, 18, 12, 0, TAU, 0, tl), mat);

// Robo: Bildschirmgesicht mit Stimmungen
const roboFaces = {};
function roboFace(kind) {
  if (roboFaces[kind]) return roboFaces[kind];
  return (roboFaces[kind] = canvasTex(128, 96, (x, w, h) => {
    x.fillStyle = '#071018'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#48e8ff'; x.lineWidth = 8; x.lineCap = 'round';
    const eye = (cx) => { if (kind === 'happy' || kind === 'cheer') { x.beginPath(); x.arc(cx, 44, 13, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } else if (kind === 'sweat') { x.beginPath(); x.moveTo(cx - 12, 36); x.lineTo(cx + 12, 44); x.stroke(); } else { x.beginPath(); x.arc(cx, 40, 10, 0, TAU); x.fill(); } };
    eye(40); eye(88);
    x.beginPath(); if (kind === 'sweat') { x.moveTo(44, 72); x.lineTo(56, 66); x.lineTo(68, 72); x.lineTo(80, 66); } else { x.arc(64, 60, kind === 'cheer' ? 20 : 16, 0.15 * Math.PI, 0.85 * Math.PI); } x.stroke();
    if (kind === 'sweat') { x.fillStyle = '#7fd0ff'; x.beginPath(); x.arc(112, 30, 7, 0, TAU); x.fill(); }
  }));
}

// ---------- Avatar-Steckbriefe ----------
// s: Anzug, t: Zierfarbe, gl: Handschuhe, boot: Schuhe, head(h, A, parts): Kopf, torso(tg, A, parts): Extras am Oberkörper, flutter: wehende Teile
export const AVATARE = {
  hanna: { name: 'Hanna Halstuch', stil: 'klassisch', d: 'Pilz-Helm in Rosa, große runde Brille, rotes Halstuch, das im Fahrtwind weht. Passt zu Dolce und Seifenkiste.',
    s: 0x9fe3c8, t: 0xff6f7a, gl: 0xf3f0ff, boot: 0x5a3a2a,
    head(h, A, P) { face(h, { cheeks: true });
      for (const s of [-1, 1]) add(h, ball(0.11, toon(0x7a4a2a), s * 0.17, 0.12, 0.04, 0.8, 1.2, 1), 0.04);
      const hm = halfSphere(0.27, toon(0xffb3c8)); hm.position.y = 0.25; hm.scale.set(1, 0.85, 1); add(h, hm, 0.05);
      const brim = new T.Mesh(new T.TorusGeometry(0.27, 0.035, 6, 24), toon(0xffb3c8)); brim.rotation.x = Math.PI / 2; brim.position.y = 0.25; add(h, brim, 0.08);
      h.add(ball(0.04, basic(0xffffff), 0.1, 0.42, -0.12)); h.add(ball(0.03, basic(0xffffff), -0.06, 0.45, -0.15));
      goggles(h, 0.23, -0.215, 0xd4a020, 0xbfefff, 0.075); },
    torso(tg, A, P) { add(tg, pose(new T.Mesh(new T.TorusGeometry(0.15, 0.06, 8, 16), toon(0xe3192b)), 0, 0.66, 0, Math.PI / 2), 0.08);
      P.flutter = [0, 1].map(i => { const f = new T.Group(); f.position.set(0.06 - i * 0.12, 0.66, 0.14); const m = box(0.09, 0.03, 0.42, toon(0xe3192b), 0, 0, 0.2); inked(f, m, 0.1); tg.add(f); return f; }); } },
  flieger: { name: 'Der Flieger', stil: 'klassisch', d: 'Lederhaube mit Ohrenklappen, Fliegerbrille auf der Stirn, Schnauzbart und langer weißer Schal. Passt zu Propellerflitzer und Oldtimer.',
    s: 0x6a4a32, t: 0xd8b070, gl: 0x4a3020, boot: 0x2a1a12,
    head(h, A, P) { face(h);
      const cap = new T.Mesh(new T.SphereGeometry(0.245, 18, 12, 0, TAU, 0, Math.PI * 0.62), toon(0x5a3a22)); cap.position.y = 0.21; cap.rotation.x = 0.25; add(h, cap, 0.05);
      for (const s of [-1, 1]) add(h, box(0.05, 0.16, 0.12, toon(0x5a3a22), s * 0.225, 0.13, 0.02), 0.06);
      goggles(h, 0.36, -0.17, 0x8a8a9a, 0x9fd8ff, 0.065); h.children.slice(-4).forEach(m => { m.rotation.x = -0.6; });
      for (const s of [-1, 1]) add(h, ball(0.05, toon(0x3a2212), s * 0.05, 0.145, -0.205, 1.4, 0.55, 0.6), 0.04); },
    torso(tg, A, P) { add(tg, box(0.56, 0.05, 0.32, toon(0xd8b070), 0, 0.5, 0), 0.06);
      const n = new T.Mesh(new T.TorusGeometry(0.15, 0.065, 8, 16), toon(0xf6f2ea)); n.rotation.x = Math.PI / 2; n.position.y = 0.66; add(tg, n, 0.08);
      P.flutter = [0].map(() => { const f = new T.Group(); f.position.set(0.08, 0.66, 0.14); inked(f, box(0.12, 0.03, 0.8, toon(0xf6f2ea), 0, 0, 0.38), 0.1); tg.add(f); return f; }); } },
  kurier: { name: 'Kurier', stil: 'klassisch', d: 'Schirmmütze, Kopfhörer, Umhängetasche und Kapuzenpulli. Flink und lässig. Passt zum Kickflitzer.',
    s: 0x3a6ad8, t: 0xffd21f, gl: 0x2a2a38, boot: 0xf3f0ff,
    head(h, A, P) { face(h, { skin: 0xc68a5a });
      const cap = halfSphere(0.235, toon(0xffd21f)); cap.position.y = 0.24; add(h, cap, 0.05);
      add(h, box(0.26, 0.03, 0.2, toon(0xffd21f), 0, 0.26, -0.27), 0.08);
      const band = new T.Mesh(new T.TorusGeometry(0.255, 0.025, 6, 20, Math.PI), toon(0x20202c)); band.position.y = 0.2; band.rotation.y = Math.PI / 2; h.add(band);
      for (const s of [-1, 1]) add(h, pose(new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.07, 14).rotateZ(Math.PI / 2), toon(0x20202c)), s * 0.25, 0.2, 0), 0.08); },
    torso(tg, A, P) { add(tg, pose(box(0.08, 0.72, 0.33, toon(0x8a5a2a)), 0, 0.33, 0, 0, 0, 0.75), 0);
      add(tg, box(0.14, 0.26, 0.36, toon(0x8a5a2a), 0.34, 0.05, 0), 0.06); add(tg, box(0.15, 0.08, 0.37, toon(0xffd21f), 0.34, 0.14, 0), 0);
      add(tg, box(0.3, 0.18, 0.08, toon(0x2a4ab8), 0, 0.42, 0.18), 0.06); } },
  rocker: { name: 'Rocker', stil: 'klassisch', d: 'Offener Jethelm mit Rallyestreifen, Sonnenbrille, schwarze Lederjacke mit Nieten. Passt zum Café Racer.',
    s: 0x1a1820, t: 0xc0c4d0, gl: 0x1a1820, boot: 0x1a1820,
    head(h, A, P) { face(h);
      add(h, box(0.3, 0.07, 0.05, basic(0x101018), 0, 0.235, -0.215), 0);
      const hm = new T.Mesh(new T.SphereGeometry(0.28, 20, 14, Math.PI * 1.5 + 0.95, TAU - 1.9, 0, Math.PI * 0.66), toon(0xf3f0ff, { side: T.DoubleSide })); hm.position.y = 0.2; add(h, hm, 0.04);
      const st = new T.Mesh(new T.SphereGeometry(0.285, 20, 14, Math.PI * 1.5 - 0.12, 0.24, 0, Math.PI * 0.6), toon(0xe3192b, { side: T.DoubleSide })); st.position.y = 0.2; st.rotation.y = Math.PI; h.add(st); },
    torso(tg, A, P) { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) tg.add(ball(0.022, toon(0xd0d4e0), s * (0.1 + i * 0.025), 0.6 - i * 0.01, -0.16 + (i % 2) * 0.02));
      add(tg, box(0.2, 0.5, 0.02, toon(0x2a2830), 0.06, 0.36, -0.16), 0); } },
  astro: { name: 'Astro', stil: 'futuristisch', d: 'Runder Glashelm, weißer Raumanzug mit Leuchtstreifen und Rucksack. Passt zu Mondbuggy und Kugelkapsel.',
    s: 0xf3f0ff, t: 0xff8a1f, gl: 0xc0c4d0, boot: 0xc0c4d0,
    head(h, A, P) { face(h, { cheeks: true }); h.add(ball(0.08, toon(0x5a3a2a), 0, 0.38, 0.08, 1.6, 0.8, 1.2));
      const dome = new T.Mesh(new T.SphereGeometry(0.34, 24, 16), new T.MeshToonMaterial({ color: 0xbfefff, transparent: true, opacity: 0.28, depthWrite: false })); dome.position.y = 0.2; h.add(dome);
      const hl = new T.Mesh(new T.SphereGeometry(0.34, 16, 10, 0, 0.6, 0.4, 0.5), basic(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false })); hl.position.y = 0.2; hl.rotation.y = 2.4; h.add(hl);
      const ring = new T.Mesh(new T.TorusGeometry(0.25, 0.05, 8, 20), toon(0xc0c4d0)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; add(h, ring, 0.08); },
    torso(tg, A, P) { add(tg, box(0.44, 0.5, 0.22, toon(0xd8dce8), 0, 0.34, 0.25), 0.06); for (const s of [-1, 1]) tg.add(box(0.04, 0.5, 0.02, glowM(0x48e8ff), s * 0.18, 0.33, -0.16));
      add(tg, box(0.14, 0.1, 0.03, toon(0xff8a1f), -0.12, 0.5, -0.165), 0); P.lamps = [glowM(0x48e8ff)]; tg.add(ball(0.03, P.lamps[0], 0.12, 0.5, -0.17)); } },
  neon: { name: 'Neon-Pilotin', stil: 'futuristisch', d: 'Kantiger Helm mit durchgehendem Leuchtvisier, dunkler Anzug mit Lichtkanten. Passt zu Lichtrad und Düsenpfeil.',
    s: 0x1a1730, t: 0xff2e9a, gl: 0x2a2440, boot: 0x2a2440,
    head(h, A, P) { const hm = box(0.46, 0.44, 0.5, toon(0x24203a), 0, 0.22, 0); add(h, hm, 0.05);
      add(h, box(0.48, 0.1, 0.06, glowM(0xff2e9a), 0, 0.24, -0.24), 0); add(h, box(0.06, 0.06, 0.5, glowM(0xff2e9a), 0, 0.45, 0), 0);
      for (const s of [-1, 1]) add(h, box(0.04, 0.24, 0.3, toon(0x3a3458), s * 0.25, 0.26, 0.08), 0.06); },
    torso(tg, A, P) { for (const s of [-1, 1]) tg.add(box(0.03, 0.6, 0.31, glowM(0xff2e9a), s * 0.28, 0.33, 0)); tg.add(box(0.56, 0.03, 0.31, glowM(0x48e8ff), 0, 0.1, 0)); } },
  robo: { name: 'Robo', stil: 'futuristisch', d: 'Freundlicher Roboter mit Bildschirmgesicht, das Gefühle zeigt: Grinsen beim Überholen, Schweiß im Sturm, Jubel im Ziel.',
    s: 0xb8c0d0, t: 0x48e8ff, gl: 0x4a5060, boot: 0x4a5060,
    head(h, A, P) { add(h, box(0.46, 0.38, 0.4, toon(0xd8dce8), 0, 0.22, 0), 0.05);
      P.screen = new T.Mesh(new T.PlaneGeometry(0.38, 0.28), basic(0xffffff, { map: roboFace('normal') })); P.screen.position.set(0, 0.22, -0.205); P.screen.rotation.y = Math.PI; h.add(P.screen);
      for (const s of [-1, 1]) add(h, pose(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.06, 12).rotateZ(Math.PI / 2), toon(0x48e8ff)), s * 0.25, 0.22, 0), 0.08);
      h.add(new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), M.dark).translateY(0.5)); P.lamps = [glowM(0xff2e9a)]; h.add(ball(0.045, P.lamps[0], 0, 0.62, 0)); },
    torso(tg, A, P) { add(tg, box(0.3, 0.2, 0.02, glowM(0x48e8ff), 0, 0.4, -0.16), 0); for (let i = 0; i < 3; i++) tg.add(ball(0.025, glowM([0xff2e9a, 0xffd21f, 0x46d36b][i]), -0.08 + i * 0.08, 0.2, -0.165)); } },
  wurm: { name: 'Wattwurm', stil: 'witzig', d: 'Das Maskottchen: grüner Wurm mit Mini-Helm und Kulleraugen, der beim Treten mit dem Kopf wackelt. Hat keine Beine, dafür einen Schwanz.',
    s: 0x7ad34a, t: 0xffd21f, gl: 0x7ad34a, boot: 0x7ad34a, noLegs: true, plainTorso: true,
    head(h, A, P) { add(h, ball(0.27, toon(0x8ee05a), 0, 0.2, 0), 0.05);
      for (const s of [-1, 1]) { add(h, ball(0.095, toon(0xffffff), s * 0.1, 0.27, -0.2), 0.06); h.add(ball(0.045, basic(EYE), s * 0.1, 0.27, -0.29)); h.add(ball(0.015, basic(0xffffff), s * 0.1 + 0.015, 0.29, -0.33)); }
      const sm = new T.Mesh(new T.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), basic(0x2a5a1a)); sm.position.set(0, 0.13, -0.25); sm.rotation.z = Math.PI; h.add(sm);
      const hm = halfSphere(0.2, toon(0xe3192b)); hm.position.set(0.03, 0.38, 0.02); hm.rotation.z = -0.25; add(h, hm, 0.06); h.add(ball(0.04, toon(0xffffff), 0.03, 0.57, 0.02)); },
    torso(tg, A, P) { const g = toon(0x7ad34a); [[0.08, 0.22], [0.32, 0.23], [0.56, 0.21]].forEach(([y, r], i) => { add(tg, ball(r, i % 2 ? toon(0x8ee05a) : g, 0, y, 0), 0.05); });
      P.tail = [0, 1, 2].map(i => { const b = ball(0.19 - i * 0.04, i % 2 ? toon(0x8ee05a) : g); tg.parent.add(b); return b; }); } }
};

// Avatar bauen. Der Ursprung ist die Hüfte. update(pose) mit Punkten relativ zur Hüfte: lean (Vorlage nach vorn, Bogenmaß), hands [l, r], feet [l, r]
export function makeAvatar(id) {
  const A = AVATARE[id], P = {}, g = new T.Group(), suit = toon(A.s), glove = toon(A.gl), boot = toon(A.boot);
  const torso = new T.Group(); g.add(torso);
  if (!A.plainTorso) { add(torso, box(0.52, 0.62, 0.3, suit, 0, 0.33, 0), 0.06); add(torso, box(0.5, 0.08, 0.32, toon(A.t), 0, 0.06, 0), 0.06); for (const s of [-1, 1]) add(torso, ball(0.11, suit, s * 0.28, 0.58, 0), 0.06); add(torso, box(0.42, 0.16, 0.28, suit, 0, -0.02, 0), 0.05); }
  const head = new T.Group(); head.position.set(0, 0.7, 0); torso.add(head);
  if (!A.plainTorso) add(head, box(0.12, 0.1, 0.12, toon(A.s), 0, 0.0, 0), 0.06);
  A.head(head, A, P); A.torso(torso, A, P);
  const arms = [-1, 1].map(s => ({ s, up: limb(0.07, suit), fo: limb(0.062, suit), el: ball(0.08, suit), hand: ball(0.095, glove) }));
  arms.forEach(a => { g.add(a.up, a.fo, a.el); inked(g, a.hand, 0.1); a.handInk = g.children[g.children.length - 2]; });
  const legs = A.noLegs ? [] : [-1, 1].map(s => ({ s, th: limb(0.1, suit), sh: limb(0.085, suit), kn: ball(0.095, suit), foot: box(0.16, 0.12, 0.28, boot) }));
  legs.forEach(l => { g.add(l.th, l.sh, l.kn); inked(g, l.foot, 0.1); l.footInk = g.children[g.children.length - 2]; });
  const sh = V(0, 0, 0), tmp = V(0, 0, 0);
  const av = { id, A, g, torso, head, P, mood: 'normal',
    update(p, t = 0) {
      torso.rotation.set(-(p.lean || 0), p.twist || 0, p.roll || 0); head.rotation.set((p.lean || 0) * 0.75 + (p.nod || 0), p.look || 0, 0); torso.updateMatrix();
      arms.forEach((a, i) => { sh.set(a.s * 0.3, 0.56, 0).applyMatrix4(torso.matrix); const b = bend(sh, p.hands[i], 0.64, V(a.s * 0.7, -1, 0.5));
        link(a.up, sh, b.j); link(a.fo, b.j, b.end); a.el.position.copy(b.j); a.hand.position.copy(b.end); a.handInk.position.copy(b.end); });
      legs.forEach((l, i) => { const hip = V(l.s * 0.14, -0.02, 0); const f = p.feet[i]; const b = bend(hip, f, 0.92, V(l.s * 0.2, 0.4, -1));
        link(l.th, hip, b.j); link(l.sh, b.j, b.end); l.kn.position.copy(b.j); tmp.copy(b.end); tmp.y += 0.02; tmp.z -= 0.06; l.foot.position.copy(tmp); l.footInk.position.copy(tmp); });
      if (P.tail) { const base = V(0, -0.12, 0.05).applyMatrix4(torso.matrix); const end = p.tailEnd || V(0, -0.5, 0.45); P.tail.forEach((b, i) => { const k = (i + 1) / 3; b.position.copy(base).lerp(end, k); b.position.y += Math.sin(t * 6 + i) * 0.02; }); }
      if (P.flutter) P.flutter.forEach((f, i) => { f.rotation.x = -0.25 - (p.wind ?? 1) * (0.35 + Math.sin(t * 13 + i * 2) * 0.18); f.rotation.y = Math.sin(t * 9 + i) * 0.25; });
      if (P.lamps) P.lamps.forEach(m => m.color.setHSL(0, 0, 0.6 + 0.4 * Math.abs(Math.sin(t * 3))));
      if (P.screen) { const k = p.mood || 'normal'; if (k !== av.mood) { av.mood = k; P.screen.material.map = roboFace(k); P.screen.material.needsUpdate = true; } }
    } };
  return av;
}
