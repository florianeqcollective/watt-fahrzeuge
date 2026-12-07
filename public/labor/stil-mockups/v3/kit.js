// Baukasten für die 20 Stil-Entwürfe v3: dieselbe reiche Welt wie v2 (Gelände, Felder, Dörfer, Kühe,
// Gruppe, Fahrerin mit Aero-Rad), aber je Entwurf eigene Farben, Materialien, Licht, Himmel, Wetter
// und Nachbearbeitung.
const THREE = window.THREE;
import { buildWorld, followCam } from '../v2/world.js';
import { makeRiderHuman as makeRider } from '../v2/rider3.js';

// Eigene Fahrerin / eigener Fahrer: Einstellungen aus dem Editor in Optionen für makeRider
const hx = s => typeof s === 'string' ? parseInt(s.replace('#', ''), 16) : s;
export function riderOpts(av) {
  if (!av) return {};
  return { name: av.name || undefined, jersey: hx(av.jersey), jersey2: hx(av.accent), nameColor: hx(av.accent), style: Number(av.pattern || 0), helmet: hx(av.helmet), visor: hx(av.visor), skin: hx(av.skin), frame: hx(av.frame), accent: hx(av.accent), hair: av.hair, hairColor: hx(av.hairColor), beard: !!av.beard, body: av.body || (av.beard ? 'mann' : 'frau'), sock: 0xffffff };
}
export const CAMS = {
  folgen: { back: 5.6, up: 1.9, side: 1.2, ahead: 12, lookUp: 1.3, stiff: 2.6 },
  nah: { back: 2.9, up: 1.65, side: 0.85, ahead: 8, lookUp: 1.2, stiff: 3.5 },
  seite: { back: -0.6, up: 1.0, side: -4.0, ahead: 1, lookUp: 0.95, stiff: 4 },
  front: { back: -4.6, up: 1.35, side: 0.7, ahead: 0, lookUp: 1.15, stiff: 4 },
};
import { roadTexture } from '../v2/terrain.js';

const lin = c => new THREE.Color(c).convertSRGBToLinear();
// Die Figur bleibt in allen Stilen glatt und realistisch (Wunsch Kevin: „nur der Fahrer soll viel realistischer aussehen“)
const RIDER_ROLES = new Set(['jersey', 'jersey2', 'shorts', 'skin', 'helmet', 'visor', 'shoe', 'glove', 'sock', 'hair', 'mouth', 'bikeFrame', 'bikeAccent', 'bikeDark', 'rim', 'tire', 'metal', 'blur', 'bottle', 'sign']);

export const BASE_P = {
  foliage: [0x4a7a32, 0x5a8a3a, 0x3f6a2c, 0x6a9a42], conifer: [0x2a4a2e, 0x33553a, 0x24402a], trunk: 0x4a3626, foliageI: 0xffffff,
  wall: [0xf2ead8, 0xead6b8, 0xe6e0d0, 0xf0dcc0], roof: [0xa8442e, 0x8a3a2a, 0x5a4a44, 0xb0583a], beam: 0x4a3022, frame: 0xf2efe6, window: 0x26303a, shutter: 0x3f6a4a,
  door: 0x5a3a22, barn: 0x8a4a2a, chimney: 0x8a4a3a, stone: 0xb0a892, churchWall: 0xf0ece2, slate: 0x4a5560, clock: 0xffffff, poleA: 0x2a6fdb, poleB: 0xffffff, pole: 0xffffff,
  post: 0xf4f4f0, postBand: 0x161616, cowA: 0xf6f2ea, cowB: 0x2a2222, cow: 0xffffff, snout: 0xe9b8a8, horn: 0xe8e0cc, shirt: [0xc62828, 0x1565c0, 0xf9a825, 0x2e7d32, 0xffffff], trousers: 0x2f3640, hair: 0x4a3426,
  skin: 0xd9a27e, carBody: [0xb3261e, 0x2c4a8a, 0xe6e6e6, 0x1f1f1f], car: 0xb3261e, glass: 0x22303d, lamp: 0xfff4d6, tail: 0xc0392b, sign: 0xffffff, board: 0x5a3d24, boardInk: 0x2f3e4f, wood: 0x7a5236,
  bikeFrame: 0x18191d, bikeAccent: 0xff6a2a, bikeDark: 0x2a2d33, metal: 0xb8bec6, tire: 0x22252a, rim: 0x1c1e22, blur: 0x202226,
  jersey: 0x1a8fa6, jersey2: 0xff6a2a, shorts: 0x111216, helmet: 0xf4f4f2, visor: 0xff8a3a, shoe: 0xf4f4f2, glove: 0x1a1a1a, sock: 0xffffff, bottle: 0xff6a2a,
  mateA: 0xc8202a, mateB: 0x1f2a44, mateC: 0xf2c230,
};
export const BASE_F = { cMeadow: 0x5f8a3a, cMeadow2: 0x4f7a32, cRape: 0xd8c02a, cWheat: 0xc8a860, cPlow: 0x6a4a32, cCorn: 0x3f6a2a, cForest: 0x2a4424, cRock: 0x7a7670, cSnow: 0xf0f0f0, cVerge: 0x6a8a44 };

function grad(steps) {
  const d = new Uint8Array(steps * 4); for (let i = 0; i < steps; i++) { const v = Math.round(255 * (0.55 + 0.45 * i / (steps - 1))); d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, steps, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

function makeKit(P, mk, flags) {
  const cache = new Map();
  return {
    ...flags, P, col: r => P[r] ?? 0xff00ff,
    mat(role, color, extra) { let c = color ?? P[role]; if (Array.isArray(c)) c = c[0]; if (c == null) c = 0xff00ff; if (extra) return mk(c, role, extra); const k = role + '|' + c; if (!cache.has(k)) cache.set(k, mk(c, role, {})); return cache.get(k); },
  };
}

// ---------- Nachbearbeitung: gemeinsame Bausteine ----------
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const HEAD = `
uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 res; uniform float time; uniform float near; uniform float far;
uniform float uExp; uniform float uSat; uniform float uCon; uniform vec3 uTint; uniform float uGrain; uniform float uVig; uniform float uBloom; uniform vec2 sunPos; uniform float uRays;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 sat(vec3 c, float s){ return mix(vec3(lum(c)), c, s); }
float rawD(vec2 uv){ return texture2D(tDepth, uv).x; }
float linD(vec2 uv){ float n = rawD(uv) * 2.0 - 1.0; return 2.0 * near * far / (far + near - n * (far - near)); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 tone(vec3 c){ c = aces(c * uExp); c = pow(c, vec3(1.0 / 2.2)); c = sat(c, uSat); c = clamp((c - 0.5) * uCon + 0.5, 0.0, 1.0); return c * uTint; }
vec3 src(vec2 uv){ return tone(texture2D(tDiffuse, uv).rgb); }
float dEdge(vec2 uv, vec2 px, float th){ float c = 1.0 / linD(uv), l = 1.0 / linD(uv - vec2(px.x, 0.0)), r = 1.0 / linD(uv + vec2(px.x, 0.0)), u = 1.0 / linD(uv + vec2(0.0, px.y)), d = 1.0 / linD(uv - vec2(0.0, px.y));
  return smoothstep(th, th * 2.5, (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / c); }
float cEdge(vec2 uv, vec2 px, float th){ vec3 l = src(uv - vec2(px.x, 0.0)), r = src(uv + vec2(px.x, 0.0)), u = src(uv + vec2(0.0, px.y)), d = src(uv - vec2(0.0, px.y)); return smoothstep(th, th * 2.0, length(r - l) + length(u - d)); }
vec3 bloomAdd(vec3 c){ if (uBloom < 0.001) return c; vec2 px = 1.0 / res; vec3 b = vec3(0.0);
  for (int i = 0; i < 20; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 20.0) * 14.0; vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; float l = lum(s); b += s * max(l - 1.0, 0.0) / max(l, 0.001); }
  return c + b / 20.0 * uBloom; }
vec3 rays(vec3 c){ if (uRays < 0.001) return c; vec2 dl = (vUv - sunPos) / 28.0; vec2 uv = vUv; float ill = 0.0, dec = 1.0;
  for (int i = 0; i < 28; i++){ uv -= dl; float sky = step(0.99999, rawD(clamp(uv, 0.001, 0.999))); ill += sky * min(lum(texture2D(tDiffuse, uv).rgb), 4.0) * dec; dec *= 0.95; }
  return c + ill / 28.0 * uRays * vec3(1.0, 0.86, 0.62); }
vec3 finish(vec3 c){ c += (hash(vUv * res + fract(time * 13.0) * 77.0) - 0.5) * uGrain; vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig; return c; }
`;
// Standard: Licht, Leuchten, Farbabstimmung, Korn, Vignette
export const GRADE = `void main(){ vec3 h = bloomAdd(texture2D(tDiffuse, vUv).rgb); h = rays(h); vec3 c = tone(h); gl_FragColor = vec4(finish(c), 1.0); }`;

function makePost(renderer, frag, uniforms, o = {}) {
  let rt = null;
  const u = { tDiffuse: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, near: { value: 0.3 }, far: { value: 5000 },
    uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uGrain: { value: 0.03 }, uVig: { value: 0.5 }, uBloom: { value: 0.8 }, sunPos: { value: new THREE.Vector2(0.5, 0.5) }, uRays: { value: 0 } };
  for (const [k, v] of Object.entries(uniforms || {})) u[k] = { value: v };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: HEAD + frag, depthTest: false, depthWrite: false });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; qs.add(q);
  return {
    u,
    render(scene, cam, t) {
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), sc = o.scale || 1, w = Math.max(2, Math.round(sz.x * sc)), h = Math.max(2, Math.round(sz.y * sc));
      if (!rt || rt.width !== w || rt.height !== h) {
        if (rt) rt.dispose();
        const f = o.scale ? THREE.NearestFilter : THREE.LinearFilter;
        rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: f, magFilter: f });
        rt.depthTexture = new THREE.DepthTexture(w, h); rt.depthTexture.type = THREE.UnsignedIntType;
      }
      renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
      u.tDiffuse.value = rt.texture; u.tDepth.value = rt.depthTexture; u.res.value.set(w, h); u.time.value = t; u.near.value = cam.near; u.far.value = cam.far;
      renderer.render(qs, qc);
    },
    dispose() { if (rt) rt.dispose(); mat.dispose(); },
  };
}

const NOISE = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n2(p); p *= 2.02; a *= 0.5; } return v; }`;
function skyDome(o) {
  const u = { sunDir: { value: o.sunDir }, zen: { value: lin(o.zen) }, hor: { value: lin(o.hor) }, sunCol: { value: lin(o.sunC).multiplyScalar(o.sunGlow ?? 1) }, cover: { value: o.cover ?? 0.3 }, time: { value: 0 }, cloudCol: { value: lin(o.cloudC ?? 0xf4f6fa) }, stars: { value: o.stars ?? 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform vec3 zen; uniform vec3 hor; uniform vec3 sunCol; uniform float cover; uniform float time; uniform vec3 cloudCol; uniform float stars; ${NOISE}
      void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.0);
        vec3 c = mix(hor, zen, pow(h, 0.45)); float sd = max(dot(d, sunDir), 0.0);
        c += sunCol * (pow(sd, 6.0) * 0.35 + pow(sd, 60.0) * 0.8) * (1.0 - cover * 0.7);
        c += sunCol * smoothstep(0.9994, 0.9997, sd) * 30.0 * (1.0 - cover * 0.9) * step(-0.02, sunDir.y);
        if (d.y > 0.0) { vec2 uv = d.xz / (d.y + 0.1) * 0.7 + vec2(time * 0.006, time * 0.002); float n = fb(uv * 1.3);
          float cl = smoothstep(1.0 - cover - 0.15, 1.0 - cover + 0.3, n) * smoothstep(0.0, 0.1, d.y); float sh = fb(uv * 1.3 + sunDir.xz * 0.08);
          vec3 cc = mix(cloudCol, cloudCol * 0.45, smoothstep(0.4, 0.95, sh) * (0.4 + cover * 0.6)); cc = mix(cc, sunCol * 0.9 + hor * 0.3, pow(sd, 3.0) * 0.5);
          c = mix(c, cc, cl);
          vec2 sp = floor(d.xz / (d.y + 0.3) * 220.0); c += vec3(step(0.9965, h1(sp)) * h1(sp + 3.0)) * stars * (1.0 - cl) * 2.0 * smoothstep(0.05, 0.3, d.y); }
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}

// Partikel um die Kamera: Schnee, Blüten, Laub, Pollen, Regen
function particles(scene, kind, color, count) {
  const n = count || 1500, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) seed.set([(Math.random() - 0.5) * 60, Math.random() * 25, (Math.random() - 0.5) * 60], i * 3);
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  if (kind === 'petal' || kind === 'leaf') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 7, 0.6, 0, 7); g.fill(); }
  else { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const size = kind === 'snow' ? 0.16 : kind === 'petal' ? 0.18 : kind === 'leaf' ? 0.24 : 0.08;
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: lin(color), map: new THREE.CanvasTexture(c), size, transparent: true, depthWrite: false, alphaTest: 0.02 })); p.frustumCulled = false; scene.add(p);
  const fall = kind === 'snow' ? 1.2 : kind === 'petal' ? 0.7 : kind === 'leaf' ? 1.4 : -0.05;
  p.userData.update = (t, cam) => {
    for (let i = 0; i < n; i++) {
      const k = i * 3; let y = seed[k + 1] - t * fall; y = ((y % 25) + 25) % 25;
      let x = seed[k] + Math.sin(t * 0.8 + i) * 1.2 + t * (kind === 'pollen' ? 0.3 : 0.6), z = seed[k + 2] + Math.cos(t * 0.6 + i * 1.3) * 1.2;
      x = cam.position.x + ((x % 60) + 60) % 60 - 30; z = cam.position.z + ((z % 60) + 60) % 60 - 30;
      pos.set([x, cam.position.y - 6 + y, z], k);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return p;
}

// ---------- Ein Entwurf aus seiner Beschreibung D ----------
export function buildLook(renderer, D, av, camMode) {
  const P = { ...BASE_P, ...(D.pal || {}) };
  const gm = D.toon ? grad(D.toon) : null;
  const mk = (c, role, x) => {
    const col = lin(c);
    const base = { color: col, ...x };
    let m;
    if (gm) m = new THREE.MeshToonMaterial({ ...base, gradientMap: gm });
    else m = new THREE.MeshStandardMaterial({ ...base, flatShading: !!D.flat && !RIDER_ROLES.has(role), roughness: role === 'car' ? 0.3 : role === 'glass' ? 0.08 : role === 'visor' ? 0.1 : role === 'bikeFrame' ? 0.3 : role === 'skin' ? 0.6 : role === 'shorts' ? 0.45 : role === 'jersey' || role === 'jersey2' ? 0.68 : role === 'helmet' ? 0.35 : role === 'shoe' ? 0.4 : (D.rough ?? 0.85), metalness: role === 'metal' || role === 'visor' ? 0.6 : 0 });
    if (x.map) x.map.encoding = THREE.sRGBEncoding;
    if (role === 'visor' && m.emissive) m.emissive = col.clone().multiplyScalar(0.25);
    return m;
  };
  const K = makeKit(P, mk, { shutters: D.clean ? false : true, flowers: D.clean ? false : D.flowers !== false, srgb: true, round: D.round !== false, grain: D.clean ? false : D.texGrain !== false, roofRows: D.clean ? false : undefined });
  if (D.treeGeo) K.treeGeo = D.treeGeo;
  K.lineMat = () => new THREE.LineBasicMaterial({ color: lin(0x3a3d42) });
  K.terrainBase = () => gm ? new THREE.MeshToonMaterial({ gradientMap: gm }) : new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: !!D.flat || !!D.terrace });
  const F = { ...BASE_F, ...(D.fields || {}) };
  K.fieldCols = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, lin(v)]));
  K.fieldDetail = D.detail ?? 1; K.hedges = D.hedges ?? 1;
  const rtex = roadTexture({ asphalt: D.asphalt || '#3e4045', line: D.line || '#f2f2ee' }); rtex.encoding = THREE.sRGBEncoding;
  K.roadMat = () => gm ? new THREE.MeshToonMaterial({ map: rtex, gradientMap: gm }) : new THREE.MeshStandardMaterial({ map: rtex, roughness: D.roadRough ?? 0.9 });
  if (D.fieldHook) K.fieldHook = D.fieldHook;
  const W = buildWorld(K, { speed: 9, treeShadows: !!D.treeShadows, terrainSeg: D.seg || 220, treeStep: D.treeStep || 14, maxTrees: 5000, rider: riderOpts(av), mateSlots: [21, 18, 15, 12], pro: true });
  const { scene } = W;
  if (D.terrace) { // Gelände in Stufen (Voxel-Anmutung), Straßennähe bleibt glatt
    const g = W.terrain.geometry, p = g.attributes.position, ar = g.attributes.aRoad;
    for (let i = 0; i < p.count; i++) if (ar.getX(i) > 16) p.setY(i, Math.round(p.getY(i) / D.terrace) * D.terrace);
    p.needsUpdate = true; g.computeVertexNormals();
  }
  // Licht
  const el = (D.sun?.elev ?? 30) * Math.PI / 180, az = (D.sun?.az ?? -40) * Math.PI / 180;
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
  const sun = new THREE.DirectionalLight(lin(D.sun?.c ?? 0xfff2e0), D.sun?.i ?? 2.6);
  const hemi = new THREE.HemisphereLight(lin(D.hemiSky ?? D.sky.zen), lin(D.hemiGround ?? 0x5a5a40), D.hemi ?? 0.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -50; c.right = 50; c.top = 50; c.bottom = -50; c.near = 1; c.far = 400; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target, hemi);
  // Himmel und Nebel
  const sky = skyDome({ sunDir, ...D.sky }); scene.add(sky);
  scene.fog = new THREE.FogExp2(lin(D.fogC ?? D.sky.hor), D.fog ?? 0.0012);
  const parts = D.particles ? particles(scene, D.particles.kind, D.particles.color, D.particles.count) : null;
  if (D.setup) D.setup(W, { scene, sun, hemi, sky, K });
  const cam = new THREE.PerspectiveCamera(D.fov ?? 38, 1, 0.3, 5000);
  const post = makePost(renderer, D.post || GRADE, D.uniforms, { scale: D.pixelScale });
  const g = D.grade || {};
  post.u.uExp.value = g.exp ?? 1; post.u.uSat.value = g.sat ?? 1.05; post.u.uCon.value = g.con ?? 1.03; post.u.uTint.value.set(...(g.tint || [1, 1, 1]));
  post.u.uGrain.value = g.grain ?? 0.025; post.u.uVig.value = g.vig ?? 0.55; post.u.uBloom.value = g.bloom ?? 0.6; post.u.uRays.value = g.rays ?? 0;
  const sp = new THREE.Vector3();

  // ---- Wetterlagen: weicher Übergang zwischen Nebel, Klar, Bewölkt, Regen, Gewitter, Schnee ----
  const baseSun = sun.intensity, baseHemi = hemi.intensity, baseExp = post.u.uExp.value, baseRays = post.u.uRays.value;
  const WXS = {
    nebel: { fog: D.fog ?? 0.0012, cover: D.sky.cover ?? 0.3, sunK: 1, rays: baseRays, exp: 1, zen: D.sky.zen, hor: D.fogC ?? D.sky.hor, rain: 0, snow: 0, wet: 0, flash: 0 },
    klar: { fog: 0.0011, cover: 0.12, sunK: 1.35, rays: 0.5, exp: 1, zen: 0x4a82c8, hor: 0xd6e4ee, rain: 0, snow: 0, wet: 0, flash: 0 },
    bewoelkt: { fog: 0.003, cover: 0.88, sunK: 0.45, rays: 0, exp: 1.08, zen: 0x7a858f, hor: 0xc4c8cc, rain: 0, snow: 0, wet: 0, flash: 0 },
    regen: { fog: 0.008, cover: 1, sunK: 0.25, rays: 0, exp: 1.18, zen: 0x4a525c, hor: 0x8a9298, rain: 1, snow: 0, wet: 1, flash: 0 },
    gewitter: { fog: 0.006, cover: 1, sunK: 0.2, rays: 0, exp: 1.22, zen: 0x2e343c, hor: 0x5e666e, rain: 1, snow: 0, wet: 1, flash: 1 },
    schnee: { fog: 0.009, cover: 0.9, sunK: 0.5, rays: 0, exp: 1.02, zen: 0x9aa6b2, hor: 0xe6eaee, rain: 0, snow: 1, wet: 0.3, flash: 0 },
  };
  const wcur = { ...WXS.nebel, zenC: lin(WXS.nebel.zen), horC: lin(WXS.nebel.hor) }; let wtgt = WXS.nebel;
  const RN = 2600, rp = new Float32Array(RN * 6), rs = new Float32Array(RN * 3);
  for (let i = 0; i < RN; i++) rs.set([(Math.random() - 0.5) * 60, Math.random() * 26, (Math.random() - 0.5) * 60], i * 3);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainM = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: lin(0xb8c4d0), transparent: true, opacity: 0, depthWrite: false })); rainM.frustumCulled = false; scene.add(rainM);
  let snowP = null, flashT = -1, nextFlash = 0;
  const fu = W.terrain.material.userData.fieldUniforms, fBase = fu ? Object.fromEntries(Object.entries(fu).filter(([, v]) => v.value && v.value.isColor).map(([k, v]) => [k, v.value.clone()])) : {};
  const snowC = lin(0xf2f4f6), foliage = W.K.mat('foliageI', 0xffffff), roadM = W.road.material, roadBase = roadM.color.clone(), roadRough = roadM.roughness;
  const tmpC = new THREE.Color();
  function weatherStep(t, dt) {
    const k = Math.min(1, dt * 1.2);
    for (const key of ['fog', 'cover', 'sunK', 'rays', 'exp', 'rain', 'snow', 'wet', 'flash']) wcur[key] += (wtgt[key] - wcur[key]) * k;
    wcur.zenC.lerp(tmpC.copy(lin(wtgt.zen)), k); wcur.horC.lerp(tmpC.copy(lin(wtgt.hor)), k);
    scene.fog.density = wcur.fog; scene.fog.color.copy(wcur.horC);
    const su = sky.material.uniforms; su.zen.value.copy(wcur.zenC); su.hor.value.copy(wcur.horC); su.cover.value = wcur.cover;
    if (wcur.flash > 0.5 && t > nextFlash) { flashT = t; nextFlash = t + 3 + Math.random() * 6; }
    const fl = flashT > 0 ? Math.max(0, 1 - (t - flashT) * 5) * (0.6 + 0.4 * Math.sin((t - flashT) * 55)) : 0;
    sun.intensity = baseSun * wcur.sunK; hemi.intensity = baseHemi * (1 + fl * 3);
    post.u.uRays.value = wcur.rays; post.u.uExp.value = baseExp * wcur.exp * (1 + fl * 0.8);
    // Regen
    rainM.material.opacity = wcur.rain * 0.5; rainM.visible = wcur.rain > 0.02;
    if (rainM.visible) { for (let i = 0; i < RN; i++) { rs[i * 3 + 1] -= 24 * dt; if (rs[i * 3 + 1] < 0) rs[i * 3 + 1] += 26; const x = rs[i * 3] + cam.position.x, y = rs[i * 3 + 1] + cam.position.y - 10, z = rs[i * 3 + 2] + cam.position.z; rp.set([x, y, z, x + 0.12, y + 0.9, z + 0.08], i * 6); } rg.attributes.position.needsUpdate = true; }
    // Schnee: Flocken, weiße Felder, bepuderte Bäume
    if (wcur.snow > 0.02 && !snowP) snowP = particles(scene, 'snow', 0xffffff, 2200);
    if (snowP) { snowP.visible = wcur.snow > 0.02; snowP.material.opacity = wcur.snow; if (snowP.visible) snowP.userData.update(t, cam); }
    if (fu) for (const [key, c0] of Object.entries(fBase)) fu[key].value.copy(c0).lerp(snowC, wcur.snow * 0.97);
    if (foliage.emissive) foliage.emissive.setScalar(wcur.snow * 0.75);
    // nasse Straße
    roadM.color.copy(roadBase).multiplyScalar(1 - wcur.wet * 0.4); roadM.roughness = roadRough - (roadRough - 0.3) * wcur.wet;
  }
  const look = {
    W, scene, camera: cam, camMode: camMode || 'stil', camCut: false,
    setWeather(name, instant) { wtgt = WXS[name] || WXS.nebel; look.weather = name; if (instant) { for (const key of ['fog', 'cover', 'sunK', 'rays', 'exp', 'rain', 'snow', 'wet', 'flash']) wcur[key] = wtgt[key]; wcur.zenC.copy(lin(wtgt.zen)); wcur.horC.copy(lin(wtgt.hor)); } },
    gradient() { const r = W.route; return (r.at(W.s + 8).p.y - r.at(W.s - 8).p.y) / 16 * 100; },
    setCam(m) { look.camMode = m; look.camCut = true; cam.userData.init = false; },
    setRider(a) { const r = makeRider(W.K, riderOpts(a)); r.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.remove(W.rider); W.rider = r; scene.add(r); },
    update(t, dt) {
      W.update(t, dt);
      sun.target.position.copy(W.riderPos); sun.position.copy(W.riderPos).addScaledVector(sunDir, 200);
      followCam(cam, W, (look.camMode && look.camMode !== 'stil' && CAMS[look.camMode]) || D.cam || CAMS.folgen, look.camCut ? 0 : dt); look.camCut = false;
      sky.position.copy(cam.position); sky.material.uniforms.time.value = t;
      if (parts) parts.userData.update(t, cam);
      sp.copy(sunDir).multiplyScalar(1000).add(cam.position).project(cam); post.u.sunPos.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
      weatherStep(t, dt);
      if (D.update) D.update(t, dt, W, post.u);
    },
    render(t) { post.render(scene, cam, t); },
    dispose() {
      post.dispose();
      look.disposed = true;
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => { for (const k of ['map', 'emissiveMap', 'gradientMap']) if (m[k] && m[k].dispose) m[k].dispose(); m.dispose(); }); });
    },
  };
  return look;
}
