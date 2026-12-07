import { describe, it, expect } from 'vitest';
import { speedAt, startDuel, stepDuel, DUEL_REL, duelBoost } from '../public/labor/party/duel.js';

const DT = 1 / 60;
// Spieler fährt mit festem Anteil der FTP; Tempo wie im Spiel (vereinfacht: beschleunigt mit 4,8 m/s² auf das Zieltempo)
function race(rel, v0 = 20, len = 400, topE = 1) {
  const d = startDuel(len, topE, v0); let ps = 0, v = v0;
  while (!d.done) { const vt = speedAt(rel, topE); v += Math.max(-9, Math.min(4.8, (vt - v) * 1.25)) * DT; ps += v * DT; stepDuel(d, DT, ps, v); }
  return d;
}

describe('Sprint gegen die Achterbahn', () => {
  it('lockeres Fahren (85 % FTP) verliert, Sprint (180 % FTP) gewinnt', () => {
    expect(race(0.85).win).toBe(false);
    expect(race(1.8).win).toBe(true);
  });
  it('der Zug fährt so schnell wie der Spieler mit 130 % FTP und startet fliegend mit dessen Tempo', () => {
    const d = startDuel(400, 1, 18); expect(d.vT).toBeCloseTo(speedAt(DUEL_REL, 1), 6); expect(d.cv).toBe(18);
  });
  it('130 % FTP ist knapp: 120 % verliert, 145 % gewinnt', () => {
    expect(race(1.2).win).toBe(false); expect(race(1.45).win).toBe(true);
  });
  it('fair: das Ergebnis hängt nicht vom Fahrzeug-Endtempo ab, nur vom FTP-Anteil', () => {
    // schnelleres Fahrzeug (topE 1.1) fährt schneller, aber der Zug auch
    expect(race(1.8, 20, 400, 1.1).win).toBe(race(1.8, 20, 400, 0.9).win);
    expect(race(0.85, 20, 400, 1.1).win).toBe(false);
  });
  it('Ergebnis mit Vorsprung in Sekunden, danach noch kurz sichtbar', () => {
    const d = race(1.8); expect(d.margin).toBeGreaterThan(0); expect(d.show).toBeGreaterThan(0);
    const show = d.show; stepDuel(d, 1, 0, 0); expect(d.show).toBeCloseTo(show - 1, 6);
  });
});

describe('Boost nach Sieg gegen die Achterbahn', () => {
  it('der Erste bekommt wenig, der Letzte viel', () => {
    const a = duelBoost(0), z = duelBoost(1), m = duelBoost(0.5);
    expect(z.secs).toBeGreaterThan(m.secs); expect(m.secs).toBeGreaterThan(a.secs);
    expect(z.k).toBeGreaterThan(2 * a.k);
  });
});
