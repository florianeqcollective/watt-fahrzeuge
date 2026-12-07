// All around the World: Einzelspieler-Weltreise, Etappe 1 Rosenheim -> Salzburg (Entwurf von Claude, 07.12.2026).
// Echte Route und echtes Höhenprofil (OpenStreetMap/BRouter), Landschaft prozedural aus Zonen, Seen, Flüssen und echten Gipfeln.
import { ROUTE } from './route-rosenheim-salzburg.js';
import { STAGE, ZONES, TOWNS, LAKES, ISLANDS, RIVERS, PEAKS, FORTRESS, POIS } from './etappe-01.js';
import { STAGES, PLACES, LAND, WATER, REGIONS } from './world.js';
import { worldProgress, fmtPct, fmtKm, speedStep, dueInfo, nextInfo, loadSave, writeSave, freshSave, rideKm, EQUATOR_KM } from './progress.js';
import { Rig } from '../party/rig.js';
import { loadSettings, zoneOf, ZCOL } from '../party/config.js';
import { Trainer } from '../party/trainer.js';

const T = THREE, $ = s => document.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- Projektion: Grad -> Meter (lokal, ausreichend genau für 100 km) ----------
const RAD = Math.PI / 180, LAT0 = 47.83, LON0 = 12.6, KX = 111320 * Math.cos(LAT0 * RAD), KZ = 110540;
const gx = lon => (lon - LON0) * KX, gz = lat => -(lat - LAT0) * KZ;

// ---------- Route ----------
const N = ROUTE.lon.length, STEP = ROUTE.step, LEN = (N - 1) * STEP;
let RX = ROUTE.lon.map(gx), RZ = ROUTE.lat.map(gz); const RY = ROUTE.ele.slice();
const smooth1 = a => a.map((v, i) => i < 2 || i > a.length - 3 ? v : (a[i - 2] + 4 * a[i - 1] + 6 * v + 4 * a[i + 1] + a[i + 2]) / 16);
RX = smooth1(smooth1(RX)); RZ = smooth1(smooth1(RZ));
const crm = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
function at(s, o) {
  s = clamp(s, 0, LEN); const f = s / STEP; let i = Math.floor(f); if (i >= N - 1) i = N - 2; const t = f - i;
  const i0 = Math.max(i - 1, 0), i2 = i + 1, i3 = Math.min(i + 2, N - 1); o = o || {};
  o.x = crm(RX[i0], RX[i], RX[i2], RX[i3], t); o.z = crm(RZ[i0], RZ[i], RZ[i2], RZ[i3], t); o.y = crm(RY[i0], RY[i], RY[i2], RY[i3], t); return o;
}
function dirAt(s, w) { w = w || 3; const a = at(s - w), b = at(s + w); const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l }; }
const gradeAt = s => { const a = at(s - 30).y, b = at(s + 30).y; return (b - a) / 60; };

// ---------- Rauschen ----------
function hash(x, y) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.3, y * 2.1 + 3.1) * 0.3 + vnoise(x * 4.3 + 9.7, y * 4.3 + 1.9) * 0.15;
let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// ---------- Landschaft: Zonen, Orte, Seen, Flüsse ----------
function zoneAt(km) {
  let amp = 0, forest = 0, w = 0, kind = ZONES[0].kind;
  for (const z of ZONES) { const k = sstep((km - z.a + 0.6) / 1.2) * sstep((z.b - km + 0.6) / 1.2); if (k > 0) { amp += z.amp * k; forest += z.forest * k; w += k; if (k > 0.5) kind = z.kind; } }
  return w ? { amp: amp / w, forest: forest / w, kind } : { amp: 10, forest: 0.3, kind };
}
const townAt = km => TOWNS.find(t => km >= t.a - 0.3 && km <= t.b + 0.3) || null;
const poly2 = p => p.map(q => [gx(q[0]), gz(q[1])]);
const bbox = (pts, m) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; pts.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); return [a - m, b + m, c - m, d + m]; };
const inBox = (b, x, z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; const t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0; return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
function inPoly(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; }
function polyDist(p, x, z) { let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, segDist(x, z, p[j][0], p[j][1], p[i][0], p[i][1])); return inPoly(p, x, z) ? -d : d; }
function lineDist(l, x, z) { let d = 1e9; for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(x, z, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1])); return d; }
// nächster Routenpunkt (für Flusshöhen)
function nearestS(x, z) { let b = 0, bd = 1e18; for (let i = 0; i < N; i++) { const d = (RX[i] - x) ** 2 + (RZ[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return { s: b * STEP, d: Math.sqrt(bd) }; }

const LK = LAKES.map(l => { const p = poly2(l.poly); return { ...l, p, box: bbox(p, 900) }; });
const RV = RIVERS.map(r => { const l = poly2(r.line); const ns = l.map(q => nearestS(q[0], q[1])).sort((a, b) => a.d - b.d)[0]; return { ...r, l, box: bbox(l, r.w + 300), level: at(ns.s).y - 7 }; });
const IS = ISLANDS.map(i => ({ ...i, p: poly2(i.poly) }));

// Geländehöhe an (x, z); s/off/ry beschreiben den zugehörigen Straßenpunkt
function terrainH(x, z, s, off, ry) {
  const zn = zoneAt(s / 1000);
  let n = (fbm(x / 420, z / 420) - 0.45) * 2 * zn.amp + (fbm(x / 1600 + 7, z / 1600 + 3) - 0.45) * zn.amp * 1.4;
  let h = ry - 0.2 + n * sstep((Math.abs(off) - 7) / 70);
  for (const L of LK) { if (!inBox(L.box, x, z)) continue; const d = polyDist(L.p, x, z); if (d < 0) h = L.level - 3 - Math.min(-d * 0.02, 20); else if (d < 800) h = lerp(L.level + 0.5, h, sstep(d / 800)); }
  for (const R of RV) { if (!inBox(R.box, x, z)) continue; const d = lineDist(R.l, x, z), hw = R.w / 2; if (d < hw) h = R.level - 2.5; else if (d < hw + 45) h = Math.min(h, lerp(R.level - 2.5, h, sstep((d - hw) / 45))); }
  return h;
}
const inWater = (x, z) => LK.some(L => inBox(L.box, x, z) && inPoly(L.p, x, z)) || RV.some(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 6);
const riverAt = (x, z) => RV.find(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 10) || null;

// ---------- Three.js Grundgerüst ----------
const canvas = $('#gl');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
const scene = new T.Scene();
const HAZE = 0xc8dbe8; scene.background = new T.Color(0x8fc0ea); scene.fog = new T.Fog(HAZE, 900, 42000);
const camera = new T.PerspectiveCamera(62, 1, 0.3, 70000);
scene.add(new T.HemisphereLight(0xe4f0ff, 0x56653a, 0.78));
const sun = new T.DirectionalLight(0xfff2dc, 0.72); sun.position.set(-0.5, 0.9, 0.35); scene.add(sun);
// Himmel: Verlauf, wandert mit der Kamera
const sky = new T.Mesh(new T.SphereGeometry(60000, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; vec3 top = vec3(0.32,0.56,0.86), hor = vec3(0.78,0.86,0.91); gl_FragColor = vec4(mix(hor, top, smoothstep(0.0, 0.45, h)), 1.0); }' }));
scene.add(sky);
const world = new T.Group(); scene.add(world); // alles in Weltkoordinaten; world.position = -Ursprung (gegen Ungenauigkeit bei großen Zahlen)
let O = { x: 0, z: 0 };

// Materialien und Grundformen
const lam = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
const MAT = { terrain: lam(0xffffff, { vertexColors: true }), road: lam(0x55585e), line: lam(0xf2f2ea), water: new T.MeshPhongMaterial({ color: 0x3f7fa6, shininess: 80, specular: 0x6688aa, transparent: true, opacity: 0.93 }),
  far: lam(0x5f8a45), mount: lam(0xffffff, { vertexColors: true }), tree: lam(0xffffff), white: lam(0xf4f1e8), roofRed: lam(0x9b4a33), onion: lam(0x4f8a6a), rail: lam(0xb9bcc2), bridge: lam(0x9a9a92), stone: lam(0xe9e4d6), island: lam(0x5d8a43) };
function facadeTex(rows, shutters) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  const cols = 3; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = 14 + k * 38, y = 12 + r * (110 / rows); g.fillStyle = '#3a4250'; g.fillRect(x, y, 22, 110 / rows * 0.55); if (shutters) { g.fillStyle = '#4d7a45'; g.fillRect(x - 6, y, 5, 110 / rows * 0.55); g.fillRect(x + 23, y, 5, 110 / rows * 0.55); } }
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
const MAT_HOUSE = new T.MeshLambertMaterial({ map: facadeTex(2, true) }), MAT_CITY = new T.MeshLambertMaterial({ map: facadeTex(4, false) });
const G = {
  box: new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  roof: (() => { const r = 1 / Math.sqrt(3); const g = new T.CylinderGeometry(r, r, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, r / 2, 0).scale(1, 1 / (1.5 * r), 1).toNonIndexed(); g.computeVertexNormals(); return g; })(),
  cone: (() => { const g = new T.ConeGeometry(1, 1, 7).translate(0, 0.5, 0).toNonIndexed(); g.computeVertexNormals(); return g; })(),
  ico: new T.IcosahedronGeometry(1, 1)
};
const dummy = new T.Object3D(), col = new T.Color();
function instanced(geo, mat, list) {
  const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
  list.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.r || 0, 0); dummy.scale.set(it.sx, it.sy, it.sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (it.c != null) m.setColorAt(i, col.set(it.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.instanceMatrix.needsUpdate = true; return m;
}

// ---------- Statische Welt: Berge, Seen, Inseln, Festung ----------
function mountain(x, z, peak, base, sd) {
  const H = peak - base, R = H * 1.7, rings = 6, segs = 22, pos = [], cols = [], idx = [];
  const cS = new T.Color(0xf6f8fb), cR = new T.Color(0x8f9196), cF = new T.Color(0x3e5c35), cM = new T.Color(0x6f8a4a), c = new T.Color();
  pos.push(x, peak, z); cols.push(...(peak > 1850 ? cS : cR).toArray());
  for (let k = 1; k <= rings; k++) { const t = k / rings; for (let a = 0; a < segs; a++) { const an = a / segs * Math.PI * 2, nn = vnoise(a * 0.7 + sd, k * 0.9 + sd * 2);
    const r = R * Math.pow(t, 0.85) * (0.7 + nn * 0.6), y = peak - H * Math.pow(t, 0.75) * (0.85 + vnoise(a + sd * 3, k) * 0.3);
    pos.push(x + Math.cos(an) * r, Math.max(base, y), z + Math.sin(an) * r * 0.75);
    if (y > 1850 && vnoise(a * 1.3, sd) > 0.25) c.copy(cS); else if (y > 1450) c.copy(cR).lerp(cS, y > 1700 ? 0.25 : 0); else if (y > 1100) c.copy(cR).lerp(cF, 0.55); else c.copy(cF).lerp(cM, vnoise(a, k + sd) * 0.5);
    cols.push(c.r, c.g, c.b); } }
  for (let a = 0; a < segs; a++) idx.push(0, 1 + (a + 1) % segs, 1 + a);
  for (let k = 1; k < rings; k++) for (let a = 0; a < segs; a++) { const p = 1 + (k - 1) * segs, q = 1 + k * segs, a1 = (a + 1) % segs; idx.push(p + a, p + a1, q + a, p + a1, q + a1, q + a); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, MAT.mount);
}
const staticG = new T.Group(); world.add(staticG);
(function buildStatic() {
  // echte Gipfel
  PEAKS.forEach((p, i) => staticG.add(mountain(gx(p[1]), gz(p[2]), p[3], 430, i * 3.7)));
  // Vorberge entlang der Kette auffüllen (zwischen den vorderen Gipfeln)
  const front = PEAKS.filter(p => p[2] > 47.69).sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < front.length; i++) { const a = front[i - 1], b = front[i]; for (let k = 1; k <= 3; k++) { const t = k / 4; seed = i * 31 + k;
    const lon = lerp(a[1], b[1], t), lat = lerp(a[2], b[2], t) + (rnd() - 0.4) * 0.03, h = Math.min(a[3], b[3]) * (0.62 + rnd() * 0.15); staticG.add(mountain(gx(lon), gz(lat), h, 430, i * 7 + k)); } }
  // Voralpen-Hügel vor der Kette
  for (let i = 0; i < 16; i++) { seed = 900 + i; const lon = 12.15 + i * 0.055 + rnd() * 0.02, lat = 47.765 - rnd() * 0.02; staticG.add(mountain(gx(lon), gz(lat), 760 + rnd() * 220, 430, 50 + i)); }
  // Seen
  LK.forEach(L => { const sh = new T.Shape(L.p.map(q => new T.Vector2(q[0], -q[1]))); const g = new T.ShapeGeometry(sh).rotateX(-Math.PI / 2); g.translate(0, L.level, 0); staticG.add(new T.Mesh(g, MAT.water)); });
  // Inseln mit Bäumen, Schloss und Kloster
  IS.forEach(I => {
    const sh = new T.Shape(I.p.map(q => new T.Vector2(q[0], -q[1]))); const g = new T.ExtrudeGeometry(sh, { depth: 4 + I.h, bevelEnabled: false }).rotateX(-Math.PI / 2); g.translate(0, 514, 0); staticG.add(new T.Mesh(g, MAT.island));
    const top = 518 + I.h, trees = []; const b = bbox(I.p, 0); seed = I.h * 13;
    for (let k = 0; k < 220; k++) { const x = lerp(b[0], b[1], rnd()), z = lerp(b[2], b[3], rnd()); if (!inPoly(I.p, x, z) || polyDist(I.p, x, z) > -25) continue; trees.push({ x, y: top, z, sx: 5 + rnd() * 3, sy: 14 + rnd() * 8, sz: 5 + rnd() * 3, c: 0x2f5a2c }); }
    staticG.add(instanced(G.cone, MAT.tree, trees));
    if (I.palace) { const x = gx(I.palace[0]), z = gz(I.palace[1]); const p = new T.Mesh(G.box, MAT.stone); p.scale.set(110, 22, 28); p.position.set(x, top, z); staticG.add(p); const w = new T.Mesh(G.box, MAT.stone); w.scale.set(26, 20, 70); w.position.set(x - 42, top, z + 30); staticG.add(w); const w2 = w.clone(); w2.position.x = x + 42; staticG.add(w2); }
    if (I.church) { const x = gx(I.church[0]), z = gz(I.church[1]); staticG.add(church(x, top, z, 0, 1.2)); }
  });
  // Festung Hohensalzburg: Hügel, Mauerring, Hauptbau, Türme
  const fx = gx(FORTRESS.lon), fz = gz(FORTRESS.lat), ft = FORTRESS.top;
  const hill = new T.Mesh(new T.CylinderGeometry(150, 420, ft - 410, 18), lam(0x557a3f)); hill.position.set(fx, 410 + (ft - 410) / 2, fz); staticG.add(hill);
  const wallR = [[-120, -40], [-60, -70], [40, -65], [120, -30], [125, 25], [60, 60], [-50, 55], [-125, 20]];
  for (let i = 0; i < wallR.length; i++) { const a = wallR[i], b = wallR[(i + 1) % wallR.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const w = new T.Mesh(G.box, MAT.stone); w.scale.set(len + 4, 16, 5); w.position.set(fx + mx, ft - 4, fz + mz); w.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); staticG.add(w);
    const tw = new T.Mesh(new T.CylinderGeometry(6, 6.5, 22, 10), MAT.stone); tw.position.set(fx + a[0], ft + 7, fz + a[1]); staticG.add(tw); }
  const main = new T.Mesh(G.box, MAT.stone); main.scale.set(70, 30, 42); main.position.set(fx + 10, ft, fz); staticG.add(main);
  const mr = new T.Mesh(G.roof, MAT.roofRed); mr.scale.set(72, 11, 44); mr.position.set(fx + 10, ft + 30, fz); staticG.add(mr);
  const keep = new T.Mesh(G.box, MAT.stone); keep.scale.set(16, 44, 16); keep.position.set(fx - 30, ft, fz - 10); staticG.add(keep);
  const kr = new T.Mesh(G.cone, MAT.roofRed); kr.scale.set(12, 14, 12); kr.position.set(fx - 30, ft + 44, fz - 10); staticG.add(kr);
  const wing = new T.Mesh(G.box, MAT.stone); wing.scale.set(90, 18, 22); wing.position.set(fx - 40, ft - 6, fz + 32); staticG.add(wing);
  // ferner Boden (unter dem Geländestreifen, reicht bis zum Horizont)
  const far = new T.Mesh(new T.CircleGeometry(45000, 48).rotateX(-Math.PI / 2), MAT.far); far.name = 'far'; staticG.add(far);
})();

// Ortstafel (Ortseingang gelb wie in Deutschland, Österreich vereinfacht weiß; Ortsende mit rotem Schrägbalken) mit Einwohnerzahl
const popTxt = t => t.pop ? 'ca. ' + t.pop.toLocaleString('de-DE') + ' Einwohner' : 'Ortsteil';
const signCache = {};
function signTex(t, end) {
  const key = t.name + (end ? '|e' : ''); if (signCache[key]) return signCache[key];
  const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d');
  g.fillStyle = t.land === 'at' ? '#f7f7f2' : '#f8c300'; g.fillRect(0, 0, 640, 400);
  g.strokeStyle = '#111'; g.lineWidth = 14; g.beginPath(); g.roundRect ? g.roundRect(22, 22, 596, 356, 26) : g.rect(22, 22, 596, 356); g.stroke();
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 112; g.font = '800 ' + fs + 'px "Arial Narrow", Arial, sans-serif'; while (g.measureText(t.name).width > 540 && fs > 50) { fs -= 4; g.font = '800 ' + fs + 'px "Arial Narrow", Arial, sans-serif'; }
  g.fillText(t.name, 320, 150);
  g.font = '600 40px Arial, sans-serif'; g.fillText(t.county, 320, 250);
  g.font = '700 34px Arial, sans-serif'; g.fillText(popTxt(t), 320, 318);
  if (end) { g.strokeStyle = '#d0021b'; g.lineWidth = 44; g.beginPath(); g.moveTo(60, 360); g.lineTo(580, 40); g.stroke(); }
  const tx = new T.CanvasTexture(c); tx.anisotropy = 8; return (signCache[key] = tx);
}
function townSign(t, s, end) {
  const c = at(s), d = dirAt(s, 10), off = 6.2, x = c.x - d.z * off, z = c.z + d.x * off, y = c.y;
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(-d.x, -d.z);
  const board = new T.Mesh(new T.PlaneGeometry(4.6, 2.875), new T.MeshBasicMaterial({ map: signTex(t, end) })); board.position.y = 3.3; g.add(board);
  const back = new T.Mesh(new T.PlaneGeometry(4.6, 2.875), MAT.rail); back.rotation.y = Math.PI; back.position.set(0, 3.3, -0.02); g.add(back);
  for (const px of [-1.5, 1.5]) { const p = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3.4, 8), MAT.rail); p.position.set(px, 1.7, -0.05); g.add(p); }
  return g;
}

// Kirche mit Zwiebelturm (Schiff, Turm, Zwiebel, Spitze)
function church(x, y, z, r, k) {
  k = k || 1; const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r;
  const nave = new T.Mesh(G.box, MAT.white); nave.scale.set(11 * k, 10 * k, 24 * k); nave.position.z = 8 * k; g.add(nave);
  const nr = new T.Mesh(G.roof, MAT.roofRed); nr.scale.set(11.6 * k, 5 * k, 25 * k); nr.rotation.y = Math.PI / 2; nr.position.set(0, 10 * k, 8 * k); nr.scale.set(25 * k, 5 * k, 11.6 * k); g.add(nr);
  const tw = new T.Mesh(G.box, MAT.white); tw.scale.set(6 * k, 26 * k, 6 * k); g.add(tw);
  const on = new T.Mesh(new T.SphereGeometry(3.6 * k, 12, 10), MAT.onion); on.scale.set(1, 1.25, 1); on.position.y = 29.5 * k; g.add(on);
  const sp = new T.Mesh(G.cone, MAT.onion); sp.scale.set(1.2 * k, 6 * k, 1.2 * k); sp.position.y = 33 * k; g.add(sp);
  return g;
}

// ---------- Abschnitt (Chunk) um die aktuelle Position ----------
const OFF = [-2400, -1700, -1150, -800, -560, -390, -270, -185, -125, -85, -58, -38, -24, -14, -8, -4.5, 0, 4.5, 8, 14, 24, 38, 58, 85, 125, 185, 270, 390, 560, 800, 1150, 1700, 2400];
let chunk = null, chunkS = -1e9, farY = 500;
const C = { meadow: [0x6a9444, 0x76a04b, 0x5f8a3d, 0x83a855], field: [0xbfa95a, 0x9c7f4c, 0xa8b862, 0x7f9145], forest: 0x35592b, moor: 0x857f55, town: 0x8c8a80, shore: 0xb9b08a, deep: 0x2f5f7c };
function groundColor(x, z, s, off, h) {
  const km = s / 1000, zn = zoneAt(km), tw = townAt(km), lakeNear = LK.find(L => inBox(L.box, x, z) && polyDist(L.p, x, z) < 25);
  if (lakeNear && h < lakeNear.level + 0.8) return C.shore;
  if (RV.some(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 3)) return C.deep;
  const fm = fbm(x / 700, z / 700); if (fm > 0.66 - zn.forest * 0.32 && Math.abs(off) > 10) return C.forest;
  if (tw && tw.type === 'stadt' && Math.abs(off) < 300 && hash(Math.floor(x / 40), Math.floor(z / 40)) < 0.7) return C.town;
  if (zn.kind === 'moor' && fbm(x / 300 + 4, z / 300) > 0.55) return C.moor;
  const f = hash(Math.floor((x + z * 0.35) / 170), Math.floor((z - x * 0.35) / 120));
  return f < 0.62 ? C.meadow[Math.floor(f * 6.4) % 4] : C.field[Math.floor(f * 40) % 4];
}
function disposeGroup(g) { g.traverse(o => { if (o.geometry && o.geometry !== G.box && o.geometry !== G.roof && o.geometry !== G.cone && o.geometry !== G.ico) o.geometry.dispose(); }); }

function buildChunk(s) {
  if (chunk) { world.remove(chunk); disposeGroup(chunk); }
  chunk = new T.Group(); chunkS = s; const c0 = at(s); O = { x: c0.x, z: c0.z }; world.position.set(-O.x, 0, -O.z);
  const s0 = Math.max(0, s - 700), s1 = Math.min(LEN, s + 3400), RS = 12;
  // ferner Boden: an Seen auf Seehöhe, sonst etwas unter der Straße
  const lakeClose = LK.filter(L => polyDist(L.p, c0.x, c0.z) < 7000); farY = lakeClose.length ? Math.min(...lakeClose.map(L => L.level)) - 2.5 : c0.y - 30;
  const far = staticG.getObjectByName('far'); far.position.set(c0.x, farY, c0.z);
  // Gelände
  const rows = Math.floor((s1 - s0) / RS) + 1, cols = OFF.length, pos = new Float32Array(rows * cols * 3), clr = new Float32Array(rows * cols * 3), idx = [];
  for (let r = 0; r < rows; r++) {
    const si = s0 + r * RS, c = at(si);
    for (let k = 0; k < cols; k++) {
      const off = OFF[k], d = dirAt(si, Math.min(450, Math.abs(off) * 0.5 + 6)), x = c.x - d.z * off, z = c.z + d.x * off;
      let h = Math.abs(off) >= 2400 ? farY : terrainH(x, z, si, off, c.y);
      const i3 = (r * cols + k) * 3; pos[i3] = x; pos[i3 + 1] = h; pos[i3 + 2] = z;
      col.set(groundColor(x, z, si, off, h)); const v = 0.92 + hash(Math.round(x / 9), Math.round(z / 9)) * 0.12; clr[i3] = col.r * v; clr[i3 + 1] = col.g * v; clr[i3 + 2] = col.b * v;
    }
  }
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) { const a = r * cols + k, b = a + 1, c = a + cols, d = c + 1; idx.push(a, b, c, b, d, c); }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('color', new T.BufferAttribute(clr, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  chunk.add(new T.Mesh(tg, MAT.terrain));
  // Straße mit Randlinien und Mittelstreifen, Brücken über Flüsse
  const strip = (w0, w1, dy, step, keep) => { const p = [], ix = []; let n = 0; for (let si = s0; si <= s1; si += step) { const c = at(si), d = dirAt(si); if (keep && !keep(si)) { n = 0; continue; }
      p.push(c.x - d.z * w0, c.y + dy, c.z + d.x * w0, c.x - d.z * w1, c.y + dy, c.z + d.x * w1); const m = p.length / 3; if (n > 0) ix.push(m - 4, m - 3, m - 2, m - 3, m - 1, m - 2); n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  chunk.add(new T.Mesh(strip(-3.4, 3.4, 0.28, 4), MAT.road));
  chunk.add(new T.Mesh(strip(-3.15, -3.0, 0.31, 4), MAT.line)); chunk.add(new T.Mesh(strip(3.0, 3.15, 0.31, 4), MAT.line));
  chunk.add(new T.Mesh(strip(-0.07, 0.07, 0.31, 2, si => (si % 12) < 5.5), MAT.line));
  const rails = [], piers = [];
  for (let si = s0; si <= s1; si += 3) { const c = at(si); const R = riverAt(c.x, c.z); if (!R) continue; const d = dirAt(si), ry = Math.atan2(d.x, d.z);
    for (const sd of [-3.9, 3.9]) rails.push({ x: c.x - d.z * sd, y: c.y + 0.3, z: c.z + d.x * sd, r: ry, sx: 0.25, sy: 1.1, sz: 3.1, c: 0xb9bcc2 });
    if (Math.round(si) % 24 < 3) piers.push({ x: c.x, y: R.level - 3, z: c.z, r: ry, sx: 8, sy: c.y - R.level + 3, sz: 2, c: 0x9a9a92 }); }
  if (rails.length) { chunk.add(instanced(G.box, MAT.rail, rails)); chunk.add(instanced(G.box, MAT.bridge, piers)); }
  // Flüsse als Wasserband
  RV.forEach(R => { if (lineDist(R.l, c0.x, c0.z) > 4500) return; const p = [], ix = []; for (let i = 0; i < R.l.length; i++) { const a = R.l[Math.max(0, i - 1)], b = R.l[Math.min(R.l.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const nx = -dz / l * R.w / 2, nz = dx / l * R.w / 2; p.push(R.l[i][0] + nx, R.level, R.l[i][1] + nz, R.l[i][0] - nx, R.level, R.l[i][1] - nz); if (i) { const m = p.length / 3; ix.push(m - 4, m - 3, m - 2, m - 3, m - 1, m - 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, MAT.water); m.material.side = T.DoubleSide; chunk.add(m); });
  // Bäume
  const spruce = [], leaf = [], trunk = []; seed = Math.floor(s0 / 9) + 7;
  for (let si = s0; si <= s1; si += 9) {
    const c = at(si), km = si / 1000, zn = zoneAt(km), tw = townAt(km);
    for (let k = 0; k < 14; k++) {
      const u = rnd() * 2 - 1, off = Math.sign(u) * (16 + Math.pow(Math.abs(u), 1.6) * 900), d = dirAt(si, Math.min(450, Math.abs(off) * 0.5 + 6)), x = c.x - d.z * off + (rnd() - 0.5) * 9, z = c.z + d.x * off + (rnd() - 0.5) * 9;
      if (tw && Math.abs(off) < (tw.type === 'stadt' ? 400 : 140)) continue;
      const fm = fbm(x / 700, z / 700), inF = fm > 0.66 - zn.forest * 0.32; if (!inF && rnd() > 0.035) continue; if (inWater(x, z)) continue;
      const h = terrainH(x, z, si, off, c.y), sp = rnd() < (zn.kind === 'moor' ? 0.5 : 0.72);
      if (sp) { const ht = 13 + rnd() * 12; spruce.push({ x, y: h - 0.5, z, sx: ht * 0.17, sy: ht, sz: ht * 0.17, c: rnd() < 0.5 ? 0x2c5229 : 0x35602e }); }
      else { const r = 2.8 + rnd() * 2; leaf.push({ x, y: h + r * 0.9 + 3, z, sx: r, sy: r * 1.2, sz: r, r: rnd() * 6, c: [0x56823a, 0x628c3e, 0x4a7533][Math.floor(rnd() * 3)] }); trunk.push({ x, y: h - 0.3, z, sx: 0.5, sy: 3.5 + r * 0.6, sz: 0.5, c: 0x5a4330 }); }
    }
  }
  chunk.add(instanced(G.cone, MAT.tree, spruce)); chunk.add(instanced(G.ico, MAT.tree, leaf)); chunk.add(instanced(G.box, MAT.tree, trunk));
  // Häuser: Orte an der Straße, verstreute Höfe dazwischen
  const houses = [], city = [], roofs = [], balc = [];
  const place = (si, off, kind) => { const c = at(si), d = dirAt(si, 20), x = c.x - d.z * off, z = c.z + d.x * off; if (inWater(x, z)) return; const h = off === 0 ? c.y : terrainH(x, z, si, off, c.y), r = Math.atan2(d.x, d.z) + (rnd() < 0.3 ? Math.PI / 2 : 0);
    if (kind === 'stadt') { const w = 12 + rnd() * 8, dp = 11 + rnd() * 6, ht = 9 + rnd() * 7; city.push({ x, y: h - 0.5, z, r, sx: w, sy: ht, sz: dp, c: [0xf3e7c9, 0xe9d3a3, 0xf2d6cf, 0xd6e3ea, 0xdfe8cf, 0xffffff, 0xf0c99a][Math.floor(rnd() * 7)] });
      if (rnd() < 0.55) roofs.push({ x, y: h - 0.5 + ht, z, r, sx: w + 0.6, sy: 3 + rnd() * 2, sz: dp + 0.6, c: rnd() < 0.6 ? 0x8c3f2c : 0x5b5f66 }); }
    else { const w = 11 + rnd() * 5, dp = 9 + rnd() * 3, ht = 6 + rnd() * 1.5; houses.push({ x, y: h - 0.5, z, r, sx: w, sy: ht, sz: dp, c: rnd() < 0.7 ? 0xfbf8f0 : 0xf2e7cf });
      roofs.push({ x, y: h - 0.5 + ht, z, r, sx: w + 2.4, sy: 2.6 + rnd(), sz: dp + 2.2, c: rnd() < 0.6 ? 0x6d4330 : 0x8c3f2c });
      for (const sd of [-1, 1]) balc.push({ x: x + Math.sin(r) * sd * (dp / 2 + 0.5), y: h + ht * 0.62, z: z + Math.cos(r) * sd * (dp / 2 + 0.5), r, sx: w * 0.85, sy: 0.9, sz: 1.0, c: 0x7a5233 }); } };
  TOWNS.forEach(tw => { const a = Math.max(s0, tw.a * 1000), b = Math.min(s1, tw.b * 1000); if (a >= b) return; seed = Math.floor(tw.a * 100);
    const step = tw.type === 'stadt' ? 15 : tw.type === 'ort' ? 19 : 24, depth = tw.type === 'stadt' ? 5 : tw.type === 'ort' ? 3 : 2, kind = tw.type === 'stadt' ? 'stadt' : 'dorf';
    for (let si = a; si < b; si += step) for (let row = 0; row < depth; row++) for (const sd of [-1, 1]) { if (rnd() > (tw.type === 'dorf' ? 0.62 : 0.85)) continue; place(si + (rnd() - 0.5) * 6, sd * (15 + row * 26 + rnd() * 5), row < 2 || tw.type !== 'stadt' ? kind : (rnd() < 0.7 ? 'stadt' : 'dorf')); }
    const ck = tw.church * 1000; if (ck > s0 && ck < s1) { const c = at(ck), d = dirAt(ck, 20), off = 34; const x = c.x - d.z * off, z = c.z + d.x * off; chunk.add(church(x, terrainH(x, z, ck, off, c.y) - 0.5, z, Math.atan2(d.x, d.z), tw.type === 'stadt' ? 1.5 : 1)); } });
  TOWNS.forEach(tw => { const a = tw.a * 1000 - 40, b = tw.b * 1000 + 40; if (tw.a > 0 && a > s0 && a < s1) chunk.add(townSign(tw, a, false)); if (b > s0 && b < s1 && b < LEN) chunk.add(townSign(tw, b, true)); });
  for (let si = Math.ceil(s0 / 280) * 280; si < s1; si += 280) { seed = si; if (townAt(si / 1000) || rnd() > 0.45) continue; const off = (rnd() < 0.5 ? -1 : 1) * (50 + rnd() * 380); place(si, off, 'dorf'); if (rnd() < 0.7) place(si + 25, off + 22 * Math.sign(off), 'dorf'); }
  if (houses.length) chunk.add(instanced(G.box, MAT_HOUSE, houses)); if (city.length) chunk.add(instanced(G.box, MAT_CITY, city));
  if (roofs.length) chunk.add(instanced(G.roof, lam(0xffffff), roofs)); if (balc.length) chunk.add(instanced(G.box, lam(0xffffff), balc));
  world.add(chunk);
}

// ---------- Spielzustand ----------
const S = loadSettings(), FTP = S.ftp || 250, MASS = (S.weight || 75) + 10;
const save = loadSave(); save.cur = 0;
const trainer = new Trainer();
const st = { s: clamp(save.km * 1000, 0, LEN), v: 0, watts: 0, cad: 0, mode: S.drive === 'manual' ? 'manual' : 'auto', manualW: Math.round(FTP * 0.65), scale: save.scale || 4, paused: true, ff: 1, finished: false, card: null, cardT: 0, autoPh: 0 };
const fresh = () => trainer.connected;
const rig = new Rig(S.veh != null ? S.veh : 2, { color: S.color ? new T.Color(S.color).getHex() : undefined, soft: 0.35 }); scene.add(rig.root);
const camPos = new T.Vector3(), camLook = new T.Vector3(); let camInit = false, yaw = 0, yawT = 0;

// ---------- Anzeige ----------
const CAT = { Etappe: '#ffd21f', Geschichte: '#ff9a1f', Landschaft: '#46d36b', Natur: '#2fd5ff', Kultur: '#c04dff', Tipp: '#ff2e9a' };
const STAGE_TOTAL = STAGES.filter(s => s.mode === 'ride').length;
function hud() {
  const km = st.s / 1000, wp = worldProgress(STAGES, save.done, save.cur, km);
  $('#wPct').textContent = fmtPct(wp.pct);
  $('#wBar').style.width = Math.max(0.4, wp.pct) + '%';
  $('#wKm').textContent = fmtKm(wp.km, 1) + ' von ' + fmtKm(wp.total) + ' · Etappe 1 von ' + STAGE_TOTAL;
  $('#sKm').textContent = fmtKm(km, 1) + ' / ' + fmtKm(LEN / 1000, 1);
  $('#sBar').style.width = (km / (LEN / 1000) * 100) + '%';
  const nx = nextInfo(POIS, km); $('#sNext').innerHTML = nx ? 'Nächste Tafel in <b>' + fmtKm(nx.km - km, 1) + '</b>: ' + nx.title : 'Gleich am Ziel: Salzburg';
  const r = st.watts / FTP, z = zoneOf(r);
  $('#mW').textContent = Math.round(st.watts); $('#mZone').textContent = 'Z' + z; $('#mZone').style.background = ZCOL[z];
  $('#mNeedle').style.left = clamp(r / 1.2 * 100, 0, 100) + '%';
  $('#mCad').textContent = Math.round(st.cad); $('#mV').textContent = (st.v * 3.6).toFixed(1); $('#mTravel').textContent = Math.round(st.v * 3.6 * st.scale);
  const g = gradeAt(st.s) * 100; $('#mGrade').textContent = (g >= 0 ? '+' : '') + g.toFixed(1) + ' %'; $('#mEle').textContent = Math.round(at(st.s).y) + ' m';
  $('#mTime').textContent = tfmt(save.rideSec); $('#mZ2').textContent = tfmt(save.z2Sec);
  $('#mSrc').textContent = fresh() ? 'Trainer: ' + trainer.name : st.mode === 'manual' ? 'Tasten (↑/↓)' : 'Auto-Fahrer (Z2)';
  drawProfile(); drawMini();
}
const tfmt = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
let EMIN = 1e9, EMAX = -1e9; RY.forEach(v => { EMIN = Math.min(EMIN, v); EMAX = Math.max(EMAX, v); });
function drawProfile() {
  const cv = $('#prof'), g = cv.getContext('2d'), W = cv.width, H = cv.height, lo = EMIN - 30, hi = EMAX + 20, X = i => i / (N - 1) * W, Y = e => H - 4 - (e - lo) / (hi - lo) * (H - 10), cur = st.s / LEN;
  g.clearRect(0, 0, W, H);
  g.beginPath(); g.moveTo(0, H); RY.forEach((e, i) => g.lineTo(X(i), Y(e))); g.lineTo(W, H); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill();
  g.save(); g.beginPath(); g.rect(0, 0, cur * W, H); g.clip(); g.beginPath(); g.moveTo(0, H); RY.forEach((e, i) => g.lineTo(X(i), Y(e))); g.lineTo(W, H); g.closePath(); g.fillStyle = 'rgba(255,210,31,0.55)'; g.fill(); g.restore();
  POIS.forEach(p => { const x = p.km * 1000 / LEN * W; g.fillStyle = save.seen.includes(p.id) ? 'rgba(255,255,255,0.35)' : CAT[p.cat]; g.fillRect(x - 1, 0, 2, 6); });
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cur * W, Y(at(st.s).y), 4, 0, 7); g.fill();
}
// Weltkarte (abstandstreu nach Länge, Breite 75° N bis 58° S)
const MLAT0 = 75, MLAT1 = -58;
function drawWorld(cv, big) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, X = lon => (lon + 180) / 360 * W, Y = lat => (MLAT0 - lat) / (MLAT0 - MLAT1) * H;
  g.fillStyle = '#0c2740'; g.fillRect(0, 0, W, H);
  const poly = (p, f) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = f; g.fill(); };
  LAND.forEach(p => poly(p, '#2f5544')); WATER.forEach(p => poly(p, '#0c2740'));
  const km = st.s / 1000, starts = []; let acc = 0; STAGES.forEach(s => { starts.push(acc); if (s.mode === 'ride') acc += s.km; });
  const wp = worldProgress(STAGES, save.done, save.cur, km);
  STAGES.forEach((s, i) => {
    const a = PLACES[s.from], b = PLACES[s.to]; let x1 = X(a[1]), x2 = X(b[1]); const y1 = Y(a[2]), y2 = Y(b[2]);
    const wrap = Math.abs(b[1] - a[1]) > 180; const reg = REGIONS.find(r => r.id === s.region);
    const seg = (xa, ya, xb, yb) => { g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke(); };
    g.setLineDash(s.mode === 'ride' ? [] : [4, 4]); g.lineWidth = big ? 2.2 : 1.3; g.strokeStyle = s.mode === 'ride' ? reg.col + '88' : 'rgba(255,255,255,0.35)';
    if (wrap) { const e = b[1] < a[1] ? W : 0; seg(x1, y1, e === W ? W : 0, (y1 + y2) / 2); seg(e === W ? 0 : W, (y1 + y2) / 2, x2, y2); } else seg(x1, y1, x2, y2);
    // geschafft: gelb darüber
    if (s.mode === 'ride') { const doneKm = save.done.includes(i) ? s.km : (i === save.cur ? Math.min(km, s.km) : 0); if (doneKm > 0) { const t = doneKm / s.km; g.setLineDash([]); g.lineWidth = big ? 4 : 2.6; g.strokeStyle = '#ffd21f'; seg(x1, y1, lerp(x1, x2, t), lerp(y1, y2, t)); } }
  });
  g.setLineDash([]);
  if (big) { g.font = '11px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.8)'; ['rosenheim', 'istanbul', 'samarkand', 'xian', 'singapur', 'sydney', 'queenstown', 'lima', 'vancouver', 'newyork', 'lissabon'].forEach(k => { const p = PLACES[k]; g.beginPath(); g.arc(X(p[1]), Y(p[2]), 2.5, 0, 7); g.fill(); g.fillText(p[0], X(p[1]) + 5, Y(p[2]) - 4); }); }
  // eigene Position
  const i = Math.min(N - 1, Math.round(st.s / STEP)), px = X(ROUTE.lon[i]), py = Y(ROUTE.lat[i]), pulse = 3 + (performance.now() / 300 % 1) * (big ? 9 : 6);
  g.strokeStyle = 'rgba(255,46,154,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, pulse, 0, 7); g.stroke(); g.fillStyle = '#ff2e9a'; g.beginPath(); g.arc(px, py, big ? 4.5 : 3, 0, 7); g.fill();
  return wp;
}
function drawMini() { drawWorld($('#mini'), false); }
// Etappenkarte: echte Route, Seen, Orte, Fortschritt
function drawStage(cv) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; RX.forEach((x, i) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, RZ[i]); d = Math.max(d, RZ[i]); });
  const pad = 5000; a -= pad; b += pad; c -= pad * 1.4; d += pad * 1.6; const k = Math.min(W / (b - a), H / (d - c)), X = x => (x - a) * k + (W - (b - a) * k) / 2, Y = z => (z - c) * k + (H - (d - c) * k) / 2;
  g.fillStyle = '#5d8a4a'; g.fillRect(0, 0, W, H);
  PEAKS.forEach(p => { const x = X(gx(p[1])), y = Y(gz(p[2])), r = (p[3] - 430) * 2.3 * k; g.fillStyle = p[3] > 1850 ? 'rgba(235,238,242,0.55)' : 'rgba(120,120,110,0.45)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  LK.forEach(L => { g.beginPath(); L.p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = '#3f7fa6'; g.fill(); });
  RV.forEach(R => { g.beginPath(); R.l.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.strokeStyle = '#3f7fa6'; g.lineWidth = Math.max(1.5, R.w * k); g.stroke(); });
  const line = (i0, i1, colr, w) => { g.beginPath(); for (let i = i0; i <= i1; i++) i === i0 ? g.moveTo(X(RX[i]), Y(RZ[i])) : g.lineTo(X(RX[i]), Y(RZ[i])); g.strokeStyle = colr; g.lineWidth = w; g.stroke(); };
  const ci = Math.min(N - 1, Math.round(st.s / STEP)); line(0, N - 1, 'rgba(255,255,255,0.75)', 3); if (ci > 0) line(0, ci, '#ffd21f', 5);
  g.font = '12px system-ui, sans-serif'; TOWNS.forEach(t => { const i = Math.min(N - 1, Math.round(t.church * 1000 / STEP)); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(RX[i]), Y(RZ[i]), t.type === 'stadt' ? 4 : 2.5, 0, 7); g.fill(); if (t.type !== 'dorf') { g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillText(t.name, X(RX[i]) + 6, Y(RZ[i]) + 14); } });
  g.fillStyle = 'rgba(20,30,40,0.75)'; ['Chiemsee', 'Kampenwand', 'Hochstaufen', 'Untersberg', 'Wendelstein'].forEach(n => { const p = PEAKS.find(q => q[0] === n), L = LAKES.find(q => q.name === n); const ll = p ? [p[1], p[2]] : [L.poly[4][0], L.poly[4][1]]; g.fillText(n, X(gx(ll[0])) - 20, Y(gz(ll[1]))); });
  g.fillStyle = '#ff2e9a'; g.beginPath(); g.arc(X(RX[ci]), Y(RZ[ci]), 6, 0, 7); g.fill();
}
function toast(t) { const el = $('#town'); el.innerHTML = `<div class="ot ${t.land}"><b>${t.name}</b><span>${t.county}</span><em>${popTxt(t)}</em></div>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 6000); }
function showCard(p) {
  st.card = p; st.cardT = 26; const el = $('#card');
  el.innerHTML = `<div class="cat" style="background:${CAT[p.cat]}">${p.cat}</div><div class="ckm">km ${(p.km).toFixed(1).replace('.', ',')}</div><h3>${p.title}</h3><p>${p.text}</p><div class="ctime"><i></i></div>`;
  el.classList.add('on');
  if (save.speak && window.speechSynthesis) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(p.title + '. ' + p.text); u.lang = 'de-DE'; speechSynthesis.speak(u); } catch (e) { /* egal */ } }
}
function renderMap() {
  const wp = drawWorld($('#bigWorld'), true); drawStage($('#bigStage'));
  $('#mapPct').textContent = fmtPct(wp.pct); $('#mapKm').textContent = fmtKm(wp.km, 1) + ' von ' + fmtKm(wp.total) + ' (die Route ist ' + (wp.total / EQUATOR_KM).toFixed(2).replace('.', ',') + '-mal so lang wie der Äquator, 40.075 km)';
  let acc = 0; const done = new Set(save.done);
  $('#stageList').innerHTML = REGIONS.map(r => { const list = STAGES.filter(s => s.region === r.id); const sum = list.reduce((a, s) => a + (s.mode === 'ride' ? s.km : 0), 0);
    return `<div class="reg"><div class="rh" style="border-color:${r.col}"><b>${r.name}</b><span>${fmtKm(sum)}</span></div>` + list.map(s => { const a = acc; if (s.mode === 'ride') acc += s.km; const icon = s.mode === 'ferry' ? '⛴' : s.mode === 'flight' ? '✈' : done.has(s.i) ? '✔' : s.i === save.cur ? '▶' : '·';
      return `<div class="st${s.i === save.cur ? ' cur' : ''}${done.has(s.i) ? ' done' : ''}"><span class="ic">${icon}</span><span class="nm">${PLACES[s.from][0]} → ${PLACES[s.to][0]}<small>${s.hi}</small></span><span class="kk">${s.mode === 'ride' ? fmtKm(s.km) + '<small>bei ' + fmtPct(a / rideKm(STAGES) * 100) + '</small>' : (s.mode === 'ferry' ? 'Fähre' : 'Flug')}</span></div>`; }).join('') + '</div>'; }).join('');
  $('#diary').innerHTML = save.seen.length ? POIS.filter(p => save.seen.includes(p.id)).map(p => `<li><b style="color:${CAT[p.cat]}">${p.title}</b> <span class="muted">km ${p.km.toFixed(1).replace('.', ',')}</span></li>`).join('') : '<li class="muted">Noch keine Tafel gesehen.</li>';
}

// ---------- Ablauf ----------
let last = performance.now(), hudT = 0, saveT = 0;
function step(dt) {
  if (st.paused || st.finished) return;
  const g = gradeAt(st.s);
  if (fresh()) { const r = trainer.read(); st.watts = r.watts; st.cad = r.cad; }
  else if (st.mode === 'manual') { st.watts += (st.manualW - st.watts) * Math.min(1, dt * 3); st.cad += ((st.watts > 20 ? 86 + st.watts / FTP * 6 : 0) - st.cad) * Math.min(1, dt * 2); }
  else { st.autoPh += dt; const tgt = FTP * (0.66 + g * 1.2 + Math.sin(st.autoPh * 0.21) * 0.025); st.watts += (clamp(tgt, FTP * 0.56, FTP * 0.75) - st.watts) * Math.min(1, dt * 1.5); st.cad += (88 + Math.sin(st.autoPh * 0.5) * 3 - st.cad) * Math.min(1, dt * 2); }
  st.v = speedStep(st.v, st.watts, g, dt, { mass: MASS });
  st.s = Math.min(LEN, st.s + st.v * dt * st.scale);
  save.rideSec += dt; if (zoneOf(st.watts / FTP) === 2) save.z2Sec += dt; save.km = st.s / 1000;
  const p = dueInfo(POIS, st.s / 1000, save.seen); if (p) { save.seen.push(p.id); showCard(p); }
  const tw = TOWNS.find(t => st.s / 1000 >= t.a && st.s / 1000 < t.b); if (tw && tw !== st.town) toast(tw); st.town = tw || null;
  if (st.s >= LEN) finish();
}
function finish() {
  st.finished = true; if (!save.done.includes(0)) save.done.push(0); writeSave(save);
  const wp = worldProgress(STAGES, save.done, save.cur, LEN / 1000);
  $('#finStats').innerHTML = `<div><b>${fmtKm(LEN / 1000, 1)}</b><span>Etappe</span></div><div><b>${tfmt(save.rideSec)}</b><span>Fahrzeit</span></div><div><b>${tfmt(save.z2Sec)}</b><span>davon in Zone 2</span></div><div><b>${save.seen.length}/${POIS.length}</b><span>Tafeln gelesen</span></div>`;
  $('#finPct').textContent = fmtPct(wp.pct); $('#fin').classList.add('on');
}
function loop(ts) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  for (let k = 0; k < st.ff; k++) step(dt);
  if (st.s > chunkS + 1300 || st.s < chunkS - 400) buildChunk(st.s);
  if (st.card) { st.cardT -= dt; const bar = $('#card .ctime i'); if (bar) bar.style.width = clamp(st.cardT / 26 * 100, 0, 100) + '%'; if (st.cardT <= 0) { st.card = null; $('#card').classList.remove('on'); } }
  // Fahrzeug und Kamera
  const c = at(st.s), d = dirAt(st.s, 6), dAhead = dirAt(st.s + 25, 6), g = gradeAt(st.s), vis = st.v * st.scale;
  rig.root.position.set(c.x - O.x, c.y + 0.28, c.z - O.z); rig.root.rotation.order = 'YXZ'; rig.root.rotation.y = Math.atan2(-d.x, -d.z); rig.root.rotation.x = Math.atan(g);
  const turn = d.x * dAhead.z - d.z * dAhead.x; rig.update({ v: vis, ax: 0, alat: -turn * vis * 0.6, steer: clamp(-turn * 4, -1, 1), boost: false, shield: false, sog: false }, dt, true);
  yaw += (yawT - yaw) * Math.min(1, dt * 3); const cy = Math.cos(yaw), sy = Math.sin(yaw), bx = d.x * cy - d.z * sy, bz = d.z * cy + d.x * sy;
  const tp = new T.Vector3(c.x - bx * 11 - O.x, c.y + 4.4 + Math.abs(sy) * 2, c.z - bz * 11 - O.z), ah = at(st.s + 30), tl = Math.abs(yaw) > 0.05 ? new T.Vector3(c.x + bx * 60 - O.x, c.y + 6, c.z + bz * 60 - O.z) : new T.Vector3(ah.x - O.x, ah.y + 1.2, ah.z - O.z);
  if (!camInit || ts - (loop.lt || 0) > 500) { camPos.copy(tp); camLook.copy(tl); camInit = true; }
  const k = 1 - Math.exp(-dt * 4); camPos.lerp(tp, k); camLook.lerp(tl, k); camPos.y = Math.max(camPos.y, c.y + 2.5);
  camera.position.copy(camPos); camera.lookAt(camLook); sky.position.copy(camera.position); loop.lt = ts;
  // Fernboden mitziehen (bleibt unter dem Geländestreifen)
  hudT -= dt; if (hudT <= 0) { hudT = 0.25; hud(); if ($('#map').classList.contains('on')) renderMap(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; writeSave(save); }
  renderer.render(scene, camera);
}
function fit() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', fit); fit();
addEventListener('pagehide', () => writeSave(save));

// ---------- Bedienung ----------
function setMode(m) { st.mode = m; document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('sel', b.dataset.mode === m)); }
function setScale(k) { st.scale = k; save.scale = k; document.querySelectorAll('[data-scale]').forEach(b => b.classList.toggle('sel', +b.dataset.scale === k)); $('#scaleInfo').textContent = '1 km auf dem Trainer = ' + k + ' km Reise. Steigungen bleiben echt.'; }
function start() { $('#intro').classList.remove('on'); st.paused = false; last = performance.now(); }
function toggleMap(on) { const m = $('#map'); on = on == null ? !m.classList.contains('on') : on; m.classList.toggle('on', on); if (on) renderMap(); }
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => setScale(+b.dataset.scale));
$('#goBtn').onclick = start;
// Reisen: nur die Weltreise ist gebaut; Deutschland und Afrika sind angekündigt (Kevin, 07.12.2026: „die Strecken entwickeln wir später“)
document.querySelectorAll('[data-trip]').forEach(b => b.onclick = () => {
  const soon = b.classList.contains('soon'); const n = $('#tripNote');
  n.style.display = soon ? 'block' : 'none'; n.textContent = soon ? b.querySelector('b').textContent.replace(/^\S+\s/, '') + ': Die Strecke wird noch entwickelt. Bis dahin geht es auf die Weltreise.' : '';
});
$('#resetBtn').onclick = () => { if (!confirm('Ganze Weltreise auf null setzen?')) return; Object.assign(save, freshSave()); st.s = 0; st.finished = false; writeSave(save); hud(); introText(); };
$('#trainerBtn').onclick = async () => { $('#trainerState').textContent = 'Verbinde …'; await trainer.connect('ftms'); };
trainer.on(msg => { $('#trainerState').textContent = msg; });
$('#lookBtn').onclick = () => { yawT = yawT === 0 ? 1.25 : yawT > 0 ? -1.25 : 0; };
$('#mini').onclick = () => toggleMap(true); $('#mapBtn').onclick = () => toggleMap(); $('#mapClose').onclick = () => toggleMap(false);
$('#pauseBtn').onclick = () => { st.paused = !st.paused; $('#pauseBtn').textContent = st.paused ? 'Weiter' : 'Pause'; };
$('#speakBtn').onclick = () => { save.speak = !save.speak; $('#speakBtn').classList.toggle('sel', !!save.speak); };
$('#againBtn').onclick = () => { st.s = 0; st.finished = false; save.km = 0; save.seen = []; $('#fin').classList.remove('on'); buildChunk(0); };
$('#finMap').onclick = () => { $('#fin').classList.remove('on'); toggleMap(true); };
addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'w') { setMode('manual'); st.manualW = Math.min(FTP * 2, st.manualW + 10); }
  else if (e.key === 'ArrowDown' || e.key === 's') { setMode('manual'); st.manualW = Math.max(0, st.manualW - 10); }
  else if (e.key === 'a') setMode('auto');
  else if (e.key === 'ArrowRight' || e.key === 'e') yawT = yawT > 0.1 ? 0 : 1.25;
  else if (e.key === 'ArrowLeft' || e.key === 'q') yawT = yawT < -0.1 ? 0 : -1.25;
  else if (e.key === 'm') toggleMap();
  else if (e.key === 'p') $('#pauseBtn').click();
  else if (['1', '2', '3', '4'].includes(e.key)) setScale([1, 2, 4, 8][+e.key - 1]);
  else if (e.key === 'Escape') toggleMap(false);
});
function introText() {
  const wp = worldProgress(STAGES, save.done, save.cur, st.s / 1000);
  $('#introState').innerHTML = save.done.includes(0) ? `Etappe 1 ist geschafft. Weltumrundung: <b>${fmtPct(wp.pct)}</b>. Die nächste Etappe (${STAGE.next}) ist noch nicht gebaut, du kannst Etappe 1 nochmal fahren.`
    : st.s > 50 ? `Weiter bei <b>km ${(st.s / 1000).toFixed(1).replace('.', ',')}</b> von ${fmtKm(LEN / 1000, 1)}. Weltumrundung: <b>${fmtPct(wp.pct)}</b>.` : `Neue Reise. Start in Rosenheim, Ziel nach ${fmtKm(rideKm(STAGES))} wieder in Rosenheim.`;
  drawWorld($('#introWorld'), true);
}
setMode(st.mode); setScale(st.scale); $('#speakBtn').classList.toggle('sel', !!save.speak);
$('#ftpInfo').textContent = 'FTP ' + FTP + ' W (aus der Konfiguration), Zone 2 = ' + Math.round(FTP * 0.56) + ' bis ' + Math.round(FTP * 0.75) + ' W';
buildChunk(st.s); introText(); hud(); trainer.autoConnect().catch(() => {});
requestAnimationFrame(loop);

// Testzugriff im Browser
window.__welt = { st, save, scene, world, get chunk() { return chunk; }, jump(km) { st.s = clamp(km * 1000, 0, LEN); POIS.forEach(p => { if (p.km < km && !save.seen.includes(p.id)) save.seen.push(p.id); }); buildChunk(st.s); }, look(y) { yawT = y; }, ff(n) { st.ff = n; }, start, toggleMap };
