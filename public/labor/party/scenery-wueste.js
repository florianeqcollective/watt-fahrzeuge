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
    const n = vnoise(x * 0.9, z * 0.9), m = vnoise(x * 0.02, z * 0.02) * 0.7 + vnoise(x * 0.006 + 40, z * 0.006) * 0.9, q = vnoise(x * 0.12 + 9, z * 0.12);
    c.setRGB(0.64 + 0.14 * n - 0.26 * m + 0.14 * q, 0.57 + 0.1 * n - 0.22 * m + 0.1 * q, 0.47 + 0.08 * n - 0.16 * m + 0.08 * q);
    const d = dist2Track(x, z); if (d < ROAD + 6) c.lerp(tmp.setRGB(0.5, 0.42, 0.34), 0.5 * (1 - d / (ROAD + 6)));
  };
  let sunC, cam = null, sky, sunG, farM, dust = null, cloudMats = [];
  const DAY = { bg: 0xb08c68, fog: 0xa88462, near: 90, far: 1300, hemi: 0.5, sky: 0xf0d4b0, ground: 0x5a4a3c, sunI: 1.45, sun: 0xffc690 };
  const NIGHT = { bg: 0x1a1020, fog: 0x2a1c2c, near: 60, far: 700, hemi: 0.5, sky: 0x8a7ab0, ground: 0x2a1810, sunI: 0.4, sun: 0xb0a0ff };

  function strata() {   // Schichtung der Tafelberge: Bänder, senkrechte Erosionsrillen, Risse, Körnung
    return canvasTex(256, 512, (x, w, h) => { let y = 0; const pal = ['#7a4a32', '#8f5c3c', '#5e3a28', '#a06c48', '#4e3224', '#85563c', '#3a2a20', '#9a6a46'];
      while (y < h) { const th = 5 + Math.random() * 26; x.fillStyle = pal[Math.floor(Math.random() * pal.length)]; x.fillRect(0, y, w, th); y += th; }
      for (let k = 0; k < 900; k++) { const px = Math.random() * w, ln = 20 + Math.random() * 140; x.fillStyle = Math.random() < 0.55 ? 'rgba(20,8,4,.16)' : 'rgba(255,200,140,.12)'; x.fillRect(px, Math.random() * h, 1 + Math.random() * 3, ln); }
      for (let k = 0; k < 60; k++) { const px = Math.random() * w, ww = 4 + Math.random() * 16; const g = x.createLinearGradient(px, 0, px + ww, 0); g.addColorStop(0, 'rgba(10,4,2,0)'); g.addColorStop(0.5, 'rgba(10,4,2,.32)'); g.addColorStop(1, 'rgba(10,4,2,0)'); x.fillStyle = g; x.fillRect(px, 0, ww, h); }
      { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      for (let k = 0; k < 40; k++) { x.strokeStyle = 'rgba(15,6,3,.55)'; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); let cx = Math.random() * w, cy = Math.random() * h; x.moveTo(cx, cy); for (let j = 0; j < 7; j++) { cx += (Math.random() - 0.5) * 10; cy += 8 + Math.random() * 22; x.lineTo(cx, cy); } x.stroke(); }
      for (let k = 0; k < 9000; k++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,225,180,.10)'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
  }
  function mesa(x, y, z, w, h, mat) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rnd() * 3;
    const layers = 4 + Math.floor(rnd() * 3); let cy = 0, cw = w;
    for (let k = 0; k < layers; k++) {
      const lh = (h / layers) * (0.8 + rnd() * 0.5), top = cw * (k === layers - 1 ? 0.92 : (k > 0 && rnd() < 0.28 ? 1.1 : 0.8 + rnd() * 0.14));
      const geo = new T.CylinderGeometry(top, cw, lh, 28, 3); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const ang = Math.atan2(pa.getZ(i), pa.getX(i)), f = 1 + (vnoise(pa.getX(i) * 0.05 + k * 7, pa.getZ(i) * 0.05) - 0.5) * 0.45 + 0.1 * Math.sin(ang * 9 + k * 3) + 0.06 * Math.sin(ang * 21 + k); pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); }
      geo.computeVertexNormals(); const m = new T.Mesh(geo, mat); m.position.y = cy + lh / 2; g.add(m); cy += lh; cw = top * 0.95;
    }
    const tal = new T.Mesh(new T.CylinderGeometry(w * 1.0, w * 1.7, h * 0.22, 24, 2, true), mat); tal.position.y = h * 0.06; g.add(tal);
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
    sky = K.skyDome([[0, '#3a68a8'], [0.25, '#5a88c0'], [0.4, '#92aac4'], [0.47, '#c4a484'], [0.5, '#b08a64'], [0.52, '#5a3c28'], [1, '#382818']], [[0, '#050818'], [0.4, '#1c1a48'], [0.48, '#4a3050'], [0.52, '#201420'], [1, '#0a0608']]);
    sunG = C.sun(0xffa458, B.cx - 1900, 150, B.cz + 900, 1100); sunC = C.sun(0xfff4dc, B.cx - 1900, 150, B.cz + 900, 260);
    farM = C.farGround(0x8a6444, 2); C.hills(4, 0x8a6444, 900, 20, 50);
    // Tafelberge in einem Ring um die Strecke, nahe und ferne
    const sm = [lam(0xd8c0b0, { map: strata() }), lam(0xb89c8c, { map: strata() }), lam(0xa08878, { map: strata() })];
    for (let k = 0, n = 0; k < 900 && n < 34; k++) {
      const x = B.bx0 - 700 + rnd() * (B.bx1 - B.bx0 + 1400), z = B.bz0 - 700 + rnd() * (B.bz1 - B.bz0 + 1400), d = dist2Track(x, z); if (d < 130) continue;
      const w = 60 + rnd() * 120, h = 70 + rnd() * 150; if (!free(x, z, w, 100)) continue; take(x, z, w * 1.3); mesa(x, groundH(x, z) - 4, z, w, h, sm[n % 3]); n++;
    }
    // ferne Felsrücken statt glatter Kuppen: viele kleine Tafelberge am Horizont
    for (let k = 0, n = 0; k < 600 && n < 40; k++) { const ang = rnd() * 6.283, r = 700 + rnd() * 900, x = B.cx + Math.cos(ang) * r * 1.3, z = B.cz + Math.sin(ang) * r * 1.3; if (dist2Track(x, z) < 200) continue; mesa(x, groundH(x, z) - 3, z, 30 + rnd() * 70, 25 + rnd() * 70, sm[n % 3]); n++; }
    // Strommasten mit Leitungen entlang der Piste, ein Stück abseits
    const poles = []; const step = Math.round(70 / DS);
    for (let i = 0; i < N; i += step) { const [x, z] = side(i, ROAD + 24); if (!free(x, z, 2, 6)) continue; take(x, z, 2); poles.push({ x, y: groundH(x, z), z, yaw: yawAt(i) }); pole(x, groundH(x, z), z, yawAt(i)); }
    { const pos = []; for (let k = 0; k + 1 < poles.length; k++) { const a = poles[k], b = poles[k + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) > 130) continue; for (const [oy, ox] of [[10.1, -2.2], [10.1, 2.2], [8.5, 0]]) { let px = a.x, py = a.y + oy, pz = a.z;
        for (let s = 1; s <= 8; s++) { const t = s / 8, qx = a.x + (b.x - a.x) * t, qz = a.z + (b.z - a.z) * t, qy = a.y + (b.y - a.y) * t + oy - 2.2 * Math.sin(Math.PI * t); pos.push(px, py, pz, qx, qy, qz); px = qx; py = qy; pz = qz; } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); group.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1a1412 }))); }
    // Wracks an der Piste
    for (let k = 0; k < 16; k++) { const i = ((Math.floor(rnd() * N) % N) + N) % N, s = rnd() < 0.5 ? 1 : -1, [x, z] = side(i, s * (ROAD + 9 + rnd() * 25)); if (!free(x, z, 4, 6)) continue; take(x, z, 4); wreck(x, groundH(x, z) - 0.1, z, rnd() * 6, k); }
    // Felsbrocken und Dornbüsche (Instanzen)
    { const rg = new T.DodecahedronGeometry(1, 0), rm = lam(0x8a5638), R = [], RC = [];
      for (let k = 0; k < 9000 && R.length < 900; k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (dist2Track(x, z) < ROAD + 4) continue; const s = 0.5 + rnd() * rnd() * 3.5; R.push(M4(x, groundH(x, z) + s * 0.2, z, rnd() * 6, s * (1 + rnd() * 0.6), s * 0.7, s)); RC.push(new T.Color().setHSL(0.05 + rnd() * 0.03, 0.45, 0.22 + rnd() * 0.14)); }
      inst(rg, rm, R, RC);
      const bg = new T.IcosahedronGeometry(1, 0), bm = lam(0x8a7a40), Bq = [], BC = [];
      for (let k = 0; k < 14000 && Bq.length < 2000; k++) { const x = B.bx0 - 300 + rnd() * (B.bx1 - B.bx0 + 600), z = B.bz0 - 300 + rnd() * (B.bz1 - B.bz0 + 600); if (dist2Track(x, z) < ROAD + 2.5) continue; const s = 0.35 + rnd() * 0.8; Bq.push(M4(x, groundH(x, z) + s * 0.4, z, rnd() * 6, s * 1.4, s * 0.8, s * 1.4)); BC.push(new T.Color().setHSL(0.13 + rnd() * 0.05, 0.35, 0.28 + rnd() * 0.12)); }
      inst(bg, bm, Bq, BC); }
    { const mk = (rim) => canvasTex(256, 128, (x, w, h) => { const blobs = []; for (let k = 0; k < 90; k++) blobs.push([30 + Math.random() * 196, 34 + Math.random() * 56, 10 + Math.random() * 28]);
        blobs.forEach(([cx, cy, r]) => { const g = x.createRadialGradient(cx, cy - r * 0.35, 1, cx, cy, r); g.addColorStop(0, rim ? 'rgba(190,176,170,.9)' : 'rgba(255,240,222,.95)'); g.addColorStop(0.7, rim ? 'rgba(196,180,172,.75)' : 'rgba(238,214,200,.8)'); g.addColorStop(1, 'rgba(120,120,150,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); });
        if (rim) { x.globalCompositeOperation = 'source-atop'; const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(255,200,150,.14)'); g2.addColorStop(0.5, 'rgba(255,170,90,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
        const sh = x.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.65, 'rgba(70,80,120,0)'); sh.addColorStop(1, 'rgba(70,80,120,.55)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = sh; x.fillRect(0, 0, w, h); });
      const ct = [mk(false), mk(true), mk(true)];
      cloudMats = [0xffffff, 0xfff0e0, 0xe8dcd0].map((c, i) => new T.SpriteMaterial({ map: ct[i], color: c, transparent: true, depthWrite: false, fog: false }));
      for (let k = 0; k < 56; k++) { const sp = new T.Sprite(cloudMats[k % 3]), ang = rnd() * 6.283, r = 2200 + rnd() * 900, sc = 500 + rnd() * 800; sp.position.set(B.cx + Math.cos(ang) * r, 260 + rnd() * 700, B.cz + Math.sin(ang) * r); sp.scale.set(sc, sc * 0.45, 1); group.add(sp); } }
    const dmat = [0xe0a060, 0x9a5c34, 0xf4c080].map(c => new T.SpriteMaterial({ map: C.X.mist, color: c, transparent: true, opacity: 0.0, depthWrite: false, fog: true })), N_D = 64, ds = [];
    for (let k = 0; k < N_D; k++) { const sp = new T.Sprite(dmat[k % 3].clone()); sp.visible = false; group.add(sp); ds.push({ sp, age: k / N_D, wl: k % 2 ? 1 : -1, lat: 0, sc: 0.6 + rnd() * 0.9, dr: (rnd() - 0.5), kind: k % 3 }); }
    // Staubwände am Horizont (Videovorlage: dichte Schleier hinter und neben den Fahrzeugen)
    for (let k = 0; k < 14; k++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: C.X.mist, color: k % 2 ? 0xd89458 : 0xb87848, transparent: true, opacity: 0.34, depthWrite: false, fog: false })), ang = rnd() * 6.283, r = 1500 + rnd() * 700, sc = 600 + rnd() * 700;
      sp.position.set(B.cx + Math.cos(ang) * r, 70 + rnd() * 60, B.cz + Math.sin(ang) * r); sp.scale.set(sc * 1.6, sc * 0.35, 1); group.add(sp); }
    let lx = null, lz = null, dx = 0, dz = -1;
    dust = { update(px, pz, py, t, dt, _d, pl) {
      if (lx !== null && dt > 0) { const vx = px - lx, vz = pz - lz, v = Math.hypot(vx, vz); if (v > 0.001) { dx += (vx / v - dx) * Math.min(1, dt * 4); dz += (vz / v - dz) * Math.min(1, dt * 4); } } lx = px; lz = pz;
      const sp = Math.hypot(dx, dz) || 1, fx = dx / sp, fz = dz / sp, spd = Math.min(1, ((pl && pl.v) || 8) / 14);
      ds.forEach(u => { u.age += dt * (0.2 + 0.1 * spd); if (u.age > 1) { u.age -= 1; u.sc = 0.6 + rnd() * 0.9; u.dr = (rnd() - 0.5); } const a = u.age, back = 6 + a * 34 * (0.5 + spd * 0.7), lat = u.wl * 1.1 + u.wl * a * 5 + u.dr * a * 6;
        u.sp.visible = true; u.sp.position.set(px - fx * back - fz * lat, py + 0.35 + a * 3.2 + (u.kind === 2 ? 1.2 : 0), pz - fz * back + fx * lat);
        const s = (1.6 + a * 8.5) * u.sc; u.sp.scale.set(s, s * 0.7, 1); const cd = cam ? Math.hypot(u.sp.position.x - cam.position.x, u.sp.position.y - cam.position.y, u.sp.position.z - cam.position.z) : 30, fade = sstep(5, 20, cd);
        u.sp.material.opacity = Math.sin(Math.PI * Math.min(1, a * 1.1)) * (u.kind === 1 ? 0.24 : 0.2) * (0.3 + 0.7 * spd) * fade; });
    } };
    { const bt = canvasTex(64, 64, (x, w, h) => { for (let k = 0; k < 26; k++) { const bx = 8 + Math.random() * 48, a = (Math.random() - 0.5) * 0.9; x.strokeStyle = ['#6a5a3c', '#8a7450', '#4a3c26', '#9a8460'][k % 4]; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + a * 18, h * 0.5, bx + a * 40, 6 + Math.random() * 24); x.stroke(); } });
      const cg = new T.PlaneGeometry(1.3, 0.9).translate(0, 0.45, 0);
      const bms = [0xffffff, 0xcdb48c, 0x8a7458].map(c => lam(c, { map: bt, alphaTest: 0.4, side: T.DoubleSide })), LS = [[], [], []], L = { push: (...a) => { const g = Math.floor(rnd() * 3); LS[g].push(...a); } };
      for (let i = 0; i < N; i++) for (let k = 0; k < 7; k++) { const sd = rnd() < 0.5 ? 1 : -1, [x, z] = side(i, sd * (ROAD + 1.2 + Math.pow(rnd(), 1.5) * 20)); if (!free(x, z, 1, 1)) continue; { const ya = rnd() * 6.3, a1 = 0.8 + rnd() * 1.2, a2 = 0.6 + rnd() * 0.9, a3 = 0.8 + rnd() * 1.2; L.push(M4(x, groundH(x, z) - 0.03, z, ya, a1, a2, a3), M4(x, groundH(x, z) - 0.03, z, ya + 1.57, a1, a2, a3)); } }
      for (let k = 0; k < 5200; k++) { const x = B.bx0 - 200 + rnd() * (B.bx1 - B.bx0 + 400), z = B.bz0 - 200 + rnd() * (B.bz1 - B.bz0 + 400); if (dist2Track(x, z) < ROAD + 2) continue; { const ya = rnd() * 6.3, a1 = 0.9 + rnd() * 1.4, a2 = 0.7 + rnd(), a3 = 0.9 + rnd() * 1.4; L.push(M4(x, groundH(x, z) - 0.03, z, ya, a1, a2, a3), M4(x, groundH(x, z) - 0.03, z, ya + 1.57, a1, a2, a3)); } }
      LS.forEach((l, i) => inst(cg, bms[i], l)); }
    // Schilder am Rand (Videovorlage: Reklame- und Warntafeln)
    { const texts = ['TANKEN 40 KM', 'WASSER', 'GEFAHR', 'MOTEL', 'RENNEN HEUTE']; for (let k = 0; k < 8; k++) { const i = ((Math.floor(rnd() * N) % N) + N) % N, sd = rnd() < 0.5 ? 1 : -1, [x, z] = side(i, sd * (ROAD + 7 + rnd() * 8)); if (!free(x, z, 3, 3)) continue; take(x, z, 3);
        const g = new T.Group(); g.position.set(x, groundH(x, z), z); g.rotation.y = yawAt(i) + (rnd() - 0.5) * 0.4 + Math.PI / 2;
        const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = ['#c9a65a', '#8a3a2a', '#4a6a7a'][k % 3]; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(30,15,8,.7)'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#2a1608'; c.font = 'bold 34px system-ui'; c.textAlign = 'center'; c.fillText(texts[k % texts.length], w / 2, h / 2 + 12);
          for (let q = 0; q < 700; q++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(70,35,15,.3)' : 'rgba(255,230,190,.12)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
        const bd = new T.Mesh(new T.BoxGeometry(4.2, 2.1, 0.12), [lam(0x3a2a1c), lam(0x3a2a1c), lam(0x3a2a1c), lam(0x3a2a1c), lam(0xffffff, { map: tex }), lam(0x3a2a1c)]); bd.position.y = 3.4; g.add(bd);
        [-1.5, 1.5].forEach(px => { const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 3.4, 6), lam(0x4a3626)); p.position.set(px, 1.7, 0); g.add(p); }); group.add(g); } }
    // Spurrinnen: dunkle, leicht schlängelnde Bänder in der Piste (Videovorlage: ausgefahrener Weg) und ein ausgefranster Rand aus Kies
    { const rt = canvasTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(20,10,5,0)'); g.addColorStop(0.3, 'rgba(20,10,5,.55)'); g.addColorStop(0.5, 'rgba(20,10,5,.7)'); g.addColorStop(0.7, 'rgba(20,10,5,.55)'); g.addColorStop(1, 'rgba(20,10,5,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 260; k++) { x.fillStyle = 'rgba(0,0,0,' + (0.2 + Math.random() * 0.5) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 2 + Math.random() * 10); }
        x.globalCompositeOperation = 'source-over'; for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(200,150,100,.25)'; x.fillRect(w * (0.3 + Math.random() * 0.4), Math.random() * h, 1, 3 + Math.random() * 8); } });
      const rm = lam(0xffffff, { map: rt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      [[-2.2, 0.9, 0], [2.0, 0.9, 1.7], [-0.2, 0.5, 3.1], [-4.4, 0.7, 5.0], [4.2, 0.7, 6.4]].forEach(([off, wd, ph]) => { const pos = [], uv = [], idx = []; let v = 0;
        for (let i = 0; i < N; i++) { const o = off + 0.45 * Math.sin(i * DS * 0.045 + ph) + 0.25 * Math.sin(i * DS * 0.13 + ph * 2); const [x1, z1] = side(i, o - wd), [x2, z2] = side(i, o + wd); pos.push(x1, groundH(x1, z1) + 0.06, z1, x2, groundH(x2, z2) + 0.06, z2); uv.push(0, v, 1, v); v += DS / 5; if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const mesh = new T.Mesh(g, rm); mesh.receiveShadow = true; group.add(mesh); });
      // Kies und Steinchen am Rand
      const pg = new T.DodecahedronGeometry(1, 0), pm = lam(0x7a5a42), PR = [], PC = [];
      for (let i = 0; i < N; i++) for (let k = 0; k < 14; k++) { const sd = rnd() < 0.5 ? 1 : -1, [x, z] = side(i, sd * (ROAD + 0.2 + Math.pow(rnd(), 1.4) * 5)); const sz = 0.06 + rnd() * rnd() * 0.5; PR.push(M4(x, groundH(x, z) + sz * 0.2, z, rnd() * 6, sz * (1 + rnd()), sz * 0.7, sz)); PC.push(new T.Color().setHSL(0.06 + rnd() * 0.03, 0.3 + rnd() * 0.2, 0.18 + rnd() * 0.22)); }
      inst(pg, pm, PR, PC); }
    // Dornbusch-Gruppen und Felsfelder (Gruppen statt Gleichverteilung)
    { const bg = new T.IcosahedronGeometry(1, 0), bm = lam(0x5a4a2c), RG = new T.DodecahedronGeometry(1, 0), rm = lam(0x8a5e42), BQ = [], BC = [], RQ = [], RC = [];
      for (let c = 0; c < 70; c++) { const cx = B.bx0 - 100 + rnd() * (B.bx1 - B.bx0 + 200), cz = B.bz0 - 100 + rnd() * (B.bz1 - B.bz0 + 200); if (dist2Track(cx, cz) < ROAD + 6) continue;
        const rock = rnd() < 0.45; for (let k = 0; k < 14 + Math.floor(rnd() * 14); k++) { const x = cx + (rnd() - 0.5) * 22, z = cz + (rnd() - 0.5) * 22; if (dist2Track(x, z) < ROAD + 2.5) continue;
          if (rock) { const sz = 0.2 + rnd() * rnd() * 1.8; RQ.push(M4(x, groundH(x, z) + sz * 0.25, z, rnd() * 6, sz * (1 + rnd() * 0.6), sz * 0.7, sz)); RC.push(new T.Color().setHSL(0.05 + rnd() * 0.03, 0.35, 0.16 + rnd() * 0.18)); }
          else { const sz = 0.4 + rnd() * 0.9; BQ.push(M4(x, groundH(x, z) + sz * 0.4, z, rnd() * 6, sz * 1.5, sz * 0.8, sz * 1.5)); BC.push(new T.Color().setHSL(0.1 + rnd() * 0.05, 0.3, 0.14 + rnd() * 0.1)); } } }
      inst(bg, bm, BQ, BC); inst(RG, rm, RQ, RC); }
    C.finish();
  }
  const look = { sun: [-150, 46, 74], grade: { shade: [0.86, 0.96, 0.98], light: [1.06, 1.0, 0.92], vig: 0.3, grain: 0.035, sat: 0.95, glow: 0.62, thr: 0.62, blur: 0.45 } };
  return {
    look, groundMod, groundColor, build, far: 3600,
    theme(n, ctx) { cam = ctx.camera || cam; sky.set(n); sunG.visible = !n; sunC.visible = !n; cloudMats.forEach(m => { m.opacity = n ? 0.15 : 1; }); C.lightTheme(ctx, n ? NIGHT : DAY); farM.color.set(n ? 0x2a1810 : 0x8a6444); },
    update(px, pz, t, dt, duel, py) { if (dust) dust.update(px, pz, py || 0, t, dt, true); }
  };
}
