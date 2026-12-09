// Antigrav-Renner fuer den Raumfahrt-Modus. Ruempfe sind frei geformte Flaechen (Querschnitte entlang der Laenge, weich interpoliert),
// zweifarbig lackiert ueber Vertexfarben; dazu Kanzel, Seitenkaesten mit Lufteinlass, Triebwerke mit Gluehring, Leitwerk, Lichter.
// Vier Bauformen, Farbe frei. Nase zeigt nach -z.
const T = THREE;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;

// Querschnitt: z (Laengsposition), w (halbe Breite), t (Hoehe ueber der Mitte), b (Tiefe darunter), y (Mitte), n (Kantigkeit: 2 rund, 5 kastig)
const S4 = (z, w, t, b, y, n) => ({ z, w, t, b, y: y || 0, n: n || 2.6 });
function cat(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
function sample(secs, u) {
  const n = secs.length - 1, f = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i;
  const a = secs[Math.max(0, i - 1)], b = secs[i], c = secs[i + 1], d = secs[Math.min(n, i + 2)], o = {};
  for (const k of ['z', 'w', 't', 'b', 'y', 'n']) o[k] = cat(a[k], b[k], c[k], d[k], t);
  o.w = Math.max(0.001, o.w); o.t = Math.max(0.001, o.t); o.b = Math.max(0.001, o.b); return o;
}
// paint(u, a, x, y) -> Farbe je Punkt (u: 0 Nase .. 1 Heck, a: Winkel um den Rumpf)
function loft(secs, opts) {
  opts = opts || {}; const NU = opts.nu || 56, NA = opts.na || 40, pos = [], col = [], uv = [], idx = [], c = new T.Color();
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, s = sample(secs, u);
    for (let k = 0; k <= NA; k++) {
      const a = k / NA * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 2 / s.n;
      const x = s.w * Math.sign(ca) * Math.pow(Math.abs(ca), e), y = s.y + (sa >= 0 ? s.t : s.b) * Math.sign(sa) * Math.pow(Math.abs(sa), e);
      pos.push(x, y, s.z); uv.push(k / NA, u);
      if (opts.paint) { c.set(opts.paint(u, a, x, y, s)); col.push(c.r, c.g, c.b); }
    }
  }
  for (let i = 0; i < NU; i++) for (let k = 0; k < NA; k++) { const p = i * (NA + 1) + k, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (opts.paint) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // Naht schliessen: Normalen der ersten und letzten Spalte mitteln
  const nr = g.attributes.normal;
  for (let i = 0; i <= NU; i++) { const p = i * (NA + 1), q = p + NA; const x = nr.getX(p) + nr.getX(q), y = nr.getY(p) + nr.getY(q), z = nr.getZ(p) + nr.getZ(q), l = Math.hypot(x, y, z) || 1; nr.setXYZ(p, x / l, y / l, z / l); nr.setXYZ(q, x / l, y / l, z / l); }
  return g;
}
function plate(pts, th, vertical) {
  const sh = new T.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: th * 0.5, bevelSize: th * 0.7, bevelSegments: 4, curveSegments: 8 });
  g.translate(0, 0, -th / 2);
  if (vertical) g.rotateY(-Math.PI / 2); else g.rotateX(Math.PI / 2);     // vertical: Umriss (z, y); sonst (x, z)
  return g;
}

// Zehn Familien (Rumpf-Querschnitte von der Nase bei z negativ zum Heck). base = Fahrzeugtyp des Spiels, von dem Fahrwerte und
// Motorkennlinie kommen (die Balance bleibt damit unveraendert).
const FAMILIES = [
  { id: 'pfeil', base: 'pfeil', hull: [S4(-2.9, 0.03, 0.03, 0.03, 0.02), S4(-2.3, 0.2, 0.1, 0.08, 0.04, 3), S4(-1.3, 0.42, 0.2, 0.14, 0.08, 3.2), S4(-0.2, 0.58, 0.34, 0.2, 0.12, 3.2), S4(0.9, 0.62, 0.36, 0.22, 0.14, 3.6), S4(1.8, 0.5, 0.3, 0.2, 0.16, 4), S4(2.2, 0.4, 0.24, 0.18, 0.16, 4)],
    can: [-1.25, 0.25, 0.34, 0.36], pod: { x: 0.92, z0: -0.5, z1: 2.3, w: 0.3, h: 0.24 }, eng: 0.2, tail: 'fin', nose: 'single' },
  { id: 'manta', base: 'gleiter', hull: [S4(-2.5, 0.05, 0.03, 0.03, 0), S4(-1.9, 0.5, 0.1, 0.07, 0.02, 3), S4(-0.9, 0.95, 0.2, 0.12, 0.06, 2.8), S4(0.2, 1.15, 0.3, 0.16, 0.1, 2.8), S4(1.2, 1.0, 0.3, 0.18, 0.12, 3.4), S4(1.9, 0.72, 0.24, 0.16, 0.14, 4), S4(2.15, 0.6, 0.2, 0.14, 0.14, 4)],
    can: [-0.95, 0.45, 0.36, 0.36], pod: null, eng: 0.24, tail: 'twin', nose: 'single' },
  { id: 'falke', base: 'blitz', hull: [S4(-1.6, 0.05, 0.04, 0.04, 0.1), S4(-1.1, 0.3, 0.18, 0.12, 0.12, 3), S4(-0.3, 0.5, 0.36, 0.2, 0.14, 3), S4(0.8, 0.56, 0.38, 0.22, 0.14, 3.4), S4(1.7, 0.46, 0.3, 0.2, 0.16, 4), S4(2.1, 0.36, 0.24, 0.18, 0.16, 4)],
    can: [-0.9, 0.5, 0.33, 0.36], pod: { x: 1.05, z0: -2.7, z1: 2.0, w: 0.24, h: 0.2 }, eng: 0.18, tail: 'spoiler', nose: 'prongs' },
  { id: 'titan', base: 'koloss', hull: [S4(-2.4, 0.08, 0.05, 0.05, 0.04), S4(-1.8, 0.45, 0.18, 0.12, 0.08, 3.6), S4(-0.8, 0.7, 0.34, 0.2, 0.12, 4), S4(0.3, 0.8, 0.44, 0.24, 0.14, 4), S4(1.3, 0.8, 0.44, 0.26, 0.16, 4.5), S4(2.0, 0.7, 0.38, 0.24, 0.16, 5), S4(2.3, 0.62, 0.32, 0.22, 0.16, 5)],
    can: [-1.0, 0.35, 0.42, 0.38], pod: { x: 1.12, z0: 0.0, z1: 2.5, w: 0.36, h: 0.3 }, eng: 0.26, tail: 'spoiler', nose: 'single' },
  { id: 'nadel', base: 'pfeil', hull: [S4(-3.4, 0.02, 0.02, 0.02, 0.06), S4(-2.6, 0.14, 0.09, 0.08, 0.08, 2.4), S4(-1.2, 0.3, 0.2, 0.15, 0.1, 2.4), S4(0.2, 0.42, 0.32, 0.2, 0.12, 2.6), S4(1.3, 0.46, 0.34, 0.22, 0.14, 3), S4(2.1, 0.44, 0.32, 0.22, 0.16, 3.4), S4(2.5, 0.4, 0.3, 0.22, 0.16, 3.4)],
    can: [-1.0, 0.3, 0.26, 0.36], pod: null, eng: 0.3, engines: 1, tail: 'twin', nose: 'single', wing: { x: 1.25, z: 1.2, c: 0.9, sw: 0.7 } },
  { id: 'delta', base: 'gleiter', hull: [S4(-2.6, 0.04, 0.03, 0.03, 0.02), S4(-1.8, 0.36, 0.1, 0.07, 0.04, 3), S4(-0.6, 0.86, 0.2, 0.1, 0.06, 3), S4(0.6, 1.36, 0.26, 0.12, 0.08, 3), S4(1.5, 1.6, 0.24, 0.12, 0.1, 3.6), S4(2.0, 1.5, 0.18, 0.1, 0.1, 4)],
    can: [-1.1, 0.42, 0.34, 0.36], pod: null, eng: 0.22, engines: 3, tail: 'twin', nose: 'single' },
  { id: 'kapsel', base: 'wattbuggy', hull: [S4(-1.7, 0.06, 0.05, 0.05, 0.14), S4(-1.3, 0.4, 0.26, 0.18, 0.16, 2.2), S4(-0.5, 0.66, 0.44, 0.26, 0.18, 2.2), S4(0.4, 0.72, 0.48, 0.28, 0.18, 2.4), S4(1.2, 0.6, 0.4, 0.26, 0.18, 2.8), S4(1.7, 0.44, 0.3, 0.22, 0.18, 3.2)],
    can: [-1.0, 0.42, 0.46, 0.4], pod: { x: 0.98, z0: 0.1, z1: 2.0, w: 0.28, h: 0.26 }, eng: 0.2, tail: 'fin', nose: 'single' },
  { id: 'zwilling', base: 'gipfel', hull: [S4(-1.5, 0.04, 0.04, 0.04, 0.14), S4(-1.0, 0.28, 0.2, 0.12, 0.16, 3), S4(-0.2, 0.42, 0.36, 0.18, 0.18, 3), S4(0.8, 0.44, 0.36, 0.2, 0.18, 3.4), S4(1.6, 0.34, 0.26, 0.18, 0.18, 4)],
    can: [-0.85, 0.42, 0.3, 0.36], pod: { x: 0.95, z0: -2.4, z1: 2.3, w: 0.3, h: 0.26 }, eng: 0.18, tail: 'spoiler', nose: 'single' },
  { id: 'hammer', base: 'koloss', hull: [S4(-2.0, 0.5, 0.12, 0.1, 0.08, 5), S4(-1.6, 0.74, 0.26, 0.18, 0.1, 5), S4(-0.6, 0.82, 0.4, 0.22, 0.12, 5), S4(0.6, 0.86, 0.46, 0.26, 0.14, 5), S4(1.6, 0.84, 0.44, 0.26, 0.16, 5), S4(2.2, 0.76, 0.36, 0.24, 0.16, 5)],
    can: [-1.15, 0.36, 0.44, 0.36], pod: null, eng: 0.24, engines: 3, tail: 'spoiler', nose: 'single' },
  { id: 'libelle', base: 'blitz', hull: [S4(-2.2, 0.03, 0.03, 0.03, 0.1), S4(-1.6, 0.2, 0.14, 0.1, 0.12, 2.6), S4(-0.6, 0.38, 0.3, 0.16, 0.14, 2.6), S4(0.5, 0.44, 0.32, 0.18, 0.14, 3), S4(1.5, 0.36, 0.26, 0.18, 0.16, 3.4), S4(2.0, 0.28, 0.2, 0.16, 0.16, 3.4)],
    can: [-1.0, 0.4, 0.28, 0.36], pod: { x: 1.15, z0: -1.3, z1: 0.9, w: 0.2, h: 0.18 }, eng: 0.2, engines: 1, tail: 'fin', nose: 'prongs' },
];
// Fuenf Ausfuehrungen je Familie: Grundform, Langstrecke (schlank, lang), GT (breit, grosse Triebwerke, Spoiler), Rallye (kurz, Doppelleitwerk, Ausleger), Spezial
const VARIANTS = [
  { tag: '', L: 1, w: 1, h: 1 },
  { tag: 'LS', L: 1.14, w: 0.9, h: 0.94, tail: 'fin', scheme: 1 },
  { tag: 'GT', L: 1.0, w: 1.12, h: 1.0, tail: 'spoiler', eng: 1.25, scheme: 2 },
  { tag: 'R', L: 0.9, w: 1.04, h: 1.08, tail: 'twin', nose: 'prongs', scheme: 1 },
  { tag: 'X', L: 1.06, w: 1.0, h: 1.12, engines: 3, wing: true, scheme: 2 },
];
const NAMES = ['Pfeil', 'Komet', 'Nova', 'Sirius', 'Orion', 'Manta', 'Rochen', 'Wega', 'Lyra', 'Zephyr', 'Falke', 'Habicht', 'Bussard', 'Milan', 'Sperber', 'Titan', 'Atlas', 'Goliath', 'Mammut', 'Koloss II',
  'Nadel', 'Lanze', 'Speer', 'Dorn', 'Stachel', 'Delta', 'Segler', 'Drachen', 'Schwinge', 'Rochade', 'Kapsel', 'Perle', 'Murmel', 'Tropfen', 'Kiesel', 'Zwilling', 'Kastor', 'Pollux', 'Gemini', 'Tandem',
  'Hammer', 'Amboss', 'Ramme', 'Bulle', 'Büffel', 'Libelle', 'Hornisse', 'Wespe', 'Mücke', 'Grille'];
const PALETTE = [0x35d8ff, 0xff9a1f, 0xff3ea5, 0xc6ff3d, 0xb070ff, 0xffe14a, 0xff4d4d, 0x46d36b, 0xf3f0ff, 0x2f6bff];
export const SHIPS = [];
FAMILIES.forEach((F, fi) => VARIANTS.forEach((V, vi) => {
  const hull = F.hull.map(q => S4(q.z * V.L, q.w * V.w, q.t * V.h, q.b, q.y, q.n));
  const pod = F.pod ? { x: F.pod.x * V.w, z0: F.pod.z0 * V.L, z1: F.pod.z1 * V.L, w: F.pod.w * (V.eng || 1), h: F.pod.h * (V.eng || 1) } : null;
  SHIPS.push({ id: F.id + (V.tag ? '-' + V.tag.toLowerCase() : ''), name: NAMES[fi * 5 + vi], family: F.id, tag: V.tag, base: F.base, hull, pod,
    can: [F.can[0] * V.L, F.can[1], F.can[2] * V.w, F.can[3]], eng: F.eng * (V.eng || 1), engines: V.engines || F.engines || 2,
    tail: V.tail || F.tail, nose: V.nose || F.nose, wing: F.wing || (V.wing && !F.pod ? { x: 1.2 * V.w, z: 0.9, c: 0.8, sw: 0.5 } : null),
    scheme: V.scheme || 0, color: PALETTE[(fi + vi * 3) % PALETTE.length] });
}));
export const AVATARS = ['Pilotin', 'Alien', 'Roboter', 'Katze'];

const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

export class Ship {
  constructor(kind, color, opts) {
    const S = this.S = SHIPS[kind % SHIPS.length]; opts = opts || {};
    const col = new T.Color(color), white = new T.Color(opts.police ? 0xf4f6fa : 0xe8ebf1), dark = new T.Color(0x15171d), accent = col.clone().lerp(new T.Color(0xffffff), 0.25);
    const M = {
      paint: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.55, envMapIntensity: 1.35 }),
      dark: new T.MeshStandardMaterial({ color: 0x15171d, roughness: 0.42, metalness: 0.9, envMapIntensity: 1.1 }),
      metal: new T.MeshStandardMaterial({ color: 0xaab2c0, roughness: 0.22, metalness: 1, envMapIntensity: 1.4 }),
      glass: new T.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.03, metalness: 0.6, envMapIntensity: 2.2, transparent: true, opacity: 0.3, depthWrite: false }),
      solid: new T.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.55, envMapIntensity: 1.3 }),
      glow: new T.MeshBasicMaterial({ color: accent }), jet: new T.MeshBasicMaterial({ color: 0xa8ecff }),
      head: new T.MeshBasicMaterial({ color: 0xfff4d8 }), tailL: new T.MeshBasicMaterial({ color: 0xff3030 }),
    };
    // Namen fuer den Export als GLB (das Spiel faerbt Materialien, die mit "akzent" beginnen, in der Spielerfarbe)
    const NAMES_M = { paint: 'lack', dark: 'dunkel', metal: 'metall', glass: 'glas', solid: 'akzent', glow: 'licht_akzent', jet: 'licht_duese', head: 'licht_scheinwerfer', tailL: 'licht_rueck' };
    for (const k in M) M[k].name = NAMES_M[k];
    this.paintCols = { akzent: col, weiss: white, dunkel: dark, akzent_hell: accent };
    this.root = new T.Group(); this.hull = new T.Group(); this.root.add(this.hull);
    const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; this.hull.add(m); return m; };
    // Lackierung: Oberseite Farbe mit hellem Mittelstreifen, Flanke hell, Unterseite dunkel, feine Akzentlinie an der Kante
    const paint = (u, a, x, y, s) => {
      const sa = Math.sin(a), rel = Math.abs(x) / s.w;
      if (sa < -0.35) return dark;
      if (sa < 0.12) return Math.abs(sa + 0.1) < 0.06 ? accent : white;
      if (opts.plain) return col;                 // fuer den Export: einfarbige Oberseite, Farbkanten liegen sauber auf den Netzlinien
      if (opts.police && u > 0.45 && u < 0.62) return white;
      if (S.scheme === 0) return rel < 0.16 && u > 0.08 ? white : col;                       // Mittelstreifen
      if (S.scheme === 1) return (u > 0.3 && Math.abs(rel - 0.55 - (u - 0.3) * 0.4) < 0.09) ? white : col;   // Seitenkeil
      return u < 0.34 ? white : (u < 0.37 ? accent : col);                                  // helle Nase
    };
    const H = S.hull, z0 = H[0].z, z1 = H[H.length - 1].z, L = z1 - z0;
    add(loft(H, { paint }), M.paint);
    // Heckabschluss mit Triebwerken
    const last = H[H.length - 1];
    add(loft([S4(z1 - 0.02, last.w, last.t, last.b, last.y, last.n), S4(z1 + 0.1, last.w * 0.92, last.t * 0.9, last.b * 0.9, last.y, last.n), S4(z1 + 0.14, 0.01, 0.01, 0.01, last.y)], { nu: 8 }), M.dark);
    this.flames = [];
    const engine = (x, y, z, r) => {
      const noz = add(new T.CylinderGeometry(r, r * 0.86, 0.34, 28, 1, true).rotateX(Math.PI / 2), M.metal, x, y, z + 0.12); noz.material.side = T.DoubleSide;
      add(new T.TorusGeometry(r, r * 0.12, 10, 32), M.dark, x, y, z + 0.29);
      add(new T.TorusGeometry(r * 0.8, r * 0.07, 8, 32), M.glow, x, y, z + 0.2);
      add(new T.CircleGeometry(r * 0.78, 28), M.jet, x, y, z + 0.1);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, v = add(new T.BoxGeometry(0.02, r * 0.5, 0.2), M.dark, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, z + 0.16); v.rotation.z = a - Math.PI / 2; }
      // Duesenfeuer in drei Schichten: heisser Kern, Flamme, weicher Schein; dazu Druckknoten (Machsche Scheiben)
      const fg = new T.Group(); fg.position.set(x, y, z + 0.3); fg.userData.fx = true; this.hull.add(fg); this.nozzles = (this.nozzles || []).concat([[x, y, z + 0.3]]);
      const cone = (rr, col, op) => { const m = new T.Mesh(new T.ConeGeometry(rr, 1, 24, 8, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); fg.add(m); return m; };
      const outer = cone(r * 0.95, 0xff7a20, 0.32), mid = cone(r * 0.7, 0xffc060, 0.5), core = cone(r * 0.36, 0xeaf6ff, 0.9);
      const knots = [0, 1, 2].map(k => { const d = new T.Mesh(new T.SphereGeometry(r * 0.3, 10, 8), new T.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); d.scale.set(1, 1, 0.45); fg.add(d); return d; });
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffa050, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); fg.add(halo);
      this.flames.push({ outer, mid, core, knots, halo, r });
    };
    // Kanzel: flach in den Rumpf eingelassen, mit Rahmen
    const [cz, cl, cw, ch] = S.can, hs = u => sample(H, (u - z0) / L);
    const cs = [0, 0.18, 0.45, 0.75, 1].map(f => { const z = cz + f * cl * 3.2, h = hs(z), k = Math.sin(Math.pow(f, 0.8) * Math.PI); return S4(z, Math.max(0.02, cw * (0.25 + 0.75 * k)), Math.max(0.02, ch * k), 0.06, h.y + h.t - 0.05 * k, 2.2); });
    this.pilot(opts.avatar == null ? kind % 4 : opts.avatar, col, cz + cl * 3.2 * 0.5, hs(cz + cl * 3.2 * 0.5).y + hs(cz + cl * 3.2 * 0.5).t - 0.06);
    const gl = add(loft(cs, { nu: 28, na: 28 }), M.glass); gl.renderOrder = 3; gl.castShadow = false;
    const fr = cs.map(s => S4(s.z, s.w + 0.035, 0.03, 0.03, s.y + 0.01, 2.2)); add(loft(fr, { nu: 28, na: 16 }), M.dark);
    // Seitenkaesten oder Ausleger
    if (S.pod) {
      const P = S.pod;
      for (const sd of [-1, 1]) {
        const ps = [S4(P.z0, 0.03, 0.03, 0.03, 0.06), S4(lerp(P.z0, P.z1, 0.12), P.w * 0.7, P.h * 0.75, P.h * 0.7, 0.08, 3.5), S4(lerp(P.z0, P.z1, 0.5), P.w, P.h, P.h * 0.85, 0.1, 4), S4(lerp(P.z0, P.z1, 0.9), P.w * 0.92, P.h * 0.95, P.h * 0.85, 0.12, 4), S4(P.z1, P.w * 0.8, P.h * 0.85, P.h * 0.75, 0.12, 4)];
        const pm = add(loft(ps, { na: 28, paint: (u, a) => Math.sin(a) < -0.3 ? dark : (u > 0.55 && u < 0.62) ? accent : Math.sin(a) > 0.55 ? col : white }), M.paint, sd * P.x, 0, 0);
        engine(sd * P.x, 0.12, P.z1, Math.min(P.w, P.h) * 0.78);
        // Steg zum Rumpf (geschwungene Flaeche)
        const zm = lerp(P.z0, P.z1, 0.62), hw = hs(zm).w;
        add(plate([[sd * hw * 0.8, zm - 0.75], [sd * (P.x - P.w * 0.6), zm - 0.45], [sd * (P.x - P.w * 0.6), zm + 0.55], [sd * hw * 0.8, zm + 0.7]], 0.07), M.solid, 0, 0.1, 0);
        add(new T.BoxGeometry(P.w * 1.1, 0.02, 0.5), M.dark, sd * P.x, 0.1 + P.h * 0.93, lerp(P.z0, P.z1, 0.35));   // Kuehlrippenfeld
      }
    }
    {
      const n = S.pod ? (S.engines === 3 ? 1 : 0) : S.engines, r = Math.min(S.eng, last.t * 0.75, n > 1 ? last.w / n * 0.8 : last.w * 0.8);
      for (let k = 0; k < n; k++) engine(n === 1 ? 0 : (k - (n - 1) / 2) * (last.w * 1.5 / n), last.y + 0.03, z1 + 0.02, r);
    }
    // Stummelfluegel (Familien ohne Seitenkaesten)
    if (S.wing) for (const sd of [-1, 1]) { const Wg = S.wing, hw = hs(Wg.z).w; add(plate([[sd * hw * 0.8, Wg.z - Wg.c / 2], [sd * Wg.x, Wg.z + Wg.sw - Wg.c * 0.25], [sd * (Wg.x + 0.12), Wg.z + Wg.sw + Wg.c * 0.2], [sd * hw * 0.8, Wg.z + Wg.c / 2]], 0.06), M.solid, 0, 0.1, 0); add(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: sd < 0 ? 0xff4040 : 0x40ff70 }), sd * (Wg.x + 0.1), 0.12, Wg.z + Wg.sw); }
    // Nase: Ausleger (Falke) mit Querfluegel
    if (S.nose === 'prongs') add(plate([[-1.05, -2.3], [1.05, -2.3], [1.05, -2.05], [0.2, -1.35], [-0.2, -1.35], [-1.05, -2.05]], 0.05), M.solid, 0, 0.1, 0);
    // Leitwerk
    const zt = z1 - 0.95;
    if (S.tail === 'fin') add(plate([[zt, 0], [zt + 1.05, 0], [zt + 1.25, 0.72], [zt + 0.85, 0.72]], 0.05, true), M.solid, 0, last.y + last.t * 0.7, 0);
    else if (S.tail === 'twin') for (const sd of [-1, 1]) { const f = add(plate([[zt, 0], [zt + 0.9, 0], [zt + 1.1, 0.55], [zt + 0.75, 0.55]], 0.05, true), M.solid, sd * 0.62, last.y + last.t * 0.6, 0); f.rotation.z = -sd * 0.35; }
    else {
      const wsp = (S.pod ? S.pod.x : 0.7) + 0.1, y = last.y + last.t + 0.42;
      add(plate([[-wsp, zt + 0.55], [wsp, zt + 0.55], [wsp + 0.08, zt + 1.0], [-wsp - 0.08, zt + 1.0]], 0.045), M.solid, 0, y, 0);
      for (const sd of [-1, 1]) { add(plate([[zt + 0.5, -0.5], [zt + 0.9, -0.5], [zt + 1.0, 0.04], [zt + 0.7, 0.04]], 0.04, true), M.dark, sd * wsp * 0.55, y, 0); add(plate([[zt + 0.5, -0.12], [zt + 1.05, -0.12], [zt + 1.05, 0.12], [zt + 0.5, 0.12]], 0.03, true), M.solid, sd * (wsp + 0.06), y, 0); }
    }
    // Lichter: Scheinwerfer vorn, Rueckleuchten, Positionslichter
    const hn = hs(z0 + 0.55);
    for (const sd of [-1, 1]) {
      add(new T.SphereGeometry(0.045, 10, 8), M.head, sd * hn.w * 0.7, hn.y + 0.02, z0 + 0.55).scale.set(1.6, 0.6, 1);
      add(new T.BoxGeometry(0.18, 0.035, 0.03), M.tailL, sd * last.w * 0.72, last.y + last.t * 0.55, z1 + 0.11);
      add(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: sd < 0 ? 0xff4040 : 0x40ff70 }), sd * (S.pod ? S.pod.x + S.pod.w : hs(0.5).w), 0.12, S.pod ? lerp(S.pod.z0, S.pod.z1, 0.5) : 0.5);
    }
    // Antigrav-Platten unter dem Rumpf
    for (const zz of [z0 + L * 0.3, z0 + L * 0.7]) { const p = add(new T.CylinderGeometry(0.26, 0.3, 0.05, 24), M.dark, 0, hs(zz).y - hs(zz).b - 0.01, zz); p.castShadow = false; add(new T.TorusGeometry(0.2, 0.018, 6, 28).rotateX(Math.PI / 2), M.glow, 0, hs(zz).y - hs(zz).b - 0.04, zz); }
    // Polizei: Blaulichtbalken
    this.blue = [];
    if (opts.police) { const y = hs(0.4).y + hs(0.4).t + 0.08; add(new T.BoxGeometry(0.9, 0.06, 0.16), M.dark, 0, y, 0.4); for (const sd of [-1, 1]) { const b = add(new T.BoxGeometry(0.36, 0.09, 0.14), new T.MeshBasicMaterial({ color: sd < 0 ? 0x2a6cff : 0xff2a3a }), sd * 0.24, y + 0.06, 0.4); this.blue.push(b); } }
    this.width = (S.pod ? S.pod.x + S.pod.w : hs(0.3).w) * 2;
    this.under = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTex, color: col.clone().lerp(new T.Color(0x9fe8ff), 0.5), transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }));
    this.under.userData.fx = true; this.dims = { z0, z1, half: this.width / 2 };
    this.under.scale.set(this.width * 1.25, 1, L * 1.15); this.under.position.set(0, 0.06, (z0 + z1) / 2); this.root.add(this.under);
    this.bubble = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshBasicMaterial({ color: 0x58e8ff, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false }));
    this.bubble.scale.set(this.width * 0.62 + 0.5, 1.3, L * 0.62); this.bubble.visible = false; this.bubble.userData.fx = true; this.hull.add(this.bubble);
    this.lines = [];
    if (opts.lines) for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(new T.BoxGeometry(0.025, 0.025, 3), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      const a = Math.random() * Math.PI * 2, r = 2.6 + Math.random() * 3.4; m.userData = { x: Math.cos(a) * r, y: 0.6 + Math.abs(Math.sin(a)) * r * 0.7, z: -10 + Math.random() * 24 }; this.root.add(m); this.lines.push(m);
    }
    this.t = Math.random() * 10; this.roll = 0; this.pitch = 0; this.boost = 0; this.lift = 0; this.burn = 0;
  }
  // Fahrer in der Kanzel: 0 Pilotin/Pilot mit Helm, 1 Alien, 2 Roboter, 3 Katze mit Ohrenhelm
  pilot(kind, col, z, y) {
    const g = new T.Group(); g.name = 'Pilot'; g.position.set(0, y, z); this.hull.add(g);
    const suit = new T.MeshStandardMaterial({ color: 0x2a2f3c, roughness: 0.6, metalness: 0.2 }), shell = new T.MeshStandardMaterial({ color: col.clone().lerp(new T.Color(0xffffff), 0.15), roughness: 0.25, metalness: 0.4, envMapIntensity: 1.4 });
    const visor = new T.MeshStandardMaterial({ color: 0x0a0c12, roughness: 0.05, metalness: 0.9, envMapIntensity: 2.4 });
    const torso = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), suit); torso.scale.set(1.15, 0.8, 0.9); torso.position.y = 0.02; g.add(torso);
    const head = new T.Group(); head.position.y = 0.2; g.add(head); this.head = head;
    if (kind === 1) {
      const skin = new T.MeshStandardMaterial({ color: 0x6fe07a, roughness: 0.5, metalness: 0 });
      const h = new T.Mesh(new T.SphereGeometry(0.13, 20, 16), skin); h.scale.set(1, 1.2, 0.95); head.add(h);
      for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(0.05, 12, 10), visor); e.scale.set(0.8, 1.3, 0.5); e.position.set(s * 0.055, 0.02, -0.1); e.rotation.z = s * 0.5; head.add(e); const an = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.09, 5), skin); an.position.set(s * 0.05, 0.19, 0); head.add(an); const tip = new T.Mesh(new T.SphereGeometry(0.016, 8, 6), new T.MeshBasicMaterial({ color: 0xc6ff3d })); tip.position.set(s * 0.05, 0.24, 0); head.add(tip); }
    } else if (kind === 2) {
      const h = new T.Mesh(new T.BoxGeometry(0.2, 0.17, 0.19), new T.MeshStandardMaterial({ color: 0xb8c0cc, roughness: 0.25, metalness: 0.95, envMapIntensity: 1.5 })); head.add(h);
      const eye = new T.Mesh(new T.BoxGeometry(0.16, 0.035, 0.02), new T.MeshBasicMaterial({ color: 0x58e8ff })); eye.position.set(0, 0.02, -0.1); head.add(eye);
      const an = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.1, 5), suit); an.position.y = 0.13; head.add(an); const tip = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: 0xff4040 })); tip.position.y = 0.19; head.add(tip);
    } else {
      const h = new T.Mesh(new T.SphereGeometry(0.135, 20, 16), shell); head.add(h);
      const v = new T.Mesh(new T.SphereGeometry(0.137, 20, 12, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.32, Math.PI * 0.26), visor); head.add(v);
      const st = new T.Mesh(new T.TorusGeometry(0.136, 0.012, 6, 24, Math.PI), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); st.rotation.y = Math.PI / 2; head.add(st);
      if (kind === 3) for (const s of [-1, 1]) { const ear = new T.Mesh(new T.ConeGeometry(0.045, 0.09, 4), shell); ear.position.set(s * 0.075, 0.13, 0.01); ear.rotation.z = -s * 0.25; head.add(ear); }
    }
  }
  // Durchscheinend machen (beim Durchfahren anderer Fahrzeuge); Effekte und Kanzelglas behalten ihre eigene Deckkraft
  setOpacity(a) {
    if (!this.fadeMats) { const set = new Set(); this.hull.traverse(o => { let p = o, fx = false; while (p && p !== this.hull) { if (p.userData.fx) fx = true; p = p.parent; } if (o.isMesh && !fx && o.material.name !== 'glas') set.add(o.material); }); this.fadeMats = [...set]; this.fadeA = 1; }
    if (Math.abs(a - this.fadeA) < 0.01) return; this.fadeA = a; const tr = a < 0.98;
    for (const m of this.fadeMats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? a : 1; m.depthWrite = !tr || a > 0.6; }
  }
  update(st, dt) {
    this.t += dt; const k = 1 - Math.exp(-6 * dt);
    this.roll += (clamp(-st.alat * 0.024, -0.42, 0.42) - this.roll) * k;
    this.pitch += (clamp(-st.ax * 0.012, -0.08, 0.08) - this.pitch) * k;
    this.boost += ((st.boost ? 1 : 0) - this.boost) * (1 - Math.exp(-(st.boost ? 9 : 3) * dt));
    this.hull.position.y = 0.62 + Math.sin(this.t * 2.1) * 0.04 + this.lift;
    this.hull.rotation.set(this.pitch, 0, this.roll);
    if (this.head) this.head.rotation.set(0, clamp(st.alat * 0.03, -0.5, 0.5), -this.roll * 0.6);
    const thr = clamp(st.v / 30, 0, 1.4);
    // Feuer waechst mit der Beschleunigung (und dem Boost); im gleichmaessigen Lauf bleibt nur eine kleine blaue Flamme
    this.burn += (clamp(Math.max(st.ax, 0) / 4.5, 0, 1) - this.burn) * (1 - Math.exp(-(st.ax > 0.3 ? 10 : 4) * dt));
    const fire = clamp(this.burn + this.boost * 0.9, 0, 1.6);
    this.flames.forEach((f, i) => {
      const fl = 0.9 + 0.1 * Math.sin(this.t * 61 + i * 2.1) + 0.06 * Math.sin(this.t * 173 + i), len = (0.18 + thr * 0.35 + fire * 2.6) * fl, wd = 1 + fire * 0.55;
      f.outer.scale.set(wd * 1.15, wd * 1.15, len * 1.15); f.mid.scale.set(wd, wd, len * 0.8); f.core.scale.set(1, 1, len * 0.5);
      f.outer.material.opacity = 0.05 + 0.4 * Math.min(1, fire); f.mid.material.opacity = 0.12 + 0.5 * Math.min(1, fire);
      f.mid.material.color.setHex(fire > 0.15 ? 0xffc060 : 0x58b8ff); f.core.material.color.setHex(fire > 0.15 ? 0xfff4e0 : 0xbfe8ff);
      f.knots.forEach((kn, k) => { kn.visible = fire > 0.25; kn.position.z = len * (0.16 + k * 0.17) + 0.02 * Math.sin(this.t * 40 + k); const s2 = (1 - k * 0.22) * (0.8 + 0.2 * Math.sin(this.t * 90 + k * 3)); kn.scale.set(s2, s2, 0.45 * s2); kn.material.opacity = 0.75 * Math.min(1, fire); });
      f.halo.scale.setScalar(f.r * (2.2 + fire * 5) * fl); f.halo.position.z = len * 0.2; f.halo.material.opacity = 0.2 + 0.5 * Math.min(1, fire); f.halo.material.color.setHex(fire > 0.15 ? 0xffa050 : 0x58b8ff);
    });
    this.under.material.opacity = 0.32 + 0.12 * Math.sin(this.t * 3) + this.boost * 0.25;
    this.bubble.visible = !!st.shield; if (st.shield) this.bubble.material.opacity = 0.13 + 0.06 * Math.sin(this.t * 6);
    if (this.blue.length) { const on = Math.floor(this.t * 6) % 2; this.blue[0].visible = !st.siren || on === 0; this.blue[1].visible = !st.siren || on === 1; }
    for (const m of this.lines) { const u = m.userData; u.z += st.v * dt * 1.3; if (u.z > 14) u.z = -12; m.position.set(u.x, u.y, u.z); m.material.color.setHex(st.sog ? 0x58e8ff : 0xffffff); m.material.opacity = clamp((st.v - 28) / 26, 0, 1) * 0.16 + this.boost * 0.35 + (st.sog ? 0.18 : 0); }
  }
}
export { loft, S4, plate };
