// Die 20 neuen Stil-Entwürfe (v3). Keine Wiederholung der ersten 20 und der drei Richtungen aus v2.
const THREE = window.THREE;
import { buildLook } from './kit.js';

// ---------- Besondere Nachbearbeitungen ----------
const PS1 = `float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); } float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
void main(){ vec2 p = floor(vUv * res); vec2 uv = (p + 0.5) / res; vec3 c = tone(texture2D(tDiffuse, uv).rgb);
  c += (b4(p) - 0.5) / 20.0; c = floor(c * 20.0 + 0.5) / 20.0; gl_FragColor = vec4(finish(c), 1.0); }`;
const BW = `void main(){ vec3 h = bloomAdd(texture2D(tDiffuse, vUv).rgb); float l = lum(tone(h)); l = smoothstep(0.04, 0.96, l); l = mix(l, l * l * (3.0 - 2.0 * l), 0.5);
  vec3 c = vec3(l) * vec3(1.0, 0.985, 0.96); vec2 fc = vUv * res; c += (noise(fc * 0.9 + time * 40.0) - 0.5) * 0.08; float sc = step(0.997, hash(vec2(floor(vUv.x * 300.0), floor(time * 18.0)))); c = mix(c, vec3(0.85), sc * 0.25);
  gl_FragColor = vec4(finish(c), 1.0); }`;
const KODA = `void main(){ vec2 px = 1.0 / res; vec3 h = texture2D(tDiffuse, vUv).rgb; vec3 b = vec3(0.0);
  for (int i = 0; i < 16; i++){ float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 16.0) * 10.0; vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px).rgb; b += max(s - 0.8, 0.0); }
  h += b / 16.0 * vec3(1.2, 0.45, 0.25) * 0.9; vec3 c = tone(h); c = mix(c, c * vec3(1.06, 1.0, 0.9) + vec3(0.03, 0.0, -0.02), 0.6);
  gl_FragColor = vec4(finish(c), 1.0); }`;
const OIL = `void main(){ vec2 px = 1.0 / res * 1.6; vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0), s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
  for (int j = 0; j <= 3; j++) for (int i = 0; i <= 3; i++){ float x = float(i), y = float(j);
    vec3 a = src(vUv + vec2(-x, -y) * px); m0 += a; s0 += a * a; vec3 b = src(vUv + vec2(x, -y) * px); m1 += b; s1 += b * b;
    vec3 c = src(vUv + vec2(-x, y) * px); m2 += c; s2 += c * c; vec3 d = src(vUv + vec2(x, y) * px); m3 += d; s3 += d * d; }
  m0 /= 16.0; m1 /= 16.0; m2 /= 16.0; m3 /= 16.0;
  float v0 = dot(abs(s0 / 16.0 - m0 * m0), vec3(1.0)), v1 = dot(abs(s1 / 16.0 - m1 * m1), vec3(1.0)), v2 = dot(abs(s2 / 16.0 - m2 * m2), vec3(1.0)), v3 = dot(abs(s3 / 16.0 - m3 * m3), vec3(1.0));
  vec3 c = m0; float v = v0; if (v1 < v) { v = v1; c = m1; } if (v2 < v) { v = v2; c = m2; } if (v3 < v) { c = m3; }
  vec2 fc = vUv * res; float a = fbm(fc * 0.01) * 6.28; float st = noise(vec2(dot(fc, vec2(cos(a), sin(a))) * 0.08, dot(fc, vec2(-sin(a), cos(a))) * 0.6));
  c = sat(c, 1.2) * (0.9 + 0.16 * st); c *= 0.95 + 0.06 * noise(fc * 0.5);
  gl_FragColor = vec4(finish(c), 1.0); }`;
const POINT = `void main(){ vec2 fc = vUv * res; float cell = 5.5; vec3 col = vec3(0.97, 0.95, 0.9);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 id = floor(fc / cell) + vec2(float(i), float(j));
    vec2 ctr = (id + 0.5 + (vec2(hash(id), hash(id + 7.0)) - 0.5) * 0.8) * cell; vec3 c = sat(src(ctr / res), 1.45) * 1.05;
    float r = cell * (0.5 + 0.3 * hash(id + 3.0)); float a = 1.0 - smoothstep(r - 1.0, r, length(fc - ctr)); col = mix(col, c, a); }
  gl_FragColor = vec4(finish(col), 1.0); }`;
const CHALK = `void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res; vec3 c = src(vUv); float l = lum(c);
  float e = max(dEdge(vUv, px * 1.3, 0.03), cEdge(vUv, px, 0.35));
  vec3 board = vec3(0.11, 0.16, 0.14) * (0.85 + 0.3 * fbm(fc * 0.008));
  float hatch = step(0.62, fract((fc.x + fc.y) * 0.16 + noise(fc * 0.04) * 2.0)) * smoothstep(0.35, 0.95, l) * 0.45;
  float ch = clamp((e * 0.95 + hatch) * (0.65 + 0.6 * noise(fc * 0.85)), 0.0, 1.0);
  vec3 cc = mix(vec3(0.95, 0.95, 0.92), sat(c, 0.7) * 1.35, 0.45);
  vec3 o = mix(board, cc, ch); o += (noise(fc * 0.07) - 0.5) * 0.03;
  gl_FragColor = vec4(finish(o), 1.0); }`;
const DUO = `uniform vec3 cA; uniform vec3 cB; uniform vec3 cC;
void main(){ vec2 fc = vUv * res; vec3 c = src(vUv); float l = smoothstep(0.08, 0.92, lum(c));
  vec2 g = mat2(0.707, -0.707, 0.707, 0.707) * fc / 4.0; float dt = 1.0 - smoothstep(0.25, 0.4, length(fract(g) - 0.5) - (0.5 - l) * 0.45);
  vec3 o = l < 0.5 ? mix(cA, cB, l * 2.0) : mix(cB, cC, (l - 0.5) * 2.0); o = mix(o, o * 0.82, dt * 0.35);
  gl_FragColor = vec4(finish(o), 1.0); }`;
const SUMI = `void main(){ vec2 px = 1.0 / res; vec2 fc = vUv * res; vec3 c = src(vUv); float l = lum(c);
  float e = max(dEdge(vUv, px * 1.4, 0.03), cEdge(vUv, px * 1.2, 0.4));
  vec3 paper = vec3(0.95, 0.93, 0.87) * (0.94 + 0.06 * fbm(fc * 0.25));
  float wash = floor(smoothstep(0.9, 0.15, l) * 4.0 + 0.5) / 4.0; wash = clamp(wash * 0.75 + (fbm(fc * 0.015 + 3.0) - 0.5) * 0.18, 0.0, 1.0);
  float green = smoothstep(0.02, 0.1, c.g - max(c.r, c.b)); vec3 ink = mix(vec3(0.09, 0.09, 0.11), vec3(0.2, 0.28, 0.24), green * 0.6);
  vec3 o = mix(paper, ink, clamp(wash * 0.8 + e * 0.95, 0.0, 1.0));
  vec2 q = vUv - vec2(0.93, 0.12); q.x *= res.x / res.y; float seal = step(max(abs(q.x), abs(q.y)), 0.028) * (0.75 + 0.25 * noise(fc * 0.6));
  o = mix(o, vec3(0.75, 0.13, 0.1), seal);
  gl_FragColor = vec4(o, 1.0); }`;
const STITCH = `void main(){ vec2 fc = vUv * res; float cell = 8.0; vec2 id = floor(fc / cell); vec2 f = fract(fc / cell) - 0.5;
  vec3 c = src((id + 0.5) * cell / res); c = floor(sat(c, 1.25) * 6.0 + 0.5) / 6.0;
  float d1 = abs(f.x - f.y), d2 = abs(f.x + f.y); float st = (1.0 - smoothstep(0.1, 0.18, min(d1, d2))) * step(max(abs(f.x), abs(f.y)), 0.42);
  vec3 fabric = vec3(0.94, 0.91, 0.83) * (0.9 + 0.1 * step(0.5, fract(fc.x * 0.25)) * step(0.5, fract(fc.y * 0.25)));
  float shade = 0.78 + 0.3 * (1.0 - min(d1, d2) * 2.5);
  vec3 o = mix(fabric, c * shade, st);
  gl_FragColor = vec4(finish(o), 1.0); }`;
const GLASS = `vec2 h2(vec2 p){ return vec2(hash(p), hash(p + 17.3)); }
void main(){ vec2 fc = vUv * res; float sc = 30.0; vec2 g = fc / sc, ip = floor(g); float md = 8.0, md2 = 8.0; vec2 best = ip;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 o = vec2(float(i), float(j)); vec2 pnt = h2(ip + o); vec2 r = o + pnt - fract(g); float d = dot(r, r);
    if (d < md){ md2 = md; md = d; best = ip + o + pnt; } else if (d < md2) md2 = d; }
  float edge = smoothstep(0.02, 0.1, sqrt(md2) - sqrt(md));
  vec3 c = sat(src(clamp(best * sc / res, 0.0, 1.0)), 1.6) * 1.15; c *= 0.82 + 0.35 * noise(fc * 0.04); c += pow(max(0.0, 1.0 - md), 3.0) * 0.12;
  vec3 o = mix(vec3(0.04, 0.04, 0.05), c, edge);
  gl_FragColor = vec4(finish(o), 1.0); }`;
const IR = `void main(){ vec3 c = tone(bloomAdd(texture2D(tDiffuse, vUv).rgb)); float l = lum(c);
  float veg = smoothstep(0.0, 0.07, c.g - max(c.r, c.b)); float skyb = step(0.99999, rawD(vUv)) * smoothstep(0.0, 0.12, c.b - c.r);
  vec3 o = vec3(l); o = mix(o, vec3(0.98, 0.92, 0.95) * (0.75 + 0.45 * l), veg); o = mix(o, vec3(0.04, 0.05, 0.09) + l * 0.12, skyb);
  o = mix(o, o * vec3(1.04, 0.96, 1.02), 0.6);
  gl_FragColor = vec4(finish(o), 1.0); }`;

// Höhenlinien und Kartenfarben für die topografische Karte (am Gelände-Shader)
function topoSetup(W) {
  const m = W.terrain.material, prev = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    prev(sh);
    sh.fragmentShader = sh.fragmentShader.replace('vec4 diffuseColor = vec4( fieldCol(), opacity );', `vec3 fcol = fieldCol();
      float hgt = vWp.y; float band = floor(hgt / 25.0); vec3 tint = mix(vec3(0.45, 0.62, 0.32), vec3(0.72, 0.55, 0.3), clamp(band / 8.0 + 0.5, 0.0, 1.0));
      fcol = mix(fcol, tint, 0.7); fcol = mix(fcol, vec3(0.2, 0.38, 0.18), vForest * 0.6);
      float fw = fwidth(hgt); float cl = 1.0 - smoothstep(fw * 0.8, fw * 2.2, abs(fract(hgt / 5.0 + 0.5) - 0.5) * 5.0);
      float cm = 1.0 - smoothstep(fw * 1.2, fw * 3.2, abs(fract(hgt / 25.0 + 0.5) - 0.5) * 25.0);
      fcol = mix(fcol, vec3(0.22, 0.1, 0.03), max(cl * 0.55, cm * 0.9));
      vec4 diffuseColor = vec4( fcol, opacity );`);
  };
  m.needsUpdate = true;
}

export const LOOKS20 = [
  {
    id: 'gold', name: 'Goldene Stunde', aufwand: 'gering',
    idea: 'Tiefe Sonne kurz vor Sonnenuntergang: lange Schatten über den Feldern, warmes Gegenlicht mit Lichtstrahlen, leuchtende Ränder an Bäumen und Fahrerin.',
    why: 'Die schönste Stunde des Tages als Dauerzustand: Jede Etappe sieht aus wie ein Werbefilm, und der Blick nach vorn in die Sonne zieht automatisch weiter.',
    sky: { zen: 0x4a6aa8, hor: 0xffb070, sunC: 0xffa860, cover: 0.3, sunGlow: 1.4 }, sun: { elev: 7, az: 15, c: 0xffb070, i: 3.2 }, hemi: 0.45, hemiGround: 0x6a4a30, fog: 0.0011,
    cam: { back: 7.5, up: 1.8, side: 1.8, ahead: 16, lookUp: 1.6, stiff: 2.5 }, grade: { exp: 1.05, sat: 1.15, tint: [1.05, 0.98, 0.9], bloom: 1.2, rays: 1.3, vig: 0.7 },
  },
  {
    id: 'nord', name: 'Nordischer Sommer', aufwand: 'gering',
    idea: 'Skandinavisches Licht: kühle, klare Luft, gedeckte Farben, rote Holzhäuser mit weißen Ecken, weite Felder mit Dunst am Horizont.',
    why: 'Ruhig und weit, ohne Reizüberflutung: ideal, um eine Stunde gleichmäßig zu treten. Die rot leuchtenden Häuser setzen kleine Ankerpunkte, auf die man zufährt.',
    pal: { wall: [0x9a2e24, 0x8a2a22, 0xf2f0ea, 0xa8382a], roof: [0x2e3236, 0x3a3e42, 0x24282c], shutter: 0xf2f0ea, foliage: [0x4a6a42, 0x5a7a4a, 0x3a5a3a], frame: 0xffffff },
    fields: { cMeadow: 0x6a8a5a, cMeadow2: 0x5a7a4a, cRape: 0xc8c060, cWheat: 0xb8a878, cPlow: 0x6a5a4a, cCorn: 0x4a6a40 },
    sky: { zen: 0x6a8ab8, hor: 0xd8e2ea, sunC: 0xfff4e0, cover: 0.45 }, sun: { elev: 22, az: -60, c: 0xfff4e6, i: 2.2 }, hemi: 0.9, fog: 0.0016,
    grade: { exp: 1.05, sat: 0.82, con: 1.05, tint: [0.96, 1.0, 1.04], bloom: 0.3, vig: 0.4 },
  },
  {
    id: 'med', name: 'Mediterraner Sommer', aufwand: 'gering',
    idea: 'Gleißendes Mittagslicht, tiefblauer Himmel, weiße und ockerfarbene Häuser mit Terrakottadächern, goldgelbe, trockene Felder und dunkle, schlanke Nadelbäume.',
    why: 'Fühlt sich nach Urlaub an: Wer im Winter im Keller trainiert, fährt hier durch den Süden. Das hebt die Laune und macht Lust auf die nächste Etappe.',
    pal: { wall: [0xfaf6ee, 0xf0d8a8, 0xe8c890, 0xfaf0e0], roof: [0xc8602e, 0xb8562a, 0xd87040], shutter: 0x2a6a9a, foliage: [0x5a7a3a, 0x6a8a42, 0x4a6a32], conifer: [0x1e3a22, 0x24402a] },
    fields: { cMeadow: 0xa8a050, cMeadow2: 0x98904a, cRape: 0xd8b040, cWheat: 0xe0c070, cPlow: 0xa07050, cCorn: 0x7a8a3a, cVerge: 0xb0a060 },
    sky: { zen: 0x1a4ea8, hor: 0x8ab8e8, sunC: 0xffffff, cover: 0.08 }, sun: { elev: 60, az: -20, c: 0xfffaf0, i: 3.4 }, hemi: 0.6, fog: 0.0007,
    grade: { exp: 1.0, sat: 1.25, con: 1.12, tint: [1.03, 1.0, 0.96], bloom: 0.4, vig: 0.45 },
  },
  {
    id: 'herbst', name: 'Herbstgold', aufwand: 'gering',
    idea: 'Indian Summer in Mitteleuropa: Laub in Orange, Rot und Gold, abgeerntete Stoppelfelder, flache Nachmittagssonne und fallende Blätter.',
    why: 'Fallendes Laub und wechselnde Farben geben jeder Minute Bewegung. Im Spiel könnten die Jahreszeiten mit dem Trainingsjahr mitwandern.',
    pal: { foliage: [0xd2691e, 0xe0a030, 0xb03a1e, 0xc8822a, 0x9a6a2a], conifer: [0x2a4a2e, 0x33553a] },
    fields: { cMeadow: 0x8a8a4a, cMeadow2: 0x7a7a3a, cRape: 0xb8903a, cWheat: 0xc8a868, cPlow: 0x6a4a30, cCorn: 0x8a7a3a, cForest: 0x5a3a1e, cVerge: 0x8a7a40 },
    sky: { zen: 0x5a7ab0, hor: 0xf0c898, sunC: 0xffc080, cover: 0.35 }, sun: { elev: 16, az: 30, c: 0xffc890, i: 2.8 }, hemi: 0.6, fog: 0.0014,
    particles: { kind: 'leaf', color: 0xd87a2a, count: 900 }, grade: { exp: 1.05, sat: 1.18, tint: [1.04, 0.98, 0.92], bloom: 0.6, rays: 0.5 },
  },
  {
    id: 'winter', name: 'Winterreise', aufwand: 'mittel',
    idea: 'Verschneite Landschaft unter blassem Winterhimmel: weiße Felder und Dächer, dunkle Tannen, kahle Laubbäume mit Raureif, leiser Schneefall.',
    why: 'Wenn draußen Winter ist, fährt man hier mitten hinein, aber warm im Wohnzimmer. Der Schneefall beruhigt, und jedes warm erleuchtete Fenster wird zum Ziel.',
    pal: { roof: [0xf4f6f8, 0xe8ecf0], foliage: [0xd8dee4, 0xc8d0d8, 0xe4e8ec], conifer: [0x2a3a30, 0x32443a], wall: [0xf2ead8, 0xe8d8c0, 0x9a3a2a] },
    fields: { cMeadow: 0xf4f6f8, cMeadow2: 0xe8ecf0, cRape: 0xeef2f4, cWheat: 0xf0f2f4, cPlow: 0xdde2e8, cCorn: 0xe8ecf0, cForest: 0xc8d0d4, cVerge: 0xe4e8ec, cRock: 0x8a8e94 },
    sky: { zen: 0x8aa0bc, hor: 0xe8eef4, sunC: 0xfff0e0, cover: 0.6 }, sun: { elev: 12, az: -30, c: 0xffeedd, i: 1.8 }, hemi: 1.0, hemiSky: 0xc8d8f0, fog: 0.0022,
    particles: { kind: 'snow', color: 0xffffff, count: 2200 }, grade: { exp: 0.95, sat: 0.9, tint: [0.97, 1.0, 1.05], bloom: 0.4, vig: 0.45 },
  },
  {
    id: 'bluete', name: 'Kirschblüte', aufwand: 'gering',
    idea: 'Frühling in voller Blüte: rosa und weiße Baumkronen, leuchtend grüne Wiesen, ein weicher Frühlingshimmel und Blütenblätter, die über die Straße treiben.',
    why: 'Blütenregen und frisches Grün sind pure Belohnung fürs Auge. Ideal für Saisonereignisse: Im Frühjahr blüht die Reisewelt auf, und man will dabei sein.',
    pal: { foliage: [0xf4b6c8, 0xf8c8d8, 0xe89ab4, 0xfde0ea, 0x7aa84a], conifer: [0x3a5a3a] },
    fields: { cMeadow: 0x7ab84a, cMeadow2: 0x6aa842, cRape: 0xf0d830, cWheat: 0x9ac858, cPlow: 0x8a6a4a, cCorn: 0x6aa040, cVerge: 0x88c058 },
    sky: { zen: 0x7aa8e0, hor: 0xf4e4ea, sunC: 0xfff4ea, cover: 0.3 }, sun: { elev: 35, az: -40, c: 0xfff6ee, i: 2.5 }, hemi: 0.9, hemiSky: 0xf0e0f0, fog: 0.0012,
    particles: { kind: 'petal', color: 0xf8c0d4, count: 1200 }, grade: { exp: 1.08, sat: 1.12, tint: [1.03, 0.99, 1.02], bloom: 0.7, vig: 0.4 },
  },
  {
    id: 'nebelwald', name: 'Nebelwald', aufwand: 'mittel',
    idea: 'Mystischer Morgen: dichter Nebel zwischen den Bäumen, Sonnenstrahlen, die durch den Dunst fallen, gedämpfte Grüntöne und nur Umrisse in der Ferne.',
    why: 'Die Welt zeigt sich erst beim Näherkommen. Das weckt Neugier auf das, was als Nächstes aus dem Nebel auftaucht, ein ruhiger, fast meditativer Sog.',
    pal: { foliage: [0x3a5a3a, 0x4a6a42, 0x2a4a32] },
    sky: { zen: 0x9aa8a8, hor: 0xd8dcd0, sunC: 0xfff0c8, cover: 0.4, sunGlow: 1.6 }, sun: { elev: 14, az: 5, c: 0xfff0d0, i: 2.2 }, hemi: 0.8, fog: 0.02, fogC: 0xcfd4c8,
    grade: { exp: 1.0, sat: 0.75, tint: [0.98, 1.02, 0.98], bloom: 0.8, rays: 2.2, vig: 0.6 },
  },
  {
    id: 'anime', name: 'Sommer-Anime', aufwand: 'mittel',
    idea: 'Ein heller Sommertag im Zeichentrickfilm-Stil: knallblauer Himmel mit großen, weißen Wolkenbergen, klare Farbflächen mit zwei Licht- und Schattenstufen, leuchtendes Grün.',
    why: 'Wirkt wie ein Ferientag aus der Kindheit. Die klaren Formen bleiben auch nach Stunden angenehm zu sehen, und der Himmel ist ständig in Bewegung.',
    toon: 3, sky: { zen: 0x1a64d8, hor: 0x9ad0f8, sunC: 0xffffff, cover: 0.45, cloudC: 0xffffff }, sun: { elev: 40, az: -50, c: 0xffffff, i: 2.6 }, hemi: 1.1, hemiSky: 0x9ac0ff,
    fields: { cMeadow: 0x5ab83a, cMeadow2: 0x4aa832, cVerge: 0x6ac040, cForest: 0x2a6a2a }, pal: { foliage: [0x3a9a3a, 0x4aaa3a, 0x2a8a3a] }, fog: 0.0006,
    grade: { exp: 1.05, sat: 1.3, con: 1.05, bloom: 0.8, vig: 0.3, grain: 0.0 },
  },
  {
    id: 'ps1', name: '90er-Konsole', aufwand: 'gering',
    idea: 'Wie ein Rennspiel auf einer Spielkonsole der 90er: grobe Auflösung, wenige Farbstufen mit Rastermuster, kurze Sichtweite mit Nebel.',
    why: 'Nostalgie für alle, die damals gezockt haben. Die grobe Optik schont den Rechner, und Highscores, Bestzeiten und Sammelobjekte passen perfekt dazu.',
    pixelScale: 0.3, post: PS1, fog: 0.006, sky: { zen: 0x3a5ac8, hor: 0xa8b8d8, sunC: 0xffffff, cover: 0.3 }, sun: { elev: 40, az: -30, i: 2.4 }, hemi: 0.9,
    grade: { exp: 1.05, sat: 1.25, con: 1.05, grain: 0.0, vig: 0.2, bloom: 0.0 },
  },
  {
    id: 'koda', name: 'Diafilm 1970', aufwand: 'gering',
    idea: 'Farben wie auf alten Urlaubsdias: satte Rot- und Blautöne, warmer Stich, leuchtende Lichthöfe um helle Stellen und feines Filmkorn.',
    why: 'Jede Etappe sieht aus wie eine Erinnerung an einen Sommer der 70er. Gut zum Sammeln: Am Etappenende entsteht ein Dia für die eigene Diashow.',
    sky: { zen: 0x2a5ab0, hor: 0xc8d8e0, sunC: 0xfff0d0, cover: 0.3 }, sun: { elev: 30, az: -50, i: 2.8 }, hemi: 0.7, fog: 0.001,
    post: KODA, grade: { exp: 1.0, sat: 1.3, con: 1.12, tint: [1.04, 0.98, 0.9], grain: 0.06, vig: 0.8 },
  },
  {
    id: 'sw', name: 'Schwarzweißfilm', aufwand: 'gering',
    idea: 'Klassischer Schwarzweißfilm mit kräftigem Kontrast, tiefen Schatten, Filmkorn und gelegentlichen Kratzern, wie eine alte Wochenschau von einer Radrundfahrt.',
    why: 'Zeitlos und edel: Die Fahrt wirkt wie ein Stück Radsportgeschichte. Passt zu Etappen mit Geschichte und historischen Info-Tafeln.',
    sky: { zen: 0x3a5a90, hor: 0xc8d0d8, sunC: 0xffffff, cover: 0.5 }, sun: { elev: 28, az: -45, i: 3.0 }, hemi: 0.55, fog: 0.0012,
    post: BW, grade: { exp: 1.05, con: 1.1, grain: 0.0, vig: 1.0, bloom: 0.5 },
  },
  {
    id: 'oel', name: 'Impressionismus', aufwand: 'mittel',
    idea: 'Die Landschaft als Ölgemälde: Farben verlaufen zu weichen Flächen, Pinselstriche folgen einer Richtung, Details lösen sich in Licht und Farbe auf.',
    why: 'Man fährt durch ein Museum, das sich bewegt. Am Etappenende kann das Bild als Gemälde in eine eigene Galerie wandern.',
    sky: { zen: 0x4a7ac0, hor: 0xf0e0c0, sunC: 0xfff0d0, cover: 0.45 }, sun: { elev: 25, az: -30, c: 0xfff0d8, i: 2.6 }, hemi: 0.8, fog: 0.0012,
    post: OIL, grade: { exp: 1.05, sat: 1.15, grain: 0.0, vig: 0.4 },
  },
  {
    id: 'punkt', name: 'Pointillismus', aufwand: 'mittel',
    idea: 'Die ganze Welt aus kleinen, leuchtenden Farbtupfern auf hellem Grund, wie ein Gemälde aus lauter Punkten, das sich beim Fahren ständig neu zusammensetzt.',
    why: 'Ein ruhiges Flimmern, das nie langweilig wird. Ungewöhnlich genug, dass man es Freunden zeigen will.',
    sky: { zen: 0x4a80d0, hor: 0xe0e8f0, sunC: 0xffffff, cover: 0.3 }, sun: { elev: 35, az: -40, i: 2.6 }, hemi: 0.8, fog: 0.0012,
    post: POINT, grade: { exp: 1.1, sat: 1.2, grain: 0.0, vig: 0.3, bloom: 0.0 },
  },
  {
    id: 'kreide', name: 'Kreidetafel', aufwand: 'gering',
    idea: 'Die Strecke wird mit Kreide auf eine dunkelgrüne Schultafel gezeichnet: helle Umrisse, Schraffuren für Licht, Farbkreide für Dächer, Trikots und Felder.',
    why: 'Passt zu Lern- und Info-Momenten: Info-Tafeln und Geschichte der Orte erscheinen wie an der Tafel erklärt. Ein ruhiger, einzigartiger Look.',
    sky: { zen: 0x3a6ab0, hor: 0xc8d8e0, sunC: 0xffffff, cover: 0.3 }, sun: { elev: 35, az: -40, i: 2.6 }, hemi: 0.8, fog: 0.0012,
    post: CHALK, grade: { exp: 1.05, sat: 1.0, grain: 0.0, vig: 0.5, bloom: 0.0 },
  },
  {
    id: 'duo', name: 'Duoton-Plakat', aufwand: 'gering',
    idea: 'Grafisch reduziert auf drei Farben von Nachtblau über Koralle bis Creme, mit feinem Rasterpunkt. Wirkt wie ein modernes Sportplakat.',
    why: 'Eine klare Markenoptik für WHATZZZ UP?: wiedererkennbar in Screenshots und auf Social Media. Die Farbwelt kann je Region wechseln.',
    sky: { zen: 0x3a6ab0, hor: 0xd8e0e8, sunC: 0xffffff, cover: 0.35 }, sun: { elev: 25, az: -40, i: 2.8 }, hemi: 0.6, fog: 0.0012,
    post: DUO, uniforms: { cA: new THREE.Vector3(0.07, 0.09, 0.24), cB: new THREE.Vector3(0.93, 0.36, 0.36), cC: new THREE.Vector3(0.99, 0.93, 0.82) }, grade: { exp: 1.05, con: 1.1, grain: 0.02, vig: 0.3, bloom: 0.0 },
  },
  {
    id: 'sumi', name: 'Tuschmalerei', aufwand: 'mittel',
    idea: 'Ostasiatische Tuschmalerei: graue Lavuren in wenigen Stufen, kräftige Pinselkonturen, viel leeres Papier und ein roter Siegelstempel in der Ecke.',
    why: 'Sehr ruhig und konzentriert, passend zur meditativen Grundlagenfahrt. Pro Etappe entsteht ein Rollbild mit eigenem Stempel.',
    sky: { zen: 0x6a8ab0, hor: 0xe0e4e8, sunC: 0xffffff, cover: 0.4 }, sun: { elev: 30, az: -40, i: 2.4 }, hemi: 0.9, fog: 0.0025, fogC: 0xe8e8e4,
    post: SUMI, grade: { exp: 1.05, grain: 0.0, vig: 0.0, bloom: 0.0 },
  },
  {
    id: 'topo', name: 'Lebende Landkarte', aufwand: 'mittel',
    idea: 'Die Welt als Wanderkarte: Höhenlinien auf dem Gelände, Höhenstufen in Kartenfarben von Grün nach Braun, schräge Vogelperspektive.',
    why: 'Man sieht ständig, wo es hoch und runter geht, und kann die nächste Steigung lesen. Ideal für Kartenfans und zum Planen der Kräfte.',
    setup: W => topoSetup(W), hedges: 0, detail: 0.3,
    pal: { roof: [0xc0503a, 0xa84430], foliage: [0x5a8a4a, 0x4a7a42] },
    sky: { zen: 0x6a9ad0, hor: 0xe8eef0, sunC: 0xffffff, cover: 0.2 }, sun: { elev: 50, az: -30, i: 2.4 }, hemi: 1.0, fog: 0.0006,
    cam: { back: 32, up: 22, side: 8, ahead: 30, lookUp: 0, stiff: 1.5 }, fov: 40, grade: { exp: 1.05, sat: 0.95, tint: [1.02, 1.0, 0.96], grain: 0.0, vig: 0.3, bloom: 0.0 },
  },
  {
    id: 'stich', name: 'Kreuzstich', aufwand: 'gering',
    idea: 'Die Landschaft als Stickbild: Jeder Bildpunkt ist ein kleines Kreuz aus Garn auf hellem Leinen, mit wenigen Garnfarben.',
    why: 'Gemütlich und überraschend. Gesammelte Etappen könnten als Stickmuster-Sammlung im Profil hängen, ein schöner Gesprächsanlass.',
    sky: { zen: 0x3a7ad0, hor: 0xd8e8f0, sunC: 0xffffff, cover: 0.3 }, sun: { elev: 35, az: -40, i: 2.6 }, hemi: 0.8, fog: 0.0012,
    post: STITCH, grade: { exp: 1.05, sat: 1.15, grain: 0.0, vig: 0.3, bloom: 0.0 },
  },
  {
    id: 'glas', name: 'Bleiglasfenster', aufwand: 'mittel',
    idea: 'Die Fahrt durch ein Kirchenfenster gesehen: leuchtende Glasstücke in satten Farben, dunkle Bleistege dazwischen, Licht scheint durch das Glas.',
    why: 'Prächtig und festlich, besonders in Orten mit Kirchen. Gut als besonderer Belohnungsmodus, etwa für eine abgeschlossene Etappe.',
    sky: { zen: 0x2a5ac0, hor: 0xd0e0f0, sunC: 0xffffff, cover: 0.3 }, sun: { elev: 35, az: -40, i: 2.8 }, hemi: 0.8, fog: 0.0012,
    post: GLASS, grade: { exp: 1.1, sat: 1.2, grain: 0.0, vig: 0.6, bloom: 0.0 },
  },
  {
    id: 'ir', name: 'Infrarot-Foto', aufwand: 'gering',
    idea: 'Wie Infrarotfotografie: Bäume und Wiesen leuchten fast weiß mit rosa Schimmer, der Himmel wird tiefdunkel, Straßen und Häuser bleiben grau.',
    why: 'Eine vertraute Landschaft wird plötzlich fremd und traumhaft. Das macht neugierig auf jede neue Ecke der Strecke.',
    sky: { zen: 0x2a5ac0, hor: 0xb8d0f0, sunC: 0xffffff, cover: 0.25 }, sun: { elev: 40, az: -40, i: 2.8 }, hemi: 0.7, fog: 0.0009,
    post: IR, grade: { exp: 1.05, sat: 1.0, con: 1.08, grain: 0.035, vig: 0.6, bloom: 0.5 },
  },
];
export { buildLook };
