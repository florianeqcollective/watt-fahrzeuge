// Weinberg-Runde, zweite Fassung (Kevin, 08.12.2026: Verlauf zu brav, kein Höhepunkt, Grafik schwach).
// Verlauf: Start im Weindorf am Fluss, Serpentinen mit fünf Kehren durch die Reben hinauf, Höhenweg mit Blick ins Tal, Abfahrt zurück ins Dorf.
// Höhepunkt „Weinlese“ (calm.js, Art climb): die Kehren ruhig hinauffahren; an jeder Kehre steht ein Winzer und hält dir eine Traube hoch,
// wenn du sie ruhig nimmst; wer den größten Teil ruhig klettert, bekommt Rückenwind für die Abfahrt.
import { toon } from './vehicles.js';
import { waterPlane } from './scenery.js';
import { makeKit, hillHeights, canvasTex, lam, vnoise, sstep } from './rural-kit.js';
const T = THREE;

export const vineHeights = hillHeights;

export function vineScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def, KS } = env;
  const S = def.scale, M = def.marks, RIV = { z: def.river[0] * S, w: def.river[1] * S };
  const inRiver = (x, z) => sstep(RIV.w, RIV.w - 4, Math.abs(z - RIV.z));
  const C = makeKit(env, { seed: 59, blocked: (x, z) => inRiver(x, z) > 0 }), { K, rnd, B, near, side, yawAt, M4, inst, free, take, house, church } = C;
  const iC0 = near(M.calm0), iC1 = near(M.calm1), CPI = M.cps.map(near);
  const [hx, hz, hw] = def.hill, HX = hx * S, HZ = hz * S, HW = hw * S;
  const village = i => i < N * 0.07 || i > N * 0.94;
  // Gelände: Weinberg steigt hinter den Kehren weiter an, Fluss im Tal
  const groundMod = (x, z, h) => { const r = inRiver(x, z); if (r > 0) return Math.min(h, h * (1 - r) - 2.4 * r); const d = dist2Track(x, z), hd2 = ((x - HX) ** 2 + (z - HZ) ** 2) / (HW * HW * 2.4); return h + (40 * Math.exp(-hd2 / 2) + 6 * (vnoise(x, z) + 0.4)) * sstep(ROAD + 8, ROAD + 70, d) * sstep(RIV.w + 4, RIV.w + 60, Math.abs(z - RIV.z)); };
  const tmp = new T.Color();
  const groundColor = (x, z, y, c) => { const n = vnoise(x * 1.6, z * 1.6); c.setRGB(0.5 + 0.06 * n, 0.52 + 0.08 * n, 0.3 + 0.04 * n); if (Math.abs(z - RIV.z) < RIV.w + 12) c.lerp(tmp.setRGB(0.42, 0.6, 0.32), 0.6); if (y > 25) c.lerp(tmp.setRGB(0.62, 0.56, 0.42), sstep(25, 55, y) * 0.5); };
  let sky, sunG, farM, calmT = 0; const rays = [], winzer = []; let leaves = null;
  const DAY = { bg: 0xf0d8a8, fog: 0xf0dcb4, near: 200, far: 1500, hemi: 1.0, sky: 0xfff0d8, ground: 0x8a7a4a, sunI: 1.05, sun: 0xffd8a0 };
  const NIGHT = { bg: 0x141030, fog: 0x1e1a38, near: 80, far: 700, hemi: 0.6, sky: 0x9a90ff, ground: 0x2a2018, sunI: 0.45, sun: 0xb9a8ff };

  function bunting(i, cols) {
    const p = PTS[i], l = LEFT[i], o = ROAD + 2.2, h0 = HS[i], a = new T.Vector3(p.x + l.x * o, h0 + 6.5, p.z + l.z * o), b = new T.Vector3(p.x - l.x * o, h0 + 6.5, p.z - l.z * o);
    [a, b].forEach(q => { const pole = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 7, 6), lam(0x7a5a3a)); pole.position.set(q.x, q.y - 3.3, q.z); group.add(pole); });
    const n = 22, pos = [], col = [];
    for (let k = 0; k < n; k++) { const P = t => new T.Vector3().lerpVectors(a, b, t).setY(a.y - 1.4 * Math.sin(Math.PI * t)); const p0 = P(k / n), p1 = P((k + 0.8) / n), pm = P((k + 0.4) / n); pm.y -= 1.1; pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, pm.x, pm.y, pm.z); const c = new T.Color(cols[k % cols.length]); for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); group.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
  // Winzer mit Hut und Traubenkorb; arm hebt sich, wenn du die Kehre ruhig nimmst
  function vintner(x, y, z, yaw, k) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; group.add(g);
    const shirt = [0x3a6aa0, 0xc8452a, 0x4a8a4a, 0xe8c040, 0x8a4aa0][k % 5];
    const legs = new T.Mesh(new T.CylinderGeometry(0.22, 0.2, 0.9, 8), lam(0x3a3a4a)); legs.position.y = 0.45; g.add(legs);
    const body = new T.Mesh(new T.CylinderGeometry(0.28, 0.3, 0.75, 8), lam(shirt)); body.position.y = 1.25; g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), lam(0xe8b890)); head.position.y = 1.8; g.add(head);
    const hat = new T.Mesh(new T.CylinderGeometry(0.4, 0.42, 0.06, 14), lam(0xd8c080)); hat.position.y = 1.95; g.add(hat); const hat2 = new T.Mesh(new T.CylinderGeometry(0.18, 0.2, 0.18, 12), lam(0xd8c080)); hat2.position.y = 2.04; g.add(hat2);
    const basket = new T.Mesh(new T.CylinderGeometry(0.3, 0.25, 0.35, 10), lam(0x8a6a3a)); basket.position.set(0.45, 0.2, 0.3); g.add(basket);
    const arm = new T.Group(); arm.position.set(0.32, 1.5, 0); g.add(arm); const a = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.65, 6), lam(shirt)); a.position.y = -0.3; arm.add(a);
    const grapes = new T.Group(); grapes.position.y = -0.7; arm.add(grapes); for (let j = 0; j < 7; j++) { const gr = new T.Mesh(new T.SphereGeometry(0.07, 6, 5), lam(0x5a2a6a)); gr.position.set((j % 3 - 1) * 0.08, -Math.floor(j / 3) * 0.09, 0); grapes.add(gr); }
    const star = new T.Sprite(new T.SpriteMaterial({ map: C.X.mist, color: 0xffe080, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); star.scale.set(3, 3, 1); star.position.set(0, 2.6, 0); g.add(star);
    return { g, arm, star, up: 0 };
  }

  function build(groundH) {
    sky = K.skyDome([[0, '#4a7ac8'], [0.36, '#9ec0e0'], [0.46, '#f8d8a8'], [0.5, '#ffd090'], [0.52, '#b8a070'], [1, '#6a5a3a']], [[0, '#050a20'], [0.4, '#1c1d5a'], [0.48, '#4a3a6e'], [0.52, '#201830'], [1, '#0a0810']]);
    sunG = C.sun(0xffb060, B.cx - 1900, 160, B.cz + 900, 640);
    farM = C.farGround(0x7a8a48, 2); C.hills(14, 0x7a8a50, 500, 80, 220); C.mountains([[2600, 0xa0a8c0, 0.8, Math.PI * 0.9, Math.PI * 2.1, 14, false]]);
    // Fluss im Tal mit Ufergehölz
    { const w = waterPlane(group, B.cx, RIV.z, -1.2, B.bx1 - B.bx0 + 2000, RIV.w * 2); w.material.color.set(0x6a88a0); }
    // Weindorf: Fachwerk- und Winzerhäuser dicht an der Straße, Kirche, Fest mit Wimpeln, Zelten, Bänken, Fässern
    const wallC = [0xf4ecdc, 0xf2e2c8, 0xeadfd2, 0xf0d8b8], roofC = [0x9a3a2a, 0x7a2a22, 0x5a4a4a];
    for (let i = 0; i < N; i++) { if (!village(i) || i % 4) continue; [1, -1].forEach(s => { if (rnd() < 0.15) return; const [x, z] = side(i, s * (ROAD + 7.5 + rnd() * 2)), w = 7 + rnd() * 3, d = 9 + rnd() * 3; if (inRiver(x, z) > 0 || !free(x, z, Math.max(w, d) * 0.6, 3)) return; take(x, z, Math.max(w, d) * 0.6);
      house(x, groundH(x, z) - 0.3, z, yawAt(i) + (rnd() < 0.5 ? Math.PI / 2 : 0), w, d, 5.5 + rnd() * 2.5, wallC[Math.floor(rnd() * 4)], roofC[Math.floor(rnd() * 3)], rnd() < 0.4); }); }
    { const i = Math.round(N * 0.975), [x, z] = side(i, -(ROAD + 28)); if (free(x, z, 10, 4)) { take(x, z, 10); church(x, groundH(x, z) - 0.3, z, yawAt(i)); } }
    const FCOL = ['#e8233a', '#ffd21f', '#2a8ad8', '#ffffff', '#3aa04a'];
    [0.965, 0.985, 0.008, 0.025].forEach(f => bunting(Math.round(N * f) % N, FCOL));
    { const tentM = toon(0xf8f4ec), stripe = toon(0xc8453a), wood = lam(0x8a6a44), barrel = lam(0x7a4a2a);
      for (let k = 0; k < 8; k++) { const i = (Math.round(N * 0.955) + k * 8) % N, s = k % 2 ? 1 : -1, [x, z] = side(i, s * (ROAD + 6 + rnd() * 2)); if (!free(x, z, 3.5, 3)) continue; take(x, z, 3.5); const y = groundH(x, z);
        const t = new T.Mesh(new T.ConeGeometry(4, 3.2, 4), k % 2 ? stripe : tentM); t.position.set(x, y + 4.2, z); t.rotation.y = Math.PI / 4 + yawAt(i); group.add(t);
        [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].forEach(([a, b]) => { const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2.8, 5), wood); p.position.set(x + a * Math.cos(t.rotation.y) - b * Math.sin(t.rotation.y), y + 1.4, z + a * Math.sin(t.rotation.y) + b * Math.cos(t.rotation.y)); group.add(p); });
        const table = new T.Mesh(new T.BoxGeometry(3.2, 0.15, 1.1), wood); table.position.set(x, y + 0.85, z); table.rotation.y = yawAt(i); group.add(table);
        for (let j = 0; j < 3; j++) { const b = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.2, 12), barrel); b.position.set(x + TAN[i].x * (j - 1) * 1.3 + LEFT[i].x * s * 2.4, y + 0.6, z + TAN[i].z * (j - 1) * 1.3 + LEFT[i].z * s * 2.4); group.add(b); } } }
    // Rebzeilen am Hang (Instanzen mit Blattwerk und Lücken), Richtung je Feld leicht anders
    const leafTex = canvasTex(128, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#5a4030'; for (let k = 6; k < w; k += 21) x.fillRect(k, h * 0.55, 3, h * 0.45);
      for (let k = 0; k < 260; k++) { const cx = Math.random() * w, cy = h * 0.08 + Math.random() * h * 0.55 + Math.sin(cx * 0.15) * 4; x.fillStyle = ['#ffffff', '#d8e8c0', '#b8d0a0', '#e8f0d0'][k % 4]; x.beginPath(); x.arc(cx, cy, 3 + Math.random() * 5, 0, 7); x.fill(); }
      for (let k = 0; k < 14; k++) { x.fillStyle = '#5a2a6a'; x.beginPath(); x.arc(Math.random() * w, h * 0.45 + Math.random() * h * 0.12, 2.5, 0, 7); x.fill(); } }); leafTex.repeat.set(5, 1);
    const rowG = new T.BoxGeometry(0.7, 1.5, 1).translate(0, 0.75, 0), postG = new T.CylinderGeometry(0.06, 0.06, 1.7, 4).translate(0, 0.85, 0), RM = [], RC = [], PM = [];
    const up = new T.Vector3(0, 0, 1), dir = new T.Vector3(), q = new T.Quaternion(), dm = new T.Object3D(), P = 64;
    for (let x = B.bx0 - 260; x < B.bx1 + 260; x += P) for (let z = B.bz0 - 260; z < B.bz1 + 260; z += P) {
      const cx = x + P / 2, cz = z + P / 2, d = dist2Track(cx, cz); if (d > 230 || rnd() < 0.1) continue; if (Math.abs(cz - RIV.z) < RIV.w + 30) continue;
      if (!free(cx, cz, P * 0.4, -1e9)) continue;
      const edge = d < ROAD + 6 + P * 0.75, a = rnd() * 0.5 + (Math.abs(cx - HX) < HW * 1.6 ? 0 : Math.PI / 2), ca = Math.cos(a), sa = Math.sin(a), col = new T.Color().setHSL(0.22 + rnd() * 0.06, 0.5, 0.3 + rnd() * 0.08);
      for (let r = -P / 2 + 2; r < P / 2; r += 4) for (let u = -P / 2 + 2; u < P / 2 - 2; u += 11) {
        const x0 = cx + ca * u - sa * r, z0 = cz + sa * u + ca * r, x1 = x0 + ca * 10, z1 = z0 + sa * 10, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (edge && dist2Track(mx, mz) < ROAD + 8) continue;
        const y0 = groundH(x0, z0), y1 = groundH(x1, z1); dir.set(x1 - x0, y1 - y0, z1 - z0); const len = dir.length(); dir.normalize(); q.setFromUnitVectors(up, dir);
        dm.position.set(mx, (y0 + y1) / 2 - 0.1, mz); dm.quaternion.copy(q); dm.scale.set(1, 1, len); dm.updateMatrix(); RM.push(dm.matrix.clone()); RC.push(col.clone().multiplyScalar(0.75).offsetHSL(0, 0, (rnd() - 0.5) * 0.05));
        dm.quaternion.identity(); dm.scale.set(1, 1, 1); dm.position.set(x0, y0 - 0.1, z0); dm.updateMatrix(); PM.push(dm.matrix.clone()); } }
    inst(rowG, lam(0xffffff, { map: leafTex, alphaTest: 0.45, side: T.DoubleSide }), RM, RC); inst(postG, lam(0x8a7a6a), PM);
    // Trockenmauern in den Kehren, Zypressen und Walnussbäume, Gras
    const stone = lam(0xffffff, { side: T.DoubleSide, map: C.X.rock });
    for (let i = 0; i < N; i++) { if (!(KS[i] > 0.012) || village(i) || KS[(i + N - 1) % N] > 0.012) continue; let j = i; while (j < i + N / 4 && KS[(j + 1) % N] > 0.012) j++; const pad = Math.round(25 / DS); [1, -1].forEach(s => K.wall(s * (ROAD + 1.4), -0.3, 0.9, stone, i - pad, j + pad, 3)); }
    const cyp = [], wal = [];
    for (let k = 0; k < 4000 && cyp.length + wal.length < 420; k++) { const x = B.bx0 - 400 + rnd() * (B.bx1 - B.bx0 + 800), z = B.bz0 - 400 + rnd() * (B.bz1 - B.bz0 + 800); if (!free(x, z, 3, 6)) continue; take(x, z, 3); (rnd() < 0.5 ? cyp : wal).push([x, z, rnd() < 0.5 ? 12 + rnd() * 6 : 9 + rnd() * 5]); }
    C.trees(groundH, cyp, 'poplar'); C.trees(groundH, wal);
    // Ufergehölz am Fluss
    { const sp = []; for (let x = B.bx0 - 600; x < B.bx1 + 600; x += 18) [-1, 1].forEach(s => { const z = RIV.z + s * (RIV.w + 6 + rnd() * 6); if (free(x, z, 3, 6)) { take(x, z, 3); sp.push([x, z, 8 + rnd() * 6]); } }); C.trees(groundH, sp); }
    C.tufts(groundH, { road: 3, field: 1500, skip: (x, z) => inRiver(x, z) > 0 });
    C.delineators(i => village(i));
    // Weinlese: Schilder, Winzer an den Kehren (Innenseite), Lichtstrahlen für den Erfolg
    [iC0, iC1].forEach((i, e) => { const [x, z] = side(i, -(ROAD + 3)); C.sign(x, groundH(x, z), z, yawAt(i) - Math.PI / 2, e ? 'Ende Weinlese' : 'Weinlese', e ? 'Rückenwind für die Abfahrt' : 'Ruhig klettern · jede Kehre zählt'); });
    CPI.forEach((i, k) => { const s = (env.KSG ? env.KSG[i] : KS[i]) >= 0 ? 1 : -1; let [x, z] = side(i, s * (ROAD + 3.5)); if (dist2Track(x, z) < ROAD + 2) [x, z] = side(i, -s * (ROAD + 3.5)); winzer.push(vintner(x, groundH(x, z), z, Math.atan2(PTS[i].x - x, PTS[i].z - z), k)); });
    for (let k = 0; k < 6; k++) { const i = K.wrap(iC0 + Math.round(((iC1 > iC0 ? iC1 : iC1 + N) - iC0) * (k + 0.5) / 6)), [x, z] = side(i, 30); rays.push(C.ray(x, HS[i] + 40, z)); }
    leaves = C.windParticles(['#c8a040', '#a8b040', '#d88a30', '#7a3a6a'], { n: 70 });
    C.clouds(10, 220);
    C.finish();
  }
  return {
    groundMod, groundColor, build, far: 3400,
    theme(n, ctx) { calmT = 0; sky.set(n); sunG.visible = !n; C.lightTheme(ctx, n ? NIGHT : DAY); farM.color.set(n ? 0x201a14 : 0x7a8a48); winzer.forEach(w => { w.up = 0; }); },
    calmFx(e) {
      if (!e.who || !e.who.isPlayer) return;
      if (e.kind === 'calm-ok') calmT = 25;
      if (e.kind === 'calm-cp' && e.data && e.data.ok) { const w = winzer[Math.min(winzer.length - 1, e.data.n - 1)]; if (w) w.up = 4; }
    },
    update(px, pz, t, dt, duel, py) {
      if (calmT > 0) calmT -= dt;
      winzer.forEach(w => { if (w.up > 0) w.up -= dt; const k = w.up > 0 ? 1 : 0; w.arm.rotation.z += ((k ? Math.PI * 0.95 : 0.15) - w.arm.rotation.z) * Math.min(1, dt * 6); w.star.material.opacity += ((k ? 0.9 : 0) - w.star.material.opacity) * Math.min(1, dt * 5); w.g.position.y += 0; });
      rays.forEach((r, k) => { r.material.opacity = (calmT > 0 ? 1 : 0) * (0.3 + 0.12 * Math.sin(t * 0.7 + k)); });
      if (leaves) leaves.update(px, pz, py, t, dt, calmT > 0);
    }
  };
}
