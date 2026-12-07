import { describe, it, expect } from 'vitest';
import { STEADY_GOALS, stepSteady, startSteady, steadyOffers } from '../public/labor/party/steady.js';
import { GOALS } from '../public/labor/party/config.js';

const mk = (kind, rnd = () => 0.5) => { const g = { kind, prog: 0, need: 1, left: STEADY_GOALS[kind].win }; startSteady(g, rnd); return g; };
const run = (g, secs, o, extra = {}) => { let done = false; for (let t = 0; t < secs && !done; t++) done = stepSteady(g, Object.assign({ o, v: 8, dt: 1, t: 10, others: [] }, extra)); return done; };

describe('ruhige Aufgaben', () => {
  it('alle neun sind als Band "steady" in GOALS und brauchen kein hohes Tempo', () => {
    const ids = Object.keys(STEADY_GOALS); expect(ids).toHaveLength(9);
    ids.forEach(id => { expect(GOALS[id].band).toBe('steady'); expect(STEADY_GOALS[id].win).toBeGreaterThan(STEADY_GOALS[id].need * (STEADY_GOALS[id].unit ? 0.1 : 1)); });
  });
  it('Wassertransport: im Band erfolgreich, zu hart schwappt es über', () => {
    expect(run(mk('water'), 60, { r: 0.65, cad: 85 })).toBe(true);
    const g = mk('water'); expect(run(g, 60, { r: 0.95, cad: 85 })).toBe(false); expect(g.prog).toBe(0);
  });
  it('Takt: Kadenz 85 bis 95 bei leichter Last', () => {
    expect(run(mk('takt'), 60, { r: 0.6, cad: 90 })).toBe(true); expect(run(mk('takt'), 60, { r: 0.6, cad: 70 })).toBe(false); expect(run(mk('takt'), 60, { r: 0.9, cad: 90 })).toBe(false);
  });
  it('Schleicher: gleichmäßig ja, schwankend nein', () => {
    expect(run(mk('schleicher'), 60, { r: 0.6, cad: 80 })).toBe(true);
    const g = mk('schleicher'); let done = false; for (let t = 0; t < 70; t++) done = stepSteady(g, { o: { r: t % 2 ? 0.45 : 0.75, cad: 80 }, v: 8, dt: 1, t: 10, others: [] }); expect(done).toBe(false);
  });
  it('Gleitflug: enges Band um das Ziel', () => {
    const g = mk('gleitflug'); expect(run(g, 60, { r: g.tgt, cad: 80 })).toBe(true); const h = mk('gleitflug'); expect(run(h, 60, { r: h.tgt + 0.1, cad: 80 })).toBe(false);
  });
  it('Garten: Zone 2 wächst, Pausen schaden nicht', () => {
    const g = mk('wachsen'); run(g, 30, { r: 0.65, cad: 80 }); const p = g.prog; run(g, 20, { r: 1.1, cad: 80 }); expect(g.prog).toBe(p);
  });
  it('Erkundung zählt Meter nur bei ruhigem Tempo', () => { expect(run(mk('erkundung'), 120, { r: 0.7, cad: 80 }, { v: 10 })).toBe(true); expect(run(mk('erkundung'), 120, { r: 0.95, cad: 80 }, { v: 10 })).toBe(false); });
  it('Konvoi und Gruppenpuls brauchen mindestens zwei andere Fahrer', () => {
    const none = { o: { r: 0.6 }, t: 10, others: [{ ds: 5, r: 0.6 }] }, two = { o: { r: 0.6 }, t: 10, others: [{ ds: 5, r: 0.6 }, { ds: 20, r: 0.62 }] };
    expect(STEADY_GOALS.konvoi.when(none)).toBe(false); expect(STEADY_GOALS.konvoi.when(two)).toBe(true); expect(STEADY_GOALS.puls.when(two)).toBe(true);
    expect(run(mk('konvoi'), 60, { r: 0.6, cad: 80 }, { others: two.others })).toBe(true); expect(run(mk('puls'), 60, { r: 0.6, cad: 80 }, { others: two.others })).toBe(true);
    expect(run(mk('puls'), 60, { r: 0.6, cad: 80 }, { others: [{ ds: 5, r: 0.9 }, { ds: 9, r: 0.95 }] })).toBe(false);
  });
  it('Warmfahren nur zu Rennbeginn angeboten', () => { expect(STEADY_GOALS.wartung.when({ t: 100 })).toBe(true); expect(STEADY_GOALS.wartung.when({ t: 400 })).toBe(false); });
  it('es werden höchstens drei angeboten, ohne die zuletzt gemachte', () => {
    for (let i = 0; i < 40; i++) { const k = steadyOffers({ t: 400, others: [] }, Math.random, 3, 'water'); expect(k.length).toBeLessThanOrEqual(3); expect(k).not.toContain('water'); expect(new Set(k).size).toBe(k.length); }
  });
});
