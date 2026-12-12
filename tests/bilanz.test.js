import { describe, it, expect } from 'vitest';
import { realSpeed, zoneShare, moonPct, moonScale, MOON_KM, kcalFromKj, summary } from '../public/labor/party/bilanz.js';

describe('Bilanz am Rennende', () => {
  it('echtes Tempo aus der Leistung: plausibel für ein Rennrad in der Ebene', () => {
    expect(realSpeed(0)).toBe(0);
    const v200 = realSpeed(200, 75) * 3.6; expect(v200).toBeGreaterThan(31); expect(v200).toBeLessThan(37);
    expect(realSpeed(300, 75)).toBeGreaterThan(realSpeed(200, 75)); expect(realSpeed(200, 95)).toBeLessThan(realSpeed(200, 60));
  });
  it('Zonenanteile ergeben zusammen 100 %', () => {
    const z = zoneShare([60, 120, 0, 30, 0, 0, 10]); expect(z).toHaveLength(7); expect(z.reduce((a, b) => a + b.pct, 0)).toBeCloseTo(100, 6); expect(z[1].pct).toBeCloseTo(120 / 220 * 100, 6);
    expect(zoneShare(undefined).every(x => x.pct === 0)).toBe(true);
  });
  it('Weg zum Mond', () => {
    expect(moonPct(MOON_KM)).toBeCloseTo(100, 9); expect(moonPct(3844)).toBeCloseTo(1, 9);
    expect(moonScale(0)).toBe(0); expect(moonScale(MOON_KM)).toBe(1); expect(moonScale(408)).toBeGreaterThan(moonScale(100));
  });
  it('Zusammenfassung: Durchschnittsleistung aus Arbeit und Zeit', () => {
    const b = summary({ total: 9000 }, { s: 5000, stats: { kj: 120, secs: 600, realM: 5400, zt: [0, 600, 0, 0, 0, 0, 0], up: 12 } });
    expect(b.avgW).toBeCloseTo(200, 6); expect(b.realKm).toBeCloseTo(5.4, 6); expect(b.km).toBe(5); expect(b.kcal).toBeCloseTo(kcalFromKj(120), 9); expect(b.zones[1].pct).toBe(100);
  });
});
