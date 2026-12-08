import { describe, it, expect } from 'vitest';
import { CALM, ZONES, createCalm, stepCalm, calmProgress, inCalmZone, zoneTask } from '../public/labor/party/calm.js';

const steady = { kind: 'steady' };
const ride = (st, secs, v, inZone, zone = steady) => { const ev = []; for (let t = 0; t < secs - 1e-9; t += 0.1) ev.push(...stepCalm(st, 0.1, { inZone, rel: v, cad: v, cadT: 90 }, zone)); return ev; };

describe('Ruhezone', () => {
  it('gibt sofort Rückenwind, sobald genug Zeit im Bereich gesammelt ist', () => {
    const st = createCalm();
    const ev = ride(st, CALM.needS + 1, 0.7, true);
    expect(ev[0]).toBe('enter');
    expect(ev.filter(e => e === 'ok')).toHaveLength(1);
    expect(calmProgress(st)).toBe(1);
    expect(ride(st, 0.1, 0.7, false)).toEqual([]); // Verlassen nach Erfolg meldet nichts mehr
  });

  it('kurze Zone reicht: 10 s im Bereich, auch mit Unterbrechung', () => {
    const st = createCalm(); stepCalm(st, 0.1, { inZone: false, rel: 0.7 }, steady);
    ride(st, 6, 0.7, true); ride(st, 3, 1.3, true);
    expect(ride(st, 6, 0.7, true)).toContain('ok');
  });

  it('wer durch die Zone sprintet, bekommt keinen Rückenwind', () => {
    const st = createCalm(); ride(st, 30, 1.3, true);
    expect(ride(st, 0.1, 1.3, false)).toEqual(['fail']);
  });

  it('der Bereich ist breit: 45 bis 85 % FTP', () => {
    for (const v of [0.47, 0.6, 0.83]) { const st = createCalm(); stepCalm(st, 0.1, { inZone: false, rel: v }, steady); expect(ride(st, 12, v, true)).toContain('ok'); }
    const st = createCalm(); stepCalm(st, 0.1, { inZone: false, rel: 0.35 }, steady); ride(st, 30, 0.35, true);
    expect(ride(st, 0.1, 0.35, false)).toEqual(['fail']);
  });

  it('erkennt die Zone auch über die Ziellinie hinweg', () => {
    expect(inCalmZone(500, { s0: 400, s1: 900 })).toBe(true);
    expect(inCalmZone(100, { s0: 3000, s1: 200 })).toBe(true);
    expect(inCalmZone(1000, { s0: 3000, s1: 200 })).toBe(false);
  });
});

describe('Arten der ruhigen Höhepunkte', () => {
  it('Mühlentakt zählt die Kadenz um die eigene Wunschkadenz (±12), nicht die Leistung', () => {
    const z = { kind: 'cadence' }, go = (cad) => { const st = createCalm(), ev = []; for (let t = 0; t < 12; t += 0.1) ev.push(...stepCalm(st, 0.1, { inZone: true, rel: 1.4, cad, cadT: 85 }, z)); return ev; };
    expect(go(95)).toContain('ok');
    expect(go(76)).toContain('ok');
    expect(go(100)).not.toContain('ok');
  });

  it('Lichtung: locker rollen, 30 bis 65 %', () => {
    const z = { kind: 'easy' };
    const st = createCalm(); stepCalm(st, 0.1, { inZone: false, rel: 0.5 }, z); expect(ride(st, 12, 0.5, true, z)).toContain('ok');
    const st2 = createCalm(); stepCalm(st2, 0.1, { inZone: false, rel: 0.8 }, z); ride(st2, 30, 0.8, true, z);
    expect(ride(st2, 0.1, 0.8, false, z)).toEqual(['fail']);
  });

  it('Weinlese zählt jede Kehre, die man ruhig nimmt', () => {
    const z = { kind: 'climb', cps: [100, 200, 300] }, st = createCalm(); const ev = [];
    for (let lp = 0; lp <= 350; lp += 2) ev.push(...stepCalm(st, 0.1, { inZone: true, rel: lp > 250 ? 1.3 : 0.65, lp }, z));
    expect(ev.filter(e => e === 'cp-ok')).toHaveLength(2);
    expect(ev.filter(e => e === 'cp-miss')).toHaveLength(1);
  });

  it('beschreibt die Aufgabe je Art', () => {
    expect(zoneTask(ZONES.cadence, 90)).toContain('78 bis 102');
    expect(zoneTask(ZONES.steady)).toContain('45 bis 85');
  });
});
