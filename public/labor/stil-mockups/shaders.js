// Nachbearbeitung pro Stil: Die Szene wird in ein Bild gerendert (Farbe + Tiefe),
// danach legt ein Bildschirm-Shader den Look darüber (Konturen, Papier, Raster …).
export const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const HEAD = `
uniform sampler2D tDiffuse; uniform sampler2D tDepth;
uniform vec2 res; uniform float time; uniform float near; uniform float far; uniform float ortho; uniform float boost;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float linD(vec2 uv){ float z = texture2D(tDepth, uv).x; if (ortho > 0.5) return near + z * (far - near);
  float n = z * 2.0 - 1.0; return 2.0 * near * far / (far + near - n * (far - near)); }
float eD(vec2 uv){ float d = linD(uv); return ortho > 0.5 ? d : 1.0 / d; }
float dEdge(vec2 uv, vec2 px, float th){
  float c = eD(uv), l = eD(uv - vec2(px.x, 0.0)), r = eD(uv + vec2(px.x, 0.0)), u = eD(uv + vec2(0.0, px.y)), d = eD(uv - vec2(0.0, px.y));
  float e = (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / (ortho > 0.5 ? 1.5 : c);
  return smoothstep(th, th * 2.5, e); }
float cEdge(vec2 uv, vec2 px, float th){
  vec3 l = texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb, r = texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb;
  vec3 u = texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb, d = texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb;
  return smoothstep(th, th * 2.0, length(r - l) + length(u - d)); }
vec3 sat(vec3 c, float s){ return mix(vec3(lum(c)), c, s); }
float vign(vec2 uv, float k){ vec2 q = uv - 0.5; return 1.0 - dot(q, q) * k; }
`;
const F = body => HEAD + body;

// Tusche-Konturen über Cel-Shading
export const INK = F(`uniform vec3 ink;
void main(){ vec2 px = 1.0 / res; vec3 col = texture2D(tDiffuse, vUv).rgb;
  float w = 1.0 + 0.6 * noise(vUv * 18.0 + floor(time * 4.0));
  float e = max(dEdge(vUv, px * w, 0.035), cEdge(vUv, px * w, 0.5) * 0.8);
  col = mix(col, ink, e);
  col *= 0.96 + 0.05 * noise(vUv * res * 0.6);
  gl_FragColor = vec4(col, 1.0); }`);

// Aquarell: verlaufende Ränder, Pigmentkörnung, Papier
export const WATER = F(`
void main(){ vec2 px = 1.0 / res; float s = floor(time * 3.0);
  vec2 w = vec2(fbm(vUv * 7.0 + s * 0.13), fbm(vUv * 7.0 + 4.0 + s * 0.13)) - 0.5;
  vec2 uv = vUv + w * 0.012;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 6; i++){ float a = float(i) * 1.047; col += texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * px * 2.2).rgb; }
  col /= 6.0;
  float e = cEdge(uv, px * 2.0, 0.18);
  col = mix(col, col * col * 0.9, e * 0.55);
  float gran = fbm(vUv * res / 4.0);
  col *= 0.88 + 0.16 * gran;
  col = 1.0 - (1.0 - col) * 0.82;
  float paper = 0.6 * fbm(vUv * res / 2.0) + 0.4 * noise(vUv * res / 12.0);
  col *= 0.92 + 0.08 * paper;
  gl_FragColor = vec4(col, 1.0); }`);

// Tilt-Shift: oben und unten unscharf, satte Farben
export const TILT = F(`uniform float focus; uniform float amount;
void main(){ vec2 px = 1.0 / res; float b = smoothstep(0.06, 0.38, abs(vUv.y - focus)) * amount;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 14; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i) / 14.0) * b * 7.0; acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; }
  vec3 col = sat(acc / 14.0, 1.22);
  col *= 0.97 + 0.04 * noise(vUv * res * 0.8);
  col *= vign(vUv, 0.5);
  gl_FragColor = vec4(col, 1.0); }`);

// Pixel-Art: grobes Raster, eigene 16-Farben-Palette, geordnetes Dithering
export const PIXEL = F(`uniform vec3 pal[16];
float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
void main(){ vec2 p = floor(vUv * res); vec2 uv = (p + 0.5) / res;
  vec3 c = texture2D(tDiffuse, uv).rgb;
  c += (b4(p) - 0.5) * 0.14;
  float best = 1e9; vec3 o = c;
  for (int i = 0; i < 16; i++){ vec3 d = c - pal[i]; float dd = dot(d, d); if (dd < best){ best = dd; o = pal[i]; } }
  float e = dEdge(uv, 1.0 / res, 0.06);
  o = mix(o, pal[0], e * 0.85);
  gl_FragColor = vec4(o, 1.0); }`);

// Synthwave: Leuchten, Farbversatz, Zeilen
export const SYNTH = F(`
void main(){ vec2 px = 1.0 / res; float ca = 1.6 + boost;
  vec3 col; col.r = texture2D(tDiffuse, vUv + vec2(px.x * ca, 0.0)).r; col.g = texture2D(tDiffuse, vUv).g; col.b = texture2D(tDiffuse, vUv - vec2(px.x * ca, 0.0)).b;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 16; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 16.0) * 11.0; vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; g += max(s - 0.35, 0.0); }
  col += g / 16.0 * (2.4 + boost * 1.5);
  col *= 0.88 + 0.12 * sin(vUv.y * res.y * 1.5708);
  col *= vign(vUv, 0.9);
  gl_FragColor = vec4(col, 1.0); }`);

// Bleistift: Konturen, Schraffur nach Helligkeit, Nahbereich wird ausgemalt
export const PENCIL = F(`
float hl(vec2 fc, vec2 dir, float f, float n){ float s = abs(sin(dot(fc, dir) * f + n)); return 1.0 - smoothstep(0.0, 0.42, s); }
void main(){ vec2 px = 1.0 / res; vec3 col = texture2D(tDiffuse, vUv).rgb; float l = lum(col);
  float seed = floor(time * 5.0);
  vec2 j = (vec2(noise(vUv * 40.0 + seed), noise(vUv * 40.0 + seed + 7.0)) - 0.5) * px * 1.6;
  float e = max(dEdge(vUv + j, px * 1.2, 0.03), cEdge(vUv + j, px, 0.32) * 0.85);
  vec2 fc = vUv * res; float n = noise(fc * 0.08) * 2.0;
  float p = 1.0;
  p -= hl(fc, vec2(0.7, 0.7), 0.55, n) * smoothstep(0.82, 0.55, l) * 0.35;
  p -= hl(fc, vec2(-0.7, 0.7), 0.55, n) * smoothstep(0.6, 0.35, l) * 0.4;
  p -= hl(fc, vec2(1.0, 0.15), 0.7, n) * smoothstep(0.38, 0.15, l) * 0.45;
  p -= e * 0.85;
  vec3 paper = vec3(0.97, 0.955, 0.92) * (0.95 + 0.05 * fbm(fc * 0.25));
  vec3 graphite = vec3(0.22, 0.22, 0.27);
  vec3 sketch = mix(graphite, paper, clamp(p, 0.0, 1.0));
  float d = linD(vUv);
  float k = 1.0 - smoothstep(6.0, 15.0, d + (fbm(vUv * 6.0) - 0.5) * 6.0);
  vec3 wash = mix(paper, sat(col, 1.15), 0.85) * mix(1.0, clamp(p, 0.0, 1.0), 0.75);
  gl_FragColor = vec4(mix(sketch, wash, k), 1.0); }`);

// Linolschnitt: zwei Druckfarben auf Papier, Schnittlinien statt Grauwerten
export const LINO = F(`uniform vec3 paper; uniform vec3 inkA; uniform vec3 inkB;
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 col = texture2D(tDiffuse, vUv).rgb; float l = lum(col);
  vec3 c2 = texture2D(tDiffuse, vUv + px * vec2(1.5, -1.0)).rgb;
  float red = smoothstep(0.1, 0.22, c2.r - max(c2.g, c2.b));
  float w = fbm(fc * 0.015) * 9.0;
  float st = abs(sin(fc.y * 0.42 + w + fc.x * 0.04));
  float cov = clamp((0.82 - l) * 1.7, 0.0, 1.0);
  float inked = step(1.0 - cov, 1.0 - st);
  float e = max(dEdge(vUv, px * 1.6, 0.04), cEdge(vUv, px * 1.4, 0.45));
  inked = max(inked, step(0.5, e));
  inked *= step(0.08, noise(fc * 0.7));
  vec3 ink = mix(inkA, inkB, red);
  ink *= 0.9 + 0.15 * noise(fc * 0.9);
  vec3 pp = paper * (0.95 + 0.05 * fbm(fc * 0.2));
  gl_FragColor = vec4(mix(pp, ink, inked), 1.0); }`);

// Wärmebild: Helligkeit wird zur Temperaturfarbe
export const THERMAL = F(`
vec3 pal(float t){ t = clamp(t, 0.0, 1.0);
  vec3 a = vec3(0.02, 0.0, 0.08), b = vec3(0.32, 0.0, 0.55), c = vec3(0.85, 0.08, 0.3), d = vec3(1.0, 0.5, 0.0), e = vec3(1.0, 0.92, 0.45), f = vec3(1.0);
  if (t < 0.2) return mix(a, b, t / 0.2); if (t < 0.45) return mix(b, c, (t - 0.2) / 0.25);
  if (t < 0.7) return mix(c, d, (t - 0.45) / 0.25); if (t < 0.9) return mix(d, e, (t - 0.7) / 0.2); return mix(e, f, (t - 0.9) / 0.1); }
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  float h = 0.0; for (int i = 0; i < 5; i++){ float a = float(i) * 1.2566; h += lum(texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * px * 1.5).rgb); }
  h = h / 5.0 + (noise(fc * 0.6 + time * 30.0) - 0.5) * 0.05;
  vec3 col = pal(h);
  col *= 0.94 + 0.06 * sin(fc.y * 1.2);
  vec2 q = abs(vUv - 0.5) * res; float xh = step(q.x, 0.8) * step(q.y, 12.0) + step(q.y, 0.8) * step(q.x, 12.0);
  col = mix(col, vec3(1.0), xh * 0.6);
  gl_FragColor = vec4(col, 1.0); }`);

// Blaupause: weiße Konturen auf blauem Raster
export const BLUEPRINT = F(`
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 col = texture2D(tDiffuse, vUv).rgb; float l = lum(col);
  float e = max(dEdge(vUv, px, 0.025), cEdge(vUv, px, 0.28));
  vec3 bg = vec3(0.05, 0.22, 0.48);
  float g1 = max(step(fract(fc.x / 22.0), 0.05), step(fract(fc.y / 22.0), 0.05));
  float g2 = max(step(fract(fc.x / 110.0), 0.012), step(fract(fc.y / 110.0), 0.012));
  vec3 o = bg + g1 * 0.07 + g2 * 0.12 + l * 0.07 * vec3(0.6, 0.8, 1.0);
  o = mix(o, vec3(0.9, 0.96, 1.0), e * 0.95);
  o *= 0.95 + 0.06 * fbm(fc * 0.05);
  gl_FragColor = vec4(o, 1.0); }`);

// Comic: Rasterpunkte, dicke Linien, Speedlines bei Leistungsspitzen
export const COMIC = F(`
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 col = texture2D(tDiffuse, vUv).rgb; float l = lum(col);
  vec3 pc = floor(col * 4.0 + 0.5) / 4.0;
  float ang = 0.785; vec2 g = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * fc / 5.0;
  vec2 cell = fract(g) - 0.5; float rad = sqrt(clamp(1.0 - l * 1.25, 0.0, 1.0)) * 0.6;
  float dt = 1.0 - smoothstep(rad - 0.08, rad + 0.08, length(cell));
  vec3 o = mix(sat(pc, 1.3) * 1.08, pc * 0.3, dt * 0.8);
  float e = max(dEdge(vUv, px * 1.7, 0.03), cEdge(vUv, px * 1.4, 0.42));
  o = mix(o, vec3(0.04), e);
  vec2 c = (vUv - vec2(0.56, 0.5)) * vec2(res.x / res.y, 1.0);
  float a = atan(c.y, c.x), r = length(c);
  float s = step(0.78, noise(vec2(a * 46.0, floor(time * 14.0) * 3.1))) * smoothstep(0.25, 0.7, r) * boost;
  o = mix(o, vec3(1.0), s * 0.92);
  gl_FragColor = vec4(o, 1.0); }`);

// Holzschnitt (Ukiyo-e-Anmutung): Flächen, Indigo-Linien, Papierfaser
export const UKIYO = F(`uniform vec3 paper; uniform vec3 ink;
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  vec3 pc = floor(col * 4.0 + 0.35) / 4.0; pc = mix(pc, col, 0.25);
  vec3 o = mix(pc, pc * paper * 1.15, 0.45);
  float grain = sin(fc.y * 0.12 + fbm(fc * vec2(0.01, 0.06)) * 14.0);
  o *= 0.97 + 0.035 * grain;
  float w = 1.0 + 0.8 * noise(fc * 0.03);
  float e = max(dEdge(vUv, px * w, 0.03), cEdge(vUv, px * w, 0.42) * 0.9);
  o = mix(o, ink, e * 0.9);
  o *= 0.95 + 0.05 * fbm(fc * 0.4);
  gl_FragColor = vec4(o, 1.0); }`);

// Reiseplakat: wenige Druckfarben, Versatz, Körnung
export const POSTER = F(`uniform vec3 pal[6];
vec3 near6(vec3 c){ float best = 1e9; vec3 o = c; for (int i = 0; i < 6; i++){ vec3 d = c - pal[i]; float dd = dot(d, d); if (dd < best){ best = dd; o = pal[i]; } } return o; }
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  c = (c - 0.5) * 1.15 + 0.5;
  vec3 o = near6(c);
  vec3 o2 = near6(texture2D(tDiffuse, vUv + px * vec2(2.0, 1.0)).rgb);
  o = mix(o, o2, 0.18);
  o *= 0.93 + 0.1 * hash(fc + floor(time * 8.0));
  o *= vign(vUv, 0.6);
  gl_FragColor = vec4(o, 1.0); }`);

// Gouache: deckende Pinselstriche entlang einer Fließrichtung
export const GOUACHE = F(`
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  float a = fbm(fc * 0.006) * 6.28; vec2 dir = vec2(cos(a), sin(a));
  vec3 acc = vec3(0.0);
  for (int i = -3; i <= 3; i++) acc += texture2D(tDiffuse, vUv + dir * px * float(i) * 2.6).rgb;
  acc /= 7.0;
  vec3 q = floor(acc * 5.0 + 0.5) / 5.0; acc = mix(acc, q, 0.6);
  float s = noise(vec2(dot(fc, dir) * 0.05, dot(fc, vec2(-dir.y, dir.x)) * 0.7));
  acc *= 0.86 + 0.22 * s;
  acc = sat(acc, 1.25);
  float e = cEdge(vUv, px * 1.5, 0.3); acc = mix(acc, acc * 0.7, e * 0.5);
  acc *= 0.96 + 0.04 * fbm(fc * 0.3);
  gl_FragColor = vec4(acc, 1.0); }`);

// Origami: Papierstruktur, aufgehellte Falzkanten
export const ORIGAMI = F(`
void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res;
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  float e = max(dEdge(vUv, px, 0.025), cEdge(vUv, px, 0.25) * 0.6);
  col = mix(col, min(col * 1.3 + 0.08, vec3(1.0)), e * 0.6);
  float fib = fbm(fc * vec2(0.6, 0.15)) * 0.5 + fbm(fc * 0.08) * 0.5;
  col *= 0.92 + 0.1 * fib;
  col *= vign(vUv, 0.45);
  gl_FragColor = vec4(col, 1.0); }`);

// Knete/Stop-Motion: Flackern pro Bild, Korn, warme Vignette
export const CLAY = F(`uniform float frame;
void main(){ vec2 fc = vUv * res; vec3 col = texture2D(tDiffuse, vUv).rgb;
  col *= 1.0 + (hash(vec2(frame, 1.7)) - 0.5) * 0.06;
  col += (hash(fc * 0.5 + frame * 13.0) - 0.5) * 0.05;
  col = sat(col, 1.12) * vec3(1.03, 1.0, 0.95);
  col *= vign(vUv, 0.9);
  gl_FragColor = vec4(col, 1.0); }`);

// Weiches Leuchten für den Wolkenhimmel
export const GLOW = F(`
void main(){ vec2 px = 1.0 / res; vec3 col = texture2D(tDiffuse, vUv).rgb;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 12; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 12.0) * 9.0; g += max(texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb - 0.7, 0.0); }
  col += g / 12.0 * 1.6;
  float e = dEdge(vUv, px, 0.05); col = mix(col, col * 0.78, e * 0.5);
  col = sat(col, 1.1);
  col *= vign(vUv, 0.4);
  gl_FragColor = vec4(col, 1.0); }`);
