// Seeufer im Morgennebel, zweite Fassung (Kevin, 08.12.2026: „strecken sind sau langweilig und auch die grafik ist einfach mies“).
// Verlauf: Start im Dorf, Holzbrücke über die Bucht, Kehren hinauf zur Landzunge, Felsentunnel, Abfahrt ans Nordufer mit der Ruhezone (calm.js).
// Grafik nach dem Vorbild der Weltreise: beleuchtetes Gelände mit Farbflächen, Laubbäume aus Blattkarten, Fichten mit Nadeletagen, Grasbüschel,
// Häuser mit Fensterläden, Dachüberstand und Schornstein, Leitpfosten, Bootssteg, Schwäne. Alles fest platziert, fester Zufall.
import { toon, glowTex } from './vehicles.js';
import { waterPlane } from './scenery.js';
import { makeKit, hillHeights, lam, vnoise, sstep } from './rural-kit.js';
const T = THREE;

// Höhenprofil: am Wasser flach, Hügel der Landzunge, Steigung bis 5 %
export const lakeHeights = hillHeights;

export function lakeScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def, KS } = env;
  const S = def.scale, M = def.marks;
  const LK = def.lakes.map(([cx, cz, rx, rz]) => [cx * S, cz * S, rx * S, rz * S]);
  const WATER = -1.1, BED = -5;
  // Seetiefe: >0 im Wasser (Meter bis zum Ufer, angenähert)
  const lakeIn = (x, z) => { let d = -1e9; for (const [cx, cz, rx, rz] of LK) { const q = Math.hypot((x - cx) / rx, (z - cz) / rz); d = Math.max(d, (1 - q) * Math.min(rx, rz)); } return d; };
  const [hx, hz, hw, hh] = def.hill; const HX = hx * S, HZ = hz * S, HW = hw * S;
  const inRange = (i, a, b) => (a <= b ? i >= a && i <= b : i >= a || i <= b);
  // Gelände: Seebecken, Hügel hinter der Landzunge, sanfte Wellen draußen
  const groundMod = (x, z, h) => {
    const d = dist2Track(x, z), w = lakeIn(x, z);
    if (w > 0) return Math.min(h, -0.3 + (BED + 0.3) * sstep(0, 22, w));
    const far = sstep(ROAD + 10, ROAD + 90, d), hd2 = ((x - HX) ** 2 + (z - HZ) ** 2) / (HW * HW * 2.2);
    let up = 30 * Math.exp(-hd2 / 2) * sstep(ROAD + 6, ROAD + 60, d) + 7 * (vnoise(x, z) + 0.4) * far;
    up *= sstep(-2, -40, w); // zum Ufer hin flach
    return h + Math.max(0, up);
  };
  // Farben des Geländes: Wiesen in mehreren Grüntönen, Kiesstrand am Wasser, Felsflecken am Hang, dunkler unter Wald
  const tmp = new T.Color();
  const groundColor = (x, z, y, c) => {
    const w = lakeIn(x, z), n = vnoise(x * 1.7, z * 1.7), m = vnoise(x * 0.5 + 40, z * 0.5);
    c.setRGB(0.36 + 0.08 * n, 0.5 + 0.1 * n + 0.04 * m, 0.27 + 0.05 * m);
    if (m > 0.35) c.lerp(tmp.setRGB(0.56, 0.58, 0.34), (m - 0.35) * 1.4); // trockene Wiese
    if (w > -10) c.lerp(tmp.setRGB(0.78, 0.74, 0.62), sstep(-10, -1, w)); // Kiesstrand
    if (y > 12) c.lerp(tmp.setRGB(0.6, 0.6, 0.56), sstep(12, 30, y) * (0.5 + 0.5 * n)); // Fels am Hügel
  };

  let sky, water, sunG, ctxRef = null, age = 0, isNight = false, calmK = 0, calmT = 0;
  const mists = [], swans = [], boats = [], rays = []; let wind = null;
  const DAY = { bg: 0xe9dccf, fog: 0xe6e0d8, near: 30, far: 320, hemi: 0.95, sky: 0xfff4e8, ground: 0x6a7a5a, sunI: 0.95, sun: 0xffe2b8 };
  const NIGHT = { bg: 0x101830, fog: 0x1a2440, near: 40, far: 420, hemi: 0.6, sky: 0x8aa0ff, ground: 0x1a2a2a, sunI: 0.45, sun: 0xb9c8ff };
  const C = makeKit(env, { seed: 77, blocked: (x, z) => lakeIn(x, z) > -2 }), { K, rnd, B, X, G, near, side, M4, inst, free, take, house, church, sign, bench } = C;
  const iBay0 = near(M.bay0), iBay1 = near(M.bay1), iT0 = near(M.tun0), iT1 = near(M.tun1), iC0 = near(M.calm0), iC1 = near(M.calm1);
  const lakeSide = i => (lakeIn(...side(i, ROAD + 30)) > lakeIn(...side(i, -(ROAD + 30))) ? 1 : -1);

  function build(groundH) {
    sky = K.skyDome([[0, '#6a98cc'], [0.3, '#a8c0d8'], [0.44, '#f1d6be'], [0.49, '#ffe6c8'], [0.52, '#c8c4b4'], [1, '#6a7a6a']], [[0, '#050a20'], [0.4, '#1a2850'], [0.5, '#3a4a70'], [0.52, '#1a2030'], [1, '#0a0e18']]);
    sunG = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffd0a0, fog: false, depthWrite: false, blending: T.AdditiveBlending })); sunG.scale.set(620, 620, 1); sunG.position.set(B.cx + 1700, 120, B.cz - 1500); group.add(sunG);
    // Boden außerhalb, Berge im Dunst (mehrere Reihen, die hinteren blasser), Schneekappen
    { const g0 = env.ground, E = 6000, fm = lam(0x6a8a50); [[g0.x0 - E, g0.z0 - E, g0.x1 + E, g0.z0], [g0.x0 - E, g0.z1, g0.x1 + E, g0.z1 + E], [g0.x0 - E, g0.z0, g0.x0, g0.z1], [g0.x1, g0.z0, g0.x1 + E, g0.z1]].forEach(([a, b, c, d]) => { const f = new T.Mesh(new T.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), fm); f.position.set((a + c) / 2, 6, (b + d) / 2); group.add(f); }); }
    [[2200, 0x8e9cb4, 1], [3000, 0xa8b4c8, 1.4]].forEach(([R, col, sc], row) => { const mtM = lam(col, { fog: false }), snowM = lam(0xf4f6fa, { fog: false });
      for (let k = 0; k < 16; k++) { const a = -2.9 + k * 0.2 + rnd() * 0.08 + row * 0.1, r = R + rnd() * 400, h = (300 + rnd() * 380) * sc, w = (280 + rnd() * 240) * sc, x = B.cx + Math.cos(a) * r, z = B.cz + Math.sin(a) * r;
        const geo = new T.ConeGeometry(w, h, 9, 3); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < h / 2 - 1) { const f = 1 + (rnd() - 0.5) * 0.22; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } } geo.computeVertexNormals();
        const m = new T.Mesh(geo, mtM); m.position.set(x, h / 2 - 30, z); group.add(m);
        const s = new T.Mesh(new T.ConeGeometry(w * 0.27, h * 0.27, 9), snowM); s.position.set(x, h - 30 - h * 0.135 + 1, z); group.add(s); } });
    // Wasser
    water = waterPlane(group, B.cx, B.cz, WATER, B.bx1 - B.bx0 + 700, B.bz1 - B.bz0 + 700); water.material.color.set(0x7d98b0);
    // ---------- Leitpfosten ----------
    { const postG = new T.BoxGeometry(0.12, 1.0, 0.12).translate(0, 0.5, 0), bandG = new T.BoxGeometry(0.13, 0.2, 0.13).translate(0, 0.82, 0), refG = new T.BoxGeometry(0.135, 0.08, 0.06).translate(0, 0.82, 0); const P = [];
      for (let i = 0; i < N; i += Math.round(50 / DS)) if (!inRange(i, iT0, iT1) && !inRange(i, iBay0, iBay1)) [1, -1].forEach(s => { const [x, z] = side(i, s * (ROAD + 1.6)); P.push(M4(x, HS[i] - 0.1, z, Math.atan2(TAN[i].x, TAN[i].z))); });
      inst(postG, lam(0xf4f4f0), P); inst(bandG, new T.MeshBasicMaterial({ color: 0x161616 }), P); inst(refG, new T.MeshBasicMaterial({ color: 0xff9a1f }), P); }
    // ---------- Dorf am Start: Häuser dicht an der Straße, Kirche mit Zwiebelturm, Brunnen, Blumenkästen ----------
    const wallCols = [0xf4ecdc, 0xf6e8c8, 0xeadfd2, 0xf2e2d0, 0xe4e8dc], roofCols = [0x9a3e2a, 0x7a2e22, 0x8a4a32, 0x5a4a44];
    const villageI = []; for (let i = 0; i < N; i++) if (i < N * 0.07 || i > N * 0.965) villageI.push(i);
    for (const i of villageI) { if (i % 4) continue; [1, -1].forEach(s => { if (rnd() < 0.18) return; const o = s * (ROAD + 7 + rnd() * 3), [x, z] = side(i, o), w = 7 + rnd() * 3, d = 9 + rnd() * 4, r = Math.max(w, d) * 0.6; if (!free(x, z, r, 3)) return; take(x, z, r);
      house(x, groundH(x, z) - 0.3, z, Math.atan2(TAN[i].x, TAN[i].z) + (rnd() < 0.55 ? Math.PI / 2 : 0), w, d, 5 + rnd() * 2.5, wallCols[Math.floor(rnd() * 5)], roofCols[Math.floor(rnd() * 4)], rnd() < 0.5); }); }
    { const i = Math.round(N * 0.025), [x, z] = side(i, -(ROAD + 30)); if (free(x, z, 10, 4)) { take(x, z, 10); church(x, groundH(x, z) - 0.3, z, Math.atan2(TAN[i].x, TAN[i].z)); } }
    // ---------- Holzbrücke über die Bucht ----------
    { const woodM2 = lam(0xffffff, { map: X.wood, side: T.DoubleSide }), a = iBay0 - 6, b = iBay1 + 6;
      [1, -1].forEach(s => { K.wall(s * (ROAD + 0.4), -1.4, 0.15, woodM2, a, b, 3); });
      const P = [], R = [];
      for (let i = a; i <= b; i++) { const k = K.wrap(i), yaw = Math.atan2(TAN[k].x, TAN[k].z); if ((i - a) % 2 === 0) [1, -1].forEach(s => { const [x, z] = side(k, s * (ROAD + 0.3)); P.push(M4(x, HS[k], z, yaw, 1)); }); if ((i - a) % 4 === 0) [1, -1].forEach(s => { const [x, z] = side(k, s * (ROAD - 1)); R.push(M4(x, WATER - 2, z, yaw, 1)); }); }
      inst(new T.BoxGeometry(0.18, 1.2, 0.18).translate(0, 0.6, 0), lam(0x6a4a2e), P);
      inst(new T.CylinderGeometry(0.35, 0.4, HS[iBay0] - WATER + 1.4, 8).translate(0, (HS[iBay0] - WATER + 1.4) / 2, 0), lam(0x5a4030), R);
      [1, -1].forEach(s => { K.wall(s * (ROAD + 0.3), 1.05, 1.2, lam(0x7a5636, { side: T.DoubleSide }), a, b, 3); K.wall(s * (ROAD + 0.3), 0.55, 0.65, lam(0x7a5636, { side: T.DoubleSide }), a, b, 3); }); }
    // ---------- Kehren: Trockenmauern außen ----------
    { const stone = lam(0xffffff, { map: X.rock, side: T.DoubleSide }); const a = near(M.hair0), b = near(M.hair1); for (let i = a; i < b; i++) { if (!(KS[i] > 0.01) || KS[i - 1] > 0.01) continue; let j = i; while (j < b && KS[j + 1] > 0.01) j++; [1, -1].forEach(s => K.wall(s * (ROAD + 1.3), -0.4, 0.9, stone, i - 4, j + 4, 3)); } }
    // ---------- Felsentunnel ----------
    { const rockM = lam(0xffffff, { map: X.rock, side: T.DoubleSide }), a = iT0, b = iT1 > iT0 ? iT1 : iT1 + N, H = 6.2;
      [1, -1].forEach(s => K.wall(s * (ROAD + 0.8), -0.2, H, rockM, a, b, 6));
      K.ribbon(-(ROAD + 0.9), ROAD + 0.9, H, 6, rockM, a, b);
      for (let i = a; i <= b; i += 6) { const k = K.wrap(i), l = new T.Mesh(new T.BoxGeometry(1.4, 0.15, 0.5), new T.MeshBasicMaterial({ color: 0xffe2a0 })); l.position.set(PTS[k].x, HS[k] + H - 0.1, PTS[k].z); l.rotation.y = Math.atan2(TAN[k].x, TAN[k].z); group.add(l); }
      // Berg darüber: Felskuppen auf dem Dach, Felsbrocken seitlich neben den Wänden (nie in der Durchfahrt)
      const lumpG = (sd, half) => { const g = half ? new T.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2) : new T.SphereGeometry(1, 14, 10); const pa = g.attributes.position; for (let j = 0; j < pa.count; j++) { const x = pa.getX(j), y = pa.getY(j), z = pa.getZ(j), f = 1 + 0.16 * Math.sin(x * 3.1 + sd) * Math.cos(z * 2.7 - sd) + 0.1 * Math.sin(y * 4.3 + x * 2 + sd); pa.setXYZ(j, x * f, y * f, z * f); } g.computeVertexNormals(); return g; };
      const mid = K.wrap(Math.round((a + b) / 2)), len = (b - a) * DS;
      for (let k = 0; k <= 6; k++) { const t = (k / 6 - 0.5) * (len + 10), i = K.wrap(mid + Math.round(t / DS)); const m = new T.Mesh(lumpG(k * 1.7, true), rockM); const r = ROAD + 7 + rnd() * 4; m.scale.set(r, 5 + rnd() * 5, 9 + rnd() * 5); m.position.set(PTS[i].x, HS[i] + H + 0.1, PTS[i].z); m.rotation.y = Math.atan2(TAN[i].x, TAN[i].z); group.add(m); }
      for (let k = 0; k < 10; k++) { const t = (rnd() - 0.5) * (len + 20), i = K.wrap(mid + Math.round(t / DS)), s = k % 2 ? 1 : -1, r = 5 + rnd() * 5; const [x, z] = side(i, s * (ROAD + 1.2 + r * 0.95)); const m = new T.Mesh(lumpG(k * 2.3 + 9), rockM); m.scale.set(r, r * (1.1 + rnd() * 0.6), r); m.position.set(x, HS[i] + r * 0.35, z); m.rotation.y = rnd() * 6; group.add(m); }
      // Portale
      [a, b].forEach((i, e) => { const k = K.wrap(i), yaw = Math.atan2(TAN[k].x, TAN[k].z); const pg = new T.Group(); pg.position.set(PTS[k].x, HS[k], PTS[k].z); pg.rotation.y = yaw;
        const sh = new T.Shape(); const W = ROAD + 3.5; sh.moveTo(-W, -0.5); sh.lineTo(W, -0.5); sh.lineTo(W, H + 3); sh.lineTo(-W, H + 3); sh.lineTo(-W, -0.5); const hole = new T.Path(); hole.moveTo(-(ROAD + 0.8), -0.5); hole.lineTo(ROAD + 0.8, -0.5); hole.lineTo(ROAD + 0.8, H - 1.5); hole.absarc(0, H - 1.5, ROAD + 0.8, 0, Math.PI, false); hole.lineTo(-(ROAD + 0.8), -0.5); sh.holes.push(hole);
        const pm = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), lam(0xb8b0a0)); pm.position.z = e ? 0 : -1.2; pg.add(pm); group.add(pg); }); }
    // ---------- Bootssteg mit Bootshaus (Seeseite, nach der Brücke) und Boote ----------
    { const i = K.wrap(iBay1 + Math.round(70 / DS)), s = lakeSide(i), len = 40, woodM2 = lam(0xffffff, { map: X.wood });
      const [x0, z0] = side(i, s * (ROAD + 4)), dx = LEFT[i].x * s, dz = LEFT[i].z * s, yaw = Math.atan2(dx, dz);
      const deck = new T.Mesh(new T.BoxGeometry(2.6, 0.25, len), woodM2); deck.position.set(x0 + dx * len / 2, WATER + 0.9, z0 + dz * len / 2); deck.rotation.y = yaw; group.add(deck);
      for (let k = 2; k < len; k += 4) [-1.2, 1.2].forEach(q => { const p = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 3, 6), lam(0x4a3420)); p.position.set(x0 + dx * k + dz * q, WATER - 0.4, z0 + dz * k - dx * q); group.add(p); });
      house(x0 + dx * (len + 5), WATER + 1, z0 + dz * (len + 5), yaw, 7, 9, 3.2, 0x8a6440, 0x5a3a2a, false, true);
      for (let k = 0; k < 3; k++) { const b = boat([0xc8452a, 0x2a6aa0, 0xf0e8d8][k]); b.position.set(x0 + dx * (10 + k * 9) + dz * 2.8, WATER + 0.05, z0 + dz * (10 + k * 9) - dx * 2.8); b.rotation.y = yaw + 0.15 * k; group.add(b); } }
    for (let k = 0; k < 7; k++) { let x, z, t = 0; do { x = B.bx0 + rnd() * (B.bx1 - B.bx0); z = B.bz0 + rnd() * (B.bz1 - B.bz0); } while ((lakeIn(x, z) < 50) && ++t < 300); const b = boat([0xc8452a, 0xf0e8d8, 0x2a6aa0, 0x3a8a5a][k % 4], k % 3 === 0); b.position.set(x, WATER + 0.05, z); b.userData = { x, z, a: rnd() * 6, r: 10 + rnd() * 20, v: 0.015 + rnd() * 0.025 }; group.add(b); boats.push(b); }
    // ---------- Ruhezone am Nordufer: Schilder, Bänke, Schwäne, dichter Nebel ----------
    { [iC0, iC1].forEach((i, e) => { const s = -lakeSide(i), [x, z] = side(i, s * (ROAD + 3)); sign(x, groundH(x, z), z, Math.atan2(TAN[i].x, TAN[i].z) + (s > 0 ? Math.PI / 2 : -Math.PI / 2), e ? 'Ende der Ruhezone' : 'Ruhezone', e ? 'Rückenwind, wenn du ruhig warst' : 'Gleichmäßig fahren · 45 bis 85 % FTP'); });
      const a = iC0, b = iC1 > iC0 ? iC1 : iC1 + N;
      for (let i = a + 10; i < b; i += Math.round(90 / DS)) { const k = K.wrap(i), s = lakeSide(k), [x, z] = side(k, s * (ROAD + 4)); bench(x, groundH(x, z), z, Math.atan2(TAN[k].x, TAN[k].z) + (s > 0 ? -Math.PI / 2 : Math.PI / 2)); }
      for (let k = 0; k < 9; k++) { const i = K.wrap(a + Math.round((b - a) * rnd())), s = lakeSide(i), [x, z] = side(i, s * (ROAD + 26 + rnd() * 40)); if (lakeIn(x, z) < 3) continue; const sw = swan(); sw.position.set(x, WATER, z); sw.rotation.y = rnd() * 6; Object.assign(sw.userData, { x, z, y0: WATER, a: rnd() * 6, fly: 0, vx: (rnd() - 0.5) * 4, vz: (rnd() - 0.5) * 4 }); group.add(sw); swans.push(sw); }
      for (let k = 0; k < 36; k++) { const i = K.wrap(a - 30 + Math.round((b - a + 60) * rnd())), s = rnd() < 0.7 ? lakeSide(i) : -lakeSide(i), [x, z] = side(i, s * (rnd() * 60)); const sz = 30 + rnd() * 40; const m = new T.Sprite(new T.SpriteMaterial({ map: X.mist, transparent: true, depthWrite: false, opacity: 0.55 })); m.scale.set(sz, sz * 0.3, 1);
        m.position.set(x, HS[i] + 1 + rnd() * 3, z); m.userData = { o: 0.45 + rnd() * 0.25, v: 0.6 + rnd() * 1.2, x0: x }; group.add(m); mists.push(m); }
      for (let k = 0; k < 7; k++) { const i = K.wrap(a + Math.round((b - a) * (k + 0.5) / 7)), [x, z] = side(i, lakeSide(i) * 25); const r = new T.Mesh(new T.PlaneGeometry(26, 90), new T.MeshBasicMaterial({ map: X.ray, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false, side: T.DoubleSide }));
        r.position.set(x, HS[i] + 40, z); r.rotation.set(0, rnd() * 3, -0.35); group.add(r); rays.push(r); } }
    // Nebel auch über dem übrigen See
    for (let k = 0; k < 10; k++) { let x, z, t = 0; do { x = B.bx0 + rnd() * (B.bx1 - B.bx0); z = B.bz0 + rnd() * (B.bz1 - B.bz0); } while (lakeIn(x, z) < 20 && ++t < 200); const sz = 80 + rnd() * 80; const m = new T.Sprite(new T.SpriteMaterial({ map: X.mist, transparent: true, depthWrite: false, opacity: 0.4 })); m.scale.set(sz, sz * 0.22, 1); m.position.set(x, WATER + 1.5 + rnd() * 3, z); m.userData = { o: 0.35, v: 1 + rnd(), x0: x, lake: true }; group.add(m); mists.push(m); }
    // ---------- Wald und Bäume ----------
    const leafM = lam(0xffffff, { map: X.leaf, alphaTest: 0.45, side: T.DoubleSide }), needleM = lam(0xffffff, { map: X.needle, alphaTest: 0.45, side: T.DoubleSide }), woodM = lam(0x4e3a28), blobM = new T.MeshBasicMaterial({ map: X.blob, transparent: true, depthWrite: false });
    const LW = [], LC = [], LCol = [], SW = [], SN = [], SCol = [], BL = [];
    const FL = [], FLC = [], FS = [], FSC = []; // Fernbäume (mehr als 200 m von der Strecke)
    const addLeaf = (x, z, h, far) => { const y = groundH(x, z) - 0.1, r = rnd() * 6.3, w = h * (0.85 + rnd() * 0.3), m = M4(x, y, z, r, w, h, w);
      if (far) { FL.push(m); FLC.push(new T.Color().setHSL(0.24 + rnd() * 0.06, 0.4, 0.26 + rnd() * 0.08)); return; }
      LW.push(m); LC.push(m); LCol.push(new T.Color().setHSL(0.22 + rnd() * 0.07, 0.35 + rnd() * 0.2, 0.62 + rnd() * 0.18)); BL.push(M4(x, y + 0.05, z, 0, h * 0.75)); };
    const addSpruce = (x, z, h, far) => { const y = groundH(x, z) - 0.1, r = rnd() * 6.3, w = h * (0.7 + rnd() * 0.2), m = M4(x, y, z, r, w, h, w);
      if (far) { FS.push(m); FSC.push(new T.Color().setHSL(0.33, 0.35, 0.16 + rnd() * 0.06)); return; }
      SW.push(m); SN.push(m); SCol.push(new T.Color().setHSL(0.3, 0.2, 0.7 + rnd() * 0.2)); BL.push(M4(x, y + 0.05, z, 0, h * 0.5)); };
    // Waldstücke: Fichtenwald am Hügel, Laubwald und Einzelbäume auf den Wiesen, dichter nahe der Straße
    for (let k = 0; k < 14000 && LW.length + SW.length + FL.length + FS.length < 3000; k++) {
      const x = B.bx0 - 480 + rnd() * (B.bx1 - B.bx0 + 960), z = B.bz0 - 480 + rnd() * (B.bz1 - B.bz0 + 960); const d = dist2Track(x, z);
      const hillD = Math.hypot(x - HX, z - HZ) / HW, forest = vnoise(x * 0.8, z * 0.8) > 0.05 || hillD < 1.4;
      if (!forest && rnd() > 0.08) continue; if (d > 180 && rnd() > 0.35) continue;
      if (lakeIn(x, z) > -35 && d < 120) continue; // Ufer frei lassen: Blick auf den See
      if (!free(x, z, 2.6, 6)) continue; take(x, z, 2.6);
      const far = d > 200; if (hillD < 1.8 && rnd() < 0.75) addSpruce(x, z, 14 + rnd() * 12, far); else addLeaf(x, z, 9 + rnd() * 9, far); }
    inst(G.wood, woodM, LW); inst(G.crown, leafM, LC, LCol); inst(G.spruceWood, woodM, SW); inst(G.spruce, needleM, SN, SCol);
    inst(G.farLeaf, lam(0xffffff), FL, FLC); inst(G.farSpruce, lam(0xffffff), FS, FSC);
    // ---------- Grasbüschel am Straßenrand und auf den Wiesen, Schilf am Ufer ----------
    const tuftM = lam(0xffffff, { map: X.tuft, alphaTest: 0.4, side: T.DoubleSide }), TF = [];
    for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const s = rnd() < 0.5 ? 1 : -1, o = s * (ROAD + 1.4 + Math.pow(rnd(), 1.6) * 16), [x, z] = side(i, o); if (lakeIn(x, z) > -1) continue; TF.push(M4(x + TAN[i].x * rnd() * DS, groundH(x, z) - 0.05, z + TAN[i].z * rnd() * DS, rnd() * 6.3, 0.9 + rnd() * 1.1, 0.6 + rnd() * 0.9)); }
    for (let k = 0; k < 5000; k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (lakeIn(x, z) > -1 || dist2Track(x, z) < ROAD + 2) continue; TF.push(M4(x, groundH(x, z) - 0.05, z, rnd() * 6.3, 1 + rnd(), 0.7 + rnd() * 0.6)); }
    inst(G.tuft, tuftM, TF);
    const reedM = lam(0xffffff, { map: X.reed, alphaTest: 0.4, side: T.DoubleSide }), RD = [];
    for (let k = 0; k < 26000 && RD.length < 2600; k++) { const x = B.bx0 + rnd() * (B.bx1 - B.bx0), z = B.bz0 + rnd() * (B.bz1 - B.bz0), w = lakeIn(x, z); if (w < 0.5 || w > 9 || dist2Track(x, z) < ROAD + 3) continue; if (vnoise(x * 2, z * 2) < -0.1) continue; RD.push(M4(x, WATER - 0.2, z, rnd() * 6.3, 1.4 + rnd() * 1.4, 0.9 + rnd() * 0.7)); }
    inst(G.reed, reedM, RD);
    inst(G.blob, blobM, BL);
    C.finish();
    // Rückenwind sichtbar: goldene Blätter, die schneller als du nach vorn treiben (nur während des Rückenwinds)
    wind = C.windParticles(['#e8a030', '#d8782a', '#f0c040', '#c85a2a']);
  }

  // ---------- Bauteile ----------
  function boat(col, sail) {
    const g = new T.Group(), hull = new T.Mesh(new T.BoxGeometry(1.5, 0.6, 3.6), toon(col)); hull.position.y = 0.3; g.add(hull);
    const bow = new T.Mesh(new T.ConeGeometry(0.75, 1.3, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), toon(col)); bow.scale.set(1, 0.55, 1); bow.position.set(0, 0.3, 2.4); g.add(bow);
    const seat = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 0.4), toon(0x8a6a48)); seat.position.y = 0.62; g.add(seat);
    if (sail) { const mast = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 6, 5), toon(0x8a6a48)); mast.position.y = 3.2; g.add(mast); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 5.2); sh.lineTo(2.4, 0); const s = new T.Mesh(new T.ShapeGeometry(sh), lam(0xfaf6ee, { side: T.DoubleSide })); s.position.set(0, 0.9, 0); s.rotation.y = Math.PI / 2; g.add(s); }
    return g;
  }
  function swan() {
    const g = new T.Group(), wm = lam(0xfafaf6), body = new T.Mesh(new T.SphereGeometry(0.55, 12, 8), wm); body.scale.set(1, 0.6, 1.6); body.position.y = 0.3; g.add(body);
    const neck = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 1.1, 6), wm); neck.position.set(0, 0.85, 0.7); neck.rotation.x = 0.25; g.add(neck);
    const head = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), wm); head.position.set(0, 1.38, 0.82); g.add(head); const bk = new T.Mesh(new T.ConeGeometry(0.06, 0.22, 5).rotateX(Math.PI / 2), lam(0xe8782a)); bk.position.set(0, 1.36, 1.0); g.add(bk);
    const wings = [-1, 1].map(s => { const w = new T.Mesh(new T.PlaneGeometry(1.6, 0.8), lam(0xffffff, { side: T.DoubleSide })); w.geometry.translate(s * 0.8, 0, 0); w.rotation.x = -Math.PI / 2; w.position.y = 0.45; w.visible = false; g.add(w); return w; });
    g.userData.wings = wings; return g;
  }

  return {
    groundMod, groundColor, build, far: 3600,
    theme(n, ctx) { isNight = n; ctxRef = ctx; age = 0; calmK = 0; calmT = 0; sky.set(n); sunG.visible = !n; const v = n ? NIGHT : DAY; ctx.scene.background = new T.Color(v.bg); ctx.scene.fog = new T.Fog(v.fog, v.near, v.far); ctx.hemi.intensity = v.hemi; ctx.hemi.color.set(v.sky); ctx.hemi.groundColor.set(v.ground); ctx.sun.intensity = v.sunI; ctx.sun.color.set(v.sun); water.material.color.set(n ? 0x14284a : 0x7d98b0);
      swans.forEach(s => { const u = s.userData; u.fly = 0; s.position.set(u.x, u.y0, u.z); s.userData.wings.forEach(w => { w.visible = false; }); }); },
    // Spieler hat die Ruhezone geschafft: Nebel reißt auf, Lichtstrahlen, Schwäne fliegen auf
    calmFx(e) { if (e.kind === 'calm-ok' && e.who && e.who.isPlayer) { calmT = 25; swans.forEach((s, k) => { s.userData.fly = 0.01 + k * 0.4; }); } },
    update(px, pz, t, dt, duel, py) {
      age += dt; if (calmT > 0) calmT -= dt; calmK += ((calmT > 0 ? 1 : 0) - calmK) * Math.min(1, dt * 0.6);
      if (water) { water.material.map.offset.x = t * 0.002; water.material.map.offset.y = t * 0.0015; }
      boats.forEach(b => { const u = b.userData; u.a += u.v * dt; b.position.x = u.x + Math.cos(u.a) * u.r; b.position.z = u.z + Math.sin(u.a) * u.r; b.rotation.y = -u.a; });
      // Der Nebel lichtet sich in den ersten sechs Minuten; in der Ruhezone hält er sich, bis jemand ruhig hindurchfährt
      const lift = sstep(0, 360, age);
      mists.forEach(m => { const u = m.userData; m.position.x = u.x0 + Math.sin(t * 0.05 * u.v) * 20; if (!isNight) m.material.opacity = u.o * (u.lake ? 1 - 0.7 * lift : 1 - 0.85 * calmK); });
      rays.forEach((r, k) => { r.material.opacity = calmK * (0.35 + 0.15 * Math.sin(t * 0.7 + k)); });
      swans.forEach(s => { const u = s.userData; if (u.fly > 0) { u.fly += dt; const f = Math.max(0, u.fly - 0.4); s.position.set(u.x + u.vx * f * 3, u.y0 + f * f * 1.8 + f * 2, u.z + u.vz * f * 3 + f * 9); s.userData.wings.forEach((w, i) => { w.visible = true; w.rotation.z = (i ? 1 : -1) * Math.sin(u.fly * 9) * 0.7; }); if (u.fly > 30) { u.fly = 0; s.position.set(u.x, u.y0, u.z); s.userData.wings.forEach(w => { w.visible = false; }); } } else { u.a += dt * 0.08; s.position.x = u.x + Math.cos(u.a) * 3; s.position.z = u.z + Math.sin(u.a) * 3; s.position.y = u.y0 + Math.sin(t + u.a) * 0.04; s.rotation.y = -u.a; } });
      if (wind) wind.update(px, pz, py, t, dt, calmT > 0);
      if (ctxRef && !isNight && ctxRef.scene.fog) { ctxRef.scene.fog.near = 30 + 140 * lift + 80 * calmK; ctxRef.scene.fog.far = 320 + 1300 * lift + 500 * calmK; }
    }
  };
}
