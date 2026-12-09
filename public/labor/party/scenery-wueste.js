// Staubpiste (Flo, 09.12.2026: „eine Strecke, die ganz nah an das Video drankommt“): Wüste mit roten Tafelbergen, Staubpiste, Strommasten mit
// durchhängenden Leitungen, Wracks, Felsen und Dornbüschen, tiefe warme Sonne, Dunst, aufgewirbelter Staub. Aufbau wie die anderen Landstrecken (rural-kit.js).
import { makeKit, hillHeights, canvasTex, lam, vnoise, sstep } from './rural-kit.js';
const T = THREE;

export const desertHeights = hillHeights;

export function desertScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def } = env;
  const C = makeKit(env, { seed: 83 }), { K, rnd, B, side, yawAt, M4, inst, free, take } = C;
  // Gelände: sanfte Dünen abseits der Piste, Fahrspur bleibt eben
  const groundMod = (x, z, h) => h + 3.2 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.0087) * sstep(18, 80, dist2Track(x, z));
  const tmp = new T.Color();
  const groundColor = (x, z, y, c) => {
    const n = vnoise(x * 0.9, z * 0.9), m = vnoise(x * 0.02, z * 0.02);
    c.setRGB(0.93 + 0.07 * n - 0.06 * m, 0.8 + 0.08 * n - 0.06 * m, 0.66 + 0.06 * n);
    const d = dist2Track(x, z); if (d < ROAD + 6) c.lerp(tmp.setRGB(0.7, 0.55, 0.42), 0.5 * (1 - d / (ROAD + 6)));
  };
  let sky, sunG, farM, dust = null;
  const DAY = { bg: 0xe4aa72, fog: 0xd8a878, near: 120, far: 1500, hemi: 0.95, sky: 0xffd8b0, ground: 0x7a4a2a, sunI: 1.25, sun: 0xffb878 };
  const NIGHT = { bg: 0x1a1020, fog: 0x2a1c2c, near: 60, far: 700, hemi: 0.5, sky: 0x8a7ab0, ground: 0x2a1810, sunI: 0.4, sun: 0xb0a0ff };

  function strata() {   // Schichtung der Tafelberge: Streifen in Rot-, Orange- und Brauntönen
    return canvasTex(64, 256, (x, w, h) => { let y = 0; while (y < h) { const th = 4 + Math.random() * 16; x.fillStyle = ['#b4623a', '#c4743c', '#9a4a2c', '#d08a50', '#8a4028', '#c0683a'][Math.floor(Math.random() * 6)]; x.fillRect(0, y, w, th); y += th; }
      for (let k = 0; k < 400; k++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,220,170,.10)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 6); } });
  }
  function mesa(x, y, z, w, h, mat) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rnd() * 3;
    const layers = 4 + Math.floor(rnd() * 3); let cy = 0, cw = w;
    for (let k = 0; k < layers; k++) {
      const lh = (h / layers) * (0.8 + rnd() * 0.5), top = cw * (k === layers - 1 ? 0.92 : 0.8 + rnd() * 0.14);
      const geo = new T.CylinderGeometry(top, cw, lh, 9, 2); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const f = 1 + (vnoise(pa.getX(i) * 0.05 + k * 7, pa.getZ(i) * 0.05) - 0.5) * 0.25; pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); }
      geo.computeVertexNormals(); const m = new T.Mesh(geo, mat); m.position.y = cy + lh / 2; g.add(m); cy += lh; cw = top * 0.95;
    }
    group.add(g); return g;
  }
  function pole(x, y, z, yaw) {
    const wood = lam(0x4a3626), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; group.add(g);
    const p = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 11, 6), wood); p.position.y = 5.5; g.add(p);
    const a = new T.Mesh(new T.BoxGeometry(5.2, 0.2, 0.2), wood); a.position.y = 10.2; g.add(a);
    const b = new T.Mesh(new T.BoxGeometry(3.6, 0.18, 0.18), wood); b.position.y = 8.6; g.add(b);
    return g;
  }
  function wreck(x, y, z, yaw, kind) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set((rnd() - 0.5) * 0.12, yaw, (rnd() - 0.5) * 0.3);
    const rust = [0x7a3a22, 0x5a4a38, 0x8a5a30, 0x4a5a48][kind % 4], dark = lam(0x222222), body = lam(rust);
    const base = new T.Mesh(new T.BoxGeometry(2.0, 0.9, 4.6), body); base.position.y = 0.9; g.add(base);
    const cab = new T.Mesh(new T.BoxGeometry(1.8, 0.9, 2.2), lam(rust)); cab.position.set(0, 1.8, kind % 2 ? -0.4 : 0.3); g.add(cab);
    const win = new T.Mesh(new T.BoxGeometry(1.84, 0.4, 1.6), dark); win.position.set(0, 1.85, cab.position.z); g.add(win);
    [[-1, -1.5], [1, -1.5], [-1, 1.5], [1, 1.5]].forEach(([sx, sz], i) => { if (kind % 3 === 0 && i === 1) return; const w = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.35, 12).rotateZ(Math.PI / 2), dark); w.position.set(sx * 1.05, 0.46, sz); g.add(w); });
    group.add(g); return g;
  }

  function build(groundH) {
    sky = K.skyDome([[0, '#2f66b0'], [0.3, '#5f90c8'], [0.43, '#c8c0b0'], [0.5, '#f0b070'], [0.52, '#a86a40'], [1, '#6a4020']], [[0, '#050818'], [0.4, '#1c1a48'], [0.48, '#4a3050'], [0.52, '#201420'], [1, '#0a0608']]);
    sunG = C.sun(0xffa458, B.cx - 1900, 150, B.cz + 900, 760);
    farM = C.farGround(0xa8683a, 2); C.hills(16, 0xa0623a, 500, 40, 140);
    // Tafelberge in einem Ring um die Strecke, nahe und ferne
    const sm = [lam(0xffffff, { map: strata() }), lam(0xe8c8b0, { map: strata() }), lam(0xd0a890, { map: strata() })];
    for (let k = 0, n = 0; k < 900 && n < 26; k++) {
      const x = B.bx0 - 700 + rnd() * (B.bx1 - B.bx0 + 1400), z = B.bz0 - 700 + rnd() * (B.bz1 - B.bz0 + 1400), d = dist2Track(x, z); if (d < 170) continue;
      const w = 50 + rnd() * 90, h = 40 + rnd() * 110; if (!free(x, z, w, 100)) continue; take(x, z, w * 1.3); mesa(x, groundH(x, z) - 4, z, w, h, sm[n % 3]); n++;
    }
    // Strommasten mit Leitungen entlang der Piste, ein Stück abseits
    const poles = []; const step = Math.round(70 / DS);
    for (let i = 0; i < N; i += step) { const [x, z] = side(i, ROAD + 24); if (!free(x, z, 2, 6)) continue; take(x, z, 2); poles.push({ x, y: groundH(x, z), z, yaw: yawAt(i) }); pole(x, groundH(x, z), z, yawAt(i)); }
    { const pos = []; for (let k = 0; k + 1 < poles.length; k++) { const a = poles[k], b = poles[k + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) > 130) continue; for (const [oy, ox] of [[10.1, -2.2], [10.1, 2.2], [8.5, 0]]) { let px = a.x, py = a.y + oy, pz = a.z;
        for (let s = 1; s <= 8; s++) { const t = s / 8, qx = a.x + (b.x - a.x) * t, qz = a.z + (b.z - a.z) * t, qy = a.y + (b.y - a.y) * t + oy - 2.2 * Math.sin(Math.PI * t); pos.push(px, py, pz, qx, qy, qz); px = qx; py = qy; pz = qz; } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); group.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1a1412 }))); }
    // Wracks an der Piste
    for (let k = 0; k < 16; k++) { const i = ((Math.floor(rnd() * N) % N) + N) % N, s = rnd() < 0.5 ? 1 : -1, [x, z] = side(i, s * (ROAD + 9 + rnd() * 25)); if (!free(x, z, 4, 6)) continue; take(x, z, 4); wreck(x, groundH(x, z) - 0.1, z, rnd() * 6, k); }
    // Felsbrocken und Dornbüsche (Instanzen)
    { const rg = new T.DodecahedronGeometry(1, 0), rm = lam(0xb07a54), R = [], RC = [];
      for (let k = 0; k < 4000 && R.length < 260; k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (dist2Track(x, z) < ROAD + 4) continue; const s = 0.5 + rnd() * rnd() * 3.5; R.push(M4(x, groundH(x, z) + s * 0.2, z, rnd() * 6, s * (1 + rnd() * 0.6), s * 0.7, s)); RC.push(new T.Color().setHSL(0.05 + rnd() * 0.03, 0.4, 0.3 + rnd() * 0.15)); }
      inst(rg, rm, R, RC);
      const bg = new T.IcosahedronGeometry(1, 0), bm = lam(0x8a7a40), Bq = [], BC = [];
      for (let k = 0; k < 6000 && Bq.length < 700; k++) { const x = B.bx0 - 300 + rnd() * (B.bx1 - B.bx0 + 600), z = B.bz0 - 300 + rnd() * (B.bz1 - B.bz0 + 600); if (dist2Track(x, z) < ROAD + 2.5) continue; const s = 0.35 + rnd() * 0.8; Bq.push(M4(x, groundH(x, z) + s * 0.4, z, rnd() * 6, s * 1.4, s * 0.8, s * 1.4)); BC.push(new T.Color().setHSL(0.13 + rnd() * 0.05, 0.35, 0.28 + rnd() * 0.12)); }
      inst(bg, bm, Bq, BC); }
    C.clouds(8, 260);
    const dm = new T.SpriteMaterial({ map: C.X.mist, color: 0xc8996a, transparent: true, opacity: 0.0, depthWrite: false, fog: true }), N_D = 46, ds = [];
    for (let k = 0; k < N_D; k++) { const sp = new T.Sprite(dm.clone()); sp.visible = false; group.add(sp); ds.push({ sp, age: k / N_D, lat: (rnd() - 0.5) * 3, sc: 0.7 + rnd() * 0.8 }); }
    let lx = null, lz = null, dx = 0, dz = -1;
    dust = { update(px, pz, py, t, dt) {
      if (lx !== null && dt > 0) { const vx = px - lx, vz = pz - lz, v = Math.hypot(vx, vz); if (v > 0.001) { dx += (vx / v - dx) * Math.min(1, dt * 4); dz += (vz / v - dz) * Math.min(1, dt * 4); } } lx = px; lz = pz;
      const sp = Math.hypot(dx, dz) || 1, fx = dx / sp, fz = dz / sp;
      ds.forEach(u => { u.age += dt * 0.28; if (u.age > 1) { u.age -= 1; u.lat = (rnd() - 0.5) * 3; } const a = u.age, back = 3 + a * 34;
        u.sp.visible = true; u.sp.position.set(px - fx * back - fz * u.lat * (1 + a * 3), py + 0.5 + a * 4.5, pz - fz * back + fx * u.lat * (1 + a * 3));
        const s = (3 + a * 11) * u.sc; u.sp.scale.set(s, s * 0.8, 1); u.sp.material.opacity = Math.sin(Math.PI * Math.min(1, a * 1.15)) * 0.32; });
    } };
    C.finish();
  }
  return {
    groundMod, groundColor, build, far: 3600,
    theme(n, ctx) { sky.set(n); sunG.visible = !n; C.lightTheme(ctx, n ? NIGHT : DAY); farM.color.set(n ? 0x2a1810 : 0xa8683a); },
    update(px, pz, t, dt, duel, py) { if (dust) dust.update(px, pz, py || 0, t, dt, true); }
  };
}
