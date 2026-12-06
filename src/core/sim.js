import { CHALLENGES, buildChallenge } from './challenges.js';
import { TEST_RIDERS } from './riders.js';
import { Race } from './race.js';

/** Fester Zeitschritt der Simulation in Sekunden. */
export const DT = 0.05;

export function makeTestEntrants(vehicle = 1) {
  return TEST_RIDERS.map((r) => ({ id: r.id, name: r.name, color: r.color, body: r.body, ai: r, vehicle }));
}

/** Läuft ein Rennen komplett durch (nur Testfahrer) und liefert die Rangliste. */
export function runRace({ challenge, mode = 'fair', seed = 1, vehicle = 1, maxSeconds = 1800 }) {
  const race = new Race({ challenge, entrants: makeTestEntrants(vehicle), mode, seed });
  race.start();
  while (race.running && race.time < maxSeconds) race.step(DT);
  return race;
}

/** Viele Rennen mit unterschiedlichem Zufall: Siegerquote und Durchschnittszeit je Fahrertyp. */
export function simulate({ races = 200, mode = 'fair', vehicle = 1 } = {}) {
  const out = {};
  for (const def of CHALLENGES) {
    const ch = buildChallenge(def);
    const wins = Object.fromEntries(TEST_RIDERS.map((r) => [r.id, 0]));
    const sum = Object.fromEntries(TEST_RIDERS.map((r) => [r.id, 0]));
    for (let s = 1; s <= races; s++) {
      const race = runRace({ challenge: ch, mode, seed: s * 7919, vehicle });
      const rank = race.ranking();
      wins[rank[0].id]++;
      for (const e of race.entrants) sum[e.id] += e.finish ?? race.time;
    }
    out[def.id] = {
      wins: Object.fromEntries(Object.entries(wins).map(([k, v]) => [k, v / races])),
      avg: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / races])),
    };
  }
  return out;
}
