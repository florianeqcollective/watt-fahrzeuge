// Motorkennlinie (Idee von Flo, 08.12.2026, gegen das „Ballern“): Jedes Fahrzeug hat eine Kennlinie über der Drehzahl (= deine Kadenz).
// Am höchsten Punkt arbeitet der Motor am wirksamsten: dort kommt die volle Leistung als Tempo an, daneben ein Teil davon verloren.
// Am Berg verschiebt sich der beste Punkt zu höherer Drehzahl, bergab zu niedrigerer. Lachgas (Nitro) und Turbo (Gelassenheit) verändern die Kennlinie:
// höherer Wirkungsgrad, breiteres Fenster, Lachgas dazu beste Drehzahl weiter unten, also dasselbe Tempo mit weniger Leistung.
// Reine Rechnung ohne Darstellung. ALLE Zahlen sind Vorschläge von Claude, nicht ausbalanciert und mit echtem Trainer nicht geprüft.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const ETA_FLOOR = 0.7;        // weit neben dem besten Punkt kommen noch 70 % der Leistung als Tempo an
export const ETA_FLOOR_TURBO = 0.85; // mit Turbo (Gelassenheit) fällt die Kennlinie nicht so tief
export const SHIFT_UP = 2.0;         // beste Drehzahl steigt um 2 rpm je % Steigung
export const SHIFT_UP_MAX = 18;
export const SHIFT_DOWN_MAX = 10;    // bergab höchstens 10 rpm weniger
export const NITRO_GAIN = 0.15;      // Lachgas: Wirkungsgrad am besten Punkt bis +15 % (mal Stärke)
export const NITRO_SHIFT = 8;        // Lachgas: bester Punkt bis 8 rpm tiefer (mal Stärke)
export const NITRO_WIDEN = 0.4;      // Lachgas: Fenster bis 40 % breiter (mal Stärke)
export const TURBO_WIDEN = 0.5;      // Turbo: Fenster 50 % breiter (mal Stärke)

// Talent je Fahrzeug (Entscheidung von Flo, 08.12.2026, 16:19: „Kennlinie als Fahrzeug-Talent: ja“):
// peak = beste Drehzahl auf der Geraden, w = Breite des Fensters (rpm), top = Zuschlag am besten Punkt (0,06 = 6 % mehr Leistung dort),
// shift = wie stark der beste Punkt mit der Steigung wandert (1 = normal, kleiner = der Kletterer muss weniger hochdrehen)
export const ENGINES = {
  koloss: { peak: 76, w: 20, top: 0, shift: 1.3, tal: 'Drehmoment unten heraus: beste Drehzahl niedrig, aber am Berg muss er deutlich höher drehen.' },
  blitz: { peak: 98, w: 24, top: 0.03, shift: 1, tal: 'Dreht hoch: beste Drehzahl 98 rpm, am besten Punkt etwas mehr Leistung.' },
  wattbuggy: { peak: 88, w: 22, top: 0, shift: 1, tal: 'Ausgeglichene Kennlinie ohne Eigenheit.' },
  gleiter: { peak: 90, w: 30, top: 0, shift: 1, tal: 'Breites Fenster: verzeiht falsche Drehzahl am meisten, hat aber keine Spitze.' },
  gipfel: { peak: 94, w: 22, top: 0, shift: 0.5, tal: 'Der beste Punkt wandert am Berg nur halb so weit: kaum Hochdrehen nötig.' },
  pfeil: { peak: 92, w: 16, top: 0.06, shift: 1, tal: 'Schmales Fenster mit hoher Spitze (+6 %): belohnt genaues Treten, bestraft Schwankungen.' },
  rakete: { peak: 86, w: 20, top: 0.03, shift: 1, tal: 'Kräftig in der Mitte: beste Drehzahl 86 rpm, am besten Punkt etwas mehr Leistung.' },
  ente: { peak: 90, w: 26, top: 0, shift: 1, tal: 'Gutmütig: recht breites Fenster um 90 rpm.' },
  scheibe: { peak: 96, w: 22, top: 0.02, shift: 1, tal: 'Dreht gern hoch: beste Drehzahl 96 rpm.' },
  jetboard: { peak: 100, w: 24, top: 0, shift: 0.7, tal: 'Hohe Trittfrequenz um 100 rpm, am Berg muss es kaum höher drehen.' }
};
// Raumfahrzeuge (Stage 0.39.0) fahren mit der Kennlinie ihres Grundtyps
ENGINES.raumrenner = ENGINES.pfeil; ENGINES.raumlander = ENGINES.koloss; ENGINES.raumjaeger = ENGINES.blitz;
export const engineFor = id => ENGINES[id] || ENGINES.wattbuggy;

// Beste Drehzahl bei Steigung g (Anteil, 0,06 = 6 %)
export const peakCad = (eng, g = 0) => eng.peak + clamp(g * 100 * SHIFT_UP * (eng.shift || 1), -SHIFT_DOWN_MAX, SHIFT_UP_MAX);

// Liefert die Kennlinie im Moment: peak (beste Drehzahl), w, gain (Zuschlag am besten Punkt), floor und eta für die Drehzahl cad.
// fx: Effekte des Fahrers ({ boost, boostK, calm, calmK }), darf fehlen.
export function curveAt(eng, cad, g = 0, fx = null) {
  let peak = peakCad(eng, g), w = eng.w, gain = eng.top || 0, floor = ETA_FLOOR;
  if (fx && fx.boost > 0) { const k = fx.boostK || 1; gain += NITRO_GAIN * Math.min(1.4, k); peak -= NITRO_SHIFT * Math.min(1.4, k); w *= 1 + NITRO_WIDEN * Math.min(1.4, k); }
  if (fx && fx.calm > 0) { const k = fx.calmK || 1; w *= 1 + TURBO_WIDEN * Math.min(1.4, k) / 1.4; floor = ETA_FLOOR_TURBO; }
  return { peak, w, gain, floor, eta: etaAt({ peak, w, gain, floor }, cad) };
}
// Wirkungsgrad bei Drehzahl cad. Im Leerlauf (kaum Drehzahl) zählt nichts: 1.
export function etaAt(c, cad) {
  if (!(cad > 20)) return 1;
  const d = (cad - c.peak) / c.w;
  return c.floor + (1 + c.gain - c.floor) * Math.exp(-d * d);
}
