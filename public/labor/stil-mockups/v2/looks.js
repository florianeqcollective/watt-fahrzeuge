// Die drei Stil-Richtungen: Moderne Illustration, Modellbahn-Welt, Kino-Atmosphäre.
// Jeder Look baut die gemeinsame Welt mit eigenem Kit, eigenem Licht, Himmel, Kamera und Nachbearbeitung.
const THREE = window.THREE;
import { buildWorld, followCam } from './world.js';
import { roadTexture, fbm, smooth, lerp } from './terrain.js';
import { windU, swayMaterial, addGrass, roadU, wetRoad, makeBolt, addFireflies, makeRainbow } from './kino-extra.js';

// ---------- Hilfen ----------
function makeKit(P, mk, flags = {}) {
  const cache = new Map();
  const K = {
    ...flags, P,
    col: r => P[r] ?? 0xff00ff,
    mat(role, color, extra) {
      let c = color ?? P[role]; if (Array.isArray(c)) c = c[0]; if (c == null) c = 0xff00ff;
      if (extra) return mk(c, role, extra);
      const key = role + '|' + c; if (!cache.has(key)) cache.set(key, mk(c, role, {})); return cache.get(key);
    },
  };
  return K;
}
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = `
uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 res; uniform float time; uniform float near; uniform float far;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float rawD(vec2 uv){ return texture2D(tDepth, uv).x; }
float linD(vec2 uv){ float n = rawD(uv) * 2.0 - 1.0; return 2.0 * near * far / (far + near - n * (far - near)); }
vec3 sat(vec3 c, float s){ return mix(vec3(lum(c)), c, s); }
`;
function makePost(renderer, frag, uniforms = {}, o = {}) {
  let rt = null;
  const u = { tDiffuse: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, near: { value: 0.3 }, far: { value: 5000 } };
  for (const [k, v] of Object.entries(uniforms)) u[k] = { value: v };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: HEAD + frag, depthTest: false, depthWrite: false });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; qs.add(q);
  return {
    u,
    render(scene, cam, t) {
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
      if (!rt || rt.width !== sz.x || rt.height !== sz.y) {
        if (rt) rt.dispose();
        rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: o.half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        rt.depthTexture = new THREE.DepthTexture(sz.x, sz.y); rt.depthTexture.type = THREE.UnsignedIntType;
      }
      renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
      u.tDiffuse.value = rt.texture; u.tDepth.value = rt.depthTexture; u.res.value.copy(sz); u.time.value = t; u.near.value = cam.near; u.far.value = cam.far;
      renderer.render(qs, qc);
    },
  };
}
function sunRig(scene, W, o) {
  const sun = new THREE.DirectionalLight(o.color ?? 0xffffff, o.i ?? 1);
  const hemi = new THREE.HemisphereLight(o.sky ?? 0xffffff, o.ground ?? 0x777766, o.hi ?? 0.5);
  scene.add(sun, sun.target, hemi);
  if (o.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(o.map || 2048, o.map || 2048);
    const c = sun.shadow.camera, e = o.ext || 40; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 400;
    sun.shadow.bias = o.bias ?? -0.0006; sun.shadow.normalBias = 0.02;
  }
  const dir = new THREE.Vector3(...(o.dir || [-0.5, 0.8, 0.3])).normalize();
  const upd = () => { sun.target.position.copy(W.riderPos); sun.position.copy(W.riderPos).addScaledVector(dir, 200); };
  return { sun, hemi, dir, upd };
}
function skyDome(frag, uniforms) {
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: frag,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1;
  return s;
}
const NOISE_GLSL = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n2(p); p *= 2.02; a *= 0.5; } return v; }`;
function mountainRing(r, hBase, hVar, seed, mat) {
  const n = 360, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
    const h = hBase + hVar * Math.pow(fbm(Math.cos(a) * 3 + seed, Math.sin(a) * 3 - seed, 5), 1.6) * 2;
    pos.push(x, -80, z, x, h, z);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
function ribbon(route, off, width, lift, mat, ys) {
  const verts = [], uvs = [], idx = []; let k = 0;
  for (let i = 0; i <= route.cnt; i += 2) {
    const ii = i % route.cnt, p = route.P[ii], t = route.T[ii];
    const lx = t.z, lz = -t.x, cx = p.x + lx * off, cz = p.z + lz * off, y = (ys ? ys[ii] : p.y) + lift;
    verts.push(cx + lx * width / 2, y, cz + lz * width / 2, cx - lx * width / 2, y, cz - lz * width / 2);
    const v = i * route.step / 2; uvs.push(0, v, 1, v);
    if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}
const fmtKm = v => v.toFixed(1).replace('.', ',');
function profileSVG(W, color) {
  const r = W.route, n = 120, pts = [];
  let mn = 1e9, mx = -1e9; for (let i = 0; i < n; i++) { const y = r.at(i / n * r.len).p.y; mn = Math.min(mn, y); mx = Math.max(mx, y); }
  for (let i = 0; i < n; i++) { const y = r.at(i / n * r.len).p.y; pts.push(`${(i / (n - 1) * 200).toFixed(1)},${(36 - (y - mn) / (mx - mn + 1e-3) * 30).toFixed(1)}`); }
  return { svg: `<svg viewBox="0 0 200 40" class="prof"><polyline points="0,40 ${pts.join(' ')} 200,40" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width="1.5"/><circle class="dot" r="3.2" fill="${color}"/></svg>`, mn, mx };
}

// =====================================================================
// 1) Moderne Illustration
// =====================================================================
const ILLU_P = {
  foliage: [0x5f9a6e, 0x6fa877, 0x4f8a64, 0x87b06a, 0x7aa860], conifer: [0x3f6f5a, 0x4a7a62, 0x386556], trunk: 0x7a5a48, foliageI: 0xffffff,
  wall: [0xf4ead8, 0xf2dcc6, 0xe9e2d0, 0xf6e3c9], roof: [0xd0705a, 0xb85f4f, 0x9a5a52, 0xd98b5f], beam: 0x6b4a3a, frame: 0xfdfaf3, window: 0x5d7d96, shutter: 0x5f8a7a,
  door: 0x7a5038, barn: 0xa0654a, chimney: 0xb07060, stone: 0xc8bfae, churchWall: 0xf6f0e4, slate: 0x5d6a7a, clock: 0xffffff, poleA: 0x3a6fb0, poleB: 0xffffff, pole: 0xffffff,
  post: 0xf4f4f4, postBand: 0x2a2a2a, cowA: 0xf6f2ea, cowB: 0x4a4040, cow: 0xffffff, snout: 0xe9b8a8, horn: 0xe8e0cc, shirt: [0xd9634f, 0x4f7fb0, 0xe8b04f, 0x6fa877], trousers: 0x3d4a5c, hair: 0x5a3e2e,
  skin: 0xeec6a4, carBody: [0xd9634f, 0x4f7fb0, 0xf2f2f2, 0x2f3e4f], car: 0xd9634f, glass: 0x3c4f63, lamp: 0xfff4d6, tail: 0xc0392b, sign: 0xffffff, board: 0x6b4a3a, boardInk: 0x2f3e4f, wood: 0x8a6248,
  bikeFrame: 0xe8574a, bikeDark: 0x2a2d33, metal: 0xb8bec6, tire: 0x22252a, jersey: 0xf2b134, jersey2: 0x2f3e4f, shorts: 0x22252a, helmet: 0xffffff, shoe: 0xf2f2f2, glasses: 0x1a1d22,
  glove: 0x2a2d33, sock: 0xffffff, bottle: 0x4f9fd0, mateA: 0x4f7fb0, mateB: 0xd9634f, mateC: 0x6fa877,
  rim: 0x1c1e22, visor: 0xff7a30, bikeAccent: 0xf2b134,
};
function softGrad(vals) {
  const d = new Uint8Array(vals.length * 4); vals.forEach((v, i) => d.set([v, v, v, 255], i * 4));
  const t = new THREE.DataTexture(d, vals.length, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
function buildIllustration(renderer) {
  const grad = softGrad([150, 190, 225, 255]);
  const K = makeKit(ILLU_P, (c, role, x) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...x }), { shutters: true, grain: false, round: true, roofRows: false });
  K.terrainBase = () => new THREE.MeshToonMaterial({ gradientMap: grad });
  K.fieldCols = { cMeadow: 0x9cc58a, cMeadow2: 0x86b878, cRape: 0xf2d36b, cWheat: 0xe8c987, cPlow: 0xcfa583, cCorn: 0x7fae6f, cForest: 0x4f7f62, cRock: 0xa49fae, cSnow: 0xfbf7f0, cVerge: 0xa9cc8e };
  K.fieldDetail = 0.35;
  K.roadMat = () => new THREE.MeshLambertMaterial({ map: roadTexture({ asphalt: '#6d7180', line: '#fbf6ec', speckle: false, wear: false }) });
  const W = buildWorld(K, { speed: 9 });
  const { scene } = W;
  const rig = sunRig(scene, W, { color: 0xfff1dc, i: 0.62, sky: 0xdfe9f5, ground: 0xb8a890, hi: 0.72, shadow: true, ext: 45, dir: [-0.6, 0.55, -0.4] });
  const sky = skyDome(`varying vec3 vD; uniform vec3 sunDir; ${NOISE_GLSL}
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 top = vec3(0.49, 0.67, 0.84), mid = vec3(0.86, 0.85, 0.82), hor = vec3(0.97, 0.84, 0.69);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.12, h)); c = mix(c, top, smoothstep(0.1, 0.55, h));
      float sd = dot(d, sunDir);
      c = mix(c, vec3(1.0, 0.93, 0.8), smoothstep(0.96, 0.975, sd) * 0.35);
      c = mix(c, vec3(1.0, 0.96, 0.86), smoothstep(0.993, 0.994, sd));
      vec2 uv = d.xz / (h + 0.25); float cl = fb(uv * vec2(1.2, 3.0) + vec2(0.0, 1.7));
      float m = smoothstep(0.58, 0.6, cl) * smoothstep(0.02, 0.15, h) * (1.0 - smoothstep(0.5, 0.8, h));
      c = mix(c, vec3(1.0, 0.97, 0.93), m * 0.85);
      if (h < 0.0) c = hor;
      gl_FragColor = vec4(c, 1.0); }`, { sunDir: { value: new THREE.Vector3(-0.6, 0.18, -0.78).normalize() } });
  scene.add(sky);
  scene.add(mountainRing(1750, 220, 260, 3, new THREE.MeshBasicMaterial({ color: 0x8a9cc0 })));
  scene.add(mountainRing(2300, 300, 300, 9, new THREE.MeshBasicMaterial({ color: 0xa9b6d0 })));
  const cam = new THREE.PerspectiveCamera(38, 1, 0.3, 5000);
  const post = makePost(renderer, `uniform vec3 hazeA; uniform vec3 hazeB;
    void main(){ vec3 col = texture2D(tDiffuse, vUv).rgb; float raw = rawD(vUv); float d = linD(vUv);
      float f = 1.0 - exp(-d / 420.0); float fq = floor(f * 6.0 + 0.5) / 6.0; f = mix(f, fq, 0.8);
      vec3 haze = mix(hazeA, hazeB, smoothstep(0.35, 0.85, vUv.y));
      float isSky = step(0.99999, raw);
      col = mix(col, haze, f * 0.88 * (1.0 - isSky));
      col = mix(col, col * vec3(1.05, 1.0, 0.94), 0.6);
      col = mix(col, smoothstep(0.0, 1.0, col), 0.25);
      col += (hash(vUv * res + fract(time) * 91.0) - 0.5) * 0.03;
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.35;
      gl_FragColor = vec4(col, 1.0); }`, { hazeA: new THREE.Color(0xf3d9bd), hazeB: new THREE.Color(0xc9d4e4) });
  const prof = profileSVG(W, '#2f3e4f');
  let lastVil = null, titleT = -10, found = new Set();
  return {
    W, scene, camera: cam,
    hudHTML: `<div class="il-card"><div class="il-eyebrow">Etappe 4 · Voralpenland</div><div class="il-place" id="ilPlace">–</div>
      <div class="il-row"><div><b id="ilKm">–</b><span>km</span></div><div><b id="ilAlt">–</b><span>m Höhe</span></div><div><b id="ilFound">0/3</b><span>Orte</span></div></div>${prof.svg}</div>
      <div class="il-title" id="ilTitle"><b></b><span></span></div>`,
    update(t, dt) {
      W.update(t, dt); rig.upd(); sky.position.copy(cam.position);
      followCam(cam, W, { back: 10, up: 3.4, side: 3.2, ahead: 12, lookUp: 1.4, lookSide: -0.5, stiff: 2.2 }, dt);
    },
    render(t) { post.render(scene, cam, t); },
    hud(t, el) {
      const v = W.inVillage;
      el.querySelector('#ilPlace').textContent = v ? v.name : `${W.nextVillage.name} in ${fmtKm(W.nextDist / 1000)} km`;
      el.querySelector('#ilKm').textContent = fmtKm(W.km); el.querySelector('#ilAlt').textContent = W.alt;
      if (v && v !== lastVil) { titleT = t; found.add(v.name); const tt = el.querySelector('#ilTitle'); tt.querySelector('b').textContent = v.name; tt.querySelector('span').textContent = `${W.alt} m · ${v.sub}`; }
      lastVil = v;
      el.querySelector('#ilFound').textContent = `${found.size}/3`;
      el.querySelector('#ilTitle').classList.toggle('on', t - titleT < 5);
      const f = ((W.s % W.route.len) + W.route.len) % W.route.len / W.route.len, y = W.route.at(W.s).p.y;
      const dot = el.querySelector('.dot'); dot.setAttribute('cx', f * 200); dot.setAttribute('cy', 36 - (y - prof.mn) / (prof.mx - prof.mn + 1e-3) * 30);
    },
  };
}

// =====================================================================
// 2) Modellbahn-Welt
// =====================================================================
const MODEL_P = {
  ...ILLU_P,
  foliage: [0x3f7f2a, 0x4f8f32, 0x5a9a3a, 0x356f25, 0x6a9a3a], conifer: [0x24502a, 0x2c5a30, 0x1f4626], trunk: 0x5a3e2a,
  wall: [0xf6efe0, 0xf2d9b0, 0xefe7d6, 0xf3e3c3], roof: [0xc0503a, 0xa84430, 0x8a6a5a, 0xb05a3a], beam: 0x4a3022, frame: 0xffffff, window: 0x2f3d4a, shutter: 0x2f6a3a,
  door: 0x5a3a22, barn: 0x8a4a2a, chimney: 0x8a4a3a, stone: 0xa59a88, churchWall: 0xf4f0e6, slate: 0x4a5560, post: 0xffffff, postBand: 0x111111,
  cowA: 0xffffff, cowB: 0x2a2222, shirt: [0xd0342c, 0x2a5aa0, 0xf0b020, 0x3a8a3a, 0xffffff], skin: 0xf0c0a0,
  carBody: [0xd0342c, 0x2a5aa0, 0xf0f0f0, 0x202020, 0xf0b020], bikeFrame: 0x2a8ad0, jersey: 0xe0302a, jersey2: 0xffffff, mateA: 0xf0b020, mateB: 0x2a5aa0, mateC: 0x3a8a3a,
};
function buildModel(renderer) {
  const K = makeKit(MODEL_P, (c, role, x) => new THREE.MeshStandardMaterial({ color: c, roughness: role === 'car' || role === 'visor' ? 0.3 : role === 'glass' ? 0.15 : 0.82, metalness: role === 'metal' || role === 'visor' ? 0.5 : 0, ...x }), { shutters: true, flowers: true, round: false });
  K.terrainBase = () => new THREE.MeshStandardMaterial({ roughness: 0.97 });
  K.fieldCols = { cMeadow: 0x5a8a36, cMeadow2: 0x4a7a2e, cRape: 0xe8c828, cWheat: 0xcfae58, cPlow: 0x7a5236, cCorn: 0x46802c, cForest: 0x2a5226, cRock: 0x8a8a85, cSnow: 0xffffff, cVerge: 0x64a040 };
  K.fieldDetail = 1.3;
  K.roadMat = () => new THREE.MeshStandardMaterial({ roughness: 0.9, map: roadTexture({ asphalt: '#55575c' }) });
  const W = buildWorld(K, { speed: 9, treeShadows: true, treeStep: 11 });
  const { scene, route } = W;
  const rig = sunRig(scene, W, { color: 0xfff1dc, i: 0.82, sky: 0xcfe0ff, ground: 0x5a5a44, hi: 0.36, shadow: true, ext: 75, map: 2048, dir: [-0.45, 0.8, 0.35], bias: -0.0004 });
  scene.background = new THREE.Color(0xbcd8ef);
  const sky = skyDome(`varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = mix(vec3(0.86, 0.92, 0.96), vec3(0.55, 0.74, 0.92), smoothstep(0.0, 0.5, d.y)); gl_FragColor = vec4(c, 1.0); }`, {});
  scene.add(sky);
  scene.add(mountainRing(1750, 160, 240, 3, new THREE.MeshStandardMaterial({ color: 0x8f9fb8, roughness: 1 })));
  // Modellbahn-Strecke auf eigenem Damm, links neben der Straße
  const off = 62, ys = new Array(route.cnt);
  for (let i = 0; i < route.cnt; i++) { const p = route.P[i], t = route.T[i]; ys[i] = route.groundY(p.x + t.z * off, p.z - t.x * off); }
  let Y2 = ys; for (let pass = 0; pass < 3; pass++) { const w = 60, o2 = new Array(route.cnt); for (let i = 0; i < route.cnt; i++) { let a = 0; for (let k = -w; k <= w; k += 6) a += Y2[(i + k + route.cnt) % route.cnt]; o2[i] = a / (Math.floor(2 * w / 6) + 1); } Y2 = o2; }
  for (let i = 0; i < route.cnt; i++) Y2[i] = Math.max(Y2[i], ys[i] - 1.5);
  scene.add(ribbon(route, off, 9, -2.2, new THREE.MeshStandardMaterial({ color: 0x6e8a3e, roughness: 1 }), Y2));
  scene.add(ribbon(route, off, 4.2, 0.25, new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 1 }), Y2));
  for (const r of [-0.72, 0.72]) scene.add(ribbon(route, off + r, 0.12, 0.62, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.8 }), Y2));
  { // Schwellen
    const n = Math.floor(route.len / 0.9), o = new THREE.Object3D();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.16, 0.26), new THREE.MeshStandardMaterial({ color: 0x4a3a2e, roughness: 1 }), n);
    for (let i = 0; i < n; i++) { const a = route.at(i * 0.9); const p = a.p.clone().addScaledVector(a.side, off); p.y = Y2[a.i] + 0.48; o.position.copy(p); o.rotation.set(0, Math.atan2(-a.t.x, -a.t.z), 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.frustumCulled = false; im.receiveShadow = true; scene.add(im);
  }
  // Zug: Lok und drei Wagen
  const train = [];
  const mk = (c, role) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: role === 'm' ? 0.6 : 0 });
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(), L = k ? 13 : 11;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, L), mk(k ? 0xa8202a : 0x1f6f3a)); body.position.y = 2.2; g.add(body);
    const roofG = new THREE.CylinderGeometry(1.45, 1.45, L, 16, 1, false, 0, Math.PI); roofG.rotateZ(Math.PI / 2); roofG.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofG, mk(0x6a6e74)); roof.position.y = 3.5; roof.scale.y = 0.35; g.add(roof);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.9, L - 1), mk(0xf2ead8)); band.position.y = 2.6; g.add(band);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.55, L - 1.6), mk(0x24323e)); win.position.y = 2.65; g.add(win);
    const under = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, L - 1), mk(0x222222)); under.position.y = 0.95; g.add(under);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g); train.push(g);
  }
  // Wolken als Wattebäusche an unsichtbaren Fäden
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + Math.random() * 6, 2), m); s.position.set((k - 3) * 7, Math.random() * 4, (Math.random() - 0.5) * 8); s.castShadow = true; g.add(s); }
    clouds.push(g); scene.add(g); g.userData.k = i;
  }
  const cam = new THREE.PerspectiveCamera(34, 1, 1, 5000);
  const post = makePost(renderer, `uniform float focus;
    void main(){ vec2 px = 1.0 / res; float b = smoothstep(0.05, 0.42, abs(vUv.y - focus)) * 1.0;
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 20; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i) / 20.0) * b * 9.0; acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; }
      vec3 col = acc / 20.0;
      col = sat(col, 1.0); col = mix(col, smoothstep(0.0, 1.0, col), 0.2);
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.55;
      gl_FragColor = vec4(col, 1.0); }`, { focus: 0.4 });
  const album = [{ k: 'Ort', n: 'Ortstafel' }, { k: 'Kirche', n: 'Dorfkirche' }, { k: 'Maibaum', n: 'Maibaum' }, { k: 'Kühe', n: 'Kuhweide' }, { k: 'Zug', n: 'Regionalbahn' }, { k: 'Tafel', n: 'Info-Tafel' }];
  const got = new Set();
  const pins = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (o.userData.pin) pins.push(o);
  });
  return {
    W, scene, camera: cam,
    hudHTML: `<div class="mb-album"><div class="mb-h">Sammelalbum · Etappe 4</div><div class="mb-slots">${album.map(a => `<div class="mb-slot" data-k="${a.k}"><i></i><span>${a.n}</span></div>`).join('')}</div></div><div id="mbPins"></div>`,
    update(t, dt) {
      W.update(t, dt); rig.upd(); sky.position.copy(cam.position);
      followCam(cam, W, { back: 38, up: 27, side: 14 + Math.sin(t * 0.05) * 8, ahead: 10, lookUp: 0, lookSide: 3, stiff: 1.3 }, dt);
      train.forEach((g, k) => {
        const s = 900 - t * 16 + k * 13.4; const a = route.at(s), b = route.at(s + 3);
        const p = a.p.clone().addScaledVector(a.side, off); p.y = Y2[a.i] + 0.55; g.position.copy(p);
        g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(a.t.x, a.t.z); g.rotation.x = -Math.atan((Y2[b.i] - Y2[a.i]) / 3);
      });
      W.trainPos = train[0].position;
      clouds.forEach(g => { const k = g.userData.k; const a = route.at(W.s + 80 + k * 70); g.position.set(a.p.x + Math.sin(k * 2.1) * 70, a.p.y + 20 + (k % 3) * 5, a.p.z + Math.cos(k * 1.7) * 70); g.scale.setScalar(0.45); });
    },
    render(t) { post.render(scene, cam, t); },
    hud(t, el) {
      const near = (p, r) => p && p.distanceTo(W.riderPos) < r;
      if (W.inVillage) { got.add('Ort'); got.add('Maibaum'); }
      for (const v of W.villages) if (near(v.c, 70)) got.add('Kirche');
      if (W.cows.some(c => near(c.position, 70))) got.add('Kühe');
      if (near(W.trainPos, 140)) got.add('Zug');
      if (Math.abs(((W.s - W.route.len * 0.2) % W.route.len + W.route.len * 1.5) % W.route.len - W.route.len / 2) < 30) got.add('Tafel');
      el.querySelectorAll('.mb-slot').forEach(s => s.classList.toggle('got', got.has(s.dataset.k)));
    },
  };
}

// =====================================================================
// 3) Kino-Atmosphäre: Tageszeit und Wetter als Hauptdarsteller
// =====================================================================
const KINO_P = {
  ...ILLU_P,
  foliage: [0x3d6a2a, 0x4a7a30, 0x557f35, 0x36602a, 0x6a8a3a], conifer: [0x22402a, 0x2a4a2e, 0x1c3824], trunk: 0x4a3626,
  wall: [0xe8dfcc, 0xe0cfb0, 0xd9d2c0, 0xe6d6b8], roof: [0x8a3a2a, 0x6e3226, 0x4a4040, 0x7a4030], beam: 0x3a2618, window: 0x1a2028, frame: 0xd8d4c8,
  churchWall: 0xe6e0d2, slate: 0x3e4650, cowA: 0xf0ece4, cowB: 0x2a2222, carBody: [0x6a1a1a, 0x1a2a4a, 0xcfcfcf, 0x1a1a1a],
  bikeFrame: 0x18191d, bikeAccent: 0xff6a2a, skin: 0xc48a66, jersey: 0x1a8fa6, jersey2: 0xff6a2a, helmet: 0xf4f4f2, visor: 0xff8a3a, sock: 0xffffff, shoe: 0xf4f4f2, glove: 0x1a1a1a, shorts: 0x111216, mateA: 0xc8202a, mateB: 0x1f2a44, mateC: 0xf2c230,
};
const KEYS = [
  { at: 0.00, name: 'Morgennebel', clock: '06:40', elev: 3, az: -70, fog: 0.004, gfog: 0.95, wind: 0.15, bow: 0, cover: 0.25, rain: 0, wet: 0.3, night: 0, exp: 1.25, sunI: 2.0, sunC: 0xffb070, zen: 0x6a8ab8, hor: 0xf0c8a0, hemi: 0.5 },
  { at: 0.15, name: 'Klarer Vormittag', clock: '10:15', elev: 34, az: -30, fog: 0.0011, gfog: 0, wind: 0.35, bow: 0, cover: 0.3, rain: 0, wet: 0, night: 0, exp: 0.95, sunI: 3.0, sunC: 0xfff2e0, zen: 0x3f74c0, hor: 0xbcd6ee, hemi: 0.7 },
  { at: 0.32, name: 'Gewitter zieht auf', clock: '15:30', elev: 30, az: 10, fog: 0.0022, gfog: 0, wind: 0.9, bow: 0, cover: 0.85, rain: 0, wet: 0, night: 0, exp: 1.05, sunI: 1.6, sunC: 0xffe6c0, zen: 0x4a5a70, hor: 0x9aa4b0, hemi: 0.5 },
  { at: 0.42, name: 'Starkregen', clock: '16:05', elev: 26, az: 20, fog: 0.0045, gfog: 0.2, wind: 1.3, bow: 0, cover: 1.0, rain: 1, wet: 1, night: 0, exp: 1.25, sunI: 0.5, sunC: 0xd0d8e0, zen: 0x2e3640, hor: 0x5e6670, hemi: 0.45 },
  { at: 0.55, name: 'Abendsonne nach dem Regen', clock: '19:20', elev: 9, az: 60, fog: 0.0008, gfog: 0.2, wind: 0.3, bow: 1, cover: 0.45, rain: 0, wet: 0.8, night: 0, exp: 1.0, sunI: 2.6, sunC: 0xffa050, zen: 0x4a6aa0, hor: 0xffb880, hemi: 0.45 },
  { at: 0.70, name: 'Blaue Stunde', clock: '21:10', elev: -4, az: 80, fog: 0.0012, gfog: 0.3, wind: 0.15, bow: 0, cover: 0.3, rain: 0, wet: 0.4, night: 0.6, exp: 1.3, sunI: 0.3, sunC: 0x8090ff, zen: 0x101a3a, hor: 0x4a4a78, hemi: 0.3 },
  { at: 0.84, name: 'Sternennacht', clock: '23:30', elev: -18, az: 100, fog: 0.0012, gfog: 0.35, wind: 0.1, bow: 0, cover: 0.15, rain: 0, wet: 0.2, night: 1, exp: 1.3, sunI: 0.18, sunC: 0x6a80c0, zen: 0x03060f, hor: 0x141c30, hemi: 0.25 },
  { at: 1.00, name: 'Morgennebel', clock: '06:40', elev: 3, az: -70, fog: 0.004, gfog: 0.95, wind: 0.15, bow: 0, cover: 0.25, rain: 0, wet: 0.3, night: 0, exp: 1.25, sunI: 2.0, sunC: 0xffb070, zen: 0x6a8ab8, hor: 0xf0c8a0, hemi: 0.5 },
];
const lin = c => new THREE.Color(c).convertSRGBToLinear();
function buildKino(renderer) {
  const glow = [];
  const K = makeKit(KINO_P, (c, role, x) => {
    const m = new THREE.MeshStandardMaterial({ color: lin(c), roughness: role === 'car' ? 0.3 : role === 'glass' ? 0.1 : role === 'visor' ? 0.12 : role === 'metal' ? 0.4 : role === 'bikeFrame' ? 0.35 : role === 'helmet' ? 0.4 : 0.85, metalness: role === 'metal' || role === 'visor' ? 0.6 : 0, ...x });
    if (role === 'visor') m.emissive = lin(c).multiplyScalar(0.25);
    if (role === 'foliageI') swayMaterial(m, 0.06);
    if (x.map) x.map.encoding = THREE.sRGBEncoding;
    if (x.emissiveMap) { x.emissiveMap.encoding = THREE.sRGBEncoding; m.emissive = new THREE.Color(0, 0, 0); glow.push(m); }
    if (role === 'lamp') { m.emissive = new THREE.Color(1.0, 0.9, 0.7); }
    return m;
  }, { shutters: true, flowers: true, srgb: true, windowGlow: true });
  K.terrainBase = () => new THREE.MeshStandardMaterial({ roughness: 0.95 });
  K.lineMat = () => new THREE.LineBasicMaterial({ color: lin(0x3a3d42) });
  const fc = { cMeadow: 0x5f8a3a, cMeadow2: 0x4f7a32, cRape: 0xd0b82a, cWheat: 0xc0a060, cPlow: 0x6a4a32, cCorn: 0x3f6a2a, cForest: 0x2a4424, cRock: 0x7a7670, cSnow: 0xf0f0f0, cVerge: 0x6a8a44 };
  K.fieldCols = Object.fromEntries(Object.entries(fc).map(([k, v]) => [k, lin(v)]));
  K.fieldDetail = 1.2;
  const roadTex = roadTexture({ asphalt: '#3a3c40' }); roadTex.encoding = THREE.sRGBEncoding;
  const roadMat = wetRoad(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }));
  K.roadMat = () => roadMat;
  const W = buildWorld(K, { speed: 9, treeShadows: false });
  const { scene, route } = W;
  scene.fog = new THREE.Fog(0x888888, 0.002, 0);
  addGrass(scene, W, [lin(0x5f8a3a), lin(0x6f9a40), lin(0x4f7a32), lin(0x8a9a4a), lin(0x3f6a2a)]);
  const bolt = makeBolt(scene), flies = addFireflies(scene, W), bow = makeRainbow(scene);
  const rig = sunRig(scene, W, { i: 2, shadow: true, ext: 50, map: 2048, bias: -0.0005 });
  const skyU = { sunDir: { value: new THREE.Vector3(0, 1, 0) }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, cover: { value: 0 }, night: { value: 0 }, time: { value: 0 }, flash: { value: 0 }, bow: { value: 0 } };
  const sky = skyDome(`varying vec3 vD; uniform vec3 sunDir; uniform vec3 zen; uniform vec3 hor; uniform vec3 sunCol; uniform float cover; uniform float night; uniform float time; uniform float flash; uniform float bow; ${NOISE_GLSL}
    float lum3(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    vec3 hue(float h){ return clamp(abs(fract(vec3(h) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
    void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.0);
      vec3 c = mix(hor, zen, pow(h, 0.45));
      float sd = max(dot(d, sunDir), 0.0);
      c += sunCol * (pow(sd, 6.0) * 0.35 + pow(sd, 60.0) * 0.8) * (1.0 - cover * 0.7);
      c += sunCol * smoothstep(0.9994, 0.9997, sd) * 40.0 * (1.0 - cover * 0.95) * step(-0.02, sunDir.y);
      if (d.y > 0.0) {
        vec2 uv = d.xz / (d.y + 0.1) * 0.7 + vec2(time * 0.006, time * 0.002);
        float n = fb(uv * 1.3);
        float cl = smoothstep(1.0 - cover - 0.15, 1.0 - cover + 0.3, n) * smoothstep(0.0, 0.1, d.y);
        float shade = fb(uv * 1.3 + sunDir.xz * 0.08);
        vec3 cc = mix(vec3(0.9, 0.92, 0.95) * (1.2 - cover * 0.95), vec3(0.25, 0.27, 0.3) * (1.0 - cover * 0.5), smoothstep(0.4, 0.9, shade) * cover);
        cc = mix(cc, sunCol * 0.9 + hor * 0.3, pow(sd, 3.0) * 0.6 * (1.0 - cover * 0.6));
        cc *= mix(1.0, 0.08, night);
        c = mix(c, cc, cl);
        if (bow > 0.001) {
          float cb = dot(d, -sunDir);
          float x1 = (cb - 0.7431) / 0.028, m1 = 1.0 - smoothstep(0.6, 1.0, abs(x1));
          float x2 = (cb - 0.6293) / 0.04, m2 = (1.0 - smoothstep(0.6, 1.0, abs(x2))) * 0.35;
          vec3 bc = hue(clamp(x1 * 0.5 + 0.5, 0.0, 1.0) * 0.78) * m1 + hue(clamp(0.5 - x2 * 0.5, 0.0, 1.0) * 0.78) * m2;
          c += bc * bow * 1.1 * smoothstep(0.0, 0.06, d.y) * (1.0 - cl * 0.5) * (0.5 + lum3(c));
        }
        vec2 sp = floor(d.xz / (d.y + 0.3) * 220.0); float st = step(0.9965, h1(sp)) * h1(sp + 3.0);
        c += vec3(st) * night * (1.0 - cl) * 2.0 * smoothstep(0.05, 0.3, d.y);
      }
      c += flash * vec3(0.7, 0.75, 0.9) * 2.5;
      gl_FragColor = vec4(c, 1.0); }`, skyU);
  scene.add(sky);
  scene.add(mountainRing(1800, 180, 260, 3, new THREE.MeshStandardMaterial({ color: lin(0x5a6070), roughness: 1 })));
  // Scheinwerfer am Rad
  const spot = new THREE.SpotLight(0xfff0d8, 0, 60, 0.42, 0.55, 1.2); spot.position.set(0, 1.0, -0.6); spot.target.position.set(0, -1, -14);
  W.rider.add(spot, spot.target);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); lampHead.position.set(0, 0.82, -0.6); W.rider.add(lampHead);
  // Straßenlaternen in den Dörfern mit Lichtkegel auf dem Boden
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,160,1)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false });
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), fog: false });
  const poleMat = new THREE.MeshStandardMaterial({ color: lin(0x3a3e44), roughness: 0.6, metalness: 0.5 });
  for (const v of W.villages) for (let ds = -80; ds <= 80; ds += 32) {
    const a = route.at(v.s + ds), sd = (ds / 32) % 2 ? 1 : -1, p = a.p.clone().addScaledVector(a.side, sd * 5); p.y = route.groundY(p.x, p.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6, 8), poleMat); pole.position.copy(p).add(new THREE.Vector3(0, 3, 0)); scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bulbMat); bulb.position.copy(p).add(new THREE.Vector3(0, 6.1, 0)); scene.add(bulb);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.copy(p).add(new THREE.Vector3(0, 0.15, 0)).addScaledVector(a.side, -sd * 3); scene.add(pool);
  }
  // Regen
  const RN = 3500, rp = new Float32Array(RN * 6), rs = new Float32Array(RN * 3);
  for (let i = 0; i < RN; i++) { rs[i * 3] = (Math.random() - 0.5) * 70; rs[i * 3 + 1] = Math.random() * 30; rs[i * 3 + 2] = (Math.random() - 0.5) * 70; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0x9aa6b4, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const rain = new THREE.LineSegments(rg, rainMat); rain.frustumCulled = false; scene.add(rain);

  const cam = new THREE.PerspectiveCamera(36, 1, 0.3, 5000);
  const post = makePost(renderer, `uniform float exposure; uniform vec2 sunPos; uniform float rays; uniform float bloom; uniform float flash; uniform float bars;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){ vec2 px = 1.0 / res;
      vec2 ca = (vUv - 0.5) * 0.0012;
      vec3 col = vec3(texture2D(tDiffuse, vUv + ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - ca).b);
      vec3 b = vec3(0.0);
      for (int i = 0; i < 40; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 40.0) * 12.0; vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; float l = lum(s); b += s * max(l - 1.4, 0.0) / max(l, 0.001); }
      col += b / 40.0 * bloom;
      if (rays > 0.001) {
        vec2 dlt = (vUv - sunPos) / 32.0 * 0.9; vec2 uv = vUv; float ill = 0.0, dec = 1.0;
        for (int i = 0; i < 32; i++){ uv -= dlt; float sky = step(0.99999, rawD(clamp(uv, 0.001, 0.999))); vec3 s = texture2D(tDiffuse, uv).rgb; ill += sky * lum(min(s, vec3(6.0))) * dec; dec *= 0.95; }
        col += ill / 32.0 * rays * vec3(1.0, 0.85, 0.65);
      }
      col *= exposure * (1.0 + flash * 1.5);
      col = aces(col);
      col = pow(col, vec3(1.0 / 2.2));
      col = mix(col, col * vec3(1.03, 1.0, 0.96), 0.5);
      col += (hash(vUv * res + fract(time * 13.0) * 77.0) - 0.5) * 0.04;
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.7;
      float ar = res.x / res.y; float barH = max(0.0, (1.0 - ar / 2.35) * 0.5) * bars;
      if (vUv.y < barH || vUv.y > 1.0 - barH) col = vec3(0.0);
      gl_FragColor = vec4(col, 1.0); }`, { exposure: 1, sunPos: new THREE.Vector2(0.5, 0.5), rays: 0, bloom: 1, flash: 0, bars: 1 }, { half: true });

  const PERIOD = 150;
  const st = {}; const cA = new THREE.Color(), cB = new THREE.Color();
  const shots = [
    { d: 14, o: { back: 6.5, up: 1.7, side: 0.7, ahead: 12, lookUp: 1.1, stiff: 3.5 } },
    { d: 11, o: { back: -0.5, up: 1.0, side: -5.5, ahead: 1.5, lookUp: 0.9, stiff: 5 } },
    { d: 12, o: { back: -22, up: 9, side: 6, ahead: -60, lookUp: 6, stiff: 2 } },
    { d: 10, fixed: true },
    { d: 12, o: { back: 18, up: 6, side: 3, ahead: 30, lookUp: 2.5, stiff: 2 } },
    { d: 0, o: { back: -6.5, up: 1.5, side: 1.4, ahead: 0, lookUp: 1.25, stiff: 4 } },
  ];
  let shotIdx = -1, shotT0 = 0, fixedPos = null, flashT = -1, nextFlash = 0;
  const forcedShot = Number(new URLSearchParams(location.search).get('shot') ?? -1);
  const sunV = new THREE.Vector3();
  return {
    W, scene, camera: cam,
    hudHTML: `<div class="ki-cap" id="kiCap"><span id="kiClock"></span><b id="kiName"></b><em id="kiPlace"></em></div>`,
    update(t, dt) {
      W.update(t, dt); W.grassUpdate();
      // Zeit und Wetter interpolieren
      const ph = (t / PERIOD + 0.02) % 1; let i = 0; while (KEYS[i + 1].at < ph) i++;
      const A = KEYS[i], B = KEYS[i + 1], f = smooth(0, 1, (ph - A.at) / (B.at - A.at));
      for (const k of ['elev', 'az', 'fog', 'gfog', 'wind', 'bow', 'cover', 'rain', 'wet', 'night', 'exp', 'sunI', 'hemi']) st[k] = lerp(A[k], B[k], f);
      st.name = f < 0.5 ? A.name : B.name; st.clock = f < 0.5 ? A.clock : B.clock;
      const el = st.elev * Math.PI / 180, az = st.az * Math.PI / 180;
      sunV.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
      if (st.bow > 0.001) { const fw = new THREE.Vector3(); cam.getWorldDirection(fw); fw.y = 0; fw.normalize(); const hz = new THREE.Vector3(sunV.x, 0, sunV.z).normalize().lerp(fw.negate(), st.bow).normalize(); const ce = Math.cos(el); sunV.set(hz.x * ce, Math.sin(el), hz.z * ce).normalize(); }
      skyU.bow.value = st.bow; windU.uTime.value = t; windU.uWind.value = st.wind;
      skyU.sunDir.value.copy(sunV); skyU.zen.value.copy(lin(A.zen)).lerp(lin(B.zen), f); skyU.hor.value.copy(lin(A.hor)).lerp(lin(B.hor), f);
      skyU.sunCol.value.copy(lin(A.sunC)).lerp(lin(B.sunC), f); skyU.cover.value = st.cover; skyU.night.value = st.night; skyU.time.value = t;
      scene.fog.color.copy(skyU.hor.value).multiplyScalar(st.night > 0.5 ? 0.6 : 1); scene.fog.near = st.fog; scene.fog.far = st.gfog;
      rig.dir.copy(sunV.y > 0.05 ? sunV : new THREE.Vector3(0.3, 0.6, 0.2).normalize());
      rig.sun.color.copy(skyU.sunCol.value); rig.sun.intensity = st.sunI * Math.max(0.15, 1 - st.cover * 0.6);
      rig.hemi.color.copy(skyU.zen.value).lerp(new THREE.Color(1, 1, 1), 0.3); rig.hemi.groundColor.copy(skyU.hor.value).multiplyScalar(0.4); rig.hemi.intensity = st.hemi * 1.4 * (1 - st.night * 0.55);
      rig.upd();
      // Blitze im Gewitter
      if (st.rain > 0.5 && t > nextFlash) { flashT = t; nextFlash = t + 3 + Math.random() * 5; bolt.userData.strike(cam); }
      const fl = flashT > 0 ? Math.max(0, 1 - (t - flashT) * 6) * (0.6 + 0.4 * Math.sin((t - flashT) * 60)) : 0;
      skyU.flash.value = fl; post.u.flash.value = fl * 0.6; bolt.visible = fl > 0.2;
      // Nässe, Lichter
      roadMat.roughness = lerp(0.9, 0.35, st.wet); roadMat.color.setScalar(lerp(1, 0.6, st.wet));
      roadU.uWet.value = st.wet; roadU.uRain.value = st.rain; roadU.uRefl.value.copy(skyU.hor.value).lerp(skyU.zen.value, 0.35).multiplyScalar(1 - st.night * 0.7);
      flies.userData.update(t, smooth(0.5, 0.95, st.night) * (1 - st.rain));
      const glowI = smooth(0.2, 0.8, st.night) * 1.6;
      for (const m of glow) m.emissive.setRGB(glowI * 0.9, glowI * 0.62, glowI * 0.3);
      bulbMat.color.setRGB(6 * glowI, 5 * glowI, 3.2 * glowI); poolMat.opacity = glowI * 0.55;
      spot.intensity = smooth(0.15, 0.6, st.night) * 3 + st.rain * 0.8; lampHead.material.color.setScalar(1 + spot.intensity * 2);
      // Regen
      rainMat.opacity = st.rain * 0.45;
      if (st.rain > 0.01) {
        for (let k = 0; k < RN; k++) { rs[k * 3 + 1] -= 28 * dt; if (rs[k * 3 + 1] < 0) rs[k * 3 + 1] += 30; const x = rs[k * 3] + cam.position.x, y = rs[k * 3 + 1] + cam.position.y - 12, z = rs[k * 3 + 2] + cam.position.z; rp.set([x, y, z, x + 0.15, y + 0.9, z + 0.1], k * 6); }
        rg.attributes.position.needsUpdate = true;
      }
      // Kamerafahrten mit harten Schnitten
      const cyc = shots.reduce((a, s) => a + s.d, 0) ; let tt = t % cyc, si = 0; while (tt > shots[si].d) { tt -= shots[si].d; si++; }
      if (forcedShot >= 0) si = forcedShot;
      if (si !== shotIdx) { shotIdx = si; cam.userData.init = false; if (shots[si].fixed) { const a = route.at(W.s + 45); fixedPos = a.p.clone().addScaledVector(a.side, -7.5); fixedPos.y = route.groundY(fixedPos.x, fixedPos.z) + 1.3; } }
      const S = shots[si];
      if (S.fixed) { cam.position.copy(fixedPos); cam.lookAt(W.riderPos.x, W.riderPos.y + 1, W.riderPos.z); }
      else followCam(cam, W, S.o, cam.userData.init ? dt : 0);
      sky.position.copy(cam.position);
      bow.userData.update(cam, sunV, st.bow * (1 - st.cover * 0.5));
      // Nachbearbeitung
      const sp = sunV.clone().multiplyScalar(1000).add(cam.position).project(cam);
      post.u.sunPos.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
      const facing = sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6 ? 1 : 0;
      post.u.rays.value = facing * smooth(-0.02, 0.08, sunV.y) * (1 - st.cover * 0.8) * (0.6 + st.fog * 120);
      post.u.exposure.value = st.exp; post.u.bloom.value = 1.2 + st.night;
      W.kino = st;
    },
    render(t) { post.render(scene, cam, t); },
    hud(t, el) {
      el.querySelector('#kiClock').textContent = W.kino.clock;
      el.querySelector('#kiName').textContent = W.kino.name;
      el.querySelector('#kiPlace').textContent = W.inVillage ? `bei ${W.inVillage.name}` : `vor ${W.nextVillage.name}`;
    },
  };
}

export const LOOKS = [
  {
    id: 'illu', name: 'Moderne Illustration', build: buildIllustration, effort: 'mittel (ca. 2 Wochen)',
    idea: 'Eine ruhige, edle Reise-Illustration: sanfte Farbflächen, warmes Licht, und die Landschaft löst sich zur Ferne hin in hintereinander gestaffelte Dunstschichten auf, wie Kulissen. Dazu eine klare, hochwertige Anzeige wie in einer guten Reise-App.',
    why: 'Jeder Ort wird beim Hineinfahren mit großem Titel begrüßt und landet in der Sammlung der entdeckten Orte, das Höhenprofil zeigt jederzeit, wie weit man auf der Etappe ist: viele kleine Ankommen-Momente.',
  },
  {
    id: 'modell', name: 'Modellbahn-Welt', build: buildModel, effort: 'mittel bis hoch (ca. 3 Wochen)',
    idea: 'Die Strecke als liebevolle Modellbahn-Landschaft von schräg oben: kräftige Farben, Beflockung auf den Wiesen, echte Schatten, eine Regionalbahn auf dem Damm, Wattewolken. Die Unschärfe oben und unten macht alles zur Miniatur.',
    why: 'Am Wegesrand gibt es ständig etwas zu entdecken (Kirche, Maibaum, Kühe, Zug, Info-Tafeln), das wandert ins Sammelalbum der Etappe. Es ist wie Wimmelbild-Gucken beim Treten.',
  },
  {
    id: 'kino', name: 'Kino-Atmosphäre', build: buildKino, effort: 'hoch (ca. 3–4 Wochen)',
    idea: 'Eine stilisierte, aber filmische Landschaft, in der Tageszeit und Wetter die Hauptrolle spielen: Morgennebel, klarer Vormittag, Gewitter mit Starkregen und Blitzen, Abendsonne mit Lichtstrahlen, blaue Stunde und Sternennacht mit erleuchteten Fenstern. Kamerafahrten wechseln wie im Film.',
    why: 'Eine lange Fahrt wird zu einem Film mit Spannungsbogen: Man will wissen, wann das Gewitter kommt und wie der Sonnenuntergang aussieht. Die Wetterlage kann später an die echte Uhrzeit oder an die Route gekoppelt werden.',
  },
];
