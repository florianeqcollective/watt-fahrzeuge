// Landschaften für die Strecken Yas Marina und Shanghai (aus den Labor-Entwürfen strecken-yas und strecken-shanghai übernommen, vereinfacht).
// Jede Landschaft bekommt die fertige Strecke (env) und liefert: groundMod (Wasser ins Gelände schneiden), build (Objekte setzen),
// theme (Tag/Nacht), update (Bewegung pro Bild). Alles fest platziert und mit festem Zufall, damit jede Runde gleich aussieht.
import { glowTex, toon } from './vehicles.js';
const T = THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
import { buildFront, buildPod, PICK4 } from './coaster-f1.js';

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function ctex(w, h, fn, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry || rx); return t; }
const flat = o => new T.MeshBasicMaterial(Object.assign({ side: T.DoubleSide }, o));
const lam = c => new T.MeshLambertMaterial({ color: c });

// gemeinsame Werkzeuge: Bänder und Wände entlang der Strecke, Leuchtpunkte, Fassaden
export function tools(env, seed) {
  const { PTS, LEFT, TAN, HS, N, DS, group } = env, rnd = rng(seed), pick = a => a[Math.floor(rnd() * a.length)];
  const wrap = k => ((k % N) + N) % N, gap = env.gap || new Uint8Array(N), open = k => !gap[wrap(k)] && !gap[wrap(k + 1)];
  function strip(fnPos, mat, from, to, vScale) {
    if (from == null) { from = 0; to = N; }
    const pos = [], uv = [], idx = []; let n = 0;
    for (let k = from; k <= to; k++) { const i = wrap(k), q = fnPos(i); pos.push(...q[0], ...q[1]); uv.push(0, k * DS / vScale, 1, k * DS / vScale); if (k < to && open(k)) { const a = n * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); // Normalen für beleuchtete Materialien
    const m = new T.Mesh(g, mat); m.frustumCulled = false; group.add(m); return m;
  }
  const ribbon = (o0, o1, y, vs, mat, from, to) => strip(i => { const p = PTS[i], l = LEFT[i]; return [[p.x + l.x * o0, y + HS[i], p.z + l.z * o0], [p.x + l.x * o1, y + HS[i], p.z + l.z * o1]]; }, mat, from, to, vs);
  // Wand: u läuft entlang der Strecke, v nach oben (für Banden mit Schrift)
  function wall(off, y0, y1, mat, from, to, uScale) {
    if (from == null) { from = 0; to = N; }
    const pos = [], uv = [], idx = []; let n = 0;
    for (let k = from; k <= to; k++) { const i = wrap(k), p = PTS[i], l = LEFT[i]; pos.push(p.x + l.x * off, HS[i] + y0, p.z + l.z * off, p.x + l.x * off, HS[i] + y1, p.z + l.z * off); const u = k * DS / (uScale || 4); uv.push(u, 0, u, 1); if (k < to && open(k)) { const a = n * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); // Normalen für beleuchtete Materialien
    const m = new T.Mesh(g, mat); m.frustumCulled = false; group.add(m); return m;
  }
  const glows = []; // Leuchtpunkte, nur nachts sichtbar (oder immer, wenn always)
  function glow(col, sc, x, y, z, always) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, depthWrite: false, blending: T.AdditiveBlending })); s.scale.set(sc, sc, 1); s.position.set(x, y, z); group.add(s); if (!always) glows.push(s); return s; }
  const facMats = [];
  function facadeTex(kind) {
    return ctex(128, 256, (x, w, h) => { const fl = 16, bay = 32, base = { office: '#152040', glass: '#1a2a52', resid: '#3a2a30', hotel: '#2a2034', old: '#4a3a30' }[kind] || '#152040';
      x.fillStyle = base; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,150,90,.14)'); g.addColorStop(1, 'rgba(120,140,255,.06)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      // Stage 0.38.0 (Qualitätsziel Satisfactory-Fassade): Geschossbänder, Pilaster, Fensterrahmen, Glas mit Spiegelstreifen
      for (let f = 0; f < h / fl; f++) for (let b = 0; b < w / bay; b++) {
        const lit = rnd() < (kind === 'resid' ? 0.45 : kind === 'old' ? 0.7 : 0.6), X = b * bay, Y = f * fl;
        x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(X, Y + fl - 2, bay, 1); x.fillStyle = 'rgba(0,0,10,.40)'; x.fillRect(X, Y + fl - 1, bay, 1);   // Geschossband
        x.fillStyle = 'rgba(0,0,10,.35)'; x.fillRect(X, Y, 3, fl); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(X + 3, Y, 1, fl);              // Pilaster
        x.fillStyle = '#080a18'; x.fillRect(X + 4, Y + 3, bay - 8, fl - 6);                                                                           // Rahmen
        x.fillStyle = lit ? pick(['#ffe2a8', '#fff2d0', '#ffd08a', '#cfe6ff']) : '#141c36'; x.fillRect(X + 5, Y + 4, bay - 10, fl - 8);
        if (!lit) { x.fillStyle = 'rgba(150,180,255,.20)'; x.fillRect(X + 5, Y + 4, bay - 10, 3); } else { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X + 5, Y + fl - 7, bay - 10, 2); }
        x.fillStyle = '#080a18'; x.fillRect(X + bay / 2 - 1, Y + 4, 1, fl - 8);                                                                       // Sprosse
      } });
  }
  const FAC = {}; ['office', 'glass', 'resid', 'hotel', 'old'].forEach(k => { FAC[k] = [0, 1].map(() => facadeTex(k)); });
  const roofM = new T.MeshLambertMaterial({ color: 0x1a1426 });
  function facBox(w, h, d, kind, x, y, z, rotY) {
    const mats = [0, 1, 2, 3, 4, 5].map(f => { if (f === 2 || f === 3) return roofM; const t = pick(FAC[kind]).clone(); t.needsUpdate = true; t.repeat.set((f < 2 ? d : w) / 12, h / 56); const m = new T.MeshBasicMaterial({ map: t }); facMats.push(m); return m; });
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mats); m.position.set(x, y + h / 2, z); m.rotation.y = rotY || 0; group.add(m); return m;
  }
  const yawAt = i => Math.atan2(-TAN[i].x, -TAN[i].z);
  const idxNear = (x, z) => { let m = 1e18, mi = 0; for (let i = 0; i < N; i++) { const d = (PTS[i].x - x) ** 2 + (PTS[i].z - z) ** 2; if (d < m) { m = d; mi = i; } } return mi; };
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; PTS.forEach(p => { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); });
  // Himmelskuppel mit Farbverlauf, Textur je nach Tag/Nacht
  function skyDome(dayStops, nightStops) {
    const mk = stops => ctex(4, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const day = mk(dayStops), night = mk(nightStops);
    const m = new T.Mesh(new T.SphereGeometry(2800, 32, 16), new T.MeshBasicMaterial({ map: night, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; group.add(m);
    return { mesh: m, set(n) { m.material.map = n ? night : day; m.material.needsUpdate = true; } };
  }
  return { rnd, pick, wrap, gap, strip, ribbon, wall, glow, glows, facBox, facMats, yawAt, idxNear, skyDome, bounds: { bx0, bx1, bz0, bz1, cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2 } };
}

// Palmen als Instanzen: Stamm mit Ringen und leichter Neigung, gefiederte Wedel, die sich nach außen biegen und herabhängen, Kokosnüsse
const PALM = (() => {
  const trunkTex = ctex(32, 64, (x, w, h) => { x.fillStyle = '#7a5a3a'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { x.fillStyle = '#5a3e26'; x.fillRect(0, y, w, 3); x.fillStyle = '#8e6c48'; x.fillRect(0, y + 3, w, 1); } }, 1, 6);
  const trunkG = new T.CylinderGeometry(0.22, 0.42, 1, 7, 6, true).translate(0, 0.5, 0);
  { const pa = trunkG.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k); pa.setX(k, pa.getX(k) + 0.9 * y * y); } trunkG.computeVertexNormals(); } // sanft gebogen (Biegung skaliert mit der Höhe)
  const leafTex = ctex(64, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round';
    for (let y = 6; y < h - 4; y += 7) { const f = y / h, len = (w / 2 - 3) * Math.sin(Math.PI * Math.min(1, f * 1.15)); x.lineWidth = 3.2; x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 - len, y + 10); x.moveTo(w / 2, y); x.lineTo(w / 2 + len, y + 10); x.stroke(); }
    x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); });
  leafTex.wrapS = leafTex.wrapT = T.ClampToEdgeWrapping;
  const frondG = new T.PlaneGeometry(2.6, 6.5, 1, 10).translate(0, 3.25, 0);
  { const pa = frondG.attributes.position; for (let k = 0; k < pa.count; k++) { const along = pa.getY(k), v = along / 6.5, x = pa.getX(k); pa.setXYZ(k, x * (1 - 0.35 * v), along * 0.5 - 3.4 * v * v + Math.abs(x) * 0.25, along * 0.85); } frondG.computeVertexNormals(); }
  return { trunkTex, trunkG, leafTex, frondG, nutG: new T.SphereGeometry(0.22, 8, 6) };
})();
function palms(group, spots, groundH, rnd) {
  if (!spots.length) return;
  const F = 9, n = spots.length;
  const trunk = new T.InstancedMesh(PALM.trunkG, new T.MeshLambertMaterial({ map: PALM.trunkTex }), n);
  const fronds = new T.InstancedMesh(PALM.frondG, new T.MeshLambertMaterial({ map: PALM.leafTex, alphaTest: 0.45, side: T.DoubleSide }), n * F);
  const nuts = new T.InstancedMesh(PALM.nutG, new T.MeshLambertMaterial({ color: 0x5a4a22 }), n * 3);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = V(), ps = V(), e = new T.Euler(), top = V(), col = new T.Color();
  spots.forEach(([x, z], k) => { const h = 8 + rnd() * 7, y0 = groundH(x, z), yaw = rnd() * 6.28;
    ps.set(x, y0 - 0.2, z); q.setFromEuler(e.set(0, yaw, 0)); sc.set(1, h, 1); trunk.setMatrixAt(k, m4.compose(ps, q, sc));
    top.set(0.9, h - 0.2, 0).applyAxisAngle(V(0, 1, 0), yaw); top.x += x; top.z += z; top.y += y0; // Spitze des gebogenen Stamms
    for (let f = 0; f < F; f++) { const droop = f < 2 ? -0.25 : 0; ps.copy(top); q.setFromEuler(e.set(droop + (rnd() - 0.5) * 0.25, f / F * 6.28 + rnd() * 0.5, (rnd() - 0.5) * 0.2, 'YXZ')); const s = 0.85 + rnd() * 0.35; sc.set(s, s, s); fronds.setMatrixAt(k * F + f, m4.compose(ps, q, sc));
      fronds.setColorAt(k * F + f, col.setHSL(0.24 + rnd() * 0.06, 0.5 + rnd() * 0.2, 0.26 + rnd() * 0.1)); }
    for (let c = 0; c < 3; c++) { const a = c * 2.1 + rnd(); ps.set(top.x + Math.cos(a) * 0.3, top.y - 0.35, top.z + Math.sin(a) * 0.3); sc.set(1, 1, 1); nuts.setMatrixAt(k * 3 + c, m4.compose(ps, q.identity(), sc)); } });
  fronds.instanceColor.needsUpdate = true;
  trunk.frustumCulled = fronds.frustumCulled = nuts.frustumCulled = false; group.add(trunk, fronds, nuts);
}

// Wasserfläche mit Kräuselwellen
export function waterPlane(group, cx, cz, y, w, d) {
  const tex = ctex(256, 256, (x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); for (let k = 0; k < 160; k++) { x.fillStyle = `rgba(${200 + Math.random() * 55},${200 + Math.random() * 55},255,${0.25 + Math.random() * 0.3})`; x.fillRect(Math.random() * W, Math.random() * H, 8 + Math.random() * 30, 1.5); } x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c8d4f0'; x.fillRect(0, 0, W, H); }, w / 60, d / 60);
  const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex, color: 0x183058 })); m.position.set(cx, y, cz); group.add(m);
  return m;
}

// Jacht: Rumpf, Aufbauten, Fensterband, Lichtstreifen
function yacht(len, pick) {
  const g = new T.Group(), w = len * 0.24, white = lam(0xf4f0ea);
  const hull = new T.Mesh(new T.BoxGeometry(w, len * 0.12, len * 0.78), white); hull.position.set(0, len * 0.06, len * 0.11); g.add(hull);
  const bow = new T.Mesh(new T.CylinderGeometry(0.01, w / 2, len * 0.32, 4, 1).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4), white); bow.scale.set(1, len * 0.12 / (w * 0.7), 1); bow.position.set(0, len * 0.06, -len * 0.43); g.add(bow);
  const d1 = new T.Mesh(new T.BoxGeometry(w * 0.8, len * 0.08, len * 0.5), white); d1.position.set(0, len * 0.16, len * 0.08); g.add(d1);
  const win = new T.Mesh(new T.BoxGeometry(w * 0.82, len * 0.03, len * 0.46), flat({ color: 0x14203a })); win.position.set(0, len * 0.17, len * 0.08); g.add(win);
  const d2 = new T.Mesh(new T.BoxGeometry(w * 0.6, len * 0.06, len * 0.28), white); d2.position.set(0, len * 0.23, len * 0.1); g.add(d2);
  const strip = new T.Mesh(new T.BoxGeometry(w * 1.02, len * 0.012, len * 0.78), flat({ color: pick([0x2fd5ff, 0xffb347, 0xff2e9a, 0x9fffe0]) })); strip.position.set(0, len * 0.1, len * 0.11); g.add(strip);
  return g;
}

// Yas Marina ist fast flach: feste Höhen 0,3 bis gut 2 m (immer über dem Wasser bei -0,7 m), sanfte Wellen, kleiner Buckel vor dem Hotel
export function yasHeights(def, PTS, N, DS) {
  const hc = def.ctrl[def.marks.hotel]; let hi = 0, m = 1e18; for (let i = 0; i < N; i++) { const d = (PTS[i].x - hc[0] * def.scale) ** 2 + (PTS[i].z - hc[1] * def.scale) ** 2; if (d < m) { m = d; hi = i; } }
  const H = new Float32Array(N); for (let i = 0; i < N; i++) { const f = i / N, dh = (((hi - i) % N + N) % N) * DS; H[i] = 0.3 + 0.55 * (1 - Math.cos(f * Math.PI * 2 * 3)) / 2 + 1.6 * Math.exp(-(((dh - 160) / 90) ** 2)); }
  return H;
}

// ======================================================================
// Yas Marina: Abendrennen am Golf, Freizeitpark mit rotem Dach und Achterbahn, Hafen, Meer, Hotel mit Leuchtgitter über der Strecke
// ======================================================================
export function yasScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def } = env;
  const K = tools(env, 11), { rnd, pick, ribbon, wall, glow, facBox, yawAt, idxNear, bounds } = K;
  const ci = k => idxNear(def.ctrl[k][0] * def.scale, def.ctrl[k][1] * def.scale);
  const C = def.marks; // Kontrollpunkt-Nummern der markanten Stellen
  const RUN = ROAD + 9, WATER = -0.7, SEABED = -4;
  const { bx0, bx1, bz0, bz1, cx: CX, cz: CZ } = bounds;
  const shoreZ = x => bz0 - 48 + 18 * Math.sin(x / 95) + 10 * Math.sin(x / 41 + 1);
  const HP = PTS[ci(C.hotel)];
  const MAR = { x0: HP.x + 62, x1: HP.x + 230, z0: bz0 - 140, z1: HP.z + 70, r: 28 };
  function sdBox(x, z, b) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hx = (b.x1 - b.x0) / 2 - b.r, hz = (b.z1 - b.z0) / 2 - b.r; const qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - b.r; }
  const waterDepth = (x, z) => Math.max(shoreZ(x) - z, -sdBox(x, z, MAR));
  // Dünenlandschaft (Kevin, 12.12.2026: „er soll eigentlich eine dünenlandschaft sein“): Das Gelände selbst wellt sich zu Dünenkämmen,
  // bis 11 m hoch. Flach bleibt es an der Strecke (bis 24 m neben der Auslaufzone, dann sanft ansteigend), im Freizeitpark
  // und unter der Achterbahn, am Hotel und am Wasser.
  const ridge = u => Math.pow(1 - Math.abs(Math.sin(u)), 1.7);
  const duneRaw = (x, z) => 7.5 * ridge(x * 0.017 + 0.9 * Math.sin(z * 0.011)) + 4.5 * ridge(z * 0.014 + 0.8 * Math.sin(x * 0.009) + 2) + 1.2 * Math.sin(x * 0.05 + z * 0.04);
  const dz0 = (() => { const a = PTS[ci(C.back0)], b = PTS[ci(C.back1)], d = b.clone().sub(a).normalize(), n = V(d.z, 0, -d.x); if (n.x * (CX - a.x) + n.z * (CZ - a.z) > 0) n.multiplyScalar(-1); return { a, d, n, L: a.distanceTo(b) }; })();
  const duneAt = (x, z) => { const dt = dist2Track(x, z); let f = sstep(RUN + 20, RUN + 75, dt); if (f <= 0) return 0;
    const qx = x - dz0.a.x, qz = z - dz0.a.z, u = qx * dz0.d.x + qz * dz0.d.z, w = qx * dz0.n.x + qz * dz0.n.z;                       // Park und Achterbahn: Band neben der langen Geraden
    f *= 1 - sstep(-260, -160, u) * (1 - sstep(dz0.L * 1.25, dz0.L * 1.25 + 100, u)) * sstep(-40, 0, w) * (1 - sstep(300, 380, w));
    f *= sstep(60, 150, Math.hypot(x - HP.x, z - HP.z)); f *= sstep(-70, -20, waterDepth(x, z));                                   // Hotel, Ufer
    return f > 0 ? Math.max(0, duneRaw(x, z)) * f : 0; };
  const groundMod = (x, z, h0) => { const h = h0 + duneAt(x, z), wd = waterDepth(x, z) * sstep(RUN + 10, RUN + 26, dist2Track(x, z)); return wd > 0 ? Math.min(h, -0.3 + (SEABED + 0.3) * sstep(0, 14, wd)) : h; };
  const placed = [];
  const free = (x, z, r) => { if (waterDepth(x, z) > -r) return false; if (dist2Track(x, z) < RUN + 6 + r) return false; for (const q of placed) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 3) return false; return true; };
  let sky, sunG, water, gridMat, coaster, yachtsMoving = [], trainLead = null, plusData = null;

  function build(groundH) {
    sky = K.skyDome([[0, '#3a7ad8'], [0.4, '#8ec4f0'], [0.5, '#f0e2c0'], [0.52, '#c8a878'], [1, '#8a6a48']],
      [[0, '#060a2a'], [0.3, '#1c1d5a'], [0.42, '#5a3a7e'], [0.475, '#d8627a'], [0.497, '#ffb35a'], [0.505, '#ffcf80'], [0.52, '#3a2440'], [1, '#120a1a']]);
    sunG = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff9a4a, fog: false, depthWrite: false, blending: T.AdditiveBlending })); sunG.scale.set(700, 700, 1); sunG.position.set(CX - 2400, 60, CZ + 400); group.add(sunG);
    water = waterPlane(group, CX, CZ, WATER, 9000, 9000);
    // Wüste außerhalb des Geländes (nicht im Norden, dort ist Meer)
    const farM = new T.MeshLambertMaterial({ color: 0x6f5638 }), E = 5000, g0 = env.ground;
    [[g0.x0 - E, g0.z1, g0.x1 + E, g0.z1 + E], [g0.x0 - E, shoreZ(g0.x0) + 30, g0.x0, g0.z1], [g0.x1, shoreZ(g0.x1) + 30, g0.x1 + E, g0.z1]].forEach(([a, b, c, d]) => { const f = new T.Mesh(new T.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2), farM); f.position.set((a + c) / 2, -0.25, (b + d) / 2); group.add(f); });
    const duneM = lam(0x6a5134); farM.userData.matte = true; duneM.userData.matte = true; // Sand dunkler (Kevin, 12.12.2026: „den sand nicht so hell“) for (let k = 0; k < 18; k++) { const a = 0.2 + (k / 18) * (Math.PI - 0.4), d = 1500 + rnd() * 700, r = 160 + rnd() * 240; const m = new T.Mesh(new T.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), duneM); m.scale.set(r, 25 + rnd() * 45, r * 0.6); m.position.set(CX + Math.cos(a) * d * 1.3, 0, CZ + Math.sin(a) * d); group.add(m); }

    // Auslaufzone, Leitplanke mit Werbebanden, Fangzaun
    // Auslaufzone wie am echten Kurs: dunkler Asphalt mit schrägen blauen und weißen Lackstreifen, Körnung, weiße Randlinie (matt, wird beleuchtet)
    const runM = flat({ map: ctex(256, 256, (x, w, h) => { x.fillStyle = '#23262f'; x.fillRect(0, 0, w, h);
      x.save(); x.beginPath(); x.rect(w * 0.18, 0, w * 0.82, h); x.clip(); for (let k = -2; k < 6; k++) { x.fillStyle = k % 2 ? '#1c5f96' : '#d9dee6'; x.beginPath(); x.moveTo(w * 0.18, k * 64); x.lineTo(w, k * 64 + 96); x.lineTo(w, k * 64 + 128); x.lineTo(w * 0.18, k * 64 + 32); x.closePath(); x.fill(); } x.restore();
      for (let k = 0; k < 2600; k++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.07)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.fillStyle = '#f2f2ee'; x.fillRect(w * 0.02, 0, w * 0.035, h); }) }); runM.userData.matte = true;
    ribbon(ROAD + 1.1, RUN, 0.02, 6, runM); ribbon(-RUN, -ROAD - 1.1, 0.02, 6, runM);
    const ads = ['WATT', 'YAS', 'KADENZ', 'FTP', 'TURBO', 'MARINA', 'WINDSCHATTEN', 'SPRINT'], cols = ['#e8233a', '#12c9b5', '#ffb347', '#3a6bff', '#f6efe6', '#8f6bff', '#ff2e9a', '#2fd5ff'];
    const bandTex = ctex(1024, 64, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = '#141024'; x.fillRect(k * 128, 0, 128, h); x.fillStyle = cols[k]; x.font = 'bold 30px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ads[k], k * 128 + 64, h / 2 + 2); x.fillRect(k * 128, 0, 128, 5); } });
    const bandR = bandTex.clone(); bandR.needsUpdate = true; bandR.repeat.set(-1, 1);
    wall(RUN, 0, 0.9, flat({ map: bandTex }), 0, N, 64); wall(-RUN, 0, 0.9, flat({ map: bandR }), 0, N, 64);
    [RUN, -RUN].forEach(o => wall(o, 0.9, 1.15, flat({ color: 0xc8c4d8 })));
    const fence = flat({ transparent: true, depthWrite: false, map: ctex(64, 64, (x, w, h) => { x.strokeStyle = 'rgba(200,205,225,.2)'; x.lineWidth = 1.5; for (let k = -64; k < 128; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 64, h); x.stroke(); x.beginPath(); x.moveTo(k + 64, 0); x.lineTo(k, h); x.stroke(); } x.fillStyle = 'rgba(160,160,180,.8)'; x.fillRect(0, 0, 3, h); }) });
    [RUN + 0.2, -RUN - 0.2].forEach(o => wall(o, 1.15, 4.2, fence, 0, N, 3));
    // Flutlichtmasten
    const poleM = lam(0x9a96ae), headM = flat({ color: 0xfff6e0 });
    for (let k = 0, s = 1; k < N; k += Math.round(38 / DS), s = -s) { const p = PTS[k], l = LEFT[k], o = s * (RUN + 2), x = p.x + l.x * o, z = p.z + l.z * o, y0 = groundH(x, z);
      const pole = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, 20, 6), poleM); pole.position.set(x, y0 + 10, z); group.add(pole);
      const hx = x - l.x * s * 1.2, hz = z - l.z * s * 1.2, hd = new T.Mesh(new T.BoxGeometry(2.6, 1.2, 0.5), headM); hd.position.set(hx, y0 + 20, hz); hd.rotation.y = Math.atan2(l.x, l.z) + Math.PI / 2; group.add(hd);
      glow(0xfff0d0, 14, hx - l.x * s * 0.6, y0 + 19.8, hz - l.z * s * 0.6); }

    // Skyline von Abu Dhabi jenseits des Wassers, weiße Moschee mit Kuppeln
    { const zc = bz0 - 1150;
      for (let k = 0; k < 60; k++) { const x = CX - 1500 + k * 52 + (rnd() - 0.5) * 30, z = zc - rnd() * 450, h = 40 + Math.pow(rnd(), 1.6) * 240, w = 22 + rnd() * 26;
        facBox(w, h, w * (0.7 + rnd() * 0.6), pick(['office', 'glass', 'glass', 'resid']), x, 0, z, rnd() * 0.6); if (h > 170) glow(0xff2a2a, 18, x, h + 4, z); }
      const white = lam(0xf2e6e0), mx = CX - 1000, mz = zc + 280;
      const base = new T.Mesh(new T.BoxGeometry(260, 22, 180), white); base.position.set(mx, 11, mz); group.add(base);
      [[0, 0, 34], [-70, 0, 20], [70, 0, 20], [0, -55, 18], [0, 55, 18]].forEach(([dx, dz, r]) => { const d = new T.Mesh(new T.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), white); d.scale.y = 1.25; d.position.set(mx + dx, 22, mz + dz); group.add(d); });
      [[-130, -90], [130, -90], [-130, 90], [130, 90]].forEach(([dx, dz]) => { const t = new T.Mesh(new T.CylinderGeometry(3.2, 4, 110, 8), white); t.position.set(mx + dx, 55, mz + dz); group.add(t); glow(0xfff0c0, 14, mx + dx, 112, mz + dz); }); }

    // Hafen: Kaimauer, Stege, Jachten, fahrende Boote
    { const quayM = lam(0xbfae98), pierM = lam(0x8a7a6a), xA = MAR.x0, xB = MAR.x1, zB = MAR.z1;
      [[xA, zB - 4, xB, zB - 4], [xA + 4, shoreZ(xA), xA + 4, zB], [xB - 4, shoreZ(xB), xB - 4, zB]].forEach(([a, b, c, d]) => { const len = Math.hypot(c - a, d - b), m = new T.Mesh(new T.BoxGeometry(len, 1.6, 2.5), quayM); m.position.set((a + c) / 2, -0.1, (b + d) / 2); m.rotation.y = -Math.atan2(d - b, c - a); group.add(m);
        for (let q = 0; q < len; q += 16) { const f = q / len; glow(0xffd98a, 5, a + (c - a) * f, 1.6, b + (d - b) * f); } });
      for (let p = 0; p < 4; p++) { const x = xA + 30 + p * (xB - xA - 60) / 3, z0 = zB - 6, z1 = Math.max(shoreZ(x) + 30, zB - 120);
        const pier = new T.Mesh(new T.BoxGeometry(3, 0.6, z0 - z1), pierM); pier.position.set(x, WATER + 0.7, (z0 + z1) / 2); group.add(pier);
        for (let z = z0 - 10; z > z1 + 6; z -= 13) [-1, 1].forEach(s => { if (rnd() < 0.15) return; const len = 14 + rnd() * 16, y = yacht(len, pick); y.position.set(x + s * (len * 0.12 + 2.2), WATER, z); y.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; group.add(y); }); }
      for (let k = 0; k < 4; k++) { const y = yacht(45 + rnd() * 25, pick); y.position.set(xB + 20 + k * 6, WATER, MAR.z0 + 60 + k * 70); y.rotation.y = rnd() * 0.3; group.add(y); }
      for (let k = 0; k < 6; k++) { const y = yacht(16 + rnd() * 30, pick); group.add(y); y.userData = { cx: CX + (rnd() - 0.4) * 1400, cz: bz0 - 300 - rnd() * 500, r: 120 + rnd() * 260, a: rnd() * 6.28, v: (0.02 + rnd() * 0.03) * (rnd() < 0.5 ? 1 : -1) }; yachtsMoving.push(y); } }

    // Hotel mit Leuchtgitter über der Strecke
    { const hi = ci(C.hotel), p = PTS[hi], l = LEFT[hi], yaw = yawAt(hi), y = HS[hi], along = V(-Math.sin(yaw), 0, -Math.cos(yaw));
      [1, -1].forEach(s => { const o = s * (RUN + 13), x = p.x + l.x * o, z = p.z + l.z * o; facBox(20, 34, 80, 'hotel', x, y - 0.3, z, yaw); placed.push([x, z, 45]);
        const po = s * (RUN + 17), podium = new T.Mesh(new T.BoxGeometry(22, 6, 56), lam(0xe8e0ea)); podium.position.set(p.x + l.x * po, y + 3, p.z + l.z * po); /* kürzer und weiter außen: der 90-m-Sockel ragte in der Kurve in die Fahrbahn (Hinweis Kevin, 07.12.2026) */ podium.rotation.y = yaw; group.add(podium); });
      const br = new T.Mesh(new T.BoxGeometry(2 * (RUN + 24), 5, 24), lam(0xd8d0e0)); br.position.set(p.x, y + 15.5, p.z); br.rotation.y = yaw; group.add(br);
      const brU = new T.Mesh(new T.PlaneGeometry(2 * (RUN + 24), 24).rotateX(Math.PI / 2), flat({ map: ctex(256, 64, (x, w, h) => { x.fillStyle = '#20182e'; x.fillRect(0, 0, w, h); x.fillStyle = '#2fd5ff'; for (let k = 8; k < w; k += 24) x.fillRect(k, 6, 10, h - 12); }) })); brU.position.set(p.x, y + 12.95, p.z); brU.rotation.y = yaw; group.add(brU);
      const gt = ctex(128, 128, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w, h / 2); x.lineTo(w / 2, h); x.lineTo(0, h / 2); x.closePath(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.08)'; x.fill(); }, 30, 9);
      gridMat = new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, color: 0x6a8aff });
      const shell = new T.Mesh(new T.SphereGeometry(1, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2), gridMat); shell.scale.set(2 * RUN + 46, 44, 75); shell.position.set(p.x, y + 2, p.z); shell.rotation.y = yaw; group.add(shell);
      glow(0x6a8aff, 140, p.x, y + 30, p.z);
      const sign = new T.Mesh(new T.PlaneGeometry(22, 3), flat({ transparent: true, map: ctex(512, 64, (x, w, h) => { x.font = 'bold 44px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff3e6'; x.shadowColor = '#2fd5ff'; x.shadowBlur = 16; x.fillText('MARINA HOTEL', w / 2, h / 2 + 2); }) }));
      sign.position.set(p.x - along.x * 12.2, y + 15.5, p.z - along.z * 12.2); sign.rotation.y = yaw; group.add(sign); }

    // Freizeitpark: dreilappige rote Kuppel, Glaswand, Trichter, Achterbahn neben der langen Geraden
    const B0 = ci(C.back0), B1 = ci(C.back1), dB = PTS[B1].clone().sub(PTS[B0]).normalize(), nB = V(dB.z, 0, -dB.x);
    if (nB.x * (CX - PTS[B0].x) + nB.z * (CZ - PTS[B0].z) > 0) nB.multiplyScalar(-1);
    const LB = PTS[B1].distanceTo(PTS[B0]), BB = PTS[B0].clone().addScaledVector(dB, 30).addScaledVector(nB, 21); // Abschussgerade 21 m neben der Fahrbahn (knapp hinter dem Fangzaun), gut sichtbar beim Sprint
    const toW = (u, w, y) => V(BB.x + dB.x * u + nB.x * w, y, BB.z + dB.z * u + nB.z * w);
    const PARK = toW(-25, 140, 0), PR = 100, rad = a => PR * (1 + 0.14 * Math.cos(3 * a));
    { const M = 40, A = 90, pos = [], col = [], idx = [], c = new T.Color(), H0 = 9, HT = 30;
      for (let m = 0; m <= M; m++) for (let a = 0; a <= A; a++) { const r = m / M, ang = a / A * Math.PI * 2, rr = rad(ang) * r; pos.push(PARK.x + Math.cos(ang) * rr, H0 + (HT - H0) * Math.pow(1 - r * r, 1.3) - (r > 0.97 ? (r - 0.97) * 60 : 0), PARK.z + Math.sin(ang) * rr);
        c.setHSL(0.995, 0.85, 0.36 + Math.pow(Math.abs(Math.cos(ang * 12)), 40) * 0.12 + (1 - r) * 0.08); col.push(c.r, c.g, c.b); if (m < M && a < A) { const q = m * (A + 1) + a; idx.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      const wp = [], wu = [], wi = []; for (let a = 0; a <= A; a++) { const ang = a / A * Math.PI * 2, rr = rad(ang) * 0.95, x = PARK.x + Math.cos(ang) * rr, z = PARK.z + Math.sin(ang) * rr; wp.push(x, 0, z, x, H0 + 2, z); wu.push(a / 6, 0, a / 6, 1); if (a < A) { const q = a * 2; wi.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wu, 2)); wg.setIndex(wi);
      group.add(new T.Mesh(wg, flat({ map: ctex(64, 64, (x, w, h) => { x.fillStyle = '#2a1830'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd08a'; for (let k = 0; k < 4; k++) x.fillRect(k * 16 + 2, 10, 12, 40); x.fillStyle = '#fff'; x.fillRect(0, 54, w, 3); }) })));
      const fun = new T.Mesh(new T.CylinderGeometry(24, 9, 34, 32, 1, true), new T.MeshLambertMaterial({ color: 0xd8dce8, side: T.DoubleSide, emissive: 0x302838 })); fun.position.set(PARK.x, HT + 6, PARK.z); group.add(fun);
      glow(0xff5a3a, 240, PARK.x, 20, PARK.z); placed.push([PARK.x, PARK.z, PR * 1.15]);
      const sx = BB.x - nB.x * 4 - dB.x * 45, sz = BB.z - nB.z * 4 - dB.z * 45; // Schild vor der Geraden, verdeckt den Zug nicht
      const sign = new T.Mesh(new T.PlaneGeometry(30, 6), flat({ map: ctex(512, 100, (x, w, h) => { x.fillStyle = '#c8102e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd27a'; x.fillRect(0, h - 8, w, 8); x.font = 'bold 54px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('WATT-WELT  ·  ACHTERBAHN', w / 2, h / 2 - 2); }) }));
      sign.position.set(sx, 12, sz); sign.rotation.y = Math.atan2(nB.x, nB.z) + Math.PI; group.add(sign);
      [-13, 13].forEach(d => { const pl = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 12, 6), lam(0x9a96ae)); pl.position.set(sx + dB.x * d, 6, sz + dB.z * d); group.add(pl); }); }
    coaster = (() => {
      const L = LB, U = [[-70, 70, 3], [-25, 38, 3], [25, 8, 4], [100, 0, 6], [0.45 * L, 0, 6], [0.72 * L, 0, 6], [0.8 * L, 0, 9], [0.855 * L, 0, 38], [0.9 * L, 0, 72], [0.945 * L, 0, 38], [1.0 * L, 0, 8],
        [1.06 * L, 12, 6], [1.12 * L, 52, 12], [1.11 * L, 102, 18], [1.01 * L, 126, 18], [0.82 * L, 136, 14], [0.66 * L, 140, 34], [0.52 * L, 140, 12], [0.32 * L, 138, 9], [0.16 * L, 128, 5], [-25, 112, 3], [-80, 96, 3]];
      const curve = new T.CatmullRomCurve3(U.map(q => toW(q[0], q[1], q[2])), true, 'centripetal'), LEN = curve.getLength(), NS = Math.round(LEN / 2), up = V(0, 1, 0);
      const pts = curve.getSpacedPoints(NS), rl = [], rr = [], sp = [];
      for (let k = 0; k < NS; k++) { const a = pts[k], b = pts[(k + 1) % NS], t = b.clone().sub(a).normalize(), side = t.clone().cross(up).normalize(), nrm = side.clone().cross(t).normalize(); rl.push(a.clone().addScaledVector(side, 0.75)); rr.push(a.clone().addScaledVector(side, -0.75)); sp.push(a.clone().addScaledVector(nrm, -0.9)); }
      // Achterbahn Nr. 4 „Magnetbalken“ (Kevin, 07.12.2026): roter Balken mit weißer Leuchtlinie, der Zug schwebt darüber, keine Schienen und Rollen
      const beamM = new T.MeshLambertMaterial({ color: PICK4.beam, emissive: 0x4a0610 }), lineM = new T.MeshBasicMaterial({ color: PICK4.glow }), bm = [], tl = [];
      for (let k = 0; k < NS; k++) { const a = pts[k], b = pts[(k + 1) % NS], t = b.clone().sub(a).normalize(), side = t.clone().cross(up).normalize(), nrm = side.clone().cross(t).normalize(); bm.push(a.clone().addScaledVector(nrm, -1.5)); tl.push(a.clone().addScaledVector(nrm, -0.98)); }
      group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bm, true), NS * 2, 0.55, 10, true), beamM));
      group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tl, true), NS * 2, 0.11, 6, true), lineM));
      const supM = new T.MeshLambertMaterial({ color: PICK4.beam, emissive: 0x3a0610 }), sups = [];
      for (let k = 0; k < NS; k += 8) { const a = bm[k]; if (a.y > 4 && Math.hypot(a.x - PARK.x, a.z - PARK.z) > PR * 1.1) { const h = a.y - 0.5, c = new T.Mesh(new T.CylinderGeometry(0.5, 0.75, h, 8), supM); c.position.set(a.x, h / 2, a.z); group.add(c); sups.push([a.x, h, a.z]);
          const ln = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, h, 4), lineM); ln.position.set(a.x + 0.62, h / 2, a.z); group.add(ln); } if (k % 4 === 0) placed.push([a.x, a.z, 4]); }
      for (let k = 0; k < NS; k += 3) if (pts[k].y > 14) glow(PICK4.glow, 3, tl[k].x, tl[k].y + 0.2, tl[k].z);
      // Zug: schwebender Formel-1-Frontwagen und vier Glaskapseln mit Fahrgästen (Teile aus coaster-f1.js, dort Fahrtrichtung +x)
      const OFF = [0, 8.2, 14.6, 21.0, 27.4], cars = [];
      for (let c = 0; c < 5; c++) { const g = new T.Group(), inner = c === 0 ? buildFront() : buildPod(); inner.rotation.y = Math.PI / 2; inner.scale.setScalar(c === 0 ? 1.5 : 1.7); g.add(inner); g.userData.inner = inner; group.add(g); cars.push(g); }
      { const hl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffffff, depthWrite: false, blending: T.AdditiveBlending })); hl.scale.set(7, 7, 1); hl.position.set(0, 0.6, -6.5); cars[0].add(hl); }
      let le = 0; { const tgt = toW(0.6 * L, 0, 3); let best = 1e9; for (let k = 0; k < NS; k++) { const d = pts[k].distanceTo(tgt); if (d < best) { best = d; le = k * LEN / NS; } } }
      const st = { s: 0, v: 0, phase: 'wait', wait: 0, E: 0 }, yAt = s => curve.getPointAt(((s / LEN) % 1 + 1) % 1).y, ta = V(), tb = V();
      // Zuordnung Abstand entlang der Geraden (u) -> Bahnposition s, für das Duell auf der Abschussgeraden
      const US = []; for (let k = 0; k < NS / 2; k++) { const q = pts[k].clone().sub(BB), u = q.x * dB.x + q.z * dB.z, w = q.x * nB.x + q.z * nB.z; if (Math.abs(w) < 1.5 && pts[k].y < 8 && (!US.length || u > US[US.length - 1][0])) US.push([u, k * LEN / NS]); }
      const sOfU = u => { if (!US.length) return 0; if (u <= US[0][0]) return Math.max(0, US[0][1] - (US[0][0] - u)); for (let k = 1; k < US.length; k++) if (u <= US[k][0]) { const a = US[k - 1], b = US[k], f = (u - a[0]) / (b[0] - a[0]); return a[1] + f * (b[1] - a[1]); } const l = US[US.length - 1]; return l[1] + (u - l[0]); };
      let bob = 0; const place = () => { bob += 0.05; cars.forEach((g, c) => { const u = (((st.s - OFF[c]) % LEN + LEN) % LEN) / LEN; curve.getPointAt(u, ta); curve.getPointAt((u + 0.6 / LEN) % 1, tb); g.position.copy(ta); g.position.y += 0.15 * Math.sin(bob * 3 + c); g.lookAt(tb.x * 2 - ta.x, tb.y * 2 - ta.y, tb.z * 2 - ta.z); g.rotateY(Math.PI);
        const sp = g.userData.inner.userData.hoverSprite; if (sp) sp.material.opacity = 0.6 + 0.25 * Math.sin(bob * 9 + c); }); };
      trainLead = () => cars[0].position;
      return { st, pts, tl, rl, rr, cars, sups, NS, len: LEN, launch() { if (st.phase === 'wait') { st.phase = 'launch'; st.v = 0; } },
        // Duell: Der Zug steht dort, wo die Rennlogik ihn rechnet (u Meter ab dem Bezugspunkt der Geraden)
        follow(u, v) { st.phase = 'duel'; st.s = sOfU(u); st.v = v; place(); },
        release() { st.phase = 'ride'; st.E = 0.5 * st.v * st.v + 9.81 * yAt(st.s); },
        step(dt) {
          if (st.phase === 'duel') return;
          if (st.phase === 'wait') { st.wait += dt; if (st.wait > 25) this.launch(); }
          else if (st.phase === 'launch') { st.v = Math.min(62, st.v + 17 * dt); st.s += st.v * dt; if (st.s >= le) { st.phase = 'ride'; st.E = 0.5 * st.v * st.v + 9.81 * yAt(st.s); } }
          else { st.E -= (0.004 * st.v * st.v + 0.05) * dt * st.v * 0.5; st.v = Math.sqrt(Math.max(36, 2 * (st.E - 9.81 * yAt(st.s)))); if (st.s > LEN - 160) st.v = Math.max(4, st.v - (st.v - 4) * Math.min(1, dt * 1.2)); st.s += st.v * dt; if (st.s >= LEN) { st.s = 0; st.v = 0; st.phase = 'wait'; st.wait = 0; } }
          place();
        } };
    })();

    // Daten für die Ausschmückung in yas-plus.js (Achterbahn-Effekte, Riesenrad, Feuerwerk …)
    plusData = { coaster, toW, L: LB, dB, nB, PARK, PR, MAR, HP, WATER, RUN, free, placed, groundH, shoreZ, bounds };
    // Tribüne innen an der Start-Ziel-Geraden, Boxengebäude außen, Fans als bunte Klötzchen
    { const side = 1, i0 = N - Math.round(60 / DS), i1 = Math.round(110 / DS), rows = 9, seatM = lam(0x3a3554), fanG = new T.BoxGeometry(0.55, 1.1, 0.4);
      const fanMats = [0xe8233a, 0x2fd5ff, 0xffcf2a, 0xf3f0ff, 0x12c9b5, 0xff7a2a, 0xff2e9a].map(c => lam(c));
      const mats = fanMats.map(() => []), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = V(1, 1, 1);
      for (let r = 0; r < rows; r++) { const o = side * (RUN + 4 + r * 1.6), y = 0.6 + r * 0.9; ribbon(o, o + side * 1.6, y, 4, seatM, i0, i1 + N); wall(o, y - 0.9, y, seatM, i0, i1 + N);
        for (let k = i0; k <= i1 + N; k++) { if (rnd() < 0.3) continue; const i = K.wrap(k), oo = o + side * 0.8, lat = (rnd() - 0.5) * 1.5; m4.compose(V(PTS[i].x + LEFT[i].x * oo + TAN[i].x * lat, HS[i] + y + 0.55, PTS[i].z + LEFT[i].z * oo + TAN[i].z * lat), q.setFromEuler(e.set(0, yawAt(i) - Math.PI / 2, 0)), one); mats[Math.floor(rnd() * mats.length)].push(m4.clone()); } }
      mats.forEach((arr, k) => { if (!arr.length) return; const im = new T.InstancedMesh(fanG, fanMats[k], arr.length); arr.forEach((mx, n) => im.setMatrixAt(n, mx)); im.frustumCulled = false; group.add(im); });
      const ro = RUN + 4 + rows * 1.6; wall(ro, 0, rows * 0.9 + 6, flat({ color: 0x2a2040 }), i0, i1 + N); ribbon(RUN + 3, ro + 1, rows * 0.9 + 6, 4, flat({ color: 0xf6efe6 }), i0, i1 + N);
      for (let k = i0; k <= i1 + N; k += 4) { const i = K.wrap(k); placed.push([PTS[i].x + LEFT[i].x * (RUN + 12), PTS[i].z + LEFT[i].z * (RUN + 12), 10]); }
      const mid = Math.round(60 / DS), o = -(RUN + 14), p = PTS[mid], l = LEFT[mid]; facBox(14, 9, 150, 'office', p.x + l.x * o, HS[mid] - 0.2, p.z + l.z * o, yawAt(mid)); placed.push([p.x + l.x * o, p.z + l.z * o, 80]); }

    // Palmen und ein paar flache Gebäude im Süden
    { const spots = [], add = (x, z) => { if (free(x, z, 3)) { spots.push([x, z]); placed.push([x, z, 2]); } };
      for (let k = 0; k < N; k += Math.round(20 / DS)) [1, -1].forEach(s => { const o = s * (RUN + 8 + rnd() * 6); add(PTS[k].x + LEFT[k].x * o, PTS[k].z + LEFT[k].z * o); });
      for (let a = 0; a < 6.28; a += 0.14) add(PARK.x + Math.cos(a) * PR * 1.28, PARK.z + Math.sin(a) * PR * 1.28);
      for (let x = MAR.x0; x < MAR.x1; x += 16) add(x, MAR.z1 + 10);
      for (let k = 0; k < 300; k++) add(bx0 - 300 + rnd() * (bx1 - bx0 + 600), bz0 - 200 + rnd() * (bz1 - bz0 + 500));
      palms(group, spots, groundH, rnd);
      for (let k = 0; k < 30; k++) { const x = bx0 + rnd() * (bx1 - bx0), z = bz1 + 230 + rnd() * 280, w = 30 + rnd() * 50, d = 25 + rnd() * 40; if (!free(x, z, Math.max(w, d) / 1.4)) continue; placed.push([x, z, Math.max(w, d) / 1.4]); facBox(w, 10 + rnd() * 35, d, pick(['resid', 'hotel', 'office']), x, groundH(x, z) - 0.5, z, rnd() * 0.5); } }
  }
  // Bodenfarbe: dunkler, warmer Sand mit leichten Flecken (vorher die helle Standardfläche)
  const groundColor = (x, z, y, c) => { const n = Math.sin(x * 0.021) * Math.sin(z * 0.017) + 0.5 * Math.sin(x * 0.07 + z * 0.05); c.setHSL(0.118 + 0.006 * n, 0.2, 0.5 + 0.04 * n + Math.min(0.06, y * 0.006)); }; // etwas heller (Kevin, 12.12.2026), Kämme leicht aufgehellt
  return {
    groundMod, groundColor, build, far: 3200, plus: () => plusData, trainPos: () => trainLead && trainLead(),
    theme(n, ctx) {
      sky.set(n); sunG.visible = n; K.glows.forEach(g => { g.visible = n; });
      ctx.scene.background = new T.Color(n ? 0x2a1a40 : 0x8ec4f0); ctx.scene.fog = new T.Fog(n ? 0x5a3a5e : 0xe8dcc0, n ? 160 : 220, n ? 1500 : 1900);
      ctx.hemi.intensity = n ? 0.8 : 1.1; ctx.hemi.color.set(n ? 0xc0a0d0 : 0xffffff); ctx.hemi.groundColor.set(n ? 0x4a3040 : 0xb09070);
      ctx.sun.intensity = n ? 0.7 : 1.0; ctx.sun.color.set(n ? 0xffa860 : 0xfff2d6);
      water.material.color.set(n ? 0x183058 : 0x2a7ab0); K.facMats.forEach(m => m.color.set(n ? 0xffffff : 0xb8bccc));
    },
    // Die Achterbahn startet, wenn der Spieler auf die lange Gerade fährt
    update(px, pz, t, dt, duel) {
      if (water) { water.material.map.offset.x = t * 0.004; water.material.map.offset.y = t * 0.0025; }
      yachtsMoving.forEach(y => { const u = y.userData; u.a += u.v * dt * 0.5; y.position.set(u.cx + Math.cos(u.a) * u.r, WATER, u.cz + Math.sin(u.a) * u.r * 0.5); y.rotation.y = -u.a + (u.v > 0 ? Math.PI : 0); });
      if (gridMat) gridMat.color.setHSL((0.6 + t * 0.02) % 1, 0.85, 0.55);
      // Achterbahn: im Sprint-Duell fährt der Zug genau neben dem Spieler (Bezugspunkt der Geraden liegt 30 m hinter ihrem Anfang), sonst eigener Rhythmus
      if (coaster) { if (duel && !duel.done) coaster.follow(duel.cs - 30, duel.cv); else if (coaster.st.phase === 'duel') coaster.release(); coaster.step(dt); }
    }
  };
}

// ======================================================================
// Shanghai: Rundkurs an beiden Ufern des Huangpu, zwei Brücken, Skyline von Pudong, Uferpromenade mit alten Fassaden
// ======================================================================
// Höhenprofil: flach an Land, über dem Fluss auf Brücken (Rampen 290 m, bis knapp 5 %)
export function shanghaiHeights(def, PTS, N, DS) {
  const R0 = def.river[0] * def.scale, R1 = def.river[1] * def.scale, inR = x => x > R0 - 14 && x < R1 + 14;
  const runs = []; let a = -1; for (let k = 0; k <= 2 * N; k++) { const r = inR(PTS[k % N].x); if (r && a < 0) a = k; if ((!r || k === 2 * N) && a >= 0) { if (a < N) runs.push([a, k - 1]); a = -1; } }
  const dist = (i, r) => { let best = 1e9; for (const off of [-N, 0, N]) { const x0 = r[0] + off, x1 = r[1] + off; best = Math.min(best, i < x0 ? (x0 - i) * DS : i > x1 ? (i - x1) * DS : 0); } return best; };
  const H = new Float32Array(N);
  for (let i = 0; i < N; i++) { let h = 0; runs.forEach(r => { const d = dist(i, r); h = Math.max(h, d <= 0 ? 1 : d >= 290 ? 0 : 1 - sstep(0, 1, d / 290)); }); H[i] = 9 * h + 0.6 * Math.sin(i / N * Math.PI * 6); }
  // Sprung: Lücke von 60 m mitten in der Nordbrücke, davor eine Schanze (6 m auf 35 m), danach eine Landerampe (3 m auf 50 m)
  if (def.jump && runs.length) {
    const meanZ = r => { let s = 0; for (let k = r[0]; k <= r[1]; k++) s += PTS[k % N].z; return s / (r[1] - r[0] + 1); };
    const north = runs.slice().sort((a, b) => meanZ(a) - meanZ(b))[0];
    let mid = north[0], best = 1e9; for (let k = north[0]; k <= north[1]; k++) { const d = Math.abs(PTS[k % N].x - (R0 + R1) / 2); if (d < best) { best = d; mid = k; } }
    const GAP = 60, KICK = 35, UP = 6, LAND = 50, DOWN = 3, w = k => ((k % N) + N) % N;
    const g0 = mid - Math.round(GAP / 2 / DS), g1 = mid + Math.round(GAP / 2 / DS), k0 = g0 - Math.round(KICK / DS), l1 = g1 + Math.round(LAND / DS);
    for (let k = k0; k <= g0; k++) { const u = (k - k0) / (g0 - k0); H[w(k)] += UP * u * u; }
    for (let k = g1; k <= l1; k++) { const u = (k - g1) / (l1 - g1); H[w(k)] += DOWN * (1 - u) * (1 - u); }
    const gap = (g1 - g0) * DS, lip = 2 * UP / ((g0 - k0) * DS), dh = H[w(g0)] - H[w(g1)];
    H.jump = { g0: w(g0), g1: w(g1), k0: w(k0), s0: w(g0) * DS, s1: w(g1) * DS, gap, lip, dh, water: -2.5, vNeed: Math.sqrt(9.81 * gap * gap / (2 * (dh + lip * gap))) };
  }
  return H;
}
export function shanghaiScenery(env) {
  const { PTS, LEFT, TAN, HS, N, DS, ROAD, group, dist2Track, def } = env;
  const K = tools(env, 7), { rnd, pick, strip, ribbon, wall, glow, facBox, yawAt, bounds } = K;
  const { bx0, bx1, bz0, bz1, cx: CX, cz: CZ } = bounds;
  const R0 = def.river[0] * def.scale, R1 = def.river[1] * def.scale, RC = (R0 + R1) / 2, WATER = -2.5, BED = -9;
  const inRiver = x => x > R0 && x < R1;
  const groundMod = (x, z, h) => inRiver(x) ? BED : (x > R0 - 6 && x < R1 + 6 ? Math.min(h, 0.9) : h);
  const placed = [];
  const free = (x, z, r) => { if (x + r > R0 - 8 && x - r < R1 + 8) return false; if (dist2Track(x, z) < ROAD + 10 + r) return false; for (const q of placed) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 3) return false; return true; };
  let sky, water, boats = [], reflections = [], neonMats = [];
  const ZR = [bz0 - 2000, bz1 + 2000];

  function build(groundH) {
    sky = K.skyDome([[0, '#4a7ac8'], [0.42, '#9ab8e0'], [0.5, '#d8d0e0'], [0.52, '#7a7088'], [1, '#3a3448']],
      [[0, '#05041a'], [0.42, '#1a1150'], [0.5, '#4a1a5e'], [0.56, '#1a1145'], [1, '#05040f']]);
    // Fluss mit Kaimauern und Lichterkette
    water = waterPlane(group, RC, (ZR[0] + ZR[1]) / 2, WATER, R1 - R0, ZR[1] - ZR[0]);
    const quay = new T.MeshLambertMaterial({ color: 0x6a6078 });
    [R0, R1].forEach(x => { const m = new T.Mesh(new T.BoxGeometry(2, 0.9 - BED, ZR[1] - ZR[0]), quay); m.position.set(x, (0.9 + BED) / 2, (ZR[0] + ZR[1]) / 2); group.add(m);
      const pts = []; for (let z = bz0 - 400; z < bz1 + 400; z += 9) pts.push(x, 1.1, z); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const lm = new T.PointsMaterial({ color: 0xffd98a, size: 3, sizeAttenuation: false }); const pp = new T.Points(g, lm); group.add(pp); K.glows.push(pp); });
    // Brücken: Fahrbahnplatte, Seitenwände mit LED-Band, Pfeiler; an der Nordbrücke goldene Pylone mit Seilen
    const deckM = flat({ color: 0x29253f }), fasc = flat({ color: 0x45415e }), led = new T.MeshBasicMaterial({ color: 0x3a8dff, side: T.DoubleSide }); neonMats.push(led);
    const runs = []; { let a = -1; for (let i = 0; i <= N; i++) { const ok = i < N && HS[i] > 1.6; if (ok && a < 0) a = i; if (!ok && a >= 0) { runs.push([a, i - 1]); a = -1; } } }
    const BAR = ROAD + 1.6;
    runs.forEach(([a, b]) => { ribbon(-BAR, BAR, -1.4, 10, deckM, a, b); [BAR, -BAR].forEach(o => { wall(o, -1.4, 1.0, fasc, a, b); wall(o * 1.003, -0.9, -0.6, led, a, b); wall(o, 1.0, 1.12, new T.MeshBasicMaterial({ color: 0x2fd5ff }), a, b); }); });
    const pil = lam(0x9490ac);
    for (let i = 0; i < N; i += Math.round(28 / DS)) { if (HS[i] < 2.2 || K.gap[i]) continue; const base = inRiver(PTS[i].x) ? BED : groundH(PTS[i].x, PTS[i].z), top = HS[i] - 1.4, h = top - base; if (h < 1) continue;
      const c = new T.Mesh(new T.BoxGeometry(2.4, h, 2.4), pil); c.position.set(PTS[i].x, base + h / 2, PTS[i].z); c.rotation.y = yawAt(i); group.add(c); }
    const crossings = []; for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (inRiver(PTS[i].x) !== inRiver(PTS[j].x)) crossings.push(i); }
    // Mittelpunkte der Querungen: Nord = kleinere z
    const mids = []; for (let k = 0; k + 1 < crossings.length; k += 2) mids.push(Math.round((crossings[k] + crossings[k + 1]) / 2));
    if (crossings.length % 2 === 1 || (mids.length && crossings[0] > crossings[1])) { /* Umlauf über den Startpunkt: Mitte über die Naht */ }
    mids.sort((a, b) => PTS[a].z - PTS[b].z);
    if (mids.length) { const gold = new T.MeshLambertMaterial({ color: 0xffcf5a, emissive: 0x4a3a10 }), cable = new T.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.8 }), m0 = mids[0];
      [-1, 1].forEach(side => { const i = K.wrap(m0 + side * Math.round(55 / DS)), p = PTS[i], l = LEFT[i], top = HS[i] + 48;
        [BAR + 2.5, -BAR - 2.5].forEach(o => { const leg = new T.Mesh(new T.BoxGeometry(2.2, top + 6 - BED, 2.2), gold); leg.position.set(p.x + l.x * o, (top + 6 + BED) / 2, p.z + l.z * o); group.add(leg); });
        const beam = new T.Mesh(new T.BoxGeometry(2 * BAR + 7, 2, 2), gold); beam.position.set(p.x, top - 6, p.z); beam.rotation.y = yawAt(i); group.add(beam);
        const pts = []; for (let d = 1; d <= 10; d++) [1, -1].forEach(dir => { const j = K.wrap(i + dir * d * Math.round(11 / DS)); [BAR + 2.5, -BAR - 2.5].forEach(o => pts.push(p.x + l.x * o, top, p.z + l.z * o, PTS[j].x + LEFT[j].x * o, HS[j] + 1.1, PTS[j].z + LEFT[j].z * o)); });
        const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); group.add(new T.LineSegments(cg, cable)); glow(0xff3b3b, 8, p.x, top + 2, p.z, true); }); }
    if (mids.length > 1) { const i = mids[mids.length - 1], p = PTS[i], arcM = new T.MeshBasicMaterial({ color: 0xff2e9a }); neonMats.push(arcM);
      [BAR + 0.5, -BAR - 0.5].forEach(o => { const arc = new T.Mesh(new T.TorusGeometry(70, 0.9, 6, 48, Math.PI), arcM); arc.scale.y = 0.32; arc.position.set(p.x + LEFT[i].x * o, HS[i] + 1, p.z + LEFT[i].z * o); arc.rotation.y = yawAt(i) + Math.PI / 2; group.add(arc); }); }

    // Sprung: Turbo-Pfeile im Anlauf, Warnstreifen an der Schanze, leuchtende Kante und Landemarke, Schild über der Fahrbahn
    const J = env.jump;
    if (J) {
      const turbo = ctex(128, 128, (x, w, h) => { x.strokeStyle = '#2fd5ff'; x.lineWidth = 12; x.shadowColor = '#2fd5ff'; x.shadowBlur = 14; for (const y of [40, 92]) { x.beginPath(); x.moveTo(18, y + 26); x.lineTo(64, y - 10); x.lineTo(110, y + 26); x.stroke(); } });
      const stripe = ctex(64, 64, (x, w, h) => { for (let k = -2; k < 6; k++) { x.fillStyle = k % 2 ? '#111018' : '#ffcf2a'; x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16 + 16, 0); x.lineTo(k * 16 + 16 - 64, h); x.lineTo(k * 16 - 64, h); x.fill(); } });
      const turboM = new T.MeshBasicMaterial({ map: turbo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      const a0 = J.g0 - Math.round(260 / DS);
      // rückwärts gezählt, damit die Pfeile in Fahrtrichtung zeigen
      strip(i => { const p = PTS[i], l = LEFT[i]; return [[p.x - l.x * (ROAD - 1), HS[i] + 0.06, p.z - l.z * (ROAD - 1)], [p.x + l.x * (ROAD - 1), HS[i] + 0.06, p.z + l.z * (ROAD - 1)]]; }, turboM, a0, J.g0, -8);
      [BAR, -BAR].forEach(o => wall(o, -1.4, 1.0, flat({ map: stripe }), J.k0, J.g0, 4));
      const edge = (i, col) => { const m = new T.Mesh(new T.BoxGeometry(2 * BAR + 1, 0.5, 0.7), new T.MeshBasicMaterial({ color: col })); m.position.set(PTS[i].x, HS[i] + 0.2, PTS[i].z); m.rotation.y = yawAt(i); group.add(m); neonMats.push(m.material);
        const face = new T.Mesh(new T.PlaneGeometry(2 * BAR, 4), flat({ map: stripe })); face.position.set(PTS[i].x, HS[i] - 1.8, PTS[i].z); face.rotation.y = yawAt(i); group.add(face); glow(col, 16, PTS[i].x, HS[i] + 1, PTS[i].z, true); };
      edge(J.g0, 0xff2e9a); edge(J.g1, 0x2fd5ff);
      const gi = K.wrap(J.g0 - Math.round(140 / DS)), gp = PTS[gi], gl = LEFT[gi];
      [BAR + 0.6, -BAR - 0.6].forEach(o => { const c = new T.Mesh(new T.BoxGeometry(0.8, 9, 0.8), lam(0x2a2450)); c.position.set(gp.x + gl.x * o, HS[gi] + 4.5, gp.z + gl.z * o); group.add(c); });
      const sign = new T.Mesh(new T.PlaneGeometry(2 * BAR + 1, 2.6), new T.MeshBasicMaterial({ side: T.DoubleSide, map: ctex(1024, 128, (c, W, Hh) => { c.fillStyle = '#120c34'; c.fillRect(0, 0, W, Hh); c.font = 'bold 60px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2fd5ff'; c.shadowColor = '#2fd5ff'; c.shadowBlur = 18; c.fillText('TURBO-SCHANZE · TRITT REIN!', W / 2, Hh / 2 + 2); }) }));
      sign.position.set(gp.x, HS[gi] + 8.6, gp.z); sign.rotation.y = yawAt(gi); group.add(sign);
    }

    // Pudong (Ostufer): Hochhäuser und vier markante Türme
    const east = R1 + 40;
    function pearl(x, z) { const y0 = groundH(x, z), pm = new T.MeshLambertMaterial({ color: 0xd8b0ff, emissive: 0x3a1050 }), ball = new T.MeshLambertMaterial({ color: 0xff4fa8, emissive: 0x7a1050 }); neonMats.push(ball);
      [-1, 0, 1].forEach(k => { const c = new T.Mesh(new T.CylinderGeometry(2.6, 3.4, 120, 8), pm); c.position.set(x + k * 9, y0 + 60, z + (k ? 5 : -9)); group.add(c); });
      [[40, 15], [110, 10], [150, 5]].forEach(([y, r]) => { const b = new T.Mesh(new T.SphereGeometry(r, 20, 14), ball); b.position.set(x, y0 + y, z); group.add(b); });
      const sp = new T.Mesh(new T.CylinderGeometry(0.6, 1.6, 60, 6), pm); sp.position.set(x, y0 + 185, z); group.add(sp); glow(0xff2a2a, 18, x, y0 + 216, z, true); }
    function spiral(x, z) { const y0 = groundH(x, z), g = new T.CylinderGeometry(14, 22, 260, 24, 24); const pa = g.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k), a = (y + 130) / 260 * Math.PI * 0.6, px = pa.getX(k), pz = pa.getZ(k); pa.setXYZ(k, px * Math.cos(a) - pz * Math.sin(a), y, px * Math.sin(a) + pz * Math.cos(a)); }
      g.computeVertexNormals(); const t = ctex(64, 256, (c, w, h) => { c.fillStyle = '#16244a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { c.fillStyle = rnd() < 0.6 ? '#cfe6ff' : '#203060'; c.fillRect(0, y, w, 2); } }, 6, 6);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t })); K.facMats.push(m.material); m.position.set(x, y0 + 130, z); group.add(m); glow(0xff2a2a, 18, x, y0 + 266, z, true); }
    function opener(x, z) { const y0 = groundH(x, z), t = ctex(64, 256, (c, w, h) => { c.fillStyle = '#1a2a52'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let k = 0; k < w; k += 8) { c.fillStyle = rnd() < 0.55 ? '#ffe2a8' : '#101830'; c.fillRect(k + 1, y + 1, 6, 5); } }, 4, 8);
      const shape = new T.Shape(); shape.moveTo(-22, 0); shape.lineTo(22, 0); shape.lineTo(14, 230); shape.lineTo(-14, 230); shape.lineTo(-22, 0); const hole = new T.Path(); hole.moveTo(-9, 196); hole.lineTo(9, 196); hole.lineTo(9, 214); hole.lineTo(-9, 214); hole.lineTo(-9, 196); shape.holes.push(hole);
      const g = new T.ExtrudeGeometry(shape, { depth: 26, bevelEnabled: false }); g.translate(0, 0, -13); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t })); K.facMats.push(m.material); m.position.set(x, y0, z); m.rotation.y = 0.5; group.add(m); glow(0xff2a2a, 18, x, y0 + 234, z, true); }
    function stepped(x, z) { const y0 = groundH(x, z); let y = y0, w = 34; for (let k = 0; k < 6; k++) { const h = 40 - k * 3; facBox(w, h, w, 'glass', x, y, z, 0.3); y += h; w *= 0.8; } const sp = new T.Mesh(new T.ConeGeometry(4, 30, 8), lam(0xffcf5a)); sp.position.set(x, y + 15, z); group.add(sp); glow(0xff2a2a, 18, x, y + 32, z, true); }
    const spot = (x, z, r) => { for (let k = 0; k < 80; k++) { const a = k * 2.4, d = k * 7, xx = x + Math.cos(a) * d, zz = z + Math.sin(a) * d; if (free(xx, zz, r)) { placed.push([xx, zz, r]); return [xx, zz]; } } return null; };
    [[pearl, east + 20, CZ - 120, 22], [spiral, east + 120, CZ + 20, 26], [opener, east + 200, CZ - 40, 26], [stepped, east + 90, CZ + 160, 22]].forEach(([fn, x, z, r]) => { const q = spot(x, z, r); if (q) fn(q[0], q[1]); });
    for (let k = 0; k < 500 && placed.length < 150; k++) { const x = R1 + 30 + rnd() * (bx1 - R1 + 300), z = bz0 - 250 + rnd() * (bz1 - bz0 + 500), w = 18 + rnd() * 20; if (!free(x, z, w * 0.75)) continue; placed.push([x, z, w * 0.75]);
      const near = 1 - clamp((x - R1) / 600, 0, 1), h = 30 + Math.pow(rnd(), 1.4) * 140 * (0.5 + near); facBox(w, h, w * (0.7 + rnd() * 0.5), pick(['office', 'glass', 'glass']), x, groundH(x, z) - 0.5, z, rnd() * 0.5); if (h > 120) glow(0xff2a2a, 12, x, h + 3, z, true); }
    // Puxi (Westufer): niedrigere alte Fassaden an der Promenade, Wohnhäuser dahinter, Laternen
    for (let k = 0; k < 700 && placed.length < 300; k++) { const x = bx0 - 300 + rnd() * (R0 - bx0 + 300), z = bz0 - 250 + rnd() * (bz1 - bz0 + 500), w = 16 + rnd() * 18; if (!free(x, z, w * 0.75)) continue; placed.push([x, z, w * 0.75]);
      const promen = x > R0 - 160, h = promen ? 18 + rnd() * 22 : 14 + rnd() * 50; facBox(w, h, w * (0.7 + rnd() * 0.5), promen ? 'old' : pick(['resid', 'resid', 'office']), x, groundH(x, z) - 0.5, z, promen ? 0 : rnd() * 0.5); }
    const lantM = new T.MeshBasicMaterial({ color: 0xff3a2a }); neonMats.push(lantM);
    for (let i = 0; i < N; i += Math.round(24 / DS)) { if (HS[i] > 1.6 || PTS[i].x > R0) continue; [1, -1].forEach(s => { const o = s * (ROAD + 4), x = PTS[i].x + LEFT[i].x * o, z = PTS[i].z + LEFT[i].z * o; const l = new T.Mesh(new T.SphereGeometry(0.8, 10, 8), lantM); l.scale.y = 1.3; l.position.set(x, groundH(x, z) + 4.5, z); group.add(l); glow(0xff5a3a, 5, x, groundH(x, z) + 4.5, z); }); }
    // Spiegelungen der Skyline im Wasser, Ausflugsschiffe
    [0xff2e9a, 0x2fd5ff, 0xffcf5a, 0x8f6bff].forEach((c, k) => { const m = new T.Mesh(new T.PlaneGeometry(R1 - R0 - 6, 8 + k * 5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(RC, WATER + 0.05, CZ - 300 + k * 190); group.add(m); reflections.push(m); });
    for (let k = 0; k < 4; k++) { const g = new T.Group(); const hull = new T.Mesh(new T.BoxGeometry(9, 2.5, 34), flat({ color: 0x241c46 })); hull.position.y = 1; g.add(hull);
      const cab = new T.Mesh(new T.BoxGeometry(7, 3.2, 22), lam(0xd8d0e8)); cab.position.y = 3.8; g.add(cab); const strip = new T.Mesh(new T.BoxGeometry(9.2, 0.3, 34.2), new T.MeshBasicMaterial({ color: [0xff2e9a, 0x2fd5ff, 0xffcf5a, 0x8f6bff][k] })); strip.position.y = 2.3; g.add(strip);
      g.position.set(R0 + 22 + (k % 2) * (R1 - R0 - 44), WATER, bz0 + rnd() * (bz1 - bz0)); g.userData.v = (k % 2 ? -1 : 1) * (4 + rnd() * 3); group.add(g); boats.push(g); }
  }
  return {
    groundMod, build, far: 2200,
    theme(n, ctx) {
      sky.set(n); K.glows.forEach(g => { g.visible = n; }); reflections.forEach(m => { m.visible = n; });
      ctx.scene.background = new T.Color(n ? 0x1a1145 : 0x9ab8e0); ctx.scene.fog = new T.Fog(n ? 0x1b1145 : 0xc8d0e0, n ? 120 : 180, n ? 1300 : 1600);
      ctx.hemi.intensity = n ? 0.8 : 1.1; ctx.hemi.color.set(n ? 0x9a8cff : 0xffffff); ctx.hemi.groundColor.set(n ? 0x2a0a30 : 0x7a7088);
      ctx.sun.intensity = n ? 0.7 : 1.0; ctx.sun.color.set(n ? 0xffe6ff : 0xfff2d6);
      water.material.color.set(n ? 0x0a2246 : 0x4a6a8a); K.facMats.forEach(m => m.color.set(n ? 0xffffff : 0xa8acbc));
    },
    update(px, pz, t, dt) {
      if (water) { water.material.map.offset.y = t * 0.01; }
      boats.forEach(b => { b.position.z += b.userData.v * dt; if (b.position.z > bz1 + 300) b.position.z = bz0 - 300; if (b.position.z < bz0 - 300) b.position.z = bz1 + 300; b.rotation.y = b.userData.v > 0 ? Math.PI : 0; });
      reflections.forEach((m, i) => { m.material.opacity = 0.18 * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 1.3)); });
    }
  };
}
