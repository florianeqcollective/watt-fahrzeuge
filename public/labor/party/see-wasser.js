// Seewasser für die Schwanensee-Varianten: spiegelt den Himmel (Fresnel), bewegte Wellen aus mehreren Frequenzen, Sonnen- bzw. Mondglitzern,
// Farbe von flach (türkis) nach tief, heller Saum am Ufer. Tiefe kommt je Ecke aus der Seeform (depth-Attribut). Nebel wie die übrige Welt.
const T = THREE;

const VS = `attribute float depth; varying float vDepth; varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vDepth = depth; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;

const FS = `uniform float time; uniform vec3 deep; uniform vec3 shallow; uniform vec3 skyTop; uniform vec3 skyHor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float rough; uniform float sunPow; uniform float foam; uniform float ice;
varying float vDepth; varying vec3 vW;
#include <fog_pars_fragment>
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec2 grad(vec2 p){ float e = 0.15; return vec2(n2(p + vec2(e, 0.0)) - n2(p - vec2(e, 0.0)), n2(p + vec2(0.0, e)) - n2(p - vec2(0.0, e))) / (2.0 * e); }
void main(){
  vec2 p = vW.xz;
  vec2 g = grad(p * 0.35 + vec2(time * 0.18, time * 0.11)) * 0.55 + grad(p * 1.1 - vec2(time * 0.25, -time * 0.2)) * 0.3 + grad(p * 3.3 + vec2(time * 0.5, time * 0.37)) * 0.15;
  g += vec2(sin(p.x * 0.09 + time * 0.6), cos(p.y * 0.07 + time * 0.5)) * 0.25;
  vec3 n = normalize(vec3(-g.x * 0.16 * rough, 1.0, -g.y * 0.16 * rough));
  vec3 v = normalize(cameraPosition - vW);
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(skyHor, skyTop, smoothstep(0.0, 0.55, r.y));
  float d = clamp(vDepth / 14.0, 0.0, 1.0);
  vec3 base = mix(shallow, deep, smoothstep(0.0, 1.0, d));
  vec3 c = mix(base, sky, clamp(fres * 1.15, 0.0, 0.92));
  float s = max(dot(r, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, sunPow) * 3.0 + pow(s, 18.0) * 0.12);
  float glit = step(0.985, n2(p * 6.0 + time * 1.3)) * pow(s, 6.0); c += sunCol * glit * 1.4;
  float shore = 1.0 - smoothstep(0.2, 1.6, vDepth);
  c = mix(c, vec3(0.92, 0.95, 0.96), shore * foam * (0.45 + 0.55 * n2(p * 2.0 + time * 0.4)));
  if (ice > 0.0) { float edge = ice * (0.55 + 0.45 * n2(p * 0.06)) + n2(p * 0.4) * 1.2; float fr = 1.0 - smoothstep(edge - 0.4, edge + 0.2, vDepth);
    float crack = smoothstep(0.92, 1.0, 1.0 - abs(n2(p * 0.35) - 0.5) * 2.0) * 0.25; vec3 ic = mix(vec3(0.86, 0.91, 0.96), vec3(0.97, 0.98, 1.0), n2(p * 1.7)) - crack; c = mix(c, ic, fr); }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  #include <fog_fragment>
}`;

// x0..x1, z0..z1: Fläche; y: Wasserhöhe; depthAt(x, z): Meter Wassertiefe (<=0 an Land); o: Farben
export function makeLakeWater(x0, z0, x1, z1, y, depthAt, o) {
  const nx = 160, nz = 160, g = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2), pa = g.attributes.position, dep = new Float32Array(pa.count);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < pa.count; i++) dep[i] = Math.max(0, depthAt(pa.getX(i) + cx, pa.getZ(i) + cz));
  g.setAttribute('depth', new T.BufferAttribute(dep, 1));
  const u = T.UniformsUtils.merge([T.UniformsLib.fog, {
    time: { value: 0 }, deep: { value: new T.Color(o.deep) }, shallow: { value: new T.Color(o.shallow) }, skyTop: { value: new T.Color(o.sky) }, skyHor: { value: new T.Color(o.sky) },
    sunDir: { value: new T.Vector3(0.5, 0.4, 0.3) }, sunCol: { value: new T.Color(o.sun) }, rough: { value: o.rough || 1 }, sunPow: { value: 260 }, foam: { value: 1 }, ice: { value: 0 } }]);
  const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, fog: true });
  const mesh = new T.Mesh(g, mat); mesh.position.set(cx, y, cz); mesh.frustumCulled = false;
  return {
    mesh, mat,
    // Farben für Tag/Nacht; skyTop/skyHor aus Himmel und Dunst
    colors(c) { ['deep', 'shallow'].forEach(k => { if (c[k] != null) u[k].value.set(c[k]); }); if (c.sky != null) u.skyTop.value.set(c.sky); if (c.hor != null) u.skyHor.value.set(c.hor); if (c.sun != null) u.sunCol.value.set(c.sun); if (c.sunPow) u.sunPow.value = c.sunPow; if (c.foam != null) u.foam.value = c.foam; if (c.ice != null) u.ice.value = c.ice; },
    update(t, sunDir) { u.time.value = t; if (sunDir) u.sunDir.value.copy(sunDir); }
  };
}
