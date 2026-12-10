// Fuenf Raumfahrzeuge fuer das bestehende Spiel (Entwurf 3): Rennmaschinen mit Charakter und vielen Details, nicht kindlich.
// Viper (Hot-Rod mit offenem Motor), Hornisse (Insektenjaeger), Diskus (Rennscheibe mit Turbinenring), Brecher (schwerer Truck), Komet (Schwebe-Motorrad).
// Nase zeigt nach -z, Mitte etwa bei y = 0 (der Export hebt sie auf Schwebehoehe). Materialnamen wie im Spiel:
// akzent = Spielerfarbe, licht_* leuchtet, pilot_* = Fahrer (eigener Knoten "Pilot").
import { loft, S4, plate } from '../party/space-ships.js';
const T = THREE, PI = Math.PI;

function kit(accent) {
  const cache = {}, col = { akzent: accent, weiss: 0xf3f2f8, dunkel: 0x16141f, grau: 0x5a6272, metall: 0xb4bcc8, gummi: 0x25232f, chrom: 0xe4e8f0 };
  const M = (name, color, glow) => cache[name] || (cache[name] = Object.assign(glow ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color: color != null ? color : col[name], roughness: name === 'metall' || name === 'chrom' ? 0.2 : 0.38, metalness: name === 'metall' || name === 'chrom' ? 1 : 0.25 }), { name }));
  const hull = new T.Group(), C = {}; for (const k of ['akzent', 'weiss', 'dunkel', 'grau']) C[k] = new T.Color(col[k]);
  const lack = Object.assign(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3 }), { name: 'lack' });
  const add = (geo, mat, x, y, z, rot, scl, parent) => { const m = new T.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); m.position.set(x || 0, y || 0, z || 0); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); if (scl) m.scale.set(scl[0], scl[1], scl[2]); (parent || hull).add(m); return m; };
  const L = (name, color) => M('licht_' + name, color, true);
  // Rohr zwischen zwei Punkten
  const tube = (a, b, r, mat, parent) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), typeof mat === 'string' ? M(mat) : mat); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); (parent || hull).add(m); return m; };
  return { M, L, hull, add, tube, C, lack };
}
const sph = (r, w, h) => new T.SphereGeometry(r, w || 24, h || 16);
const cyl = (r1, r2, h, s) => new T.CylinderGeometry(r1, r2, h, s || 24);
const cylZ = (r1, r2, h, s) => new T.CylinderGeometry(r1, r2, h, s || 24).rotateX(PI / 2);       // Achse laengs; r1 vorn (-z)
const tor = (r, t, arc) => new T.TorusGeometry(r, t, 10, 36, arc || PI * 2);
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
function latheZ(pts, seg) { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.0001), -p[1])).reverse(), seg || 32); g.rotateX(-PI / 2); g.computeVertexNormals(); return g; }
function latheY(pts, seg) { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.0001), p[1])), seg || 48); g.computeVertexNormals(); return g; }
const vfin = (pts, th) => plate(pts, th, true);     // Umriss (z, y), steht senkrecht

// Fahrer in normalen Proportionen: 0 Rennfahrer (Helm mit Visier), 1 Alien, 2 Roboter, 3 Rennfahrerin (Helm mit Finne)
function pilot(K, kind, x, y, z, s, lean) {
  const g = new T.Group(); g.name = 'Pilot'; g.position.set(x, y, z); g.scale.setScalar(s || 1); g.rotation.x = -(lean || 0); K.hull.add(g);
  const P = (n, c, glow) => K.M('pilot_' + n, c, glow), a = (geo, mat, px, py, pz, rot, scl) => K.add(geo, mat, px, py, pz, rot, scl, g);
  a(sph(0.17, 18, 14), P('anzug', 0x22252e), 0, 0.05, 0, null, [1.2, 1.25, 0.8]);
  a(sph(0.08, 12, 10), P('anzug'), 0, 0.27, 0, null, [1, 0.9, 1]);
  for (const sd of [-1, 1]) {
    a(sph(0.085, 12, 10), 'akzent', sd * 0.2, 0.2, 0, null, [1.1, 0.8, 1]);                         // Schulterpolster in Spielerfarbe
    K.tube([sd * 0.22, 0.17, 0], [sd * 0.2, 0.02, -0.2], 0.045, P('anzug'), g); K.tube([sd * 0.2, 0.02, -0.2], [sd * 0.14, 0.08, -0.4], 0.04, P('anzug'), g);
    a(sph(0.05, 10, 8), P('handschuh', 0x0e0e12), sd * 0.14, 0.08, -0.42);
  }
  a(box(0.2, 0.05, 0.02), 'akzent', 0, 0.12, -0.14);
  const hy = 0.42;
  if (kind === 1) {
    a(sph(0.15, 24, 18), P('haut', 0x8fb89a), 0, hy + 0.02, 0.03, [0.25, 0, 0], [0.92, 1.05, 1.3]);
    for (const sd of [-1, 1]) a(sph(0.055, 14, 10), P('auge', 0x050508), sd * 0.07, hy + 0.02, -0.12, [0.1, sd * 0.5, sd * 0.5], [0.75, 1.3, 0.45]);
    a(tor(0.1, 0.022), 'metall', 0, 0.3, 0, [PI / 2, 0, 0]);
    a(box(0.012, 0.012, 0.16), P('haut'), 0, hy + 0.1, 0.2);
  } else if (kind === 2) {
    a(cyl(0.13, 0.14, 0.2, 20), P('blech', 0xb8c0cc), 0, hy, 0); a(sph(0.13, 20, 10), P('blech'), 0, hy + 0.1, 0, null, [1, 0.5, 1]);
    a(new T.CylinderGeometry(0.133, 0.138, 0.06, 20, 1, true, PI * 0.65, PI * 0.7), K.L('visier', 0x58e8ff), 0, hy + 0.02, 0);
    a(tor(0.145, 0.018), P('blech_dunkel', 0x3a4250), 0, hy - 0.1, 0, [PI / 2, 0, 0]);
    for (const sd of [-1, 1]) a(cyl(0.035, 0.035, 0.04, 12), P('blech_dunkel'), sd * 0.14, hy, 0, [0, 0, PI / 2]);
    a(cyl(0.008, 0.008, 0.1, 6), P('blech_dunkel'), 0.07, hy + 0.2, 0.03);
  } else {
    a(sph(0.155, 24, 18), P('helm', kind === 3 ? 0x1a1c24 : 0xf3f2f8), 0, hy, 0, null, [1, 1, 1.08]);
    a(new T.SphereGeometry(0.158, 24, 12, PI * 1.12, PI * 0.76, PI * 0.34, PI * 0.24), P('visier', 0x0a0c12), 0, hy, 0, null, [1, 1, 1.08]);
    a(tor(0.157, 0.012, PI), 'akzent', 0, hy, 0, [0, PI / 2, 0], [1.08, 1, 1]);
    a(box(0.17, 0.06, 0.07), P('helm'), 0, hy - 0.11, -0.11);
    if (kind === 3) a(vfin([[-0.1, 0], [0.14, 0], [0.16, 0.07], [0.02, 0.07]], 0.014), 'akzent', 0, hy + 0.145, 0);
  }
  return g;
}
// Duese mit Gluehring und Leitblechen; merkt sich den Austritt (fuer die Flammen des Spiels)
function nozzle(K, x, y, z, r, list) {
  K.add(cylZ(r * 0.78, r, 0.36, 28), 'metall', x, y, z); K.add(tor(r, r * 0.12), 'dunkel', x, y, z + 0.18); K.add(tor(r * 0.72, r * 0.07), K.L('duese', 0x58e8ff), x, y, z + 0.1);
  K.add(new T.CircleGeometry(r * 0.7, 24), K.L('duese'), x, y, z + 0.03);
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; K.add(box(0.016, r * 0.5, 0.2), 'dunkel', x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, z + 0.06, [0, 0, a - PI / 2]); }
  list.push([x, y, z + 0.2]);
}
// Schwebekissen an einem Ausleger
function pad(K, x, y, z, r, len) { K.add(sph(1, 20, 14), 'gummi', x, y, z, null, [r, r * 0.42, r * (len || 1)]); K.add(tor(1, 0.07), K.L('kissen', 0x58e8ff), x, y - r * 0.3, z, [PI / 2, 0, 0], [r * 0.72, r * 0.72 * (len || 1), r]); K.add(sph(1, 16, 10), 'grau', x, y + r * 0.2, z, null, [r * 0.6, r * 0.25, r * 0.6 * (len || 1)]); }
const slats = (K, n, w, x, y, z, dz, rot) => { for (let k = 0; k < n; k++) K.add(box(w, 0.012, 0.035), 'dunkel', x, y, z + k * dz, rot); };

export const FUN = [
  { id: 'viper', name: 'Viper', base: 'pfeil', color: 0xe8233a, av: 0 },
  { id: 'hornisse', name: 'Hornisse', base: 'blitz', color: 0xffc81f, av: 1 },
  { id: 'diskus', name: 'Diskus', base: 'gleiter', color: 0x2fd5ff, av: 3 },
  { id: 'brecher', name: 'Brecher', base: 'koloss', color: 0xff7a1f, av: 2 },
  { id: 'komet', name: 'Komet', base: 'wattbuggy', color: 0x8a5cff, av: 0 },
];

export function buildFun(i, color) {
  const D = FUN[i], K = kit(color != null ? color : D.color), { add, hull, L, tube, C } = K, noz = [];
  let dims, rear;
  const band = (a, lo, hi) => { const d = Math.atan2(Math.sin(a - PI / 2), Math.cos(a - PI / 2)); return Math.abs(d) > lo && Math.abs(d) < hi; };
  if (i === 0) {
    // Viper: flacher Hot-Rod. Offener Chrom-Motor mit Ansaugtrichtern und acht Kruemmern, Doppelstreifen, Seitenrohre, Ueberrollbuegel, zwei grosse Duesen.
    const H = [S4(-2.35, 0.05, 0.05, 0.05, 0.0), S4(-1.95, 0.36, 0.13, 0.1, 0.02, 3.6), S4(-1.0, 0.52, 0.19, 0.14, 0.04, 4), S4(0.0, 0.58, 0.23, 0.16, 0.06, 4), S4(0.9, 0.66, 0.3, 0.18, 0.08, 4.2), S4(1.6, 0.6, 0.28, 0.18, 0.1, 4.5), S4(1.95, 0.5, 0.22, 0.16, 0.1, 4.5)];
    add(loft(H, { paint: (u, a) => Math.sin(a) < -0.35 ? C.dunkel : Math.sin(a) < -0.05 ? C.weiss : band(a, 0.1, 0.3) && u > 0.06 ? C.weiss : C.akzent }), K.lack);
    add(sph(1, 24, 12), 'dunkel', 0, 0.06, 1.98, null, [0.5, 0.22, 0.08]);
    // Motorblock auf der Haube
    add(box(0.5, 0.2, 0.86), 'metall', 0, 0.3, -0.75); add(box(0.56, 0.05, 0.9), 'dunkel', 0, 0.41, -0.75);
    for (let k = 0; k < 4; k++) { const z = -1.08 + k * 0.22; add(cyl(0.075, 0.055, 0.2, 14), 'chrom', -0.12, 0.53, z); add(cyl(0.075, 0.055, 0.2, 14), 'chrom', 0.12, 0.53, z); add(tor(0.075, 0.012), 'dunkel', -0.12, 0.63, z, [PI / 2, 0, 0]); add(tor(0.075, 0.012), 'dunkel', 0.12, 0.63, z, [PI / 2, 0, 0]);
      for (const sd of [-1, 1]) { tube([sd * 0.26, 0.32, z], [sd * 0.5, 0.26, z + 0.06], 0.04, 'chrom'); tube([sd * 0.5, 0.26, z + 0.06], [sd * 0.66, 0.02, z + 0.2], 0.04, 'chrom'); } }
    add(cyl(0.11, 0.11, 0.06, 16), 'dunkel', 0, 0.33, -1.22, [PI / 2, 0, 0]); add(tor(0.09, 0.02), 'chrom', 0, 0.33, -1.26);
    for (const sd of [-1, 1]) {
      tube([sd * 0.68, -0.02, -0.4], [sd * 0.76, -0.02, 1.5], 0.06, 'chrom'); add(cylZ(0.075, 0.075, 0.2, 14), 'dunkel', sd * 0.76, -0.02, 1.55);            // Seitenrohr
      add(sph(0.07, 12, 10), L('scheinwerfer', 0xfff4d8), sd * 0.24, 0.08, -2.05, null, [1.5, 0.8, 0.6]); add(box(0.2, 0.05, 0.04), L('rueck', 0xff3030), sd * 0.3, 0.14, 2.0);
      pad(K, sd * 0.86, -0.2, -1.3, 0.3, 1.5); pad(K, sd * 0.95, -0.18, 1.2, 0.36, 1.5); tube([sd * 0.45, -0.05, -1.3], [sd * 0.8, -0.12, -1.3], 0.04, 'metall'); tube([sd * 0.55, -0.02, 1.2], [sd * 0.9, -0.1, 1.2], 0.045, 'metall');
      nozzle(K, sd * 0.3, 0.12, 2.02, 0.2, noz); slats(K, 5, 0.22, sd * 0.42, 0.37, 1.1, 0.08);
    }
    add(sph(1, 24, 12), 'dunkel', 0, 0.24, 0.55, null, [0.4, 0.14, 0.5]);                                           // Cockpitmulde
    add(box(0.5, 0.36, 0.08), 'dunkel', 0, 0.42, 0.98, [-0.2, 0, 0]); add(tor(0.36, 0.035, PI), 'chrom', 0, 0.32, 1.08);
    add(plate([[-0.34, 0.0], [0.34, 0.0], [0.26, 0.2], [-0.26, 0.2]], 0.02), 'dunkel', 0, 0.44, 0.22, [1.05, 0, 0]);      // kleine Scheibe
    add(tor(0.13, 0.022), 'dunkel', 0, 0.42, 0.28, [0.6, 0, 0]);
    add(vfin([[1.2, 0], [1.9, 0], [2.05, 0.42], [1.7, 0.42]], 0.035), 'akzent', 0, 0.36, 0);
    pilot(K, D.av, 0, 0.3, 0.6, 1); dims = { z0: -2.35, z1: 2.2, half: 1.3 }; rear = { y: 0.12, w: 0.5, t: 0.22 };
  } else if (i === 1) {
    // Hornisse: Insektenjaeger. Spitzer Kopf mit Facettenaugen, Brust mit offenem Sitz, gestreifter Hinterleib mit Stachelduese, nach vorn gepfeilte Fluegel.
    add(loft([S4(-2.1, 0.03, 0.03, 0.03, 0.06), S4(-1.7, 0.2, 0.14, 0.1, 0.08, 2.6), S4(-1.2, 0.34, 0.24, 0.16, 0.1, 2.6), S4(-0.75, 0.3, 0.22, 0.16, 0.1, 2.8)], { nu: 24, paint: (u, a) => Math.sin(a) < -0.3 ? C.dunkel : u < 0.35 ? C.dunkel : C.akzent }), K.lack);
    for (const sd of [-1, 1]) { add(sph(1, 20, 14), 'dunkel', sd * 0.22, 0.22, -1.42, [0, sd * 0.3, 0], [0.14, 0.13, 0.3]); add(sph(0.03, 8, 6), L('scheinwerfer', 0xfff4d8), sd * 0.2, 0.2, -1.72); tube([sd * 0.08, 0.2, -1.9], [sd * 0.22, 0.42, -2.3], 0.014, 'dunkel'); tube([sd * 0.1, 0.02, -2.0], [sd * 0.24, -0.04, -2.38], 0.03, 'grau'); }
    add(loft([S4(-0.8, 0.3, 0.22, 0.16, 0.1, 2.8), S4(-0.3, 0.5, 0.3, 0.22, 0.12, 3), S4(0.3, 0.5, 0.3, 0.22, 0.12, 3), S4(0.7, 0.34, 0.22, 0.18, 0.12, 2.8)], { nu: 24, paint: (u, a) => Math.sin(a) < -0.3 ? C.dunkel : band(a, 0, 0.14) ? C.dunkel : C.akzent }), K.lack);
    const seg = [[0.7, 0.36, 0.4], [1.08, 0.4, 0.38], [1.44, 0.36, 0.36], [1.78, 0.28, 0.34]];
    seg.forEach(([z, r, l], k) => { add(sph(1, 28, 16), k % 2 ? 'dunkel' : 'akzent', 0, 0.12 - k * 0.012, z + l / 2, null, [r, r * 0.82, l * 0.72]); add(tor(r * 0.92, 0.02), 'grau', 0, 0.12 - k * 0.012, z + l * 0.95, null, [1, 0.82, 1]); });
    nozzle(K, 0, 0.08, 2.16, 0.2, noz); add(latheZ([[0.2, 2.1], [0.15, 2.32], [0.0, 2.36]], 20), 'dunkel', 0, 0.08, 0);
    for (const sd of [-1, 1]) {
      add(plate([[sd * 0.4, -0.1], [sd * 1.85, -0.95], [sd * 2.0, -0.8], [sd * 1.55, 0.25], [sd * 0.4, 0.45]], 0.045), 'weiss', 0, 0.26, 0, [0, 0, sd * 0.1]);
      add(plate([[sd * 0.5, 0.0], [sd * 1.5, -0.55], [sd * 1.55, -0.45], [sd * 0.5, 0.2]], 0.03), 'akzent', 0, 0.31, 0, [0, 0, sd * 0.1]);
      add(plate([[sd * 0.3, 0.6], [sd * 1.05, 1.05], [sd * 1.08, 1.25], [sd * 0.3, 1.0]], 0.035), 'weiss', 0, 0.2, 0, [0, 0, sd * 0.16]);
      add(vfin([[-0.9, 0], [-0.5, 0], [-0.4, 0.22], [-0.7, 0.22]], 0.02), 'dunkel', sd * 1.9, 0.44, 0, [0, 0, -sd * 0.15]);
      add(cylZ(0.05, 0.06, 0.7, 12), 'metall', sd * 0.55, -0.02, -0.5); add(cylZ(0.03, 0.03, 0.3, 10), 'dunkel', sd * 0.55, -0.02, -0.98);                       // Kanonenrohr-Optik (Scheinwerfertraeger)
      for (const z of [-0.45, 0.35]) { tube([sd * 0.3, -0.05, z], [sd * 0.62, -0.3, z + 0.1], 0.03, 'grau'); pad(K, sd * 0.68, -0.38, z + 0.1, 0.2, 1.3); }
    }
    add(sph(1, 20, 12), 'dunkel', 0, 0.36, 0.0, null, [0.32, 0.12, 0.42]); add(tor(0.3, 0.03, PI), 'grau', 0, 0.36, -0.36, [-0.3, 0, 0]);
    pilot(K, D.av, 0, 0.36, 0.05, 0.95); dims = { z0: -2.1, z1: 2.36, half: 2.0 }; rear = { y: 0.08, w: 0.28, t: 0.2 };
  } else if (i === 2) {
    // Diskus: Rennscheibe. Flache Scheibe mit hellen Ringstreifen, eingelassenem Cockpit, Turbinenring im Heck, Lichtbalken vorn, zwei Seitenfinnen.
    add(latheY([[0, -0.2], [0.7, -0.22], [1.35, -0.12], [1.62, -0.02], [1.64, 0.03], [1.4, 0.12], [0.9, 0.2], [0.5, 0.24], [0, 0.24]]), 'akzent');
    add(latheY([[0, -0.26], [0.6, -0.28], [1.0, -0.2], [1.12, -0.14], [1.0, -0.13], [0, -0.2]]), 'dunkel');
    for (const [r, t] of [[1.25, 0.05], [1.05, 0.02]]) add(tor(r, t), 'weiss', 0, 0.155 + (1.25 - r) * 0.17, 0, [PI / 2, 0, 0], [1, 1, 0.35]);
    add(tor(1.63, 0.05), 'chrom', 0, 0.005, 0, [PI / 2, 0, 0]);
    for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2 + 0.2; if (Math.sin(a) > 0.55) continue; add(box(0.02, 0.012, 0.34), 'dunkel', Math.cos(a) * 1.38, 0.13, Math.sin(a) * 1.38, [0, -a + PI / 2, 0]); }
    // Cockpit vorn in der Mitte
    add(sph(1, 24, 12), 'dunkel', 0, 0.22, -0.25, null, [0.44, 0.1, 0.56]); add(tor(0.46, 0.035), 'chrom', 0, 0.25, -0.25, [PI / 2, 0, 0], [1, 1.25, 1]);
    add(plate([[-0.4, 0.0], [0.4, 0.0], [0.3, 0.26], [-0.3, 0.26]], 0.02), 'dunkel', 0, 0.26, -0.78, [1.1, 0, 0]);
    add(box(0.56, 0.3, 0.08), 'grau', 0, 0.38, 0.22, [-0.25, 0, 0]);
    // Turbinenring im Heck
    add(tor(0.52, 0.11), 'metall', 0, 0.28, 1.05, null, [1, 1, 1.6]); add(tor(0.52, 0.03), L('duese', 0x58e8ff), 0, 0.28, 1.2);
    for (let k = 0; k < 9; k++) add(box(0.05, 0.46, 0.02), 'dunkel', 0, 0.28, 1.05, [0, 0, k / 9 * PI]);
    add(sph(0.12, 14, 10), 'chrom', 0, 0.28, 0.98, null, [1, 1, 1.6]); noz.push([0, 0.28, 1.3]);
    for (const sd of [-1, 1]) {
      add(vfin([[0.3, 0], [1.2, 0], [1.4, 0.5], [0.95, 0.5]], 0.04), 'akzent', sd * 1.25, 0.1, 0, [0, 0, -sd * 0.2]); add(sph(0.03, 8, 6), L(sd < 0 ? 'rot' : 'gruen', sd < 0 ? 0xff4040 : 0x40ff70), sd * 1.36, 0.6, 1.25);
      for (let k = 0; k < 2; k++) add(sph(0.065, 12, 10), L('scheinwerfer', 0xfff4d8), sd * (0.22 + k * 0.2), 0.1, -1.5 + k * 0.03, null, [1.3, 0.7, 0.5]);
      nozzle(K, sd * 0.85, 0.02, 1.3, 0.15, noz); pad(K, sd * 0.85, -0.3, 0.2, 0.3, 1.6); tube([sd * 0.6, -0.15, 0.2], [sd * 0.85, -0.26, 0.2], 0.04, 'grau');
    }
    pad(K, 0, -0.3, -1.0, 0.26, 1.2); add(box(0.5, 0.04, 0.05), 'chrom', 0, 0.06, -1.6);
    pilot(K, D.av, 0, 0.26, -0.12, 0.98); dims = { z0: -1.65, z1: 1.65, half: 1.64 }; rear = { y: 0.05, w: 0.9, t: 0.16 };
  } else if (i === 3) {
    // Brecher: schwerer Truck. Kantiger Rumpf, Rammbuegel, Kuehlergrill, offene Kabine mit Dachtraeger und Scheinwerfern, vier Auspufftuerme, Seitentanks, Kufen, zwei dicke Duesen.
    const H = [S4(-1.9, 0.7, 0.18, 0.2, 0.0, 6), S4(-1.6, 0.82, 0.32, 0.24, 0.02, 6), S4(-0.6, 0.86, 0.36, 0.26, 0.04, 6), S4(0.6, 0.88, 0.36, 0.28, 0.06, 6), S4(1.6, 0.86, 0.38, 0.28, 0.08, 6), S4(1.95, 0.78, 0.3, 0.24, 0.08, 6)];
    add(loft(H, { paint: (u, a) => Math.sin(a) < -0.45 ? C.dunkel : Math.sin(a) < -0.05 ? C.grau : (u > 0.3 && u < 0.36) || (u > 0.82 && u < 0.88) ? C.weiss : C.akzent }), K.lack);
    add(box(1.5, 0.44, 0.06), 'dunkel', 0, 0.06, -1.93); for (let k = 0; k < 6; k++) add(box(1.36, 0.025, 0.04), 'chrom', 0, -0.1 + k * 0.065, -1.97);
    for (const sd of [-1, 1]) { tube([sd * 0.72, -0.2, -1.95], [sd * 0.72, 0.4, -2.2], 0.05, 'chrom'); add(sph(0.11, 14, 10), L('scheinwerfer', 0xfff4d8), sd * 0.6, 0.26, -1.9, null, [1, 1, 0.5]); add(tor(0.12, 0.02), 'chrom', sd * 0.6, 0.26, -1.9); }
    for (const y of [-0.2, 0.1, 0.4]) tube([-0.72, y, -1.95 - (y + 0.2) * 0.42], [0.72, y, -1.95 - (y + 0.2) * 0.42], 0.045, 'chrom');
    // Kabine: Rahmen mit Dach, Dachtraeger mit vier Scheinwerfern
    for (const sd of [-1, 1]) { tube([sd * 0.62, 0.38, -0.55], [sd * 0.58, 1.0, -0.35], 0.04, 'grau'); tube([sd * 0.62, 0.4, 0.55], [sd * 0.58, 1.0, 0.45], 0.04, 'grau'); add(box(0.05, 0.3, 0.05), 'chrom', sd * 0.88, 0.62, -0.5); add(box(0.04, 0.16, 0.22), 'dunkel', sd * 0.95, 0.68, -0.5); }
    add(box(1.3, 0.07, 0.95), 'akzent', 0, 1.03, 0.05); tube([-0.6, 1.14, -0.36], [0.6, 1.14, -0.36], 0.03, 'chrom');
    for (let k = 0; k < 4; k++) { add(cylZ(0.085, 0.085, 0.1, 16), 'dunkel', -0.45 + k * 0.3, 1.14, -0.36); add(new T.CircleGeometry(0.075, 16), L('scheinwerfer'), -0.45 + k * 0.3, 1.14, -0.415, [0, PI, 0]); }
    add(box(1.1, 0.5, 0.1), 'dunkel', 0, 0.62, 0.5, [-0.12, 0, 0]); add(tor(0.17, 0.028), 'dunkel', 0, 0.62, -0.36, [0.6, 0, 0]); add(box(1.2, 0.16, 0.5), 'dunkel', 0, 0.42, -0.6);
    for (const sd of [-1, 1]) {
      for (const z of [0.75, 1.0]) { add(cyl(0.075, 0.075, 1.0, 14), 'chrom', sd * 0.7, 0.86, z); add(cyl(0.085, 0.085, 0.12, 14), 'dunkel', sd * 0.7, 1.3, z); add(tor(0.075, 0.015), 'dunkel', sd * 0.7, 0.6, z, [PI / 2, 0, 0]); }
      add(cylZ(0.2, 0.2, 1.0, 20), 'metall', sd * 0.98, -0.12, 0.15); for (const z of [-0.2, 0.15, 0.5]) add(tor(0.205, 0.02), 'dunkel', sd * 0.98, -0.12, z); for (const z of [-0.36, 0.66]) add(sph(0.2, 16, 10), 'metall', sd * 0.98, -0.12, z, null, [1, 1, 0.4]);
      add(sph(1, 20, 12), 'gummi', sd * 0.78, -0.42, 0, null, [0.2, 0.14, 1.75]); add(box(0.05, 0.03, 3.0), L('kissen', 0x58e8ff), sd * 0.78, -0.54, 0);
      for (const z of [-1.1, 1.1]) tube([sd * 0.6, -0.2, z], [sd * 0.78, -0.36, z], 0.05, 'grau');
      nozzle(K, sd * 0.42, 0.1, 2.02, 0.26, noz); add(box(0.22, 0.07, 0.04), L('rueck', 0xff3030), sd * 0.62, 0.36, 1.97); slats(K, 6, 0.5, sd * 0.4, 0.43, 1.15, 0.1);
    }
    add(box(1.7, 0.12, 0.1), 'chrom', 0, -0.12, 2.0);
    pilot(K, D.av, 0, 0.42, 0.1, 1.05); dims = { z0: -2.2, z1: 2.25, half: 1.2 }; rear = { y: 0.1, w: 0.8, t: 0.3 };
  } else {
    // Komet: Schwebe-Motorrad. Schlanke Maschine mit Frontverkleidung, Scheibe, Lenker, Sitzbank, grosser Turbine im Heck, zwei Schwebescheiben; der Fahrer liegt nach vorn.
    const H = [S4(-1.55, 0.04, 0.04, 0.04, 0.2), S4(-1.25, 0.22, 0.2, 0.16, 0.2, 2.8), S4(-0.75, 0.3, 0.3, 0.22, 0.2, 3), S4(-0.2, 0.22, 0.24, 0.2, 0.14, 3), S4(0.5, 0.2, 0.16, 0.2, 0.12, 3.4), S4(1.1, 0.24, 0.2, 0.2, 0.16, 3.4), S4(1.45, 0.2, 0.16, 0.16, 0.2, 3)];
    add(loft(H, { paint: (u, a) => Math.sin(a) < -0.4 ? C.dunkel : u < 0.3 && band(a, 0, 0.3) ? C.weiss : u > 0.42 && u < 0.72 && Math.sin(a) > 0.2 ? C.dunkel : C.akzent }), K.lack);
    add(plate([[-0.24, 0], [0.24, 0], [0.16, 0.34], [-0.16, 0.34]], 0.02), 'dunkel', 0, 0.46, -0.98, [0.85, 0, 0]);
    add(sph(0.09, 14, 10), L('scheinwerfer', 0xfff4d8), 0, 0.22, -1.52, null, [1.4, 0.9, 0.5]); add(tor(0.11, 0.02), 'chrom', 0, 0.22, -1.5, null, [1.4, 0.9, 1]);
    tube([0, 0.36, -0.62], [0, 0.56, -0.74], 0.03, 'chrom'); tube([-0.34, 0.56, -0.7], [0.34, 0.56, -0.7], 0.022, 'dunkel'); for (const sd of [-1, 1]) add(cyl(0.03, 0.03, 0.1, 10), 'gummi', sd * 0.32, 0.56, -0.7, [0, 0, PI / 2]);
    add(sph(1, 20, 12), 'dunkel', 0, 0.3, 0.35, null, [0.2, 0.07, 0.5]);                                         // Sitzbank
    // Motor und Turbine
    add(box(0.36, 0.3, 0.5), 'metall', 0, -0.06, 0.1); slats(K, 5, 0.38, 0, -0.14, -0.08, 0.09, [PI / 2, 0, 0]); for (const sd of [-1, 1]) { tube([sd * 0.19, 0.0, -0.05], [sd * 0.26, -0.1, 0.5], 0.035, 'chrom'); tube([sd * 0.26, -0.1, 0.5], [sd * 0.3, 0.0, 1.5], 0.04, 'chrom'); add(cylZ(0.055, 0.055, 0.16, 12), 'dunkel', sd * 0.3, 0.0, 1.56); }
    add(cylZ(0.3, 0.36, 0.7, 32), 'metall', 0, 0.2, 1.5); add(tor(0.36, 0.035), 'dunkel', 0, 0.2, 1.85); add(tor(0.3, 0.03), 'akzent', 0, 0.2, 1.15);
    for (let k = 0; k < 8; k++) add(box(0.04, 0.56, 0.02), 'dunkel', 0, 0.2, 1.72, [0, 0, k / 8 * PI]);
    add(new T.CircleGeometry(0.27, 28), L('duese', 0x58e8ff), 0, 0.2, 1.78); add(sph(0.08, 12, 10), 'chrom', 0, 0.2, 1.7, null, [1, 1, 1.6]); noz.push([0, 0.2, 1.9]);
    // Schwebescheiben vorn und hinten, Gabel und Schwinge
    for (const [z, r] of [[-1.05, 0.36], [0.95, 0.4]]) { add(cyl(r, r * 0.9, 0.1, 32), 'gummi', 0, -0.36, z); add(tor(r * 0.8, 0.03), L('kissen', 0x58e8ff), 0, -0.42, z, [PI / 2, 0, 0]); add(cyl(r * 0.45, r * 0.5, 0.14, 24), 'metall', 0, -0.3, z); }
    for (const sd of [-1, 1]) { tube([sd * 0.14, 0.2, -0.9], [sd * 0.16, -0.28, -1.05], 0.03, 'chrom'); tube([sd * 0.16, -0.05, 0.4], [sd * 0.18, -0.28, 0.95], 0.035, 'grau'); add(vfin([[0.3, 0], [0.9, 0], [1.0, 0.24], [0.6, 0.24]], 0.025), 'akzent', sd * 0.26, 0.12, 0, [0, 0, -sd * 0.9]); tube([sd * 0.2, -0.12, 0.3], [sd * 0.34, -0.14, 0.3], 0.025, 'chrom'); add(box(0.04, 0.05, 0.03), L('rueck', 0xff3030), sd * 0.12, 0.3, 0.86); }
    // Fahrer: liegt nach vorn, Beine angewinkelt an den Fussrasten
    const g = pilot(K, D.av, 0, 0.42, 0.32, 1, 0.75);
    const P = n => K.M('pilot_' + n);
    for (const sd of [-1, 1]) { tube([sd * 0.12, 0.34, 0.5], [sd * 0.26, 0.16, 0.1], 0.06, P('anzug')); tube([sd * 0.26, 0.16, 0.1], [sd * 0.3, -0.12, 0.34], 0.05, P('anzug')); add(sph(1, 10, 8), P('handschuh'), sd * 0.31, -0.14, 0.3, null, [0.05, 0.045, 0.11]); }
    dims = { z0: -1.55, z1: 1.95, half: 0.6 }; rear = { y: 0.2, w: 0.3, t: 0.2 };
  }
  hull.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { hull, root: hull, nozzles: noz, dims, rear, paintCols: K.C, def: D };
}

// Fuer den Raumfahrt-Modus: gleiche Bedienung wie Ship in ships.js (Schweben, Neigen, Duesenfeuer je nach Beschleunigung)
export class FunShip {
  constructor(i, color, opts) {
    const b = buildFun(i, color); this.root = new T.Group(); this.hull = b.hull; this.root.add(this.hull); this.S = { id: FUN[i].id };
    this.flames = b.nozzles.map(n => {
      const g = new T.Group(); g.position.set(n[0], n[1], n[2]); this.hull.add(g);
      const mk = (r, c, o) => { const m = new T.Mesh(new T.ConeGeometry(r, 1, 20, 4, true).rotateX(PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.add(m); return m; };
      return { outer: mk(0.22, 0xff7a20, 0.3), mid: mk(0.16, 0xffc060, 0.5), core: mk(0.08, 0xeaf6ff, 0.9) };
    });
    this.bubble = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshBasicMaterial({ color: 0x58e8ff, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false }));
    this.bubble.scale.set(b.dims.half + 0.5, 1.4, (b.dims.z1 - b.dims.z0) * 0.6); this.bubble.visible = false; this.hull.add(this.bubble);
    this.t = Math.random() * 10; this.roll = 0; this.pitch = 0; this.boost = 0; this.lift = 0; this.burn = 0; this.blue = []; this.lines = [];
  }
  setOpacity() { /* Fahrzeuge bleiben deckend */ }
  update(st, dt) {
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x)); this.t += dt; const k = 1 - Math.exp(-6 * dt);
    this.roll += (clamp(-st.alat * 0.024, -0.42, 0.42) - this.roll) * k; this.pitch += (clamp(-st.ax * 0.012, -0.08, 0.08) - this.pitch) * k;
    this.boost += ((st.boost ? 1 : 0) - this.boost) * (1 - Math.exp(-(st.boost ? 9 : 3) * dt));
    this.burn += (clamp(Math.max(st.ax, 0) / 4.5, 0, 1) - this.burn) * (1 - Math.exp(-(st.ax > 0.3 ? 10 : 4) * dt));
    this.hull.position.y = 0.66 + Math.sin(this.t * 2.1) * 0.04 + this.lift; this.hull.rotation.set(this.pitch, 0, this.roll);
    const fire = clamp(this.burn + this.boost * 0.9, 0, 1.6), thr = clamp(st.v / 30, 0, 1.4);
    this.flames.forEach((f, i) => { const fl = 0.9 + 0.1 * Math.sin(this.t * 61 + i * 2.1), len = (0.18 + thr * 0.35 + fire * 2.6) * fl, w = 1 + fire * 0.5; f.outer.scale.set(w * 1.15, w * 1.15, len * 1.15); f.mid.scale.set(w, w, len * 0.8); f.core.scale.set(1, 1, len * 0.5); f.outer.material.opacity = 0.05 + 0.4 * Math.min(1, fire); f.mid.material.opacity = 0.12 + 0.5 * Math.min(1, fire); f.mid.material.color.setHex(fire > 0.15 ? 0xffc060 : 0x58b8ff); });
    this.bubble.visible = !!st.shield;
  }
}
