// Planeten und Mond am Nachthimmel (Stage 0.33.0, Wunsch Flo 08.12.2026: Tag/Nacht wie in Satisfactory, "dann Planeten sehen").
// Alles im Shader erzeugt (Bänder, Krater, Ringe), keine Textur-Dateien. Die Gruppe folgt dem Spieler und dreht sich mit der Tageszeit.
const T = THREE;
const VS = 'varying vec3 vN; varying vec2 vUv; void main(){ vN = normalize(normalMatrix * normal); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const NOISE = 'float h(float n){ return fract(sin(n*127.1)*43758.5453); } float vn(float x){ float i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(h(i),h(i+1.0),f); }';
const FS_BODY = (kind) => `uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 L; uniform float op; varying vec3 vN; varying vec2 vUv; ${NOISE}
void main(){
  vec3 n = normalize(vN); float lit = clamp(dot(n, normalize(L)) * 0.9 + 0.12, 0.04, 1.0);
  ${kind === 'gas' ? 'float b = vUv.y * 14.0 + vn(vUv.x * 6.0 + vUv.y * 3.0) * 1.2; vec3 col = mix(c1, c2, vn(b)); col = mix(col, c3, smoothstep(0.6, 0.9, vn(b * 2.3 + 7.0)) * 0.6);'
    : kind === 'rock' ? 'float r = vn(vUv.x * 40.0 + vUv.y * 17.0) * 0.5 + vn(vUv.x * 90.0 - vUv.y * 55.0) * 0.5; vec3 col = mix(c1, c2, r); col = mix(col, c3, smoothstep(0.7, 0.95, vn(vUv.y * 20.0 + 3.0)) * 0.5);'
    : 'float r = vn(vUv.x * 30.0 + vUv.y * 14.0) * 0.6 + vn(vUv.x * 120.0 + vUv.y * 70.0) * 0.4; vec3 col = mix(c1, c2, smoothstep(0.35, 0.8, r)); col = mix(col, c3, smoothstep(0.78, 0.9, vn(vUv.x * 60.0 + vUv.y * 90.0)) * 0.5);'}
  float rim = pow(1.0 - abs(n.z), 3.0);
  col = col * lit + c3 * rim * 0.25 * lit;
  gl_FragColor = vec4(col, op);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
const RING_FS = `uniform vec3 c1; uniform vec3 c2; uniform float op; varying vec2 vUv; ${NOISE}
void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(0.55, 0.6, r) * (1.0 - smoothstep(0.97, 1.0, r)); float s = vn(r * 60.0) * 0.7 + 0.3; a *= (0.35 + 0.65 * s) * (1.0 - smoothstep(0.75, 0.78, r) * smoothstep(0.82, 0.78, r) * 0.9);
  vec3 col = mix(c1, c2, vn(r * 25.0)); gl_FragColor = vec4(col, a * op); #include <tonemapping_fragment>
  #include <encodings_fragment> }`;
const mat = (kind, cols, L, side) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_BODY(kind), transparent: true, depthWrite: false, fog: false, side,
  uniforms: { c1: { value: new T.Color(cols[0]) }, c2: { value: new T.Color(cols[1]) }, c3: { value: new T.Color(cols[2]) }, L: { value: L.clone() }, op: { value: 0 } } });
// Himmelskörper: Richtung (Einheitsvektor), Winkelgröße als Radius auf der Kuppel
export const BODIES = [
  { id: 'mond',   kind: 'rock', dir: [-0.55, 0.50, 0.66], r: 20, cols: [0xb9bcc4, 0x7d808c, 0xe6e8ee] },
  { id: 'ringe',  kind: 'gas',  dir: [0.62, 0.42, -0.66], r: 30, cols: [0xd9b07a, 0xa9754a, 0xf3dcae], ring: true },
  { id: 'gas',    kind: 'gas',  dir: [-0.28, 0.72, -0.64], r: 22, cols: [0x6aa6c8, 0x2e5f9a, 0xcfe6f4] },
  { id: 'rot',    kind: 'rock', dir: [0.20, 0.30, 0.93], r: 10, cols: [0xc0623f, 0x7a3a2a, 0xe8a070] },
  { id: 'eis',    kind: 'ice',  dir: [0.85, 0.65, 0.35], r: 7, cols: [0xcfe8f2, 0x8fb8d0, 0xffffff] },
];
export function makePlaneten(radius = 430) {
  const group = new T.Group(), L = new T.Vector3(0.7, 0.3, 0.6), mats = [];
  BODIES.forEach(b => {
    const d = new T.Vector3(...b.dir).normalize(), g = new T.Group(); g.position.copy(d).multiplyScalar(radius); g.lookAt(0, 0, 0);
    const m = mat(b.kind, b.cols, L, T.FrontSide), s = new T.Mesh(new T.SphereGeometry(b.r, 32, 20), m); s.renderOrder = -8; g.add(s); mats.push(m);
    if (b.ring) {
      const rm = new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: RING_FS, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide,
        uniforms: { c1: { value: new T.Color(0xe4c89a) }, c2: { value: new T.Color(0x9a7a56) }, op: { value: 0 } } });
      const ring = new T.Mesh(new T.PlaneGeometry(b.r * 4.4, b.r * 4.4), rm); ring.rotation.x = -1.15; ring.rotation.y = 0.25; ring.renderOrder = -7; g.add(ring); mats.push(rm);
    }
    group.add(g);
  });
  group.frustumCulled = false;
  return { group, setOpacity(o) { mats.forEach(m => { m.uniforms.op.value = o; }); group.visible = o > 0.01; }, count: BODIES.length };
}
