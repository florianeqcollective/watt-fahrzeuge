// Tulpenfelder, zweite Fassung (Kevin, 08.12.2026: Verlauf zu brav, kein Höhepunkt, Grafik schwach).
// Verlauf: Start im Grachtendorf, Kurven durch die Blütenfelder, Klappbrücke über den Kanal, lange Gerade an der großen Mühle,
// S-Kurven zurück über den zweiten Kanal. Höhepunkt „Mühlentakt“ (calm.js, Art cadence): gleichmäßig treten, die Flügel der großen Mühle
// drehen sich mit deiner Kadenz; wer es schafft, bekommt Rückenwind und einen Blütenregen.
import { toon } from './vehicles.js';
import { waterPlane } from './scenery.js';
import { makeKit, canvasTex, lam, vnoise, sstep } from './rural-kit.js';
const T = THREE;

// Kanäle: waagrecht bei festen Anteilen der Streckenausdehnung; die Strecke kreuzt sie auf Brücken (Höhenbuckel)
const canalZ = PTS => { let z0 = 1e9, z1 = -1e9; PTS.forEach(p => { z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }); return [z0 + 0.42 * (z1 - z0), z0 + 0.7 * (z1 - z0)]; };
const crossings = (PTS, N, zc) => { const r = []; for (let i = 0; i < N; i++) { const a = PTS[i].z - zc, b = PTS[(i + 1) % N].z - zc; if (a * b <= 0 && a !== b) r.push(i); } return r; };
export function tulipHeights(def, PTS, N, DS) {
  const H = new Float32Array(N).fill(0.6);
  canalZ(PTS).forEach(zc => crossings(PTS, N, zc).forEach(i0 => { const n = Math.round(130 / DS); for (let k = -n; k <= n; k++) { const i = ((i0 + k) % N + N) % N; H[i] += 1.6 * (1 + Math.cos(Math.PI * k / n)) / 2; } }));
  return H;
}

export function tulipScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def } = env;
  const S = def.scale, M = def.marks, CZ = canalZ(PTS), CW = 9, CWATER = -1.0, CBED = -2.6;
  const GR = { z: def.gracht[0] * S, x0: def.gracht[1] * S, x1: def.gracht[2] * S, w: 6 }; // Gracht am Dorf
  const inCanal = (x, z) => { let k = 0; CZ.forEach(zc => { k = Math.max(k, sstep(CW, CW - 3, Math.abs(z - zc))); }); if (x > GR.x0 && x < GR.x1) k = Math.max(k, sstep(GR.w, GR.w - 2.5, Math.abs(z - GR.z))); return k; };
  const C = makeKit(env, { seed: 47, blocked: (x, z) => inCanal(x, z) > 0 }), { K, rnd, B, X, near, side, yawAt, M4, inst, free, take, house } = C;
  const iC0 = near(M.calm0), iC1 = near(M.calm1), MILL = [def.mill[0] * S, def.mill[1] * S];
  const groundMod = (x, z, h) => { const k = inCanal(x, z); return k > 0 ? Math.min(h, h * (1 - k) + CBED * k) : h; };
  const tmp = new T.Color();
  const groundColor = (x, z, y, c) => { const n = vnoise(x * 1.5, z * 1.5); c.setRGB(0.4 + 0.07 * n, 0.58 + 0.08 * n, 0.3 + 0.04 * n); if (inCanal(x, z) > 0.05) c.lerp(tmp.setRGB(0.45, 0.42, 0.34), 0.6); };
  const COLS = ['#e8233a', '#ffd21f', '#ff6ab0', '#ffffff', '#ff8a1f', '#b03ad8', '#ff4a4a', '#ffe9a8'];
  let sky, sunG, farM, ctxRef = null, isNight = false, calmT = 0, cadNow = 0, inBand = false, petals = null, glow = null;
  const mills = [], rays = []; let bigMill = null;
  const DAY = { bg: 0x9ccaf0, fog: 0xd8e8f4, near: 220, far: 1700, hemi: 1.0, sky: 0xffffff, ground: 0x6a8a48, sunI: 1.0, sun: 0xfff4dc };
  const NIGHT = { bg: 0x101a38, fog: 0x18223e, near: 80, far: 700, hemi: 0.6, sky: 0x8aa0ff, ground: 0x1a2a20, sunI: 0.45, sun: 0xb9c8ff };

  function mill(x, z, yaw, size, col) {
    const y = 0, g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; group.add(g);
    const body = new T.Mesh(new T.CylinderGeometry(3.2 * size, 5.4 * size, 15 * size, 8), lam(col)); body.position.y = 7.5 * size; g.add(body);
    const brick = new T.Mesh(new T.CylinderGeometry(5.6 * size, 5.8 * size, 3 * size, 8), lam(0x8a4a32)); brick.position.y = 1.5 * size; g.add(brick);
    const gal = new T.Mesh(new T.CylinderGeometry(7 * size, 7 * size, 0.35 * size, 16), lam(0x5a3e26)); gal.position.y = 5.5 * size; g.add(gal);
    const cap = new T.Mesh(new T.SphereGeometry(3.6 * size, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x3a3a3a)); cap.scale.y = 0.9; cap.position.y = 15 * size; g.add(cap);
    const win = new T.Mesh(new T.PlaneGeometry(1.2 * size, 1.6 * size), lam(0xf4efe4)); win.position.set(0, 10 * size, 4.2 * size); g.add(win);
    const hub = new T.Group(); hub.position.set(0, 15.5 * size, 4.4 * size); g.add(hub);
    const sailTex = canvasTex(32, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#5a3e26'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); for (let yy = 0; yy < h; yy += 12) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); } c.fillStyle = 'rgba(240,232,216,.85)'; c.fillRect(4, 4, w - 8, h * 0.72); });
    const sailM = lam(0xffffff, { map: sailTex, transparent: true, side: T.DoubleSide, alphaTest: 0.2 });
    for (let a = 0; a < 4; a++) { const arm = new T.Group(); arm.rotation.z = a * Math.PI / 2; const sl = new T.Mesh(new T.PlaneGeometry(2.8 * size, 12 * size), sailM); sl.position.set(1.1 * size, 7 * size, 0); arm.add(sl); const sp = new T.Mesh(new T.BoxGeometry(0.3 * size, 14 * size, 0.3 * size), lam(0x5a3e26)); sp.position.y = 7 * size; arm.add(sp); hub.add(arm); }
    return { g, hub, w: 0.25 + rnd() * 0.15 };
  }

  function build(groundH) {
    sky = C.K.skyDome([[0, '#3a7ad8'], [0.36, '#8ec4f0'], [0.48, '#dcecf6'], [0.52, '#a8c890'], [1, '#5a8a48']], [[0, '#050a20'], [0.4, '#1a2850'], [0.5, '#3a4a70'], [0.52, '#1a2030'], [1, '#0a0e18']]);
    sunG = C.sun(0xfff0c0, B.cx + 1600, 500, B.cz - 1200, 520);
    farM = C.farGround(0x6a9a48, -0.35); C.hills(12, 0x7aa860, 900, 20, 55);
    // Kanäle mit Wasser, Pappelreihen am Ufer
    const g0 = env.ground, popl = [];
    CZ.forEach(zc => { const w = waterPlane(group, (g0.x0 + g0.x1) / 2, zc, CWATER, g0.x1 - g0.x0, CW * 2); w.material.color.set(0x6a90b8);
      for (let x = g0.x0 + 20; x < g0.x1; x += 26) [-1, 1].forEach(s => { const z = zc + s * (CW + 5); if (free(x, z, 2, 8)) { take(x, z, 2); popl.push([x, z, 16 + rnd() * 6]); } }); });
    { const w = waterPlane(group, (GR.x0 + GR.x1) / 2, GR.z, CWATER + 0.2, GR.x1 - GR.x0, GR.w * 2); w.material.color.set(0x5a7a98); }
    C.trees(groundH, popl, 'poplar');
    // Brücken: weiße Geländer, Ziegelseiten; an der ersten Kreuzung eine Klappbrücke mit Rahmen und Gegengewicht
    const white = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, alphaTest: 0.3, map: canvasTex(64, 32, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, w, 6); x.fillRect(0, 16, w, 3); x.fillRect(0, 0, 6, h); x.fillRect(32, 0, 4, h); }) });
    const brick = lam(0xffffff, { side: T.DoubleSide, map: canvasTex(64, 32, (x, w, h) => { x.fillStyle = '#9a4a32'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8b8a0'; for (let r = 0; r < 4; r++) { x.fillRect(0, r * 8, w, 1); for (let c = 0; c < 4; c++) x.fillRect(c * 16 + (r % 2) * 8, r * 8, 1, 8); } }) });
    let first = true;
    CZ.forEach(zc => crossings(PTS, N, zc).forEach(i => { const n = Math.round(24 / DS); [1, -1].forEach(s => { K.wall(s * (ROAD + 1.2), 0, 1.1, white, i - n, i + n, 2); K.wall(s * (ROAD + 1.15), -3, 0, brick, i - n, i + n, 4); });
      if (first) { first = false; const yaw = yawAt(i), frame = lam(0xf6f4ee); [-1, 1].forEach(e => { const k = K.wrap(i + e * Math.round(10 / DS)); [1, -1].forEach(s => { const [x, z] = side(k, s * (ROAD + 1.6)); const post = new T.Mesh(new T.BoxGeometry(0.6, 9, 0.6), frame); post.position.set(x, HS[k] + 4.5, z); group.add(post); });
        const top = new T.Mesh(new T.BoxGeometry(2 * ROAD + 4, 0.6, 0.6), frame); top.position.set(PTS[k].x, HS[k] + 9, PTS[k].z); top.rotation.y = yaw + Math.PI / 2; group.add(top);
        const beam = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 14), frame); beam.position.set(PTS[k].x, HS[k] + 9.6, PTS[k].z); beam.rotation.y = yaw; group.add(beam);
        const cw = new T.Mesh(new T.BoxGeometry(2 * ROAD + 2, 1.6, 1.2), lam(0x2a2a2a)); cw.position.set(PTS[k].x - TAN[k].x * e * 6, HS[k] + 9.3, PTS[k].z - TAN[k].z * e * 6); cw.rotation.y = yaw + Math.PI / 2; group.add(cw); }); } }));
    // Grachtendorf am Start: schmale hohe Backsteinhäuser mit Giebeln auf der einen Seite, Gracht mit Booten auf der anderen
    const wallC = [0x8a3a2a, 0x6a2e26, 0x9a5a3a, 0x7a4a3a, 0xe8e0d0], roofC = [0x3a3a40, 0x4a3a34, 0x2a2a30];
    for (let i = 0; i < N; i++) { if (!(i < N * 0.06 || i > N * 0.95) || i % 3) continue; [1, -1].forEach(s => { const o = s * (ROAD + 7.5), [x, z] = side(i, o); if (inCanal(x, z) > 0 || Math.abs(z - GR.z) < GR.w + 6) return; if (!free(x, z, 4.5, 3)) return; take(x, z, 4.5);
      house(x, groundH(x, z) - 0.3, z, yawAt(i), 6 + rnd() * 1.5, 7, 8 + rnd() * 4, wallC[Math.floor(rnd() * 5)], roofC[Math.floor(rnd() * 3)], false); }); }
    for (let k = 0; k < 6; k++) { const x = GR.x0 + 20 + rnd() * (GR.x1 - GR.x0 - 40), b = new T.Group(), hull = new T.Mesh(new T.BoxGeometry(2.6, 1, 9), toon([0x2a4a7a, 0x7a2a2a, 0x2a6a4a][k % 3])); hull.position.y = 0.4; b.add(hull); const cab = new T.Mesh(new T.BoxGeometry(2, 1.2, 3), lam(0xf4efe4)); cab.position.set(0, 1.4, -1); b.add(cab); b.position.set(x, CWATER + 0.2, GR.z + (k % 2 ? 2.5 : -2.5)); b.rotation.y = Math.PI / 2; group.add(b); }
    // Tulpenfelder: Rechtecke mit Farbstreifen, folgen dem Gelände
    const fieldTex = cols => { const t = canvasTex(64, 64, (x, w, h) => { const n = 8; for (let k = 0; k < n; k++) { x.fillStyle = k % 2 ? '#4a7a32' : cols[Math.floor(k / 2) % cols.length]; x.fillRect(0, k * h / n, w, h / n); } x.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 90; k++) x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }); t.repeat.set(1, 3); return t; };
    const FM = []; for (let k = 0; k < 10; k++) FM.push(lam(0xffffff, { map: fieldTex(k % 3 ? [COLS[k % 8]] : [COLS[k % 8], COLS[(k * 3 + 1) % 8]]) }));
    const FW = 70, FD = 46;
    for (let x = B.bx0 - 560; x < B.bx1 + 560; x += FW + 6) for (let z = B.bz0 - 560; z < B.bz1 + 560; z += FD + 6) {
      const cx = x + FW / 2, cz = z + FD / 2; if (dist2Track(cx, cz) < ROAD + 6 + Math.hypot(FW, FD) / 2) continue; if (CZ.some(zc => Math.abs(cz - zc) < CW + FD / 2 + 3) || Math.abs(cz - GR.z) < GR.w + FD / 2 + 20) continue;
      if (Math.hypot(cx - MILL[0], cz - MILL[1]) < 60 || rnd() < 0.15) continue;
      const g = new T.PlaneGeometry(FW, FD, 6, 4).rotateX(-Math.PI / 2), pa = g.attributes.position; for (let k = 0; k < pa.count; k++) pa.setY(k, groundH(cx + pa.getX(k), cz + pa.getZ(k)) + 0.15);
      const m = new T.Mesh(g, FM[Math.floor(rnd() * FM.length)]); m.position.set(cx, 0, cz); group.add(m); }
    // Blütenstreifen direkt neben der Straße, abschnittsweise eine Farbe; über den Brücken und im Dorf frei
    const SM = COLS.map(col => new T.MeshBasicMaterial({ side: T.DoubleSide, map: canvasTex(64, 8, (x, w, h) => { x.fillStyle = '#4a7a32'; x.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { x.fillStyle = col; x.fillRect(k * 8 + 1, 0, 5, h); } }) })), SEG = 26;
    const village = i => i < N * 0.07 || i > N * 0.94;
    for (let a = 0; a < N; a += SEG) { let skip = village(a) || village((a + SEG) % N); for (let k = a; k < a + SEG && !skip; k++) if (HS[k % N] > 0.7) skip = true; if (skip) continue;
      [1, -1].forEach((s, j) => { if ((a / SEG + j) % 4 === 3) return; const m = SM[(a / SEG * 3 + j * 5) % SM.length]; if (s > 0) K.ribbon(ROAD + 6.5, ROAD + 36, 0.12, 6, m, a, a + SEG); else K.ribbon(-ROAD - 36, -ROAD - 6.5, 0.12, 6, m, a, a + SEG); }); }
    // Tulpen zum Greifen nah
    const stemG = new T.CylinderGeometry(0.04, 0.05, 0.55, 3).translate(0, 0.27, 0), cupG = new T.CylinderGeometry(0.17, 0.08, 0.3, 6).translate(0, 0.62, 0), FLM = [], FLC = [];
    for (let i = 0; i < N; i++) { if (village(i) || HS[i] > 0.7) continue; const seg = Math.floor(i / SEG), col = COLS[(seg * 5) % 8], col2 = COLS[(seg * 5 + 2) % 8];
      [1, -1].forEach(s => { for (let r = 0; r < 4; r++) { const [x, z] = side(i, s * (ROAD + 2.4 + r * 1.1)); if (inCanal(x, z) > 0) continue; FLM.push(M4(x + TAN[i].x * rnd() * DS, groundH(x, z), z + TAN[i].z * rnd() * DS, rnd() * 6, 1.5 + rnd() * 0.3)); FLC.push(new T.Color(r % 4 === 3 ? col2 : col)); } }); }
    inst(stemG, lam(0x3f8a32), FLM); inst(cupG, lam(0xffffff, { emissive: 0x221111 }), FLM, FLC);
    // Höfe mit Baumgruppen, Weiden, Gras
    const farmT = [];
    for (let k = 0; k < 50; k++) { const x = B.bx0 - 300 + rnd() * (B.bx1 - B.bx0 + 600), z = B.bz0 - 300 + rnd() * (B.bz1 - B.bz0 + 600); if (!free(x, z, 9, 18)) continue; take(x, z, 9);
      house(x, groundH(x, z) - 0.3, z, rnd() < 0.5 ? 0 : Math.PI / 2, 9, 14, 4.5, 0xa8483a, 0x3a3a40, false); for (let j = 0; j < 4; j++) { const tx = x + (rnd() - 0.5) * 34, tz = z + (rnd() - 0.5) * 34; if (free(tx, tz, 3, 6)) { take(tx, tz, 3); farmT.push([tx, tz]); } } }
    C.trees(groundH, farmT);
    C.tufts(groundH, { road: 3, field: 2500, skip: (x, z) => inCanal(x, z) > 0 });
    C.delineators(i => village(i) || HS[i] > 0.7);
    // Windmühlen in Sichtweite; die große Mühle steht an der Geraden der Mühlentakt-Zone
    for (let k = 0; k < 40 && mills.length < 6; k++) { const i = Math.floor((k * 0.173 + 0.05) % 1 * N), s = k % 2 ? 1 : -1, [x, z] = side(i, s * (ROAD + 40 + rnd() * 60)); if (inRange(i, iC0 - 40, iC1 + 40) || inCanal(x, z) > 0 || !free(x, z, 10, 20)) continue; take(x, z, 10); const m = mill(x, z, Math.atan2(PTS[i].x - x, PTS[i].z - z), 1, k % 2 ? 0x3a4a5a : 0x7a3a2a); m.g.position.y = groundH(x, z) - 0.3; mills.push(m); }
    { const [x, z] = MILL; take(x, z, 20); bigMill = mill(x, z, Math.atan2(PTS[Math.round((iC0 + iC1) / 2)].x - x, PTS[Math.round((iC0 + iC1) / 2)].z - z), 2.1, 0x5a3a2a); bigMill.g.position.y = groundH(x, z) - 0.3;
      // Leuchtring um die Nabe: grün, solange du im Takt bist
      glow = new T.Mesh(new T.TorusGeometry(2.4, 0.35, 8, 24), new T.MeshBasicMaterial({ color: 0x7be0a0, transparent: true, opacity: 0 })); glow.position.copy(bigMill.hub.position); bigMill.g.add(glow); }
    [iC0, iC1].forEach((i, e) => { const [x, z] = side(i, -(ROAD + 3)); C.sign(x, groundH(x, z), z, yawAt(i) - Math.PI / 2, e ? 'Ende Mühlentakt' : 'Mühlentakt', e ? 'Rückenwind, wenn du im Takt warst' : 'Gleichmäßig treten, die Mühle zählt mit'); });
    for (let k = 0; k < 6; k++) { const i = K.wrap(iC0 + Math.round((iC1 - iC0) * (k + 0.5) / 6)), [x, z] = side(i, 30); rays.push(C.ray(x, HS[i] + 40, z)); }
    petals = C.windParticles(COLS, { n: 90, size: 0.45 });
    C.clouds(16, 190);
    C.finish();
  }
  const inRange = (i, a, b) => (a <= b ? i >= a && i <= b : i >= a || i <= b);
  return {
    groundMod, groundColor, build, far: 3200,
    theme(n, ctx) { isNight = n; ctxRef = ctx; calmT = 0; sky.set(n); sunG.visible = !n; C.lightTheme(ctx, n ? NIGHT : DAY); farM.color.set(n ? 0x1a2a20 : 0x6a9a48); },
    calmFx(e) { if (e.kind === 'calm-ok' && e.who && e.who.isPlayer) calmT = 25; },
    update(px, pz, t, dt, duel, py, player) {
      if (calmT > 0) calmT -= dt;
      const cz = player && player.cz; inBand = !!(cz && cz.inZone && cz.cad != null && Math.abs(cz.cad - (player.cadT || 90)) <= 7);
      cadNow = player && player.last ? player.last.cad || 0 : 0;
      mills.forEach(m => { m.hub.rotation.z -= m.w * dt; });
      // Große Mühle: in der Zone dreht sie im Takt deiner Kurbel (Kadenz / 30 Umdrehungen pro Minute), sonst gemächlich
      if (bigMill) { const w = cz && cz.inZone ? cadNow / 60 * Math.PI * 2 / 4 : 0.35; bigMill.hub.rotation.z -= w * dt; glow.material.opacity += ((inBand ? 0.9 : calmT > 0 ? 0.5 : 0) - glow.material.opacity) * Math.min(1, dt * 4); }
      rays.forEach((r, k) => { r.material.opacity = (calmT > 0 ? 1 : 0) * (0.3 + 0.12 * Math.sin(t * 0.7 + k)); });
      if (petals) petals.update(px, pz, py, t, dt, calmT > 0);
    }
  };
}
