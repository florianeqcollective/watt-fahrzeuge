// Gelände und Strecke für die Stil-Richtungen v2:
// eine geschlossene, kurvige Landstraße über Hügel, Felder und Wälder, Berge am Rand.
const THREE = window.THREE;

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

function h2(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) { let v = 0, a = 0.5; for (let i = 0; i < oct; i++) { v += a * noise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return v; }

export const ellR = (x, z) => Math.hypot(x, z * 1.33);
export function baseH(x, z) {
  const r = ellR(x, z);
  let h = (fbm(x * 0.0024 + 3.1, z * 0.0024 - 1.7, 5) - 0.5) * 80 + (fbm(x * 0.011 + 7, z * 0.011, 3) - 0.5) * 10;
  const m = smooth(820, 1150, r);
  if (m > 0) { const ridge = 1 - Math.abs(fbm(x * 0.0042 + 3, z * 0.0042 - 5, 5) * 2 - 1); h += m * (90 + ridge * ridge * 340); }
  return h;
}

export function buildRoute(opts = {}) {
  const R = rng(opts.seed || 5);
  const pts = []; const N = 22;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    const r = 520 + (R() - 0.5) * 150 + Math.sin(a * 3) * 55;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.75));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const len = curve.getLength();
  const n = Math.round(len / 1.5);
  const P = curve.getSpacedPoints(n); P.pop();
  const cnt = P.length, step = len / cnt;
  const T = P.map((p, i) => P[(i + 1) % cnt].clone().sub(P[(i - 1 + cnt) % cnt]).setY(0).normalize());
  // Straßenhöhe: Geländehöhe entlang der Strecke, zweimal geglättet
  let Y = P.map(p => baseH(p.x, p.z));
  for (let pass = 0; pass < 3; pass++) {
    const w = 70, out = new Array(cnt); let acc = 0;
    for (let k = -w; k <= w; k++) acc += Y[(k + cnt) % cnt];
    for (let i = 0; i < cnt; i++) { out[i] = acc / (2 * w + 1); acc += Y[(i + w + 1) % cnt] - Y[(i - w + cnt) % cnt]; }
    Y = out;
  }
  P.forEach((p, i) => { p.y = Y[i]; });
  // Gitter für die Suche nach dem nächsten Straßenpunkt
  const cell = 30, grid = new Map();
  for (let i = 0; i < cnt; i += 2) { const k = Math.floor(P[i].x / cell) + ',' + Math.floor(P[i].z / cell); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  function nearest(x, z) {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell); let best = 1e9, bi = -1;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const arr = grid.get((cx + a) + ',' + (cz + b)); if (!arr) continue;
      for (const i of arr) { const dx = P[i].x - x, dz = P[i].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    }
    return bi < 0 ? { d: 1e4, i: 0 } : { d: Math.sqrt(best), i: bi };
  }
  const flatIn = opts.flatIn ?? 9, flatOut = opts.flatOut ?? 36;
  function groundY(x, z) {
    const b = baseH(x, z), nr = nearest(x, z);
    if (nr.d > 300) return b;
    const ry = Y[nr.i] - 0.3;
    return ry + (b - ry) * smooth(flatIn, flatOut, nr.d);
  }
  const at = (s) => { // Position/Richtung bei Strecke s (Meter)
    s = ((s % len) + len) % len; const f = s / step, i = Math.floor(f) % cnt, j = (i + 1) % cnt, t = f - Math.floor(f);
    const p = P[i].clone().lerp(P[j], t), tg = T[i].clone().lerp(T[j], t).normalize();
    const side = new THREE.Vector3(tg.z, 0, -tg.x); // links in Fahrtrichtung
    return { p, t: tg, side, i };
  };
  return { curve, P, T, Y, len, step, cnt, nearest, groundY, at };
}

// Gelände-Mesh mit Zusatzwerten (Straßenabstand, Wald, Hangneigung) für die Shader
export function buildTerrain(route, opts = {}) {
  const size = opts.size || 2700, seg = opts.seg || 300;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, n = pos.count;
  const aRoad = new Float32Array(n), aForest = new Float32Array(n), aVil = new Float32Array(n);
  const villages = opts.villages || [];
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const nr = route.nearest(x, z), b = baseH(x, z);
    let y = b;
    if (nr.d < 300) { const ry = route.Y[nr.i] - 0.3; y = ry + (b - ry) * smooth(opts.flatIn ?? 9, opts.flatOut ?? 36, nr.d); }
    pos.setY(i, y);
    aRoad[i] = nr.d;
    aForest[i] = forestMask(x, z, nr.d, y, villages);
    let vm = 0; for (const v of villages) vm = Math.max(vm, 1 - smooth(v.r - 10, v.r + 25, Math.hypot(x - v.c.x, z - v.c.z))); aVil[i] = vm;
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal, aSlope = new Float32Array(n);
  for (let i = 0; i < n; i++) aSlope[i] = 1 - nrm.getY(i);
  geo.setAttribute('aRoad', new THREE.BufferAttribute(aRoad, 1));
  geo.setAttribute('aForest', new THREE.BufferAttribute(aForest, 1));
  geo.setAttribute('aSlope', new THREE.BufferAttribute(aSlope, 1));
  geo.setAttribute('aVil', new THREE.BufferAttribute(aVil, 1));
  return geo;
}
export function forestMask(x, z, roadD, y, villages) {
  const r = ellR(x, z);
  let f = smooth(0.55, 0.62, fbm(x * 0.0042 + 11, z * 0.0042 + 3, 4)) * (1 - smooth(780, 900, r));
  const mtn = smooth(880, 980, r) * smooth(0.45, 0.55, fbm(x * 0.006 - 4, z * 0.006 + 9, 3)) * (1 - smooth(150, 200, y));
  f = Math.max(f, mtn);
  f *= smooth(14, 30, roadD);
  for (const v of villages) { const d = Math.hypot(x - v.c.x, z - v.c.z); f *= smooth(v.r, v.r + 30, d); }
  return f;
}

// GLSL-Baustein: Feldermosaik, Hecken, Wald, Almen, Fels und Schnee aus der Weltposition
export const FIELD_GLSL = `
uniform vec3 cMeadow; uniform vec3 cMeadow2; uniform vec3 cRape; uniform vec3 cWheat; uniform vec3 cPlow; uniform vec3 cCorn;
uniform vec3 cForest; uniform vec3 cRock; uniform vec3 cSnow; uniform vec3 cVerge; uniform float uDetail; uniform float uHedge;
varying vec3 vWp; varying float vRoad; varying float vForest; varying float vSlope; varying float vVil;
float fh21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float fvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fh21(i), fh21(i + vec2(1.0, 0.0)), f.x), mix(fh21(i + vec2(0.0, 1.0)), fh21(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 fieldCol(){
  vec2 p = vWp.xz;
  float ang = fvn(p * 0.0018) * 3.14159;
  vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p;
  vec2 cs = vec2(95.0, 58.0);
  vec2 id = floor(q / cs), f = fract(q / cs);
  float t = fh21(id);
  float rows = 0.5 + 0.5 * sin(q.x * 1.7 + fh21(id + 3.0) * 6.0);
  vec3 c;
  if (t < 0.36) c = mix(cMeadow, cMeadow2, fh21(id + 7.0));
  else if (t < 0.47) c = cRape * (0.95 + 0.05 * rows * uDetail);
  else if (t < 0.64) c = cWheat * (0.9 + 0.1 * rows * uDetail);
  else if (t < 0.79) c = cPlow * (0.82 + 0.18 * rows * uDetail);
  else c = cCorn * (0.88 + 0.12 * rows * uDetail);
  vec2 e = min(f, 1.0 - f) * cs; float edge = min(e.x, e.y);
  float hedge = step(0.45, fh21(id + 11.0)) * uHedge;
  c = mix(c, cForest * 0.95, (1.0 - smoothstep(0.6, 2.2, edge)) * hedge);
  c = mix(c, c * 0.9, (1.0 - smoothstep(0.0, 0.5, edge)) * 0.6);
  float rr = length(vec2(vWp.x, vWp.z * 1.33));
  c = mix(c, mix(cMeadow, cMeadow2, fvn(p * 0.01)), smoothstep(760.0, 900.0, rr));
  c *= 1.0 + (fvn(p * 0.3) - 0.5) * 0.14 * uDetail + (fvn(p * 2.3) - 0.5) * 0.07 * uDetail;
  c = mix(c, mix(cMeadow, cMeadow2, fvn(p * 0.05)) * (1.0 + (fvn(p * 0.8) - 0.5) * 0.1), vVil);
  c = mix(cVerge, c, smoothstep(5.0, 11.0, vRoad));
  c = mix(c, cForest * (0.85 + 0.3 * fvn(p * 0.2)), vForest);
  float hh = vWp.y + (fvn(p * 0.04) - 0.5) * 40.0;
  c = mix(c, cRock, smoothstep(150.0, 200.0, hh) * smoothstep(800.0, 900.0, rr));
  c = mix(c, cRock, smoothstep(0.45, 0.75, vSlope));
  c = mix(c, cSnow, smoothstep(255.0, 280.0, hh + (fvn(p * 0.02) - 0.5) * 50.0) * smoothstep(0.75, 0.4, vSlope));
  return c;
}`;
export function terrainMaterial(base, cols, detail = 1, hedge = 1) {
  const u = {};
  for (const [k, v] of Object.entries(cols)) u[k] = { value: v.isColor ? v : new THREE.Color(v) };
  u.uDetail = { value: detail }; u.uHedge = { value: hedge };
  base.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute float aRoad; attribute float aForest; attribute float aSlope; attribute float aVil; varying vec3 vWp; varying float vRoad; varying float vForest; varying float vSlope; varying float vVil;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz; vRoad = aRoad; vForest = aForest; vSlope = aSlope; vVil = aVil;');
    sh.fragmentShader = FIELD_GLSL + '\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( fieldCol(), opacity );');
  };
  base.userData.fieldUniforms = u;
  return base;
}

export function roadTexture(o = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = o.asphalt || '#4a4c52'; g.fillRect(0, 0, 256, 512);
  const R = rng(3);
  if (o.speckle !== false) for (let i = 0; i < 4000; i++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.03 + R() * 0.06})`; g.fillRect(R() * 256, R() * 512, 2, 2); }
  if (o.wear !== false) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(40, 0, 40, 512); g.fillRect(176, 0, 40, 512); }
  g.fillStyle = o.line || '#f2f2ee';
  g.fillRect(14, 0, 8, 512); g.fillRect(234, 0, 8, 512);
  g.fillRect(124, 0, 8, 170);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
export function buildRoadMesh(route, mat, opts = {}) {
  const w = opts.width ?? 7, lift = opts.lift ?? 0.06, every = 2;
  const verts = [], uvs = [], idx = [];
  let k = 0;
  for (let i = 0; i <= route.cnt; i += every) {
    const ii = i % route.cnt, p = route.P[ii], t = route.T[ii];
    const sx = t.z * w / 2, sz = -t.x * w / 2;
    verts.push(p.x + sx, p.y + lift, p.z + sz, p.x - sx, p.y + lift, p.z - sz);
    const v = i * route.step / (opts.dashLen ?? 18);
    uvs.push(0, v, 1, v);
    if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    k++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
  return m;
}
