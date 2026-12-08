// Himmelskuppel mit Farbverlauf und Sonnenhof (Stage 0.32.0, Wunsch Flo 08.12.2026: Welten Richtung Photorealismus).
// Der Horizont nimmt die Dunstfarbe der Welt an, nach oben wird der Himmel tiefer; Nacht dunkler. Alles im Code.
const T = THREE;
const VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; }';
const FS = `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sun2Dir; uniform vec3 sunCol; uniform float haze; uniform float aurora; uniform float time; uniform float overcast; uniform vec3 cloudCol; varying vec3 vDir;
float hs(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float vn(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hs(i), hs(i + 1.0), f); }
void main(){
  float h = clamp(vDir.y, 0.0, 1.0);
  float k = pow(h, 0.55);
  vec3 c = mix(horizon, top, smoothstep(0.0, 1.0, k * (1.0 - haze * 0.45)));
  float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 6.0) * 0.18 + pow(s, 90.0) * 0.55) * (1.0 - overcast);
  c += vec3(1.0, 0.95, 0.8) * pow(s, 700.0) * 2.2 * (1.0 - overcast) * smoothstep(-0.05, 0.1, sunDir.y);                      // Sonnenscheibe
  float s2 = max(dot(normalize(vDir), normalize(sun2Dir)), 0.0);
  c += vec3(0.55, 0.75, 1.0) * (pow(s2, 40.0) * 0.12 + pow(s2, 900.0) * 1.6) * (1.0 - overcast) * smoothstep(-0.05, 0.1, sun2Dir.y);   // zweite, bläulich-weiße Sonne
  if (aurora > 0.0) {
    float a = atan(vDir.x, vDir.z), e = vDir.y;
    float curtain = vn(a * 2.6 + time * 0.04) * 0.65 + vn(a * 7.0 - time * 0.06) * 0.35;
    float rays = 0.55 + 0.45 * vn(a * 38.0 + time * 0.15);
    float band = smoothstep(0.12, 0.38, e) * (1.0 - smoothstep(0.55, 0.95, e + curtain * 0.18));
    vec3 ac = mix(vec3(0.15, 0.95, 0.55), vec3(0.45, 0.35, 0.95), smoothstep(0.25, 0.8, e));
    ac = mix(ac, vec3(0.2, 0.9, 1.0), smoothstep(0.55, 0.9, curtain) * 0.6);
    c += ac * band * curtain * rays * aurora * 0.95 * (1.0 - overcast);
  }
  if (overcast > 0.0) {
    float cl = 0.5 + 0.5 * (vn(vDir.x * 6.0 + time * 0.02) * 0.6 + vn(vDir.z * 11.0 - time * 0.03) * 0.4);
    c = mix(c, cloudCol * (0.78 + 0.3 * cl) * (0.6 + 0.4 * smoothstep(0.0, 0.6, vDir.y)), overcast);
  }
  c = mix(c, horizon, smoothstep(0.12, 0.0, vDir.y));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
export function makeSky(radius = 450) {
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(0x3a6ea8) }, horizon: { value: new T.Color(0xc9d8dc) }, sunDir: { value: new T.Vector3(0.45, 0.6, 0.3) }, sun2Dir: { value: new T.Vector3(0.2, -0.5, 0.6) }, sunCol: { value: new T.Color(0xffe2b0) }, haze: { value: 0.3 }, aurora: { value: 0 }, time: { value: 0 }, overcast: { value: 0 }, cloudCol: { value: new T.Color(0x9aa4b0) } } });
  const mesh = new T.Mesh(new T.SphereGeometry(radius, 24, 14), mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, mat };
}
// Farben aus der Dunstfarbe ableiten (Tag: tieferes, gedämpftes Blau; Nacht: dunkler)
export function skyColors(horizonHex, night) {
  const f = night === true ? 1 : night === false || night == null ? 0 : +night;       // Nachtanteil 0..1
  const h = new T.Color(horizonHex), dayTop = h.clone().lerp(new T.Color(0x2f5f9a), 0.62), nightTop = h.clone().multiplyScalar(0.45).lerp(new T.Color(0x05061a), 0.4);
  return { horizon: h, top: dayTop.lerp(nightTop, f), sun: new T.Color(0xffe2b0).lerp(new T.Color(0x303060), f), haze: 0.3 - 0.1 * f };
}
export function applySky(sky, horizonHex, night, sunPos, overcast = 0, cloudHex) {
  const c = skyColors(horizonHex, night), u = sky.mat.uniforms, f = night === true ? 1 : night ? +night : 0;
  u.horizon.value.copy(c.horizon); u.top.value.copy(c.top); u.sunCol.value.copy(c.sun); u.haze.value = c.haze; u.aurora.value = Math.min(1, Math.max(0, (f - 0.55) / 0.3));
  u.overcast.value = overcast; if (cloudHex != null) u.cloudCol.value.set(cloudHex);
  if (sunPos) { u.sunDir.value.copy(sunPos).normalize(); const a = Math.atan2(sunPos.y, sunPos.x) - 0.45; u.sun2Dir.value.set(Math.cos(a) * 0.9, Math.sin(a) * 0.85, 0.75).normalize(); }
}
// Weltfarben dämpfen (Stage 0.32.0): Sättigung und Helligkeit der Materialfarben zurücknehmen, Leuchtflächen (emissive), Punkte und Sprites bleiben.
export const WORLD_MUTE = { sat: 0.78, light: 0.97 };
export function muteWorld(root, k = WORLD_MUTE) {
  const seen = new Set(), h = {};
  root.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || seen.has(m) || !m.color || m.isShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial) return;
      seen.add(m); m.color.getHSL(h); m.color.setHSL(h.h, h.s * k.sat, h.l * k.light);
    });
  });
  return seen.size;
}
// Weichere Schattierung statt Comic-Stufen, keine Konturlinien in den Welten (Stage 0.37.0, Qualitätsziel Satisfactory).
// Fahrzeuge bleiben unverändert (sie liegen nicht in der Weltgruppe).
let RAMP = null;
export function softRamp() {
  if (RAMP) return RAMP; const n = 48, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const x = i / (n - 1), v = Math.round(255 * (0.28 + 0.72 * Math.pow(x, 0.85))); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  RAMP = new T.DataTexture(d, n, 1, T.RGBAFormat); RAMP.minFilter = RAMP.magFilter = T.LinearFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true; return RAMP;
}
export function softenWorld(root, ink) {
  const seen = new Set(); let hidden = 0;
  root.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    if (ink && o.material === ink) { o.visible = false; hidden++; return; }
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.isMeshToonMaterial && !seen.has(m)) { seen.add(m); m.gradientMap = softRamp(); m.needsUpdate = true; } });
  });
  return { materials: seen.size, hidden };
}
