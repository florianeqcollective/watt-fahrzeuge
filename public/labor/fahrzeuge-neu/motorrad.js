// 13 Motorräder: Rahmen aus Rohren, Telegabel mit Gabelbrücken, Motor mit Kühlrippen, Tank mit Lackierung, Sitzbank, Schwinge mit Federbein,
// Kette, Auspuffanlage, Bremsscheiben, Scheinwerfer, Verkleidungen.
import { V, TAU, paint, matte, metal, rubber, plastic, glass, glow, leather, carbon, gripTex, canvasTex, put, mesh, boxR, pipe, rod, spring, profile, livery, lathe, wheel, halo, headlamp, strip } from './teile.js';
const T = window.THREE;
const gripM = () => new T.MeshStandardMaterial({ color: 0x18181c, roughness: 0.85, map: gripTex });
function fins(g, x, y, z, w, d, n, gap, mat, rx = 0) { const grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.x = rx; for (let i = 0; i < n; i++) put(grp, boxR(w, 0.012, d, mat, 0.004), 0, i * gap, 0); g.add(grp); return grp; }
function mirror(g, x, y, z, chrome) { g.add(rod(V(x * 0.8, y, z), V(x, y + 0.18, z + 0.04), 0.007, chrome)); put(g, boxR(0.11, 0.06, 0.03, plastic(0x1a1a1e), 0.014), x, y + 0.2, z + 0.04); put(g, mesh(new T.PlaneGeometry(0.09, 0.045), metal(0xeef6ff, 0.02)), x, y + 0.2, z + 0.057); }

// p: zf, zr, r, headY, tank, seat, tail, bodyC, liv, engine ('reihe' | 'v2' | 'e' | 'boxer'), exhaust ('tief' | 'hoch' | 'doppel' | 'mega' | 'keiner'), bars ('stummel' | 'breit' | 'ape' | 'renn'), fork ('tele' | 'usd' | 'springer'), …
function bike(p) {
  const g = new T.Group(), r = p.r ?? 0.33, rr = p.rr ?? r, zf = p.zf ?? -0.72, zr = p.zr ?? 0.7, chrome = metal(), dark = plastic(0x1a1a20), frameM = p.frameM || paint(p.frameC ?? 0x1a1a20, { metalness: 0.5 });
  const body = p.bodyM || paint(p.bodyC ?? 0xc8102e), side = p.liv ? livery(p.bodyC ?? 0xc8102e, p.livBox || [-0.6, 0.3, 0.7, 1.2], p.liv) : body;
  const H = V(0, p.headY ?? 1.0, zf + (p.rake ?? 0.3)), S = V(0, p.pivotY ?? 0.44, p.pivotZ ?? 0.12);
  // Räder
  const wf = wheel(Object.assign({ r, w: p.wf ?? 0.12, rim: 'speichen', tread: 'strasse', brake: true }, p.front || {})); put(g, wf, 0, r, zf);
  const wr = wheel(Object.assign({ r: rr, w: p.wr ?? 0.16, rim: 'speichen', tread: 'strasse', brake: false }, p.rear || p.front || {})); put(g, wr, 0, rr, zr);
  // Gabel
  const fk = p.fork || 'tele', fw = p.forkW ?? 0.09;
  if (fk === 'springer') { for (const s of [-1, 1]) { g.add(rod(V(s * fw, r, zf), V(s * fw, H.y + 0.05, H.z + 0.06), 0.014, chrome)); g.add(rod(V(s * fw, r + 0.08, zf - 0.06), V(s * fw, H.y + 0.05, H.z - 0.02), 0.012, chrome)); g.add(spring(V(s * fw, H.y - 0.3, H.z - 0.06), V(s * fw, H.y, H.z - 0.03), 0.022, 0.005, 7, chrome)); } }
  else for (const s of [-1, 1]) { const a = V(s * fw, r, zf), b = V(s * fw, H.y + 0.08, H.z + 0.03), m = a.clone().lerp(b, fk === 'usd' ? 0.42 : 0.4);
    if (fk === 'usd') { g.add(rod(a, m, 0.017, metal(0xd4af37, 0.15))); g.add(rod(m, b, 0.026, dark)); } else { g.add(rod(a, m, 0.026, p.sliderM || metal(0x9aa0aa, 0.35))); g.add(rod(m, b, 0.019, chrome)); } }
  for (const t of [0.0, 0.16]) put(g, boxR(fw * 2 + 0.08, 0.035, 0.1, metal(0x8a8e98, 0.3), 0.012), 0, H.y - 0.04 + t * 0.6, H.z + 0.03 - t * 0.25, -0.45);
  // Rahmen
  const frame = p.frame || [[H, V(0, H.y - 0.04, H.z + 0.3), V(0, 0.9, 0.12), V(0, 0.82, 0.55), V(0, 0.84, 0.86)], [V(0, H.y - 0.05, H.z), V(0, 0.5, H.z + 0.12), V(0, 0.3, 0.0), S]];
  frame.forEach(f => g.add(pipe(f, p.frameR ?? 0.024, frameM, 30)));
  // Schwinge, Federbein, Kette
  for (const s of [-1, 1]) g.add(pipe([V(s * 0.1, S.y, S.z), V(s * 0.11, (S.y + rr) / 2 + 0.01, (S.z + zr) / 2), V(s * 0.1, rr, zr)], 0.024, p.swingM || frameM, 12));
  if (p.shock !== false) for (const s of p.twinShock ? [-1, 1] : [0]) { const a = V(s * 0.12, (S.y + rr) / 2 + 0.03, (S.z + zr) / 2 + 0.05), b = V(s * 0.12, 0.84, p.twinShock ? 0.62 : 0.3); g.add(rod(a, b, 0.012, chrome)); g.add(spring(a.clone().lerp(b, 0.15), a.clone().lerp(b, 0.8), 0.03, 0.006, 8, p.springM || paint(0xffd21f))); }
  if (p.chain !== false) { const pts = []; const sp = V(0.11, S.y - 0.02, S.z + 0.03); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; const c = i < 12 ? V(0.11, rr + Math.cos(a) * 0.11, zr + Math.sin(a) * 0.11) : V(0.11, sp.y + Math.cos(a) * 0.06, sp.z + Math.sin(a) * 0.06); pts.push(c); }
    g.add(pipe([V(0.11, sp.y + 0.06, sp.z), V(0.11, rr + 0.11, zr), V(0.11, rr + 0.11 * Math.cos(1.5), zr + 0.11), V(0.11, rr - 0.11, zr), V(0.11, sp.y - 0.06, sp.z), V(0.11, sp.y, sp.z - 0.06)], 0.009, metal(0x5a5e68, 0.4), 60, true));
    put(g, mesh(new T.CylinderGeometry(0.12, 0.12, 0.012, 28).rotateZ(Math.PI / 2), metal(0x8a8e98, 0.3)), 0.11, rr, zr); }
  // Motor
  const eng = p.engine || 'reihe', em = p.engineM || metal(0x9aa0aa, 0.35), fin = p.finM || metal(0x6a6e78, 0.4);
  if (eng === 'e') { put(g, boxR(0.3, 0.34, 0.5, paint(p.battC ?? 0x2a2a30), 0.05), 0, 0.5, -0.12); for (const s of [-1, 1]) put(g, boxR(0.006, 0.02, 0.42, glow(p.glowC ?? 0x48e8ff, 3), 0.004), s * 0.153, 0.55, -0.12); put(g, mesh(new T.CylinderGeometry(0.11, 0.11, 0.16, 28).rotateZ(Math.PI / 2), metal(0x4a4e58, 0.3)), 0, S.y, S.z + 0.02); }
  else { g.add(profile([[-0.24, 0.28], [0.12, 0.26], [0.2, 0.36], [0.14, 0.52], [-0.12, 0.56], [-0.28, 0.44]], 0.3, [em, em], { bevel: 0.05 }));
    put(g, lathe([[0, 0.1], [0.02, 0.11], [0.05, 0.0]], metal(0xc8ccd4, 0.2)), 0.17, 0.4, -0.04, 0, -Math.PI / 2, 0);
    if (eng === 'v2') { for (const [a, z] of [[-0.45, -0.18], [0.45, 0.06]]) { const cyl = new T.Group(); cyl.position.set(0, 0.52, z); cyl.rotation.x = a; put(cyl, mesh(new T.CylinderGeometry(0.07, 0.08, 0.3, 20), em), 0, 0.15, 0); for (let i = 0; i < 9; i++) put(cyl, mesh(new T.CylinderGeometry(0.11, 0.11, 0.012, 24), fin), 0, 0.03 + i * 0.03, 0); put(cyl, boxR(0.16, 0.06, 0.16, chrome, 0.02), 0, 0.31, 0); g.add(cyl); } }
    else if (eng === 'boxer') { for (const s of [-1, 1]) { const cyl = new T.Group(); cyl.position.set(s * 0.18, 0.42, -0.16); cyl.rotation.z = s * Math.PI / 2; for (let i = 0; i < 8; i++) put(cyl, mesh(new T.CylinderGeometry(0.1, 0.1, 0.012, 24), fin), 0, i * 0.026, 0); put(cyl, boxR(0.16, 0.07, 0.16, chrome, 0.02), 0, 0.22, 0); g.add(cyl); } }
    else { put(g, boxR(0.26, 0.2, 0.2, em, 0.03), 0, 0.64, -0.12, -0.2); fins(g, 0, 0.56, -0.12, 0.32, 0.24, 7, 0.028, fin, -0.2); put(g, boxR(0.28, 0.06, 0.22, chrome, 0.02), 0, 0.78, -0.15, -0.2); } }
  // Auspuff
  const ex = p.exhaust || 'tief', exM = p.exM || chrome;
  if (ex !== 'keiner') { const sides = ex === 'doppel' ? [-1, 1] : [1];
    for (const s of sides) { const muffZ = ex === 'hoch' ? 0.45 : 0.55, y = ex === 'hoch' ? 0.66 : 0.36;
      g.add(pipe([V(s * 0.08, 0.6, -0.22), V(s * 0.14, 0.4, -0.34), V(s * 0.18, 0.26, -0.15), V(s * 0.2, ex === 'hoch' ? 0.5 : 0.3, 0.15), V(s * 0.2, y, muffZ - 0.15)], 0.024, exM, 40));
      const prof = ex === 'mega' ? [[0, 0.03], [0.1, 0.04], [0.42, 0.075], [0.43, 0.0]] : ex === 'hoch' ? [[0, 0.03], [0.04, 0.055], [0.36, 0.055], [0.4, 0.035], [0.41, 0.0]] : [[0, 0.03], [0.05, 0.06], [0.42, 0.06], [0.46, 0.035], [0.47, 0.0]];
      const m = lathe(prof, exM); put(g, m, s * 0.2, y, muffZ - 0.17, ex === 'hoch' ? -0.25 : -0.08); if (ex === 'hoch') put(g, boxR(0.02, 0.1, 0.3, metal(0x2a2a30, 0.3), 0.01), s * 0.26, y + 0.02, muffZ, -0.25); } }
  // Tank, Sitz, Heck
  if (p.tank !== false) g.add(profile(p.tank || [[-0.46, 0.86], [-0.36, 1.04], [-0.1, 1.1], [0.1, 1.0], [0.14, 0.86], [-0.2, 0.82]], p.tankW ?? 0.34, [side, body], { bevel: p.tankBev ?? 0.12 }));
  if (p.seat !== false) { const sm = p.seatM || leather(p.seatC ?? 0x1c1a1a); g.add(profile(p.seat || [[0.12, 0.88], [0.14, 0.96], [0.4, 0.96], [0.62, 0.94], [0.66, 0.88], [0.3, 0.85]], p.seatW ?? 0.28, [sm, sm], { bevel: 0.08 })); }
  if (p.tail) g.add(profile(p.tail, p.tailW ?? 0.24, [side, body], { bevel: 0.07 }));
  // Schutzbleche
  const ff = p.ffender ?? 'tief';
  if (ff === 'tief') g.add(profile([[zf - r * 0.9, r * 1.35], [zf - r * 0.4, r * 1.85], [zf + r * 0.35, r * 1.9], [zf + r * 0.85, r * 1.5], [zf + r * 0.78, r * 1.45], [zf + r * 0.3, r * 1.8], [zf - r * 0.4, r * 1.76], [zf - r * 0.85, r * 1.3]], 0.13, [p.fenderM || body, p.fenderM || body], { bevel: 0.02 }));
  if (ff === 'hoch') g.add(profile([[zf - 0.42, r + 0.42], [zf - 0.1, r + 0.5], [zf + 0.25, r + 0.46], [zf + 0.25, r + 0.42], [zf - 0.1, r + 0.44], [zf - 0.42, r + 0.38]], 0.16, [p.fenderM || body, p.fenderM || body], { bevel: 0.02 }));
  if (p.rfender) g.add(profile(p.rfender, 0.17, [p.rfenderM || body, p.rfenderM || body], { bevel: 0.02 }));
  // Lenker
  const b = p.bars || 'breit', by = H.y + 0.12, bz = H.z + 0.02;
  if (b === 'stummel') { for (const s of [-1, 1]) { g.add(rod(V(s * 0.1, H.y + 0.02, H.z + 0.02), V(s * 0.3, H.y - 0.02, H.z + 0.12), 0.014, chrome)); put(g, mesh(new T.CylinderGeometry(0.02, 0.02, 0.12, 14).rotateZ(Math.PI / 2), gripM()), s * 0.33, H.y - 0.025, H.z + 0.13, 0, s * 0.3, 0); } }
  else { const pts = b === 'ape' ? [V(-0.36, by + 0.08, bz + 0.18), V(-0.3, by + 0.42, bz + 0.05), V(-0.12, by + 0.08, bz), V(0.12, by + 0.08, bz), V(0.3, by + 0.42, bz + 0.05), V(0.36, by + 0.08, bz + 0.18)]
      : b === 'renn' ? [V(-0.26, by - 0.06, bz + 0.12), V(-0.18, by + 0.02, bz + 0.02), V(0.18, by + 0.02, bz + 0.02), V(0.26, by - 0.06, bz + 0.12)]
      : [V(-0.4, by + 0.04, bz + 0.16), V(-0.24, by + 0.05, bz + 0.06), V(0, by, bz), V(0.24, by + 0.05, bz + 0.06), V(0.4, by + 0.04, bz + 0.16)];
    g.add(pipe(pts, 0.014, p.barM || chrome, 30)); const e0 = pts[0], e1 = pts[pts.length - 1];
    for (const e of [e0, e1]) put(g, mesh(new T.CylinderGeometry(0.02, 0.02, 0.12, 14).rotateZ(Math.PI / 2), gripM()), e.x * 0.96, e.y, e.z, 0, Math.sign(e.x) * -0.35, 0); }
  if (p.mirrors !== false && b !== 'stummel') for (const s of [-1, 1]) mirror(g, s * 0.3, by + 0.04, bz + 0.06, chrome);
  // Scheinwerfer, Rücklicht, Fußrasten, Ständer
  if (p.lamp !== false) put(g, headlamp(p.lampR ?? 0.085, 0xfff4d0, p.lampBody), 0, p.lampY ?? H.y - 0.08, p.lampZ ?? H.z - 0.12);
  put(g, boxR(0.08, 0.035, 0.03, glow(0xff2a2a, 3), 0.01), 0, p.tailY ?? 0.92, p.tailZ ?? 0.9); put(g, halo(0xff2a2a, 0.35, 0.4), 0, p.tailY ?? 0.92, (p.tailZ ?? 0.9) + 0.03);
  for (const s of [-1, 1]) { g.add(rod(V(s * 0.12, 0.4, 0.15), V(s * 0.24, 0.39, 0.16), 0.014, dark)); }
  g.add(rod(V(-0.12, 0.36, 0.0), V(-0.26, 0.015, 0.1), 0.01, dark));
  return { g, H, S, r, rr, zf, zr, chrome, dark, body, side, frameM };
}
const num = (n, bg, fg, at) => (x, P, s, w, h) => { const [cx, cy] = P(at[0], at[1]); x.fillStyle = bg; x.beginPath(); x.arc(cx, cy, 0.1 * s, 0, TAU); x.fill(); x.fillStyle = fg; x.font = `900 ${0.12 * s}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, cx, cy + 3); };
const band = (c, y0, y1) => (x, P, s, w, h) => { const a = P(0, y1), b = P(0, y0); x.fillStyle = c; x.fillRect(0, a[1], w, b[1] - a[1]); };
const both = (...f) => (...a) => f.forEach(k => k(...a));
const plate = (txt, bg = '#f2f0ea', fg = '#111') => new T.MeshStandardMaterial({ map: canvasTex(128, 96, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = '900 70px system-ui'; x.textAlign = 'center'; x.fillText(txt, w / 2, 74); }) });

export const MOTORRAD = [
  { name: 'Café Racer', d: 'Schmal und tief: Silberner Tank mit Kniekissen, Höckersitzbank, Stummellenker, Speichenräder, verchromter Megafon-Auspuff und Rundscheinwerfer.', build() {
    const m = bike({ bodyC: 0xb8bec8, liv: band('#c8102e', 0.96, 0.99), seatC: 0x2a1a14, bars: 'stummel', exhaust: 'mega', engine: 'reihe', front: { rim: 'draht', tread: 'strasse' },
      tail: [[0.6, 0.86], [0.62, 0.98], [0.72, 1.02], [0.86, 0.96], [0.86, 0.86]] });
    for (const s of [-1, 1]) put(m.g, boxR(0.03, 0.08, 0.14, leather(0x2a1a14), 0.01), s * 0.17, 0.95, -0.12); return { g: m.g }; } },
  { name: 'Superbike', d: 'Vollverkleidetes Sportmotorrad in Weiß und Kobalt mit Doppel-LED, Lufteinlässen, Upside-down-Gabel in Gold, goldenen Felgen, Carbon-Heck und Startnummer 88.', build() {
    const wh = 0xf4f4f6, m = bike({ bodyC: wh, liv: both(band('#1a3ad8', 0.6, 0.78), num('88', '#1a3ad8', '#ffffff', [-0.35, 0.72])), livBox: [-1.0, 0.9, 0.3, 1.3], fork: 'usd', bars: 'stummel', exhaust: 'hoch', lamp: false, front: { rim: 'zehn', rimC: 0xd4af37, rimPaint: true, tread: 'slick', brake: true, caliper: 0xd4af37 }, rear: { rim: 'zehn', rimC: 0xd4af37, rimPaint: true, tread: 'slick', brake: true },
      tank: [[-0.38, 0.92], [-0.26, 1.08], [-0.02, 1.12], [0.12, 1.02], [0.14, 0.9], [-0.2, 0.86]], seat: [[0.14, 0.94], [0.16, 0.99], [0.4, 1.0], [0.44, 0.95]], tail: [[0.4, 0.92], [0.42, 1.0], [0.6, 1.08], [0.88, 1.14], [0.9, 1.06], [0.6, 0.92]], tailY: 1.05, tailZ: 0.92, wr: 0.19 });
    const fair = profile([[-1.0, 0.92], [-0.92, 1.08], [-0.72, 1.18], [-0.52, 1.22], [-0.36, 1.08], [-0.2, 0.84], [-0.06, 0.48], [0.2, 0.36], [0.24, 0.28], [-0.3, 0.3], [-0.62, 0.52], [-0.86, 0.72]], 0.42, [livery(wh, [-1.0, 0.9, 0.3, 1.3], both(band('#1a3ad8', 0.6, 0.78), num('88', '#1a3ad8', '#ffffff', [-0.35, 0.72]))), paint(wh)], { bevel: 0.12 }); m.g.add(fair);
    m.g.add(profile([[-0.74, 1.2], [-0.66, 1.36], [-0.5, 1.34], [-0.56, 1.2]], 0.34, [glass(0x2a3a5a, 0.55), glass(0x2a3a5a, 0.55)], { bevel: 0.03 }));
    for (const s of [-1, 1]) { put(m.g, strip(0.1, 0.03, 0.02, 0xe8f4ff, 5), s * 0.09, 1.0, -1.02, 0, s * 0.35, 0); put(m.g, mesh(new T.CircleGeometry(0.035, 16), plastic(0x0a0a0e)), s * 0.12, 0.88, -0.98, 0, Math.PI, 0); }
    put(m.g, halo(0xe8f4ff, 1.2, 0.5), 0, 1.0, -1.08); m.g.add(profile([[0.5, 1.04], [0.6, 1.1], [0.9, 1.16], [0.9, 1.1], [0.6, 1.02]], 0.12, [carbon(), carbon()], { bevel: 0.02 })); return { g: m.g }; } },
  { name: 'Streetfighter', d: 'Nackt und muskulös: kantiger Tank in Neongelb und Schwarz, freiliegender Gitterrohrrahmen in Rot, kurzes Heck, breiter Lenker und Vierauge-LED.', build() {
    const m = bike({ bodyC: 0xd8f01f, liv: band('#16161c', 0.88, 0.94), frameM: paint(0xd8202a, { metalness: 0.4 }), fork: 'usd', exhaust: 'hoch', lamp: false, front: { rim: 'sechs', rimC: 0x16161c, rimPaint: true, tread: 'strasse', brake: true }, rear: { rim: 'sechs', rimC: 0x16161c, rimPaint: true, brake: true }, wr: 0.19,
      tank: [[-0.42, 0.9], [-0.34, 1.08], [-0.1, 1.14], [0.12, 1.04], [0.14, 0.9], [-0.2, 0.84]], tail: [[0.5, 0.9], [0.52, 1.0], [0.84, 1.12], [0.86, 1.04], [0.6, 0.9]], tailY: 1.05, tailZ: 0.86, frameR: 0.016,
      frame: [[V(0, 1.0, -0.42), V(0.12, 0.8, -0.2), V(0.14, 0.5, 0.1)], [V(0, 1.0, -0.42), V(-0.12, 0.8, -0.2), V(-0.14, 0.5, 0.1)], [V(0.12, 0.95, -0.3), V(0.12, 0.9, 0.2), V(0.1, 0.9, 0.6)], [V(-0.12, 0.95, -0.3), V(-0.12, 0.9, 0.2), V(-0.1, 0.9, 0.6)], [V(0.12, 0.8, -0.2), V(0.12, 0.9, 0.2)], [V(-0.12, 0.8, -0.2), V(-0.12, 0.9, 0.2)]] });
    for (const [x, y] of [[-0.05, 1.0], [0.05, 1.0], [-0.07, 0.94], [0.07, 0.94]]) put(m.g, lathe([[0, 0.03], [-0.03, 0.035], [-0.04, 0.0]], plastic(0x16161c)), x, y, -0.6); for (const [x, y] of [[-0.05, 1.0], [0.05, 1.0], [-0.07, 0.94], [0.07, 0.94]]) put(m.g, mesh(new T.CircleGeometry(0.025, 16), glow(0xe8f4ff, 4)), x, y, -0.641, 0, Math.PI, 0);
    put(m.g, halo(0xe8f4ff, 1.0, 0.5), 0, 0.97, -0.7); return { g: m.g }; } },
  { name: 'Chopper', d: 'Lange Springer-Gabel, Hochlenker, Tropfentank in Candy-Violett mit Flammen, V2-Motor mit Kühlrippen, Weißwand-Vorderrad und Sissybar.', build() {
    const m = bike({ zf: -1.05, zr: 0.72, r: 0.3, rr: 0.34, headY: 1.08, rake: 0.55, fork: 'springer', bars: 'ape', engine: 'v2', exhaust: 'doppel', bodyC: 0x6a1a8a, ffender: 'keiner', front: { rim: 'draht', tread: 'weisswand', brake: false }, rear: { rim: 'draht', tread: 'weisswand', sidewall: 0.68 }, wr: 0.2, twinShock: true,
      liv: (x, P, s, w, h) => { x.fillStyle = '#ff8a1f'; for (let i = 0; i < 4; i++) { const [a, b] = P(-0.4 + i * 0.03, 0.96); x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + 40, b - 30 - i * 6, a + 90, b + 10, a + 150 + i * 10, b - 10); x.bezierCurveTo(a + 90, b + 26, a + 40, b + 16, a, b + 14); x.fill(); } }, livBox: [-0.6, 0.3, 0.7, 1.2],
      tank: [[-0.5, 0.92], [-0.42, 1.04], [-0.2, 1.08], [0.02, 1.0], [0.0, 0.92], [-0.25, 0.9]], tankW: 0.26, seat: [[0.04, 0.8], [0.08, 0.88], [0.3, 0.86], [0.46, 0.9], [0.5, 0.84], [0.25, 0.78]],
      frame: [[V(0, 1.08, -0.5), V(0, 0.96, -0.2), V(0, 0.84, 0.1), V(0, 0.82, 0.5), V(0, 0.76, 0.75)], [V(0, 1.06, -0.52), V(0, 0.5, -0.38), V(0, 0.3, -0.1), V(0, 0.36, 0.12)]], rfender: [[0.36, 0.5], [0.5, 0.74], [0.75, 0.78], [0.98, 0.62], [1.06, 0.42], [1.0, 0.42], [0.94, 0.58], [0.74, 0.72], [0.52, 0.68], [0.42, 0.5]], tailY: 0.7, tailZ: 1.02 });
    m.g.add(pipe([V(-0.16, 0.86, 0.66), V(-0.14, 1.5, 0.72), V(0, 1.6, 0.72), V(0.14, 1.5, 0.72), V(0.16, 0.86, 0.66)], 0.014, m.chrome, 40)); return { g: m.g }; } },
  { name: 'Enduro', d: 'Hochbeiniges Reiseenduro mit Stollenreifen, Speichenrädern 21/18 Zoll, hohem Schutzblech, Gepäckträger, Handprotektoren, Unterfahrschutz und Startnummerntafel.', build() {
    const m = bike({ r: 0.37, rr: 0.35, headY: 1.12, bodyC: 0xf2f2f4, liv: band('#2a6ad8', 0.96, 1.02), ffender: 'hoch', fenderM: paint(0xf2f2f4), exhaust: 'hoch', bars: 'breit', front: { rim: 'speichen', tread: 'stollen', brake: true }, rear: { rim: 'speichen', tread: 'stollen' }, wf: 0.09, wr: 0.13, pivotY: 0.5, lampR: 0.07, lampY: 1.05,
      tank: [[-0.44, 0.94], [-0.36, 1.1], [-0.08, 1.14], [0.12, 1.04], [0.12, 0.94], [-0.2, 0.9]], seat: [[-0.04, 1.0], [0.0, 1.08], [0.5, 1.06], [0.86, 1.04], [0.88, 0.98], [0.4, 0.98]], tailY: 1.0, tailZ: 0.96 });
    for (const s of [-1, 1]) put(m.g, profile([[-0.06, 0], [0.06, -0.02], [0.08, 0.06], [-0.06, 0.05]], 0.03, [paint(0x2a6ad8), paint(0x2a6ad8)], { bevel: 0.01 }), s * 0.42, m.H.y + 0.16, m.H.z + 0.2);
    put(m.g, boxR(0.28, 0.03, 0.5, metal(0x9aa0aa, 0.4), 0.01), 0, 0.26, -0.05);
    for (const z of [0.7, 0.95]) m.g.add(rod(V(-0.13, 1.06, z), V(0.13, 1.06, z), 0.01, m.dark)); return { g: m.g }; } },
  { name: 'Moto-Cross', d: 'Leichtes Sportgerät in Leuchtorange und Weiß: hoher Kotflügel, Startnummerntafel 8, Lenkerpolster, Kühlerspoiler, Stollenreifen, ohne Licht.', build() {
    const or = 0xff6a1f; const m = bike({ r: 0.37, rr: 0.34, headY: 1.14, bodyC: or, liv: band('#ffffff', 0.98, 1.06), ffender: 'hoch', fenderM: paint(0xffffff), exhaust: 'hoch', lamp: false, mirrors: false, bars: 'breit', barM: metal(0xd4af37, 0.2), fork: 'usd', front: { rim: 'speichen', rimC: 0x16161c, tread: 'stollen', brake: true }, rear: { rim: 'speichen', rimC: 0x16161c, tread: 'stollen' }, wf: 0.09, wr: 0.12, pivotY: 0.52,
      tank: [[-0.42, 0.96], [-0.34, 1.1], [-0.06, 1.12], [0.1, 1.04], [0.1, 0.96], [-0.2, 0.92]], seat: [[-0.1, 1.04], [-0.06, 1.12], [0.4, 1.1], [0.84, 1.08], [0.86, 1.03], [0.3, 1.02]], rfender: [[0.6, 1.0], [0.84, 1.08], [1.12, 1.1], [1.12, 1.05], [0.84, 1.02], [0.62, 0.96]], tailY: 1.06, tailZ: 1.1 });
    put(m.g, mesh(new T.PlaneGeometry(0.24, 0.2), plate('8', '#ffffff', '#ff6a1f')), 0, m.H.y + 0.02, m.H.z - 0.12, -0.35, Math.PI, 0);
    for (const s of [-1, 1]) m.g.add(profile([[-0.42, 0.84], [-0.3, 1.0], [-0.12, 1.02], [-0.1, 0.84], [-0.24, 0.74]], 0.02, [paint(or), paint(or)], { bevel: 0.008 })).position.x = s * 0.17;
    put(m.g, boxR(0.22, 0.05, 0.05, matte(0x16161c, 0.9), 0.02), 0, m.H.y + 0.16, m.H.z + 0.02); return { g: m.g }; } },
  { name: 'Langstrecken-Tourer', d: 'Großer Reisedampfer in Perlmutt-Champagner: breite Verkleidung mit hoher Scheibe, Boxermotor, Seitenkoffer, Topcase, Sturzbügel und Kardan statt Kette.', build() {
    const ch = 0xc8b898, m = bike({ bodyC: ch, engine: 'boxer', exhaust: 'tief', chain: false, lamp: false, bars: 'breit', front: { rim: 'y5', rimC: 0x2a2a30, rimPaint: true, brake: true }, rear: { rim: 'y5', rimC: 0x2a2a30, rimPaint: true }, wr: 0.18, headY: 1.06,
      seat: [[0.1, 0.94], [0.14, 1.02], [0.4, 1.0], [0.56, 1.08], [0.78, 1.1], [0.82, 1.02], [0.4, 0.94]], tailY: 0.98, tailZ: 1.08 });
    const fair = profile([[-0.96, 0.96], [-0.9, 1.12], [-0.72, 1.22], [-0.52, 1.24], [-0.4, 1.1], [-0.36, 0.9], [-0.56, 0.78], [-0.84, 0.8]], 0.56, [paint(ch), paint(ch)], { bevel: 0.14 }); m.g.add(fair);
    m.g.add(profile([[-0.78, 1.24], [-0.74, 1.62], [-0.62, 1.64], [-0.62, 1.26]], 0.58, [glass(0x9ab0c8, 0.32), glass(0x9ab0c8, 0.32)], { bevel: 0.03 }));
    for (const s of [-1, 1]) { put(m.g, strip(0.16, 0.035, 0.02, 0xe8f4ff, 5), s * 0.16, 1.0, -0.99, 0, s * 0.3, 0); m.g.add(profile([[0.5, 0.6], [0.48, 0.96], [0.98, 0.98], [1.02, 0.62]], 0.24, [paint(ch), paint(ch)], { bevel: 0.08 })).position.x = s * 0.36; m.g.add(pipe([V(s * 0.24, 0.3, -0.5), V(s * 0.34, 0.55, -0.48), V(s * 0.3, 0.78, -0.4)], 0.016, m.chrome, 20)); }
    put(m.g, halo(0xe8f4ff, 1.3, 0.5), 0, 1.0, -1.05); m.g.add(profile([[0.84, 1.04], [0.84, 1.36], [1.22, 1.36], [1.24, 1.04]], 0.48, [paint(ch), paint(ch)], { bevel: 0.12 }));
    put(m.g, mesh(new T.CylinderGeometry(0.05, 0.05, 0.6, 16).rotateX(Math.PI / 2 - 0.2), metal(0x4a4e58, 0.3)), 0.12, 0.42, 0.42); return { g: m.g }; } },
  { name: 'Bobber', d: 'Gekürzt und schwer: mattschwarz mit Messingdetails, Schwingsattel auf Federn, dicke Ballonreifen, V2-Motor, kurze Schutzbleche, Lenker in Messing.', build() {
    const br = metal(0xc8a040, 0.2); const m = bike({ r: 0.34, rr: 0.35, bodyM: matte(0x16161a, 0.5, 0.3), bodyC: 0x16161a, engine: 'v2', exhaust: 'doppel', exM: metal(0x2a2a30, 0.35), bars: 'breit', barM: br, fork: 'springer', front: { rim: 'draht', tread: 'ballon', sidewall: 0.6, brake: false }, rear: { rim: 'draht', tread: 'ballon', sidewall: 0.6 }, wf: 0.15, wr: 0.19, seat: false, twinShock: true, mirrors: false,
      tank: [[-0.46, 0.9], [-0.38, 1.02], [-0.16, 1.06], [0.02, 0.98], [0.0, 0.9], [-0.25, 0.88]], tankW: 0.3, rfender: [[0.4, 0.6], [0.5, 0.76], [0.72, 0.82], [0.92, 0.72], [0.98, 0.58], [0.92, 0.58], [0.86, 0.68], [0.7, 0.76], [0.52, 0.72], [0.46, 0.6]], ffender: 'keiner', tailY: 0.74, tailZ: 1.0 });
    m.g.add(profile([[0.06, 0.98], [0.1, 1.04], [0.34, 1.02], [0.36, 0.96], [0.2, 0.94]], 0.3, [leather(0x6a3a1a), leather(0x6a3a1a)], { bevel: 0.07 })); for (const s of [-1, 1]) m.g.add(spring(V(s * 0.08, 0.84, 0.3), V(s * 0.08, 0.96, 0.3), 0.025, 0.005, 6, br));
    put(m.g, mesh(new T.CylinderGeometry(0.09, 0.09, 0.02, 24).rotateZ(Math.PI / 2), br), 0.16, 0.95, -0.2); return { g: m.g }; } },
  { name: 'Scrambler', d: 'Zwischen Straße und Schotter: hochgelegter Doppelauspuff mit Hitzeschild, Lenkerstrebe, Grobstollen, Flachsitzbank, Gitter vor dem Scheinwerfer, in Olive und Creme.', build() {
    const m = bike({ bodyC: 0x5a6a3a, liv: band('#f0e6cc', 1.0, 1.06), exhaust: 'hoch', bars: 'breit', front: { rim: 'speichen', tread: 'stollen', brake: true }, rear: { rim: 'speichen', tread: 'stollen' }, wf: 0.11, wr: 0.15, ffender: 'tief', fenderM: metal(0xb8bec8, 0.3), seatC: 0x3a2a1a,
      seat: [[0.1, 0.9], [0.14, 0.98], [0.8, 0.98], [0.84, 0.9], [0.4, 0.88]], tailY: 0.92, tailZ: 0.92 });
    m.g.add(rod(V(-0.2, m.H.y + 0.17, m.H.z + 0.08), V(0.2, m.H.y + 0.17, m.H.z + 0.08), 0.01, m.chrome));
    for (let i = -2; i <= 2; i++) m.g.add(rod(V(i * 0.03, m.H.y - 0.16, m.H.z - 0.21), V(i * 0.03, m.H.y + 0.0, m.H.z - 0.21), 0.004, plastic(0x16161c))); return { g: m.g }; } },
  { name: 'Volt-Fighter', d: 'Elektro-Naked-Bike ohne Auspuff: Akkublock mit Leuchtfugen, Riemenantrieb, kantiger Tank-Deckel in Petrol, LED-Ring-Scheinwerfer, Zehnspeichenfelgen.', build() {
    const m = bike({ bodyC: 0x0f6a74, liv: band('#16161c', 0.9, 0.96), engine: 'e', exhaust: 'keiner', chain: false, lamp: false, fork: 'usd', front: { rim: 'zehn', rimC: 0x16161c, rimPaint: true, brake: true, caliper: 0x48e8ff }, rear: { rim: 'zehn', rimC: 0x16161c, rimPaint: true }, wr: 0.18,
      tank: [[-0.44, 0.86], [-0.36, 1.04], [-0.08, 1.08], [0.12, 1.0], [0.14, 0.86]], tail: [[0.5, 0.9], [0.52, 0.98], [0.86, 1.1], [0.88, 1.02], [0.6, 0.88]], tailY: 1.04, tailZ: 0.86 });
    put(m.g, mesh(new T.TorusGeometry(0.07, 0.012, 8, 32), glow(0x9fe8ff, 4)), 0, 0.95, -0.62); put(m.g, lathe([[0, 0.085], [-0.04, 0.09], [-0.06, 0.0]], plastic(0x16161c)), 0, 0.95, -0.58); put(m.g, halo(0x9fe8ff, 1.0, 0.5), 0, 0.95, -0.68);
    m.g.add(pipe([V(0.12, 0.38, 0.14), V(0.12, 0.47, 0.7), V(0.12, 0.27, 0.7), V(0.12, 0.31, 0.1)], 0.01, matte(0x16161c, 0.8), 40, true)); return { g: m.g }; } },
  { name: 'Board Track', d: 'Rennmaschine der 1910er: Fahrradrahmen in Ochsenblutrot, tief gezogener Rennlenker, keine Federung, Drahtspeichenräder, Tank zwischen den Rohren, offener Auspuff.', build() {
    const m = bike({ r: 0.36, rr: 0.36, headY: 0.98, bodyC: 0x7a1a14, frameM: paint(0x7a1a14, { metalness: 0.3 }), engine: 'v2', exhaust: 'tief', bars: 'renn', fork: 'springer', shock: false, front: { rim: 'draht', tread: 'weisswand', sidewall: 0.82, brake: false }, rear: { rim: 'draht', tread: 'weisswand', sidewall: 0.82 }, wf: 0.07, wr: 0.08, ffender: 'keiner', mirrors: false, lampR: 0.06,
      tank: [[-0.42, 0.78], [-0.4, 0.9], [0.1, 0.9], [0.12, 0.78]], tankW: 0.16, tankBev: 0.06, seat: [[0.22, 0.96], [0.24, 1.02], [0.5, 1.02], [0.52, 0.96], [0.36, 0.94]], seatC: 0x3a2a1a,
      frame: [[V(0, 0.98, -0.42), V(0, 0.92, 0.25)], [V(0, 0.98, -0.42), V(0, 0.4, 0.0)], [V(0, 0.92, 0.25), V(0, 0.4, 0.05)], [V(0, 0.92, 0.25), V(0.1, 0.36, 0.7)], [V(0, 0.92, 0.25), V(-0.1, 0.36, 0.7)]], frameR: 0.02 });
    for (const s of [-1, 1]) m.g.add(rod(V(s * 0.04, 0.96, 0.4), V(s * 0.05, 0.92, 0.25), 0.01, m.chrome)); return { g: m.g }; } },
  { name: 'Lichtrenner', d: 'Futuristisch: nabenlose Leuchtringe statt Felgen, durchgehende Verkleidung in Glanzschwarz mit Lichtkante, Fahrerplatz tief im Rumpf, Rücklicht als Band.', build() {
    const m = bike({ r: 0.4, rr: 0.4, zf: -0.85, zr: 0.85, bodyM: paint(0x0e0e14), bodyC: 0x0e0e14, engine: 'e', battC: 0x0e0e14, exhaust: 'keiner', chain: false, shock: false, fork: 'usd', lamp: false, mirrors: false, bars: 'stummel', front: { rim: 'nabenlos', glowC: 0x48e8ff, tread: 'slick' }, rear: { rim: 'nabenlos', glowC: 0x48e8ff, tread: 'slick' }, wf: 0.16, wr: 0.2, seat: false, tank: false, ffender: 'keiner', tailY: 0.86, tailZ: 1.28 });
    const sh = paint(0x0e0e14); m.g.add(profile([[-1.28, 0.62], [-1.1, 0.86], [-0.7, 1.02], [-0.3, 1.0], [0.1, 0.86], [0.6, 0.96], [1.1, 0.98], [1.3, 0.82], [1.0, 0.5], [0.3, 0.42], [-0.5, 0.42], [-1.1, 0.5]], 0.36, [sh, sh], { bevel: 0.12 }));
    for (const s of [-1, 1]) m.g.add(pipe([V(s * 0.235, 0.62, -1.15), V(s * 0.25, 0.8, -0.6), V(s * 0.25, 0.7, 0.2), V(s * 0.24, 0.86, 0.9), V(s * 0.2, 0.84, 1.26)], 0.01, glow(0x48e8ff, 3), 60));
    put(m.g, strip(0.3, 0.03, 0.02, 0xff2a4a, 4), 0, 0.86, 1.3); put(m.g, strip(0.28, 0.025, 0.02, 0xe8f4ff, 5), 0, 0.72, -1.3); put(m.g, halo(0xe8f4ff, 1.4, 0.5), 0, 0.72, -1.36);
    m.g.add(profile([[-0.72, 1.0], [-0.6, 1.14], [-0.4, 1.12], [-0.36, 1.0]], 0.3, [glass(0x101820, 0.6), glass(0x101820, 0.6)], { bevel: 0.04 })); return { g: m.g }; } },
  { name: 'Gespann', d: 'Klassisches Motorrad mit Seitenwagen in Elfenbein und Weinrot, Chromstoßstange am Boot, Ersatzrad, Speichenräder, Windschutz und Gepäckträger.', build() {
    const m = bike({ bodyC: 0x6a1424, liv: band('#f0e8d8', 0.96, 1.02), seatC: 0x2a1a14, engine: 'boxer', exhaust: 'tief', front: { rim: 'draht', tread: 'strasse', brake: true }, rear: { rim: 'draht', tread: 'strasse' }, twinShock: true, tailY: 0.94, tailZ: 0.92,
      rfender: [[0.4, 0.66], [0.52, 0.78], [0.74, 0.82], [0.96, 0.72], [1.04, 0.52], [0.98, 0.5], [0.92, 0.66], [0.74, 0.76], [0.54, 0.72], [0.46, 0.64]] });
    const iv = paint(0xf0e8d8), boat = profile([[-0.9, 0.36], [-0.72, 0.66], [-0.2, 0.8], [0.5, 0.78], [0.86, 0.62], [0.92, 0.38], [0.4, 0.26], [-0.5, 0.26]], 0.66, [iv, iv], { bevel: 0.18 }); boat.position.x = 0.95; m.g.add(boat);
    const sw = wheel({ r: 0.3, w: 0.11, rim: 'draht', tread: 'strasse' }); put(m.g, sw, 1.32, 0.3, 0.15);
    m.g.add(pipe([V(0.55, 0.45, -0.96), V(0.95, 0.42, -1.04), V(1.35, 0.45, -0.96)], 0.016, m.chrome, 20));
    for (const z of [-0.3, 0.4]) m.g.add(pipe([V(0.12, 0.36, z), V(0.5, 0.3, z), V(0.7, 0.34, z)], 0.02, m.chrome, 10));
    m.g.add(profile([[-0.66, 0.8], [-0.7, 1.04], [-0.6, 1.05], [-0.52, 0.82]], 0.52, [glass(0x9ab8d8, 0.35), glass(0x9ab8d8, 0.35)], { bevel: 0.01 })).position.x = 0.95;
    m.g.add(profile([[-0.3, 0.68], [-0.24, 0.8], [0.4, 0.82], [0.46, 0.68]], 0.46, [leather(0x6a1424), leather(0x6a1424)], { bevel: 0.08 })).position.set(0.95, 0.02, 0); return { g: m.g }; } }
];
