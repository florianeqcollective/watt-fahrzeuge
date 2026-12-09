import { describe, it, expect } from 'vitest';
import { GRANDS_PRIX, gpById, raceFactor, createGp, addRace, gpDone, nextTrackId, standings, trophy } from '../public/labor/party/grandprix.js';

const gp = gpById('sonntag');
const res = (...names) => names.map((name, i) => ({ name, place: i + 1, points: [10, 7, 5, 4][i] }));

describe('Grand Prix', () => {
  it('hat vier Strecken je Serie, die erste ist der Grand Prix der Gelassenheit', () => {
    expect(GRANDS_PRIX[0].id).toBe('sonntag');
    GRANDS_PRIX.forEach(g => expect(g.tracks).toHaveLength(4));
    expect(gp.tracks).toEqual(['lake', 'tulips', 'vineyard', 'forest']);
  });

  it('zählt nur das Finale doppelt', () => {
    expect([0, 1, 2, 3].map(i => raceFactor(gp, i))).toEqual([1, 1, 1, 2]);
  });

  it('führt die Strecken der Reihe nach und endet nach vier Rennen', () => {
    const st = createGp(gp);
    const seen = [];
    while (!gpDone(st)) { seen.push(nextTrackId(st)); addRace(st, res('A', 'B')); }
    expect(seen).toEqual(gp.tracks);
    expect(nextTrackId(st)).toBeNull();
  });

  it('summiert die Punkte, das Finale mit doppeltem Gewicht', () => {
    const st = createGp(gp);
    addRace(st, res('A', 'B', 'C')); addRace(st, res('A', 'B', 'C')); addRace(st, res('A', 'B', 'C'));
    addRace(st, res('C', 'B', 'A'));
    expect(st.total).toEqual({ A: 40, B: 35, C: 35 });
    expect(standings(st).map(s => s.name)).toEqual(['A', 'C', 'B']); // Gleichstand B/C: C war im Finale vorn
    expect(standings(st)[0].wins).toBe(3);
  });

  it('vergibt Pokale für die ersten drei', () => {
    expect([1, 2, 3, 4].map(trophy)).toEqual(['Gold', 'Silber', 'Bronze', null]);
  });

  it('kennt den Grand Prix Raumfahrt mit vier Strecken, das Finale zählt doppelt', () => {
    const gp = gpById('raumfahrt');
    expect(gp.tracks).toEqual(['space-stadt', 'space-mond', 'space-mine', 'space-pilz']);
    expect(gp.tracks.map((_, i) => raceFactor(gp, i))).toEqual([1, 1, 1, 2]);
  });
});
