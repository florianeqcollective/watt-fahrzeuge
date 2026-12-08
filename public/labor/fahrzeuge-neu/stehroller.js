// 12 Stehroller: Trittbrett, Lenkstange mit Klappgelenk, Gabel, Lenker, Anzeige, Schutzbleche, Federung, Leuchten.
import { V, TAU, paint, matte, metal, rubber, plastic, glass, glow, leather, carbon, gripTex, canvasTex, put, mesh, boxR, pipe, rod, spring, profile, lathe, wheel, halo, headlamp, strip } from './teile.js';
const T = window.THREE;
const gripM = () => new T.MeshStandardMaterial({ color: 0x18181c, roughness: 0.85, map: gripTex });
function screen(txt, c = '#48e8ff') { return new T.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 1.2, color: 0x000000, emissiveMap: canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#05080c'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.font = '900 34px system-ui'; x.textAlign = 'center'; x.fillText(txt, w / 2, 40); x.fillRect(14, 50, 70, 5); x.fillStyle = '#2a3a44'; x.fillRect(84, 50, 30, 5); }) }); }

// p: deckL, deckW, deckH, deckY, r (Rad), barY, stemM, deckM, fr/rr (Radoptionen) …
function kick(p) {
  const g = new T.Group(), r = p.r ?? 0.1, rf = p.rf ?? r, zf = p.zf ?? -0.5, zr = p.zr ?? 0.44, dy = p.deckY ?? r * 0.75, dh = p.deckH ?? 0.05, dl = p.deckL ?? 0.66, dw = p.deckW ?? 0.16;
  const stemM = p.stemM || metal(0xc8ccd4, 0.25), deckM = p.deckM || paint(p.c ?? 0x2a2a30), dark = plastic(0x1e1e24);
  g.add(profile(p.deckProf || [[-dl / 2, dy], [dl / 2 - 0.05, dy], [dl / 2 + 0.02, dy + dh * 0.6], [dl / 2 - 0.04, dy + dh], [-dl / 2, dy + dh], [-dl / 2 - 0.04, dy + dh * 0.5]], dw, [deckM, deckM], { bevel: Math.min(0.02, dw * 0.2), sharp: !p.roundDeck }));
  if (p.grip !== false) put(g, boxR(dw * 0.84, 0.006, dl * 0.88, p.gripM || gripM(), 0.003), 0, dy + dh + 0.004, 0);
  const hx = V(0, dy + dh * 0.5, -dl / 2), head = V(0, p.headY ?? dy + 0.26, zf + 0.06), top = V(0, p.barY ?? 1.0, zf + 0.02 - (p.lean ?? 0.06));
  if (p.neck !== false) g.add(pipe([hx, V(0, dy + dh, -dl / 2 - 0.05), head], p.neckR ?? 0.025, stemM, 12));
  g.add(rod(head.clone().add(V(0, -0.03, 0)), head.clone().add(V(0, 0.12, -0.01)), p.stemR ? p.stemR * 1.3 : 0.03, stemM));
  g.add(rod(head, top, p.stemR ?? 0.022, stemM));
  if (p.hinge !== false) { put(g, boxR(0.07, 0.08, 0.08, metal(0x6a6e78, 0.35), 0.015), 0, head.y + 0.05, head.z); g.add(rod(V(0.04, head.y + 0.02, head.z), V(0.05, head.y + 0.12, head.z - 0.02), 0.008, paint(p.acc ?? 0xe3192b))); }
  if (p.forkSpring) { for (const s of [-1, 1]) { g.add(rod(V(s * 0.05, rf, zf), V(s * 0.045, head.y, head.z), 0.012, dark)); g.add(spring(V(s * 0.05, rf + 0.04, zf + 0.01), V(s * 0.045, rf + 0.16, zf + 0.03), 0.02, 0.004, 6, paint(p.acc ?? 0xff7a1f))); } }
  else if (rf > 0.01) for (const s of [-1, 1]) g.add(rod(V(s * 0.04, rf, zf), V(s * 0.03, head.y, head.z), 0.011, stemM));
  const bw = p.barW ?? 0.24; g.add(pipe([V(-bw, top.y - 0.01, top.z + 0.02), V(-bw * 0.4, top.y, top.z), V(bw * 0.4, top.y, top.z), V(bw, top.y - 0.01, top.z + 0.02)], 0.014, p.barM || stemM, 16));
  for (const s of [-1, 1]) { put(g, mesh(new T.CylinderGeometry(0.019, 0.019, 0.11, 14).rotateZ(Math.PI / 2), p.gripsM || gripM()), s * (bw + 0.03), top.y - 0.012, top.z + 0.025); if (p.lever !== false) g.add(rod(V(s * bw * 0.55, top.y + 0.005, top.z - 0.01), V(s * (bw - 0.01), top.y - 0.01, top.z - 0.06), 0.005, metal(0x2a2a30, 0.3))); }
  if (p.display) { put(g, boxR(0.1, 0.03, 0.065, dark, 0.012), 0, top.y + 0.02, top.z + 0.01, -0.5); put(g, mesh(new T.PlaneGeometry(0.08, 0.04), screen(p.display, p.screenC)), 0, top.y + 0.04, top.z + 0.016, -Math.PI / 2 + 0.5); }
  if (p.lamp) put(g, headlamp(0.03, 0xfff4d0, plastic(0x1e1e24)), 0, p.lampY ?? head.y + 0.25, p.lampY ? zf : head.z - 0.035);
  const W = [];
  if (!p.noFront) { const wf = wheel(Object.assign({ r: rf, w: p.ww ?? 0.05, rim: 'y5', tread: 'strasse' }, p.fr || {})); put(g, wf, 0, rf, zf); W.push(wf); }
  if (!p.noRear) { const wr = wheel(Object.assign({ r, w: p.ww ?? 0.05, rim: 'y5', tread: 'strasse' }, p.rr || p.fr || {})); put(g, wr, 0, r, zr); W.push(wr);
    for (const s of [-1, 1]) g.add(rod(V(s * 0.035, r, zr), V(s * 0.04, dy + dh * 0.4, dl / 2 - 0.08), 0.01, stemM));
    if (p.fender !== false) { const fm = p.fenderM || deckM; g.add(profile([[zr - r * 1.05, dy + dh], [zr - r * 0.4, r * 2.0 + 0.02], [zr + r * 0.5, r * 1.95], [zr + r * 1.1, r * 1.1], [zr + r * 1.0, r * 1.0], [zr + r * 0.45, r * 1.8], [zr - r * 0.4, r * 1.85], [zr - r * 0.95, dy + dh - 0.01]], Math.max(0.05, (p.ww ?? 0.05) * 1.3), [fm, fm], { bevel: 0.012 }));
      put(g, boxR(0.05, 0.012, 0.02, glow(0xff2a2a, 3), 0.005), 0, r * 1.55, zr + r * 1.0); put(g, halo(0xff2a2a, 0.25, 0.4), 0, r * 1.55, zr + r * 1.08); } }
  if (p.frontFender) g.add(profile([[zf - rf * 1.0, rf * 1.2], [zf - rf * 0.5, rf * 1.95], [zf + rf * 0.4, rf * 2.0], [zf + rf * 0.95, rf * 1.4], [zf + rf * 0.85, rf * 1.35], [zf + rf * 0.35, rf * 1.88], [zf - rf * 0.45, rf * 1.85], [zf - rf * 0.92, rf * 1.15]], Math.max(0.05, (p.ww ?? 0.05) * 1.3), [p.fenderM || deckM, p.fenderM || deckM], { bevel: 0.012 }));
  if (p.stand !== false) g.add(rod(V(-0.08, dy, 0.05), V(-0.16, 0.012, 0.12), 0.008, dark));
  return { g, W, head, top, dy, dh, dl, dw, stemM, deckM, dark, zf, zr, r, rf };
}
const woodMap = canvasTex(256, 64, (x, w, h) => { const cols = ['#c8904a', '#b8803e', '#d49c56']; for (let i = 0; i < 4; i++) { x.fillStyle = cols[i % 3]; x.fillRect(0, i * 16, w, 16); x.fillStyle = 'rgba(90,50,20,.5)'; x.fillRect(0, i * 16 + 15, w, 1); for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(120,70,30,.35)'; x.beginPath(); x.moveTo(0, i * 16 + 3 + k * 2); x.bezierCurveTo(w * 0.3, i * 16 + k * 2, w * 0.6, i * 16 + 6 + k * 2, w, i * 16 + 3 + k * 2); x.stroke(); } } }, [4, 4]);
const wood = () => new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, map: woodMap, clearcoat: 0.6 });
function bell(g, x, y, z) { put(g, lathe([[0, 0.03], [-0.01, 0.034], [-0.03, 0.03], [-0.04, 0.0]], metal(0xe8d080, 0.15)), x, y + 0.03, z, -Math.PI / 2); }

export const STEHROLLER = [
  { name: 'Holzroller', d: 'Tretroller mit Trittbrett aus geöltem Holz, Ballonreifen mit Weißwand auf Drahtspeichen, Chromlenkstange, Ledergriffen und Messingklingel.', build() {
    const k = kick({ r: 0.15, ww: 0.06, deckM: wood(), deckH: 0.035, deckL: 0.72, deckW: 0.2, roundDeck: true, grip: false, fr: { rim: 'draht', tread: 'weisswand', sidewall: 0.62 }, gripsM: leather(0x8a5a30), hinge: false, lever: false, fenderM: metal(0xd8dce4, 0.2), barY: 1.0 });
    bell(k.g, -0.12, k.top.y, k.top.z); return { g: k.g }; } },
  { name: 'Pendler E', d: 'Elektro-Tretroller in Graphit mit Anzeige im Lenker, Frontlicht, Federgabel, Schutzblechen, 10-Zoll-Reifen und Akku im Trittbrett mit Leuchtleiste.', build() {
    const k = kick({ r: 0.13, ww: 0.065, c: 0x3a3c44, deckH: 0.07, deckW: 0.17, display: '18', lamp: true, forkSpring: true, frontFender: true, stemM: paint(0x3a3c44, { metalness: 0.6 }), acc: 0x46d36b, fr: { rim: 'sechs', rimC: 0x22242a, rimPaint: true } });
    for (const s of [-1, 1]) put(k.g, boxR(0.006, 0.012, k.dl * 0.7, glow(0x46d36b, 3), 0.004), s * (k.dw / 2 + 0.004), k.dy + 0.03, 0); return { g: k.g }; } },
  { name: 'Stunt-Kicker', d: 'Kompakter Stunt-Roller mit einteiligem Y-Lenker in eloxiertem Violett, Metallkern-Rollen, Pegs am Hinterrad und gemustertem Griffbelag.', build() {
    const an = metal(0x8a3adf, 0.28); const k = kick({ r: 0.06, ww: 0.026, deckH: 0.04, deckL: 0.52, deckW: 0.12, zf: -0.36, zr: 0.32, stemM: an, barM: an, hinge: false, lever: false, fender: false, barY: 0.82, lean: 0.01, fr: { rim: 'stern3', rimC: 0x8a3adf, tread: 'slick', sidewall: 0.55 }, deckM: paint(0x16161c), neckR: 0.03, stemR: 0.026 });
    for (const s of [-1, 1]) put(k.g, mesh(new T.CylinderGeometry(0.018, 0.018, 0.09, 14).rotateZ(Math.PI / 2), metal(0xd8dce4, 0.2)), s * 0.06, 0.06, 0.32);
    k.g.add(rod(V(-0.14, 0.82, -0.35), V(0, 0.66, -0.34), 0.016, an)); k.g.add(rod(V(0.14, 0.82, -0.35), V(0, 0.66, -0.34), 0.016, an));
    k.g.add(rod(V(0, 0.08, 0.17), V(0, 0.09, 0.3), 0.01, metal(0x1a1a1e, 0.3))); return { g: k.g }; } },
  { name: 'Gelände E', d: 'Elektro-Geländeroller mit dicken Stollenreifen, Doppelfederung vorn und hinten, Unterfahrschutz, zwei Scheinwerfern und orangefarbenen Federn.', build() {
    const k = kick({ r: 0.17, ww: 0.11, c: 0x1e1e24, deckH: 0.08, deckW: 0.22, deckL: 0.74, deckY: 0.2, zf: -0.58, zr: 0.52, forkSpring: true, display: '42', screenC: '#ff8a1f', acc: 0xff7a1f, frontFender: true, stemR: 0.03, barW: 0.3, fr: { rim: 'sechs', rimC: 0xff7a1f, rimPaint: true, tread: 'stollen', sidewall: 0.6 } });
    k.g.add(spring(V(0, 0.2, 0.42), V(0, 0.31, 0.33), 0.035, 0.007, 7, paint(0xff7a1f)));
    put(k.g, boxR(0.2, 0.015, 0.6, metal(0x8a8e98, 0.4), 0.005), 0, 0.18, 0);
    for (const s of [-1, 1]) put(k.g, headlamp(0.032, 0xfff4d0, plastic(0x16161c)), s * 0.06, 0.75, -0.6); return { g: k.g }; } },
  { name: 'Faltflitzer', d: 'Schlanker Alu-Klapproller mit sichtbarem Klappgelenk, Tragegurt, kleinen Hartgummirollen, gebürstetem Metall und Hinterrad-Bremsschutzblech.', build() {
    const al = metal(0xd0d4dc, 0.35); const k = kick({ r: 0.085, ww: 0.035, deckM: al, stemM: al, deckH: 0.03, deckL: 0.6, deckW: 0.13, fr: { rim: 'zehn', rimC: 0x2a2a30, rimPaint: true, tread: 'slick' }, fenderM: al });
    k.g.add(pipe([V(0.02, k.head.y + 0.15, k.head.z - 0.02), V(0.05, 0.4, -0.1), V(0.03, k.dy + 0.04, 0.25)], 0.012, matte(0x2a2a30, 0.9), 20)); return { g: k.g }; } },
  { name: 'Lastenroller', d: 'Langer Tretroller mit Transportfläche vorn: Holzkiste auf Rahmen, breites Trittbrett, Federgabel, Ständer und Reflektoren.', build() {
    const k = kick({ r: 0.14, ww: 0.06, c: 0x2a6a4a, deckL: 0.8, deckW: 0.2, deckH: 0.05, zf: -0.95, zr: 0.5, headY: 0.4, forkSpring: true, lamp: true, lampY: 0.5, fr: { rim: 'y5', rimC: 0x2a6a4a, rimPaint: true } });
    const fr = metal(0x2a2a30, 0.4); for (const s of [-1, 1]) k.g.add(pipe([V(s * 0.16, 0.18, -0.42), V(s * 0.17, 0.22, -0.65), V(s * 0.16, 0.28, -0.85)], 0.012, fr, 10));
    put(k.g, boxR(0.38, 0.22, 0.36, wood(), 0.02), 0, 0.36, -0.64);
    for (const s of [-1, 1]) put(k.g, boxR(0.04, 0.02, 0.006, glow(0xffa21f, 2), 0.004), s * 0.2, 0.38, -0.46); return { g: k.g }; } },
  { name: 'Dreirad-Kicker', d: 'Tretroller mit zwei Vorderrädern an einer Neigeachse: man lenkt durch Gewichtsverlagerung. Breite Achse in Rot, Lenker mit Schaumgriffen.', build() {
    const k = kick({ r: 0.1, ww: 0.045, c: 0xc8102e, deckW: 0.16, noFront: true, fr: { rim: 'sechs', rimC: 0xf3f0ea, rimPaint: true } });
    for (const s of [-1, 1]) { const w = wheel({ r: 0.1, w: 0.045, rim: 'sechs', rimC: 0xf3f0ea, rimPaint: true }); put(k.g, w, s * 0.17, 0.1, k.zf); }
    put(k.g, boxR(0.38, 0.04, 0.06, paint(0xc8102e), 0.015), 0, 0.12, k.zf); return { g: k.g }; } },
  { name: 'Lichtband', d: 'Futuristischer Roller ohne Naben: leuchtende Ringe als Räder, Lenkstange als geschwungene weiße Klinge, Trittbrett mit Leuchtkante.', build() {
    const wh = paint(0xf4f4f8); const k = kick({ r: 0.13, ww: 0.05, deckM: wh, deckH: 0.04, deckW: 0.16, roundDeck: true, fr: { rim: 'nabenlos', glowC: 0x48e8ff, tread: 'slick' }, stemM: wh, hinge: false, fender: false, neck: false, stand: false });
    k.g.add(profile([[-0.55, 0.12], [-0.3, 0.1], [-0.3, 0.16], [-0.52, 0.3], [-0.55, 1.0], [-0.6, 1.0], [-0.6, 0.3]], 0.05, [wh, wh], { bevel: 0.02 }));
    for (const s of [-1, 1]) put(k.g, boxR(0.006, 0.01, 0.6, glow(0x48e8ff, 3), 0.004), s * 0.085, 0.13, 0);
    for (const s of [-1, 1]) k.g.add(rod(V(s * 0.03, 0.13, 0.44), V(s * 0.04, 0.12, 0.3), 0.012, wh)); return { g: k.g }; } },
  { name: 'Rennkeil', d: 'Aerodynamischer Rennroller mit Carbon-Verkleidung an der Lenkstange, Startnummer, Slicks auf Scheibenrädern und tief gezogenem Lenker.', build() {
    const k = kick({ r: 0.11, ww: 0.04, deckM: carbon(), deckH: 0.035, deckW: 0.14, deckL: 0.7, zf: -0.52, barY: 0.86, barW: 0.18, lean: 0.12, fr: { rim: 'scheibe', rimC: 0xffd21f, rimPaint: true, tread: 'slick' }, stemM: carbon(), hinge: false });
    k.g.add(profile([[-0.54, 0.3], [-0.6, 0.55], [-0.56, 0.8], [-0.46, 0.82], [-0.48, 0.55], [-0.46, 0.32]], 0.1, [carbon(), carbon()], { bevel: 0.03 }));
    const n = mesh(new T.PlaneGeometry(0.14, 0.1), new T.MeshStandardMaterial({ map: canvasTex(128, 96, (x, w, h) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = '900 64px system-ui'; x.textAlign = 'center'; x.fillText('8', w / 2, 72); }) }));
    put(k.g, n, 0, 0.6, -0.625, 0, Math.PI, 0); return { g: k.g }; } },
  { name: 'Ballon-Klassik', d: 'Hoher Retro-Roller mit 16-Zoll-Ballonreifen, cremefarbenem Rahmen, roten Schutzblechen, Gepäckträger, Klingel und Rundscheinwerfer.', build() {
    const cr = paint(0xf0e6cc), rd = paint(0xc8202a); const k = kick({ r: 0.2, ww: 0.075, deckM: cr, stemM: cr, deckY: 0.17, deckH: 0.04, deckL: 0.7, deckW: 0.18, zf: -0.6, zr: 0.55, barY: 1.06, fr: { rim: 'speichen', tread: 'ballon', sidewall: 0.58 }, fenderM: rd, frontFender: true, gripsM: leather(0x5a3420), acc: 0xc8202a, lamp: true });
    k.g.add(pipe([V(-0.1, 0.45, 0.5), V(-0.1, 0.46, 0.3)], 0.01, rd, 4)); k.g.add(pipe([V(0.1, 0.45, 0.5), V(0.1, 0.46, 0.3)], 0.01, rd, 4));
    bell(k.g, 0.14, k.top.y, k.top.z); return { g: k.g }; } },
  { name: 'Schwebebrett', d: 'Ohne Räder: das Trittbrett schwebt auf vier leuchtenden Düsen, Lenkstange mit Neigungsanzeige, Gehäuse in Weiß und Magenta.', build() {
    const wh = paint(0xf4f2f8), mg = paint(0xff2e9a); const k = kick({ r: 0.1, rf: 0.001, deckY: 0.22, deckM: wh, deckH: 0.06, deckW: 0.28, deckL: 0.86, roundDeck: true, noRear: true, noFront: true, stemM: mg, display: '0°', screenC: '#ff2e9a', hinge: false, fender: false, stand: false, zf: -0.42, headY: 0.32 });
    const pods = [];
    for (const [x, z] of [[-0.12, -0.3], [0.12, -0.3], [-0.12, 0.3], [0.12, 0.3]]) { put(k.g, lathe([[0.04, 0.0], [0.02, 0.06], [-0.02, 0.07], [-0.04, 0.05]], plastic(0x2a2a30)), x, 0.2, z, Math.PI / 2); put(k.g, mesh(new T.CircleGeometry(0.05, 20), glow(0xff2e9a, 4)), x, 0.155, z, Math.PI / 2); pods.push(put(k.g, halo(0xff2e9a, 0.5, 0.6), x, 0.12, z)); }
    for (const s of [-1, 1]) put(k.g, boxR(0.006, 0.012, 0.8, glow(0xff2e9a, 3), 0.004), s * 0.142, 0.25, 0);
    return { g: k.g, anim: (t) => { k.g.position.y = 0.05 + Math.sin(t * 2.5) * 0.02; pods.forEach(p => p.material.opacity = 0.45 + Math.random() * 0.2); } }; } },
  { name: 'Kraftpaket', d: 'Schwerer Elektro-Roller mit breitem Trittbrett, zwei Motoren, Blinkern, Federbein hinten, Scheibenbremsen und Gehäuse in Signalorange.', build() {
    const k = kick({ r: 0.15, ww: 0.09, c: 0xff6a1f, deckH: 0.09, deckW: 0.26, deckL: 0.78, deckY: 0.18, zf: -0.6, zr: 0.54, forkSpring: true, display: '65', screenC: '#ffd21f', lamp: true, frontFender: true, stemR: 0.032, barW: 0.3, fr: { rim: 'zehn', rimC: 0x1e1e24, rimPaint: true, brake: true } });
    k.g.add(spring(V(0, 0.2, 0.44), V(0, 0.33, 0.36), 0.04, 0.007, 7, paint(0xffd21f)));
    for (const s of [-1, 1]) { put(k.g, boxR(0.04, 0.02, 0.025, glow(0xffa21f, 3), 0.008), s * 0.34, k.top.y - 0.01, k.top.z + 0.02); put(k.g, boxR(0.04, 0.02, 0.025, glow(0xffa21f, 3), 0.008), s * 0.1, 0.36, 0.72); }
    return { g: k.g }; } }
];
