// Feste Spuren für die Spurwahl per Handy oder Pfeiltaste (Test auf Yas Marina, Kevin 12.12.2026).
// Reine Logik ohne Darstellung. Positive Seitenlage (lat) heißt links. Index 0 = links, 1 = Mitte, 2 = rechts.
export const LANE_COOLDOWN = 0.6; // s: ein Tastendruck wechselt genau eine Spur, danach kurze Sperre (kein Springen über die Fahrbahn)

// Seitenlage der Spuren für eine Fahrbahn mit halber Breite roadHalf: Mitte der drei gleich breiten Spuren (wie die Spurlinien
// der Raumcup-Fahrbahn bei 1/3 und 2/3), höchstens so weit außen, wie das automatische Ausweichen fährt
export function laneLats(roadHalf) {
  const w = Math.max(1.5, Math.min(roadHalf * 2 / 3, roadHalf - 1.7));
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

// ---------- Spurwahl der Bots (und des Spielers, solange er nicht selbst wählt) ----------
// look[k]: { gap: freie Meter bis zum nächsten Hindernis auf Spur k, v: dessen Tempo, side: Platz neben mir auf Spur k }.
// Wer langsamer vor sich hat, wartet eine kurze Reaktionszeit (0,5 bis 2,3 s) und wechselt dann auf die freiere Nachbarspur.
// Ist die Nachbarspur neben ihm belegt, bleibt er dahinter: So kann man sich gegenseitig blocken (Kevin, 12.12.2026).
export function laneAI(st, look, vSelf, dt, t, lats, curLat, rnd, coinLane) {
  if (st.lane == null) st.lane = nearestLane(lats, curLat);
  const cur = st.lane, here = look[cur];
  const slow = here.gap < 18 && here.v < vSelf - 0.3;
  if (slow) {
    st.wait = (st.wait || 0) + dt; if (st.react == null) st.react = 0.5 + rnd() * 1.8;
    if (st.wait < st.react) return false;
    let best = -1;
    for (const k of [cur - 1, cur + 1]) if (k >= 0 && k < lats.length && look[k].side && look[k].gap > here.gap + 6 && (best < 0 || look[k].gap > look[best].gap)) best = k;
    if (best < 0) return false; // eingeklemmt: dahinter bleiben, später nochmal schauen
    st.wait = 0; st.react = null;
    return shiftLane(st, best - cur, t, lats, curLat);
  }
  st.wait = 0; st.react = null;
  // Münzen holen: ab und zu Richtung der nächsten Münzreihe, wenn dort frei ist
  if (coinLane != null && coinLane >= 0 && coinLane !== cur && rnd() < dt * 0.8) {
    const k = cur + Math.sign(coinLane - cur);
    if (look[k].side && look[k].gap > 25) return shiftLane(st, k - cur, t, lats, curLat);
  }
  return false;
}

// ---------- Münzen (Kevin, 12.12.2026: „bei 50/50 Münzen gibts einen recht guten boost für 20 sekunden“) ----------
export const COINS = { groups: 10, perGroup: 5, spacing: 7, goal: 50, boostSecs: 20, boostK: 0.6, catch: 1.7, respawn: 6 };

// Münzreihen je Runde, jede Reihe auf einer anderen Spur als die vorige (wer alle will, muss wechseln). Nicht im Startbereich.
export function makeCoins(len, nLanes, rnd) {
  const out = [], span = len - 400; let prev = -1;
  for (let g = 0; g < COINS.groups; g++) {
    let lane; do { lane = Math.floor(rnd() * nLanes); } while (lane === prev && nLanes > 1); prev = lane;
    const s0 = 250 + span * (g + 0.2 + rnd() * 0.6) / COINS.groups;
    for (let k = 0; k < COINS.perGroup; k++) out.push({ i: out.length, g, lane, s: s0 + k * COINS.spacing, until: -1 });
  }
  return out;
}
export const createCoinState = () => ({ count: 0, boosts: 0 });

// Fahrer fuhr von s0 nach s1 (über mehrere Runden gezählt) auf Seitenlage lat, t = Rennzeit.
// Die Münzen gehören allen: Wer zuerst kommt, schnappt sie weg; erst nach COINS.respawn Sekunden liegt sie wieder da
// (Kevin, 12.12.2026: „dass der vordermann einem sie wegschnappen kann“). Rückgabe: { picked, boost }. Bei 50 Münzen gibt es den Boost.
export function stepCoins(st, s0, s1, lat, coins, len, lats, t = 0) {
  const res = { picked: 0, boost: false }; if (s1 <= s0) return res;
  for (let base = Math.floor(s0 / len) * len; base <= s1; base += len) {
    for (const c of coins) {
      const at = base + c.s; if (at <= s0 || at > s1) continue;
      if (t < c.until || Math.abs(lat - lats[c.lane]) > COINS.catch) continue;
      c.until = t + COINS.respawn; c.by = st; st.count++; res.picked++;
      if (st.count >= COINS.goal) { st.count -= COINS.goal; st.boosts++; res.boost = true; }
    }
  }
  return res;
}
