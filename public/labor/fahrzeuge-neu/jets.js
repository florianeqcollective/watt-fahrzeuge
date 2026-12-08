// 12 Düsenjets auf Rädern: Rumpf als Drehkörper mit Lackierung, Glaskanzel mit Rahmen, Tragflächen aus Grundriss mit Profilstärke,
// Leitwerke, Lufteinlässe, Düsen mit Glut und Flamme, Fahrwerk mit Federbeinen.
import { V, TAU, paint, matte, metal, rubber, plastic, glass, glow, leather, carbon, canvasTex, put, mesh, boxR, pipe, rod, spring, profile, lathe, wheel, halo, headlamp, strip } from './teile.js';
const T = window.THREE;

// Rumpf mit Lackierung: u läuft um den Rumpf (0,5 = oben), v von der Spitze zum Heck
function fuselage(prof, base, paintFn, o = {}) {
  const tex = paintFn ? canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#' + new T.Color(base).getHexString(); x.fillRect(0, 0, w, h); paintFn(x, w, h); }) : null;
  const m = lathe(prof, new T.MeshPhysicalMaterial({ color: tex ? 0xffffff : base, map: tex, metalness: o.metal ?? 0.4, roughness: o.rough ?? 0.28, clearcoat: 1, clearcoatRoughness: 0.05 }), 48);
  if (o.flat) m.scale.y = o.flat; return m;
}
// Tragfläche aus Grundriss: pts = [[x, z], …] (Spannweite x, z wie im Fahrzeug), Dicke th
function wing(pts, th, mat, o = {}) {
  const s = new T.Shape(); s.moveTo(pts[0][0], -pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], -p[1]));
  const geo = new T.ExtrudeGeometry(s, { depth: th * 0.4, bevelEnabled: true, bevelThickness: th * 0.3, bevelSize: Math.min(th * 0.9, 0.04), bevelSegments: 4, curveSegments: 8 });
  geo.translate(0, 0, -th * 0.2); geo.rotateX(-Math.PI / 2); const m = mesh(geo, mat); if (o.y != null) m.position.y = o.y; return m;
}
const mirrorX = pts => pts.map(p => [-p[0], p[1]]).reverse();
const sym = half => half.concat(mirrorX(half));
// Düse mit Glut und flackernder Flamme; blickt nach +z
function nozzle(g, x, y, z, r, len, c = 0xff8a2a, flames) {
  put(g, lathe([[-len, r * 1.05], [-len * 0.2, r * 1.0], [0, r * 0.82], [0.02, r * 0.8]], metal(0x6a6e78, 0.3)), x, y, z);
  const inner = lathe([[0.01, r * 0.78], [-len * 0.5, r * 0.5], [-len * 0.6, 0.001]], new T.MeshStandardMaterial({ color: 0x2a1a10, emissive: c, emissiveIntensity: 1.2, side: T.DoubleSide })); put(g, inner, x, y, z);
  const fl = mesh(new T.ConeGeometry(r * 0.7, r * 5, 20, 1, true).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); fl.geometry.translate(0, 0, r * 2.5); put(g, fl, x, y, z + 0.02);
  const core = mesh(new T.ConeGeometry(r * 0.4, r * 2.6, 16, 1, true).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); core.geometry.translate(0, 0, r * 1.3); put(g, core, x, y, z + 0.02);
  put(g, halo(c, r * 7, 0.5), x, y, z + r * 0.8); if (flames) flames.push(fl, core); return fl;
}
// Fahrwerksbein mit Rad
function gear(g, x, z, top, r, W, o = {}) { const wv = wheel({ r, w: o.w ?? r * 0.45, rim: o.rim ?? 'sechs', rimC: o.rimC ?? 0xd8dde6, tread: o.tread ?? 'slick', sidewall: 0.6 }); put(g, wv, x, r, z);
  g.add(rod(V(x + (o.side ?? 0.08) * Math.sign(x || 1), r, z), V(x * 0.8, top, z - 0.04), 0.022, metal(0xb8bec8, 0.25))); g.add(rod(V(x + (o.side ?? 0.08) * Math.sign(x || 1), r + 0.04, z), V(x + (o.side ?? 0.08) * Math.sign(x || 1), r + 0.16, z - 0.02), 0.032, metal(0x8a8e98, 0.3))); if (W) W.push(wv); return wv; }
function canopy(g, y, z, l, w, h, frameM, tint = 0x3a5a7a) { const c = mesh(new T.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), glass(tint, 0.45)); c.scale.set(w, h, l); put(g, c, 0, y, z);
  g.add(pipe(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return V(0, y + Math.sin(a) * h, z - Math.cos(a) * l); }), 0.012, frameM, 24)); return c; }
const stripe = (cols, at) => (x, w, h) => cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, h * (at[i] ?? at[0] + i * 0.04), w, h * 0.025); });
const topBand = (c, u0 = 0.44, u1 = 0.56) => (x, w, h) => { x.fillStyle = c; x.fillRect(w * u0, 0, w * (u1 - u0), h); };
const all = (...f) => (...a) => f.forEach(k => k(...a));
const roundel = (c) => canvasTex(64, 64, (x) => { c.forEach((k, i) => { x.fillStyle = k; x.beginPath(); x.arc(32, 32, 30 - i * 10, 0, TAU); x.fill(); }); });
function decal(g, tex, s, x, y, z, rx, ry) { put(g, mesh(new T.PlaneGeometry(s, s), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4 })), x, y, z, rx, ry, 0); }

export const JETS = [
  { name: 'Nadel', d: 'Langer, nadelspitzer Rumpf in Silber mit rotem Band, kleine Deltaflügel, Kanzel weit hinten, eine große Düse mit Flamme und drei Fahrwerksbeine.', build() {
    const g = new T.Group(), fl = [];
    g.add(put(new T.Group(), fuselage([[-1.7, 0.0], [-1.3, 0.12], [-0.6, 0.26], [0.4, 0.3], [1.1, 0.27], [1.3, 0.24]], 0xc8ccd4, all(topBand('#c8102e', 0.47, 0.53), stripe(['#c8102e'], [0.3])), { metal: 0.85, rough: 0.2 }), 0, 0.6, 0));
    canopy(g, 0.78, 0.15, 0.45, 0.17, 0.2, metal(0x2a2a30, 0.3)); g.add(wing(sym([[0.25, -0.1], [1.0, 0.75], [1.0, 0.98], [0.25, 0.98]]), 0.05, paint(0xc8ccd4, { metalness: 0.8 }), { y: 0.52 }));
    g.add(profile([[0.75, 0.82], [1.12, 1.4], [1.28, 1.42], [1.28, 0.82]], 0.05, [paint(0xc8102e), paint(0xc8102e)], { bevel: 0.02, sharp: true }));
    nozzle(g, 0, 0.6, 1.3, 0.2, 0.3, 0xff8a2a, fl); gear(g, 0, -1.0, 0.45, 0.16); gear(g, -0.55, 0.55, 0.48, 0.2); gear(g, 0.55, 0.55, 0.48, 0.2);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Delta', d: 'Großer Deltaflügel in Weiß mit orangefarbenen Kanten, Lufteinlässe an den Seiten, Seitenleitwerk mit Streifen, Kanzel mit Goldtönung und zwei Düsen.', build() {
    const g = new T.Group(), fl = [], wm = paint(0xf4f4f6);
    g.add(put(new T.Group(), fuselage([[-1.5, 0.0], [-1.1, 0.16], [-0.4, 0.3], [0.6, 0.32], [1.2, 0.28]], 0xf4f4f6, stripe(['#ff6a1f', '#ff6a1f'], [0.35, 0.4]), { flat: 0.8 }), 0, 0.62, 0));
    canopy(g, 0.78, -0.55, 0.42, 0.18, 0.2, metal(0x2a2a30, 0.3), 0xc8a040);
    g.add(wing(sym([[0.2, -0.6], [1.35, 1.05], [1.3, 1.15], [0.2, 1.15]]), 0.06, wm, { y: 0.54 }));
    for (const s of [-1, 1]) { put(g, boxR(0.04, 0.03, 1.4, glow(0xff6a1f, 1.5), 0.01), s * 0.78, 0.56, 0.24, 0, -s * 0.8, 0); put(g, lathe([[0, 0.14], [0.6, 0.13], [0.62, 0.0]], plastic(0x2a2a30)), s * 0.32, 0.6, -0.5); put(g, mesh(new T.CircleGeometry(0.12, 20), plastic(0x0a0a0e)), s * 0.32, 0.6, -0.505, 0, Math.PI, 0); }
    g.add(profile([[0.55, 0.86], [1.05, 1.55], [1.2, 1.55], [1.2, 0.86]], 0.06, [paint(0xff6a1f), wm], { bevel: 0.02, sharp: true }));
    for (const s of [-1, 1]) nozzle(g, s * 0.13, 0.6, 1.2, 0.13, 0.25, 0xff8a2a, fl); gear(g, 0, -0.9, 0.45, 0.16); gear(g, -0.6, 0.45, 0.5, 0.2); gear(g, 0.6, 0.45, 0.5, 0.2);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Doppelrumpf', d: 'Mittlere Gondel mit Kanzel und zwei Leitwerksträgern, dazwischen das Höhenleitwerk; zwei Triebwerke in Gondeln, Lackierung in Petrol und Sand.', build() {
    const g = new T.Group(), fl = [], pt = paint(0x0f6a74), sd = paint(0xd8c8a0);
    g.add(put(new T.Group(), fuselage([[-1.2, 0.0], [-0.9, 0.2], [-0.3, 0.32], [0.4, 0.3], [0.7, 0.18]], 0xd8c8a0, topBand('#0f6a74', 0.4, 0.6)), 0, 0.68, -0.2));
    canopy(g, 0.86, -0.55, 0.42, 0.2, 0.22, metal(0x2a2a30, 0.3));
    g.add(wing(sym([[0.2, -0.3], [1.5, -0.15], [1.5, 0.2], [0.2, 0.3]]), 0.06, sd, { y: 0.66 }));
    for (const s of [-1, 1]) { g.add(put(new T.Group(), fuselage([[-0.6, 0.0], [-0.4, 0.1], [0.4, 0.11], [1.6, 0.07], [1.7, 0.0]], 0x0f6a74), s * 0.85, 0.68, 0.0)); g.add(profile([[1.35, 0.72], [1.55, 1.28], [1.7, 1.28], [1.72, 0.72]], 0.05, [pt, pt], { bevel: 0.02, sharp: true })).position.x = s * 0.85;
      put(g, lathe([[-0.4, 0.15], [-0.3, 0.17], [0.3, 0.16], [0.4, 0.13]], sd), s * 0.42, 0.85, 0.1); nozzle(g, s * 0.42, 0.85, 0.5, 0.11, 0.15, 0xff8a2a, fl); }
    g.add(wing([[-0.9, 1.4], [0.9, 1.4], [0.9, 1.62], [-0.9, 1.62]], 0.04, pt, { y: 1.22 }));
    gear(g, 0, -1.0, 0.5, 0.15); gear(g, -0.85, 0.2, 0.55, 0.19); gear(g, 0.85, 0.2, 0.55, 0.19);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Retro-Rakete', d: 'Raketenjet der 50er: Chrom mit roter Spitze und Flossen, Bullauge, runde Glaskuppel, drei Flossen mit Rädern an den Spitzen und eine große Glutdüse.', build() {
    const g = new T.Group(), fl = [], rd = paint(0xd8202a);
    g.add(put(new T.Group(), fuselage([[-1.3, 0.0], [-1.1, 0.16], [-0.7, 0.34], [0.0, 0.42], [0.7, 0.38], [1.0, 0.3], [1.05, 0.26]], 0xd8dce4, (x, w, h) => { x.fillStyle = '#d8202a'; x.fillRect(0, 0, w, h * 0.2); x.fillStyle = '#16161c'; x.fillRect(0, h * 0.2, w, h * 0.015); }, { metal: 0.55, rough: 0.18 }), 0, 0.78, 0));
    canopy(g, 1.0, -0.42, 0.34, 0.26, 0.28, metal(0xdfe4ec, 0.1), 0x9ad0f0);
    for (const s of [-1, 1]) { put(g, mesh(new T.TorusGeometry(0.09, 0.02, 10, 24), metal(0xdfe4ec, 0.1)), s * 0.41, 0.82, 0.1, 0, Math.PI / 2, 0); put(g, mesh(new T.CircleGeometry(0.08, 20), glass(0x9ad0f0, 0.6)), s * 0.415, 0.82, 0.1, 0, s * Math.PI / 2, 0); }
    for (const a of [-0.5, 0.5, Math.PI]) { const f = new T.Group(); f.rotation.z = a + Math.PI; f.position.set(0, 0.78, 0); f.add(profile([[0.2, 0.3], [0.72, 0.62], [1.05, 0.66], [0.95, 0.3]], 0.05, [rd, rd], { bevel: 0.02 })); g.add(f); }
    for (const s of [-1, 1]) gear(g, s * 0.55, 0.9, 0.3, 0.15, null, { tread: 'weisswand', rim: 'scheibe', rimC: 0xd8202a }); gear(g, 0, -0.75, 0.42, 0.15, null, { tread: 'weisswand', rim: 'scheibe', rimC: 0xd8202a });
    nozzle(g, 0, 0.78, 1.06, 0.22, 0.2, 0xff8a2a, fl); return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Vorwärtspfeil', d: 'Nach vorn gepfeilte Tragflächen mit Entenflügeln an der Nase, Rumpf in Graphit mit gelben Kanten, zwei schräge Seitenleitwerke und eine Schubdüse.', build() {
    const g = new T.Group(), fl = [], gr = paint(0x3a3e46), ye = paint(0xffd21f);
    g.add(put(new T.Group(), fuselage([[-1.6, 0.0], [-1.2, 0.15], [-0.5, 0.28], [0.5, 0.3], [1.2, 0.24]], 0x3a3e46, all(stripe(['#ffd21f'], [0.2]), topBand('#2a2e36', 0.3, 0.7)), { flat: 0.85 }), 0, 0.64, 0));
    canopy(g, 0.82, -0.6, 0.42, 0.17, 0.2, metal(0x2a2a30, 0.3), 0xc8a040);
    g.add(wing(sym([[0.25, 0.65], [1.45, 0.05], [1.45, 0.3], [0.25, 1.0]]), 0.05, gr, { y: 0.58 })); g.add(wing(sym([[0.2, -1.05], [0.6, -0.95], [0.6, -0.82], [0.2, -0.78]]), 0.03, ye, { y: 0.66 }));
    for (const s of [-1, 1]) { const f = profile([[0.7, 0.8], [1.0, 1.3], [1.15, 1.3], [1.2, 0.8]], 0.04, [gr, gr], { bevel: 0.015, sharp: true }); f.position.x = s * 0.22; f.rotation.z = -s * 0.35; g.add(f); put(g, boxR(0.02, 0.02, 1.25, glow(0xffd21f, 1.5), 0.008), s * 0.86, 0.6, 0.35, 0, s * 0.5, 0); }
    nozzle(g, 0, 0.64, 1.2, 0.2, 0.25, 0xff8a2a, fl); gear(g, 0, -1.0, 0.45, 0.16); gear(g, -0.55, 0.55, 0.48, 0.2); gear(g, 0.55, 0.55, 0.48, 0.2);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Bodeneffekt', d: 'Flach und breit wie ein Rennwagen mit Stummelflügeln und Endplatten, die nah am Boden Auftrieb erzeugen; vier Räder, zwei Düsen, Rot mit Weiß.', build() {
    const g = new T.Group(), fl = [], rd = paint(0xc8102e), wh = paint(0xf4f4f6);
    g.add(profile([[-1.5, 0.3], [-1.2, 0.48], [-0.4, 0.66], [0.6, 0.7], [1.3, 0.62], [1.4, 0.36], [0.6, 0.24], [-1.2, 0.24]], 1.1, [rd, rd], { bevel: 0.3 }));
    canopy(g, 0.72, -0.15, 0.6, 0.3, 0.26, metal(0x2a2a30, 0.3));
    g.add(wing(sym([[0.5, -0.4], [1.25, -0.2], [1.25, 0.5], [0.5, 0.6]]), 0.05, wh, { y: 0.38 }));
    for (const s of [-1, 1]) { put(g, boxR(0.04, 0.34, 0.85, rd, 0.015), s * 1.26, 0.4, 0.08); nozzle(g, s * 0.26, 0.5, 1.38, 0.13, 0.2, 0xff8a2a, fl); }
    put(g, boxR(1.0, 0.03, 0.3, wh, 0.01), 0, 0.82, 1.2, -0.25); for (const s of [-1, 1]) put(g, boxR(0.03, 0.2, 0.32, rd, 0.01), s * 0.5, 0.74, 1.2);
    for (const [x, z] of [[-0.72, -0.9], [0.72, -0.9], [-0.72, 0.8], [0.72, 0.8]]) { const w = wheel({ r: 0.24, w: 0.22, rim: 'y5', rimC: 0x16161c, rimPaint: true, tread: 'slick', brake: true }); put(g, w, x, 0.24, z); }
    put(g, strip(0.9, 0.03, 0.02, 0xe8f4ff, 4), 0, 0.42, -1.5); return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Ente', d: 'Entenflügel vorn, Deltaflügel hinten und zwei nach außen geneigte Leitwerke; Lackierung in Weiß und Türkis mit Kantenmuster, Kanzel mit Rahmen.', build() {
    const g = new T.Group(), fl = [], wh = paint(0xf2f2f4), tq = paint(0x12b8b0);
    g.add(put(new T.Group(), fuselage([[-1.55, 0.0], [-1.2, 0.15], [-0.4, 0.3], [0.6, 0.3], [1.2, 0.26]], 0xf2f2f4, (x, w, h) => { x.fillStyle = '#12b8b0'; for (let i = 0; i < 12; i++) x.fillRect(w * (0.35 + (i % 3) * 0.1), h * (0.2 + i * 0.05), w * 0.06, h * 0.03); x.fillRect(0, h * 0.12, w, h * 0.02); }, { flat: 0.85 }), 0, 0.64, 0));
    canopy(g, 0.82, -0.55, 0.45, 0.17, 0.21, metal(0x2a2a30, 0.3));
    g.add(wing(sym([[0.2, -0.1], [1.3, 0.85], [1.3, 1.0], [0.2, 1.05]]), 0.05, wh, { y: 0.58 })); g.add(wing(sym([[0.2, -1.0], [0.62, -0.72], [0.62, -0.62], [0.2, -0.62]]), 0.03, tq, { y: 0.68 }));
    for (const s of [-1, 1]) { const f = profile([[0.6, 0.8], [0.95, 1.4], [1.12, 1.4], [1.18, 0.8]], 0.045, [tq, tq], { bevel: 0.015, sharp: true }); f.position.x = s * 0.26; f.rotation.z = -s * 0.28; g.add(f); nozzle(g, s * 0.13, 0.64, 1.2, 0.12, 0.2, 0xff8a2a, fl); }
    gear(g, 0, -1.0, 0.45, 0.16); gear(g, -0.6, 0.5, 0.48, 0.2); gear(g, 0.6, 0.5, 0.48, 0.2);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Senkrechtstarter', d: 'Kurze Kapsel mit vier ummantelten Hubrotoren an Auslegern, die sich drehen; Lackierung in Gelb und Schwarz, Kufen mit kleinen Rädern, Warnstreifen.', build() {
    const g = new T.Group(), ye = paint(0xffc21f), bk = paint(0x1e1e24), fans = [];
    g.add(put(new T.Group(), fuselage([[-1.0, 0.0], [-0.8, 0.26], [-0.3, 0.42], [0.4, 0.42], [0.9, 0.3], [1.0, 0.16]], 0xffc21f, (x, w, h) => { for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#1e1e24' : '#ffc21f'; x.fillRect(i * w / 14, h * 0.82, w / 14, h * 0.06); } }), 0, 0.82, 0));
    canopy(g, 0.98, -0.42, 0.45, 0.3, 0.32, metal(0x2a2a30, 0.3));
    for (const [x, z] of [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.65], [0.95, 0.65]]) { g.add(rod(V(Math.sign(x) * 0.3, 0.86, z * 0.6), V(x * 0.78, 0.9, z), 0.04, bk));
      put(g, mesh(new T.TorusGeometry(0.36, 0.06, 12, 40), ye), x, 0.9, z, Math.PI / 2); put(g, mesh(new T.CylinderGeometry(0.36, 0.36, 0.12, 40, 1, true), plastic(0x2a2a30)), x, 0.9, z);
      const fan = new T.Group(); fan.position.set(x, 0.9, z); for (let i = 0; i < 6; i++) { const b = boxR(0.3, 0.012, 0.07, metal(0x9aa0aa, 0.3), 0.004); b.position.x = 0.16; const pv = new T.Group(); pv.rotation.y = i / 6 * TAU; b.rotation.x = 0.35; pv.add(b); fan.add(pv); } put(fan, mesh(new T.CylinderGeometry(0.06, 0.06, 0.08, 16), bk), 0, 0, 0); g.add(fan); fans.push(fan); }
    for (const s of [-1, 1]) { g.add(pipe([V(s * 0.38, 0.12, -0.75), V(s * 0.4, 0.1, 0.0), V(s * 0.38, 0.12, 0.75)], 0.03, bk, 10)); g.add(rod(V(s * 0.38, 0.12, -0.3), V(s * 0.2, 0.55, -0.2), 0.025, bk)); g.add(rod(V(s * 0.38, 0.12, 0.4), V(s * 0.2, 0.55, 0.3), 0.025, bk)); for (const z of [-0.6, 0.6]) put(g, wheel({ r: 0.08, w: 0.04, rim: 'sechs' }), s * 0.38, 0.08, z); }
    return { g, anim: (t, dt) => fans.forEach((f, i) => f.rotation.y += dt * (18 + i)) }; } },
  { name: 'Mini-Jet', d: 'Kleiner Reisejet: T-Leitwerk, zwei Triebwerke am Heck, Fensterreihe, Winglets, Weiß mit Goldband, Einstiegstür mit Kante und Bugrad mit Lampe.', build() {
    const g = new T.Group(), fl = [], wh = paint(0xf6f6f8), go = paint(0xc8a040, { metalness: 0.8 });
    g.add(put(new T.Group(), fuselage([[-1.8, 0.0], [-1.6, 0.18], [-1.2, 0.32], [0.0, 0.36], [1.0, 0.34], [1.6, 0.18], [1.75, 0.06]], 0xf6f6f8, (x, w, h) => { x.fillStyle = '#c8a040'; x.fillRect(0, h * 0.0, w, h * 0.012); x.fillRect(w * 0.2, 0, w * 0.04, h); x.fillRect(w * 0.76, 0, w * 0.04, h); x.fillStyle = '#16161c'; for (let i = 0; i < 6; i++) for (const u of [0.25, 0.75]) { x.beginPath(); x.ellipse(w * u, h * (0.3 + i * 0.06), 8, 12, 0, 0, TAU); x.fill(); } }), 0, 0.72, 0));
    canopy(g, 0.88, -1.25, 0.35, 0.24, 0.16, metal(0x2a2a30, 0.3), 0x2a3a4a);
    g.add(wing(sym([[0.25, -0.2], [1.55, 0.35], [1.55, 0.55], [0.25, 0.55]]), 0.05, wh, { y: 0.56 }));
    for (const s of [-1, 1]) { g.add(profile([[0.35, 0.56], [0.5, 0.86], [0.6, 0.86], [0.58, 0.56]], 0.03, [go, go], { bevel: 0.01, sharp: true })).position.x = s * 1.56;
      put(g, lathe([[-0.4, 0.16], [-0.3, 0.18], [0.3, 0.16], [0.36, 0.13]], wh), s * 0.46, 0.92, 1.0); g.add(rod(V(s * 0.3, 0.88, 1.0), V(s * 0.38, 0.9, 1.0), 0.05, wh)); nozzle(g, s * 0.46, 0.92, 1.36, 0.1, 0.12, 0xffb05a, fl); }
    g.add(profile([[1.1, 0.95], [1.55, 1.7], [1.78, 1.7], [1.72, 0.9]], 0.06, [wh, wh], { bevel: 0.02, sharp: true })); g.add(wing(sym([[0.0, 1.45], [0.7, 1.7], [0.7, 1.82], [0.0, 1.82]]), 0.035, wh, { y: 1.68 }));
    gear(g, 0, -1.25, 0.5, 0.13); gear(g, -0.5, 0.25, 0.5, 0.17); gear(g, 0.5, 0.25, 0.5, 0.17); put(g, headlamp(0.04), 0, 0.42, -1.3);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.7 + Math.random() * 0.2)) }; } },
  { name: 'Nurflügler', d: 'Ein einziger Flügel ohne Rumpf und Leitwerk, wie eine Fledermaus geschnitten; Glanzschwarz mit magentafarbenen Leuchtkanten, Kanzel in der Mitte, Düsen im Flügel.', build() {
    const g = new T.Group(), fl = [], bk = paint(0x101014);
    g.add(wing(sym([[0.0, -1.3], [0.9, -0.3], [1.8, 0.5], [1.6, 0.72], [1.2, 0.55], [0.9, 0.85], [0.5, 0.62], [0.0, 0.9]]), 0.14, bk, { y: 0.62 }));
    g.add(profile([[-1.25, 0.6], [-0.9, 0.8], [-0.2, 0.9], [0.4, 0.82], [0.8, 0.62], [0.4, 0.5], [-0.6, 0.5]], 0.7, [bk, bk], { bevel: 0.25 }));
    canopy(g, 0.86, -0.5, 0.45, 0.2, 0.18, metal(0x2a2a30, 0.3), 0x5a1a4a);
    for (const s of [-1, 1]) { g.add(pipe([V(0, 0.64, -1.3), V(s * 0.9, 0.64, -0.3), V(s * 1.8, 0.64, 0.5)], 0.012, glow(0xff2e9a, 3), 30)); nozzle(g, s * 0.3, 0.64, 0.75, 0.1, 0.15, 0xff4fb8, fl); }
    gear(g, 0, -0.9, 0.5, 0.15); gear(g, -0.7, 0.3, 0.5, 0.19); gear(g, 0.7, 0.3, 0.5, 0.19);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Doppeldecker-Jet', d: 'Zwei Tragflächen mit Streben und Spanndrähten wie früher, aber mit Strahltriebwerk; Blau und Gelb, offenes Cockpit mit kleiner Scheibe und Speichenräder.', build() {
    const g = new T.Group(), fl = [], bl = paint(0x1a4ab8), ye = paint(0xffc21f);
    g.add(put(new T.Group(), fuselage([[-1.3, 0.0], [-1.15, 0.24], [-0.6, 0.32], [0.4, 0.28], [1.2, 0.14], [1.3, 0.1]], 0x1a4ab8, stripe(['#ffc21f'], [0.4])), 0, 0.74, 0));
    put(g, mesh(new T.TorusGeometry(0.22, 0.04, 10, 28), plastic(0x16161c)), 0, 0.88, -0.05, Math.PI / 2); put(g, mesh(new T.PlaneGeometry(0.32, 0.14), glass(0x9ab8d8, 0.5)), 0, 1.04, -0.28, -0.5);
    for (const [y, z] of [[0.5, -0.45], [1.32, -0.6]]) g.add(wing([[-1.6, z], [1.6, z], [1.6, z + 0.6], [-1.6, z + 0.6]], 0.05, ye, { y }));
    for (const x of [-1.1, -0.45, 0.45, 1.1]) { g.add(rod(V(x, 0.52, -0.25), V(x, 1.3, -0.35), 0.018, bl)); g.add(rod(V(x, 0.52, -0.25), V(x * 0.98, 1.3, -0.05), 0.004, metal(0xdfe4ec, 0.1))); }
    for (const s of [-1, 1]) decal(g, roundel(['#1a4ab8', '#ffffff', '#ffc21f']), 0.5, s * 1.1, 1.36, -0.3, -Math.PI / 2, 0);
    g.add(profile([[0.85, 0.84], [1.15, 1.3], [1.3, 1.3], [1.3, 0.84]], 0.04, [ye, ye], { bevel: 0.015, sharp: true })); g.add(wing(sym([[0.0, 1.0], [0.6, 1.1], [0.6, 1.3], [0.0, 1.3]]), 0.03, ye, { y: 0.8 }));
    nozzle(g, 0, 0.74, 1.3, 0.1, 0.1, 0xff8a2a, fl); for (const s of [-1, 1]) gear(g, s * 0.5, -0.3, 0.5, 0.22, null, { rim: 'speichen', tread: 'strasse' }); put(g, wheel({ r: 0.08, w: 0.04 }), 0, 0.08, 1.15);
    return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.85 + Math.random() * 0.3)) }; } },
  { name: 'Raketenschlitten', d: 'Langer, flacher Schlitten mit einem Bündel aus drei Raketendüsen, Bremsfallschirm-Behälter, Kanzel ganz vorn, Räder hintereinander, Orange und Schwarz.', build() {
    const g = new T.Group(), fl = [], or = paint(0xff6a1f), bk = paint(0x16161c);
    g.add(profile([[-1.9, 0.28], [-1.5, 0.5], [-0.6, 0.6], [0.8, 0.62], [1.3, 0.56], [1.35, 0.3], [-1.5, 0.22]], 0.62, [or, or], { bevel: 0.2 }));
    canopy(g, 0.62, -1.15, 0.4, 0.2, 0.2, metal(0x2a2a30, 0.3));
    for (const [x, y] of [[-0.17, 0.4], [0.17, 0.4], [0, 0.66]]) { put(g, lathe([[-0.9, 0.15], [0.0, 0.15]], bk), x, y, 0.5); nozzle(g, x, y, 1.42, 0.14, 0.12, 0xffb05a, fl); }
    put(g, lathe([[-0.2, 0.08], [0.2, 0.1], [0.25, 0.0]], bk), 0, 0.86, 1.2); for (const s of [-1, 1]) { const f = profile([[0.7, 0.6], [1.0, 1.05], [1.2, 1.05], [1.3, 0.6]], 0.04, [bk, bk], { bevel: 0.015, sharp: true }); f.position.x = s * 0.25; f.rotation.z = -s * 0.5; g.add(f); }
    for (const z of [-1.5, -0.7, 0.1, 0.9]) for (const s of [-1, 1]) put(g, wheel({ r: 0.16, w: 0.08, rim: 'scheibe', rimC: 0x16161c, rimPaint: true, tread: 'slick' }), s * 0.36, 0.16, z);
    put(g, strip(0.3, 0.03, 0.02, 0xe8f4ff, 4), 0, 0.36, -1.88); return { g, anim: () => fl.forEach(f => f.scale.set(1, 1, 0.8 + Math.random() * 0.4)) }; } }
];
