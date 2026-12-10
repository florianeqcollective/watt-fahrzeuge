// Glühen (Bloom) als Nachbearbeitung (Stage 0.36.0, Qualitätsziel Flo 08.12.2026: Satisfactory). Eigenbau ohne Zusatzdateien:
// Szene in ein HDR-Ziel zeichnen, helle Stellen herausfiltern, auf 1/4 und 1/8 Größe weichzeichnen, aufaddieren; Filmkurve und sRGB erst im letzten Schritt.
const T = THREE;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BRIGHT = 'uniform sampler2D tex; uniform float thr; uniform float knee; varying vec2 vUv; void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float w = smoothstep(thr, thr + knee, l); gl_FragColor = vec4(c * w, 1.0); }';
const BLUR = 'uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 s = texture2D(tex, vUv).rgb * 0.2270270270; s += (texture2D(tex, vUv + dir * 1.3846153846).rgb + texture2D(tex, vUv - dir * 1.3846153846).rgb) * 0.3162162162; s += (texture2D(tex, vUv + dir * 3.2307692308).rgb + texture2D(tex, vUv - dir * 3.2307692308).rgb) * 0.0702702703; gl_FragColor = vec4(s, 1.0); }';
const COMP = `uniform sampler2D scene; uniform sampler2D b1; uniform sampler2D b2; uniform float strength; uniform float gradeK; uniform vec3 shadeTint; uniform vec3 lightTint; uniform float vig; uniform float grain; uniform float sat; uniform float tm; uniform float blurK; varying vec2 vUv;
void main(){ vec3 c0 = texture2D(scene, vUv).rgb; vec3 c = c0;
  if (blurK > 0.0) { vec2 dd = vUv - 0.5; float rr = length(dd * vec2(1.25, 1.0)); float k = blurK * smoothstep(0.28, 0.95, rr); vec3 a = c0; for (int i = 1; i <= 4; i++) a += texture2D(scene, vUv - dd * (0.012 * float(i)) * k).rgb; c = a / 5.0; }
  c = c + (texture2D(b1, vUv).rgb * 0.7 + texture2D(b2, vUv).rgb * 0.9) * strength;
  if (gradeK > 0.0) { float l = dot(c, vec3(0.299, 0.587, 0.114)); vec3 g = c * mix(shadeTint, lightTint, smoothstep(0.05, 1.1, l)); g = mix(vec3(l), g, sat);
    float r = length((vUv - 0.5) * vec2(1.25, 1.0)); g *= 1.0 - vig * smoothstep(0.35, 0.95, r);
    float n = fract(sin(dot(vUv * 913.0 + tm, vec2(12.9898, 78.233))) * 43758.5453); g += (n - 0.5) * grain; c = mix(c, g, gradeK); }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
// Reine Hilfsfunktion (getestet): Größe der Stufen
export const levels = (w, h) => [[Math.max(1, Math.floor(w / 4)), Math.max(1, Math.floor(h / 4))], [Math.max(1, Math.floor(w / 8)), Math.max(1, Math.floor(h / 8))]];

export function createBloom(renderer, opt = {}) {
  const strength = opt.strength != null ? opt.strength : 0.4, gl2 = renderer.capabilities && renderer.capabilities.isWebGL2;
  const mk = (w, h, ms) => { const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.HalfFloatType, depthBuffer: !!ms };
    const r = ms && gl2 ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); if (ms && gl2) r.samples = 4; return r; };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(); sc.add(quad); quad.frustumCulled = false;
  const sm = (fs, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const mBright = sm(BRIGHT, { tex: { value: null }, thr: { value: 0.9 }, knee: { value: 0.6 } }), mBlur = sm(BLUR, { tex: { value: null }, dir: { value: new T.Vector2() } });
  const mComp = sm(COMP, { scene: { value: null }, b1: { value: null }, b2: { value: null }, strength: { value: strength }, gradeK: { value: 0 }, shadeTint: { value: new T.Vector3(1, 1, 1) }, lightTint: { value: new T.Vector3(1, 1, 1) }, vig: { value: 0 }, grain: { value: 0 }, sat: { value: 1 }, tm: { value: 0 }, blurK: { value: 0 } });
  const mCopy = sm('uniform sampler2D tex; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.0); }', { tex: { value: null } });
  let W = 0, H = 0, rtS, A, B, C, D, ok = true;
  const size = new T.Vector2();
  function alloc() { [rtS, A, B, C, D].forEach(r => r && r.dispose()); const l = levels(W, H); rtS = mk(W, H, true); A = mk(l[0][0], l[0][1]); B = mk(l[0][0], l[0][1]); C = mk(l[1][0], l[1][1]); D = mk(l[1][1] ? l[1][0] : 1, l[1][1]); }
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(sc, cam); };
  const blur = (src, tmp, w, h) => { mBlur.uniforms.tex.value = src.texture; mBlur.uniforms.dir.value.set(1 / w, 0); pass(mBlur, tmp); mBlur.uniforms.tex.value = tmp.texture; mBlur.uniforms.dir.value.set(0, 1 / h); pass(mBlur, src); };
  // Kamera-Look je Strecke (Videovorlage: Schatten ins Türkisgrüne, Lichter ins Orange, Vignette, Korn); null = aus
  function setLook(o) { const u = mComp.uniforms; if (!o) { u.gradeK.value = 0; u.blurK.value = 0; u.strength.value = strength; mBright.uniforms.thr.value = 0.9; return; }
    u.gradeK.value = 1; u.blurK.value = o.blur || 0; u.shadeTint.value.set(...o.shade); u.lightTint.value.set(...o.light); u.vig.value = o.vig; u.grain.value = o.grain; u.sat.value = o.sat; u.strength.value = o.glow != null ? o.glow : strength; mBright.uniforms.thr.value = o.thr != null ? o.thr : 0.9; }
  function render(scene, camera) {
    mComp.uniforms.tm.value = (mComp.uniforms.tm.value + 0.37) % 100;
    if (!ok) { renderer.render(scene, camera); return; }
    renderer.getDrawingBufferSize(size); const w = Math.max(2, Math.floor(size.x)), h = Math.max(2, Math.floor(size.y));
    try {
      if (w !== W || h !== H) { W = w; H = h; alloc(); }
      renderer.setRenderTarget(rtS); renderer.render(scene, camera);
      mBright.uniforms.tex.value = rtS.texture; pass(mBright, A); blur(A, B, A.width, A.height);
      mCopy.uniforms.tex.value = A.texture; pass(mCopy, C); blur(C, D, C.width, C.height);
      mComp.uniforms.scene.value = rtS.texture; mComp.uniforms.b1.value = A.texture; mComp.uniforms.b2.value = C.texture; pass(mComp, null);
    } catch (e) { ok = false; renderer.setRenderTarget(null); renderer.render(scene, camera); }     // Grafik ohne Gleitkomma-Ziele: ohne Glühen weiterzeichnen
  }
  return { render, setLook, get ok() { return ok; }, dispose() { [rtS, A, B, C, D].forEach(r => r && r.dispose()); } };
}
