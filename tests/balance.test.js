import { describe, it, expect } from 'vitest';
import { simulate, runRace } from '../src/core/sim.js';
import { CHALLENGES, buildChallenge } from '../src/core/challenges.js';
import { TEST_RIDERS } from '../src/core/riders.js';

/**
 * Balance-Regeln (ADR-0002, ADR-0003):
 *  - Fair-Modus: Jeder Fahrertyp soll gewinnen können (Anfänger seltener, aber nicht nie).
 *  - Das Fahrzeug darf das Rennen nicht entscheiden.
 */
describe('Balance', () => {
  const res = simulate({ races: 60, mode: 'fair' });
  const overall = Object.fromEntries(TEST_RIDERS.map((r) => [r.id, 0]));
  for (const c of Object.values(res)) for (const [id, w] of Object.entries(c.wins)) overall[id] += w / Object.keys(res).length;

  it('jeder erfahrene Typ gewinnt im Schnitt mindestens 10 % der Rennen', () => {
    for (const id of ['sprinter', 'diesel', 'kletterer', 'allrounder']) expect(overall[id], id).toBeGreaterThanOrEqual(0.1);
  });
  it('kein Typ gewinnt mehr als 40 % der Rennen insgesamt', () => {
    for (const [id, w] of Object.entries(overall)) expect(w, id).toBeLessThanOrEqual(0.4);
  });
  it('der Anfänger gewinnt selten, aber nicht nie (2 bis 20 %)', () => {
    expect(overall.anfaenger).toBeGreaterThanOrEqual(0.02);
    expect(overall.anfaenger).toBeLessThanOrEqual(0.2);
  });
  it('auf jeder Strecke gewinnen mindestens drei verschiedene Typen', () => {
    for (const [cid, c] of Object.entries(res)) {
      const winners = Object.values(c.wins).filter((w) => w > 0).length;
      expect(winners, cid).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('Fahrzeug-Einfluss', () => {
  it('das Fahrzeug ändert die Zeit eines Fahrers um weniger als 6 %', () => {
    const ch = buildChallenge(CHALLENGES[1]);
    const times = [0, 1, 2, 3].map((v) => runRace({ challenge: ch, seed: 21, vehicle: v, mode: 'real' }).entrants.find((e) => e.id === 'diesel').finish);
    expect(Math.max(...times) / Math.min(...times) - 1).toBeLessThan(0.06);
  });
  it('im realistischen Modus ist der Fahrertyp wichtiger als das Fahrzeug', () => {
    const ch = buildChallenge(CHALLENGES[2]);
    const byVeh = [0, 1, 2, 3].map((v) => {
      const race = runRace({ challenge: ch, seed: 4, vehicle: v, mode: 'real' });
      return race.entrants.map((e) => e.finish);
    });
    const riderSpread = Math.max(...byVeh[1]) / Math.min(...byVeh[1]);
    const vehSpread = Math.max(...byVeh.map((r) => r[1])) / Math.min(...byVeh.map((r) => r[1]));
    expect(riderSpread).toBeGreaterThan(vehSpread);
  });
});
