// Sprint gegen die Achterbahn (Yas Marina): Auf der langen Geraden startet der Zug neben dem Spieler, wer zuerst am Ende ist, gewinnt.
// Reine Rechnung ohne Darstellung, testbar ohne Browser.
// Fairness: Der Zug fährt so schnell, wie der Spieler mit DUEL_REL (130 %) seiner eigenen FTP fahren würde, also für jede FTP gleich schwer.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const DUEL_REL = 1.3;      // Anteil der FTP, den der Zug „fährt“ (Vorschlag Claude)
export const TRAIN_ACC = 7;       // m/s² Beschleunigung des Zugs auf sein Zieltempo
export const DUEL_LEN = 400;      // Meter Sprint (kurz, Wunsch Kevin)

// Zieltempo aus dem Anteil der FTP, dieselbe Formel wie in race.js (topE: Endgeschwindigkeits-Faktor des Fahrzeugs)
export const speedAt = (rel, topE) => (6 + 22 * Math.pow(clamp(rel, 0, 2.4) * 0.9, 0.7)) * (topE || 1);

// Fliegender Start: Der Zug kommt mit dem Tempo des Spielers aus der Halle (v0), danach zieht er auf sein Zieltempo
export function startDuel(len, topE, v0) { return { len, t: 0, cs: 0, cv: v0 || 0, vT: speedAt(DUEL_REL, topE), ps: 0, done: false, win: false, margin: 0, show: 0 }; }

// Ein Schritt: Zug beschleunigt bis zu seinem Zieltempo; ps = gefahrene Meter des Spielers seit dem Start, pv = sein Tempo
export function stepDuel(d, dt, ps, pv) {
  if (d.done) { d.show -= dt; return d; }
  d.t += dt; d.cv = d.cv < d.vT ? Math.min(d.vT, d.cv + TRAIN_ACC * dt) : Math.max(d.vT, d.cv - TRAIN_ACC * dt); d.cs += d.cv * dt; d.ps = ps;
  if (ps >= d.len || d.cs >= d.len) {
    d.done = true; d.show = 5; d.win = ps >= d.len && (ps - d.len) / Math.max(pv, 1) >= (d.cs - d.len) / Math.max(d.cv, 1);
    // Vorsprung in Sekunden: Zeit, die der andere noch bis zum Ziel braucht
    d.margin = d.win ? Math.max(0, d.len - d.cs) / Math.max(d.cv, 1) : Math.max(0, d.len - ps) / Math.max(pv, 1);
  }
  return d;
}

// Boost nach einem Sieg gegen die Achterbahn, gestaffelt nach Platz (Kevin, 07.12.2026: „für den ersten weniger und für den letzten viel mehr“).
// p01: 0 = Erster, 1 = Letzter. Gibt Dauer in s und Stärke (Faktor wie bei den Aufgaben-Boosts) zurück. Werte: Vorschlag Claude.
export function duelBoost(p01) { const p = clamp(p01 || 0, 0, 1); return { secs: 2 + 4 * p, k: 0.35 + 0.9 * p }; }
