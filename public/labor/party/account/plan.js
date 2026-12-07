// Wochenlast und Auswahl der nächsten Challenge (Idee Flo, 07.12.2026, Issue #21).
// Ziel: Über Wochen soll die Verteilung der Trainingszeit einem Modell folgen (hier: pyramidal), nicht jede Challenge für sich.
// ACHTUNG: Alle Zahlen sind Vorschläge von Claude, fachlich NICHT geprüft (ADR-0008, vor Tests mit Fremden prüfen lassen).
import { load, DAY } from './history.js';

// Bänder: ruhig = Z1-Z2, mittel = Z3-Z4, hart = Z5-Z7. Zielanteile der Zeit (Pyramide: viel ruhig, wenig hart).
export const BANDS = ['steady', 'tempo', 'hard'];
export const TARGET = { steady: 0.75, tempo: 0.20, hard: 0.05 };
export const BASE = { steady: 0.60, tempo: 0.28, hard: 0.12 };       // Grundgewicht ohne Verlauf (ruhig überwiegt)
export const HARD_COOLDOWN_H = 36;     // nach viel harter Zeit keine harte Challenge
export const HARD_LIMIT_SEC = 120;     // mehr als so viele Sekunden Z5+ in den letzten 36 h sperren harte Challenges
export const MIN_DATA_SEC = 1200;      // unter 20 Minuten Verlauf in 28 Tagen gilt die Grundverteilung

export const bandShares = share => ({ steady: share[0] + share[1], tempo: share[2] + share[3], hard: share[4] + share[5] + share[6] });

// Gewichte für die nächste Challenge (Summe 1). Je größer die Lücke zum Ziel, desto höher das Gewicht.
export function challengeWeights(history, now = Date.now()) {
  const l28 = load(history, now, 28), recent = load(history, now, HARD_COOLDOWN_H / 24);
  let w;
  if (l28.total < MIN_DATA_SEC) w = Object.assign({}, BASE);
  else {
    const s = bandShares(l28.share); w = {};
    BANDS.forEach(b => { w[b] = Math.max(0.02, BASE[b] + 1.5 * (TARGET[b] - s[b])); });
  }
  if (bandShares(recent.share).hard * recent.total > HARD_LIMIT_SEC) w.hard = 0;   // Sicherung: nach hartem Block keine harte Challenge
  const sum = BANDS.reduce((a, b) => a + w[b], 0);
  BANDS.forEach(b => { w[b] /= sum; });
  return w;
}

// Auswahl nach Gewicht; rng liefert 0..1 (für Tests festlegbar)
export function pickKind(weights, rng = Math.random) {
  let r = rng(), acc = 0; for (const b of BANDS) { acc += weights[b]; if (r < acc) return b; } return 'steady';
}
