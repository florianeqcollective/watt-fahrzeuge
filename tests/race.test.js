import { describe, it, expect } from 'vitest';
import { Race } from '../src/core/race.js';
import { CHALLENGES, buildChallenge } from '../src/core/challenges.js';
import { DT, makeTestEntrants, runRace } from '../src/core/sim.js';

const challenge = buildChallenge(CHALLENGES[0]);
const human = (id, body) => ({ id, name: id, color: '#fff', human: true, body, vehicle: 1 });

/** Fährt ein Rennen mit festen Eingaben pro Fahrer, bis alle im Ziel sind. */
function drive(entrants, inputOf, mode = 'fair', maxT = 900) {
  const race = new Race({ challenge, entrants, mode, seed: 1 });
  race.start();
  while (race.running && race.time < maxT) {
    const inputs = {};
    for (const e of entrants) inputs[e.id] = inputOf(e, race);
    race.step(DT, inputs);
  }
  return race;
}

describe('Fair-Modus', () => {
  it('gleiche relative Leistung ergibt gleiche Zeit, egal wie stark oder schwer der Fahrer ist', () => {
    const a = human('a', { mass: 60, ftp: 180, cda: 0.3 });
    const b = human('b', { mass: 100, ftp: 340, cda: 0.38 });
    const race = drive([a, b], (e) => ({ power: e.body.ftp * 0.95, cadence: 90 }));
    const [ta, tb] = race.entrants.map((e) => e.finish);
    expect(Math.abs(ta - tb)).toBeLessThan(0.2);
  });
  it('im realistischen Modus gewinnt der mit mehr Watt pro Kilo bergauf', () => {
    const a = human('a', { mass: 60, ftp: 240, cda: 0.3 });
    const b = human('b', { mass: 100, ftp: 300, cda: 0.38 });
    const race = drive([a, b], (e) => ({ power: e.body.ftp * 0.95, cadence: 90 }), 'real');
    expect(race.entrants[0].finish).toBeLessThan(race.entrants[1].finish);
  });
});

describe('Bonus-Tore', () => {
  const body = { mass: 75, ftp: 250, cda: 0.32 };
  const first = (kind) => challenge.gates.findIndex((g) => g.type === kind);

  it('Sprint-Tor wird mit Sprint und hoher Kadenz eingesammelt', () => {
    const e = [human('h', body)];
    const race = drive(e, (_e, r) => {
      const g = challenge.gates[first('sprint')];
      const x = r.entrants[0].st.x;
      const inZone = x >= g.at && x <= g.at + g.len;
      return { power: inZone ? 400 : 200, cadence: inZone ? 110 : 90 };
    });
    expect(race.entrants[0].collected.has(first('sprint'))).toBe(true);
  });
  it('Sprint ohne hohe Kadenz zählt nicht', () => {
    const race = drive([human('h', body)], (_e, r) => {
      const g = challenge.gates[first('sprint')];
      const x = r.entrants[0].st.x;
      const inZone = x >= g.at && x <= g.at + g.len;
      return { power: inZone ? 400 : 200, cadence: 80 };
    });
    expect(race.entrants[0].collected.has(first('sprint'))).toBe(false);
  });
  it('Nitro macht schneller als ohne Bonus', () => {
    const run = (cad) => drive([human('h', body)], (_e, r) => {
      const x = r.entrants[0].st.x;
      const g = challenge.gates[first('sprint')];
      const inZone = x >= g.at && x <= g.at + g.len;
      return { power: inZone ? 380 : 220, cadence: inZone ? cad : 90 };
    }).entrants[0].finish;
    expect(run(110)).toBeLessThan(run(80));
  });
  it('Mensch ohne Eingabe kommt nicht ins Ziel und sammelt nichts', () => {
    const race = drive([human('h', body)], () => ({ power: 0, cadence: 0 }), 'fair', 60);
    expect(race.entrants[0].finish).toBeNull();
    expect(race.entrants[0].collected.size).toBe(0);
  });
});

describe('Testfahrer-Rennen', () => {
  it('alle fünf kommen ins Ziel, 3 bis 8 Minuten für die kürzeste Challenge', () => {
    const race = runRace({ challenge, seed: 3 });
    expect(race.entrants).toHaveLength(5);
    for (const e of race.entrants) {
      expect(e.finish).not.toBeNull();
      expect(e.finish).toBeGreaterThan(180);
      expect(e.finish).toBeLessThan(480);
    }
  });
  it('gleicher Startwert (Seed) ergibt exakt das gleiche Ergebnis', () => {
    const a = runRace({ challenge, seed: 11 }).ranking().map((e) => [e.id, e.finish]);
    const b = runRace({ challenge, seed: 11 }).ranking().map((e) => [e.id, e.finish]);
    expect(a).toEqual(b);
  });
  it('Rangliste ist nach Zielzeit sortiert', () => {
    const r = runRace({ challenge, seed: 5 }).ranking();
    for (let i = 1; i < r.length; i++) expect(r[i].finish).toBeGreaterThanOrEqual(r[i - 1].finish);
  });
  it('Testfahrer haben eindeutige Namen und Farben', () => {
    const e = makeTestEntrants();
    expect(new Set(e.map((x) => x.id)).size).toBe(e.length);
    expect(new Set(e.map((x) => x.color)).size).toBe(e.length);
  });
});
