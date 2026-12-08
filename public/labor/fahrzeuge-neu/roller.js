// 13 Motorroller: ein gemeinsamer Bausatz (Heckhaube, Trittbrett, Beinschild, Lenkkopf, Sitzbank, Gabel, Auspuff, Leuchten), viele Ausprägungen.
import { V, TAU, paint, matte, metal, rubber, plastic, glass, glow, leather, carbon, gripTex, put, mesh, boxR, pipe, rod, spring, profile, livery, lathe, wheel, halo, headlamp, strip } from './teile.js';
const T = window.THREE;

function mirror(g, x, y, z, round = true, chrome) {
  g.add(rod(V(x * 0.9, y - 0.02, z + 0.02), V(x, y + 0.2, z - 0.02), 0.008, chrome));
  const m = round ? lathe([[0.02, 0.0], [0.0, 0.055], [-0.02, 0.058], [-0.03, 0.0]], chrome) : boxR(0.13, 0.07, 0.04, chrome, 0.015);
  if (round) { m.rotation.y = Math.PI; } put(g, m, x, y + 0.24, z - 0.02);
  const gl = mesh(new T.CircleGeometry(round ? 0.05 : 0.055, 20), metal(0xeef6ff, 0.02)); put(g, gl, x, y + 0.24, z + 0.012 + (round ? 0.02 : 0.0), 0, 0, 0);
}
function bars(g, y, z, w, chrome, grip, o = {}) {
  g.add(pipe([V(-w, y - 0.01, z + 0.04), V(-w * 0.5, y + 0.01, z), V(0, y + 0.02, z - 0.01), V(w * 0.5, y + 0.01, z), V(w, y - 0.01, z + 0.04)], 0.014, chrome, 24));
  for (const s of [-1, 1]) { put(g, mesh(new T.CylinderGeometry(0.022, 0.022, 0.12, 16).rotateZ(Math.PI / 2), grip), s * (w + 0.04), y - 0.012, z + 0.045);
    g.add(rod(V(s * w * 0.6, y + 0.01, z - 0.02), V(s * (w + 0.02), y - 0.01, z - 0.07), 0.006, chrome));
    if (o.barEnd) put(g, lathe([[0, 0.025], [0.02, 0.03], [0.04, 0.0]], chrome), s * (w + 0.11), y - 0.012, z + 0.045, 0, 0, s * Math.PI / 2); }
}
function lamp(g, c, x, y, z, s = 0.03) { put(g, boxR(s * 1.6, s, s, glow(c, 2.5), s * 0.4), x, y, z); }

// Grundbau. p: L (Radstand), wr (Radradius), cowl/shield/nose (Profile), bodyC, accC, seatC, rim, rimC, tread, extras
function scooter(p) {
  const g = new T.Group(), L = p.L ?? 1.25, wr = p.wr ?? 0.25, zf = -L / 2, zr = L / 2, chrome = metal(), dark = plastic(0x1e1e24), grip = new T.MeshStandardMaterial({ color: 0x18181c, roughness: 0.85, map: gripTex });
  const W = [];
  // Räder
  const wf = wheel({ r: wr, w: p.ww ?? 0.11, rim: p.rim ?? 'scheibe', rimC: p.rimC, rimPaint: p.rimPaint, tread: p.tread ?? 'strasse', brake: p.brake, glowC: p.glowC });
  if (p.tri) { for (const s of [-1, 1]) { const w2 = wheel({ r: wr, w: 0.1, rim: p.rim ?? 'y5', rimC: p.rimC, tread: p.tread ?? 'strasse', brake: true }); put(g, w2, s * 0.24, wr, zf); W.push(w2);
      g.add(rod(V(s * 0.24, wr, zf), V(s * 0.08, wr + 0.32, zf + 0.04), 0.018, dark)); g.add(rod(V(s * 0.08, wr + 0.32, zf + 0.04), V(-s * 0.02, wr + 0.32, zf + 0.04), 0.02, chrome)); }
    g.add(rod(V(-0.25, wr + 0.18, zf + 0.02), V(0.25, wr + 0.18, zf + 0.02), 0.016, dark)); g.add(rod(V(-0.25, wr + 0.08, zf + 0.02), V(0.25, wr + 0.08, zf + 0.02), 0.016, dark)); }
  else { put(g, wf, 0, wr, zf); W.push(wf); }
  const wr2 = wheel({ r: wr, w: (p.ww ?? 0.11) * 1.05, rim: p.rim ?? 'scheibe', rimC: p.rimC, rimPaint: p.rimPaint, tread: p.tread ?? 'strasse', glowC: p.glowC }); put(g, wr2, 0, wr, zr); W.push(wr2);
  const body = p.bodyMat || paint(p.bodyC ?? 0x9fe3c8), side = p.liv ? livery(p.bodyC, p.livBox, p.liv) : body;
  // Heckhaube
  const cowl = profile(p.cowl, p.cowlW ?? 0.5, [side, body], { bevel: p.cowlBev ?? 0.15, sharp: p.sharp }); g.add(cowl);
  // Trittbrett mit Gummileisten und Chromkante
  const fb = profile([[zf + 0.16, 0.2], [0.1, 0.2], [0.12, 0.3], [zf + 0.16, 0.3]], 0.42, [body, body], { bevel: 0.03, sharp: true }); g.add(fb);
  for (let i = 0; i < 5; i++) put(g, boxR(0.03, 0.012, 0.5, matte(0x18181c, 0.9), 0.005), -0.14 + i * 0.07, 0.335, (zf + 0.16 + 0.1) / 2);
  for (const s of [-1, 1]) g.add(pipe([V(s * 0.215, 0.24, zf + 0.18), V(s * 0.215, 0.24, 0.08)], 0.01, chrome, 4));
  // Beinschild und Lenkkopf
  g.add(profile(p.shield, p.shieldW ?? 0.56, [body, body], { bevel: 0.05 }));
  g.add(profile(p.head, p.headW ?? 0.3, [p.headMat || body, p.headMat || body], { bevel: 0.07, sharp: p.sharp }));
  // Gabel, Kotflügel
  if (!p.tri) { for (const s of [-1, 1]) g.add(rod(V(s * 0.075, wr, zf), V(s * 0.06, wr + 0.62, zf + 0.06), 0.018, p.forkMat || chrome)); g.add(spring(V(0.075, wr + 0.08, zf), V(0.072, wr + 0.3, zf + 0.02), 0.028, 0.005, 7, p.springMat || paint(0xe3192b)));
    if (p.fender !== false) g.add(profile([[zf - 0.26, wr + 0.05], [zf - 0.18, wr + 0.22], [zf, wr + 0.3], [zf + 0.18, wr + 0.24], [zf + 0.24, wr + 0.12], [zf + 0.19, wr + 0.11], [zf + 0.13, wr + 0.19], [zf, wr + 0.24], [zf - 0.14, wr + 0.18], [zf - 0.21, wr + 0.04]], 0.19, [body, body], { bevel: 0.035 })); }
  bars(g, p.barY ?? 1.1, (p.barZ ?? zf + 0.1), p.barW ?? 0.33, chrome, grip, p);
  if (p.mirrors !== false) for (const s of [-1, 1]) mirror(g, s * (p.barW ?? 0.33) * 0.75, p.barY ?? 1.1, p.barZ ?? zf + 0.1, p.mirrorRound !== false, chrome);
  // Sitz
  if (p.seat) { const sm = p.seatMat || leather(p.seatC ?? 0x2a1e1a); g.add(profile(p.seat, p.seatW ?? 0.36, [sm, sm], { bevel: 0.09 })); }
  // Antrieb und Auspuff
  put(g, boxR(0.2, 0.17, 0.42, matte(0x2a2a30, 0.5, 0.6), 0.03), 0.12, wr + 0.05, zr - 0.25);
  for (let i = 0; i < 6; i++) put(g, boxR(0.22, 0.008, 0.2, metal(0x8a8e98, 0.4), 0.003), 0.12, wr - 0.02 + i * 0.025, zr - 0.42);
  if (p.exhaust !== false) { const ex = p.exhaustMat || chrome; g.add(pipe([V(0.1, wr + 0.02, zr - 0.5), V(0.2, wr - 0.05, zr - 0.35), V(0.22, wr - 0.02, zr - 0.05)], 0.022, ex, 20));
    put(g, lathe([[0, 0.03], [0.03, 0.055], [0.32, 0.055], [0.36, 0.035], [0.37, 0.0]], ex), 0.22, wr + 0.0, zr - 0.08);
    if (p.twinEx) put(g, lathe([[0, 0.03], [0.03, 0.05], [0.3, 0.05], [0.34, 0.0]], ex), -0.2, wr + 0.0, zr - 0.06); }
  // Ständer
  for (const s of [-1, 1]) g.add(rod(V(s * 0.12, 0.2, 0.05), V(s * 0.14, 0.02, 0.12), 0.012, dark));
  // Licht
  if (p.lamp !== false) { const hl = headlamp(p.lampR ?? 0.075, 0xfff4d0, p.lampBody); put(g, hl, 0, p.lampY ?? 1.12, p.lampZ ?? zf + 0.0); }
  lamp(g, 0xff2a2a, 0, p.tailY ?? 0.62, (p.tailZ ?? zr + 0.36), 0.04); put(g, halo(0xff2a2a, 0.5, 0.4), 0, p.tailY ?? 0.62, (p.tailZ ?? zr + 0.36) + 0.04);
  for (const s of [-1, 1]) { lamp(g, 0xffa21f, s * 0.24, (p.shieldTop ?? 0.95) - 0.05, zf + 0.12, 0.022); lamp(g, 0xffa21f, s * 0.2, (p.tailY ?? 0.62) + 0.02, (p.tailZ ?? zr + 0.36) - 0.04, 0.02); }
  put(g, boxR(0.18, 0.1, 0.012, matte(0xf3f0e8, 0.5), 0.01), 0, (p.tailY ?? 0.62) - 0.12, (p.tailZ ?? zr + 0.36) - 0.02, 0.2);
  return { g, W, zf, zr, wr, chrome, dark, body };
}
// Gepäckträger mit Rohren
function rack(g, z0, z1, y, w, mat) { for (const s of [-1, 1]) g.add(pipe([V(s * w, y - 0.12, z0), V(s * w, y, z0 + 0.05), V(s * w, y, z1)], 0.012, mat, 10)); for (let i = 0; i <= 3; i++) g.add(rod(V(-w, y, z0 + 0.05 + (z1 - z0 - 0.05) * i / 3), V(w, y, z0 + 0.05 + (z1 - z0 - 0.05) * i / 3), 0.01, mat)); }
function crate(c, w, h, d) { const g = new T.Group(); const m = matte(c, 0.7); for (const y of [0.15, 0.85]) for (const s of [-1, 1]) { put(g, boxR(w, h * 0.12, 0.02, m, 0.006), 0, h * y, s * d / 2); put(g, boxR(0.02, h * 0.12, d, m, 0.006), s * w / 2, h * y, 0); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) put(g, boxR(0.03, h, 0.03, m, 0.006), s * w / 2, h / 2, t * d / 2); put(g, boxR(w, 0.02, d, m, 0.005), 0, 0.01, 0); return g; }

// Profile (z, y): klassische runde Form
const C = { cowl: [[0.0, 0.3], [0.1, 0.52], [0.26, 0.7], [0.55, 0.77], [0.84, 0.7], [0.98, 0.52], [0.95, 0.34], [0.78, 0.3], [0.42, 0.27]],
  shield: [[-0.42, 0.28], [-0.49, 0.55], [-0.54, 0.84], [-0.56, 0.98], [-0.5, 1.0], [-0.46, 0.84], [-0.41, 0.55], [-0.35, 0.3]],
  head: [[-0.68, 1.03], [-0.63, 1.17], [-0.46, 1.19], [-0.4, 1.07], [-0.54, 0.99]],
  seat: [[0.1, 0.73], [0.14, 0.83], [0.4, 0.86], [0.66, 0.86], [0.84, 0.82], [0.86, 0.75], [0.5, 0.72]] };
const M = { cowl: [[0.0, 0.32], [0.18, 0.6], [0.5, 0.76], [0.92, 0.86], [1.02, 0.84], [1.0, 0.68], [0.86, 0.44], [0.55, 0.32]],
  shield: [[-0.4, 0.28], [-0.5, 0.6], [-0.6, 0.92], [-0.62, 1.02], [-0.52, 1.0], [-0.44, 0.7], [-0.34, 0.3]],
  head: [[-0.66, 1.0], [-0.6, 1.16], [-0.42, 1.2], [-0.38, 1.08], [-0.5, 0.98]],
  seat: [[0.12, 0.78], [0.16, 0.86], [0.5, 0.9], [0.86, 0.96], [0.96, 0.92], [0.92, 0.85], [0.5, 0.78]] };
const stripes = (cols) => (x, P, s, w, h) => { cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, h * (0.42 + i * 0.07), w, h * 0.04); }); };
const pin = (c) => (x, P, s, w, h) => { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); const [a, b] = P(0.12, 0.6), [c2, d] = P(0.9, 0.6); x.moveTo(a, b); x.bezierCurveTo(a + 60, b - 40, c2 - 80, d - 50, c2, d); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 5; i++) { const [vx, vy] = P(0.62 + i * 0.05, 0.42); x.fillRect(vx, vy, 6, 26); } };
const num = (n, bg, fg, at = [0.55, 0.55]) => (x, P, s, w, h) => { const [cx, cy] = P(at[0], at[1]); x.fillStyle = bg; x.beginPath(); x.arc(cx, cy, 0.12 * s, 0, TAU); x.fill(); x.fillStyle = fg; x.font = `900 ${0.15 * s}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, cx, cy + 4); };
const both = (...f) => (...a) => f.forEach(k => k(...a));
const BOX = [-0.1, 1.1, 0.2, 0.9];

export const ROLLER = [
  { name: 'Riviera', d: 'Klassischer Roller in Mint mit Weißwandreifen, Chrom-Gepäckträger, Reserverad am Heck, Zierlinie und Rundscheinwerfer.', build() {
    const s = scooter({ ...C, bodyC: 0x9fe3c8, seatC: 0xe8dcc0, tread: 'weisswand', rim: 'scheibe', rimC: 0xf0ece0, rimPaint: true, liv: pin('#f3efe2'), livBox: BOX });
    rack(s.g, 0.82, 1.12, 0.86, 0.16, s.chrome); const sp = wheel({ r: 0.22, w: 0.1, rim: 'scheibe', rimC: 0xf0ece0, rimPaint: true, tread: 'weisswand' }); sp.rotation.x = 0; put(s.g, sp, 0, 0.62, 1.04); sp.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI / 2); return { g: s.g }; } },
  { name: 'Corsa 88', d: 'Sportroller in Rot mit weißen Rennstreifen, Startnummer, Windabweiser, Lenkerendenspiegeln, Slicks auf Fünfspeichenfelgen und Doppelauspuff.', build() {
    const s = scooter({ ...C, bodyC: 0xc8102e, seatC: 0x1a1a1e, tread: 'slick', rim: 'y5', rimC: 0x2a2a30, rimPaint: true, brake: true, twinEx: true, barEnd: true, mirrors: false, liv: both(stripes(['#ffffff', '#ffffff']), num('88', '#ffffff', '#c8102e', [0.62, 0.6])), livBox: BOX, springMat: paint(0xffd21f) });
    const fly = profile([[-0.66, 1.18], [-0.68, 1.34], [-0.6, 1.36], [-0.56, 1.2]], 0.26, [glass(0x223344, 0.45), glass(0x223344, 0.45)], { bevel: 0.01 }); s.g.add(fly);
    s.g.add(profile([[0.62, 0.86], [0.66, 0.98], [0.86, 0.98], [0.92, 0.86]], 0.3, [paint(0xc8102e), paint(0xc8102e)], { bevel: 0.08 })); return { g: s.g }; } },
  { name: 'Gran Turismo', d: 'Großer Reiseroller in Anthrazit-Metallic: hohe Scheibe, LED-Leisten, Stufensitz mit Rückenlehne, Topcase, Bremsscheiben und 13-Zoll-Leichtmetallfelgen.', build() {
    const s = scooter({ L: 1.5, wr: 0.3, ww: 0.13, sharp: false, bodyC: 0x3a3e46, rim: 'y5', rimC: 0x9aa0aa, brake: true, lamp: false,
      cowl: [[-0.05, 0.36], [0.2, 0.66], [0.6, 0.84], [1.05, 0.94], [1.18, 0.86], [1.12, 0.56], [0.86, 0.38]], shield: [[-0.5, 0.3], [-0.62, 0.62], [-0.72, 0.98], [-0.74, 1.12], [-0.6, 1.12], [-0.54, 0.8], [-0.42, 0.32]],
      head: [[-0.82, 1.0], [-0.78, 1.2], [-0.56, 1.25], [-0.5, 1.1], [-0.66, 0.98]], seat: [[0.05, 0.82], [0.1, 0.92], [0.38, 0.94], [0.52, 1.0], [0.8, 1.04], [0.98, 1.0], [0.92, 0.9], [0.5, 0.84]],
      barY: 1.22, barZ: -0.6, tailY: 0.78, tailZ: 1.2, shieldTop: 1.1, cowlW: 0.56, liv: stripes(['#6a7080']), livBox: [-0.1, 1.3, 0.2, 1.1] });
    for (const sgn of [-1, 1]) put(s.g, strip(0.12, 0.025, 0.03, 0xe8f4ff, 4), sgn * 0.12, 1.1, -0.84, 0, sgn * 0.3, 0); put(s.g, halo(0xe8f4ff, 1.2, 0.5), 0, 1.1, -0.9);
    s.g.add(profile([[-0.78, 1.22], [-0.84, 1.62], [-0.74, 1.64], [-0.64, 1.26]], 0.5, [glass(0x8aa4c0, 0.4), glass(0x8aa4c0, 0.4)], { bevel: 0.02 }));
    s.g.add(profile([[0.78, 1.02], [0.82, 1.28], [0.9, 1.3], [0.96, 1.04]], 0.34, [leather(0x1e1a18), leather(0x1e1a18)], { bevel: 0.06 }));
    const tc = profile([[0.95, 1.06], [0.98, 1.36], [1.32, 1.36], [1.36, 1.06]], 0.46, [paint(0x3a3e46), paint(0x3a3e46)], { bevel: 0.1 }); s.g.add(tc); put(s.g, strip(0.3, 0.02, 0.02, 0xff2a2a, 3), 0, 1.2, 1.42); return { g: s.g }; } },
  { name: 'Lieferblitz', d: 'Lastenroller in Orange und Weiß mit Stahlfelgen, Gepäckträgern vorn und hinten, Holzkisten, Kettenschloss und breitem Ständer.', build() {
    const s = scooter({ ...M, sharp: false, bodyC: 0xff7a1f, rim: 'sechs', rimC: 0xdcdcdc, rimPaint: true, headMat: paint(0xf3f0ea), seatC: 0x2a2a30, liv: stripes(['#ffffff']), livBox: BOX });
    rack(s.g, 0.88, 1.32, 0.88, 0.2, s.dark); put(s.g, crate(0xb8864a, 0.42, 0.3, 0.42), 0, 0.9, 1.1);
    rack(s.g, -0.62, -0.95, 0.8, 0.17, s.dark); put(s.g, crate(0x6a9a4a, 0.36, 0.24, 0.3), 0, 0.82, -0.8);
    s.g.add(pipe([V(-0.1, 0.36, 0.0), V(0, 0.28, 0.12), V(0.1, 0.36, 0.0)], 0.012, metal(0x8a8e98, 0.3), 10)); return { g: s.g }; } },
  { name: 'Strandläufer', d: 'Geländeroller in Sand und Olive mit Ballon-Stollenreifen, Unterfahrschutz, Lenkerstrebe, Zusatzscheinwerfern und Dachgepäckträger.', build() {
    const s = scooter({ ...M, sharp: false, wr: 0.29, ww: 0.17, bodyC: 0xd8c08a, tread: 'stollen', rim: 'sechs', rimC: 0x4a5a3a, rimPaint: true, sidewall: 0.6, headMat: paint(0x4a5a3a), seatC: 0x3a3428, barW: 0.38, liv: stripes(['#4a5a3a', '#4a5a3a']), livBox: BOX });
    s.g.add(rod(V(-0.22, 1.18, -0.52), V(0.22, 1.18, -0.52), 0.012, s.dark)); put(s.g, boxR(0.12, 0.05, 0.05, matte(0x1a1a1e), 0.01), 0, 1.18, -0.52);
    put(s.g, boxR(0.4, 0.03, 0.6, metal(0x9aa0aa, 0.4), 0.01), 0, 0.16, -0.15);
    for (const x of [-0.12, 0.12]) put(s.g, headlamp(0.045, 0xfff4d0, plastic(0x1a1a1e)), x, 0.86, -0.62);
    rack(s.g, 0.84, 1.18, 0.9, 0.2, s.dark); for (let i = 0; i < 2; i++) put(s.g, boxR(0.3, 0.12, 0.16, matte(0x4a5a3a, 0.8), 0.03), 0, 0.97, 0.95 + i * 0.17); return { g: s.g }; } },
  { name: 'Trio', d: 'Dreirad-Roller mit zwei Vorderrädern an Neigeschwingen, kantige Form in Weiß und Schwarz, LED-Tagfahrlicht und Bremsscheiben.', build() {
    const s = scooter({ ...M, sharp: false, tri: true, bodyC: 0xf2f2f4, headMat: paint(0x1e1e24), rim: 'zehn', rimC: 0x2a2a30, rimPaint: true, lamp: false, fender: false, liv: stripes(['#1e1e24', '#ff2e9a']), livBox: BOX });
    for (const x of [-0.24, 0.24]) s.g.add(profile([[-0.88, 0.32], [-0.8, 0.52], [-0.62, 0.58], [-0.46, 0.5], [-0.4, 0.38], [-0.46, 0.38], [-0.6, 0.48], [-0.8, 0.44]], 0.14, [paint(0x1e1e24), paint(0x1e1e24)], { bevel: 0.03 })).position.x = x;
    put(s.g, strip(0.34, 0.03, 0.03, 0xe8f4ff, 4), 0, 0.98, -0.6); put(s.g, halo(0xe8f4ff, 1.2, 0.5), 0, 0.98, -0.66); return { g: s.g }; } },
  { name: 'Beiwagen', d: 'Klassischer Roller in Tannengrün und Creme mit bootsförmigem Beiwagen, Chromleisten, Windschutz und Speichenrad am Beiwagen.', build() {
    const s = scooter({ ...C, bodyC: 0x1f4a3a, seatC: 0xe8dcc0, tread: 'weisswand', rim: 'scheibe', rimC: 0xe8dcc0, rimPaint: true, liv: pin('#e8dcc0'), livBox: BOX });
    const boat = profile([[-0.75, 0.32], [-0.6, 0.62], [-0.2, 0.74], [0.5, 0.74], [0.85, 0.6], [0.9, 0.36], [0.4, 0.26], [-0.4, 0.26]], 0.62, [paint(0x1f4a3a), paint(0x1f4a3a)], { bevel: 0.16 }); boat.position.x = 0.85; s.g.add(boat);
    s.g.add(profile([[-0.2, 0.62], [-0.15, 0.74], [0.45, 0.76], [0.5, 0.62]], 0.44, [leather(0xe8dcc0), leather(0xe8dcc0)], { bevel: 0.08 })).position.set(0.85, 0.06, 0.02);
    s.g.add(pipe([V(0.55, 0.62, -0.45), V(1.15, 0.62, -0.45)], 0.012, s.chrome, 4)); s.g.add(profile([[-0.5, 0.74], [-0.55, 0.98], [-0.45, 0.99], [-0.38, 0.76]], 0.5, [glass(0x9ab8d8, 0.35), glass(0x9ab8d8, 0.35)], { bevel: 0.01 })).position.x = 0.85;
    for (const z of [-0.3, 0.4]) s.g.add(pipe([V(0.2, 0.28, z), V(0.45, 0.22, z), V(0.6, 0.3, z)], 0.016, s.chrome, 10));
    const sw = wheel({ r: 0.24, w: 0.1, rim: 'speichen', tread: 'weisswand' }); put(s.g, sw, 1.22, 0.24, 0.2); put(s.g, headlamp(0.05, 0xfff4d0), 0.85, 0.66, -0.72); return { g: s.g }; } },
  { name: 'Nachtfalter E', d: 'Elektroroller ohne Naben: leuchtende Ringe statt Felgen, glatte Perlweiß-Haube mit Lichtband, Rauchglas-Visier und Akku-Anzeige im Trittbrett.', build() {
    const s = scooter({ ...M, sharp: false, bodyC: 0xf4f2f8, rim: 'nabenlos', glowC: 0x48e8ff, headMat: paint(0x16161c), lamp: false, exhaust: false, mirrorRound: false, liv: (x, P, sc, w, h) => { x.fillStyle = '#16161c'; x.fillRect(0, h * 0.62, w, h * 0.38); }, livBox: BOX });
    for (const sx of [-1, 1]) s.g.add(pipe([V(sx * 0.255, 0.62, -0.05), V(sx * 0.27, 0.66, 0.4), V(sx * 0.255, 0.7, 0.85)], 0.012, glow(0x48e8ff, 3), 20));
    put(s.g, strip(0.3, 0.025, 0.02, 0xe8f4ff, 5), 0, 1.06, -0.66); put(s.g, halo(0x9fe8ff, 1.4, 0.55), 0, 1.06, -0.72);
    s.g.add(profile([[-0.62, 1.16], [-0.66, 1.3], [-0.56, 1.32], [-0.5, 1.18]], 0.3, [glass(0x101018, 0.7), glass(0x101018, 0.7)], { bevel: 0.015 }));
    for (let i = 0; i < 5; i++) put(s.g, boxR(0.04, 0.008, 0.05, glow(i < 4 ? 0x46d36b : 0x2a2a30, 2.5), 0.004), -0.1 + i * 0.05, 0.338, -0.05); return { g: s.g }; } },
  { name: 'Café Scooter', d: 'Tief und schlank in Mattschwarz mit Sattel aus hellbraunem Leder, Chrom-Megafonauspuff, Lenkerendenspiegeln und einzelnem Rundscheinwerfer.', build() {
    const s = scooter({ ...C, bodyMat: matte(0x1a1a1e, 0.55, 0.3), seatC: 0x9a6a3a, rim: 'speichen', tread: 'strasse', barEnd: true, mirrors: false, barY: 1.04, lampR: 0.085,
      seat: [[0.12, 0.72], [0.16, 0.8], [0.5, 0.8], [0.62, 0.86], [0.74, 0.86], [0.78, 0.76], [0.5, 0.71]] });
    put(s.g, lathe([[0, 0.035], [0.25, 0.05], [0.45, 0.07], [0.47, 0.0]], s.chrome), 0.22, 0.27, 0.42); return { g: s.g }; } },
  { name: 'Kabinenroller', d: 'Roller mit Glaskuppel und Dachrahmen gegen Regen, in Sonnengelb, mit Scheibenwischer, LED-Licht und Seitenblinkern.', build() {
    const s = scooter({ ...M, sharp: false, bodyC: 0xffc21f, headMat: paint(0x2a2a30), lamp: false, mirrorRound: false, seatC: 0x2a2a30, liv: stripes(['#2a2a30']), livBox: BOX });
    const dome = profile([[-0.6, 1.04], [-0.62, 1.4], [-0.4, 1.7], [0.1, 1.82], [0.6, 1.76], [0.9, 1.3], [0.94, 0.98], [0.7, 0.98], [0.62, 1.4], [0.1, 1.6], [-0.3, 1.52], [-0.45, 1.06]], 0.7, [glass(0x9ad0f0, 0.22), glass(0x9ad0f0, 0.22)], { bevel: 0.2, seg: 8 }); s.g.add(dome);
    for (const sx of [-0.33, 0.33]) s.g.add(pipe([V(sx, 1.04, -0.56), V(sx, 1.58, -0.44), V(sx, 1.8, 0.05), V(sx, 1.72, 0.6), V(sx, 1.0, 0.9)], 0.018, paint(0x2a2a30), 40));
    s.g.add(rod(V(-0.05, 1.2, -0.66), V(0.22, 1.5, -0.6), 0.008, plastic(0x111111)));
    put(s.g, strip(0.32, 0.03, 0.02, 0xe8f4ff, 4), 0, 1.02, -0.66); put(s.g, halo(0xe8f4ff, 1.2, 0.5), 0, 1.02, -0.72); return { g: s.g }; } },
  { name: 'Pastell-Duo', d: 'Zweifarbig in Rosé und Weiß, mit Chrom-Stoßbügeln, Weißwandreifen, Zierleisten, Rundspiegeln und weißem Sattel mit Keder.', build() {
    const s = scooter({ ...C, bodyC: 0xf4b8c8, headMat: paint(0xf6f2ee), seatC: 0xf4f0ea, tread: 'weisswand', rim: 'scheibe', rimC: 0xf6f2ee, rimPaint: true, liv: (x, P, sc, w, h) => { x.fillStyle = '#f6f2ee'; x.fillRect(0, h * 0.0, w, h * 0.44); x.fillStyle = '#c8a0b0'; x.fillRect(0, h * 0.43, w, h * 0.02); }, livBox: BOX });
    s.g.add(pipe([V(-0.3, 0.32, -0.42), V(-0.34, 0.6, -0.56), V(0, 0.66, -0.62), V(0.34, 0.6, -0.56), V(0.3, 0.32, -0.42)], 0.014, s.chrome, 30));
    s.g.add(pipe([V(-0.27, 0.36, 0.95), V(-0.3, 0.6, 1.02), V(0, 0.66, 1.06), V(0.3, 0.6, 1.02), V(0.27, 0.36, 0.95)], 0.014, s.chrome, 30));
    for (const sx of [-1, 1]) s.g.add(pipe([V(sx * 0.265, 0.5, 0.05), V(sx * 0.27, 0.66, 0.5), V(sx * 0.262, 0.6, 0.9)], 0.008, s.chrome, 20)); return { g: s.g }; } },
  { name: 'Stadtpfeil E', d: 'Kantiger Elektro-Pendler in Petrol mit schwarzen Flanken, Akkuleiste in Grün, Zehnspeichenfelgen, LED-Augen und Nummernschildträger.', build() {
    const s = scooter({ sharp: true, cowlBev: 0.05, bodyC: 0x0f6a74, headMat: paint(0x16161c), rim: 'zehn', rimC: 0x16161c, rimPaint: true, exhaust: false, lamp: false, mirrorRound: false, brake: true,
      cowl: [[0.0, 0.32], [0.16, 0.6], [0.5, 0.74], [0.95, 0.88], [1.04, 0.8], [0.96, 0.55], [0.82, 0.36], [0.5, 0.3]], shield: [[-0.38, 0.28], [-0.5, 0.62], [-0.6, 0.96], [-0.52, 1.0], [-0.44, 0.68], [-0.32, 0.3]],
      head: [[-0.66, 0.98], [-0.62, 1.14], [-0.44, 1.18], [-0.38, 1.04], [-0.5, 0.96]], seat: [[0.12, 0.76], [0.14, 0.86], [0.6, 0.9], [0.94, 0.98], [0.96, 0.9], [0.5, 0.76]],
      liv: (x, P, sc, w, h) => { x.fillStyle = '#16161c'; x.beginPath(); const a = P(0.0, 0.3), b = P(0.95, 0.62), c = P(1.04, 0.3); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(a[0], h); x.fill(); x.fillStyle = '#46d36b'; const d = P(0.2, 0.52); x.fillRect(d[0], d[1], 0.5 * sc, 0.02 * sc); }, livBox: BOX });
    for (const sx of [-0.1, 0.1]) { put(s.g, strip(0.08, 0.03, 0.02, 0xe8f4ff, 4), sx, 1.06, -0.66); } put(s.g, halo(0xe8f4ff, 1.0, 0.5), 0, 1.06, -0.72); return { g: s.g }; } },
  { name: 'Wüstenfuchs', d: 'Abenteuer-Großroller in Mattgrau und Signalorange mit hoher Scheibe, Sturzbügeln, Alukoffern, Stollenreifen und Zusatzscheinwerfern.', build() {
    const s = scooter({ L: 1.5, wr: 0.31, ww: 0.15, bodyMat: matte(0x6a6e74, 0.6, 0.3), tread: 'stollen', rim: 'speichen', brake: true, lamp: false, barY: 1.26, barZ: -0.6, barW: 0.38, tailY: 0.82, tailZ: 1.22, shieldTop: 1.1, cowlW: 0.54,
      cowl: [[-0.05, 0.38], [0.2, 0.68], [0.6, 0.86], [1.05, 0.96], [1.18, 0.88], [1.12, 0.58], [0.86, 0.4]], shield: [[-0.5, 0.34], [-0.62, 0.64], [-0.72, 1.0], [-0.74, 1.14], [-0.6, 1.14], [-0.54, 0.82], [-0.42, 0.36]],
      head: [[-0.82, 1.02], [-0.78, 1.22], [-0.56, 1.27], [-0.5, 1.12], [-0.66, 1.0]], seat: [[0.05, 0.85], [0.1, 0.95], [0.5, 0.98], [0.9, 1.04], [0.98, 0.96], [0.5, 0.86]], headMat: paint(0xff6a1f) });
    s.g.add(profile([[-0.78, 1.24], [-0.88, 1.74], [-0.76, 1.76], [-0.64, 1.28]], 0.46, [glass(0x9ab0c8, 0.35), glass(0x9ab0c8, 0.35)], { bevel: 0.02 }));
    for (const sx of [-1, 1]) { s.g.add(pipe([V(sx * 0.2, 0.45, -0.44), V(sx * 0.4, 0.62, -0.5), V(sx * 0.36, 0.95, -0.62), V(sx * 0.2, 1.05, -0.66)], 0.016, matte(0x1a1a1e, 0.6), 20));
      put(s.g, boxR(0.16, 0.38, 0.5, metal(0xb8bec8, 0.35), 0.03), sx * 0.38, 0.78, 0.95); put(s.g, headlamp(0.045, 0xfff4d0, plastic(0x1a1a1e)), sx * 0.36, 0.66, -0.62); }
    put(s.g, strip(0.24, 0.03, 0.02, 0xe8f4ff, 4), 0, 1.12, -0.84); put(s.g, halo(0xe8f4ff, 1.2, 0.5), 0, 1.12, -0.9); return { g: s.g }; } }
];
