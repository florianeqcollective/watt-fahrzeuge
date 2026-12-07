// Zweite Detailstufe (Wunsch Flo, 07.12.2026, 11:08: „Detailgrad ist ein Zehntel der Vorlage“): viele zusätzliche kleine Bauteile.
// Eigene Gestaltung, keine Kopie des Fahrzeugs aus dem Video. Maße sind Schätzungen von Claude, rein optisch.
import { M, toon, glowy, inked, box, ball, cylX, cylY, cylZ } from './vehicles.js';
const T = THREE;
const SPR = new T.TorusGeometry(1, 0.16, 5, 14);

export function addTeile(rig) {
  const v = rig.v, sc = v.sc, seat = v.seat, pal = v.pal, hov = v.hover > 0, g = rig.det ? rig.det.g : rig.chassis;
  const zf = -Math.abs(v.rz) * 0.9, zr = v.rz, wx = v.x;
  // Räder: Bremsscheibe mit Bohrungen, Schraubenkranz an der Nabe, Bremssattel am Rahmen
  rig.C.forEach(c => {
    if (hov) return;
    const side = Math.sign(c.x) || 1;
    const disc = cylX(v.R * 0.56, v.w * 0.12, M.steel, side * v.w * 0.28, 0, 0); c.spin.add(disc);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.spin.add(ball(v.R * 0.05, M.dark, side * v.w * 0.36, Math.cos(a) * v.R * 0.38, Math.sin(a) * v.R * 0.38)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.spin.add(ball(v.R * 0.045, M.steel, side * v.w * 0.52, Math.cos(a) * v.R * 0.22, Math.sin(a) * v.R * 0.22)); }
    c.root.add(box(v.w * 0.22, v.R * 0.34, v.R * 0.22, M.red, side * v.w * 0.28, v.R * 0.46, 0));
  });
  if (hov) { hover(rig, g); return; }
  // Federbeine mit Spiralfeder an jedem Rad
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    const x = sx * wx * 0.82, z = sz * v.z, y0 = v.R * 0.9;
    g.add(cylY(0.035 * sc, 0.62 * sc, M.steel, x, y0 + 0.2 * sc, z));
    for (let k = 0; k < 6; k++) { const t = new T.Mesh(SPR, M.lime); t.scale.setScalar(0.1 * sc); t.rotation.x = Math.PI / 2; t.position.set(x, y0 + 0.02 * sc + k * 0.075 * sc, z); g.add(t); }
    g.add(cylY(0.06 * sc, 0.06 * sc, M.dark, x, y0 + 0.55 * sc, z));
  }));
  // Kühler vorne: Rahmen und Lamellen, Kühlerfigur-Schlauch
  const kw = wx * 0.7 * 0.9, ky = seat[1] + 0.05 * sc;
  inked(g, box(kw, 0.34 * sc, 0.07 * sc, M.dark, 0, ky, zf), 0.1);
  for (let i = 0; i < 9; i++) g.add(box(kw * 0.86, 0.018 * sc, 0.09 * sc, M.steel, 0, ky - 0.14 * sc + i * 0.035 * sc, zf - 0.01 * sc));
  g.add(cylX(0.03 * sc, kw * 0.9, toon(pal.b), 0, ky + 0.22 * sc, zf + 0.05 * sc));
  // Rammschutz und Scheinwerfer-Ringe
  const bar = new T.Mesh(new T.TorusGeometry(wx * 0.62, 0.035 * sc, 6, 18, Math.PI), M.steel); bar.rotation.x = Math.PI / 2; bar.rotation.z = Math.PI; bar.position.set(0, ky - 0.18 * sc, zf - 0.05 * sc); inked(g, bar, 0.2);
  [-1, 1].forEach(s => { const r = new T.Mesh(new T.TorusGeometry(0.1 * sc, 0.022 * sc, 6, 14), M.steel); r.position.set(s * kw * 0.52, ky + 0.02 * sc, zf - 0.07 * sc); g.add(r); g.add(ball(0.07 * sc, M.head, s * kw * 0.52, ky + 0.02 * sc, zf - 0.04 * sc)); });
  // Batterie mit Polen und zwei Kabeln zum Motor
  const bz = seat[2] + (zr - seat[2]) * 0.15, bx = wx * 0.34;
  inked(g, box(0.26 * sc, 0.16 * sc, 0.2 * sc, toon(pal.b), bx, seat[1] - 0.05 * sc, bz), 0.1);
  g.add(cylY(0.025 * sc, 0.05 * sc, M.red, bx - 0.07 * sc, seat[1] + 0.06 * sc, bz)); g.add(cylY(0.025 * sc, 0.05 * sc, M.dark, bx + 0.07 * sc, seat[1] + 0.06 * sc, bz));
  [[-0.07, M.red], [0.07, M.dark]].forEach(([o, m], i) => {
    const cb = new T.Mesh(new T.TorusGeometry(0.18 * sc, 0.012 * sc, 5, 12, Math.PI * 0.9), m); cb.position.set(bx + o * sc + 0.12 * sc, seat[1] + 0.1 * sc + i * 0.01, bz + 0.12 * sc); cb.rotation.y = Math.PI / 2; g.add(cb);
  });
  // Spiegel an kurzen Streben
  [-1, 1].forEach(s => { g.add(cylX(0.015 * sc, 0.2 * sc, M.steel, s * (wx * 0.5 + 0.1 * sc), seat[1] + 0.42 * sc, seat[2] - 0.1 * sc)); inked(g, box(0.02 * sc, 0.1 * sc, 0.14 * sc, M.dark, s * (wx * 0.5 + 0.2 * sc), seat[1] + 0.42 * sc, seat[2] - 0.1 * sc), 0.1); });
  // Heckspoiler mit Stützen (nicht bei Fahrzeugen mit eigenem Flügel)
  if (v.id !== 'blitz' && v.id !== 'pfeil' && v.id !== 'gipfel') {
    inked(g, box(wx * 1.15, 0.035 * sc, 0.3 * sc, toon(pal.b), 0, seat[1] + 0.38 * sc, zr * 0.98), 0.1);
    [-1, 1].forEach(s => g.add(box(0.03 * sc, 0.2 * sc, 0.05 * sc, M.dark, s * wx * 0.4, seat[1] + 0.26 * sc, zr * 0.98)));
    [-1, 1].forEach(s => g.add(box(0.03 * sc, 0.08 * sc, 0.3 * sc, toon(pal.a), s * wx * 0.58, seat[1] + 0.38 * sc, zr * 0.98)));
  }
  // Nietenreihen und Blechnähte an den Flanken
  [-1, 1].forEach(s => {
    const n = Math.round(Math.abs(zr - zf) / (0.16 * sc));
    for (let i = 0; i < n; i++) g.add(ball(0.018 * sc, M.steel, s * wx * 0.56, seat[1] - 0.12 * sc, zf + 0.1 * sc + i * (Math.abs(zr - zf) - 0.2 * sc) / n));
    g.add(box(0.012 * sc, 0.012 * sc, Math.abs(zr - zf) * 0.9, M.dark, s * wx * 0.57, seat[1] - 0.06 * sc, (zr + zf) / 2));
  });
  // Tankdeckel mit Griff
  [-1, 1].forEach(s => { const x = s * wx * 0.62, z = seat[2] + 0.18 * sc; g.add(cylX(0.06 * sc, 0.04 * sc, M.steel, x + s * 0.13 * sc, seat[1] - 0.02 * sc, z)); g.add(box(0.03 * sc, 0.1 * sc, 0.02 * sc, M.red, x + s * 0.16 * sc, seat[1] - 0.02 * sc, z)); });
}

// Gleiter: Ringleuchten, Lufteinlässe und Strömungsleitbleche
function hover(rig, g) {
  const v = rig.v, sc = v.sc, pal = v.pal;
  [-1, 1].forEach(s => {
    for (let i = 0; i < 5; i++) g.add(box(0.015 * sc, 0.1 * sc, 0.1 * sc, M.steel, s * 0.52 * sc, 0.05 * sc, -0.5 * sc + i * 0.18 * sc));
    for (let i = 0; i < 8; i++) g.add(ball(0.014 * sc, M.steel, s * 0.45 * sc, 0.12 * sc, -1.2 * sc + i * 0.26 * sc));
    g.add(box(0.2 * sc, 0.02 * sc, 0.4 * sc, glowy(pal.b, 0.5), s * 0.75 * sc, 0.4 * sc, 0.6 * sc));
  });
  g.add(cylZ(0.08 * sc, 0.08 * sc, 0.5 * sc, M.steel, 0, 0.5 * sc, 0.3 * sc));
}
