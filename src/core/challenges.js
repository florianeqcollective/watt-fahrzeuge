import { makeTrack } from './track.js';

/**
 * Bonus-Tore (Gates). Alle Schwellen sind relativ zur FTP, damit jeder die gleiche Chance hat.
 *  - sprint: kurz hart UND schnell treten (Leistung und Kadenz) -> Nitro
 *  - flow:   sauber hohe Kadenz bei moderater Leistung -> Windschatten-Effekt (weniger Luftwiderstand)
 *  - grind:  niedrige Kadenz bei hoher Leistung (großer Gang am Berg) -> Kraft-Schub (weniger Masse)
 */
export const GATE_TYPES = Object.freeze({
  sprint: { name: 'Nitro', need: 4, effect: { power: 1.15, seconds: 8 }, test: (p, c) => p >= 1.3 && c >= 100 },
  flow: { name: 'Windschatten', need: 8, effect: { drag: 0.8, seconds: 12 }, test: (p, c) => p >= 0.7 && p <= 1.05 && c >= 95 },
  grind: { name: 'Kraft', need: 8, effect: { mass: 0.88, seconds: 12 }, test: (p, c) => p >= 0.95 && c > 0 && c <= 72 },
});

/** Kurze Herausforderungen (ca. 5 bis 10 Minuten), jeweils mit Bonus-Toren. */
export const CHALLENGES = Object.freeze([
  {
    id: 'neon-sprint',
    name: 'Neon-Sprint',
    blurb: 'ca. 5 Min · flach, schnell, zwei Sprint-Tore',
    segments: [[500, 0], [500, 2], [300, 0], [500, -2], [500, 0], [300, 3], [100, 0]],
    gates: [
      { type: 'flow', at: 250, len: 400 },
      { type: 'sprint', at: 1350, len: 250 },
      { type: 'sprint', at: 2100, len: 250 },
    ],
  },
  {
    id: 'hafenrunde',
    name: 'Hafenrunde',
    blurb: 'ca. 7 Min · Wellen, alle Tor-Arten',
    segments: [[400, 0], [500, 4], [200, 0], [500, -4], [400, 0], [500, 5], [300, -3], [500, 0]],
    gates: [
      { type: 'flow', at: 150, len: 350 },
      { type: 'grind', at: 650, len: 350 },
      { type: 'sprint', at: 1700, len: 250 },
      { type: 'grind', at: 2150, len: 350 },
      { type: 'sprint', at: 2900, len: 250 },
    ],
  },
  {
    id: 'skyline-anstieg',
    name: 'Skyline-Anstieg',
    blurb: 'ca. 10 Min · langer Berg, Abfahrt, Zielsprint',
    segments: [[500, 0], [1500, 5], [300, 0], [900, 7], [200, 0], [1000, -6], [700, 0]],
    gates: [
      { type: 'flow', at: 100, len: 350 },
      { type: 'grind', at: 700, len: 450 },
      { type: 'grind', at: 2900, len: 400 },
      { type: 'flow', at: 4100, len: 400 },
      { type: 'sprint', at: 4650, len: 300 },
    ],
  },
]);

export function buildChallenge(def) {
  return { ...def, track: makeTrack(def.segments) };
}
