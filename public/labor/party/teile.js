// Zweite Detailstufe (Wunsch Flo, 07.12.2026, 11:08 und 11:12): nur Teile, die an echter Stelle sitzen und einen Zweck haben.
// Eigene Gestaltung, keine Kopie des Fahrzeugs aus dem Video. Maße sind Schätzungen von Claude, rein optisch.
// Räder: Bremsscheibe mit Bohrungen, Schraubenkranz an der Nabe, Bremssattel hinter der Scheibe am Radträger.
// Karosserie: Nietenreihe an der Seitenkante (hält Blechteile zusammen). Alles andere (Federn, Kühler, Spiegel ...) ist bewusst
// weggelassen, weil es ohne Anbindung oder an falscher Stelle saß.
import { M, ball, cylX, box } from './vehicles.js';

export function addTeile(rig) {
  const v = rig.v, sc = v.sc, seat = v.seat, g = rig.det ? rig.det.g : rig.chassis;
  if (v.hover > 0) return;
  rig.C.forEach(c => {
    const side = Math.sign(c.x) || 1;
    c.spin.add(cylX(v.R * 0.56, v.w * 0.1, M.steel, side * v.w * 0.3, 0, 0));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.spin.add(ball(v.R * 0.05, M.dark, side * v.w * 0.37, Math.cos(a) * v.R * 0.38, Math.sin(a) * v.R * 0.38)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.spin.add(ball(v.R * 0.045, M.steel, side * v.w * 0.52, Math.cos(a) * v.R * 0.22, Math.sin(a) * v.R * 0.22)); }
    c.root.add(box(v.w * 0.16, v.R * 0.3, v.R * 0.2, M.red, side * v.w * 0.3, 0, v.R * 0.5 * (c.front ? 1 : -1)));
  });
  const zf = -Math.abs(v.rz) * 0.9, zr = v.rz, wx = v.x;
  [-1, 1].forEach(s => {
    const n = Math.round(Math.abs(zr - zf) / (0.2 * sc));
    for (let i = 0; i < n; i++) g.add(ball(0.018 * sc, M.steel, s * wx * 0.56, seat[1] - 0.12 * sc, zf + 0.1 * sc + i * (Math.abs(zr - zf) - 0.2 * sc) / n));
  });
}
