// Raumstrecke "Orbit-Runde": Streckenband, fuenf Zonen, Himmel. Comic-Stil (Toon-Shading, Tuschekonturen, Neon).
const T = THREE;
export const UPDATERS = [];   // bewegte Szenen: Funktionen (Zeit in s), main.js ruft sie pro Bild auf
export const W = 14;            // Fahrbahnbreite
const STEP = 1;                 // Abstand der Streckenrahmen (m)

// ------------------------------------------------------------------ Hilfen
const grad3 = (() => { const t = new T.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, T.LuminanceFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
// Standardmaterial (PBR) mit Spiegelung der Umgebung; Name 'toon' aus der Comic-Fassung beibehalten
export const toon = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.42, metalness: 0.35 }, o || {}));
const INK = false; // Tuschekonturen (Comic) aus
export const glow = c => new T.MeshBasicMaterial({ color: c });
const rnd = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const R = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tuschekontur: Rueckseiten entlang der Normalen aufgeblasen (funktioniert auch instanziert)
export function inkMat(th, spin) {
  const m = new T.MeshBasicMaterial({ color: 0x0a0618, side: T.BackSide });
  m.visible = INK;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = SPIN_TIME;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed = vec3(position) + normalize(normal) * ' + th.toFixed(3) + ';' + (spin ? ' transformed = spinRot(transformed);' : ''));
    if (spin) sh.vertexShader = sh.vertexShader.replace('void main() {', SPIN_GLSL + '\nvoid main() {');
  };
  return m;
}
// Eigendrehung instanzierter Objekte (Asteroiden) im Vertex-Shader
export const SPIN_TIME = { value: 0 };
const SPIN_GLSL = `
  vec3 spinRot(vec3 p) {
    #ifdef USE_INSTANCING
      vec3 o = instanceMatrix[3].xyz;
      float a = uTime * (0.15 + fract(sin(dot(o, vec3(12.9, 78.2, 37.7))) * 43758.5) * 0.5);
      vec3 ax = normalize(vec3(sin(o.x), 1.0, cos(o.z)));
      float c = cos(a), s = sin(a);
      return p * c + cross(ax, p) * s + ax * dot(ax, p) * (1.0 - c);
    #else
      return p;
    #endif
  }`;
function spinToon(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = SPIN_TIME;
    sh.vertexShader = 'uniform float uTime;\n' + SPIN_GLSL + '\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = spinRot(vec3(normal));')
      .replace('#include <begin_vertex>', 'vec3 transformed = spinRot(vec3(position));');
  };
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
function merge(geos) { return T.BufferGeometryUtils.mergeBufferGeometries(geos.map(g => g.index ? g.toNonIndexed() : g)); }
function colorize(g, c) {
  const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
function addInked(parent, geo, mat, th) {
  const m = new T.Mesh(geo, mat), k = new T.Mesh(geo, inkMat(th == null ? 0.25 : th));
  parent.add(k, m); return m;
}
function instanced(parent, geo, mat, mats, ink, colors) {
  const im = new T.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  if (colors) colors.forEach((c, i) => im.setColorAt(i, new T.Color(c)));
  im.frustumCulled = false; parent.add(im);
  if (ink) { const k = new T.InstancedMesh(geo, ink, mats.length); mats.forEach((m, i) => k.setMatrixAt(i, m)); k.frustumCulled = false; parent.add(k); }
  return im;
}
const M4 = (p, q, s) => new T.Matrix4().compose(p, q || new T.Quaternion(), typeof s === 'number' ? new T.Vector3(s, s, s) : (s || new T.Vector3(1, 1, 1)));

// ------------------------------------------------------------------ Strecken
// Themen (Index wie bisher: 0 Stadt, 1 Asteroiden, 2 Kristallhoehle, 3 Pilzwelten, 4 Orbitalstation, 5 Mond)
export const ZONES = [
  { id: 'hafen', name: 'Orbit-Stadt', sky: [0x0c0a2a, 0x7a3a8a, 0xff9a6a], fog: 0x4a3070, key: 0xffe0c8, hemi: [0xd8a8ff, 0x2a1a5a] },
  { id: 'asteroiden', name: 'Asteroidengürtel', sky: [0x020414, 0x10306a, 0x3a6ab5], fog: 0x14244e, key: 0xeef2ff, hemi: [0x7fa2df, 0x1a1420], amb: 0.38 },
  { id: 'kristall', name: 'Kristallhöhle', sky: [0x05020f, 0x2a1050, 0x6a3ab0], fog: 0x140a28, key: 0xd8c8ff, hemi: [0x8a6ad0, 0x101828], amb: 0.42 },
  { id: 'dschungel', name: 'Pilzwelten', sky: [0x01141a, 0x0f5560, 0x5ad8b0], fog: 0x124a50, key: 0xf4ffe8, hemi: [0x8affd8, 0x2a1440] },
  { id: 'station', name: 'Orbitalstation', sky: [0x04030f, 0x241a5a, 0x8a6ad0], fog: 0x1c1840, key: 0xfff4ec, hemi: [0xa8b8ff, 0x14182a], amb: 0.4 },
  { id: 'mond', name: 'Mondbasis', sky: [0x000002, 0x060a16, 0x1a2a48], fog: 0x0c1222, key: 0xffffff, hemi: [0x5a6478, 0x1a1a1e], amb: 0.22 },
];
// Vier ruhige Runden: weite Boegen, sanfte Hoehen, keine Rollen und Spruenge.
// shape: Ellipse a x b mit sanfter Welle (m, p), Hoehe h (q Wellen); seg: [Thema, von, bis] als Anteil der Runde
export const TRACKS = [
  { id: 'stadt', name: 'Orbit-Stadt', sub: 'Durch die Hochhausschluchten zur Orbitalstation', shape: { a: 440, b: 310, m: 0.17, p: 3, ph: 0.4, h: 16, q: 3 }, seg: [[0, 0, 0.6], [4, 0.6, 0.9], [0, 0.9, 1]] },
  { id: 'mond', name: 'Mondbasis', sub: 'Kraterlandschaft, Kuppeln und ein neugieriges UFO', shape: { a: 410, b: 330, m: 0.2, p: 3, ph: 1.1, h: 11, q: 3 }, seg: [[5, 0, 1]] },
  { id: 'mine', name: 'Kristallmine', sub: 'Vom Asteroidengürtel in die leuchtende Höhle', shape: { a: 450, b: 290, m: 0.16, p: 4, ph: 0.2, h: 18, q: 3 }, seg: [[1, 0, 0.42], [2, 0.42, 0.94], [1, 0.94, 1]] },
  { id: 'pilz', name: 'Pilzwelten', sub: 'Schwebende Inseln über einem grünen Gasriesen', shape: { a: 420, b: 320, m: 0.2, p: 3, ph: 2.0, h: 20, q: 3 }, seg: [[3, 0, 1]] },
];
export const ZONE_ORDER = [0, 1, 2, 3, 4, 5];
// Section-Control: 10 % der Runde; die Parkbucht der Polizei liegt kurz hinter dem Ausgang auf der rechten Seite
export const SECTION = { from: 0.58, to: 0.68, bay0: 85, bay1: 155, bayW: 6.4 };
// feste Sonnenrichtung (Licht, Schatten, Sonne am Himmel)
export const SUN_DIR = new T.Vector3(0.55, 0.42, -0.72).normalize();

const RELIEF = 0.3;            // Anteil der Höhenwelle der Strecken (Kevin, 09.12.2026: weniger Auf und Ab)
export const LAP_M = 3150;
export function buildTrack(def) {
  // Rundenlänge wie bei allen Strecken (LAP_M, Vorgabe Flo): der Grundriss wird passend vergrößert, die Höhen bleiben
  const S = def.shape, n = 28; let k = 1, curve = null;
  for (let it = 0; it < 4; it++) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = -i / n * Math.PI * 2, w = 1 + S.m * Math.sin(S.p * a + S.ph);
      pts.push(new T.Vector3(S.a * k * Math.sin(a) * w, S.h + S.h * RELIEF * Math.sin(S.q * a + S.ph * 2), (-S.b * Math.cos(a) * w + S.b) * k));
    }
    curve = new T.CatmullRomCurve3(pts, true, 'centripetal'); k *= LAP_M / curve.getLength();
  }
  const L = curve.getLength(), N = Math.round(L / STEP);
  const P = [], Tg = [], Up = [], Rt = [], F = [];
  for (let i = 0; i < N; i++) { const u = i / N; P.push(curve.getPointAt(u)); Tg.push(curve.getTangentAt(u).normalize()); F.push(u); }
  // sanfte Ueberhoehung aus der Kruemmung (Auslegung 26 m/s, hoechstens ca. 14 Grad), geglaettet
  const KS = new Float32Array(N), bank = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Tg[(i - 5 + N) % N], b = Tg[(i + 5) % N];
    KS[i] = -new T.Vector3().crossVectors(a, b).y / 10;
    bank[i] = Math.max(-0.34, Math.min(0.34, Math.atan(26 * 26 * KS[i] / 9.8) * 0.75));
  }
  const sm = new Float32Array(N);
  for (let i = 0; i < N; i++) { let acc = 0; for (let j = -30; j <= 30; j++) acc += bank[(i + j + N) % N]; sm[i] = acc / 61; }
  const up0 = new T.Vector3(0, 1, 0), q = new T.Quaternion();
  for (let i = 0; i < N; i++) {
    const t = Tg[i], up = up0.clone().addScaledVector(t, -t.dot(up0)).normalize();
    q.setFromAxisAngle(t, sm[i]); up.applyQuaternion(q);
    Up.push(up); Rt.push(new T.Vector3().crossVectors(t, up).normalize());
  }
  const zoneAt = f => { for (const sg of def.seg) if (f >= sg[1] && f < sg[2]) return sg[0]; return def.seg[0][0]; };
  const Z = F.map(zoneAt);
  const tr = { L: N, P, T: Tg, Up, Rt, F, Z, KS, jump: { s0: -1e6, s1: -1e6, h: 0 }, curve, def };
  tr.frame = (s, out) => {
    s = ((s % N) + N) % N; const i = Math.floor(s), j = (i + 1) % N, t = s - i;
    out.p.copy(P[i]).lerp(P[j], t); out.t.copy(Tg[i]).lerp(Tg[j], t).normalize();
    out.up.copy(Up[i]).lerp(Up[j], t).normalize(); out.r.copy(Rt[i]).lerp(Rt[j], t).normalize();
    out.zone = Z[i]; return out;
  };
  tr.sOfIndex = f => Math.max(0, F.findIndex(x => x >= f));
  return tr;
}

// ------------------------------------------------------------------ Streckenkoerper
const ROAD_VS = `
  attribute vec3 color; varying vec2 vUv; varying vec3 vN; varying vec3 vC; varying vec3 vW; varying float vFog;
  void main() { vUv = uv; vC = color; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
    vec4 mv = viewMatrix * w; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`;
const ROAD_FS = `
  uniform float uTime; uniform float uKey; uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar; uniform vec3 uLight;
  uniform vec3 uSkyA; uniform vec3 uSkyB; uniform vec3 uKeyCol;
  varying vec2 vUv; varying vec3 vN; varying vec3 vC; varying vec3 vW; varying float vFog;
  float hex(vec2 p) { p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
  void main() {
    float u = vUv.x, s = vUv.y;
    vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
    vec3 base = mix(vec3(0.075, 0.075, 0.11), vC * 0.2, 0.25);
    // Plattenfugen quer und feines Waben-Relief
    float joint = 1.0 - smoothstep(0.0, 0.03, abs(fract(s / 6.0) - 0.5) - 0.47);
    float h = hex(vec2(u * 14.0, s) / 1.2);
    float relief = 1.0 - smoothstep(0.0, 0.05, h);
    base *= 1.0 - 0.35 * joint;
    base += vC * 0.035 * relief;
    float rough = 0.35 + 0.3 * relief;
    float diff = 0.3 + 0.7 * max(dot(n, uLight), 0.0);
    vec3 R = reflect(-V, n);
    float spec = pow(max(dot(R, uLight), 0.0), 40.0) * 0.5;
    float fres = pow(1.0 - max(dot(n, V), 0.0), 4.0);
    vec3 env = mix(uSkyB, uSkyA, clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
    vec3 col = base * diff * (0.75 + 0.35 * uKey) + env * (0.06 + 0.55 * fres) * (1.0 - rough * 0.5) + uKeyCol * spec;
    float fw = fwidth(u) * 1.5;
    // Spurlinien (gestrichelt, leuchtend), Randlinien
    float dash = step(0.45, fract(s / 8.0));
    float lane = (1.0 - smoothstep(0.006, 0.006 + fw, abs(u - 1.0 / 3.0))) + (1.0 - smoothstep(0.006, 0.006 + fw, abs(u - 2.0 / 3.0)));
    col = mix(col, vC * 1.4 + 0.25, lane * dash);
    float edge = (1.0 - smoothstep(0.022, 0.022 + fw, u)) + smoothstep(0.978 - fw, 0.978, u);
    col = mix(col, vec3(1.0), edge * 0.9);
    // Laufende Lichtpulse am Rand (Geschwindigkeitsgefuehl)
    float pulse = smoothstep(0.92, 1.0, fract(s / 40.0 - uTime * 0.6));
    float inner = (1.0 - smoothstep(0.03, 0.06, u)) + smoothstep(0.94, 0.97, u);
    col += vC * pulse * inner * 0.3;
    float f = smoothstep(uFogNear, uFogFar, vFog);
    gl_FragColor = vec4(mix(col, uFogColor, f), 1.0);
  }`;
export const SHARED = {
  uTime: { value: 0 }, uKey: { value: 1 }, uFogColor: { value: new T.Color() }, uFogNear: { value: 120 }, uFogFar: { value: 1500 },
  uLight: { value: new T.Vector3(0.3, 0.8, 0.4).normalize() }, uSkyA: { value: new T.Color() }, uSkyB: { value: new T.Color() }, uKeyCol: { value: new T.Color(1, 1, 1) },
};

export function buildTrackMesh(tr, scene) {
  const N = tr.L, g = new T.Group(); scene.add(g);
  const zoneCol = tr.Z.map(z => new T.Color([0x4de8ff, 0x7aa8ff, 0xd77aff, 0x5dffb0, 0xff6ad5, 0xbcd6ff][z]));
  // weich ueberblenden zwischen Zonen
  const cols = zoneCol.map((c, i) => { const a = new T.Color(); for (let j = -30; j <= 30; j += 5) a.add(zoneCol[(i + j + N) % N]); return a.multiplyScalar(1 / 13); });
  const inGap = i => i > tr.jump.s0 && i < tr.jump.s1;
  // Fahrbahn
  {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = tr.P[k], r = tr.Rt[k], up = tr.Up[k], c = cols[k];
      for (const side of [-1, 1]) {
        const v = p.clone().addScaledVector(r, side * W / 2);
        pos.push(v.x, v.y, v.z); nor.push(up.x, up.y, up.z); uv.push(side < 0 ? 0 : 1, i); col.push(c.r, c.g, c.b);
      }
      if (i < N && !inGap(i)) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: SHARED, vertexShader: ROAD_VS, fragmentShader: ROAD_FS, side: T.DoubleSide, extensions: { derivatives: true } }));
    m.frustumCulled = false; g.add(m);
  }
  // Schale (Bordwaende und Unterseite), harte Kanten
  const prof = [[-W / 2, 0], [-W / 2, 0.55], [-W / 2 - 0.7, 0.55], [-W / 2 - 0.7, -1.6], [W / 2 + 0.7, -1.6], [W / 2 + 0.7, 0.55], [W / 2, 0.55], [W / 2, 0]];
  {
    const pos = [], nor = [], col = [], idx = []; let vi = 0;
    for (let sgi = 0; sgi < prof.length - 1; sgi++) {
      const [ax, ay] = prof[sgi], [bx, by] = prof[sgi + 1];
      const nx = by - ay, ny = -(bx - ax), nl = Math.hypot(nx, ny);
      const base = vi;
      for (let i = 0; i <= N; i++) {
        const k = i % N, p = tr.P[k], r = tr.Rt[k], up = tr.Up[k];
        const shade = sgi === 3 ? 0.35 : (sgi === 1 || sgi === 5 ? 1.0 : 0.6);
        const c = new T.Color(0x2b2350).lerp(cols[k], 0.25).multiplyScalar(shade);
        for (const [x, y] of [[ax, ay], [bx, by]]) {
          const v = p.clone().addScaledVector(r, x).addScaledVector(up, y);
          pos.push(v.x, v.y, v.z);
          const n = r.clone().multiplyScalar(-nx / nl).addScaledVector(up, -ny / nl);
          nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); vi++;
        }
        if (i < N && !inGap(i)) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new T.Mesh(geo, toon(0xffffff, { vertexColors: true, side: T.DoubleSide, metalness: 0.75, roughness: 0.3 })); m.frustumCulled = false; g.add(m);
  }
  // Leuchtleisten oben auf den Borden und unten an der Kante
  {
    const pos = [], col = [], idx = []; let vi = 0;
    const strip = (x0, x1, y, dark) => {
      const base = vi;
      for (let i = 0; i <= N; i++) {
        const k = i % N, p = tr.P[k], r = tr.Rt[k], up = tr.Up[k], c = cols[k].clone().multiplyScalar(dark ? 0.9 : 1.6);
        for (const x of [x0, x1]) { const v = p.clone().addScaledVector(r, x).addScaledVector(up, y); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); vi++; }
        if (i < N && !inGap(i)) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    strip(-W / 2 - 0.55, -W / 2 - 0.15, 0.57); strip(W / 2 + 0.15, W / 2 + 0.55, 0.57);
    strip(-W / 2 - 0.72, -W / 2 - 0.72 + 0.01, -1.3, true);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })); m.frustumCulled = false; g.add(m);
  }
  // Streben-Helfer: Zylinder zwischen zwei Punkten
  const Y1 = new T.Vector3(0, 1, 0);
  const strut = (a, b, r, seg) => { const d = b.clone().sub(a), l = d.length(), c = new T.CylinderGeometry(r, r, l, seg || 6); c.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y1, d.normalize()))); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return c; };
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const frameQ = i => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[i], tr.Up[i], tr.T[i].clone().negate()));
  const steel = toon(0x8a93a6, { roughness: 0.35, metalness: 0.9 }), darkSteel = toon(0x2c3140, { roughness: 0.45, metalness: 0.85 });
  // Fachwerk-Portal alle 60 m (ausser im Tunnel): vier Stiele, Diagonalen, Obergurt als Gittertraeger, Scheinwerfer je Spur
  {
    const parts = [], X = W / 2 + 1.1, H0 = 6.4, H1 = 7.5;
    for (const sx of [-1, 1]) {
      for (const z of [-0.55, 0.55]) parts.push(strut(V3(sx * X, 0.4, z), V3(sx * X, H1, z), 0.16, 8));
      for (let y = 0.6; y < H0 - 0.5; y += 1.45) { parts.push(strut(V3(sx * X, y, -0.55), V3(sx * X, y + 1.45, 0.55), 0.07)); parts.push(strut(V3(sx * X, y, -0.55), V3(sx * X, y, 0.55), 0.07)); }
      parts.push(new T.BoxGeometry(1.1, 0.4, 1.9).translate(sx * X, 0.5, 0));
    }
    for (const z of [-0.55, 0.55]) for (const y of [H0, H1]) parts.push(strut(V3(-X, y, z), V3(X, y, z), 0.12, 8));
    const nb = 12;
    for (let k = 0; k < nb; k++) {
      const xa = -X + (2 * X) * k / nb, xb = -X + (2 * X) * (k + 1) / nb;
      for (const z of [-0.55, 0.55]) parts.push(strut(V3(xa, k % 2 ? H1 : H0, z), V3(xb, k % 2 ? H0 : H1, z), 0.06));
      parts.push(strut(V3(xa, H1, -0.55), V3(xb, H1, 0.55), 0.05)); parts.push(strut(V3(xa, H0, -0.55), V3(xa, H0, 0.55), 0.05));
    }
    for (const lx of [-W / 3, 0, W / 3]) { parts.push(new T.BoxGeometry(1.5, 0.35, 0.7).translate(lx, H0 - 0.35, 0)); parts.push(strut(V3(lx, H0 - 0.2, 0), V3(lx, H0, 0), 0.08)); }
    const gantry = merge(parts), mats = [], lamps = [], lc = [];
    for (let i = 60; i < N - 40; i += 120) {
      if (tr.Z[i] === 2 || inGap(i)) continue;
      const q = frameQ(i), p = tr.P[i], r = tr.Rt[i], up = tr.Up[i];
      mats.push(M4(p, q, 1));
      for (const lx of [-W / 3, 0, W / 3]) { lamps.push(M4(p.clone().addScaledVector(r, lx).addScaledVector(up, H0 - 0.56), q, new T.Vector3(0.62, 0.06, 0.26))); lc.push(cols[i].clone().lerp(new T.Color(0xffffff), 0.5).getHex()); }
      for (const sx of [-1, 1]) { lamps.push(M4(p.clone().addScaledVector(r, sx * X).addScaledVector(up, H1 + 0.3), q, 0.2)); lc.push(0xff4030); }
    }
    instanced(g, gantry, steel, mats);
    // Kamerablitze: jedes Portal blitzt ab und zu kurz auf
    {
      const fp = [], fph = [];
      mats.forEach((m, k) => { for (const lx of [-W / 3, W / 3]) { const v = new T.Vector3(lx, H0 - 0.9, 0.4).applyMatrix4(m); fp.push(v.x, v.y, v.z); fph.push(k * 0.37 + (lx > 0 ? 0.5 : 0)); } });
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('aPh', new T.Float32BufferAttribute(fph, 1));
      const fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: SHARED.uTime },
        vertexShader: 'attribute float aPh; uniform float uTime; varying float vF; void main() { float c = uTime * 0.13 + aPh; float id = floor(c); float ph = fract(c); float on = step(fract(sin(id * 91.7 + aPh * 13.0) * 4375.5), 0.55); vF = on * (smoothstep(0.0, 0.004, ph) * (1.0 - smoothstep(0.004, 0.02, ph)) + 0.6 * smoothstep(0.03, 0.034, ph) * (1.0 - smoothstep(0.034, 0.05, ph))); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = vF * min(260.0, 2600.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying float vF; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.98, 0.95) * pow(max(0.0, 1.0 - r), 2.0) * vF * 1.6, 1.0); }' });
      const fpts = new T.Points(fg, fm); fpts.frustumCulled = false; g.add(fpts);
    }
    instanced(g, new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), lamps, null, lc);
  }
  // Leitplanke: Pfosten alle 4 m, zwei Holme; Tragwerk unter der Fahrbahn: Querrippen alle 10 m, Laengsrohre, Diagonalen
  {
    const posts = [], rails = [], ribs = [], pipes = [], lights = [], lcol = [];
    const bayA = tr.sOfIndex(SECTION.to) + SECTION.bay0, bayB = tr.sOfIndex(SECTION.to) + SECTION.bay1;
    const railG = new T.CylinderGeometry(0.06, 0.06, 1, 6).rotateX(Math.PI / 2), pipeG = new T.CylinderGeometry(0.22, 0.22, 1, 8).rotateX(Math.PI / 2);
    for (let i = 0; i < N; i += 4) {
      if (inGap(i) || inGap(i + 4)) continue;
      const j = (i + 4) % N, q = frameQ(i), p = tr.P[i], r = tr.Rt[i], up = tr.Up[i];
      for (const sx of [-1, 1]) {
        if (sx > 0 && i >= bayA - 2 && i <= bayB + 2) continue;      // Einfahrt zur Parkbucht bleibt frei
        const a = p.clone().addScaledVector(r, sx * (W / 2 + 0.35)), b = tr.P[j].clone().addScaledVector(tr.Rt[j], sx * (W / 2 + 0.35));
        posts.push(M4(a.clone().addScaledVector(up, 0.95), q, new T.Vector3(0.12, 0.8, 0.12)));
        for (const h of [1.0, 1.32]) {
          const a2 = a.clone().addScaledVector(up, h), b2 = b.clone().addScaledVector(tr.Up[j], h), m = new T.Matrix4().lookAt(a2, b2, up);
          rails.push(new T.Matrix4().compose(a2.clone().lerp(b2, 0.5), new T.Quaternion().setFromRotationMatrix(m), new T.Vector3(1, 1, a2.distanceTo(b2))));
        }
        if (i % 20 === 0) { lights.push(M4(a.clone().addScaledVector(up, 1.45), q, 0.13)); lcol.push(cols[i].clone().lerp(new T.Color(0xffffff), 0.3).getHex()); }
      }
      if (i % 12 === 0) {
        ribs.push(M4(p.clone().addScaledVector(up, -2.15), q, new T.Vector3(W + 2.2, 1.1, 0.35)));
        const k = (i + 12) % N;
        if (!inGap(i + 12)) for (const sx of [-0.8, 0, 0.8]) {
          const a2 = p.clone().addScaledVector(r, sx * W / 2).addScaledVector(up, -2.5), b2 = tr.P[k].clone().addScaledVector(tr.Rt[k], sx * W / 2).addScaledVector(tr.Up[k], -2.5), m = new T.Matrix4().lookAt(a2, b2, up);
          pipes.push(new T.Matrix4().compose(a2.clone().lerp(b2, 0.5), new T.Quaternion().setFromRotationMatrix(m), new T.Vector3(1, 1, a2.distanceTo(b2))));
        }
      }
    }
    instanced(g, new T.BoxGeometry(1, 1, 1), darkSteel, posts);
    instanced(g, railG, steel, rails);
    instanced(g, new T.BoxGeometry(1, 1, 1), darkSteel, ribs);
    instanced(g, pipeG, steel, pipes);
    instanced(g, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), lights, null, lcol);
  }
  return g;
}

// ------------------------------------------------------------------ Rauschen und Texturen (Relief, Planeten)
const _h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y, s, wrap) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const W2 = wrap || 1e9, a = (i, j) => _h(((xi + i) % W2 + W2) % W2, ((yi + j) % W2 + W2) % W2, s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v;
}
function fbm2(x, y, s, oct, wrap) { let f = 0, a = 0.5, fr = 1; for (let o = 0; o < oct; o++) { f += a * vnoise(x * fr, y * fr, s + o * 7, wrap ? wrap * fr : 0); a *= 0.5; fr *= 2; } return f; }
// kachelbare Hoehenkarte -> Normalmap
export function reliefTex(size, cells, seed, craters) {
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = fbm2(x / size * cells, y / size * cells, seed, 5, cells);
  if (craters) {
    for (let c = 0; c < craters; c++) {
      const cx = _h(c, 1, seed) * size, cy = _h(c, 2, seed) * size, r = (0.02 + Math.pow(_h(c, 3, seed), 3) * 0.12) * size;
      for (let y = Math.floor(cy - r * 1.4); y < cy + r * 1.4; y++) for (let x = Math.floor(cx - r * 1.4); x < cx + r * 1.4; x++) {
        const d = Math.hypot(x - cx, y - cy) / r, i = ((y + size) % size) * size + ((x + size) % size);
        if (d < 1) H[i] -= 0.35 * (1 - d * d); else if (d < 1.4) H[i] += 0.12 * (1 - (d - 1) / 0.4);
      }
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = size; const ctx = c.getContext('2d'); const img = ctx.createImageData(size, size);
  const k = size / 64;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const hl = H[y * size + (x + size - 1) % size], hr = H[y * size + (x + 1) % size], hd = H[((y + size - 1) % size) * size + x], hu = H[((y + 1) % size) * size + x];
    const nx = (hl - hr) * k, ny = (hd - hu) * k, nz = 1, l = Math.hypot(nx, ny, nz), i = (y * size + x) * 4;
    img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// Planetentextur: 'gas' (verwirbelte Baender), 'rock' (Kontinente/Krater), 'earth' (Meer, Land, Wolken)
function planetTex(kind, colors, seed) {
  const w = 1024, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const img = x.createImageData(w, h);
  const spot = { u: 0.3 + _h(seed, 1, 2) * 0.4, v: 0.55 + _h(seed, 2, 2) * 0.15 };
  const cols = colors.map(cc => new T.Color(cc));
  const tmp = new T.Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * 8, v = j / h * 4;
    let t;
    if (kind === 'gas') {
      // verwirbelte Baender, feine Schlieren, ein grosser Sturm
      const warp = fbm2(u * 0.8, v * 2, seed, 5, 6.4) * 2.2, fine = fbm2(u * 6, v * 22, seed + 5, 4, 48);
      const du = (i / w - spot.u) * 5.5, dv = (j / h - spot.v) * 9, sd = du * du + dv * dv, sw = sd < 1 ? (1 - sd) : 0;
      t = (Math.sin((j / h) * 26 + warp * 3 + sw * 6) * 0.5 + 0.5) * 0.62 + fbm2(u * 2, v * 6, seed + 3, 4) * 0.22 + fine * 0.16;
      t = t * (1 - sw * 0.6) + sw * 0.6 * (0.5 + 0.5 * Math.sin(Math.atan2(dv, du) * 2 + sd * 9));
    }
    else t = fbm2(u, v * 2, seed, 7, 8) * 0.8 + fbm2(u * 8, v * 16, seed + 11, 3, 64) * 0.2;
    let col;
    if (kind === 'earth') {
      const land = t > 0.52, ice = Math.abs(j / h - 0.5) > 0.42;
      col = ice ? tmp.set(0xf2f6ff) : land ? tmp.copy(cols[1]).lerp(cols[2], fbm2(u * 3, v * 3, seed + 9, 3)) : tmp.copy(cols[0]).multiplyScalar(0.7 + t * 0.6);
      // Kuesten etwas heller, Wolken liegen als eigene Schicht darueber
      if (!land && !ice && t > 0.49) col = tmp.clone().lerp(new T.Color(0x4aa8c8), (t - 0.49) * 20);
    } else {
      const f = t * (cols.length - 1), a = Math.min(cols.length - 2, Math.floor(f));
      col = tmp.copy(cols[a]).lerp(cols[a + 1], f - a);
    }
    const k = (j * w + i) * 4; img.data[k] = col.r * 255; img.data[k + 1] = col.g * 255; img.data[k + 2] = col.b * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

// ------------------------------------------------------------------ Himmel (Weltraum: Nebel, Sterne, Sonne)
export function buildSky(scene) {
  const mat = new T.ShaderMaterial({
    uniforms: { uTop: { value: new T.Color() }, uMid: { value: new T.Color() }, uLow: { value: new T.Color() }, uTime: SHARED.uTime, uSun: { value: SUN_DIR } },
    side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform float uTime; uniform vec3 uSun; varying vec3 vD;
      float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      const mat3 ROT = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
      float fbm(vec3 p) { float f = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { f += a * n3(p); p = ROT * p * 2.02 + 3.1; a *= 0.5; } return f; }
      float stars(vec3 d, float scale, float thr) {
        vec3 g = d * scale; vec3 c = floor(g); vec3 f = fract(g);
        float r = h3(c); if (r < thr) return 0.0;
        vec3 o = vec3(h3(c + 3.1), h3(c + 5.7), h3(c + 9.2)) * 0.7 + 0.15;
        float dd = length(f - o);
        return smoothstep(0.09, 0.0, dd) * (r - thr) / (1.0 - thr);
      }
      void main() {
        vec3 d = normalize(vD);
        float y = d.y;
        vec3 c = mix(uMid * 0.55, uTop, smoothstep(-0.1, 0.8, y));
        c = mix(c, uLow * 0.25, smoothstep(0.0, -0.6, y));
        // weiche Nebel mit Verwirbelung
        vec3 q = d * 1.3 + vec3(fbm(d * 1.4), fbm(d * 1.4 + 4.0), fbm(d * 1.4 + 8.0)) * 0.9;
        float n = fbm(q * 1.2);
        float neb = smoothstep(0.3, 0.95, n); neb *= neb;
        c += mix(uMid, uLow, smoothstep(0.35, 0.9, n)) * neb * 0.7;
        float wisp = smoothstep(0.35, 1.0, fbm(q * 2.2 + 5.0)); c += uLow * wisp * wisp * wisp * 0.5;
        // Milchstrassenband
        float band = exp(-pow(dot(d, normalize(vec3(0.3, 0.8, 0.5))) * 4.0, 2.0));
        c += vec3(0.55, 0.6, 0.75) * band * fbm(d * 9.0) * 0.18;
        // Sterne in drei Groessen, Funkeln
        float st = stars(d, 180.0, 0.82) + stars(d, 420.0, 0.8) * 0.6 + stars(d, 60.0, 0.94) * 1.6 + band * stars(d, 700.0, 0.7) * 0.5;
        st *= 0.75 + 0.25 * sin(uTime * 3.0 + h3(floor(d * 180.0)) * 50.0);
        c += vec3(st) * mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), h3(floor(d * 180.0) + 1.0));
        // Sternschnuppen: alle paar Sekunden zieht eine Leuchtspur ueber den Himmel
        for (int k = 0; k < 1; k++) {
          float fk = float(k), per = 7.0, tt = uTime / per + fk * 0.37, id = floor(tt), ph = fract(tt) * step(0.5, h3(vec3(id, 4.0, 9.0)));
          vec3 a = normalize(vec3(h3(vec3(id, fk, 1.0)) * 2.0 - 1.0, 0.35 + h3(vec3(id, fk, 2.0)) * 0.5, h3(vec3(id, fk, 3.0)) * 2.0 - 1.0));
          vec3 dirS = normalize(cross(a, vec3(0.3, 1.0, 0.2)) + vec3(0.0, -0.35, 0.0));
          vec3 head = normalize(a + dirS * (ph * 4.5 - 0.3));
          vec3 rel = d - head; float along = dot(rel, -dirS), across = length(rel + dirS * along);
          float streak = smoothstep(0.004, 0.0, across) * smoothstep(0.22, 0.0, along) * step(0.0, along) * step(ph, 0.16) * smoothstep(0.0, 0.03, ph);
          c += vec3(0.9, 0.95, 1.0) * streak * 2.5;
        }
        // Sonne mit Hof
        float sd = max(dot(d, uSun), 0.0);
        c += vec3(1.0, 0.95, 0.85) * (smoothstep(0.9993, 0.9996, sd) * 6.0 + pow(sd, 400.0) * 1.5 + pow(sd, 24.0) * 0.18);
        c += (h3(vec3(gl_FragCoord.xy, uTime)) - 0.5) / 200.0;   // feines Rauschen gegen sichtbare Farbstufen
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new T.Mesh(new T.SphereGeometry(4000, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
  return m;
}

// ------------------------------------------------------------------ Planeten: Oberflaeche wird im Shader berechnet (beliebig fein), Licht von der Sonne, kein Leuchtschein
const PLANET_FS = `
  uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uSun; uniform float uKind; uniform float uSeed; uniform float uTime;
  varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  const mat3 ROT = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
  float fbm(vec3 p) { float f = 0.0, a = 0.5; for (int i = 0; i < 8; i++) { f += a * n3(p); p = ROT * p * 2.03 + 1.7; a *= 0.5; } return f; }
  float fbm4(vec3 p) { float f = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { f += a * n3(p); p = ROT * p * 2.03 + 1.7; a *= 0.5; } return f; }
  float ridge(vec3 p) { float f = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { f += a * (1.0 - abs(n3(p) * 2.0 - 1.0)); p = ROT * p * 2.1 + 2.3; a *= 0.5; } return f; }
  // Krater: Zellen mit zufaelligem Mittelpunkt, Mulde, Rand und Zentralberg; liefert auch die Naehe zum Rand (fuer helle Auswurfstrahlen)
  vec2 craters(vec3 p, float sc) { vec3 g = p * sc, c = floor(g), f = fract(g); float h = 0.0, ray = 0.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 cc = c + o; float r = h3(cc + 7.3);
      if (r < 0.5) continue; vec3 ctr = o + vec3(h3(cc), h3(cc + 3.1), h3(cc + 5.7)); float rad = 0.16 + 0.32 * h3(cc + 9.2), d = length(f - ctr) / rad;
      h += (-0.6 * (1.0 - smoothstep(0.0, 0.85, d)) + 0.35 * exp(-pow((d - 1.0) / 0.16, 2.0)) + 0.18 * exp(-d * d * 30.0)) * rad;
      ray += step(0.9, r) * exp(-max(d - 1.0, 0.0) * 1.6) * step(1.0, d) * (0.5 + 0.5 * sin(atan(f.y - ctr.y, f.x - ctr.x) * 9.0 + r * 40.0)); }
    return vec2(h, ray); }
  // helle und dunkle Sturm-Ovale auf Gasriesen
  float ovals(vec3 p) { vec3 g = p * vec3(7.0, 16.0, 7.0), c = floor(g), f = fract(g); float v = 0.0;
    for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(float(x), 0.0, float(z)); vec3 cc = c + o; float r = h3(cc + 2.2); if (r < 0.72) continue;
      vec3 ctr = o + vec3(h3(cc), 0.5, h3(cc + 4.4)); float d = length((f - ctr) * vec3(1.0, 1.8, 1.0)) / (0.18 + 0.2 * h3(cc + 6.1)); v += (r > 0.86 ? 1.0 : -0.7) * (1.0 - smoothstep(0.5, 1.0, d)); }
    return v; }
  vec3 ramp(float t) { t = clamp(t, 0.0, 1.0) * 3.0; return t < 1.0 ? mix(uC0, uC1, t) : t < 2.0 ? mix(uC1, uC2, t - 1.0) : mix(uC2, uC3, t - 2.0); }
  // Normale aus einem Hoehenwert kippen (Ableitungen im Bildraum)
  vec3 bumped(vec3 n, float h, float k) { vec3 dpx = dFdx(vW), dpy = dFdy(vW); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1);
    vec3 g = (hx * r1 + hy * r2) / (abs(det) + 1e-9) * sign(det); return normalize(n - k * g); }
  void main() {
    vec3 p = normalize(vP), n = normalize(vN), col; float spec = 0.0, glowN = 0.0, R = length(vP);
    if (uKind < 0.5) {
      // Gasriese: viele Baender, von Wirbeln verzogen, Schlieren in drei Feinheiten, grosser Sturm, Ovale, Wellen an den Bandkanten
      float lat = p.y;
      vec3 q = p * vec3(1.6, 5.0, 1.6) + uSeed;
      float w1 = fbm(q + vec3(uTime * 0.004, 0.0, 0.0)), w2 = fbm4(q * 3.1 + w1 * 2.0), w3 = fbm4(q * 9.0 + w2 * 3.0);
      float band = lat * 15.0 + (w1 - 0.5) * 2.6 + (w2 - 0.5) * 1.0 + (w3 - 0.5) * 0.4;
      vec3 sc = normalize(vec3(cos(uSeed), -0.32, sin(uSeed))); float sd = length((p - sc) * vec3(1.0, 2.1, 1.0)) / 0.2;
      float storm = 1.0 - smoothstep(0.0, 1.0, sd);
      band += storm * 3.0 * sin(atan(p.y - sc.y, dot(p - sc, cross(sc, vec3(0.0, 1.0, 0.0)))) * 2.0 + sd * 7.0);
      float t = 0.5 + 0.5 * sin(band); t = mix(t, 0.5 + 0.5 * sin(band * 3.1 + w2 * 4.0), 0.22);
      t = mix(t, fbm4(p * vec3(10.0, 80.0, 10.0) + w1 * 3.0), 0.24);
      col = ramp(t); col = mix(col, uC3 * 1.25, storm * 0.55);
      float ov = ovals(p + (w2 - 0.5) * 0.05); col = mix(col, ov > 0.0 ? vec3(1.0, 0.97, 0.9) : uC0 * 0.5, min(1.0, abs(ov)) * 0.55);
      col *= 0.8 + 0.4 * fbm4(p * vec3(30.0, 160.0, 30.0) + w3 * 4.0);
      col *= 0.92 + 0.16 * n3(p * vec3(90.0, 500.0, 90.0));
      col *= 1.0 - 0.4 * smoothstep(0.72, 1.0, abs(lat));
      n = bumped(n, t * R * 0.004, 1.0);
    } else if (uKind < 1.5) {
      // Felsmond: Hochlaender, dunkle Ebenen, Bergruecken, Krater in drei Groessen mit Zentralberg und hellen Strahlen, feines Geroell
      vec2 c1 = craters(p, 4.0), c2 = craters(p + 3.0, 11.0), c3 = craters(p + 7.0, 29.0);
      float base = fbm(p * 2.2 + uSeed), rg = ridge(p * 5.0 + uSeed), h = base + 0.22 * rg + c1.x + 0.5 * c2.x + 0.22 * c3.x + 0.03 * fbm4(p * 60.0);
      float mare = smoothstep(0.42, 0.52, fbm4(p * 1.3 + uSeed + 5.0));
      col = ramp(smoothstep(0.3, 1.0, base + 0.25 * rg)) * mix(0.55, 1.0, mare);
      col *= 0.8 + 0.4 * fbm4(p * 45.0); col += vec3(0.16) * min(1.0, c1.y + 0.6 * c2.y);
      col *= 1.0 + 0.5 * clamp(c1.x + c2.x, -0.25, 0.1);
      n = bumped(n, h * R * 0.05, 1.0);
    } else {
      // Bewohnte Welt: Kuesten in vielen Feinheiten, Schelfmeere, Waelder, Steppen, Wuesten nach Breite, Gebirge mit Schnee, Eiskappen, Wolken in zwei Schichten mit Schatten, Lichter bei Nacht
      float h = fbm(p * 2.4 + uSeed) + 0.22 * fbm(p * 11.0 + uSeed) + 0.06 * fbm4(p * 46.0), land = smoothstep(0.545, 0.556, h), lat = abs(p.y);
      float mnt = ridge(p * 7.0 + uSeed) * smoothstep(0.58, 0.72, h);
      vec3 sea = mix(uC0 * 0.45, uC0 * 1.3, smoothstep(0.3, 0.545, h)); sea = mix(sea, vec3(0.2, 0.62, 0.66), smoothstep(0.52, 0.545, h) * 0.6);
      float humid = fbm4(p * 5.0 + 9.0), dry = smoothstep(0.12, 0.28, lat) * (1.0 - smoothstep(0.34, 0.5, lat));
      vec3 grn = mix(uC1 * 0.8, uC1 * 1.2, fbm4(p * 30.0)); grn = mix(grn, uC2, smoothstep(0.45, 0.7, humid * (1.0 - dry) + dry * 0.9)); grn = mix(grn, vec3(0.78, 0.66, 0.44), dry * smoothstep(0.5, 0.65, 1.0 - humid));
      grn = mix(grn, vec3(0.4, 0.37, 0.34), smoothstep(0.5, 0.75, mnt)); grn = mix(grn, vec3(0.96), smoothstep(0.78, 0.95, mnt + lat * 0.3));
      col = mix(sea, grn, land); col = mix(col, vec3(0.93, 0.96, 1.0), smoothstep(0.78, 0.9, lat + (h - 0.5) * 0.3));
      spec = (1.0 - land) * 0.8;
      vec3 cq = p * 3.2 + vec3(uTime * 0.006, 0.0, uTime * 0.003); float sw = fbm4(cq * 0.7);
      float cl = fbm(cq + sw * 1.6) * 0.75 + fbm4(cq * 5.0 + sw * 3.0) * 0.25, cl2 = fbm(cq - uSun * 0.02 + sw * 1.6) * 0.75 + fbm4((cq - uSun * 0.02) * 5.0 + sw * 3.0) * 0.25;
      cl = smoothstep(0.5, 0.7, cl); cl2 = smoothstep(0.5, 0.7, cl2);
      float ndl0 = dot(n, uSun), city = smoothstep(0.82, 0.9, n3(p * 120.0)) * smoothstep(0.5, 0.62, fbm4(p * 9.0 + 3.0)) * land * smoothstep(0.02, -0.2, ndl0) * (1.0 - cl);
      n = bumped(n, (land * (mnt * 0.5 + h * 0.3)) * R * 0.01, 1.0);
      col *= 1.0 - 0.45 * cl2 * (1.0 - cl); col = mix(col, vec3(1.0), cl * 0.94); spec *= 1.0 - cl; glowN = city;
    }
    float ndl = dot(n, uSun), day = smoothstep(-0.12, 0.3, dot(normalize(vN), uSun));
    vec3 lit = col * (0.015 + 1.2 * day * max(ndl, 0.0) + 0.14 * day);
    vec3 hv = normalize(uSun + normalize(vV)); lit += vec3(1.0, 0.95, 0.85) * spec * pow(max(dot(n, hv), 0.0), 90.0) * day;
    lit += vec3(1.0, 0.8, 0.45) * glowN * 1.1;
    lit *= 0.5 + 0.5 * pow(max(dot(normalize(vN), normalize(vV)), 0.0), 0.4);     // Rand dunkelt ab, kein Schein
    gl_FragColor = vec4(lit, 1.0);
  }`;
function planet(r, colors, ring, kind) {
  const g = new T.Group(), K = kind === 'rock' ? 1 : kind === 'earth' ? 2 : 0, c = k => new T.Color(colors[Math.min(colors.length - 1, k)]);
  const pm = new T.ShaderMaterial({ fog: false,
    uniforms: { uC0: { value: c(0) }, uC1: { value: c(1) }, uC2: { value: c(2) }, uC3: { value: c(3) }, uSun: { value: SUN_DIR.clone() }, uKind: { value: K }, uSeed: { value: (r % 17) * 1.37 }, uTime: SHARED.uTime },
    extensions: { derivatives: true },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: PLANET_FS });
  const sph = new T.Mesh(new T.SphereGeometry(r, 128, 96), pm); sph.rotation.z = 0.35; g.add(sph);
  // Licht: Sonnenrichtung, etwas zur Strecke hin gedreht, damit man die beleuchtete Seite sieht (Dreiviertel-Phase)
  const toTrack = new T.Vector3();
  UPDATERS.push(t => { sph.rotation.y = t * 0.01; toTrack.copy(g.position).negate().normalize(); pm.uniforms.uSun.value.copy(SUN_DIR).multiplyScalar(0.75).addScaledVector(toTrack, 0.8).normalize(); });
  if (ring) {
    const rt = canvasTex(2048, 8, (x, w, h) => { for (let i = 0; i < w; i++) { const gap = Math.abs(i / w - 0.62) < 0.03 ? 0.08 : Math.abs(i / w - 0.3) < 0.012 ? 0.3 : 1, a = (0.3 + 0.7 * fbm2(i / 40, 0, r, 5)) * (0.55 + 0.45 * fbm2(i / 4, 1, r + 1, 3)) * gap * Math.min(1, i / 80, (w - i) / 80); x.fillStyle = `rgba(255,245,230,${a * 0.85})`; x.fillRect(i, 0, 1, h); } });
    const rg = new T.RingGeometry(r * 1.35, r * 2.3, 256, 1);
    const pos = rg.attributes.position, uv = rg.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const d = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (d - r * 1.35) / (r * 0.95), 0.5); }
    const rm = new T.Mesh(rg, new T.MeshBasicMaterial({ map: rt, transparent: true, side: T.DoubleSide, color: new T.Color(ring).multiplyScalar(0.8), depthWrite: false, fog: false }));
    rm.rotation.x = -Math.PI / 2 + 0.35; rm.rotation.y = 0.2; g.add(rm);
  }
  return g;
}

// ------------------------------------------------------------------ Zonen-Deko
function zoneFrames(tr, z) { const out = []; for (let i = 0; i < tr.L; i++) if (tr.Z[i] === z) out.push(i); return out; }
// Punkt neben der Strecke: seitlich d, Hoehe h (Weltachse)
function beside(tr, i, d, h) { const p = tr.P[i].clone(), r = tr.Rt[i]; const flat = new T.Vector3(r.x, 0, r.z).normalize(); return p.addScaledVector(flat, d).add(new T.Vector3(0, h, 0)); }
function clearOfTrack(tr, p, rad) {
  for (let i = 0; i < tr.L; i += 3) { if (tr.P[i].distanceToSquared(p) < rad * rad) return false; }
  return true;
}

// Wattzzz-Up-Logo wie im Spielmenue: gelbes Schild, dunkle Schrift in "Faster One", UP in Rot
let _logo = null;
export function logoTex() {
  return _logo || (_logo = canvasTex(512, 160, (x, w, h) => {
    x.fillStyle = '#07030f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd21f'; const r = 22; x.beginPath(); x.moveTo(8 + r, 8); x.arcTo(w - 8, 8, w - 8, h - 8, r); x.arcTo(w - 8, h - 8, 8, h - 8, r); x.arcTo(8, h - 8, 8, 8, r); x.arcTo(8, 8, w - 8, 8, r); x.fill();
    x.textBaseline = 'middle'; x.font = '84px "Faster One", Impact, sans-serif'; x.textAlign = 'left';
    const a = x.measureText('WATTZZZ').width, b = x.measureText(' UP').width, sc = Math.min(1, (w - 60) / (a + b)); x.save(); x.translate((w - (a + b) * sc) / 2, h / 2 + 6); x.scale(sc, 1);
    x.fillStyle = '#07030f'; x.fillText('WATTZZZ', 0, 0); x.fillStyle = '#e8262b'; x.fillText(' UP', a, 0); x.restore();
  }));
}
// Boost-Streifen (selten: einer je Runde), quer ueber die Fahrbahn
export function buildBoostPad(tr, scene, s) {
  const tex = canvasTex(256, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,150,40,0.28)'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffe27a'; x.lineWidth = 12; x.lineJoin = 'round'; for (let k = 0; k < 2; k++) { const y = 22 + k * 52; x.beginPath(); x.moveTo(40, y + 40); x.lineTo(128, y); x.lineTo(216, y + 40); x.stroke(); } });
  tex.wrapS = T.RepeatWrapping; tex.repeat.x = 3;
  const m = new T.Mesh(new T.PlaneGeometry(W - 1.6, 5), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  m.position.copy(tr.P[s]).addScaledVector(tr.Up[s], 0.04); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[s], tr.T[s], tr.Up[s])); scene.add(m); return m;
}
// Fassade: Paneele (Farbe) und Fenster (Leuchten), kachelbar
function facadeTex() {
  const draw = emi => canvasTex(256, 512, (x, w, h) => {
    x.fillStyle = emi ? '#000' : '#8e94a4'; x.fillRect(0, 0, w, h);
    const cw = 16, ch = 20;
    for (let r = 0; r < h / ch; r++) {
      const dark = _h(r, 3, 7) < 0.12, tone = _h(r, 5, 9);
      for (let c = 0; c < w / cw; c++) {
        const k = _h(c, r, 1);
        if (emi) {
          if (dark || k < 0.42) continue;
          const col = k > 0.97 ? '#ff7ad9' : k > 0.93 ? '#5ff4ff' : tone > 0.5 ? '#ffe9c0' : '#dfeaff';
          x.globalAlpha = 0.45 + 0.55 * _h(c, r, 4); x.fillStyle = col; x.fillRect(c * cw + 3, r * ch + 4, cw - 6, ch - 9); x.globalAlpha = 1;
        } else {
          x.fillStyle = '#343a4a'; x.fillRect(c * cw + 3, r * ch + 4, cw - 6, ch - 9);       // Glas
          x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(c * cw + 3, r * ch + 4, cw - 6, 2);
        }
      }
      if (!emi) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, r * ch, w, 2); }
    }
    if (!emi) for (let c = 0; c < w; c += 64) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(c, 0, 2, h); }
  });
  const a = draw(false), b = draw(true);
  for (const t of [a, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; }
  return { map: a, emi: b };
}
function scaleUV(g, su, sv) { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * su, uv.getY(k) * sv); return g; }

function buildHafen(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 0);
  let ymin = 1e9, cx = 0, cz = 0; for (const i of fr) { ymin = Math.min(ymin, tr.P[i].y); cx += tr.P[i].x; cz += tr.P[i].z; } cx /= fr.length; cz /= fr.length;
  let rad = 0; for (const i of fr) rad = Math.max(rad, Math.hypot(tr.P[i].x - cx, tr.P[i].z - cz));
  const GROUND = ymin - 230;                      // Strassenebene tief unter der Hochbahn: alle Tuerme stehen darauf
  const fac = facadeTex();
  const towers = [], trims = [], glows = [], placed = [];
  const pal = [0x6a7088, 0x565c78, 0x7a7488, 0x4c5670, 0x80889a, 0x5e5878];
  const accent = [0x5ff4ff, 0xff7ad9, 0xffe27a, 0x7affc8, 0xb08aff];
  for (let n = 0; n < 420; n++) {
    const i = pick(fr), side = rnd() < 0.5 ? -1 : 1, w = R(16, 34), dd = R(16, 34);
    const p = beside(tr, i, side * R(W / 2 + 22, 260), 0);
    if (!clearOfTrack(tr, p, Math.max(w, dd) * 0.8 + W / 2 + 10)) continue;
    if (placed.some(q => Math.abs(q.x - p.x) < (q.w + w) / 2 + 6 && Math.abs(q.z - p.z) < (q.d + dd) / 2 + 6)) continue;
    placed.push({ x: p.x, z: p.z, w, d: dd });
    const top = tr.P[i].y + R(25, 210) * (rnd() < 0.15 ? 1.4 : 1), round = rnd() < 0.3, col = pick(pal), acc = pick(accent);
    const tiers = rnd() < 0.75 ? 3 : 2; let y0 = GROUND, tw = w, td = dd, rest = top - GROUND;
    for (let tI = 0; tI < tiers; tI++) {
      const th = tI === tiers - 1 ? rest : rest * (tI === 0 ? R(0.62, 0.74) : R(0.5, 0.65)); rest -= th;
      let bg;
      if (round) { bg = scaleUV(new T.CylinderGeometry(tw / 2, tw / 2, th, 28, 1, true), Math.max(1, Math.round(Math.PI * tw / 24)), th / 48); trims.push(colorize(new T.CylinderGeometry(tw / 2, tw / 2, 0.1, 28).translate(p.x, y0 + th, p.z), 0x2a2e3a)); }
      else bg = scaleUV(new T.BoxGeometry(tw, th, td), 1, 1);
      if (!round) {   // UV je Seite nach Breite skalieren
        const uv = bg.attributes.uv, nrm = bg.attributes.normal;
        for (let k = 0; k < uv.count; k++) { const wide = Math.abs(nrm.getX(k)) > 0.5 ? td : tw; uv.setXY(k, uv.getX(k) * Math.max(1, Math.round(wide / 24)), uv.getY(k) * th / 48); }
      }
      bg.translate(p.x, y0 + th / 2, p.z); towers.push(colorize(bg, col));
      // Gesims und Leuchtband an der Stufenkante
      const edge = round ? new T.CylinderGeometry(tw / 2 + 0.5, tw / 2 + 0.5, 1.1, 28) : new T.BoxGeometry(tw + 1, 1.1, td + 1);
      trims.push(colorize(edge.translate(p.x, y0 + th, p.z), 0x242834));
      const band = round ? new T.CylinderGeometry(tw / 2 + 0.56, tw / 2 + 0.56, 0.28, 28, 1, true) : new T.BoxGeometry(tw + 1.12, 0.28, td + 1.12);
      glows.push(colorize(band.translate(p.x, y0 + th - 0.2, p.z), acc));
      y0 += th; tw *= R(0.62, 0.8); td *= R(0.62, 0.8);
    }
    // Dach: Technikaufbau, Mast mit Warnlicht, manchmal Landeplatz
    trims.push(colorize(new T.BoxGeometry(tw * 0.5, 2.4, td * 0.4).translate(p.x + tw * 0.1, y0 + 1.2, p.z), 0x30343f));
    if (rnd() < 0.6) { const mh = R(8, 26); trims.push(colorize(new T.CylinderGeometry(0.18, 0.4, mh, 6).translate(p.x - tw * 0.2, y0 + mh / 2, p.z - td * 0.15), 0x9aa3b8)); glows.push(colorize(new T.SphereGeometry(0.55, 8, 6).translate(p.x - tw * 0.2, y0 + mh + 0.3, p.z - td * 0.15), 0xff4030)); }
    else { trims.push(colorize(new T.CylinderGeometry(tw * 0.36, tw * 0.36, 0.5, 24).translate(p.x, y0 + 0.4, p.z), 0x1c1f28)); glows.push(colorize(new T.TorusGeometry(tw * 0.3, 0.12, 6, 32).rotateX(Math.PI / 2).translate(p.x, y0 + 0.7, p.z), 0x7affc8)); }
  }
  // Unterstadt: niedrige Bloecke auf der Strassenebene, damit der Blick nach unten Tiefe hat
  for (let n = 0; n < 900; n++) {
    const a = R(0, 6.283), d = Math.sqrt(rnd()) * (rad + 520), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, w = R(18, 46), dd = R(18, 46), hh = R(14, 90);
    if (placed.some(q => Math.abs(q.x - x) < (q.w + w) / 2 + 3 && Math.abs(q.z - z) < (q.d + dd) / 2 + 3)) continue;
    placed.push({ x, z, w, d: dd });
    const bg = new T.BoxGeometry(w, hh, dd), uv = bg.attributes.uv, nrm = bg.attributes.normal;
    for (let k = 0; k < uv.count; k++) { const wide = Math.abs(nrm.getX(k)) > 0.5 ? dd : w; uv.setXY(k, uv.getX(k) * Math.max(1, Math.round(wide / 24)), uv.getY(k) * hh / 48); }
    bg.translate(x, GROUND + hh / 2, z); towers.push(colorize(bg, pick(pal)));
    if (rnd() < 0.5) glows.push(colorize(new T.BoxGeometry(w + 0.6, 0.3, dd + 0.6).translate(x, GROUND + hh - 0.3, z), pick(accent)));
    trims.push(colorize(new T.BoxGeometry(w * 0.4, 2, dd * 0.3).translate(x + w * 0.15, GROUND + hh + 1, z), 0x30343f));
  }
  const tm = new T.MeshStandardMaterial({ vertexColors: true, map: fac.map, emissiveMap: fac.emi, emissive: 0xffffff, emissiveIntensity: 0.9, metalness: 0.75, roughness: 0.22, envMapIntensity: 1.1 });
  g.add(new T.Mesh(merge(towers), tm));
  g.add(new T.Mesh(merge(trims), toon(0xffffff, { vertexColors: true, metalness: 0.8, roughness: 0.4 })));
  const gm = merge(glows); gm.deleteAttribute('normal'); gm.deleteAttribute('uv');
  g.add(new T.Mesh(gm, new T.MeshBasicMaterial({ vertexColors: true })));
  // Strassenebene: leuchtendes Raster tief unten
  const grid = canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#06070d'; x.fillRect(0, 0, w, h);
    const B = 256;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const X = i * B, Y = j * B;
      // Hauptstrassen mit Fahrspuren und Laternenreihen
      x.fillStyle = '#12131c'; x.fillRect(X + 100, Y, 56, B); x.fillRect(X, Y + 100, B, 56);
      x.fillStyle = 'rgba(255,200,120,0.9)'; for (let k = 0; k < B; k += 16) { x.fillRect(X + 102, Y + k, 3, 3); x.fillRect(X + 151, Y + k + 8, 3, 3); x.fillRect(X + k, Y + 102, 3, 3); x.fillRect(X + k + 8, Y + 151, 3, 3); }
      x.fillStyle = 'rgba(140,210,255,0.55)'; for (let k = 0; k < B; k += 24) { x.fillRect(X + 127, Y + k, 2, 12); x.fillRect(X + k, Y + 127, 12, 2); }
      // Nebenstrassen und Hoefe in den Blocks
      for (const [bx, by] of [[0, 0], [156, 0], [0, 156], [156, 156]]) {
        x.strokeStyle = 'rgba(255,170,90,0.35)'; x.lineWidth = 2; x.strokeRect(X + bx + 8, Y + by + 8, 84, 84);
        x.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${120 + Math.random() * 80 | 0},255,0.22)`; x.fillRect(X + bx + 20 + Math.random() * 20, Y + by + 20 + Math.random() * 20, 26, 26);
        for (let k = 0; k < 26; k++) { x.fillStyle = `rgba(255,${190 + Math.random() * 60 | 0},${130 + Math.random() * 110 | 0},${0.35 + Math.random() * 0.6})`; x.fillRect(X + bx + 6 + Math.random() * 88, Y + by + 6 + Math.random() * 88, 2, 2); }
        if (Math.random() < 0.3) { x.beginPath(); x.arc(X + bx + 50, Y + by + 50, 22, 0, 7); x.strokeStyle = 'rgba(122,255,200,0.7)'; x.lineWidth = 3; x.stroke(); }
      }
    }
  });
  grid.wrapS = grid.wrapT = T.RepeatWrapping; grid.anisotropy = 8; grid.repeat.set((rad + 1500) / 220, (rad + 1500) / 220);
  const street = new T.Mesh(new T.CircleGeometry(rad + 1500, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: grid }));
  street.position.set(cx, GROUND, cz); g.add(street);
  // Flugverkehr: Lichtpunkte auf Bahnen zwischen den Tuermen
  {
    const NT = 420, a0 = new Float32Array(NT * 3), dir = new Float32Array(NT * 3), ph = new Float32Array(NT * 2), col = new Float32Array(NT * 3), c = new T.Color();
    for (let k = 0; k < NT; k++) {
      const lane = Math.floor(rnd() * 14), ang = (lane % 2 ? 0.5 : 2.1) + (lane % 3) * 0.2, y = ymin + R(-150, 120);
      const off = R(-rad, rad) * 0.9;
      a0[k * 3] = cx + Math.cos(ang + 1.57) * off; a0[k * 3 + 1] = y; a0[k * 3 + 2] = cz + Math.sin(ang + 1.57) * off;
      dir[k * 3] = Math.cos(ang); dir[k * 3 + 2] = Math.sin(ang); ph[k * 2] = rnd(); ph[k * 2 + 1] = R(25, 60) * (rnd() < 0.5 ? 1 : -1);
      c.set(ph[k * 2 + 1] > 0 ? 0xfff0d0 : 0xff5040); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(a0, 3)); pg.setAttribute('aDir', new T.BufferAttribute(dir, 3)); pg.setAttribute('aPh', new T.BufferAttribute(ph, 2)); pg.setAttribute('color', new T.BufferAttribute(col, 3));
    const pm = new T.ShaderMaterial({ uniforms: { uTime: SHARED.uTime, uLen: { value: (rad + 300) * 2 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 aDir; attribute vec2 aPh; attribute vec3 color; uniform float uTime; uniform float uLen; varying vec3 vC;
        void main() { float d = mod(aPh.x * uLen + uTime * aPh.y, uLen) - uLen * 0.5; vec4 mv = modelViewMatrix * vec4(position + aDir * d, 1.0); vC = color; gl_PointSize = clamp(260.0 / -mv.z, 1.0, 7.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.1, r), 1.0); }` });
    const pts = new T.Points(pg, pm); pts.frustumCulled = false; g.add(pts);
  }
  // Hinweistafeln: auf Masten am Streckenrand, quer zur Fahrtrichtung und dem Verkehr zugewandt
  const signs = [['ORBIT CITY', '#5ff4ff'], ['DOCK 7', '#ffe27a'], ['TRANSIT', '#ff7ad9'], ['ENERGIE', '#7affc8'], ['RAUMHAFEN', '#ffb070']];
  const mast = toon(0x8a93a6, { roughness: 0.35, metalness: 0.9 });
  for (let n = 0; n < 8; n++) {
    const [txt, c] = signs[n % signs.length];
    const tex = n % 3 === 1 ? logoTex() : canvasTex(512, 160, (x, w, h) => {
      x.fillStyle = 'rgba(6,8,20,0.92)'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5);
      x.font = '400 78px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = c; x.shadowBlur = 14; x.fillText(txt.split('').join(' '), w / 2, h / 2 + 4, w - 56);
    });
    const i = fr[Math.floor((n + 0.5) / 8 * fr.length)], side = n % 2 ? 1 : -1;
    if (Math.abs((i % 120) - 60) < 38 || i < 60) continue;                       // nicht an einem Portal oder am Start
    const G = new T.Group(); G.position.copy(tr.P[i]).addScaledVector(tr.Rt[i], side * (W / 2 + 4.6));
    G.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[i], tr.Up[i], tr.T[i].clone().negate())); g.add(G);
    const pole = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 9, 12), mast); pole.position.y = 3.2; G.add(pole);
    const arm = new T.Mesh(new T.BoxGeometry(3.4, 0.4, 1.2), mast); arm.position.set(-side * 1.6, -0.9, 0); G.add(arm);
    const board = new T.Mesh(new T.BoxGeometry(9.4, 3.2, 0.18), toon(0x1a1d26, { roughness: 0.5, metalness: 0.8 })); board.position.set(-side * 1.2, 9.4, 0); G.add(board);
    const face = new T.Mesh(new T.PlaneGeometry(9.1, 2.85), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.set(-side * 1.2, 9.4, 0.1); G.add(face);
  }
  const pl = planet(420, [0xc98a4c, 0xe6b070, 0x9a5a3a, 0xf0d0a0, 0xb06a40], 0xffe0c0, 'gas', 0xffc890); pl.position.set(cx - 1700, 500, cz - 900); g.add(pl);
  return g;
}

// Start und Ziel: zwei schlanke Lichttuerme links und rechts, nichts ueber der Fahrbahn. Jeder Turm traegt eine hohe Leuchttafel
// und eine Startampel; auf der Fahrbahn die Zielflagge zwischen zwei Lichtlinien.
function buildStart(tr, root) {
  const i = 0, p = tr.P[i], r = tr.Rt[i], up = tr.Up[i];
  const G = new T.Group(); G.position.copy(p);
  G.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, up, tr.T[i].clone().negate()));
  const white = new T.MeshStandardMaterial({ color: 0xeef1f6, roughness: 0.18, metalness: 0.75, envMapIntensity: 1.5 }), dark = new T.MeshStandardMaterial({ color: 0x14171e, roughness: 0.4, metalness: 0.9 });
  const chk = canvasTex(512, 64, (x, w, h) => { for (let a = 0; a < 32; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#0c0e14' : '#f4f6fa'; x.fillRect(a * 16, b * 16, 16, 16); } });
  const panel = txt => canvasTex(256, 1024, (x, w, h) => {
    x.fillStyle = '#080a12'; x.fillRect(0, 0, w, h);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#0c0e14' : '#f4f6fa'; x.fillRect(a * 32, b * 32, 32, 32); x.fillRect(a * 32, h - 128 + b * 32, 32, 32); }
    x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.font = '300 150px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = '#7affc8'; x.shadowBlur = 26; x.fillText(txt.split('').join(' '), 0, 8, h - 330); x.restore();
  });
  const X = W / 2 + 3.2, HT = 15;
  [-1, 1].forEach((sd, k) => {
    const T0 = new T.Group(); T0.position.x = sd * X; G.add(T0);
    // Turm: flache, nach oben verjuengte Scheibe mit runden Kanten, dunkler Sockel
    const tower = new T.Mesh(new T.CylinderGeometry(0.75, 1.15, HT, 40), white); tower.scale.set(1, 1, 2.3); tower.position.y = HT / 2 + 0.6; T0.add(tower);
    const base = new T.Mesh(new T.CylinderGeometry(1.5, 1.9, 1.2, 40), dark); base.scale.set(1, 1, 2.1); base.position.y = 0.4; T0.add(base);
    const cap = new T.Mesh(new T.SphereGeometry(0.76, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark); cap.scale.set(1, 0.7, 2.3); cap.position.y = HT + 0.6; T0.add(cap);
    // Leuchttafel zur Fahrbahn hin, Lichtfuge auf der Aussenseite
    const face = new T.Mesh(new T.PlaneGeometry(3.3, 11), new T.MeshBasicMaterial({ map: panel(k ? 'ZIEL' : 'START') })); face.position.set(-sd * 1.02, 8.4, 0); face.rotation.y = -sd * Math.PI / 2; T0.add(face);
    const frame = new T.Mesh(new T.BoxGeometry(0.16, 11.5, 3.7), dark); frame.position.set(-sd * 0.93, 8.4, 0); T0.add(frame);
    const seam = new T.Mesh(new T.BoxGeometry(0.1, HT - 2, 0.3), glow(0x7affc8)); seam.position.set(sd * 0.96, HT / 2 + 0.8, 0); T0.add(seam);
    // Startampel: fuenf Lichter uebereinander, zum Feld gewandt
    for (let j = 0; j < 5; j++) { const h = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.3, 20).rotateX(Math.PI / 2), dark); h.position.set(-sd * 0.2, 4.2 + j * 1.15, 2.2); T0.add(h); const l = new T.Mesh(new T.SphereGeometry(0.3, 14, 10), glow(0x7affc8)); l.position.set(-sd * 0.2, 4.2 + j * 1.15, 2.36); T0.add(l); }
    const beacon = new T.Mesh(new T.SphereGeometry(0.34, 14, 10), glow(0xfff0c0)); beacon.position.y = HT + 1.25; T0.add(beacon);
    const beam = new T.Mesh(new T.CylinderGeometry(2.4, 0.3, 70, 20, 1, true).translate(0, 35, 0), new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); beam.position.y = HT + 1.2; beam.rotation.z = -sd * 0.1; T0.add(beam);
  });
  // Fahrbahn: Zielflagge, davor und dahinter eine Lichtlinie
  const line = new T.Mesh(new T.PlaneGeometry(W, 2.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: chk, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); line.position.y = 0.03; G.add(line);
  for (const z of [-1.7, 1.7]) { const l = new T.Mesh(new T.PlaneGeometry(W, 0.22).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x7affc8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); l.position.set(0, 0.035, z); G.add(l); }
  root.add(G);
}

function asteroidGeo(seed, det) {
  // Kugel mit weichen Beulen; Ecken verschmolzen, damit die Schattierung glatt ist
  let g = new T.IcosahedronGeometry(1, det || 3); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = T.BufferGeometryUtils.mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new T.Vector3(), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    uv[i * 2] = (Math.atan2(v.z, v.x) / Math.PI * 0.5 + 0.5) * 3; uv[i * 2 + 1] = (Math.asin(Math.max(-1, Math.min(1, v.y))) / Math.PI + 0.5) * 2;
    const n = Math.sin(v.x * 2.3 + seed) * Math.sin(v.y * 2.1 + seed * 2) * Math.sin(v.z * 2.5 + seed * 3);
    const d = Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4.4 - seed) * Math.sin(v.z * 5.3 + seed * 2);
    v.multiplyScalar(1 + n * 0.3 + d * 0.07); p.setXYZ(i, v.x, v.y * 0.82, v.z);
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
function buildAsteroiden(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 1);
  for (let kind = 0; kind < 3; kind++) {
    const geo = asteroidGeo(kind * 1.7 + 0.3), mats = [], cols = [];
    for (let n = 0; n < 170; n++) {
      const i = pick(fr), side = rnd() < 0.5 ? -1 : 1;
      const big = rnd() < 0.12, s = big ? R(14, 34) : R(1.5, 7);
      const p = beside(tr, i, side * R(W / 2 + 6 + s, 220), R(-60, 70) * (big ? 1.5 : 1));
      if (!clearOfTrack(tr, p, s * 1.7 + W / 2 + 12)) continue;
      mats.push(M4(p, new T.Quaternion().setFromEuler(new T.Euler(R(0, 6), R(0, 6), R(0, 6))), s));
      cols.push(pick([0x6a5f66, 0x5a5560, 0x7a6658, 0x4f5462, 0x857a80]));
    }
    instanced(g, geo, spinToon(toon(0xffffff, { roughness: 0.95, metalness: 0.02, normalMap: ROCK_NM(), normalScale: new T.Vector2(0.6, 0.6), envMapIntensity: 0.25 })), mats, inkMat(0.06, true), cols);
  }
  // Leuchtkristalle auf einigen Brocken: kleine Glimmpunkte
  const pl = planet(380, [0xc98a4c, 0xe6b070, 0x9a5a3a, 0xf0d0a0, 0xb06a40], 0xffe0c0, 'gas', 0xffc890);
  const c = tr.P[fr[Math.floor(fr.length / 2)]];
  pl.position.set(c.x - 1200, 260, c.z - 900); g.add(pl);
  const moon = planet(90, [0x6a7078, 0xa8b0b8, 0x50545c, 0xc8ccd0], null, 'rock', 0x9fb8d0); moon.position.set(c.x - 700, 420, c.z + 300); g.add(moon);
  return g;
}

// ------------------------------------------------------------------ Kristallhoehle
// Felsroehre mit unruhigem Querschnitt, Kristallgruppen, die den Fels farbig anleuchten, Tropfsteine, Staub im Licht, Deckenfenster ins All.
function buildKristall(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 2); if (!fr.length) return g;
  const f0 = fr[0], f1 = fr[fr.length - 1], RAD = 19, SEG = 44, DS = 2;
  const rows = []; for (let i = f0; i <= f1; i += DS) rows.push(i); if (rows[rows.length - 1] !== f1) rows.push(f1);
  const radius = (a, i) => {
    const n = fbm2(a / (Math.PI * 2) * 7, i / 34, 3, 4, 7), big = fbm2(a / (Math.PI * 2) * 3, i / 120, 8, 2, 3);
    const mouth = 1 + 0.5 * (1 - sstep(0, 26, Math.min(i - f0, f1 - i)));       // Eingaenge weiten sich
    const floor = Math.sin(a) < -0.35 ? 0.62 + 0.38 * sstep(-1, -0.35, Math.sin(a)) : 1; // Boden etwas flacher
    return RAD * (0.78 + n * 0.5 + big * 0.35) * mouth * floor;
  };
  const wallAt = (i, a, inset) => {
    const p = tr.P[i], r = tr.Rt[i], up = tr.Up[i], rr = radius(a, i) - (inset || 0);
    return p.clone().addScaledVector(up, 4.5).addScaledVector(r, Math.cos(a) * rr).addScaledVector(up, Math.sin(a) * rr * 0.9);
  };
  // Kristallgruppen zuerst festlegen (sie beleuchten den Fels)
  const PAL = [[0x58e8ff, 0x9a7aff], [0xff6ad0, 0xb070ff], [0x6affc0, 0x58e8ff], [0xffb860, 0xff6ad0]];
  const clusters = [];
  for (let i = f0 + 14; i < f1 - 10; i += Math.floor(R(9, 17))) {
    const region = PAL[Math.floor(((i - f0) / (f1 - f0)) * PAL.length * 0.999)];
    const nC = rnd() < 0.35 ? 2 : 1;
    for (let c = 0; c < nC; c++) {
      let a = R(0, Math.PI * 2); if (Math.sin(a) < -0.25 && Math.abs(Math.cos(a)) < 0.75) a = Math.PI - a + (rnd() < 0.5 ? 0.9 : -0.9);  // nicht unter der Fahrbahn
      const pos = wallAt(i, a, 0.6), ctr = tr.P[i].clone().addScaledVector(tr.Up[i], 4.5);
      clusters.push({ pos, inward: ctr.sub(pos).normalize(), col: new T.Color(rnd() < 0.7 ? region[0] : region[1]), size: rnd() < 0.2 ? R(1.5, 2.3) : R(0.7, 1.3), i });
    }
  }
  // Felswand
  const NV = rows.length * (SEG + 1), pos = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), col = new Float32Array(NV * 3), idx = [];
  const sky = (i, a) => Math.sin(a) > 0.72 && fbm2(i / 46, a * 0.8, 5, 2) > 0.62;          // Deckenfenster
  const v = new T.Vector3();
  rows.forEach((i, ri) => {
    const near = clusters.filter(c => Math.abs(c.i - i) < 70);
    for (let k = 0; k <= SEG; k++) {
      const a = k / SEG * Math.PI * 2, o = (ri * (SEG + 1) + k);
      v.copy(wallAt(i, a)); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z; uv[o * 2] = k / SEG * 8; uv[o * 2 + 1] = i / 15;
      let cr = 0.012, cg = 0.01, cb = 0.02;
      for (const c of near) { const d2 = v.distanceToSquared(c.pos), w = c.size * c.size * 9 / (9 + d2); cr += c.col.r * w; cg += c.col.g * w; cb += c.col.b * w; }
      col[o * 3] = Math.min(1, cr); col[o * 3 + 1] = Math.min(1, cg); col[o * 3 + 2] = Math.min(1, cb);
      if (ri < rows.length - 1 && k < SEG && !(sky(i, a) && sky(i, a + 0.14))) { const b = o + SEG + 1; idx.push(o, o + 1, b, o + 1, b + 1, b); }
    }
  });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const rock = new T.MeshStandardMaterial({ color: 0x4a4458, roughness: 0.85, metalness: 0.15, normalMap: reliefTex(512, 7, 31), normalScale: new T.Vector2(1.5, 1.5), side: T.DoubleSide, envMapIntensity: 0.25 });
  // Der Schein der Kristalle liegt als Vertexfarbe vor und wird als Eigenleuchten addiert
  rock.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color;\nvarying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = color;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * (0.55 + 0.45 * diffuseColor.rgb) * 0.9;');
  };
  const wall = new T.Mesh(geo, rock); wall.frustumCulled = false; g.add(wall);
  // Kristalle: sechseckige Saeulen mit Spitze, glasig; innen ein leuchtender Kern
  const cg = merge([new T.CylinderGeometry(0.5, 0.62, 2.2, 6, 1, true).translate(0, 1.1, 0), new T.ConeGeometry(0.5, 0.9, 6, 1, true).translate(0, 2.65, 0)]);
  { const p = cg.attributes.position; cg.deleteAttribute('normal'); cg.computeVertexNormals(); }
  const mats = [], cores = [], cols = [], coreC = [], Y = new T.Vector3(0, 1, 0), q = new T.Quaternion(), tmp = new T.Color();
  for (const c of clusters) {
    const nn = Math.floor(R(5, 10));
    for (let k = 0; k < nn; k++) {
      const dir = c.inward.clone().add(new T.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(k === 0 ? 0.15 : 0.75)).normalize();
      q.setFromUnitVectors(Y, dir);
      const s = c.size * (k === 0 ? R(1.6, 2.4) : R(0.45, 1.3)), w = s * R(0.55, 0.9);
      const base = c.pos.clone().add(new T.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(c.size * 0.9)).addScaledVector(dir, -0.6 * s);
      mats.push(M4(base, q, new T.Vector3(w, s * 1.5, w))); tmp.copy(c.col).lerp(new T.Color(0xffffff), R(0.1, 0.45)); cols.push(tmp.getHex());
      cores.push(M4(base.clone().addScaledVector(dir, 0.15 * s), q, new T.Vector3(w * 0.5, s * 1.4, w * 0.5))); coreC.push(c.col.getHex());
    }
  }
  const glassy = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.62, envMapIntensity: 2.2, flatShading: true, emissive: 0x1a1030 });
  instanced(g, cg, new T.MeshBasicMaterial({ color: 0xffffff }), cores, null, coreC);
  const outer = instanced(g, cg, glassy, mats, null, cols); outer.renderOrder = 2;
  // weicher Lichtschein an jeder Gruppe
  {
    const hp = new Float32Array(clusters.length * 3), hc = new Float32Array(clusters.length * 3), hs = new Float32Array(clusters.length);
    clusters.forEach((c, k) => { const p = c.pos.clone().addScaledVector(c.inward, 1.5 * c.size); hp.set([p.x, p.y, p.z], k * 3); hc.set([c.col.r, c.col.g, c.col.b], k * 3); hs[k] = c.size; });
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('color', new T.BufferAttribute(hc, 3)); hg.setAttribute('aS', new T.BufferAttribute(hs, 1));
    const hm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: SHARED.uTime },
      vertexShader: `attribute vec3 color; attribute float aS; uniform float uTime; varying vec3 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = color * (0.8 + 0.2 * sin(uTime * 1.3 + position.x)); gl_PointSize = min(220.0, aS * 4200.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - r), 2.4) * 0.2, 1.0); }` });
    const halo = new T.Points(hg, hm); halo.frustumCulled = false; g.add(halo);
  }
  // Tropfsteine an Decke und Waenden
  {
    const sg = new T.ConeGeometry(1, 1, 12, 4); const p = sg.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setX(k, p.getX(k) * (1 + 0.25 * Math.sin(y * 9 + p.getZ(k) * 5))); } sg.translate(0, 0.5, 0); sg.computeVertexNormals();
    const sm = [];
    for (let n = 0; n < 260; n++) {
      const i = f0 + 6 + Math.floor(rnd() * (f1 - f0 - 12)), a = rnd() < 0.75 ? R(0.25, 0.75) * Math.PI : R(0, Math.PI * 2);
      if (Math.sin(a) < -0.2 && Math.abs(Math.cos(a)) < 0.8) continue;
      const base = wallAt(i, a, -0.4), ctr = tr.P[i].clone().addScaledVector(tr.Up[i], 4.5), dir = ctr.sub(base).normalize().lerp(new T.Vector3(0, Math.sin(a) > 0 ? -1 : 1, 0), 0.6).normalize();
      const len = R(1.5, 6.5) * (Math.sin(a) > 0.5 ? 1.3 : 0.7), wd = len * R(0.12, 0.22);
      sm.push(M4(base, new T.Quaternion().setFromUnitVectors(Y, dir), new T.Vector3(wd, len, wd)));
    }
    instanced(g, sg, new T.MeshStandardMaterial({ color: 0x55506a, roughness: 0.8, metalness: 0.15, envMapIntensity: 0.3 }), sm);
  }
  // Staub im Licht
  {
    const ND = 1400, dp = new Float32Array(ND * 3), dc = new Float32Array(ND * 3);
    for (let k = 0; k < ND; k++) {
      const c = pick(clusters), p = c.pos.clone().addScaledVector(c.inward, R(1, 9)).add(new T.Vector3(R(-5, 5), R(-5, 5), R(-5, 5)));
      dp.set([p.x, p.y, p.z], k * 3); dc.set([c.col.r, c.col.g, c.col.b], k * 3);
    }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('color', new T.BufferAttribute(dc, 3));
    const dm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: SHARED.uTime },
      vertexShader: `attribute vec3 color; uniform float uTime; varying vec3 vC; void main() { vec3 p = position + vec3(sin(uTime * 0.3 + position.y), cos(uTime * 0.23 + position.x), sin(uTime * 0.27 + position.z)) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); vC = color * (0.5 + 0.5 * sin(uTime * 2.0 + position.x * 3.0)); gl_PointSize = clamp(90.0 / -mv.z, 1.0, 5.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.0, r) * 0.9, 1.0); }` });
    const dust = new T.Points(dg, dm); dust.frustumCulled = false; g.add(dust);
  }
  return g;
}

// ------------------------------------------------------------------ Pilzwelten: schwebende Inseln mit Riesenpilzen
function buildDschungel(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 3);
  const rocks = [], grass = [], stems = [], caps = [], gills = [], spores = [], tufts = [], bulbs = [], bulbC = [], minis = [], miniC = [];
  const capPal = [0xff6aa8, 0x6affc8, 0xffd86a, 0xb08aff, 0x5fe8ff];
  const prof = [[0.02, -1.55], [0.2, -1.4], [0.42, -1.05], [0.62, -0.62], [0.84, -0.28], [1.0, -0.06], [1.02, 0]].map(p => new T.Vector2(p[0], p[1]));
  const stemProf = [[0.3, 0], [0.2, 0.12], [0.14, 0.4], [0.12, 0.75], [0.15, 0.96], [0.2, 1]].map(p => new T.Vector2(p[0], p[1]));
  const placed = [];
  for (let n = 0; n < 90; n++) {
    const i = pick(fr), side = rnd() < 0.5 ? -1 : 1, rad = rnd() < 0.2 ? R(34, 52) : R(13, 30);
    const p = beside(tr, i, side * R(W / 2 + rad + 12, 300), R(-50, 22));
    if (!clearOfTrack(tr, p, rad + W / 2 + 10) || placed.some(q => q.p.distanceTo(p) < q.r + rad + 8)) continue;
    placed.push({ p, r: rad });
    // Fels: glatter Rotationskoerper mit Beulen
    const rk = new T.LatheGeometry(prof, 36), rp = rk.attributes.position, sd = n * 1.7;
    for (let k = 0; k < rp.count; k++) { const x = rp.getX(k), y = rp.getY(k), z = rp.getZ(k), a = Math.atan2(z, x), d = 1 + (fbm2(a * 1.6 + 10, y * 2.2 + sd, 4, 3) - 0.5) * 0.5 * Math.min(1, -y * 3); rp.setXYZ(k, x * d * rad, y * rad * 1.15, z * d * rad); }
    rk.computeVertexNormals(); rk.translate(p.x, p.y, p.z); rocks.push(colorize(rk, 0x5a4a66));
    const gt = new T.SphereGeometry(rad * 1.02, 36, 10, 0, Math.PI * 2, 0, Math.PI / 2); gt.scale(1, 0.09, 1); gt.translate(p.x, p.y - 0.1, p.z);
    grass.push(colorize(scaleUV(gt, rad / 6, rad / 6), pick([0x2fbf8a, 0x38cfa0, 0x27ad7c])));
    const nm = Math.floor(R(2, 4 + rad / 7));
    for (let k = 0; k < nm; k++) {
      const a = R(0, 6.28), d = R(0, rad * 0.7), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = p.y + rad * 0.09 * Math.sqrt(Math.max(0, 1 - (d / rad) ** 2)) - 0.2;
      const hgt = R(5, 19), cr = hgt * R(0.32, 0.5), cc = pick(capPal), lean = R(-0.12, 0.12);
      const st = new T.LatheGeometry(stemProf, 16); st.scale(cr * 0.9, hgt, cr * 0.9); st.rotateZ(lean); st.translate(x, y, z); stems.push(colorize(st, 0xe8dcf4));
      const tx = x - Math.sin(lean) * hgt, ty = y + Math.cos(lean) * hgt;
      const cap = new T.SphereGeometry(cr, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.55); cap.scale(1, 0.55, 1); cap.rotateZ(lean); cap.translate(tx, ty - cr * 0.02, z); caps.push(colorize(cap, cc));
      const gl = new T.CircleGeometry(cr * 0.93, 28).rotateX(Math.PI / 2); gl.rotateZ(lean); gl.translate(tx, ty - cr * 0.1, z); gills.push(colorize(gl, new T.Color(cc).lerp(new T.Color(0xffffff), 0.55).getHex()));
      for (let j = 0; j < 14; j++) spores.push(tx + R(-1, 1) * cr * 1.6, ty + R(-0.8, 1.6) * cr, z + R(-1, 1) * cr * 1.6, cc);
    }
    // Bewuchs: Grasbueschel, kleine Leuchtknollen und Jungpilze auf der Inselkuppe
    for (let k = 0; k < 26 + rad * 3; k++) {
      const a = R(0, 6.28), d = Math.sqrt(rnd()) * rad * 0.92, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = p.y + rad * 0.09 * Math.sqrt(Math.max(0, 1 - (d / rad) ** 2)) - 0.25, t = rnd();
      if (t < 0.6) tufts.push(M4(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(R(-0.2, 0.2), R(0, 6), R(-0.2, 0.2))), new T.Vector3(R(0.5, 1.1), R(0.6, 1.9), R(0.5, 1.1))));
      else if (t < 0.85) { bulbs.push(M4(new T.Vector3(x, y + 0.35, z), null, R(0.18, 0.42))); bulbC.push(pick(capPal)); }
      else { const hh = R(0.8, 2.2); minis.push(M4(new T.Vector3(x, y, z), null, new T.Vector3(hh * 0.5, hh, hh * 0.5))); miniC.push(pick(capPal)); }
    }
  }
  const nmR = reliefTex(256, 5, 41, 6);
  g.add(new T.Mesh(merge(rocks), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, normalMap: nmR, normalScale: new T.Vector2(0.8, 0.8), envMapIntensity: 0.3 })));
  g.add(new T.Mesh(merge(grass), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, normalMap: reliefTex(256, 9, 43), normalScale: new T.Vector2(0.9, 0.9), envMapIntensity: 0.3 })));
  g.add(new T.Mesh(merge(stems), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, envMapIntensity: 0.4 })));
  g.add(new T.Mesh(merge(caps), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, envMapIntensity: 0.9 })));
  const gg = merge(gills); gg.deleteAttribute('normal'); gg.deleteAttribute('uv');
  g.add(new T.Mesh(gg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  {
    const tg = merge([0, 1, 2, 3, 4].map(k => new T.ConeGeometry(0.06, 1, 4).translate(0, 0.5, 0).rotateZ((k - 2) * 0.28).rotateY(k * 1.3)));
    instanced(g, tg, new T.MeshStandardMaterial({ color: 0x3fe0a8, emissive: 0x0a4030, roughness: 0.7, metalness: 0 }), tufts);
    instanced(g, new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), bulbs, null, bulbC);
    const mg = merge([new T.CylinderGeometry(0.1, 0.16, 0.8, 8).translate(0, 0.4, 0), new T.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(0, 0.78, 0)]);
    instanced(g, mg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05, emissive: 0x201030 }), minis, null, miniC);
  }
  // Sporen: schwebende Leuchtpunkte unter den Hueten
  {
    const n = spores.length / 4, sp = new Float32Array(n * 3), sc = new Float32Array(n * 3), c = new T.Color();
    for (let k = 0; k < n; k++) { sp.set([spores[k * 4], spores[k * 4 + 1], spores[k * 4 + 2]], k * 3); c.set(spores[k * 4 + 3]); sc.set([c.r, c.g, c.b], k * 3); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
    const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: SHARED.uTime },
      vertexShader: `attribute vec3 color; uniform float uTime; varying vec3 vC; void main() { vec3 p = position; p.y += sin(uTime * 0.5 + position.x * 0.7) * 1.2; p.x += cos(uTime * 0.4 + position.z) * 0.8; vec4 mv = modelViewMatrix * vec4(p, 1.0); vC = color * (0.55 + 0.45 * sin(uTime * 1.7 + position.z * 2.0)); gl_PointSize = clamp(420.0 / -mv.z, 1.0, 9.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.0, r), 1.0); }` });
    const pts = new T.Points(sg, sm); pts.frustumCulled = false; g.add(pts);
  }
  const pl = planet(620, [0x1a8a7a, 0x2fd59a, 0x0f5a6a, 0x7affc8], 0x9affe0, 'gas', 0x7affc8);
  const c = tr.P[fr[Math.floor(fr.length / 2)]]; pl.position.set(c.x - 500, -1100, c.z + 900); g.add(pl);
  const m2 = planet(110, [0x6a7078, 0xa8b0b8, 0x50545c, 0xc8ccd0], null, 'rock', 0x9fb8d0); m2.position.set(c.x + 1300, 520, c.z - 700); g.add(m2);
  return g;
}

// ------------------------------------------------------------------ Orbitalstation: die Strecke fuehrt durch den Stationsring
function buildStation(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 4), im = fr[Math.floor(fr.length / 2)];
  const p = tr.P[im], t = tr.T[im];
  const ring = new T.Group(); ring.position.copy(p).add(new T.Vector3(0, 8, 0)); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), t); g.add(ring);
  const hull = toon(0xe4e7ee, { roughness: 0.32, metalness: 0.75 }), dark = toon(0x343a48, { roughness: 0.45, metalness: 0.85 });
  const RR = 78;
  const winT = canvasTex(1024, 64, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let k = 0; k < 200; k++) { if (_h(k, 1, 3) < 0.3) continue; x.fillStyle = _h(k, 2, 3) > 0.85 ? '#7fe8ff' : '#ffe9c0'; for (const y of [14, 30, 46]) if (_h(k, y, 5) > 0.25) x.fillRect(k * 5.12 + 1, y, 3, 6); } });
  winT.wrapS = T.RepeatWrapping; winT.repeat.x = 3;
  ring.add(new T.Mesh(new T.TorusGeometry(RR, 7, 28, 160), new T.MeshStandardMaterial({ color: 0xe4e7ee, roughness: 0.32, metalness: 0.75, emissiveMap: winT, emissive: 0xffffff, envMapIntensity: 1.1 })));
  for (const s of [-1, 1]) { const band = new T.Mesh(new T.TorusGeometry(RR, 7.5, 8, 160), dark); band.scale.z = 0.14; band.position.z = s * 3.2; ring.add(band); }
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + 0.39, mod = new T.Group(); mod.position.set(Math.cos(a) * RR, Math.sin(a) * RR, 0); mod.rotation.z = a; ring.add(mod);
    const body = new T.Mesh(new T.CylinderGeometry(6.5, 6.5, 24, 28).rotateX(Math.PI / 2), k % 2 ? dark : hull); mod.add(body);
    for (const s of [-1, 1]) { const cap = new T.Mesh(new T.SphereGeometry(6.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(s * Math.PI / 2), k % 2 ? dark : hull); cap.position.z = s * 12; mod.add(cap); }
    const lamp = new T.Mesh(new T.SphereGeometry(0.9, 10, 8), glow(k % 2 ? 0x7fe8ff : 0xffb070)); lamp.position.set(7.2, 0, 0); mod.add(lamp);
    if (k % 2 === 0) {
      const arm = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 30, 8).rotateZ(Math.PI / 2), dark); arm.position.set(21, 0, 0); mod.add(arm);
      const solT = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#10204a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a7ad0'; x.lineWidth = 1; for (let y = 0; y < h; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } for (let xx = 0; xx < w; xx += 16) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); } });
      const pan = new T.Mesh(new T.BoxGeometry(16, 46, 0.4), new T.MeshStandardMaterial({ map: solT, roughness: 0.2, metalness: 0.8, envMapIntensity: 1.4 })); pan.position.set(34, 0, 0); mod.add(pan);
    }
  }
  // Speichen zur Nabe ueber der Strecke
  for (let k = 0; k < 2; k++) { const a = k / 4 * Math.PI * 2 + 0.79; const sp = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, RR - 16, 12), dark); sp.position.set(Math.cos(a) * (RR + 16) / 2, Math.sin(a) * (RR + 16) / 2, 0); sp.rotation.z = a - Math.PI / 2; ring.add(sp); }
  const pl = planet(520, [0x7a2fa0, 0xd060c0, 0x4a2070, 0xff9ad5], 0xffc8f0, 'gas', 0xff8ae0); pl.position.set(p.x + 1500, -200, p.z - 600); g.add(pl);
  return g;
}

// ------------------------------------------------------------------ Mondbasis (Kraterlandschaft unter der Strecke)
function buildMond(tr, root) {
  const g = new T.Group(); root.add(g);
  const fr = zoneFrames(tr, 5), smp = fr.filter((_, k) => k % 4 === 0);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const i of smp) { const p = tr.P[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const MARG = 330, ST = 4; x0 -= MARG; x1 += MARG; z0 -= MARG; z1 += MARG;
  const near = (x, z) => { let b = 1e18, bi = smp[0]; for (const i of smp) { const p = tr.P[i], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < b) { b = d; bi = i; } } return { d: Math.sqrt(b), i: bi }; };
  const craters = [];
  for (let n = 0; n < 260; n++) {
    const x = R(x0, x1), z = R(z0, z1), r = 7 + Math.pow(rnd(), 2.6) * 75;
    if (near(x, z).d < r * 1.9 + W + 8) continue; craters.push({ x, z, r });
  }
  // viele kleine Krater fuer die Naehe
  for (let n = 0; n < 1500; n++) { const x = R(x0, x1), z = R(z0, z1), r = R(1.6, 6.5), d = near(x, z).d; if (d < r * 1.9 + W + 6 || d > 300) continue; craters.push({ x, z, r }); }
  // Krater in ein Raster sortieren, damit die Hoehenberechnung nur die nahen prueft
  const CELL = 90, buckets = new Map(), bkey = (i, j) => i * 4096 + j;
  for (const c of craters) { const i0 = Math.floor((c.x - c.r * 1.8) / CELL), i1 = Math.floor((c.x + c.r * 1.8) / CELL), j0 = Math.floor((c.z - c.r * 1.8) / CELL), j1 = Math.floor((c.z + c.r * 1.8) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = bkey(i, j); (buckets.get(k) || buckets.set(k, []).get(k)).push(c); } }
  const sm = (a, b, v) => sstep(a, b, v);
  function height(x, z, out) {
    const nn = near(x, z), p = tr.P[nn.i], r = tr.Rt[nn.i], d = nn.d;
    const lat = Math.max(-W / 2 - 6, Math.min(W / 2 + 6, (x - p.x) * r.x + (z - p.z) * r.z));
    let h = p.y + lat * r.y - 2.6;      // deutlich unter der Fahrbahn, damit nichts durchstoesst
    const far = sm(14, 80, d);
    h += (fbm2(x / 110, z / 110, 3, 4) - 0.5) * 34 * far + (fbm2(x / 34, z / 34, 9, 3) - 0.5) * 2.6 * sm(16, 40, d) + (fbm2(x / 9, z / 9, 15, 2) - 0.5) * 0.5 * sm(14, 30, d);
    let floor = 0;
    for (const c of (buckets.get(bkey(Math.floor(x / CELL), Math.floor(z / CELL))) || [])) {
      const q = Math.hypot(x - c.x, z - c.z) / c.r;
      if (q < 1.8) { h += c.r * (-0.24 * (1 - sm(0.15, 1.02, q)) + 0.055 * Math.exp(-Math.pow((q - 1.06) / 0.24, 2))); floor = Math.max(floor, 1 - Math.min(1, q)); }
    }
    h -= Math.pow(Math.max(0, d - 90), 2) / 1000;
    if (out) out.d = d;   // Horizontkruemmung: kleiner Mond
    if (out) out.floor = floor;
    return h;
  }
  const nx = Math.floor((x1 - x0) / ST) + 1, nz = Math.floor((z1 - z0) / ST) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [], o = { floor: 0, d: 0 }, dist = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * ST, z = z0 + j * ST, k = j * nx + i, h = height(x, z, o);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = x / 46; uv[k * 2 + 1] = z / 46;
    const v = 0.36 + fbm2(x / 160, z / 160, 21, 4) * 0.3 - o.floor * 0.1;
    col[k * 3] = v; col[k * 3 + 1] = v * 0.99; col[k * 3 + 2] = v * 1.03;
    dist[k] = o.d;
  }
  // nur der Mond rund um die Strecke (Rand faellt hinter den Horizont)
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (Math.min(dist[k], dist[k + 1], dist[k + nx], dist[k + nx + 1]) < 310) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const nm = reliefTex(1024, 9, 5, 36);
  const gm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, normalMap: nm, normalScale: new T.Vector2(0.6, 0.6), envMapIntensity: 0.12 });
  // feiner Regolith: Helligkeit je Punkt aus Rauschen in drei Massstaeben (unabhaengig von der Textur), dazu helle Koernchen
  gm.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float gh(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vWP.xz; float d = gn(q * 0.16) * 0.4 + gn(q * 0.7) * 0.3 + gn(q * 3.1) * 0.2 + gn(q * 13.0) * 0.1;
        float grit = smoothstep(0.93, 0.99, gn(q * 21.0)) * 0.35 - smoothstep(0.9, 0.98, gn(q * 17.0 + 40.0)) * 0.25;
        diffuseColor.rgb *= (0.62 + 0.76 * d + grit) * 0.62; }   // Boden dunkler (Kevin, 09.12.2026: „sehr hell geraten“)`);
  };
  const ground = new T.Mesh(geo, gm);
  ground.frustumCulled = false; g.add(ground);
  // Felsbrocken
  const rockM = new T.MeshStandardMaterial({ color: 0x56565b, roughness: 1, metalness: 0, normalMap: reliefTex(256, 4, 11), normalScale: new T.Vector2(0.5, 0.5), envMapIntensity: 0.12 });
  for (let kind = 0; kind < 2; kind++) {
    const mats = [];
    for (let n = 0; n < 420; n++) {
      const i = pick(fr), side = rnd() < 0.5 ? -1 : 1, s = rnd() < 0.1 ? R(4, 9) : R(0.5, 2.6);
      const p = beside(tr, i, side * R(W / 2 + 14 + s * 2, 190), 0);
      if (!clearOfTrack(tr, p.clone().setY(tr.P[i].y), s * 1.6 + W / 2 + 10)) continue;
      p.y = height(p.x, p.z) + s * 0.2;
      mats.push(M4(p, new T.Quaternion().setFromEuler(new T.Euler(R(0, 6), R(0, 6), R(0, 6))), new T.Vector3(s, s * R(0.5, 0.9), s)));
    }
    instanced(g, asteroidGeo(kind * 2.3 + 5, 3), rockM, mats);
  }
  // Geroell: viele kleine Steine nahe der Strecke
  { const mats = []; for (let n = 0; n < 2600; n++) { const i = pick(fr), side = rnd() < 0.5 ? -1 : 1, s = R(0.12, 0.6), p = beside(tr, i, side * R(W / 2 + 9, 70), 0); if (!clearOfTrack(tr, p.clone().setY(tr.P[i].y), W / 2 + 7)) continue; p.y = height(p.x, p.z) + s * 0.3; mats.push(M4(p, new T.Quaternion().setFromEuler(new T.Euler(R(0, 6), R(0, 6), R(0, 6))), new T.Vector3(s, s * R(0.5, 0.9), s * R(0.7, 1.2)))); } instanced(g, asteroidGeo(9.1, 1), rockM, mats); }
  // Basis: Kuppeln, Roehren, Landeplatz, Antennen
  const mid = fr[Math.floor(fr.length * 0.45)], bp = beside(tr, mid, -95, 0); bp.y = height(bp.x, bp.z);
  const hull = toon(0xdfe3ea, { roughness: 0.35, metalness: 0.6 }), dark = toon(0x2a2f3a, { roughness: 0.5, metalness: 0.7 });
  const glass = new T.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.05, metalness: 0.9, emissive: 0x16405a, envMapIntensity: 1.4 });
  const base = new T.Group(); base.position.copy(bp); g.add(base);
  const domes = [[0, 0, 17], [30, 12, 10], [-26, 18, 12], [8, -30, 9], [-34, -20, 7]];
  for (const [dx, dz, r] of domes) {
    const y = height(bp.x + dx, bp.z + dz) - bp.y;
    const d = new T.Mesh(new T.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass); d.position.set(dx, y - 0.5, dz); base.add(d);
    const ring = new T.Mesh(new T.CylinderGeometry(r * 1.04, r * 1.1, 2.2, 40), hull); ring.position.set(dx, y, dz); base.add(ring);
    for (let k = 0; k < 6; k++) { const rib = new T.Mesh(new T.TorusGeometry(r * 1.005, 0.22, 6, 24, Math.PI), dark); rib.position.set(dx, y - 0.5, dz); rib.rotation.y = k * Math.PI / 6; base.add(rib); }
    const lamp = new T.Mesh(new T.SphereGeometry(0.7, 10, 8), glow(0x9fe8ff)); lamp.position.set(dx, y + r - 0.2, dz); base.add(lamp);
    if (dx || dz) { const a = new T.Vector3(0, 1.4, 0), b = new T.Vector3(dx, y + 1.4, dz), t = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, a.distanceTo(b), 12), hull); t.position.copy(a).lerp(b, 0.5); t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); base.add(t); }
  }
  const padY = height(bp.x + 62, bp.z - 8) - bp.y;
  const pad = new T.Mesh(new T.CylinderGeometry(16, 17, 1.6, 40), dark); pad.position.set(62, padY + 0.4, -8); base.add(pad);
  const lm = [], lc = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; lm.push(M4(new T.Vector3(62 + Math.cos(a) * 14.5, padY + 1.3, -8 + Math.sin(a) * 14.5), null, 0.45)); lc.push(k % 2 ? 0xff5a4a : 0xffe27a); }
  instanced(base, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), lm, null, lc);
  for (const [dx, dz, hgt] of [[-52, 4, 38], [44, 36, 26]]) {
    const y = height(bp.x + dx, bp.z + dz) - bp.y;
    const mast = new T.Mesh(new T.CylinderGeometry(0.35, 0.7, hgt, 8), hull); mast.position.set(dx, y + hgt / 2, dz); base.add(mast);
    const dish = new T.Mesh(new T.SphereGeometry(6, 24, 10, 0, Math.PI * 2, 0, 0.9), hull); dish.material.side = T.DoubleSide; dish.position.set(dx, y + hgt * 0.7, dz); dish.rotation.set(2.2, 0.6, 0); base.add(dish);
    const red = new T.Mesh(new T.SphereGeometry(0.6, 8, 6), glow(0xff4030)); red.position.set(dx, y + hgt + 0.5, dz); base.add(red);
  }
  // blau-weisser Heimatplanet und kleine Nachbarmonde am Himmel
  const c = tr.P[mid];
  const earth = planet(300, [0x1b4f9a, 0x3f8a4a, 0x9a8a5a], null, 'earth', 0x6ab8ff); earth.position.set(c.x - 1500, 620, c.z + 500); g.add(earth);
  g.userData = { height, base: bp, mid };
  return g;
}

// ------------------------------------------------------------------ UFO
export function buildUfo(small) {
  const g = new T.Group();
  const pts = [[0, -1.3], [2.6, -1.15], [6.6, -0.35], [8, 0], [6.8, 0.55], [3.6, 1.05], [0, 1.2]].map(p => new T.Vector2(p[0], p[1]));
  const body = new T.Mesh(new T.LatheGeometry(pts, small ? 24 : 56), new T.MeshStandardMaterial({ color: 0xb8c0cc, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.5 }));
  g.add(body);
  const rim = new T.Mesh(new T.TorusGeometry(7.6, 0.28, 8, small ? 24 : 56), new T.MeshStandardMaterial({ color: 0x30343c, roughness: 0.4, metalness: 0.9 })); rim.rotation.x = Math.PI / 2; g.add(rim);
  const dome = new T.Mesh(new T.SphereGeometry(3.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8fffe0, roughness: 0.03, metalness: 0.4, transparent: true, opacity: 0.42, envMapIntensity: 2 }));
  dome.position.y = 0.95; g.add(dome);
  // Alien unter der Kuppel
  const alien = new T.Group(); alien.position.y = 1.2; g.add(alien);
  const skin = new T.MeshStandardMaterial({ color: 0x6fe07a, roughness: 0.5, metalness: 0 });
  const head = new T.Mesh(new T.SphereGeometry(1.05, 20, 16), skin); head.scale.set(1, 1.2, 0.95); head.position.y = 1.2; alien.add(head);
  const torso = new T.Mesh(new T.SphereGeometry(0.7, 12, 10), skin); torso.scale.y = 1.1; alien.add(torso);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(0.36, 12, 10), new T.MeshStandardMaterial({ color: 0x050508, roughness: 0.05, metalness: 0.6 })); e.scale.set(0.8, 1.25, 0.5); e.position.set(s * 0.42, 1.3, 0.82); e.rotation.z = -s * 0.5; alien.add(e); }
  const lights = new T.Group(); g.add(lights);
  const N = small ? 8 : 14;
  for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, l = new T.Mesh(new T.SphereGeometry(0.42, 8, 6), new T.MeshBasicMaterial({ color: k % 2 ? 0x7affc8 : 0xfff0a0 })); l.position.set(Math.cos(a) * 6.4, -0.42, Math.sin(a) * 6.4); lights.add(l); }
  const core = new T.Mesh(new T.CylinderGeometry(2.2, 1.4, 0.5, 24), new T.MeshBasicMaterial({ color: 0x9fffe0 })); core.position.y = -1.35; g.add(core);
  // Traktorstrahl
  const bm = new T.ShaderMaterial({
    uniforms: { uTime: SHARED.uTime, uCol: { value: new T.Color(0x7affc8) }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uCol; uniform float uA; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() { float rings = smoothstep(0.55, 1.0, sin(vUv.y * 40.0 + uTime * 9.0) * 0.5 + 0.5); float edge = pow(1.0 - abs(dot(normalize(vN), vV)), 1.5);
        float a = (0.1 + 0.3 * rings + 0.45 * edge) * (0.35 + 0.65 * vUv.y) * uA; gl_FragColor = vec4(uCol * a, 1.0); }`,
  });
  const beam = new T.Mesh(new T.CylinderGeometry(1.4, 5.2, 1, 32, 1, true).translate(0, -0.5, 0), bm); beam.position.y = -1.4; beam.visible = false; g.add(beam);
  g.userData = { lights, beam, alien, head };
  return g;
}

let _rockNM = null; function ROCK_NM() { return _rockNM || (_rockNM = reliefTex(256, 4, 2, 8)); }
export function buildZones(tr, scene) {
  const root = new T.Group(); scene.add(root);
  const has = z => tr.Z.includes(z);
  if (has(0)) buildHafen(tr, root); if (has(1)) buildAsteroiden(tr, root); if (has(2)) buildKristall(tr, root); if (has(3)) buildDschungel(tr, root); if (has(4)) buildStation(tr, root); if (has(5)) buildMond(tr, root);
  buildStart(tr, root);
  root.traverse(o => { if (o.userData && o.userData.height) root.userData.mond = o.userData; });
  addLife(tr, root);
  return root;
}

// ------------------------------------------------------------------ Boostfelder und Energiekugeln
export function buildPickups(tr, scene) {
  const pads = [], orbs = [];
  const padTex = canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = 'rgba(255,140,40,0.35)'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffe27a'; x.lineWidth = 16; x.lineJoin = 'round';
    for (let k = 0; k < 3; k++) { const y = 40 + k * 70; x.beginPath(); x.moveTo(18, y + 40); x.lineTo(64, y); x.lineTo(110, y + 40); x.stroke(); }
  });
  padTex.wrapS = padTex.wrapT = T.RepeatWrapping; padTex.repeat.x = 3;
  const padMat = new T.MeshBasicMaterial({ map: padTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const lanes = [-W / 3, 0, W / 3];
  // Boost-Tore ueber die ganze Breite (jeder bleibt in seiner Spur)
  const spots = [[0.6, 1], [2.2, 1], [4.4, 1], [6.0, 1], [9.2, 1], [12.6, 1], [15.6, 1], [19.4, 1]];
  for (const [f, ln] of spots) {
    const s = tr.sOfIndex(f), x = lanes[ln], p = tr.P[s], r = tr.Rt[s], up = tr.Up[s];
    const m = new T.Mesh(new T.PlaneGeometry(W - 1.6, 7), padMat);
    m.position.copy(p).addScaledVector(r, x).addScaledVector(up, 0.03);
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, tr.T[s], up));
    scene.add(m); pads.push({ s, x, mesh: m });
  }
  // Energiekugeln in Bogenlinien
  const orbGeo = new T.IcosahedronGeometry(0.55, 1);
  const orbMat = new T.MeshBasicMaterial({ color: 0x7affc8 });
  const lines = [[1.4, 1, 1], [3.0, 1, 1], [5.0, 1, 1], [8.0, 1, 1], [10.4, 1, 1], [13.9, 1, 1], [17.6, 1, 1]];
  const mats = [];
  for (const [f, a, b] of lines) {
    const s0 = tr.sOfIndex(f);
    for (let k = 0; k < 10; k++) {
      const s = s0 + k * 6, x = lanes[a] + (lanes[b] - lanes[a]) * (k / 9), p = tr.P[s % tr.L];
      const pos = p.clone().addScaledVector(tr.Rt[s % tr.L], x).addScaledVector(tr.Up[s % tr.L], 1.3);
      orbs.push({ s: s % tr.L, x, pos, alive: true, t: 0 }); mats.push(M4(pos));
    }
  }
  const orbMesh = instanced(scene, orbGeo, orbMat, mats, inkMat(0.06));
  const halo = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0x7affc8, transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending }), mats.length);
  mats.forEach((m, i) => halo.setMatrixAt(i, m)); halo.frustumCulled = false; scene.add(halo);
  return { pads, orbs, orbMesh, halo, ink: orbMesh.parent.children[orbMesh.parent.children.indexOf(orbMesh) + 1] };
}

// ------------------------------------------------------------------ Raumhafen im Hintergrund: Startrampen, Tower, Hangars; Raketen und Faehren starten
function makeRocket(scale, colB) {
  const g = new T.Group(), white = toon(0xf0f2f6, { roughness: 0.3, metalness: 0.5 }), red = toon(colB, { roughness: 0.35, metalness: 0.4 });
  const prof = [[0, 0], [1.5, 0], [1.7, 2], [1.7, 13], [1.2, 17], [0.5, 19.6], [0, 20.2]].map(p => new T.Vector2(p[0], p[1]));
  g.add(new T.Mesh(new T.LatheGeometry(prof, 32), white));
  const band = new T.Mesh(new T.CylinderGeometry(1.74, 1.74, 1.4, 32), red); band.position.y = 11; g.add(band);
  for (let k = 0; k < 3; k++) { const b = new T.Mesh(new T.LatheGeometry([[0, 0], [0.7, 0], [0.8, 1], [0.8, 7], [0.4, 9], [0, 9.6]].map(p => new T.Vector2(p[0], p[1])), 20), white); b.position.set(Math.cos(k * 2.094) * 2.4, 0, Math.sin(k * 2.094) * 2.4); g.add(b); }
  for (let k = 0; k < 4; k++) { const fin = new T.Mesh(new T.BoxGeometry(0.2, 4.5, 2.6), red); fin.position.set(Math.cos(k * Math.PI / 2 + 0.78) * 2.2, 2.2, Math.sin(k * Math.PI / 2 + 0.78) * 2.2); fin.rotation.y = -(k * Math.PI / 2 + 0.78) + Math.PI / 2; g.add(fin); }
  const fl = new T.Mesh(new T.ConeGeometry(2.6, 1, 24, 1, true).rotateX(Math.PI).translate(0, -0.5, 0), new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.add(fl);
  const core = new T.Mesh(new T.SphereGeometry(2.2, 12, 10), new T.MeshBasicMaterial({ color: 0xfff0c0 })); core.position.y = -1; g.add(core);
  g.scale.setScalar(scale); g.userData = { fl, core }; return g;
}
function buildSpaceport(root, c, groundY, deep) {
  const g = new T.Group(); g.position.copy(c); root.add(g);
  const hull = toon(0xd8dce6, { roughness: 0.35, metalness: 0.7 }), dark = toon(0x262a34, { roughness: 0.5, metalness: 0.85 }), steel = toon(0x8a93a6, { roughness: 0.35, metalness: 0.9 });
  const RAD = 120;
  const deck = new T.Mesh(new T.CylinderGeometry(RAD, RAD - 10, 6, 64), dark); deck.position.y = -3; g.add(deck);
  const rim = new T.Mesh(new T.TorusGeometry(RAD, 0.6, 8, 96).rotateX(Math.PI / 2), glow(0x58e8ff)); g.add(rim);
  if (deep) for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, col = new T.Mesh(new T.CylinderGeometry(7, 9, groundY, 20), dark); col.position.set(Math.cos(a) * RAD * 0.7, -groundY / 2 - 6, Math.sin(a) * RAD * 0.7); g.add(col); }
  // Tower mit Leitstand
  const tw = new T.Mesh(new T.CylinderGeometry(3, 4.5, 60, 20), hull); tw.position.set(-70, 30, 30); g.add(tw);
  const top = new T.Mesh(new T.CylinderGeometry(9, 6, 7, 24), dark); top.position.set(-70, 62, 30); g.add(top);
  const win = new T.Mesh(new T.CylinderGeometry(9.1, 7.6, 3, 24, 1, true), new T.MeshBasicMaterial({ color: 0x9fe8ff })); win.position.set(-70, 62.5, 30); g.add(win);
  const bea = new T.Mesh(new T.SphereGeometry(1, 10, 8), glow(0xff4030)); bea.position.set(-70, 70, 30); g.add(bea);
  const mastT = new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 8, 6), steel); mastT.position.set(-70, 68, 30); g.add(mastT);
  // Hangars (Tonnendach) und Tanks
  for (let k = 0; k < 4; k++) { const h = new T.Mesh(new T.CylinderGeometry(11, 11, 34, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), hull); h.position.set(-20 + k * 26, 0, -80); g.add(h); const door = new T.Mesh(new T.CircleGeometry(9.5, 24, 0, Math.PI), new T.MeshBasicMaterial({ color: 0xffd9a0 })); door.position.set(-20 + k * 26, 0.2, -62.9); g.add(door); }
  for (let k = 0; k < 5; k++) { const t = new T.Mesh(new T.SphereGeometry(6, 20, 14), hull); t.position.set(70 + (k % 2) * 14, 5, 40 + Math.floor(k / 2) * 14); g.add(t); }
  // Startrampen mit Versorgungsturm und Lichtkreis
  const pads = [[10, 20], [62, -24], [-34, 70]], lm = [], lc = [];
  pads.forEach(([x, z], k) => {
    const p = new T.Mesh(new T.CylinderGeometry(14, 15, 1.6, 32), steel); p.position.set(x, 0.8, z); g.add(p);
    const gan = new T.Mesh(new T.BoxGeometry(3, 30, 3), steel); gan.position.set(x + 9, 15, z); g.add(gan);
    for (let j = 0; j < 4; j++) { const armG = new T.Mesh(new T.BoxGeometry(7, 0.6, 1), steel); armG.position.set(x + 5.5, 6 + j * 7, z); g.add(armG); }
    for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; lm.push(M4(new T.Vector3(x + Math.cos(a) * 13, 1.9, z + Math.sin(a) * 13), null, 0.45)); lc.push(j % 2 ? 0xffe27a : 0xff5040); }
  });
  for (let j = 0; j < 40; j++) { lm.push(M4(new T.Vector3(-100 + j * 5, 0.4, 96 - Math.abs(j - 20) * 0.4), null, 0.4)); lc.push(0x58e8ff); }
  instanced(g, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), lm, null, lc);
  // Raketen: stehen, zuenden, steigen, verschwinden, neue Rakete rollt nach
  pads.forEach(([x, z], k) => {
    const rk = makeRocket(k === 1 ? 1.5 : 1.15, [0xd8402a, 0x2a6cd8, 0xe0a020][k]); g.add(rk);
    const per = 34 + k * 9, off = k * 13;
    UPDATERS.push(t => { const u = ((t + off) % per) / per, fly = Math.max(0, u - 0.5) / 0.5, on = u > 0.44; rk.position.set(x, 1.6 + fly * fly * 1500, z); rk.userData.fl.visible = rk.userData.core.visible = on; rk.userData.fl.scale.set(1 + fly, on ? 8 + fly * 60 + Math.sin(t * 40) * 1.5 : 1, 1 + fly); rk.visible = u < 0.97; rk.rotation.z = fly * 0.25; });
  });
  // Faehren: heben ab, ziehen im Bogen davon
  for (let k = 0; k < 3; k++) {
    const f = new T.Group(), b = new T.Mesh(new T.SphereGeometry(1, 24, 16), hull); b.scale.set(4, 2.2, 9); f.add(b);
    const cab = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: 0x0a1420, roughness: 0.05, metalness: 0.9 })); cab.scale.set(2.6, 1.4, 3); cab.position.set(0, 1.2, -5); f.add(cab);
    for (const sd of [-1, 1]) { const w = new T.Mesh(new T.BoxGeometry(7, 0.4, 4), hull); w.position.set(sd * 6, 0, 2); f.add(w); const e = new T.Mesh(new T.SphereGeometry(1, 10, 8), glow(0x9fe8ff)); e.position.set(sd * 2, 0, 9); f.add(e); }
    g.add(f); const per = 28 + k * 7, off = k * 9.5, dirA = k * 2.1 + 0.6;
    UPDATERS.push(t => { const u = ((t + off) % per) / per, x0 = -20 + k * 26, up = Math.min(1, u * 4), go = Math.max(0, u - 0.25) / 0.75; f.position.set(x0 + Math.sin(dirA) * go * go * 900, 4 + up * 26 + go * go * 420, -52 - Math.cos(dirA) * go * go * 900); f.rotation.set(-go * 0.5, -dirA * Math.min(1, go * 3), 0); f.visible = u < 0.98; });
  }
  return g;
}

// ------------------------------------------------------------------ Bewegte Szenen (mehr Leben an der Strecke)
// Jede Funktion bekommt die Zeit in Sekunden; main.js ruft sie pro Bild auf.
function addLife(tr, root) {
  const has = z => tr.Z.includes(z), Y = new T.Vector3(0, 1, 0);
  // Weitere Himmelskoerper: ein Eisriese mit Ring, ein kraterreicher Mond und ein ferner Doppelmond, je Strecke anders verteilt
  {
    let cx = 0, cz = 0; for (const p of tr.P) { cx += p.x; cz += p.z; } cx /= tr.L; cz /= tr.L;
    const k = tr.def.shape.ph * 3.1, put = (pl, a, el, d) => { pl.position.set(cx + Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, cz + Math.sin(a) * Math.cos(el) * d); root.add(pl); };
    put(planet(260, [0x2a4a8a, 0x5a9ad8, 0x8ad0f0, 0xd8f4ff], 0xcfe8ff, 'gas'), k + 1.1, 0.32, 2300);
    put(planet(120, [0x4a4640, 0x8a8078, 0xb8b0a4, 0xe0dcd4], null, 'rock'), k + 3.4, 0.5, 1500);
    put(planet(60, [0x5a4034, 0x9a6a4c, 0xc89870, 0xe8c8a0], null, 'rock'), k + 3.7, 0.42, 1800);
    put(planet(180, [0x1b4f9a, 0x3f8a4a, 0x8a7a4a, 0xffffff], null, 'earth'), k + 5.0, 0.18, 2500);
  }
  const flat = i => new T.Vector3(tr.Rt[i].x, 0, tr.Rt[i].z).normalize();
  // Asteroiden, die hoch ueber der Fahrbahn kreuzen (nie tiefer als 20 m ueber der Strecke)
  if (has(1)) {
    const fr = zoneFrames(tr, 1), mat = new T.MeshStandardMaterial({ color: 0x6a6268, roughness: 0.95, metalness: 0.02, normalMap: reliefTex(256, 4, 17, 8), normalScale: new T.Vector2(0.6, 0.6), envMapIntensity: 0.25 });
    for (let k = 0; k < 7; k++) {
      const i = fr[Math.floor((k + 0.5) / 7 * fr.length)], m = new T.Mesh(asteroidGeo(k * 3.1 + 2, 4), mat), s = R(5, 11), f = flat(i), c = tr.P[i].clone(), h = R(24, 40), w = R(0.12, 0.22) * (k % 2 ? 1 : -1), ph = R(0, 6);
      m.scale.set(s, s * 0.8, s); root.add(m);
      UPDATERS.push(t => { const a = t * w + ph; m.position.copy(c).addScaledVector(f, Math.sin(a) * 150).addScaledVector(Y, h + Math.cos(a * 0.7) * 6); m.rotation.set(t * 0.2 + k, t * 0.13, k); });
    }
  }
  // Leuchtquallen, die zwischen den Pilzinseln treiben
  if (has(3)) {
    const fr = zoneFrames(tr, 3);
    for (let k = 0; k < 12; k++) {
      const g = new T.Group(), col = pick([0x6affc8, 0xff6aa8, 0xb08aff, 0x5fe8ff]), s = R(2, 5);
      const bell = new T.Mesh(new T.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.72, side: T.DoubleSide })); bell.scale.y = 0.75; g.add(bell);
      const tent = [];
      for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2, tn = new T.Mesh(new T.CylinderGeometry(0.035, 0.012, 2.6, 5).translate(0, -1.3, 0), new T.MeshBasicMaterial({ color: col })); tn.position.set(Math.cos(a) * 0.62, -0.1, Math.sin(a) * 0.62); g.add(tn); tent.push(tn); }
      g.scale.setScalar(s); root.add(g);
      const i = pick(fr), f = flat(i), c = tr.P[i].clone().addScaledVector(f, (rnd() < 0.5 ? -1 : 1) * R(22, 120)), y0 = R(8, 40), ph = R(0, 6);
      UPDATERS.push(t => { const b = Math.sin(t * 0.9 + ph); g.position.set(c.x + Math.sin(t * 0.11 + ph) * 12, c.y + y0 + t * 0 + Math.sin(t * 0.35 + ph) * 5, c.z + Math.cos(t * 0.13 + ph) * 12); bell.scale.set(1 + b * 0.08, 0.75 - b * 0.1, 1 + b * 0.08); tent.forEach((tn, j) => { tn.rotation.x = Math.sin(t * 1.4 + j + ph) * 0.25; tn.rotation.z = Math.cos(t * 1.1 + j) * 0.25; }); });
    }
  }
  // Raumhafen im Hintergrund (Orbit-Stadt und Mondbasis)
  const farSpot = (z, dist) => {
    const fr = zoneFrames(tr, z); let best = null, bd = -1;
    for (let k = 0; k < 24; k++) { const i = fr[Math.floor((k + 0.5) / 24 * fr.length)]; for (const sd of [-1, 1]) { const p = tr.P[i].clone().addScaledVector(flat(i), sd * dist); let m = 1e9; for (let j = 0; j < tr.L; j += 6) m = Math.min(m, Math.hypot(tr.P[j].x - p.x, tr.P[j].z - p.z)); if (m > bd) { bd = m; best = p; } } }
    return best;
  };
  if (has(0)) { const c = farSpot(0, 420); let ymin = 1e9; for (const p of tr.P) ymin = Math.min(ymin, p.y); c.y = ymin + 8; buildSpaceport(root, c, 240, true); }
  if (has(5) && root.userData.mond) { const c = farSpot(5, 250); c.y = root.userData.mond.height(c.x, c.z) + 9; buildSpaceport(root, c, 30, true); }
}

// ------------------------------------------------------------------ Section-Control: Radarportale, Limit-Tafeln, Warnlichter, Polizeiplattform
export function buildSection(tr, scene, s0, s1, kmh) {
  const g = new T.Group(); scene.add(g);
  const steel = toon(0x8a93a6, { roughness: 0.35, metalness: 0.9 }), dark = toon(0x20232c, { roughness: 0.5, metalness: 0.8 });
  const q = i => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[i], tr.Up[i], tr.T[i].clone().negate()));
  const sign = (txt, sub, ring) => canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#0b0d14'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffb020'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
    if (ring) { x.beginPath(); x.arc(110, 128, 84, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 22; x.strokeStyle = '#e01818'; x.stroke(); x.fillStyle = '#111'; x.font = '700 96px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(kmh), 110, 134); }
    const x0 = ring ? 222 : 36, mw = w - x0 - 30; x.fillStyle = '#ffb020'; x.font = '700 60px "Segoe UI", sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, x0, 96, mw); x.fillStyle = '#fff'; x.font = '500 44px "Segoe UI", sans-serif'; x.fillText(sub, x0, 166, mw);
  });
  const gate = (i, tex) => {
    const G = new T.Group(); G.position.copy(tr.P[i]); G.quaternion.copy(q(i)); g.add(G);
    const X = W / 2 + 1.2;
    for (const sd of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(0.28, 0.36, 7.6, 16), steel); leg.position.set(sd * X, 3.8, 0); G.add(leg); const foot = new T.Mesh(new T.BoxGeometry(1.2, 0.5, 1.2), dark); foot.position.set(sd * X, 0.4, 0); G.add(foot); }
    const beam = new T.Mesh(new T.BoxGeometry(X * 2 + 0.6, 0.5, 0.6), steel); beam.position.y = 7.6; G.add(beam);
    const panel = new T.Mesh(new T.PlaneGeometry(13, 6.5), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); panel.position.set(0, 11.3, 0.02); G.add(panel);
    const back = new T.Mesh(new T.BoxGeometry(13.4, 6.9, 0.2), dark); back.position.set(0, 11.3, -0.12); G.add(back);
    // Radarkameras je Spur mit roter Linse
    for (const lx of [-W / 3, 0, W / 3]) { const cam = new T.Mesh(new T.BoxGeometry(0.7, 0.45, 0.9), dark); cam.position.set(lx, 7.1, 0.2); cam.rotation.x = 0.35; G.add(cam); const lens = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), glow(0xff2020)); lens.position.set(lx, 7.0, 0.68); G.add(lens); }
    for (const sd of [-1, 1]) { const l = new T.Mesh(new T.SphereGeometry(0.35, 12, 10), glow(0xffb020)); l.position.set(sd * X, 7.9, 0); G.add(l); }
  };
  gate(s0, sign('SECTION-CONTROL', 'Schnitt wird gemessen', true)); gate(s1, sign('ENDE DER MESSUNG', 'Polizeikontrolle rechts', false));
  // Messstrecke blau auf der Fahrbahn: durchscheinende blaue Flaeche ueber die ganze Breite, kraeftige blaue Randstreifen, Querbalken an Anfang und Ende
  {
    const band = (x0, x1, col, op, i0, i1) => {
      const pos = [], idx = [];
      for (let i = i0, k = 0; i <= i1; i++, k++) { const P = tr.P[i % tr.L], r = tr.Rt[i % tr.L], up = tr.Up[i % tr.L]; for (const x of [x0, x1]) { const v = P.clone().addScaledVector(r, x).addScaledVector(up, 0.025); pos.push(v.x, v.y, v.z); } if (i < i1) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setIndex(idx);
      const m = new T.Mesh(bg, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.renderOrder = 1; g.add(m);
    };
    band(-W / 2 + 0.35, W / 2 - 0.35, 0x1f6bff, 0.3, s0, s1);
    band(-W / 2 + 0.35, -W / 2 + 0.95, 0x3d8bff, 0.9, s0, s1); band(W / 2 - 0.95, W / 2 - 0.35, 0x3d8bff, 0.9, s0, s1);
    band(-W / 2 + 0.35, W / 2 - 0.35, 0x3d8bff, 0.9, s0, s0 + 2); band(-W / 2 + 0.35, W / 2 - 0.35, 0x3d8bff, 0.9, s1 - 2, s1);
  }
  // Limit auf der Fahrbahn und gelbe Warnlichter an den Leitplanken
  const dec = canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fillStyle = 'rgba(255,255,255,0.92)'; x.fill(); x.lineWidth = 26; x.strokeStyle = '#e01818'; x.stroke(); x.fillStyle = '#111'; x.font = '700 120px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(kmh), 128, 136); });
  for (const lx of [-W / 3, 0, W / 3]) { const i = s0 + 8, d = new T.Mesh(new T.PlaneGeometry(3.2, 5.2), new T.MeshBasicMaterial({ map: dec, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); d.position.copy(tr.P[i]).addScaledVector(tr.Rt[i], lx).addScaledVector(tr.Up[i], 0.04); d.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[i], tr.T[i], tr.Up[i])); g.add(d); }
  const lm = [];
  for (let i = s0; i < s1; i += 8) for (const sd of [-1, 1]) lm.push(M4(tr.P[i].clone().addScaledVector(tr.Rt[i], sd * (W / 2 + 0.35)).addScaledVector(tr.Up[i], 1.5), null, 0.16));
  instanced(g, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffb020 }), lm);
  // Parkbucht: Verbreiterung rechts neben der Fahrbahn mit eigener Leitplanke, blauen Randlichtern und P-Markierung
  const b0 = s1 + SECTION.bay0, b1 = s1 + SECTION.bay1, BW = SECTION.bayW, pos = [], idx = [], nor = [];
  const wAt = i => BW * Math.min(1, (i - b0) / 14, (b1 - i) / 14);
  for (let i = b0, k = 0; i <= b1; i++, k++) {
    const P = tr.P[i % tr.L], r = tr.Rt[i % tr.L], up = tr.Up[i % tr.L], w = Math.max(0.05, wAt(i));
    for (const [x, y] of [[W / 2 - 0.05, 0.0], [W / 2 + 0.7 + w, 0.0], [W / 2 + 0.7 + w, -1.6], [W / 2 - 0.05, -1.6]]) { const v = P.clone().addScaledVector(r, x).addScaledVector(up, y + 0.012); pos.push(v.x, v.y, v.z); nor.push(up.x, up.y, up.z); }
    if (i < b1) { const a = k * 4; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 1, a + 5, a + 2, a + 2, a + 5, a + 6, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7); }
  }
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); bg.setIndex(idx);
  const deck = new T.Mesh(bg, new T.MeshStandardMaterial({ color: 0x191c26, roughness: 0.55, metalness: 0.5, side: T.DoubleSide })); deck.frustumCulled = false; g.add(deck);
  const bl = [], bp = [];
  for (let i = b0; i <= b1; i += 3) { const P = tr.P[i % tr.L], r = tr.Rt[i % tr.L], up = tr.Up[i % tr.L], x = W / 2 + 0.7 + Math.max(0.05, wAt(i)); bl.push(M4(P.clone().addScaledVector(r, x - 0.1).addScaledVector(up, 1.0), null, 0.13)); bp.push(M4(P.clone().addScaledVector(r, x).addScaledVector(up, 0.5), q(i % tr.L), new T.Vector3(0.14, 1.0, 3.05))); }
  instanced(g, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0x2a6cff }), bl);
  instanced(g, new T.BoxGeometry(1, 1, 1), dark, bp);
  const pm = Math.floor((b0 + b1) / 2) % tr.L, pt = canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#1f5fe0'; x.fillRect(28, 28, 200, 200); x.fillStyle = '#fff'; x.font = '700 170px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 128, 138); });
  const pd = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); pd.position.copy(tr.P[pm]).addScaledVector(tr.Rt[pm], W / 2 + 0.7 + BW * 0.5).addScaledVector(tr.Up[pm], 0.05); pd.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tr.Rt[pm], tr.T[pm], tr.Up[pm])); g.add(pd);
  const si = (b0 + 16) % tr.L, sg = new T.Group(); sg.position.copy(tr.P[si]).addScaledVector(tr.Rt[si], W / 2 + 0.7 + BW + 0.55); sg.quaternion.copy(q(si)); g.add(sg); // P-Schild am äußeren Rand (stand vorher mitten in der Einfahrt, Kevin 12.12.2026)
  const sp = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 3.4, 10), steel); sp.position.y = 1.7; sg.add(sp); const sb = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: pt, transparent: true, side: T.DoubleSide })); sb.position.set(0, 3.6, 0.02); sg.add(sb);
  // Polizei wartet am Ende der Bucht
  const ip = (b1 - 12) % tr.L, park = tr.P[ip].clone().addScaledVector(tr.Rt[ip], W / 2 + 0.7 + BW * 0.5).addScaledVector(tr.Up[ip], 0.02);
  return { park, ip, b0, b1 };
}
