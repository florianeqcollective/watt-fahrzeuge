import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
globalThis.THREE = { ...THREE };
const U = await import('../public/labor/party/umwelt.js');
const P = await import('../public/labor/party/planeten.js');

describe('Tageszeit und Wetter (Stage 0.33.0)', () => {
  it('Mittag hoch, Mitternacht tief, Nachtanteil passend', () => {
    expect(U.elevation(0.375)).toBeCloseTo(1, 6); expect(U.elevation(0.875)).toBeCloseTo(-1, 6);
    expect(U.nightFactor(U.elevation(0.375))).toBe(0); expect(U.nightFactor(U.elevation(0.875))).toBe(1);
    const mid = U.nightFactor(0.05); expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
  });
  it('Lichtrichtung bleibt immer über dem Horizont (Mond nachts) und ist normiert', () => {
    for (let t = 0; t < 1; t += 0.01) { const d = U.lightDir(t); expect(d.y).toBeGreaterThanOrEqual(0.24); expect(d.length()).toBeCloseTo(1, 6); }
  });
  it('Startphase: Tag am Vormittag, Nacht um Mitternacht', () => { expect(U.nightFactor(U.elevation(U.startPhase(false)))).toBe(0); expect(U.nightFactor(U.elevation(U.startPhase(true)))).toBe(1); });
  it('Satisfactory-Rhythmus: 75 % hell, 25 % Nacht, Dunst schwankt', () => {
    let hell = 0; for (let i = 0; i < 1000; i++) if (U.elevation(i / 1000) > 0) hell++; expect(hell / 1000).toBeCloseTo(0.75, 1);
    expect(U.fogSwing(0.1, 0)).toBeLessThan(U.fogSwing(0.1, 1)); for (let t = 0; t < 1; t += 0.05) expect(U.fogSwing(t, 0.5)).toBeGreaterThan(0.6);
  });
  it('Abendrot nur am Horizont', () => { expect(U.duskGlow(0)).toBeCloseTo(1, 6); expect(U.duskGlow(1)).toBeLessThan(0.01); });
  it('Regen verkürzt die Sicht, dunkelt Sonne ab und setzt Regen erst bei starkem Wetter ein', () => {
    const c = U.weatherEffect(0), r = U.weatherEffect(1), m = U.weatherEffect(U.WEATHER.cloudy);
    expect(c.overcast).toBe(0); expect(c.rain).toBe(0); expect(r.fogFar).toBeLessThan(0.5); expect(r.sun).toBeLessThan(0.3); expect(r.rain).toBe(1); expect(m.rain).toBeLessThan(0.3); expect(m.overcast).toBeGreaterThan(0.5);
  });
  it('Regen-Streifen: Anzahl Eckpunkte stimmt', () => { const r = U.makeRain(100); expect(r.lines.geometry.attributes.position.count).toBe(200); r.dispose(); });
  it('Planeten: fünf Körper mit Mond und Ringplanet, Deckkraft schaltet Sichtbarkeit', () => {
    const p = P.makePlaneten(); expect(p.count).toBe(5); expect(P.BODIES.some(b => b.ring)).toBe(true); p.setOpacity(0); expect(p.group.visible).toBe(false); p.setOpacity(1); expect(p.group.visible).toBe(true);
  });
});
