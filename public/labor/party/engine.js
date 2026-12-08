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

// peak = beste Drehzahl auf der Geraden, w = Breite des Fensters (rpm)
export const ENGINES = {
  koloss: { peak: 76, w: 20 },     // Schwergewicht: Drehmoment unten heraus
  blitz: { peak: 98, w: 24 },      // Startrakete: dreht hoch
  wattbuggy: { peak: 88, w: 22 },  // Ausgeglichen
  gleiter: { peak: 90, w: 26 },    // verzeiht am meisten
  gipfel: { peak: 94, w: 22 },     // Kletterer
  pfeil: { peak: 92, w: 20 }       // Windschnittig, schmales Fenster
};
export const engineFor = id => ENGINES[id] || ENGINES.wattbuggy;

// Beste Drehzahl bei Steigung g (Anteil, 0,06 = 6 %)
export const peakCad = (eng, g = 0) => eng.peak + clamp(g * 100 * SHIFT_UP, -SHIFT_DOWN_MAX, SHIFT_UP_MAX);

// Liefert die Kennlinie im Moment: peak (beste Drehzahl), w, gain (Zuschlag am besten Punkt), floor und eta für die Drehzahl cad.
// fx: Effekte des Fahrers ({ boost, boostK, calm, calmK }), darf fehlen.
export function curveAt(eng, cad, g = 0, fx = null) {
  let peak = peakCad(eng, g), w = eng.w, gain = 0, floor = ETA_FLOOR;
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
