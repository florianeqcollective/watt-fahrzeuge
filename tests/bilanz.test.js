import { describe, it, expect } from 'vitest';
import { kcalFromKj, summary } from '../public/labor/party/bilanz.js';

describe('Bilanz am Rennende (Stage 0.44.0)', () => {
  it('schätzt aktive kcal aus der getretenen Arbeit: etwa 1 kcal je kJ', () => { expect(kcalFromKj(0)).toBe(0); expect(kcalFromKj(500)).toBeGreaterThan(480); expect(kcalFromKj(500)).toBeLessThan(520); });
  it('liefert km (höchstens die Renndistanz), Höhenmeter und kcal', () => {
    const b = summary({ total: 4000 }, { s: 4012, stats: { up: 37.4, kj: 120 } });
    expect(b.km).toBe(4); expect(b.up).toBe(37.4); expect(Math.round(b.kcal)).toBe(120);
    expect(summary({ total: 4000 }, { s: -3, stats: {} })).toEqual({ km: 0, up: 0, kj: 0, kcal: 0 });
  });
});
