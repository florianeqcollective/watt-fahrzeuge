// Fahrzeuge: Daten, Karosserien, Räder, gemeinsame Hilfen. Eigener Entwurf im Comic-Stil.
const T = THREE;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const Yv = new T.Vector3(0, 1, 0);
export const Zv = new T.Vector3(0, 0, 1);

const gm = new T.DataTexture(new Uint8Array([70, 140, 205, 255]), 4, 1, T.LuminanceFormat);
gm.minFilter = gm.magFilter = T.NearestFilter; gm.needsUpdate = true;
export const INK = new T.MeshBasicMaterial({ color: 0x07030f, side: T.BackSide });
export const toon = (c, o) => new T.MeshToonMaterial(Object.assign({ color: c, gradientMap: gm }, o || {}));
export const glowy = (c, k) => toon(c, { emissive: new T.Color(c).multiplyScalar(k == null ? 0.4 : k) });
export const gradientMap = gm;

export function inked(parent, mesh, k) {
  const o = new T.Mesh(mesh.geometry, INK);
  o.position.copy(mesh.position); o.rotation.copy(mesh.rotation);
  o.scale.copy(mesh.scale).multiplyScalar(1 + (k == null ? 0.06 : k));
  parent.add(o, mesh); return mesh;
}
// Abgerundete Kanten (Stage 0.26.0, Wunsch Flo 08.12.2026, 18:07: glatte, runde Formen wie in der Videovorlage): Eine Box mit 2 Unterteilungen je Achse, deren Kantenpunkte
// auf einen Radius r um den inneren Kern gezogen werden; die Normalen zeigen vom Kern nach außen und glätten so die Beleuchtung. Der Typ bleibt BoxGeometry.
export function softBox(w, h, d, rmax) {
  const g = new T.BoxGeometry(w, h, d, 2, 2, 2), md = Math.min(w, h, d), r = Math.min(rmax == null ? 0.1 : rmax, md * 0.3);
  if (md < 0.1 || r <= 0.004) return new T.BoxGeometry(w, h, d);
  const P = g.attributes.position, N = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, q = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    q.set(x - Math.max(-hx, Math.min(hx, x)), y - Math.max(-hy, Math.min(hy, y)), z - Math.max(-hz, Math.min(hz, z)));
    const l = q.length(); if (l < 1e-6) continue;
    q.divideScalar(l); P.setXYZ(i, Math.max(-hx, Math.min(hx, x)) + q.x * r, Math.max(-hy, Math.min(hy, y)) + q.y * r, Math.max(-hz, Math.min(hz, z)) + q.z * r); N.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
export const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(softBox(w, h, d), m); b.position.set(x || 0, y || 0, z || 0); return b; };
export const ball = (r, m, x, y, z, sx, sy, sz) => { const b = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); b.position.set(x || 0, y || 0, z || 0); if (sx) b.scale.set(sx, sy, sz); return b; };
export const cylZ = (r1, r2, len, m, x, y, z) => { const b = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 12).rotateX(Math.PI / 2), m); b.position.set(x || 0, y || 0, z || 0); return b; };
export const cylX = (r, len, m, x, y, z) => { const b = new T.Mesh(new T.CylinderGeometry(r, r, len, 14).rotateZ(Math.PI / 2), m); b.position.set(x || 0, y || 0, z || 0); return b; };
export const cylY = (r, len, m, x, y, z) => { const b = new T.Mesh(new T.CylinderGeometry(r, r, len, 10), m); b.position.set(x || 0, y || 0, z || 0); return b; };
export const rot = (m, x, y, z) => { m.rotation.set(x || 0, y || 0, z || 0); return m; };
export function link(m, a, b) {
  const d = b.clone().sub(a); const len = d.length() || 1e-4;
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yv, d.divideScalar(len)); m.scale.y = len;
}

export const M = {
  dark: toon(0x1a1730), lime: glowy(0xc6ff3d, 0.25), glass: toon(0x8fe9ff, { emissive: 0x0a3a55 }), rubber: toon(0x15121f),
  head: new T.MeshBasicMaterial({ color: 0xfff2b0 }), cy: new T.MeshBasicMaterial({ color: 0x48e8ff }),
  red: new T.MeshBasicMaterial({ color: 0xff3b3b }), steel: toon(0x9aa3b8)
};

export const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
})();
export const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
})();

function plate(n) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#f3f0ff'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#07030f'; x.fillRect(5, 5, 118, 54);
  x.fillStyle = '#ffe9a8'; x.font = '900 44px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 35);
  return new T.Mesh(new T.PlaneGeometry(0.5, 0.25), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) }));
}

// top = Endgeschwindigkeit, acc = Beschleunigung, hand = Lenkung/Kurvenhalt, mass = Gewicht
// rz = hinteres Ende, plate = [Höhe], tail = [x, Höhe] der Rücklichter
const BASE_LIST = [
  { id: 'koloss', name: 'Koloss', tag: 'Schwergewicht', tal: 'Talent: Schild hält doppelt so lang. Höchste Endgeschwindigkeit, aber träge am Start und schwer zu lenken.',
    top: 1.2, acc: 0.55, hand: 0.6, mass: 1.7, boostMul: 0.9, sprintNeed: 4.5, shieldMul: 2, sogMul: 1, bumpMul: 0.6,
    R: 0.8, w: 0.7, x: 1.35, z: 1.5, rest: 1.25, sx: 0.85, sy: 0.3, rings: 8, ringR: 0.13, lugs: true, hover: 0,
    seat: [0, 0.72, 0.55], sc: 1.1, lean0: 0, pal: { a: 0xe0742b, b: 0x39414f, h: 0xf3f0ff, s: 0x3a3550 }, bubble: 3.4,
    rz: 1.95, plate: 0.35, tail: [0.8, 0.5], flames: [[-0.65, 0.1, 2.1], [0.65, 0.1, 2.1]] },
  { id: 'blitz', name: 'Blitz', tag: 'Startrakete', tal: 'Talent: Sprint-Aufgabe braucht nur 3 s. Spurtstark, aber niedrige Endgeschwindigkeit.',
    top: 0.82, acc: 1.45, hand: 1.15, mass: 0.7, boostMul: 1.1, sprintNeed: 3, shieldMul: 1, sogMul: 1, bumpMul: 1.2,
    R: 0.38, w: 0.36, x: 0.85, z: 0.95, rest: 0.52, sx: 0.55, sy: 0.15, rings: 5, ringR: 0.07, lugs: false, hover: 0,
    seat: [0, 0.26, 0.28], sc: 0.9, lean0: 0.12, pal: { a: 0xffd21f, b: 0xf3f0ff, h: 0xffd21f, s: 0x2b2a6e }, bubble: 2.2,
    rz: 1.1, plate: 0.1, tail: [0.3, 0.2], flames: [[-0.3, 0.14, 1.35], [0.3, 0.14, 1.35]] },
  { id: 'wattbuggy', gmodel: 'wattbuggy.glb', name: 'Wattbuggy', tag: 'Ausgeglichen', tal: 'Talent: keines, dafür keine Schwäche. Gut für den Einstieg.',
    top: 1, acc: 1, hand: 1, mass: 1, boostMul: 1, sprintNeed: 4, shieldMul: 1, sogMul: 1, bumpMul: 1,
    R: 0.52, w: 0.46, x: 1, z: 1.25, rest: 0.82, sx: 0.62, sy: 0.26, rings: 7, ringR: 0.058, lugs: false, hover: 0,
    seat: [0, 0.3, 0.6], sc: 1, lean0: 0, pal: { a: 0x12c9b5, b: 0xff2e9a, h: 0xf3f0ff, s: 0x3b2a8f }, bubble: 2.8,
    rz: 1.55, plate: 0.1, tail: [0.55, 0.2], flames: [[-0.55, 0.93, 1.62], [0.55, 0.93, 1.62]] },
  { id: 'gleiter', name: 'Gleiter', tag: 'Schwebend', tal: 'Talent: Bodenwellen stören kaum, sehr gute Lenkung. Sonst mittlere Werte.',
    top: 1, acc: 0.9, hand: 1.35, mass: 0.85, boostMul: 1, sprintNeed: 4, shieldMul: 1, sogMul: 1, bumpMul: 0.2,
    R: 0.3, w: 0.5, x: 1.05, z: 1.3, rest: 0.98, sx: 0.5, sy: 0.1, rings: 0, ringR: 0.08, lugs: false, hover: 0.45,
    seat: [0, 0.2, 0.45], sc: 1, lean0: 0.05, pal: { a: 0xe9f6ff, b: 0x48e8ff, h: 0x48e8ff, s: 0x24407a }, bubble: 3,
    rz: 2.2, plate: 0.05, tail: [0.5, 0.1], flames: [[-0.45, 0.05, 2.35], [0.45, 0.05, 2.35]] },
  { id: 'gipfel', name: 'Gipfelstürmer', tag: 'Kletterer', tal: 'Talent: Kadenz-Aufgabe bringt stärkeren Windschatten. Hohe Federwege, schluckt Wellen.',
    top: 0.88, acc: 1.1, hand: 0.95, mass: 1.2, boostMul: 1, sprintNeed: 4, shieldMul: 1, sogMul: 1.5, bumpMul: 0.4,
    R: 0.68, w: 0.55, x: 1.25, z: 1.45, rest: 1.32, sx: 0.8, sy: 0.3, rings: 9, ringR: 0.11, lugs: true, hover: 0,
    seat: [0, 0.5, 0.5], sc: 1, lean0: 0, pal: { a: 0x2f8f4e, b: 0xff8a1f, h: 0xff8a1f, s: 0x2a3a30 }, bubble: 3.2,
    rz: 1.55, plate: 0.2, tail: [0.6, 0.25], flames: [[-0.5, -0.1, 1.95], [0.5, -0.1, 1.95]] },
  { id: 'pfeil', name: 'Pfeil', tag: 'Windschnittig', tal: 'Talent: stärkerer Windschatten. Sehr schnell, aber lahm am Start und wenig Halt in Kurven.',
    top: 1.25, acc: 0.7, hand: 0.75, mass: 0.8, boostMul: 1.05, sprintNeed: 4, shieldMul: 1, sogMul: 1.3, bumpMul: 1.3,
    R: 0.42, w: 0.4, x: 1, z: 1.7, rest: 0.56, sx: 0.6, sy: 0.14, rings: 4, ringR: 0.07, lugs: false, hover: 0,
    seat: [0, 0.14, 0.3], sc: 0.9, lean0: 0.55, pal: { a: 0xe8233a, b: 0xf3f0ff, h: 0xe8233a, s: 0x20202c }, bubble: 2.8,
    rz: 2.0, plate: 0.12, tail: [0.2, 0.2], flames: [[-0.2, 0.12, 2.2], [0.2, 0.12, 2.2]] },
  // Neue Schwebe-Fahrzeuge (Auswahl Kevin, 08.12.2026; Modelle in neue-fahrzeuge.js; Scheibengleiter und Jetboard entfernt in 0.40.0). custom = Bauplan, k = Maßstab, rest = Schwebehöhe der Fahrwerksmitte.
  // Werte und Talente sind Vorschläge von Claude, nicht ausbalanciert und nicht mit echten Fahrern geprüft.
  { id: 'rakete', name: 'Retro-Rakete', tag: 'Boost-Rakete', tal: 'Talent: Boost hält ein Drittel länger. Schnell auf der Geraden, etwas träge in Kurven.', custom: 'rakete', k: 1.3,
    top: 1.15, acc: 0.85, hand: 0.8, mass: 1.0, boostMul: 1.3, sprintNeed: 4, shieldMul: 1, sogMul: 1, bumpMul: 0.2,
    R: 0.3, w: 0.3, x: 0.5, z: 0.8, rest: 0.98, sx: 0.5, sy: 0.1, rings: 0, ringR: 0.08, lugs: false, hover: 0.4,
    seat: [0, -0.29, -0.42], sc: 0.8, lean0: 0, pal: { a: 0xd8dce4, b: 0xe3192b, h: 0xf3f0ff, s: 0x3b2a8f }, bubble: 2.6,
    rz: 1.4, plate: 0, tail: [0, 0], flames: [[0, 0, 1.55]] },
  { id: 'ente', name: 'Ente', tag: 'Kurvenjet', tal: 'Talent: sehr gute Lenkung und stärkerer Windschatten. Sonst mittlere Werte.', custom: 'ente', k: 1.15,
    top: 1.05, acc: 0.95, hand: 1.3, mass: 0.9, boostMul: 1, sprintNeed: 4, shieldMul: 1, sogMul: 1.2, bumpMul: 0.2,
    R: 0.3, w: 0.3, x: 0.75, z: 0.85, rest: 0.92, sx: 0.5, sy: 0.1, rings: 0, ringR: 0.08, lugs: false, hover: 0.4,
    seat: [0, -0.25, -0.44], sc: 0.63, lean0: 0, pal: { a: 0xf3f0ff, b: 0xff2e9a, h: 0xf3f0ff, s: 0x12c9b5 }, bubble: 2.8,
    rz: 1.4, plate: 0, tail: [0, 0], flames: [[-0.52, -0.05, 1.62], [0.52, -0.05, 1.62]] }
];
// Modellmaße in o sind in Blender-Metern; MS skaliert sie auf die Größe der übrigen Fahrzeuge.
const MS = 1.35;
const VEH_BASE = Object.fromEntries(BASE_LIST.map(v => [v.id, v]));
export const VEH = BASE_LIST.concat([
  // Raumfahrzeuge aus Blender (GLB in models/). Fahrwerte gleich wie Pfeil, Koloss und Blitz, damit die Balance unverändert bleibt.
  space('raumrenner', 'Raumrenner', 'pfeil', { model: 'raumrenner.glb', fig: 'Waschbaer_F1', x: 0.9, z: 1.1, rz: 1.78, plate: 0.52, tail: [0.6, 0.6],
    flames: [[-0.55, 0, 1.4], [0.55, 0, 1.4], [0, 0.09, 1.75]], bubble: 2.9, pal: { a: 0xf3f2f8, b: 0xc6ff3d, h: 0xc6ff3d, s: 0x1b1830 } }),
  space('raumlander', 'Raumlander', 'koloss', { model: 'raumlander.glb', fig: 'Alien', x: 0.78, z: 0.6, rz: 1.12, plate: 0.42, tail: [0.55, 0.3],
    flames: [[-0.32, 0.2, 1.25], [0.32, 0.2, 1.25]], bubble: 2.6, pal: { a: 0xf3f2f8, b: 0xff2e9a, h: 0xff2e9a, s: 0x1b1830 } }),
  space('raumjaeger', 'Raumjäger', 'blitz', { model: 'raumjaeger.glb', fig: 'Monster', x: 1.2, z: 0.9, rz: 1.87, plate: 0.45, tail: [0.38, 0.2],
    flames: [[-0.18, 0.22, 2.0], [0.18, 0.22, 2.0]], bubble: 2.9, pal: { a: 0xf3f2f8, b: 0xff9a1f, h: 0xff9a1f, s: 0x1b1830 } }),
  // Fünf Rennmaschinen (Stage 0.42.0), erzeugt aus labor/raumfahrzeuge-neu/funships.js. Fahrwerte vom jeweiligen Grundtyp.
  space('viper', 'Viper', 'pfeil', { model: 'viper.glb', fig: 'Pilot', x: 0.96, z: 1.01, rz: 1.63, plate: -0.05, tail: [0.27, 0.04],
    flames: [[0.22, -0.05, 1.64], [-0.22, -0.05, 1.64]], bubble: 2.69, pal: { a: 0xf3f2f8, b: 0xe8233a, h: 0xe8233a, s: 0x1b1830 } }),
  space('hornisse', 'Hornisse', 'blitz', { model: 'hornisse.glb', fig: 'Pilot', x: 1.48, z: 0.99, rz: 1.75, plate: -0.08, tail: [0.15, 0],
    flames: [[0, -0.08, 1.75]], bubble: 2.65, pal: { a: 0xf3f2f8, b: 0xffc81f, h: 0xffc81f, s: 0x1b1830 } }),
  space('diskus', 'Diskus', 'gleiter', { model: 'diskus.glb', fig: 'Pilot', x: 1.21, z: 0.73, rz: 1.22, plate: -0.1, tail: [0.48, -0.04],
    flames: [[0, 0.07, 0.96], [0.63, -0.13, 1.11], [-0.63, -0.13, 1.11]], bubble: 2.22, pal: { a: 0xf3f2f8, b: 0x2fd5ff, h: 0x2fd5ff, s: 0x1b1830 } }),
  space('brecher', 'Brecher', 'koloss', { model: 'brecher.glb', fig: 'Pilot', x: 0.89, z: 0.99, rz: 1.67, plate: -0.07, tail: [0.43, 0.06],
    flames: [[0.31, -0.07, 1.64], [-0.31, -0.07, 1.64]], bubble: 2.65, pal: { a: 0xf3f2f8, b: 0xff7a1f, h: 0xff7a1f, s: 0x1b1830 } }),
  space('komet', 'Komet', 'wattbuggy', { model: 'komet.glb', fig: 'Pilot', x: 0.44, z: 0.78, rz: 1.44, plate: 0.01, tail: [0.16, 0.09],
    flames: [[0, 0.01, 1.41]], bubble: 2.3, pal: { a: 0xf3f2f8, b: 0x8a5cff, h: 0x8a5cff, s: 0x1b1830 } })
]);

// Raumfahrzeug: übernimmt Fahrwerte und Talent von einem bestehenden Typ, schwebt, Fahrer steckt im Modell.
function space(id, name, base, o) {
  const B = VEH_BASE[base], rest = 0.6 * MS;
  const sy = y => (y + 0.6) * MS - rest; // Höhe relativ zur Ruhelage der Karosserie
  return Object.assign({}, B, { id, name, tag: B.tag + ', Raumfahrt', R: 0.3, w: 0.5, rest, sx: 0.5, sy: 0.1, rings: 0, ringR: 0.08, lugs: false, hover: 0.45,
    seat: [0, 0.2, 0.45], sc: 1, lean0: 0.05, ms: MS }, o, {
    x: o.x * MS, z: o.z * MS, rz: o.rz * MS, plate: sy(o.plate), tail: [o.tail[0] * MS, sy(o.tail[1])], bubble: o.bubble * MS,
    flames: o.flames.map(f => [f[0] * MS, sy(f[1]), f[2] * MS])
  });
}


// Karosserie. colA überschreibt die Hauptfarbe (damit gleiche Modelle unterscheidbar bleiben).
export function buildBody(v, colA, num) {
  const body = new T.Group();
  const add = (m, k) => inked(body, m, k);
  const P = { a: toon(colA != null ? colA : v.pal.a), b: glowy(v.pal.b, 0.35), d: M.dark, l: M.lime };
  const id = v.id;
  if (v.gmodel) attachGround(v, colA, body, num);
  else if (id === 'wattbuggy') {
    add(box(1.5, 0.42, 3.1, P.a)); add(box(1.25, 0.26, 1.1, P.a, 0, -0.04, -1.95)); add(box(1.8, 0.07, 0.55, P.b, 0, -0.2, -2.3), 0.12);
    [-1, 1].forEach(s => {
      add(box(0.28, 0.3, 1.4, P.b, s * 0.92, -0.02, 0.15)); add(box(0.05, 0.55, 0.8, P.b, s * 0.5, 0.62, 1.5), 0.12);
      body.add(box(0.3, 0.1, 0.1, M.cy, s * 0.4, 0.04, -1.62));
      add(cylZ(0.1, 0.13, 0.4, P.d, s * 0.35, 0.26, 1.7), 0.15);
      add(box(0.06, 0.06, 0.5, P.d, s * 0.77, 0.35, -0.8), 0.2); add(box(0.12, 0.1, 0.12, P.b, s * 0.84, 0.4, -0.62), 0.2);
      // Kotflügel, Rollkäfig-Streben, Scheinwerferringe
      add(box(0.3, 0.05, 0.9, P.b, s * 0.95, 0.2, -1.35), 0.12);
      add(box(0.05, 0.7, 0.05, P.l, s * 0.62, 0.62, 0.55), 0.3); add(box(0.05, 0.05, 0.9, P.l, s * 0.62, 0.98, 0.9), 0.3);
      add(new T.Mesh(new T.TorusGeometry(0.1, 0.03, 6, 12), P.d)).position.set(s * 0.4, 0.04, -1.65);
    });
    add(cylX(0.3, 1.3, P.b, 0, 0.42, 1.3));
    add(new T.Mesh(new T.TorusGeometry(0.66, 0.045, 8, 22, Math.PI), P.l), 0.25).position.set(0, 0.2, 0.78);
    add(box(0.62, 0.12, 0.6, P.d, 0, 0.26, 0.6)); add(box(0.62, 0.55, 0.12, P.d, 0, 0.5, 0.95)); add(box(0.95, 0.26, 0.3, P.d, 0, 0.34, -0.4));
    body.add(box(0.5, 0.02, 2.5, P.b, 0, 0.22, -0.2));
    add(cylY(0.02, 1.3, P.d, -0.7, 0.9, 1.25), 0.4); body.add(box(0.3, 0.18, 0.02, M.red, -0.55, 1.45, 1.25));
    add(box(0.5, 0.07, 0.5, P.b, 0, 0.78, 1.55), 0.1);
  }
  if (id === 'koloss') {
    add(box(2.0, 0.8, 3.9, P.b)); add(box(2.1, 0.3, 3.9, P.a, 0, 0.5, 0));
    body.add(box(0.5, 0.02, 3.3, toon(0xffd21f), 0, 0.67, 0));
    const plow = box(2.5, 0.95, 0.35, P.a, 0, -0.1, -2.15); plow.rotation.x = 0.38; add(plow);
    for (let i = 0; i < 5; i++) add(box(0.1, 0.7, 0.1, P.b, -0.9 + i * 0.45, -0.1, -2.32), 0.1);
    add(box(1.4, 0.5, 0.12, P.b, 0, 0.15, -1.98)); for (let i = 0; i < 4; i++) body.add(box(1.3, 0.05, 0.04, M.head, 0, i * 0.1, -2.05));
    [-1, 1].forEach(s => {
      body.add(ball(0.2, M.head, s * 0.75, 0.3, -2.0)); add(box(0.12, 0.62, 2.5, P.b, s * 1.06, 0.1, 0.1));
      for (let i = 0; i < 4; i++) add(box(0.16, 0.08, 0.08, P.a, s * 1.1, 0.28, -0.8 + i * 0.7), 0.1);
      add(cylY(0.13, 1.4, P.b, s * 0.75, 1.25, 1.75)); add(cylY(0.17, 0.12, P.a, s * 0.75, 1.9, 1.75));
      add(box(1.0, 0.12, 1.5, P.b, s * 1.45, 0.5, -1.5)); add(box(1.0, 0.12, 1.5, P.b, s * 1.45, 0.5, 1.5));
      add(box(0.08, 1.2, 0.08, P.a, s * 0.85, 1.2, 0.05)); add(box(0.08, 1.2, 0.08, P.a, s * 0.85, 1.2, 1.15)); add(box(0.08, 0.08, 1.2, P.a, s * 0.85, 1.8, 0.6));
      add(box(0.12, 0.12, 0.12, M.red, s * 0.95, 0.1, 2.0), 0.1);
      // Trittbretter und Nietenreihen
      add(box(0.3, 0.06, 1.8, P.d, s * 1.2, -0.25, 0.3), 0.1);
      for (let i = 0; i < 6; i++) body.add(ball(0.05, M.steel, s * 1.0, 0.62, -1.4 + i * 0.6));
      add(box(0.5, 0.35, 0.05, P.d, s * 0.5, 0.45, -1.95), 0.1);
    });
    add(box(1.8, 0.08, 0.08, P.a, 0, 1.8, 0.05)); add(box(1.8, 0.08, 0.08, P.a, 0, 1.8, 1.15));
    add(box(1.4, 0.75, 0.9, P.b, 0, 0.9, 1.65)); for (let i = 0; i < 5; i++) add(box(1.3, 0.04, 0.7, P.a, 0, 0.62 + i * 0.12, 1.65), 0.05);
    add(box(0.7, 0.12, 0.7, P.d, 0, 0.62, 0.5)); add(box(0.7, 0.55, 0.12, P.d, 0, 0.9, 0.95));
    add(box(1.5, 0.08, 0.5, P.b, 0, 2.0, -0.9), 0.1);
    [-0.6, -0.2, 0.2, 0.6].forEach(x => body.add(ball(0.1, M.head, x, 2.1, -0.95)));
  }
  if (id === 'blitz') {
    add(box(0.85, 0.28, 2.2, P.a)); add(box(0.7, 0.2, 0.8, P.a, 0, -0.03, -1.35)); add(box(1.3, 0.08, 0.14, P.b, 0, -0.1, -1.7), 0.12);
    add(rot(new T.Mesh(new T.ConeGeometry(0.22, 0.5, 10), P.b), -Math.PI / 2, 0, 0)).position.set(0, 0, -1.8);
    [-1, 1].forEach(s => {
      add(cylZ(0.17, 0.17, 1.3, glowy(0xfff060, 0.6), s * 0.6, 0.06, 0.1));
      for (let i = 0; i < 4; i++) add(new T.Mesh(new T.TorusGeometry(0.17, 0.035, 6, 12), P.d)).position.set(s * 0.6, 0.06, -0.35 + i * 0.35);
      add(box(0.05, 0.55, 0.05, P.d, s * 0.5, 0.5, 1.1), 0.2); add(box(0.05, 0.34, 0.62, P.b, s * 0.78, 0.9, 1.15), 0.15);
      body.add(box(0.18, 0.07, 0.06, M.head, s * 0.25, 0.07, -1.57));
      add(box(0.05, 0.18, 0.18, P.b, s * 0.44, 0.25, -0.4), 0.2);
      // Lufteinlässe, Auspuffrohre
      add(box(0.12, 0.1, 0.5, P.d, s * 0.43, 0.08, -0.7), 0.15);
      add(cylZ(0.06, 0.08, 0.35, P.d, s * 0.2, 0.18, 1.15), 0.2);
    });
    add(box(1.5, 0.07, 0.5, P.b, 0, 0.8, 1.15), 0.1);
    add(box(0.5, 0.1, 0.5, P.d, 0, 0.22, 0.3)); add(box(0.5, 0.4, 0.1, P.d, 0, 0.4, 0.55));
    add(box(0.5, 0.36, 0.5, P.b, 0, 0.3, 0.98));
    add(cylY(0.025, 1.0, P.d, 0.38, 0.7, 0.7), 0.2); body.add(ball(0.07, glowy(0xfff060, 0.9), 0.38, 1.22, 0.7));
    add(box(0.08, 0.18, 0.08, P.b, 0, 0.52, 1.15), 0.2); // Flügelstütze
  }
  if (id === 'gleiter') {
    add(ball(1, P.a, 0, 0, 0, 1.1, 0.4, 2.3));
    add(ball(0.55, M.glass, 0, 0.33, -0.55, 0.7, 0.5, 0.9), 0.04);
    [-1, 1].forEach(s => {
      const w = box(1.5, 0.06, 0.7, P.b, s * 1.3, -0.05, 0.55); w.rotation.y = -s * 0.35; add(w, 0.15);
      add(box(0.06, 0.55, 0.8, P.b, s * 0.6, 0.45, 1.35), 0.12);
      add(new T.Mesh(new T.TorusGeometry(0.22, 0.05, 8, 16), M.cy)).position.set(s * 0.45, 0.05, 2.15);
      body.add(box(0.04, 0.04, 2.6, M.cy, s * 0.93, -0.08, 0));
      body.add(box(0.2, 0.06, 0.06, M.head, s * 0.35, 0.12, -2.0));
      body.add(ball(0.07, M.cy, s * 2.0, -0.05, 0.9)); // Flügelspitzenlicht
    });
    add(box(0.55, 0.1, 0.55, P.d, 0, 0.2, 0.45), 0.1); add(box(0.5, 0.45, 0.1, P.d, 0, 0.38, 0.75));
    add(box(0.9, 0.06, 0.5, P.b, 0, 0.2, 1.55), 0.12); add(box(0.12, 0.18, 0.9, P.b, 0, 0.34, 1.3), 0.15);
    add(box(0.06, 0.45, 0.6, P.b, 0, 0.55, 1.7), 0.12); // Seitenleitwerk
  }
  if (id === 'gipfel') {
    add(box(1.4, 0.5, 3.1, P.a)); add(box(1.2, 0.36, 1.3, P.a, 0, 0.07, -1.3));
    add(box(1.9, 0.22, 0.35, P.d, 0, -0.15, -1.9)); add(cylX(0.14, 0.9, P.b, 0, -0.12, -2.0));
    [-1, 1].forEach(s => {
      add(box(0.07, 1.1, 0.07, P.b, s * 0.65, 0.9, -0.1)); add(box(0.07, 1.1, 0.07, P.b, s * 0.65, 0.9, 1.0)); add(box(0.07, 0.07, 1.2, P.b, s * 0.65, 1.43, 0.45));
      add(box(0.4, 0.08, 1.2, P.d, s * 1.1, 0.45, -1.45)); add(box(0.4, 0.08, 1.2, P.d, s * 1.1, 0.45, 1.45));
      add(box(0.25, 0.08, 1.6, P.d, s * 0.85, -0.12, 0.1), 0.1);
      body.add(ball(0.17, M.head, s * 0.45, 0.12, -1.95));
      add(box(0.1, 0.1, 0.1, M.red, s * 0.6, 0.1, 1.58), 0.15);
      add(box(0.3, 0.3, 0.04, P.d, s * 1.1, 0.0, 1.9), 0.1); // Schmutzfänger
      add(box(0.1, 0.5, 0.1, P.d, s * 0.45, 0.3, -1.0), 0.15);
    });
    add(box(1.45, 0.07, 1.3, P.b, 0, 1.45, 0.45));
    [-0.45, -0.15, 0.15, 0.45].forEach(x => { add(cylZ(0.1, 0.1, 0.18, P.d, x, 1.58, -0.05), 0.1); body.add(ball(0.09, M.head, x, 1.58, -0.17)); });
    add(cylY(0.06, 1.4, P.d, 0.75, 0.9, -0.7), 0.15); add(box(0.16, 0.1, 0.16, P.d, 0.75, 1.62, -0.75), 0.1);
    add(rot(new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.3, 16), M.rubber), Math.PI / 2, 0, 0)).position.set(0, 0.4, 1.78);
    body.add(cylZ(0.25, 0.25, 0.34, P.b, 0, 0.4, 1.78));
    add(box(0.55, 0.12, 0.55, P.d, 0, 0.3, 0.5)); add(box(0.55, 0.5, 0.1, P.d, 0, 0.55, 0.8));
    add(box(0.9, 0.5, 0.6, P.d, 0, 0.45, -0.95), 0.05);
    add(box(0.5, 0.35, 0.4, P.b, -0.35, 1.7, 0.8), 0.1); add(box(0.5, 0.35, 0.4, P.a, 0.3, 1.7, 0.5), 0.1); // Gepäckkisten
  }
  if (id === 'pfeil') {
    add(box(0.7, 0.28, 3.6, P.a, 0, 0, 0.2));
    add(rot(new T.Mesh(new T.CylinderGeometry(0.3, 0.04, 1.9, 12), P.a), Math.PI / 2, 0, 0)).position.set(0, -0.02, -2.35);
    add(box(2.3, 0.05, 0.55, P.b, 0, -0.14, -2.95), 0.1); add(box(2.3, 0.04, 0.3, P.a, 0, -0.1, -2.7), 0.1);
    [-1, 1].forEach(s => {
      add(box(0.05, 0.24, 0.6, P.b, s * 1.15, -0.04, -2.9), 0.12);
      add(box(0.4, 0.26, 1.6, P.a, s * 0.58, 0, 0.3)); add(box(0.3, 0.18, 0.05, P.d, s * 0.58, 0.03, -0.52), 0.1);
      add(box(0.05, 0.2, 0.7, P.b, s * 0.78, 0.95, 2.0), 0.12);
      add(box(0.05, 0.4, 0.05, P.d, s * 0.4, 0.52, 1.9), 0.2);
      add(cylZ(0.07, 0.09, 0.5, P.d, s * 0.2, 0.12, 2.1), 0.2);
      body.add(box(0.14, 0.05, 0.05, M.head, s * 0.12, 0.0, -2.62));
      add(box(0.3, 0.12, 0.9, P.d, s * 0.58, 0.1, -0.2), 0.1); // Seitenkasten
    });
    add(box(1.5, 0.07, 0.6, P.b, 0, 0.78, 2.0), 0.1); add(box(0.06, 0.5, 0.1, P.d, 0, 0.5, 1.9), 0.2);
    add(box(0.35, 0.35, 1.0, P.a, 0, 0.3, 0.75)); add(box(0.28, 0.28, 0.05, P.d, 0, 0.32, 0.22), 0.1);
    add(box(0.5, 0.1, 0.5, P.d, 0, 0.14, 0.3)); add(box(0.45, 0.3, 0.08, P.d, 0, 0.3, 0.55));
    add(box(0.04, 0.04, 0.4, P.d, 0, 0.46, -0.25), 0.3); add(box(0.04, 0.3, 0.04, P.d, 0, 0.3, -0.45), 0.3);
    add(new T.Mesh(new T.TorusGeometry(0.28, 0.03, 6, 14, Math.PI), P.d), 0.3).position.set(0, 0.2, 0.05); // Schutzbügel
  }
  // gemeinsam: Rücklichter und Startnummer
  [-1, 1].forEach(s => body.add(box(0.2, 0.09, 0.05, M.red, s * v.tail[0], v.tail[1], v.rz + 0.03)));
  if (v.model) attachModel(v, colA, body);
  if (num != null) { const p = plate(num); p.position.set(0, v.plate, v.rz + 0.05); body.add(p); }
  const flames = v.flames.map(a => {
    // Raumfahrzeuge: Flamme mit Farbverlauf, blau an der Düse, nach hinten orange (Kevin: „etwas blau in die flamme mischen“).
    const big = !!v.model;
    const f = new T.Mesh(big ? flameGeo() : new T.ConeGeometry(0.15, 1, 10).rotateX(Math.PI / 2),
      new T.MeshBasicMaterial(big ? { vertexColors: true, transparent: true, opacity: .8, depthWrite: false }
        : { color: 0xff9a3c, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
    f.position.set(a[0], a[1], a[2]); f.visible = false; f.userData.z0 = a[2]; f.userData.len = 2; f.userData.big = big; body.add(f); return f;
  });
  return { body, flames };
}

// Kegel für Raumfahrzeug-Flammen: Spitze zeigt nach hinten (+z), Farbe von Blau an der Düse zu Orange.
let FLAME_GEO = null;
function flameGeo() {
  if (FLAME_GEO) return FLAME_GEO;
  const g = new T.ConeGeometry(0.17, 1, 12, 6).rotateX(Math.PI / 2), p = g.attributes.position, c = [];
  const blue = new T.Color(0x3d8bff), orange = new T.Color(0xff7424), k = new T.Color();
  for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getZ(i) + 0.5 - 0.1) / 0.45)); k.copy(blue).lerp(orange, t * t * (3 - 2 * t)); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return (FLAME_GEO = g);
}

export function buildWheel(v, colB) {
  const root = new T.Group(), spin = new T.Group(); root.add(spin);
  const mP = glowy(colB != null ? colB : v.pal.b, 0.35);
  if (v.gmodel) { attachGroundWheel(v, spin); return { root, spin }; }
  if (v.model) {
    // Raumfahrzeug: Schwebe-Emitter sind im Modell, hier nur der Lichtfleck auf dem Boden
    const gl = new T.Mesh(new T.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTex, color: 0x48e8ff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
    root.add(gl); root.userData.hover = gl;
    return { root, spin };
  }
  if (v.hover > 0) {
    const pod = new T.Mesh(new T.SphereGeometry(0.34, 14, 10), toon(v.pal.a)); pod.scale.set(1, 0.55, 1); inked(spin, pod, 0.1);
    const disc = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.04, 14), new T.MeshBasicMaterial({ color: 0x48e8ff })); disc.position.y = -0.12; spin.add(disc);
    const gl = new T.Mesh(new T.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTex, color: 0x48e8ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    root.add(gl); root.userData.hover = gl;
    return { root, spin };
  }
  inked(spin, new T.Mesh(new T.CylinderGeometry(v.R, v.R, v.w, 18).rotateZ(Math.PI / 2), M.rubber), 0.1);
  if (v.lugs) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const l = box(v.w * 1.05, v.R * 0.22, v.R * 0.3, M.rubber, 0, Math.cos(a) * v.R, Math.sin(a) * v.R); l.rotation.x = -a; spin.add(l); } }
  const n = v.lugs ? 5 : 3;
  for (let i = 0; i < n; i++) { const sp = box(v.w * 1.04, v.R * 1.5, v.R * 0.12, mP); sp.rotation.x = i * Math.PI / n; spin.add(sp); }
  spin.add(new T.Mesh(new T.CylinderGeometry(v.R * 0.28, v.R * 0.28, v.w * 1.1, 10).rotateZ(Math.PI / 2), M.lime));
  // Bremsscheibe als Detail
  spin.add(new T.Mesh(new T.CylinderGeometry(v.R * 0.5, v.R * 0.5, v.w * 1.02, 14).rotateZ(Math.PI / 2), M.steel));
  return { root, spin };
}

// ---------- Raumfahrzeuge: GLB-Modelle aus Blender ----------
// Geladen wird einmal beim Start. Pro Material werden alle Teile zu einem Mesh zusammengefasst (wenige Draw-Calls),
// die Figur bleibt eigenes Objekt, damit sie sich in Kurven mitneigen kann. Akzentfarbe = Spielerfarbe.
const MODEL_DIR = new URL('./models/', import.meta.url).href;
const MODELS = {};
// Kontur wie bei der Retro-Rakete (neue-fahrzeuge.js): dünne Rückseiten-Schale. Damit sie an den Kanten der kantigen Rümpfe
// nicht aufreißt (dicke schwarze Comic-Linien), bekommt sie eine eigene Geometrie mit verschmolzenen Punkten und weichen Normalen.
const INK_N = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: 0.008 } },
  vertexShader: 'uniform float w; void main(){ vec3 p = position + normalize(normal) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.03, 0.02, 0.06, 1.0); }' });
// Weiche Schattierung wie bei der Retro-Rakete: Normalen über flache Knicke mitteln (unter 65°, z. B. die Kanten der
// Sechseck-Rümpfe), scharfe Kanten (Flügel, Platten, Kästen) bleiben hart. Erwartet eine Geometrie ohne Index.
function creaseNormals(geo, deg) {
  const P = geo.attributes.position, n = P.count, cos = Math.cos(deg * Math.PI / 180), fn = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const f = c.clone().sub(b).cross(a.clone().sub(b)); const l = f.length(); fn.push(l > 1e-12 ? f.divideScalar(l) : f, l); }
  const key = i => Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4), at = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); (at.get(k) || at.set(k, []).get(k)).push(i); }
  const N = new Float32Array(n * 3), s = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const me = fn[(i / 3 | 0) * 2]; s.set(0, 0, 0);
    for (const j of at.get(key(i))) { const o = fn[(j / 3 | 0) * 2]; if (o.dot(me) >= cos) s.addScaledVector(o, fn[(j / 3 | 0) * 2 + 1]); }
    if (s.lengthSq() < 1e-12) s.copy(me); s.normalize(); N[i * 3] = s.x; N[i * 3 + 1] = s.y; N[i * 3 + 2] = s.z;
  }
  geo.setAttribute('normal', new T.BufferAttribute(N, 3)); return geo;
}
function smoothHull(geo) { const g = geo.clone(); g.deleteAttribute('normal'); const m = T.BufferGeometryUtils.mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; }

function prepModel(scene, v) {
  scene.updateMatrixWorld(true);
  const figRoot = v.fig ? scene.getObjectByName(v.fig) : null;
  const figInv = figRoot ? new T.Matrix4().copy(figRoot.matrixWorld).invert() : null;
  const buckets = {};
  scene.traverse(o => {
    if (!o.isMesh) return;
    let inFig = false; for (let p = o; p; p = p.parent) if (p === figRoot) { inFig = true; break; }
    const src = o.material, key = (inFig ? 'f:' : 'v:') + src.name;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    Object.keys(g.attributes).forEach(n => { if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); });
    g.applyMatrix4(inFig ? new T.Matrix4().multiplyMatrices(figInv, o.matrixWorld) : o.matrixWorld);
    if (!inFig) creaseNormals(g, 65);
    (buckets[key] = buckets[key] || { fig: inFig, mat: src, geos: [] }).geos.push(g);
  });
  const parts = Object.values(buckets).map(b => { const geo = T.BufferGeometryUtils.mergeBufferGeometries(b.geos); return { fig: b.fig, mat: b.mat, geo, ink: smoothHull(geo) }; });
  return { parts, figPos: figRoot ? new T.Vector3().setFromMatrixPosition(figRoot.matrixWorld) : null };
}

// ---------- Bodenfahrzeuge: GLB aus tools/blender (Knoten 'karosse' und 'rad', Z hoch gebaut, Front nach -Z im Spiel) ----------
const GROUND = {};
// Kontur für Bodenfahrzeuge: je Netz eine Rückseiten-Hülle, Breite nach Größe des Teils (Stacheln, Schrauben dünn, Karosserie kräftig).
const HULLS = new Map(), INK_W = {};
function inkWidth(w) { const k = Math.round(w * 2000); return INK_W[k] || (INK_W[k] = INK_N.clone()), INK_W[k].uniforms = { w: { value: k / 2000 } }, INK_W[k]; }
function addInk(root, mul = 1) {
  const list = []; root.traverse(o => { if (o.isMesh) list.push(o); });
  for (const o of list) {
    const m = o.material; if (!m || /^licht|^glas|^visier/.test(m.name) || m.transparent) continue;
    let h = HULLS.get(o.geometry);
    if (!h) {
      const g = o.geometry.clone(); ['uv', 'uv2', 'color'].forEach(n => g.deleteAttribute(n)); g.computeBoundingSphere();
      h = { geo: smoothHull(g), w: Math.min(0.016, Math.max(0.005, 0.004 + g.boundingSphere.radius * 0.012)) }; HULLS.set(o.geometry, h);
    }
    const hull = new T.Mesh(h.geo, inkWidth(h.w * mul)); hull.castShadow = false; o.add(hull);
  }
}
function groundMat(src, colA) {
  const acc = /^akzent/.test(src.name);
  const m = src.clone();
  if (acc && colA != null) m.color.set(colA);
  m.envMapIntensity = 0.6;
  // Linien auf den Flächen: wo sich die Normale auf kleinem Raum stark ändert (Fasen, Kanten, Wülste), wird die Farbe dunkel
  m.extensions = { derivatives: true };
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  diffuseColor.rgb *= 1.0 - 0.8 * smoothstep(0.08, 0.5, length(fwidth(normal)));\n  { float hh = clamp(1.0 - vWorldH * 0.9, 0.0, 1.0); float dn = clamp(0.5 - normal.y * 0.5, 0.0, 1.0); float dirt = clamp(hh * hh * 0.7 + dn * 0.35, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.5, 0.4) + vec3(0.05, 0.03, 0.015), dirt * 0.55); }\n'); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWorldH; varying vec3 vWorldP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWorldH = max(0.0, vWorldP.y - modelMatrix[3].y);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWorldH; varying vec3 vWorldP;'); };
  m.customProgramCacheKey = () => 'kantenlinie2';
  return m;
}
function attachGround(v, colA, body, num) {
  const holder = new T.Group(); holder.position.y = -v.rest; body.add(holder);
  const fill = () => {
    const G = GROUND[v.id]; if (!G) return;
    const k = G.karosse.clone(true);
    k.traverse(o => { if (o.isMesh) { o.material = groundMat(o.material, colA); o.castShadow = true; } });
    holder.add(k);
    if (G.torso && G.torso.length) {   // Oberkörper und Kopf des Fahrers hängen an eigenen Knoten, damit das Rig sie extra federn lassen kann; vier Comic-Fahrer, einer je Startnummer
      const t = G.torso[(Math.abs(parseInt(num, 10) || 0)) % G.torso.length].clone(true); t.traverse(o => { if (o.isMesh) { o.material = groundMat(o.material, colA); o.castShadow = true; } });
      t.userData.y0 = t.position.y; t.userData.kopf = t.children.find(c => /^kopf/.test(c.name)); holder.add(t); body.userData.gT = t;
    }
  };
  if (GROUND[v.id]) fill(); else modelsReady.then(() => { fill(); if (body.userData.onModel) body.userData.onModel(); });
}
function attachGroundWheel(v, spin) {
  const fill = () => {
    const G = GROUND[v.id]; if (!G) return;
    const r = G.rad.clone(true); r.position.set(0, 0, 0);
    r.traverse(o => { if (o.isMesh) o.castShadow = true; });
    spin.add(r);
  };
  if (GROUND[v.id]) fill(); else modelsReady.then(fill);
}
export const groundReady = (v) => !!GROUND[v.id];

export const modelsReady = Promise.all(VEH.filter(v => v.model || v.gmodel).map(v => new Promise(res => {
  if (!T.GLTFLoader || !T.BufferGeometryUtils) { console.warn('GLTFLoader fehlt, Raumfahrzeuge bleiben leer'); return res(); }
  new T.GLTFLoader().load(MODEL_DIR + (v.model || v.gmodel), g => { try { if (v.gmodel) { const k = g.scene.getObjectByName('karosse'), r = g.scene.getObjectByName('rad'), t = ['a', 'b', 'c', 'd'].map(c => g.scene.getObjectByName('torso_' + c)).filter(Boolean); if (k && r) { k.parent.remove(k); r.parent.remove(r); t.forEach(x => { x.parent.remove(x); addInk(x, 2.6); }); addInk(k); addInk(r); GROUND[v.id] = { karosse: k, rad: r, torso: t }; } } else MODELS[v.id] = prepModel(g.scene, v); } catch (e) { console.warn('Modell', v.model, e); } res(); },
    undefined, e => { console.warn('Modell nicht geladen', v.model, e); res(); });
})));

const toonCache = {};
function modelMat(src, colA) {
  // Leuchten dürfen nur Düsen, Schub, Emitter und Lichter; Akzentkanten werden wie bei der Retro-Rakete normal schattiert
  const acc = /^akzent/.test(src.name), glow = !acc && src.emissive && (src.emissive.r + src.emissive.g + src.emissive.b) > 0.01;
  const key = src.name + (acc && colA != null ? ':' + colA : '');
  if (toonCache[key]) return toonCache[key];
  // GLB-Farben sind linear, das Spiel rendert ohne sRGB-Ausgabe: zurückrechnen
  const c = acc && colA != null ? new T.Color(colA) : src.color.clone().convertLinearToSRGB();
  if (/glas/.test(src.name)) return (toonCache[key] = new T.MeshToonMaterial({ color: 0x8fe9ff, emissive: 0x0a3a55, transparent: true, opacity: 0.38, depthWrite: false, gradientMap: gm }));
  const m = glow ? new T.MeshBasicMaterial({ color: acc && colA != null ? c : src.emissive.clone().convertLinearToSRGB() })
    : new T.MeshToonMaterial({ color: c, gradientMap: gm });
  return (toonCache[key] = m);
}

function attachModel(v, colA, body) {
  const holder = new T.Group(); holder.rotation.y = Math.PI; holder.position.y = -v.rest; holder.scale.setScalar(v.ms || 1); body.add(holder);
  const fill = () => {
    const M0 = MODELS[v.id]; if (!M0) return;
    let fig = null;
    if (M0.figPos) { fig = new T.Group(); fig.position.copy(M0.figPos); holder.add(fig); body.userData.fig = fig; }
    for (const p of M0.parts) {
      const mesh = new T.Mesh(p.geo, modelMat(p.mat, colA));
      const parent = p.fig ? fig : holder; parent.add(mesh);
      if (!(mesh.material instanceof T.MeshBasicMaterial) && !mesh.material.transparent) parent.add(new T.Mesh(p.ink, INK_N));
    }
  };
  if (MODELS[v.id]) fill(); else modelsReady.then(() => { fill(); if (body.userData.onModel) body.userData.onModel(); });
}
