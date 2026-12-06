import { describe, it, expect } from 'vitest';
import { makeTrack } from '../src/core/track.js';
import { CHALLENGES, buildChallenge } from '../src/core/challenges.js';

describe('Strecke', () => {
  it('Höhe folgt der Steigung', () => {
    const t = makeTrack([[1000, 5]]);
    expect(t.length).toBe(1000);
    expect(t.elevation(1000)).toBeGreaterThan(45);
    expect(t.elevation(1000)).toBeLessThan(55);
  });
  it('Steigung ist geglättet (keine Sprünge zwischen Abschnitten)', () => {
    const t = makeTrack([[500, 0], [500, 8]]);
    for (let d = 0; d < 999; d += 10) expect(Math.abs(t.grade(d + 10) - t.grade(d))).toBeLessThan(0.02);
  });
  it('Werte außerhalb der Strecke werden begrenzt', () => {
    const t = makeTrack([[200, 3]]);
    expect(t.elevation(-50)).toBe(0);
    expect(t.elevation(9999)).toBeCloseTo(t.elevation(200), 5);
  });
});

describe('Challenges', () => {
  for (const def of CHALLENGES) {
    it(`${def.id}: Tore liegen auf der Strecke und überlappen nicht`, () => {
      const c = buildChallenge(def);
      const sorted = [...c.gates].sort((a, b) => a.at - b.at);
      sorted.forEach((g, i) => {
        expect(g.at).toBeGreaterThanOrEqual(0);
        expect(g.at + g.len).toBeLessThanOrEqual(c.track.length - 100);
        if (i > 0) expect(g.at).toBeGreaterThan(sorted[i - 1].at + sorted[i - 1].len);
      });
    });
  }
  it('Dauer liegt zwischen 5 und 10 Minuten für die kürzeste bzw. längste Challenge', () => {
    // grobe Länge-Kontrolle: 2,5 bis 6 km
    const lens = CHALLENGES.map((d) => buildChallenge(d).track.length);
    expect(Math.min(...lens)).toBeGreaterThan(2400);
    expect(Math.max(...lens)).toBeLessThan(6000);
  });
});
