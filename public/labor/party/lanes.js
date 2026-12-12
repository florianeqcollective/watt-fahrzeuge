// Feste Spuren für die Spurwahl per Handy oder Pfeiltaste (Test auf Yas Marina, Kevin 12.12.2026).
// Reine Logik ohne Darstellung. Positive Seitenlage (lat) heißt links. Index 0 = links, 1 = Mitte, 2 = rechts.
export const LANE_COOLDOWN = 0.6; // s: ein Tastendruck wechselt genau eine Spur, danach kurze Sperre (kein Springen über die Fahrbahn)

// Seitenlage der Spuren für eine Fahrbahn mit halber Breite roadHalf (Abstand zum Rand wie beim automatischen Ausweichen)
export function laneLats(roadHalf) {
  const w = Math.max(1.5, Math.min(3.4, (roadHalf - 1.7) * 0.66));
  return [w, 0, -w];
}

// Nächstgelegene Spur zu einer Seitenlage
export function nearestLane(lats, lat) {
  let best = 0; for (let i = 1; i < lats.length; i++) if (Math.abs(lats[i] - lat) < Math.abs(lats[best] - lat)) best = i;
  return best;
}

// Ein Spurwechsel-Befehl. st: { lane: Index oder null (noch automatisch), until: Sperre bis Zeitpunkt }.
// dir: -1 = links, +1 = rechts. Gibt true zurück, wenn gewechselt wurde.
export function shiftLane(st, dir, t, lats, curLat) {
  if (st.lane == null) st.lane = nearestLane(lats, curLat); // erster Befehl: von der aktuellen Lage aus
  if (t < (st.until || -1e9)) return false;
  const n = Math.max(0, Math.min(lats.length - 1, st.lane + (dir < 0 ? -1 : 1)));
  if (n === st.lane) return false;
  st.lane = n; st.until = t + LANE_COOLDOWN; return true;
}
