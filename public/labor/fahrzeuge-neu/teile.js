// Bauteile für die 50 Fahrzeug-Varianten (Kevin, 08.12.2026: „sau schlecht … zu primitiv“, „selbst gebaut, detailreich“).
// Statt Kugeln und Kästen: Karosserien aus gerundeten Seitenprofilen (Extrusion mit runder Fase), Rümpfe aus Drehkörpern,
// Reifen mit Profil, Felgen mit Speichen, Bremsscheiben, Rohre entlang von Kurven, echte Materialien (Lack mit Klarlack, Chrom, Gummi, Glas, Leuchten).
// Fahrtrichtung -z, oben +y, Maße etwa in Metern.
const T = window.THREE;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const TAU = Math.PI * 2;

// ---------- Materialien ----------
export const paint = (c, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }, o));
export const matte = (c, r = 0.62, m = 0.05) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export const metal = (c = 0xdfe4ec, r = 0.16) => new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: r });
export const rubber = () => new T.MeshStandardMaterial({ color: 0x1c1b20, roughness: 0.9, metalness: 0 });
export const plastic = (c = 0x26262c, r = 0.5) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 });
export const glass = (c = 0x9ab8d8, op = 0.3) => new T.MeshPhysicalMaterial({ color: c, metalness: 0.1, roughness: 0.03, transparent: true, opacity: op, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
export const glow = (c, k = 2.2) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.25 });
export const leather = (c = 0x2a1e1a) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, map: leatherTex });

export function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const noise = (x, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${a * Math.random()})`; x.fillRect(Math.random() * x.canvas.width, Math.random() * x.canvas.height, 2, 2); } };
export const leatherTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); noise(x, 2500, 0.25); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let i = 16; i < h; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, [3, 3]);
export const carbonTex = canvasTex(64, 64, (x, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const g = x.createLinearGradient(i * 8, j * 8, i * 8 + 8, j * 8 + 8); const a = (i + j) % 2 ? ['#2a2a30', '#101014'] : ['#18181c', '#34343c']; g.addColorStop(0, a[0]); g.addColorStop(1, a[1]); x.fillStyle = g; x.fillRect(i * 8, j * 8, 8, 8); } }, [6, 6]);
export const carbon = () => new T.MeshPhysicalMaterial({ color: 0xffffff, map: carbonTex, roughness: 0.35, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 });
export const gripTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#1a1a1e'; x.fillRect(0, 0, w, h); noise(x, 6000, 0.35); }, [4, 10]);
export const discTex = canvasTex(128, 128, (x, w) => { x.fillStyle = '#c8ccd4'; x.fillRect(0, 0, w, w); x.fillStyle = '#6a6e78'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; for (const r of [36, 48]) { x.beginPath(); x.arc(64 + Math.cos(a + r * 0.01) * r, 64 + Math.sin(a + r * 0.01) * r, 3, 0, TAU); x.fill(); } } x.fillStyle = '#3a3e48'; x.beginPath(); x.arc(64, 64, 24, 0, TAU); x.fill(); });

// ---------- Hilfen ----------
export function put(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
export const mesh = (geo, mat) => new T.Mesh(geo, mat);
export function boxR(w, h, d, mat, r = 0.02) { // abgerundeter Kasten
  const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
  const geo = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 6 }); geo.translate(0, 0, -(d - 2 * r) / 2); return mesh(geo, mat);
}
// Rohr entlang von Punkten
export function pipe(pts, r, mat, seg = 48, closed = false) { const c = new T.CatmullRomCurve3(pts, closed, 'catmullrom', 0.5); return mesh(new T.TubeGeometry(c, seg, r, 12, closed), mat); }
export function rod(a, b, r, mat, r2) { const d = b.clone().sub(a), m = mesh(new T.CylinderGeometry(r2 ?? r, r, d.length(), 14), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
// Feder (Schraubenlinie) zwischen a und b
export function spring(a, b, r, wire, turns, mat) { const d = b.clone().sub(a), len = d.length(), pts = []; for (let i = 0; i <= turns * 16; i++) { const t = i / (turns * 16), an = t * turns * TAU; pts.push(V(Math.cos(an) * r, t * len, Math.sin(an) * r)); }
  const m = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), turns * 16, wire, 6), mat); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }

// Karosserie aus Seitenprofil: pts = [[z, y], …] (geschlossen, im Uhrzeigersinn egal), Breite quer (x). smooth: Spline durch die Punkte.
// mats: [Seiten (bekommen die Lackierung als Bild), Rundum]. Die Seitenflächen bekommen UVs in Metern; livery() malt passend dazu.
export function profile(pts, width, mats, o = {}) {
  const s = new T.Shape(), P = pts.map(p => new T.Vector2(-p[0], p[1]));
  s.moveTo(P[0].x, P[0].y); if (o.sharp) P.slice(1).forEach(p => s.lineTo(p.x, p.y)); else s.splineThru(P.slice(1).concat([P[0]]));
  const bev = o.bevel ?? Math.min(width * 0.32, 0.09), depth = Math.max(0.002, width - 2 * bev);
  const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * (o.bs ?? 0.85), bevelSegments: o.seg ?? 6, curveSegments: o.cs ?? 40, steps: 1 });
  geo.translate(0, 0, -depth / 2); geo.rotateY(Math.PI / 2);
  const m = mesh(geo, Array.isArray(mats) ? mats : [mats, mats]); return m;
}
// Lackierung für Profil-Seiten: zeichnet in Metern (z vorn negativ wird zu u = -z). box = [zMin, zMax, yMin, yMax]
export function livery(base, box, draw, o = {}) {
  const [z0, z1, y0, y1] = box, W = 512, H = Math.max(64, Math.round(512 * (y1 - y0) / (z1 - z0)));
  const tex = canvasTex(W, H, (x, w, h) => { x.fillStyle = '#' + new T.Color(base).getHexString(); x.fillRect(0, 0, w, h); const sx = w / (z1 - z0), sy = h / (y1 - y0);
    // Hilfsfunktion: Meter -> Pixel (z wie im Fahrzeug, vorn negativ, vorn links im Bild)
    const P = (z, y) => [(z - z0) * sx, h - (y - y0) * sy]; draw(x, P, sx, w, h); });
  // Die Seitenflächen tragen u = -z und v = y (Meter). Umrechnung: u' = (z - z0) / L, v' = (y - y0) / H. Die zweite Seite zeigt das Bild gespiegelt (daher Nummern wie 88).
  tex.repeat.set(-1 / (z1 - z0), 1 / (y1 - y0)); tex.offset.set(-z0 / (z1 - z0), -y0 / (y1 - y0));
  return new T.MeshPhysicalMaterial(Object.assign({ map: tex, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }, o));
}
// Drehkörper entlang z (Rumpf, Tank, Düse): prof = [[z, r], …]
export function lathe(prof, mat, seg = 40) { const pts = prof.map(p => new T.Vector2(Math.max(0.0005, p[1]), p[0])); const geo = new T.LatheGeometry(pts, seg); geo.rotateX(Math.PI / 2); return mesh(geo, mat); }

// ---------- Räder ----------
// o: r, w, rim ('speichen' | 'draht' | 'y5' | 'sechs' | 'zehn' | 'scheibe' | 'nabenlos' | 'stern3'), rimC, tread ('strasse' | 'stollen' | 'slick' | 'weisswand' | 'ballon'), brake (Bremsscheibe), glowC
const treadTex = {};
function tread(kind) {
  if (treadTex[kind]) return treadTex[kind];
  return (treadTex[kind] = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#1c1b20'; x.fillRect(0, 0, w, h); noise(x, 900, 0.12); x.fillStyle = '#0c0c10';
    if (kind === 'strasse' || kind === 'ballon') { for (const v of [0.3, 0.5, 0.7]) x.fillRect(0, h * v - 1.5, w, 3); for (let i = 0; i < 32; i++) { x.save(); x.translate(i * 8, h * 0.5); x.rotate(0.5); x.fillRect(-0.8, -h * 0.22, 1.6, h * 0.16); x.restore(); } }
    if (kind === 'weisswand') { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, w, h * 0.14); x.fillRect(0, h * 0.86, w, h * 0.14); x.fillStyle = '#0c0c10'; for (const v of [0.4, 0.6]) x.fillRect(0, h * v - 1, w, 2); }
    if (kind === 'slick') { x.fillStyle = '#ffd21f'; x.fillRect(0, h * 0.06, w, 2); x.fillRect(0, h * 0.92, w, 2); } }, [kind === 'weisswand' ? 18 : 20, 1]));
}
export function wheel(o) {
  const g = new T.Group(), spin = new T.Group(); g.add(spin); const r = o.r, w = o.w, side = o.sidewall ?? (o.tread === 'ballon' ? 0.55 : 0.74), ri = r * side;
  // Reifen: Superellipse im Querschnitt, gedreht um die Achse
  const pts = []; const n = o.tread === 'slick' ? 5 : 3.2;
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI, c = Math.cos(a), s = Math.sin(a); const px = Math.pow(Math.abs(c), 2 / n), py = Math.sign(s) * Math.pow(Math.abs(s), 2 / n); pts.push(new T.Vector2(ri + (r - ri) * px, py * w / 2)); }
  const tg = new T.LatheGeometry(pts, 56); tg.rotateZ(Math.PI / 2);
  const tm = new T.MeshStandardMaterial({ color: 0xffffff, map: tread(o.tread || 'strasse'), roughness: 0.88 });
  spin.add(mesh(tg, tm));
  if (o.tread === 'stollen') { const lug = new T.BoxGeometry(w * 0.32, r * 0.07, r * 0.1), im = new T.InstancedMesh(lug, rubber(), 64), m4 = new T.Object3D();
    for (let i = 0; i < 64; i++) { const a = i / 32 * Math.PI, sx = (i % 2 ? 1 : -1) * w * 0.22; m4.position.set(sx, Math.cos(a) * r, Math.sin(a) * r); m4.rotation.set(a, 0, 0); m4.updateMatrix(); im.setMatrixAt(i, m4.matrix); } spin.add(im); }
  const rimC = o.rimC ?? 0xd8dde6, rimM = o.rimPaint ? paint(rimC, { metalness: 0.6 }) : metal(rimC, 0.2), rr = ri * 0.98;
  // Felgenbett
  spin.add(mesh(new T.CylinderGeometry(rr, rr, w * 0.62, 48, 1, true).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: rimC, metalness: 1, roughness: 0.25, side: T.DoubleSide })));
  for (const sx of [-1, 1]) spin.add(put(new T.Group(), mesh(new T.TorusGeometry(rr, r * 0.025, 8, 48), rimM), sx * w * 0.31, 0, 0, 0, Math.PI / 2, 0));
  const hub = mesh(new T.CylinderGeometry(r * 0.14, r * 0.16, w * 0.75, 20).rotateZ(Math.PI / 2), metal(0xb8bec8, 0.3)); spin.add(hub);
  const rim = o.rim || 'y5';
  if (rim === 'draht') { const sp = new T.CylinderGeometry(0.0035, 0.0035, 1, 4); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, sx = (i % 2 ? 1 : -1) * w * 0.25; const p0 = V(sx * 1.1, Math.cos(a + 0.3) * r * 0.12, Math.sin(a + 0.3) * r * 0.12), p1 = V(sx * 0.5, Math.cos(a) * rr, Math.sin(a) * rr); spin.add(rod(p0, p1, 0.004, metal(0xe8ecf2, 0.1))); } }
  else if (rim === 'speichen') { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; for (const sx of [-1, 1]) spin.add(rod(V(sx * w * 0.2, Math.cos(a) * r * 0.13, Math.sin(a) * r * 0.13), V(sx * w * 0.12, Math.cos(a + 0.25) * rr, Math.sin(a + 0.25) * rr), 0.005, metal(0xe8ecf2, 0.1))); } }
  else if (rim === 'scheibe') { for (const sx of [-1, 1]) { const d = mesh(new T.CylinderGeometry(rr, r * 0.15, 0.02, 40).rotateZ(sx * Math.PI / 2), rimM); d.position.x = sx * w * 0.22; spin.add(d); } }
  else if (rim === 'nabenlos') { spin.remove(hub); const ring = mesh(new T.TorusGeometry(rr * 0.92, r * 0.05, 10, 56), glow(o.glowC ?? 0x48e8ff, 3)); ring.rotation.y = Math.PI / 2; spin.add(ring); }
  else { const nS = { y5: 5, sechs: 6, zehn: 10, stern3: 3 }[rim] || 5, sh = new T.Shape(), wd = { zehn: 0.06, stern3: 0.2, sechs: 0.12 }[rim] ?? 0.15;
    sh.moveTo(-wd * r * 0.7, r * 0.12); sh.lineTo(-wd * r, rr * 0.97); sh.lineTo(wd * r, rr * 0.97); sh.lineTo(wd * r * 0.7, r * 0.12); sh.lineTo(-wd * r * 0.7, r * 0.12);
    const sg = new T.ExtrudeGeometry(sh, { depth: w * 0.14, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); sg.rotateY(Math.PI / 2); sg.translate(w * 0.12, 0, 0);
    for (let i = 0; i < nS; i++) { const m = mesh(sg, rimM); m.rotation.x = i / nS * TAU; spin.add(m); if (rim === 'y5') { const m2 = mesh(sg, rimM); m2.rotation.x = i / nS * TAU + 0.22; m2.scale.set(1, 0.98, 0.6); spin.add(m2); } } }
  if (o.brake) { const disc = mesh(new T.CylinderGeometry(r * 0.62, r * 0.62, 0.012, 40).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ map: discTex, metalness: 0.9, roughness: 0.3 })); disc.position.x = -w * 0.38; spin.add(disc);
    const cal = boxR(0.05, r * 0.26, r * 0.18, paint(o.caliper ?? 0xe3192b), 0.015); cal.position.set(-w * 0.42, r * 0.38, -r * 0.3); cal.rotation.x = 0.7; g.add(cal); }
  g.userData = { spin, r }; return g;
}

// ---------- Leuchten ----------
let glowSprite;
export function halo(c, s, op = 0.55) { if (!glowSprite) glowSprite = canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const sp = new T.Sprite(new T.SpriteMaterial({ map: glowSprite, color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.set(s, s, 1); return sp; }
// Rundscheinwerfer mit Chromtopf, Reflektor und Glas; blickt nach -z
export function headlamp(r, c = 0xfff4d0, body) {
  const g = new T.Group(); g.add(lathe([[0.0, r * 0.55], [-r * 0.5, r * 0.95], [-r * 0.75, r], [-r * 0.8, r * 0.98]], body || metal(0xe8ecf2, 0.12)));
  const refl = mesh(new T.SphereGeometry(r * 0.9, 24, 12, 0, TAU, 0, Math.PI / 2), metal(0xffffff, 0.05)); refl.rotation.x = Math.PI / 2; refl.position.z = -r * 0.4; refl.scale.z = 0.4; g.add(refl);
  g.add(put(new T.Group(), mesh(new T.CircleGeometry(r * 0.32, 20), glow(c, 4)), 0, 0, -r * 0.6, 0, Math.PI, 0));
  const lens = mesh(new T.SphereGeometry(r * 0.96, 24, 10, 0, TAU, 0, Math.PI * 0.18), glass(0xffffff, 0.25)); lens.rotation.x = -Math.PI / 2; lens.position.z = -r * 0.2; g.add(lens);
  g.add(put(new T.Group(), halo(c, r * 9, 0.4), 0, 0, -r)); return g;
}
export function strip(w, h, d, c, k = 3) { const g = new T.Group(); g.add(boxR(w, h, d, glow(c, k), Math.min(h, d) * 0.45)); return g; }
