// Kino-Atmosphäre für Weltreise und Deutschlandreise (Wunsch Kevin, 07.12.2026):
// Tageszeit und Wetter als Hauptdarsteller (Morgennebel, Vormittag, Gewitter mit Regen und Blitzen,
// Abendsonne mit Regenbogen, blaue Stunde, Sternennacht mit erleuchteten Fenstern und Laternen),
// Filmlook, Kamerafahrten mit Einblendungen und die neue Fahrerin aus den Stil-Entwürfen.
// Die Engine der Weltreise bleibt unverändert; main.js ruft nur setup, update und camera auf.
import { makeRiderHuman as makeRider } from '../stil-mockups/v2/rider3.js';
import { riderOpts } from '../stil-mockups/v3/kit.js';

const T = window.THREE;
const lin = c => new T.Color(c).convertSRGBToLinear();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;

// Nebelwald (Stil-Entwurf v4 Nr. 01, Wunsch Kevin 07.12.2026: „mach bitte wie 01“): gedämpfte Grüntöne, Dunst in der Tiefe, tiefe, milde Sonne
export const NEBEL = { at: 0, name: 'Nebelwald', clock: '', elev: 14, az: 5, fogN: 4, fogF: 290, cover: 0.4, rain: 0, wet: 0, night: 0, exp: 1.08, sunI: 0.62, sunC: 0xfff0d0, zen: 0x9aa8a8, hor: 0xd8dcd0, hemi: 0.95, bow: 0, wind: 0.2 };
// Tageslauf (nur noch bei echtem Wetter für die Tageszeit). fogN/fogF in Metern (die Weltreise hat Sichtweiten bis 40 km).
export const KEYS = [
  { at: 0.00, name: 'Morgennebel', clock: '06:40', elev: 3, az: -70, fogN: 15, fogF: 1300, cover: 0.25, rain: 0, wet: 0.3, night: 0, exp: 1.2, sunI: 0.75, sunC: 0xffb070, zen: 0x6a8ab8, hor: 0xf0c8a0, hemi: 0.9, bow: 0, wind: 0.15 },
  { at: 0.15, name: 'Klarer Vormittag', clock: '10:15', elev: 38, az: -30, fogN: 900, fogF: 42000, cover: 0.3, rain: 0, wet: 0, night: 0, exp: 1.0, sunI: 1.0, sunC: 0xfff2e0, zen: 0x3f74c0, hor: 0xbcd6ee, hemi: 1.0, bow: 0, wind: 0.35 },
  { at: 0.32, name: 'Gewitter zieht auf', clock: '15:30', elev: 30, az: 10, fogN: 400, fogF: 14000, cover: 0.85, rain: 0, wet: 0, night: 0, exp: 1.1, sunI: 0.55, sunC: 0xffe6c0, zen: 0x4a5a70, hor: 0x9aa4b0, hemi: 0.8, bow: 0, wind: 0.9 },
  { at: 0.42, name: 'Starkregen', clock: '16:05', elev: 26, az: 20, fogN: 60, fogF: 2600, cover: 1.0, rain: 1, wet: 1, night: 0, exp: 1.3, sunI: 0.2, sunC: 0xd0d8e0, zen: 0x2e3640, hor: 0x5e6670, hemi: 0.7, bow: 0, wind: 1.3 },
  { at: 0.55, name: 'Abendsonne nach dem Regen', clock: '19:20', elev: 8, az: 60, fogN: 500, fogF: 20000, cover: 0.45, rain: 0, wet: 0.8, night: 0, exp: 1.05, sunI: 0.9, sunC: 0xffa050, zen: 0x4a6aa0, hor: 0xffb880, hemi: 0.7, bow: 1, wind: 0.3 },
  { at: 0.70, name: 'Blaue Stunde', clock: '21:10', elev: -4, az: 80, fogN: 300, fogF: 12000, cover: 0.3, rain: 0, wet: 0.4, night: 0.6, exp: 1.6, sunI: 0.12, sunC: 0x8090ff, zen: 0x101a3a, hor: 0x4a4a78, hemi: 0.45, bow: 0, wind: 0.15 },
  { at: 0.84, name: 'Sternennacht', clock: '23:30', elev: -18, az: 100, fogN: 200, fogF: 8000, cover: 0.15, rain: 0, wet: 0.2, night: 1, exp: 1.25, sunI: 0.06, sunC: 0x6a80c0, zen: 0x03060f, hor: 0x141c30, hemi: 0.3, bow: 0, wind: 0.1 },
  { at: 1.00, name: 'Morgennebel', clock: '06:40', elev: 3, az: -70, fogN: 15, fogF: 1300, cover: 0.25, rain: 0, wet: 0.3, night: 0, exp: 1.2, sunI: 0.75, sunC: 0xffb070, zen: 0x6a8ab8, hor: 0xf0c8a0, hemi: 0.9, bow: 0, wind: 0.15 },
];

const NOISE = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n2(p); p *= 2.02; a *= 0.5; } return v; }`;

// Kit für die Fahrerin (Materialien und Farben wie im Kino-Entwurf)
function riderKit(jersey) {
  const P = {
    bikeFrame: 0x18191d, bikeAccent: 0xff6a2a, bikeDark: 0x2a2d33, metal: 0xb8bec6, tire: 0x22252a, rim: 0x1c1e22, blur: 0x202226,
    jersey: jersey ?? 0x1a8fa6, jersey2: 0xff6a2a, shorts: 0x111216, skin: 0xc48a66, helmet: 0xf4f4f2, visor: 0xff8a3a, shoe: 0xf4f4f2,
    glove: 0x1a1a1a, sock: 0xffffff, hair: 0x5a3e2e, sign: 0xffffff,
  };
  const cache = new Map();
  const mk = (c, role, x) => {
    const m = new T.MeshStandardMaterial({ color: lin(c), roughness: role === 'skin' ? 0.6 : role === 'shorts' ? 0.45 : role === 'visor' ? 0.12 : role === 'bikeFrame' ? 0.35 : role === 'helmet' ? 0.4 : role === 'metal' ? 0.4 : 0.8, metalness: role === 'metal' || role === 'visor' ? 0.6 : 0, ...x });
    if (x.map) x.map.encoding = T.sRGBEncoding;
    if (role === 'visor') m.emissive = lin(c).multiplyScalar(0.25);
    return m;
  };
  return {
    srgb: true, col: r => P[r] ?? 0xff00ff,
    mat(role, color, extra) { let c = color ?? P[role] ?? 0xff00ff; if (extra) return mk(c, role, extra); const k = role + '|' + c; if (!cache.has(k)) cache.set(k, mk(c, role, {})); return cache.get(k); },
    lineMat: () => new T.LineBasicMaterial({ color: lin(0x3a3d42) }),
  };
}

// Fenstermaske passend zu facadeTex(rows, shutters) in main.js
function windowMask(rows) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  let q = rows * 7 + 1; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };
  for (let y = 0; y < rows; y++) for (let k = 0; k < 3; k++) if (r() < 0.7) { g.fillStyle = r() < 0.5 ? '#ffd89a' : '#ffc070'; g.fillRect(14 + k * 38, 12 + y * (110 / rows), 22, 110 / rows * 0.55); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}

export function setupKino(ctx) {
  const { scene, camera, sun, hemi, sky, cloudG, HIGH, MAT, MAT_HOUSE, MAT_CITY, rainM, settings, traffic, save, onSave } = ctx;
  const QS = new URLSearchParams(location.search);
  const K = { on: true, period: Number(QS.get('kinozeit')) || 2400, phase0: Number(QS.get('tageszeit') || 0.02), camOn: true, st: {}, t: 0 };

  // ---- Himmel ----
  const skyU = { sunDir: { value: new T.Vector3(0, 1, 0) }, zen: { value: new T.Color() }, hor: { value: new T.Color() }, sunCol: { value: new T.Color() }, cover: { value: 0 }, night: { value: 0 }, time: { value: 0 }, flash: { value: 0 }, bow: { value: 0 } };
  sky.material = new T.ShaderMaterial({
    uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false, defines: HIGH ? {} : { TONEMAP: 1 },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform vec3 zen; uniform vec3 hor; uniform vec3 sunCol; uniform float cover; uniform float night; uniform float time; uniform float flash; uniform float bow; ${NOISE}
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
          vec2 sp = floor(d.xz / (d.y + 0.3) * 220.0); float st = step(0.9965, h1(sp)) * h1(sp + 3.0);
          c += vec3(st) * night * (1.0 - cl) * 2.0 * smoothstep(0.05, 0.3, d.y);
        }
        c += flash * vec3(0.7, 0.75, 0.9) * 2.5;
        #ifdef TONEMAP
          c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); c = pow(c, vec3(1.0 / 2.2));
        #endif
        gl_FragColor = vec4(c, 1.0); }`,
  });
  cloudG.visible = false; scene.background = null;
  const envDay = scene.environment;

  // ---- Regenbogen, Blitz, Glühwürmchen ----
  const bowG = (() => {
    const D = 1500, mk = (a1, a2, k, flip) => new T.Mesh(new T.RingGeometry(Math.tan(a1 * Math.PI / 180) * D, Math.tan(a2 * Math.PI / 180) * D, 128, 1), new T.ShaderMaterial({
      uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float a; varying vec2 vP; vec3 hue(float h){ return clamp(abs(fract(vec3(h) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
        void main(){ float r1 = ${(Math.tan(a1 * Math.PI / 180) * D).toFixed(1)}, r2 = ${(Math.tan(a2 * Math.PI / 180) * D).toFixed(1)}; float t = (length(vP) - r1) / (r2 - r1);
          gl_FragColor = vec4(hue(${flip ? 't' : '1.0 - t'} * 0.78) * sin(t * 3.14159) * a * ${k.toFixed(2)}, 1.0); }`,
    }));
    const g = new T.Group(); g.add(mk(19.5, 21.5, 0.55, false), mk(25, 27.5, 0.18, true)); g.visible = false; g.renderOrder = 2; scene.add(g); g.userData.D = D; return g;
  })();
  const bolt = (() => {
    const n = 18, pos = new Float32Array(n * 2 * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: new T.Color(8, 8, 10), fog: false })); m.frustumCulled = false; m.visible = false; scene.add(m);
    m.userData.strike = () => {
      const dir = new T.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); const side = new T.Vector3(dir.z, 0, -dir.x);
      const base = camera.position.clone().addScaledVector(dir, 2500 + Math.random() * 2000).addScaledVector(side, (Math.random() - 0.5) * 3000);
      let p = base.clone().setY(camera.position.y + 1200); let k = 0; const seg = (a, b) => { pos.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 6); k++; };
      for (let i = 0; i < n && k < n * 2; i++) { const q = p.clone().add(new T.Vector3((Math.random() - 0.5) * 180, -1250 / n, (Math.random() - 0.5) * 180)); seg(p, q); if (Math.random() < 0.3 && k < n * 2) seg(q, q.clone().add(new T.Vector3((Math.random() - 0.5) * 240, -120, (Math.random() - 0.5) * 240))); p = q; }
      for (; k < n * 2; k++) pos.fill(0, k * 6, k * 6 + 6); g.attributes.position.needsUpdate = true;
    };
    return m;
  })();
  const flies = (() => {
    const N = 160, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [(Math.random() - 0.5) * 70, Math.random(), (Math.random() - 0.5) * 70, Math.random() * 9]);
    const c = document.createElement('canvas'); c.width = c.height = 32; const gg = c.getContext('2d'), gr = gg.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 32, 32);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.Points(g, new T.PointsMaterial({ color: new T.Color(4, 3.4, 1.0), map: new T.CanvasTexture(c), size: 0.1, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: T.AdditiveBlending })); m.frustumCulled = false; scene.add(m);
    m.userData.update = (t, k, ctr, ground) => {
      m.material.opacity = k; m.visible = k > 0.01; if (!m.visible) return;
      for (let i = 0; i < N; i++) { const s = seed[i]; let x = s[0] + Math.sin(t * 0.4 + s[3]) * 1.5, z = s[2] + Math.cos(t * 0.3 + s[3]) * 1.5; x = ctr.x + ((x % 70) + 70) % 70 - 35; z = ctr.z + ((z % 70) + 70) % 70 - 35;
        const near = Math.hypot(x - ctr.x, z - ctr.z) < 6; pos.set([x, near ? -1e4 : ground(x, z) + 0.4 + s[1] * 1.6 + Math.sin(t * 1.3 + s[3]) * 0.3, z], i * 3); }
      g.attributes.position.needsUpdate = true;
    };
    return m;
  })();

  // ---- Leuchtende Fenster, Laternen in Orten, Scheinwerfer ----
  const glowMats = [];
  [[MAT_HOUSE, 2], [MAT_CITY, 4]].forEach(([m, rows]) => { if (!m) return; m.emissiveMap = windowMask(rows); m.emissive = new T.Color(0, 0, 0); m.needsUpdate = true; glowMats.push(m); });
  const LAMPS = 18, lampG = new T.Group(); scene.add(lampG);
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,160,1)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const poolMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, fog: false });
  const bulbMat = new T.MeshBasicMaterial({ color: new T.Color(0, 0, 0), fog: false }), poleMat = new T.MeshStandardMaterial({ color: lin(0x3a3e44), roughness: 0.6, metalness: 0.5 });
  const lamps = Array.from({ length: LAMPS }, () => {
    const g = new T.Group();
    const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 6, 8), poleMat); pole.position.y = 3; g.add(pole);
    const arm = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 1.2), poleMat); arm.position.set(0, 6, -0.5); g.add(arm);
    const bulb = new T.Mesh(new T.SphereGeometry(0.25, 10, 8), bulbMat); bulb.position.set(0, 5.9, -1.05); g.add(bulb);
    const pool = new T.Mesh(new T.PlaneGeometry(9, 9), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.12, -2.2); g.add(pool);
    g.visible = false; lampG.add(g); return g;
  });

  // ---- Nasse Straße: Pfützen spiegeln den Himmel, Regentropfen kräuseln sie ----
  const roadU = { uWet: { value: 0 }, uRefl: { value: new T.Color() }, uRain: { value: 0 }, uTime: { value: 0 } };
  if (MAT && MAT.road) {
    MAT.road.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, roadU);
      sh.vertexShader = 'varying vec3 vRw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRw = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = `uniform float uWet; uniform vec3 uRefl; uniform float uRain; uniform float uTime; varying vec3 vRw;
        float rh(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
        float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
        ` + sh.fragmentShader
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float pn = rn(vRw.xz * 0.22) * 0.65 + rn(vRw.xz * 0.9) * 0.35;
          float puddle = smoothstep(0.62, 0.67, pn) * smoothstep(0.4, 0.85, uWet);
          float ripple = uRain * step(0.985, rh(floor(vRw.xz * 6.0) + floor(uTime * 8.0)));
          roughnessFactor = mix(roughnessFactor, 0.16 + ripple * 0.25, puddle);
          diffuseColor.rgb *= mix(1.0, 0.25, puddle);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
          totalEmissiveRadiance += uRefl * (puddle * 0.22 + uWet * 0.03) * (0.05 + fres * 0.8);`);
    };
    MAT.road.needsUpdate = true;
  }
  // ---- Wind: Laub, Nadeln und Grasbüschel wiegen sich, im Gewitter kräftig ----
  const windU = { uT: { value: 0 }, uW: { value: 0.3 } };
  [MAT && MAT.leaves, MAT && MAT.needles, MAT && MAT.tuft].forEach((m, idx) => {
    if (!m) return;
    const amp = idx === 2 ? 0.25 : 0.035;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, windU);
      sh.vertexShader = 'uniform float uT; uniform float uW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.04;
          float k = max(position.y, 0.0) * ${amp.toFixed(3)} * (0.3 + uW) * (0.7 + 0.3 * sin(uT * 0.6 + ph * 3.0));
          transformed.x += sin(uT * (1.2 + uW) + ph) * k; transformed.z += cos(uT * 0.9 + ph * 1.3) * k * 0.6;
        #endif`);
    };
    m.needsUpdate = true;
  });
  // ---- Gegenverkehr: Scheinwerfer, Rücklichter und Lichtkegel bei Nacht und Regen ----
  const headMat = new T.MeshBasicMaterial({ color: new T.Color(0, 0, 0), fog: false }), tailMat = new T.MeshBasicMaterial({ color: new T.Color(0, 0, 0), fog: false });
  const beamMat = new T.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,240,210,0.9)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(20, 128); g.lineTo(44, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.fill(); return new T.CanvasTexture(c); })(), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  (traffic || []).forEach(tr => {
    const lg = new T.Group(), sg = new T.SphereGeometry(0.13, 8, 6);
    for (const x of [-0.62, 0.62]) { const h = new T.Mesh(sg, headMat); h.position.set(x, 0.65, 2.25); lg.add(h); const r = new T.Mesh(sg, tailMat); r.position.set(x, 0.75, -2.25); r.scale.setScalar(0.8); lg.add(r); }
    const beam = new T.Mesh(new T.PlaneGeometry(5, 16), beamMat); beam.rotation.x = -Math.PI / 2; beam.position.set(0, -0.25, 10.5); lg.add(beam);
    tr.g.add(lg);
  });

  // ---- Fahrerin ----
  // Eigene Figur aus dem Editor der Stil-Entwürfe (wf_figur_v1), sonst Trikotfarbe aus den Einstellungen
  const av = (() => { try { return JSON.parse(localStorage.getItem('wf_figur_v1') || 'null'); } catch (e) { return null; } })();
  const rider = makeRider(riderKit(settings && settings.color ? new T.Color(settings.color).getHex() : undefined), av ? riderOpts(av) : { number: 1 });
  rider.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const spot = new T.SpotLight(0xfff0d8, 0, 70, 0.42, 0.55, 1.2); spot.position.set(0, 1.0, -0.6); spot.target.position.set(0, -1, -14); rider.add(spot, spot.target);

  // ---- Einblendung und Kinobalken ----
  const css = document.createElement('style');
  css.textContent = `.ki-bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:1;pointer-events:none;transition:height .8s}.ki-bar.t{top:0}.ki-bar.b{bottom:0}
    .ki-cap{position:fixed;left:50%;bottom:calc(var(--kib,0px) + 96px);transform:translateX(-50%);text-align:center;color:#f2efe8;text-shadow:0 1px 8px rgba(0,0,0,.85);z-index:2;pointer-events:none;transition:opacity 1s}
    .ki-cap span{display:block;font:600 12px system-ui,sans-serif;letter-spacing:.3em;opacity:.85}.ki-cap b{display:block;font:400 28px/1.2 Georgia,serif}.ki-cap em{font:italic 14px Georgia,serif;opacity:.85}`;
  document.head.appendChild(css);
  const barT = document.createElement('div'), barB = document.createElement('div'), cap = document.createElement('div');
  barT.className = 'ki-bar t'; barB.className = 'ki-bar b'; cap.className = 'ki-cap'; cap.innerHTML = '<span></span><b></b><em></em><i class="ki-next"></i><i class="ki-streak"></i>';
  const capNext = cap.children[3], capStreak = cap.children[4];
  document.body.append(barT, barB, cap);

  // ---- Nachbearbeitung (ersetzt die Farbabstimmung der Stufe Hoch) ----
  const grade = {
    uniforms: { tDiffuse: { value: null }, exposure: { value: 0.5 }, vig: { value: 0.55 }, sat: { value: 0.78 }, tint: { value: new T.Vector3(0.98, 1.02, 0.98) }, flash: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, vig, sat, flash, time; uniform vec3 tint; varying vec2 vUv;
      float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec2 ca = (vUv - 0.5) * 0.0012;
        vec3 c = vec3(texture2D(tDiffuse, vUv + ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - ca).b);
        c = aces(c * exposure * (1.0 + flash * 1.5)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat);
        c = pow(c, vec3(1.0 / 2.2)); c *= tint;
        c += (hh(vUv * 1000.0 + fract(time * 13.0) * 77.0) - 0.5) * 0.035;
        float d = distance(vUv, vec2(0.5)); c *= 1.0 - vig * smoothstep(0.35, 0.9, d);
        gl_FragColor = vec4(c, 1.0); }`,
  };
  K.grade = grade;

  // ---- Dranbleiben: Momente fürs Reisealbum, Zone-2-Serie mit Meilensteinen, Wettervorschau ----
  const MOMENTS = { morgen: '🌅 Morgennebel', gewitter: '⚡ Gewitter', regenbogen: '🌈 Regenbogen', abendrot: '🌇 Abendsonne', sterne: '✨ Sternennacht', gluehwurm: '🪲 Glühwürmchen' };
  const album = (save && save.kinoAlbum) || []; if (save) save.kinoAlbum = album;
  const toastEl = document.createElement('div'); toastEl.className = 'ki-toast'; document.body.appendChild(toastEl);
  const css2 = document.createElement('style');
  css2.textContent = `.ki-toast{position:fixed;left:50%;top:138px;transform:translate(-50%,-10px);z-index:3;pointer-events:none;opacity:0;transition:opacity .6s,transform .6s;background:rgba(14,16,22,.78);backdrop-filter:blur(6px);color:#fff;border:1px solid rgba(255,210,120,.55);border-radius:14px;padding:10px 18px;text-align:center;font:600 15px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}
    .ki-toast.on{opacity:1;transform:translate(-50%,0)} .ki-toast small{display:block;font:500 12px system-ui;opacity:.75;margin-top:2px}
    .ki-cap .ki-next{display:block;font:500 12px system-ui,sans-serif;font-style:normal;opacity:.8;margin-top:4px;letter-spacing:.02em} .ki-cap .ki-streak{display:inline-block;font-style:normal;margin-top:4px;font:700 12px system-ui;background:rgba(70,211,107,.22);border:1px solid rgba(70,211,107,.6);border-radius:99px;padding:2px 9px}`;
  document.head.appendChild(css2);
  let toastT = 0, rewardT = 0, rideT = 0; const hold = {};
  const toast = (big, small) => { toastEl.innerHTML = `${big}<small>${small || ''}</small>`; toastEl.classList.add('on'); toastT = 6; };
  const collect = (key, place) => {
    if (album.some(a => a.k === key)) return;
    album.push({ k: key, ort: place || '', tag: new Date().toLocaleDateString('de-DE') });
    toast(`📸 Moment gesammelt: ${MOMENTS[key]}`, `${place ? place + ' · ' : ''}${album.length} von ${Object.keys(MOMENTS).length} im Reisealbum`);
    rewardT = 9; K.rewardKind = 'sky'; if (onSave) onSave();
  };
  const seen = (key, cond, dt, place) => { hold[key] = cond ? (hold[key] || 0) + dt : 0; if (hold[key] > 8 && rideT > 60) collect(key, place); };
  let streak = 0, outT = 0, nextMs = 0;
  const MS = [5, 10, 20, 30, 45, 60, 90, 120];
  K.engage = (dt, f, s, ph, A, B) => {
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on'); }
    if (rewardT > 0) rewardT -= dt;
    const place = f.townName || f.nextTown || '';
    if (!f.paused) {
      rideT += dt;
      seen('morgen', s.name === 'Morgennebel' && s.fogF < 3000, dt, place);
      seen('gewitter', s.rain > 0.5 && K.lastFlash > 0 && K.t - K.lastFlash < 10, dt, place);
      seen('regenbogen', s.bow > 0.6, dt, place);
      seen('abendrot', s.name.startsWith('Abendsonne') && s.bow < 0.3, dt, place);
      seen('sterne', s.night > 0.9, dt, place);
      seen('gluehwurm', s.night > 0.7 && s.rain < 0.1, dt, place);
    }
    const r = f.watts && f.ftp ? f.watts / f.ftp : 0, z2 = r >= 0.55 && r < 0.76 && !f.paused;
    if (z2) { streak += dt; outT = 0; } else if (!f.paused) { outT += dt; if (outT > 15) { streak = 0; nextMs = 0; } }
    if (nextMs < MS.length && streak >= MS[nextMs] * 60) { toast(`🔥 ${MS[nextMs]} Minuten Zone 2 am Stück`, 'Genau richtig für die Grundlage. Weiter so!'); rewardT = 9; K.rewardKind = 'front'; nextMs++; }
    let next = '';
    // (Nebelwald bleibt gleich: keine Vorschau auf die nächste Stimmung)
    K.capExtra = { next, streak: streak >= 60 ? `🔥 Zone-2-Serie ${Math.floor(streak / 60)}:${String(Math.floor(streak % 60)).padStart(2, '0')}` : '' };
    K.reward = rewardT > 0;
  };

  // ---- Verhalten der Fahrerin (ohne Sprint): Wiegetritt am Berg und bei viel Leistung, Hocke bergab, Trinken, Umschauen, Winken ----
  const env = (x, a, b, e = 0.6) => sm(a, a + e, x) * (1 - sm(b - e, b, x));
  const ease = (st, key, target, rate, dt) => { st[key] = (st[key] ?? 0) + (target - (st[key] ?? 0)) * Math.min(1, dt * rate); return st[key]; };
  let dist = 0;
  K.updateRider = (dt, o) => { // o: { grade, vis (m/s Darstellung), cad (echte Trittfrequenz oder null), watts, ftp, inTown, lean }
    const st = K.st, t = K.t;
    dist += o.vis * dt;
    ease(st, 'tuck', o.grade < -0.035 && o.vis > 8 ? 1 : 0, 2, dt);
    const hard = o.watts && o.ftp ? o.watts > o.ftp * 1.05 : false;
    ease(st, 'stand', Math.max(o.grade > 0.05 ? 1 : 0, hard ? 1 : 0, o.cad == null ? env(t % 61, 40, 47) : 0) * (1 - st.tuck) * (o.vis > 0.5 ? 1 : 0), 3, dt);
    const cad = o.vis < 0.3 ? 0 : (o.cad != null ? o.cad : (88 - st.stand * 14)) * (1 - st.tuck);
    st.crank = (st.crank ?? 0) + dt * cad / 60 * Math.PI * 2;
    const dp = (t + 10) % 73; st.drink = dp < 4.5 && st.stand < 0.3 && st.tuck < 0.2 ? dp / 4.5 : 0;
    st.look = env(t % 37, 20, 22.5) * 0.9;
    st.wave = o.inTown ? env(t % 11, 1, 3.5) : 0;
    rider.rotation.z = o.lean || 0;
    rider.userData.update(dist, t, st);
  };

  // ---- Kamerafahrten (die normale Verfolgerkamera bleibt die häufigste Einstellung) ----
  const SHOTS = [{ d: 40, kind: 'follow' }, { d: 10, kind: 'side' }, { d: 12, kind: 'front' }, { d: 25, kind: 'follow' }, { d: 12, kind: 'drone' }, { d: 10, kind: 'static' }];
  let shotI = -1, fixed = null;
  K.camera = (dt, f) => { // f: { s, pos(s, lateral) -> Vector3 in Szenenkoordinaten, yawActive }
    if (!K.camOn || f.yawActive) return null;
    const cyc = SHOTS.reduce((a, s) => a + s.d, 0); let tt = K.t % cyc, i = 0; while (tt > SHOTS[i].d) { tt -= SHOTS[i].d; i++; }
    let S = SHOTS[i]; if (K.reward) { S = { kind: K.rewardKind || 'front' }; i = 99; }
    const cut = i !== shotI; shotI = i;
    const R = f.pos(f.s, -1.7), up = new T.Vector3(0, 1, 0);
    let p, l;
    if (S.kind === 'follow') return { kind: 'follow', cut };
    if (S.kind === 'side') { p = f.pos(f.s + 1, -7.5).add(up.clone().multiplyScalar(1.1)); l = R.clone().add(new T.Vector3(0, 1.0, 0)); }
    else if (S.kind === 'front') { p = f.pos(f.s + 7, -0.4).add(up.clone().multiplyScalar(1.5)); l = R.clone().add(new T.Vector3(0, 1.2, 0)); }
    else if (S.kind === 'sky') { p = f.pos(f.s - 9, -2.6).add(up.clone().multiplyScalar(2.2)); l = f.pos(f.s + 120, -1.7).add(up.clone().multiplyScalar(26)); }
    else if (S.kind === 'drone') { p = f.pos(f.s + 28, 9).add(up.clone().multiplyScalar(16)); l = f.pos(f.s - 40, -1.7).add(new T.Vector3(0, 4, 0)); }
    else { if (cut || !fixed) { fixed = f.pos(f.s + 55, -8.5).add(up.clone().multiplyScalar(1.4)); } p = fixed.clone(); l = R.clone().add(new T.Vector3(0, 1, 0)); }
    return { kind: S.kind, cut, p, l };
  };

  // ---- Pro Bild: Tageszeit, Wetter, Licht ----
  const sunV = new T.Vector3(), cA = new T.Color(), cB = new T.Color();
  let flashT = -1, nextFlash = 0, wasNight = false;
  K.update = (dt, f) => { // f: { WX, riderPos (Szene), ground(x,z) (Szene), lamps: [{x,z,y,ry}], inTown, townName, nextTown, baseSun, baseHemi, bloom }
    K.t += dt;
    const WX = f.WX;
    let ph;
    if (WX && WX.on && WX.ok) { const d = new Date(), hr = d.getHours() + d.getMinutes() / 60; ph = hr >= 6.5 && hr < 10 ? 0.0 + (hr - 6.5) / 3.5 * 0.15 : hr >= 10 && hr < 19 ? 0.15 + (hr - 10) / 9 * 0.4 : hr >= 19 && hr < 21 ? 0.55 + (hr - 19) / 2 * 0.15 : 0.84; }
    else ph = (K.phase0 + K.t / K.period) % 1;
    // Grundstimmung immer Nebelwald; echtes Wetter ändert nur Regen, Wolken, Nebel und Wind (Tageslauf KEYS bleibt für spätere Versuche erhalten)
    const A = NEBEL, B = NEBEL, k = 0;
    const s = {}; for (const key of ['elev', 'az', 'fogN', 'fogF', 'cover', 'rain', 'wet', 'night', 'exp', 'sunI', 'hemi', 'bow', 'wind']) s[key] = lerp(A[key], B[key], k);
    s.name = k < 0.5 ? A.name : B.name; s.clock = k < 0.5 ? A.clock : B.clock;
    if (WX && WX.on && WX.ok) { // echtes Wetter: Regen, Bewölkung und Nebel kommen von der Wetterabfrage
      s.rain = WX.rain ? 1 : 0; s.cover = Math.max(s.cover * 0.5, WX.ov); s.wet = WX.rain ? 1 : 0; if (WX.fog) { s.fogN = 20; s.fogF = 900; } if (WX.rain) { s.fogN = 80; s.fogF = 3000; } // nass nur bei Regen
      s.name = WX.txt || s.name; s.bow = 0; s.wind = Math.min(1.5, (WX.wind || 0) / 30); const d = new Date(); s.clock = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    K.state = s;
    K.engage(dt, f, s, ph, A, B);
    const el = s.elev * Math.PI / 180, az = s.az * Math.PI / 180;
    sunV.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    if (s.bow > 0.001) { const fw = new T.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize(); const hz = new T.Vector3(sunV.x, 0, sunV.z).normalize().lerp(fw.negate(), s.bow).normalize(); const ce = Math.cos(el); sunV.set(hz.x * ce, Math.sin(el), hz.z * ce).normalize(); }
    skyU.sunDir.value.copy(sunV); skyU.zen.value.copy(lin(A.zen)).lerp(cB.copy(lin(B.zen)), k); skyU.hor.value.copy(lin(A.hor)).lerp(cB.copy(lin(B.hor)), k);
    skyU.sunCol.value.copy(lin(A.sunC)).lerp(cB.copy(lin(B.sunC)), k); skyU.cover.value = s.cover; skyU.night.value = s.night; skyU.time.value = K.t; skyU.bow.value = s.bow;
    // Sonne, Himmelslicht, Nebel
    K.sunDir = sunV.y > 0.05 ? sunV.clone() : new T.Vector3(0.3, 0.6, 0.2).normalize();
    sun.color.copy(skyU.sunCol.value); sun.intensity = f.baseSun * s.sunI * Math.max(0.15, 1 - s.cover * 0.6);
    hemi.color.copy(skyU.zen.value).lerp(cA.set(1, 1, 1), 0.4); hemi.groundColor.copy(skyU.hor.value).multiplyScalar(0.4); hemi.intensity = f.baseHemi * s.hemi * (1 - s.night * 0.5);
    scene.fog.color.copy(skyU.hor.value).multiplyScalar(s.night > 0.5 ? 0.6 : 1); scene.fog.near = s.fogN; scene.fog.far = s.fogF;
    const night = s.night > 0.55; if (night !== wasNight) { scene.environment = night ? null : envDay; wasNight = night; }
    // Regen und nasse Straße
    if (rainM) { rainM.visible = s.rain > 0.15; rainM.material.opacity = 0.75 * s.rain; }
    if (MAT && MAT.road) { MAT.road.roughness = lerp(0.9, 0.45, s.wet); MAT.road.color.copy(lin(0x6a6d73)).multiplyScalar(lerp(1, 0.65, s.wet)); }
    // Blitze im Gewitter
    if (s.rain > 0.5 && K.t > nextFlash) { flashT = K.t; K.lastFlash = K.t; nextFlash = K.t + 4 + Math.random() * 6; bolt.userData.strike(); }
    const fl = flashT > 0 ? Math.max(0, 1 - (K.t - flashT) * 6) * (0.6 + 0.4 * Math.sin((K.t - flashT) * 60)) : 0;
    K.flashing = fl > 0.2; skyU.flash.value = fl; bolt.visible = fl > 0.2; grade.uniforms.flash.value = fl * 0.6;
    // Regenbogen
    bowG.visible = s.bow * (1 - s.cover * 0.5) > 0.01;
    if (bowG.visible) { bowG.position.copy(camera.position).addScaledVector(sunV, -bowG.userData.D); bowG.lookAt(camera.position); bowG.children.forEach(m => { m.material.uniforms.a.value = s.bow * (1 - s.cover * 0.5); }); }
    // Nasse Straße und Wind
    roadU.uWet.value = s.wet; roadU.uRain.value = s.rain; roadU.uTime.value = K.t; roadU.uRefl.value.copy(skyU.hor.value).lerp(skyU.zen.value, 0.35).multiplyScalar(1 - s.night * 0.7);
    windU.uT.value = K.t; windU.uW.value = s.wind;
    // Autolichter bei Nacht, Dämmerung, Nebel und Regen
    const carL = Math.max(sm(0.1, 0.6, s.night), s.rain * 0.7, s.fogF < 3000 ? 0.6 : 0);
    headMat.color.setRGB(5 * carL, 4.6 * carL, 3.8 * carL); tailMat.color.setRGB(3 * carL, 0.15 * carL, 0.1 * carL); beamMat.opacity = carL * 0.28;
    // Lichter der Nacht
    const glow = sm(0.2, 0.8, s.night) * 1.6;
    glowMats.forEach(m => m.emissive.setRGB(glow * 0.9, glow * 0.62, glow * 0.3));
    bulbMat.color.setRGB(2.6 * glow, 2.2 * glow, 1.4 * glow); poolMat.opacity = glow * 0.22;
    lamps.forEach((g, j) => { const L = f.lamps[j]; g.visible = !!L && glow > 0.01; if (L) { g.position.set(L.x, L.y, L.z); g.rotation.y = L.ry; } });
    spot.intensity = sm(0.15, 0.6, s.night) * 3 + s.rain * 0.8;
    flies.userData.update(K.t, sm(0.5, 0.95, s.night) * (1 - s.rain), f.riderPos, f.ground);
    // Belichtung und Leuchten
    grade.uniforms.exposure.value = 0.5 * s.exp; grade.uniforms.time.value = K.t;
    if (f.bloom) { f.bloom.strength = 0.32 + s.night * 0.4; f.bloom.threshold = night ? 0.8 : 0.95; }
    sky.position.copy(camera.position);
    // Kinobalken nur in den Kamerafahrten, Einblendung immer
    const film = K.lastShot && K.lastShot !== 'follow';
    const bh = film ? Math.max(0, (innerHeight - innerWidth / 2.35) / 2) : 0;
    barT.style.height = barB.style.height = bh + 'px'; cap.style.setProperty('--kib', bh + 'px');
    cap.children[0].textContent = s.clock; cap.children[1].textContent = s.name;
    cap.children[2].textContent = f.townName ? 'bei ' + f.townName : f.nextTown ? 'vor ' + f.nextTown : '';
    const ex = K.capExtra || {}; capNext.textContent = ex.next || ''; capStreak.textContent = ex.streak || ''; capStreak.style.display = ex.streak ? '' : 'none';
  };
  K.rider = rider;
  return K;
}
