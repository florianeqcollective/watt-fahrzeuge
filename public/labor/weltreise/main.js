// All around the World: Einzelspieler-Weltreise, Etappe 1 Rosenheim -> Salzburg (Entwurf von Claude, 07.12.2026).
// Echte Route und echtes Höhenprofil (OpenStreetMap/BRouter), Landschaft prozedural aus Zonen, Seen, Flüssen und echten Gipfeln.
import { STAGES as WORLD_STAGES, PLACES, LAND, WATER, REGIONS } from './world.js';
import { worldProgress, fmtPct, fmtKm, followSpeed, dueInfo, nextInfo, loadSave, writeSave, freshSave, rideKm, EQUATOR_KM, useSaveKey } from './progress.js';
import { setupKino } from './kino.js';
import { loadSettings, zoneOf, ZCOL } from '../party/config.js';
import { Trainer } from '../party/trainer.js';
import { ChillMusic } from './music-chill.js';

const T = THREE, $ = s => document.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- Reise und Etappe aus der Adresse: ?reise=de&etappe=3 (Deutschlandreise), sonst Weltreise Etappe 1 ----------
const QS = new URLSearchParams(location.search), TRIP = QS.get('reise') === 'de' ? 'de' : 'welt';
useSaveKey((TRIP === 'de' ? 'wf_deutschland_v1' : 'wf_weltreise_v1') + (QS.get('autostart') ? '_labortest' : '')); // Testfahrten mit autostart verändern den echten Stand nicht
const save = loadSave();
let DEIDX = null, STG;
if (TRIP === 'de') { DEIDX = await import('./de/index.js'); const n = clamp(parseInt(QS.get('etappe') || String((save.cur || 0) + 1), 10) || 1, 1, DEIDX.DE_STAGES.length); STG = await import(`./de/etappe-${String(n).padStart(2, '0')}.js`); }
else { const a = await import('./etappe-01.js'), b = await import('./route-rosenheim-salzburg.js'); STG = { ...a, ROUTE: b.ROUTE, ALPEN: true, STAGE: { ...a.STAGE, nr: 1 } }; }
const { ROUTE, STAGE, ZONES, TOWNS, LAKES, RIVERS, PEAKS, POIS } = STG, ISLANDS = STG.ISLANDS || [], FORTRESS = STG.FORTRESS || null;
const STAGES = TRIP === 'de' ? DEIDX.DE_STAGES : WORLD_STAGES, CUR = (STAGE.nr || 1) - 1, TRIP_NAME = TRIP === 'de' ? 'Deutschlandreise' : 'Weltumrundung';
if (save.cur !== CUR) { save.cur = CUR; save.km = 0; save.seen = []; } // andere Etappe gewählt: dort von vorn

// ---------- Projektion: Grad -> Meter (lokal, ausreichend genau für 100 km) ----------
const RAD = Math.PI / 180, LAT0 = (Math.min(...ROUTE.lat) + Math.max(...ROUTE.lat)) / 2, LON0 = (Math.min(...ROUTE.lon) + Math.max(...ROUTE.lon)) / 2, KX = 111320 * Math.cos(LAT0 * RAD), KZ = 110540;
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
// Flüsse in Stücke von etwa 1,5 km teilen, jedes Stück mit eigener Wasserhöhe (nächster Routenpunkt minus 7 m)
const RV = []; RIVERS.forEach(r => r.lines.forEach(line => { const l0 = poly2(line); for (let i = 0; i < l0.length - 1; i += 38) { const l = l0.slice(i, i + 39); if (l.length < 2) continue; const ns = l.map(q => nearestS(q[0], q[1])).sort((a, b) => a.d - b.d)[0]; RV.push({ name: r.name, w: r.w, l, box: bbox(l, r.w + 300), level: at(ns.s).y - 7 }); } }));
// Brücken: wo die Route eine Flusslinie schneidet; Bereich ± halbe Breite plus Rampe
function segX(ax, az, bx, bz, cx, cz, dx, dz) { const r1 = bx - ax, r2 = bz - az, s1 = dx - cx, s2 = dz - cz, den = r1 * s2 - r2 * s1; if (Math.abs(den) < 1e-9) return null; const t = ((cx - ax) * s2 - (cz - az) * s1) / den, u = ((cx - ax) * r2 - (cz - az) * r1) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, sin: Math.abs(den) / (Math.hypot(r1, r2) * Math.hypot(s1, s2)) } : null; }
const BRIDGES = [];
RV.forEach(R => { for (let i = 0; i < N - 1; i++) for (let k = 1; k < R.l.length; k++) { const h = segX(RX[i], RZ[i], RX[i + 1], RZ[i + 1], R.l[k - 1][0], R.l[k - 1][1], R.l[k][0], R.l[k][1]); if (!h) continue;
  const sc = (i + h.t) * STEP, half = (R.w / 2 + 12) / Math.max(0.35, h.sin); if (!BRIDGES.some(b => Math.abs(b.s - sc) < 30)) BRIDGES.push({ s: sc, a: sc - half, b: sc + half, R }); } });
const bridgeAt = s => BRIDGES.find(b => s >= b.a && s <= b.b) || null;
const nearBridgeS = (s, m) => BRIDGES.some(b => s > b.a - m && s < b.b + m);
// Kreisverkehre vor größeren Orten (frei gesetzt): Fahrspur weicht rechts um die Mittelinsel aus (Kreisverkehr gegen den Uhrzeigersinn)
const RBS = [{ s: 3600, R: 15 }, ...TOWNS.filter(t => t.type !== 'dorf' && t.a > 1 && t.land !== 'at').map(t => ({ s: t.a * 1000 - 130, R: 16 }))].filter(r => !nearBridgeS(r.s, 120));
RBS.forEach(r => { const c = at(r.s), d = dirAt(r.s, 15); r.c = c; r.d = d; });
const rbAt = s => RBS.find(r => Math.abs(s - r.s) < r.R + 16) || null;
function latOff(s) { const r = rbAt(s); if (!r) return 0; const L = r.R + 16, ds = s - r.s; return r.R * Math.pow(Math.cos(Math.PI * ds / (2 * L)), 1.6); }
const LANE = 1.7; // rechte Fahrspur
function vehPos(s, side) { side = side || 1; const c = at(s), lo = side * (LANE + latOff(s)), d = dirAt(s, 3); return { x: c.x - d.z * lo, y: c.y, z: c.z + d.x * lo }; }
function vehDir(s) { const a = vehPos(s - 2), b = vehPos(s + 2), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l }; }
// Einmündungen und Kreuzungen: im Ortskern beidseitig, in Dörfern einseitig, draußen ab und zu ein Feldweg
const JUNCS = []; (function () { let sd = 77; const rr = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
  const add = (s, side, town) => { if (nearBridgeS(s, 80) || rbAt(s) || RBS.some(r => Math.abs(r.s - s) < 90) || JUNCS.some(j => Math.abs(j.s - s) < 120)) return; const c = at(s), d = dirAt(s, 15);
    for (const sg of side) { const a = (rr() - 0.5) * 0.5, ex = (-d.z * Math.cos(a) + d.x * Math.sin(a)) * sg, ez = (d.x * Math.cos(a) + d.z * Math.sin(a)) * sg, len = town ? 160 + rr() * 140 : 140 + rr() * 260;
      JUNCS.push({ s, sg, c, d, ex, ez, len, w: town ? 5.6 : 3.6, town, p0: [c.x + ex * 3.4, c.z + ez * 3.4], p1: [c.x + ex * len, c.z + ez * len] }); } };
  TOWNS.forEach(t => { const m = t.church * 1000 + 70; if (t.type === 'dorf') add(m, [rr() < 0.5 ? -1 : 1], true); else { add(m, [-1, 1], true); if (t.b - t.a > 2.5) add((t.a + (t.b - t.a) * 0.3) * 1000, [-1, 1], true); } });
  for (let s = 1500; s < LEN - 800; s += 1400 + rr() * 900) { if (townAt(s / 1000)) continue; if (rr() < 0.6) add(s, [rr() < 0.5 ? -1 : 1], false); } })();
// Routenpunkte alle 10 m (für die Faltenprüfung des Geländes und den Abstand von Objekten zur Straße)
const SAMP = []; for (let q = 0; q <= LEN + 10; q += 10) { const c = at(q); SAMP.push([c.x, c.z]); }
// Raster über die ganze Route (Punkte alle 5 m, Zellen 40 m): Abstand eines Punktes zur nächsten Straßenstelle, egal wo auf der Route
const RG = new Map(), RGC = 40; (function () { for (let q = 0, i = 0; q <= LEN; q += 5, i++) { const c = at(q), k = Math.floor(c.x / RGC) * 100003 + Math.floor(c.z / RGC); let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([c.x, c.z]); } })();
function roadNear(x, z, R) { const n = Math.ceil(R / RGC), cx = Math.floor(x / RGC), cz = Math.floor(z / RGC), R2 = R * R; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const L = RG.get((cx + i) * 100003 + (cz + j)); if (L) for (const p of L) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < R2) return true; } return false; }
function roadDist(x, z, si, w) { let md = 1e18; for (let q = Math.max(0, si - w); q <= Math.min(LEN, si + w); q += 10) { const p = SAMP[Math.round(q / 10)]; const dd = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (dd < md) md = dd; } return Math.sqrt(md); }
const nearSide = (x, z, m) => JUNCS.some(j => segDist(x, z, j.p0[0], j.p0[1], j.p1[0], j.p1[1]) < j.w / 2 + m);
const nearRb = (x, z, m) => RBS.some(r => Math.hypot(x - r.c.x, z - r.c.z) < r.R + 5 + m);
const IS = ISLANDS.map(i => ({ ...i, p: poly2(i.poly) }));

// Geländehöhe an (x, z); s/off/ry beschreiben den zugehörigen Straßenpunkt
function terrainH(x, z, s, off, ry) {
  const zn = zoneAt(s / 1000);
  let n = (fbm(x / 420, z / 420) - 0.45) * 2 * zn.amp + (fbm(x / 1600 + 7, z / 1600 + 3) - 0.45) * zn.amp * 1.4;
  let h = ry - 0.2 + n * sstep((Math.abs(off) - 7) / 70);
  for (const r of RBS) { const dd = Math.hypot(x - r.c.x, z - r.c.z); if (dd < r.R + 40) h = Math.min(h, lerp(Math.min(r.c.y, ry) - 0.25, h, sstep((dd - r.R - 6) / 34))); }
  for (const L of LK) { if (!inBox(L.box, x, z)) continue; const d = polyDist(L.p, x, z); if (d < 0) h = L.level - 3 - Math.min(-d * 0.02, 20); else if (d < 800) h = lerp(L.level + 0.5, h, sstep(d / 800)); }
  for (const R of RV) { if (!inBox(R.box, x, z)) continue; const d = lineDist(R.l, x, z), hw = R.w / 2; if (d < hw) h = R.level - 2.5; else if (d < hw + 45) h = Math.min(h, lerp(R.level - 2.5, h, sstep((d - hw) / 45))); }
  if (Math.abs(off) < 11 && !bridgeAt(s)) { const e = Math.max(0, Math.abs(off) - 6) * 0.6; h = clamp(h, ry - 0.2 - e, ry - 0.2 + e); } // Straße hat Vorrang vor Ufer und Hügel
  return h;
}
const inWater = (x, z) => LK.some(L => inBox(L.box, x, z) && inPoly(L.p, x, z)) || RV.some(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 6);
const riverAt = (x, z) => RV.find(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 10) || null;
const onBridge = s => !!bridgeAt(s);

// ---------- Three.js Grundgerüst ----------
const canvas = $('#gl');
// Grafikstufe: 'hoch' (physikalische Materialien, Atmosphären-Himmel, Spiegelwasser, Nachbearbeitung) oder 'schnell'
const GFX = (() => { try { return localStorage.getItem('wf_gfx') || JSON.parse(localStorage.getItem('wf_weltreise_v1') || '{}').gfx || 'hoch'; } catch (e) { return 'hoch'; } })();
const HIGH = GFX === 'hoch' && !!T.EffectComposer && !!T.Sky;
const renderer = new T.WebGLRenderer({ canvas, antialias: !HIGH });
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const lin = c => new T.Color(c).convertSRGBToLinear();
function ctex(c) { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
const HAZE = 0xb3c9dc; scene.background = lin(0x8fc0ea); scene.fog = new T.Fog(lin(HAZE), 900, 42000);
const camera = new T.PerspectiveCamera(62, 1, 0.3, 70000);
const hemi = new T.HemisphereLight(0xe4f0ff, 0x56653a, HIGH ? 0.22 : 0.6); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff0d6, HIGH ? 2.7 : 1.6), SUN_DIR = new T.Vector3(-0.45, 0.75, 0.5).normalize(); scene.add(sun); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 700 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
// Wolken und Sonne: wandern mit der Kamera (sehr weit weg), drehen sich langsam
const cloudG = new T.Group(); scene.add(cloudG);
(function clouds() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const x = 50 + Math.random() * 156, y = 90 + Math.random() * 70, r = 28 + Math.random() * 46, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const tex = ctex(c);
  for (let i = 0; i < 34; i++) { const m = new T.SpriteMaterial({ map: tex, fog: false, transparent: true, depthWrite: false, opacity: 0.75 + Math.random() * 0.2, color: 0xffffff }); const sp = new T.Sprite(m);
    const a = Math.random() * Math.PI * 2, d = 6000 + Math.random() * 16000, sc = 2500 + Math.random() * 4000; sp.position.set(Math.cos(a) * d, 1800 + Math.random() * 1800 + d * 0.05, Math.sin(a) * d); sp.scale.set(sc * 1.8, sc * 0.8, 1); sp.renderOrder = -1; cloudG.add(sp); }
  const sc2 = document.createElement('canvas'); sc2.width = sc2.height = 128; const sg = sc2.getContext('2d'), gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,252,235,1)'); gr.addColorStop(0.12, 'rgba(255,248,220,1)'); gr.addColorStop(0.3, 'rgba(255,240,200,0.35)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  const sunS = new T.Sprite(new T.SpriteMaterial({ map: ctex(sc2), fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sunS.position.copy(SUN_DIR).multiplyScalar(30000); sunS.scale.set(9000, 9000, 1); cloudG.add(sunS);
})();
// Himmel: Verlauf, wandert mit der Kamera
const sky = new T.Mesh(new T.SphereGeometry(60000, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, defines: { GAMMA: HIGH ? '2.2' : '1.0', BOOST: HIGH ? '2.1' : '1.0' },
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  uniforms: { ov: { value: 0 }, dusk: { value: 0 } }, fragmentShader: 'uniform float ov, dusk; varying vec3 p; void main(){ float h = normalize(p).y; vec3 top = vec3(0.22,0.47,0.83), mid = vec3(0.5,0.7,0.9), hor = vec3(0.84,0.88,0.9); vec3 c = mix(hor, mid, smoothstep(0.0, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.6, h)); c = mix(c, vec3(0.6,0.63,0.67) - h * 0.08, ov); c = mix(c, mix(vec3(0.95,0.55,0.35), vec3(0.08,0.1,0.22), smoothstep(0.0, 0.5, h)), dusk); gl_FragColor = vec4(pow(c, vec3(GAMMA)) * BOOST, 1.0); }' }));
scene.add(sky);
let skyA = null;
if (HIGH) {
  scene.background = null;
  const setSky = k => { const u = k.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.9; u.mieCoefficient.value = 0.003; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(SUN_DIR).multiplyScalar(1000); };
  const envScene = new T.Scene(), skyE = new T.Sky(); skyE.scale.setScalar(50); setSky(skyE); envScene.add(skyE);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene).texture; pm.dispose();
}
const world = new T.Group(); scene.add(world); // alles in Weltkoordinaten; world.position = -Ursprung (gegen Ungenauigkeit bei großen Zahlen)
let O = { x: 0, z: 0 };

// Materialien und Grundformen
const lam = (c, o) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 }, o || {})); m.color.convertSRGBToLinear(); return m; };
function noiseTex(base, spread, blades, w) {
  const c = document.createElement('canvas'); c.width = c.height = w || 256; const g = c.getContext('2d'), N2 = c.width, im = g.createImageData(N2, N2);
  for (let i = 0; i < N2 * N2; i++) { const v = base + (Math.random() - 0.5) * spread; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < blades; i++) { const x = Math.random() * N2, y = Math.random() * N2, l = 3 + Math.random() * 6, v = base + (Math.random() - 0.3) * spread * 1.6; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 3, y - l); g.stroke(); }
  const t = ctex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
function grassColorTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), im = g.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) { const v = Math.random(); im.data[i * 4] = 78 + v * 40; im.data[i * 4 + 1] = 118 + v * 48; im.data[i * 4 + 2] = 46 + v * 22; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
  const G2 = ['#3d6626', '#4c7a2f', '#5c8c37', '#6d9c40', '#86b04e', '#9cbf5a', '#a9b866'];
  for (let i = 0; i < 9000; i++) { const x = Math.random() * 512, y = Math.random() * 512, l = 4 + Math.random() * 9; g.strokeStyle = G2[Math.floor(Math.random() * G2.length)]; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 5, y - l); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = ['#ffffff', '#fff27a', '#f7f0d0', '#c9a7ff', '#ffd23f'][Math.floor(Math.random() * 5)]; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 1.6, 0, 7); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
// Grasbüschel (Halme mit Transparenz) und Blattbüschel für Bäume
function tuftTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); const G2 = ['#4a7a2c', '#5c8c37', '#6f9e42', '#86b04e', '#a3bf5c', '#b8b86a'];
  for (let i = 0; i < 70; i++) { const x = 6 + Math.random() * 116, h = 22 + Math.random() * 40, b = (Math.random() - 0.5) * 22; g.strokeStyle = G2[Math.floor(Math.random() * G2.length)]; g.lineWidth = 1.2 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + b * 0.3, 64 - h * 0.6, x + b, 64 - h); g.stroke(); }
  const t = ctex(c); return t; }
function leafTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const G2 = ['#2f5a22', '#3e6b2a', '#4f7d33', '#5f8f3b', '#6f9e45', '#84ae50'];
  for (let i = 0; i < 520; i++) { const a = Math.random() * 6.283, rr = Math.pow(Math.random(), 0.6) * 112, x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr; const shade = Math.min(G2.length - 1, Math.floor((1 - y / 256) * 3 + Math.random() * 3.5));
    g.save(); g.translate(x, y); g.rotate(Math.random() * 6.3); g.fillStyle = G2[shade]; g.beginPath(); g.ellipse(0, 0, 5 + Math.random() * 5, 2.4 + Math.random() * 2.4, 0, 0, 7); g.fill(); g.restore(); }
  return ctex(c); }
function needleTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 100); for (let x = 128; x >= 0; x -= 8) g.lineTo(x - 4, 100 + (x % 16 ? 26 : 8) + Math.random() * 4); g.closePath(); g.clip();
  g.fillStyle = '#23421f'; g.fillRect(0, 0, 128, 128); const G2 = ['#1d3a1a', '#2a4f26', '#355e2f', '#3f6b36', '#4b7a3e'];
  for (let i = 0; i < 1200; i++) { const x = Math.random() * 128, y = Math.random() * 128, l = 4 + Math.random() * 7; g.strokeStyle = G2[Math.floor(Math.random() * G2.length)]; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 6, y + l); g.stroke(); }
  const t = ctex(c); t.wrapS = T.RepeatWrapping; return t; }
const TEX = { grass: grassColorTex(), asphalt: noiseTex(150, 70, 0), gravel: noiseTex(170, 110, 0, 128), tuft: tuftTex(), leaf: leafTex(), needle: needleTex() };
[TEX.tuft, TEX.leaf, TEX.needle].forEach(t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; });
const MAT = { terrain: lam(0xffffff, { vertexColors: true, map: TEX.grass }), road: lam(0x6a6d73, { map: TEX.asphalt }), shoulder: lam(0x9b927c, { map: TEX.gravel }), post: lam(0xf4f4f0), postBand: lam(0x161616), refl: new T.MeshBasicMaterial({ color: 0xff9a1f }), line: lam(0xf2f2ea), water: new T.MeshStandardMaterial({ color: lin(0x2a5f80), roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.95 }),
  far: lam(0x5f8a45), mount: lam(0xffffff, { vertexColors: true }), tree: lam(0xffffff), treeV: lam(0xffffff, { vertexColors: true }), leaves: lam(0xffffff, { map: TEX.leaf, alphaTest: 0.45, side: T.DoubleSide }), needles: lam(0xffffff, { map: TEX.needle, alphaTest: 0.45, side: T.DoubleSide }), tuft: lam(0xffffff, { map: TEX.tuft, alphaTest: 0.4, side: T.DoubleSide }), white: lam(0xf4f1e8), roofRed: lam(0x9b4a33), onion: lam(0x4f8a6a), rail: lam(0xb9bcc2), bridge: lam(0x9a9a92), stone: lam(0xe9e4d6), island: lam(0x5d8a43) };
function facadeTex(rows, shutters) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  const cols = 3; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = 14 + k * 38, y = 12 + r * (110 / rows); g.fillStyle = '#3a4250'; g.fillRect(x, y, 22, 110 / rows * 0.55); if (shutters) { g.fillStyle = '#4d7a45'; g.fillRect(x - 6, y, 5, 110 / rows * 0.55); g.fillRect(x + 23, y, 5, 110 / rows * 0.55); } }
  const t = ctex(c); t.anisotropy = 4; return t;
}
const MAT_HOUSE = new T.MeshLambertMaterial({ map: facadeTex(2, true) }), MAT_CITY = new T.MeshLambertMaterial({ map: facadeTex(4, false) });
const G = {
  box: new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cylX: new T.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2),
  roof: (() => { const r = 1 / Math.sqrt(3); const g = new T.CylinderGeometry(r, r, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, r / 2, 0).scale(1, 1 / (1.5 * r), 1).toNonIndexed(); g.computeVertexNormals(); return g; })(),
  cone: (() => { const g = new T.ConeGeometry(1, 1, 7).translate(0, 0.5, 0).toNonIndexed(); g.computeVertexNormals(); return g; })(),
  ico: new T.IcosahedronGeometry(1, 1)
};
// Bäume aus mehreren Teilen zu einer Geometrie zusammengesetzt (flach schattiert, Farbe je Teil)
function mergeParts(parts) { const P = [], Cc = []; parts.forEach(([g, c]) => { const n = g.index ? g.toNonIndexed() : g, a = n.attributes.position.array, cc = lin(c); for (let i = 0; i < a.length; i += 3) { P.push(a[i], a[i + 1], a[i + 2]); Cc.push(cc.r, cc.g, cc.b); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); return g; }
function lumpy(g, amp, sd) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const k = Math.round(a[i] * 97) * 7 + Math.round(a[i + 1] * 89) * 13 + Math.round(a[i + 2] * 83) * 31 + sd; const f = 1 + (hash(k, sd) - 0.5) * amp; a[i] *= f; a[i + 1] *= f; a[i + 2] *= f; } return g; }
function mergeUV(list) { const P = [], U = [], Nn = []; list.forEach(({ g, nrm }) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); const pa = n.attributes.position.array, ua = n.attributes.uv ? n.attributes.uv.array : null, na = n.attributes.normal.array;
    for (let i = 0; i < pa.length / 3; i++) { P.push(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]); U.push(ua ? ua[i * 2] : 0, ua ? ua[i * 2 + 1] : 0); if (nrm) { const v = nrm(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]); Nn.push(v[0], v[1], v[2]); } else Nn.push(na[i * 3], na[i * 3 + 1], na[i * 3 + 2]); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); return g; }
// Krone aus Blattkarten; Normalen zeigen vom Kronenmittelpunkt weg (wirkt rund beleuchtet)
function crown(cx, cy, cz, rx, ry, rz, n, size, sd) { let q = sd; const rr = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; const L = [];
  for (let i = 0; i < n; i++) { const a = rr() * 6.283, e = Math.acos(rr() * 2 - 1), k = 0.55 + 0.45 * Math.cbrt(rr()); const px = cx + Math.sin(e) * Math.cos(a) * rx * k, py = cy + Math.cos(e) * ry * k, pz = cz + Math.sin(e) * Math.sin(a) * rz * k;
    const pg = new T.PlaneGeometry(size * (0.8 + rr() * 0.5), size * (0.8 + rr() * 0.5)); pg.rotateX(rr() * 6.3); pg.rotateY(rr() * 6.3); pg.rotateZ(rr() * 6.3); pg.translate(px, py, pz);
    L.push({ g: pg, nrm: (x, y, z) => { const dx = x - cx, dy = (y - cy) * 0.8 + 0.25 * ry, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1; return [dx / l, dy / l, dz / l]; } }); }
  return L; }
const woodC = 0x4e3a28;
const TREE = {
  leafWood: mergeParts([[new T.CylinderGeometry(0.03, 0.055, 0.6, 7).translate(0, 0.3, 0), woodC], ...[0, 1, 2].map(k => [new T.CylinderGeometry(0.01, 0.02, 0.3, 5).translate(0, 0.15, 0).rotateZ(0.75).rotateY(k * 2.1 + 0.4).translate(0, 0.42, 0), woodC])]),
  leafCards: mergeUV(crown(0, 0.68, 0, 0.36, 0.28, 0.36, 46, 0.34, 11)),
  bush: mergeUV(crown(0, 0, 0, 1, 0.8, 1, 26, 0.95, 5)),
  tuft: mergeUV([0, 1, 2].map(k => ({ g: new T.PlaneGeometry(1, 0.5).translate(0, 0.25, 0).rotateY(k * Math.PI / 3), nrm: () => [0, 1, 0] }))),
  spruceWood: mergeParts([[new T.CylinderGeometry(0.025, 0.045, 0.3, 6).translate(0, 0.15, 0), woodC]]),
  spruceNeedle: mergeUV([...Array.from({ length: 7 }, (_, i) => { const r = 0.4 * (1 - i / 7.6), h = 0.25, yb = 0.12 + i * 0.115; const cg = new T.ConeGeometry(r, h, 14, 1, true); cg.translate(0, yb + h / 2, 0); return { g: cg, nrm: (x, y, z) => { const l = Math.hypot(x, z) || 1; return [x / l * 0.8, 0.6, z / l * 0.8]; } }; }),
    { g: new T.ConeGeometry(0.07, 0.18, 8, 1, true).translate(0, 0.95, 0) }])
};
// Spielfläche von gestern bleibt als Fallback für Inseln & Kreisel
TREE.spruce = TREE.spruceNeedle; TREE.leaf = TREE.leafCards;
const TINT = [0xffffff, 0xe8f2e2, 0xd6e6cc, 0xf2f6e6, 0xc9dcc0];
// ---------- Haustypen: echte Proportionen, Fenster mit Läden, Balkone mit Blumen, Dachüberstand, Schornstein ----------
// Front zur Straße = ±x (Breite W), entlang der Straße = z (Länge D). Wandfarbe kommt als Instanzfarbe dazu (Vertexfarbe Wand = weiß).
const bxg = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
function gable(w, h, d, y0) { const A = [-w / 2, y0, -d / 2], B = [w / 2, y0, -d / 2], Cc = [w / 2, y0, d / 2], D = [-w / 2, y0, d / 2], R1 = [0, y0 + h, -d / 2], R2 = [0, y0 + h, d / 2];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([A, R2, R1, A, D, R2, B, R1, R2, B, R2, Cc, A, R1, B, D, Cc, R2, A, B, Cc, A, Cc, D].flat(), 3)); return g; }
function houseGeo(o) {
  const W = o.W, D = o.D, H = o.H, P = [], wall = 0xffffff, win = 0x2a3442, frame = 0xf4f2ec, sh = o.shutter, add = (g, c) => P.push([g, c]);
  add(bxg(W, H, D, 0, 0, 0), wall); add(bxg(W + 0.12, 4.05, D + 0.12, 0, -3.5, 0), 0x9b968b);
  const rows = o.rows, wx = (z, y, sd, ww, wh) => { add(bxg(0.1, wh, ww, sd * (W / 2 + 0.03), y, z), win); add(bxg(0.06, 0.12, ww + 0.25, sd * (W / 2 + 0.05), y - 0.08, z), frame); if (sh) { add(bxg(0.07, wh, 0.34, sd * (W / 2 + 0.05), y, z - ww / 2 - 0.2), sh); add(bxg(0.07, wh, 0.34, sd * (W / 2 + 0.05), y, z + ww / 2 + 0.2), sh); } };
  const wz = (x, y, sd, ww, wh) => { add(bxg(ww, wh, 0.1, x, y, sd * (D / 2 + 0.03)), win); if (sh) { add(bxg(0.34, wh, 0.07, x - ww / 2 - 0.2, y, sd * (D / 2 + 0.05)), sh); add(bxg(0.34, wh, 0.07, x + ww / 2 + 0.2, y, sd * (D / 2 + 0.05)), sh); } };
  for (const sd of [-1, 1]) { rows.forEach((y, ri) => { for (let i = 0; i < o.cols; i++) { const z = -D / 2 + D * (i + 0.5) / o.cols; if (ri === 0 && i === Math.floor(o.cols / 2) && o.door) continue; wx(z, y, sd, o.ww, o.wh); } });
    if (o.door) add(bxg(0.12, 2.2, 1.2, sd * (W / 2 + 0.04), 0.3, -D / 2 + D * (Math.floor(o.cols / 2) + 0.5) / o.cols), 0x6b4a2e);
    rows.forEach(y => { for (const x of o.gx || []) wz(x, y, sd, o.ww, o.wh); }); }
  if (o.balcony) for (const sd of [-1, 1]) { const y = o.balcony; add(bxg(1.3, 0.16, D * 0.82, sd * (W / 2 + 0.65), y, 0), 0x7a5233); add(bxg(0.1, 1.0, D * 0.82, sd * (W / 2 + 1.25), y + 0.16, 0), 0x6e4a2c);
    for (let i = 0; i < 10; i++) add(bxg(0.14, 1.0, 0.1, sd * (W / 2 + 1.25), y + 0.16, -D * 0.4 + i * D * 0.8 / 9), 0x5a3b22); add(bxg(0.36, 0.34, D * 0.8, sd * (W / 2 + 1.42), y + 1.0, 0), o.flowers || 0xd8263c); add(bxg(0.3, 0.25, D * 0.78, sd * (W / 2 + 1.44), y + 1.3, 0), 0x3f7a2e); }
  if (o.wood) for (const sd of [-1, 1]) add(gable(W * 0.98, o.roofH * 0.95, 0.12, H).translate(0, 0, sd * (D / 2 + 0.02)), 0x7a5233);
  if (o.parapet) { add(bxg(0.6, o.parapet, D + 0.1, W / 2 - 0.3, H, 0), wall); add(bxg(0.6, o.parapet, D + 0.1, -W / 2 + 0.3, H, 0), wall); add(bxg(W + 0.3, 0.3, D + 0.3, 0, H - 0.3, 0), 0xe6e1d6); add(gable(W - 1, o.parapet * 0.9, D, H), 0x6b6f75); }
  else add(gable(W + o.over * 2, o.roofH, D + o.over * 2, H), o.roof);
  if (o.chimney) add(bxg(0.7, o.roofH + 0.8, 0.7, W * 0.18, H, D * 0.2), 0x8a857e);
  if (o.garage) { add(bxg(4.3, 3.5, 6.6, 0, -3.5, D / 2 + 3.6), 0x9b968b); add(bxg(4.2, 3, 6.5, 0, 0, D / 2 + 3.6), wall); add(bxg(4.4, 0.25, 6.7, 0, 3, D / 2 + 3.6), 0x55595f); for (const sd of [-1, 1]) add(bxg(0.1, 2.3, 3, sd * 2.13, 0.2, D / 2 + 3.6), 0x8d939a); }
  if (o.shopGround) for (const sd of [-1, 1]) add(bxg(0.08, 0.35, D * 0.9, sd * (W / 2 + 0.06), 3.0, 0), 0xe6e1d6);
  return mergeParts(P);
}
const TPL = {
  bauer: { hw: 5, d: 13, geo: houseGeo({ W: 10, D: 13, H: 6.4, rows: [1.3, 4.3], cols: 4, ww: 0.9, wh: 1.15, gx: [-2.3, 2.3], shutter: 0x3d6b3a, door: true, balcony: 3.35, wood: true, roof: 0x6b3a2a, roofH: 2.9, over: 1.3, chimney: true }) },
  bauer2: { hw: 5.5, d: 14, geo: houseGeo({ W: 11, D: 14, H: 6.6, rows: [1.3, 4.4], cols: 5, ww: 0.9, wh: 1.15, gx: [-2.6, 2.6], shutter: 0x7a3a2a, door: true, balcony: 3.4, flowers: 0xe5568a, wood: true, roof: 0x8c3f2c, roofH: 3.1, over: 1.4, chimney: true }) },
  efh: { hw: 4.5, d: 10, geo: houseGeo({ W: 9, D: 10, H: 5.8, rows: [1.1, 3.8], cols: 3, ww: 1.4, wh: 1.3, gx: [-2, 2], door: true, roof: 0x3d4147, roofH: 3.4, over: 0.6, chimney: true, garage: true }) },
  buerger: { hw: 5.5, d: 10, geo: houseGeo({ W: 11, D: 10, H: 12.6, rows: [4.2, 7.0, 9.8], cols: 3, ww: 1.1, wh: 1.5, gx: [-3, 0, 3], door: false, parapet: 1.6, roofH: 1.6, over: 0, shopGround: true }) },
  buerger2: { hw: 5.5, d: 11, geo: houseGeo({ W: 11, D: 11, H: 10, rows: [4.0, 6.8], cols: 4, ww: 1.0, wh: 1.4, gx: [-3, 0, 3], shutter: 0x4e6b3a, door: false, roof: 0x8c3f2c, roofH: 4, over: 0.5, chimney: true, shopGround: true }) },
  block: { hw: 6, d: 24, geo: houseGeo({ W: 12, D: 24, H: 12, rows: [1.2, 4.0, 6.8, 9.6], cols: 7, ww: 1.4, wh: 1.4, gx: [-3.5, 0, 3.5], door: true, parapet: 0.9, roofH: 0.9, over: 0 }) }
};
const PASTEL = [0xf6e7c8, 0xf0d2a6, 0xf3d4cc, 0xd9e6ee, 0xe2ecd4, 0xffffff, 0xf3c99c, 0xe9dcf0, 0xfff1b8], WALLW = [0xffffff, 0xfbf6ea, 0xf6efe0, 0xfaf3e6];
const dummy = new T.Object3D(), col = new T.Color();
const DEPTH = {}; function depthFor(mat) { if (!mat.map || !mat.alphaTest) return null; if (!DEPTH[mat.uuid]) DEPTH[mat.uuid] = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: mat.map, alphaTest: mat.alphaTest }); return DEPTH[mat.uuid]; }
// Baumgruppe: Holz und Laub als zwei Instanzen mit gleichen Positionen
function addTrees(g, list, kind, shadow) { if (!list.length) return; if (kind === 'bush') { g.add(instanced(TREE.bush, MAT.leaves, list, shadow)); return; }
  const wood = list.map(t => ({ ...t, c: 0xffffff })); g.add(instanced(kind === 'spruce' ? TREE.spruceWood : TREE.leafWood, MAT.treeV, wood, shadow)); g.add(instanced(kind === 'spruce' ? TREE.spruceNeedle : TREE.leafCards, kind === 'spruce' ? MAT.needles : MAT.leaves, list, shadow)); }
function instanced(geo, mat, list, shadow) {
  const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; m.frustumCulled = false; if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
  list.forEach((it, i) => { dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.r || 0, 0); dummy.scale.set(it.sx, it.sy, it.sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (it.c != null) m.setColorAt(i, col.set(it.c).convertSRGBToLinear()); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true; m.instanceMatrix.needsUpdate = true; const dm = depthFor(mat); if (dm) m.customDepthMaterial = dm; return m;
}

// ---------- Statische Welt: Berge, Seen, Inseln, Festung ----------
function mountain(x, z, peak, base, sd) {
  const H = peak - base, R = H * 1.7, rings = 10, segs = 34, pos = [], cols = [], idx = [];
  const cS = new T.Color(0xf6f8fb), cR = new T.Color(0x8f9196), cF = new T.Color(0x3e5c35), cM = new T.Color(0x6f8a4a), c = new T.Color();
  pos.push(x, peak, z); cols.push(...(peak > 1850 ? cS : cR).clone().convertSRGBToLinear().toArray());
  for (let k = 1; k <= rings; k++) { const t = k / rings; for (let a = 0; a < segs; a++) { const an = a / segs * Math.PI * 2, nn = vnoise(a * 0.7 + sd, k * 0.9 + sd * 2);
    const ridge = 1 - Math.abs(vnoise(a * 0.45 + sd * 5, 3.3) * 2 - 1), r = R * Math.pow(t, 0.85) * (0.62 + nn * 0.5 + ridge * 0.25), y = peak - H * Math.pow(t, 0.75) * (0.82 + vnoise(a * 1.7 + sd * 3, k * 1.3) * 0.32);
    pos.push(x + Math.cos(an) * r, Math.max(base, y), z + Math.sin(an) * r * 0.75);
    if (y > 1850 && vnoise(a * 1.3, sd) > 0.25) c.copy(cS); else if (y > 1450) c.copy(cR).lerp(cS, y > 1700 ? 0.25 : 0); else if (y > 1100) c.copy(cR).lerp(cF, 0.35 + vnoise(a * 2.3, k + sd) * 0.4); else c.copy(cF).lerp(cM, vnoise(a, k + sd) * 0.5); c.multiplyScalar(0.9 + vnoise(a * 3.1 + sd, k * 2.7) * 0.2);
    c.convertSRGBToLinear(); cols.push(c.r, c.g, c.b); } }
  for (let a = 0; a < segs; a++) idx.push(0, 1 + (a + 1) % segs, 1 + a);
  for (let k = 1; k < rings; k++) for (let a = 0; a < segs; a++) { const p = 1 + (k - 1) * segs, q = 1 + k * segs, a1 = (a + 1) % segs; idx.push(p + a, p + a1, q + a, p + a1, q + a1, q + a); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g, MAT.mount);
}
const staticG = new T.Group(); world.add(staticG);
const BASE_H = Math.min(...RY) - 40; // Fuß der Berge unter der tiefsten Straßenstelle
// Wellen-Normalenkarte (kachelbar, aus Sinuswellen) für das Spiegelwasser
const WATERS = [], WATER_N = (() => { const N2 = 256, c = document.createElement('canvas'); c.width = c.height = N2; const g = c.getContext('2d'), im = g.createImageData(N2, N2), P = Math.PI * 2 / N2;
  const W = [[3, 1, 1], [1, 4, 0.8], [5, 2, 0.5], [2, 7, 0.35], [9, 3, 0.25], [7, 11, 0.15]], ph = W.map(() => Math.random() * 6.3);
  for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) { let dx = 0, dy = 0; W.forEach((w, i) => { const a = (w[0] * x + w[1] * y) * P + ph[i]; dx += Math.cos(a) * w[0] * w[2]; dy += Math.cos(a) * w[1] * w[2]; });
    const nx = -dx * 0.08, ny = -dy * 0.08, l = Math.hypot(nx, ny, 1), o = (y * N2 + x) * 4; im.data[o] = (nx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
(function buildStatic() {
  // echte Gipfel
  PEAKS.forEach((p, i) => staticG.add(mountain(gx(p[1]), gz(p[2]), p[3], BASE_H, i * 3.7)));
  if (STG.ALPEN) {
  // Vorberge entlang der Kette auffüllen (zwischen den vorderen Gipfeln)
  const front = PEAKS.filter(p => p[2] > 47.69).sort((a, b) => a[1] - b[1]);
  for (let i = 1; i < front.length; i++) { const a = front[i - 1], b = front[i]; for (let k = 1; k <= 3; k++) { const t = k / 4; seed = i * 31 + k;
    const lon = lerp(a[1], b[1], t), lat = lerp(a[2], b[2], t) + (rnd() - 0.4) * 0.03, h = Math.min(a[3], b[3]) * (0.62 + rnd() * 0.15); staticG.add(mountain(gx(lon), gz(lat), h, 430, i * 7 + k)); } }
  // Voralpen-Hügel vor der Kette
  for (let i = 0; i < 16; i++) { seed = 900 + i; const lon = 12.15 + i * 0.055 + rnd() * 0.02, lat = 47.765 - rnd() * 0.02; staticG.add(mountain(gx(lon), gz(lat), 760 + rnd() * 220, 430, 50 + i)); }
  }
  // Seen
  LK.forEach(L => { const sh = new T.Shape(L.p.map(q => new T.Vector2(q[0], -q[1])));
    if (HIGH && T.Water) { const w = new T.Water(new T.ShapeGeometry(sh), { textureWidth: 512, textureHeight: 512, waterNormals: WATER_N, sunDirection: SUN_DIR.clone(), sunColor: 0xfff2dc, waterColor: 0x16465e, distortionScale: 1.8, fog: true });
      w.rotation.x = -Math.PI / 2; w.position.y = L.level; w.material.uniforms.size.value = 2.5; L.mesh = w; WATERS.push(w); }
    else { const g = new T.ShapeGeometry(sh).rotateX(-Math.PI / 2); g.translate(0, L.level, 0); L.mesh = new T.Mesh(g, MAT.water); }
    staticG.add(L.mesh); });
  // Inseln und Boote hängen am Chiemsee: werden mit ihm ein- und ausgeblendet
  const chiemG = new T.Group(); staticG.add(chiemG); const CH = LK.find(l => l.name === 'Chiemsee'); if (CH) CH.extra = chiemG;
  // Segelboote auf dem Chiemsee
  if (CH) { const L = CH, b = bbox(L.p, 0), hulls = [], sails = []; seed = 4242;
    const sailG = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.5, 0, 1, 0, 0, 0, 0.5], 3)); g.computeVertexNormals(); return g; })();
    for (let k = 0; k < 60 && hulls.length < 16; k++) { const x = lerp(b[0], b[1], rnd()), z = lerp(b[2], b[3], rnd()); if (polyDist(L.p, x, z) > -150 || IS.some(I => inPoly(I.p, x, z))) continue; const r = rnd() * 6.28;
      hulls.push({ x, y: L.level - 0.3, z, r, sx: 2.2, sy: 1.1, sz: 7, c: 0xffffff }); sails.push({ x, y: L.level + 0.8, z, r, sx: 1, sy: 9, sz: 5, c: rnd() < 0.8 ? 0xffffff : 0xffd21f }); }
    chiemG.add(instanced(G.box, lam(0xffffff), hulls, false)); const sm = instanced(sailG, lam(0xffffff, { side: T.DoubleSide }), sails, false); chiemG.add(sm); }
  // Inseln mit Bäumen, Schloss und Kloster
  IS.forEach(I => {
    const sh = new T.Shape(I.p.map(q => new T.Vector2(q[0], -q[1]))); const g = new T.ExtrudeGeometry(sh, { depth: 4 + I.h, bevelEnabled: false }).rotateX(-Math.PI / 2); g.translate(0, 514, 0); chiemG.add(new T.Mesh(g, MAT.island));
    const top = 518 + I.h, trees = []; const b = bbox(I.p, 0); seed = I.h * 13;
    for (let k = 0; k < 220; k++) { const x = lerp(b[0], b[1], rnd()), z = lerp(b[2], b[3], rnd()); if (!inPoly(I.p, x, z) || polyDist(I.p, x, z) > -25) continue; const ht = 13 + rnd() * 9; trees.push({ x, y: top, z, r: rnd() * 6.3, sx: ht * (rnd() < 0.5 ? 0.5 : 0.75), sy: ht, sz: ht * 0.6, c: TINT[Math.floor(rnd() * TINT.length)], leaf: rnd() < 0.5 }); }
    addTrees(chiemG, trees.filter(t => !t.leaf), 'spruce', false); addTrees(chiemG, trees.filter(t => t.leaf), 'leaf', false);
    if (I.palace) { const x = gx(I.palace[0]), z = gz(I.palace[1]); const p = new T.Mesh(G.box, MAT.stone); p.scale.set(110, 22, 28); p.position.set(x, top, z); chiemG.add(p); const w = new T.Mesh(G.box, MAT.stone); w.scale.set(26, 20, 70); w.position.set(x - 42, top, z + 30); chiemG.add(w); const w2 = w.clone(); w2.position.x = x + 42; chiemG.add(w2); }
    if (I.church) { const x = gx(I.church[0]), z = gz(I.church[1]); chiemG.add(church(x, top, z, 0, 1.2)); }
  });
  // Festung Hohensalzburg: Hügel, Mauerring, Hauptbau, Türme
  if (FORTRESS) {
  const fx = gx(FORTRESS.lon), fz = gz(FORTRESS.lat), ft = FORTRESS.top;
  const hill = new T.Mesh(new T.CylinderGeometry(140, 250, ft - 410, 18), lam(0x557a3f)); hill.position.set(fx, 410 + (ft - 410) / 2, fz); staticG.add(hill);
  const wallR = [[-120, -40], [-60, -70], [40, -65], [120, -30], [125, 25], [60, 60], [-50, 55], [-125, 20]];
  for (let i = 0; i < wallR.length; i++) { const a = wallR[i], b = wallR[(i + 1) % wallR.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const w = new T.Mesh(G.box, MAT.stone); w.scale.set(len + 4, 16, 5); w.position.set(fx + mx, ft - 4, fz + mz); w.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); staticG.add(w);
    const tw = new T.Mesh(new T.CylinderGeometry(6, 6.5, 22, 10), MAT.stone); tw.position.set(fx + a[0], ft + 7, fz + a[1]); staticG.add(tw); }
  const main = new T.Mesh(G.box, MAT.stone); main.scale.set(70, 30, 42); main.position.set(fx + 10, ft, fz); staticG.add(main);
  const mr = new T.Mesh(G.roof, MAT.roofRed); mr.scale.set(72, 11, 44); mr.position.set(fx + 10, ft + 30, fz); staticG.add(mr);
  const keep = new T.Mesh(G.box, MAT.stone); keep.scale.set(16, 44, 16); keep.position.set(fx - 30, ft, fz - 10); staticG.add(keep);
  const kr = new T.Mesh(G.cone, MAT.roofRed); kr.scale.set(12, 14, 12); kr.position.set(fx - 30, ft + 44, fz - 10); staticG.add(kr);
  const wing = new T.Mesh(G.box, MAT.stone); wing.scale.set(90, 18, 22); wing.position.set(fx - 40, ft - 6, fz + 32); staticG.add(wing);
  }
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
  const tx = ctex(c); tx.anisotropy = 8; return (signCache[key] = tx);
}
function townSign(t, s, end) {
  const c = at(s), d = dirAt(s, 10), off = 6.2, x = c.x - d.z * off, z = c.z + d.x * off, y = c.y;
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(-d.x, -d.z);
  const board = new T.Mesh(new T.PlaneGeometry(4.6, 2.875), new T.MeshBasicMaterial({ map: signTex(t, end) })); board.position.y = 3.3; g.add(board);
  const back = new T.Mesh(new T.PlaneGeometry(4.6, 2.875), MAT.rail); back.rotation.y = Math.PI; back.position.set(0, 3.3, -0.02); g.add(back);
  for (const px of [-1.5, 1.5]) { const p = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3.4, 8), MAT.rail); p.position.set(px, 1.7, -0.05); g.add(p); }
  return g;
}

// ---------- Ortsleben: Läden, Tankstellen, Supermärkte, Maibaum, Autos (eigene Gestaltung, keine echten Marken) ----------
const textCache = {};
function textTex(txt, bg, fg, w, h, icon) {
  const key = [txt, bg, fg, w, h, icon].join('|'); if (textCache[key]) return textCache[key];
  const c = document.createElement('canvas'); c.width = w || 512; c.height = h || 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = Math.round(c.height * 0.56); g.font = '800 ' + fs + 'px Georgia, serif'; while (g.measureText(txt).width > c.width * 0.86 && fs > 14) { fs -= 2; g.font = '800 ' + fs + 'px Georgia, serif'; }
  let x = c.width / 2; if (icon === 'cross') { g.fillStyle = '#19a34a'; const s2 = c.height * 0.6, cx = c.height * 0.55, cy = c.height / 2; g.fillRect(cx - s2 / 6, cy - s2 / 2, s2 / 3, s2); g.fillRect(cx - s2 / 2, cy - s2 / 6, s2, s2 / 3); g.fillStyle = fg; x += c.height * 0.3; }
  g.fillText(txt, x, c.height / 2 + 2);
  const t = ctex(c); t.anisotropy = 8; return (textCache[key] = t);
}
const plane = (w, h, mat) => new T.Mesh(new T.PlaneGeometry(w, h), mat);
const MAT_GLASS = new T.MeshStandardMaterial({ color: lin(0x7f9fb4), roughness: 0.05, metalness: 0.75 }), MAT_DARK = lam(0x2b2f36), MAT_CONC = lam(0xc9c6bd, { map: TEX.gravel }), MAT_WHITE2 = lam(0xf5f5f2);
const SHOPS = [['Bäckerei', '#7a4a22', '#fff3d6'], ['Metzgerei', '#8f1d22', '#ffffff'], ['Apotheke', '#ffffff', '#19a34a', 'cross'], ['Café', '#2d4a3a', '#f3e6c8'], ['Blumen', '#e7f2e2', '#2e6b2e'], ['Getränke', '#1d4f8f', '#ffffff'],
  ['Friseur', '#222', '#f4d03f'], ['Radladen', '#ff2e9a', '#ffffff'], ['Optiker', '#f2f2f2', '#2b2b2b'], ['Bücher', '#3b2a5a', '#f3e6c8'], ['Eisdiele', '#ffe0ef', '#c2185b'], ['Gasthof zur Post', '#f3ecd8', '#5a3a1a'], ['Brauereigasthof', '#1f3b2a', '#f3e6c8'], ['Bank', '#0e3b6b', '#ffffff'], ['Dorfladen', '#6b4a2e', '#fff6e0']];
const AWN = [0xc62828, 0x2e7d32, 0x1565c0, 0xf9a825, 0x6d4c41, 0xad1457], awnCache = {};
function awnMat(c) { if (awnCache[c]) return awnCache[c]; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const g = cv.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1e8' : '#' + c.toString(16).padStart(6, '0'); g.fillRect(i * 8, 0, 8, 8); } const t = ctex(cv); t.wrapS = T.RepeatWrapping; t.repeat.set(3, 1); return (awnCache[c] = lam(0xffffff, { map: t })); }
// Ladenfront an der zur Straße zeigenden Hauswand: Schaufenster, Markise, Schild
function shopFront(g, x, y, z, nx, nz, width, k) {
  const sh = SHOPS[k % SHOPS.length], ry = Math.atan2(nx, nz), f = new T.Group(); f.position.set(x + nx * 0.06, y, z + nz * 0.06); f.rotation.y = ry;
  const win = plane(width * 0.8, 2.3, MAT_GLASS); win.position.set(0, 1.55, 0.02); f.add(win);
  const fr = new T.Mesh(G.box, MAT_DARK); fr.scale.set(width * 0.84, 0.18, 0.12); fr.position.set(0, 2.72, 0.05); f.add(fr);
  const aw = new T.Mesh(G.box, awnMat(AWN[k % AWN.length])); aw.scale.set(width * 0.86, 0.08, 1.3); aw.position.set(0, 3.15, 0.62); aw.rotation.x = 0.35; f.add(aw);
  const sign = plane(Math.min(width * 0.8, 7), 1.0, new T.MeshBasicMaterial({ map: textTex(sh[0], sh[1], sh[2], 512, 96, sh[3]) })); sign.position.set(0, 3.75, 0.08); f.add(sign);
  g.add(f);
}
// ---------- Autos: Karosserie aus Seitenprofil (abgerundet), Scheiben, Lichter, Räder mit Felgen, Spiegel ----------
// Front zeigt nach +z. Karosserie wird mit der Autofarbe getönt, Anbauteile nicht.
const CAR_TYPES = {
  limo: { body: [[-2.25, 0.32], [-2.3, 0.72], [-1.95, 0.88], [-1.15, 0.98], [-0.62, 1.4], [0.62, 1.43], [1.3, 1.02], [2.18, 0.93], [2.28, 0.62], [2.22, 0.32]], glass: [[-1.08, 1.0], [-0.6, 1.37], [0.6, 1.4], [1.22, 1.04]], w: 1.78, wb: 1.38, wr: 0.32 },
  klein: { body: [[-1.95, 0.32], [-2.0, 0.76], [-1.68, 0.9], [-1.0, 0.98], [-0.42, 1.46], [1.45, 1.48], [1.88, 1.18], [1.95, 0.62], [1.9, 0.32]], glass: [[-0.95, 1.0], [-0.4, 1.43], [1.42, 1.45], [1.8, 1.16]], w: 1.7, wb: 1.25, wr: 0.3 },
  suv: { body: [[-2.3, 0.45], [-2.36, 0.98], [-1.95, 1.14], [-1.28, 1.22], [-0.78, 1.72], [1.9, 1.75], [2.3, 1.55], [2.36, 0.62], [2.3, 0.45]], glass: [[-1.2, 1.24], [-0.75, 1.69], [1.86, 1.72], [2.22, 1.5]], w: 1.88, wb: 1.45, wr: 0.38 },
  bus: { body: [[-2.55, 0.42], [-2.6, 1.05], [-2.25, 1.55], [-1.55, 2.12], [2.55, 2.18], [2.6, 0.42]], glass: [[-2.2, 1.57], [-1.52, 2.08], [-0.2, 2.1], [-0.2, 1.52]], w: 1.95, wb: 1.7, wr: 0.36 },
  kombi: { body: [[-2.3, 0.32], [-2.35, 0.72], [-2.0, 0.88], [-1.2, 0.98], [-0.65, 1.45], [1.95, 1.47], [2.25, 1.25], [2.3, 0.62], [2.25, 0.32]], glass: [[-1.12, 1.0], [-0.62, 1.42], [1.92, 1.44], [2.18, 1.22]], w: 1.8, wb: 1.42, wr: 0.32 },
  sport: { body: [[-2.2, 0.28], [-2.25, 0.62], [-1.8, 0.75], [-0.9, 0.82], [-0.3, 1.18], [0.7, 1.2], [1.6, 0.92], [2.15, 0.85], [2.2, 0.55], [2.15, 0.28]], glass: [[-0.85, 0.84], [-0.28, 1.15], [0.68, 1.17], [1.45, 0.93]], w: 1.88, wb: 1.35, wr: 0.33 },
  lkw: { body: [[-4.1, 0.55], [-4.15, 2.3], [-3.8, 2.9], [-2.5, 2.95], [-2.5, 3.7], [4.0, 3.7], [4.0, 0.55]], glass: [[-4.05, 1.6], [-3.78, 2.75], [-2.62, 2.8], [-2.62, 1.6]], w: 2.5, axles: [3.2, -1.9, -3.1], wr: 0.52 },
  traktor: { custom: true }
};
function profileGeo(pts, w, bevel) { const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); const g = new T.ExtrudeGeometry(sh, { depth: w - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(w - 2 * bevel) / 2); g.rotateY(Math.PI / 2); return g; } // Profil-x (Länge) -> -z, also Motorhaube (Profil vorn = kleines x) nach +z; Breite -> x
function offsetPoly(pts, d) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } const sg = a > 0 ? 1 : -1, n = pts.length;
  return pts.map((p, i) => { const pr = pts[(i - 1 + n) % n], nx = pts[(i + 1) % n]; const e1 = [p[0] - pr[0], p[1] - pr[1]], e2 = [nx[0] - p[0], nx[1] - p[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [e1[1] / l1 * sg, -e1[0] / l1 * sg], n2 = [e2[1] / l2 * sg, -e2[0] / l2 * sg], m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...m) || 1, k = d / Math.max(0.5, (m[0] * n1[0] + m[1] * n1[1]) / ml); return [p[0] + m[0] / ml * k, p[1] + m[1] / ml * k]; }); }
Object.values(CAR_TYPES).forEach(t => {
  if (t.custom) { // Traktor: Motorhaube und Kabine (getönt), große Hinterräder, kleine Vorderräder, Auspuff
    t.geoBody = mergeParts([[bxg(1.0, 0.95, 2.1, 0, 0.75, 0.95), 0xffffff], [bxg(1.5, 0.25, 1.5, 0, 1.0, -0.65), 0xffffff], [bxg(1.55, 0.12, 1.55, 0, 2.75, -0.65), 0xffffff], [bxg(0.45, 0.25, 1.4, 0.95, 1.55, -0.75), 0xffffff], [bxg(0.45, 0.25, 1.4, -0.95, 1.55, -0.75), 0xffffff]]);
    t.geoGlass = mergeParts([[bxg(1.42, 1.5, 1.32, 0, 1.25, -0.65), 0xffffff]]); const P = [];
    for (const sx of [-1, 1]) { P.push([new T.CylinderGeometry(0.82, 0.82, 0.48, 18).rotateZ(Math.PI / 2).translate(sx * 0.98, 0.82, -0.75), 0x161616]); P.push([new T.CylinderGeometry(0.42, 0.42, 0.5, 12).rotateZ(Math.PI / 2).translate(sx * 0.98, 0.82, -0.75), 0xd9b23a]);
      P.push([new T.CylinderGeometry(0.46, 0.46, 0.3, 14).rotateZ(Math.PI / 2).translate(sx * 0.72, 0.46, 1.55), 0x161616]); P.push([new T.CylinderGeometry(0.24, 0.24, 0.32, 10).rotateZ(Math.PI / 2).translate(sx * 0.72, 0.46, 1.55), 0xd9b23a]);
      P.push([bxg(0.18, 0.14, 0.06, sx * 0.3, 1.45, 2.01), 0xfdf8e2]); }
    P.push([new T.CylinderGeometry(0.05, 0.05, 1.2, 8).translate(0.35, 2.1, 1.6), 0x222222]); t.geoParts = mergeParts(P); return; }
  t.geoBody = mergeParts([[profileGeo(t.body, t.w, 0.07), 0xffffff]]);
  t.geoGlass = mergeParts([[profileGeo(offsetPoly(t.glass, 0.11), t.w + 0.08, 0.02), 0xffffff]]); const P = []; // Scheiben 11 cm vor der Umrisslinie, damit sie vor dem abgerundeten Karosserierand liegen
  const fz = -Math.min(...t.body.map(p => p[0])), bz = -Math.max(...t.body.map(p => p[0])); // Front bei +z
  for (const sx of [-1, 1]) for (const wz of (t.axles || [-t.wb, t.wb])) { P.push([new T.CylinderGeometry(t.wr, t.wr, 0.24, 16).rotateZ(Math.PI / 2).translate(sx * (t.w / 2 - 0.1), t.wr, wz), 0x161616]); P.push([new T.CylinderGeometry(t.wr * 0.6, t.wr * 0.6, 0.26, 10).rotateZ(Math.PI / 2).translate(sx * (t.w / 2 - 0.08), t.wr, wz), 0xb9bec4]); }
  for (const sx of [-1, 1]) { P.push([bxg(0.36, 0.14, 0.06, sx * (t.w / 2 - 0.3), 0.62, fz + 0.01), 0xfdf8e2]); P.push([bxg(0.32, 0.14, 0.06, sx * (t.w / 2 - 0.28), 0.68, bz - 0.04), 0xc4161c]); P.push([bxg(0.12, 0.1, 0.2, sx * (t.w / 2 + 0.06), t.glass[0][1] + 0.05, -t.glass[0][0] - 0.25), 0x222222]); }
  P.push([bxg(t.w * 0.96, 0.2, 0.14, 0, 0.3, fz + 0.02), 0x2a2a2a]); P.push([bxg(t.w * 0.96, 0.2, 0.14, 0, 0.3, bz - 0.06), 0x2a2a2a]); P.push([bxg(0.5, 0.12, 0.02, 0, 0.42, bz - 0.13), 0xf4f4f4]);
  t.geoParts = mergeParts(P);
});
const MAT_CARGLASS = new T.MeshStandardMaterial({ color: lin(0x22303d), roughness: 0.04, metalness: 0.85, envMapIntensity: 1.2 }); // getönte, spiegelnde Scheiben
const CAR_KEYS = Object.keys(CAR_TYPES), MAT_PAINT = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.35, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08 });
const PKW = ['limo', 'klein', 'suv', 'kombi', 'kombi', 'klein', 'limo', 'sport', 'suv', 'bus'];
function car(list, x, y, z, r, c, type) { (list.items || (list.items = [])).push({ x, y, z, r, sx: 1, sy: 1, sz: 1, c, type: type || PKW[Math.floor(rnd() * PKW.length)] }); }
function addCars(g, list) { const items = list.items || []; CAR_KEYS.forEach(k => { const L = items.filter(i => i.type === k); if (!L.length) return; g.add(instanced(CAR_TYPES[k].geoBody, MAT_PAINT, L)); g.add(instanced(CAR_TYPES[k].geoParts, MAT.treeV, L.map(i => ({ ...i, c: 0xffffff })))); g.add(instanced(CAR_TYPES[k].geoGlass, MAT_CARGLASS, L.map(i => ({ ...i, c: 0xffffff })), false)); }); }
const CAR_COLS = [0xd8d8d8, 0x1f1f1f, 0x2c4a8a, 0xb3261e, 0x7d8a93, 0xf2f2f2, 0x3d6b45, 0xc9a227, 0x5a6a7a, 0x8a1f2c, 0xe6e2d8];
// Tankstelle (freie Gestaltung): Platz, Dach auf Stützen, Zapfsäulen, Shop, Preismast
function gasStation(g, x, y, z, ry, cars) {
  const t = new T.Group(); t.position.set(x, y, z); t.rotation.y = ry; g.add(t);
  const pad = new T.Mesh(G.box, MAT_CONC); pad.scale.set(30, 3.2, 34); pad.position.y = -3.0; pad.receiveShadow = true; t.add(pad);
  const roof = new T.Mesh(G.box, MAT_WHITE2); roof.scale.set(14, 1.1, 16); roof.position.set(-3, 5.2, 0); roof.castShadow = true; t.add(roof);
  const band = new T.Mesh(G.box, lam(0x13a89e)); band.scale.set(14.2, 0.45, 16.2); band.position.set(-3, 5.7, 0); t.add(band);
  for (const px of [-8, 2]) for (const pz of [-6, 6]) { const p = new T.Mesh(G.box, MAT_WHITE2); p.scale.set(0.5, 5.2, 0.5); p.position.set(px, 0, pz); p.castShadow = true; t.add(p); }
  for (const pz of [-4, 4]) { const isl = new T.Mesh(G.box, MAT_CONC); isl.scale.set(1.6, 0.3, 6); isl.position.set(-3, 0.05, pz); t.add(isl);
    for (const dz of [-1.6, 1.6]) { const pu = new T.Mesh(G.box, lam(0x13a89e)); pu.scale.set(0.8, 1.9, 0.6); pu.position.set(-3, 0.3, pz + dz); pu.castShadow = true; t.add(pu); const top = new T.Mesh(G.box, MAT_WHITE2); top.scale.set(0.85, 0.3, 0.65); top.position.set(-3, 2.2, pz + dz); t.add(top); } }
  const shop = new T.Mesh(G.box, MAT_WHITE2); shop.scale.set(9, 4.2, 14); shop.position.set(9.5, 0, 0); shop.castShadow = true; t.add(shop);
  const glass = plane(10, 2.6, MAT_GLASS); glass.rotation.y = -Math.PI / 2; glass.position.set(4.98, 1.6, 0); t.add(glass);
  const ss = plane(8, 1.1, new T.MeshBasicMaterial({ map: textTex('Tankstelle · Shop · Backwaren', '#13a89e', '#ffffff', 768, 96) })); ss.rotation.y = -Math.PI / 2; ss.position.set(4.95, 3.55, 0); t.add(ss);
  const mast = new T.Mesh(G.box, MAT_DARK); mast.scale.set(0.3, 6, 0.3); mast.position.set(-13, 0, -14); t.add(mast);
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 512; const q = pc.getContext('2d'); q.fillStyle = '#13a89e'; q.fillRect(0, 0, 256, 512); q.fillStyle = '#fff'; q.font = '800 46px Arial'; q.textAlign = 'center'; q.fillText('TANKEN', 128, 70);
  [['Super', '1,79'], ['E10', '1,73'], ['Diesel', '1,69']].forEach((r, i) => { q.fillStyle = '#111'; q.fillRect(16, 110 + i * 130, 224, 110); q.fillStyle = '#ffd21f'; q.font = '700 30px Arial'; q.fillText(r[0], 128, 148 + i * 130); q.font = '800 52px Arial'; q.fillText(r[1] + '⁹', 128, 202 + i * 130); });
  const pt = ctex(pc), pm = new T.MeshBasicMaterial({ map: pt }); for (const fy of [0, Math.PI]) { const pp = plane(2.4, 4.8, pm); pp.position.set(-13, 6.3, -14); pp.rotation.y = fy + Math.PI / 2; t.add(pp); }
  // Autos an den Säulen (Weltkoordinaten)
  [[-4.6, -4], [-1.4, 4]].forEach(([lx, lz], i) => { const wx = x + Math.cos(ry) * lx + Math.sin(ry) * lz, wz = z - Math.sin(ry) * lx + Math.cos(ry) * lz; car(cars, wx, y, wz, ry, CAR_COLS[(i * 3 + 1) % CAR_COLS.length]); });
}
// Supermarkt mit Parkplatz am Ortsrand
function supermarket(g, x, y, z, ry, cars, seedK) {
  const t = new T.Group(); t.position.set(x, y, z); t.rotation.y = ry; g.add(t);
  const lot = new T.Mesh(G.box, lam(0x5d6066, { map: TEX.asphalt })); lot.scale.set(40, 3.2, 60); lot.position.y = -3.0; lot.receiveShadow = true; t.add(lot);
  const b = new T.Mesh(G.box, lam(0xe9e4da)); b.scale.set(28, 7, 46); b.position.set(14, 0, 0); b.castShadow = true; t.add(b);
  const gl = plane(16, 3, MAT_GLASS); gl.rotation.y = -Math.PI / 2; gl.position.set(-0.03, 1.8, 0); t.add(gl);
  const sg = plane(14, 2, new T.MeshBasicMaterial({ map: textTex('Supermarkt', '#c62828', '#ffffff', 768, 128) })); sg.rotation.y = -Math.PI / 2; sg.position.set(-0.05, 5.6, 0); t.add(sg);
  for (let i = 0; i < 9; i++) { const ln = new T.Mesh(G.box, MAT.line); ln.scale.set(5, 0.05, 0.12); ln.position.set(-12, 0.12, -24 + i * 3); t.add(ln); }
  seed = seedK; for (let i = 0; i < 8; i++) { if (rnd() < 0.35) continue; const lx = -12, lz = -22.5 + i * 3, wx = x + Math.cos(ry) * lx + Math.sin(ry) * lz, wz = z - Math.sin(ry) * lx + Math.cos(ry) * lz; car(cars, wx, y, wz, ry + Math.PI / 2, CAR_COLS[Math.floor(rnd() * CAR_COLS.length)]); }
}
// Maibaum: weiß-blau gestreift mit Kranz
const maiTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#2a6fdb'; for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(64, i * 32 + 32); g.lineTo(64, i * 32 + 48); g.lineTo(0, i * 32 + 16); g.fill(); } const t = ctex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 8); return t; })();
function maypole(g, x, y, z) {
  const p = new T.Mesh(new T.CylinderGeometry(0.22, 0.38, 28, 10), lam(0xffffff, { map: maiTex })); p.position.set(x, y + 14, z); p.castShadow = true; g.add(p);
  const w = new T.Mesh(new T.TorusGeometry(1.4, 0.25, 6, 18), lam(0x2f6b2a)); w.rotation.x = Math.PI / 2; w.position.set(x, y + 25, z); g.add(w);
  for (let i = 0; i < 4; i++) { const arm = new T.Mesh(G.box, lam(0xffffff)); arm.scale.set(3.2, 0.12, 0.12); arm.position.set(x, y + 9 + i * 4, z); arm.rotation.y = i * 0.8; g.add(arm); }
}

// Menschen und Tiere (selten): einfache Figuren aus Kästen, Farben zufällig
const SHIRT = [0xc62828, 0x1565c0, 0x2e7d32, 0xf9a825, 0x6a1b9a, 0xffffff, 0x37474f, 0xef6c00, 0x00838f], PANTS = [0x263238, 0x3e2723, 0x1a237e, 0x4e342e, 0x546e7a], SKIN = [0xf1c8a8, 0xe0ac8a, 0xc68863, 0x8d5a3b];
function person(L, x, y, z, r) { const sn = Math.sin(r), cs = Math.cos(r), ht = 0.92 + rnd() * 0.16;
  L.legs.push({ x, y, z, r, sx: 0.34, sy: 0.85 * ht, sz: 0.2, c: PANTS[Math.floor(rnd() * PANTS.length)] });
  L.body.push({ x, y: y + 0.85 * ht, z, r, sx: 0.46, sy: 0.66 * ht, sz: 0.26, c: SHIRT[Math.floor(rnd() * SHIRT.length)] });
  L.head.push({ x: x + sn * 0.02, y: y + 1.66 * ht, z: z + cs * 0.02, r, sx: 0.14, sy: 0.16, sz: 0.14, c: SKIN[Math.floor(rnd() * SKIN.length)] }); }
function dog(L, x, y, z, r) { const sn = Math.sin(r), cs = Math.cos(r), c = [0x6d4c41, 0x212121, 0xd7b98e, 0xffffff][Math.floor(rnd() * 4)];
  L.body.push({ x, y: y + 0.28, z, r, sx: 0.24, sy: 0.26, sz: 0.66, c }); L.head.push({ x: x + sn * 0.38, y: y + 0.52, z: z + cs * 0.38, r, sx: 0.11, sy: 0.12, sz: 0.15, c }); L.legs.push({ x, y, z, r, sx: 0.22, sy: 0.3, sz: 0.5, c }); }
// Vierbeiner: Pferd, Reh, Schaf (Rumpf, Kopf vorn oben, Beine als Block)
function beast(L, kind, x, y, z, r) { const sn = Math.sin(r), cs = Math.cos(r);
  if (kind === 'schaf') { L.ico.push({ x, y: y + 0.65, z, r, sx: 0.5, sy: 0.42, sz: 0.68, c: 0xf2efe6 }); L.box.push({ x: x + sn * 0.62, y: y + 0.62, z: z + cs * 0.62, r, sx: 0.22, sy: 0.26, sz: 0.3, c: 0x2b2b2b }); L.box.push({ x, y, z, r, sx: 0.5, sy: 0.4, sz: 0.12, c: 0x2b2b2b }); return; }
  const k = kind === 'pferd' ? 1 : 0.62, c = kind === 'pferd' ? [0x5d3a1a, 0x8b5a2b, 0x2b1d14, 0xd9cbb5][Math.floor(rnd() * 4)] : 0xa8693a;
  L.box.push({ x, y: y + 1.05 * k, z, r, sx: 0.62 * k, sy: 0.8 * k, sz: 2.0 * k, c });
  L.box.push({ x: x + sn * 1.05 * k, y: y + 1.55 * k, z: z + cs * 1.05 * k, r, sx: 0.32 * k, sy: 0.75 * k, sz: 0.45 * k, c });
  L.box.push({ x: x + sn * 1.35 * k, y: y + 1.95 * k, z: z + cs * 1.35 * k, r, sx: 0.28 * k, sy: 0.3 * k, sz: 0.6 * k, c });
  for (const lz of [-0.75, 0.75]) L.box.push({ x: x + sn * lz * k, y, z: z + cs * lz * k, r, sx: 0.5 * k, sy: 1.1 * k, sz: 0.14 * k, c: kind === 'pferd' ? 0x2b1d14 : c }); }
// ---------- Echtes Wetter an der Strecke: MET Norway Locationforecast 2.0 (Daten CC BY 4.0, auch kommerziell nutzbar; abgefragt werden nur Koordinaten der Strecke) ----------
// Für den Betrieb verlangt MET Norway eine erkennbare Anwendung und Zwischenspeichern: später über den eigenen Server leiten.
const WX_MODE = (() => { try { return localStorage.getItem('wf_wetter') || 'schoen'; } catch (e) { return 'schoen'; } })(); // 'schoen' (Standard) oder 'echt' (live, mit Wind)
const WX = { on: WX_MODE === 'echt', head: 0, windDir: 0, code: 0, cloud: 20, temp: null, wind: 0, day: 1, ov: 0, rain: 0, snow: 0, fog: 0, t: 0, txt: '', ok: false };
const WX_TXT = c => c === 0 ? 'Klar' : c <= 2 ? 'Leicht bewölkt' : c === 3 ? 'Bedeckt' : c <= 48 ? 'Nebel' : c <= 57 ? 'Nieselregen' : c <= 67 ? 'Regen' : c <= 77 ? 'Schnee' : c <= 82 ? 'Regenschauer' : c <= 86 ? 'Schneeschauer' : 'Gewitter';
const WX_ICON = c => c === 0 ? '☀️' : c <= 2 ? '🌤' : c === 3 ? '☁️' : c <= 48 ? '🌫' : c <= 67 ? '🌧' : c <= 77 ? '❄️' : c <= 82 ? '🌦' : c <= 86 ? '🌨' : '⛈';
// Symbolcode von MET Norway -> Wetterschlüssel (WMO-ähnlich), damit die Darstellung gleich bleibt
function metCode(sym) { const s = (sym || '').replace(/_(day|night|polartwilight)$/, ''); if (/thunder/.test(s)) return 95; if (/snow/.test(s)) return /heavy/.test(s) ? 75 : /light/.test(s) ? 71 : s.includes('showers') ? 85 : 73;
  if (/sleet/.test(s)) return 66; if (/rain/.test(s)) return s.includes('showers') ? 80 : /heavy/.test(s) ? 65 : /light/.test(s) ? 61 : 63; if (s === 'fog') return 45; if (s === 'cloudy') return 3; if (s === 'partlycloudy') return 2; if (s === 'fair') return 1; return 0; }
async function fetchWeather() {
  if (!WX.on) return; const i = Math.min(N - 1, Math.round(st.s / STEP)), lat = ROUTE.lat[i].toFixed(3), lon = ROUTE.lon[i].toFixed(3);
  try { const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`), j = await r.json(), now = Date.now();
    const ts = j.properties.timeseries.reduce((a, b) => Math.abs(new Date(b.time) - now) < Math.abs(new Date(a.time) - now) ? b : a), d = ts.data.instant.details, sym = (ts.data.next_1_hours || ts.data.next_6_hours || { summary: {} }).summary.symbol_code || '';
    const hr = new Date().getHours(), day = /_night$/.test(sym) ? 0 : /_day$|_polartwilight$/.test(sym) ? 1 : (hr >= 7 && hr < 17 ? 1 : 0);
    Object.assign(WX, { code: metCode(sym), cloud: d.cloud_area_fraction ?? 50, temp: d.air_temperature, wind: (d.wind_speed || 0) * 3.6, windDir: d.wind_from_direction || 0, day, ok: true, txt: WX_TXT(metCode(sym)) }); applyWeather(); }
  catch (e) { WX.ok = false; $('#wx').textContent = 'Wetter: keine Verbindung'; }
}
// Regen (Striche) und Schnee (Flocken) in einem Kasten um die Kamera
const rainGeo = new T.BufferGeometry(), RN = 5000, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 44, y = Math.random() * 26, z = (Math.random() - 0.5) * 44; rp.set([x, y, z, x + 0.08, y - 1.5, z], i * 6); }
rainGeo.setAttribute('position', new T.BufferAttribute(rp, 3)); const rainM = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0xd6e2ee, transparent: true, opacity: 0.75 })); rainM.frustumCulled = false; rainM.visible = false; scene.add(rainM);
const snowGeo = new T.BufferGeometry(), sp2 = new Float32Array(RN * 3); for (let i = 0; i < RN; i++) sp2.set([(Math.random() - 0.5) * 50, Math.random() * 26, (Math.random() - 0.5) * 50], i * 3);
snowGeo.setAttribute('position', new T.BufferAttribute(sp2, 3)); const snowM = new T.Points(snowGeo, new T.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0.95, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })(), depthWrite: false })); snowM.frustumCulled = false; snowM.visible = false; scene.add(snowM);
function applyWeather() {
  const c = WX.code; WX.ov = clamp((WX.cloud - 30) / 70, 0, 1) * (c >= 3 ? 1 : 0.6); WX.rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 1 : 0; WX.snow = (c >= 71 && c <= 77) || c === 85 || c === 86 ? 1 : 0; WX.fog = c === 45 || c === 48 ? 1 : 0;
  if (WX.rain || WX.snow || c >= 95) WX.ov = Math.max(WX.ov, 0.85);
  if (sky.material.uniforms.ov) { sky.material.uniforms.ov.value = WX.ov; sky.material.uniforms.dusk.value = WX.day ? 0 : 0.85; }
  sun.intensity = (HIGH ? 2.7 : 1.6) * (1 - 0.8 * WX.ov) * (WX.day ? 1 : 0.15); hemi.intensity = (HIGH ? 0.22 : 0.6) * (1 + 0.8 * WX.ov) * (WX.day ? 1 : 0.35);
  const fc = new T.Color(WX.day ? 0xb3c9dc : 0x1d2433).lerp(new T.Color(0x9aa3ab), WX.day ? WX.ov * 0.8 : 0).convertSRGBToLinear(); scene.fog.color.copy(fc);
  scene.fog.near = WX.fog ? 30 : WX.rain || WX.snow ? 200 : 900; scene.fog.far = WX.fog ? 900 : WX.rain || WX.snow ? 9000 : 42000 * (1 - WX.ov * 0.5);
  cloudG.children.forEach((sp, i) => { if (!sp.material.map || sp.material.blending === T.AdditiveBlending) { sp.visible = WX.ov < 0.6 && WX.day; return; } sp.visible = i / 34 < WX.cloud / 100 + 0.1; sp.material.color.setScalar(1 - WX.ov * 0.45); });
  rainM.visible = !!WX.rain; snowM.visible = !!WX.snow;
  // nasse Straße, Schneeschimmer, mattere Wiesen bei grauem Himmel
  MAT.road.roughness = WX.rain ? 0.38 : 0.9; MAT.road.color.copy(lin(WX.rain ? 0x4e5157 : 0x6a6d73)); MAT.road.envMapIntensity = WX.rain ? 0.7 : 0.35;
  MAT.terrain.color.copy(lin(WX.snow ? 0xffffff : 0xffffff)).multiplyScalar(1 - WX.ov * 0.18); MAT.terrain.emissive.copy(WX.snow ? lin(0x6d727a) : new T.Color(0));
  wxLabel();
}
// Gegenwind entlang der Fahrtrichtung (m/s, positiv = Gegenwind) aus Windrichtung und Kurs der Route
function headwind(s) { if (!WX.on || !WX.ok) return 0; const i = Math.min(N - 2, Math.round(s / STEP)), dl = (ROUTE.lon[i + 1] - ROUTE.lon[i]) * Math.cos(ROUTE.lat[i] * RAD), dn = ROUTE.lat[i + 1] - ROUTE.lat[i]; const brg = Math.atan2(dl, dn) / RAD; return WX.wind / 3.6 * Math.cos((WX.windDir - brg) * RAD); }
function wxLabel() { const c = WX.code, h = WX.head * 3.6;
  $('#wx').innerHTML = !WX.on ? '🎬 Kino-Tag <small>(Tageszeit und Wetter wechseln)</small>' : WX.ok ? `${WX_ICON(c)} ${WX.temp != null ? Math.round(WX.temp) + ' °C · ' : ''}${WX_TXT(c)}${WX.day ? '' : ' · Nacht'} · ${Math.abs(h) < 2 ? 'Seitenwind' : h > 0 ? 'Gegenwind' : 'Rückenwind'} ${Math.round(Math.abs(h))} km/h <small>live</small>` : 'Wetter wird geladen …'; }
function updateWeather(dt) {
  WX.t -= dt; if (WX.t <= 0) { WX.t = 600; if (WX.on) fetchWeather(); else { Object.assign(WX, { code: 1, cloud: 20, day: 1, wind: 0, ok: false }); applyWeather(); } }
  WX.head = headwind(st.s); WX.lt = (WX.lt || 0) - dt; if (WX.lt <= 0) { WX.lt = 1; wxLabel(); }
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  if (rainM.visible) { const a = rainGeo.attributes.position.array; for (let i = 0; i < RN; i++) { const o = i * 6; let y = a[o + 1] - dt * 20; if (y < -2) y += 26; a[o + 1] = y; a[o + 4] = y - 1.5; } rainGeo.attributes.position.needsUpdate = true; rainM.position.set(cx, cy - 6, cz); }
  if (snowM.visible) { const a = snowGeo.attributes.position.array, tt = performance.now() / 1000; for (let i = 0; i < RN; i++) { const o = i * 3; let y = a[o + 1] - dt * 1.6; if (y < -2) y += 26; a[o + 1] = y; a[o] += Math.sin(tt + i) * dt * 0.3; } snowGeo.attributes.position.needsUpdate = true; snowM.position.set(cx, cy - 6, cz); }
}

// ---------- Musik je Region: ruhige Lo-Fi/Chill-Musik (music-chill.js), Stimmung nach Landesteil ----------
const SONG = TRIP === 'de' ? (CUR < 6 ? 'nord' : CUR < 18 ? 'mitte' : CUR < 25 ? 'franken' : 'alpen') : 'alpen';
const music = new ChillMusic(SONG);
function musicLabel() { const b = $('#musicBtn'); if (b) { b.classList.toggle('sel', music.on); b.textContent = music.on ? '🎵 Musik an' : '🎵 Musik aus'; } }

// Gegenverkehr: einige Autos kommen auf der linken Spur entgegen (50 km/h im Ort, sonst 70 bis 100)
const traffic = []; const trafficG = new T.Group(); scene.add(trafficG);
// weniger Gegenverkehr (Kevin, 07.12.2026: „weniger Autos“)
const TRAFFIC_TYPES = ['limo', 'kombi', 'traktor', 'klein', 'lkw'], TRACTOR_COLS = [0x2e7d32, 0xb71c1c, 0x1b5e20, 0xc62828];
function initTraffic() { for (let i = 0; i < TRAFFIC_TYPES.length; i++) { const k = TRAFFIC_TYPES[i], grp = new T.Group(); const b = new T.Mesh(CAR_TYPES[k].geoBody, new T.MeshPhysicalMaterial({ color: lin(k === 'traktor' ? TRACTOR_COLS[i % 4] : k === 'lkw' ? [0xf2f2f2, 0x1565c0, 0xd84315][i % 3] : CAR_COLS[(i * 5) % CAR_COLS.length]), vertexColors: true, roughness: 0.35, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08 })); const pp = new T.Mesh(CAR_TYPES[k].geoParts, MAT.treeV);
  const gl = new T.Mesh(CAR_TYPES[k].geoGlass, MAT_CARGLASS); b.castShadow = pp.castShadow = true; grp.add(b); grp.add(pp); grp.add(gl); trafficG.add(grp); traffic.push({ g: grp, s: -1, v: 20, k }); } }
function updateTraffic(dt, sp) { traffic.forEach((t, i) => {
  if (t.s < 0 || t.s < sp - 300 || t.s > sp + 2600) { t.s = sp + 400 + i * 520 + Math.random() * 300; if (t.s > LEN - 20) t.s = -1; }
  if (t.s < 0) { t.g.visible = false; return; } const tw = townAt(t.s / 1000), vt = t.k === 'traktor' ? 7.5 : t.k === 'lkw' ? (tw ? 12.5 : 19) : tw ? 13.9 : 20 + (i % 4) * 2.5; t.v += (vt - t.v) * Math.min(1, dt * 0.5); t.s -= t.v * dt;
  const p = vehPos(t.s, -1), q = vehPos(t.s - 3, -1); t.g.visible = true; t.g.position.set(p.x - O.x, p.y + 0.3, p.z - O.z); t.g.rotation.order = 'YXZ'; t.g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); t.g.rotation.x = Math.atan(gradeAt(t.s));
}); }
initTraffic();

// Vogelschwarm: taucht ab und zu auf, zieht über die Strecke und schlägt mit den Flügeln
const birdG = new T.Group(); scene.add(birdG); birdG.visible = false;
const birdGeo = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.3, -1.1, 0.25, -0.2, 0, 0, -0.3, 0, 0, 0.3, 0, 0, -0.3, 1.1, 0.25, -0.2], 3)); g.computeVertexNormals(); return g; })();
for (let i = 0; i < 9; i++) { const b = new T.Mesh(birdGeo, new T.MeshBasicMaterial({ color: 0x22252b, side: T.DoubleSide })); b.position.set((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3.2, Math.random() * 1.5, Math.ceil(i / 2) * 2.6); b.userData.ph = Math.random() * 6; birdG.add(b); }
const flock = { t: 25, on: false, x: 0, z: 0, y: 0, dx: 0, dz: 0 };
function updateBirds(dt, cx, cy, cz, dir) {
  flock.t -= dt;
  if (!flock.on && flock.t <= 0) { flock.on = true; flock.t = 22; const side = Math.random() < 0.5 ? -1 : 1; flock.x = cx + dir.x * 140 - dir.z * side * 120; flock.z = cz + dir.z * 140 + dir.x * side * 120; flock.y = cy + 35 + Math.random() * 25; flock.dx = dir.z * side * 9 + dir.x * 4; flock.dz = -dir.x * side * 9 + dir.z * 4; }
  else if (flock.on && flock.t <= 0) { flock.on = false; flock.t = 50 + Math.random() * 60; }
  birdG.visible = flock.on; if (!flock.on) return;
  flock.x += flock.dx * dt; flock.z += flock.dz * dt; birdG.position.set(flock.x - O.x, flock.y, flock.z - O.z); birdG.rotation.y = Math.atan2(flock.dx, flock.dz);
  const tt = performance.now() / 1000; birdG.children.forEach(b => { b.scale.y = Math.sin(tt * 9 + b.userData.ph) * 1.4; });
}

// Nebenstraße: Band ab (x0, z0) in Richtung (ex, ez), folgt dem Gelände; Ortsstraßen Asphalt, Feldwege Schotter
function sideRoad(g, x0, z0, ex, ez, len, w, s, paved) {
  const p = [], uv = [], ix = [], c0 = at(s), d0 = dirAt(s, 15);
  for (let t = 0, n = 0; t <= len; t += 5, n++) { const x = x0 + ex * t, z = z0 + ez * t, dx = x - c0.x, dz = z - c0.z, so = s + dx * d0.x + dz * d0.z, of = -dx * d0.z + dz * d0.x, cs = at(clamp(so, 0, LEN));
    let y = t < 12 ? c0.y + 0.27 : TH(x, z, so, of, cs.y) + 0.38; if (t >= 12 && t < 30) y = lerp(c0.y + 0.27, y, (t - 12) / 18);
    p.push(x - ez * w / 2, y, z + ex * w / 2, x + ez * w / 2, y, z - ex * w / 2); uv.push(0, t / 5, w / 5, t / 5); if (n) { const m = p.length / 3; ix.push(m - 4, m - 2, m - 3, m - 3, m - 2, m - 1); } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  const m = new T.Mesh(geo, paved ? MAT.road : MAT.shoulder); m.material.side = T.DoubleSide; m.receiveShadow = true; g.add(m);
}
const yieldTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#d0021b'; g.beginPath(); g.moveTo(4, 8); g.lineTo(124, 8); g.lineTo(64, 120); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(26, 20); g.lineTo(102, 20); g.lineTo(64, 92); g.closePath(); g.fill(); return ctex(c); })();
function yieldSign(x, y, z, ry) { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.4, 6), MAT.rail); p.position.y = 1.2; g.add(p);
  const b = new T.Mesh(new T.PlaneGeometry(1.0, 1.0), new T.MeshBasicMaterial({ map: yieldTex, transparent: true, alphaTest: 0.5, side: T.DoubleSide })); b.position.set(0, 2.3, 0.05); g.add(b); return g; }

// Start- und Zielbogen: zwei Masten, Banner mit Schachbrettrand, karierte Linie auf der Fahrbahn
function gantryTex(big, small, col) { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1024, 160);
  for (let x = 0; x < 1024; x += 20) for (let y of [0, 20, 120, 140]) { g.fillStyle = ((x / 20 + y / 20) % 2) ? '#111' : '#fff'; g.fillRect(x, y, 20, 20); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 64px Arial Black, Arial, sans-serif'; g.fillText(big, 512, 72); g.font = '700 26px Arial, sans-serif'; g.fillText(small, 512, 106); return ctex(c); }
const CHECK = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d'); for (let x = 0; x < 64; x += 8) for (let y = 0; y < 16; y += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x, y, 8, 8); } const t = ctex(c); t.magFilter = T.NearestFilter; return t; })();
function gantry(s, big, small, col) {
  const c = at(s), d = dirAt(s, 10), g = new T.Group(); g.position.set(c.x, c.y, c.z); g.rotation.y = Math.atan2(d.x, d.z);
  for (const sd of [-6.2, 6.2]) { const p = new T.Mesh(new T.CylinderGeometry(0.22, 0.26, 6.6, 10), lam(0xf2f2f2)); p.position.set(sd, 3.3, 0); p.castShadow = true; g.add(p); }
  const ban = new T.Mesh(new T.BoxGeometry(12.6, 1.6, 0.25), [lam(0x222222), lam(0x222222), lam(0x222222), lam(0x222222), new T.MeshBasicMaterial({ map: gantryTex(big, small, col) }), new T.MeshBasicMaterial({ map: gantryTex(big, small, col) })]);
  ban.position.set(0, 6.0, 0); ban.castShadow = true; g.add(ban);
  const ln = new T.Mesh(new T.PlaneGeometry(6.8, 1.2).rotateX(-Math.PI / 2), lam(0xffffff, { map: CHECK })); ln.position.set(0, 0.33, 0); ln.receiveShadow = true; g.add(ln);
  return g;
}

// Kirche mit Zwiebelturm (Schiff, Turm, Zwiebel, Spitze)
function church(x, y, z, r, k) {
  k = k || 1; const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r;
  const nave = new T.Mesh(G.box, MAT.white); nave.scale.set(11 * k, 10 * k, 24 * k); nave.position.z = 8 * k; g.add(nave);
  const nr = new T.Mesh(G.roof, MAT.roofRed); nr.scale.set(11.6 * k, 5 * k, 25 * k); nr.rotation.y = Math.PI / 2; nr.position.set(0, 10 * k, 8 * k); nr.scale.set(25 * k, 5 * k, 11.6 * k); g.add(nr);
  const tw = new T.Mesh(G.box, MAT.white); tw.scale.set(6 * k, 26 * k, 6 * k); g.add(tw);
  const fd = new T.Mesh(G.box, lam(0x9b968b)); fd.scale.set(12 * k, 4, 30 * k); fd.position.set(0, -4, 6 * k); g.add(fd);
  const on = new T.Mesh(new T.SphereGeometry(3.6 * k, 12, 10), MAT.onion); on.scale.set(1, 1.25, 1); on.position.y = 29.5 * k; g.add(on);
  const sp = new T.Mesh(G.cone, MAT.onion); sp.scale.set(1.2 * k, 6 * k, 1.2 * k); sp.position.y = 33 * k; g.add(sp);
  return g;
}

// ---------- Abschnitt (Chunk) um die aktuelle Position ----------
const OFF = [-2400, -1700, -1150, -800, -560, -390, -270, -185, -125, -85, -58, -38, -24, -14, -8, -4.5, 0, 4.5, 8, 14, 24, 38, 58, 85, 125, 185, 270, 390, 560, 800, 1150, 1700, 2400];
let chunk = null, chunkS = -1e9, farY = 500;
const TM = { s0: 0, rows: 0, H: null, RS: 12 }; // Höhen des aktuellen Geländenetzes
function hMesh(si, off) { if (!TM.H) return null; const r = (si - TM.s0) / TM.RS; if (r < 0 || r > TM.rows - 1 || Math.abs(off) >= 2400) return null; let i0 = Math.min(TM.rows - 2, Math.floor(r)); const fr = r - i0;
  let k = 0; while (k < OFF.length - 2 && OFF[k + 1] < off) k++; const fk = clamp((off - OFF[k]) / (OFF[k + 1] - OFF[k]), 0, 1), n = OFF.length, H = TM.H;
  const h00 = H[i0 * n + k], h01 = H[i0 * n + k + 1], h10 = H[(i0 + 1) * n + k], h11 = H[(i0 + 1) * n + k + 1];
  return fk + fr <= 1 ? h00 + fk * (h01 - h00) + fr * (h10 - h00) : h11 + (1 - fk) * (h10 - h11) + (1 - fr) * (h01 - h11); }
// Raster über die Dreiecke des sichtbaren Geländes (Zellen 25 m): exakte Bodenhöhe an jeder Position
const GR = { cells: new Map(), P: null, I: null }, GC = 25, gkey = (i, j) => i * 100003 + j;
function* buildGroundGrid(P, I) { const cells = new Map();
  for (let t = 0; t < I.length; t += 3) { if (t % 6000 === 5997) yield; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const x0 = Math.floor(Math.min(P[a], P[b], P[c]) / GC), x1 = Math.floor(Math.max(P[a], P[b], P[c]) / GC), z0 = Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) / GC), z1 = Math.floor(Math.max(P[a + 2], P[b + 2], P[c + 2]) / GC);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 600) continue;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = gkey(i, j); let L = cells.get(k); if (!L) cells.set(k, L = []); L.push(t); } }
  GR.cells = cells; GR.P = P; GR.I = I; }
function groundAt(x, z) { const L = GR.cells.get(gkey(Math.floor(x / GC), Math.floor(z / GC))); if (!L) return null; const P = GR.P, I = GR.I;
  for (const t of L) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x1 = P[a], z1 = P[a + 2], x2 = P[b], z2 = P[b + 2], x3 = P[c], z3 = P[c + 2];
    const d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-9) continue; const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / d, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / d, l3 = 1 - l1 - l2;
    if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * P[a + 1] + l2 * P[b + 1] + l3 * P[c + 1]; } return null; }
// Bodenhöhe für Objekte: zuerst das sichtbare Netz an der echten Position, sonst Netz nach Parametern, sonst Formel
function lotH(x, z, r) { const hs = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]].map(([a, b]) => groundAt(x + a, z + b)).filter(v => v != null); return hs.length >= 6 && Math.max(...hs) - Math.min(...hs) < 2.6 ? Math.max(...hs) : null; }
const flatEnough = (x, z, r) => lotH(x, z, r) != null;
function TH(x, z, si, off, ry) { const g = groundAt(x, z); if (g != null) return g; const h = hMesh(si, off); return h == null ? terrainH(x, z, si, off, ry) : h; }
const C = { meadow: [0xffffff, 0xeef5e0, 0xe2ecd2, 0xf7f3dc], field: [0xffe9a0, 0xc9a07a, 0xe7f2b0, 0xd2dc98], forest: 0x86977a, moor: 0xd2c9a0, town: 0xc7c2b8, shore: 0xe6d8a8, deep: 0x6f8f9c };
function groundColor(x, z, s, off, h) {
  const km = s / 1000, zn = zoneAt(km), tw = townAt(km), lakeNear = LK.find(L => inBox(L.box, x, z) && polyDist(L.p, x, z) < 25);
  if (lakeNear && h < lakeNear.level + 0.8) return C.shore;
  if (RV.some(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 3)) return C.deep;
  const fm = fbm(x / 700, z / 700); if (fm > 0.66 - zn.forest * 0.32 && Math.abs(off) > 10) return C.forest;
  if (tw && tw.type === 'stadt' && Math.abs(off) < 300 && hash(Math.floor(x / 40), Math.floor(z / 40)) < 0.7) return C.town;
  if (zn.kind === 'moor' && fbm(x / 300 + 4, z / 300) > 0.64) return C.moor;
  const f = hash(Math.floor((x + z * 0.35) / 170), Math.floor((z - x * 0.35) / 120));
  return f < 0.74 ? C.meadow[Math.floor(f * 5.4) % 4] : C.field[Math.floor(f * 40) % 4];
}
function disposeGroup(g) { g.traverse(o => { if (o.geometry && o.geometry !== G.box && o.geometry !== G.roof && o.geometry !== G.cone && o.geometry !== G.ico && o.geometry !== G.cylX && !Object.values(TREE).includes(o.geometry) && !Object.values(TPL).some(t => t.geo === o.geometry)) o.geometry.dispose(); }); }

// Abschnitt als Generator: baut in kleinen Schritten (yield), damit er im Hintergrund über viele Bilder verteilt entstehen kann
function* chunkGen(s) {
  const chunk = new T.Group(), c0 = at(s);
  const s0 = Math.max(0, s - 700), s1 = Math.min(LEN, s + 3400), RS = 12;
  // ferner Boden: an Seen auf Seehöhe, sonst etwas unter der Straße
  const lakeClose = LK.filter(L => polyDist(L.p, c0.x, c0.z) < 7000); let minY = 1e9; for (let si = Math.max(0, s - 800); si <= Math.min(LEN, s + 3600); si += 50) minY = Math.min(minY, at(si).y); const farY = Math.min(minY - 30, ...lakeClose.map(L => L.level - 2.5)), lakeVis = LK.map(L => polyDist(L.p, c0.x, c0.z) < 4000 || c0.y > L.level + 10);
  yield;
  // Gelände
  const rows = Math.floor((s1 - s0) / RS) + 1, cols = OFF.length, pos = new Float32Array(rows * cols * 3), clr = new Float32Array(rows * cols * 3), idx = [];
  // Gegen Falten in engen Kurven: jede Spalte muss vorwärts laufen und darf nicht über einen anderen Teil der Straße geraten
  const pvx = new Float64Array(cols), pvz = new Float64Array(cols);
  for (let r = 0; r < rows; r++) {
    if ((r & 7) === 7) yield;
    const si = s0 + r * RS, c = at(si);
    for (let k = 0; k < cols; k++) {
      const off = OFF[k], d = dirAt(si, Math.min(450, Math.abs(off) * 0.5 + 6)); let x = c.x - d.z * off, z = c.z + d.x * off;
      if (Math.abs(off) >= 8 && Math.abs(off) < 2400) {
        if (r > 0) { const t = (x - pvx[k]) * d.x + (z - pvz[k]) * d.z; if (t < 0.5) { x = pvx[k] + d.x * 0.5; z = pvz[k] + d.z * 0.5; } }
        if (r > 0) { const lim = Math.min(Math.abs(off) * 0.6 - 2, 350), l2 = lim * lim; let hit = false; for (let q = Math.max(0, s0 - 900); q <= Math.min(LEN, s1 + 900); q += 20) { const p = SAMP[Math.round(q / 10)]; if (!p) continue; if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < l2) { hit = true; break; } }
          if (hit) { x = pvx[k]; z = pvz[k]; } }
      }
      pvx[k] = x; pvz[k] = z;
      let h = Math.abs(off) >= 2400 ? farY : terrainH(x, z, si, off, c.y);
      const i3 = (r * cols + k) * 3; pos[i3] = x; pos[i3 + 1] = h; pos[i3 + 2] = z;
      col.set(groundColor(x, z, si, off, h)).convertSRGBToLinear(); const v = 0.92 + hash(Math.round(x / 9), Math.round(z / 9)) * 0.12; clr[i3] = col.r * v; clr[i3 + 1] = col.g * v; clr[i3 + 2] = col.b * v;
    }
  }
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) { const a = r * cols + k, b = a + 1, c = a + cols, d = c + 1; idx.push(a, b, c, b, d, c); }
  const uv = new Float32Array(rows * cols * 2); for (let i = 0; i < rows * cols; i++) { uv[i * 2] = pos[i * 3] / 7; uv[i * 2 + 1] = pos[i * 3 + 2] / 7; }
  TM.s0 = s0; TM.rows = rows; TM.RS = RS; TM.H = new Float32Array(rows * cols); for (let i = 0; i < rows * cols; i++) TM.H[i] = pos[i * 3 + 1];
  yield;
  yield* buildGroundGrid(pos, idx);
  yield;
  // Liegt ein Geländedreieck einer anderen Reihe über der Straße (Route kommt sich selbst nahe), wird es unter die Fahrbahn gezogen
  for (let pass = 0, ny = 0; pass < 2; pass++) { let changed = false;
    for (let si = s0; si <= s1; si += 4) { if (++ny % 120 === 0) yield; const c = at(si), d = dirAt(si), rowE = (si - s0) / RS;
      for (const o of [-5, -2.5, 0, 2.5, 5]) { const x = c.x - d.z * o, z = c.z + d.x * o, L = GR.cells.get(gkey(Math.floor(x / GC), Math.floor(z / GC))); if (!L) continue;
        for (const t of L) { const row = Math.floor(idx[t] / cols); if (Math.abs(row - rowE) < 4) continue; const a = idx[t] * 3, b = idx[t + 1] * 3, e = idx[t + 2] * 3;
          const x1 = pos[a], z1 = pos[a + 2], x2 = pos[b], z2 = pos[b + 2], x3 = pos[e], z3 = pos[e + 2], dn = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(dn) < 1e-9) continue;
          const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / dn, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / dn; if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
          for (const v of [a, b, e]) if (pos[v + 1] > c.y - 1.5) { pos[v + 1] = c.y - 1.5; changed = true; } } } }
    if (!changed) break; yield; }
  yield;
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('color', new T.BufferAttribute(clr, 3)); tg.setAttribute('uv', new T.BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
  const tm = new T.Mesh(tg, MAT.terrain); tm.receiveShadow = true; chunk.add(tm);
  yield;
  // Straße mit Randlinien und Mittelstreifen, Brücken über Flüsse
  const strip = (w0, w1, dy, step, keep) => { const p = [], ix = [], uv = []; let n = 0; for (let si = s0; si <= s1; si += step) { const c = at(si), d = dirAt(si); if (keep && !keep(si)) { n = 0; continue; }
      p.push(c.x - d.z * w0, c.y + dy, c.z + d.x * w0, c.x - d.z * w1, c.y + dy, c.z + d.x * w1); uv.push(0, si / 5, (w1 - w0) / 5, si / 5); const m = p.length / 3; if (n > 0) ix.push(m - 4, m - 3, m - 2, m - 3, m - 1, m - 2); n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  yield;
  const rd = new T.Mesh(strip(-3.4, 3.4, 0.28, 4, si => !RBS.some(r => Math.abs(si - r.s) < r.R + 3)), MAT.road); rd.receiveShadow = true; chunk.add(rd);
  for (const [a, b] of [[-4.4, -3.4], [3.4, 4.4]]) { const sh = new T.Mesh(strip(a, b, 0.2, 4, si => !townAt(si / 1000) && !onBridge(si) && !RBS.some(r => Math.abs(si - r.s) < r.R + 6)), MAT.shoulder); sh.receiveShadow = true; chunk.add(sh); yield; }
  for (const [a, b] of [[-6.2, -3.4], [3.4, 6.2]]) { const sw = new T.Mesh(strip(a, b, 0.42, 4, si => !!townAt(si / 1000) && !onBridge(si) && !RBS.some(r => Math.abs(si - r.s) < r.R + 6)), lam(0xb9b5ac, { map: TEX.gravel })); sw.receiveShadow = true; chunk.add(sw); yield; }
  yield;
  const lampP = [], lampH = [], poles = [], wires = [];
  for (let si = Math.ceil(s0 / 32) * 32; si < s1; si += 32) { if (!townAt(si / 1000)) continue; const c = at(si), d = dirAt(si), sd = (Math.round(si / 32) % 2 ? 1 : -1) * 5.8, x = c.x - d.z * sd, z = c.z + d.x * sd;
    if (roadNear(x, z, 4.8)) continue; // in engen Kurven läge die Laterne auf der Fahrbahn
    lampP.push({ x, y: c.y, z, sx: 0.14, sy: 6, sz: 0.14, c: 0x3a3f46 }); lampH.push({ x: x + d.z * Math.sign(sd) * 0.9, y: c.y + 5.9, z: z - d.x * Math.sign(sd) * 0.9, r: Math.atan2(d.x, d.z), sx: 0.4, sy: 0.18, sz: 1.6, c: 0x3a3f46 }); }
  let lastTop = null;
  for (let si = Math.ceil(s0 / 45) * 45; si < s1; si += 45) { const tw = townAt(si / 1000); const c = at(si), d = dirAt(si); if (tw || onBridge(si) || rbAt(si) || nearSide(c.x - d.z * 9, c.z + d.x * 9, 2) || riverAt(c.x - d.z * 9, c.z + d.x * 9)) { lastTop = null; continue; } const x = c.x - d.z * 9, z = c.z + d.x * 9, h = TH(x, z, si, 9, c.y);
    poles.push({ x, y: h - 0.3, z, sx: 0.22, sy: 8.5, sz: 0.22, c: 0x6b5236 }); const top = [x, h + 8, z]; if (lastTop) wires.push(lastTop[0], lastTop[1], lastTop[2], top[0], top[1], top[2], lastTop[0], lastTop[1] - 0.6, lastTop[2], top[0], top[1] - 0.6, top[2]); lastTop = top; }
  if (lampP.length) { chunk.add(instanced(G.box, lam(0xffffff), lampP)); chunk.add(instanced(G.box, lam(0xffffff), lampH, false)); }
  if (poles.length) { chunk.add(instanced(G.box, lam(0xffffff), poles)); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); chunk.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x2a2a2a }))); }
  const posts = [], bands = [], refl = [];
  for (let si = Math.ceil(s0 / 50) * 50; si < s1; si += 50) { if (townAt(si / 1000)) continue; const c = at(si), d = dirAt(si), ry = Math.atan2(d.x, d.z); if (onBridge(si) || rbAt(si) || JUNCS.some(j => Math.abs(si - j.s) < 12)) continue;
    for (const sd of [-5, 5]) { const x = c.x - d.z * sd, z = c.z + d.x * sd; posts.push({ x, y: c.y, z, r: ry, sx: 0.14, sy: 1.15, sz: 0.14 }); bands.push({ x, y: c.y + 0.8, z, r: ry, sx: 0.15, sy: 0.24, sz: 0.15 }); refl.push({ x: x - d.x * 0.08, y: c.y + 0.86, z: z - d.z * 0.08, r: ry, sx: 0.08, sy: 0.12, sz: 0.02 }); } }
  if (posts.length) { chunk.add(instanced(G.box, MAT.post, posts)); chunk.add(instanced(G.box, MAT.postBand, bands, false)); chunk.add(instanced(G.box, MAT.refl, refl, false)); }
  const noRb = si => !RBS.some(r => Math.abs(si - r.s) < r.R + 5), noJ = si => !JUNCS.some(j => Math.abs(si - j.s) < j.w / 2 + 1.5);
  chunk.add(new T.Mesh(strip(-3.15, -3.0, 0.31, 4, si => noRb(si) && (noJ(si) || !JUNCS.some(j => Math.abs(si - j.s) < j.w / 2 + 1.5 && j.sg < 0))), MAT.line));
  chunk.add(new T.Mesh(strip(3.0, 3.15, 0.31, 4, si => noRb(si) && (noJ(si) || !JUNCS.some(j => Math.abs(si - j.s) < j.w / 2 + 1.5 && j.sg > 0))), MAT.line));
  chunk.add(new T.Mesh(strip(-0.07, 0.07, 0.31, 2, si => (si % 12) < 5.5 && noRb(si)), MAT.line));
  yield;
  // Kreisverkehre: Ring, Mittelinsel mit Baum und Blumen, Randlinien, zwei Seitenarme
  RBS.forEach(r => { if (r.s < s0 - 60 || r.s > s1 + 60) return; const y = r.c.y + 0.29, R = r.R;
    const ring = new T.Mesh(new T.RingGeometry(R - 4.4, R + 4.4, 56, 1).rotateX(-Math.PI / 2), MAT.road); ring.position.set(r.c.x, y, r.c.z); ring.receiveShadow = true; chunk.add(ring);
    for (const rr2 of [R - 4.1, R + 4.1]) { const ln = new T.Mesh(new T.RingGeometry(rr2 - 0.08, rr2 + 0.08, 64, 1).rotateX(-Math.PI / 2), MAT.line); ln.position.set(r.c.x, y + 0.02, r.c.z); chunk.add(ln); }
    const isl = new T.Mesh(new T.CylinderGeometry(R - 4.4, R - 4.3, 0.6, 40), lam(0x5f9a3e, { map: TEX.grass })); isl.position.set(r.c.x, y + 0.05, r.c.z); isl.receiveShadow = true; chunk.add(isl);
    const curb = new T.Mesh(new T.TorusGeometry(R - 4.4, 0.18, 6, 48).rotateX(Math.PI / 2), MAT.post); curb.position.set(r.c.x, y + 0.25, r.c.z); chunk.add(curb);
    const fl = new T.Mesh(new T.TorusGeometry(R - 6.5, 0.6, 6, 40).rotateX(Math.PI / 2), lam(0xd8263c)); fl.position.set(r.c.x, y + 0.5, r.c.z); chunk.add(fl);
    addTrees(chunk, [{ x: r.c.x, y: y + 0.3, z: r.c.z, r: 0, sx: 12, sy: 13, sz: 12, c: 0xffffff }], 'leaf');
    for (const sg of [-1, 1]) { const ex = -r.d.z * sg, ez = r.d.x * sg; sideRoad(chunk, r.c.x + ex * (R + 3.5), r.c.z + ez * (R + 3.5), ex, ez, 180, 6, r.s, true); } });
  // Einmündungen: Nebenstraße, Haltelinie, Vorfahrt-gewähren-Schild
  JUNCS.forEach(j => { if (j.s < s0 - 40 || j.s > s1 + 40) return; sideRoad(chunk, j.p0[0], j.p0[1], j.ex, j.ez, j.len - 3.4, j.w, j.s, j.town);
    const lx = j.c.x + j.ex * 6.5, lz = j.c.z + j.ez * 6.5, ln = new T.Mesh(G.box, MAT.line); ln.scale.set(j.w * 0.5, 0.05, 0.4); ln.rotation.y = Math.atan2(j.ex, j.ez) + Math.PI / 2; ln.position.set(lx - j.ez * j.w * 0.25 * j.sg, j.c.y + 0.33, lz + j.ex * j.w * 0.25 * j.sg); chunk.add(ln);
    const sx = j.c.x + j.ex * 8 + j.ez * (j.w / 2 + 1.2) * j.sg, sz = j.c.z + j.ez * 8 - j.ex * (j.w / 2 + 1.2) * j.sg; chunk.add(yieldSign(sx, TH(sx, sz, j.s, 8 * j.sg, j.c.y), sz, Math.atan2(-j.ex, -j.ez))); });
  yield;
  const rails = [], piers = [];
  const deck = [];
  for (let si = s0; si <= s1; si += 3) { const B = bridgeAt(si); if (!B) continue; const c = at(si), d = dirAt(si), ry = Math.atan2(d.x, d.z);
    deck.push({ x: c.x, y: c.y - 1.3, z: c.z, r: ry, sx: 10.4, sy: 1.55, sz: 3.2, c: 0xa7a59d });
    for (const sd of [-4.9, 4.9]) { rails.push({ x: c.x - d.z * sd, y: c.y + 0.25, z: c.z + d.x * sd, r: ry, sx: 0.45, sy: 0.55, sz: 3.1, c: 0xc9c6bd }); rails.push({ x: c.x - d.z * sd, y: c.y + 1.15, z: c.z + d.x * sd, r: ry, sx: 0.12, sy: 0.12, sz: 3.1, c: 0x6f7780 }); }
    if (Math.round(si) % 27 < 3 && si > B.a + 10 && si < B.b - 10) piers.push({ x: c.x, y: B.R.level - 4, z: c.z, r: ry, sx: 7.5, sy: c.y - B.R.level + 2.7, sz: 2.4, c: 0x9a9a92 }); }
  if (deck.length) { chunk.add(instanced(G.box, MAT.bridge, deck)); chunk.add(instanced(G.box, MAT.rail, rails)); if (piers.length) chunk.add(instanced(G.box, MAT.bridge, piers)); }
  // Flüsse als Wasserband
  RV.forEach(R => { if (lineDist(R.l, c0.x, c0.z) > 4500) return; const p = [], ix = []; for (let i = 0; i < R.l.length; i++) { const a = R.l[Math.max(0, i - 1)], b = R.l[Math.min(R.l.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const nx = -dz / l * R.w / 2, nz = dx / l * R.w / 2; p.push(R.l[i][0] + nx, R.level, R.l[i][1] + nz, R.l[i][0] - nx, R.level, R.l[i][1] - nz); if (i) { const m = p.length / 3; ix.push(m - 4, m - 3, m - 2, m - 3, m - 1, m - 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, MAT.water); m.material.side = T.DoubleSide; chunk.add(m); });
  yield;
  // Bäume
  const spruce = [], leaf = [], trunk = [], trees2 = []; seed = Math.floor(s0 / 9) + 7;
  for (let si = s0, it = 0; si <= s1; si += 9, it++) {
    if (it % 40 === 39) yield;
    const c = at(si), km = si / 1000, zn = zoneAt(km), tw = townAt(km);
    for (let k = 0; k < 14; k++) {
      const u = rnd() * 2 - 1, off = Math.sign(u) * (16 + Math.pow(Math.abs(u), 1.6) * 900), d = dirAt(si, Math.min(450, Math.abs(off) * 0.5 + 6)), x = c.x - d.z * off + (rnd() - 0.5) * 9, z = c.z + d.x * off + (rnd() - 0.5) * 9;
      if (tw && Math.abs(off) < (tw.type === 'stadt' ? 400 : 140)) continue;
      const fm = fbm(x / 700, z / 700), inF = fm > 0.66 - zn.forest * 0.32; if (!inF && rnd() > 0.035) continue; if (inWater(x, z) || nearSide(x, z, 3) || nearRb(x, z, 2) || roadNear(x, z, 12.5)) continue; // Kronen ragen nicht über die Fahrbahn
      const h = TH(x, z, si, off, c.y), sp = rnd() < (zn.kind === 'moor' ? 0.5 : 0.72);
      if (sp) { const ht = 14 + rnd() * 14; spruce.push({ x, y: h - 0.4, z, r: rnd() * 6.3, sx: ht * 0.5, sy: ht, sz: ht * 0.5, c: TINT[Math.floor(rnd() * TINT.length)] }); }
      else { const ht = 9 + rnd() * 7; trees2.push({ x, y: h - 0.3, z, r: rnd() * 6.3, sx: ht * 0.85, sy: ht, sz: ht * 0.85, c: TINT[Math.floor(rnd() * TINT.length)] }); }
    }
  }
  for (let si = s0; si <= s1; si += 7) { const c = at(si), km = si / 1000; if (townAt(km)) continue; if (fbm(c.x / 260 + 3, c.z / 260) < 0.52) continue; seed = Math.floor(si) * 3 + 1;
    for (const sd of [-1, 1]) { if (rnd() < 0.35) continue; const off = sd * (7 + rnd() * 5), d = dirAt(si), x = c.x - d.z * off, z = c.z + d.x * off, r = 1.1 + rnd() * 1.4; if (inWater(x, z) || nearSide(x, z, 2) || nearRb(x, z, 3) || roadNear(x, z, 5 + r * 2)) continue; leaf.push({ x, y: TH(x, z, si, off, c.y) + r * 0.6, z, sx: r * 1.3, sy: r, sz: r * 1.3, r: rnd() * 6, c: [0x3f6a2c, 0x4d7a33, 0x587f35][Math.floor(rnd() * 3)] }); } }
  addTrees(chunk, spruce, 'spruce'); addTrees(chunk, trees2, 'leaf'); addTrees(chunk, leaf.map(b => ({ ...b, c: 0xffffff })), 'bush');
  yield;
  // Grasbüschel am Straßenrand (nah am Fahrer, keine Schatten)
  const tufts = []; seed = Math.floor(s0) * 5 + 3;
  for (let si = s0, it = 0; si <= Math.min(s1, s0 + 3200); si += 1.7, it++) { if (it % 300 === 299) yield; const c = at(si), d = dirAt(si), tw = townAt(si / 1000); if (onBridge(si) || rbAt(si)) continue;
    for (let k = 0; k < 6; k++) { const sd = k % 2 ? 1 : -1, off = sd * (4.7 + Math.pow(rnd(), 1.7) * 30); if (tw && Math.abs(off) < 9) continue; const x = c.x - d.z * off + (rnd() - 0.5) * 1.5, z = c.z + d.x * off + (rnd() - 0.5) * 1.5; if (inWater(x, z) || nearSide(x, z, 0.5) || nearRb(x, z, 0) || roadNear(x, z, 5.4)) continue;
      const w = 0.7 + rnd() * 0.9; tufts.push({ x, y: TH(x, z, si, off, c.y) - 0.05, z, r: rnd() * 3.14, sx: w, sy: 0.6 + rnd() * 0.8, sz: w, c: [0xffffff, 0xeaf3d8, 0xf6f0c8, 0xdfe9c9][Math.floor(rnd() * 4)] }); } }
  if (tufts.length) chunk.add(instanced(TREE.tuft, MAT.tuft, tufts, false));
  yield;
  // Häuser: Orte an der Straße, verstreute Höfe dazwischen
  const houses = [], city = [], roofs = [], balc = [], flowers = [], barns = [], cows = [], cowHeads = [], cowLegs = [], bales = [], fences = [];
  const cars = { items: [] }; let shopK = Math.floor(s0 / 97);
  const ppl = { legs: [], body: [], head: [] }, ani = { box: [], ico: [] }, HT = {}; for (const k in TPL) HT[k] = [];
  const nearBridge = si => BRIDGES.some(b => si > b.a - 45 && si < b.b + 45);
  const place = (si, off, kind, front) => { if (nearBridge(si) || si > LEN - 25 || si < 0) return; const c = at(si), d = dirAt(si, 20), x = c.x - d.z * off, z = c.z + d.x * off; if (nearSide(x, z, 8) || nearRb(x, z, 8) || inWater(x, z) || RV.some(R => inBox(R.box, x, z) && lineDist(R.l, x, z) < R.w / 2 + 28)) return; if (roadNear(x, z, Math.min(Math.abs(off), 13) - 2)) return; const h = off === 0 ? c.y : TH(x, z, si, off, c.y), r = Math.atan2(d.x, d.z) + (front ? 0 : (rnd() < 0.3 && Math.abs(off) > 30 ? Math.PI / 2 : 0) + (kind === 'stadt' ? 0 : (rnd() - 0.5) * 0.35));
    const id = kind === 'stadt' ? (front ? (rnd() < 0.55 ? 'buerger' : 'buerger2') : (rnd() < 0.25 ? 'block' : rnd() < 0.5 ? 'buerger' : 'buerger2')) : (kind === 'hof' || rnd() < 0.62 ? (rnd() < 0.5 ? 'bauer' : 'bauer2') : 'efh'), ks = kind === 'stadt' ? 1 : 0.92 + rnd() * 0.14, hw = TPL[id].hw * ks;
    { const hd = TPL[id].d * ks / 2 + (id === 'efh' ? 7 : 0), cr = Math.cos(r), sr = Math.sin(r); const nx = Math.max(1, Math.ceil(hw / 2)), nz = Math.max(1, Math.ceil(hd / 2)); // Raster über die ganze Grundfläche (früher nur Ecken: lange Häuser ragten auf die Straße)
      for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { const ax = hw * i / nx, az = hd * j / nz, cx = x + ax * cr + az * sr, cz = z - ax * sr + az * cr; if (roadNear(cx, cz, 7)) return; } }
    if (front) { const dp = TPL[id].d * ks, tx = -Math.sign(off) * -d.z, tz = -Math.sign(off) * d.x; rnd(); // keine Läden mehr (Kevin, 07.12.2026: „keine Geschäfte“); Zufallsfolge bleibt gleich
      if (rnd() < 0 && !nearBridge(si)) car(cars, // keine parkenden Autos am Straßenrand (Kevin: „entferne alle Objekte auf der Straße“)
         c.x - d.z * Math.sign(off) * 4.6 + d.x * (rnd() - 0.5) * 6, c.y + 0.42, c.z + d.x * Math.sign(off) * 4.6 + d.z * (rnd() - 0.5) * 6, Math.atan2(d.x, d.z) + (off < 0 ? Math.PI : 0), CAR_COLS[Math.floor(rnd() * CAR_COLS.length)]); }
    HT[id].push({ x, y: h - 0.45, z, r, sx: ks, sy: kind === 'stadt' ? 0.9 + rnd() * 0.25 : ks, sz: ks, c: kind === 'stadt' ? PASTEL[Math.floor(rnd() * PASTEL.length)] : WALLW[Math.floor(rnd() * WALLW.length)] });
    if (kind !== 'stadt') { const w = hw * 2;
      if (kind === 'hof') { const bx = x + Math.cos(r) * (w / 2 + 10), bz = z - Math.sin(r) * (w / 2 + 10), bh = TH(bx, bz, si, off, c.y), bw = 16 + rnd() * 6, bd = 12 + rnd() * 3;
        barns.push({ x: bx, y: bh - 3.5, z: bz, r, sx: bw, sy: 10, sz: bd, c: rnd() < 0.5 ? 0x6b4a2e : 0x7d5a38 }); roofs.push({ x: bx, y: bh + 6.5, z: bz, r, sx: bw + 2, sy: 3.5, sz: bd + 2, c: rnd() < 0.5 ? 0x5b5f66 : 0x6d4330 });
        // Kühe auf der Weide hinter dem Hof (Fleckvieh, braun-weiß)
        const horses = rnd() < 0.2, n = (horses ? 2 : 4) + Math.floor(rnd() * (horses ? 3 : 6)), side = Math.sign(off) || 1;
        for (let k = 0; k < n; k++) { const co = off + side * (45 + rnd() * 70), cs = si + (rnd() - 0.5) * 90, cc = at(cs), cd = dirAt(cs, 20), cx = cc.x - cd.z * co, cz = cc.z + cd.x * co; if (inWater(cx, cz) || fbm(cx / 700, cz / 700) > 0.62) continue;
          const ch = TH(cx, cz, cs, co, cc.y), cr = rnd() * 6.28, sn = Math.sin(cr), cs2 = Math.cos(cr), colr = [0x8b5a2b, 0xf1ece0, 0x6e4526, 0xa06a3a][Math.floor(rnd() * 4)];
          if (k === 0) { const fo = off + side * 38; for (let fs = -60; fs <= 60; fs += 4) { const fc = at(si + fs), fd = dirAt(si + fs, 20), fx = fc.x - fd.z * fo, fz = fc.z + fd.x * fo; if (inWater(fx, fz)) continue; const fh = TH(fx, fz, si + fs, fo, fc.y); fences.push({ x: fx, y: fh - 0.2, z: fz, sx: 0.12, sy: 1.3, sz: 0.12, c: 0x7a5a3a }); fences.push({ x: fx, y: fh + 0.85, z: fz, r: Math.atan2(fd.x, fd.z), sx: 0.06, sy: 0.08, sz: 4, c: 0x8a6a48 }); } }
          if (horses) { beast(ani, 'pferd', cx, ch, cz, cr); continue; }
          cows.push({ x: cx, y: ch + 0.7, z: cz, r: cr, sx: 0.65, sy: 0.75, sz: 1.7, c: colr }); cowHeads.push({ x: cx + sn * 1.0, y: ch + 1.05, z: cz + cs2 * 1.0, r: cr, sx: 0.45, sy: 0.45, sz: 0.55, c: 0xf1ece0 });
          for (const lz of [-0.6, 0.6]) cowLegs.push({ x: cx + sn * lz, y: ch - 0.05, z: cz + cs2 * lz, r: cr, sx: 0.55, sy: 0.8, sz: 0.14, c: 0x3a2a1c }); } } } };
  for (const tw of TOWNS) { const a = Math.max(s0, tw.a * 1000), b = Math.min(s1, tw.b * 1000, LEN - 30); if (a >= b) continue; yield; seed = Math.floor(tw.a * 100);
    const step = tw.type === 'stadt' ? 15 : tw.type === 'ort' ? 19 : 24, depth = tw.type === 'stadt' ? 5 : tw.type === 'ort' ? 3 : 2, kind = tw.type === 'stadt' ? 'stadt' : 'dorf';
    for (let si = a, ny = 0; si < b; si += step) { if (++ny % 6 === 0) yield; for (let row = 0; row < depth; row++) for (const sd of [-1, 1]) { if (rnd() > (tw.type === 'dorf' ? 0.62 : 0.85)) continue; place(si + (rnd() - 0.5) * 6, sd * (row === 0 ? (tw.type === 'dorf' ? 18 + rnd() * 4 : 13.5) : 15 + row * 26 + rnd() * 5), row < 2 || tw.type !== 'stadt' ? kind : (rnd() < 0.7 ? 'stadt' : 'dorf'), row === 0 && tw.type !== 'dorf'); } }
    const ck = tw.church * 1000; if (ck > s0 && ck < s1) { const c = at(ck), d = dirAt(ck, 20), off = 34; const x = c.x - d.z * off, z = c.z + d.x * off; chunk.add(church(x, TH(x, z, ck, off, c.y) - 0.5, z, Math.atan2(d.x, d.z), tw.type === 'stadt' ? 1.5 : 1));
      if (tw.type !== 'stadt') { const mx = c.x + d.z * 16, mz = c.z - d.x * 16; maypole(chunk, mx, TH(mx, mz, ck, -16, c.y), mz); } }
    // (früher: Tankstelle vor dem Ort, Supermarkt am Ortsrand)
    if (false && tw.type !== 'dorf') { const gs = tw.a * 1000 - 260; // Tankstelle und Supermarkt entfallen (Kevin: „keine Geschäfte“) if (gs > s0 && gs < s1 && gs > 50) { const c = at(gs), d = dirAt(gs, 20), off = 24, x = c.x - d.z * off, z = c.z + d.x * off; if (!inWater(x, z) && flatEnough(x, z, 18)) gasStation(chunk, x, lotH(x, z, 18) + 0.05, z, Math.atan2(d.x, d.z) + Math.PI / 2, cars); }
      const sm = Math.min(tw.b * 1000, LEN) - 300; if (sm > s0 && sm < s1) { const c = at(sm), d = dirAt(sm, 20), off = -42, x = c.x - d.z * off, z = c.z + d.x * off; if (!inWater(x, z) && flatEnough(x, z, 30)) supermarket(chunk, x, lotH(x, z, 30) + 0.05, z, Math.atan2(d.x, d.z) - Math.PI / 2, cars, Math.floor(sm)); } } }
  if (s0 <= 20) chunk.add(gantry(18, 'START', 'Etappe ' + (CUR + 1) + ' · ' + STAGE.from + ' → ' + STAGE.to, '#1b8fb8'));
  if (s1 >= LEN - 20) chunk.add(gantry(LEN - 12, 'ZIEL', STAGE.to + ' · Etappe ' + (CUR + 1) + ' geschafft', '#d0021b'));
  TOWNS.forEach(tw => { const a = tw.a * 1000 - 40, b = tw.b * 1000 + 40; if (tw.a > 0 && a > s0 && a < s1) chunk.add(townSign(tw, a, false)); if (b > s0 && b < s1 && b < LEN) chunk.add(townSign(tw, b, true)); });
  for (let si = Math.ceil(s0 / 280) * 280; si < s1; si += 280) { seed = si; if (townAt(si / 1000) || rnd() > 0.45) continue; const off = (rnd() < 0.5 ? -1 : 1) * (50 + rnd() * 380); place(si, off, 'hof'); if (rnd() < 0.4) place(si + 30, off + 26 * Math.sign(off), 'dorf'); }
  yield;
  // Siloballen auf den Feldern (weiß in Folie oder Stroh)
  for (let si = Math.ceil(s0 / 120) * 120; si < s1; si += 120) { seed = si * 7 + 3; if (townAt(si / 1000) || rnd() > 0.5) continue; const off = (rnd() < 0.5 ? -1 : 1) * (25 + rnd() * 180), c = at(si), d = dirAt(si, 20), x = c.x - d.z * off, z = c.z + d.x * off;
    const f = hash(Math.floor((x + z * 0.35) / 170), Math.floor((z - x * 0.35) / 120)); if (f < 0.74 || inWater(x, z) || fbm(x / 700, z / 700) > 0.6) continue; const white = rnd() < 0.6, n = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) { const bx = x + (rnd() - 0.5) * 30, bz = z + (rnd() - 0.5) * 30; bales.push({ x: bx, y: TH(bx, bz, si, off, c.y) + 0.65, z: bz, r: rnd() * 6, sx: 0.65, sy: 0.65, sz: 0.65, c: white ? 0xf3f3ee : 0xd6b866 }); } }
  if (houses.length) chunk.add(instanced(G.box, MAT_HOUSE, houses)); if (city.length) chunk.add(instanced(G.box, MAT_CITY, city));
  if (roofs.length) chunk.add(instanced(G.roof, lam(0xffffff), roofs)); if (balc.length) chunk.add(instanced(G.box, lam(0xffffff), balc));
  for (const k in TPL) if (HT[k].length) chunk.add(instanced(TPL[k].geo, MAT.treeV, HT[k]));
  if (flowers.length) chunk.add(instanced(G.box, lam(0xffffff), flowers, false)); if (barns.length) chunk.add(instanced(G.box, lam(0xffffff, { map: TEX.gravel }), barns));
  if (cows.length) { chunk.add(instanced(G.box, lam(0xffffff), cows)); chunk.add(instanced(G.box, lam(0xffffff), cowHeads)); chunk.add(instanced(G.box, lam(0xffffff), cowLegs, false)); }
  if (bales.length) chunk.add(instanced(G.cylX, lam(0xffffff), bales));
  yield;
  // Menschen auf den Gehwegen (selten), manche mit Hund
  for (let si = Math.ceil(s0 / 23) * 23; si < s1; si += 23) { const tw = townAt(si / 1000); if (!tw || nearBridge(si)) continue; seed = Math.floor(si) * 11 + 5; if (rnd() > (tw.type === 'stadt' ? 0.33 : 0.18)) continue;
    const c = at(si), d = dirAt(si), sd = (rnd() < 0.5 ? -1 : 1) * (5.6 + rnd() * 0.5), x = c.x - d.z * sd, z = c.z + d.x * sd, r = Math.atan2(d.x, d.z) + (rnd() < 0.5 ? 0 : Math.PI);
    person(ppl, x, c.y + 0.42, z, r); if (rnd() < 0.3) person(ppl, x + d.x * 0.7, c.y + 0.42, z + d.z * 0.7, r); else if (rnd() < 0.25) dog(ppl, x + d.x * 1.3 - d.z * Math.sign(sd) * 0.4, c.y + 0.42, z + d.z * 1.3 + d.x * Math.sign(sd) * 0.4, r); }
  // Spaziergänger am Straßenrand draußen (sehr selten), Schafherden, Rehe am Waldrand
  for (let si = Math.ceil(s0 / 400) * 400; si < s1; si += 400) { if (townAt(si / 1000) || nearBridge(si)) continue; seed = Math.floor(si) * 13 + 9; const c = at(si), d = dirAt(si, 20), u = rnd();
    if (u < 0.22) { const sd = 6.5, x = c.x - d.z * sd, z = c.z + d.x * sd, r = Math.atan2(d.x, d.z) + Math.PI; person(ppl, x, TH(x, z, si, sd, c.y), z, r); if (rnd() < 0.6) dog(ppl, x - d.x * 1.4, TH(x, z, si, sd, c.y), z - d.z * 1.4, r); }
    else if (u < 0.32) { const off = (rnd() < 0.5 ? -1 : 1) * (60 + rnd() * 150); for (let k = 0; k < 12; k++) { const o2 = off + (rnd() - 0.5) * 40, s2 = si + (rnd() - 0.5) * 50, cc = at(s2), cd = dirAt(s2, 20), x = cc.x - cd.z * o2, z = cc.z + cd.x * o2; if (inWater(x, z) || fbm(x / 700, z / 700) > 0.6) continue; beast(ani, 'schaf', x, TH(x, z, s2, o2, cc.y), z, rnd() * 6.3); } }
    else if (u < 0.4) { for (let tries = 0; tries < 25; tries++) { const off = (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 260), x = c.x - d.z * off, z = c.z + d.x * off, fm = fbm(x / 700, z / 700), zn = zoneAt(si / 1000), edge = 0.66 - zn.forest * 0.32; if (fm < edge - 0.05 || fm > edge || inWater(x, z)) continue;
        const n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) beast(ani, 'reh', x + (rnd() - 0.5) * 8, TH(x, z, si, off, c.y), z + (rnd() - 0.5) * 8, rnd() * 6.3); break; } } }
  if (ppl.body.length) { chunk.add(instanced(G.box, lam(0xffffff), ppl.legs)); chunk.add(instanced(G.box, lam(0xffffff), ppl.body)); chunk.add(instanced(G.ico, lam(0xffffff), ppl.head, false)); }
  if (ani.box.length) chunk.add(instanced(G.box, lam(0xffffff), ani.box)); if (ani.ico.length) chunk.add(instanced(G.ico, lam(0xffffff), ani.ico));
  if (fences.length) chunk.add(instanced(G.box, lam(0xffffff), fences, false));
  addCars(chunk, cars);
  return { g: chunk, s, O: { x: c0.x, z: c0.z }, farY, lakeVis, c0 };
}
// Fertigen Abschnitt einsetzen: alten entfernen, Ursprung verschieben, Kamera mitverschieben (kein Wegrutschen)
function swapChunk(res) {
  // Alten Abschnitt erst nach ein paar Bildern freigeben: sonst verwirft three.js die gemeinsamen Shader und muss sie neu übersetzen (Ruckler)
  if (chunk) { const old = chunk; world.remove(old); setTimeout(() => disposeGroup(old), 1500); }
  const dx = O.x - res.O.x, dz = O.z - res.O.z; camPos.x += dx; camPos.z += dz; camLook.x += dx; camLook.z += dz;
  chunk = res.g; chunkS = res.s; O = res.O; world.position.set(-O.x, 0, -O.z); farY = res.farY;
  LK.forEach((L, i) => { if (L.mesh) L.mesh.visible = res.lakeVis[i]; if (L.extra) L.extra.visible = res.lakeVis[i]; });
  staticG.getObjectByName('far').position.set(res.c0.x, farY, res.c0.z); world.add(chunk);
}
// Sofort bauen (Start, Sprung): laufenden Hintergrundbau verwerfen
let job = null, ready = null; const CS = { swaps: 0, sync: 0 }; // Zähler für Tests
function buildChunk(s) { CS.sync++; job = null; ready = null; const g = chunkGen(s); let r; do { r = g.next(); } while (!r.done); swapChunk(r.value); camInit = false; } // Sprung: Kamera springt mit
// Im Hintergrund: nächsten Abschnitt vorbereiten, pro Bild höchstens ein paar Millisekunden
function streamChunks(budgetMs) {
  const dir = st.test && st.testKmh < 0 ? -1 : 1, next = dir > 0 ? chunkS + 1300 : chunkS - 550; // rückwärts kürzere Schritte (Abschnitt reicht nur 700 m nach hinten)
  if (!job && !ready && next >= -600 && next <= LEN + 1300 && (dir > 0 ? st.s > chunkS + 150 : st.s < chunkS - 40)) job = { dir, s: Math.max(0, Math.min(LEN, next)), g: chunkGen(Math.max(0, Math.min(LEN, next))) };
  if (job && job.dir !== dir) job = null; if (ready && ready.dir !== dir) ready = null; // Richtung gewechselt: Vorbereitetes verwerfen
  if (job) { const t0 = performance.now(); while (performance.now() - t0 < budgetMs) { const r = job.g.next(); if (r.done) { ready = r.value; ready.dir = job.dir; job = null; break; } } }
  if (ready && (dir > 0 ? st.s >= ready.s - 20 : st.s <= ready.s + 20)) { swapChunk(ready); ready = null; CS.swaps++; }
  else if (ready && Math.abs(st.s - ready.s) > 2000) ready = null; // Plan hat sich geändert (Richtung, Sprung)
}

// ---------- Spielzustand ----------
const S = loadSettings(), FTP = S.ftp || 250, MASS = (S.weight || 75) + 10;
const trainer = new Trainer();
const st = { s: clamp(save.km * 1000, 0, LEN), v: 0, watts: 0, cad: 0, mode: S.drive === 'manual' ? 'manual' : 'auto', manualW: Math.round(FTP * 0.65), scale: save.scale || 4, test: false, testKmh: 0, testSeen: [], paused: true, ff: 1, finished: false, card: null, cardT: 0, autoPh: 0 };
const fresh = () => trainer.connected;
const keys = { up: false, down: false };
// Kino-Atmosphäre (kino.js): Tageszeit und Wetter, Lichter der Nacht, Filmlook, Kamerafahrten und die neue Fahrerin
const KINO = setupKino({ scene, camera, sun, hemi, sky, cloudG, HIGH, MAT, MAT_HOUSE, MAT_CITY, rainM, settings: S, traffic, save, onSave: () => { if (!st.test) writeSave(save); } });
const rig = { root: KINO.rider }; scene.add(rig.root);
const camPos = new T.Vector3(), camLook = new T.Vector3(); let camInit = false, yaw = 0, yawT = 0, lookT = 0;
const LOOK_SEC = 4; // nach so vielen Sekunden schwenkt die Kamera von selbst nach vorn (Wunsch Kevin, 07.12.2026)
function lookTo(y) { yawT = y; lookT = y ? LOOK_SEC : 0; }

// ---------- Anzeige ----------
const CAT = { Etappe: '#ffd21f', Geschichte: '#ff9a1f', Landschaft: '#46d36b', Natur: '#2fd5ff', Kultur: '#c04dff', Tipp: '#ff2e9a' };
const STAGE_TOTAL = STAGES.filter(s => s.mode === 'ride').length;
$('#stage .tl').textContent = 'ETAPPE ' + (CUR + 1) + ' · ' + STAGE.name.toUpperCase(); $('#top .tl').textContent = TRIP === 'de' ? '🇩🇪 DEUTSCHLANDREISE' : '🌍 WELTUMRUNDUNG';
function hud() {
  const km = st.s / 1000, wp = worldProgress(STAGES, save.done, save.cur, st.test ? save.km : km);
  $('#wPct').textContent = fmtPct(wp.pct);
  $('#wBar').style.width = Math.max(0.4, wp.pct) + '%';
  $('#wKm').textContent = fmtKm(wp.km, 1) + ' von ' + fmtKm(wp.total) + ' · Etappe ' + (CUR + 1) + ' von ' + STAGE_TOTAL;
  $('#sKm').textContent = fmtKm(km, 1) + ' / ' + fmtKm(LEN / 1000, 1);
  $('#sBar').style.width = (km / (LEN / 1000) * 100) + '%';
  const nx = nextInfo(POIS, km); $('#sNext').innerHTML = nx ? 'Nächste Tafel in <b>' + fmtKm(nx.km - km, 1) + '</b>: ' + nx.title : 'Noch <b>' + fmtKm(LEN / 1000 - km, 1) + '</b> bis zum Ziel: ' + STAGE.to;
  const r = st.watts / FTP, z = zoneOf(r);
  $('#mW').textContent = Math.round(st.watts); $('#mZone').textContent = 'Z' + z; $('#mZone').style.background = ZCOL[z];
  $('#mNeedle').style.left = clamp(r / 1.2 * 100, 0, 100) + '%';
  $('#mCad').textContent = Math.round(st.cad); $('#mV').textContent = st.test ? Math.round(st.testKmh) : (st.v * 3.6).toFixed(1); $('#mTravel').textContent = Math.round(st.v * 3.6 * st.scale);
  const g = gradeAt(st.s) * 100; $('#mGrade').textContent = (g >= 0 ? '+' : '') + g.toFixed(1) + ' %'; $('#mEle').textContent = Math.round(at(st.s).y) + ' m';
  $('#mTime').textContent = tfmt(save.rideSec); $('#mZ2').textContent = tfmt(save.z2Sec);
  $('#mSrc').textContent = st.test ? 'Testfahrt ' + Math.round(st.testKmh) + ' km/h (↑ vor bis 700, ↓ bremsen/rückwärts) · zählt nicht' : fresh() ? 'Trainer: ' + trainer.name : st.mode === 'manual' ? 'Tasten (+/−)' : 'Auto-Fahrer (Z2)';
  if (st.test) { $('#mW').textContent = '–'; $('#mTravel').textContent = Math.round(Math.abs(st.testKmh)); }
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
// Deutschlandkarte: grober Umriss (eigene Zeichnung), Route der Reise, geschaffte Etappen gelb, eigene Position
const DE_OUTLINE = [[8.6, 54.9], [9.4, 54.83], [10.0, 54.7], [10.9, 54.38], [11.2, 54.45], [10.85, 53.95], [11.45, 54.0], [12.1, 54.17], [12.5, 54.47], [13.4, 54.65], [13.75, 54.5], [14.2, 53.9], [14.4, 53.3], [14.1, 52.8], [14.6, 52.6], [14.7, 51.8], [15.0, 51.2],
  [14.3, 51.0], [13.6, 50.7], [12.9, 50.4], [12.1, 50.3], [12.5, 49.9], [12.4, 49.7], [13.0, 49.3], [13.8, 48.8], [13.45, 48.57], [13.0, 48.3], [12.75, 48.1], [13.0, 47.85], [12.95, 47.47], [12.2, 47.6], [11.26, 47.44], [10.98, 47.42], [10.6, 47.55], [10.28, 47.3], [9.6, 47.55],
  [9.0, 47.67], [8.6, 47.65], [7.6, 47.59], [7.55, 48.0], [7.8, 48.6], [8.2, 48.97], [7.6, 49.1], [6.7, 49.2], [6.4, 49.5], [6.1, 50.1], [6.0, 50.6], [6.1, 50.8], [6.0, 51.1], [5.95, 51.8], [6.8, 51.95], [7.0, 52.25], [7.0, 52.65], [7.2, 53.2], [7.0, 53.3], [7.5, 53.7],
  [8.0, 53.7], [8.5, 53.55], [8.9, 53.9], [8.9, 54.15], [8.8, 54.5], [8.3, 54.9]];
function drawGermany(cv, big) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, la0 = 47.1, la1 = 55.2, lo0 = 5.6, lo1 = 15.3, k = Math.min(W / ((lo1 - lo0) * 0.63), H / (la1 - la0)), ox = (W - (lo1 - lo0) * 0.63 * k) / 2, oy = (H - (la1 - la0) * k) / 2;
  const X = lon => ox + (lon - lo0) * 0.63 * k, Y = lat => oy + (la1 - lat) * k;
  g.fillStyle = '#0c2740'; g.fillRect(0, 0, W, H); g.beginPath(); DE_OUTLINE.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = '#2f5544'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; g.stroke();
  const L = DEIDX.DE_LINE, per = Math.round(STAGES[0].km / 2); g.lineWidth = big ? 3 : 2; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke();
  STAGES.forEach((st2, i) => { const doneKm = save.done.includes(i) ? st2.km : i === CUR ? Math.min(st.s / 1000, st2.km) : 0; if (doneKm <= 0) return; const a = i * per, b = Math.min(L.length - 1, a + Math.round(doneKm / 2)); g.strokeStyle = '#ffd21f'; g.lineWidth = big ? 5 : 3.5; g.beginPath(); for (let j = a; j <= b; j++) j === a ? g.moveTo(X(L[j][0]), Y(L[j][1])) : g.lineTo(X(L[j][0]), Y(L[j][1])); g.stroke(); });
  if (big) { g.font = '12px system-ui, sans-serif'; g.fillStyle = '#fff'; STAGES.forEach((st2, i) => { const q = L[Math.min(L.length - 1, i * per)]; g.beginPath(); g.arc(X(q[0]), Y(q[1]), 2.5, 0, 7); g.fill(); if (i % 3 === 0) g.fillText(st2.from, X(q[0]) + 6, Y(q[1]) + 4); }); const q = L[L.length - 1]; g.fillText('Füssen', X(q[0]) + 6, Y(q[1]) + 4); }
  const ii = Math.min(N - 1, Math.round(st.s / STEP)), px = X(ROUTE.lon[ii]), py = Y(ROUTE.lat[ii]), pulse = 3 + (performance.now() / 300 % 1) * (big ? 9 : 6);
  g.strokeStyle = 'rgba(255,46,154,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, pulse, 0, 7); g.stroke(); g.fillStyle = '#ff2e9a'; g.beginPath(); g.arc(px, py, big ? 4.5 : 3, 0, 7); g.fill();
  return worldProgress(STAGES, save.done, save.cur, st.s / 1000);
}
function drawWorld(cv, big) {
  if (TRIP === 'de') return drawGermany(cv, big);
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
  if (big) { g.font = '11px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.8)'; ['rosenheim', 'istanbul', 'tiflis', 'samarkand', 'xian', 'bangkok', 'singapur', 'darwin', 'sydney', 'anchorage', 'newyork', 'lissabon'].forEach(k => { const p = PLACES[k]; g.beginPath(); g.arc(X(p[1]), Y(p[2]), 2.5, 0, 7); g.fill(); g.fillText(p[0], X(p[1]) + 5, Y(p[2]) - 4); }); }
  // eigene Position
  const i = Math.min(N - 1, Math.round(st.s / STEP)), px = X(ROUTE.lon[i]), py = Y(ROUTE.lat[i]), pulse = 3 + (performance.now() / 300 % 1) * (big ? 9 : 6);
  g.strokeStyle = 'rgba(255,46,154,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, pulse, 0, 7); g.stroke(); g.fillStyle = '#ff2e9a'; g.beginPath(); g.arc(px, py, big ? 4.5 : 3, 0, 7); g.fill();
  return wp;
}
// Karte unten links: Standard die Etappe, umschaltbar auf die Gesamtkarte (Welt bzw. Deutschland)
function drawMini() { if (save.miniAll) drawWorld($('#mini'), false); else drawStage($('#mini')); }
// Etappenkarte: echte Route, Seen, Orte, Fortschritt
function drawStage(cv) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; RX.forEach((x, i) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, RZ[i]); d = Math.max(d, RZ[i]); });
  const pad = 5000; a -= pad; b += pad; c -= pad * 1.4; d += pad * 1.6; const k = Math.min(W / (b - a), H / (d - c)), X = x => (x - a) * k + (W - (b - a) * k) / 2, Y = z => (z - c) * k + (H - (d - c) * k) / 2;
  g.fillStyle = '#5d8a4a'; g.fillRect(0, 0, W, H);
  PEAKS.forEach(p => { const x = X(gx(p[1])), y = Y(gz(p[2])), r = (p[3] - BASE_H) * 1.7 * k; g.fillStyle = p[3] > 1850 ? 'rgba(235,238,242,0.55)' : 'rgba(120,120,110,0.45)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  LK.forEach(L => { g.beginPath(); L.p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = '#3f7fa6'; g.fill(); });
  RV.forEach(R => { g.beginPath(); R.l.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.strokeStyle = '#3f7fa6'; g.lineWidth = Math.max(1.5, R.w * k); g.stroke(); });
  const line = (i0, i1, colr, w) => { g.beginPath(); for (let i = i0; i <= i1; i++) i === i0 ? g.moveTo(X(RX[i]), Y(RZ[i])) : g.lineTo(X(RX[i]), Y(RZ[i])); g.strokeStyle = colr; g.lineWidth = w; g.stroke(); };
  const ci = Math.min(N - 1, Math.round(st.s / STEP)); line(0, N - 1, 'rgba(255,255,255,0.75)', 3); if (ci > 0) line(0, ci, '#ffd21f', 5);
  g.font = '12px system-ui, sans-serif'; TOWNS.forEach(t => { const i = Math.min(N - 1, Math.round(t.church * 1000 / STEP)); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(RX[i]), Y(RZ[i]), t.type === 'stadt' ? 4 : 2.5, 0, 7); g.fill(); if (t.type !== 'dorf') { g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillText(t.name, X(RX[i]) + 6, Y(RZ[i]) + 14); } });
  g.fillStyle = 'rgba(20,30,40,0.75)'; [...LAKES.map(l => l.name), ...PEAKS.slice().sort((a, b) => b[3] - a[3]).slice(0, 4).map(p => p[0])].forEach(n => { const p = PEAKS.find(q => q[0] === n), L = LAKES.find(q => q.name === n); if (!p && !L) return; const ll = p ? [p[1], p[2]] : [L.poly[4][0], L.poly[4][1]]; g.fillText(n, X(gx(ll[0])) - 20, Y(gz(ll[1]))); });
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
  $('#mapPct').textContent = fmtPct(wp.pct); $('#mapKm').textContent = fmtKm(wp.km, 1) + ' von ' + fmtKm(wp.total) + (TRIP === 'de' ? ' (Flensburg bis zur Grenze bei Füssen)' : ' (die Route ist ' + (wp.total / EQUATOR_KM).toFixed(2).replace('.', ',') + '-mal so lang wie der Äquator, 40.075 km)');
  $('#map h2').firstChild.textContent = (TRIP === 'de' ? 'Deutschlandreise: ' : 'Weltreise: '); $('#map .cols h3').textContent = 'Etappe ' + (CUR + 1) + ': ' + STAGE.name;
  let acc = 0; const done = new Set(save.done);
  if (TRIP === 'de') { $('#stageList').innerHTML = '<div class="reg"><div class="rh" style="border-color:#ffd21f"><b>Deutschland: Flensburg → Füssen</b><span>' + fmtKm(rideKm(STAGES)) + '</span></div>' + STAGES.map((x, i) => `<div class="st${i === CUR ? ' cur' : ''}${done.has(i) ? ' done' : ''}" data-go="${i + 1}" style="cursor:pointer"><span class="ic">${done.has(i) ? '✔' : i === CUR ? '▶' : '·'}</span><span class="nm">Etappe ${i + 1}: ${x.from} → ${x.to}<small>${x.hi || ''}</small></span><span class="kk">${fmtKm(x.km)}</span></div>`).join('') + '</div>';
    document.querySelectorAll('#stageList [data-go]').forEach(el => el.onclick = () => { writeSave(save); location.href = '?reise=de&etappe=' + el.dataset.go; }); }
  else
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
  // Testfahrt: Pfeiltasten geben Tempo bis 200 km/h, nichts zählt für die Reise (Wunsch Kevin, 07.12.2026)
  if (st.test) {
    const acc = keys.up ? (st.testKmh < 0 ? 220 : st.testKmh > 200 ? 200 : 120) : keys.down ? (st.testKmh > 0 ? -220 : -120) : 0; st.testKmh = clamp(st.testKmh + acc * dt, -700, 700); if (!keys.up && !keys.down && Math.abs(st.testKmh) < 1) st.testKmh = 0;
    st.v = Math.abs(st.testKmh) / 3.6 / st.scale; st.watts = 0; st.cad = 0; st.s = clamp(st.s + st.testKmh / 3.6 * dt, 0, LEN); if (st.s <= 0 && st.testKmh < 0) st.testKmh = 0;
    const p = dueInfo(POIS, st.s / 1000, st.testSeen); if (p) { st.testSeen.push(p.id); showCard(p); }
    const tw = TOWNS.find(t => st.s / 1000 >= t.a && st.s / 1000 < t.b); if (tw && tw !== st.town) toast(tw); st.town = tw || null;
    if (st.s >= LEN) { st.testKmh = 0; keys.up = false; }
    return;
  }
  if (fresh()) { const r = trainer.read(); st.watts = r.watts; st.cad = r.cad; }
  else if (st.mode === 'manual') { st.watts += (st.manualW - st.watts) * Math.min(1, dt * 3); st.cad += ((st.watts > 20 ? 86 + st.watts / FTP * 6 : 0) - st.cad) * Math.min(1, dt * 2); }
  else { st.autoPh += dt; const tgt = FTP * (0.66 + g * 1.2 + Math.sin(st.autoPh * 0.21) * 0.025); st.watts += (clamp(tgt, FTP * 0.56, FTP * 0.75) - st.watts) * Math.min(1, dt * 1.5); st.cad += (88 + Math.sin(st.autoPh * 0.5) * 3 - st.cad) * Math.min(1, dt * 2); }
  st.v = followSpeed(st.v, st.watts, g, dt, { mass: MASS, wind: WX.head }); // Watt und km/h passen zusammen (Kevin, 07.12.2026)
  st.s = Math.min(LEN, st.s + st.v * dt * st.scale);
  save.rideSec += dt; if (zoneOf(st.watts / FTP) === 2) save.z2Sec += dt; save.km = st.s / 1000;
  st.simT = (st.simT || 0) - dt; if (st.simT <= 0 && trainer.connected && trainer.cp) { st.simT = 2; if (RES === 'erg') trainer.setTargetPower(FTP * 0.65); else trainer.setSim(g * 100 * RES, WX.head * RES * 0.6, 0.004, 0.4); } // Widerstand nach Wahl (Kevin: „zu viel Widerstand“)
  const p = dueInfo(POIS, st.s / 1000, save.seen); if (p) { save.seen.push(p.id); showCard(p); }
  const tw = TOWNS.find(t => st.s / 1000 >= t.a && st.s / 1000 < t.b); if (tw && tw !== st.town) toast(tw); st.town = tw || null;
  if (st.s >= LEN) finish();
}
function finish() {
  st.finished = true; if (!save.done.includes(CUR)) save.done.push(CUR); writeSave(save);
  $('#fin h1').textContent = STAGE.to + ' erreicht!'; const nx = STAGES[CUR + 1];
  $('#finNext').innerHTML = TRIP === 'de' && nx ? `Weiter mit Etappe ${CUR + 2}: ${nx.from} → ${nx.to} (${fmtKm(nx.km)})` : TRIP === 'de' ? 'Die Deutschlandreise ist geschafft!' : 'Die nächste Etappe ' + STAGE.next + ' ist noch nicht gebaut.';
  $('#nextBtn').style.display = TRIP === 'de' && nx ? '' : 'none';
  const wp = worldProgress(STAGES, save.done, save.cur, LEN / 1000);
  $('#finStats').innerHTML = `<div><b>${fmtKm(LEN / 1000, 1)}</b><span>Etappe</span></div><div><b>${tfmt(save.rideSec)}</b><span>Fahrzeit</span></div><div><b>${tfmt(save.z2Sec)}</b><span>davon in Zone 2</span></div><div><b>${save.seen.length}/${POIS.length}</b><span>Tafeln gelesen</span></div>`;
  $('#finPct').textContent = fmtPct(wp.pct); $('#fin').classList.add('on');
}
function loop(ts) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  for (let k = 0; k < st.ff; k++) step(dt);
  if (st.test) $('#testSpeed').textContent = (st.testKmh < -0.5 ? 'R ' : '') + Math.abs(Math.round(st.testKmh)) + ' km/h';
  streamChunks(6);
  if (st.s > chunkS + 2600 || st.s < chunkS - 600) buildChunk(st.s); // Notfall: schneller als der Hintergrundbau
  if (st.card) { st.cardT -= dt; const bar = $('#card .ctime i'); if (bar) bar.style.width = clamp(st.cardT / 26 * 100, 0, 100) + '%'; if (st.cardT <= 0) { st.card = null; $('#card').classList.remove('on'); } }
  // Fahrzeug und Kamera
  const c = vehPos(st.s), d = vehDir(st.s), dAhead = vehDir(st.s + 12), g = gradeAt(st.s), vis = st.v * st.scale;
  rig.root.position.set(c.x - O.x, c.y + 0.03, c.z - O.z); rig.root.rotation.order = 'YXZ'; rig.root.rotation.y = Math.atan2(-d.x, -d.z); rig.root.rotation.x = Math.atan(g);
  const turn = d.x * dAhead.z - d.z * dAhead.x, town = townAt(st.s / 1000);
  KINO.updateRider(st.paused ? 0 : dt, { grade: g, vis: Math.abs(vis), cad: fresh() ? st.cad : null, watts: st.watts, ftp: FTP, inTown: !!town, lean: clamp(-Math.atan(vis * vis * turn / 12 / 9.81), -0.4, 0.4) });
  if (lookT > 0) { lookT -= dt; if (lookT <= 0) yawT = 0; }
  yaw += (yawT - yaw) * Math.min(1, dt * (yawT === 0 ? 1.6 : 3)); const cy = Math.cos(yaw), sy = Math.sin(yaw), bx = d.x * cy - d.z * sy, bz = d.z * cy + d.x * sy;
  // Folge-Kamera folgt dem Straßenverlauf (Punkt 6,5 m hinten auf der Strecke, näher an der Fahrerin), damit sie in Kurven nicht in Häusern landet
  const CB = 6.5, bp = vehPos(Math.max(0, st.s - CB)), kb = st.s < CB ? 1 : Math.min(1, Math.abs(yaw) * 4);
  const tp = new T.Vector3(bp.x + (c.x - bx * CB - bp.x) * kb - O.x, c.y + 2.7 + Math.abs(sy) * 1.5, bp.z + (c.z - bz * CB - bp.z) * kb - O.z), ah = vehPos(st.s + 22), tl = Math.abs(yaw) > 0.05 ? new T.Vector3(c.x + bx * 60 - O.x, c.y + 6, c.z + bz * 60 - O.z) : new T.Vector3(ah.x - O.x, ah.y + 1.2, ah.z - O.z);
  // Kamera: immer Folge-Kamera hinter der Fahrerin (Kinofahrten abgeschaltet)
  const shot = null; // immer Folge-Kamera, keine Kamerafahrten (Kevin, 07.12.2026); früher: KINO.camera(dt, { s: st.s, pos: kpos, yawActive: … })
  KINO.lastShot = shot ? shot.kind : 'follow';
  const ktp = shot && shot.p ? shot.p : tp, ktl = shot && shot.p ? shot.l : tl;
  if (!camInit || ts - (loop.lt || 0) > 500 || (shot && shot.cut)) { camPos.copy(ktp); camLook.copy(ktl); camInit = true; }
  const k = 1 - Math.exp(-dt * (shot && shot.p ? 5 : 4 + vis * 0.6)); camPos.lerp(ktp, k); camLook.lerp(ktl, k); if (!(shot && shot.p)) { camPos.y = Math.max(camPos.y, c.y + 1.9); const gc = groundAt(camPos.x + O.x, camPos.z + O.z); if (gc != null) camPos.y = Math.max(camPos.y, gc + 1.7); }
  // Ich-Perspektive (POV): Kamera in Augenhöhe der Fahrerin, Lenker und Hände im Bild; Kopf wird ausgeblendet
  const H = KINO.rider.userData.human, pov = CAM === 'pov' && Math.abs(yaw) < 0.05;
  if (H && H.setPOV && H.pov !== pov) { H.setPOV(pov); H.pov = pov; }
  if (pov) { const R = KINO.rider; R.updateMatrixWorld(true); const hb = H && H.bones.Head ? H.bones.Head.getWorldPosition(new T.Vector3()) : R.localToWorld(new T.Vector3(0, 1.3, -0.35)); // Augenhöhe am Kopf
    camPos.copy(hb).add(R.localToWorld(new T.Vector3(0, 0.2, 0.3)).sub(R.getWorldPosition(new T.Vector3()))); camLook.copy(R.localToWorld(new T.Vector3(0, -0.85, -5))); }
  if (camera.near !== (pov ? 0.06 : 0.3)) { camera.near = pov ? 0.06 : 0.3; camera.fov = pov ? 88 : 62; camera.updateProjectionMatrix(); } // nie im Hang oder im Gras // bei hohem Tempo enger folgen
  camera.position.copy(camPos); camera.lookAt(camLook); sky.position.copy(camera.position); loop.lt = ts;
  updateBirds(dt, c.x, c.y, c.z, d); updateTraffic(dt, st.s); updateWeather(dt); music.setSpeed(st.paused ? 0 : st.v * 1.6);
  cloudG.position.set(camera.position.x, camera.position.y, camera.position.z); cloudG.rotation.y += dt * 0.0015;
  sun.target.position.copy(rig.root.position); sun.position.copy(rig.root.position).addScaledVector(KINO.sunDir || SUN_DIR, 300);
  { // Kino: Laternen in Orten, Tageszeit, Wetter, Lichter
    const lamps = []; if (town || townAt((st.s + 250) / 1000) || townAt((st.s - 120) / 1000)) for (let q = Math.max(36, Math.floor((st.s - 120) / 36) * 36); q < Math.min(LEN - 36, st.s + 320) && lamps.length < 18; q += 36) { if (!townAt(q / 1000)) continue; const side = (Math.round(q / 36) % 2) ? 1 : -1, cc = at(q), dd = dirAt(q, 3), lo = side * 5.8, x = cc.x - dd.z * lo, z = cc.z + dd.x * lo, gy = groundAt(x, z); if (roadNear(x, z, 4.8)) continue; lamps.push({ x: x - O.x, y: gy == null ? cc.y : gy, z: z - O.z, ry: side > 0 ? Math.atan2(-dd.z, dd.x) : Math.atan2(dd.z, -dd.x) }); }
    const nt = TOWNS.find(t => t.a * 1000 > st.s);
    KINO.update(st.paused ? dt * 0.25 : dt, { WX, riderPos: rig.root.position, ground: (x, z) => { const gy = groundAt(x + O.x, z + O.z); return gy == null ? c.y : gy; }, lamps, inTown: !!town, townName: town ? town.name : null, nextTown: nt ? nt.name : null, watts: st.watts, ftp: FTP, paused: st.paused || st.test, baseSun: HIGH ? 2.7 : 1.6, baseHemi: HIGH ? 0.22 : 0.6, bloom: bloomPass });
  }
  // Fernboden mitziehen (bleibt unter dem Geländestreifen)
  hudT -= dt; if (hudT <= 0) { hudT = 0.25; hud(); if ($('#map').classList.contains('on')) renderMap(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; if (!st.test) writeSave(save); }
  WATERS.forEach(w => { w.material.uniforms.time.value += dt * 0.5; });
  if (skyA) skyA.position.copy(camera.position);
  if (composer) composer.render(dt); else renderer.render(scene, camera);
}
let composer = null, fxaa = null, bloomPass = null;
if (HIGH) {
  const GRADE = { uniforms: { tDiffuse: { value: null }, exposure: { value: 0.5 }, vig: { value: 0.3 }, sat: { value: 1.22 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float exposure, vig, sat; varying vec2 vUv; vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); } void main(){ vec3 c = aces(texture2D(tDiffuse, vUv).rgb * exposure); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = pow(c, vec3(1.0 / 2.2)); c = clamp((c - 0.5) * 1.1 + 0.5, 0.0, 1.0); float d = distance(vUv, vec2(0.5)); c *= 1.0 - vig * smoothstep(0.38, 0.9, d); gl_FragColor = vec4(c, 1.0); }' };
  const rt = new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat });
  composer = new T.EffectComposer(renderer, rt); composer.addPass(new T.RenderPass(scene, camera));
  bloomPass = new T.UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.22, 0.45, 0.95); composer.addPass(bloomPass);
  const gradePass = new T.ShaderPass(KINO.grade || GRADE); if (KINO.grade) KINO.grade.uniforms = gradePass.uniforms; composer.addPass(gradePass); fxaa = new T.ShaderPass(T.FXAAShader); composer.addPass(fxaa);
}
function fit() { const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); } }
addEventListener('resize', fit); fit();
addEventListener('pagehide', () => writeSave(save));

// ---------- Bedienung ----------
function setMode(m) { st.mode = m; document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('sel', b.dataset.mode === m)); }
// Trainer-Widerstand: Anteil der echten Steigung und des Windes, den der Trainer spürbar macht (Standard: leicht)
// Standard (Kevin): Trainer hält konstant 65 % der FTP, egal wie steil es ist
let RES = (() => { const r = localStorage.getItem('wf_reise_widerstand2'); if (!r || r === 'erg') return 'erg'; const v = parseFloat(r); return v > 0 ? v : 'erg'; })();
function setRes(k) { RES = k; try { localStorage.setItem('wf_reise_widerstand2', String(k)); } catch (e) { /* privat */ } st.simT = 0;
  document.querySelectorAll('[data-res]').forEach(b => b.classList.toggle('sel', b.dataset.res === String(k)));
  $('#resInfo').textContent = k === 'erg' ? 'Der Trainer hält ' + Math.round(FTP * 0.65) + ' W (65 % deiner FTP von ' + FTP + ' W), egal wie steil es ist. Das Tempo im Spiel folgt trotzdem der Steigung.' : k >= 1 ? 'Echt: Steigung und Wind wie draußen.' : 'Der Trainer gibt ' + Math.round(k * 100) + ' % der Steigung weiter (10 % Steigung fühlen sich wie ' + Math.round(10 * k) + ' % an).'; }
document.querySelectorAll('[data-res]').forEach(b => b.onclick = () => setRes(b.dataset.res === 'erg' ? 'erg' : +b.dataset.res)); setRes(RES);
// Kamera: Folgen oder Ich-Perspektive (Knopf und Taste C)
let CAM = localStorage.getItem('wf_reise_kamera') === 'pov' ? 'pov' : 'folgen';
function setCam(m) { CAM = m; try { localStorage.setItem('wf_reise_kamera', m); } catch (e) { /* privat */ } $('#camBtn').textContent = m === 'pov' ? '🎥 Ich-Sicht' : '🎥 Folgen'; }
$('#camBtn').onclick = () => setCam(CAM === 'pov' ? 'folgen' : 'pov'); setCam(CAM);
function setScale(k) { st.scale = k; save.scale = k; document.querySelectorAll('[data-scale]').forEach(b => b.classList.toggle('sel', +b.dataset.scale === k)); $('#scaleInfo').textContent = '1 km auf dem Trainer = ' + k + ' km Reise. Steigungen bleiben echt.'; }
function start() { $('#intro').classList.remove('on'); st.paused = false; last = performance.now(); if (music.want && !music.on) { music.step = 0; music.start(); } musicLabel(); }
function startTest(here) { const from = here ? st.s : 0; st.test = true; st.testKmh = 0; st.testSeen = here ? save.seen.slice() : []; st.s = from; st.town = null; if (!here) buildChunk(0); document.body.classList.add('testing'); start(); }
function saveAndExit() { if (st.test) { endTest(); return; } save.km = st.s / 1000; writeSave(save); st.paused = true; $('#card').classList.remove('on'); introText(); $('#introState').innerHTML = '✔ Gespeichert bei <b>km ' + (st.s / 1000).toFixed(1).replace('.', ',') + '</b>. ' + $('#introState').innerHTML.replace(/^Weiter bei [^.]*\.\s*/, ''); $('#intro').classList.add('on'); }
function endTest() { st.test = false; keys.up = keys.down = false; st.s = clamp(save.km * 1000, 0, LEN); st.v = 0; buildChunk(st.s); document.body.classList.remove('testing'); st.paused = true; $('#card').classList.remove('on'); introText(); $('#intro').classList.add('on'); }
function toggleMap(on) { const m = $('#map'); on = on == null ? !m.classList.contains('on') : on; m.classList.toggle('on', on); if (on) renderMap(); }
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => setScale(+b.dataset.scale));
document.querySelectorAll('[data-wx]').forEach(b => { b.classList.toggle('sel', b.dataset.wx === WX_MODE); b.onclick = () => { if (b.dataset.wx === WX_MODE) return; try { localStorage.setItem('wf_wetter', b.dataset.wx); } catch (e) { /* privat */ } writeSave(save); location.reload(); }; });
document.querySelectorAll('[data-gfx]').forEach(b => { b.classList.toggle('sel', b.dataset.gfx === (HIGH ? 'hoch' : 'schnell')); b.onclick = () => { if (b.dataset.gfx === GFX && (GFX !== 'hoch' || HIGH)) return; try { localStorage.setItem('wf_gfx', b.dataset.gfx); } catch (e) { /* privat */ } save.km = st.test ? save.km : st.s / 1000; writeSave(save); location.reload(); }; });
$('#goBtn').onclick = start; $('#saveBtn').onclick = saveAndExit; $('#testBtn').onclick = () => startTest(false); $('#testEnd').onclick = endTest;
// Reisen: nur die Weltreise ist gebaut; Deutschland und Afrika sind angekündigt (Kevin, 07.12.2026: „die Strecken entwickeln wir später“)
document.querySelectorAll('[data-trip]').forEach(b => { b.classList.toggle('sel', b.dataset.trip === (TRIP === 'de' ? 'deutschland' : 'welt')); if (b.dataset.trip === 'deutschland') b.classList.remove('soon'); });
if (TRIP === 'de') { const sel = $('#stageSel'); sel.innerHTML = STAGES.map((x, i) => `<option value="${i + 1}"${i === CUR ? ' selected' : ''}>${save.done.includes(i) ? '✔ ' : ''}Etappe ${i + 1}: ${x.from} → ${x.to} · ${fmtKm(x.km)}</option>`).join(''); sel.onchange = () => { writeSave(save); location.href = '?reise=de&etappe=' + sel.value; }; $('#stagePick').style.display = ''; }
document.querySelectorAll('[data-trip]').forEach(b => b.onclick = () => {
  if (b.dataset.trip === 'deutschland' && TRIP !== 'de') { writeSave(save); location.href = '?reise=de'; return; } if (b.dataset.trip === 'welt' && TRIP !== 'welt') { writeSave(save); location.href = '?'; return; }
  const soon = b.classList.contains('soon'); const n = $('#tripNote');
  n.style.display = soon ? 'block' : 'none'; n.textContent = soon ? b.querySelector('b').textContent.replace(/^\S+\s/, '') + ': Die Strecke wird noch entwickelt. Bis dahin geht es auf die Weltreise.' : '';
});
$('#resetBtn').onclick = () => { if (!confirm('Ganze Weltreise auf null setzen?')) return; Object.assign(save, freshSave()); st.s = 0; st.finished = false; writeSave(save); hud(); introText(); };
$('#trainerBtn').onclick = async () => { $('#trainerState').textContent = 'Verbinde …'; await trainer.connect('ctl'); }; // mit Steuerung: Steigung und Wind als Widerstand
trainer.on(msg => { $('#trainerState').textContent = msg; });
$('#lookBtn').onclick = () => lookTo(yawT === 0 ? 1.25 : yawT > 0 ? -1.25 : 0);
$('#mini').onclick = () => toggleMap(true); const miniLbl = () => { $('#miniMode').textContent = save.miniAll ? '⇄ Etappe' : (TRIP === 'de' ? '⇄ Deutschland' : '⇄ Welt'); }; miniLbl();
$('#miniMode').onclick = e => { e.stopPropagation(); save.miniAll = !save.miniAll; miniLbl(); drawMini(); }; $('#mapBtn').onclick = () => toggleMap(); $('#mapClose').onclick = () => toggleMap(false);
$('#musicBtn').onclick = () => { music.toggle(); musicLabel(); };
// Wetter während der Fahrt umschalten: Kino-Tag (Tageszeit und Wetter laufen durch) oder echtes, aktuelles Wetter an der Strecke (mit Wind)
function wxBtnLabel() { const b = $('#wxBtn'); if (b) { b.textContent = WX.on ? '🌦 Echtes Wetter' : '🎬 Kino-Tag'; b.classList.toggle('sel', WX.on); } }
$('#wxBtn').onclick = () => { WX.on = !WX.on; WX.ok = false; WX.t = 0; try { localStorage.setItem('wf_wetter', WX.on ? 'echt' : 'schoen'); } catch (e) { /* privat */ } wxBtnLabel(); wxLabel(); };
wxBtnLabel();
// Vollbild (Knopf und Taste F)
function toggleFull() { const d = document, el = d.documentElement; if (!d.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); else (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
$('#fullBtn').onclick = toggleFull;
document.addEventListener('fullscreenchange', () => { $('#fullBtn').textContent = document.fullscreenElement ? '⤢ Vollbild aus' : '⛶ Vollbild'; });
$('#pauseBtn').onclick = () => { st.paused = !st.paused; $('#pauseBtn').textContent = st.paused ? 'Weiter' : 'Pause'; };
$('#speakBtn').onclick = () => { save.speak = !save.speak; $('#speakBtn').classList.toggle('sel', !!save.speak); };
$('#againBtn').onclick = () => { st.s = 0; st.finished = false; save.km = 0; save.seen = []; $('#fin').classList.remove('on'); buildChunk(0); };
$('#nextBtn').onclick = () => { location.href = '?reise=de&etappe=' + (CUR + 2); };
$('#finMap').onclick = () => { $('#fin').classList.remove('on'); toggleMap(true); };
addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'w') keys.up = false; if (e.key === 'ArrowDown' || e.key === 's') keys.down = false; });
addEventListener('keydown', e => {
  if (!st.test && ['ArrowUp', 'w', 'ArrowDown', 's'].includes(e.key) && !$('#map').classList.contains('on')) { if (!$('#intro').classList.contains('on') && !st.finished) { save.km = st.s / 1000; writeSave(save); startTest(true); } }
  if (st.test && ['ArrowUp', 'w', 'ArrowDown', 's'].includes(e.key)) { e.preventDefault(); if (e.key === 'ArrowUp' || e.key === 'w') keys.up = true; else keys.down = true; return; }
  if (st.test && e.key === 'Escape' && !$('#map').classList.contains('on')) { endTest(); return; }
  if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { setCam(CAM === 'pov' ? 'folgen' : 'pov'); return; }
  if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { toggleFull(); return; }
  if (e.key === '+') { setMode('manual'); st.manualW = Math.min(FTP * 2, st.manualW + 10); }
  else if (e.key === '-') { setMode('manual'); st.manualW = Math.max(0, st.manualW - 10); }
  else if (e.key === 'a') setMode('auto');
  else if (e.key === 'ArrowRight' || e.key === 'e') lookTo(yawT > 0.1 ? 0 : 1.25);
  else if (e.key === 'ArrowLeft' || e.key === 'q') lookTo(yawT < -0.1 ? 0 : -1.25);
  else if (e.key === 'm') toggleMap();
  else if (e.key === 'n') { music.toggle(); musicLabel(); }
  else if (e.key === 'p') $('#pauseBtn').click();
  else if (['1', '2', '3', '4'].includes(e.key)) setScale([1, 2, 4, 8][+e.key - 1]);
  else if (e.key === 'Escape') toggleMap(false);
});
function introText() {
  const wp = worldProgress(STAGES, save.done, save.cur, st.s / 1000), nm = 'Etappe ' + (CUR + 1) + ' (' + STAGE.name + ')';
  $('#introState').innerHTML = save.done.includes(CUR) ? `${nm} ist geschafft. ${TRIP_NAME}: <b>${fmtPct(wp.pct)}</b>.` + (TRIP === 'de' && STAGES[CUR + 1] ? ' Wähle die nächste Etappe oder fahre diese nochmal.' : TRIP === 'de' ? '' : ` Die nächste Etappe (${STAGE.next}) ist noch nicht gebaut.`)
    : st.s > 50 ? `${nm}: weiter bei <b>km ${(st.s / 1000).toFixed(1).replace('.', ',')}</b> von ${fmtKm(LEN / 1000, 1)}. ${TRIP_NAME}: <b>${fmtPct(wp.pct)}</b>.` : `${nm}, ${fmtKm(LEN / 1000, 1)}. ${TRIP_NAME}: <b>${fmtPct(wp.pct)}</b> von ${fmtKm(rideKm(STAGES))}.`;
  drawWorld($('#introWorld'), true);
}
setMode(st.mode); setScale(st.scale); $('#speakBtn').classList.toggle('sel', !!save.speak);
if (TRIP === 'de') $('#intro .sub').textContent = 'Quer durch Deutschland von Flensburg bis zur österreichischen Grenze bei Füssen, in ' + STAGES.length + ' Etappen à rund 40 km, jede endet in einem Ort. Unterwegs erzählen Tafeln von Orten und Landschaften. Dein Fortschritt bleibt auf diesem Gerät gespeichert.';
$('#ftpInfo').textContent = 'FTP ' + FTP + ' W (aus der Konfiguration), Zone 2 = ' + Math.round(FTP * 0.56) + ' bis ' + Math.round(FTP * 0.75) + ' W';
buildChunk(st.s); introText(); hud(); trainer.autoConnect().catch(() => {});
if (QS.get('autostart')) { music.want = false; setTimeout(start, 300); } // Labor: direkt losfahren, ohne Musik (Testbilder)
requestAnimationFrame(loop);

// Testzugriff im Browser
// Prüfung: Steht irgendein Objekt eines Abschnitts auf der Fahrbahn? (im Browser: await __welt.dbg.audit())
function auditRoad(step = 4, roadW = 3.5) {
  const out = {}, m4 = new T.Matrix4(), v = new T.Vector3(), yb = new T.Box3(), sz = new T.Vector3();
  for (let km = 0; km * 1000 < LEN; km += step) {
    buildChunk(km * 1000); world.updateMatrixWorld(true);
    const s0 = Math.max(0, km * 1000 - 900), s1 = Math.min(LEN, km * 1000 + 3700), cell = new Map(), key = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
    for (let q = s0; q <= s1; q += 1) { const c = at(q), k = key(c.x, c.z); (cell.get(k) || cell.set(k, []).get(k)).push([c.x, c.y, c.z, q]); }
    const near = (x, z) => { let best = null, bd = 1e9; const cx = Math.floor(x / 10), cz = Math.floor(z / 10); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cell.get((cx + i) + ',' + (cz + j)) || []) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < bd) { bd = d; best = p; } } return best && [Math.sqrt(bd), best]; };
    chunk.traverse(o => {
      if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox; gb.getSize(sz);
      if (!o.isInstancedMesh && (sz.x > 40 || sz.z > 40)) return;
      const pts = []; for (const fx of [0, 0.5, 1]) for (const fz of [0, 0.5, 1]) pts.push([gb.min.x + sz.x * fx, gb.min.z + sz.z * fz]);
      for (let i = 0, n = o.isInstancedMesh ? o.count : 1; i < n; i++) {
        if (o.isInstancedMesh) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); } else m4.copy(o.matrixWorld);
        yb.copy(gb).applyMatrix4(m4);
        for (const [qx, qz] of pts) { v.set(qx, (gb.min.y + gb.max.y) / 2, qz).applyMatrix4(m4); const r = near(v.x + O.x, v.z + O.z);
          if (r && r[0] < roadW && yb.max.y > r[1][1] + 0.4 && yb.min.y < r[1][1] + 4) { const id = (o.isInstancedMesh ? 'inst ' : 'mesh ') + o.geometry.type + ' ' + sz.toArray().map(a => a.toFixed(1)).join('x') + (o.material && o.material.color ? ' #' + o.material.color.getHexString() : ''); (out[id] = out[id] || []).push(Math.round(r[1][3]) / 1000); break; } }
      }
    });
  }
  buildChunk(st.s); return out;
}
window.__welt = { KINO, CS, traffic, WX, applyWeather, dbg: { audit: auditRoad, chunkGen, at, dirAt, hMesh, groundAt, TPL, TREE, CAR_TYPES, TM, terrainH, JUNCS, RBS, LEN, OFF, BRIDGES, townAt, vehPos, get chunk() { return chunk; }, get O() { return O; }, get farY() { return farY; } }, st, save, scene, world, camera, keys, BRIDGES, flock, startTest, endTest, get chunk() { return chunk; }, jump(km) { st.s = clamp(km * 1000, 0, LEN); const seenL = st.test ? st.testSeen : save.seen; POIS.forEach(p => { if (p.km < km && !seenL.includes(p.id)) seenL.push(p.id); }); buildChunk(st.s); }, look(y) { yawT = y; }, ff(n) { st.ff = n; }, start, toggleMap };
