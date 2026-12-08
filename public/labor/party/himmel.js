// Himmelskuppel mit Farbverlauf und Sonnenhof (Stage 0.32.0, Wunsch Flo 08.12.2026: Welten Richtung Photorealismus).
// Der Horizont nimmt die Dunstfarbe der Welt an, nach oben wird der Himmel tiefer; Nacht dunkler. Alles im Code.
const T = THREE;
const VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; }';
const FS = `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform float haze; varying vec3 vDir;
void main(){
  float h = clamp(vDir.y, 0.0, 1.0);
  float k = pow(h, 0.55);
  vec3 c = mix(horizon, top, smoothstep(0.0, 1.0, k * (1.0 - haze * 0.45)));
  float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 6.0) * 0.18 + pow(s, 90.0) * 0.55);
  c = mix(c, horizon, smoothstep(0.12, 0.0, vDir.y));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
export function makeSky(radius = 450) {
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(0x3a6ea8) }, horizon: { value: new T.Color(0xc9d8dc) }, sunDir: { value: new T.Vector3(0.45, 0.6, 0.3) }, sunCol: { value: new T.Color(0xffe2b0) }, haze: { value: 0.3 } } });
  const mesh = new T.Mesh(new T.SphereGeometry(radius, 24, 14), mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, mat };
}
// Farben aus der Dunstfarbe ableiten (Tag: tieferes, gedämpftes Blau; Nacht: dunkler)
export function skyColors(horizonHex, night) {
  const h = new T.Color(horizonHex), top = h.clone();
  if (night) top.multiplyScalar(0.45).lerp(new T.Color(0x05061a), 0.4);
  else top.lerp(new T.Color(0x2f5f9a), 0.62);
  return { horizon: h, top, sun: night ? new T.Color(0x303060) : new T.Color(0xffe2b0), haze: night ? 0.2 : 0.3 };
}
export function applySky(sky, horizonHex, night, sunPos) {
  const c = skyColors(horizonHex, night), u = sky.mat.uniforms;
  u.horizon.value.copy(c.horizon); u.top.value.copy(c.top); u.sunCol.value.copy(c.sun); u.haze.value = c.haze;
  if (sunPos) u.sunDir.value.copy(sunPos).normalize();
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
